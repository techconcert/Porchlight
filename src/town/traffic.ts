import { BUILDING_CAPACITY_CAP, CAR_L, CAR_ONE_IN, HOUSEHOLD, MAX_CARS, PALETTE } from '../config';
import { hash } from '../grid/rng';
import type { Building } from './buildings';
import { astar } from './graph';
import { INTERSECTION, type RoadGraph, type Spot } from './roads';
import type { Route } from './walkers';

/** Calm driving: world units per second at 1x, and units per second squared. */
const CRUISE = 1.3, TURN = 0.7, UTURN = 0.45, ACCEL = 1.0, BRAKE = 1.8;
/** Seconds stopped at the line, seconds before the earliest waiting car is let go regardless, fade time, sim step. */
const STOP_TIME = 0.7, DEADLOCK = 6, FADE = 0.4, STEP = 0.05;
/** Look-ahead for cars and pedestrians, centre-to-centre following distance, bay search radius. */
const LOOK = 0.9, FOLLOW = CAR_L + 0.12, NEAR_SPOT = 3;

export interface Pose { x: number; y: number; dx: number; dy: number; seg: number }
/** An all-way stop: stop `line` and junction `exit` as distances along the route. */
export interface Stop { box: number; line: number; exit: number; wait: number; go: boolean; joined: boolean }
/** A stretch of route (a junction fillet) with a target speed. */
interface Zone { s0: number; s1: number; v: number }
export interface Car extends Pose {
  id: number; kind: 0 | 1; body: number;
  state: 'parked' | 'drive' | 'fade';
  /** Fading out for good (the driver walks home). */
  dead: boolean;
  relocate: boolean;
  /** Bay key while parked. */
  spot: number;
  /** Trip: destination bay and building, from reservation until parked. */
  pending: { dest: number; target: number } | null;
  sc: number; fade: number;
  route: Route; s: number; v: number; zones: Zone[]; stops: Stop[]; si: number;
  /** Road vertices of the route: the lane being left, every node, the far end of the last lane. */
  vf: number[];
  dirty: boolean;
}
interface Box { occ: Car | null; queue: Car[] }

/** Point and heading on a polyline at distance s (seg is a moving hint). */
export function poseOn(r: Route, s: number, o: Pose): void {
  const { pts, cum } = r, n = cum.length;
  if (n < 2) return;
  if (o.seg > n - 2 || cum[o.seg]! > s) o.seg = 0;
  while (o.seg < n - 2 && cum[o.seg + 1]! < s) o.seg++;
  const i = o.seg, len = cum[i + 1]! - cum[i]!, t = len > 1e-9 ? Math.min(1, Math.max(0, (s - cum[i]!) / len)) : 0;
  const ax = pts[i * 2]!, ay = pts[i * 2 + 1]!, bx = pts[i * 2 + 2]!, by = pts[i * 2 + 3]!;
  o.x = ax + (bx - ax) * t;
  o.y = ay + (by - ay) * t;
  if (len > 1e-9) { o.dx = (bx - ax) / len; o.dy = (by - ay) / len; }
}

const laneOf = (r: RoadGraph, a: number, b: number) => r.lanes[r.adj[a]!.find((e) => e.to === b)!.lane!]!.pts;

/**
 * Route polyline along right-hand lanes: pull out of (or start mid-lane at) `first`, lane by lane
 * through `nodes` (node ids, starting at the far end of lane0), smooth fillets at every node, then
 * pull into the `end` bay. Also returns the fillet speed zones and an all-way stop at every intersection.
 */
