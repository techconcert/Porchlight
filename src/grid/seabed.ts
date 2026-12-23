import { BEACH_DROP, BUILD_DEPTH, LAND_BED, QUAD, SEA_Y, SHALLOW_QUADS } from '../config';
import { locateVertex, type Grid } from './grid';

/**
 * The seabed (docs/engine-notes.md 2): height of the ground under and around the island by a smooth signed distance `s` to the land (negative on land).
 * v3 user rule: coastlines are round, never jagged or sharp. The land is the union of the dual cells of the land vertices (what the town draws on), so its raw outline is a staircase;
 * `s` is the signed distance to that union, rasterised, then Gaussian-blurred (a small blur near the shore rounds every corner, a wide blur far out removes the cusps that offset curves
 * of a notch would have), then pushed seaward by SHORE_OFFSET so the smooth land covers the whole raw land (blurring pulls convex corners in). Its level sets (the land edge, the
 * waterline, the edge of the shallows, the foam) are smooth curves; every consumer (seabed mesh, depth texture, vertex classes) reads this one function.
 * Land is just below the meadow; a short beach falls past the waterline; a shelf reaches BUILD_DEPTH below the sea at SHALLOW_QUADS quads out (the limit of the buildable shallows);
 * beyond that the bed drops away to the deep. Pure data: no Three.js.
 */
export interface Seabed {
  /** Smooth signed distance to the land (negative on land). */
  dist(x: number, y: number): number;
  /** Seabed height (world y) at grid point (x, y). */
  height(x: number, y: number): number;
  /** Grid bounds. */
  bounds: { x0: number; y0: number; x1: number; y1: number };
}

const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const SHALLOW_REACH = SHALLOW_QUADS * QUAD;
const DEEP_DROP = 4.4, DEEP_REACH = 12;
/** Raster of the field: cell size, and the margin round the grid (the sea texture reaches 30 beyond the grid, so a little more). */
const FIELD_STEP = 0.5, FIELD_PAD = 36;
/** The margin of an archipelago (#203): there is no sea texture to reach, only cloud, and its land is edited while the player plays. (A whole number of cells less, so the samples near the land are the same.) */
export const ARCH_PAD = 10;
/** Beach: the bed falls BEACH_DROP over this distance from the land edge (waterline just past its middle). */
const BEACH_W = 0.5;
/** Blur widths (world units) near the shore and far out, and how far the smooth land edge is pushed seaward of the raw dual-cell outline. */
export const SHORE_BLUR = 0.9, FAR_BLUR = 3, SHORE_OFFSET = 0.55;

/** Smooth minimum (never above min(a, b)); keeps the slope of the shelf continuous where it meets the drop-off, so the seabed has no crease (a crease shows as a line through the shallows). */
const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const SHELF_EASE = 0.4, UNDER_LAND = 0.03;
/** Bed height at signed distance s from the land edge. */
export function bedAt(s: number): number {
  if (s <= 0) return LAND_BED - UNDER_LAND * sstep(-0.3, -1.2, s); // (under the land well inside the edge the terrain dips below the meadow so the two never share a plane)
  const shelf = (BUILD_DEPTH - (SEA_Y - LAND_BED + BEACH_DROP)) / (1 - SHELF_EASE * 0.25); // makes the depth at SHALLOW_REACH exactly BUILD_DEPTH
  const frac = smin(Math.max(0, (s - 0.3) / (SHALLOW_REACH - 0.3)), 1, SHELF_EASE);
  return LAND_BED - BEACH_DROP * sstep(0, BEACH_W, s) - shelf * frac - DEEP_DROP * sstep(SHALLOW_REACH, SHALLOW_REACH + DEEP_REACH, s);
}
/** Signed distance at which the beach meets the sea (the bed reaches sea level). */
export const WATERLINE = (() => { let lo = 0, hi = 3; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (bedAt(m) > SEA_Y) lo = m; else hi = m; } return (lo + hi) / 2; })();
/** Depth of the water over the bed (negative on dry land). */
export const depthAt = (s: number) => SEA_Y - bedAt(s);

/** Squared Euclidean distance (in cells) from every cell to the nearest `site` cell (Felzenszwalb and Huttenlocher, two passes). */
function edt(site: Uint8Array, W: number, H: number): Float64Array {
  const INF = 1e12, f = new Float64Array(W * H), N = Math.max(W, H);
  for (let i = 0; i < f.length; i++) f[i] = site[i] ? 0 : INF;
  const v = new Int32Array(N), z = new Float64Array(N + 1), g = new Float64Array(N);
  const line = (at: number, stride: number, n: number) => {
    for (let q = 0; q < n; q++) g[q] = f[at + q * stride]!;
    let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < n; q++) {
      let sx: number;
      for (;;) { const p = v[k]!; sx = (g[q]! + q * q - (g[p]! + p * p)) / (2 * q - 2 * p); if (sx > z[k]! || k === 0) break; k--; }
      if (sx > z[k]!) { k++; v[k] = q; z[k] = sx; z[k + 1] = INF; } else { v[k] = q; z[k] = -INF; z[k + 1] = INF; }
    }
    k = 0;
    for (let q = 0; q < n; q++) { while (z[k + 1]! < q) k++; f[at + q * stride] = (q - v[k]!) ** 2 + g[v[k]!]!; }
  };
  for (let x = 0; x < W; x++) line(x, W, H);
  for (let y = 0; y < H; y++) line(y * W, 1, W);
  return f;
}

