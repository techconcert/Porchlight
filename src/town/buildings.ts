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
  /** The door opens onto a road vertex. */
  onRoad: boolean;
}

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
  door: Door;
}

/**
 * Buildings are connected components of filled vertices (edge-adjacent). A component with any
 * shop vertex is a workplace. The door is one ground wall, preferring one that faces a road.
 * `id[v]` is the building id of vertex v, or -1.
 */
export function deriveBuildings(grid: Grid, occ: Occupancy, nbrs: number[][]): { buildings: Building[]; id: Int32Array } {
  const V = grid.vertexCount, id = new Int32Array(V).fill(-1), buildings: Building[] = [];
  for (let s = 0; s < V; s++) {
    if (occ.floors(s) === 0 || id[s]! >= 0) continue;
    const list = [s];
    id[s] = s;
    for (let i = 0; i < list.length; i++) for (const n of nbrs[list[i]!]!) if (occ.floors(n) > 0 && id[n]! < 0) { id[n] = s; list.push(n); }
    let cells = 0, best = Infinity, door: Door | null = null;
    for (const v of list) {
      cells += occ.floors(v);
      for (const q of grid.vertexQuads[v]!) {
        const k = [0, 1, 2, 3].find((i) => grid.quads[q * 4 + i] === v)!;
        for (const n of [grid.quads[q * 4 + (k + 1) % 4]!, grid.quads[q * 4 + (k + 3) % 4]!]) {
          if (occ.floors(n) > 0) continue;
          const score = (occ.hasRoad(n) ? 0 : 4294967296) + hash(q * 8 + k, n);
          if (score >= best) continue;
          best = score;
          const P = grid.positions, cx = [0, 1, 2, 3].reduce((a, i) => a + P[grid.quads[q * 4 + i]! * 2]! / 4, 0), cy = [0, 1, 2, 3].reduce((a, i) => a + P[grid.quads[q * 4 + i]! * 2 + 1]! / 4, 0);
          const mx = (P[v * 2]! + P[n * 2]!) / 2, my = (P[v * 2 + 1]! + P[n * 2 + 1]!) / 2;
          door = { q, v, n, x: (cx + mx) / 2, y: (cy + my) / 2, onRoad: occ.hasRoad(n) };
        }
      }
    }
    buildings.push({
      id: s, kind: list.some((v) => occ.isShop(v)) ? 'workplace' : 'home', vertices: list,
      floors: Math.max(...list.map((v) => occ.floors(v))), cells, capacity: Math.min(cells, BUILDING_CAPACITY_CAP), door: door!,
    });
  }
  return { buildings, id };
}
