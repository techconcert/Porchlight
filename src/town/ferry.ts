// The ferry's route (R7 #82, docs/engine-notes.md): from a pier standing in water to an islet, never over land or anything built. Pure data: no Three.js.
// Points are world (x, z); the grid is (x, -z).
import { locateVertex, type Grid } from '../grid/grid';
import { SEA, type Occupancy } from '../grid/occupancy';
import { coastR, type Islet, type Plan } from '../render/opensea';
import { FERRY_LENGTH } from '../theme/ferry';

/** Seconds for one crossing and the wait at each end. */
export const CROSS_TIME = 70, DOCK_TIME = 14;
/** The berth's middle is this far from the pier vertex; the jetty runs between these shares of the islet's coast radius. */
const BERTH = 1.4 + FERRY_LENGTH / 2, JETTY_FROM = 0.9, JETTY_TO = 1.14;
/** Samples must be at least this far out from the land (beyond the first stretch off the pier). */
const OFFSHORE = 1.2, STEP = 0.6, HEADINGS = 16;
/** Nothing built within this of the centre line (the hull's half width and a stilt house's overhang); beyond NEAR_SHORE nothing can be built at all. */
const BEAM = 1.2, NEAR_SHORE = 8;

export interface Jetty { x: number; z: number; ex: number; ez: number; angle: number }
export interface Route {
  pier: number; islet: number; jetty: Jetty;
  /** Sampled path from the berth at the pier to the berth at the jetty, and the length up to each point. */
  pts: [number, number][]; cum: number[];
}

/** The jetty of an islet: on the side that faces the island, from the beach out over the water. */
export function jettyOf(i: Islet): Jetty {
  const angle = Math.atan2(-i.z, -i.x), at = (rho: number): [number, number] => [i.x + Math.cos(angle) * rho * coastR(i, angle), i.z + Math.sin(angle) * rho * coastR(i, angle)];
  const [x, z] = at(JETTY_FROM), [ex, ez] = at(JETTY_TO);
  return { x, z, ex, ez, angle };
}

/** Is anything standing over this point (its own pier excepted)? */
function builtAt(grid: Grid, occ: Occupancy, x: number, z: number, pier: number): boolean {
  const v = locateVertex(grid, x, -z);
  return v >= 0 && v !== pier && (occ.floors(v) > 0 || (occ.ground(v) !== SEA && occ.ground(v) !== 0));
}

/** Water the ferry may cross: offshore of the island, nothing built within its beam, clear of the islets other than its own. */
function clearAt(grid: Grid, occ: Occupancy, plan: Plan, x: number, z: number, pier: number, target: number, offshore: number): boolean {
  const d = grid.seabed.dist(x, -z);
  if (d < offshore || builtAt(grid, occ, x, z, pier)) return false;
  if (d < NEAR_SHORE) for (let k = 0; k < 8; k++) if (builtAt(grid, occ, x + Math.cos((k * Math.PI) / 4) * BEAM, z + Math.sin((k * Math.PI) / 4) * BEAM, pier)) return false;
  return plan.islets.every((o, k) => k === target || Math.hypot(x - o.x, z - o.z) > o.cap);
}

/** Round the corners of a polyline (Chaikin), then sample it every STEP. */
function smooth(corners: [number, number][]): [number, number][] {
  let p = corners;
  for (let pass = 0; pass < 3; pass++) {
    const q: [number, number][] = [p[0]!];
    for (let i = 0; i + 1 < p.length; i++) {
      const [ax, az] = p[i]!, [bx, bz] = p[i + 1]!;
      q.push([ax * 0.75 + bx * 0.25, az * 0.75 + bz * 0.25], [ax * 0.25 + bx * 0.75, az * 0.25 + bz * 0.75]);
    }
    q.push(p[p.length - 1]!);
    p = q;
  }
  const out: [number, number][] = [p[0]!];
  for (let i = 0; i + 1 < p.length; i++) {
    const [ax, az] = p[i]!, [bx, bz] = p[i + 1]!, n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / STEP));
    for (let k = 1; k <= n; k++) out.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
  }
  return out;
}

/** Is every sample of a route's path clear? The first stretch off the pier only has to be in water. */
export function routeClear(grid: Grid, occ: Occupancy, plan: Plan, r: Route): boolean {
  if (!occ.hasPier(r.pier)) return false;
  const last = r.cum[r.cum.length - 1]!, [x0, z0] = r.pts[0]!, head = ferryAt(r, 0);
  // The half of the hull that lies behind the first point, at the pier.
  for (let back = STEP; back <= FERRY_LENGTH / 2; back += STEP) if (!clearAt(grid, occ, plan, x0 - head.dx * back, z0 - head.dz * back, r.pier, r.islet, 0.3)) return false;
  return r.pts.every(([x, z], i) => clearAt(grid, occ, plan, x, z, r.pier, r.islet, r.cum[i]! < 6 || r.cum[i]! > last - 6 ? 0.5 : OFFSHORE));
}

