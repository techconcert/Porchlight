import { LAND, type Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { hash } from '../grid/rng';
import type { Planted } from './props';

/** A square holds 2 to PLAZA_MAX vertices, and at least PLAZA_ROADS of what touches it is road (the rest buildings). */
export const PLAZA_MIN = 2, PLAZA_MAX = 12, PLAZA_ROADS = 0.6;

/** The vertices sharing a quad with v (edge neighbours and diagonals): a square is closed only if its road ring has no gap at a corner either. */
const cache = new WeakMap<Grid, number[][]>(); // (the grid never changes: worked out once per vertex, not on every edit)
const around = (grid: Grid, v: number) => {
  let all = cache.get(grid);
  if (!all) cache.set(grid, (all = []));
  return (all[v] ??= [...new Set(grid.vertexQuads[v]!.flatMap((q) => [0, 1, 2, 3].map((k) => grid.quads[q * 4 + k]!)))].filter((u) => u !== v));
};

/**
 * Squares (#71): empty meadow enclosed by roads (and buildings), on one terrain level with its ring. Largest first (then lowest vertex), each a sorted vertex list.
 * Pure function of the town. Everything inside the dual cells of a square's vertices is grass: the sidewalk strip of the ring lies on the road side of the edge midpoint.
 */
export function findPlazas(grid: Grid, occ: Occupancy): number[][] {
  const seen = new Uint8Array(grid.vertexCount), out: number[][] = [];
  const empty = (v: number) => !grid.boundary[v] && grid.terrain[v] === LAND && occ.ground(v) === 0 && occ.floors(v) === 0;
  for (let s = 0; s < grid.vertexCount; s++) {
    if (seen[s] || !empty(s)) continue;
    const region = [s], ring = new Set<number>();
    seen[s] = 1;
    let closed = true;
    for (let i = 0; i < region.length; i++) {
      const v = region[i]!;
      for (const n of around(grid, v)) {
        if (occ.level(n) !== occ.level(v)) closed = false;
        if (empty(n)) { if (!seen[n]) { seen[n] = 1; region.push(n); } } else ring.add(n);
      }
    }
    if (!closed || region.length < PLAZA_MIN || region.length > PLAZA_MAX) continue;
    let roads = 0;
    for (const n of ring) {
      if (grid.terrain[n] === LAND && occ.isLandRoad(n)) roads++;
      else if (grid.terrain[n] !== LAND || occ.floors(n) === 0) closed = false; // water, river, pier or rim
    }
    if (closed && roads >= PLAZA_ROADS * ring.size) out.push(region.sort((a, b) => a - b));
  }
  return out.sort((a, b) => b.length - a.length || a[0]! - b[0]!);
}

/** Flagstones per side of a quarter cell, and the segments of a rounded corner. */
const FLAGS = 3, ARC = 8;
/** A flagstone (or a slice of a rounded corner): its outline (grid x, y, ...) and a hash for its tone. */
export interface Flag { pts: number[]; h: number }

/**
 * Paving of a square: the dual cells of its vertices, cut into flagstones. Where only one corner of a quad belongs to the square (an outer corner of the paving)
 * the cell is rounded off: a curve from edge midpoint to edge midpoint in place of the sharp point at the quad centre.
 */
export function pavePlaza(grid: Grid, region: number[]): Flag[] {
  const P = grid.positions, inside = new Set(region), out: Flag[] = [];
  const mid = (a: number[], b: number[], t = 0.5) => [a[0]! + (b[0]! - a[0]!) * t, a[1]! + (b[1]! - a[1]!) * t];
  for (const v of region) {
    for (const q of grid.vertexQuads[v]!) {
      const ids = [0, 1, 2, 3].map((k) => grid.quads[q * 4 + k]!), i = ids.indexOf(v);
      const V = [P[v * 2]!, P[v * 2 + 1]!], c = [ids.reduce((a, u) => a + P[u * 2]!, 0) / 4, ids.reduce((a, u) => a + P[u * 2 + 1]!, 0) / 4];
      const n = ids[(i + 1) % 4]!, p = ids[(i + 3) % 4]!, N = mid(V, [P[n * 2]!, P[n * 2 + 1]!]), M = mid(V, [P[p * 2]!, P[p * 2 + 1]!]);
      if (ids.filter((u) => inside.has(u)).length === 1) {
        const curve = (t: number) => mid(mid(N, c, t), mid(c, M, t), t);
        for (let k = 0; k < ARC; k++) out.push({ pts: [...V, ...curve(k / ARC), ...curve((k + 1) / ARC)], h: hash(q, v) });
        continue;
      }
      const at = (a: number, b: number) => mid(mid(V, N, a), mid(M, c, a), b);
      for (let a = 0; a < FLAGS; a++) for (let b = 0; b < FLAGS; b++) out.push({ pts: [...at(a / FLAGS, b / FLAGS), ...at((a + 1) / FLAGS, b / FLAGS), ...at((a + 1) / FLAGS, (b + 1) / FLAGS), ...at(a / FLAGS, (b + 1) / FLAGS)], h: hash(q * 16 + a * 4 + b, v) });
    }
  }
  return out;
}

/** Most stalls on one square, and how far from its vertex a stall's centre stands (back, away from the middle). */
export const STALL_MAX = 8, STALL_BACK = 0.14;
/** (dx, dy): unit direction the stall faces (its customers). */
export interface Stall { v: number; x: number; y: number; dx: number; dy: number; variant: number; z?: number }
/** A place to stand: (dx, dy) the way they face, v the square's vertex, `stay` true for a stallholder (never moves). */
export interface GuestSpot { x: number; y: number; z: number; dx: number; dy: number; v: number; stay?: boolean; /** A sidewalk graph node it stands on (festivals), for the way there. */ node?: number }

/** Stalls and standing places of a square's market. Stalls face the middle of the square; vertices with a planted tree are left to the tree. */
export function marketPlan(grid: Grid, nbrs: number[][], region: number[], planted: Planted, variants: number): { stalls: Stall[]; spots: GuestSpot[] } {
  const P = grid.positions, free = region.filter((v) => !planted.has(v));
  const cx = region.reduce((a, v) => a + P[v * 2]!, 0) / region.length, cy = region.reduce((a, v) => a + P[v * 2 + 1]!, 0) / region.length;
  const chosen = [...free].sort((a, b) => hash(a, 131) - hash(b, 131)).slice(0, STALL_MAX).sort((a, b) => a - b);
  const stalls: Stall[] = [], spots: GuestSpot[] = [];
  chosen.forEach((v, i) => {
    let dx = cx - P[v * 2]!, dy = cy - P[v * 2 + 1]!, l = Math.hypot(dx, dy);
    if (l < 0.2) { const n = nbrs[v]![hash(v, 133) % nbrs[v]!.length]!; dx = P[n * 2]! - P[v * 2]!; dy = P[n * 2 + 1]! - P[v * 2 + 1]!; l = Math.hypot(dx, dy); }
    dx /= l; dy /= l;
    const x = P[v * 2]! - dx * STALL_BACK, y = P[v * 2 + 1]! - dy * STALL_BACK;
    stalls.push({ v, x, y, dx, dy, variant: (hash(region[0]!, 135) + i) % variants });
    // (side, ahead) of the stall centre: the stallholder behind the counter, shoppers in front.
    const at = (side: number, ahead: number, face: number, stay?: boolean) => spots.push({ x: x + dy * side + dx * ahead, y: y - dx * side + dy * ahead, z: 0, dx: dx * face, dy: dy * face, v, stay });
    at(0.03, -0.17, 1, true);
    at(-0.14, 0.31, -1);
    at(0.15, 0.34, -1);
    at(0.02, 0.5, -1);
  });
  return { stalls, spots };
}
