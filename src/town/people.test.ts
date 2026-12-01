import { describe, expect, it } from 'vitest';
import { buildGrid, vertexNeighbors } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { BUILDING_CAPACITY_CAP, GRID_RADIUS, GRID_SEED, LATTICE_EDGE, RELAX_ITERATIONS } from '../config';
import { deriveBuildings, type Building } from './buildings';
import { assignJobs, placeAt } from './jobs';
import { buildWalkGraph } from './walks';
import { Pedestrians } from './walkers';

const grid = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const nbrs = vertexNeighbors(grid);
const interior = (v: number) => grid.terrain[v] === 0 && nbrs[v]!.every((n) => grid.terrain[n] === 0);
const centre = Array.from({ length: grid.vertexCount }, (_, v) => v).find((v) => interior(v) && nbrs[v]!.length === 4 && nbrs[v]!.every((n) => nbrs[n]!.every((m) => interior(m) && nbrs[m]!.every(interior))))!;

/** The 8 vertices around `centre` (its quads' other corners), in order around the ring. */
const loop = (() => {
  const set = new Set(grid.vertexQuads[centre]!.flatMap((q) => [0, 1, 2, 3].map((k) => grid.quads[q * 4 + k]!)).filter((v) => v !== centre));
  const out = [[...set][0]!];
  while (out.length < set.size) out.push([...set].find((v) => !out.includes(v) && nbrs[v]!.includes(out[out.length - 1]!))!);
  return out;
})();
/** A vertex beside a loop vertex that is not on the loop, the centre, or next to another loop vertex's building. */
const outside = (r: number) => nbrs[r]!.find((n) => n !== centre && !loop.includes(n) && interior(n))!;

function world(roads: number[], houses: number[], shops: number[], floors = 1) {
  const occ = new Occupancy(grid, 3);
  for (const v of roads) occ.addRoad(v);
  for (const v of houses) for (let i = 0; i < floors; i++) occ.addHouse(v);
  for (const v of shops) for (let i = 0; i < floors; i++) occ.addHouse(v, true);
  const t = { occ, buildings: [] as ReturnType<typeof deriveBuildings>['buildings'], walks: null as unknown as ReturnType<typeof buildWalkGraph> };
  const refresh = () => {
    t.buildings = deriveBuildings(grid, occ, nbrs).buildings;
    t.walks = buildWalkGraph(grid, occ, nbrs, t.buildings);
  };
  refresh();
  return Object.assign(t, { refresh });
}
const bOf = (t: { buildings: Building[] }, v: number) => t.buildings.find((b) => b.vertices.includes(v))!;

describe('job assignment', () => {
  const home = outside(loop[0]!), near = outside(loop[2]!), far = outside(loop[5]!);
  it('residents = capacity, nearest job first, one job per resident', () => {
    const t = world(loop, [home], [near, far]);
    t.occ.addHouse(home);
    t.refresh();
    const h = bOf(t, home), nearJob = bOf(t, near);
    expect(h.capacity).toBe(2);
    expect(h.capacity).toBeLessThanOrEqual(BUILDING_CAPACITY_CAP);
    const res = [...assignJobs(t, new Map()).values()];
    expect(res.length).toBe(h.capacity);
    expect(new Set(res.map((r) => r.work)).size).toBe(2); // one job each: the near workplace fills (1 job), the next resident goes to the far one
    expect(res.map((r) => r.work)).toContain(nearJob.id);
    expect(res.every((r) => r.work >= 0)).toBe(true);
  });
  it('never assigns more residents than there are jobs', () => {
    const t = world(loop, [home], [near]);
    t.occ.addHouse(home);
    t.refresh();
    expect(bOf(t, home).capacity).toBe(2);
    expect([...assignJobs(t, new Map()).values()].filter((r) => r.work >= 0).length).toBe(1);
  });
  it('homes cut off from every workplace keep their residents at home', () => {
    const lone = grid.terrain.findIndex((_b, v) => interior(v) && v !== centre && !loop.includes(v) && !nbrs[v]!.some((n) => loop.includes(n) || n === centre) && !nbrs[v]!.some((n) => nbrs[n]!.some((m) => loop.includes(m))));
    const t = world(loop, [outside(loop[0]!), lone], [outside(loop[4]!)]);
    const res = assignJobs(t, new Map());
    const orphan = [...res.values()].filter((r) => r.home === bOf(t, lone).id);
    expect(orphan.length).toBe(1);
    expect(orphan[0]!.work).toBe(-1);
    expect([...res.values()].find((r) => r.home === bOf(t, outside(loop[0]!)).id)!.work).toBeGreaterThanOrEqual(0);
  });
  it('keeps valid assignments on re-run and drops invalid ones', () => {
    const h = outside(loop[0]!), nearJob = outside(loop[2]!), farJob = outside(loop[5]!);
    const first = assignJobs(world(loop, [h], [farJob]), new Map());
    const r = [...first.values()][0]!;
    expect(r.work).toBeGreaterThanOrEqual(0);
    // A workplace nearer than the current one must not steal the resident.
    const t2 = world(loop, [h], [farJob, nearJob]);
    expect(t2.buildings.filter((b) => b.kind === 'workplace').length).toBe(2);
    expect(assignJobs(t2, first).get(r.key)!.work).toBe(r.work);
    // With the old workplace gone the resident moves to the other one.
    const t3 = world(loop, [h], [nearJob]);
    expect(assignJobs(t3, first).get(r.key)!.work).toBe(bOf(t3, nearJob).id);
  });
});

