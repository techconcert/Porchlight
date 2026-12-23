import { beforeAll, describe, expect, it } from 'vitest';
import { setTheme } from '../theme';
import { cloudTheme } from '../theme/cloud';
import { levelsFor, makeWorldGrid } from '../grid/worldgrid';
import { Occupancy } from '../grid/occupancy';
import { vertexNeighbors, type Grid } from '../grid/grid';
import { MAX_FLOORS } from '../config';
import { generateTown } from './generate';
import { canBridge, islandsOf, landingOk, snapLanding, tieBridge } from './bridges';
import { breakIsland, raiseIsland } from './islands';
import { applyIsland, applyLand, encodeIsland, unpack, type IslandState } from './islandcode';
import { buildWalkGraph } from './walks';
import { deriveBuildings } from './buildings';
import { astar, components } from './graph';
import { smoothRoute } from './walkers';

const count = (g: Grid) => new Set([...islandsOf(g)].filter((i) => i >= 0)).size;
const fresh = (g: Grid) => new Occupancy(g, MAX_FLOORS, levelsFor(g, 1));
const state = (seed: number, grid: Grid, occ: Occupancy): IslandState => ({ world: 'cloudrest', seed, gen: -1, treeSeed: seed, grid, occ, planted: new Map(), names: new Map(), signs: new Map() });
/** What main.ts does after the land changed: a new occupancy over the same grid, pruned. */
function relanded(g: Grid, old: Occupancy): Occupancy {
  const occ = fresh(g);
  occ.copyFrom(old);
  occ.prune();
  const isle = islandsOf(g);
  occ.removeBridges((b) => isle[b.a] === -1 || isle[b.b] === -1 || isle[b.a] === isle[b.b] || !occ.hasRoad(b.a) || !occ.hasRoad(b.b));
  return occ;
}
/** The open-sea vertex farthest from any land. */
function openSea(g: Grid): number {
  let best = -1, bd = 0;
  for (let v = 0; v < g.vertexCount; v++) { const d = g.boundary[v] ? 0 : g.seabed.dist(g.positions[v * 2]!, g.positions[v * 2 + 1]!); if (d > bd) { bd = d; best = v; } }
  return best;
}

