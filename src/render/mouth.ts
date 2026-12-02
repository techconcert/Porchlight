import type { Grid } from '../grid/grid';
import { QUAD } from '../config';
import { MOUTH_TAPER } from '../modules/ground';

/**
 * River mouths (v3 #38): the channel a river opens in the shore and the sea. Each mouth is a rounded trapezoid, a capsule whose radius grows seaward, cut off by a plane where the river's own water ends; render/sea.ts
 * draws it in both shaders from these numbers and the tests read them through `mouthSd`. Pure: no Three.js.
 */
export interface MouthChannel {
  /** Axis start (a little before the cut-off plane) and end, world (x, z). */
  ax: number; az: number; bx: number; bz: number;
  /** Radius at the start, at the seaward end, and the fraction of the axis where the opening-out begins. */
  r0: number; r1: number; flare: number;
}
/** How far the axis runs back from the cut-off plane, and on past the sea vertex; how far the channel overlaps the river's water at its start (world units); the widest radius out at sea. */
export const MOUTH_BACK = 1, MOUTH_AFTER = 1.3, MOUTH_OVERLAP = 0.12, MOUTH_R1 = QUAD * 0.86, MOUTH_R_DEFAULT = QUAD * 0.3;

/** The channel of the river vertex v opening into the sea vertex w (a grid edge): it starts on the chord between the centres of the two quads that hold the edge, as wide as the river's water is there (the banks curve in, MOUTH_TAPER). */
export function mouthChannel(g: Grid, v: number, w: number): MouthChannel {
  const P = g.positions, vx = P[v * 2]!, vz = -P[v * 2 + 1]!, wx = P[w * 2]!, wz = -P[w * 2 + 1]!, l = Math.hypot(wx - vx, wz - vz);
  let dx = (wx - vx) / l, dz = (wz - vz) / l, sx = (vx + wx) / 2, sz = (vz + wz) / 2, r0 = MOUTH_R_DEFAULT;
  const cs = g.vertexQuads[v]!.filter((q) => [0, 1, 2, 3].some((k) => g.quads[q * 4 + k] === w)).map((q) => [0, 1, 2, 3].reduce((a, k) => [a[0]! + P[g.quads[q * 4 + k]! * 2]! / 4, a[1]! - P[g.quads[q * 4 + k]! * 2 + 1]! / 4], [0, 0]));
  if (cs.length === 2) {
    const cx = cs[1]![0]! - cs[0]![0]!, cz = cs[1]![1]! - cs[0]![1]!, cl = Math.hypot(cx, cz);
    let nx = -cz / cl, nz = cx / cl;
    if (nx * dx + nz * dz < 0) { nx = -nx; nz = -nz; }
    dx = nx; dz = nz; sx = (cs[0]![0]! + cs[1]![0]!) / 2 - dx * MOUTH_OVERLAP; sz = (cs[0]![1]! + cs[1]![1]!) / 2 - dz * MOUTH_OVERLAP; r0 = (cl / 2) * (1 - MOUTH_TAPER) - 0.05;
  }
  const ax = sx - dx * MOUTH_BACK, az = sz - dz * MOUTH_BACK, bx = wx + dx * MOUTH_AFTER, bz = wz + dz * MOUTH_AFTER, len = Math.hypot(bx - ax, bz - az);
  return { ax, az, bx, bz, r0, r1: Math.max(MOUTH_R1, r0 + 1), flare: Math.min(0.95, Math.max(0, ((wx - ax) * dx + (wz - az) * dz) / len)) }; // (the channel keeps its width until it is past the sea vertex, where the land beside it ends, then opens out)
}

const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Signed distance from world (x, z) to the channel (negative inside), the distance along it from the river end, and the distance without the river-end cut-off: the same maths as the shaders' `mouth()`. */
export function mouthSd(c: MouthChannel, x: number, z: number): { sd: number; along: number; cap: number } {
  const bax = c.bx - c.ax, baz = c.bz - c.az, L = Math.hypot(bax, baz), dx = bax / L, dz = baz / L, pax = x - c.ax, paz = z - c.az, d = pax * dx + paz * dz;
  const h = Math.min(1, Math.max(0, d / L)), r = c.r0 + (c.r1 - c.r0) * sstep(c.flare, 1, h), cap = Math.hypot(pax - dx * h * L, paz - dz * h * L) - r;
  return { sd: Math.max(cap, MOUTH_BACK - d), along: d - MOUTH_BACK, cap };
}
