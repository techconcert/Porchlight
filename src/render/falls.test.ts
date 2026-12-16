import { describe, expect, it } from 'vitest';
import { Mesh, MeshLambertMaterial, Scene } from 'three';
import { FALL_BAND, LEVEL_H, WATERFALL_DROP, WATER_Y } from '../config';
import { LAND, vertexNeighbors } from '../grid/grid';
import { groundField, levelY } from '../grid/terrain';
import { SLOT, type Template } from '../modules/kit';
import { groundTemplate } from '../theme/testing';
import { createWorld, type World } from '../world';
import { generateTown } from '../town/generate';
import { createSea } from './sea';
import { BANK_EASE, BANK_SLACK, fallCode, fallEase, fallEdges, fallLift, liftWeight, subdivide } from './falls';

/** R4.10 rivers on levels (#57): rapids and waterfalls (docs/specs/v4-heights.md section 4). */
const WATER_LIT = 100;
interface Chain { vs: number[]; w: World; nbrs: number[][] }

/**
 * A river of `levels.length` vertices on a flat island near the middle, sculpted with Raise so that vertex i stands `levels[i]` levels over the lowest (its land neighbours rise with it, one level under at most).
 * `setHole` is the scene's (see render/scene.ts); the first start whose chain passes the rules is used.
 */
function build(levels: number[], seed = 1, setHole?: (q: number, on: boolean) => void, scene = new Scene(), angle = 0.2): Chain {
  const w = createWorld(scene, seed, 10, undefined, setHole, true), { grid, occ } = w, nbrs = vertexNeighbors(grid);
  const P = (v: number) => [grid.positions[v * 2]!, grid.positions[v * 2 + 1]!];
  const open = (v: number) => occ.buildable(v) && nbrs[v]!.every((u) => occ.buildable(u) && nbrs[u]!.every((x) => occ.buildable(x)));
  const starts = Array.from({ length: grid.vertexCount }, (_, v) => v).filter(open).sort((a, b) => Math.hypot(...P(a)) - Math.hypot(...P(b)));
  for (const s of starts.slice(0, 40)) {
    const vs = [s], d = [Math.cos(angle), Math.sin(angle)];
    for (let i = 1; i < levels.length; i++) {
      const v = vs[vs.length - 1]!;
      const next = nbrs[v]!.filter((u) => !vs.includes(u)).sort((a, b) => ((P(b)[0]! - P(v)[0]!) * d[0]! + (P(b)[1]! - P(v)[1]!) * d[1]!) / Math.hypot(P(b)[0]! - P(v)[0]!, P(b)[1]! - P(v)[1]!) - ((P(a)[0]! - P(v)[0]!) * d[0]! + (P(a)[1]! - P(v)[1]!) * d[1]!) / Math.hypot(P(a)[0]! - P(v)[0]!, P(a)[1]! - P(v)[1]!))[0]!;
      vs.push(next);
    }
    if (!vs.every(open) || !vs.every((v) => occ.canAdd(v, 'river'))) continue;
    for (const v of vs) expect(occ.addRiver(v)).toBe(true);
    const want = new Map<number, number>();
    vs.forEach((v, i) => { want.set(v, 1 + levels[i]!); for (const u of nbrs[v]!) if (!vs.includes(u)) want.set(u, Math.max(want.get(u) ?? 1, Math.min(5, 1 + levels[i]! - 1))); });
    for (let round = 0; round < 12; round++) {
      let any = false;
      for (const [v, l] of want) if (occ.level(v) < l) any = occ.raise(v) || any;
      if (!any) break;
    }
    if (!vs.every((v, i) => occ.level(v) === 1 + levels[i]!)) { for (const v of vs) occ.removeTop(v); continue; }
    w.town.rebuildAll(); w.town.update(0); w.town.flush();
    return { vs, w, nbrs };
  }
  throw new Error('no site for the river');
}

/** World positions and colours of every water vertex of the town's meshes. */
function waterVertices(w: World): { x: number; y: number; z: number; col: number[] }[] {
  const out: { x: number; y: number; z: number; col: number[] }[] = [];
  w.town.group.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    const pos = m.geometry.getAttribute('position'), lit = m.geometry.getAttribute('lit'), col = m.geometry.getAttribute('color');
    if (!lit) return;
    for (let i = 0; i < pos.count; i++) if (lit.getX(i) === WATER_LIT) out.push({ x: pos.getX(i) + m.position.x, y: pos.getY(i) + m.position.y, z: pos.getZ(i) + m.position.z, col: [col.getX(i), col.getY(i), col.getZ(i)] });
  });
  return out;
}

