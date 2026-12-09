import type { Grid } from '../grid/grid';
import { edgeQuads } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { BAY_L, CAR_W, LANE_W, ROAD_STEP, SIDEWALK_W } from '../config';
import type { Building } from './buildings';
import { addNode, link, type Graph } from './graph';
import { makeHeightAt } from './heights';

export const PLAIN = 0, INTERSECTION = 1, DEAD_END = 2;

/** One-way lane: polyline of grid-space x,y pairs, offset to the right of travel. */
export interface Lane { from: number; to: number; pts: number[] }
/**
 * A curbside bay centred at (x, y). (dx, dy) is the direction of the lane that has the bay on its right
 * (a -> b, node ids); `n` points to the curb. `key` identifies the bay across graph rebuilds.
 */
export interface Spot {
  x: number; y: number; dx: number; dy: number; nx: number; ny: number; a: number; b: number; key: number;
  /** A garage door instead of a bay: (x, y) is on the wall, (dx, dy) points out to the street (the car leaves that way), `home` is the building. */
  garage?: boolean; home?: number;
}

export interface RoadGraph extends Graph {
  /** Grid vertex of each node. */
  vertex: number[];
  /** PLAIN, INTERSECTION (degree >= 3) or DEAD_END (degree 1). */
  kind: number[];
  lanes: Lane[];
  spots: Spot[];
}

/**
 * Lane centre is half a lane width from the road centre line. The asphalt reaches (1 - SIDEWALK_W / 0.5) * hw; a bay is a
 * strip of asphalt between the lane and the sidewalk, so a parked car never touches either driving lane.
 */
const SA = 0.5 - SIDEWALK_W, MARGIN = 0.005, BAY_MIN_EDGE = BAY_L + 0.45;

/** Key of the garage spot of a building (negative, so it never collides with a bay key). */
export const garageKey = (building: number) => -(building + 1);

/**
 * Cars: a node per road vertex, an edge per grid edge with road at both ends (exactly what the
 * renderer draws). Each direction has its own lane, offset to the right (drive on the right).
 * Parking: every straight edge (both ends degree 2, long enough, wide enough) gets one bay on each side that has a
 * building beside it, so bays never move on their own. Garages are spots too (negative keys), one per home that has a garage wall.
 */
