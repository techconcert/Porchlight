import { hash } from '../grid/rng';
import { WALK_SPEED } from '../config';
import { theme } from '../theme';
import type { Building } from './buildings';
import { astar, type Graph } from './graph';
import { assignJobs, placeAt, type Place, type Resident } from './jobs';
import type { WalkGraph } from './walks';
import { carDrivers, type Traffic } from './traffic';
import { Outdoors } from './outdoors';
import type { Act, Actor } from './life';
import { Greetings } from './greet';
import { Strolls, type StrollRoute } from './strolls';
import { Around } from './around';
import { SiteCrew, isSiteJob, type Site, siteOfJob, spotOfJob } from './sites';
import type { Season } from './season';

/** Sideways shift of the walking line to the right of travel (the sidewalk strip holds two people side by side; the line runs a quarter of the way in from its middle). */
const OFFSET = 0.07;
/** ... but never more than this share of the strip's half-width: on a short grid edge the strip is narrow, and the shift would put the walker on the asphalt. */
const ROOM_SHARE = 0.25;
/** Distance over which a walker shrinks into / grows out of a door, and seconds to fade out when stranded. */
const DOOR = 0.3, FADE_SECONDS = 0.4;
/** Stroll length (cost units, one way): shortest and longest. */
const STROLL_MIN = 2, STROLL_MAX = 6.5;

/** `cross[i]`: polyline segment i lies on a street crossing. */
export interface Route { pts: number[]; cum: number[]; cross?: boolean[]; /** Road surface height at each point (bridges); absent means flat. */ hs?: number[] }
export interface Walker extends Resident {
  /** rest: invisible inside `place`; walk: heading for `place`; fade: stranded, shrinking away. */
  state: 'rest' | 'walk' | 'drive' | 'fade';
  place: Place;
  route: Route;
  s: number;
  seg: number;
  /** After this walk ends, get in the car and drive (the walk leads to the car's bay). */
  then: boolean;
  /** True when the route starts at a door (grow out of it) rather than mid-street after a re-path. */
  fromDoor: boolean;
  /** The route ends in the open (a work site): keep full size to the end instead of shrinking into a door. */
  open: boolean;
  speed: number;
  x: number; y: number; z: number; dx: number; dy: number; sc: number; phase: number;
  fade: number;
  cool: number;
  /** Game seconds left standing in a chat with a neighbour (#69); the walker does not advance while above 0. */
  pause: number;
  /** Indices into the clothing palettes. */
  look: [number, number, number];
}

