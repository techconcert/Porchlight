import { describe, expect, it } from 'vitest';
import { buildGrid, vertexNeighbors } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { GRID_RADIUS, GRID_SEED, LATTICE_EDGE, RELAX_ITERATIONS } from '../config';
import { deriveBuildings } from './buildings';
import { astar, components, type Graph } from './graph';
import { buildRoadGraph, DEAD_END, INTERSECTION, PLAIN } from './roads';
import { buildWalkGraph } from './walks';

const grid = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const nbrs = vertexNeighbors(grid);
const interior = (v: number) => grid.terrain[v] === 0 && nbrs[v]!.every((n) => grid.terrain[n] === 0);
// A vertex with four interior neighbours, far from the boundary.
const centre = grid.positions.length && Array.from({ length: grid.vertexCount }, (_, v) => v).find((v) => interior(v) && nbrs[v]!.length === 4 && nbrs[v]!.every((n) => nbrs[n]!.every(interior)))!;
const ring = nbrs[centre]!;
// Neighbours sharing a quad with the centre are a bend; the others are opposite.
const shareQuad = (a: number, b: number) => grid.vertexQuads[centre]!.some((q) => [0, 1, 2, 3].some((k) => grid.quads[q * 4 + k] === a) && [0, 1, 2, 3].some((k) => grid.quads[q * 4 + k] === b));
const bendPair = [ring[0]!, ring.find((n) => n !== ring[0] && shareQuad(ring[0]!, n))!];
const straightPair = [ring[0]!, ring.find((n) => n !== ring[0] && !shareQuad(ring[0]!, n))!];

function town(roads: number[], houses: [number, number?][] = [], shops: number[] = []) {
  const occ = new Occupancy(grid, 3);
  for (const v of roads) occ.addRoad(v);
  for (const [v, f = 1] of houses) for (let i = 0; i < f; i++) occ.addHouse(v);
  for (const v of shops) occ.addHouse(v, true);
  const { buildings } = deriveBuildings(grid, occ, nbrs);
  return { occ, buildings, roads: buildRoadGraph(grid, occ, nbrs), walks: buildWalkGraph(grid, occ, nbrs, buildings) };
}

/** Brute-force expectation straight from occupancy: road vertices and adjacent road pairs. */
function expectMatches(roads: number[]) {
  const t = town(roads);
  expect(t.roads.vertex.slice().sort((a, b) => a - b)).toEqual([...roads].sort((a, b) => a - b));
  const want = new Set<string>();
  for (const v of roads) for (const n of nbrs[v]!) if (roads.includes(n)) want.add(`${v}>${n}`);
  const got = new Set(t.roads.adj.flatMap((es, a) => es.map((e) => `${t.roads.vertex[a]}>${t.roads.vertex[e.to]}`)));
  expect(got).toEqual(want);
  expect(t.roads.lanes.length).toBe(want.size);
  return t;
}
const kinds = (r: { kind: number[] }, k: number) => r.kind.filter((x) => x === k).length;

describe('road graph matches occupancy', () => {
  it('straight', () => {
    const t = expectMatches([centre, ...straightPair]);
    expect([kinds(t.roads, PLAIN), kinds(t.roads, DEAD_END), kinds(t.roads, INTERSECTION)]).toEqual([1, 2, 0]);
  });
  it('bend', () => {
    const t = expectMatches([centre, ...bendPair]);
    expect([kinds(t.roads, PLAIN), kinds(t.roads, DEAD_END)]).toEqual([1, 2]);
  });
  it('T', () => {
    const t = expectMatches([centre, ...ring.slice(0, 3)]);
    expect([kinds(t.roads, INTERSECTION), kinds(t.roads, DEAD_END)]).toEqual([1, 3]);
  });
  it('cross', () => {
    const t = expectMatches([centre, ...ring]);
    expect([kinds(t.roads, INTERSECTION), kinds(t.roads, DEAD_END)]).toEqual([1, 4]);
  });
  it('dead end and lone road', () => {
    const t = expectMatches([centre, ring[0]!]);
    expect(kinds(t.roads, DEAD_END)).toBe(2);
    expect(expectMatches([centre]).roads.x.length).toBe(1);
  });
  it('lanes sit to the right of travel', () => {
    const t = town([centre, ring[0]!]);
    for (const l of t.roads.lanes) {
      const [ax, ay, bx, by] = l.pts as [number, number, number, number];
      const px = t.roads.x[l.from]!, py = t.roads.y[l.from]!, qx = t.roads.x[l.to]!, qy = t.roads.y[l.to]!;
      const cross = (qx - px) * (ay - py) - (qy - py) * (ax - px);
      expect(cross).toBeLessThan(0);
      expect(Math.hypot(bx - ax - (qx - px), by - ay - (qy - py))).toBeLessThan(1e-9);
    }
  });
});

