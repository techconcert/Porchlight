import { afterEach, describe, expect, it } from 'vitest';
import { buildGrid, vertexNeighbors } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { GRID_RADIUS, GRID_SEED, LATTICE_EDGE, RELAX_ITERATIONS } from '../config';
import { deriveBuildings } from './buildings';
import { buildRoadGraph } from './roads';
import { Traffic, pickKind } from './traffic';
import { setTheme, theme } from '../theme';
import type { VehicleKind } from '../theme/kits';
import { buildWalkGraph } from './walks';

const grid = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const nbrs = vertexNeighbors(grid);
const P = grid.positions;
const centre = Array.from({ length: grid.vertexCount }, (_, v) => v).filter((v) => nbrs[v]!.length === 4 && grid.terrain[v] === 0).sort((a, b) => Math.hypot(P[a * 2]!, P[a * 2 + 1]!) - Math.hypot(P[b * 2]!, P[b * 2 + 1]!))[11]!; // not the nearest: bays and sidewalks no longer depend on it (#61), but the nearest vertices have other skewed-quad cross layouts (door and garage counts, stop-line and re-route trips) that these scenario tests do not cover
/** A chain of `n` vertices leading away from `from`, starting at `first`, always stepping outward. */
function arm(first: number, n: number): number[] {
  const out = [first];
  while (out.length < n) {
    const last = out[out.length - 1]!, c = (v: number) => Math.hypot(P[v * 2]! - P[centre * 2]!, P[v * 2 + 1]! - P[centre * 2 + 1]!);
    const next = nbrs[last]!.filter((v) => grid.terrain[v] === 0 && c(v) > c(last) + 0.2 && v !== centre).sort((a, b) => c(b) - c(a))[0];
    if (next === undefined) break;
    out.push(next);
  }
  return out;
}
const arms = nbrs[centre]!.map((v) => arm(v, 10));

function world(roads: number[], houses: number[] = [], shops: number[] = []) {
  const occ = new Occupancy(grid, 3);
  for (const v of roads) occ.addRoad(v);
  for (const v of houses) occ.addHouse(v);
  for (const v of shops) occ.addHouse(v, true);
  const { buildings } = deriveBuildings(grid, occ, nbrs);
  return { occ, buildings, roads: buildRoadGraph(grid, occ, nbrs), walks: buildWalkGraph(grid, occ, nbrs, buildings) };
}
/** Houses on every free vertex beside the given road vertices. */
const beside = (roads: number[]) => [...new Set(roads.flatMap((r) => nbrs[r]!).filter((v) => !roads.includes(v) && grid.terrain[v] === 0))];
const cross = () => { const r = [centre, ...arms.flat()]; return world(r, beside(r)); };


const spotNear = (w: ReturnType<typeof cross>, v: number, skip = new Set<number>()) => [...w.roads.spots].filter((s) => !skip.has(s.key)).sort((a, b) => Math.hypot(a.x - P[v * 2]!, a.y - P[v * 2 + 1]!) - Math.hypot(b.x - P[v * 2]!, b.y - P[v * 2 + 1]!))[0]!;
const buildingNear = (w: ReturnType<typeof cross>, x: number, y: number) => [...w.buildings].sort((a, b) => Math.hypot(a.door!.x - x, a.door!.y - y) - Math.hypot(b.door!.x - x, b.door!.y - y))[0]!;

const flyer = (speed: number): VehicleKind => ({ id: 'balloon', build: () => undefined, share: 10, speed, travelHeight: 1.5, parks: false });
const bay = theme();
afterEach(() => setTheme(bay));

/** One car of kind `kind` on a trip across the junction; returns it and the seconds until it is parked again. */
function tripOf(kind: number): { car: ReturnType<Traffic['cars']['get']> & object; secs: number; waited: number } {
  const w = cross(), tr = new Traffic(w), s = spotNear(w, arms[0]![2]!), d = spotNear(w, arms[2]![2]!, new Set([s.key]));
  expect(tr.spawn(1, -9, s.x, s.y)).toBe(true);
  const car = tr.cars.get(1)!;
  car.kind = kind;
  car.sc = 1;
  expect(tr.plan(1, buildingNear(w, d.x, d.y).id)).not.toBeNull();
  expect(tr.depart(1)).toBe(true);
  expect(car.stops.length).toBeGreaterThan(0);
  let secs = 0;
  while (car.state !== 'parked' && secs < 120) { tr.update(0.05); secs += 0.05; }
  return { car, secs, waited: car.stops.reduce((a, st) => a + st.wait, 0) };
}

describe('mobility kit (R9-TS-07)', () => {
  it('the Bay has hatch and van, and the share pick matches Release 8 (a van when hash % 4 is 0)', () => {
    expect(bay.mobility.vehicles.map((v) => v.id)).toEqual(['hatch', 'van']);
    for (let h = 0; h < 400; h++) expect(pickKind(bay.mobility.vehicles, h)).toBe(h % 4 === 0 ? 1 : 0);
  });
  it('shares drive the pick for three kinds', () => {
    const v = [{ share: 50 }, { share: 30 }, { share: 20 }], n = [0, 0, 0];
    for (let h = 0; h < 1000; h++) n[pickKind(v, h)]!++;
    expect(n).toEqual([500, 300, 200]);
  });
  it('a flying kind with travel height and no parking drives the road graph, stops at the junction and hides in its bay', () => {
    const ground = tripOf(0);
    setTheme({ ...bay, mobility: { vehicles: [...bay.mobility.vehicles, flyer(1)] } });
    const air = tripOf(2);
    expect(air.car.state).toBe('parked');
    expect(air.car.sc).toBe(0); // out of sight while it waits
    expect(air.waited).toBeGreaterThan(0.6); // all-way stop at the junction
    expect(air.secs).toBeCloseTo(ground.secs, 1); // same speed, same road
  });
  it('the speed factor scales the cruise speed', () => {
    const slow = tripOf(0).secs;
    setTheme({ ...bay, mobility: { vehicles: [...bay.mobility.vehicles, flyer(2)] } });
    expect(tripOf(2).secs).toBeLessThan(slow * 0.8);
  });
});
