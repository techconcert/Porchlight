// Story props (R15 #220, docs/specs/story-props.md): where a prop may stand, the town's running scenes, and the pure posing behind the `Stage` verbs. No three.js here.
import { LAND, locateVertex, type Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import type { PoseName, PuffKind, Point, Stage, StoryProp, StoryWeather, ActorVerbs, PartVerbs, SayMood, StorySound } from '../theme/stories';
import type { Mood } from './life';
import type { Season } from './season';

export const STORY_RIM = 2.4, MAX_STORIES = 12, MAX_SCENES = 2;
/** Growing in and out at the rim, seconds. */
const GROW = 0.4;

// ---- placement

export interface StoryLand {
  grid: Grid; occ: Occupancy; nbrs: number[][];
  /** Vertices that hold a planted tree. */
  planted: { has(v: number): boolean };
}
/** Where a prop stands: stage origin in world x, z, its facing, the clear entry direction (stage frame) or null when every entry is built on, and the vertices it covers. */
export interface Spot { x: number; z: number; yaw: number; entry: number | null; cells: number[] }

/** Entry directions in the stage frame: the sides first, so a scene is seen side on. */
const ENTRIES = [2, -2, 1, -1, 3, -3, 0, 4].map((k) => (k * Math.PI) / 4);

const within = (nbrs: number[][], v: number, hops: number, test: (u: number) => boolean): number => {
  let ring = [v];
  const seen = new Set(ring);
  for (let h = 0; h < hops; h++) {
    const next: number[] = [];
    for (const a of ring) for (const u of nbrs[a]!) if (!seen.has(u)) { if (test(u)) return u; seen.add(u); next.push(u); }
    ring = next;
  }
  return -1;
};
const wet = (where: StoryProp['where']) => where === 'water' || where === 'stream';
/** One vertex of the footprint: does it suit the prop and is it free? */
function free(l: StoryLand, v: number, where: StoryProp['where']): boolean {
  const { grid, occ } = l;
  if (grid.boundary[v] || occ.floors(v) > 0 || l.planted.has(v)) return false;
  if (where === 'water') return grid.terrain[v] !== LAND && !occ.hasPier(v) && !occ.hasRoad(v);
  if (where === 'stream') return occ.hasRiver(v) && !occ.hasRoad(v);
  return occ.buildable(v) && occ.ground(v) === 0;
}
/** May the prop stand at v? Null when not. `taken`: vertices under other props. A prop already standing may have no clear entry left (`standing`): it stays and rests. */
export function spotAt(l: StoryLand, v: number, prop: StoryProp, taken: ReadonlySet<number> = new Set(), standing = false): Spot | null {
  const { grid, occ, nbrs } = l;
  if (v < 0 || v >= grid.vertexCount || taken.has(v) || !free(l, v, prop.where)) return null;
  if (prop.where === 'beach' && within(nbrs, v, 2, (u) => grid.terrain[u] !== LAND) < 0) return null;
  if (prop.where === 'edge' && !nbrs[v]!.some((u) => grid.terrain[u] !== LAND || grid.boundary[u])) return null;
  if (prop.where === 'slope' && !nbrs[v]!.some((u) => occ.groundY(u) !== occ.groundY(v))) return null;
  let near = -1;
  if (prop.near === 'walk') near = within(nbrs, v, 2, (u) => occ.hasRoad(u));
  else if (prop.near === 'home') near = within(nbrs, v, 2, (u) => occ.floors(u) > 0);
  else if (prop.near === 'tree') near = within(nbrs, v, 2, (u) => l.planted.has(u));
  if (prop.near && prop.near !== 'rock' && near < 0) return null; // (rocks are not on the grid: no test yet)
  const cells = [v];
  let x = grid.positions[v * 2]!, z = -grid.positions[v * 2 + 1]!;
  if (prop.cells === 2) {
    const u = nbrs[v]!.find((n) => !taken.has(n) && free(l, n, prop.where));
    if (u === undefined) return null;
    cells.push(u);
    x = (x + grid.positions[u * 2]!) / 2; z = (z - grid.positions[u * 2 + 1]!) / 2;
  }
  // the front faces what the prop is near; otherwise the default view
  const yaw = near >= 0 ? Math.atan2(grid.positions[near * 2]! - x, -grid.positions[near * 2 + 1]! - z) : 0;
  const clear = (a: number): boolean => {
    for (let d = 0.6; d <= STORY_RIM + 1e-6; d += 0.45) {
      const X = x + Math.sin(yaw + a) * d, Z = z + Math.cos(yaw + a) * d, u = locateVertex(grid, X, -Z);
      if (u < 0 || grid.boundary[u] || occ.floors(u) > 0 || (taken.has(u) && !cells.includes(u))) return false;
      if (!wet(prop.where) && (grid.terrain[u] !== LAND || occ.hasRiver(u))) return false;
    }
    return true;
  };
  const entry = ENTRIES.find(clear) ?? null;
  return entry === null && !standing ? null : { x, z, yaw, entry, cells };
}
export const toWorld = (s: Spot, x: number, z: number): Point => {
  const c = Math.cos(s.yaw), n = Math.sin(s.yaw);
  return [s.x + x * c + z * n, s.z - x * n + z * c];
};

// ---- posing

export interface ActorPose {
  x: number; y: number; z: number; yaw: number; scale: number; visible: boolean;
  /** Distance walked (stage units), for the legs, and how much the actor is walking (0 to 1). */
  dist: number; walking: number;
  poses: Partial<Record<PoseName, number>>;
  holding: string | null;
}
export interface PartPose { turn: [number, number, number]; move: [number, number, number]; scale: number; visible: boolean }
export interface Puff { x: number; y: number; z: number; t0: number; kind: PuffKind }
export interface Say { actor: string; mood: Mood; t0: number }
export interface Pose { actors: Record<string, ActorPose>; parts: Record<string, PartPose>; puffs: Puff[]; says: Say[]; sounds: { name: StorySound; t0: number }[] }
/** Seconds a mood bubble shows. */
export const SAY_SECONDS = 2.2;
const MOODS: Record<SayMood, Mood> = { alarm: 'alarm', heart: 'heart', happy: 'happy', question: 'question', angry: 'angry', music: 'note', sleep: 'zzz' };

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => { const t = clamp01(v); return t * t * (3 - 2 * t); };
const turnTo = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
/** The point d along a path. */
function along(path: Point[], lens: number[], d: number): Point {
  let i = 0;
  while (i < lens.length - 1 && d > lens[i]!) d -= lens[i++]!;
  const a = path[i]!, b = path[i + 1] ?? a, k = lens[i] ? clamp01(d / lens[i]!) : 0;
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}

/** Everything on the stage at second t of a run. A pure function: nothing is carried over from frame to frame. */
/** `resting`: only the prop's `idle`. */
export function pose(prop: StoryProp, seed: number, t: number, entry = Math.PI / 2, resting = false): Pose {
  const actors: Record<string, ActorPose> = {}, parts: Record<string, PartPose> = {}, puffs: Puff[] = [], sounds: Pose['sounds'] = [], says: Say[] = [];
  const hops: Record<string, number> = {};
  const rim = STORY_RIM, onRim = (p: Point) => Math.hypot(p[0], p[1]) >= rim - 0.1;
  const actor = (name: string): ActorVerbs => {
    if (!prop.cast[name]) throw new Error(`no actor ${name}`);
    const a = (actors[name] ??= { x: 0, y: 0, z: 0, yaw: 0, scale: 1, visible: false, dist: 0, walking: 0, poses: {}, holding: null });
    const v: ActorVerbs = {
      at(x, z, yaw = 0, t0 = 0) { if (t >= t0) { Object.assign(a, { x, z, yaw, visible: true, scale: 1 }); } return v; },
      walk(t0, t1, path) {
        if (t < t0) return v;
        const came = !a.visible, pts = !came && Math.hypot(path[0]![0] - a.x, path[0]![1] - a.z) > 1e-6 ? [[a.x, a.z] as Point, ...path] : path;
        const lens = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i]![0], p[1] - pts[i]![1])), total = lens.reduce((s, l) => s + l, 0);
        const d = clamp01((t - t0) / (t1 - t0)) * total, p = along(pts, lens, d), q = along(pts, lens, d - 0.15), r = along(pts, lens, d + 0.15);
        const heading = Math.atan2(r[0] - q[0], r[1] - q[1]);
        a.x = p[0]; a.z = p[1]; a.dist += d; a.visible = true;
        a.yaw = came ? heading : turnTo(a.yaw, heading, ease((t - t0) / 0.3));
        if (t < t1) a.walking = ease((t - t0) / 0.2) * ease((t1 - t) / 0.2);
        if (came) a.scale = onRim(pts[0]!) ? clamp01((t - t0) / GROW) : 1;
        if (onRim(pts[pts.length - 1]!)) { a.scale = Math.min(a.scale, clamp01((t1 - t) / GROW)); if (t >= t1) a.visible = false; }
        return v;
      },
      hop(t0, n = 1) { const u = (t - t0) / 0.35; if (u >= 0 && u < n) hops[name] = Math.sin((u % 1) * Math.PI) * 0.12; return v; },
      hide(t0, t1) { if (t >= t0 && t < t1) a.visible = false; return v; },
      pose(p, t0, t1) { const w = Math.min(ease((t - t0) / 0.3), ease((t1 - t) / 0.3)); if (w > 0) a.poses[p] = w; return v; },
      look(x, z, t0 = 0) { if (t >= t0) a.yaw = turnTo(a.yaw, Math.atan2(x - a.x, z - a.z), ease((t - t0) / 0.35)); return v; },
      hold(thing, t0 = 0, t1 = Infinity) { if (t >= t0 && t < t1) a.holding = thing; return v; },
      say(mood, t0) {
        if (t < t0 || !a.visible) return v;
        if (!(mood in MOODS)) stage.puff(a.x, a.y + 0.68, a.z, t0, mood as PuffKind);
        else if (t < t0 + SAY_SECONDS) says.push({ actor: name, mood: MOODS[mood as SayMood], t0 });
        return v;
      },
    };
    return v;
  };
  const part = (name: string): PartVerbs => {
    const p = (parts[name] ??= { turn: [0, 0, 0], move: [0, 0, 0], scale: 1, visible: true });
    const k = (t0: number, t1: number) => ease((t - t0) / Math.max(1e-3, t1 - t0));
    const v: PartVerbs = {
      turn(t0, t1, rx, ry = 0, rz = 0) { const w = k(t0, t1); p.turn = [p.turn[0] + rx * w, p.turn[1] + ry * w, p.turn[2] + rz * w]; return v; },
      move(t0, t1, x, y, z) { const w = k(t0, t1); p.move = [p.move[0] + x * w, p.move[1] + y * w, p.move[2] + z * w]; return v; },
      scale(t0, t1, s) { p.scale *= 1 + (s - 1) * k(t0, t1); return v; },
      hide(t0, t1) { if (t >= t0 && t < t1) p.visible = false; return v; },
    };
    return v;
  };
  const n = Math.sin(entry), c = Math.cos(entry);
  const stage: Stage = {
    rim,
    entry: (d = rim, side = 0) => [n * d - c * side, c * d + n * side],
    rnd: (k) => { const x = Math.sin((seed + 1) * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); },
    actor, part,
    puff: (x, y, z, t0, kind) => { if (t >= t0 && t < t0 + 1.6) puffs.push({ x, y, z, t0, kind }); },
    sound: (name, t0) => { if (t >= t0) sounds.push({ name, t0 }); },
  };
  prop.idle?.(stage, t);
  if (!resting) prop.play(stage, t);
  for (const [name, y] of Object.entries(hops)) actors[name]!.y = y;
  return { actors, parts, puffs, says, sounds };
}

