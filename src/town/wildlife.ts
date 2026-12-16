import type { Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { makeRng } from '../grid/rng';
import { FLOOR_HEIGHT, WATER_Y, WATERFALL_DROP } from '../config';
import { makeGroundAt } from '../grid/terrain';
import { theme } from '../theme';
import type { PropSet } from './props';

/** Calm ambient life (issue #15): never blocks building, never affects the town. Caps per species. */
export const MAX_BIRDS = 30, MAX_DUCKS = 20, MAX_FISH = 15;

/** A place a bird can sit or a duck can stand: grid position (x, y) and world height z. `v` is the water vertex a bank spot belongs to. */
export interface Spot { key: string; x: number; y: number; z: number; v?: number }
/** Is this spot on the ground (a bank spot) rather than a roof or a tree? */
const onGround = (s: Spot) => s.key[0] === 'b';

/** What the town offers the animals, derived from the occupancy (see `buildHabitat`). Keyed by grid vertex so edits elsewhere change nothing. */
export interface Habitat {
  /** Tree tops and roof apexes. */
  perches: Spot[];
  /** Everything a flying bird must clear: every roof apex and tree top (x, y, z). */
  tops: Spot[];
  /** Water vertices (a river vertex that is not a bridge) and their water neighbours. */
  adj: Map<number, number[]>;
  /** Ground spots on the bank beside each water vertex (meadow neighbours only). */
  banks: Map<number, Spot[]>;
  /** Grid positions (x, y per vertex). */
  pos: ArrayLike<number>;
  /** Ground height per vertex (the water of a river vertex lies WATER_Y below it). */
  gy: ArrayLike<number>;
}

/** A bank spot lies this far along the edge from the water vertex to its meadow neighbour (the stone bank wall is at 0.5). */
const BANK_T = 0.62;
/** Roof kinds a bird may sit on the apex of (not a tower cone, not a half-height hall, never a deck). */
const PERCH_ROOFS = new Set(['hip', 'gable', 'ridge', 'row']);
/** A bird stands this far above a roof apex: the tiles and the ridge cap stand 0.03 to 0.06 above the roof surface. */
const SEAT = 0.03;
/** A tower cone's finial stands this far above the cone tip (a bird sits on its bead, CONE_SEAT up). */
const FINIAL = 0.23, CONE_SEAT = 0.22;
/** A cupola stands this far above its apex; a bird never perches on a roof that has one. */
const CUPOLA = 0.5;
/** A flying bird rises to BIRD_LIFT above any roof apex or tree top within BIRD_CLEAR of its line (except within BIRD_ENDS of its own two perches); it reaches cruise height within BIRD_RAMP of the flight. */
const BIRD_CLEAR = 0.8, BIRD_LIFT = 0.3, BIRD_RAMP = 0.3, BIRD_ENDS = 0.9;

/** Perches on tree tops and roof apexes, the water graph and the banks. Pure function of the town. */
export function buildHabitat(grid: Grid, occ: Occupancy, nbrs: number[][], props: PropSet, roofOf: (v: number) => { kind: string; rise: number; wide?: number; cupola?: boolean } | null): Habitat {
  const P = grid.positions, perches: Spot[] = [], tops: Spot[] = [], adj = new Map<number, number[]>(), banks = new Map<number, Spot[]>();
  const gy = Array.from({ length: grid.vertexCount }, (_, v) => occ.groundY(v)), G = makeGroundAt(grid, occ);
  props.trees.forEach((t, i) => { const z = (t.kind === 1 ? 1.55 : 1.62) * theme().props.treeSizes[t.size]! * (t.scale ?? 1) + (t.z ?? 0); perches.push({ key: `t${t.v}-${i}`, x: t.x, y: t.y, z }); tops.push({ key: '', x: t.x, y: t.y, z }); });
  for (let v = 0; v < grid.vertexCount; v++) {
    const f = occ.floors(v);
    if (f === 0) continue;
    const r = roofOf(v), x = P[v * 2]!, y = P[v * 2 + 1]!, base = gy[v]!, apex = base + (f + theme().build.roofRise * (r?.rise ?? 0)) * FLOOR_HEIGHT; // (a building stands on its base vertex's ground)
    tops.push({ key: '', x, y, z: apex + (r?.kind === 'cone' ? FINIAL : r?.cupola ? CUPOLA : 0) });
    if (!r || r.cupola || nbrs[v]!.some((n) => occ.floors(n) > f)) continue;
    // A bird sits on what the eye reads as the top: the ridge point, the finial of a cone, or the middle of a hall's long ridge.
    if (PERCH_ROOFS.has(r.kind)) perches.push({ key: 'r' + v, x, y, z: apex + SEAT });
    else if (r.kind === 'cone') perches.push({ key: 'r' + v, x, y, z: apex + CONE_SEAT });
    else if (r.kind === 'hall' && r.wide !== undefined && r.wide > v) {
      const w = roofOf(r.wide);
      if (w) perches.push({ key: 'r' + v, x: (x + P[r.wide * 2]!) / 2, y: (y + P[r.wide * 2 + 1]!) / 2, z: base + (f + theme().build.roofRise * (r.rise + w.rise)) * FLOOR_HEIGHT + SEAT });
    }
  }
  const water = (v: number) => occ.hasRiver(v) && !occ.isBridge(v) && !grid.boundary[v];
  for (let v = 0; v < grid.vertexCount; v++) {
    if (!water(v)) continue;
    adj.set(v, nbrs[v]!.filter((n) => water(n) && Math.abs(occ.level(n) - occ.level(v)) < WATERFALL_DROP)); // (ducks and fish never cross a waterfall)
    const list: Spot[] = [];
    for (const n of nbrs[v]!) {
      if (occ.ground(n) !== 0 || grid.boundary[n]) continue;
      const x = P[v * 2]! + (P[n * 2]! - P[v * 2]!) * BANK_T, y = P[v * 2 + 1]! + (P[n * 2 + 1]! - P[v * 2 + 1]!) * BANK_T;
      list.push({ key: `b${v}-${n}`, x, y, z: G(x, y), v });
    }
    if (list.length) banks.set(v, list);
  }
  return { perches, tops, adj, banks, pos: P, gy };
}

export interface Bird { id: number; x: number; y: number; z: number; yaw: number; flying: boolean; flap: number; spot: Spot | null; to: Spot | null; from: Spot | null; t: number; dur: number; arc: number; top: number; obst: Spot[]; timer: number; delay: number; fast: boolean; flock?: boolean }
export interface Duck { id: number; x: number; y: number; z: number; yaw: number; ashore: boolean; lag: number; off: number }
interface Group { trail: number[]; s: number; speed: number; mode: 'swim' | 'toBank' | 'bank' | 'back'; timer: number; nextBank: number; bank: Spot | null; ducks: Duck[] }
export interface Fish { x: number; y: number; /** Water surface under it. */ z: number; yaw: number; size: number; alpha: number; a: number; b: number; t: number; speed: number; off: number; age: number; life: number; id: number }

const ease = (t: number) => t * t * (3 - 2 * t);
const angleTo = (from: number, to: number, k: number) => { let d = to - from; d = Math.atan2(Math.sin(d), Math.cos(d)); return from + d * Math.min(1, k); };
/** Duck body height: floating (a little below the water line) and standing on a bank. */
export const DUCK_WATER = WATER_Y - 0.012, DUCK_SHORE = 0.03;
/** A loose V: the leader, two followers either side behind it, one behind those. (Ducks are about 0.28 long and 0.13 wide, so they never touch.) */
const DUCK_OFF = [0, 0.2, -0.2, 0], DUCK_LAG = [0, 0.4, 0.4, 0.85], DUCK_WALK = 0.4, V_LEN = 0.85, DUCK_GAP = 0.3;
/** Night: birds roost (most stay perched), 20:30 to 05:30. */
export const isNight = (hour: number) => hour >= 20.5 || hour < 5.5;

/**
 * The wildlife of one map: birds that hop between tree tops and roof apexes (and the water's edge to drink, and scatter when something is built nearby),
 * duck groups that paddle along the water graph and now and then waddle onto a bank, and fish shadows that drift, fade in and fade out.
 * Deterministic: one seeded generator, so a fixed seed, habitat and step sequence always gives the same animals.
 */
export class Wildlife {
  birds: Bird[] = [];
  private groups: Group[] = [];
  fish: Fish[] = [];
  private h: Habitat = { perches: [], tops: [], adj: new Map(), banks: new Map(), pos: [], gy: [] };
  private drinks: Spot[] = [];
  private keys = new Set<string>();
  private comps = new Map<number, number>();
  private compVerts: number[][] = [];
  private rng: () => number;
  private time = 0;
  private serial = 0;
  private night = false;

  constructor(seed = 1) { this.rng = makeRng(seed); }

  get flocks(): Duck[][] { return this.groups.map((g) => g.ducks); }
  get ducks(): Duck[] { return this.groups.flatMap((g) => g.ducks); }
  get counts() { return { birds: this.birds.length, ducks: this.groups.reduce((n, g) => n + g.ducks.length, 0), fish: this.fish.length }; }

  /** New habitat after an edit: animals that still have what they stand on keep going, the rest are sent off or replaced, populations follow the habitat. */
  setHabitat(h: Habitat): void {
    if (!theme().openSea.wildlife) return; // (a theme without wildlife (R9-TS-06): the habitat is never used and nothing spawns)
    this.h = h;
    this.drinks = [...h.banks.values()].flat();
    this.keys = new Set([...h.perches, ...this.drinks].map((s) => s.key));
    this.compVerts = []; this.comps.clear();
    for (const v of [...h.adj.keys()].sort((a, b) => a - b)) {
      if (this.comps.has(v)) continue;
      const list = [v]; this.comps.set(v, this.compVerts.length);
      for (let i = 0; i < list.length; i++) for (const n of h.adj.get(list[i]!)!) if (!this.comps.has(n)) { this.comps.set(n, this.compVerts.length); list.push(n); }
      this.compVerts.push(list);
    }
    // Birds. A perch keeps its key when an edit raises or lowers the roof under it (a floor added or removed, a roof kind that changed): the bird follows its perch.
    const spot = new Map([...h.perches, ...this.drinks].map((p) => [p.key, p]));
    for (const b of this.birds) {
      const s = b.spot && spot.get(b.spot.key), t = b.to && spot.get(b.to.key);
      if (s) { b.spot = s; if (!b.flying) { b.x = s.x; b.y = s.y; b.z = s.z; } }
      if (t) b.to = t;
    }
    for (const b of this.birds) if (b.spot && !b.flying && !this.keys.has(b.spot.key) && b.delay <= 0) { b.delay = 0.1 + this.rng() * 0.5; b.fast = true; }
    const want = h.perches.length ? Math.min(MAX_BIRDS, Math.max(Math.min(3, h.perches.length), Math.floor(h.perches.length / (theme().props.wild ? 3 : 5)))) : 0;
    while (this.birds.length > want) this.birds.pop();
    while (this.birds.length < want) this.spawnBird();
    // Ducks: groups whose trail is still water keep swimming; groups whose water or bank is gone are dropped; then each water body gets its share.
    this.groups = this.groups.filter((g) => (g.mode === 'swim' || (g.bank !== null && this.keys.has(g.bank.key))) && g.trail.every((v, i) => h.adj.has(v) && (i === 0 || h.adj.get(v)!.includes(g.trail[i - 1]!))));
    const per = new Map<number, number>(), sizes: [number, number][] = [];
    for (const g of this.groups) per.set(this.comps.get(g.trail[0]!)!, (per.get(this.comps.get(g.trail[0]!)!) ?? 0) + 1);
    this.compVerts.forEach((list, c) => { if (list.length >= 3) sizes.push([c, list.length]); });
    sizes.sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    let total = this.groups.reduce((n, g) => n + g.ducks.length, 0);
    for (const [c, n] of sizes) {
      const members = n < 8 ? 3 : 4, groups = Math.min(5, Math.max(1, Math.floor(n / 6)));
      for (let k = per.get(c) ?? 0; k < groups && total + members <= MAX_DUCKS; k++) { this.spawnGroup(c, members); total += members; }
    }
    // Fish
    const verts = [...h.adj.keys()], wantFish = verts.length ? Math.min(MAX_FISH, 1 + Math.floor(verts.length * 0.6)) : 0;
    this.fish = this.fish.filter((f) => h.adj.has(f.a) && (f.b === f.a || h.adj.get(f.a)!.includes(f.b)));
    while (this.fish.length > wantFish) this.fish.pop();
    while (this.fish.length < wantFish) { const f = {} as Fish; this.seedFish(f, true); this.fish.push(f); }
  }

  /** Something was built or removed at (x, y): birds sitting within r take off at once and settle far away. */
  scatter(x: number, y: number, r = 5): void {
    for (const b of this.birds) if (!b.flying && b.delay <= 0 && Math.hypot(b.x - x, b.y - y) <= r) { b.delay = this.rng() * 0.35 + 0.01; b.fast = true; }
  }

  update(dt: number, hour: number): void {
    if (!theme().openSea.wildlife) return;
    this.time += dt;
    this.night = isNight(hour);
    for (const b of this.birds) this.stepBird(b, dt);
    for (const g of this.groups) this.stepGroup(g, dt);
    for (const f of this.fish) this.stepFish(f, dt);
  }

  // ---- birds
  private free(key: string) { return !this.birds.some((b) => b.spot?.key === key || b.to?.key === key); }
  private spawnBird(): void {
    const { perches } = this.h, id = this.serial++;
    let s = perches[Math.floor(this.rng() * perches.length)]!;
    for (let k = 0; k < 6 && !this.free(s.key); k++) s = perches[Math.floor(this.rng() * perches.length)]!;
    if (theme().props.wild && this.birds.length % 5 !== 0) { // (Wildwood: birds live in flocks of five: each joins the nearest free perch to the flock's first bird)
      const lead = this.birds[this.birds.length - (this.birds.length % 5)]!;
      let bd = Infinity; for (const q of perches) { const d = Math.hypot(q.x - lead.x, q.y - lead.y); if (d < bd && this.free(q.key)) { bd = d; s = q; } }
    }
    this.birds.push({ id, x: s.x, y: s.y, z: s.z, yaw: this.rng() * Math.PI * 2, flying: false, flap: this.rng() * 6, spot: s, to: null, from: null, t: 0, dur: 1, arc: 0, top: 0, obst: [], timer: 1 + this.rng() * 12, delay: 0, fast: false });
  }
  private choose(b: Bird, far: boolean): Spot | null {
    const { perches } = this.h, rng = this.rng, cur = b.spot?.key;
    if (!far && !this.night && this.drinks.length && rng() < 0.18) { const d = this.drinks[Math.floor(rng() * this.drinks.length)]!; if (d.key !== cur && this.free(d.key)) return d; }
    let best: Spot | null = null, bd = far ? -1 : Infinity;
    for (let i = 0; i < 8 && perches.length; i++) {
      const s = perches[Math.floor(rng() * perches.length)]!;
      if (s.key === cur || !this.free(s.key)) continue;
      const d = Math.hypot(s.x - b.x, s.y - b.y);
      if (far ? d > bd : d > 1.2 && d < bd) { best = s; bd = d; }
    }
    return best;
  }
  private flockTo: Spot | null = null;
  /** The free perch nearest to `at` (not its own). */
  private near(at: Spot, b: Bird): Spot | null {
    let best: Spot | null = null, bd = Infinity;
    for (const q of this.h.perches) { if (q.key === b.spot?.key || !this.free(q.key)) continue; const d = Math.hypot(q.x - at.x, q.y - at.y); if (d < bd) { bd = d; best = q; } }
    return best;
  }
  private takeoff(b: Bird): void {
    const wild = theme().props.wild, to = wild && b.flock && this.flockTo ? this.near(this.flockTo, b) ?? this.choose(b, b.fast) : this.choose(b, b.fast); // (Wildwood: a follower lands beside its leader: the flock moves as one group)
    if (wild && !b.flock && to) this.flockTo = to;
    if (!to) { b.timer = 4 + this.rng() * 6; b.fast = false; return; }
    const d = Math.hypot(to.x - b.x, to.y - b.y);
    b.from = { key: '', x: b.x, y: b.y, z: b.z }; b.to = to; b.flying = true; b.t = 0;
    b.dur = Math.max(0.8, d / (b.fast ? 3.4 : 2)); b.arc = 0.35 + 0.06 * d; b.yaw = Math.atan2(to.y - b.y, to.x - b.x);
    b.top = Math.max(b.z, to.z) + b.arc; b.obst = this.obstacles(b.from, to);
    if (theme().props.wild && !b.flock) for (const o of this.birds) if (o !== b && !o.flying && o.delay <= 0 && o.spot && Math.hypot(o.x - b.x, o.y - b.y) < 3.5) { o.flock = true; o.delay = 0.05 + this.rng() * 0.4; o.fast = b.fast; }
    b.flock = false;
  }
  /** The roof apexes and tree tops a flight from `from` to `to` passes close to (not those at its own two ends): the bird rises over each. */
  private obstacles(from: Spot, to: Spot): Spot[] {
    const dx = to.x - from.x, dy = to.y - from.y, l2 = dx * dx + dy * dy || 1;
    return this.h.tops.filter((o) => {
      const u = Math.min(1, Math.max(0, ((o.x - from.x) * dx + (o.y - from.y) * dy) / l2));
      return Math.hypot(o.x - (from.x + dx * u), o.y - (from.y + dy * u)) < BIRD_CLEAR && Math.hypot(o.x - from.x, o.y - from.y) > BIRD_ENDS && Math.hypot(o.x - to.x, o.y - to.y) > BIRD_ENDS;
    });
  }
  private stepBird(b: Bird, dt: number): void {
    if (!b.flying) {
      if (b.delay > 0) { b.delay -= dt; if (b.delay <= 0) { b.delay = 0; this.takeoff(b); } return; }
      b.timer -= dt;
      const ground = b.spot !== null && onGround(b.spot);
      if (ground && this.night) b.timer = 0;
      if (b.timer > 0) return;
      if (this.night && !ground && b.id % 4 !== 0) { b.timer = 6; return; } // most birds roost
      this.takeoff(b); b.fast = false;
      return;
    }
    b.t += dt / b.dur; b.flap += dt * 22;
    const e = ease(Math.min(1, b.t)), f = b.from!, to = b.to!;
    b.x = f.x + (to.x - f.x) * e; b.y = f.y + (to.y - f.y) * e;
    // Climb early to the cruise height (which clears the roofs between the two perches), glide, settle late.
    const up = ease(Math.min(1, e / BIRD_RAMP)), down = ease(Math.min(1, (1 - e) / BIRD_RAMP));
    b.z = e < 0.5 ? f.z + (b.top - f.z) * up : to.z + (b.top - to.z) * down;
    for (const o of b.obst) { const d = Math.hypot(b.x - o.x, b.y - o.y); if (d < BIRD_CLEAR) b.z += Math.max(0, o.z + BIRD_LIFT - b.z) * ease(Math.min(1, (BIRD_CLEAR - d) / 0.4)); }
    if (b.t < 1) return;
    b.flying = false; b.fast = false; b.spot = to; b.to = null; b.x = to.x; b.y = to.y; b.z = to.z;
    if (to.v !== undefined) { b.yaw = Math.atan2(this.h.pos[to.v * 2 + 1]! - to.y, this.h.pos[to.v * 2]! - to.x); b.timer = 3 + this.rng() * 5; } else b.timer = 5 + this.rng() * 12;
    if (!this.keys.has(to.key)) b.delay = 0.1;
  }

  // ---- ducks
  private spawnGroup(comp: number, members: number): void {
    const list = this.compVerts[comp]!, start = list[Math.floor(this.rng() * list.length)]!;
    const ducks: Duck[] = [];
    for (let i = 0; i < members; i++) ducks.push({ id: this.serial++, x: this.h.pos[start * 2]!, y: this.h.pos[start * 2 + 1]!, z: (this.h.gy[start] ?? 0) + DUCK_WATER, yaw: 0, ashore: false, lag: DUCK_LAG[i]!, off: DUCK_OFF[i]! });
    const g: Group = { trail: [start], s: V_LEN, speed: 0.2 + 0.1 * this.rng(), mode: 'swim', timer: 0, nextBank: 20 + this.rng() * 50, bank: null, ducks };
    this.lengthen(g);
    this.place(g);
    for (const d of ducks) d.yaw = this.heading(g, 0)[2];
    this.groups.push(g);
  }
  private len(a: number, b: number) { const P = this.h.pos; return Math.hypot(P[b * 2]! - P[a * 2]!, P[b * 2 + 1]! - P[a * 2 + 1]!); }
  private total(g: Group) { let s = 0; for (let i = 1; i < g.trail.length; i++) s += this.len(g.trail[i - 1]!, g.trail[i]!); return s; }
  /** Add the next water vertex to the trail (not straight back unless it is a dead end); drop the oldest when long. */
  private advance(g: Group): void {
    const last = g.trail[g.trail.length - 1]!, prev = g.trail[g.trail.length - 2], nb = this.h.adj.get(last) ?? [];
    const ahead = nb.filter((n) => n !== prev), pool = ahead.length ? ahead : nb;
    if (!pool.length) return;
    g.trail.push(pool[Math.floor(this.rng() * pool.length)]!);
    if (g.trail.length > 6) { g.s = Math.max(0, g.s - this.len(g.trail[0]!, g.trail[1]!)); g.trail.shift(); }
  }
  /** Extend the trail until the whole V fits on it. */
  private lengthen(g: Group): void { for (let k = 0; k < 6 && (g.trail.length < 2 || this.total(g) <= V_LEN + 0.2); k++) this.advance(g); }
  /** Point [x, y, heading, ground height] at distance d along the trail. */
  private heading(g: Group, d: number): [number, number, number, number] {
    const P = this.h.pos, t = g.trail;
    for (let i = 1; i < t.length; i++) {
      const ax = P[t[i - 1]! * 2]!, ay = P[t[i - 1]! * 2 + 1]!, bx = P[t[i]! * 2]!, by = P[t[i]! * 2 + 1]!, l = Math.hypot(bx - ax, by - ay);
      if (d <= l || i === t.length - 1) { const u = Math.min(1, d / l), g0 = this.h.gy[t[i - 1]!]!, g1 = this.h.gy[t[i]!]!; return [ax + (bx - ax) * u, ay + (by - ay) * u, Math.atan2(by - ay, bx - ax), g0 + (g1 - g0) * u]; }
      d -= l;
    }
    return [P[t[0]! * 2]!, P[t[0]! * 2 + 1]!, 0, this.h.gy[t[0]!] ?? 0];
  }
  private place(g: Group, dt = 1): void {
    for (const d of g.ducks) {
      const [x, y, yaw, gz] = this.heading(g, Math.max(0, g.s - d.lag));
      d.x = x - Math.sin(yaw) * d.off; d.y = y + Math.cos(yaw) * d.off;
      d.yaw = angleTo(d.yaw, yaw, dt * 3); d.z = gz + DUCK_WATER + 0.006 * Math.sin(this.time * 2 + d.id); d.ashore = false;
    }
  }
  /** Simple separation: ducks of a group closer than DUCK_GAP (a turn, or two walking paths crossing) are pushed apart. */
  private separate(g: Group): void {
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < g.ducks.length; i++) for (let j = i + 1; j < g.ducks.length; j++) {
      const a = g.ducks[i]!, b = g.ducks[j]!, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d >= DUCK_GAP) continue;
      const k = (DUCK_GAP - d) / 2 / (d || 1), ux = d ? dx : 1, uy = d ? dy : 0;
      a.x -= ux * k; a.y -= uy * k; b.x += ux * k; b.y += uy * k;
    }
  }
  private stepGroup(g: Group, dt: number): void {
    this.move(g, dt);
    this.separate(g);
  }
  private move(g: Group, dt: number): void {
    const P = this.h.pos;
    if (g.mode === 'swim') {
      g.nextBank -= dt; g.s += g.speed * dt;
      let guard = 0;
      while (g.s >= this.total(g) && guard++ < 4) {
        const last = g.trail[g.trail.length - 1]!, spots = this.h.banks.get(last);
        if (g.nextBank <= 0 && spots) { g.mode = 'toBank'; g.bank = spots[Math.floor(this.rng() * spots.length)]!; g.s = this.total(g); break; }
        this.advance(g);
        if (g.trail.length < 2) break;
      }
      if (g.mode === 'swim') this.place(g, dt);
      else this.move(g, 0);
      return;
    }
    // On or between water and bank: every duck walks to its own spot beside the group's bank point (or back to the water vertex), a straight line over the bank edge.
    const a = g.trail[g.trail.length - 1]!, ax = P[a * 2]!, ay = P[a * 2 + 1]!, bk = g.bank!;
    const dx = bk.x - ax, dy = bk.y - ay, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
    if (g.mode === 'bank') {
      g.timer -= dt;
      for (const d of g.ducks) d.yaw = angleTo(d.yaw, Math.atan2(-uy, -ux) + 0.5 * Math.sin(this.time * 0.7 + d.id), dt * 2);
      if (g.timer <= 0) { g.mode = 'back'; g.trail = [a]; g.s = V_LEN; this.lengthen(g); }
      return;
    }
    const out = g.mode === 'toBank';
    let arrived = 0;
    for (const d of g.ducks) {
      let tx: number, ty: number;
      if (out) { const k = d.lag * 0.7; tx = bk.x - uy * d.off + ux * k; ty = bk.y + ux * d.off + uy * k; } else { const [x, y, yaw] = this.heading(g, g.s - d.lag); tx = x - Math.sin(yaw) * d.off; ty = y + Math.cos(yaw) * d.off; }
      const ex = tx - d.x, ey = ty - d.y, e = Math.hypot(ex, ey), step = DUCK_WALK * dt;
      if (e <= Math.max(step, 0.02)) { d.x = tx; d.y = ty; arrived++; } else { d.x += (ex / e) * step; d.y += (ey / e) * step; d.yaw = angleTo(d.yaw, Math.atan2(ey, ex), dt * 4); }
      const lat = Math.abs((d.x - ax) * uy - (d.y - ay) * ux), u = lat < 0.35 ? ((d.x - ax) * ux + (d.y - ay) * uy) / L : 0, k = ease(Math.min(1, Math.max(0, (u - 0.72) / 0.16)));
      const wz = (this.h.gy[a] ?? 0) + DUCK_WATER;
      d.z = wz + (bk.z + DUCK_SHORE - wz) * k; d.ashore = u > 0.8;
    }
    if (arrived === g.ducks.length) {
      if (out) { g.mode = 'bank'; g.timer = 6 + this.rng() * 8; } else { g.mode = 'swim'; g.nextBank = 40 + this.rng() * 60; g.bank = null; }
    }
  }

  // ---- fish
  private seedFish(f: Fish, stagger: boolean): void {
    const verts = [...this.h.adj.keys()], r = this.rng, a = verts[Math.floor(r() * verts.length)]!, nb = this.h.adj.get(a)!;
    f.a = a; f.b = nb.length ? nb[Math.floor(r() * nb.length)]! : a; f.t = r(); f.speed = 0.1 + 0.08 * r(); f.off = (r() - 0.5) * 0.4;
    f.life = 12 + r() * 14; f.age = stagger ? r() * f.life : 0; f.size = 0.9 + 0.5 * r(); f.id = this.serial++; f.alpha = 0; f.x = f.y = f.yaw = f.z = 0;
    this.stepFish(f, 0);
  }
  private stepFish(f: Fish, dt: number): void {
    f.age += dt;
    if (f.age >= f.life) { this.seedFish(f, false); return; }
    const P = this.h.pos;
    if (f.a === f.b) { // a pond with no neighbour: circle
      const th = f.age * f.speed * 3;
      f.x = P[f.a * 2]! + Math.cos(th) * 0.3; f.y = P[f.a * 2 + 1]! + Math.sin(th) * 0.3; f.yaw = th + Math.PI / 2; f.z = this.h.gy[f.a]! + WATER_Y;
    } else {
      const l = this.len(f.a, f.b);
      f.t += (f.speed * dt) / l;
      if (f.t >= 1) {
        const nb = this.h.adj.get(f.b)!, ahead = nb.filter((n) => n !== f.a), pool = ahead.length ? ahead : nb, from = f.b;
        f.a = from; f.b = pool[Math.floor(this.rng() * pool.length)]!; f.t = 0;
      }
      const ax = P[f.a * 2]!, ay = P[f.a * 2 + 1]!, bx = P[f.b * 2]!, by = P[f.b * 2 + 1]!, yaw = Math.atan2(by - ay, bx - ax);
      f.x = ax + (bx - ax) * f.t - Math.sin(yaw) * f.off; f.y = ay + (by - ay) * f.t + Math.cos(yaw) * f.off; f.yaw = yaw; f.z = this.h.gy[f.a]! + (this.h.gy[f.b]! - this.h.gy[f.a]!) * f.t + WATER_Y;
    }
    f.alpha = ease(Math.min(1, f.age / 2.5, (f.life - f.age) / 2.5));
  }
}
