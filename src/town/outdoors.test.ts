import { describe, expect, it } from 'vitest';
import { buildGrid, vertexNeighbors } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { GRID_RADIUS, GRID_SEED, LATTICE_EDGE, RELAX_ITERATIONS } from '../config';
import { deriveBuildings } from './buildings';
import { buildSpots, gardenRoute, MAX_OUT, OUT_SECONDS, Outdoors, outHour, outWindows, type OutSpot } from './outdoors';
import type { PlacedGarden } from './props';
import { placeProps } from './props';
import { buildWalkGraph } from './walks';
import { WALK_SPEED } from '../config';

const grid = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const nbrs = vertexNeighbors(grid);
const inner = Array.from({ length: grid.vertexCount }, (_, v) => v).filter((v) => grid.terrain[v] === 0 && nbrs[v]!.every((n) => grid.terrain[n] === 0));

type R = Parameters<Outdoors['eligible']>[0];
const resident = (key: number, home: number, over: Partial<R> = {}): R => ({ key, home, state: 'rest', place: 'home', look: [0, 0, 0], ...over });
const spot = (home: number, i = 0, kind: OutSpot['kind'] = 'terrace'): OutSpot => ({ home, kind, x: i, y: 0, z: 0, dx: 0, dy: 1 });

describe('residents outdoors', () => {
  it('windows are daytime and keep clear of the commute peaks', () => {
    for (const [a, b] of outWindows()) { expect(a).toBeGreaterThan(9); expect(b).toBeLessThan(19.5); }
    for (const h of [7, 8, 9, 16.5, 17, 18, 22, 3]) expect(outHour(h)).toBe(false);
    for (const h of [10, 12, 15.5, 18.5]) expect(outHour(h)).toBe(true);
  });

  it('only residents who are at home and indoors, in a window, from a home with a spot, one per home', () => {
    const o = new Outdoors();
    o.setSpots([spot(1), spot(2)]);
    expect(o.eligible(resident(10, 1), 12)).toBe(true);
    expect(o.eligible(resident(10, 1), 8)).toBe(false);
    expect(o.eligible(resident(10, 1), 17)).toBe(false);
    expect(o.eligible(resident(10, 3), 12)).toBe(false); // no terrace or garden
    expect(o.eligible(resident(10, 1, { place: 'work' }), 12)).toBe(false);
    expect(o.eligible(resident(10, 1, { state: 'walk' }), 12)).toBe(false);
    expect(o.eligible(resident(10, 1, { state: 'drive' }), 12)).toBe(false);
    const res = new Map([[10, resident(10, 1)], [11, resident(11, 1)]]);
    for (let t = 0; t < 10; t++) o.update(12, 1, res);
    expect(o.outings.length).toBe(1); // two residents of one home: only one out
    expect(o.eligible(resident(11, 1), 12)).toBe(false);
  });

  it('is capped, deterministic, and ends: they go in when the window closes or the resident leaves', () => {
    const spots: OutSpot[] = [], res = new Map<number, R>();
    for (let h = 0; h < 30; h++) { spots.push(spot(h, h)); res.set(h * 2, resident(h * 2, h)); res.set(h * 2 + 1, resident(h * 2 + 1, h)); }
    const a = new Outdoors(), b = new Outdoors();
    a.setSpots(spots); b.setSpots(spots);
    let max = 0, seen = 0;
    for (let t = 0; t < 1200; t += 1) { a.update(12 + t / 3600, 1, res); b.update(12 + t / 3600, 1, res); max = Math.max(max, a.outings.length); seen += a.outings.length ? 1 : 0; expect(a.outings.map((o) => o.key)).toEqual(b.outings.map((o) => o.key)); }
    expect(max).toBe(MAX_OUT);
    expect(seen).toBeGreaterThan(0);
    for (const o of a.outings) { expect(o.dur).toBeGreaterThanOrEqual(OUT_SECONDS[0]); expect(o.dur).toBeLessThanOrEqual(OUT_SECONDS[1]); }
    // The resident leaves home: the outing ends at once.
    const out = a.outings[0]!;
    res.get(out.key)!.state = 'walk';
    a.update(12.4, 0.1, res);
    expect(a.outings.some((o) => o.key === out.key)).toBe(false);
    // Past the window everybody goes in within the fade.
    res.get(out.key)!.state = 'rest';
    for (let t = 0; t < 3; t++) a.update(16.2, 1, res);
    expect(a.outings.length).toBe(0);
    for (let t = 0; t < 60; t++) a.update(17 + t / 3600, 1, res);
    expect(a.outings.length).toBe(0); // and nobody starts outside a window
  });

  it('spots: a home with a terrace deck or a garden gets one, a home with neither does not', () => {
    const occ = new Occupancy(grid, 3);
    const [a, b, c] = [inner[0]!, inner.find((v) => v !== inner[0] && !nbrs[v]!.includes(inner[0]!) && !nbrs[v]!.some((n) => nbrs[inner[0]!]!.includes(n)))!, 0];
    const far = inner.find((v) => ![a, b].includes(v) && ![a, b].some((x) => nbrs[x]!.includes(v) || nbrs[x]!.some((n) => nbrs[v]!.includes(n))))!;
    void c;
    for (const v of [a, b, far]) { occ.addHouse(v); occ.addHouse(v); }
    const { buildings } = deriveBuildings(grid, occ, nbrs);
    const idOf = (v: number) => buildings.find((x) => x.vertices.includes(v))!.id;
    const gardens: PlacedGarden[] = [{ home: idOf(b), v: -1, x: 1, y: 1, dx: 1, dy: 0, kind: 0, seed: 1 }];
    const spots = buildSpots(grid, occ, buildings, gardens, (v) => v === a);
    expect(spots.filter((s) => s.home === idOf(a)).map((s) => s.kind)).toEqual(['terrace']);
    expect(spots.find((s) => s.home === idOf(a))!.z).toBeGreaterThan(1);
    expect(spots.filter((s) => s.home === idOf(b)).map((s) => s.kind)).toEqual(['garden']);
    expect(spots.some((s) => s.home === idOf(far))).toBe(false);
  });
});

