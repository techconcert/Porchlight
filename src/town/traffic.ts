import { BUILDING_CAPACITY_CAP, CAR_L, CAR_ONE_IN, HOUSEHOLD, MAX_CARS, MIN_CARS } from '../config';
import { theme } from '../theme';
import { hash } from '../grid/rng';
import type { Building } from './buildings';
import { astar, levelOf } from './graph';
import { garageKey, INTERSECTION, type RoadGraph, type Spot } from './roads';
import type { Route } from './walkers';
import type { VehicleKind } from '../theme/kits';

/** Calm driving: world units per second at 1x, and units per second squared. */
const CRUISE = 1.8, TURN = 1.0, UTURN = 0.65, ACCEL = 1.4, BRAKE = 2.6;
/** Seconds stopped at the line, seconds before the earliest waiting car is let go regardless, fade time, sim step. */
const STOP_TIME = 0.7, DEADLOCK = 6, FADE = 0.4, STEP = 0.05;
/** Look-ahead for cars and pedestrians, centre-to-centre following distance, bay search radius. */
const LOOK = 1.6, FOLLOW = CAR_L + 0.35, NEAR_SPOT = 4; // (the longest vehicles are about 1.5 CAR_L)
/** A car is on the path when it is this close to it (the oncoming lane is LANE_W away); the path is looked along in steps of PROBE. */
const LANE_HIT = 0.2, PROBE = 0.15;
/** The worlds' vehicles are wider than CAR_W: a parked one stands this far in from its bay's middle, toward the kerb, so passing traffic clears it. */
const PARK_IN = 0.04;
const parkedAt = (s: Spot): { x: number; y: number } => (s.garage ? { x: s.x, y: s.y } : { x: s.x + s.nx * PARK_IN, y: s.y + s.ny * PARK_IN });
/** Distances in world units: stop line before a junction, junction fillet clip, straight run before / after a bay or garage, crossing and box clearances. */
const STOP_LINE = 0.9, CLIP = 0.5, PULL = 0.5, GARAGE_PULL = 0.8, EXIT_CLEAR = 0.5, BOX_RADIUS = 1.3;
/** A long vehicle's tail is still in the box at the exit point; the nose of one reaches this far ahead of its middle, plus a step. */
const TAIL_CLEAR = 0.35, NOSE = 0.55;

export interface Pose { x: number; y: number; z: number; dx: number; dy: number; seg: number }
/** An all-way stop: stop `line` and junction `exit` as distances along the route. */
export interface Stop { box: number; line: number; exit: number; wait: number; go: boolean; joined: boolean }
/** A stretch of route (a junction fillet) with a target speed. */
interface Zone { s0: number; s1: number; v: number }
export interface Car extends Pose {
  id: number; /** Index into `theme().mobility.vehicles`. */ kind: number; body: number;
  /** Home building id (its garage is this car's own parking spot). */
  home: number;
  state: 'parked' | 'drive' | 'fade';
  /** Fading out for good (the driver walks home). */
  dead: boolean;
  relocate: boolean;
  /** Bay key while parked. */
  spot: number;
  /** Trip: destination bay and building, from reservation until parked. */
  pending: { dest: number; target: number } | null;
  sc: number; fade: number;
  /** Pulling out of a garage: grows from the door over the first car length. */
  leaving: boolean;
  route: Route; s: number; v: number; zones: Zone[]; stops: Stop[]; si: number;
  /** Road vertices of the route: the lane being left, every node, the far end of the last lane. */
  vf: number[];
  dirty: boolean;
}
/** The occupancy of one junction box (R9-TS-14: `level` of the junction, always 0 today). */
interface Box { occ: Car | null; queue: Car[]; level: number }

