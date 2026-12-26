import { describe, expect, it } from 'vitest';
import { centreVertex } from './testing';
import { buildGrid, locateVertex } from './grid';
import { Occupancy } from './occupancy';
import { levelOfHit, stackOnRay, vertexOfHit } from './pick';
import { FLOOR_HEIGHT, GRID_RADIUS, GRID_SEED, LATTICE_EDGE, MAX_FLOORS, RELAX_ITERATIONS } from '../config';

const g = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const inner = centreVertex(g);

describe('vertexOfHit', () => {
  it('maps a ground hit to the dual cell containing it', () => {
    const o = new Occupancy(g, MAX_FLOORS);
    const [x, y] = [g.positions[inner * 2]!, g.positions[inner * 2 + 1]!];
    expect(vertexOfHit(g, o, x, y, 0, false)).toBe(inner);
  });

  it('maps hits on a built stack to its own vertex, even where a nudge would cross into a neighbour', () => {
    const o = new Occupancy(g, MAX_FLOORS);
    for (const v of g.boundary.keys()) {
      if (g.boundary[v] || !o.buildable(v)) continue;
      for (let f = 0; f < MAX_FLOORS; f++) o.addHouse(v);
      const q = g.vertexQuads[v]![0]!;
      // Points just inside the quad's other corners' cells but next to v's wall: sample the quad centre and edge midpoints.
      const ids = [0, 1, 2, 3].map((k) => g.quads[q * 4 + k]!);
      const cx = ids.reduce((s, i) => s + g.positions[i * 2]!, 0) / 4, cy = ids.reduce((s, i) => s + g.positions[i * 2 + 1]!, 0) / 4;
      const h = MAX_FLOORS * FLOOR_HEIGHT * 0.5;
      expect(vertexOfHit(g, o, cx, cy, h, true)).toBe(v);
      for (let f = 0; f < MAX_FLOORS; f++) o.removeTop(v);
      expect(locateVertex(g, cx, cy)).toBeGreaterThanOrEqual(0);
      break;
    }
  });

  it('ignores an unbuilt neighbour that owns the cell at the hit point', () => {
    const o = new Occupancy(g, MAX_FLOORS);
    const q = g.vertexQuads[inner]![0]!;
    o.addHouse(inner);
    const k = [0, 1, 2, 3].find((i) => g.quads[q * 4 + i] === inner)!;
    const other = g.quads[q * 4 + (k + 2) % 4]!; // diagonal corner, unbuilt
    const x = g.positions[other * 2]! * 0.9 + g.positions[inner * 2]! * 0.1, y = g.positions[other * 2 + 1]! * 0.9 + g.positions[inner * 2 + 1]! * 0.1;
    expect(locateVertex(g, x, y)).toBe(other);
    expect(vertexOfHit(g, o, x, y, 0.1, true)).toBe(inner);
  });
});

describe('picking under a stilted gap (#43)', () => {
  it('maps the exposed ground and the deck under a gap to the gap level, not the top of the stack', () => {
    const o = new Occupancy(g, MAX_FLOORS);
    for (let i = 0; i < 4; i++) o.addHouse(inner);
    o.removeAt(inner, 1);
    const [x, y] = [g.positions[inner * 2]!, g.positions[inner * 2 + 1]!];
    // Ground (level 0) is solid here; the deck on top of storey 0 faces up at the gap's floor line, a soffit faces down at its ceiling.
    expect(vertexOfHit(g, o, x, y, FLOOR_HEIGHT, true)).toBe(inner);
    expect(o.isGap(inner, levelOfHit(FLOOR_HEIGHT, 1))).toBe(true);
    expect(o.isGap(inner, levelOfHit(2 * FLOOR_HEIGHT, -1))).toBe(true);
    // Open ground: the lowest storey is the gap.
    o.removeAt(inner, 0);
    expect(o.isGap(inner, levelOfHit(0, 1))).toBe(true);
  });

  it('refilling the gap rebuilds the storey and keeps the stack height', () => {
    const o = new Occupancy(g, MAX_FLOORS);
    for (let i = 0; i < 4; i++) o.addHouse(inner);
    o.removeAt(inner, 1);
    expect(o.fillGap(inner, 1, true)).toBe(true);
    expect(o.solid(inner, 1)).toBe(true);
    expect(o.isShopCell(inner, 1)).toBe(true);
    expect(o.floors(inner)).toBe(4);
    expect(o.fillGap(inner, 1)).toBe(false);
  });
});

describe('stackOnRay', () => {
  it('finds a built stack by its cell, from above and from the side, and not the empty ground', () => {
    const o = new Occupancy(g, MAX_FLOORS);
    const x = g.positions[inner * 2]!, z = -g.positions[inner * 2 + 1]!, y = o.groundY(inner);
    const down = { x: 0, y: -1, z: 0 }, slant = { x: Math.SQRT1_2, y: -Math.SQRT1_2, z: 0 };
    expect(stackOnRay(g, o, { x, y: y + 5, z }, down, Infinity)).toBeNull();
    o.addHouse(inner);
    expect(stackOnRay(g, o, { x, y: y + 5, z }, down, Infinity)).toMatchObject({ v: inner, roof: true });
    const h = y + FLOOR_HEIGHT / 2;
    expect(stackOnRay(g, o, { x: x - 3, y: h + 3, z }, slant, Infinity)?.v).toBe(inner);
    expect(stackOnRay(g, o, { x, y: y + 5, z }, down, 1)).toBeNull(); // (something nearer was hit)
  });
});
