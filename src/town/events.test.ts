import { describe, expect, it } from 'vitest';
import { buildGrid, vertexNeighbors } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { GRID_RADIUS, GRID_SEED, LATTICE_EDGE, RELAX_ITERATIONS } from '../config';
import { Builder } from '../theme/geo';
import { theme } from '../theme';
import { deriveBuildings } from './buildings';
import { buildWalkGraph } from './walks';
import { MARKET_EVERY, TownEvents, marketDay, type EventTown } from './events';
import { MAX_GUESTS } from './gathering';
import { findPlazas, marketPlan, pavePlaza } from './plaza';
import { inCell, placeProps } from './props';

const grid = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const nbrs = vertexNeighbors(grid);
const interior = (v: number) => grid.terrain[v] === 0 && nbrs[v]!.every((n) => grid.terrain[n] === 0);
const deep = (v: number) => interior(v) && nbrs[v]!.every((n) => interior(n) && nbrs[n]!.every((m) => interior(m) && nbrs[m]!.every(interior)));
const centre = Array.from({ length: grid.vertexCount }, (_, v) => v).find((v) => deep(v) && nbrs[v]!.length === 4 && nbrs[v]!.every(deep))!;
const square = [centre, nbrs[centre]![0]!, nbrs[centre]![1]!].sort((a, b) => a - b);
const touching = (list: number[]) => [...new Set(list.flatMap((v) => grid.vertexQuads[v]!.flatMap((q) => [0, 1, 2, 3].map((k) => grid.quads[q * 4 + k]!))))];
const ring = touching(square).filter((v) => !square.includes(v));
const houses = [...new Set(ring.flatMap((v) => nbrs[v]!))].filter((v) => !square.includes(v) && !ring.includes(v)).slice(0, 5);

function town(roads = ring, homes = houses): EventTown {
  const occ = new Occupancy(grid, 3);
  for (const v of roads) occ.addRoad(v);
  for (const v of homes) occ.addHouse(v);
  const buildings = deriveBuildings(grid, occ, nbrs).buildings;
  return { grid, occ, nbrs, buildings, walks: buildWalkGraph(grid, occ, nbrs, buildings), planted: new Map() };
}

describe('squares (#71)', () => {
  it('open ground ringed by roads is a square, paved, with no gardens', () => {
    const t = town();
    expect(findPlazas(grid, t.occ)[0]).toEqual(square);
    const set = placeProps(grid, t.occ, nbrs, t.buildings);
    expect(set.plazas[0]).toEqual(square);
    for (const g of set.gardens) expect(square).not.toContain(g.v);
    for (const f of pavePlaza(grid, square)) { // paving stays inside the square's own cells
      const n = f.pts.length / 2, x = f.pts.reduce((a, p, i) => (i % 2 ? a : a + p), 0) / n, y = f.pts.reduce((a, p, i) => (i % 2 ? a + p : a), 0) / n;
      expect(square.some((v) => inCell(grid, v, x, y))).toBe(true);
    }
  });

  it('is not one with a gap in the ring or mostly walls round it', () => {
    expect(findPlazas(grid, town(ring.slice(1), []).occ).some((r) => r.includes(centre))).toBe(false);
    expect(findPlazas(grid, town(ring.slice(0, 2), ring.slice(2)).occ).some((r) => r.includes(centre))).toBe(false);
  });

  it('every stall and standing place is inside the square', () => {
    const p = marketPlan(grid, nbrs, square, new Map(), theme().events.stalls);
    expect(p.stalls.length).toBe(square.length);
    for (const s of [...p.stalls, ...p.spots]) expect(square.some((v) => inCell(grid, v, s.x, s.y))).toBe(true);
    expect(marketPlan(grid, nbrs, square, new Map([[square[0]!, 0]]), 4).stalls.length).toBe(square.length - 1); // a planted tree keeps its place
  });
});

describe('market days (#71)', () => {
  const run = (e: TownEvents, hour: number, seconds: number) => { for (let i = 0; i < seconds * 10; i++) e.update(hour, 0.1); };

  it('stalls and a crowd on market mornings only; the crowd walks in and goes home', () => {
    const e = new TownEvents();
    e.setTown(town());
    run(e, 8, 60);
    expect(e.stalls.length).toBe(square.length);
    expect(e.guests.length).toBeGreaterThan(square.length);
    expect(e.guests.length).toBeLessThanOrEqual(MAX_GUESTS);
    run(e, 14, 60);
    expect(e.stalls.length).toBe(0);
    expect(e.guests.length).toBe(0);
    e.update(23.9, 0); e.update(0.1, 0);
    expect(e.day).toBe(1);
    run(e, 8, 5);
    expect(marketDay(1)).toBe(false);
    expect(e.stalls.length).toBe(0);
    expect(marketDay(MARKET_EVERY)).toBe(true);
  });

  it('no square, no market; the dev switch forces one', () => {
    const e = new TownEvents();
    e.setTown(town(ring.slice(1), []));
    e.force.market = true;
    run(e, 15, 5);
    expect(e.stalls.length + e.guests.length).toBe(0);
    e.setTown(town());
    e.update(15, 0.1); e.settle();
    expect(e.stalls.length).toBeGreaterThan(0);
    expect(e.guests.every((g) => g.sc === 1 && g.mode === 'stay')).toBe(true);
  });

  it('standing guests stay off the road', () => {
    const t = town(), e = new TownEvents();
    e.setTown(t);
    for (let i = 0; i < 900; i++) {
      e.update(9, 0.1);
      for (const g of e.guests) if (g.mode === 'stay' || g.mode === 'move') expect(square.some((v) => inCell(grid, v, g.x, g.y))).toBe(true);
    }
  });
});

describe('stall art', () => {
  it('is finite and inside its triangle budget', () => {
    for (let v = 0; v < theme().events.stalls; v++) for (const [lod, cap] of [[0, 2400], [1, 700]] as const) {
      const b = new Builder(); theme().events.stall(b, v, lod);
      expect(b.pos.every(Number.isFinite)).toBe(true);
      expect(b.triangles).toBeLessThanOrEqual(cap);
    }
  });
});