/** Node path -> polyline: shifted right of travel, corners cut once (Chaikin), ends kept. Grid space. */
export function smoothRoute(g: Graph, nodes: number[], from?: [number, number], to?: [number, number]): Route {
  const p: [number, number][] = from ? [from] : [];
  for (const n of nodes) p.push([g.x[n]!, g.y[n]!]);
  if (to) p.push(to);
  const dir = (a: number[], b: number[]) => { const dx = b[0]! - a[0]!, dy = b[1]! - a[1]!, l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l] as const; };
  const o = p.map((q, i) => {
    if (i === 0 || i === p.length - 1) return q;
    const a = dir(p[i - 1]!, q), b = dir(q, p[i + 1]!), dx = a[0] + b[0], dy = a[1] + b[1], l = Math.hypot(dx, dy) || 1;
    const n = nodes[i - (from ? 1 : 0)], off = Math.min(OFFSET, ROOM_SHARE * (n === undefined ? Infinity : g.room?.[n] ?? Infinity));
    return [q[0] + (dy / l) * off, q[1] - (dx / l) * off] as [number, number];
  });
  const pts = [o[0]![0], o[0]![1]];
  for (let i = 0; i + 1 < o.length; i++) {
    const a = o[i]!, b = o[i + 1]!;
    for (const t of [0.25, 0.75]) pts.push(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t);
  }
  const e = o[o.length - 1]!;
  pts.push(e[0], e[1]);
  const cum = [0], cross: boolean[] = [];
  for (let i = 2; i < pts.length; i += 2) cum.push(cum[cum.length - 1]! + Math.hypot(pts[i]! - pts[i - 2]!, pts[i + 1]! - pts[i - 1]!));
  // A street crossing is a graph edge flagged `cross`; its three polyline segments are flagged for cars to yield to.
  const off = from ? 1 : 0;
  for (let i = 0; i + 1 < p.length; i++) {
    const a = nodes[i - off], b = nodes[i - off + 1], c = a !== undefined && b !== undefined && !!g.adj[a]!.find((e) => e.to === b)?.cross;
    for (let k = 2 * i; k <= 2 * i + 2; k++) cross[k] = c || cross[k] === true;
  }
  let hs = g.h ? Array.from({ length: pts.length / 2 }, (_, i) => g.h!(pts[i * 2]!, pts[i * 2 + 1]!)) : undefined;
  if (g.lift && nodes.some((n) => g.lift![n]!)) {
    // Tubes and lifts (R13): the point at fraction t of the leg from node a to node b stands at the lifted height between them. Points are: the start, two per leg (a quarter and three quarters), the end.
    const m = pts.length / 2, up = (j: number) => {
      const i = Math.min(Math.max(Math.floor((j - 1) / 2), 0), m / 2 - 2), t = j === 0 ? 0 : j === m - 1 ? 1 : (j - 1) % 2 ? 0.75 : 0.25, c = (k: number) => Math.min(Math.max(k, 0), nodes.length - 1);
      const l0 = g.lift![nodes[c(i - (from ? 1 : 0))]!]!, l1 = g.lift![nodes[c(i + 1 - (from ? 1 : 0))]!]!;
      return l0 + (l1 - l0) * t;
    };
    hs = Array.from({ length: m }, (_, j) => (hs?.[j] ?? 0) + up(j));
  }
  if (g.abs && hs && nodes.some((n) => g.abs![n] !== undefined)) {
    // Sky bridges (#203): a leg with a bridge node takes its heights from the bridge, not from the ground (there is none below).
    const m = pts.length / 2;
    for (let j = 0; j < m; j++) {
      const i = Math.min(Math.max(Math.floor((j - 1) / 2), 0), m / 2 - 2), t = j === 0 ? 0 : j === m - 1 ? 1 : (j - 1) % 2 ? 0.75 : 0.25, c = (k: number) => Math.min(Math.max(k, 0), nodes.length - 1);
      const a = nodes[c(i - (from ? 1 : 0))]!, b = nodes[c(i + 1 - (from ? 1 : 0))]!;
      if (g.abs[a] === undefined && g.abs[b] === undefined) continue;
      const ha = g.abs[a] ?? g.h!(g.x[a]!, g.y[a]!), hb = g.abs[b] ?? g.h!(g.x[b]!, g.y[b]!);
      hs[j] = ha + (hb - ha) * t;
    }
  }
  return { pts, cum, cross, hs };
}

/** All residents as walkers: job assignment, daily schedule, A* on the sidewalk graph and movement. No collisions. */
export class Pedestrians {
  readonly walkers = new Map<number, Walker>();
  /** Per building id: 1 if its windows may light at night (nobody lives there, or someone is home). */
  occupied: Uint8Array;
  occupiedChanged = true;
  private cache = new Map<string, Route | null>();
  private resident = new Int32Array(0);
  private present = new Int32Array(0);

  /** Keys of the residents who drive a household car (the car's id is the same key). */
  private drivers = new Set<number>();
  /** Homes whose household owns a car (they get a garage door). */
  garageHomes = new Set<number>();
  /** Residents on terraces and in gardens (issue #24); pure decoration on top of the schedule. */
  readonly outdoors = new Outdoors();
  /** Neighbours who wave or stop to chat (#69). */
  readonly greet = new Greetings();
  /** Dusk strollers with a dog or a lantern (#75). `waterside(x, y)`: a sidewalk point beside the sea or a river (set by main.ts); strolls head there when they can. */
  readonly strolls = new Strolls();
  waterside: ((x: number, y: number) => boolean) | null = null;
  /** Residents working at sites in the open (R9-TS-18); empty in a world without sites. */
  readonly crew = new SiteCrew();
  /** Animals out in the open (#216); empty in a world without them. */
  readonly around = new Around();
  /** The season, set by the game loop each frame: it picks the acts at the sites. */
  season: Season = 'summer';

