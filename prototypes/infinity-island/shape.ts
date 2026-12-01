import type { Grid } from '../../src/grid/grid';

/** World units. Grass level is y = 0; the sea surface sits just below it so the town stands on a low bank. */
export const SEA_Y = -0.22;
export const SIZE = 60; // half size of the near-sea field (terrain mesh and depth texture)

export const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const fract = (x: number) => x - Math.floor(x);
const hash = (x: number, y: number) => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
/** Smooth value noise in [0,1]. */
export function vnoise(x: number, y: number): number {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return (hash(ix, iy) * (1 - u) + hash(ix + 1, iy) * u) * (1 - v) + (hash(ix, iy + 1) * (1 - u) + hash(ix + 1, iy + 1) * u) * v;
}
export const fbm = (x: number, y: number) => 0.55 * vnoise(x, y) + 0.3 * vnoise(x * 2.1 + 5, y * 2.1 - 3) + 0.15 * vnoise(x * 4.3 - 9, y * 4.3 + 7);

/** The island outline as a radial function of the world angle: lobes, two coves, a headland (grid mask, so it drives the buildable area). */
export function shoreRadius(phi: number): number {
  const dent = (p0: number, w: number, d: number) => { let a = Math.atan2(Math.sin(phi - p0), Math.cos(phi - p0)); a /= w; return d * Math.exp(-a * a); };
  return 24 * (1 + 0.1 * Math.sin(2 * phi + 0.7) + 0.08 * Math.sin(3 * phi + 2.1) + 0.045 * Math.sin(5 * phi + 4.0)) - dent(1.55, 0.3, 8) - dent(3.9, 0.3, 6.5) - dent(5.3, 0.22, 4) + dent(0.25, 0.28, 5);
}
/** Grid-space (x, y) lattice mask; world z = -y. */
export const inside = (x: number, y: number) => Math.hypot(x, y) < shoreRadius(Math.atan2(-y, x));

type Pt = [number, number];
/** Ordered boundary loop of the grid, in world (x, z). */
export function shoreLoop(g: Grid): Pt[] {
  const next = new Map<number, number>();
  for (let q = 0; q < g.quadCount; q++) for (let e = 0; e < 4; e++) if (g.neighbors[q * 4 + e] === -1) next.set(g.quads[q * 4 + e]!, g.quads[q * 4 + (e + 1) % 4]!);
  const out: Pt[] = [];
  const start = next.keys().next().value as number;
  for (let v = start, n = 0; n < next.size; n++, v = next.get(v)!) out.push([g.positions[v * 2]!, -g.positions[v * 2 + 1]!]);
  return out;
}

function segDist(px: number, pz: number, a: Pt, b: Pt): number {
  const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz || 1;
  const t = Math.min(1, Math.max(0, ((px - a[0]) * dx + (pz - a[1]) * dz) / l));
  return Math.hypot(px - (a[0] + dx * t), pz - (a[1] + dz * t));
}
const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

export interface Feature { spit: Pt[]; islets: [number, number, number][] }

/**
 * Signed distance to the land (negative inside), made organic: smooth union of the grid outline with a curved sand spit and a sandbar, wobbled by noise.
 * Inside the grid outline it is always the exact (negative) distance, so the buildable area is never eaten.
 */
export function makeShore(g: Grid) {
  const loop = shoreLoop(g);
  // The spit leaves the headland (angle ~0.25) and curves out to sea; a sandbar lies off its tip's flank.
  const r0 = shoreRadius(0.25) - 2;
  const spit: Pt[] = [[Math.cos(0.25) * r0, Math.sin(0.25) * r0]];
  for (let i = 1; i <= 7; i++) { const a = 0.25 + i * 0.075, r = r0 + i * 2.6; spit.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const islets: [number, number, number][] = [[Math.cos(0.12) * (r0 + 24), Math.sin(0.12) * (r0 + 24), 2.1], [Math.cos(4.6) * (shoreRadius(4.6) + 9), Math.sin(4.6) * (shoreRadius(4.6) + 9), 1.6]];
  const n = loop.length;

  function grid_d(x: number, z: number): number {
    let d = 1e9, inside = false;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const a = loop[i]!, b = loop[j]!;
      if ((a[1] > z) !== (b[1] > z) && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
      const e = segDist(x, z, a, b);
      if (e < d) d = e;
    }
    return inside ? -d : d;
  }
  function s(x: number, z: number): number {
    const dg = grid_d(x, z);
    if (dg > 24) return dg; // far away: nothing but sea (spit lies within ~24 of the outline)
    let d = dg;
    let dsp = 1e9;
    for (let i = 0; i + 1 < spit.length; i++) dsp = Math.min(dsp, segDist(x, z, spit[i]!, spit[i + 1]!));
    const t = 1;
    d = smin(d, dsp - (1.5 - 0.6 * t * 0), 3.2);
    for (const [cx, cz, r] of islets) d = smin(d, Math.hypot(x - cx, z - cz) - r, 1.6);
    const wob = (fbm(x * 0.11, z * 0.11) - 0.5) * 5.2 + (fbm(x * 0.4 + 3, z * 0.4) - 0.5) * 1.0;
    return dg < 0 ? Math.min(dg, d) : d + wob * sstep(0, 2.5, dg) * 0.8;
  }
  return { loop, s, spit, islets };
}
export type Shore = ReturnType<typeof makeShore>;

/** Height of the ground (land, beach, shelf, drop-off) by signed distance s to the land. */
export function groundY(s: number): number {
  return -0.012 - 0.26 * sstep(0, 1.5, s) - 0.78 * sstep(1.5, 9, s) - 4.4 * sstep(9, 21, s);
}
/** Water depth above the bed (negative on land). */
export const depthOf = (s: number) => SEA_Y - groundY(s);