describe('fall classification (drops of 1 and 2 are rapids, 3 or more a waterfall)', { timeout: 60000 }, () => {
  const { vs, w } = build([3, 3, 2, 2, 0, 0]);
  it('per edge: only an eligible drop of at least WATERFALL_DROP is a fall, and the code says which way the water runs', () => {
    const { grid, occ } = w, drops = vs.slice(1).map((v, i) => occ.level(vs[i]!) - occ.level(v));
    expect(drops).toEqual([0, 1, 0, 2, 0]);
    for (let i = 0; i + 1 < vs.length; i++) expect(fallCode(grid, occ, vs[i]!, vs[i + 1]!), `edge ${i}`).toBe(0);
  });

  it('a drop of WATERFALL_DROP between plain river vertices is a fall; both quads of the edge agree', () => {
    const f = build([3, 3, 3, 0, 0, 0]), { grid, occ } = f.w;
    const edge = f.vs.findIndex((v, i) => i > 0 && occ.level(f.vs[i - 1]!) - occ.level(v) >= WATERFALL_DROP);
    expect(edge).toBeGreaterThan(0);
    const a = f.vs[edge - 1]!, b = f.vs[edge]!;
    expect(occ.level(a) - occ.level(b)).toBe(WATERFALL_DROP);
    expect(fallCode(grid, occ, a, b)).toBe(1); // (water runs a to b)
    expect(fallCode(grid, occ, b, a)).toBe(2);
    const quads = grid.vertexQuads[a]!.filter((q) => [0, 1, 2, 3].some((k) => grid.quads[q * 4 + k] === b));
    expect(quads.length).toBe(2);
    for (const q of quads) expect(fallEdges(grid, occ, q)!.some((c) => c > 0)).toBe(true);
    // Not eligible: a house beside the fall turns it back into rapids (nothing near it changes the ground), and so does a road on one end (a bridge).
    const c = grid.quads[quads[0]! * 4 + [0, 1, 2, 3].find((k) => ![a, b].includes(grid.quads[quads[0]! * 4 + k]!))!]!;
    if (occ.canAdd(c, 'house')) { occ.addHouse(c); expect(fallCode(grid, occ, a, b)).toBe(0); occ.removeTop(c); expect(fallCode(grid, occ, a, b)).toBe(1); }
    if (occ.canAdd(a, 'road')) { occ.addRoad(a); expect(fallCode(grid, occ, a, b)).toBe(0); occ.removeTop(a); }
  });

  it('a flat town has no fall edges at all', () => {
    const f = createWorld(new Scene(), 1, 10, undefined, undefined, true);
    for (let q = 0; q < f.grid.quadCount; q++) expect(fallEdges(f.grid, f.occ, q)).toBeNull();
  });
});

