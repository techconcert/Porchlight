import { describe, expect, it } from 'vitest';
import { buildGrid, vertexNeighbors } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { GRID_RADIUS, GRID_SEED, LATTICE_EDGE, RELAX_ITERATIONS } from '../config';
import { deriveBuildings } from './buildings';
import { buildSpots, MAX_OUT, OUT_SECONDS, OUT_WINDOWS, Outdoors, outHour, type OutSpot } from './outdoors';
import type { PlacedGarden } from './props';

const grid = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const nbrs = vertexNeighbors(grid);
const inner = Array.from({ length: grid.vertexCount }, (_, v) => v).filter((v) => !grid.boundary[v] && nbrs[v]!.every((n) => !grid.boundary[n]));

type R = Parameters<Outdoors['eligible']>[0];
const resident = (key: number, home: number, over: Partial<R> = {}): R => ({ key, home, state: 'rest', place: 'home', look: [0, 0, 0], ...over });
const spot = (home: number, i = 0, kind: OutSpot['kind'] = 'terrace'): OutSpot => ({ home, kind, x: i, y: 0, z: 0, dx: 0, dy: 1 });

describe('residents outdoors', () => {
  it('windows are daytime and keep clear of the commute peaks', () => {
    for (const [a, b] of OUT_WINDOWS) { expect(a).toBeGreaterThan(9); expect(b).toBeLessThan(19.5); }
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