// ---- the town's list and its clock

export interface Conditions { hour: number; season: Season; weather: StoryWeather; /** May a scene start by itself at this spot (near enough to be seen)? */ near?: (s: Spot) => boolean }
export interface Standing { v: number; i: number; prop: StoryProp; spot: Spot; /** Seconds into the running scene, or -1. */ t: number; seed: number; wait: number; held: boolean }

export function mayStart(p: StoryProp, c: Conditions): boolean {
  return (!p.hours || p.hours.some(([a, b]) => (a <= b ? c.hour >= a && c.hour < b : c.hour >= a || c.hour < b))) && (!p.seasons || p.seasons.includes(c.season)) && (!p.weather || p.weather.includes(c.weather) || (c.weather === 'clear' && p.weather.includes('windy')));
}

/** The running side of `World.stories` (vertex to prop index): spots, rest periods and at most two scenes. */
export class StoryShow {
  readonly standing = new Map<number, Standing>();
  /** Bumped when a prop, its spot or the set of running scenes changes (the renderer rebuilds then). */
  version = 0;
  constructor(readonly list: Map<number, number>, readonly props: readonly StoryProp[], readonly land: StoryLand, readonly random: () => number = Math.random) {}
  private taken(but = -1): Set<number> { return new Set([...this.standing.values()].filter((s) => s.v !== but).flatMap((s) => s.spot.cells)); }
  private rest(p: StoryProp): number { return p.rest[0] + (p.rest[1] - p.rest[0]) * this.random(); }
  /** Where prop i could be put, or null. */
  canAdd(v: number, i: number): Spot | null {
    const p = this.props[i];
    return p && this.list.size < MAX_STORIES ? spotAt(this.land, v, p, this.taken()) : null;
  }
  add(v: number, i: number): boolean {
    if (!this.canAdd(v, i)) return false;
    this.list.set(v, i);
    this.sync();
    return true;
  }
  /** The prop covering vertex v. */
  at(v: number): Standing | undefined { for (const s of this.standing.values()) if (s.spot.cells.includes(v)) return s; return undefined; }
  remove(v: number): Standing | undefined {
    const s = this.at(v);
    if (s) { this.list.delete(s.v); this.standing.delete(s.v); this.version++; }
    return s;
  }
  /** After any edit: props built over are gone (their scene with them), the rest find their entry again. */
  sync(): void {
    let changed = false;
    for (const v of [...this.standing.keys()]) if (this.list.get(v) !== this.standing.get(v)!.i) { this.standing.delete(v); changed = true; }
    for (const [v, i] of this.list) {
      const prop = this.props[i], old = this.standing.get(v), spot = prop && spotAt(this.land, v, prop, this.taken(v), true);
      if (!prop || !spot) { this.list.delete(v); if (old) { this.standing.delete(v); changed = true; } continue; }
      if (!old) { this.standing.set(v, { v, i, prop, spot, t: -1, seed: 0, wait: this.rest(prop) * 0.15, held: false }); changed = true; }
      else {
        if (JSON.stringify(old.spot) !== JSON.stringify(spot)) changed = true;
        old.spot = spot;
        if (spot.entry === null && old.t >= 0) { old.t = -1; old.wait = this.rest(prop); changed = true; }
      }
    }
    if (changed) this.version++;
  }
  running(): Standing[] { return [...this.standing.values()].filter((s) => s.t >= 0); }
  /** Start v's scene now (a tap): refused while it runs, while two others do, or with every entry built on. */
  play(v: number): boolean {
    const s = this.at(v);
    if (!s || s.t >= 0 || s.spot.entry === null || this.running().length >= MAX_SCENES) return false;
    s.t = 0; s.held = false; s.seed = Math.floor(this.random() * 1e6);
    this.version++;
    return true;
  }
  /** Freeze v's scene at second t (screenshots). */
  hold(v: number, t: number): boolean {
    const s = this.at(v);
    if (!s || (s.t < 0 && !this.play(s.v))) return false;
    s.t = t; s.held = true; s.seed = 1;
    return true;
  }
  update(dt: number, c: Conditions): void {
    for (const s of this.standing.values()) {
      if (s.t >= 0) {
        if (s.held) continue;
        s.t += dt;
        if (s.t >= s.prop.length) { s.t = -1; s.wait = this.rest(s.prop); this.version++; }
      } else if ((s.wait -= dt) <= 0 && mayStart(s.prop, c) && (c.near?.(s.spot) ?? true)) this.play(s.v);
    }
  }
}
