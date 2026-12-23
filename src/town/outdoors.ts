import type { Grid } from '../grid/grid';
import { makeGroundAt } from '../grid/terrain';
import type { Occupancy } from '../grid/occupancy';
import { hash } from '../grid/rng';
import { FLOOR_HEIGHT, WALK_SPEED } from '../config';
import { theme } from '../theme';
import type { ActDef } from '../theme/kits';
import type { Building } from './buildings';
import { astar } from './graph';
import type { WalkGraph } from './walks';
import { TRUNK } from './around';
import type { PlacedGarden, PlacedTree } from './props';
import type { PlacedBox } from './boxes';
import type { Walker } from './walkers';

/**
 * Residents who step outside (issue #24): now and then somebody at home steps onto the home's terrace to water the pots or read, or tends the home garden,
 * then goes back in. Purely visual: it never touches occupancy, graphs or routes, so it can never block building.
 * Daytime only and clear of the commute peaks (leave home 07:00 to 09:00, return 16:30 to 18:00), only for homes that have a terrace or a garden, at most MAX_OUT at once.
 */
export const MAX_OUT = 4;
/** Game seconds an outing lasts (min, max), to grow out of / shrink into the wall, and between two attempts to send somebody out. */
export const OUT_SECONDS = [18, 40] as const, OUT_FADE = 0.6, OUT_EVERY = 6;
/** The figure renderer lifts people by 0.07 (sidewalk height); spots sit that much lower so feet meet the deck or the grass. */
const FEET = 0.06;
/** The theme's acts done at a spot (R9-TS-08), in list order. */
const spotActs = (): ActDef[] => theme().residents.acts.filter((a) => a.at);
const inWindows = (w: readonly (readonly [number, number])[], h: number) => w.some(([a, b]) => h >= a && h <= b);
/** The daytime windows (the Bay: [[9.5, 16], [18.3, 19.3]]): the hours of the acts done at a spot. */
export const outWindows = (): readonly (readonly [number, number])[] => spotActs().flatMap((a) => a.hours);
export const outHour = (h: number) => spotActs().some((a) => inWindows(a.hours, h));

/** Gardening hours (#72), inside the daytime windows: residents with a garden or a window box go out first, twice as often. */
export const gardenWindows = (): readonly (readonly [number, number])[] => spotActs().flatMap((a) => a.first ?? []);
export const gardenHour = (h: number) => spotActs().some((a) => inWindows(a.first ?? [], h));
const actOf = (id: string): ActDef | undefined => theme().residents.acts.find((a) => a.id === id);
/** A resident waters a window box from this far out of its wall surface. */
const BOX_STAND = 0.14;
/** A gardener stands this far from the plot's middle towards the home (negative: away from it), at the gap in the bed's fence (render/props.ts), not in the bed. */
const GARDEN_STAND = -0.48;

/** Where a gardener of plot `g` stands (grid space). */
export const gardenStand = (g: Pick<PlacedGarden, 'x' | 'y' | 'dx' | 'dy'>): { x: number; y: number } => ({ x: g.x + g.dx * GARDEN_STAND, y: g.y + g.dy * GARDEN_STAND });

/** The id of the act (`ActDef.id`) a resident outdoors is doing. */
export type OutKind = string;
/** Where a resident of building `home` may stand: on a terrace deck (z above ground) or beside a garden bed. (dx, dy): unit facing, grid space. `walk`: the spot can be reached on foot from the home's door (a garden of the home on open ground); courtyard plots cannot. */
export interface OutSpot { home: number; kind: 'terrace' | 'garden' | 'box'; x: number; y: number; z: number; dx: number; dy: number; walk?: boolean }
/** A resident outdoors, with the fields the figure renderer reads (a walker standing still). `squash`: 1 upright, below 1 kneeling or sitting. */
export interface Outing {
  key: number; home: number; kind: OutKind;
  state: 'walk'; look: [number, number, number];
  x: number; y: number; z: number; dx: number; dy: number; sc: number; phase: number; squash: number;
  t: number; dur: number;
  /** Spot position and facing (the figure moves away from it while walking). */
  sx: number; sy: number; sdx: number; sdy: number;
  /** A resident who walks: the route from the door to the bed (grid points x, y, ...), its cumulative lengths, and the seconds one way takes. The outing lasts walkT + the stay + walkT. */
  pts?: number[]; cum?: number[]; walkT: number;
}

/**
 * Route on foot from the door of `home` to a garden bed at (x, y): along the sidewalk graph to the sidewalk node near the bed from which a straight line to the bed crosses
 * no building and leaves the street cell at once (nobody crosses a road to reach it), then that line. Null when there is no such node. Flat [x0, y0, x1, y1, ...].
 */
