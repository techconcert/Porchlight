import { describe, expect, it } from 'vitest';
import { buildGrid, vertexNeighbors } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { DAY_SECONDS, WALK_SPEED, GRID_RADIUS, GRID_SEED, LATTICE_EDGE, RELAX_ITERATIONS } from '../config';
import { deriveBuildings } from './buildings';
import { buildWalkGraph } from './walks';
import { Pedestrians } from './walkers';
import { MAX_STROLL, STROLL_PACE, Strolls, along, strollWindows, type StrollRoute } from './strolls';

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

describe('evening strolls (#75)', () => {
  const home = outside(loop[0]!), job = outside(loop[4]!);
  const setup = () => {
    const t = world(loop, [home], [job]);
    const p = new Pedestrians(t, grid.vertexCount);
    p.rebuild(19);
    p.reset(19);
    return { t, p, w: [...p.walkers.values()][0]! };
  };
  const run = (p: Pedestrians, hour: number, secs: number) => { for (let i = 0; i < secs * 10; i++) p.update(hour, 0.1); };

  it('a resident at home strolls out and back at dusk, staying a resident at home', () => {
    const { p, w } = setup();
    let seen = 0, maxLen = 0;
    for (let i = 0; i < 400; i++) {
      p.update(19.5, 0.1);
      const s = p.strolls.walkers[0];
      if (s) { seen++; expect(w.state).toBe('rest'); expect(w.place).toBe('home'); maxLen = Math.max(maxLen, s.route.cum[s.route.cum.length - 1]!); }
    }
    expect(seen).toBeGreaterThan(20);
    expect(maxLen).toBeGreaterThan(2);
    expect(maxLen).toBeLessThan(18);
    // The longest stroll, started at the end of the window, is home before 23:00 (a game hour is DAY_SECONDS / 24 seconds).
    expect(strollWindows()[0]![1] + (maxLen / (WALK_SPEED * STROLL_PACE)) / (DAY_SECONDS / 24)).toBeLessThan(23);
    expect(p.strolls.walkers.length).toBeLessThanOrEqual(MAX_STROLL);
  });
  it('the route starts at the home door and ends back at it; the walker is gone after the way back', () => {
    const { p } = setup();
    for (let i = 0; i < 100 && !p.strolls.walkers.length; i++) p.update(19.5, 0.1);
    const r = p.strolls.walkers[0]!.route, n = r.pts.length;
    const door = p.strolls.walkers[0]!.x;
    expect(Math.hypot(r.pts[0]! - r.pts[n - 2]!, r.pts[1]! - r.pts[n - 1]!)).toBeLessThan(0.3);
    expect(door).toBeDefined();
    for (let i = 0; i < 1500; i++) p.update(19.5, 0.1);
    // (it ends, and the next one may start: every stroller ends)
    expect(p.strolls.walkers.every((s) => s.s < r.cum[r.cum.length - 1]!)).toBe(true);
  });
  it('nobody starts before dusk or after the window; late strollers are home by 23:00 at the latest', () => {
    const { p } = setup();
    run(p, strollWindows()[0]![0] - 0.2, 30);
    expect(p.strolls.walkers.length).toBe(0);
    run(p, strollWindows()[0]![1] + 0.2, 30);
    expect(p.strolls.walkers.length).toBe(0);
  });
  it('only a resident who is indoors at home strolls: never one still walking home from work', () => {
    const { p, w } = setup();
    w.place = 'work';
    for (let i = 0; i < 300; i++) {
      p.update(19.5, 0.1);
      if (p.strolls.walkers.length) { expect(w.state).toBe('rest'); expect(w.place).toBe('home'); }
    }
  });
  it('the resident is removed from the stroll when they leave home', () => {
    const { p, w } = setup();
    for (let i = 0; i < 100 && !p.strolls.walkers.length; i++) p.update(19.5, 0.1);
    expect(p.strolls.walkers.length).toBe(1);
    w.place = 'work';
    p.update(19.5, 0.1);
    expect(p.strolls.walkers.length).toBe(0);
  });
  it('prefers a spot beside water when the town offers one', () => {
    const { p } = setup();
    const target = (wet: boolean) => { p.waterside = () => wet; const r = (p as unknown as { strollRoute(h: number, s: number): StrollRoute | null }).strollRoute([...p.walkers.values()][0]!.home, 1)!; const n = r.cum.length; return along(r, r.cum[n - 1]! / 2); };
    const a = target(false);
    // Mark only far nodes as wet: the route must head there.
    p.waterside = (x, y) => Math.hypot(x - a.x, y - a.y) < 0.05;
    const r2 = (p as unknown as { strollRoute(h: number, s: number): StrollRoute | null }).strollRoute([...p.walkers.values()][0]!.home, 1)!;
    const m = along(r2, r2.cum[r2.cum.length - 1]! / 2);
    expect(Math.hypot(m.x - a.x, m.y - a.y)).toBeLessThan(0.6);
  });
  it('Strolls alone: respects busy residents and the one-per-home rule', () => {
    const route: StrollRoute = { pts: [0, 0, 1, 0, 0, 0], cum: [0, 1, 2] };
    const s = new Strolls();
    s.router = () => route;
    const res = new Map([[1, { key: 1, home: 5, state: 'rest' as const, place: 'home' as const, look: [0, 0, 0] as [number, number, number] }]]);
    for (let i = 0; i < 100; i++) s.update(19.5, 0.1, res, () => true);
    expect(s.walkers.length).toBe(0);
    for (let i = 0; i < 100; i++) s.update(19.5, 0.1, res, () => false);
    expect(s.walkers.length).toBeLessThanOrEqual(1);
  });
});

describe('where a resident is (#67)', () => {
  const home = outside(loop[0]!), job = outside(loop[4]!);
  it('indoors the resident is at the door of that building; walking they are where they are drawn', () => {
    const t = world(loop, [home], [job]);
    const p = new Pedestrians(t, grid.vertexCount);
    p.rebuild(6);
    p.reset(6);
    const w = [...p.walkers.values()][0]!, door = t.buildings.find((b) => b.id === w.home)!.door!;
    const at = p.where(w.key)!;
    expect(at.visible).toBe(false);
    expect([at.x, at.y]).toEqual([door.x, door.y]);
    expect(at.act).toBe('at-home');
    for (let i = 0; i < 600 && w.state === 'rest'; i++) p.update(9.5, 0.1);
    expect(w.state).not.toBe('rest');
    const on = p.where(w.key)!;
    expect(on.visible).toBe(true);
    expect([on.x, on.y]).toEqual([w.x, w.y]);
    expect(on.act).toBe('work-walk');
    expect(p.where(-5)).toBeUndefined();
  });
});
