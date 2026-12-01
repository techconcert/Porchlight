import { describe, expect, it } from 'vitest';
import { buildGrid, vertexNeighbors } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { GRID_RADIUS, GRID_SEED, LATTICE_EDGE, RELAX_ITERATIONS } from '../config';
import { deriveBuildings } from './buildings';
import { LAMP_DOOR_GAP, LAMP_GAP, canPlant, placeProps, prunePlanted, type Planted } from './props';

const grid = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const nbrs = vertexNeighbors(grid), P = grid.positions, S = LATTICE_EDGE / 2;
const near = (x: number, y: number) => { let best = -1, d = 1e9; for (let v = 0; v < grid.vertexCount; v++) { if (grid.terrain[v] !== 0 ) continue; const e = Math.hypot(P[v * 2]! - x, P[v * 2 + 1]! - y); if (e < d) { d = e; best = v; } } return best; };
const path = (from: number, to: number) => { const prev = new Map<number, number>([[from, -1]]), q = [from]; while (q.length) { const v = q.shift()!; if (v === to) break; for (const n of nbrs[v]!) if (!prev.has(n) && grid.terrain[n] === 0) { prev.set(n, v); q.push(n); } } const out: number[] = []; for (let v = to; v !== -1; v = prev.get(v)!) out.push(v); return out; };

/** A village: a crossroads with houses (some two floors, a shop) on both sides, a river corner, and a lot of free meadow. */
function village() {
  const occ = new Occupancy(grid, 3);
  const road = new Set([...path(near(-8 * S, 0), near(8 * S, 0)), ...path(near(0, -7 * S), near(0, 7 * S))]);
  for (const v of road) occ.addRoad(v);
  const side = new Set<number>();
  for (const r of road) for (const n of nbrs[r]!) if (!road.has(n) && grid.terrain[n] === 0) side.add(n);
  let i = 0;
  for (const v of [...side].sort((a, b) => a - b)) { if (i++ % 4 === 3) continue; for (let f = 0; f < 1 + (v % 2); f++) occ.addHouse(v, i % 5 === 0); }
  const lake = near(-6 * S, -6 * S); occ.addRiver(lake);
  return { occ, road };
}
const make = (occ: Occupancy) => { const { buildings } = deriveBuildings(grid, occ, nbrs); return { buildings, props: placeProps(grid, occ, nbrs, buildings) }; };

describe('props: trees, gardens, lamps', () => {
  const { occ } = village(), { buildings, props } = make(occ);
  const onVertex = (p: { x: number; y: number }) => { let best = -1, d = 1e9; for (let v = 0; v < grid.vertexCount; v++) { const e = Math.hypot(P[v * 2]! - p.x, P[v * 2 + 1]! - p.y); if (e < d) { d = e; best = v; } } return best; };

  it('places trees and gardens only on free meadow vertices away from the rim, trees and gardens never together', () => {
    expect(props.trees.length).toBeGreaterThan(20);
    expect(props.gardens.length).toBeGreaterThan(2);
    const taken = new Set<number>();
    for (const p of [...props.trees, ...props.gardens]) {
      const v = onVertex(p);
      expect(occ.ground(v)).toBe(0);
      expect(grid.boundary[v]).toBe(0);
      expect(nbrs[v]!.every((n) => grid.terrain[n] === 0)).toBe(true);
      expect(taken.has(v)).toBe(false);
      taken.add(v);
    }
  });
  it('a garden faces a home beside it', () => {
    for (const g of props.gardens) {
      const v = onVertex(g);
      const home = nbrs[v]!.some((n) => occ.floors(n) > 0 && buildings.some((b) => b.kind === 'home' && b.vertices.includes(n)) && (P[n * 2]! - g.x) * g.dx + (P[n * 2 + 1]! - g.y) * g.dy > 0.5);
      expect(home).toBe(true);
    }
  });
  it('is deterministic, and an edit only changes the vertex and its neighbours (a building or road on a tree removes it)', () => {
    const again = make(occ).props;
    expect(JSON.stringify(again)).toBe(JSON.stringify(props));
    const t = props.trees[Math.floor(props.trees.length / 2)]!, v = onVertex(t);
    occ.addHouse(v);
    const after = make(occ).props;
    expect(after.trees.some((u) => onVertex(u) === v)).toBe(false);
    const ring = new Set([v, ...nbrs[v]!]);
    const far = (a: typeof props.trees) => JSON.stringify(a.filter((u) => !ring.has(onVertex(u))));
    expect(far(after.trees)).toBe(far(props.trees));
    expect(JSON.stringify(after.gardens.filter((g) => !ring.has(onVertex(g))))).toBe(JSON.stringify(props.gardens.filter((g) => !ring.has(onVertex(g)))));
    occ.removeTop(v);
    expect(JSON.stringify(make(occ).props)).toBe(JSON.stringify(props));
  });
  it('lamps stand against house walls on a sidewalk, spaced apart and clear of doors and garages', () => {
    const { occ: o2 } = village(), m = make(o2);
    expect(m.props.lamps.length).toBeGreaterThan(5);
    const doors = m.buildings.flatMap((b) => [b.door, b.garage]).filter((d): d is NonNullable<typeof d> => !!d);
    m.props.lamps.forEach((l, i) => {
      for (const d of doors) expect(Math.hypot(d.x - l.x, d.y - l.y)).toBeGreaterThanOrEqual(LAMP_DOOR_GAP - 1e-9);
      for (const k of m.props.lamps.slice(0, i)) expect(Math.hypot(k.x - l.x, k.y - l.y)).toBeGreaterThanOrEqual(LAMP_GAP - 1e-9);
      // On the edge between a land road vertex and a house vertex, close to the house wall.
      const ok = Array.from({ length: grid.vertexCount }, (_, r) => r).some((r) => o2.isLandRoad(r) && nbrs[r]!.some((n) => {
        if (o2.floors(n) === 0) return false;
        const dx = P[n * 2]! - P[r * 2]!, dy = P[n * 2 + 1]! - P[r * 2 + 1]!, e = Math.hypot(dx, dy), t = ((l.x - P[r * 2]!) * dx + (l.y - P[r * 2 + 1]!) * dy) / (e * e);
        return Math.abs(t * e - (e / 2 - 0.075)) < 1e-6 && Math.abs((l.x - P[r * 2]!) * dy - (l.y - P[r * 2 + 1]!) * dx) / e < 1e-6;
      }));
      expect(ok).toBe(true);
    });
  });
});

