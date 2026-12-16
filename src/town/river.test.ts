import { describe, expect, it } from 'vitest';
import { buildGrid, vertexNeighbors } from '../grid/grid';
import { BRIDGE, Occupancy, RIVER } from '../grid/occupancy';
import { DECK_H, GRID_RADIUS, GRID_SEED, LATTICE_EDGE, MAX_FLOORS, RELAX_ITERATIONS } from '../config';
import { groundTemplate } from '../theme/testing';
import { GROUND_BASE, groundStates, pickGround } from '../modules/select';
import { deriveBuildings } from './buildings';
import { astar, components } from './graph';
import { makeHeightAt } from './heights';
import { buildRoadGraph } from './roads';
import { buildWalkGraph } from './walks';

const grid = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const nbrs = vertexNeighbors(grid);
const P = grid.positions;
const centre = Array.from({ length: grid.vertexCount }, (_, v) => v).filter((v) => nbrs[v]!.length === 4 && grid.terrain[v] === 0).sort((a, b) => Math.hypot(P[a * 2]!, P[a * 2 + 1]!) - Math.hypot(P[b * 2]!, P[b * 2 + 1]!))[0]!;
/** Walk away from the centre along `first`, always taking the neighbour farthest out. */
function arm(first: number, n: number): number[] {
  const out = [first], c = (v: number) => Math.hypot(P[v * 2]! - P[centre * 2]!, P[v * 2 + 1]! - P[centre * 2 + 1]!);
  while (out.length < n) {
    const last = out[out.length - 1]!;
    const next = nbrs[last]!.filter((v) => grid.terrain[v] === 0 && c(v) > c(last) + 0.2 && v !== centre).sort((a, b) => c(b) - c(a))[0];
    if (next === undefined) break;
    out.push(next);
  }
  return out;
}
const shareQuad = (a: number, b: number) => grid.vertexQuads[centre]!.some((q) => [0, 1, 2, 3].some((k) => grid.quads[q * 4 + k] === a) && [0, 1, 2, 3].some((k) => grid.quads[q * 4 + k] === b));
const ring = nbrs[centre]!;
const opposite = (v: number) => ring.find((n) => n !== v && !shareQuad(v, n))!;
const [r0, r1] = [ring[0]!, ring.find((n) => n !== ring[0] && shareQuad(ring[0]!, n))!];
const riverArms = [...arm(r0, 5), ...arm(opposite(r0), 5)];
const roadArms = [...arm(r1, 5), ...arm(opposite(r1), 5)];

function town(river: number[], road: number[], houses: number[] = []) {
  const occ = new Occupancy(grid, MAX_FLOORS);
  for (const v of river) occ.addRiver(v);
  for (const v of road) occ.addRoad(v);
  for (const v of houses) occ.addHouse(v);
  const { buildings } = deriveBuildings(grid, occ, nbrs);
  return { occ, buildings, roads: buildRoadGraph(grid, occ, nbrs, buildings), walks: buildWalkGraph(grid, occ, nbrs, buildings) };
}
const node = (r: { vertex: number[] }, v: number) => r.vertex.indexOf(v);
const near = (g: { x: number[]; y: number[] }, v: number) => g.x.map((x, i) => [i, Math.hypot(x - P[v * 2]!, g.y[i]! - P[v * 2 + 1]!)] as const).sort((a, b) => a[1] - b[1])[0]![0];

describe('river and bridge occupancy', () => {
  it('road on river makes a bridge, river on road too; removal peels road, then water; houses refuse water', () => {
    const o = new Occupancy(grid, MAX_FLOORS);
    expect(o.addRiver(centre)).toBe(true);
    expect(o.ground(centre)).toBe(RIVER);
    expect(o.addHouse(centre)).toBe(false);
    expect(o.addRoad(centre)).toBe(true);
    expect(o.ground(centre)).toBe(BRIDGE);
    expect(o.isBridge(centre)).toBe(true);
    expect(o.removeTop(centre)).toBe(true);
    expect(o.ground(centre)).toBe(RIVER);
    expect(o.removeTop(centre)).toBe(true);
    expect(o.ground(centre)).toBe(0);
    o.addRoad(centre);
    expect(o.addRiver(centre)).toBe(true);
    expect(o.isBridge(centre)).toBe(true);
    const h = ring[0]!;
    o.addHouse(h);
    expect(o.addRiver(h)).toBe(false);
  });
});

