import type { Grid } from '../grid/grid';
import { edgeQuads } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { CAR_W, SIDEWALK_W } from '../config';
import { addNode, link, type Graph } from './graph';

export const PLAIN = 0, INTERSECTION = 1, DEAD_END = 2;

/** One-way lane: polyline of grid-space x,y pairs, offset to the right of travel. */
export interface Lane { from: number; to: number; pts: number[] }
/**
 * A curbside bay centred at (x, y). (dx, dy) is the direction of the lane that has the bay on its right
 * (a -> b, node ids); `n` points to the curb. `key` identifies the bay across graph rebuilds.
 */
export interface Spot { x: number; y: number; dx: number; dy: number; nx: number; ny: number; a: number; b: number; key: number }

export interface RoadGraph extends Graph {
  /** Grid vertex of each node. */
  vertex: number[];
  /** PLAIN, INTERSECTION (degree >= 3) or DEAD_END (degree 1). */
  kind: number[];
  lanes: Lane[];
  spots: Spot[];
}

/**
 * Lane centre as a fraction of the road half-width hw. The asphalt reaches (1 - SIDEWALK_W / 0.5) * hw; a bay is a
 * strip of asphalt between the lane and the sidewalk, so a parked car never touches either driving lane.
 */
const LANE = 0.19, BAY_DEPTH = 0.12, MARGIN = 0.005;

/**
 * Cars: a node per road vertex, an edge per grid edge with road at both ends (exactly what the
 * renderer draws). Each direction has its own lane, offset to the right (drive on the right).
 * Parking: every straight edge (both ends degree 2, at least 0.6 long, wide enough) gets one bay on each side that has a
 * building beside it, so bays never move on their own.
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
      if (v > w || roadNbrs(v).length !== 2 || roadNbrs(w).length !== 2 || len < 0.6) continue;
      const sides = qs.map((q, i) => ({ q, l: lat[i]! })).filter(({ q }) => [0, 1, 2, 3].some((k) => {
        const u = grid.quads[q * 4 + k]!;
        return u !== v && u !== w && occ.floors(u) > 0;
      }));
      for (const s of sides) {
      const sg = Math.sign(s.l) || 1;
      const nx = -dy * sg, ny = dx * sg, c = Math.abs(s.l) * (1 - SIDEWALK_W / 0.5) - CAR_W / 2 - 0.005; // this side's own asphalt edge
      if (c - CAR_W / 2 < off + CAR_W / 2 + MARGIN) continue; // road too narrow for a bay clear of both lanes
      // sg < 0: the bay is right of v -> w (enter a -> b); otherwise right of w -> v.
      const [ea, eb, ex, ey] = sg < 0 ? [a, b, dx, dy] : [b, a, -dx, -dy];
      g.spots.push({ x: (P[v * 2]! + P[w * 2]!) / 2 + nx * c, y: (P[v * 2 + 1]! + P[w * 2 + 1]!) / 2 + ny * c, dx: ex, dy: ey, nx, ny, a: ea, b: eb, key: (v * 100003 + w) * 2 + (sg < 0 ? 0 : 1) });
      }
    }
  }
  return g;
}

export { BAY_DEPTH };
