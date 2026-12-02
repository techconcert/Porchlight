import { describe, expect, it } from 'vitest';
import { Scene } from 'three';
import { createWorld, type World } from '../world';
import { vertexNeighbors } from '../grid/grid';
import { generateTown } from '../town/generate';
import { makeSurfaceSampler } from '../grid/terrain';
import { footing, frameOf } from './slope';
import { QUAD, WINDOW_SILL } from '../config';
import { pickModule } from '../modules/select';
import type { Footing } from './slope';

/** R4.9 (#56): buildings on levels. Foundation down into the ground, openings never buried by the uphill ground, door and garage rules. */
const SEEDS = [1, 2, 3, 4, 5];
interface Geo { pos: number[]; nor: number[]; col: number[]; lit: number[]; bid: number[]; sm: number[] }
type Priv = { appendCell(q: number, slot: number, g: Geo, tier: number): boolean; footingOf(q: number, pick: ReturnType<typeof pickModule>, vid: number[], d: number, g: number, b: number): Footing | null };

function town(seed: number): World {
  const w = createWorld(new Scene(), seed, 10);
  generateTown(w.grid, w.occ, vertexNeighbors(w.grid), seed);
  w.town.rebuildAll(); w.town.update(0); w.town.flush(); w.data.update();
  return w;
}

interface Cell { q: number; level: number; baseY: number; geo: Geo; ft: Footing | null }
/** Every ground-floor building cell of the world with its placed geometry (full detail). */
function cells(w: World): Cell[] {
  const { grid, occ } = w, T = w.town as unknown as Priv, out: Cell[] = [];
  for (let q = 0; q < grid.quadCount; q++) {
    const vs = [0, 1, 2, 3].map((k) => grid.quads[q * 4 + k]!);
    if (!vs.some((v) => occ.solid(v, 0))) continue;
    const geo: Geo = { pos: [], nor: [], col: [], lit: [], bid: [], sm: [] };
    if (!T.appendCell(q, 1, geo, 0)) continue;
    const sv = vs.find((v) => occ.solid(v, 0))!;
    out.push({ q, level: occ.level(sv), baseY: occ.groundY(sv), geo, ft: null });
  }
  return out;
}

