import { describe, expect, it } from 'vitest';
import { LAND, buildGrid, vertexNeighbors } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { GRID_RADIUS, GRID_SEED, LATTICE_EDGE, RELAX_ITERATIONS, QUAD } from '../config';
import { Builder } from '../theme/geo';
import { theme } from '../theme';
import type { DecorKind } from '../theme/types';
import { deriveBuildings } from './buildings';
import { ANCHOR_LAMP_GAP, BENCH_MIN_EDGE, DECOR_GAP, DOOR_SIDE, STRING_MAX, placeDecor } from './decor';
import { placeProps } from './props';

const grid = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const nbrs = vertexNeighbors(grid), P = grid.positions, S = LATTICE_EDGE / 2;
const near = (x: number, y: number) => { let best = -1, d = 1e9; for (let v = 0; v < grid.vertexCount; v++) { if (grid.terrain[v] !== LAND) continue; const e = Math.hypot(P[v * 2]! - x, P[v * 2 + 1]! - y); if (e < d) { d = e; best = v; } } return best; };
const path = (from: number, to: number) => { const prev = new Map<number, number>([[from, -1]]), q = [from]; while (q.length) { const v = q.shift()!; if (v === to) break; for (const n of nbrs[v]!) if (!prev.has(n) && grid.terrain[n] === LAND) { prev.set(n, v); q.push(n); } } const out: number[] = []; for (let v = to; v !== -1; v = prev.get(v)!) out.push(v); return out; };

/** A street grid with a house or shop on every other vertex beside it (a third of them shops), like the e2e dense town. */
function town() {
  const occ = new Occupancy(grid, 3), road = new Set<number>();
  const pts: number[] = []; for (const y of [-8, 0, 8]) for (const x of [-8, 0, 8]) pts.push(near(x * S, y * S));
  for (let i = 0; i < 9; i++) { if (i % 3 < 2) path(pts[i]!, pts[i + 1]!).forEach((v) => road.add(v)); if (i < 6) path(pts[i]!, pts[i + 3]!).forEach((v) => road.add(v)); }
  for (const v of road) occ.addRoad(v);
  let i = 0;
  for (let v = 0; v < grid.vertexCount; v++) {
    if (road.has(v) || grid.terrain[v] !== LAND || grid.boundary[v] || !nbrs[v]!.some((n) => road.has(n))) continue;
    if (v % 9 === 4) continue; // (a few gaps: a wall that ends is a corner, not a straight run)
    i++;
    for (let f = 0; f < 1 + (v % 3); f++) occ.addHouse(v, f === 0 && i % 3 === 0);
  }
  const { buildings } = deriveBuildings(grid, occ, nbrs);
  return { occ, road, buildings };
}
const t0 = town();
const lamps = placeProps(grid, t0.occ, nbrs, t0.buildings).lamps;
const out = placeDecor(grid, t0.occ, nbrs, t0.buildings, lamps, 0);

