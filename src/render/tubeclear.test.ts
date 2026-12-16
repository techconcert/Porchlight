import { describe, expect, it } from 'vitest';
import { GRID_RADIUS, GRID_SEED, LATTICE_EDGE, MAX_FLOORS, RELAX_ITERATIONS } from '../config';
import { buildGrid, vertexNeighbors } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { createTubeClearance, tubeBase } from './tubes';

const grid = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const nbrs = vertexNeighbors(grid);

describe('tube clearance for hovering vehicles', () => {
  it('rises over a level-2 tube (and its end columns), not over level 1 or away from it', () => {
    const occ = new Occupancy(grid, MAX_FLOORS);
    const a = grid.vertexCount >> 1, b = nbrs[a]![0]!;
    const clear = createTubeClearance(grid, occ);
    const mid = [(grid.positions[a * 2]! + grid.positions[b * 2]!) / 2, (grid.positions[a * 2 + 1]! + grid.positions[b * 2 + 1]!) / 2] as const;
    occ.setTubes(a, 1); occ.setTubes(b, 1); // storey 0 only: stands on the ground, never over a road
    expect(clear(mid[0], mid[1])).toBe(0);
    occ.setTubes(a, 2); occ.setTubes(b, 2); // storey 1 = level 2
    expect(clear(mid[0], mid[1])).toBeGreaterThan(tubeBase(occ, a, 1));
    expect(clear(grid.positions[a * 2]!, grid.positions[a * 2 + 1]!)).toBeGreaterThan(tubeBase(occ, a, 1));
    expect(clear(grid.positions[a * 2]! + 5, grid.positions[a * 2 + 1]!)).toBe(0);
  });
});
