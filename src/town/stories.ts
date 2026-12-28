// Story props (R15 #220, docs/specs/story-props.md): where a prop may stand, the town's running scenes, and the pure posing behind the `Stage` verbs. No three.js here.
import { LAND, locateVertex, type Grid } from '../grid/grid';
import { hash, makeRng } from '../grid/rng';
import { WATER_Y } from '../config';
import { WATERLINE } from '../grid/seabed';
import type { Occupancy } from '../grid/occupancy';
import type { PoseName, PuffKind, Point, Stage, StoryProp, StoryWeather, ActorVerbs, PartVerbs, SayMood, StorySound } from '../theme/stories';
import type { Mood } from './life';
import type { Season } from './season';
import { fouls } from './footprint';

export const STORY_RIM = 2.4, MAX_STORIES = 12, MAX_SCENES = 2;
/** Growing in and out at the rim, seconds. */
const GROW = 0.4;
/** Round a standing prop at rest, no animal stands (the honey tree's crown reaches this far). */
const PROP_ROUND = 1.3;
/** Added to a prop's number in `World.stories` when Generate placed it (the low bits are the number). */
export const GENERATED = 8;
/** Rocks and nearness (world units): the stage clears what stands closer than CLEARED. */
const CLEARED = 1.15, ROCK_REACH = 2.6;

// ---- placement