function buildRoute(r: RoadGraph, first: { x: number; y: number; spot?: Spot }, lane0: [number, number] | null, nodes: number[], end: Spot) {
  const pts: number[] = [], cum: number[] = [], zones: Zone[] = [], stops: Stop[] = [];
  let len = 0;
  const add = (x: number, y: number) => {
    if (pts.length) len += Math.hypot(x - pts[pts.length - 2]!, y - pts[pts.length - 1]!);
    pts.push(x, y);
    cum.push(len);
  };
  const bez = (x0: number, y0: number, d0x: number, d0y: number, x1: number, y1: number, d1x: number, d1y: number) => {
    const k = Math.max(0.4 * Math.hypot(x1 - x0, y1 - y0), 0.1);
    const c1x = x0 + d0x * k, c1y = y0 + d0y * k, c2x = x1 - d1x * k, c2y = y1 - d1y * k;
    for (let i = 1; i <= 6; i++) {
      const t = i / 6, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
      add(a * x0 + b * c1x + c * c2x + d * x1, a * y0 + b * c1y + c * c2y + d * y1);
    }
  };
  // Straight pieces: [x0, y0, x1, y1, node at the end or -1].
  const lerp = (L: readonly number[], f: number) => [L[0]! + (L[2]! - L[0]!) * f, L[1]! + (L[3]! - L[1]!) * f] as const;
  // lane0 null: the lane under the car is gone, drive straight to the first node.
  const L0 = lane0 ? laneOf(r, lane0[0], lane0[1]) : [first.x, first.y, r.x[nodes[0]!]!, r.y[nodes[0]!]!];
  let p0: readonly [number, number] = [first.x, first.y];
  if (first.spot) p0 = lerp(L0, Math.min(0.85, 0.5 + 0.3 / Math.hypot(L0[2]! - L0[0]!, L0[3]! - L0[1]!)));
  const pieces: [number, number, number, number, number][] = [[p0[0], p0[1], L0[2]!, L0[3]!, nodes[0]!]];
  for (let i = 0; i + 1 < nodes.length; i++) { const L = laneOf(r, nodes[i]!, nodes[i + 1]!); pieces.push([L[0]!, L[1]!, L[2]!, L[3]!, nodes[i + 1]!]); }
  const LE = laneOf(r, end.a, end.b), q = lerp(LE, Math.max(0.15, 0.5 - 0.3 / Math.hypot(LE[2]! - LE[0]!, LE[3]! - LE[1]!)));
  pieces.push([LE[0]!, LE[1]!, q[0], q[1], -1]);

  add(first.x, first.y);
  let prev: { bx: number; by: number; dx: number; dy: number; te: number; len: number; start: number; node: number } | null = null;
  for (const [x0, y0, x1, y1, node] of pieces) {
    const l = Math.hypot(x1 - x0, y1 - y0), dx = (x1 - x0) / l, dy = (y1 - y0) / l;
    const ts = prev ? Math.min(0.3, l * 0.35) : 0, te = node >= 0 ? Math.min(0.3, l * 0.35) : 0;
    const ax = x0 + dx * ts, ay = y0 + dy * ts, bx = x1 - dx * te, by = y1 - dy * te;
    if (!prev) {
      if (first.spot) bez(first.x, first.y, first.spot.dx, first.spot.dy, ax, ay, dx, dy);
      else if (Math.hypot(ax - first.x, ay - first.y) > 1e-6) add(ax, ay);
    } else {
      const s0 = len;
      bez(prev.bx, prev.by, prev.dx, prev.dy, ax, ay, dx, dy);
      const dot = dx * prev.dx + dy * prev.dy;
      zones.push({ s0, s1: len, v: dot > 0.92 ? CRUISE : dot < -0.5 ? UTURN : TURN });
      if (r.kind[prev.node] === INTERSECTION) {
        const line = s0 + prev.te - Math.min(0.62, 0.6 * prev.len);
        if (line >= prev.start - 0.05) stops.push({ box: r.vertex[prev.node]!, line: Math.max(line, prev.start), exit: len, wait: 0, go: false, joined: false });
      }
    }
    const start = len;
    add(bx, by);
    prev = { bx, by, dx, dy, te, len: l, start, node };
  }
  const park = len;
  bez(prev!.bx, prev!.by, prev!.dx, prev!.dy, end.x, end.y, end.dx, end.dy);
  zones.push({ s0: park, s1: len, v: 0.3 }); // slow into the bay
  const vf = [r.vertex[lane0 ? lane0[0] : nodes[0]!]!, ...nodes.map((n) => r.vertex[n]!), r.vertex[end.b]!];
  return { route: { pts, cum } as Route, zones, stops, vf };
}

/**
 * Residents of a home form households of HOUSEHOLD people; one household in CAR_ONE_IN owns a car (by hash, so it is
 * stable), driven by its first resident that has a job. At most MAX_CARS. Returns the driver keys; a car's id is its driver's key.
 */