  constructor(private readonly town: { buildings: Building[]; walks: WalkGraph; sites?: readonly Site[] }, private readonly size: number, readonly traffic?: Traffic) {
    this.occupied = new Uint8Array(size).fill(1);
    this.resident = new Int32Array(size);
    this.present = new Int32Array(size);
    this.strolls.router = (home, seq) => this.strollRoute(home, seq);
  }

  private door(b: number): number | undefined { return this.town.walks.doors.get(b); }
  private target(w: Walker): number { return w.place === 'work' ? w.work : w.home; }

  /** Route between two buildings' doors (cached until the town changes), or from / to a street position (a car's bay). */
  private route(from: number | [number, number], to: number | [number, number]): Route | null {
    const g = this.town.walks;
    const near = (p: [number, number], max: number) => {
      let bd = max * max, a: number | undefined;
      for (let i = 0; i < g.sidewalk; i++) { const d = (g.x[i]! - p[0]) ** 2 + (g.y[i]! - p[1]) ** 2; if (d < bd) { bd = d; a = i; } }
      return a;
    };
    const a = typeof from === 'number' ? this.door(from) : near(from, 1.8), b = typeof to === 'number' ? this.door(to) : near(to, 1.8);
    if (a === undefined || b === undefined) return null;
    const key = typeof from === 'number' && typeof to === 'number' ? `${from}>${to}` : '';
    if (key && this.cache.has(key)) return this.cache.get(key)!;
    const nodes = astar(g, a, b, g.levelCost ? { levelCost: g.levelCost } : {});
    const r = nodes ? smoothRoute(g, nodes, typeof from === 'number' ? undefined : from, typeof to === 'number' ? undefined : to) : null;
    if (key) this.cache.set(key, r);
    return r;
  }

  private begin(w: Walker, r: Route, place: Place, fromDoor: boolean, then = false): void {
    const site = isSiteJob(w.work), open = site && place === 'work';
    Object.assign(w, { state: 'walk', place, route: r, s: 0, seg: 0, fromDoor: fromDoor && !(site && place === 'home'), then, open });
    this.pose(w);
  }

  private strand(w: Walker): void { w.state = 'fade'; w.fade = 0; }

  /** Put everybody where the schedule says they are at `hour` (for jumps in time). */
  reset(hour: number): void {
    this.traffic?.reset();
    this.outdoors.clear();
    this.greet.clear();
    this.strolls.clear();
    this.around.clear();
    for (const w of this.walkers.values()) { w.pause = 0; w.state = 'rest'; w.place = w.work >= 0 ? placeAt(w.schedule, hour) : 'home'; }
  }

  /** Re-assign jobs and re-route after the town changed. Keeps residents (and their jobs) that are still valid. */
  rebuild(hour: number): void {
    this.cache.clear();
    const res = assignJobs(this.town, this.walkers);
    this.drivers = carDrivers(this.town.sites?.length ? [...res.values()].filter((r) => !isSiteJob(r.work)) : res.values());
    this.crew.setSites(this.town.sites ?? []);
    this.garageHomes = new Set([...this.drivers].map((k) => res.get(k)!.home));
    this.traffic?.rebuild(this.drivers);
    for (const [k, w] of this.walkers) if (!res.has(k)) { w.home = -1; if (w.state === 'rest') this.walkers.delete(k); else this.strand(w); }
    for (const [k, r] of res) {
      let w = this.walkers.get(k);
      if (!w) {
        const h = hash(k, 5);
        w = { ...r, state: 'rest', place: r.work >= 0 ? placeAt(r.schedule, hour) : 'home', route: { pts: [], cum: [] }, s: 0, seg: 0, fromDoor: true, open: false, then: false, speed: WALK_SPEED * (0.9 + 0.2 * ((h >>> 8) % 100) / 100), x: 0, y: 0, z: 0, dx: 0, dy: 1, sc: 1, phase: 0, fade: 0, cool: 0, pause: 0, look: [h % theme().palette.coats.length, theme().residents.species ? theme().residents.species!.of(r.home) : (h >>> 4) % theme().palette.pants.length, (h >>> 8) % theme().palette.skin.length] };
        this.walkers.set(k, w);
        continue;
      }
      w.work = r.work;
      w.home = r.home;
      if (w.state === 'rest') { if (w.place === 'work' && w.work < 0) w.place = 'home'; continue; }
      if (w.state !== 'walk') continue;
      if (w.then) { w.then = false; this.traffic?.cancel(w.key); } // the car trip is off: walk the rest
      // Walking: find a route from where we stand; if the way is gone, fade out here and wait at home.
      const t = this.target(w), at: [number, number] = [w.x, w.y], route = t >= 0 ? this.route(at, t) : null;
      if (route) this.begin(w, route, w.place, false);
      else this.strand(w);
    }
  }

