// Beach finds (R7 #81, docs/engine-notes.md): where things can wash up, what lies there, the heron's visits and the saved collection. No Three.js.
import { slot } from '../saves';
import { locateQuad, locateVertex, type Grid } from '../grid/grid';
import { SEA, type Occupancy } from '../grid/occupancy';
import { WATERLINE } from '../grid/seabed';
import { makeRng } from '../grid/rng';
import { FIND_KINDS, KEEP_KINDS, type FindKind, type KeepKind } from '../theme/finds';

/** At most this many finds lie on the beach, this many at the start, then one every WASH_EVERY seconds; a find takes WASH_TIME to slide up the sand. */
export const MAX_FINDS = 4, START_FINDS = 2, WASH_EVERY = 45, WASH_TIME = 3;
/** The heron first comes after HERON_FIRST seconds, then every HERON_EVERY, for HERON_STAY. */
export const HERON_FIRST = 90, HERON_EVERY = 300, HERON_STAY = 40;
/** Where on the flat sand strip (signed distance from the land edge) a find comes to rest, and where the heron stands. */
export const FIND_S = WATERLINE * 0.5, HERON_S = WATERLINE * 0.8;
const ANGLES = 180, APART = 3;

/** A point on the outer coast: grid (x, y) at shore distance `FIND_S`, and the unit direction out to sea. */
export interface BeachSpot { x: number; y: number; ox: number; oy: number }
export interface Find extends BeachSpot { id: number; kind: FindKind; yaw: number; age: number }

/** The outer coast, one point per direction from the island centre: walk in from the sea until the sand is reached. */
export function beachSpots(grid: Grid, s = FIND_S): BeachSpot[] {
  let reach = 0;
  for (let v = 0; v < grid.vertexCount; v++) reach = Math.max(reach, Math.hypot(grid.positions[v * 2]!, grid.positions[v * 2 + 1]!));
  const out: BeachSpot[] = [];
  for (let k = 0; k < ANGLES; k++) {
    const a = (k / ANGLES) * Math.PI * 2, ox = Math.cos(a), oy = Math.sin(a);
    let r = reach + 8;
    while (r > 0 && grid.seabed.dist(ox * r, oy * r) > s) r -= 0.05;
    if (r > 0 && grid.seabed.dist(ox * r, oy * r) > s - 0.1) out.push({ x: ox * r, y: oy * r, ox, oy });
  }
  return out;
}

/** Is the sand at (x, y) free: nothing built on the nearest vertex, no river (a mouth cuts the beach) in the quad. */
export function sandFree(grid: Grid, occ: Occupancy, x: number, y: number): boolean {
  const v = locateVertex(grid, x, y), q = locateQuad(grid, x, y);
  if (v < 0 || q < 0) return false;
  if (occ.floors(v) > 0 || (occ.ground(v) !== 0 && occ.ground(v) !== SEA)) return false;
  return [0, 1, 2, 3].every((i) => !occ.hasRiver(grid.quads[q * 4 + i]!));
}

/** What lies on the beach of one island. Time is in seconds of real play. */
export class BeachFinds {
  items: Find[] = [];
  /** Changes whenever an item comes or goes. */
  version = 0;
  private rng: () => number;
  private next = WASH_EVERY;
  private id = 0;
  private t = 0;
  private spots: BeachSpot[];
  private herons: BeachSpot[];
  /** The heron's spots that are free now, worked out once per edit (`prune`), not every frame of a visit. */
  private free: BeachSpot[] | null = null;

  constructor(private grid: Grid, private occ: Occupancy, seed: number) {
    this.rng = makeRng(seed * 31 + 81);
    this.spots = beachSpots(grid);
    this.herons = beachSpots(grid, HERON_S);
    for (let i = 0; i < START_FINDS; i++) this.wash(WASH_TIME);
  }

  private wash(age = 0): void {
    if (this.items.length >= MAX_FINDS) return;
    for (let tries = 0; tries < 30; tries++) {
      const p = this.spots[Math.floor(this.rng() * this.spots.length)];
      if (!p || !sandFree(this.grid, this.occ, p.x, p.y) || this.items.some((i) => Math.hypot(i.x - p.x, i.y - p.y) < APART)) continue;
      const r = this.rng();
      this.items.push({ ...p, id: this.id++, kind: FIND_KINDS[r < 0.5 ? 0 : r < 0.8 ? 1 : 2]!, yaw: this.rng() * Math.PI * 2, age });
      this.version++;
      return;
    }
  }

  update(dt: number): void {
    this.t += dt;
    for (const i of this.items) i.age += dt;
    this.next -= dt;
    if (this.next <= 0) { this.next = WASH_EVERY; this.wash(); }
  }

  /** After an edit: whatever was built over is gone. */
  prune(): void {
    this.free = null;
    const n = this.items.length;
    this.items = this.items.filter((i) => sandFree(this.grid, this.occ, i.x, i.y));
    if (n !== this.items.length) this.version++;
  }

  take(id: number): FindKind | null {
    const k = this.items.findIndex((i) => i.id === id);
    if (k < 0) return null;
    const [it] = this.items.splice(k, 1);
    this.version++;
    return it!.kind;
  }

  /** Where the heron stands now, or null: the same stretch for the whole visit. */
  heron(): BeachSpot | null {
    const since = this.t - HERON_FIRST;
    if (since < 0 || since % HERON_EVERY > HERON_STAY) return null;
    const free = (this.free ??= this.herons.filter((p) => sandFree(this.grid, this.occ, p.x, p.y)));
    return free.length ? free[(Math.floor(since / HERON_EVERY) * 67 + 29) % free.length]! : null;
  }
}

export type Collection = Record<KeepKind, number>;
type Store = Pick<Storage, 'getItem' | 'setItem'>;
export const collectionKey = (seed: number) => slot(`finds.${seed}`);

export function loadCollection(seed: number, store: Store | null): Collection {
  const out = Object.fromEntries(KEEP_KINDS.map((k) => [k, 0])) as Collection;
  try {
    const raw = JSON.parse(store?.getItem(collectionKey(seed)) ?? '{}') as Partial<Collection>;
    for (const k of KEEP_KINDS) if (Number.isInteger(raw[k]) && raw[k]! > 0) out[k] = raw[k]!;
  } catch { /* storage blocked or a broken entry: start empty */ }
  return out;
}

export function saveCollection(seed: number, c: Collection, store: Store | null): void {
  try { store?.setItem(collectionKey(seed), JSON.stringify(c)); } catch { /* storage full or blocked: the collection lives until the page closes */ }
}
