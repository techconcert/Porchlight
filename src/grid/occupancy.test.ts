import { describe, expect, it } from 'vitest';
import { centreVertex } from './testing';
import { buildGrid } from './grid';
import { EMPTY, HOUSE, Occupancy, ROAD } from './occupancy';
import { GRID_RADIUS, GRID_SEED, LATTICE_EDGE, RELAX_ITERATIONS } from '../config';

const g = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const inner = centreVertex(g);

describe('occupancy', () => {
  it('stacks to maxFloors (tested at 10) and removes from the top', () => {
    const o = new Occupancy(g, 10);
    for (let i = 0; i < 10; i++) expect(o.addHouse(inner)).toBe(true);
    expect(o.addHouse(inner)).toBe(false);
    expect(o.floors(inner)).toBe(10);
    // Wall to level 9, roof level at 10, nothing above.
    expect([o.corner(inner, 9), o.corner(inner, 10), o.corner(inner, 11)]).toEqual([2, 1, 0]);
    expect(o.removeTop(inner)).toBe(true);
    expect(o.floors(inner)).toBe(9);
  });
  it('keeps the boundary meadow and roads on the ground only', () => {
    const o = new Occupancy(g, 3);
    const edge = g.boundary.findIndex((b) => b === 1);
    expect(o.addHouse(edge)).toBe(false);
    expect(o.addRoad(edge)).toBe(false);
    expect(o.addRoad(inner)).toBe(true);
    expect(o.ground(inner)).toBe(ROAD);
    expect(o.addHouse(inner)).toBe(true); // a house replaces the road
    expect(o.ground(inner)).toBe(HOUSE);
    expect(o.addRoad(inner)).toBe(false);
    expect(o.removeTop(inner)).toBe(true);
    expect(o.ground(inner)).toBe(EMPTY);
    expect(o.removeTop(inner)).toBe(false);
  });
});

describe('demolish (removeTop)', () => {
  it('takes the top floor first, then the road; nothing left means no change', () => {
    const g = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
    const o = new Occupancy(g, 3), v = Array.from({ length: g.vertexCount }, (_, i) => i).find((i) => i === centreVertex(g))!;
    o.addHouse(v); o.addHouse(v);
    expect(o.removeTop(v)).toBe(true);
    expect(o.floors(v)).toBe(1);
    expect(o.removeTop(v)).toBe(true);
    expect(o.ground(v)).toBe(0);
    o.addRoad(v);
    expect(o.removeTop(v)).toBe(true);
    expect(o.hasRoad(v)).toBe(false);
    expect(o.removeTop(v)).toBe(false);
  });
  it('canAdd predicts exactly whether each add succeeds (the hover glow depends on it)', () => {
    const states: ((o: Occupancy) => void)[] = [() => {}, (o) => o.addRoad(inner), (o) => o.addRiver(inner), (o) => { o.addRiver(inner); o.addRoad(inner); }, (o) => { o.addHouse(inner); }, (o) => { o.addHouse(inner); o.addHouse(inner); o.addHouse(inner); }];
    const edge = g.boundary.findIndex((b) => b === 1);
    for (const setup of states) for (const v of [inner, edge]) for (const kind of ['house', 'road', 'river'] as const) {
      const a = new Occupancy(g, 3), b = new Occupancy(g, 3);
      if (v === inner) { setup(a); setup(b); }
      const predicted = a.canAdd(v, kind), did = kind === 'house' ? b.addHouse(v) : kind === 'road' ? b.addRoad(v) : b.addRiver(v);
      expect(predicted, `${kind} at ${v === inner ? 'inner' : 'edge'} after setup ${states.indexOf(setup)}`).toBe(did);
    }
  });
});
