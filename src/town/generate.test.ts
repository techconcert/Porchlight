import { describe, expect, it } from 'vitest';
import { buildGrid, vertexNeighbors } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { GRID_RADIUS, GRID_SEED, LATTICE_EDGE, MAX_FLOORS, RELAX_ITERATIONS } from '../config';
import { deriveBuildings } from './buildings';
import { clearGenerated, generateTown } from './generate';
import type { Planted } from './props';

const grid = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const nbrs = vertexNeighbors(grid);
const V = grid.vertexCount;
const interior = Array.from({ length: V }, (_, v) => v).filter((v) => grid.terrain[v] === 0);

/** A world with a small player build: two houses, a short road, one river tile and a planted tree, all near the middle. */
function setup(withPlayer = true) {
  const occ = new Occupancy(grid, MAX_FLOORS), planted: Planted = new Map();
  const mid = interior.slice().sort((a, b) => Math.hypot(grid.positions[a * 2]!, grid.positions[a * 2 + 1]!) - Math.hypot(grid.positions[b * 2]!, grid.positions[b * 2 + 1]!));
  const c = mid[0]!, ring = nbrs[c]!;
  const player = { road: [c, ring[0]!, ring[1]!], house: [ring[2]!], river: [mid.find((v) => v !== c && !ring.includes(v) && !nbrs[v]!.some((n) => n === c || ring.includes(n)))!], tree: ring[3]! };
  if (withPlayer) {
    for (const v of player.road) occ.addRoad(v);
    for (const v of player.house) { occ.addHouse(v); occ.addHouse(v, true); }
    for (const v of player.river) occ.addRiver(v);
    planted.set(player.tree, 1);
  }
  return { occ, planted, player };
}
const snap = (occ: Occupancy, pick: (v: number) => boolean) => Array.from({ length: V }, (_, v) => v).filter(pick).map((v) => [v, occ.floors(v), occ.hasRoad(v), occ.hasRiver(v), occ.isShopCell(v, 0), occ.isShopCell(v, 1)].join(':')).join(',');
const all = (occ: Occupancy) => snap(occ, () => true);
const gen = (w: ReturnType<typeof setup>, seed: number) => generateTown(grid, w.occ, nbrs, seed);
const generated = (occ: Occupancy) => Array.from({ length: V }, (_, v) => v).filter((v) => occ.isGenerated(v));

describe('world generator (#31)', () => {
  it('is deterministic per seed, from a fresh world and after a re-roll', () => {
    const a = setup(), b = setup();
    gen(a, 7); gen(b, 7);
    expect(all(a.occ)).toBe(all(b.occ));
    expect([...a.planted]).toEqual([...b.planted]);
    clearGenerated(grid, b.occ); gen(b, 8); clearGenerated(grid, b.occ); gen(b, 7);
    expect(all(b.occ)).toBe(all(a.occ));
    expect(generated(a.occ).length).toBeGreaterThan(20);
  });

  it('never touches the player\'s cells, across re-rolls; a re-roll replaces the generated ones', () => {
    const w = setup(), before = all(w.occ), mine = (v: number) => !w.occ.isGenerated(v);
    gen(w, 1);
    const pv = [...w.player.road, ...w.player.house, ...w.player.river];
    const pSnap = snap(w.occ, (v) => pv.includes(v));
    expect(pSnap).toBe(snap(setup().occ, (v) => pv.includes(v)));
    expect(w.planted.get(w.player.tree)).toBe(1);
    expect(pv.every((v) => mine(v))).toBe(true);
    const first = generated(w.occ).join(','), firstWorld = all(w.occ);
    for (const seed of [2, 3]) {
      clearGenerated(grid, w.occ);
      expect(all(w.occ)).toBe(before); // exactly the player's world again
      gen(w, seed);
      expect(snap(w.occ, (v) => pv.includes(v))).toBe(pSnap);
      expect(w.planted.get(w.player.tree)).toBe(1);
    }
    expect(all(w.occ)).not.toBe(firstWorld);
    expect(generated(w.occ).join(',')).not.toBe(first);
  });

  it('an edit by the player turns a generated cell into the player\'s: it survives a re-roll', () => {
    const w = setup();
    gen(w, 4);
    const v = generated(w.occ).find((u) => w.occ.floors(u) > 0)!, floors = w.occ.floors(v);
    expect(w.occ.addHouse(v)).toBe(true);
    expect(w.occ.isGenerated(v)).toBe(false);
    clearGenerated(grid, w.occ);
    expect(w.occ.floors(v)).toBe(floors + 1);
    gen(w, 5);
    expect(w.occ.floors(v)).toBe(floors + 1);
  });

  it('generated roads are one network with the player\'s roads, bridging only generated water', () => {
    for (const withPlayer of [true, false]) for (const seed of [1, 2, 3, 4, 5, 6]) {
      const w = setup(withPlayer);
      gen(w, seed);
      const roads = Array.from({ length: V }, (_, v) => v).filter((v) => w.occ.hasRoad(v));
      expect(roads.length).toBeGreaterThan(5);
      const seen = new Set<number>([roads[0]!]), stack = [roads[0]!];
      while (stack.length) for (const n of nbrs[stack.pop()!]!) if (w.occ.hasRoad(n) && !seen.has(n)) { seen.add(n); stack.push(n); }
      expect(seen.size, `seed ${seed} player ${withPlayer}`).toBe(roads.length);
      for (const v of roads) if (w.occ.isBridge(v)) expect(w.occ.isGenerated(v) || w.player.river.includes(v)).toBe(true);
    }
  });

  it('follows the facade rules: every generated building beside a street has a door, and there are shops and homes', () => {
    for (const seed of [1, 2, 3]) {
      const w = setup();
      gen(w, seed);
      const { buildings } = deriveBuildings(grid, w.occ, nbrs);
      const gens = new Set(generated(w.occ));
      const street = (v: number) => nbrs[v]!.some((n) => w.occ.isLandRoad(n));
      for (const b of buildings) if (b.vertices.some((v) => gens.has(v) && street(v)) && b.cells > 0) expect(b.door, `seed ${seed} building ${b.id}`).not.toBeNull();
      expect(buildings.some((b) => b.kind === 'workplace')).toBe(true);
      expect(buildings.filter((b) => b.kind === 'home').length).toBeGreaterThan(3);
      for (const v of gens) expect(w.occ.floors(v)).toBeLessThanOrEqual(MAX_FLOORS);
    }
  });

  it('every generated building beside a street has a door, over 40 seeds (a home above a shop borrows the shop\'s door)', () => {
    let checked = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const w = setup();
      gen(w, seed);
      const { buildings } = deriveBuildings(grid, w.occ, nbrs);
      const street = (v: number) => nbrs[v]!.some((n) => w.occ.isLandRoad(n));
      for (const b of buildings) if (b.vertices.some((v) => w.occ.isGenerated(v) && street(v))) { checked++; expect(b.door, `seed ${seed} building ${b.id}`).not.toBeNull(); }
    }
    expect(checked).toBeGreaterThan(500);
  });
});
