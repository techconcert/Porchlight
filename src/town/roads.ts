import type { Grid } from '../grid/grid';
import { edgeQuads } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { hash } from '../grid/rng';
import { addNode, link, type Graph } from './graph';

export const PLAIN = 0, INTERSECTION = 1, DEAD_END = 2;

/** One-way lane: polyline of grid-space x,y pairs, offset to the right of travel. */
export interface Lane { from: number; to: number; pts: number[] }
/** A curbside bay centred at (x, y), heading (dx, dy) along the road; `n` points to the curb. */
export interface Spot { x: number; y: number; dx: number; dy: number; nx: number; ny: number; a: number; b: number }

export interface RoadGraph extends Graph {
  /** Grid vertex of each node. */
  vertex: number[];
  /** PLAIN, INTERSECTION (degree >= 3) or DEAD_END (degree 1). */
  kind: number[];
  lanes: Lane[];
  spots: Spot[];
}

/** Lane centre as a fraction of the road half-width, and the half-width a road strip leaves free of sidewalk. */
const LANE = 0.25, STRIP = 0.12, BAY_DEPTH = 0.2;

/**
 * Cars: a node per road vertex, an edge per grid edge with road at both ends (exactly what the
 * renderer draws). Each direction has its own lane, offset to the right (drive on the right).
 * Parking: about a third of the straight edges (both ends degree 2) that have a building beside
 * them get one bay at the curb on that side, chosen by hash so it never moves on its own.
 */
export function buildRoadGraph(grid: Grid, occ: Occupancy, nbrs: number[][]): RoadGraph {
  const g: RoadGraph = { x: [], y: [], adj: [], vertex: [], kind: [], lanes: [], spots: [] };
  const node = new Map<number, number>();
  const P = grid.positions;
  for (let v = 0; v < grid.vertexCount; v++) if (occ.hasRoad(v)) node.set(v, addNode(g, P[v * 2]!, P[v * 2 + 1]!)), g.vertex.push(v);
  const roadNbrs = (v: number) => nbrs[v]!.filter((n) => occ.hasRoad(n));
  for (const [v, a] of node) {
    const deg = roadNbrs(v).length;
    g.kind[a] = deg >= 3 ? INTERSECTION : deg === 1 ? DEAD_END : PLAIN;
  }
  const centre = (q: number, i: 0 | 1) => [0, 1, 2, 3].reduce((s, k) => s + P[grid.quads[q * 4 + k]! * 2 + i]! / 4, 0);

  for (const [v, a] of node) {
    for (const w of roadNbrs(v)) {
      const b = node.get(w)!;
      let dx = P[w * 2]! - P[v * 2]!, dy = P[w * 2 + 1]! - P[v * 2 + 1]!;
      const len = Math.hypot(dx, dy);
      dx /= len; dy /= len;
      // Lateral distance of the two adjacent quad centres from the edge line = road half-width.
      const qs = edgeQuads(grid, v, w);
      const lat = qs.map((q) => (centre(q, 1) - P[v * 2 + 1]!) * dx - (centre(q, 0) - P[v * 2]!) * dy); // + = left of a->b
      const hw = lat.length ? lat.reduce((s, l) => s + Math.abs(l), 0) / lat.length : 0.5;
      const off = LANE * hw, rx = dy * off, ry = -dx * off;
      link(g, a, b, g.lanes.push({ from: a, to: b, pts: [P[v * 2]! + rx, P[v * 2 + 1]! + ry, P[w * 2]! + rx, P[w * 2 + 1]! + ry] }) - 1);

      // Parking: once per undirected edge, straight edges only.
      if (v > w || roadNbrs(v).length !== 2 || roadNbrs(w).length !== 2 || hash(v, w) % 3 !== 0) continue;
      const sides = qs.map((q, i) => ({ q, l: lat[i]! })).filter(({ q }) => [0, 1, 2, 3].some((k) => {
        const u = grid.quads[q * 4 + k]!;
        return u !== v && u !== w && occ.floors(u) > 0;
      }));
      if (!sides.length) continue;
      const s = sides[hash(w, v) % sides.length]!, sg = Math.sign(s.l) || 1;
      const nx = -dy * sg, ny = dx * sg, c = hw - STRIP - BAY_DEPTH / 2 - 0.02;
      g.spots.push({ x: (P[v * 2]! + P[w * 2]!) / 2 + nx * c, y: (P[v * 2 + 1]! + P[w * 2 + 1]!) / 2 + ny * c, dx, dy, nx, ny, a, b });
    }
  }
  return g;
}

export { BAY_DEPTH };