export function buildRoadGraph(grid: Grid, occ: Occupancy, nbrs: number[][], buildings: Building[] = []): RoadGraph {
  const g: RoadGraph = { x: [], y: [], adj: [], vertex: [], kind: [], lanes: [], spots: [], level: [], h: makeHeightAt(grid, occ) };
  const node = new Map<number, number>();
  const P = grid.positions;
  for (let v = 0; v < grid.vertexCount; v++) if (occ.hasRoad(v)) node.set(v, addNode(g, P[v * 2]!, P[v * 2 + 1]!)), g.vertex.push(v);
  const roadNbrs = (v: number) => nbrs[v]!.filter((n) => occ.hasRoad(n));
  for (const [v, a] of node) {
    const deg = roadNbrs(v).length;
    g.kind[a] = deg >= 3 ? INTERSECTION : deg === 1 ? DEAD_END : PLAIN;
  }
  const garageLanes = new Set<number>();
  for (const b of buildings) {
    const ga = b.garage, na = ga ? node.get(ga.from) : undefined, nb = ga ? node.get(ga.to) : undefined;
    if (!ga || na === undefined || nb === undefined) continue;
    garageLanes.add(na * 100003 + nb);
    g.spots.push({ x: ga.x, y: ga.y, dx: ga.ox, dy: ga.oy, nx: -ga.ox, ny: -ga.oy, a: na, b: nb, key: garageKey(b.id), garage: true, home: b.id });
  }
  const centre = (q: number, i: 0 | 1) => [0, 1, 2, 3].reduce((s, k) => s + P[grid.quads[q * 4 + k]! * 2 + i]! / 4, 0);

  for (const [v, a] of node) {
    for (const w of roadNbrs(v)) {
      const b = node.get(w)!;
      console.assert(Math.abs(occ.level(v) - occ.level(w)) <= ROAD_STEP, `road edge ${v}-${w} steps ${Math.abs(occ.level(v) - occ.level(w))} levels (rule R1 allows ${ROAD_STEP})`); // (render and traffic assume every road edge is a ramp of at most one level; Occupancy enforces it at placement)
      let dx = P[w * 2]! - P[v * 2]!, dy = P[w * 2 + 1]! - P[v * 2 + 1]!;
      const len = Math.hypot(dx, dy);
      dx /= len; dy /= len;
      // Lateral distance of the two adjacent quad centres from the edge line = road half-width.
      const qs = edgeQuads(grid, v, w);
      const lat = qs.map((q) => (centre(q, 1) - P[v * 2 + 1]!) * dx - (centre(q, 0) - P[v * 2]!) * dy); // + = left of a->b
      const off = LANE_W / 2, rx = dy * off, ry = -dx * off;
      link(g, a, b, g.lanes.push({ from: a, to: b, pts: [P[v * 2]! + rx, P[v * 2 + 1]! + ry, P[w * 2]! + rx, P[w * 2 + 1]! + ry] }) - 1);

      // Parking: once per undirected edge, straight edges only (never on a lane that a garage door opens onto).
      const ramp = (x: number) => occ.isBridge(x) || occ.isCauseway(x) || nbrs[x]!.some((n) => occ.isBridge(n) || occ.isCauseway(n)); // (no bays on or next to a bridge or a causeway)
      if (v > w || roadNbrs(v).length !== 2 || roadNbrs(w).length !== 2 || len < BAY_MIN_EDGE || ramp(v) || ramp(w) || occ.level(v) !== occ.level(w)) continue; // (nor across a level step: bays are rigid rectangles)
      const sides = qs.map((q, i) => ({ q, l: lat[i]! })).filter(({ q }) => [0, 1, 2, 3].some((k) => {
        const u = grid.quads[q * 4 + k]!;
        return u !== v && u !== w && occ.floors(u) > 0;
      }));
      for (const s of sides) {
      const sg = Math.sign(s.l) || 1;
      // The asphalt edge is the line at SA of the quad's own bilinear frame, from v + SA (v' - v) to w + SA (w' - w), v' and w' being
      // the off-road corners beside v and w. On a skewed quad it slants away from the kerb: take its distance at both ends of the bay.
      const qc = [0, 1, 2, 3].map((k) => grid.quads[s.q * 4 + k]!), i = qc.indexOf(v), fwd = qc[(i + 1) % 4] === w;
      const corner = (o: number, p: number) => { const ex = P[o * 2]! + (P[p * 2]! - P[o * 2]!) * SA - P[v * 2]!, ey = P[o * 2 + 1]! + (P[p * 2 + 1]! - P[o * 2 + 1]!) * SA - P[v * 2 + 1]!; return [ex * dx + ey * dy, Math.abs(ey * dx - ex * dy)] as const; };
      const [a1, l1] = corner(v, qc[(i + (fwd ? 3 : 1)) % 4]!), [a2, l2] = corner(w, qc[(i + 2) % 4]!);
      const edge = Math.min(...[-1, 1].map((e) => l1 + (l2 - l1) * (len / 2 + e * BAY_L / 2 - a1) / (a2 - a1)));
      const nx = -dy * sg, ny = dx * sg, c = edge - CAR_W / 2 - 0.005;
      if (c - CAR_W / 2 < off + CAR_W / 2 + MARGIN) continue; // road too narrow for a bay clear of both lanes
      // sg < 0: the bay is right of v -> w (enter a -> b); otherwise right of w -> v.
      const [ea, eb, ex, ey] = sg < 0 ? [a, b, dx, dy] : [b, a, -dx, -dy];
      if (garageLanes.has(ea * 100003 + eb)) continue;
      g.spots.push({ x: (P[v * 2]! + P[w * 2]!) / 2 + nx * c, y: (P[v * 2 + 1]! + P[w * 2 + 1]!) / 2 + ny * c, dx: ex, dy: ey, nx, ny, a: ea, b: eb, key: (v * 100003 + w) * 2 + (sg < 0 ? 0 : 1) });
      }
    }
  }
  return g;
}

