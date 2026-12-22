// The grid of a map in the active world: the one island, or (#203, `Theme.islands`) an archipelago. Levels: an archipelago is flat per island (the islands float at different heights instead).
import { GRID_RADIUS, LATTICE_EDGE, RELAX_ITERATIONS } from '../config';
import { theme } from '../theme';
import { makeArchipelago } from './archipelago';
import { buildGrid, type Grid } from './grid';
import { makeTerrain } from './terrain';

/** `single`: the old one-island layout even in an archipelago world (island codes and saves made before #203). */
export function makeWorldGrid(seed: number, single = false): Grid {
  const base = { radius: GRID_RADIUS, seed, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS };
  return buildGrid(theme().islands && !single ? { ...base, arch: makeArchipelago(seed) } : base);
}
export const levelsFor = (grid: Grid, seed: number): Uint8Array | undefined => (grid.islands ? undefined : makeTerrain(grid, seed));