export function carDrivers(residents: Iterable<{ key: number; home: number; work: number }>): Set<number> {
  const first = new Map<number, number>();
  for (const r of residents) {
    const hh = r.home * BUILDING_CAPACITY_CAP + Math.floor((r.key % BUILDING_CAPACITY_CAP) / HOUSEHOLD) * HOUSEHOLD;
    if (r.work >= 0 && hash(hh, 31) % CAR_ONE_IN === 0 && (first.get(hh) ?? Infinity) > r.key) first.set(hh, r.key);
  }
  return new Set([...first.values()].sort((a, b) => a - b).slice(0, MAX_CARS));
}

/**
 * Cars, parking and the rules of the road. One car per car-owning household, driven by a resident.
 * Rules: right lane, all-way stop at every intersection (first come first served, one car in the box at a time,
 * the earliest waiting car goes after DEADLOCK seconds), yield to pedestrians on crossings, a safe gap to the car ahead,
 * park only in marked bays. Everything is keyed by road vertex / bay key so it survives graph rebuilds.
 */
export class Traffic {
  readonly cars = new Map<number, Car>();
  readonly boxes = new Map<number, Box>();
  /** x, y pairs of pedestrians on a crossing right now (the pedestrian system fills this each frame). */
  crossing: number[] = [];
  private taken = new Map<number, number>();
  private nodeOf = new Map<number, number>();
  private spotBy = new Map<number, Spot>();
  private readonly tmp: Pose = { x: 0, y: 0, dx: 0, dy: 1, seg: 0 };

  constructor(private readonly town: { roads: RoadGraph; buildings: Building[] }) { this.index(); }

  private get roads(): RoadGraph { return this.town.roads; }
  private index(): void {
    this.nodeOf = new Map(this.roads.vertex.map((v, i) => [v, i]));
    this.spotBy = new Map(this.roads.spots.map((s) => [s.key, s]));
  }
  private box(v: number): Box {
    let b = this.boxes.get(v);
    if (!b) this.boxes.set(v, b = { occ: null, queue: [] });
    return b;
  }
  private leave(car: Car): void {
    for (const b of this.boxes.values()) { if (b.occ === car) b.occ = null; b.queue = b.queue.filter((c) => c !== car); }
  }
  private nearestFree(x: number, y: number, not = -1): Spot | null {
    let best: Spot | null = null, bd = NEAR_SPOT * NEAR_SPOT;
    for (const s of this.roads.spots) {
      const d = (s.x - x) ** 2 + (s.y - y) ** 2;
      if (d < bd && s.key !== not && !this.taken.has(s.key)) { bd = d; best = s; }
    }
    return best;
  }
  private doorOf(b: number): Building['door'] | undefined { return this.town.buildings.find((x) => x.id === b)?.door; }

  /** Put a new car (fading in) in the free bay nearest to (x, y), if one is near. */
  spawn(home: number, x: number, y: number): boolean {
    const s = this.nearestFree(x, y);
    if (!s) return false;
    this.cars.set(home, {
      id: home, kind: hash(home, 9) % 4 === 0 ? 1 : 0, body: hash(home, 3) % PALETTE.cars.length, state: 'parked', dead: false, relocate: false,
      spot: s.key, pending: null, x: s.x, y: s.y, dx: s.dx, dy: s.dy, seg: 0, sc: 0, fade: 0,
      route: { pts: [], cum: [] }, s: 0, v: 0, zones: [], stops: [], si: 0, vf: [], dirty: false,
    });
    this.taken.set(s.key, home);
    return true;
  }

  /** Reserve a bay near the target building and check there is a road route to it. Returns where the car is parked, or null (walk instead). */
  plan(home: number, target: number): [number, number] | null {
    const car = this.cars.get(home), door = this.doorOf(target), from = car && this.spotBy.get(car.spot);
    if (!car || car.state !== 'parked' || car.pending || !door || !from) return null;
    const dest = this.nearestFree(door.x, door.y, car.spot);
    if (!dest || !astar(this.roads, from.b, dest.a)) return null;
    car.pending = { dest: dest.key, target };
    this.taken.set(dest.key, home);
    return [from.x, from.y];
  }

  cancel(home: number): void {
    const car = this.cars.get(home);
    if (car?.state === 'parked' && car.pending) { this.taken.delete(car.pending.dest); car.pending = null; }
  }

