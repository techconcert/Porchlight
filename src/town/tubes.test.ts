import { afterEach, describe, expect, it } from 'vitest';
import { FLOOR_HEIGHT, GRID_RADIUS, GRID_SEED, LATTICE_EDGE, MAX_FLOORS, RELAX_ITERATIONS } from '../config';
import { buildGrid, vertexNeighbors, type Grid } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { makeTerrain } from '../grid/terrain';
import { setTheme } from '../theme';
import { bayTheme } from '../theme/bay';
import { astar, levelOf } from './graph';
import { deriveBuildings } from './buildings';
import { buildWalkGraph } from './walks';
import { generateTown } from './generate';
import { applyIsland, encodeIsland, unpack, type IslandState } from './islandcode';

const grid: Grid = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const nbrs = vertexNeighbors(grid);
const withTubes = { ...bayTheme, build: { ...bayTheme.build, tubes: { maxLevel: 3, acrylic: 0xbfe9f0, steel: 0x5f6b73 } } };
afterEach(() => setTheme(bayTheme));

/** Home H (one storey, on a street), tower T (3 storeys, on the street), workplace W (3 storeys of shop, on no street) joined to T by a level-3 tube over one free vertex. */
function scene() {
  const occ = new Occupancy(grid, MAX_FLOORS);
  const land = (v: number) => grid.terrain[v] === 0 && occ.buildable(v);
  const apart = (a: number, b: number) => a !== b && !nbrs[a]!.includes(b);
  for (let c = 0; c < grid.vertexCount; c++) {
    if (!land(c) || nbrs[c]!.length !== 4 || !nbrs[c]!.every(land)) continue;
    const [n1, n2] = nbrs[c]!, roads = [c, ...nbrs[c]!];
    for (const h of nbrs[n1!]!) for (const t of nbrs[n2!]!) {
      if (!land(h) || !land(t) || roads.includes(h) || roads.includes(t) || !apart(h, t)) continue;
      for (const p of nbrs[t]!) {
        if (!land(p) || roads.includes(p) || p === h) continue;
        for (const w of nbrs[p]!) {
          if (!land(w) || roads.includes(w) || !apart(w, t) || !apart(w, h) || w === p || nbrs[w]!.some((n) => roads.includes(n))) continue;
          for (const r of roads) occ.addRoad(r);
          occ.addHouse(h);
          for (let i = 0; i < 3; i++) { occ.addHouse(t); occ.addHouse(w, true); }
          if (!occ.addTube(t, 2, 3) || !occ.addTube(p, 2, 3) || !occ.addTube(w, 2, 3)) throw new Error('tube refused');
          return { occ, h, t, w, p };
        }
      }
    }
  }
  throw new Error('no site');
}
const graph = (occ: Occupancy) => { const { buildings } = deriveBuildings(grid, occ, nbrs); return { buildings, g: buildWalkGraph(grid, occ, nbrs, buildings) }; };