describe('the lift of a fall quad', () => {
  const H = [[0, 0, 0, 0], [0.975, 0, 0, 0.975], [0.975, 0.975, 0, 0], [1.3, 0.325, 0.325, 1.3], [0, 0.65, 0.975, 0.4]];
  const out = [0, 0];
  it('is nothing at the corners and on the edges that are not falls, and the same on a shared fall edge', () => {
    for (const h of H) for (const e of [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1], [1, 0, 1, 0]]) {
      for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) { fallLift(h, e, x, y, out); expect(Math.abs(out[0]!) + Math.abs(out[1]!)).toBeLessThan(1e-12); }
      for (let t = 0; t <= 1; t += 0.05) {
        for (const [k, x, y] of [[0, t, 0], [1, 1, t], [2, t, 1], [3, 0, t]] as const) {
          fallLift(h, e, x, y, out);
          if (!e[k]) expect(Math.abs(out[0]!), `edge ${k} t ${t}`).toBeLessThan(1e-12);
        }
      }
    }
    // The edge y = 0 of this quad and the edge y = 1 of its mirror image across it (corners swapped) are the same line: equal heights.
    const h = [1.3, 0.325, 0.2, 1.2], mirror = [h[3]!, h[2]!, h[1]!, h[0]!];
    for (let t = 0; t <= 1; t += 0.02) {
      fallLift(h, [1, 0, 0, 0], t, 0, out); const a = groundField(h[0]!, h[1]!, h[2]!, h[3]!, t, 0) + out[0]!;
      fallLift(mirror, [0, 0, 1, 0], t, 1, out); const b = groundField(mirror[0]!, mirror[1]!, mirror[2]!, mirror[3]!, t, 1) + out[0]!;
      expect(a).toBeCloseTo(b, 12);
    }
  });

  it('puts the drop inside the band round the edge midpoint, and the bank is never under the water', () => {
    const h = [1.3, 0.325, 0.325, 1.3], e = [1, 0, 0, 0];
    const at = (x: number, y: number) => { fallLift(h, e, x, y, out); return groundField(h[0]!, h[1]!, h[2]!, h[3]!, x, y) + out[0]!; };
    expect(at(0.5 - FALL_BAND / 2 - 0.001, 0)).toBeCloseTo(1.3, 3);
    expect(at(0.5 + FALL_BAND / 2 + 0.001, 0)).toBeCloseTo(0.325, 3);
    expect(at(0.5, 0)).toBeCloseTo((1.3 + 0.325) / 2, 6);
    expect(fallEase(0)).toBe(0); expect(fallEase(1)).toBe(1);
    for (let x = 0; x <= 1; x += 0.01) for (let y = 0; y <= 1; y += 0.05) {
      fallLift(h, e, x, y, out);
      expect(out[1]!).toBeGreaterThanOrEqual(out[0]! - BANK_SLACK - 1e-12); // (bank class under the water class by at most the easing slack, far less than the 0.14 wall: the bank top stays above the water)
      expect(out[1]!).toBeGreaterThanOrEqual(0);
    }
    // C1: the bank-class lift has no kink (slope step under 1 per 0.0002) wherever the ground is near the ground crosses the fall field.
    for (let y = 0; y <= 1; y += 0.25) { let prev = 0, ps = 0; for (let x = 0; x <= 1.0001; x += 0.0002) { fallLift(h, e, x, y, out); const sl = (out[1]! - prev) / 0.0002; if (x > 0.0003 && Math.abs(out[0]!) < 0.3 && Math.abs(out[0]! / 1) < 0.3) expect(Math.abs(sl - ps), `y ${y} x ${x}`).toBeLessThan(1); prev = out[1]!; ps = sl; } }
    expect(BANK_EASE).toBeGreaterThan(0);
    // Downstream the bank stays on the gentle ground (a cheek between it and the low water); upstream the levee rises to the water.
    fallLift(h, e, 0.8, 0.5, out); expect(out[1]!).toBe(0); expect(out[0]!).toBeLessThan(-0.1);
    fallLift(h, e, 0.3, 0.5, out); expect(out[1]!).toBeGreaterThan(0.2);
    fallLift(h, e, 0.3, 1, out); expect(out[1]!).toBe(0); // (the land edge is the plain field: no step to the next quad)
  });

  it('lifts only the slots of a river cell, a bank wall in proportion between its foot and its ledge', () => {
    expect(liftWeight(SLOT.WATER, WATER_Y)).toBe(0);
    expect(liftWeight(SLOT.MEADOW, 0)).toBe(1);
    expect(liftWeight(SLOT.STONE, WATER_Y - 0.03)).toBe(0);
    expect(liftWeight(SLOT.STONE, -0.04)).toBe(1);
    expect(liftWeight(SLOT.STONE1, 0)).toBe(1);
    expect(liftWeight(SLOT.MORTAR, (WATER_Y - 0.03 - 0.04) / 2)).toBeCloseTo(0.5, 6);
    expect(liftWeight(SLOT.ROAD, 0)).toBe(-1);
  });

  it('subdivide splits the chosen slots into 4 per pass and keeps their area', () => {
    const t: Template = { pos: Float32Array.from([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0]), slot: Uint8Array.from([SLOT.MEADOW, SLOT.ROAD]), shade: Float32Array.from([1, 1, 1, 1, 1, 1]) };
    const s = subdivide(t, new Set([SLOT.MEADOW]), 2);
    expect(Array.from(s.slot).filter((x) => x === SLOT.MEADOW).length).toBe(16);
    expect(Array.from(s.slot).filter((x) => x === SLOT.ROAD).length).toBe(1);
    let area = 0;
    for (let i = 0; i < s.slot.length; i++) if (s.slot[i] === SLOT.MEADOW) { const p = (k: number, c: number) => s.pos[(i * 3 + k) * 3 + c]!; area += Math.abs((p(1, 0) - p(0, 0)) * (p(2, 1) - p(0, 1)) - (p(2, 0) - p(0, 0)) * (p(1, 1) - p(0, 1))) / 2; }
    expect(area).toBeCloseTo(0.5, 6);
  });
});

