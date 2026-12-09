import type { Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { QUAD, SIDEWALK_M } from '../config';
import { stairFrame, STAIR_HW, STAIR_RUN } from '../modules/layout';

/** How far inside the deck the foot of a stair must lie (metres). */
export const STAIR_MARGIN = 0.05;

/**
 * Does the stair of a door on the wall between corner `kv` (the stilt house) and corner `kn` of quad q land fully on a pier deck? The stair runs straight out from the wall (modules/layout.ts `stairFrame`): its foot centre
 * and both foot corners (the bottom tread's width) must lie inside the deck footprint (a disc of a sidewalk width round every pier vertex, a strip along every deck edge of the quad) by STAIR_MARGIN.
 */
export function stairLands(grid: Grid, occ: Occupancy, q: number, kv: number, kn: number): boolean {
  const arm = (kv + 1) % 4 === kn ? kv : kn, f = stairFrame(arm, kv);
  const P = grid.positions, vs = [0, 1, 2, 3].map((k) => grid.quads[q * 4 + k]!);
  /** World (grid) point of a cell-metre point: the bilinear map of the quad. */
  const world = (x: number, y: number): [number, number] => {
    const X = x / QUAD, Y = y / QUAD, w = [(1 - X) * (1 - Y), X * (1 - Y), X * Y, (1 - X) * Y];
    return [w.reduce((a, c, k) => a + c * P[vs[k]! * 2]!, 0), w.reduce((a, c, k) => a + c * P[vs[k]! * 2 + 1]!, 0)];
  };
  const dist = (px: number, py: number, ax: number, ay: number, bx: number, by: number) => {
    const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(px - ax - t * dx, py - ay - t * dy);
  };
  const on = (x: number, y: number): boolean => {
    const r = SIDEWALK_M - STAIR_MARGIN;
    for (let k = 0; k < 4; k++) {
      const a = vs[k]!;
      if (!occ.hasPier(a)) continue;
      if (Math.hypot(x - P[a * 2]!, y - P[a * 2 + 1]!) <= r) return true;
      const b = vs[(k + 1) % 4]!;
      if (occ.deckEdge(a, b) && dist(x, y, P[a * 2]!, P[a * 2 + 1]!, P[b * 2]!, P[b * 2 + 1]!) <= r) {
        // (a strip from a pier to a land road ends at the edge midpoint)
        if (occ.hasPier(b) || dist(x, y, P[a * 2]!, P[a * 2 + 1]!, (P[a * 2]! + P[b * 2]!) / 2, (P[a * 2 + 1]! + P[b * 2 + 1]!) / 2) <= r) return true;
      }
      const c = vs[(k + 3) % 4]!;
      if (occ.deckEdge(a, c) && dist(x, y, P[a * 2]!, P[a * 2 + 1]!, P[c * 2]!, P[c * 2 + 1]!) <= r) { if (occ.hasPier(c) || dist(x, y, P[a * 2]!, P[a * 2 + 1]!, (P[a * 2]! + P[c * 2]!) / 2, (P[a * 2 + 1]! + P[c * 2 + 1]!) / 2) <= r) return true; }
    }
    return false;
  };
  const foot = [f.d[0] + f.n[0] * (STAIR_RUN - 0.04), f.d[1] + f.n[1] * (STAIR_RUN - 0.04)];
  return [0, -1, 1].every((s) => { const p = world(foot[0]! + f.u[0] * STAIR_HW * s, foot[1]! + f.u[1] * STAIR_HW * s); return on(p[0], p[1]); });
}
