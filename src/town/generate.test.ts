import { describe, expect, it } from 'vitest';
import { buildGrid, vertexNeighbors } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { GRID_RADIUS, GRID_SEED, LATTICE_EDGE, MAX_FLOORS, RELAX_ITERATIONS } from '../config';
import { deriveBuildings } from './buildings';
import { COVER_MAX, COVER_MIN, RIVER_MAX, clearGenerated, coverage, generateTown } from './generate';
import { stairLands } from './stairs';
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
  }, 30000);

  describe('fills the island (#44)', () => {
    const island = (seed: number) => {
      const g = buildGrid({ radius: GRID_RADIUS, seed, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS }), nb = vertexNeighbors(g), o = new Occupancy(g, MAX_FLOORS);
      const t0 = performance.now();
      generateTown(g, o, nb, seed + 10);
      return { g, nb, o, ms: performance.now() - t0 };
    };
    const worlds = Array.from({ length: 10 }, (_, i) => island(i + 1));

    it('lands coverage between 0.85 and 0.90 over 10 seeds, quickly, without moving the coastline', () => {
      worlds.forEach((w, i) => {
        const c = coverage(w.g, w.o, w.nb, i + 11);
        expect(c, `seed ${i + 1}`).toBeGreaterThanOrEqual(COVER_MIN);
        expect(c, `seed ${i + 1}`).toBeLessThanOrEqual(COVER_MAX);
        expect(w.ms).toBeLessThan(2000);
      });
    });

    it('lays rivers over 5% of the land, as rivers that run from a mouth on the coast, over 10 seeds', () => {
      worlds.forEach(({ g, nb, o }, i) => {
        const land = Array.from({ length: g.vertexCount }, (_, v) => v).filter((v) => g.terrain[v] === 0 && !g.boundary[v]);
        const rivers = land.filter((v) => o.hasRiver(v));
        const share = rivers.length / land.length;
        expect(share, `seed ${i + 1}`).toBeGreaterThanOrEqual(0.05);
        expect(share, `seed ${i + 1}`).toBeLessThanOrEqual(RIVER_MAX);
        // Every connected stretch of river reaches the sea at a river mouth, and is more than a single cell.
        const left = new Set(rivers);
        while (left.size) {
          const start = left.values().next().value!, comp = [start], seen = new Set([start]);
          left.delete(start);
          for (let k = 0; k < comp.length; k++) for (const n of nb[comp[k]!]!) if (left.has(n)) { left.delete(n); seen.add(n); comp.push(n); }
          expect(comp.length, `seed ${i + 1}`).toBeGreaterThanOrEqual(8);
          expect(comp.some((v) => o.mouthSea(v) >= 0 || nb[v]!.some((n) => g.terrain[n] !== 0)), `seed ${i + 1} reaches the sea`).toBe(true);
        }
      });
    });

    it('lays a river around the player\'s build and keeps it (roads over water only as generated bridges)', () => {
      const g = worlds[2]!.g, nb = worlds[2]!.nb, o = new Occupancy(g, MAX_FLOORS);
      const land = Array.from({ length: g.vertexCount }, (_, v) => v).filter((v) => o.buildable(v)).sort((a, b) => Math.hypot(g.positions[a * 2]!, g.positions[a * 2 + 1]!) - Math.hypot(g.positions[b * 2]!, g.positions[b * 2 + 1]!));
      const mine = [land[0]!, land[1]!, land[5]!];
      o.addRoad(mine[0]!); o.addHouse(mine[1]!); o.addRiver(mine[2]!);
      const snapMine = () => mine.map((v) => [o.floors(v), o.hasRoad(v), o.hasRiver(v), o.isGenerated(v)].join(':')).join(',');
      const before = snapMine();
      generateTown(g, o, nb, 22);
      expect(snapMine()).toBe(before);
      const n = land.filter((v) => o.hasRiver(v)).length;
      expect(n / land.length).toBeGreaterThanOrEqual(0.05);
    });

    it('builds in the shallows only stilt houses and piers, never in deep water or on the rim, and joins every pier to a land street', () => {
      let stilts = 0, piers = 0;
      for (const { g, nb, o } of worlds) {
        for (let v = 0; v < g.vertexCount; v++) {
          if (g.terrain[v] === 0) continue;
          expect(o.hasRoad(v) || o.hasRiver(v)).toBe(false);
          if (o.floors(v) > 0 || o.hasPier(v)) { expect(g.terrain[v]).toBe(1); expect(g.boundary[v]).toBe(0); }
          if (o.floors(v) > 0) { expect(o.stilted(v, 0)).toBe(true); stilts++; }
          if (o.hasPier(v)) piers++;
        }
        const piersAt = Array.from({ length: g.vertexCount }, (_, v) => v).filter((v) => o.hasPier(v));
        const seen = new Set<number>(), stack = piersAt.filter((v) => nb[v]!.some((n) => o.isLandRoad(n)));
        stack.forEach((v) => seen.add(v));
        while (stack.length) for (const n of nb[stack.pop()!]!) if (o.hasPier(n) && !seen.has(n)) { seen.add(n); stack.push(n); }
        expect(seen.size).toBe(piersAt.length);
      }
      expect(stilts).toBeGreaterThan(30);
      expect(piers).toBeGreaterThan(30);
    });

    it('gives every generated stilt house a door whose stair lands on the deck', () => {
      for (const { g, nb, o } of worlds) {
        const { buildings } = deriveBuildings(g, o, nb);
        for (const b of buildings) {
          const wet = b.vertices.filter((v) => g.terrain[v] !== 0);
          if (!wet.length) continue;
          expect(b.door, `building ${b.id}`).not.toBeNull();
          if (b.door!.level === 1) {
            const { q, v, n } = b.door!, k = [0, 1, 2, 3].find((i) => g.quads[q * 4 + i] === v)!, kn = [0, 1, 2, 3].find((i) => g.quads[q * 4 + i] === n)!;
            expect(stairLands(g, o, q, k, kn)).toBe(true);
          }
        }
      }
    });

    it('keeps the player\'s builds and is deterministic per seed', () => {
      const g = worlds[0]!.g, nb = worlds[0]!.nb, o = new Occupancy(g, MAX_FLOORS);
      const land = Array.from({ length: g.vertexCount }, (_, v) => v).filter((v) => o.buildable(v)).sort((a, b) => Math.hypot(g.positions[a * 2]!, g.positions[a * 2 + 1]!) - Math.hypot(g.positions[b * 2]!, g.positions[b * 2 + 1]!));
      const mine = [land[0]!, land[1]!, land[5]!];
      o.addRoad(mine[0]!); o.addHouse(mine[1]!); o.addHouse(mine[2]!); o.addHouse(mine[2]!);
      const snapMine = () => mine.map((v) => [o.floors(v), o.hasRoad(v)].join(':')).join(',');
      const before = snapMine();
      generateTown(g, o, nb, 21);
      expect(snapMine()).toBe(before);
      const a = Array.from({ length: g.vertexCount }, (_, v) => `${o.floors(v)}${o.hasRoad(v) ? 'r' : ''}${o.hasPier(v) ? 'p' : ''}`).join(',');
      clearGenerated(g, o); generateTown(g, o, nb, 21);
      expect(Array.from({ length: g.vertexCount }, (_, v) => `${o.floors(v)}${o.hasRoad(v) ? 'r' : ''}${o.hasPier(v) ? 'p' : ''}`).join(',')).toBe(a);
      expect(snapMine()).toBe(before);
    });
  });
});