describe('tube layers (R13, #140)', () => {
  it('a level-1 home reaches a level-3 workplace by a lift, a level-3 tube and a lift', () => {
    const { occ, h, w } = scene(), { buildings, g } = graph(occ);
    const home = buildings.find((b) => b.vertices.includes(h))!, work = buildings.find((b) => b.vertices.includes(w))!;
    expect(work.door).toBeNull(); // (no street: only the tube leads in)
    const a = g.doors.get(home.id)!, b = g.doors.get(work.id)!;
    expect(a).toBeDefined(); expect(b).toBeDefined();
    const path = astar(g, a, b, { levelCost: g.levelCost })!;
    expect(path).not.toBeNull();
    const levels = path.map((n) => levelOf(g, n));
    expect(Math.max(...levels)).toBe(2); // (storey index 2 = level 3)
    expect(path.filter((n) => levelOf(g, n) === 2).length).toBeGreaterThanOrEqual(4); // (landing, tube nodes, landing)
    expect(levels[levels.length - 1]).toBe(0);
    expect(g.lift!.length).toBe(g.x.length);
  });
  it('without the tube the workplace cannot be reached; the graph is deterministic', () => {
    const s = scene(), { buildings, g } = graph(s.occ), g2 = graph(s.occ).g;
    expect(JSON.stringify(g.adj)).toBe(JSON.stringify(g2.adj));
    const home = buildings.find((x) => x.vertices.includes(s.h))!;
    s.occ.removeTube(s.p);
    const bare = graph(s.occ);
    const w2 = bare.buildings.find((x) => x.vertices.includes(s.w))!;
    const from = bare.g.doors.get(bare.buildings.find((x) => x.vertices.includes(s.h))!.id)!, to = bare.g.doors.get(w2.id);
    expect(from).toBeDefined();
    expect(to === undefined || astar(bare.g, from, to, { levelCost: bare.g.levelCost }) === null).toBe(true);
    expect(astar(graph(s.occ).g, g.doors.get(home.id)!, g.doors.get(buildings.find((x) => x.vertices.includes(s.w))!.id)!, { levelCost: g.levelCost })).toBeNull();
  });
  it('tubes keep to their storeys: crossing at different levels is allowed, building under one is allowed, a road under a ground tube is not', () => {
    const { occ, p } = scene();
    expect(occ.addTube(p, 0, 3)).toBe(true);
    expect(occ.canAdd(p, 'road')).toBe(false);
    expect(occ.addTube(p, 1, 3)).toBe(true);
    expect(occ.tubeMask(p)).toBe(0b111);
    expect(occ.addTube(p, 3, 3)).toBe(false); // (beyond the picker)
    occ.removeTube(p);
    expect(occ.tubeMask(p)).toBe(0b011);
  });
  it('a graph without tubes is the Bay graph: no lift, no level cost', () => {
    const occ = new Occupancy(grid, MAX_FLOORS);
    occ.addRoad(nbrs[0]!.length ? 0 : 0);
    const { g } = graph(occ);
    expect(g.lift).toBeUndefined();
    expect(g.levelCost).toBeUndefined();
  });
  it('island codes carry tubes and load back exactly; a code without tubes loads in a tube world', async () => {
    setTheme(withTubes);
    const { occ } = scene();
    const state = (o: Occupancy): IslandState => ({ seed: GRID_SEED, gen: -1, treeSeed: GRID_SEED, grid, occ: o, planted: new Map(), names: new Map(), signs: new Map() });
    const code = await encodeIsland(state(occ));
    const back = state(new Occupancy(grid, MAX_FLOORS, makeTerrain(grid, GRID_SEED)));
    applyIsland(await unpack(code), back);
    expect(back.occ.tubeList()).toEqual(occ.tubeList());
    expect(await encodeIsland(back)).toBe(code);
    // a code made with no tubes (the Bay's, or any old one) is unchanged by the tube world and loads without tubes
    const plain = new Occupancy(grid, MAX_FLOORS, makeTerrain(grid, GRID_SEED));
    const bareCode = await encodeIsland(state(plain)), bare = state(new Occupancy(grid, MAX_FLOORS, makeTerrain(grid, GRID_SEED)));
    applyIsland(await unpack(bareCode), bare);
    expect(bare.occ.tubeList()).toEqual([]);
    setTheme(bayTheme);
    expect(await encodeIsland(state(plain))).toBe(bareCode);
  });
  it('every town the editor can leave loads again, also with a house over a ground tube or a storey gone that a tube ran through', async () => {
    setTheme(withTubes);
    const state = (o: Occupancy): IslandState => ({ seed: GRID_SEED, gen: -1, treeSeed: GRID_SEED, grid, occ: o, planted: new Map(), names: new Map(), signs: new Map() });
    const fresh = () => new Occupancy(grid, MAX_FLOORS, makeTerrain(grid, GRID_SEED));
    const occ = fresh();
    const [a, b] = Array.from({ length: grid.vertexCount }, (_, v) => v).filter((v) => occ.canAddTube(v, 0, 3) && occ.canAdd(v, 'house'));
    occ.addTube(a!, 0, 3);
    expect(occ.addHouse(a!)).toBe(true);
    occ.addHouse(b!); occ.addHouse(b!); occ.addHouse(b!);
    expect(occ.addTube(b!, 1, 3)).toBe(true);
    expect(occ.removeAt(b!, 1)).toBe(true);
    const code = await encodeIsland(state(occ)), back = state(fresh());
    applyIsland(await unpack(code), back);
    expect(back.occ.tubeList()).toEqual(occ.tubeList());
    expect(await encodeIsland(back)).toBe(code);
  });
  it('bench: 200 routes on a generated town with tubes stay in the sim budget', () => {
    const occ = new Occupancy(grid, MAX_FLOORS, makeTerrain(grid, GRID_SEED));
    generateTown(grid, occ, nbrs, 7);
    let { buildings } = deriveBuildings(grid, occ, nbrs);
    for (let v = 0; v < grid.vertexCount; v++) {
      if (occ.floors(v) || occ.hasRoad(v) || occ.hasRiver(v) || !occ.buildable(v)) continue;
      const near = new Set(nbrs[v]!.filter((n) => occ.floors(n) >= 2));
      if (near.size >= 2) occ.addTube(v, 1, 3);
    }
    buildings = deriveBuildings(grid, occ, nbrs).buildings;
    const t0 = performance.now();
    const g = buildWalkGraph(grid, occ, nbrs, buildings);
    const tBuild = performance.now() - t0;
    const doors = [...g.doors.values()];
    let found = 0;
    const t1 = performance.now();
    for (let i = 0; i < 200; i++) if (astar(g, doors[(i * 7919) % doors.length]!, doors[(i * 104729 + 13) % doors.length]!, { levelCost: g.levelCost })) found++;
    const per = (performance.now() - t1) / 200;
    console.log(`tubes bench: ${doors.length} doors, ${g.x.length} nodes, ${occ.tubeList().length} tube vertices, graph ${tBuild.toFixed(1)} ms, 200 routes ${(per * 200).toFixed(0)} ms (${per.toFixed(2)} ms each), found ${found}`);
    expect(found).toBeGreaterThan(0);
    expect(per).toBeLessThan(8);
  });
});

import { smoothRoute } from './walkers';
describe('tube routes', () => {
  it('a route over the level-3 tube stands at the level-3 storey line and returns to the ground', () => {
    const { occ, h, w } = scene(), { buildings, g } = graph(occ);
    const a = g.doors.get(buildings.find((b) => b.vertices.includes(h))!.id)!, b = g.doors.get(buildings.find((x) => x.vertices.includes(w))!.id)!;
    const r = smoothRoute(g, astar(g, a, b, { levelCost: g.levelCost })!);
    const top = Math.max(...r.hs!);
    expect(top).toBeCloseTo(2 * FLOOR_HEIGHT, 5);
    expect(r.hs![0]).toBeCloseTo(0, 5);
    expect(r.hs![r.hs!.length - 1]).toBeCloseTo(0, 5);
    expect(r.hs!.length).toBe(r.pts.length / 2);
  });
});
