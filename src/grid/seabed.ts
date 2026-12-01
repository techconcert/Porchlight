import { BEACH_DROP, BUILD_DEPTH, LAND_BED, QUAD, SEA_Y, SHALLOW_QUADS } from '../config';
import type { Grid } from './grid';

/**
 * The seabed (docs/specs/v3-infinity-island.md 2): height of the ground under and around the island by signed distance s to the land outline
 * (the polyline through the edge midpoints and quad centres that bound the dual cells of land vertices, so the beach starts exactly where the meadow stops).
 * Land is just below the meadow; a beach falls past the waterline; a shelf reaches BUILD_DEPTH below the sea at SHALLOW_QUADS quads out (the limit of the buildable shallows);
 * beyond that the bed drops away to the deep. Pure data: no Three.js.
 */
export interface Seabed {
  /** Signed distance to the land outline (negative on land), bilinear from a precomputed field. */
  dist(x: number, y: number): number;
  /** Seabed height (world y) at grid point (x, y). */
  height(x: number, y: number): number;
  /** Grid bounds the distance field covers. */
  bounds: { x0: number; y0: number; x1: number; y1: number };
}

const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const SHALLOW_REACH = SHALLOW_QUADS * QUAD;
const DEEP_DROP = 4.4, DEEP_REACH = 12, FIELD_STEP = 1;

/** Bed height at signed distance s from the land outline. */
export function bedAt(s: number): number {
  if (s <= 0) return LAND_BED;
  const shelf = BUILD_DEPTH - (SEA_Y - LAND_BED + BEACH_DROP); // makes the depth at SHALLOW_REACH exactly BUILD_DEPTH
  return LAND_BED - BEACH_DROP * sstep(0, 1, s) - shelf * sstep(0.6, SHALLOW_REACH, s) - DEEP_DROP * sstep(SHALLOW_REACH, SHALLOW_REACH + DEEP_REACH, s);
}
/** Depth of the water over the bed (negative on dry land). */
export const depthAt = (s: number) => SEA_Y - bedAt(s);

/** Build the seabed of a grid whose vertices are already classified: `land[v]` = 1 for land vertices. */
export function makeSeabed(g: Grid, land: Uint8Array): Seabed {
  const P = g.positions, segs: number[] = [];
  const centre = (q: number, i: number) => (P[g.quads[q * 4]! * 2 + i]! + P[g.quads[q * 4 + 1]! * 2 + i]! + P[g.quads[q * 4 + 2]! * 2 + i]! + P[g.quads[q * 4 + 3]! * 2 + i]!) / 4;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let v = 0; v < g.vertexCount; v++) { x0 = Math.min(x0, P[v * 2]!); x1 = Math.max(x1, P[v * 2]!); y0 = Math.min(y0, P[v * 2 + 1]!); y1 = Math.max(y1, P[v * 2 + 1]!); }
  for (let q = 0; q < g.quadCount; q++) {
    for (let e = 0; e < 4; e++) {
      const a = g.quads[q * 4 + e]!, b = g.quads[q * 4 + (e + 1) % 4]!;
      if (land[a] === land[b]) continue;
      segs.push((P[a * 2]! + P[b * 2]!) / 2, (P[a * 2 + 1]! + P[b * 2 + 1]!) / 2, centre(q, 0), centre(q, 1));
    }
  }
  const nS = segs.length / 4, W = Math.ceil((x1 - x0) / FIELD_STEP) + 1, H = Math.ceil((y1 - y0) / FIELD_STEP) + 1, field = new Float32Array(W * H);
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const px = x0 + i * FIELD_STEP, py = y0 + j * FIELD_STEP;
      let d = Infinity, inside = false;
      for (let k = 0; k < nS; k++) {
        const ax = segs[k * 4]!, ay = segs[k * 4 + 1]!, bx = segs[k * 4 + 2]!, by = segs[k * 4 + 3]!;
        const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1, t = Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / l));
        d = Math.min(d, Math.hypot(px - (ax + dx * t), py - (ay + dy * t)));
        if ((ay > py) !== (by > py) && px < ((bx - ax) * (py - ay)) / (by - ay) + ax) inside = !inside; // even-odd ray: the outline is a set of closed loops
      }
      field[j * W + i] = inside ? -d : d;
    }
  }
  const dist = (x: number, y: number) => {
    const cx = Math.min(x1, Math.max(x0, x)), cy = Math.min(y1, Math.max(y0, y)), out = Math.hypot(x - cx, y - cy);
    const u = (cx - x0) / FIELD_STEP, v = (cy - y0) / FIELD_STEP, i = Math.min(W - 2, Math.floor(u)), j = Math.min(H - 2, Math.floor(v)), fu = u - i, fv = v - j;
    const a = field[j * W + i]!, b = field[j * W + i + 1]!, c = field[(j + 1) * W + i]!, d = field[(j + 1) * W + i + 1]!;
    return (a * (1 - fu) + b * fu) * (1 - fv) + (c * (1 - fu) + d * fu) * fv + out;
  };
  return { dist, height: (x, y) => bedAt(dist(x, y)), bounds: { x0, y0, x1, y1 } };
}
