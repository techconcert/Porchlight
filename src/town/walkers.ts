import { hash } from '../grid/rng';
import { WALK_SPEED } from '../config';
import { theme } from '../theme';
import type { Building } from './buildings';
import { astar, type Graph } from './graph';
import { assignJobs, placeAt, type Place, type Resident } from './jobs';
import type { WalkGraph } from './walks';
import { carDrivers, type Traffic } from './traffic';
import { Outdoors } from './outdoors';

/** Sideways shift of the walking line to the right of travel (the sidewalk strip holds two people side by side; the line runs a quarter of the way in from its middle). */
const OFFSET = 0.07;
/** ... but never more than this share of the strip's half-width: on a short grid edge the strip is narrow, and the shift would put the walker on the asphalt. */
const ROOM_SHARE = 0.25;
/** Distance over which a walker shrinks into / grows out of a door, and seconds to fade out when stranded. */
const DOOR = 0.3, FADE_SECONDS = 0.4;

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
  speed: number;
  x: number; y: number; z: number; dx: number; dy: number; sc: number; phase: number;
  fade: number;
  cool: number;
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
  const hs = g.h ? Array.from({ length: pts.length / 2 }, (_, i) => g.h!(pts[i * 2]!, pts[i * 2 + 1]!)) : undefined;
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

  constructor(private readonly town: { buildings: Building[]; walks: WalkGraph }, private readonly size: number, readonly traffic?: Traffic) {
    this.occupied = new Uint8Array(size).fill(1);
    this.resident = new Int32Array(size);
    this.present = new Int32Array(size);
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
    const nodes = astar(g, a, b);
    const r = nodes ? smoothRoute(g, nodes, typeof from === 'number' ? undefined : from, typeof to === 'number' ? undefined : to) : null;
    if (key) this.cache.set(key, r);
    return r;
  }

  private begin(w: Walker, r: Route, place: Place, fromDoor: boolean, then = false): void {
    Object.assign(w, { state: 'walk', place, route: r, s: 0, seg: 0, fromDoor, then });
    this.pose(w);
  }

  private strand(w: Walker): void { w.state = 'fade'; w.fade = 0; }

  /** Put everybody where the schedule says they are at `hour` (for jumps in time). */
  reset(hour: number): void {
    this.traffic?.reset();
    this.outdoors.clear();
    for (const w of this.walkers.values()) { w.state = 'rest'; w.place = w.work >= 0 ? placeAt(w.schedule, hour) : 'home'; }
  }

  /** Re-assign jobs and re-route after the town changed. Keeps residents (and their jobs) that are still valid. */
  rebuild(hour: number): void {
    this.cache.clear();
    const res = assignJobs(this.town, this.walkers);
    this.drivers = carDrivers(res.values());
    this.garageHomes = new Set([...this.drivers].map((k) => res.get(k)!.home));
    this.traffic?.rebuild(this.drivers);
    for (const [k, w] of this.walkers) if (!res.has(k)) { w.home = -1; if (w.state === 'rest') this.walkers.delete(k); else this.strand(w); }
    for (const [k, r] of res) {
      let w = this.walkers.get(k);
      if (!w) {
        const h = hash(k, 5);
        w = { ...r, state: 'rest', place: r.work >= 0 ? placeAt(r.schedule, hour) : 'home', route: { pts: [], cum: [] }, s: 0, seg: 0, fromDoor: true, then: false, speed: WALK_SPEED * (0.9 + 0.2 * ((h >>> 8) % 100) / 100), x: 0, y: 0, z: 0, dx: 0, dy: 1, sc: 1, phase: 0, fade: 0, cool: 0, look: [h % theme().palette.coats.length, (h >>> 4) % theme().palette.pants.length, (h >>> 8) % theme().palette.skin.length] };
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
    w.sc = Math.min(1, w.fromDoor ? w.s / DOOR : 1, (total - w.s) / DOOR);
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
    this.outdoors.update(hour, dt, this.walkers);
    for (let b = 0; b < this.size; b++) {
      const v = this.resident[b] === 0 || this.present[b]! > 0 ? 1 : 0;
      if (v !== this.occupied[b]) { this.occupied[b] = v; this.occupiedChanged = true; }
    }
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