describe('buildings', () => {
  const far = grid.terrain.findIndex((_b, v) => interior(v) && !nbrs[v]!.includes(centre) && v !== centre && !ring.some((r) => nbrs[r]!.includes(v)));
  it('derives units, kinds and capacity per cell', () => {
    const a = ring[0]!;
    const t = town([], [[a, 2], [centre, 1], [far, 1]], [ring[1]!]);
    expect(t.buildings.length).toBe(3);
    const home = t.buildings.find((b) => b.vertices.includes(a))!;
    expect(home.kind).toBe('home'); // a shop next to the block never turns it into shops
    expect(home.cells).toBe(2 + 1);
    expect(home.capacity).toBe(3);
    const shop = t.buildings.find((b) => b.kind === 'workplace')!;
    expect(shop.vertices).toEqual([ring[1]!]);
    expect(shop.capacity).toBe(1);
    expect(t.buildings.find((b) => b.vertices.includes(far))!.kind).toBe('home');
  });
  it('a block of 4 houses plus 1 shop vertex gives exactly 1 shop unit, the rest homes', () => {
    const t = town([], [[ring[0]!], [ring[1]!], [ring[2]!], [centre]], [ring[3]!]);
    expect(t.buildings.filter((b) => b.kind === 'workplace').length).toBe(1);
    expect(t.buildings.filter((b) => b.kind === 'home').length).toBe(1);
    expect(t.buildings.find((b) => b.kind === 'home')!.cells).toBe(4);
    // Shopfronts only on shop cells: the occupancy flags the cell of the shop vertex alone.
    expect([ring[0]!, ring[1]!, ring[2]!, centre].some((v) => t.occ.isShopCell(v, 0))).toBe(false);
    expect(t.occ.isShopCell(ring[3]!, 0)).toBe(true);
  });
  it('a shop on the 2nd storey of a house leaves the ground floor a home', () => {
    const occ = new Occupancy(grid, 3);
    occ.addRoad(ring[1]!);
    occ.addHouse(ring[0]!);
    occ.addHouse(ring[0]!, true);
    expect(occ.isShopCell(ring[0]!, 0)).toBe(false);
    expect(occ.isShopCell(ring[0]!, 1)).toBe(true);
    const { buildings, unit } = deriveBuildings(grid, occ, nbrs);
    expect(buildings.map((b) => b.kind).sort()).toEqual(['home', 'workplace']);
    const V = grid.vertexCount;
    expect(buildings.find((b) => b.id === unit[ring[0]!])!.kind).toBe('home');
    expect(buildings.find((b) => b.id === unit[V + ring[0]!])!.kind).toBe('workplace');
    // Jobs and residents are counted per cell kind.
    expect(buildings.filter((b) => b.kind === 'home').reduce((n, b) => n + b.capacity, 0)).toBe(1);
    expect(buildings.filter((b) => b.kind === 'workplace').reduce((n, b) => n + b.capacity, 0)).toBe(1);
  });
  it('an upper-floor shop shares the door of the unit below it', () => {
    const occ = new Occupancy(grid, 3), road = ring[1]!;
    occ.addRoad(road);
    const house = nbrs[road]!.find((n) => interior(n) && !occ.hasRoad(n))!;
    occ.addHouse(house);
    occ.addHouse(house, true);
    const { buildings } = deriveBuildings(grid, occ, nbrs);
    const [home, shop] = [buildings.find((b) => b.kind === 'home')!, buildings.find((b) => b.kind === 'workplace')!];
    expect(home.door).not.toBeNull();
    expect(shop.door).toEqual(home.door);
  });
});