  private pose(w: Walker): void {
    const { pts, cum } = w.route, n = cum.length;
    while (w.seg < n - 2 && cum[w.seg + 1]! < w.s) w.seg++;
    const i = w.seg, len = cum[i + 1]! - cum[i]!, t = len > 1e-9 ? Math.min(1, (w.s - cum[i]!) / len) : 0;
    const ax = pts[i * 2]!, ay = pts[i * 2 + 1]!, bx = pts[i * 2 + 2]!, by = pts[i * 2 + 3]!;
    w.x = ax + (bx - ax) * t;
    w.y = ay + (by - ay) * t;
    const hs = w.route.hs;
    w.z = hs ? hs[i]! + (hs[i + 1]! - hs[i]!) * t : 0;
    if (len > 1e-9) { w.dx = (bx - ax) / len; w.dy = (by - ay) / len; }
    const total = cum[n - 1]!;
    w.sc = Math.min(1, w.fromDoor ? w.s / DOOR : 1, w.open ? 1 : (total - w.s) / DOOR);
    w.phase = w.s * 14;
  }

  /** Walk to the car is over: drive off, or (car gone) carry on to the destination on foot. */
  private board(w: Walker): void {
    w.then = false;
    if (this.traffic?.depart(w.key)) { w.state = 'drive'; return; }
    const t = this.target(w), r = t >= 0 ? this.route([w.x, w.y], t) : null;
    if (r) this.begin(w, r, w.place, false);
    else this.strand(w);
  }

  /** The driver is invisible in the car: follow it; when it parks walk on from the bay, when it is lost walk home. */
  private driving(w: Walker): void {
    const c = this.traffic!.cars.get(w.key);
    if (c) { w.x = c.x; w.y = c.y; }
    if (c && !c.dead && c.state !== 'parked') return;
    const t = c && !c.dead ? this.target(w) : w.home;
    if (!c || c.dead) w.place = 'home';
    if (c && !c.dead && c.spot < 0 && t === w.home) { w.state = 'rest'; return; } // parked in the home garage: indoors already
    const r = t >= 0 ? this.route([w.x, w.y], t) : null;
    if (r) this.begin(w, r, w.place, true);
    else if (c && !c.dead) { w.state = 'rest'; }
    else this.strand(w);
  }