describe('daily schedule', () => {
  const t = world(loop, [outside(loop[0]!)], [outside(loop[4]!)]);
  const r = [...assignJobs(t, new Map()).values()][0]!;
  it('leaves 07-09, returns 16:30-18:00', () => {
    const [go, back] = r.schedule;
    expect(go!.hour).toBeGreaterThanOrEqual(7);
    expect(go!.hour).toBeLessThan(9);
    expect(back!.hour).toBeGreaterThanOrEqual(16.5);
    expect(back!.hour).toBeLessThanOrEqual(18);
  });
  it('home before, work during, home after, and across midnight', () => {
    const [go, back] = r.schedule;
    expect(placeAt(r.schedule, 3)).toBe('home');
    expect(placeAt(r.schedule, go!.hour - 0.01)).toBe('home');
    expect(placeAt(r.schedule, go!.hour + 0.01)).toBe('work');
    expect(placeAt(r.schedule, 12)).toBe('work');
    expect(placeAt(r.schedule, back!.hour + 0.01)).toBe('home');
    expect(placeAt(r.schedule, 23.9)).toBe('home');
  });
});

describe('pedestrians', () => {
  const home = outside(loop[0]!), job = outside(loop[4]!);
  const run = (p: Pedestrians, hour: number, secs: number) => { for (let i = 0; i < secs * 20; i++) p.update(hour, 0.05); };
  const setup = () => {
    const t = world(loop, [home], [job]);
    const p = new Pedestrians(t, grid.vertexCount);
    p.rebuild(6);
    return { t, p, w: [...p.walkers.values()][0]! };
  };
  it('walks to work in the morning and home in the evening', () => {
    const { p, w } = setup();
    expect(w.work).toBeGreaterThanOrEqual(0);
    expect(w.state).toBe('rest');
    expect(w.place).toBe('home');
    run(p, 9.5, 0.1);
    expect(w.state).toBe('walk');
    run(p, 9.5, 120);
    expect([w.state, w.place]).toEqual(['rest', 'work']);
    run(p, 19, 0.1);
    expect(w.state).toBe('walk');
    run(p, 19, 120);
    expect([w.state, w.place]).toEqual(['rest', 'home']);
  });
  it('re-paths around a removed road segment, from where it stands', () => {
    const { t, p, w } = setup();
    run(p, 9.5, 0.1);
    const len = w.route.cum[w.route.cum.length - 1]!;
    while (w.s < len * 0.25) p.update(9.5, 0.05);
    // Remove the loop vertex nearest the 60% point of the current route.
    const k = Math.floor((w.route.pts.length / 2) * 0.6) * 2, px = w.route.pts[k]!, py = w.route.pts[k + 1]!;
    const cut = loop.reduce((a, v) => (Math.hypot(grid.positions[v * 2]! - px, grid.positions[v * 2 + 1]! - py) < Math.hypot(grid.positions[a * 2]! - px, grid.positions[a * 2 + 1]! - py) ? v : a));
    const old = w.route;
    t.occ.removeTop(cut);
    t.refresh();
    p.rebuild(9.5);
    expect(w.state).toBe('walk');
    expect(w.route).not.toBe(old);
    expect(w.fromDoor).toBe(false);
    run(p, 9.5, 120);
    expect([w.state, w.place]).toEqual(['rest', 'work']);
  });
  it('fades out when the way is gone for good, and the job is dropped', () => {
    const { t, p, w } = setup();
    run(p, 9.5, 0.1);
    for (const v of loop) t.occ.removeTop(v);
    t.refresh();
    p.rebuild(9.5);
    expect(w.state).toBe('fade');
    run(p, 9.5, 1);
    expect([w.state, w.place, w.work]).toEqual(['rest', 'home', -1]);
  });
  it('keeps its walker when the town is edited elsewhere', () => {
    const { t, p, w } = setup();
    t.occ.addHouse(centre);
    t.refresh();
    p.rebuild(6);
    expect(p.walkers.get(w.key)).toBe(w);
  });
});
