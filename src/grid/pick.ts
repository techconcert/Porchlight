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

/**
 * The first built stack a ray enters (its dual cell, from its ground to its roof), for worlds whose buildings are not in the meshes the ray is cast at
 * (Kelp's habitats): without it a pointer on a wall or dome picks the sand behind the building. `y` is where the ray went in; `roof` when from above.
 */
export function stackOnRay(g: Grid, occ: Occupancy, o: Vec, d: Vec, far: number): { v: number; y: number; roof: boolean; distance: number } | null {
  if (d.y >= 0) return null;
  const HIGH = 12, DOME = 0.25, STEP = 0.04; // (no town stands higher than HIGH; a dome bulges DOME over its top deck)
  let above = -1; // the vertex whose roof the last sample was over
  for (let t = Math.max(0, (HIGH - o.y) / d.y); t < far; t += STEP) {
    const y = o.y + d.y * t;
    if (y < -1) break;
    const v = locateVertex(g, o.x + d.x * t, -(o.z + d.z * t));
    const f = v < 0 ? 0 : occ.floors(v);
    if (!f) { above = -1; continue; }
    const top = occ.groundY(v) + f * FLOOR_HEIGHT + DOME;
    if (y > top) { above = v; continue; }
    if (y < occ.groundY(v)) { above = -1; continue; }
    return { v, y, roof: above === v, distance: t };
  }
  return null;
}
type Vec = { x: number; y: number; z: number };