/** The kind index of a car by hash: shares in percent are reduced by their gcd and the last kind takes the lowest slots (the Bay's 75 and 25 give a van when hash % 4 is 0, as in Release 8). */
export function pickKind(vehicles: readonly { share: number }[], h: number): number {
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a), g = vehicles.reduce((a, v) => gcd(a, v.share), 0) || 1;
  let slot = h % (vehicles.reduce((a, v) => a + v.share, 0) / g);
  for (let i = vehicles.length - 1; i > 0; i--) { slot -= vehicles[i]!.share / g; if (slot < 0) return i; }
  return 0;
}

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
  o.z = r.hs ? r.hs[i]! + (r.hs[i + 1]! - r.hs[i]!) * t : 0;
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
    const k = Math.max(0.4 * Math.hypot(x1 - x0, y1 - y0), 0.15);
    const c1x = x0 + d0x * k, c1y = y0 + d0y * k, c2x = x1 - d1x * k, c2y = y1 - d1y * k;
    for (let i = 1; i <= 6; i++) {
      const t = i / 6, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
      add(a * x0 + b * c1x + c * c2x + d * x1, a * y0 + b * c1y + c * c2y + d * y1);
    }
  };
  // Straight pieces: [x0, y0, x1, y1, node at the end or -1].
  const lerp = (L: readonly number[], f: number) => [L[0]! + (L[2]! - L[0]!) * f, L[1]! + (L[3]! - L[1]!) * f] as const;
  // lane0 null: the lane under the car is gone, drive straight to the first node.
  // Where along a lane (0..1) a spot sits, and how long the lane is.
  const along = (L: readonly number[], p: { x: number; y: number }) => { const dx = L[2]! - L[0]!, dy = L[3]! - L[1]!, l = Math.hypot(dx, dy); return [((p.x - L[0]!) * dx + (p.y - L[1]!) * dy) / (l * l), l] as const; };
  const L0 = lane0 ? laneOf(r, lane0[0], lane0[1]) : [first.x, first.y, r.x[nodes[0]!]!, r.y[nodes[0]!]!];
  let p0: readonly [number, number] = [first.x, first.y];
  if (first.spot) { const [f, l] = along(L0, first.spot); p0 = lerp(L0, Math.min(first.spot.garage ? 0.97 : 0.85, f + (first.spot.garage ? GARAGE_PULL : PULL) / l)); }
  const pieces: [number, number, number, number, number][] = [[p0[0], p0[1], L0[2]!, L0[3]!, nodes[0]!]];
  for (let i = 0; i + 1 < nodes.length; i++) { const L = laneOf(r, nodes[i]!, nodes[i + 1]!); pieces.push([L[0]!, L[1]!, L[2]!, L[3]!, nodes[i + 1]!]); }
  const LE = laneOf(r, end.a, end.b), [fe, le] = along(LE, end), q = lerp(LE, Math.max(0.1, fe - (end.garage ? GARAGE_PULL : PULL) / le));
  pieces.push([LE[0]!, LE[1]!, q[0], q[1], -1]);

  add(first.x, first.y);
  let prev: { bx: number; by: number; dx: number; dy: number; te: number; len: number; start: number; node: number } | null = null;
  for (const [x0, y0, x1, y1, node] of pieces) {
    const l = Math.hypot(x1 - x0, y1 - y0), dx = (x1 - x0) / l, dy = (y1 - y0) / l;
    const ts = prev ? Math.min(CLIP, l * 0.35) : 0, te = node >= 0 ? Math.min(CLIP, l * 0.35) : 0;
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
        const line = s0 + prev.te - Math.min(STOP_LINE, 0.6 * prev.len);
        stops.push({ box: r.vertex[prev.node]!, line: Math.max(line, prev.start), exit: len, wait: 0, go: false, joined: false });
      }
    }
    const start = len;
    add(bx, by);
    prev = { bx, by, dx, dy, te, len: l, start, node };
  }
  const park = len;
  if (end.garage) bez(prev!.bx, prev!.by, prev!.dx, prev!.dy, end.x, end.y, end.nx, end.ny);
  else bez(prev!.bx, prev!.by, prev!.dx, prev!.dy, end.x, end.y, end.dx, end.dy);
  zones.push({ s0: park, s1: len, v: 0.3 }); // slow into the bay
  const vf = [r.vertex[lane0 ? lane0[0] : nodes[0]!]!, ...nodes.map((n) => r.vertex[n]!), r.vertex[end.b]!];
  const hs = r.h ? Array.from({ length: pts.length / 2 }, (_, i) => r.h!(pts[i * 2]!, pts[i * 2 + 1]!)) : undefined;
  return { route: { pts, cum, hs } as Route, zones, stops, vf };
}