describe('river geometry on levels', { timeout: 60000 }, () => {
  it('water lies WATER_Y below the ground of its river vertex at every level', () => {
    const { vs, w } = build([4, 3, 3, 2, 1, 0]), water = waterVertices(w);
    for (const v of vs) {
      const x = w.grid.positions[v * 2]!, z = -w.grid.positions[v * 2 + 1]!;
      const near = water.filter((p) => Math.hypot(p.x - x, p.z - z) < 1e-3);
      expect(near.length, `vertex ${v}`).toBeGreaterThan(0);
      for (const p of near) expect(p.y).toBeCloseTo(levelY(w.occ.level(v)) + WATER_Y, 4);
    }
    expect(levelY(5) - levelY(2)).toBeCloseTo(3 * LEVEL_H, 9);
  });

  it('has no cracks in the water (rapids and fall): vertices at one place agree', () => {
    for (const [levels, angle] of [[[3, 3, 2, 2, 0, 0], 0.2], [[3, 3, 3, 0, 0, 0], 0.2], [[4, 4, 4, 0, 0, 0], 0.2], [[3, 3, 3, 0, 0, 0], 1.7], [[0, 0, 0, 3, 3, 3], 3.6], [[3, 3, 3, 0, 0, 0], 5.2]] as [number[], number][]) {
      const { w } = build(levels, 1, undefined, undefined, angle), water = waterVertices(w), at = new Map<string, number[]>();
      for (const p of water) { const k = `${Math.round(p.x * 2000)},${Math.round(p.z * 2000)}`; (at.get(k) ?? at.set(k, []).get(k)!).push(p.y); }
      let worst = 0;
      for (const ys of at.values()) worst = Math.max(worst, Math.max(...ys) - Math.min(...ys));
      expect(worst, `levels ${levels} angle ${angle}`).toBeLessThan(1e-3);
    }
  });

  it('a fall drops the water inside the band: flat at each level either side, near-vertical between', () => {
    const { vs, w } = build([3, 3, 3, 0, 0, 0]), { grid, occ } = w, water = waterVertices(w);
    const i = vs.findIndex((v, k) => k > 0 && occ.level(vs[k - 1]!) - occ.level(v) >= WATERFALL_DROP), a = vs[i - 1]!, b = vs[i]!;
    const ax = grid.positions[a * 2]!, az = -grid.positions[a * 2 + 1]!, bx = grid.positions[b * 2]!, bz = -grid.positions[b * 2 + 1]!, len = Math.hypot(bx - ax, bz - az);
    // Water vertices on the line a to b (the river's centre line): parameter along it and height.
    const line = water.map((p) => ({ t: ((p.x - ax) * (bx - ax) + (p.z - az) * (bz - az)) / (len * len), off: Math.abs((p.x - ax) * (bz - az) - (p.z - az) * (bx - ax)) / len, y: p.y })).filter((p) => p.off < 1e-3 && p.t > -1e-6 && p.t < 1 + 1e-6).sort((p, q) => p.t - q.t);
    expect(line.length).toBeGreaterThan(8);
    const hi = levelY(occ.level(a)) + WATER_Y, lo = levelY(occ.level(b)) + WATER_Y;
    // (Flat to within the chord error of the plinth lattice, about 3 cm on a 3 level drop: the water rides the same lattice as the ground.)
    for (const p of line) { if (p.t < 0.5 - FALL_BAND / 2 - 1e-6) expect(Math.abs(p.y - hi)).toBeLessThan(0.04); if (p.t > 0.5 + FALL_BAND / 2 + 1e-6) expect(Math.abs(p.y - lo)).toBeLessThan(0.04); }
    const steepest = Math.max(...line.slice(1).filter((p, k) => p.t - line[k]!.t > 1e-6).map((p) => p).map((p) => { const q = line.filter((r) => r.t < p.t - 1e-6).pop()!; return (q.y - p.y) / ((p.t - q.t) * len); }));
    expect(steepest).toBeGreaterThan(2.5); // (rise over run: steeper than about 68 degrees)
    // Water vertex colours: a fall quad carries its direction (green above 0), a rapids quad the slope (green 0).
    expect(water.some((p) => p.col[1]! > 0)).toBe(true);
  });

  it('rapids follow the ground on the plinth surface and carry no direction: the foam comes from the slope in blue', () => {
    const { w } = build([2, 2, 0, 0, 0, 0]), water = waterVertices(w);
    expect(water.every((p) => p.col[1] === 0)).toBe(true);
    expect(Math.max(...water.map((p) => p.col[2]!))).toBeGreaterThan(0.1);
  });

  it('a flat town is untouched: water carries only its depth', () => {
    const f = createWorld(new Scene(), 1, 10, undefined, undefined, true), nbrs = vertexNeighbors(f.grid);
    const v = Array.from({ length: f.grid.vertexCount }, (_, i) => i).find((i) => f.occ.canAdd(i, 'river') && nbrs[i]!.every((u) => f.occ.canAdd(u, 'river')))!;
    f.occ.addRiver(v); f.occ.addRiver(nbrs[v]![0]!);
    f.town.rebuildAll(); f.town.update(0); f.town.flush();
    const water = waterVertices(f);
    expect(water.length).toBeGreaterThan(0);
    for (const p of water) { expect(p.col[1]).toBe(0); expect(p.col[2]).toBe(0); expect(p.y).toBeCloseTo(WATER_Y, 6); }
  });

  it('the template of a cell with no fall is the one it always was (uniform water sheet, two-point walls)', () => {
    const s = [3, 3, 0, 0] as unknown as Parameters<typeof groundTemplate>[0];
    const a = groundTemplate(s), b = groundTemplate(s, 0, 0, undefined, 0, 0);
    expect(Array.from(a.pos)).toEqual(Array.from(b.pos));
    const xs = new Set<number>();
    for (let i = 0; i < a.slot.length; i++) if (a.slot[i] === SLOT.WATER) for (let k = 0; k < 3; k++) xs.add(Math.round(a.pos[(i * 3 + k) * 3]! * 1e6));
    expect(xs.size).toBeLessThanOrEqual(13); // (6 steps a quadrant, two quadrants)
    expect(groundTemplate(s, 0, 0, undefined, 0, 1).slot.length).toBeGreaterThan(a.slot.length); // (a fall edge cuts the sheet and walls finer)
  });
});