  /** The driver is at the car: pull out and drive to the reserved bay. False if that is no longer possible. */
  depart(home: number): boolean {
    const car = this.cars.get(home), from = car && this.spotBy.get(car.spot), dest = car?.pending && this.spotBy.get(car.pending.dest);
    const nodes = from && dest ? astar(this.roads, from.b, dest.a) : null;
    if (!car || car.state !== 'parked' || !from || !dest || !nodes) { this.cancel(home); return false; }
    Object.assign(car, buildRoute(this.roads, { x: from.x, y: from.y, spot: from }, [from.a, from.b], nodes, dest));
    this.taken.delete(car.spot);
    Object.assign(car, { state: 'drive', s: 0, v: 0, si: 0, seg: 0, dirty: false, sc: 1 });
    return true;
  }

  /** The town changed: keep the household set, check parked and driving cars against the new graphs. */
  rebuild(drivers: Set<number>): void {
    this.index();
    for (const car of [...this.cars.values()]) if (!drivers.has(car.id)) { this.leave(car); this.cars.delete(car.id); }
    this.taken.clear();
    for (const car of this.cars.values()) {
      if (car.pending) this.taken.set(car.pending.dest, car.id);
      if (car.state === 'parked') {
        if (!this.spotBy.has(car.spot)) { this.startFade(car, true); continue; } // a house took the bay: fade and relocate
        this.taken.set(car.spot, car.id);
      } else if (car.state === 'drive') car.dirty = true;
    }
  }

  /** Time jumped: drivers are back at their stops, so cars on the road vanish and parked cars stay. */
  reset(): void {
    for (const car of [...this.cars.values()]) {
      this.leave(car);
      if (car.state !== 'parked') this.cars.delete(car.id);
      else car.pending = null;
    }
    this.taken.clear();
    for (const car of this.cars.values()) this.taken.set(car.spot, car.id);
  }

  private startFade(car: Car, relocate: boolean): void {
    this.leave(car);
    if (car.pending) this.taken.delete(car.pending.dest);
    Object.assign(car, { state: 'fade', fade: 0, relocate, dead: !relocate, pending: null });
  }

  private lose(car: Car): void { this.startFade(car, false); }

  /** The driver's car ahead: re-path from where it is, or lose it. Done between junctions, never inside one. */
  private replan(car: Car): void {
    const st = car.stops[car.si], r = this.roads;
    if (st?.go || car.zones.some((z) => car.s >= z.s0 && car.s < z.s1)) return;
    car.dirty = false;
    // Zone i is the fillet at node i; the last zone is the slow pull-in to the bay (index m = number of nodes).
    const m = car.zones.length - 1;
    let i = car.zones.findIndex((z) => car.s < z.s0);
    if (i < 0) i = m;
    let na: number | undefined = this.nodeOf.get(car.vf[i]!), nb = this.nodeOf.get(car.vf[i + 1]!);
    const pend = car.pending!;
    if (na === undefined || nb === undefined || !r.adj[na]!.some((e) => e.to === nb)) {
      // The road under the car is gone: carry on from the nearest road that is left, if any is close.
      na = undefined;
      nb = undefined;
      let bd = 2;
      r.x.forEach((x, n) => { const d = Math.hypot(x - car.x, r.y[n]! - car.y); if (d < bd) { bd = d; nb = n; } });
      if (nb === undefined) return this.lose(car);
    }
    let dest = this.spotBy.get(pend.dest);
    if (dest && this.taken.get(dest.key) !== car.id) dest = undefined;
    if (dest && i === m) return; // on the last lane to a bay that still exists
    if (!dest) {
      const door = this.doorOf(pend.target);
      dest = door ? this.nearestFree(door.x, door.y) ?? undefined : undefined;
      if (!dest) return this.lose(car);
      this.taken.set(dest.key, car.id);
      pend.dest = dest.key;
    }
    const nodes = astar(r, nb, dest.a);
    if (!nodes) return this.lose(car);
    this.leave(car);
    Object.assign(car, buildRoute(r, { x: car.x, y: car.y }, na === undefined ? null : [na, nb], nodes, dest), { s: 0, si: 0, seg: 0 });
  }

  private pedNear(boxVertex: number): boolean {
    const n = this.nodeOf.get(boxVertex);
    if (n === undefined) return false;
    for (let i = 0; i < this.crossing.length; i += 2) if (Math.hypot(this.crossing[i]! - this.roads.x[n]!, this.crossing[i + 1]! - this.roads.y[n]!) < 0.9) return true;
    return false;
  }

