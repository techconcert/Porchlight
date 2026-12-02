import { locateQuad, quadParams, type Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { makeGroundAt } from '../grid/terrain';
import { liftAt } from '../modules/ground';

/**
 * Height of the road surface at grid point (x, y): the ground field plus the rise of a bridge deck and its ramps (`liftAt`), the same functions the renderer uses.
 * Returns the constant 0 when the town has neither relief nor a bridge, so flat towns pay nothing.
 */
export function makeHeightAt(grid: Grid, occ: Occupancy): (x: number, y: number) => number {
  let bridge = false;
  for (let v = 0; v < grid.vertexCount && !bridge; v++) bridge = occ.isBridge(v);
  if (!bridge && !occ.relief) return () => 0;
  const ground = makeGroundAt(grid, occ);
  if (!bridge) return ground;
  return (x, y) => {
    const q = locateQuad(grid, x, y);
    if (q < 0) return 0;
    const [u, v] = quadParams(grid, q, x, y);
    const st = [0, 1, 2, 3].map((i) => occ.ground(grid.quads[q * 4 + i]!)) as unknown as [number, number, number, number];
    return ground(x, y) + liftAt(st, u, v);
  };
}