describe('sidewalk graph', () => {
  it('links a door on a road and routes between two houses', () => {
    // Straight road of three vertices with a house beside each end.
    const [a, b] = straightPair;
    const side = (r: number) => nbrs[r]!.find((n) => !nbrs[centre]!.includes(n) && n !== centre && ![a, b].includes(n) && interior(n))!;
    const t = town([a!, centre, b!], [[side(a!)!], [side(b!)!]]);
    const homes = t.buildings;
    expect(homes.length).toBe(2);
    const nodes = homes.map((h) => t.walks.doors.get(h.id));
    expect(nodes.every((n) => n !== undefined)).toBe(true);
    const path = astar(t.walks, nodes[0]!, nodes[1]!);
    expect(path).not.toBeNull();
    expect(path![0]).toBe(nodes[0]);
    expect(path![path!.length - 1]).toBe(nodes[1]);
  });
  it('a building with no road has no door link and no route', () => {
    const [a, b] = straightPair;
    const near = nbrs[a!]!.find((n) => n !== centre && interior(n))!;
    const lone = grid.terrain.findIndex((_x, v) => interior(v) && v !== centre && !ring.includes(v) && !nbrs[v]!.some((n) => [a, b, centre].includes(n)) && !nbrs[v]!.some((n) => nbrs[n]!.includes(near)));
    const t = town([a!, centre, b!], [[near], [lone]]);
    expect(lone).toBeGreaterThanOrEqual(0);
    const orphan = t.buildings.find((x) => x.vertices.includes(lone))!;
    const linked = t.buildings.find((x) => x !== orphan)!;
    expect(t.walks.doors.has(orphan.id)).toBe(false);
    expect(t.walks.doors.has(linked.id)).toBe(true);
  });
  it('pedestrians can cross at a cross intersection', () => {
    const t = town([centre, ...ring]);
    const comp = components(t.walks);
    expect(new Set(comp).size).toBe(1);
  });
  it('walks through quads that are entirely road', () => {
    const block = [...new Set(grid.vertexQuads[centre]!.flatMap((q) => [0, 1, 2, 3].map((k) => grid.quads[q * 4 + k]!)))];
    const t = town(block);
    const full = grid.vertexQuads[centre]!;
    expect(full.every((q) => [0, 1, 2, 3].every((k) => block.includes(grid.quads[q * 4 + k]!)))).toBe(true);
    expect(new Set(components(t.walks)).size).toBe(1);
    expect(t.walks.adj.every((es) => es.length >= 1)).toBe(true);
    // All-road quads carry no sidewalk node and so no zebra: people go around the block.
    const cs = full.map((q) => [0, 1, 2, 3].reduce((s, k) => s + grid.positions[grid.quads[q * 4 + k]! * 2]! / 4, 0));
    for (const c of cs) expect(t.walks.x.some((x) => Math.abs(x - c) < 1e-9)).toBe(false);
  });
  it('without an intersection the two sides stay separate except around dead ends', () => {
    const t = town([centre, ...straightPair]);
    expect(new Set(components(t.walks)).size).toBe(1); // wraps around both dead ends
  });
});

describe('astar', () => {
  // 0 -1- 1 -1- 2, plus a long detour 0 -5- 3 -5- 2 and an island node 4.
  const g: Graph = { x: [0, 1, 2, 1, 9], y: [0, 0, 0, 3, 9], adj: [[], [], [], [], []] };
  const both = (a: number, b: number, c: number) => { g.adj[a]!.push({ to: b, cost: c }); g.adj[b]!.push({ to: a, cost: c }); };
  both(0, 1, 1); both(1, 2, 1); both(0, 3, 3.2); both(3, 2, 3.2);
  it('finds the shortest path', () => {
    expect(astar(g, 0, 2)).toEqual([0, 1, 2]);
    expect(astar(g, 2, 2)).toEqual([2]);
  });
  it('returns null when disconnected', () => expect(astar(g, 0, 4)).toBeNull());
});
