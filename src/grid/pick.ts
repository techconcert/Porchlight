import { FLOOR_HEIGHT } from '../config';
import { theme } from '../theme';
import { locateQuad, locateVertex, type Grid } from './grid';
import type { Occupancy } from './occupancy';

/**
 * Vertex a ray hit belongs to. Ground hit: the dual cell containing the point. Hit on building geometry
 * (point already nudged slightly into the surface; `h` is the absolute hit height, compared with the stack on top of its own ground): the built vertex of that quad whose stack reaches the
 * hit height, nearest to the point, so a wall that sits on a cell boundary never maps to the neighbour.
 */
export function vertexOfHit(g: Grid, occ: Occupancy, x: number, y: number, h: number, building: boolean): number {
  if (building) {
    const q = locateQuad(g, x, y);
    let best = -1, bd = Infinity;
    if (q >= 0) {
      for (let k = 0; k < 4; k++) {
        const v = g.quads[q * 4 + k]!;
        if (occ.floors(v) === 0 || h > occ.groundY(v) + occ.floors(v) * FLOOR_HEIGHT + theme().build.roofRise + 0.05) continue;
        const d = Math.hypot(g.positions[v * 2]! - x, g.positions[v * 2 + 1]! - y);
        if (d < bd) { bd = d; best = v; }
      }
    }
    if (best >= 0) return best;
  }
  return locateVertex(g, x, y);
}

/**
 * Storey level a ray hit sits in. A surface facing up at a floor line (a terrace deck, the ground) belongs to the level above it,
 * one facing down (a soffit) to the level below, so the exposed ground or deck under a stilted gap picks that gap.
 */
export function levelOfHit(y: number, normalY: number): number {
  const eps = 0.02 * Math.sign(normalY) * (Math.abs(normalY) > 0.5 ? 1 : 0);
  return Math.max(0, Math.floor(y / FLOOR_HEIGHT + eps));
}
