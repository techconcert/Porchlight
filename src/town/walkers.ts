import { hash } from '../grid/rng';
import { PALETTE, WALK_SPEED } from '../config';
import type { Building } from './buildings';
import { astar, type Graph } from './graph';
import { assignJobs, placeAt, type Place, type Resident } from './jobs';
import type { WalkGraph } from './walks';

/** Sideways shift of the walking line to the right of travel (the sidewalk strip is 0.12 wide). */
const OFFSET = 0.03;
/** Distance over which a walker shrinks into / grows out of a door, and seconds to fade out when stranded. */
const DOOR = 0.2, FADE_SECONDS = 0.4;

export interface Route { pts: number[]; cum: number[] }
export interface Walker extends Resident {
  /** rest: invisible inside `place`; walk: heading for `place`; fade: stranded, shrinking away. */
  state: 'rest' | 'walk' | 'fade';
  place: Place;
  route: Route;
  s: number;
  seg: number;
  /** True when the route starts at a door (grow out of it) rather than mid-street after a re-path. */
  fromDoor: boolean;
  speed: number;
  x: number; y: number; dx: number; dy: number; sc: number; phase: number;
  fade: number;
  cool: number;
  /** Indices into the clothing palettes. */
  look: [number, number, number];
}

/** Node path -> polyline: shifted right of travel, corners cut once (Chaikin), ends kept. Grid space. */
export function smoothRoute(g: Graph, nodes: number[], from?: [number, number]): Route {
  const p: [number, number][] = from ? [from] : [];
  for (const n of nodes) p.push([g.x[n]!, g.y[n]!]);
  const dir = (a: number[], b: number[]) => { const dx = b[0]! - a[0]!, dy = b[1]! - a[1]!, l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l] as const; };
  const o = p.map((q, i) => {
    if (i === 0 || i === p.length - 1) return q;
    const a = dir(p[i - 1]!, q), b = dir(q, p[i + 1]!), dx = a[0] + b[0], dy = a[1] + b[1], l = Math.hypot(dx, dy) || 1;
    return [q[0] + (dy / l) * OFFSET, q[1] - (dx / l) * OFFSET] as [number, number];
  });
  const pts = [o[0]![0], o[0]![1]];
  for (let i = 0; i + 1 < o.length; i++) {
    const a = o[i]!, b = o[i + 1]!;
    for (const t of [0.25, 0.75]) pts.push(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t);
  }
  const e = o[o.length - 1]!;
  pts.push(e[0], e[1]);
  const cum = [0];
  for (let i = 2; i < pts.length; i += 2) cum.push(cum[cum.length - 1]! + Math.hypot(pts[i]! - pts[i - 2]!, pts[i + 1]! - pts[i - 1]!));
  return { pts, cum };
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

  constructor(private readonly town: { buildings: Building[]; walks: WalkGraph }, private readonly size: number) {
    this.occupied = new Uint8Array(size).fill(1);
    this.resident = new Int32Array(size);
    this.present = new Int32Array(size);
  }

  private door(b: number): number | undefined { return this.town.walks.doors.get(b); }
  private target(w: Walker): number { return w.place === 'work' ? w.work : w.home; }

  /** Route between two buildings' doors (cached until the town changes), or from a street position to a door. */
  private route(from: number | [number, number], to: number): Route | null {
    const g = this.town.walks, b = this.door(to);
    if (b === undefined) return null;
    const key = typeof from === 'number' ? `${from}>${to}` : '';
    if (key && this.cache.has(key)) return this.cache.get(key)!;
    let a: number | undefined, start: [number, number] | undefined;
    if (typeof from === 'number') a = this.door(from);
    else {
      let bd = 1.2 * 1.2;
      g.x.forEach((x, i) => { const d = (x - from[0]) ** 2 + (g.y[i]! - from[1]) ** 2; if (d < bd) { bd = d; a = i; } });
      start = from;
    }
    const nodes = a === undefined ? null : astar(g, a, b);
    const r = nodes ? smoothRoute(g, nodes, start) : null;
    if (key) this.cache.set(key, r);
    return r;
  }

  private begin(w: Walker, r: Route, place: Place, fromDoor: boolean): void {
    Object.assign(w, { state: 'walk', place, route: r, s: 0, seg: 0, fromDoor });
    this.pose(w);
  }

  private strand(w: Walker): void { w.state = 'fade'; w.fade = 0; }

  /** Put everybody where the schedule says they are at `hour` (for jumps in time). */
  reset(hour: number): void {
    for (const w of this.walkers.values()) { w.state = 'rest'; w.place = w.work >= 0 ? placeAt(w.schedule, hour) : 'home'; }
  }

  /** Re-assign jobs and re-route after the town changed. Keeps residents (and their jobs) that are still valid. */
  rebuild(hour: number): void {
    this.cache.clear();
    const res = assignJobs(this.town, this.walkers);
    for (const [k, w] of this.walkers) if (!res.has(k)) { w.home = -1; if (w.state === 'rest') this.walkers.delete(k); else this.strand(w); }
    for (const [k, r] of res) {
      let w = this.walkers.get(k);
      if (!w) {
        const h = hash(k, 5);
        w = { ...r, state: 'rest', place: r.work >= 0 ? placeAt(r.schedule, hour) : 'home', route: { pts: [], cum: [] }, s: 0, seg: 0, fromDoor: true, speed: WALK_SPEED * (0.9 + 0.2 * ((h >>> 8) % 100) / 100), x: 0, y: 0, dx: 0, dy: 1, sc: 1, phase: 0, fade: 0, cool: 0, look: [h % PALETTE.coats.length, (h >>> 4) % PALETTE.pants.length, (h >>> 8) % PALETTE.skin.length] };
        this.walkers.set(k, w);
        continue;
      }
      w.work = r.work;
      w.home = r.home;
      if (w.state === 'rest') { if (w.place === 'work' && w.work < 0) w.place = 'home'; continue; }
      if (w.state !== 'walk') continue;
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
    if (len > 1e-9) { w.dx = (bx - ax) / len; w.dy = (by - ay) / len; }
    const total = cum[n - 1]!;
    w.sc = Math.min(1, w.fromDoor ? w.s / DOOR : 1, (total - w.s) / DOOR);
    w.phase = w.s * 11;
  }

  /** Advance by `dt` game-speed seconds. */
  update(hour: number, dt: number): void {
    this.resident.fill(0);
    this.present.fill(0);
    for (const [k, w] of this.walkers) {
      if (w.state === 'rest') {
        const want = w.work >= 0 ? placeAt(w.schedule, hour) : 'home';
        if (want !== w.place) {
          w.cool -= dt;
          if (w.cool <= 0) {
            const r = this.route(w.place === 'home' ? w.home : w.work, want === 'home' ? w.home : w.work);
            if (r) this.begin(w, r, want, true);
            else w.cool = 2;
          }
        }
      } else if (w.state === 'walk') {
        w.s += w.speed * dt;
        if (w.s >= w.route.cum[w.route.cum.length - 1]!) w.state = 'rest';
        else this.pose(w);
      } else if ((w.fade += dt / FADE_SECONDS) >= 1) {
        if (w.home < 0) { this.walkers.delete(k); continue; }
        w.state = 'rest';
        w.place = 'home';
      } else w.sc = 1 - w.fade;
      if (w.home >= 0) { this.resident[w.home]!++; if (w.state === 'rest' && w.place === 'home') this.present[w.home]!++; }
    }
    for (let b = 0; b < this.size; b++) {
      const v = this.resident[b] === 0 || this.present[b]! > 0 ? 1 : 0;
      if (v !== this.occupied[b]) { this.occupied[b] = v; this.occupiedChanged = true; }
    }
  }

  counts() {
    let walking = 0, atWork = 0, atHome = 0;
    for (const w of this.walkers.values()) {
      if (w.state === 'rest') w.place === 'work' ? atWork++ : atHome++;
      else walking++;
    }
    return { walking, atWork, atHome };
  }
}