  private exitClear(car: Car, st: Stop): boolean {
    this.tmp.seg = 0;
    poseOn(car.route, Math.min(st.exit + 0.3, car.route.cum[car.route.cum.length - 1]!), this.tmp);
    for (const o of this.cars.values()) if (o !== car && o.state === 'drive' && Math.hypot(o.x - this.tmp.x, o.y - this.tmp.y) < 0.3) return false;
    return true;
  }

  /** Free distance to the nearest car (same lane) or crossing pedestrian ahead, minus the gap to keep. */
  private ahead(car: Car): number {
    let free = Infinity;
    for (const o of this.cars.values()) {
      if (o === car || o.state !== 'drive') continue;
      const rx = o.x - car.x, ry = o.y - car.y, f = rx * car.dx + ry * car.dy;
      if (f > 0 && f < LOOK && Math.abs(rx * car.dy - ry * car.dx) < 0.1) free = Math.min(free, f - FOLLOW);
    }
    for (let i = 0; i < this.crossing.length; i += 2) {
      const rx = this.crossing[i]! - car.x, ry = this.crossing[i + 1]! - car.y, f = rx * car.dx + ry * car.dy;
      if (f > 0 && f < LOOK && Math.abs(rx * car.dy - ry * car.dx) < 0.2) free = Math.min(free, f - 0.2);
    }
    return free;
  }

  private wait(car: Car, st: Stop, h: number): void {
    const box = this.box(st.box);
    if (!st.joined) { st.joined = true; box.queue.push(car); }
    st.wait += h;
    if (box.queue[0] !== car) return;
    const clear = st.wait >= STOP_TIME && (box.occ === null || box.occ === car) && this.exitClear(car, st) && !this.pedNear(st.box);
    if (clear || st.wait >= DEADLOCK) { st.go = true; box.queue.shift(); box.occ = car; }
  }

  private drive(car: Car, h: number): void {
    if (car.dirty) this.replan(car);
    if (car.state !== 'drive') return;
    let vt = CRUISE;
    for (const z of car.zones) if (car.s < z.s1) vt = Math.min(vt, Math.sqrt(z.v * z.v + 2 * BRAKE * Math.max(0, z.s0 - car.s)));
    let st = car.stops[car.si];
    while (st?.go && car.s >= st.exit) { const b = this.box(st.box); if (b.occ === car) b.occ = null; st = car.stops[++car.si]; }
    if (st && !st.go) {
      const d = st.line - car.s;
      vt = Math.min(vt, Math.sqrt(2 * BRAKE * Math.max(0, d)));
      if (d < 0.04 && car.v < 0.06) this.wait(car, st, h);
    }
    const free = this.ahead(car);
    if (free < Infinity) vt = Math.min(vt, Math.sqrt(2 * BRAKE * Math.max(0, free)));
    car.v = vt > car.v ? Math.min(vt, car.v + ACCEL * h) : Math.max(vt, car.v - BRAKE * h);
    car.s += car.v * h;
    if (car.s >= car.route.cum[car.route.cum.length - 1]! - 1e-6) {
      const spot = this.spotBy.get(car.pending!.dest)!;
      this.leave(car);
      Object.assign(car, { state: 'parked', spot: spot.key, pending: null, x: spot.x, y: spot.y, dx: spot.dx, dy: spot.dy, v: 0 });
    } else poseOn(car.route, car.s, car);
  }

  /** Advance by `dt` game seconds. */
  update(dt: number): void {
    const n = Math.max(1, Math.ceil(dt / STEP)), h = dt / n;
    for (let i = 0; i < n; i++) {
      for (const car of this.cars.values()) {
        if (car.state === 'drive') this.drive(car, h);
        else if (car.state === 'parked') car.sc = Math.min(1, car.sc + h / FADE);
        else if ((car.fade += h / FADE) >= 1) {
          const s = car.relocate ? this.nearestFree(car.x, car.y) : null;
          if (!s) { this.cars.delete(car.id); continue; }
          Object.assign(car, { state: 'parked', relocate: false, spot: s.key, x: s.x, y: s.y, dx: s.dx, dy: s.dy, sc: 0 });
          this.taken.set(s.key, car.id);
        } else car.sc = 1 - car.fade;
      }
    }
  }

  counts() {
    let driving = 0, parked = 0;
    for (const c of this.cars.values()) c.state === 'drive' ? driving++ : c.state === 'parked' && parked++;
    return { driving, parked };
  }
}