export interface StoryLand {
  grid: Grid; occ: Occupancy; nbrs: number[][];
  /** Vertices that hold a planted tree. */
  planted: { has(v: number): boolean };
  /** The rocks lying about (grid x, y), for `near: 'rock'`; a stone wall of a hill counts too. */
  rocks?: readonly { x: number; y: number }[];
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
/** The yaw from (x, z) out to the sea (in Cloudrest the open sky past an island's edge): towards the nearest water round v, averaged a little so that one odd cell does not turn the front. */
function seaward(l: StoryLand, v: number, x: number, z: number): number | null {
  const P = l.grid.positions, wet: [number, number, number][] = [], seen = new Set([v]);
  for (let ring = [v], h = 0; h < 4 && ring.length; h++) {
    const next: number[] = [];
    for (const a of ring) for (const u of l.nbrs[a]!) if (!seen.has(u)) {
      seen.add(u); next.push(u);
      if (l.grid.terrain[u] !== LAND) { const dx = P[u * 2]! - x, dz = -P[u * 2 + 1]! - z; wet.push([dx, dz, Math.hypot(dx, dz)]); }
    }
    ring = next;
  }
  if (!wet.length) return null;
  const reach = Math.min(...wet.map((w) => w[2])) + 1.2;
  let sx = 0, sz = 0;
  for (const [dx, dz, d] of wet) if (d < reach) { sx += (dx / d) * (reach - d); sz += (dz / d) * (reach - d); }
  return Math.atan2(sx, sz);
}
/** How far inside the island's real rim an `edge` prop's origin stands, and the furthest the rim may be from its vertex. */
const RIM_BACK = 0.12, RIM_MAX = 3;
/** Floating islands: the grass ends where the shore field reaches the waterline, well past the last land vertex. The nearest point of that rim from (x, z), and the yaw out over it. */
function islandRim(grid: Grid, x: number, z: number): { x: number; z: number; yaw: number } | null {
  const d = grid.seabed.dist, y = -z, gx = d(x + 0.5, y) - d(x - 0.5, y), gy = d(x, y + 0.5) - d(x, y - 0.5), g = Math.hypot(gx, gy);
  if (g < 1e-6) return null;
  for (let r = 0; r <= RIM_MAX; r += 0.05) {
    if (d(x + (gx / g) * r, y + (gy / g) * r) >= WATERLINE) return { x: x + (gx / g) * (r - RIM_BACK), z: z - (gy / g) * (r - RIM_BACK), yaw: Math.atan2(gx, -gy) };
  }
  return null;
}
const wet = (where: StoryProp['where']) => where === 'water' || where === 'stream';
/** One vertex of the footprint: does it suit the prop and is it free? */
function free(l: StoryLand, v: number, where: StoryProp['where']): boolean {
  const { grid, occ } = l;
  if (grid.boundary[v] || occ.floors(v) > 0 || l.planted.has(v)) return false;
  if (where === 'water') return grid.terrain[v] !== LAND && !occ.hasPier(v) && !occ.hasRoad(v);
  if (where === 'stream') return occ.hasRiver(v) && !occ.hasRoad(v);
  return occ.buildable(v) && occ.ground(v) === 0;
}
const NEAR = { walk: 'road', home: 'house', tree: 'tree', rock: 'rock or slope' } as const;
const CROWDED = 'Too hemmed in here';
/** Why `free` said no. */
function unfree(l: StoryLand, v: number, where: StoryProp['where']): string {
  const { grid, occ } = l;
  if (grid.boundary[v]) return 'Too near the edge of the map';
  if (occ.floors(v) > 0) return 'A building stands here';
  if (l.planted.has(v)) return 'A tree stands here';
  if (where === 'water') return grid.terrain[v] === LAND ? 'Needs open water' : 'Not on a pier or road';
  if (occ.hasRoad(v) || occ.hasPier(v)) return 'Not on a road';
  if (where === 'stream') return 'Needs a river';
  if (grid.terrain[v] !== LAND) return 'Needs dry land';
  return occ.hasRiver(v) ? 'Not in a river' : 'Needs open ground';
}
/** May the prop stand at v? Null when not. `taken`: vertices under other props. A prop already standing stays when what it was near has gone, or when every entry is built on (it rests). */
export function spotAt(l: StoryLand, v: number, prop: StoryProp, taken: ReadonlySet<number> = new Set(), standing = false, why?: (reason: string) => void): Spot | null {
  const { grid, occ, nbrs } = l, P = grid.positions, no = (reason: string): null => { why?.(reason); return null; };
  if (v < 0 || v >= grid.vertexCount) return null;
  if (taken.has(v)) return no('Another prop stands here');
  if (!free(l, v, prop.where)) return no(unfree(l, v, prop.where));
  if (prop.where === 'water' && nbrs[v]!.some((u) => grid.terrain[u] === LAND)) return no('Needs open water, away from the shore'); // (open water: beside the shore the sand stands above it)
  if (prop.where === 'beach' && within(nbrs, v, 2, (u) => grid.terrain[u] !== LAND) < 0) return no('Needs the shore close by');
  if (prop.where === 'edge' && !nbrs[v]!.some((u) => grid.terrain[u] !== LAND || grid.boundary[u])) return no("Needs to stand at the water's edge");
  if (prop.where === 'slope' && !nbrs[v]!.some((u) => occ.groundY(u) !== occ.groundY(v))) return no('Needs a slope');
  const cells = [v];
  let x = P[v * 2]!, z = -P[v * 2 + 1]!;
  let axis: Point | null = null;
  if (prop.cells === 2) {
    // the neighbour most nearly across the view, so that what passes between the two ends is seen from the side
    const across = (n: number): number => Math.abs(P[n * 2]! - x) / Math.hypot(P[n * 2]! - x, P[n * 2 + 1]! + z);
    const u = nbrs[v]!.filter((n) => !taken.has(n) && free(l, n, prop.where)).sort((a, b) => across(b) - across(a))[0];
    if (u === undefined) return no('Needs two free plots side by side');
    cells.push(u);
    axis = [P[u * 2]! - x, -P[u * 2 + 1]! - z];
    x += axis[0] / 2; z += axis[1] / 2;
  }
  // what the prop is near (the front faces it)
  const vertex = (test: (u: number) => boolean): Point | null => { const u = within(nbrs, v, 2, test); return u < 0 ? null : [P[u * 2]!, -P[u * 2 + 1]!]; };
  let near: Point | null = null;
  if (prop.near === 'walk') near = vertex((u) => occ.hasRoad(u));
  else if (prop.near === 'home') near = vertex((u) => occ.floors(u) > 0);
  else if (prop.near === 'tree') near = vertex((u) => l.planted.has(u));
  else if (prop.near === 'rock') {
    const r = l.rocks?.find((o) => { const d = Math.hypot(o.x - x, -o.y - z); return d > CLEARED && d < ROCK_REACH; });
    near = r ? [r.x, -r.y] : vertex((u) => grid.terrain[u] === LAND && occ.groundY(u) !== occ.groundY(v));
  }
  if (prop.near && !near && !standing) return no(`Needs a ${NEAR[prop.near]} close by`);
  let yaw = near ? Math.atan2(near[0] - x, near[1] - z) + (prop.face === 'away' ? Math.PI : 0) : 0; // (otherwise the default view)
  // (a front turned away is still kept toward the default view, or a cave's mouth is seen edge on)
  if (prop.face === 'away') yaw = Math.max(-0.6, Math.min(0.6, Math.atan2(Math.sin(yaw), Math.cos(yaw))));
  if (prop.where === 'edge' || prop.where === 'beach') yaw = seaward(l, v, x, z) ?? yaw; // (the front is the water side)
  if (prop.where === 'stream') { // the stage's x axis lies across the water
    const flow = nbrs[v]!.filter((u) => occ.hasRiver(u)).map((u): Point => { const dx = P[u * 2]! - x, dz = -P[u * 2 + 1]! - z, l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; });
    if (flow.length) {
      let [a, b] = [flow[0]!, [-flow[0]![0], -flow[0]![1]] as Point], best = 2;
      for (const p of flow) for (const q of flow) { const dot = p[0] * q[0] + p[1] * q[1]; if (p !== q && dot < best) { best = dot; [a, b] = [p, q]; } }
      yaw = Math.atan2(a[0] - b[0], a[1] - b[1]);
      if (Math.cos(yaw) < 0) yaw += Math.PI;
    }
  }
  if (prop.where === 'edge' && grid.islands) { // out to the real rim, so that what reaches forward hangs over the open sky
    const rim = islandRim(grid, x, z);
    if (!rim) return no("Needs to stand at the water's edge");
    ({ x, z, yaw } = rim);
    for (const k of [0, 0.9]) { // (a tap on the prop finds it)
      const u = locateVertex(grid, x + Math.sin(yaw) * k, -(z + Math.cos(yaw) * k));
      if (u >= 0 && !cells.includes(u)) { if (taken.has(u) || occ.floors(u) > 0) return no(CROWDED); cells.push(u); }
    }
  }
  if (axis) { // two cells: the stage's x axis runs along them, the front to the nearer side
    const along = Math.atan2(-axis[1], axis[0]);
    yaw = Math.cos(along - yaw) >= 0 ? along : along + Math.PI;
  }
  const clear = (a: number): boolean => {
    for (let d = 0.6; d <= STORY_RIM + 1e-6; d += 0.45) {
      const X = x + Math.sin(yaw + a) * d, Z = z + Math.cos(yaw + a) * d, u = locateVertex(grid, X, -Z);
      if (u < 0 || grid.boundary[u] || occ.floors(u) > 0 || (taken.has(u) && !cells.includes(u))) return false;
      if (prop.where === 'water' && grid.terrain[u] === LAND) return false;
      if (!wet(prop.where) && (grid.terrain[u] !== LAND || occ.hasRiver(u))) return false;
    }
    return true;
  };
  const entry = ENTRIES.find(clear) ?? null;
  return entry === null && !standing ? no(CROWDED) : { x, z, yaw, entry, cells };
}
/** How far towards the default camera (+z, about three cells) a building hides a stage, and half the width that is watched. */
const SIGHT = 5.5, SIGHT_HALF = 1.6;
/** Storeys standing between the default camera and the spot; 0: in open sight. */
export function hiding(l: StoryLand, s: Spot): number {
  const P = l.grid.positions;
  let n = 0;
  for (let v = 0; v < l.grid.vertexCount; v++) {
    const dz = -P[v * 2 + 1]! - s.z;
    if (dz > 0 && dz < SIGHT && Math.abs(P[v * 2]! - s.x) < SIGHT_HALF) n += l.occ.floors(v);
  }
  return n;
}
/** How far past the stage the entry way is kept open. */
const WAY_OUT = 1.2, WAY_HALF = 0.55;
/** Is a thing that reaches r round grid point (x, y) on the stage at `s`: within `rim` of the middle, or in the way in? */
export function onStage(s: Spot, x: number, y: number, r: number, rim: number): boolean {
  const dx = x - s.x, dz = -y - s.z;
  if (Math.hypot(dx, dz) - r < rim) return true;
  if (s.entry === null) return false;
  const n = Math.sin(s.yaw + s.entry), c = Math.cos(s.yaw + s.entry), along = dx * n + dz * c;
  return along > 0 && along < rim + WAY_OUT && Math.abs(dx * c - dz * n) - r < WAY_HALF;
}
/**
 * The town's trees, gardens, yard things and features with every standing prop's stage left open (R15). The set is derived from the town, so all of it returns when the prop goes.
 * `tall`: how far beyond the rim tree crowns are thinned (a forest hides a stage from the side otherwise); `small`: yard kinds low enough to stay near the rim; `rock`: the yard kind a `near: 'rock'` prop keeps.
 */
export function clearStages<T extends { x: number; y: number }, G extends { x: number; y: number }, F extends { x: number; y: number }, Y extends { x: number; y: number; kind: number }, V extends { x: number; y: number }>(
  set: { trees: T[]; gardens: G[]; features: F[]; yard: Y[]; vents: V[] }, standing: readonly { prop: StoryProp; spot: Spot }[], o: { tall: number; crown: (t: T) => number; small: readonly number[]; rock: number },
): void {
  if (!standing.length) return;
  const open = <O extends { x: number; y: number }>(list: O[], hit: (p: O, s: { prop: StoryProp; spot: Spot }) => boolean) => list.filter((p) => !standing.some((s) => hit(p, s)));
  set.trees = open(set.trees, (t, s) => onStage(s.spot, t.x, t.y, o.crown(t), STORY_RIM + o.tall));
  set.gardens = open(set.gardens, (g, s) => onStage(s.spot, g.x, g.y, 0.3, STORY_RIM - 0.4));
  set.features = open(set.features, (f, s) => onStage(s.spot, f.x, f.y, 0.3, STORY_RIM - 0.8));
  set.vents = open(set.vents, (p, s) => onStage(s.spot, p.x, p.y, 0.2, STORY_RIM - 0.4));
  set.yard = open(set.yard, (p, s) => (p.kind === o.rock && s.prop.near === 'rock' ? Math.hypot(p.x - s.spot.x, -p.y - s.spot.z) < CLEARED : onStage(s.spot, p.x, p.y, 0, o.small.includes(p.kind) ? STORY_RIM - 0.8 : STORY_RIM)));
}
/** Height to stand at, world x, z: the sea or river surface over water, else the ground (`ground` takes grid x, y). */
export function standY(l: StoryLand, x: number, z: number, ground: (x: number, y: number) => number): number {
  const v = locateVertex(l.grid, x, -z);
  if (v < 0) return WATER_Y;
  if (l.grid.terrain[v] !== LAND) return l.grid.islands ? (l.grid.lift?.[v] ?? 0) : WATER_Y; // (past an island's last land vertex the grass still runs to the rim)
  return ground(x, -z) + (l.occ.hasRiver(v) ? WATER_Y : 0);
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
  /** Height of the seat under a sitting person, or 0 for the ground. */
  seat: number;
  holding: string | null;
  /** Carried by a part or another actor, at a point in its frame. */
  riding: { on: string; at: Vec } | null;
}
type Vec = [number, number, number];
export interface PartPose { turn: Vec; move: Vec; scale: number; visible: boolean; follow?: { on: string; at: Vec } }
export interface Puff { x: number; y: number; z: number; t0: number; kind: PuffKind; size?: number }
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
  const hops: Record<string, number> = {}, spins: Record<string, number> = {};
  const rim = STORY_RIM, onRim = (p: Point) => Math.hypot(p[0], p[1]) >= rim - 0.1;
  const actor = (name: string): ActorVerbs => {
    if (!prop.cast[name]) throw new Error(`no actor ${name}`);
    const a = (actors[name] ??= { x: 0, y: 0, z: 0, yaw: 0, scale: 1, visible: false, dist: 0, walking: 0, poses: {}, seat: 0, holding: null, riding: null });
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
      pose(p, t0, t1, seat) { const w = Math.min(ease((t - t0) / 0.3), ease((t1 - t) / 0.3)); if (w > 0) { a.poses[p] = w; if (seat) a.seat = seat; } return v; },
      look(x, z, t0 = 0) { if (t >= t0) a.yaw = turnTo(a.yaw, Math.atan2(x - a.x, z - a.z), ease((t - t0) / 0.35)); return v; },
      lift(t0, t1, y) { if (t >= t0) a.y += (y - a.y) * ease((t - t0) / Math.max(1e-3, t1 - t0)); return v; },
      spin(t0, t1, turns) { if (t >= t0) spins[name] = (spins[name] ?? 0) + turns * Math.PI * 2 * ease((t - t0) / Math.max(1e-3, t1 - t0)); return v; },
      ride(on, t0, t1, at = [0, 0, 0]) { if (t >= t0 && t < t1) { a.riding = { on, at }; a.visible = true; } return v; },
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
      follow(on, t0 = 0, t1 = Infinity, at = [0, 0, 0]) { if (t >= t0 && t < t1) p.follow = { on, at }; return v; },
    };
    return v;
  };
  const n = Math.sin(entry), c = Math.cos(entry);
  const stage: Stage = {
    rim,
    entry: (d = rim, side = 0) => [n * d - c * side, c * d + n * side],
    rnd: (k) => { const x = Math.sin((seed + 1) * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); },
    actor, part,
    puff: (x, y, z, t0, kind, size) => { if (t >= t0 && t < t0 + 1.6) puffs.push({ x, y, z, t0, kind, size }); },
    sound: (name, t0) => { if (t >= t0) sounds.push({ name, t0 }); },
  };
  prop.idle?.(stage, t);
  if (!resting) prop.play(stage, t);
  for (const [name, a] of Object.entries(actors)) {
    a.y += hops[name] ?? 0; a.yaw += spins[name] ?? 0;
    const on = a.riding;
    if (!on) continue;
    const host = actors[on.on], [ox, oy, oz] = on.at;
    if (host) { const c = Math.cos(host.yaw), n = Math.sin(host.yaw); Object.assign(a, { x: host.x + ox * c + oz * n, y: host.y + oy, z: host.z - ox * n + oz * c, yaw: host.yaw, walking: 0 }); }
    else { const m = parts[on.on]?.move ?? [0, 0, 0]; Object.assign(a, { x: ox + m[0], y: oy + m[1], z: oz + m[2], walking: 0 }); }
  }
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
  private rest(p: StoryProp): number { return p.rest[0] + (p.rest[1] - p.rest[0]) * this.random(); }
  /**
   * The spots of a list of props (null: it cannot stand). This must depend on the list and the town alone, never on the order the props were put up in: a code holds only the list, and
   * a two-cell prop's second cell is not in it. So every prop's own vertex is kept for it, second cells are picked in vertex order, and a prop left without one is let pick first.
   */
  private layout(list: ReadonlyMap<number, number>): Map<number, Spot | null> {
    const spot = (v: number, taken: Set<number>): Spot | null => { const p = this.props[list.get(v)! & (GENERATED - 1)]; taken.delete(v); return (p && spotAt(this.land, v, p, taken, true)) || null; };
    const anchors = [...list.keys()].sort((a, b) => a - b), first = new Set<number>();
    for (let order = anchors; ;) {
      const made = new Map<number, Spot | null>(), used: number[] = [];
      for (const v of order) { const s = spot(v, new Set([...anchors, ...used])); made.set(v, s); if (s) used.push(...s.cells); }
      const left = order.find((v) => !made.get(v) && !first.has(v));
      if (left === undefined) { // (once more with every cell known, so that no entry leads over another prop)
        for (const v of order) { const s = made.get(v); if (s) made.set(v, spot(v, new Set([...anchors, ...[...made].flatMap(([u, o]) => (u !== v && o ? o.cells : []))])) ?? s); }
        return made;
      }
      first.add(left);
      order = [left, ...order.filter((v) => v !== left)];
    }
  }
  /** Where prop i could be put, or null (`why` is then told what is in the way). */
  canAdd(v: number, i: number, why?: (reason: string) => void): Spot | null {
    const p = this.props[i], taken = new Set([...this.standing.values()].flatMap((s) => s.spot.cells)), no = (reason: string): null => { why?.(reason); return null; };
    if (!p) return null;
    if (this.list.size >= MAX_STORIES) return no('No room for more props: take one down first');
    if (this.list.has(v)) return no('Another prop stands here');
    if (!spotAt(this.land, v, p, taken, false, why)) return null;
    const after = this.layout(new Map([...this.list, [v, i]]));
    const s = after.get(v);
    // (and none of those standing is crowded out. What the prop covers is asked only when it is put up, not of one already standing: older codes hold props that would no longer fit)
    if (!s || ![...after.values()].every((o) => o)) return no('Too close to another prop');
    const hit = fouls(this.land, s, p);
    return hit ? no(hit === 'off the map' ? 'Too near the edge of the map' : `Too close to ${hit === 'water' ? 'the water' : `a ${hit}`}`) : s;
  }
  /** Where a tap at v puts prop i: v itself, or else the nearest spot within two plots that takes it; -1 when none does. */
  near(v: number, i: number): number {
    if (v < 0 || this.canAdd(v, i)) return v;
    if (this.list.size >= MAX_STORIES || this.at(v)) return -1; // (a tap on a standing prop puts no second one beside it)
    const P = this.land.grid.positions, seen = new Set([v]);
    for (let ring = [v], h = 0; h < 2; h++) ring = ring.flatMap((a) => this.land.nbrs[a]!.filter((u) => !seen.has(u) && !!seen.add(u)));
    seen.delete(v);
    const far = (u: number) => Math.hypot(P[u * 2]! - P[v * 2]!, P[u * 2 + 1]! - P[v * 2 + 1]!);
    return [...seen].sort((a, b) => far(a) - far(b)).find((u) => this.canAdd(u, i)) ?? -1;
  }
  add(v: number, i: number): boolean {
    if (!this.canAdd(v, i)) return false;
    this.list.set(v, i);
    this.sync();
    return true;
  }
  /** Where the game itself puts prop i (Generate, the test hook): the first vertex of `order` in the most open sight, its stage clear of every other stage; -1 when none. */
  find(order: readonly number[], i: number): number {
    let best = -1, least = Infinity;
    for (const v of order) {
      const s = this.canAdd(v, i);
      if (!s || [...this.standing.values()].some((o) => Math.hypot(o.spot.x - s.x, o.spot.z - s.z) <= 2 * STORY_RIM)) continue;
      const n = hiding(this.land, s);
      if (n < least) { best = v; least = n; if (!n) break; }
    }
    return best;
  }
  /** For the animals out and about (grid x, y): round every standing prop, its whole stage while its scene plays. */
  keepOut(): { x: number; y: number; r: number }[] { return [...this.standing.values()].map((s) => ({ x: s.spot.x, y: -s.spot.z, r: s.t >= 0 ? STORY_RIM : PROP_ROUND })); }
  /** Vertices the generator leaves alone: under the standing props and round them. */
  reserved(): Set<number> { return new Set([...this.standing.values()].flatMap((s) => s.spot.cells.flatMap((c) => [c, ...this.land.nbrs[c]!]))); }
  /** Generate world: one or two props that fit, apart from every other, marked so a re-roll takes them away. The same town and seed give the same props. */
  scatter(seed: number): number {
    const P = this.land.grid.positions, rng = makeRng(seed), want = rng() < 0.5 ? 1 : 2;
    const order = Array.from({ length: this.land.grid.vertexCount }, (_, v) => v).filter((v) => Math.hypot(P[v * 2]!, P[v * 2 + 1]!) <= 16).sort((a, b) => hash(a, seed) - hash(b, seed));
    const kinds = this.props.map((_, i) => i).sort((a, b) => hash(a, seed + 1) - hash(b, seed + 1));
    let made = 0;
    for (const i of kinds) {
      if (made >= want) break;
      const v = this.find(order, i);
      if (v < 0) continue;
      this.list.set(v, i | GENERATED);
      this.sync();
      made++;
    }
    return made;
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
    let spots = this.layout(this.list);
    for (let gone = true; gone;) { // (without the ones that fell, so that it is the layout a code of this list gives)
      gone = false;
      for (const [v, s] of spots) if (!s) { this.list.delete(v); if (this.standing.delete(v)) changed = true; gone = true; }
      if (gone) spots = this.layout(this.list);
    }
    for (const [v, i] of this.list) {
      const prop = this.props[i & (GENERATED - 1)]!, old = this.standing.get(v), spot = spots.get(v)!;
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