  /** Advance by `dt` game-speed seconds. */
  update(hour: number, dt: number): void {
    this.resident.fill(0);
    this.present.fill(0);
    const tr = this.traffic;
    if (tr) tr.crossing.length = 0;
    for (const [k, w] of this.walkers) {
      if (w.state === 'rest') {
        if (tr && this.drivers.has(w.key) && !tr.cars.has(w.key) && (w.cool -= dt) <= 0) {
          const b = this.town.buildings.find((x) => x.id === (w.place === 'home' ? w.home : w.work));
          if (!(b?.door && tr.spawn(w.key, w.home, b.door.x, b.door.y))) w.cool = 2;
        }
        const want = w.work >= 0 ? placeAt(w.schedule, hour) : 'home';
        if (want !== w.place) {
          w.cool -= dt;
          if (w.cool <= 0) {
            const from = w.place === 'home' ? w.home : w.work, to = want === 'home' ? w.home : w.work;
            // Drivers walk to the car's bay and drive; no free bay or no road route means the whole way on foot.
            const bay = tr && this.drivers.has(w.key) ? tr.plan(w.key, to) : null;
            // The car is in the home garage: no walk, just drive off.
            const out = !!bay && w.place === 'home' && tr!.inGarage(w.key) && tr!.depart(w.key);
            if (out) { w.place = want; w.state = 'drive'; }
            else {
              if (bay && w.place === 'home' && tr!.inGarage(w.key)) tr!.cancel(w.key);
              let r = bay && this.route(from, bay);
              const then = !!r;
              if (bay && !r) tr!.cancel(w.key);
              r ??= this.route(from, to);
              if (r) this.begin(w, r, want, true, then);
              else w.cool = 2;
            }
          }
        }
      } else if (w.state === 'walk') {
        if (w.pause > 0) { w.pause -= dt; if (w.home >= 0) this.resident[w.home]!++; continue; } // (standing in a chat: the route and position are untouched)
        w.s += w.speed * dt;
        if (w.s < w.route.cum[w.route.cum.length - 1]!) {
          this.pose(w);
          if (tr && w.route.cross?.[w.seg]) tr.crossing.push(w.x, w.y);
        } else if (w.then) this.board(w);
        else w.state = 'rest';
      } else if (w.state === 'drive') this.driving(w);
      else if ((w.fade += dt / FADE_SECONDS) >= 1) {
        if (w.home < 0) { this.walkers.delete(k); continue; }
        w.state = 'rest';
        w.place = 'home';
      } else w.sc = 1 - w.fade;
      if (w.home >= 0) { this.resident[w.home]!++; if (w.state === 'rest' && w.place === 'home') this.present[w.home]!++; }
    }
    if (this.crew.active) this.crew.update(hour, dt, this.season, this.walkers);
    this.outdoors.update(hour, dt, this.walkers);
    this.greet.update(dt, this.walkers.values());
    const species = theme().residents.species;
    if (species?.around) this.around.update(hour, dt, this.walkers, species, (key) => this.outdoors.outings.some((o) => o.key === key) || this.strolls.walkers.some((o) => o.key === key));
    // (#216) streets the theme wants lively are topped up with people out for a walk
    const street = theme().residents.street ?? 0;
    let lack = 0;
    if (street) { let seen = this.outdoors.outings.length + this.crew.workers.length; for (const w of this.walkers.values()) if (w.state === 'walk') seen++; lack = Math.max(0, street - seen); }
    this.strolls.update(hour, dt, this.walkers, (key, home) => this.outdoors.outings.some((o) => o.key === key || o.home === home), lack);
    for (let b = 0; b < this.size; b++) {
      const v = this.resident[b] === 0 || this.present[b]! > 0 ? 1 : 0;
      if (v !== this.occupied[b]) { this.occupied[b] = v; this.occupiedChanged = true; }
    }
  }

  /** Out-and-back stroll from the door of `home` over sidewalk nodes only (never a crossing), 2 to 8 length units out, to a spot beside water when there is one. Null: nowhere to go. */
  private strollRoute(home: number, seq: number): StrollRoute | null {
    const g = this.town.walks, d = this.door(home);
    if (d === undefined) return null;
    const dist = new Map<number, number>([[d, 0]]), prev = new Map<number, number>(), open = [d];
    while (open.length) {
      open.sort((a, b) => dist.get(b)! - dist.get(a)!);
      const a = open.pop()!, da = dist.get(a)!;
      for (const e of g.adj[a]!) {
        if (e.cross || e.to >= g.sidewalk || da + e.cost > STROLL_MAX) continue;
        if (da + e.cost < (dist.get(e.to) ?? Infinity)) { dist.set(e.to, da + e.cost); prev.set(e.to, a); open.push(e.to); }
      }
    }
    const far = [...dist].filter(([n, c]) => n !== d && c >= STROLL_MIN).map(([n]) => n).sort((a, b) => a - b);
    const wet = far.filter((n) => this.waterside?.(g.x[n]!, g.y[n]!));
    const pool = wet.length ? wet : far;
    if (!pool.length) return null;
    const target = pool[hash(home, seq + 71) % pool.length]!, out = [target];
    while (out[0] !== d) out.unshift(prev.get(out[0]!)!);
    const a = smoothRoute(g, out), b = smoothRoute(g, [...out].reverse()), pts = [...a.pts, ...b.pts], cum = [0];
    for (let i = 2; i < pts.length; i += 2) cum.push(cum[cum.length - 1]! + Math.hypot(pts[i]! - pts[i - 2]!, pts[i + 1]! - pts[i - 1]!));
    return { pts, cum, hs: g.h ? Array.from({ length: pts.length / 2 }, (_, i) => g.h!(pts[i * 2]!, pts[i * 2 + 1]!)) : undefined };
  }

