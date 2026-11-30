import type { Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { hash } from '../grid/rng';
import { BUILDING_CAPACITY_CAP } from '../config';

export interface Door {
  /** Quad holding the door wall, the building's wall vertex and the empty/road vertex across it. */
  q: number;
  v: number;
  n: number;
  /** Grid-space position (halfway between the quad centre and the edge midpoint). */
  x: number;
  y: number;
}

/** A garage door: a ground wall facing a road edge. Lane `from` -> `to` (road vertices) has the garage on its right, with `to` downstream. (ox, oy) points from the wall out to the street. */
export interface Garage extends Door {
  from: number;
  to: number;
  ox: number;
  oy: number;
}

/** Shortest road edge a garage may face: room to pull in and out between the junction stop line and the door. */
const GARAGE_MIN_EDGE = 1.2;

export interface Building {
  /** Lowest vertex id of the building. */
  id: number;
  kind: 'home' | 'workplace';
  vertices: number[];
  floors: number;
  /** Filled (vertex, level) cells. */
  cells: number;
  /** Residents (home) or jobs (workplace). */
  capacity: number;
  /** The one front door; only on a ground wall facing a sidewalk (a road vertex across it). None: not reachable on foot. */
  door: Door | null;
  /** The garage door, a different wall from the door (homes only); drawn when the household owns a car. */
  garage: Garage | null;
}

/**
 * Buildings are connected components of filled vertices (edge-adjacent). A component with any
 * shop vertex is a workplace. The door is one ground wall facing a sidewalk (a road vertex across it); a building with none has no door.
 * `id[v]` is the building id of vertex v, or -1.
 */
export function deriveBuildings(grid: Grid, occ: Occupancy, nbrs: number[][]): { buildings: Building[]; id: Int32Array } {
  const V = grid.vertexCount, id = new Int32Array(V).fill(-1), buildings: Building[] = [];
  for (let s = 0; s < V; s++) {
    if (occ.floors(s) === 0 || id[s]! >= 0) continue;
    const list = [s];
    id[s] = s;
    for (let i = 0; i < list.length; i++) for (const n of nbrs[list[i]!]!) if (occ.floors(n) > 0 && id[n]! < 0) { id[n] = s; list.push(n); }
    let cells = 0, best = Infinity, bestG = Infinity, door: Door | null = null, garage: Garage | null = null;
    const P = grid.positions, home = !list.some((v) => occ.isShop(v));
    // Every ground wall facing a land road vertex faces its sidewalk strip (never water, never a bridge deck): candidates for the door, and (on a road edge) for the garage.
    const cands: { q: number; v: number; n: number; k: number }[] = [];
    for (const v of list) {
      cells += occ.floors(v);
      for (const q of grid.vertexQuads[v]!) {
        const k = [0, 1, 2, 3].find((i) => grid.quads[q * 4 + i] === v)!;
        for (const n of [grid.quads[q * 4 + (k + 1) % 4]!, grid.quads[q * 4 + (k + 3) % 4]!]) if (occ.isLandRoad(n)) cands.push({ q, v, n, k });
      }
    }
    const spot = ({ q, v, n }: { q: number; v: number; n: number }): Door => {
      const cx = [0, 1, 2, 3].reduce((a, i) => a + P[grid.quads[q * 4 + i]! * 2]! / 4, 0), cy = [0, 1, 2, 3].reduce((a, i) => a + P[grid.quads[q * 4 + i]! * 2 + 1]! / 4, 0);
      return { q, v, n, x: (cx + (P[v * 2]! + P[n * 2]!) / 2) / 2, y: (cy + (P[v * 2 + 1]! + P[n * 2 + 1]!) / 2) / 2 };
    };
    for (const c of cands) { const score = hash(c.q * 8 + c.k, c.n); if (score < best) { best = score; door = spot(c); } }
    if (home) for (const c of cands) {
      const x = grid.quads[c.q * 4 + (c.k + 2) % 4]!;
      if (!occ.isLandRoad(x) || (door!.q === c.q && door!.v === c.v && door!.n === c.n)) continue;
      const ex = P[c.n * 2]! - P[x * 2]!, ey = P[c.n * 2 + 1]! - P[x * 2 + 1]!, len = Math.hypot(ex, ey);
      // The house must be on the right of the lane x -> n (n downstream), with enough runway.
      if (len < GARAGE_MIN_EDGE || ((P[c.v * 2]! - P[c.n * 2]!) * ey - (P[c.v * 2 + 1]! - P[c.n * 2 + 1]!) * ex) / len <= 0) continue;
      const score = hash(c.q * 8 + c.k, c.n + 7);
      if (score >= bestG) continue;
      bestG = score;
      const ox = P[c.n * 2]! - P[c.v * 2]!, oy = P[c.n * 2 + 1]! - P[c.v * 2 + 1]!, ol = Math.hypot(ox, oy);
      garage = { ...spot(c), from: x, to: c.n, ox: ox / ol, oy: oy / ol };
    }
    buildings.push({
      id: s, kind: home ? 'home' : 'workplace', vertices: list,
      floors: Math.max(...list.map((v) => occ.floors(v))), cells, capacity: Math.min(cells, BUILDING_CAPACITY_CAP), door, garage,
    });
  }
  return { buildings, id };
}

/**
 * Does the wall between a building vertex `own` and the lesser vertex `n` (at building level `level`) face another
 * building within one cell? Only walls onto empty ground count: walls onto a road keep their windows. `comp[v]` is the
 * building id of vertex v (or -1).
 */
export function facesBuilding(occ: Occupancy, nbrs: number[][], comp: Int32Array, own: number, n: number, level: number): boolean {
  return !occ.hasRoad(n) && nbrs[n]!.some((x) => x !== own && occ.floors(x) > level && comp[x]! >= 0 && comp[x] !== comp[own]);
}
