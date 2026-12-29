import { beforeEach, describe, expect, it } from 'vitest';
import { buildGrid, locateQuad, vertexNeighbors } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { CAR_L, CAR_W, GRID_RADIUS, QUAD, GRID_SEED, LATTICE_EDGE, RELAX_ITERATIONS, SIDEWALK_W } from '../config';
import { deriveBuildings } from './buildings';
import { astar } from './graph';
import { buildRoadGraph } from './roads';
import { Traffic, carDrivers, type Car } from './traffic';
import { buildWalkGraph } from './walks';
import { Pedestrians, smoothRoute } from './walkers';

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

const dist = (px: number, py: number, L: readonly number[]) => {
  const dx = L[2]! - L[0]!, dy = L[3]! - L[1]!, t = Math.max(0, Math.min(1, ((px - L[0]!) * dx + (py - L[1]!) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - L[0]! - dx * t, py - L[1]! - dy * t);
};
/** A bay near the end of arm i (the spot whose centre is nearest to that arm's second-last vertex). */
const spotNear = (w: ReturnType<typeof cross>, v: number, skip = new Set<number>()) => [...w.roads.spots].filter((s) => !skip.has(s.key)).sort((a, b) => Math.hypot(a.x - P[v * 2]!, a.y - P[v * 2 + 1]!) - Math.hypot(b.x - P[v * 2]!, b.y - P[v * 2 + 1]!))[0]!;
const buildingNear = (w: ReturnType<typeof cross>, x: number, y: number) => [...w.buildings].sort((a, b) => Math.hypot(a.door!.x - x, a.door!.y - y) - Math.hypot(b.door!.x - x, b.door!.y - y))[0]!;
/** Park a car (key) in the bay nearest vertex v and send it to the bay nearest vertex t. */
const used = new Set<number>();
function trip(w: ReturnType<typeof cross>, tr: Traffic, key: number, v: number, t: number) {
  const s = spotNear(w, v, used);
  used.add(s.key);
  const d = spotNear(w, t, used);
  used.add(d.key);
  expect(tr.spawn(key, -9, s.x, s.y)).toBe(true);
  const car = tr.cars.get(key)!;
  car.sc = 1;
  expect(tr.plan(key, buildingNear(w, d.x, d.y).id)).not.toBeNull();
  expect(tr.depart(key)).toBe(true);
  return car;
}
beforeEach(() => used.clear());
const run = (tr: Traffic, secs: number, each?: (t: number) => void) => { for (let i = 0; i < secs * 20; i++) { tr.update(0.05); each?.(i * 0.05); } };

/** Is (x, y) on asphalt (road surface, not the sidewalk strip)? Straight from the ground template rules. */
function onAsphalt(x: number, y: number, occ: Occupancy): boolean {
  const q = locateQuad(grid, x, y);
  if (q < 0) return false;
  for (let k = 0; k < 4; k++) {
    const v = grid.quads[q * 4 + k]!;
    if (!occ.hasRoad(v)) continue;
    const c = [0, 1, 2, 3].map((i) => grid.quads[q * 4 + (k + i) % 4]!);
    // inverse of the bilinear map from corner k (u towards k+1, v towards k+3)
    let u = 0.25, vv = 0.25;
    const f = (u: number, v: number, d: number) => (1 - u) * (1 - v) * P[c[0]! * 2 + d]! + u * (1 - v) * P[c[1]! * 2 + d]! + u * v * P[c[2]! * 2 + d]! + (1 - u) * v * P[c[3]! * 2 + d]!;
    for (let it = 0; it < 12; it++) {
      const ex = x - f(u, vv, 0), ey = y - f(u, vv, 1), h = 1e-4;
      const jx = [(f(u + h, vv, 0) - f(u, vv, 0)) / h, (f(u, vv + h, 0) - f(u, vv, 0)) / h], jy = [(f(u + h, vv, 1) - f(u, vv, 1)) / h, (f(u, vv + h, 1) - f(u, vv, 1)) / h];
      const det = jx[0]! * jy[1]! - jx[1]! * jy[0]!;
      u += (ex * jy[1]! - ey * jx[1]!) / det;
      vv += (ey * jx[0]! - ex * jy[0]!) / det;
    }
    if (u < 0 || u > 0.5 || vv < 0 || vv > 0.5) continue;
    const a = !occ.hasRoad(c[1]!), b = !occ.hasRoad(c[3]!), s = 0.5 - SIDEWALK_W;
    if (a && b ? Math.hypot(u, vv) < s : a ? u < s : b ? vv < s : !(!occ.hasRoad(c[2]!) && u > s && vv > s)) return true;
  }
  return false;
}

describe('bays', () => {
  const w = cross();
  it('exist beside buildings and are marked bays only', () => expect(w.roads.spots.length).toBeGreaterThan(2));
  it('a parked car never overlaps either driving lane', () => {
    for (const s of w.roads.spots) {
      const nx = s.nx, ny = s.ny;
      for (const a of [-1, -0.5, 0, 0.5, 1]) for (const b of [-1, 1]) {
        const x = s.x + s.dx * a * CAR_L / 2 + nx * b * CAR_W / 2, y = s.y + s.dy * a * CAR_L / 2 + ny * b * CAR_W / 2;
        for (const L of w.roads.lanes) expect(dist(x, y, L.pts)).toBeGreaterThanOrEqual(CAR_W / 2 + 0.005 - 1e-9);
      }
    }
  });
  it('sit on the asphalt, off the sidewalk', () => {
    for (const s of w.roads.spots) {
      expect(onAsphalt(s.x, s.y, w.occ)).toBe(true);
      expect(onAsphalt(s.x + s.nx * (CAR_W / 2 - 0.01), s.y + s.ny * (CAR_W / 2 - 0.01), w.occ)).toBe(true);
    }
  });
  it('cars only park in bays; no bays means no car', () => {
    const tr = new Traffic(w), s = spotNear(w, arms[0]![2]!);
    expect(tr.spawn(1, -9, s.x, s.y)).toBe(true);
    const c = tr.cars.get(1)!;
    expect(w.roads.spots.some((b) => b.key === c.spot && Math.hypot(b.x - c.x, b.y - c.y) < 0.05)).toBe(true);
    const none = world([centre, ...arms.flat()]);
    expect(new Traffic(none).spawn(2, -9, 0, 0)).toBe(false);
  });
  it('a trip ends in a different, marked bay, and the first one is free again', () => {
    const tr = new Traffic(w), car = trip(w, tr, 1, arms[0]![2]!, arms[2]![2]!), from = car.spot;
    run(tr, 60);
    expect(car.state).toBe('parked');
    expect(car.spot).not.toBe(from);
    expect(w.roads.spots.some((b) => b.key === car.spot && Math.hypot(b.x - car.x, b.y - car.y) < 0.05)).toBe(true);
  });
});

describe('driving', () => {
  const w = cross();
  // Lane-keeping tolerance as a fraction of the quad edge: the corner-cut deviation scales with the grid (0.0177 QUAD at the old 1.7 quad, 0.0174 QUAD now).
  const LANE_TOL = 0.018 * QUAD;
  it('keeps to the right-hand lane', () => {
    let maxDev = 0;
    const tr = new Traffic(w), car = trip(w, tr, 1, arms[0]![2]!, arms[2]![2]!);
    let cruising = 0;
    run(tr, 40, () => {
      if (car.state !== 'drive' || car.v < 1.2 || car.zones.some((z) => car.s > z.s0 - 0.05 && car.s < z.s1 + 0.05)) return;
      cruising++;
      const near = w.roads.lanes.map((l) => ({ d: dist(car.x, car.y, l.pts), l })).sort((a, b) => a.d - b.d)[0]!;
      if (near.d >= LANE_TOL) console.log('DBG', near.d, car.s, car.v, JSON.stringify(car.zones.map((z) => [z.s0.toFixed(2), z.s1.toFixed(2)])), car.route.cum[car.route.cum.length - 1]);
      maxDev = Math.max(maxDev, near.d);
      expect(near.d).toBeLessThan(LANE_TOL);
      // the closest lane runs the way the car heads
      expect((near.l.pts[2]! - near.l.pts[0]!) * car.dx + (near.l.pts[3]! - near.l.pts[1]!) * car.dy).toBeGreaterThan(0);
    });
    expect(cruising).toBeGreaterThan(10);
    expect(maxDev / QUAD).toBeLessThan(0.0177);
  });
  it('stops at the line, goes one at a time, first come first served', () => {
    const tr = new Traffic(w), a = trip(w, tr, 1, arms[0]![2]!, arms[2]![2]!), b = trip(w, tr, 2, arms[1]![2]!, arms[3]![2]!);
    const stopOf = (c: Car) => c.stops.find((s) => s.box === centre);
    const joined: number[] = [], went: number[] = [];
    let stopped = 0;
    run(tr, 60, () => {
      for (const c of [a, b]) {
        const s = stopOf(c);
        if (!s) continue;
        if (s.joined && !joined.includes(c.id)) { joined.push(c.id); stopped += c.v < 0.1 ? 1 : 0; }
        if (s.go && !went.includes(c.id)) went.push(c.id);
      }
      expect([a, b].filter((c) => { const s = stopOf(c); return s?.go && c.s < s.exit && c.state === 'drive'; }).length).toBeLessThanOrEqual(1);
    });
    expect(joined.length).toBe(2);
    expect(stopped).toBe(2); // both were at a standstill at the line
    expect(went).toEqual(joined);
    expect([a.state, b.state]).toEqual(['parked', 'parked']);
  });
  it('a bay that goes while its car is pulling in: the car fades and takes another, nothing throws', () => {
    const own = cross(), tr = new Traffic(own), car = trip(own, tr, 1, arms[0]![2]!, arms[2]![2]!), dest = car.pending!.dest;
    const pullIn = car.zones[car.zones.length - 1]!.s0;
    while (car.s <= pullIn) tr.update(0.05);
    expect(car.state).toBe('drive');
    own.roads.spots = own.roads.spots.filter((x) => x.key !== dest); // (a house or an edit takes the bay: too late to re-route)
    tr.rebuild(new Set([1]));
    run(tr, 10);
    expect([car.state, car.pending, car.spot !== dest]).toEqual(['parked', null, true]);
  });
  it('yields to a pedestrian on the crossing, then goes on', () => {
    const tr = new Traffic(w), car = trip(w, tr, 1, arms[0]![2]!, arms[2]![2]!);
    run(tr, 3);
    const ped = { x: 0, y: 0 };
    const o = { x: 0, y: 0, z: 0, dx: 0, dy: 1, seg: 0 };
    const sPed = car.s + 0.9;
    const place = () => { tr.crossing.length = 0; Object.assign(o, { seg: 0 }); import_pose(car, sPed, o); ped.x = o.x; ped.y = o.y; tr.crossing.push(o.x, o.y); };
    place();
    run(tr, 4, place);
    expect(car.v).toBeLessThan(0.05);
    expect(sPed - car.s).toBeGreaterThan(0.15);
    const at = car.s;
    tr.crossing.length = 0;
    run(tr, 3);
    expect(car.s).toBeGreaterThan(at + 0.5);
  });
  it('lets the earliest arrival go when a car is stuck in the box (deadlock breaker)', () => {
    const tr = new Traffic(w), car = trip(w, tr, 1, arms[0]![2]!, arms[2]![2]!);
    tr.boxes.set(centre, { occ: {} as Car, queue: [], level: 0 }); // a car that never leaves
    let joined = -1, went = -1;
    run(tr, 30, (t) => {
      const s = car.stops.find((x) => x.box === centre)!;
      if (s.joined && joined < 0) joined = t;
      if (s.go && went < 0) went = t;
    });
    expect(joined).toBeGreaterThan(0);
    expect(went - joined).toBeGreaterThan(5.5);
    expect(went - joined).toBeLessThan(8);
  });
  it('re-routes around a road removed ahead; fades out and the driver walks home when there is no way', () => {
    // Loop: the cross plus a ring road joining all four arms further out.
    const link = (a: number, b: number) => { const prev = new Map<number, number>([[a, -1]]), q = [a]; while (q.length) { const v = q.shift()!; if (v === b) break; for (const n of nbrs[v]!) if (!prev.has(n) && grid.terrain[n] === 0) { prev.set(n, v); q.push(n); } } const out: number[] = []; for (let v = b; v !== -1; v = prev.get(v)!) out.push(v); return out; };
    const ang = (a: number[]) => Math.atan2(P[a[0]! * 2 + 1]! - P[centre * 2 + 1]!, P[a[0]! * 2]! - P[centre * 2]!), round = [...arms].sort((a, b) => ang(a) - ang(b));
    const ring = round.flatMap((a, i) => link(a[5]!, round[(i + 1) % 4]![5]!));
    const roads = [...new Set([centre, ...arms.flat(), ...ring])];
    const lw = world(roads, beside(roads));
    // Pick a trip whose shortest way runs through the centre (it depends on which way the bays face).
    let tr!: Traffic, car!: Car;
    search: for (const sp of lw.roads.spots) for (const b of lw.buildings) {
      tr = new Traffic(lw);
      tr.spawn(1, -9, sp.x, sp.y);
      car = tr.cars.get(1)!;
      car.sc = 1;
      if (!tr.plan(1, b.id) || !tr.depart(1)) continue;
      if (car.vf.includes(centre)) break search;
    }
    run(tr, 1);
    expect(car.vf.includes(centre)).toBe(true); // shortest way is through the centre
    // Remove the centre vertex: the only other way is round the ring.
    lw.occ.removeTop(centre);
    expect(lw.occ.hasRoad(centre)).toBe(false);
    Object.assign(lw, { roads: buildRoadGraph(grid, lw.occ, nbrs) });
    tr.rebuild(new Set([1]));
    run(tr, 1);
    expect(car.state).toBe('drive');
    expect(car.vf.includes(centre)).toBe(false);
    run(tr, 90);
    expect(car.state).toBe('parked');
    // Now every road goes while it drives again: no route, so the car fades out for good (the driver walks home).
    const car2 = tr.cars.get(1)!;
    expect(tr.plan(1, buildingNear(lw, P[arms[0]![1]! * 2]!, P[arms[0]![1]! * 2 + 1]!).id)).not.toBeNull();
    expect(tr.depart(1)).toBe(true);
    run(tr, 0.5);
    for (const v of roads) lw.occ.removeTop(v);
    Object.assign(lw, { roads: buildRoadGraph(grid, lw.occ, nbrs) });
    tr.rebuild(new Set([1]));
    run(tr, 1);
    expect(car2.dead).toBe(true);
    expect(car2.state).toBe('fade');
    run(tr, 1);
    expect(tr.cars.has(1)).toBe(false);
  });
});

describe('commuting by car', () => {
  const r = [centre, ...arms.flat()], sides = (arm: number[]) => beside(r).filter((v) => nbrs[v]!.some((n) => arm.slice(0, 7).includes(n)));
  const homes = sides(arms[0]!), shops = sides(arms[2]!).filter((v) => !homes.includes(v));
  const setup = () => {
    const w = world(r, homes, []);
    for (const v of shops) w.occ.addHouse(v, true);
    const b = deriveBuildings(grid, w.occ, nbrs).buildings;
    Object.assign(w, { buildings: b, roads: buildRoadGraph(grid, w.occ, nbrs), walks: buildWalkGraph(grid, w.occ, nbrs, b) });
    const tr = new Traffic(w), p = new Pedestrians(w, grid.vertexCount, tr);
    p.rebuild(6);
    const bays = (id: number) => { const d = w.buildings.find((b) => b.id === id)!.door!; return w.roads.spots.filter((sp) => Math.hypot(sp.x - d.x, sp.y - d.y) < 2.5).length; };
    const driver = [...p.walkers.values()].find((x) => x.work >= 0 && bays(x.home) >= 1 && bays(x.work) >= 2)!;
    expect(driver).toBeDefined();
    (p as unknown as { drivers: Set<number> }).drivers = new Set([driver.key]);
    return { w, tr, p, driver };
  };
  const run = (p: Pedestrians, tr: Traffic, hour: number, secs: number, each?: () => void) => { for (let i = 0; i < secs * 20; i++) { p.update(hour, 0.05); tr.update(0.05); each?.(); } };
  it('walks to the car, drives, parks in a bay near work and walks in; reverses in the evening', () => {
    const { tr, p, driver } = setup();
    run(p, tr, 6, 3); // the car appears in a bay by the door
    const car = tr.cars.get(driver.key)!;
    expect(car).toBeDefined();
    const home = car.spot;
    const seen = new Set<string>();
    run(p, tr, 9.5, 120, () => seen.add(driver.state));
    expect(seen.has('drive')).toBe(true);
    expect([driver.state, driver.place]).toEqual(['rest', 'work']);
    expect(car.state).toBe('parked');
    expect(car.spot).not.toBe(home);
    run(p, tr, 19, 120);
    expect([driver.state, driver.place]).toEqual(['rest', 'home']);
    expect(car.state).toBe('parked');
  });
  it('walks the whole way when there is no free bay', () => {
    const { w, tr, p, driver } = setup();
    run(p, tr, 6, 3);
    for (const s of w.roads.spots) if (![...tr.cars.values()].some((c) => c.spot === s.key)) (tr as unknown as { taken: Map<number, number> }).taken.set(s.key, -1);
    const seen = new Set<string>();
    run(p, tr, 9.5, 120, () => seen.add(driver.state));
    expect(seen.has('walk')).toBe(true);
    expect(seen.has('drive')).toBe(false);
    expect([driver.state, driver.place]).toEqual(['rest', 'work']);
  });
});

describe('ownership', () => {
  it('about one household in three owns a car, deterministic, capped, one driver per car', () => {
    const w = cross(), homes = w.buildings.filter((b) => b.kind === 'home');
    const res = homes.flatMap((b) => Array.from({ length: 8 }, (_, i) => ({ key: b.id * 16 + i, home: b.id, work: 0 })));
    const a = carDrivers(res), b = carDrivers(res), households = res.length / 2;
    expect([...a]).toEqual([...b]);
    expect(a.size).toBeGreaterThan(households / 6);
    expect(a.size).toBeLessThan(households / 2);
    expect(carDrivers(res.map((r) => ({ ...r, work: -1 }))).size).toBe(0); // nobody commutes, nobody needs a car
  });
});

describe('sidewalks', () => {
  it('walkers going door to door around bends and dead ends stay off the asphalt', () => {
    const ring = [...new Set(grid.vertexQuads[centre]!.flatMap((q) => [0, 1, 2, 3].map((k) => grid.quads[q * 4 + k]!)))].filter((v) => v !== centre);
    const roads = [...ring, ...arms[0]!.slice(0, 3)];
    const w = world(roads, beside(roads));
    const doors = w.buildings.filter((b) => w.walks.doors.has(b.id));
    expect(doors.length).toBeGreaterThan(5);
    let samples = 0, onRoad = 0, crossed = 0;
    for (const a of doors) for (const b of doors) {
      if (a === b) continue;
      const nodes = astar(w.walks, w.walks.doors.get(a.id)!, w.walks.doors.get(b.id)!);
      if (!nodes) continue;
      const r = smoothRoute(w.walks, nodes);
      for (let s = 0.15; s < r.cum[r.cum.length - 1]! - 0.15; s += 0.02) {
        const i = r.cum.findIndex((c) => c > s), t = (s - r.cum[i - 1]!) / (r.cum[i]! - r.cum[i - 1]!);
        const x = r.pts[i * 2 - 2]! + (r.pts[i * 2]! - r.pts[i * 2 - 2]!) * t, y = r.pts[i * 2 - 1]! + (r.pts[i * 2 + 1]! - r.pts[i * 2 - 1]!) * t;
        if (r.cross![i - 1]) { crossed++; continue; } // zebra crossings are on the asphalt by design
        samples++;
        if (onAsphalt(x, y, w.occ)) onRoad++;
      }
    }
    expect(samples).toBeGreaterThan(500);
    expect(crossed).toBeGreaterThan(0);
    expect(onRoad).toBe(0);
  });
  it('crossing a street costs far more than the walk round, and crossings sit at junctions', () => {
    const w = cross();
    const crossings = w.walks.adj.flatMap((es, a) => es.filter((e) => e.cross).map((e) => [a, e.to]));
    expect(crossings.length).toBeGreaterThanOrEqual(8); // two per leg side at a crossroads... at least one per leg, both ways
    for (const [a, b] of crossings) {
      const e = w.walks.adj[a!]!.find((x) => x.to === b)!;
      expect(e.cost).toBeGreaterThan(Math.hypot(w.walks.x[a!]! - w.walks.x[b!]!, w.walks.y[a!]! - w.walks.y[b!]!) * 4);
    }
  });
});

function import_pose(car: Car, s: number, o: { x: number; y: number; z: number; dx: number; dy: number; seg: number }) { poseOnRoute(car.route, s, o); }
import { poseOn as poseOnRoute } from './traffic';
