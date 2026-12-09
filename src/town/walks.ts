import type { Grid } from '../grid/grid';
import { edgeQuads } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { SIDEWALK_W } from '../config';
import { addNode, link, type Graph } from './graph';
import type { Building } from './buildings';
import { makeHeightAt } from './heights';

/** The walking line: the middle of the sidewalk strip, as a fraction of a full quad edge from the road vertex. */
const SC = 0.5 - SIDEWALK_W / 2;

export interface WalkGraph extends Graph {
  /** Door node per building id; absent when the door does not open onto a road. */
  doors: Map<number, number>;
  /** Nodes below this index are sidewalk and pier nodes; the rest are doors. */
  sidewalk: number;
}

/**
 * Pedestrians. The renderer lays a sidewalk strip along every "arm" from a quad centre to the
 * midpoint of an edge between a road vertex and a non-road vertex, so those centres and
 * midpoints are the nodes and the arms are the edges: walking along both sides of a road, around
 * corners and dead ends. At every intersection (road degree >= 3) each leg gets one crossing between
 * the two quad centres beside it (so at most one zebra per junction approach; legs through all-road quads get none). A building has a door only where a wall faces a sidewalk; it links to the nearest sidewalk node.
 */
export function buildWalkGraph(grid: Grid, occ: Occupancy, nbrs: number[][], buildings: Building[]): WalkGraph {
  const g: WalkGraph = { x: [], y: [], adj: [], doors: new Map(), sidewalk: 0, level: [], h: makeHeightAt(grid, occ) };
  const P = grid.positions, key = new Map<string, number>(), seen = new Set<string>();
  g.room = [];
  /** Node `k` at (x, y); `edge` is the grid edge length it sits on, which sets the width of the sidewalk strip there (a fraction of the quad edge). */
  const get = (k: string, x: number, y: number, edge = Infinity) => {
    let id = key.get(k);
    if (id === undefined) { id = addNode(g, x, y); key.set(k, id); g.room![id] = SIDEWALK_W / 2 * edge; }
    return id;
  };
  // Bilinear point of quad q, measured from corner k: u along k -> k+1, v along k -> k+3 (quad edge = 1).
  const at = (q: number, k: number, u: number, v: number) => {
    const c = [0, 1, 2, 3].map((i) => grid.quads[q * 4 + (k + i) % 4]!);
    const f = (d: number) => (1 - u) * (1 - v) * P[c[0]! * 2 + d]! + u * (1 - v) * P[c[1]! * 2 + d]! + u * v * P[c[2]! * 2 + d]! + (1 - u) * v * P[c[3]! * 2 + d]!;
    return [f(0), f(1)] as const;
  };
  // Nodes sit on the middle of the sidewalk strip: edge nodes at SC along the edge from the road vertex; quad nodes where the strips of that quad meet.
  const centre = (q: number) => {
    const road = [0, 1, 2, 3].map((k) => occ.hasRoad(grid.quads[q * 4 + k]!)), n = road.filter(Boolean).length;
    let p: readonly [number, number];
    if (n === 1) p = at(q, road.indexOf(true), SC * Math.SQRT1_2, SC * Math.SQRT1_2); // on the rounded curb's walking line (quarter circle of radius SC)
    else if (n === 2 && road.some((r, k) => r && road[(k + 1) % 4])) p = at(q, road.findIndex((r, k) => r && road[(k + 1) % 4]), 0.5, SC);
    else if (n === 3) p = at(q, (road.indexOf(false) + 2) % 4, SC, SC);
    else p = at(q, 0, 0.5, 0.5);
    return get(`c${q}`, p[0], p[1], Math.min(...[0, 1, 2, 3].map((k) => { const a = grid.quads[q * 4 + k]!, b = grid.quads[q * 4 + (k + 1) % 4]!; return Math.hypot(P[a * 2]! - P[b * 2]!, P[a * 2 + 1]! - P[b * 2 + 1]!); })));
  };
  const mid = (a: number, b: number) => {
    const r = occ.hasRoad(a) ? a : b, n = r === a ? b : a;
    return get(`m${Math.min(a, b)},${Math.max(a, b)}`, P[r * 2]! + (P[n * 2]! - P[r * 2]!) * SC, P[r * 2 + 1]! + (P[n * 2 + 1]! - P[r * 2 + 1]!) * SC, Math.hypot(P[n * 2]! - P[r * 2]!, P[n * 2 + 1]! - P[r * 2 + 1]!));
  };
  const both = (a: number, b: number, cross = false) => {
    const k = a < b ? `${a},${b}` : `${b},${a}`;
    if (seen.has(k)) return;
    seen.add(k);
    link(g, a, b, undefined, cross);
    link(g, b, a, undefined, cross);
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
      if (!occ.hasRoad(w) || occ.isBridge(v) || occ.isBridge(w) || occ.isCauseway(v) || occ.isCauseway(w)) continue; // no zebra on a deck or its ramp leg, nor on a causeway
      const [q1, q2] = edgeQuads(grid, v, w);
      if (q2 !== undefined && key.has(`c${q1}`) && key.has(`c${q2}`)) both(centre(q1!), centre(q2), true);
    }
  }
  // Piers (v3 #36): one node per pier vertex, an edge per pier-to-pier grid edge, and a link to the sidewalk node of the edge toward every land road beside a pier (the shore joint, deck flush with the sidewalk).
  // Pedestrians only: the road graph never sees a pier.
  for (let v = 0; v < grid.vertexCount; v++) {
    if (!occ.hasPier(v)) continue;
    const p = get(`p${v}`, P[v * 2]!, P[v * 2 + 1]!);
    for (const n of nbrs[v]!) {
      if (occ.hasPier(n)) { if (n > v && occ.deckEdge(v, n)) both(p, get(`p${n}`, P[n * 2]!, P[n * 2 + 1]!)); }
      else if (occ.isLandRoad(n)) both(p, mid(n, v));
    }
  }
  const sidewalkNodes = g.sidewalk = g.x.length;
  for (const b of buildings) {
    if (!b.door) continue;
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