describe('floating islands (#203)', () => {
  beforeAll(() => setTheme(cloudTheme));

  it('makes an archipelago of 5 to 9 islands at different heights, with open sea between', () => {
    for (const seed of [1, 7, 99, 3, 12345, 4242, 31337]) {
      const g = makeWorldGrid(seed);
      expect(count(g)).toBeGreaterThanOrEqual(5);
      expect(count(g)).toBeLessThanOrEqual(9);
      expect(new Set([...g.lift!].map((h) => h.toFixed(2))).size).toBeGreaterThan(3);
    }
  });

  it('raising land in open sea makes a new island, breaking it takes it away again, and a cut island floats on as two', () => {
    const g = makeWorldGrid(7), n = count(g), v = openSea(g);
    expect(raiseIsland(g, v)).toBe(true);
    expect(count(g)).toBe(n + 1);
    expect(g.terrain[v]).toBe(0);
    for (let i = 0; i < 6 && g.terrain[v] === 0; i++) breakIsland(g, v);
    expect(g.terrain[v]).not.toBe(0);
    // cut the biggest island along a line through its middle
    const cut = makeWorldGrid(7), m = count(cut);
    for (let y = -22; y <= 22; y += 1.2) {
      let best = -1, bd = 1.5;
      for (let u = 0; u < cut.vertexCount; u++) { const d = Math.hypot(cut.positions[u * 2]!, cut.positions[u * 2 + 1]! - y); if (cut.terrain[u] === 0 && d < bd) { bd = d; best = u; } }
      if (best >= 0) breakIsland(cut, best);
    }
    expect(count(cut)).toBeGreaterThan(m);
  });

  it('the opposite tool on the same spot undoes an edit exactly', () => {
    const g = makeWorldGrid(7), v = openSea(g), was = [...g.terrain];
    raiseIsland(g, v);
    breakIsland(g, v);
    expect([...g.terrain]).toEqual(was);
  });

  it('generates a town on every island, tied by bridges that residents can walk', () => {
    const g = makeWorldGrid(7), occ = fresh(g), nb = vertexNeighbors(g);
    generateTown(g, occ, nb, 7);
    expect(occ.sound()).toBe(true);
    const isle = islandsOf(g);
    expect(new Set(occ.bridges.flatMap((b) => [isle[b.a], isle[b.b]])).size).toBe(count(g));
    expect(occ.bridges.length).toBe(count(g) - 1);
    const walks = buildWalkGraph(g, occ, nb, deriveBuildings(g, occ, nb).buildings), comp = components(walks);
    const node = (v: number) => { let best = -1, bd = Infinity; for (let i = 0; i < walks.sidewalk; i++) { const d = Math.hypot(walks.x[i]! - g.positions[v * 2]!, walks.y[i]! - g.positions[v * 2 + 1]!); if (d < bd) { bd = d; best = i; } } return best; };
    for (const br of occ.bridges) {
      const a = node(br.a), b = node(br.b);
      expect(comp[a]).toBe(comp[b]);
      const route = smoothRoute(walks, astar(walks, a, b)!);
      // half way over the gap the walker is at the bridge's height, not on the ground far below
      const lo = Math.min(occ.groundY(br.a), occ.groundY(br.b)) - 1.3;
      expect(Math.min(...route.hs!)).toBeGreaterThan(lo);
    }
  });

  it('refuses a bridge within one island and takes a player bridge between two', () => {
    const g = makeWorldGrid(7), occ = fresh(g), isle = islandsOf(g);
    const land = [...Array(g.vertexCount).keys()].filter((v) => landingOk(g, occ, v));
    expect(canBridge(g, occ, isle, land[0]!, land.find((v) => v !== land[0] && isle[v] === isle[land[0]!])!)).toBe(false);
    let pair: [number, number] | null = null;
    for (const a of land) { for (const b of land) if (canBridge(g, occ, isle, a, b)) { pair = [a, b]; break; } if (pair) break; }
    expect(pair).not.toBeNull();
    expect(snapLanding(g, occ, isle, pair![0])).toBe(pair![0]);
    expect(tieBridge(occ, vertexNeighbors(g), pair![0], pair![1])).toBe(true);
    expect(occ.bridges).toHaveLength(1);
  });

  it('keeps land, heights, town and bridges through an island code', async () => {
    const g = makeWorldGrid(7), occ0 = fresh(g);
    generateTown(g, occ0, vertexNeighbors(g), 5);
    raiseIsland(g, openSea(g));
    let occ = relanded(g, occ0);
    breakIsland(g, occ.bridges[0]!.a);
    occ = relanded(g, occ);
    expect(occ.sound()).toBe(true);
    for (let v = 0; v < g.vertexCount; v++) if (occ.hasRoad(v)) expect(g.terrain[v]).toBe(0); // (no walk is left hanging over the clouds)
    // a stilt house out from an island's edge, then break the ground beside it: nothing unsound may stay
    for (let v = 0; v < g.vertexCount; v++) if (occ.shallow(v) && occ.addHouse(v) && v % 7 === 0) break;
    for (let v = 0, n = 0; v < g.vertexCount && n < 6; v++) if (g.terrain[v] === 0 && v % 23 === 0) { breakIsland(g, v); occ = relanded(g, occ); n++; }
    expect(occ.sound()).toBe(true);
    const code = await encodeIsland(state(7, g, occ)), u = await unpack(code);
    expect(u.arch).toBeDefined();
    const g2 = makeWorldGrid(u.seed);
    applyLand(u, g2);
    const occ2 = fresh(g2);
    applyIsland(u, state(u.seed, g2, occ2));
    expect([...g2.terrain]).toEqual([...g.terrain]);
    for (let v = 0; v < g.vertexCount; v++) { expect(occ2.raw(v)).toEqual(occ.raw(v)); expect(occ2.groundY(v)).toBeCloseTo(occ.groundY(v), 5); }
    expect(occ2.bridges).toEqual(occ.bridges);
  });

  it('loads a code from before the archipelago onto the single island', async () => {
    const g = makeWorldGrid(7, true), occ = new Occupancy(g, MAX_FLOORS, levelsFor(g, 7));
    expect(g.islands).toBeUndefined();
    generateTown(g, occ, vertexNeighbors(g), 5);
    const code = await encodeIsland({ ...state(7, g, occ), gen: 5, treeSeed: 5 }), u = await unpack(code);
    expect(u.arch).toBeUndefined();
    const g2 = makeWorldGrid(u.seed, !u.arch), occ2 = new Occupancy(g2, MAX_FLOORS, levelsFor(g2, u.seed));
    applyIsland(u, state(u.seed, g2, occ2));
    for (let v = 0; v < g.vertexCount; v++) expect(occ2.raw(v)).toEqual(occ.raw(v));
  });
});

describe('island heights after edits (#203)', () => {
  it('any ground that joins up stands at one height, so no slope or floating sliver appears', () => {
    const g = makeWorldGrid(7);
    // fill the gap between the islands a patch at a time
    for (let v = 0; v < g.vertexCount; v += 9) raiseIsland(g, v);
    for (let q = 0; q < g.quadCount; q++) {
      const hs = new Set([0, 1, 2, 3].map((k) => g.quads[q * 4 + k]!).filter((v) => g.terrain[v] === 0).map((v) => g.lift![v]));
      expect(hs.size).toBeLessThan(2);
    }
  });
});