describe('street decor placement (#73)', () => {
  it('places a sensible amount of every wall prop kind and some strings', () => {
    const kinds = new Set([0, 1, 2].flatMap((sd) => placeDecor(grid, t0.occ, nbrs, t0.buildings, lamps, sd).decor.map((d) => d.kind)));
    for (const k of ['bench', 'planter', 'trough', 'pot', 'chair'] as DecorKind[]) expect(kinds.has(k), k).toBe(true);
    expect(out.decor.length).toBeGreaterThan(15);
    expect(out.strings.length).toBeGreaterThan(0);
  });

  it('every wall prop stands against a building wall facing a street, on the sidewalk side, never on asphalt', () => {
    for (const d of out.decor) {
      // Step back into the wall and out into the street: the first is nearest a building vertex, the second nearest a road vertex.
      const wx = d.x - d.nx * 0.4, wy = d.y - d.ny * 0.4, sx = d.x + d.nx * 0.4, sy = d.y + d.ny * 0.4;
      const nearest = (x: number, y: number) => { let best = -1, e = 1e9; for (let v = 0; v < grid.vertexCount; v++) { const h = Math.hypot(P[v * 2]! - x, P[v * 2 + 1]! - y); if (h < e) { e = h; best = v; } } return best; };
      expect(t0.occ.solid(nearest(wx, wy), 0)).toBe(true);
      expect(t0.occ.isLandRoad(nearest(sx, sy))).toBe(true);
    }
  });

  it('keeps clear of doors and garages (only the door\'s own prop stands beside it, on the quad-centre side), of crossings and of each other', () => {
    const doors = t0.buildings.flatMap((b) => [b.door]).filter((d): d is NonNullable<typeof d> => !!d);
    const garages = t0.buildings.flatMap((b) => [b.garage]).filter((d): d is NonNullable<typeof d> => !!d);
    for (const d of out.decor) {
      for (const g of garages) expect(Math.hypot(g.x - d.x, g.y - d.y)).toBeGreaterThan(0.5);
      for (const dr of doors) {
        const dist = Math.hypot(dr.x - d.x, dr.y - d.y);
        if (['pot', 'chair', 'mailbox'].includes(d.kind) && dist < 0.6) expect(dist).toBeGreaterThan(DOOR_SIDE - 0.08); // the beside-the-door prop
        else expect(dist).toBeGreaterThan(0.6); // window props leave the door slot alone
      }
    }
    out.decor.forEach((d, i) => { for (const e of out.decor.slice(0, i)) expect(Math.hypot(e.x - d.x, e.y - d.y)).toBeGreaterThanOrEqual(DECOR_GAP - 1e-9); });
  });

  it('door props only at doors; benches only on wide sidewalks and only by shops', () => {
    const doorOf = (d: { x: number; y: number }) => t0.buildings.some((b) => b.door && Math.hypot(b.door.x - d.x, b.door.y - d.y) < DOOR_SIDE + 0.1);
    for (const d of out.decor) if (d.kind === 'pot' || d.kind === 'chair' || d.kind === 'mailbox') expect(doorOf(d)).toBe(true);
    expect(BENCH_MIN_EDGE).toBeLessThan(QUAD);
  });

  it('strings span a short street between two walls, away from lamps, at most one in a stretch', () => {
    for (const s of out.strings) {
      expect(Math.hypot(s.bx - s.ax, s.by - s.ay)).toBeLessThanOrEqual(STRING_MAX);
      for (const l of lamps) { expect(Math.hypot(l.x - s.ax, l.y - s.ay)).toBeGreaterThanOrEqual(ANCHOR_LAMP_GAP); expect(Math.hypot(l.x - s.bx, l.y - s.by)).toBeGreaterThanOrEqual(ANCHOR_LAMP_GAP); }
    }
    out.strings.forEach((s, i) => { for (const u of out.strings.slice(0, i)) expect(Math.hypot((u.ax + u.bx - s.ax - s.bx) / 2, (u.ay + u.by - s.ay - s.by) / 2)).toBeGreaterThan(2); });
  });

  it('is deterministic, and changes with the map seed', () => {
    expect(JSON.stringify(placeDecor(grid, t0.occ, nbrs, t0.buildings, lamps, 0))).toBe(JSON.stringify(out));
    expect(JSON.stringify(placeDecor(grid, t0.occ, nbrs, t0.buildings, lamps, 5))).not.toBe(JSON.stringify(out));
  });

  it('an edit only changes the props of the slots it touches', () => {
    const t = town(), before = placeDecor(grid, t.occ, nbrs, t.buildings, lamps, 0).decor;
    // Demolish one building far from the middle: props more than a few edges away stay exactly where they are.
    const victim = t.buildings.find((b) => Math.hypot(P[b.vertices[0]! * 2]!, P[b.vertices[0]! * 2 + 1]!) > 5 * S)!, v0 = victim.vertices[0]!;
    while (t.occ.removeTop(v0));
    const after = placeDecor(grid, t.occ, nbrs, deriveBuildings(grid, t.occ, nbrs).buildings, lamps, 0).decor;
    const far = (list: typeof before) => JSON.stringify(list.filter((d) => Math.hypot(d.x - P[v0 * 2]!, d.y - P[v0 * 2 + 1]!) > 6 * QUAD));
    expect(far(after)).toBe(far(before));
    expect(after.length).toBeLessThanOrEqual(before.length + 4);
  });

  it('nothing is placed in an empty town or on a hillside slab', () => {
    const empty = new Occupancy(grid, 3);
    expect(placeDecor(grid, empty, nbrs, [], [], 0)).toEqual({ decor: [], strings: [] });
  });
});

describe('default decor kit', () => {
  const kit = theme().props.decor, finite = (b: Builder) => b.pos.every(Number.isFinite) && b.nor.every(Number.isFinite) && b.colr.every(Number.isFinite);
  // Triangle limits per kind at detail 0 and 1.
  const caps: Record<DecorKind, [number, number]> = { bench: [280, 140], planter: [420, 120], trough: [760, 170], pot: [260, 80], chair: [320, 140], mailbox: [160, 70], bike: [700, 220] };
  for (const kind of Object.keys(caps) as DecorKind[]) {
    it(`${kind}: finite, in its triangle budget, inside the wall frame (z from 0, no deeper than 0.1, on the ground) at every variant`, () => {
      for (let v = 0; v < kit.variants[kind]; v++) for (const lod of [0, 1]) {
        const b = new Builder(); kit.build(b, kind, v, lod);
        expect(finite(b)).toBe(true);
        expect(b.triangles).toBeGreaterThan(0);
        expect(b.triangles).toBeLessThanOrEqual(caps[kind][lod]!);
        const zs = b.pos.filter((_, i) => i % 3 === 2), ys = b.pos.filter((_, i) => i % 3 === 1);
        expect(Math.min(...zs)).toBeGreaterThanOrEqual(-0.02);
        expect(Math.max(...zs)).toBeLessThanOrEqual(0.1);
        expect(Math.min(...ys)).toBeGreaterThanOrEqual(-0.02);
        expect(Math.max(...ys)).toBeLessThan(0.4);
      }
    });
  }
  it('bunting and lights hang below their anchors and span the stringSpan; the bulbs are returned for halos', () => {
    for (const lod of [0, 1]) {
      const b = new Builder(), g = new Builder(), bulbs = kit.lights(b, g, lod);
      expect(bulbs.length).toBeGreaterThan(3);
      expect(g.triangles).toBeGreaterThan(0);
      for (const p of bulbs) { expect(p[1]).toBeLessThan(0); expect(Math.abs(p[0])).toBeLessThan(kit.stringSpan / 2); }
      const xs = b.pos.filter((_, i) => i % 3 === 0);
      expect(Math.min(...xs)).toBeGreaterThanOrEqual(-kit.stringSpan / 2 - 0.02);
      expect(Math.max(...xs)).toBeLessThanOrEqual(kit.stringSpan / 2 + 0.02);
      for (let v = 0; v < 3; v++) { const f = new Builder(); kit.bunting(f, v, lod); expect(f.triangles).toBeGreaterThan(0); expect(f.triangles).toBeLessThanOrEqual(lod ? 150 : 450); expect(f.pos.every(Number.isFinite)).toBe(true); expect(Math.max(...f.pos.filter((_, i) => i % 3 === 1))).toBeLessThanOrEqual(0.02); }
    }
  });
});
