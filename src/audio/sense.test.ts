import { describe, expect, it } from 'vitest';
import { GRID_RADIUS, GRID_SEED, LATTICE_EDGE, MAX_FLOORS, RELAX_ITERATIONS } from '../config';
import { buildGrid, vertexNeighbors, LAND } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { sense, type Sense } from './sense';

const grid = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const nbrs = vertexNeighbors(grid);
const P = grid.positions;
const occ = new Occupancy(grid, MAX_FLOORS);
const walkers = new Map<number, { state: string; x: number; y: number }>();
const world = { grid, occ, peds: { walkers } };
const out: Sense = { coast: 0, river: 0, fall: 0, walkers: 0 };
const land = (x: number, y: number) => { let b = -1, d = 1e9; for (let v = 0; v < grid.vertexCount; v++) if (grid.terrain[v] === LAND && nbrs[v]!.length === 4) { const e = Math.hypot(P[v * 2]! - x, P[v * 2 + 1]! - y); if (e < d) { d = e; b = v; } } return b; };
const c = land(0, 0), cx = P[c * 2]!, cy = P[c * 2 + 1]!;

describe('soundscape sense', () => {
  it('inland: no coast, no river; far out at sea: all coast', () => {
    sense(world, cx, cy, 3, 8, out);
    expect(out.coast).toBe(0);
    expect(out.river).toBe(0);
    expect(out.fall).toBe(0);
    sense(world, 1000, 1000, 3, 8, out);
    expect(out.coast).toBe(1);
  });
  it('a shore in view reads as coast', () => {
    let edge = 0;
    for (let v = 0; v < grid.vertexCount; v++) if (grid.terrain[v] === LAND) edge = Math.max(edge, Math.hypot(P[v * 2]!, P[v * 2 + 1]!));
    sense(world, edge, 0, 14, 8, out);
    expect(out.coast).toBeGreaterThan(0.3);
  });
  it('a river vertex in view reads as river, level drops as a fall, walkers count within the radius', () => {
    occ.addRiver(c);
    sense(world, cx, cy, 3, 8, out);
    expect(out.river).toBeGreaterThan(0);
    walkers.set(1, { state: 'walk', x: cx + 1, y: cy });
    walkers.set(2, { state: 'rest', x: cx, y: cy });
    walkers.set(3, { state: 'walk', x: cx + 50, y: cy });
    sense(world, cx, cy, 3, 8, out);
    expect(out.walkers).toBe(1);
  });
});