describe('planting trees', () => {
  const { occ, road } = village(), { props } = make(occ);
  const all = Array.from({ length: grid.vertexCount }, (_, v) => v);
  const ok = (v: number, o = occ, p = props) => canPlant(grid, o, nbrs, p, v);
  const empty = all.find((v) => ok(v))!;

  it('is allowed only on open meadow: not on roads, water, houses, bridges, gardens, trees or the rim', () => {
    expect(empty).toBeDefined();
    const garden = props.gardens[0]!, tree = props.trees[0]!;
    expect(ok(garden.v)).toBe(false);
    expect(ok(tree.v)).toBe(false);
    for (const v of all) {
      const g = occ.ground(v);
      if (g !== 0 || grid.terrain[v] !== 0 || nbrs[v]!.some((n) => grid.terrain[n] !== 0)) expect(ok(v)).toBe(false);
    }
    expect(all.some((v) => occ.floors(v) > 0 && !ok(v))).toBe(true);
    // A bridge is a road on water.
    const o = new Occupancy(grid, 3), w = all.find((v) => grid.terrain[v] === 0 && nbrs[v]!.every((n) => grid.terrain[n] === 0))!;
    o.addRiver(w); o.addRoad(w);
    expect(o.isBridge(w)).toBe(true);
    expect(ok(w, o, make(o).props)).toBe(false);
    expect(road.size).toBeGreaterThan(0);
  });
  it('a planted tree stands on its vertex with the chosen kind, survives edits nearby and goes when demolished', () => {
    const planted: Planted = new Map([[empty, 1]]);
    const place = (o: Occupancy) => { const { buildings } = deriveBuildings(grid, o, nbrs); return placeProps(grid, o, nbrs, buildings, planted); };
    const tree = (ps: ReturnType<typeof place>) => ps.trees.find((t) => t.v === empty);
    expect(tree(place(occ))?.kind).toBe(1);
    expect(ok(empty, occ, place(occ))).toBe(false);
    const n = nbrs[empty]!.find((u) => occ.ground(u) === 0 && grid.terrain[u] === 0)!;
    occ.addHouse(n);
    expect(tree(place(occ))?.kind).toBe(1);
    occ.removeTop(n);
    planted.delete(empty); // demolish
    expect(tree(place(occ))).toBeUndefined();
    expect(ok(empty, occ, place(occ))).toBe(true);
  });
  it('building on a planted tree removes it for good', () => {
    const planted: Planted = new Map([[empty, 2]]);
    const place = () => { const { buildings } = deriveBuildings(grid, occ, nbrs); return placeProps(grid, occ, nbrs, buildings, planted); };
    occ.addRoad(empty);
    prunePlanted(planted, place());
    expect(planted.size).toBe(0);
    occ.removeTop(empty);
    expect(place().trees.some((t) => t.v === empty && t.kind === 2)).toBe(false);
  });
});
