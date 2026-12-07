import type { Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { hash } from '../grid/rng';
import type { Building } from './buildings';
import { WALL_SURFACE, key, wallSlots, type PlacedDecor } from './decor';

/** Share of the eligible home walls with a box, the clearance from a street planter, and the days one growth stage takes (stages 0 sprouts .. BOX_STAGES - 1 full bloom). */
export const BOX_CHANCE = 0.6, BOX_CLEAR = 0.35, BOX_STAGE_DAYS = 1, BOX_STAGES = 4;
/** A window box on a wall: (x, y) on the wall surface, (nx, ny) out into the street. `home`: the building whose window it is. */
export interface PlacedBox { id: string; home: number; x: number; y: number; nx: number; ny: number; variant: number; z?: number }

/** Window boxes (#72), a pure function of the town: straight, level, road-facing ground walls of homes, never a door or garage wall, never over a planter. */
export function placeBoxes(grid: Grid, occ: Occupancy, buildings: Building[], decor: PlacedDecor[], seed: number, variants: number): PlacedBox[] {
  const taken = new Set<string>(), home = new Map<number, number>(), out: PlacedBox[] = [];
  for (const b of buildings) {
    if (b.door) taken.add(key(b.door.q, b.door.v, b.door.n));
    if (b.garage) taken.add(key(b.garage.q, b.garage.v, b.garage.n));
    if (b.kind === 'home') for (const v of b.vertices) if (!home.has(v)) home.set(v, b.id);
  }
  for (const [id, s] of wallSlots(grid, occ)) {
    const h = hash(hash(s.q, s.v), s.n) ^ hash(seed, 72), id_ = home.get(s.v);
    if (s.shop || id_ === undefined || taken.has(id) || (hash(h, 1) % 100) >= BOX_CHANCE * 100) continue;
    const x = s.sx + s.nx * WALL_SURFACE, y = s.sy + s.ny * WALL_SURFACE;
    if (decor.some((d) => Math.hypot(d.x - x, d.y - y) < BOX_CLEAR)) continue;
    out.push({ id, home: id_, x, y, nx: s.nx, ny: s.ny, variant: hash(h, 2) % variants });
  }
  return out;
}

/** Remembers when each box appeared (in game days) and says how far it has grown. */
export class Growth {
  private born = new Map<string, number>();

  clear(): void { this.born.clear(); }

  /** The boxes that stand now: new walls start growing at `now`; walls that are gone are forgotten. */
  sync(boxes: PlacedBox[], now: number): void {
    const keep = new Map<string, number>();
    for (const b of boxes) keep.set(b.id, this.born.get(b.id) ?? now - (hash(b.id.length, b.x * 1000 | 0) % 100) / 250); // (a little apart, so a street does not flip at once)
    this.born = keep;
  }

  stage(id: string, now: number): number {
    return Math.max(0, Math.min(BOX_STAGES - 1, Math.floor((now - (this.born.get(id) ?? now)) / BOX_STAGE_DAYS)));
  }
}
