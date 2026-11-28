import type { Grid } from '../grid/grid';
import { edgeQuads } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { addNode, link, type Graph } from './graph';
import type { Building } from './buildings';

export interface WalkGraph extends Graph {
  /** Door node per building id; absent when the door does not open onto a road. */
  doors: Map<number, number>;
}

/**
 * Pedestrians. The renderer lays a sidewalk strip along every "arm" from a quad centre to the
 * midpoint of an edge between a road vertex and a non-road vertex, so those centres and
 * midpoints are the nodes and the arms are the edges: walking along both sides of a road, around
 * corners and dead ends. At every intersection (road degree >= 3) each leg gets a crossing between
 * the two quad centres beside it. A door opening onto a road links to the nearest sidewalk node.
 */
export function buildWalkGraph(grid: Grid, occ: Occupancy, nbrs: number[][], buildings: Building[]): WalkGraph {
  const g: WalkGraph = { x: [], y: [], adj: [], doors: new Map() };
  const P = grid.positions, key = new Map<string, number>(), seen = new Set<string>();
  const get = (k: string, x: number, y: number) => key.get(k) ?? (key.set(k, addNode(g, x, y)), key.size - 1);
  const centre = (q: number) => get(`c${q}`, [0, 1, 2, 3].reduce((s, k) => s + P[grid.quads[q * 4 + k]! * 2]! / 4, 0), [0, 1, 2, 3].reduce((s, k) => s + P[grid.quads[q * 4 + k]! * 2 + 1]! / 4, 0));
  const mid = (a: number, b: number) => get(`m${Math.min(a, b)},${Math.max(a, b)}`, (P[a * 2]! + P[b * 2]!) / 2, (P[a * 2 + 1]! + P[b * 2 + 1]!) / 2);
  const both = (a: number, b: number) => {
    const k = a < b ? `${a},${b}` : `${b},${a}`;
    if (seen.has(k)) return;
    seen.add(k);
    link(g, a, b);
    link(g, b, a);
  };

  for (let q = 0; q < grid.quadCount; q++) {
    for (let k = 0; k < 4; k++) {
      const v = grid.quads[q * 4 + k]!;
      if (!occ.hasRoad(v)) continue;
      for (const n of [grid.quads[q * 4 + (k + 1) % 4]!, grid.quads[q * 4 + (k + 3) % 4]!]) if (!occ.hasRoad(n)) both(centre(q), mid(v, n));
    }
  }
  for (let v = 0; v < grid.vertexCount; v++) {
    if (!occ.hasRoad(v) || nbrs[v]!.filter((n) => occ.hasRoad(n)).length < 3) continue;
    for (const w of nbrs[v]!) {
      if (!occ.hasRoad(w)) continue;
      const [q1, q2] = edgeQuads(grid, v, w);
      if (q2 !== undefined && key.has(`c${q1}`) && key.has(`c${q2}`)) both(centre(q1!), centre(q2));
    }
  }
  const sidewalkNodes = g.x.length;
  for (const b of buildings) {
    if (!b.door.onRoad) continue;
    let best = -1, bd = Infinity;
    for (let i = 0; i < sidewalkNodes; i++) {
      const d = Math.hypot(g.x[i]! - b.door.x, g.y[i]! - b.door.y);
      if (d < bd) { bd = d; best = i; }
    }
    if (best < 0) continue;
    const d = addNode(g, b.door.x, b.door.y);
    both(d, best);
    g.doors.set(b.id, d);
  }
  return g;
}
