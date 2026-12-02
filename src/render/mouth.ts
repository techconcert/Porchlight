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
  /** The edge midpoint where the river's water ends, the unit normals (pointing out to sea) of the two lines from it to the centres of the quads that hold the edge (the river tile ends in that V), and the unit lateral direction that tells which line applies. */
  mx: number; mz: number; n1x: number; n1z: number; n2x: number; n2z: number; lx: number; lz: number;
  /** Radius at the start, at the seaward end, and the fraction of the axis where the opening-out begins. */
  r0: number; r1: number; flare: number;
}
/** How far the axis runs back from the cut-off plane, and on past the sea vertex; how far the channel overlaps the river's water at its start (world units; more than a texel of the shore plane's cut-out mask, so the mask's staircase along the V never leaves dry shore showing); the widest radius out at sea. */
export const MOUTH_BACK = 1, MOUTH_AFTER = 1.3, MOUTH_OVERLAP = 0.3, MOUTH_R1 = QUAD * 0.86, MOUTH_R_DEFAULT = QUAD * 0.3;

/** The channel of the river vertex v opening into the sea vertex w (a grid edge): it starts on the chord between the centres of the two quads that hold the edge, as wide as the river's water is there (the banks curve in, MOUTH_TAPER). */
export function mouthChannel(g: Grid, v: number, w: number): MouthChannel {
  const P = g.positions, vx = P[v * 2]!, vz = -P[v * 2 + 1]!, wx = P[w * 2]!, wz = -P[w * 2 + 1]!, l = Math.hypot(wx - vx, wz - vz), dx = (wx - vx) / l, dz = (wz - vz) / l, mx = (vx + wx) / 2, mz = (vz + wz) / 2;
  let r0 = MOUTH_R_DEFAULT, n1 = [dx, dz], n2 = [dx, dz];
  const lx = -dz, lz = dx;
  const cs = g.vertexQuads[v]!.filter((q) => [0, 1, 2, 3].some((k) => g.quads[q * 4 + k] === w)).map((q) => [0, 1, 2, 3].reduce((a, k) => [a[0]! + P[g.quads[q * 4 + k]! * 2]! / 4, a[1]! - P[g.quads[q * 4 + k]! * 2 + 1]! / 4], [0, 0]));
  if (cs.length === 2) {
    // The river tile ends along the segments from the edge midpoint to the two quad centres: the channel starts exactly on that V (a straight chord would leave a sliver of dry shore where a skewed quad's V and the chord part).
    const [c1, c2] = cs[0]![0]! * lx + cs[0]![1]! * lz > mx * lx + mz * lz ? [cs[0]!, cs[1]!] : [cs[1]!, cs[0]!];
    const normal = (c: number[]) => { const ux = c[0]! - mx, uz = c[1]! - mz, ul = Math.hypot(ux, uz); let nx = uz / ul, nz = -ux / ul; if (nx * dx + nz * dz < 0) { nx = -nx; nz = -nz; } return [nx, nz]; };
    n1 = normal(c1!); n2 = normal(c2!);
    r0 = ((Math.abs((c1![0]! - mx) * lx + (c1![1]! - mz) * lz) + Math.abs((c2![0]! - mx) * lx + (c2![1]! - mz) * lz)) / 2) * (1 - MOUTH_TAPER) - 0.05;
  }
  const ax = mx - dx * MOUTH_BACK, az = mz - dz * MOUTH_BACK, bx = wx + dx * MOUTH_AFTER, bz = wz + dz * MOUTH_AFTER, len = Math.hypot(bx - ax, bz - az);
  return { ax, az, bx, bz, mx, mz, n1x: n1[0]!, n1z: n1[1]!, n2x: n2[0]!, n2z: n2[1]!, lx, lz, r0, r1: Math.max(MOUTH_R1, r0 + 1), flare: Math.min(0.95, Math.max(0, ((wx - ax) * dx + (wz - az) * dz) / len)) }; // (the channel keeps its width until it is past the sea vertex, where the land beside it ends, then opens out)
}

const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Signed distance from world (x, z) to the channel (negative inside), the distance along it from the river end, and the distance without the river-end cut-off: the same maths as the shaders' `mouth()`. */
export function mouthSd(c: MouthChannel, x: number, z: number): { sd: number; along: number; cap: number } {
  const bax = c.bx - c.ax, baz = c.bz - c.az, L = Math.hypot(bax, baz), dx = bax / L, dz = baz / L, pax = x - c.ax, paz = z - c.az, d = pax * dx + paz * dz;
  const h = Math.min(1, Math.max(0, d / L)), r = c.r0 + (c.r1 - c.r0) * sstep(c.flare, 1, h), cap = Math.hypot(pax - dx * h * L, paz - dz * h * L) - r;
  const qx = x - c.mx, qz = z - c.mz, side = qx * c.lx + qz * c.lz, along = side >= 0 ? qx * c.n1x + qz * c.n1z : qx * c.n2x + qz * c.n2z;
  return { sd: Math.max(cap, MOUTH_OVERLAP * -1 - along), along, cap };
}
