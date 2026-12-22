// Sky bridges (#203): a sagging rope bridge between the edges of two floating islands, walkable. This file holds the rules (where one may be tied), the shape (shared by the renderer and the walk graph)
// and the automatic ones the generator ties. Pure data.
import { WATERLINE } from '../grid/seabed';
import type { Grid } from '../grid/grid';
import { vertexNeighbors } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';

export const BRIDGE_MIN = 2, BRIDGE_MAX = 21, BRIDGE_W = 0.46;
/** Steepest allowed mean slope of a span (rise over run). */
const SLOPE = 0.34;

/** Island of each land vertex (vertices that share a quad are one island: their ground runs together), -1 elsewhere. */
export function islandsOf(grid: Grid): Int32Array {
  const V = grid.vertexCount, id = new Int32Array(V).fill(-1);
  let n = 0;
  for (let s = 0; s < V; s++) {
    if (id[s]! >= 0 || grid.terrain[s] !== 0) continue;
    const stack = [s];
    id[s] = n;
    while (stack.length) {
      const v = stack.pop()!;
      for (const q of grid.vertexQuads[v]!) for (let k = 0; k < 4; k++) { const u = grid.quads[q * 4 + k]!; if (id[u]! < 0 && grid.terrain[u] === 0) { id[u] = n; stack.push(u); } }
    }
    n++;
  }
  return id;
}

const at = (g: Grid, v: number): [number, number] => [g.positions[v * 2]!, g.positions[v * 2 + 1]!];
const edgeAt = (g: Grid, x: number, y: number): number => g.seabed.dist(x, y) - WATERLINE;

/** The part of the segment a-b that hangs over the clouds, as fractions [t0, t1], or null when it is not one clean gap (land, then cloud, then land). */
export function gapOf(grid: Grid, a: number, b: number): [number, number] | null {
  const [ax, ay] = at(grid, a), [bx, by] = at(grid, b), len = Math.hypot(bx - ax, by - ay), n = Math.ceil(len / 0.2);
  let t0 = -1, t1 = -1, state = 0;
  for (let i = 0; i <= n; i++) {
    const t = i / n, out = edgeAt(grid, ax + (bx - ax) * t, ay + (by - ay) * t) > 0;
    if (out && state === 0) { state = 1; t0 = t; } else if (!out && state === 1) { state = 2; t1 = t; } else if (out && state === 2) return null;
  }
  return state === 2 && (t1 - t0) * len >= 0.8 ? [t0, t1] : null;
}

export interface BridgeShape {
  /** Points from landing a to landing b in grid space with their heights (absolute); `deck` marks those hung over the gap (between the two posts). */
  pts: { x: number; y: number; h: number; deck: boolean }[];
  /** The two post points (the lips). */
  lips: [{ x: number; y: number; h: number }, { x: number; y: number; h: number }];
}

/** The line a person walks: flat over the land to the lip, then a sagging deck to the far lip, then flat again. */
export function bridgeShape(grid: Grid, occ: Occupancy, a: number, b: number): BridgeShape {
  const [ax, ay] = at(grid, a), [bx, by] = at(grid, b), len = Math.hypot(bx - ax, by - ay), gap = gapOf(grid, a, b) ?? [0.15, 0.85];
  const ha = occ.groundY(a), hb = occ.groundY(b), t0 = Math.max(0, gap[0] - 0.25 / len), t1 = Math.min(1, gap[1] + 0.25 / len);
  const sag = Math.min(1.1, 0.075 * (t1 - t0) * len);
  const P = (t: number, h: number) => ({ x: ax + (bx - ax) * t, y: ay + (by - ay) * t, h });
  const deckH = (u: number) => ha + 0.05 + (hb - ha) * u - sag * 4 * u * (1 - u);
  const pts: BridgeShape['pts'] = [{ ...P(0, ha), deck: false }];
  const n = Math.max(6, Math.ceil(((t1 - t0) * len) / 0.4));
  for (let i = 0; i <= n; i++) pts.push({ ...P(t0 + ((t1 - t0) * i) / n, deckH(i / n)), deck: true });
  pts.push({ ...P(1, hb), deck: false });
  return { pts, lips: [P(t0, ha), P(t1, hb)] };
}

/** May a bridge end at v: open land (or a walk) of an island. */
export function landingOk(grid: Grid, occ: Occupancy, v: number): boolean {
  return occ.buildable(v) && grid.terrain[v] === 0 && occ.floors(v) === 0 && !occ.hasRiver(v) && !occ.hasPier(v);
}

const cross = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number, dx: number, dy: number): boolean => {
  const o = (px: number, py: number, qx: number, qy: number, rx: number, ry: number) => Math.sign((qx - px) * (ry - py) - (qy - py) * (rx - px));
  return o(ax, ay, bx, by, cx, cy) * o(ax, ay, bx, by, dx, dy) < 0 && o(cx, cy, dx, dy, ax, ay) * o(cx, cy, dx, dy, bx, by) < 0;
};
const segDist = (px: number, py: number, ax: number, ay: number, bx: number, by: number): number => {
  const dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - ax - dx * t, py - ay - dy * t);
};

