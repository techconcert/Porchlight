import { locateQuad, quadParams, type Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { liftAt } from '../modules/ground';

/**
 * Rise of the road surface above ground at grid point (x, y), the same function the renderer uses for the deck and its ramps.
 * Returns the constant 0 when the town has no bridge, so flat towns pay nothing.
 */
export function makeHeightAt(grid: Grid, occ: Occupancy): (x: number, y: number) => number {
  let bridge = false;
  for (let v = 0; v < grid.vertexCount && !bridge; v++) bridge = occ.isBridge(v);
  if (!bridge) return () => 0;
  return (x, y) => {
    const q = locateQuad(grid, x, y);
    if (q < 0) return 0;
    const [u, v] = quadParams(grid, q, x, y);
    const st = [0, 1, 2, 3].map((i) => occ.ground(grid.quads[q * 4 + i]!)) as unknown as [number, number, number, number];
    return liftAt(st, u, v);
  };
}
