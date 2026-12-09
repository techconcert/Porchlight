import { describe, expect, it } from 'vitest';
import { GRID_RADIUS, GRID_SEED, LATTICE_EDGE, RELAX_ITERATIONS } from '../config';
import { buildGrid, vertexNeighbors } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { addNode, astar, link, levelOf, type Graph } from './graph';
import { buildRoadGraph } from './roads';
import { buildWalkGraph } from './walks';
import { deriveBuildings } from './buildings';

/** Two ways from 0 to 3: a short one over level 1 (nodes 1, 2: a tube) and a longer one on the ground (nodes 4, 5). Level changes at 0-1 and 2-3. */
function stacked(): Graph {
  const g: Graph = { x: [], y: [], adj: [], level: [] };
  const at: [number, number, number][] = [[0, 0, 0], [1, 1, 1], [3, 1, 1], [4, 0, 0], [1, -2, 0], [3, -2, 0]];
  for (const [x, y, l] of at) addNode(g, x, y, l);
  for (const [a, b] of [[0, 1], [1, 2], [2, 3], [0, 4], [4, 5], [5, 3]] as const) { link(g, a, b); link(g, b, a); }
  return g;
}

describe('level-ready graphs (R9-TS-14)', () => {
  it('nodes and edges carry their level', () => {
    const g = stacked();
    expect(g.level).toEqual([0, 1, 1, 0, 0, 0]);
    expect(levelOf(g, 2)).toBe(1);
    expect(g.adj[1]!.map((e) => [e.to, e.level])).toEqual([[0, 1], [2, 1]]);
    expect(g.adj[0]!.every((e) => e.level === 0)).toBe(true);
  });
  it('A* crosses levels by default, pays a cost per level change, and can stay on given levels', () => {
    const g = stacked();
    expect(astar(g, 0, 3)).toEqual([0, 1, 2, 3]);
    expect(astar(g, 0, 3, { levelCost: 0 })).toEqual([0, 1, 2, 3]);
    expect(astar(g, 0, 3, { levelCost: 10 })).toEqual([0, 4, 5, 3]); // two lifts cost more than the detour
    expect(astar(g, 0, 3, { levels: [0] })).toEqual([0, 4, 5, 3]);
    expect(astar(g, 0, 2, { levels: [0] })).toBeNull();
    expect(astar(g, 1, 2, { levels: [1] })).toEqual([1, 2]);
  });
  it('graphs without levels read as level 0 and search as before', () => {
    const g: Graph = { x: [0, 1], y: [0, 0], adj: [[{ to: 1, cost: 1 }], []] };
    expect(levelOf(g, 1)).toBe(0);
    expect(astar(g, 0, 1, { levels: [0] })).toEqual([0, 1]);
  });
  it('the road and sidewalk graphs are all on the ground', () => {
    const grid = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS }), nbrs = vertexNeighbors(grid);
    const occ = new Occupancy(grid, 3), c = Array.from({ length: grid.vertexCount }, (_, v) => v).filter((v) => grid.terrain[v] === 0 && nbrs[v]!.length === 4)[30]!;
    occ.addRoad(c);
    for (const n of nbrs[c]!) if (grid.terrain[n] === 0) { occ.addRoad(n); occ.addHouse(nbrs[n]!.find((m) => m !== c && grid.terrain[m] === 0 && !occ.hasRoad(m)) ?? n); }
    const { buildings } = deriveBuildings(grid, occ, nbrs), roads = buildRoadGraph(grid, occ, nbrs), walks = buildWalkGraph(grid, occ, nbrs, buildings);
    for (const g of [roads, walks]) {
      expect(g.x.length).toBeGreaterThan(0);
      expect(g.level).toHaveLength(g.x.length);
      expect(g.level!.every((l) => l === 0)).toBe(true);
      expect(g.adj.flat().every((e) => e.level === 0)).toBe(true);
    }
  });
});
