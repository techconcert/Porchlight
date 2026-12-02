import { centreVertex } from '../grid/testing';
import { describe, expect, it } from 'vitest';
import { buildGrid, vertexNeighbors } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { GRID_RADIUS, GRID_SEED, LATTICE_EDGE, RELAX_ITERATIONS } from '../config';
import { deriveBuildings } from './buildings';
import { LAMP_DOOR_GAP, LAMP_GAP, canPlant, canopyGap, canopyRadius, clump, clusterSpots, inCell, placeProps, prunePlanted, treeClear, type Planted } from './props';
import { clearGenerated, generateTown } from './generate';
import { MAX_FLOORS } from '../config';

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
    const gardenAt = new Set(props.gardens.map(onVertex));
    for (const v of [...new Set(props.trees.map((t) => t.v)), ...gardenAt]) {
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
    const t = props.trees[Math.floor(props.trees.length / 2)]!, v = t.v;
    occ.addHouse(v);
    const after = make(occ).props;
    expect(after.trees.some((u) => u.v === v)).toBe(false);
    const ring = new Set([v, ...nbrs[v]!]);
    const far = (a: typeof props.trees) => JSON.stringify(a.filter((u) => !ring.has(u.v)));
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
    const o = new Occupancy(grid, 3), w = centreVertex(grid);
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

describe('tree clusters (#41)', () => {
  /** Smallest world distance from a tree centre to a blocker: any built or paved vertex, garden, shore (non-land) vertex or the rim. */
  const CLEAR = 0.8;
  const world = (seed: number) => {
    const g = buildGrid({ radius: GRID_RADIUS, seed, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS }), nb = vertexNeighbors(g), o = new Occupancy(g, MAX_FLOORS);
    // A player river tile and road near the middle, then the generator's town: every kind of blocker.
    const land = Array.from({ length: g.vertexCount }, (_, v) => v).filter((v) => g.terrain[v] === 0).sort((a, b) => Math.hypot(g.positions[a * 2]!, g.positions[a * 2 + 1]!) - Math.hypot(g.positions[b * 2]!, g.positions[b * 2 + 1]!));
    o.addRoad(land[0]!);
    generateTown(g, o, nb, seed);
    const { buildings } = deriveBuildings(g, o, nb);
    return { g, nb, o, buildings, props: placeProps(g, o, nb, buildings, new Map(), seed) };
  };
  const nearest = (g: typeof grid, x: number, y: number, bad: (v: number) => boolean) => { let d = Infinity; for (let v = 0; v < g.vertexCount; v++) if (bad(v)) d = Math.min(d, Math.hypot(g.positions[v * 2]! - x, g.positions[v * 2 + 1]! - y)); return d; };

  it('keeps every tree clear of buildings, roads, sidewalks, rivers, bridges, gardens, courtyards and the shore, over 20 seeds', () => {
    let total = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const { g, o, props: ps } = world(seed), onG = new Set(ps.gardens.map((p) => p.v)), court = new Set(ps.courtyards.flat());
      expect(ps.trees.length, `seed ${seed}`).toBeGreaterThan(3); // rivers take 11% of the land inside the coverage band, so some seeds have little meadow left
      for (const t of ps.trees) {
        if (court.has(t.v)) continue; // courtyard bushes live inside their own enclosure
        total++;
        expect(nearest(g, t.x, t.y, (v) => o.floors(v) > 0 || o.ground(v) !== 0 || onG.has(v) || g.terrain[v] !== 0 || g.boundary[v] === 1), `seed ${seed} tree ${t.v}`).toBeGreaterThanOrEqual(CLEAR);
      }
    }
    expect(total).toBeGreaterThan(200);
  }, 60000);
  it('is deterministic per seed and differs between seeds', () => {
    const a = world(3).props, b = world(3).props, c = world(4).props;
    expect(JSON.stringify(a.trees)).toBe(JSON.stringify(b.trees));
    expect(JSON.stringify(a.trees)).not.toBe(JSON.stringify(c.trees));
    const spots = clusterSpots(grid, nbrs, 9);
    expect(JSON.stringify([...spots])).toBe(JSON.stringify([...clusterSpots(buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS }), nbrs, 9)]));
  }, 60000);
  it('makes groves: clumps of 3 to 4 trees on well-spaced vertices, in a range of spacings, sizes and kinds, canopies overlapping by at most a quarter radius', () => {
    const spots = clusterSpots(grid, nbrs, 5), ids = [...spots.keys()];
    expect(ids.length).toBeGreaterThan(30);
    const dist = (a: number, b: number) => Math.hypot(P[a * 2]! - P[b * 2]!, P[a * 2 + 1]! - P[b * 2 + 1]!);
    const nn = ids.map((a) => Math.min(...ids.filter((b) => b !== a).map((b) => dist(a, b))));
    expect(Math.min(...nn)).toBeGreaterThanOrEqual(1.6 - 1e-9); // Poisson-disc: never closer than the smallest spacing
    expect(Math.max(...nn) - Math.min(...nn)).toBeGreaterThan(0.5); // spacing varies between clusters
    expect(ids.filter((_, i) => nn[i]! < 5).length / ids.length).toBeGreaterThan(0.8); // almost all have a neighbour close by: no lone clumps
    const trees = ids.flatMap((v) => spots.get(v)!.map((t) => ({ v, ...t })));
    for (const v of ids) { const g = spots.get(v)!; expect(g.length).toBeGreaterThanOrEqual(3); expect(g.length).toBeLessThanOrEqual(4); }
    for (let i = 0; i < trees.length; i++) {
      expect(inCell(grid, trees[i]!.v, trees[i]!.x, trees[i]!.y)).toBe(true);
      for (let j = 0; j < i; j++) expect(Math.hypot(trees[i]!.x - trees[j]!.x, trees[i]!.y - trees[j]!.y)).toBeGreaterThanOrEqual(canopyGap(canopyRadius(trees[i]!), canopyRadius(trees[j]!)) - 1e-9);
    }
    expect(new Set(trees.map((s) => s.size)).size).toBe(3);
    expect(new Set(trees.map((s) => s.kind)).size).toBe(3);
  });
  it('building or demolishing nearby removes and restores only the trees it touches', () => {
    const { occ: o } = village(), seed = 2;
    const place = () => { const { buildings } = deriveBuildings(grid, o, nbrs); return placeProps(grid, o, nbrs, buildings, new Map(), seed); };
    const before = place(), t = before.trees.filter((u) => treeClear(grid, o, nbrs, u.v))[Math.floor(before.trees.length / 3)]!;
    const n = nbrs[t.v]!.find((u) => o.ground(u) === 0 && o.floors(u) === 0)!;
    o.addHouse(n);
    const after = place(), ring = new Set([t.v, n, ...nbrs[n]!, ...nbrs[t.v]!]);
    expect(after.trees.some((u) => u.v === t.v)).toBe(false); // the neighbour is built: the tree is no longer one vertex clear
    expect(after.trees.every((u) => treeClear(grid, o, nbrs, u.v) || (u.kind !== undefined && o.floors(u.v) === 0))).toBe(true);
    const far = (ps: typeof before) => JSON.stringify(ps.trees.filter((u) => ![...ring].some((r) => nbrs[r]!.includes(u.v) || r === u.v)));
    expect(far(after)).toBe(far(before));
    o.removeTop(n);
    expect(JSON.stringify(place().trees)).toBe(JSON.stringify(before.trees));
    clearGenerated(grid, o);
  });
  it('a planted vertex holds a clump of 3 to 5 trees inside its own dual cell, around (not on) the centre, deterministic, with canopies overlapping by at most a quarter radius', () => {
    const { occ: o } = village(), { props: ps } = make(o);
    const start = Array.from({ length: grid.vertexCount }, (_, v) => v).filter((v) => canPlant(grid, o, nbrs, ps, v));
    expect(start.length).toBeGreaterThan(40);
    let offCentre = 0, kinds = new Set<number>(), sizes = new Set<number>(), total = 0;
    for (const v of start.slice(0, 60)) {
      const planted: Planted = new Map([[v, (v % 3) as 0 | 1 | 2]]);
      const { buildings } = deriveBuildings(grid, o, nbrs), mine = placeProps(grid, o, nbrs, buildings, planted).trees.filter((t) => t.v === v);
      expect(JSON.stringify(mine)).toBe(JSON.stringify(placeProps(grid, o, nbrs, buildings, planted).trees.filter((t) => t.v === v)));
      expect(mine.length).toBeGreaterThanOrEqual(3); expect(mine.length).toBeLessThanOrEqual(5);
      mine.forEach((t, i) => {
        total++; kinds.add(t.kind); sizes.add(t.size);
        expect(inCell(grid, v, t.x, t.y)).toBe(true);
        if (Math.hypot(t.x - P[v * 2]!, t.y - P[v * 2 + 1]!) > 0.1) offCentre++;
        for (let j = 0; j < i; j++) expect(Math.hypot(t.x - mine[j]!.x, t.y - mine[j]!.y)).toBeGreaterThanOrEqual(canopyGap(canopyRadius(t), canopyRadius(mine[j]!)) - 1e-9);
      });
      expect(canPlant(grid, o, nbrs, { ...ps, trees: mine }, v)).toBe(false);
    }
    expect(offCentre / total).toBeGreaterThan(0.8); // grouped around the centre, not one dead in the middle
    expect(kinds.size).toBe(3); expect(sizes.size).toBe(3);
    expect(clump(grid, nbrs, start[0]!, 91, 1, 4, 0.5)).toEqual(clump(grid, nbrs, start[0]!, 91, 1, 4, 0.5));
  });
});
