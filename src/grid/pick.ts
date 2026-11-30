import { FLOOR_HEIGHT, ROOF_RISE } from '../config';
import { locateQuad, locateVertex, type Grid } from './grid';
import type { Occupancy } from './occupancy';

/**
 * Vertex a ray hit belongs to. Ground hit: the dual cell containing the point. Hit on building geometry
 * (point already nudged slightly into the surface): the built vertex of that quad whose stack reaches the
 * hit height, nearest to the point, so a wall that sits on a cell boundary never maps to the neighbour.
 */
export function vertexOfHit(g: Grid, occ: Occupancy, x: number, y: number, h: number, building: boolean): number {
  if (building) {
    const q = locateQuad(g, x, y);
    let best = -1, bd = Infinity;
    if (q >= 0) {
      for (let k = 0; k < 4; k++) {
        const v = g.quads[q * 4 + k]!;
        if (occ.floors(v) === 0 || h > occ.floors(v) * FLOOR_HEIGHT + ROOF_RISE + 0.05) continue;
        const d = Math.hypot(g.positions[v * 2]! - x, g.positions[v * 2 + 1]! - y);
        if (d < bd) { bd = d; best = v; }
      }
    }
    if (best >= 0) return best;
  }
  return locateVertex(g, x, y);
}
