import { WATERFALL_DROP } from '../config';
import { LAND, locateQuad, type Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';

/** What the ambient soundscape reads from the world around the view centre (see mix.ts). */
export interface Sense { coast: number; river: number; fall: number; walkers: number }

/** The parts of the world the sensor reads (the real `World` fits). */
export interface Sensed { grid: Grid; occ: Occupancy; peds: { walkers: ReadonlyMap<number, { state: string; x: number; y: number }> } }

/** Sample offsets, unit radius: the centre, a ring at half and a ring at full radius. Built once. */
const RING = 8, OFFSETS: [number, number][] = [[0, 0]];
for (const r of [0.5, 1]) for (let k = 0; k < RING; k++) OFFSETS.push([r * Math.cos((k + (r < 1 ? 0.5 : 0)) * 2 * Math.PI / RING), r * Math.sin((k + (r < 1 ? 0.5 : 0)) * 2 * Math.PI / RING)]);

/**
 * Reads the world around grid point (cx, cy) within `radius`: the share of sample points over water (outside the grid counts as sea) scaled so a shoreline in view is already 1, rivers and waterfalls
 * found in the sampled quads, and the walkers within `walkRadius`. Writes into `out`; allocates nothing.
 */
export function sense(w: Sensed, cx: number, cy: number, radius: number, walkRadius: number, out: Sense): Sense {
  const { grid, occ } = w;
  let wet = 0, rivers = 0, falls = 0;
  for (const [ox, oy] of OFFSETS) {
    const q = locateQuad(grid, cx + ox * radius, cy + oy * radius);
    if (q < 0) { wet += 1; continue; }
    let water = 0, river = false;
    for (let k = 0; k < 4; k++) {
      const v = grid.quads[q * 4 + k]!;
      if (grid.terrain[v] !== LAND) water++;
      if (occ.hasRiver(v)) {
        river = true;
        const n = grid.quads[q * 4 + (k + 1) % 4]!;
        if (occ.hasRiver(n) && Math.abs(occ.level(v) - occ.level(n)) >= WATERFALL_DROP) falls++;
      }
    }
    wet += water / 4;
    if (river) rivers++;
  }
  out.coast = Math.min(1, (wet / OFFSETS.length) * 3);
  out.river = Math.min(1, rivers / 3);
  out.fall = Math.min(1, falls / 2);
  let n = 0;
  const r2 = walkRadius * walkRadius;
  for (const p of w.peds.walkers.values()) if (p.state === 'walk' && (p.x - cx) ** 2 + (p.y - cy) ** 2 < r2) n++;
  out.walkers = n;
  return out;
}