export function gardenRoute(grid: Grid, occ: Occupancy, walks: WalkGraph, home: number, x: number, y: number): number[] | null {
  const door = walks.doors.get(home);
  if (door === undefined) return null;
  const P = grid.positions;
  const nearest = (px: number, py: number) => { let b = -1, bd = Infinity; for (let v = 0; v < grid.vertexCount; v++) { const d = (P[v * 2]! - px) ** 2 + (P[v * 2 + 1]! - py) ** 2; if (d < bd) { bd = d; b = v; } } return b; };
  const open = (i: number): boolean => {
    const ax = walks.x[i]!, ay = walks.y[i]!, len = Math.hypot(x - ax, y - ay);
    for (let t = 0.1; t < len; t += 0.1) {
      const v = nearest(ax + ((x - ax) * t) / len, ay + ((y - ay) * t) / len);
      if (occ.floors(v) > 0 || occ.hasRiver(v) || (t > 0.6 && occ.hasRoad(v))) return false;
    }
    return true;
  };
  const near = Array.from({ length: walks.sidewalk }, (_, i) => i).filter((i) => Math.hypot(walks.x[i]! - x, walks.y[i]! - y) < 3.2).sort((a, b) => Math.hypot(walks.x[a]! - x, walks.y[a]! - y) - Math.hypot(walks.x[b]! - x, walks.y[b]! - y));
  for (const i of near.slice(0, 8)) {
    if (!open(i)) continue;
    const path = astar(walks, door, i);
    if (!path) continue;
    return [...path.flatMap((n) => [walks.x[n]!, walks.y[n]!]), x, y];
  }
  return null;
}

/** Terrace decks (a roof vertex that is flat), garden plots and window boxes of every home. Pure function of the town. */
export function buildSpots(grid: Grid, occ: Occupancy, buildings: Building[], gardens: PlacedGarden[], terrace: (v: number) => boolean, nbrs?: number[][], boxes: PlacedBox[] = [], trees: readonly PlacedTree[] = []): OutSpot[] {
  const P = grid.positions, out: OutSpot[] = [];
  const homes = new Set(buildings.filter((b) => b.kind === 'home').map((b) => b.id)), ground = makeGroundAt(grid, occ);
  for (const b of buildings) {
    if (b.kind !== 'home') continue;
    for (const v of b.vertices) {
      if (occ.floors(v) === 0 || !terrace(v)) continue;
      // Face away from the taller wall the deck leans against.
      let fx = 0, fy = 0;
      for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) if (grid.quads[q * 4 + k] === v) for (const n of [grid.quads[q * 4 + (k + 1) % 4]!, grid.quads[q * 4 + (k + 3) % 4]!]) if (occ.floors(n) > occ.floors(v)) { fx += P[v * 2]! - P[n * 2]!; fy += P[v * 2 + 1]! - P[n * 2 + 1]!; }
      const l = Math.hypot(fx, fy);
      out.push({ home: b.id, kind: 'terrace', x: P[v * 2]!, y: P[v * 2 + 1]!, z: occ.groundY(v) + occ.floors(v) * FLOOR_HEIGHT - FEET, dx: l > 1e-6 ? fx / l : 0, dy: l > 1e-6 ? fy / l : 1 });
    }
  }
  for (const g of gardens) {
    const at = gardenStand(g);
    if (trees.some((t) => Math.hypot(t.x - at.x, t.y - at.y) < TRUNK * (t.scale ?? 1))) continue; // (nobody stands in a trunk)
    const spot = { kind: 'garden' as const, ...at, z: ground(at.x, at.y) - FEET, dx: g.dx, dy: g.dy };
    if (homes.has(g.home)) out.push({ ...spot, home: g.home, walk: true });
    // A courtyard plot (no home of its own) is tended by the homes that surround it: the closest one at most, by hash, so one plot is not shared by the whole ring.
    else if (g.home < 0 && nbrs) {
      const around = [...new Set(nbrs[g.v]!.map((n) => buildings.find((b) => b.kind === 'home' && b.vertices.includes(n))?.id).filter((id): id is number => id !== undefined))];
      if (around.length) out.push({ ...spot, home: around[hash(g.v, 91) % around.length]! });
    }
  }
  // (z - 0.01: the sidewalk is a kerb above the ground, a little under the figure renderer's lift)
  for (const b of boxes) if (homes.has(b.home)) out.push({ home: b.home, kind: 'box', x: b.x + b.nx * BOX_STAND, y: b.y + b.ny * BOX_STAND, z: (b.z ?? 0) - 0.01, dx: -b.nx, dy: -b.ny, walk: true });
  return out;
}

type Resident = Pick<Walker, 'key' | 'home' | 'state' | 'place' | 'look'>;

export class Outdoors {
  readonly outings: Outing[] = [];
  private spots = new Map<number, OutSpot[]>();
  private timer = 0;
  private seq = 0;
  /** Route from a home's door to a garden bed (see `gardenRoute`); null or unset: the resident appears at the spot. */
  router: ((home: number, x: number, y: number) => number[] | null) | null = null;

  setSpots(list: OutSpot[]): void {
    this.spots.clear();
    for (const s of list) (this.spots.get(s.home) ?? this.spots.set(s.home, []).get(s.home)!).push(s);
    // A spot that is gone (edited away) sends its resident indoors at once.
    for (let i = this.outings.length - 1; i >= 0; i--) {
      const o = this.outings[i]!;
      if (!this.spots.get(o.home)?.some((s) => Math.hypot(s.x - o.sx, s.y - o.sy) < 0.35)) this.outings.splice(i, 1);
    }
  }