/** Separable Gaussian blur of a raster (clamped at the edges). A whole row is summed at a time, tap by tap, so memory is read in order (this runs on every land edit). */
function blur(src: Float32Array, W: number, H: number, sigma: number): Float32Array {
  const taps = Math.ceil((3 * sigma) / FIELD_STEP), kern = Float64Array.from({ length: 2 * taps + 1 }, (_, k) => Math.exp(-(((k - taps) * FIELD_STEP) ** 2) / (2 * sigma ** 2))), ksum = kern.reduce((a, b) => a + b, 0);
  const acc = new Float64Array(W), across = new Float32Array(W * H), out = new Float32Array(W * H), row = new Float32Array(W + 2 * taps);
  for (let j = 0; j < H; j++) { // along the row: the row padded with its clamped ends
    for (let i = 0; i < row.length; i++) row[i] = src[j * W + Math.min(W - 1, Math.max(0, i - taps))]!;
    for (let i = 0; i < W; i++) acc[i] = kern[taps]! * row[i + taps]!;
    for (let k = 0; k < taps; k++) { const w = kern[k]!, m = 2 * taps - k; for (let i = 0; i < W; i++) acc[i] = acc[i]! + w * (row[i + k]! + row[i + m]!); } // (the kernel is symmetric: one multiply for two taps)
    for (let i = 0; i < W; i++) across[j * W + i] = acc[i]! / ksum;
  }
  for (let j = 0; j < H; j++) { // down the columns: the rows above and below, clamped
    for (let i = 0; i < W; i++) acc[i] = kern[taps]! * across[j * W + i]!;
    for (let k = 1; k <= taps; k++) { const w = kern[taps + k]!, up = Math.max(0, j - k) * W, down = Math.min(H - 1, j + k) * W; for (let i = 0; i < W; i++) acc[i] = acc[i]! + w * (across[up + i]! + across[down + i]!); }
    for (let i = 0; i < W; i++) out[j * W + i] = acc[i]! / ksum;
  }
  return out;
}

/** The vertex owning each raster cell. It depends only on where the vertices are, so it is kept: an archipelago's land is edited again and again over the same grid (#203). */
const ownerCache = new WeakMap<Float32Array | Float64Array, { key: string; owner: Int32Array }>();
function owners(g: Grid, rx0: number, ry0: number, RW: number, RH: number): Int32Array {
  const key = `${rx0}:${ry0}:${RW}:${RH}`, hit = ownerCache.get(g.positions);
  if (hit?.key === key) return hit.owner;
  const owner = new Int32Array(RW * RH);
  for (let j = 0; j < RH; j++) for (let i = 0; i < RW; i++) owner[j * RW + i] = locateVertex(g, rx0 + i * FIELD_STEP, ry0 + j * FIELD_STEP);
  ownerCache.set(g.positions, { key, owner });
  return owner;
}

/** Build the seabed of a grid whose vertices are already classified: `land[v]` = 1 for land vertices. */
export function makeSeabed(g: Grid, land: Uint8Array, pad = FIELD_PAD): Seabed {
  const P = g.positions;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let v = 0; v < g.vertexCount; v++) { x0 = Math.min(x0, P[v * 2]!); x1 = Math.max(x1, P[v * 2]!); y0 = Math.min(y0, P[v * 2 + 1]!); y1 = Math.max(y1, P[v * 2 + 1]!); }
  const rx0 = x0 - pad, ry0 = y0 - pad, RW = Math.ceil((x1 - x0 + 2 * pad) / FIELD_STEP) + 1, RH = Math.ceil((y1 - y0 + 2 * pad) / FIELD_STEP) + 1;
  // Raw land: the dual cells of the land vertices (the vertex whose dual cell holds a point is the nearest corner of the quad that holds it).
  const inside = new Uint8Array(RW * RH), outside = new Uint8Array(RW * RH);
  const owner = owners(g, rx0, ry0, RW, RH);
  for (let i = 0; i < owner.length; i++) {
    const v = owner[i]!;
    if (v >= 0 && land[v]) inside[i] = 1; else outside[i] = 1;
  }
  const dOut = edt(inside, RW, RH), dIn = edt(outside, RW, RH); // distance to the land (for water cells) and to the water (for land cells), in cells
  const sdf = new Float32Array(RW * RH);
  for (let i = 0; i < sdf.length; i++) sdf[i] = (inside[i] ? -(Math.sqrt(dIn[i]!) - 0.5) : Math.sqrt(dOut[i]!) - 0.5) * FIELD_STEP;
  const near = blur(sdf, RW, RH, SHORE_BLUR), far = blur(sdf, RW, RH, FAR_BLUR), field = new Float32Array(RW * RH);
  for (let i = 0; i < field.length; i++) field[i] = near[i]! + (far[i]! - near[i]!) * sstep(1.2, 3.5, near[i]!) - SHORE_OFFSET;
  const dist = (x: number, y: number) => {
    const cx = Math.min(rx0 + (RW - 1) * FIELD_STEP, Math.max(rx0, x)), cy = Math.min(ry0 + (RH - 1) * FIELD_STEP, Math.max(ry0, y)), out = Math.hypot(x - cx, y - cy);
    const u = (cx - rx0) / FIELD_STEP, v = (cy - ry0) / FIELD_STEP, i = Math.min(RW - 2, Math.floor(u)), j = Math.min(RH - 2, Math.floor(v)), fu = u - i, fv = v - j;
    const a = field[j * RW + i]!, b = field[j * RW + i + 1]!, c = field[(j + 1) * RW + i]!, d = field[(j + 1) * RW + i + 1]!;
    return (a * (1 - fu) + b * fu) * (1 - fv) + (c * (1 - fu) + d * fu) * fv + out;
  };
  return { dist, height: (x, y) => bedAt(dist(x, y)), bounds: { x0, y0, x1, y1 } };
}