  /** What walker `w` is doing now (outings, strolls and chats override the schedule). */
  act(w: Walker): Act {
    const out = this.outdoors.outings.find((o) => o.key === w.key);
    if (out) return out.kind;
    const crew = this.crew.get(w.key);
    if (crew) return crew.kind;
    const st = this.strolls.walkers.find((o) => o.key === w.key);
    if (st) return Strolls.returning(st) ? 'stroll-home' : 'stroll';
    const out2 = this.around.get(w.key);
    if (out2) return out2.act;
    if (w.state === 'walk') return w.pause > 0 ? 'chat' : w.place === 'work' ? 'work-walk' : 'home-walk';
    if (w.state === 'drive') return w.place === 'work' ? 'work-drive' : 'home-drive';
    return w.place === 'work' ? 'at-work' : 'at-home';
  }

  /** Residents on screen: those walking, plus those outdoors on a terrace or in a garden. Position as drawn. */
  actors(): Actor[] {
    const out: Actor[] = [];
    for (const w of this.walkers.values()) if (w.state === 'walk') out.push({ key: w.key, x: w.x, y: w.y, z: w.z, act: this.act(w) });
    for (const o of this.outdoors.outings) out.push({ key: o.key, x: o.x, y: o.y, z: o.z, act: o.kind });
    for (const o of this.crew.workers) out.push({ key: o.key, x: o.x, y: o.y, z: o.z, act: o.kind });
    for (const o of this.strolls.walkers) out.push({ key: o.key, x: o.x, y: o.y, z: o.z, act: Strolls.returning(o) ? 'stroll-home' : 'stroll' });
    for (const o of this.around.list) out.push({ key: o.key, x: o.x, y: o.y, z: o.z, act: o.act });
    return out;
  }

  actor(key: number): Actor | undefined {
    const o = this.outdoors.outings.find((x) => x.key === key);
    if (o) return { key, x: o.x, y: o.y, z: o.z, act: o.kind };
    const st = this.strolls.walkers.find((x) => x.key === key);
    if (st) return { key, x: st.x, y: st.y, z: st.z, act: Strolls.returning(st) ? 'stroll-home' : 'stroll' };
    const cw = this.crew.get(key);
    if (cw) return { key, x: cw.x, y: cw.y, z: cw.z, act: cw.kind };
    const r = this.around.get(key);
    if (r) return { key, x: r.x, y: r.y, z: r.z, act: r.act };
    const w = this.walkers.get(key);
    return w && w.state === 'walk' ? { key, x: w.x, y: w.y, z: w.z, act: this.act(w) } : undefined;
  }

  /** The work site a resident staffs, if their job is a slot at one: its kind, which site and which of its spots. */
  siteJob(key: number): { kind: string; site: number; spot: number } | undefined {
    const r = this.walkers.get(key), kind = r && this.crew.kindOf(r.work);
    return kind === undefined ? undefined : { kind, site: siteOfJob(r!.work), spot: spotOfJob(r!.work) };
  }

  /** Where resident `key` is and what they do, for the follow camera and card (#67): as drawn when visible, otherwise at the door of the building they are in (or on the road in a car). Undefined: no such resident. */
  where(key: number): (Actor & { visible: boolean }) | undefined {
    const w = this.walkers.get(key);
    if (!w || w.home < 0) return undefined;
    const a = this.actor(key);
    if (a) return { ...a, visible: true };
    const spot = w.place === 'work' && isSiteJob(w.work) ? this.crew.spotOf(w.work) : undefined;
    const door = spot ?? this.town.buildings.find((b) => b.id === (w.place === 'work' ? w.work : w.home))?.door;
    const at = w.state === 'drive' || !door ? w : door;
    return { key, x: at.x, y: at.y, z: 0, act: this.act(w), visible: false };
  }

  counts() {
    let walking = 0, atWork = 0, atHome = 0, driving = 0;
    for (const w of this.walkers.values()) {
      if (w.state === 'rest') w.place === 'work' ? atWork++ : atHome++;
      else if (w.state === 'drive') driving++;
      else walking++;
    }
    return { walking, atWork, atHome, driving };
  }
}