/** May a and b be joined by a bridge? Different islands, a clean span of a sensible length and slope, no house under its ends, not across another bridge. */
export function canBridge(grid: Grid, occ: Occupancy, isle: Int32Array, a: number, b: number): boolean {
  if (a === b || !landingOk(grid, occ, a) || !landingOk(grid, occ, b) || isle[a] === isle[b]) return false;
  const [ax, ay] = at(grid, a), [bx, by] = at(grid, b), len = Math.hypot(bx - ax, by - ay);
  if (len < BRIDGE_MIN || len > BRIDGE_MAX || Math.abs(occ.groundY(a) - occ.groundY(b)) > SLOPE * len) return false;
  if (!gapOf(grid, a, b)) return false;
  for (const br of occ.bridges) {
    if ((br.a === a && br.b === b) || (br.a === b && br.b === a)) return false;
    const [cx, cy] = at(grid, br.a), [dx, dy] = at(grid, br.b);
    if (cross(ax, ay, bx, by, cx, cy, dx, dy)) return false;
  }
  for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) > 0) { const [x, y] = at(grid, v); if (segDist(x, y, ax, ay, bx, by) < 0.9) return false; }
  return true;
}

/** Lay a walk from a landing to the nearest walk of its island (at most `max` steps over open ground), so the bridge leads somewhere. */
function joinWalk(occ: Occupancy, nbrs: number[][], from: number, max = 7): void {
  if (nbrs[from]!.some((n) => occ.isLandRoad(n))) return;
  const prev = new Map<number, number>([[from, -1]]), queue = [from], depth = new Map([[from, 0]]);
  for (let i = 0; i < queue.length; i++) {
    const v = queue[i]!;
    if (v !== from && occ.isLandRoad(v)) { for (let u = prev.get(v)!; u !== from && u >= 0; u = prev.get(u)!) occ.addRoad(u); return; }
    if (depth.get(v)! >= max) continue;
    for (const n of nbrs[v]!) if (!prev.has(n) && (occ.isLandRoad(n) || (occ.buildable(n) && occ.floors(n) === 0 && !occ.hasRiver(n)))) { prev.set(n, v); depth.set(n, depth.get(v)! + 1); queue.push(n); }
  }
}

/** Tie a bridge (check `canBridge` first): lays a walk at both ends and to the island's walks. */
export function tieBridge(occ: Occupancy, nbrs: number[][], a: number, b: number): boolean {
  for (const v of [a, b]) if (!occ.hasRoad(v) && !occ.addRoad(v)) return false;
  occ.addBridge(a, b);
  joinWalk(occ, nbrs, a);
  joinWalk(occ, nbrs, b);
  return true;
}

/** The land vertices a bridge may start from, per island: those near the cloud. */
function rim(grid: Grid, occ: Occupancy, isle: Int32Array): Map<number, number[]> {
  const out = new Map<number, number[]>();
  for (let v = 0; v < grid.vertexCount; v++) {
    if (isle[v]! < 0 || !landingOk(grid, occ, v)) continue;
    const [x, y] = at(grid, v);
    if (edgeAt(grid, x, y) < -2.6) continue;
    (out.get(isle[v]!) ?? out.set(isle[v]!, []).get(isle[v]!)!).push(v);
  }
  return out;
}

/** Tie the islands together: shortest spans first, one per new island (a spanning tree). Islands already joined by a bridge count as joined. */
export function autoBridges(grid: Grid, occ: Occupancy): number {
  const isle = islandsOf(grid), ends = rim(grid, occ, isle), nbrs = vertexNeighbors(grid), parent = new Map<number, number>();
  const find = (i: number): number => { let p = parent.get(i) ?? i; while (p !== (parent.get(p) ?? p)) p = parent.get(p) ?? p; return p; };
  for (const br of occ.bridges) parent.set(find(isle[br.a]!), find(isle[br.b]!));
  const pairs: [number, number, number][] = [], keys = [...ends.keys()];
  for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) for (const a of ends.get(keys[i]!)!) for (const b of ends.get(keys[j]!)!) {
    const d = Math.hypot(grid.positions[a * 2]! - grid.positions[b * 2]!, grid.positions[a * 2 + 1]! - grid.positions[b * 2 + 1]!);
    if (d <= BRIDGE_MAX) pairs.push([d, a, b]);
  }
  pairs.sort((p, q) => p[0] - q[0] || p[1] - q[1] || p[2] - q[2]);
  let made = 0;
  for (const [, a, b] of pairs) {
    const x = find(isle[a]!), y = find(isle[b]!);
    if (x === y || !canBridge(grid, occ, isle, a, b) || !tieBridge(occ, nbrs, a, b)) continue;
    parent.set(x, y);
    made++;
  }
  return made;
}

/** The landing a click at v means: v itself, else the nearest open land of the same island (within `reach`) that faces the cloud. */
export function snapLanding(grid: Grid, occ: Occupancy, isle: Int32Array, v: number, toward?: number): number {
  if (isle[v]! < 0) return -1;
  const [x, y] = at(grid, v);
  let best = -1, bd = Infinity;
  for (let u = 0; u < grid.vertexCount; u++) {
    if (isle[u] !== isle[v] || !landingOk(grid, occ, u)) continue;
    const [px, py] = at(grid, u), d = Math.hypot(px - x, py - y);
    if (d > 4 || (toward !== undefined && !canBridge(grid, occ, isle, toward, u))) continue;
    if (d < bd) { bd = d; best = u; }
  }
  return best;
}