describe('a river on a hill shows water, never grass', { timeout: 60000 }, () => {
  it('its quads are holes in the plinth and the shore plane is cut under them, at every level', () => {
    const scene = new Scene(), holes = new Set<number>();
    let sea: ReturnType<typeof createSea> | undefined;
    const setHole = (q: number, on: boolean) => {
      if (on) holes.add(q); else holes.delete(q);
      if (sea && [0, 1, 2, 3].every((k) => w.grid.terrain[w.grid.quads[q * 4 + k]!] === LAND)) sea.setRiverQuad(q, on);
    };
    const f = build([3, 3, 3, 0, 0, 0], 1, setHole, scene), w = f.w;
    sea = createSea(scene, w.grid, 1000, new MeshLambertMaterial());
    w.town.rebuildAll(); w.town.update(1); w.town.flush();
    for (const v of f.vs) {
      expect(w.occ.level(v)).toBeGreaterThanOrEqual(1);
      for (const q of w.grid.vertexQuads[v]!) expect(holes.has(q), `quad ${q} of vertex ${v} (level ${w.occ.level(v)})`).toBe(true);
    }
    expect(f.vs.some((v) => w.occ.level(v) >= 4)).toBe(true);
    // And every river vertex has water geometry at its own height (checked above in the geometry tests); the sheet is not covered by a meadow top over it.
    const water = waterVertices(w);
    for (const v of f.vs) expect(water.some((p) => Math.hypot(p.x - w.grid.positions[v * 2]!, p.z + w.grid.positions[v * 2 + 1]!) < 1e-3)).toBe(true);
    sea.dispose(); w.dispose();
  }, 300_000);
});

describe('river mouths stay at level 1 and meet the sea exactly as before', { timeout: 60000 }, () => {
  it('on a generated island: mouth quads are never fall quads, and the water at a mouth is at sea level', () => {
    const w = createWorld(new Scene(), 1, 10), nbrs = vertexNeighbors(w.grid);
    generateTown(w.grid, w.occ, nbrs, 11);
    w.town.rebuildAll(); w.town.update(0); w.town.flush();
    const mouths = Array.from({ length: w.grid.vertexCount }, (_, v) => v).filter((v) => w.occ.hasRiver(v) && w.occ.mouthSea(v) >= 0);
    expect(mouths.length).toBeGreaterThan(0);
    const water = waterVertices(w);
    for (const v of mouths) {
      expect(w.occ.level(v)).toBe(1);
      for (const q of w.grid.vertexQuads[v]!) if ([0, 1, 2, 3].some((k) => w.grid.terrain[w.grid.quads[q * 4 + k]!] !== LAND)) expect(fallEdges(w.grid, w.occ, q), `quad ${q}`).toBeNull();
      const x = w.grid.positions[v * 2]!, z = -w.grid.positions[v * 2 + 1]!;
      for (const p of water.filter((p) => Math.hypot(p.x - x, p.z - z) < 1e-3)) expect(p.y).toBeCloseTo(WATER_Y, 6);
    }
    w.dispose();
  }, 300_000);
});