  clear(): void { this.outings.length = 0; this.timer = 0; }

  /** May this resident go out now? At home and indoors, in a daytime window, from a home with a spot, with nobody from that home out already. */
  eligible(w: Resident, hour: number): boolean {
    return outHour(hour) && w.state === 'rest' && w.place === 'home' && (this.spots.get(w.home)?.length ?? 0) > 0 && !this.outings.some((o) => o.home === w.home || o.key === w.key);
  }

  /** Advance by `dt` game seconds at `hour`. */
  update(hour: number, dt: number, walkers: Map<number, Resident>): void {
    const day = outHour(hour);
    for (let i = this.outings.length - 1; i >= 0; i--) {
      const o = this.outings[i]!, w = walkers.get(o.key);
      if (!w || w.home !== o.home || w.state !== 'rest' || w.place !== 'home') { this.outings.splice(i, 1); continue; }
      if (!day) o.t = Math.max(o.t, o.dur - (o.pts ? o.walkT : OUT_FADE)); // the window closed: go in (a walker starts the way back)
      o.t += dt;
      if (o.t >= o.dur) { this.outings.splice(i, 1); continue; }
      o.sc = Math.min(1, o.t / OUT_FADE, (o.dur - o.t) / OUT_FADE);
      if (o.pts) this.pose(o);
    }
    if ((this.timer -= dt) > 0 || !day) return;
    const gardening = gardenHour(hour);
    this.timer = gardening ? OUT_EVERY / 2 : OUT_EVERY;
    if (this.outings.length >= MAX_OUT) return;
    let cands = [...walkers.values()].filter((w) => this.eligible(w, hour)).sort((a, b) => a.key - b.key);
    if (!cands.length) return;
    const plants = (home: number) => this.spots.get(home)!.filter((s) => s.kind !== 'terrace');
    const gardeners = gardening ? cands.filter((w) => plants(w.home).length > 0) : [];
    if (gardeners.length) cands = gardeners;
    const n = this.seq++, w = cands[hash(n, 77) % cands.length]!, list = gardeners.length ? plants(w.home) : this.spots.get(w.home)!, s = list[hash(w.key, n + 3) % list.length]!;
    const r = hash(w.key, n + 9), act = spotActs().find((a) => (a.species === undefined || a.species === w.look[1]) && inWindows(a.hours, hour) && a.at![s.kind]?.(r));
    if (!act) return;
    const kind: OutKind = act.id;
    const stay = OUT_SECONDS[0] + ((r >>> 4) % 1000) / 1000 * (OUT_SECONDS[1] - OUT_SECONDS[0]), pts = s.walk ? this.router?.(s.home, s.x, s.y) ?? undefined : undefined;
    const o: Outing = {
      key: w.key, home: w.home, kind, state: 'walk', look: w.look, x: s.x, y: s.y, z: s.z, dx: s.dx, dy: s.dy, sc: 0, phase: 0, squash: act.squash,
      t: 0, dur: stay, sx: s.x, sy: s.y, sdx: s.dx, sdy: s.dy, walkT: 0,
    };
    if (pts && pts.length >= 4) {
      const cum = [0];
      for (let i = 2; i < pts.length; i += 2) cum.push(cum[cum.length - 1]! + Math.hypot(pts[i]! - pts[i - 2]!, pts[i + 1]! - pts[i - 1]!));
      o.pts = pts; o.cum = cum; o.walkT = cum[cum.length - 1]! / WALK_SPEED; o.dur = stay + 2 * o.walkT;
      this.pose(o);
    }
    this.outings.push(o);
  }

  /** Place a walking resident: out along the route, standing at the bed for the stay, back along the route. */
  private pose(o: Outing): void {
    const pts = o.pts!, cum = o.cum!, total = cum[cum.length - 1]!;
    const back = o.t > o.dur - o.walkT, walking = o.t < o.walkT || back;
    const s = walking ? (back ? (o.dur - o.t) : o.t) * WALK_SPEED : total;
    let i = 1; while (i < cum.length - 1 && cum[i]! < s) i++;
    const f = Math.min(1, Math.max(0, (s - cum[i - 1]!) / ((cum[i]! - cum[i - 1]!) || 1))), ax = pts[(i - 1) * 2]!, ay = pts[(i - 1) * 2 + 1]!, bx = pts[i * 2]!, by = pts[i * 2 + 1]!;
    o.x = ax + (bx - ax) * f; o.y = ay + (by - ay) * f;
    if (walking) {
      const l = Math.hypot(bx - ax, by - ay) || 1, sg = back ? -1 : 1;
      o.dx = (sg * (bx - ax)) / l; o.dy = (sg * (by - ay)) / l; o.phase = s * 14; o.squash = 1;
    } else { o.dx = o.sdx; o.dy = o.sdy; o.phase = 0; o.squash = actOf(o.kind)?.squash ?? 1; }
  }
}