describe('bridges connect, water does not', () => {
  const bridge = town(riverArms.concat(centre), roadArms.concat(centre));
  const noBridge = town(riverArms.concat(centre), roadArms); // the road stops at both banks
  it('the road crosses on one bridge vertex and cars can route over it', () => {
    expect(bridge.occ.isBridge(centre)).toBe(true);
    const a = node(bridge.roads, roadArms[2]!), b = node(bridge.roads, arm(opposite(r1), 3)[2]!);
    expect(a).toBeGreaterThanOrEqual(0);
    expect(astar(bridge.roads, a, b)).not.toBeNull();
    const comp = components(bridge.roads);
    expect(comp[a]).toBe(comp[b]);
  });
  it('sidewalks run over the bridge too', () => {
    const a = near(bridge.walks, roadArms[2]!), b = near(bridge.walks, arm(opposite(r1), 3)[2]!);
    expect(astar(bridge.walks, a, b)).not.toBeNull();
  });
  it('without a bridge there is no road or sidewalk path across the water', () => {
    const a = node(noBridge.roads, roadArms[2]!), b = node(noBridge.roads, arm(opposite(r1), 3)[2]!);
    expect(Math.min(a, b)).toBeGreaterThanOrEqual(0);
    expect(astar(noBridge.roads, a, b)).toBeNull();
    const wa = near(noBridge.walks, roadArms[2]!), wb = near(noBridge.walks, arm(opposite(r1), 3)[2]!);
    expect(astar(noBridge.walks, wa, wb)).toBeNull();
    // Every graph edge joins road vertices that are grid neighbours, so none can jump a river vertex.
    noBridge.roads.adj.forEach((es, i) => es.forEach((e) => expect(nbrs[noBridge.roads.vertex[i]!]).toContain(noBridge.roads.vertex[e.to])));
  });
  it('the deck rises above ground only on bridge vertices and ramps', () => {
    const h = makeHeightAt(grid, bridge.occ);
    expect(h(P[centre * 2]!, P[centre * 2 + 1]!)).toBeCloseTo(DECK_H, 5);
    const far = roadArms[4]!;
    expect(h(P[far * 2]!, P[far * 2 + 1]!)).toBe(0);
    expect(makeHeightAt(grid, noBridge.occ)(P[centre * 2]!, P[centre * 2 + 1]!)).toBe(0);
  });
});

describe('facades and water', () => {
  // Houses on every free vertex beside the river and the road, including beside the bridge.
  const road = roadArms.concat(centre), river = riverArms.concat(centre);
  const beside = [...new Set([...road, ...river].flatMap((v) => nbrs[v]!))].filter((v) => !road.includes(v) && !river.includes(v) && grid.terrain[v] === 0);
  const t = town(river, road, beside);
  it('doors and garages only face land road sidewalks, never water or a bridge deck', () => {
    const withDoor = t.buildings.filter((b) => b.door);
    expect(withDoor.length).toBeGreaterThan(3);
    for (const b of t.buildings) for (const d of [b.door, b.garage]) {
      if (!d) continue;
      expect(t.occ.hasRiver(d.n)).toBe(false);
      expect(t.occ.isLandRoad(d.n)).toBe(true);
    }
    for (const b of t.buildings) if (b.garage) expect(t.occ.isLandRoad(b.garage.from) && t.occ.isLandRoad(b.garage.to)).toBe(true);
  });
  it('a house beside water (and no road) gets no door at all', () => {
    const lone = beside.find((v) => nbrs[v]!.some((n) => river.includes(n)) && !nbrs[v]!.some((n) => road.includes(n)));
    if (lone === undefined) return;
    const only = town(river, [], [lone]);
    expect(only.buildings[0]!.door).toBeNull();
  });
  it('no parking bay sits on or beside a bridge', () => {
    for (const s of t.roads.spots) if (!s.garage) for (const n of [s.a, s.b]) expect(t.occ.isBridge(t.roads.vertex[n]!)).toBe(false);
  });
});

describe('river ground modules', () => {
  it('every one of the every ground corner combination has finite geometry, and water or road gives some', () => {
    const seen = new Set<number>();
    for (let c = 0; c < GROUND_BASE ** 4; c++) {
      const pick = pickGround(groundStates(c)), canon = pick.canon;
      if (seen.has(pick.kind)) continue; // (a template depends only on its canonical pattern)
      seen.add(pick.kind);
      const t = groundTemplate(canon);
      expect(t.pos.length).toBe(t.slot.length * 9);
      expect(t.pos.every(Number.isFinite)).toBe(true);
      expect(t.slot.length > 0).toBe(canon.some((s) => s === 2 || s === 3 || s === 4 || s === 8)); // (the sea draws nothing in a cell: the terrain mesh is the shore)
    }
  }, 300_000);
  it('water sits below ground level and banks are stone walls from ground down', () => {
    const t = groundTemplate([3, 0, 0, 0]);
    const ys = Array.from(t.pos).filter((_, i) => i % 3 === 2);
    expect(Math.min(...ys)).toBeLessThan(0);
    expect(Math.max(...ys)).toBeLessThanOrEqual(0);
  });
});