/**
 * Residents of a home form households of HOUSEHOLD people; one household in CAR_ONE_IN owns a car (by hash, so it is
 * stable), driven by its first resident that has a job. With fewer than MIN_CARS of those, other households with a job own one too. At most MAX_CARS. Returns the driver keys; a car's id is its driver's key.
 */
export function carDrivers(residents: Iterable<{ key: number; home: number; work: number }>): Set<number> {
  const first = new Map<number, number>();
  for (const r of residents) {
    const hh = r.home * BUILDING_CAPACITY_CAP + Math.floor((r.key % BUILDING_CAPACITY_CAP) / HOUSEHOLD) * HOUSEHOLD;
    if (r.work >= 0 && (first.get(hh) ?? Infinity) > r.key) first.set(hh, r.key);
  }
  const owns = ([hh]: [number, number]) => hash(hh, 31) % CAR_ONE_IN === 0;
  const all = [...first].sort((a, b) => Number(owns(b)) - Number(owns(a)) || a[1] - b[1]), n = Math.min(MAX_CARS, Math.max(MIN_CARS, all.filter(owns).length));
  return new Set(all.slice(0, n).map(([, key]) => key).sort((a, b) => a - b));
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
  private readonly tmp: Pose = { x: 0, y: 0, z: 0, dx: 0, dy: 1, seg: 0 };

  constructor(private readonly town: { roads: RoadGraph; buildings: Building[] }) { this.index(); }

  private vehicle(car: Car): VehicleKind { return theme().mobility.vehicles[car.kind]!; }
  /** Out of sight: indoors in a garage, or a vehicle that does not park, waiting at its bay. */
  private hidden(car: Car, spot = car.spot): boolean { return spot < 0 || !this.vehicle(car).parks; }
  private get roads(): RoadGraph { return this.town.roads; }
  private index(): void {
    this.nodeOf = new Map(this.roads.vertex.map((v, i) => [v, i]));
    this.spotBy = new Map(this.roads.spots.map((s) => [s.key, s]));
  }
  private box(v: number): Box {
    let b = this.boxes.get(v);
    if (!b) this.boxes.set(v, b = { occ: null, queue: [], level: levelOf(this.roads, this.nodeOf.get(v) ?? -1) });
    return b;
  }
  private leave(car: Car): void {
    for (const b of this.boxes.values()) { if (b.occ === car) b.occ = null; b.queue = b.queue.filter((c) => c !== car); }
  }
  private nearestFree(x: number, y: number, not = -1): Spot | null {
    let best: Spot | null = null, bd = NEAR_SPOT * NEAR_SPOT;
    for (const s of this.roads.spots) {
      const d = (s.x - x) ** 2 + (s.y - y) ** 2;
      if (d < bd && !s.garage && s.key !== not && !this.taken.has(s.key)) { bd = d; best = s; }
    }
    return best;
  }
  private doorOf(b: number): Building['door'] | undefined { return this.town.buildings.find((x) => x.id === b)?.door ?? undefined; }
  /** The spot to park at for a trip to building `target`: the car's own garage when going home, else the free bay nearest the door. */
  private destFor(car: Car, target: number, not = -1): Spot | null {
    const own = target === car.home ? this.spotBy.get(garageKey(car.home)) : undefined;
    if (own && own.key !== not && (this.taken.get(own.key) ?? car.id) === car.id) return own;
    const door = this.doorOf(target);
    return door ? this.nearestFree(door.x, door.y, not) : null;
  }
  /** Is the car parked in a garage right now (indoors, not drawn)? */
  inGarage(key: number): boolean { const c = this.cars.get(key); return !!c && c.state === 'parked' && c.spot < 0; }

  /** Put a new car (fading in) in its home's garage if it has one and it is free, else the free bay nearest to (x, y), if one is near. */
  spawn(key: number, home: number, x: number, y: number): boolean {
    const own = this.spotBy.get(garageKey(home)), s = own && !this.taken.has(own.key) ? own : this.nearestFree(x, y);
    if (!s) return false;
    // (every kind the world has comes out before any is doubled, then by share)
    const kinds = theme().mobility.vehicles, out = new Set([...this.cars.values()].map((c) => c.kind)), missing = kinds.findIndex((_, i) => !out.has(i));
    this.cars.set(key, {
      id: key, home, kind: missing >= 0 ? missing : pickKind(kinds, hash(key, 9)), body: hash(key, 3) % theme().palette.cars.length, state: 'parked', dead: false, relocate: false, leaving: false,
      spot: s.key, pending: null, ...parkedAt(s), z: 0, dx: s.dx, dy: s.dy, seg: 0, sc: 0, fade: 0,
      route: { pts: [], cum: [] }, s: 0, v: 0, zones: [], stops: [], si: 0, vf: [], dirty: false,
    });
    this.taken.set(s.key, key);
    return true;
  }

  /** Reserve a bay near the target building and check there is a road route to it. Returns where the car is parked, or null (walk instead). */
  plan(key: number, target: number): [number, number] | null {
    const car = this.cars.get(key), from = car && this.spotBy.get(car.spot);
    if (!car || car.state !== 'parked' || car.pending || !from) return null;
    const dest = this.destFor(car, target, car.spot);
    if (!dest || !astar(this.roads, from.b, dest.a)) return null;
    car.pending = { dest: dest.key, target };
    this.taken.set(dest.key, key);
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
    Object.assign(car, { state: 'drive', s: 0, v: 0, si: 0, seg: 0, dirty: false, sc: this.hidden(car, from.key) ? 0.001 : 1, leaving: this.hidden(car, from.key) });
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
    Object.assign(car, { state: 'fade', fade: this.hidden(car) ? 0.999 : 0, relocate, dead: !relocate, pending: null });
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
      let bd = 3;
      r.x.forEach((x, n) => { const d = Math.hypot(x - car.x, r.y[n]! - car.y); if (d < bd) { bd = d; nb = n; } });
      if (nb === undefined) return this.lose(car);
    }
    let dest: Spot | null | undefined = this.spotBy.get(pend.dest);
    if (dest && this.taken.get(dest.key) !== car.id) dest = undefined;
    if (dest && i === m) return; // on the last lane to a bay that still exists
    if (!dest) {
      dest = this.destFor(car, pend.target);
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
    for (let i = 0; i < this.crossing.length; i += 2) if (Math.hypot(this.crossing[i]! - this.roads.x[n]!, this.crossing[i + 1]! - this.roads.y[n]!) < BOX_RADIUS) return true;
    return false;
  }

  private exitClear(car: Car, st: Stop): boolean {
    this.tmp.seg = 0;
    poseOn(car.route, Math.min(st.exit + EXIT_CLEAR, car.route.cum[car.route.cum.length - 1]!), this.tmp);
    for (const o of this.cars.values()) if (o !== car && o.state === 'drive' && Math.hypot(o.x - this.tmp.x, o.y - this.tmp.y) < EXIT_CLEAR) return false;
    return true;
  }

  /** How far along its own route car `a` has `b` in front of it, going its way (Infinity: not on its path). Followed along the route, so a queue holds round bends too. */
  private gap(a: Car, b: Car): number {
    if (Math.hypot(b.x - a.x, b.y - a.y) > LOOK + LANE_HIT || Math.abs(b.z - a.z) > 0.3) return Infinity;
    const end = a.route.cum[a.route.cum.length - 1]!;
    this.tmp.seg = a.seg;
    for (let d = PROBE; d <= LOOK && a.s + d <= end + PROBE; d += PROBE) {
      poseOn(a.route, Math.min(end, a.s + d), this.tmp);
      if (Math.hypot(b.x - this.tmp.x, b.y - this.tmp.y) < LANE_HIT && b.dx * this.tmp.dx + b.dy * this.tmp.dy > 0.3) return d + (b.x - this.tmp.x) * this.tmp.dx + (b.y - this.tmp.y) * this.tmp.dy;
    }
    return Infinity;
  }

  /** Free distance to the nearest car (same way, on the path) or crossing pedestrian ahead, minus the gap to keep. */
  private ahead(car: Car): number {
    let free = Infinity;
    for (const o of this.cars.values()) {
      if (o === car || o.state !== 'drive' || o.s === 0) continue;
      const f = this.gap(car, o);
      if (f === Infinity) continue;
      // Side by side (a merge), each may see the other: exactly one of the two gives way, or neither ever moves.
      const back = this.gap(o, car);
      if (back !== Infinity && (f < back || (f === back && car.id < o.id))) continue;
      free = Math.min(free, f - FOLLOW);
    }
    for (let i = 0; i < this.crossing.length; i += 2) {
      const rx = this.crossing[i]! - car.x, ry = this.crossing[i + 1]! - car.y, f = rx * car.dx + ry * car.dy;
      if (f > 0 && f < LOOK && Math.abs(rx * car.dy - ry * car.dx) < 0.3) free = Math.min(free, f - NOSE);
    }
    return free;
  }

  /** Is another car on the lane where this one is about to pull out? */
  private mergeBusy(car: Car): boolean {
    this.tmp.seg = 0;
    poseOn(car.route, Math.min(PULL, car.route.cum[car.route.cum.length - 1]!), this.tmp);
    for (const o of this.cars.values()) if (o !== car && o.state === 'drive' && o.s > 0 && Math.hypot(o.x - this.tmp.x, o.y - this.tmp.y) < FOLLOW) return true;
    return false;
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
    if (car.state !== 'drive' || (car.s === 0 && this.mergeBusy(car))) return; // (wait at the bay until the lane is free)
    const k = this.vehicle(car).speed;
    let vt = CRUISE * k;
    for (const z of car.zones) if (car.s < z.s1) vt = Math.min(vt, Math.sqrt((z.v * k) ** 2 + 2 * BRAKE * Math.max(0, z.s0 - car.s)));
    let st = car.stops[car.si];
    while (st?.go && car.s >= st.exit + TAIL_CLEAR) { const b = this.box(st.box); if (b.occ === car) b.occ = null; st = car.stops[++car.si]; }
    if (st && !st.go) {
      const d = st.line - car.s;
      vt = Math.min(vt, Math.sqrt(2 * BRAKE * Math.max(0, d)));
      if (d < 0.06 && car.v < 0.08) this.wait(car, st, h);
    }
    const free = this.ahead(car);
    if (free < Infinity) vt = Math.min(vt, Math.sqrt(2 * BRAKE * Math.max(0, free)));
    car.v = vt > car.v ? Math.min(vt, car.v + ACCEL * h) : Math.max(vt, car.v - BRAKE * h);
    car.s += car.v * h;
    if (car.s >= car.route.cum[car.route.cum.length - 1]! - 1e-6) {
      const spot = this.spotBy.get(car.pending!.dest);
      // (the bay went while the car was pulling into it, too late to re-route: fade and take the nearest free one)
      if (!spot) return this.startFade(car, true);
      this.leave(car);
      Object.assign(car, { state: 'parked', spot: spot.key, pending: null, ...parkedAt(spot), dx: spot.dx, dy: spot.dy, v: 0, leaving: false, sc: this.hidden(car, spot.key) ? 0 : 1 });
    } else {
      poseOn(car.route, car.s, car);
      // Garages: fade by shrinking into the door on the way in, and growing out of it on the way out.
      const into = this.hidden(car, car.pending!.dest) ? (car.route.cum[car.route.cum.length - 1]! - car.s) / CAR_L : 1;
      if (car.leaving && car.s > CAR_L) car.leaving = false;
      car.sc = Math.max(0.001, Math.min(1, into, car.leaving ? car.s / CAR_L : 1));
    }
  }

  /** Advance by `dt` game seconds. */
  update(dt: number): void {
    const n = Math.max(1, Math.ceil(dt / STEP)), h = dt / n;
    for (let i = 0; i < n; i++) {
      for (const car of this.cars.values()) {
        if (car.state === 'drive') this.drive(car, h);
        else if (car.state === 'parked') car.sc = this.hidden(car) ? 0 : Math.min(1, car.sc + h / FADE);
        else if ((car.fade += h / FADE) >= 1) {
          const s = car.relocate ? this.nearestFree(car.x, car.y) : null;
          if (!s) { this.cars.delete(car.id); continue; }
          Object.assign(car, { state: 'parked', relocate: false, spot: s.key, ...parkedAt(s), dx: s.dx, dy: s.dy, sc: 0 });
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