describe('residents walk to the garden', () => {
  const S = LATTICE_EDGE / 2;
  const near = (x: number, y: number) => { let best = -1, d = 1e9; for (const v of inner) { const e = Math.hypot(grid.positions[v * 2]! - x, grid.positions[v * 2 + 1]! - y); if (e < d) { d = e; best = v; } } return best; };
  const path = (from: number, to: number) => { const prev = new Map<number, number>([[from, -1]]), q = [from]; while (q.length) { const v = q.shift()!; if (v === to) break; for (const n of nbrs[v]!) if (!prev.has(n) && grid.terrain[n] === 0) { prev.set(n, v); q.push(n); } } const out: number[] = []; for (let v = to; v !== -1; v = prev.get(v)!) out.push(v); return out; };
  /** A village: two streets, a house beside them every third vertex. */
  const village = () => {
    const occ = new Occupancy(grid, 3);
    const road = new Set([...path(near(-8 * S, 0), near(8 * S, 0)), ...path(near(0, -7 * S), near(0, 4 * S)), ...path(near(-8 * S, 5 * S), near(8 * S, 5 * S))]);
    for (const v of road) occ.addRoad(v);
    const side = new Set<number>();
    for (const r of road) for (const n of nbrs[r]!) if (!road.has(n) && grid.terrain[n] === 0) side.add(n);
    let i = 0;
    for (const v of [...side].sort((a, b) => a - b)) if (i++ % 3 !== 2) occ.addHouse(v, false);
    const { buildings } = deriveBuildings(grid, occ, nbrs), set = placeProps(grid, occ, nbrs, buildings), walks = buildWalkGraph(grid, occ, nbrs, buildings);
    return { occ, buildings, set, walks };
  };

  it('a route runs from the door to the bed along the sidewalk and never through a building or across a street', () => {
    const { occ, set, walks } = village();
    const homeGardens = set.gardens.filter((g) => g.home >= 0);
    let routes = 0;
    for (const g of homeGardens) {
      const bx = g.x + g.dx * 0.3, by = g.y + g.dy * 0.3, r = gardenRoute(grid, occ, walks, g.home, bx, by);
      if (!r) continue;
      routes++;
      const door = walks.doors.get(g.home)!;
      expect([r[0], r[1]]).toEqual([walks.x[door], walks.y[door]]);
      expect([r[r.length - 2], r[r.length - 1]]).toEqual([bx, by]);
      // The last leg (sidewalk node to bed) stays out of buildings, and out of the street beyond the first stretch.
      const ax = r[r.length - 4]!, ay = r[r.length - 3]!, len = Math.hypot(bx - ax, by - ay);
      for (let t = 0.1; t < len; t += 0.1) {
        const px = ax + ((bx - ax) * t) / len, py = ay + ((by - ay) * t) / len;
        const v = near(px, py);
        expect(occ.floors(v)).toBe(0);
        if (t > 0.6) expect(occ.hasRoad(v)).toBe(false);
      }
    }
    expect(homeGardens.length).toBeGreaterThan(0);
    expect(routes).toBeGreaterThan(0);
  });

  it('the outing walks out, stays at the bed, and walks back to the door', () => {
    const o = new Outdoors();
    o.setSpots([{ home: 1, kind: 'garden', x: 3, y: 0, z: 0, dx: 0, dy: 1, walk: true }]);
    o.router = () => [0, 0, 2, 0, 3, 0];
    const res = new Map([[10, resident(10, 1)]]);
    o.update(12, 0.01, res);
    const out = o.outings[0]!;
    expect(out.pts).toBeDefined();
    expect(out.walkT).toBeCloseTo(3 / WALK_SPEED, 6);
    expect(out.dur).toBeGreaterThan(2 * out.walkT + OUT_SECONDS[0] - 1e-9);
    expect(Math.hypot(out.x, out.y)).toBeLessThan(0.1); // at the door
    out.t = out.walkT / 2; o.update(12, 0, res);
    expect(out.x).toBeCloseTo(1.5, 1); expect(out.dx).toBeCloseTo(1, 6); expect(out.phase).not.toBe(0); // walking out
    out.t = out.walkT + 3; o.update(12, 0, res);
    expect(out.x).toBeCloseTo(3, 6); expect(out.phase).toBe(0); expect([out.dx, out.dy]).toEqual([0, 1]); // at the bed
    out.t = out.dur - out.walkT / 2; o.update(12, 0, res);
    expect(out.x).toBeCloseTo(1.5, 1); expect(out.dx).toBeCloseTo(-1, 6); // coming back
    // The window closing sends the resident back, walking, not teleporting.
    out.t = out.walkT + 1;
    o.update(16.5, 0.01, res);
    expect(o.outings[0]!.t).toBeGreaterThan(o.outings[0]!.dur - o.outings[0]!.walkT - 0.1);
    expect(o.outings[0]!.x).toBeGreaterThan(1);
  });

  it('a courtyard plot is tended by a home around it', () => {
    const occ = new Occupancy(grid, 3), c = inner[200]!;
    for (const n of nbrs[c]!) if (grid.terrain[n] === 0) occ.addHouse(n, false);
    const { buildings } = deriveBuildings(grid, occ, nbrs);
    const g: PlacedGarden = { home: -1, v: c, x: grid.positions[c * 2]!, y: grid.positions[c * 2 + 1]!, dx: 1, dy: 0, kind: 0, seed: 1 };
    const spots = buildSpots(grid, occ, buildings, [g], () => false, nbrs);
    expect(spots).toHaveLength(1);
    expect(spots[0]!.kind).toBe('garden');
    expect(spots[0]!.walk).toBeUndefined();
    expect(buildings.find((b) => b.id === spots[0]!.home)!.vertices.some((v) => nbrs[c]!.includes(v))).toBe(true);
  });
});
