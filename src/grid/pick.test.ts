import { describe, expect, it } from 'vitest';
import { buildGrid, locateVertex } from './grid';
import { Occupancy } from './occupancy';
import { vertexOfHit } from './pick';
import { FLOOR_HEIGHT, GRID_RADIUS, GRID_SEED, LATTICE_EDGE, MAX_FLOORS, RELAX_ITERATIONS } from '../config';

const g = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const inner = g.boundary.findIndex((b) => !b);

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