function build(pier: number, islet: number, jetty: Jetty, corners: [number, number][]): Route {
  const pts = smooth(corners), cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  return { pier, islet, jetty, pts, cum };
}

/** The shortest clear route from a pier to an islet, or null. */
export function planFerry(grid: Grid, occ: Occupancy, plan: Plan): Route | null {
  const P = grid.positions;
  let reach = 0;
  for (let v = 0; v < grid.vertexCount; v++) if (occ.hasPier(v) || occ.buildable(v)) reach = Math.max(reach, Math.hypot(P[v * 2]!, P[v * 2 + 1]!));
  const ring = reach + 12, found: { length: number; make: () => Route }[] = [];
  for (let v = 0; v < grid.vertexCount; v++) {
    if (!occ.hasPier(v) || !occ.wet(v)) continue;
    const px = P[v * 2]!, pz = -P[v * 2 + 1]!;
    plan.islets.forEach((isl, k) => {
      if (isl.rock) return; // (the lighthouse rock has no landing)
      const jetty = jettyOf(isl), ux = Math.cos(jetty.angle), uz = Math.sin(jetty.angle);
      const dock: [number, number] = [jetty.ex + ux * (FERRY_LENGTH / 2 + 0.2), jetty.ez + uz * (FERRY_LENGTH / 2 + 0.2)], approach: [number, number] = [dock[0] + ux * 10, dock[1] + uz * 10];
      for (let h = 0; h < HEADINGS; h++) {
        const a = (h / HEADINGS) * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a);
        const berth: [number, number] = [px + dx * BERTH, pz + dz * BERTH], out: [number, number] = [px + dx * 9, pz + dz * 9];
        const straight: [number, number][] = [berth, out, approach, dock];
        // Round the island: out to a ring beyond the coast, along it the short way to the islet's bearing.
        const a0 = Math.atan2(out[1], out[0]), a1 = Math.atan2(isl.z, isl.x), turn = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)), n = Math.max(1, Math.ceil(Math.abs(turn) / 0.35));
        const around: [number, number][] = [berth, out, ...Array.from({ length: n + 1 }, (_, i): [number, number] => [Math.cos(a0 + (turn * i) / n) * ring, Math.sin(a0 + (turn * i) / n) * ring]), approach, dock];
        for (const corners of [straight, around]) {
          const length = corners.reduce((s, c, i) => (i ? s + Math.hypot(c[0] - corners[i - 1]![0], c[1] - corners[i - 1]![1]) : 0), 0);
          found.push({ length, make: () => build(v, k, jetty, corners) });
        }
      }
    });
  }
  found.sort((a, b) => a.length - b.length);
  for (const f of found) { const r = f.make(); if (routeClear(grid, occ, plan, r)) return r; }
  return null;
}

/** Position and heading (unit, pier toward islet: the boat is double-ended and never turns round) at distance s along the route. */
export function ferryAt(r: Route, s: number): { x: number; z: number; dx: number; dz: number } {
  const L = r.cum[r.cum.length - 1]!, d = Math.min(L, Math.max(0, s));
  let lo = 0, hi = r.cum.length - 1;
  while (lo + 1 < hi) { const m = (lo + hi) >> 1; if (r.cum[m]! <= d) lo = m; else hi = m; }
  const t = (d - r.cum[lo]!) / (r.cum[hi]! - r.cum[lo]! || 1), [ax, az] = r.pts[lo]!, [bx, bz] = r.pts[hi]!;
  // Heading over a short stretch, so bends turn the boat smoothly.
  const p = (q: number): [number, number] => { const c = Math.min(L, Math.max(0, q)); let i = lo; while (i > 0 && r.cum[i]! > c) i--; while (i + 2 < r.cum.length && r.cum[i + 1]! < c) i++; const u = (c - r.cum[i]!) / (r.cum[i + 1]! - r.cum[i]! || 1); return [r.pts[i]![0] + (r.pts[i + 1]![0] - r.pts[i]![0]) * u, r.pts[i]![1] + (r.pts[i + 1]![1] - r.pts[i]![1]) * u]; };
  const from = Math.min(d, L - 3), [hx0, hz0] = p(from - 1.5), [hx1, hz1] = p(from + 1.5), l = Math.hypot(hx1 - hx0, hz1 - hz0) || 1;
  return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, dx: (hx1 - hx0) / l, dz: (hz1 - hz0) / l };
}

/** The timetable: distance along the route and the way it is going (0 while it waits) at `t` seconds, easing in and out of each berth. */
export function timetable(t: number, length: number): { s: number; way: -1 | 0 | 1 } {
  const half = DOCK_TIME + CROSS_TIME, u = ((t % (2 * half)) + 2 * half) % (2 * half), back = u >= half, v = back ? u - half : u;
  if (v < DOCK_TIME) return { s: back ? length : 0, way: 0 };
  const f = (v - DOCK_TIME) / CROSS_TIME, e = f * f * (3 - 2 * f);
  return { s: (back ? 1 - e : e) * length, way: back ? -1 : 1 };
}
