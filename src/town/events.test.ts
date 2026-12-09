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
import { BOX_STAGES } from './boxes';
import { FESTIVAL_FIRST, festivalDay, planFestival } from './festival';
import { Outdoors, buildSpots, gardenHour, gardenRoute, gardenWindows, outHour } from './outdoors';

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

describe('window boxes and gardeners (#72)', () => {
  // A straight street with homes along one side: straight road-facing walls.
  const street = (() => {
    const t = town(ring, houses);
    for (const v of grid.vertexQuads[centre]!.flatMap((q) => [0, 1, 2, 3].map((k) => grid.quads[q * 4 + k]!))) t.occ.addHouse(v);
    const more = touching(ring).filter((v) => !ring.includes(v) && !square.includes(v));
    for (const v of more) t.occ.addHouse(v);
    t.buildings = deriveBuildings(grid, t.occ, nbrs).buildings;
    t.walks = buildWalkGraph(grid, t.occ, nbrs, t.buildings);
    return t;
  })();

  it('boxes go on home walls only, never on a door, and grow a stage a day to full bloom', () => {
    const e = new TownEvents();
    e.setTown(street);
    e.update(10, 0);
    expect(e.boxes.length).toBeGreaterThan(3);
    for (const b of e.boxes) {
      expect(street.buildings.find((x) => x.id === b.home)?.kind).toBe('home');
      expect(b.stage).toBe(0);
      for (const h of street.buildings) if (h.door) expect(Math.hypot(h.door.x - b.x, h.door.y - b.y)).toBeGreaterThan(0.04);
    }
    const stages = () => new Set(e.boxes.map((b) => b.stage));
    e.day = 1; e.update(10.1, 0);
    expect([...stages()]).toEqual([1]);
    e.day = 5; e.update(10.2, 0);
    expect([...stages()]).toEqual([BOX_STAGES - 1]);
    e.setTown(street); e.update(10.3, 0); // an unrelated rebuild forgets nothing
    expect([...stages()]).toEqual([BOX_STAGES - 1]);
  });

  it('in gardening hours residents go out to their plants first, walking from their door', () => {
    const e = new TownEvents();
    e.setTown(street);
    const spots = buildSpots(grid, street.occ, street.buildings, [], () => false, nbrs, e.boxes);
    expect(spots.length).toBe(e.boxes.length);
    const walked = spots.filter((s) => gardenRoute(grid, street.occ, street.walks, s.home, s.x, s.y));
    expect(walked.length).toBeGreaterThan(spots.length / 2);
    const o = new Outdoors(), home = spots[0]!.home, other = 999999;
    o.setSpots([spots[0]!, { home: other, kind: 'terrace', x: 0, y: 0, z: 1, dx: 0, dy: 1 }]);
    const res = new Map([[1, { key: 1, home, state: 'rest' as const, place: 'home' as const, look: [0, 0, 0] as [number, number, number] }], [2, { key: 2, home: other, state: 'rest' as const, place: 'home' as const, look: [0, 0, 0] as [number, number, number] }]]);
    expect(gardenHour(10)).toBe(true);
    o.update(10, 0.1, res);
    expect(o.outings.map((x) => [x.home, x.kind])).toEqual([[home, 'water']]);
    for (const [a, b] of gardenWindows()) expect(outHour(a) && outHour(b)).toBe(true);
  });

  it('box art grows and stays small', () => {
    const tris = [0, 1, 2, 3].map((s) => { const b = new Builder(); theme().events.windowBox(b, s, 0, 0); expect(b.pos.every(Number.isFinite)).toBe(true); return b.triangles; });
    expect(tris[3]!).toBeGreaterThan(tris[0]!);
    expect(tris[3]!).toBeLessThan(2200);
  });
});

describe('small festivals (#86)', () => {
  /** A street town beside a river lake. */
  const lakeside = (() => {
    const t = town(ring, houses);
    const more = touching(touching(ring)).filter((v) => !ring.includes(v) && !square.includes(v));
    const lake = more.slice(-6).flatMap((v) => touching([v])).filter((v) => !ring.includes(v) && !square.includes(v));
    for (const v of lake) t.occ.addRiver(v);
    for (const v of more) t.occ.addHouse(v);
    for (const v of more) t.occ.addHouse(v);
    t.buildings = deriveBuildings(grid, t.occ, nbrs).buildings;
    t.walks = buildWalkGraph(grid, t.occ, nbrs, t.buildings);
    return t;
  })();
  const flat = () => 0;

  it('comes now and then in the evening, only to a town that has grown', () => {
    expect([0, 1, 2, 3, 4, 5, 6].filter(festivalDay)).toEqual([2, 6]);
    expect(planFestival(town(ring, houses.slice(0, 2)), flat, 0)).toBeNull();
    const e = new TownEvents();
    e.setTown(lakeside);
    e.update(19, 0.1);
    expect(e.festival).toBeNull(); // day 0
    e.day = FESTIVAL_FIRST; e.update(19, 0.1);
    expect(e.festival).not.toBeNull();
    for (let i = 0; i < 400; i++) e.update(19.5, 0.1);
    expect(e.guests.length).toBeGreaterThan(3);
    for (let i = 0; i < 900; i++) e.update(22.5, 0.1);
    expect(e.festival).toBeNull();
    expect(e.guests.length).toBe(0);
  });

  it('the shape of the town picks the kind', () => {
    const bunting = planFestival(town(), flat, 0, 'bunting')!;
    expect(bunting.poles.length).toBe(square.length);
    expect(bunting.strings.length).toBeGreaterThan(0);
    for (const s of bunting.spots) expect(square.some((v) => inCell(grid, v, s.x, s.y))).toBe(true);
    expect(planFestival(town(), flat, 0, 'lantern')).toBeNull(); // no water
  });

  it('a lantern festival floats lanterns on the water with people beside it, never on asphalt', () => {
    const f = planFestival(lakeside, flat, 0, 'lantern')!;
    expect(f).not.toBeNull();
    for (const l of f.floats) expect(grid.vertexQuads.some((_, v) => lakeside.occ.hasRiver(v) && inCell(grid, v, l.x, l.y))).toBe(true);
    for (const s of f.spots) if (s.node === undefined) expect(lakeside.occ.ground(s.v)).toBe(0);
    const e = new TownEvents();
    e.setTown(lakeside);
    e.force.festival = 'lantern';
    e.update(20, 0.1); e.settle();
    expect(e.guests.some((g) => g.companion === 'lantern')).toBe(true);
    expect(new Set(e.guests.map((g) => g.key)).size).toBe(e.guests.length);
  });

  it('festival art is finite and small', () => {
    const b = new Builder(), g = new Builder();
    theme().events.floatLantern(b, g, 0); theme().events.pole(b, 0.6);
    expect([...b.pos, ...g.pos].every(Number.isFinite)).toBe(true);
    expect(b.triangles + g.triangles).toBeLessThan(900);
  });
});
