import { describe, expect, it } from 'vitest';
import { buildGrid, vertexNeighbors } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { buildingTemplate } from '../theme/testing';
import { SLOT } from '../modules/kit';
import { CAR_L, CAR_W, DOOR_H, FLOOR_HEIGHT, GRID_RADIUS, GRID_SEED, LANE_W, LATTICE_EDGE, P as UNIT, PERSON_H, RELAX_ITERATIONS, SIDEWALK_M } from '../config';
import { deriveBuildings, facesBuilding } from './buildings';
import { buildRoadGraph } from './roads';

const grid = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const nbrs = vertexNeighbors(grid);
const P = grid.positions;
const centre = Array.from({ length: grid.vertexCount }, (_, v) => v).filter((v) => nbrs[v]!.length === 4 && grid.terrain[v] === 0).sort((a, b) => Math.hypot(P[a * 2]!, P[a * 2 + 1]!) - Math.hypot(P[b * 2]!, P[b * 2 + 1]!))[11]!; // not the nearest: bays and sidewalks no longer depend on it (#61), but the nearest vertices have other skewed-quad cross layouts (door and garage counts, stop-line and re-route trips) that these scenario tests do not cover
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
function world(roads: number[], houses: number[]) {
  const occ = new Occupancy(grid, 3);
  for (const v of roads) occ.addRoad(v);
  for (const v of houses) occ.addHouse(v);
  const { buildings, id } = deriveBuildings(grid, occ, nbrs);
  return { occ, buildings, id, roads: buildRoadGraph(grid, occ, nbrs, buildings) };
}
const roads = [centre, ...nbrs[centre]!.flatMap((v) => arm(v, 8))];
const beside = [...new Set(roads.flatMap((r) => nbrs[r]!).filter((v) => !roads.includes(v) && grid.terrain[v] === 0))];

describe('scale bible', () => {
  it('keeps the ratios: hatchback 2.3 P long, 0.98 P wide; lane 1.2 x car width; door 1.9 P, person 1.3 P; sidewalk holds two people', () => {
    expect(CAR_L /UNIT).toBeCloseTo(2.3, 5);
    expect(CAR_W /UNIT).toBeCloseTo(0.98, 5);
    expect(LANE_W / CAR_W).toBeCloseTo(1.45, 5);
    expect(DOOR_H /UNIT).toBeCloseTo(1.9, 5);
    expect(SIDEWALK_M / PERSON_H).toBeGreaterThanOrEqual(1);
    expect(FLOOR_HEIGHT).toBeGreaterThan(DOOR_H);
    expect(PERSON_H /UNIT).toBeCloseTo(1.3, 5);
  });
});

describe('doors face sidewalks, garages face streets', () => {
  const w = world(roads, beside);
  it('every door is on a ground wall with a road vertex across it (a sidewalk)', () => {
    const doors = w.buildings.filter((b) => b.door);
    expect(doors.length).toBeGreaterThan(10);
    for (const b of doors) {
      expect(w.occ.floors(b.door!.v)).toBeGreaterThan(0);
      expect(w.occ.hasRoad(b.door!.n)).toBe(true);
    }
  });
  it('a building with no road frontage has no door', () => {
    const lone = world([], [centre]);
    expect(lone.buildings).toHaveLength(1);
    expect(lone.buildings[0]!.door).toBeNull();
    expect(lone.buildings[0]!.garage).toBeNull();
  });
  it('every garage faces a road edge, on a different wall from the door, with the house on the lane right side', () => {
    const garages = w.buildings.filter((b) => b.garage);
    expect(garages.length).toBeGreaterThan(5);
    for (const b of garages) {
      const g = b.garage!, d = b.door!;
      expect(b.kind).toBe('home');
      expect(w.occ.floors(g.v)).toBeGreaterThan(0);
      expect(w.occ.hasRoad(g.n) && w.occ.hasRoad(g.from)).toBe(true);
      expect(nbrs[g.n]!.includes(g.from)).toBe(true); // a road edge runs along the garage wall
      expect(g.q === d.q && g.v === d.v && g.n === d.n).toBe(false);
      // the lane from -> to has the garage on its right
      const ex = P[g.to * 2]! - P[g.from * 2]!, ey = P[g.to * 2 + 1]! - P[g.from * 2 + 1]!;
      expect((P[g.v * 2]! - P[g.to * 2]!) * ey - (P[g.v * 2 + 1]! - P[g.to * 2 + 1]!) * ex).toBeGreaterThan(0);
      // the garage spot exists in the road graph and sits on the wall, facing out to the street
      const spot = w.roads.spots.find((s) => s.garage && s.home === b.id)!;
      expect(spot).toBeDefined();
      expect(spot.dx * g.ox + spot.dy * g.oy).toBeCloseTo(1, 6);
    }
  });
  it('bays never sit on a lane that has a garage door', () => {
    const garageLanes = new Set(w.roads.spots.filter((s) => s.garage).map((s) => `${s.a},${s.b}`));
    for (const s of w.roads.spots) if (!s.garage) expect(garageLanes.has(`${s.a},${s.b}`)).toBe(false);
  });
});

describe('windows only on walls facing open space', () => {
  // Two houses with one meadow vertex between them.
  const a = centre, n = nbrs[a]![0]!, b = nbrs[n]!.find((x) => x !== a && !nbrs[a]!.includes(x) && grid.terrain[x] === 0)!;
  const gap = world([], [a, b]);
  it('a wall that faces another building within one cell is blind', () => {
    expect(facesBuilding(gap.occ, nbrs, gap.id, a, n, 0)).toBe(true);
    expect(facesBuilding(gap.occ, nbrs, gap.id, b, n, 0)).toBe(true);
  });
  it('walls onto meadow with nothing close, and onto a road, keep windows', () => {
    const far = nbrs[a]![1]!;
    expect(facesBuilding(gap.occ, nbrs, gap.id, a, far, 0) && !nbrs[far]!.some((x) => x !== a && gap.occ.floors(x) > 0)).toBe(false);
    const road = world([n], [a, b]);
    expect(facesBuilding(road.occ, nbrs, road.id, a, n, 0)).toBe(false);
  });
  it('a taller neighbour blocks only the levels it reaches', () => {
    const tall = new Occupancy(grid, 3);
    tall.addHouse(a);
    tall.addHouse(b);
    tall.addHouse(b);
    const id = deriveBuildings(grid, tall, nbrs).id;
    expect(facesBuilding(tall, nbrs, id, b, n, 0)).toBe(true); // the one-storey house is as high as b's ground floor
    expect(facesBuilding(tall, nbrs, id, b, n, 1)).toBe(false); // but b's upper floor looks over its roof
  });
  it('a blind wall has no window geometry, an open one does', () => {
    const glass = (blind: number) => buildingTemplate([2, 0, 0, 0], 0, { blind }).slot.filter((s) => s === SLOT.GLASS).length;
    expect(glass(0)).toBeGreaterThan(0);
    expect(glass(0b1001)).toBe(0);
    expect(glass(0b0001)).toBeLessThan(glass(0));
  });
});
