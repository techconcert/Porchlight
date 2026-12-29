// The ground a story prop really covers, taken from what it builds, so that it is not put up across a stream, a road, a shore or a house.
import { LAND, locateVertex } from '../grid/grid';
import { Builder } from '../theme/geo';
import type { Point, StoryProp } from '../theme/stories';
import type { Spot, StoryLand } from './stories';

/** Sampling step on the ground (a cell is about 1 wide). */
const STEP = 0.2;
const made = new WeakMap<StoryProp, Point[]>();

/** Points (stage frame) under everything the prop builds, standing and moving parts where they are built. */
export function footprint(prop: StoryProp): Point[] {
  let out = made.get(prop);
  if (out) return out;
  const b = new Builder(), seen = new Map<string, Point>();
  prop.build(b, { lod: 1, season: 'summer', variant: 0 });
  for (const part of Object.values(prop.moving ?? {})) part(b, { lod: 1 });
  const at = (i: number): Point => [b.pos[i * 3]!, b.pos[i * 3 + 2]!];
  for (let t = 0; t < b.idx.length; t += 3) {
    const [p, q, r] = [at(b.idx[t]!), at(b.idx[t + 1]!), at(b.idx[t + 2]!)];
    const n = Math.max(1, Math.ceil(Math.max(Math.hypot(q[0] - p[0], q[1] - p[1]), Math.hypot(r[0] - p[0], r[1] - p[1]), Math.hypot(r[0] - q[0], r[1] - q[1])) / STEP));
    for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) {
      const x = p[0] + ((q[0] - p[0]) * i + (r[0] - p[0]) * j) / n, z = p[1] + ((q[1] - p[1]) * i + (r[1] - p[1]) * j) / n;
      seen.set(`${Math.round(x / STEP)},${Math.round(z / STEP)}`, [x, z]);
    }
  }
  made.set(prop, (out = [...seen.values()]));
  return out;
}

/**
 * What is under the prop at `s` that must not be: a building or a road (a pier counts) for every prop; a river too, except under the one that spans it; the sea or the open sky too,
 * except under the props that are meant to reach over it. Null: clear.
 */
export function fouls(l: StoryLand, s: Spot, prop: StoryProp): 'off the map' | 'building' | 'road' | 'river' | 'water' | null {
  const { grid, occ } = l, c = Math.cos(s.yaw), n = Math.sin(s.yaw);
  const overWater = prop.where === 'edge' || prop.where === 'water', overRiver = prop.where === 'stream' || prop.where === 'water';
  for (const [x, z] of footprint(prop)) {
    const v = locateVertex(grid, s.x + x * c + z * n, -(s.z - x * n + z * c));
    if (v < 0) { if (overWater) continue; return 'off the map'; }
    if (occ.floors(v) > 0) return 'building';
    if (occ.hasRoad(v) || occ.hasPier(v)) return 'road';
    if (occ.hasRiver(v) && !overRiver) return 'river';
    if (grid.terrain[v] !== LAND && !overWater) return 'water';
  }
  return null;
}