describe('buildings on levels (5 generated towns)', { timeout: 300000 }, () => {
  /** One town at a time (its meshes and the geometry of every cell are dropped before the next is built, so five dense towns never sit in memory together). */
  function* each(withCells = true) {
    for (const seed of SEEDS) {
      const w = town(seed);
      yield { w, cs: withCells ? cells(w) : [], at: makeSurfaceSampler(w.grid, (v) => w.occ.groundY(v)) };
      w.dispose();
    }
  }

  it('has houses on every level 1..5, and many on slopes', () => {
    const byLevel = [0, 0, 0, 0, 0, 0];
    let sloped = 0;
    for (const { w, cs } of each()) for (const c of cs) {
      byLevel[c.level]!++;
      if (![0, 1, 2, 3].every((k) => w.occ.groundY(w.grid.quads[c.q * 4 + k]!) === c.baseY)) sloped++;
    }
    for (let l = 1; l <= 5; l++) expect(byLevel[l], `level ${l}`).toBeGreaterThan(0);
    expect(sloped).toBeGreaterThan(100);
  });

  it('no gap between the wall base and the ground: every bottom of a wall face (nothing lower within 20 cm (a stone course is up to 26 cm long)) that starts at the floor line reaches the ground', () => {
    let bottoms = 0, onGround = 0;
    for (const { w, cs, at } of each()) for (const c of cs) {
      const { grid, occ } = w, vs = [0, 1, 2, 3].map((k) => grid.quads[c.q * 4 + k]!);
      if (vs.every((v) => occ.groundY(v) === c.baseY) || vs.some((v) => occ.hasRiver(v))) continue; // (level ground keeps its flat wall base; a wall facing a river stands on the river's own bank, v4 #57)
      const doors = w.data.buildings.flatMap((b) => [b.door, b.garage]).filter((d) => d && d.q === c.q) as { x: number; y: number }[];
      const { pos } = c.geo, R = 0.2, cellOf = (x: number, z: number) => `${Math.floor(x / R)}:${Math.floor(z / R)}`, grid5 = new Map<string, number[]>(), wall: number[] = [];
      for (let t = 0; t < pos.length / 9; t++) {
        const a = [0, 1, 2].map((k) => pos.slice(t * 9 + k * 3, t * 9 + k * 3 + 3)), ux = a[1]![0]! - a[0]![0]!, uy = a[1]![1]! - a[0]![1]!, uz = a[1]![2]! - a[0]![2]!, vx = a[2]![0]! - a[0]![0]!, vy = a[2]![1]! - a[0]![1]!, vz = a[2]![2]! - a[0]![2]!;
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nl = Math.hypot(nx, ny, nz);
        for (const p of a) { const k = cellOf(p[0]!, p[2]!); (grid5.get(k) ?? grid5.set(k, []).get(k)!).push(p[0]!, p[1]!, p[2]!); } // (every vertex counts as "something lower": the stones cut away under the ground collapse to slivers)
        if (nl < 1e-9 || Math.abs(ny) / nl > 0.5) continue; // (a wall face: not a sliver, not a top or a roof)
        wall.push(t);
      }
      for (const t of wall) {
        let lo = [0, Infinity, 0];
        for (let k = 0; k < 3; k++) if (pos[t * 9 + k * 3 + 1]! < lo[1]!) lo = [pos[t * 9 + k * 3]!, pos[t * 9 + k * 3 + 1]!, pos[t * 9 + k * 3 + 2]!];
        let below = false;
        const cx = Math.floor(lo[0]! / R), cz = Math.floor(lo[2]! / R);
        for (let i = -1; i <= 1 && !below; i++) for (let j = -1; j <= 1 && !below; j++) {
          const l = grid5.get(`${cx + i}:${cz + j}`);
          if (l) for (let k = 0; k < l.length; k += 3) if (Math.hypot(l[k]! - lo[0]!, l[k + 2]! - lo[2]!) < R && l[k + 1]! < lo[1]! - 1e-4) { below = true; break; }
        }
        if (below || lo[1]! > c.baseY + 0.03 || doors.some((d) => Math.hypot(lo[0]! - d.x, lo[2]! + d.y) < 0.3)) continue; // (the threshold of a door or garage stands at the floor line; the stoop and the foundation beside it stand in front of it)
        bottoms++;
        const g = at(lo[0]!, -lo[2]!);
        if (lo[1]! <= g + 0.003) onGround++;
        expect(lo[1]!, `cell ${c.q} level ${c.level}: a wall face ends ${(lo[1]! - g).toFixed(3)} over the ground`).toBeLessThanOrEqual(g + 0.003);
      }
    }
    expect(bottoms).toBeGreaterThan(1000);
    expect(onGround).toBe(bottoms);
  }, 300000);

  it('no window glass sits below the ground, and no door or garage opening starts under it', () => {
    let panes = 0, raised = 0, openings = 0;
    for (const { w, cs, at } of each()) {
      const T = w.town as unknown as Priv, { grid, occ } = w;
      for (const c of cs) {
        const { pos, lit } = c.geo;
        for (let i = 0; i < pos.length / 3; i++) {
          if (lit[i] === 0 || Math.abs(lit[i]!) > 1) continue; // (glass: lit is a switch-on threshold, 0.1 to 1, negative for a shop)
          panes++;
          expect(pos[i * 3 + 1]!, `window glass of cell ${c.q}`).toBeGreaterThanOrEqual(at(pos[i * 3]!, -pos[i * 3 + 2]!) - 1e-4);
        }
        // Doors and garages: the opening starts at baseY + lift; sample the ground along the wall (arm of the door, independent of `footing`'s own frame maths: world positions from the quad's corners).
        const vs = [0, 1, 2, 3].map((k) => grid.quads[c.q * 4 + k]!), P = grid.positions;
        for (const d of w.data.buildings) for (const door of [d.door, d.garage]) {
          if (!door || door.q !== c.q || door.level === 1) continue;
          const pick = pickModule([0, 1, 2, 3].map((k) => occ.corner(vs[k]!, 0)) as unknown as Parameters<typeof pickModule>[0]), vid = [0, 1, 2, 3].map((k) => vs[pick.perm[k]!]!);
          const arm = [0, 1, 2, 3].find((i) => (vid[i] === door.v && vid[(i + 1) % 4] === door.n) || (vid[i] === door.n && vid[(i + 1) % 4] === door.v));
          if (arm === undefined) continue;
          const ft = T.footingOf(c.q, pick, vid, arm, d.garage === door ? arm : -1, 0);
          const lift = ft ? ft.lifts[arm]! : 0, bil = (X: number, Y: number, ax: 0 | 1) => (1 - X) * (1 - Y) * P[vid[0]! * 2 + ax]! + X * (1 - Y) * P[vid[1]! * 2 + ax]! + X * Y * P[vid[2]! * 2 + ax]! + (1 - X) * Y * P[vid[3]! * 2 + ax]!;
          const m = [[0, 0], [1, 0], [1, 1], [0, 1]], mx = (m[arm]![0]! + m[(arm + 1) % 4]![0]!) / 2, my = (m[arm]![1]! + m[(arm + 1) % 4]![1]!) / 2;
          let top = -Infinity;
          for (let s = d.garage === door ? 0.2 : 0.3; s <= (d.garage === door ? 0.75 : 0.65); s += 0.025) { const X = 0.5 + (mx - 0.5) * (s * 2 / QUAD) * 1, Y = 0.5 + (my - 0.5) * (s * 2 / QUAD) * 1; top = Math.max(top, at(bil(X, Y, 0), bil(X, Y, 1))); }
          openings++;
          if (lift > 0) raised++;
          expect(c.baseY + lift, `opening of cell ${c.q} (rise ${(top - c.baseY).toFixed(3)})`).toBeGreaterThanOrEqual(top - 0.012);
          expect(lift, 'a door is shortened by at most 10 cm, a garage by at most 15').toBeLessThanOrEqual(d.garage === door ? 0.15 : 0.1);
        }
      }
    }
    expect(panes).toBeGreaterThan(1000);
    expect(openings).toBeGreaterThan(50);
    expect(raised).toBeGreaterThan(0);
  }, 180000);

  it('door rule: never toward a road above the house; garage rule: only toward a street on the house level', () => {
    let below = 0, flush = 0, garages = 0;
    for (const { w } of each(false)) for (const b of w.data.buildings) {
      const lv = (v: number) => w.occ.level(v);
      if (b.door && b.door.level !== 1) {
        expect(lv(b.door.n), `door of ${b.id}`).toBeLessThanOrEqual(lv(b.door.v));
        if (lv(b.door.n) < lv(b.door.v)) below++; else flush++;
      }
      if (b.garage) {
        garages++;
        expect(lv(b.garage.n)).toBe(lv(b.garage.v));
        expect(lv(b.garage.from)).toBe(lv(b.garage.v));
      }
    }
    expect(flush).toBeGreaterThan(50);
    expect(below).toBeGreaterThan(0);
    expect(garages).toBeGreaterThan(0);
  });

  it('a door above a lower street gets the taller stoop (more treads), a flush door the plain one', () => {
    let tall = 0;
    for (const { w, cs } of each()) {
      const T = w.town as unknown as Priv, { grid, occ } = w;
      for (const c of cs) {
        const vs = [0, 1, 2, 3].map((k) => grid.quads[c.q * 4 + k]!);
        const pick = pickModule([0, 1, 2, 3].map((k) => occ.corner(vs[k]!, 0)) as unknown as Parameters<typeof pickModule>[0]), vid = [0, 1, 2, 3].map((k) => vs[pick.perm[k]!]!);
        const d = w.data.buildings.find((b) => b.door && b.door.q === c.q && b.door.level !== 1);
        if (!d) continue;
        const door = d.door!, arm = [0, 1, 2, 3].find((i) => (vid[i] === door.v && vid[(i + 1) % 4] === door.n) || (vid[i] === door.n && vid[(i + 1) % 4] === door.v));
        if (arm === undefined || occ.level(door.n) >= occ.level(door.v)) continue;
        const ft = T.footingOf(c.q, pick, vid, arm, -1, 0);
        expect(ft && ft.found > 0, `cell ${c.q}`).toBe(true);
        tall++;
      }
    }
    expect(tall).toBeGreaterThan(0);
  });

  it('footing is zero on level ground and a window that would be buried more than the sill allows is dropped, not squashed away', () => {
    const f = frameOf([0, 1, 2, 3]), st = [2, 0, 0, 0] as const, none = () => false;
    expect(footing([0, 0, 0, 0], f, 0, st, none, -1, -1, 0)).toEqual({ found: 0, lifts: [0, 0, 0, 0] });
    const up = footing([0, 0.325, 0.325, 0.325], f, 0, st, none, -1, -1, 0);
    expect(up.found).toBe(0.12); // (uphill: one row of stone under the floor line, cut at the ground)
    expect(Math.max(...up.lifts)).toBeGreaterThan(WINDOW_SILL);
    const down = footing([0, -0.325, -0.325, -0.325], f, 0, st, none, -1, -1, 0);
    expect(down.found).toBeGreaterThan(0.1);
  });
});
