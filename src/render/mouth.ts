import type { Grid } from '../grid/grid';
import { QUAD } from '../config';

/**
 * River mouths (v3 #38): the channel a river opens in the shore and the sea. Each mouth is a rounded trapezoid, a capsule whose radius grows seaward, that starts on the edges of the river vertex to its two land neighbours
 * (where the river tile ends and the mouth cell begins) and is as wide there as the river's water. render/sea.ts draws it as part of the coast: its distance field is combined with the land's shore distance, so the shore plane,
 * the beach, the foam and the seabed all wrap round its edges as they do round the coastline. The tests read it through `mouthSd`. Pure: no Three.js.
 */
export interface MouthChannel {
  /** Axis start (a little before the cut-off lines) and end, world (x, z). */
  ax: number; az: number; bx: number; bz: number;
  /** The river vertex (the apex of the cut-off), the unit normals (pointing out to sea) of the two lines from it to the midpoints of its edges to the land neighbours (the river tile ends along them), and the unit lateral direction that tells which line applies. */
  mx: number; mz: number; n1x: number; n1z: number; n2x: number; n2z: number; lx: number; lz: number;
  /** Radius at the start (half the river's width: the channel's edge is the waterline), at the seaward end, and the fraction of the axis where the opening-out begins. */
  r0: number; r1: number; flare: number;
}
/** How far the axis runs back from the cut-off, and on past the sea vertex; how far the channel overlaps the river's water at its start (world units; more than a texel of the shore plane's cut-out mask, so the mask's staircase along the cut never leaves dry shore showing); the widest radius out at sea. */
export const MOUTH_BACK = 1.2, MOUTH_AFTER = 1.3, MOUTH_OVERLAP = 0.3, MOUTH_R1 = QUAD * 0.86, MOUTH_R_DEFAULT = QUAD * 0.5;

/** The channel of the river vertex v opening into the sea vertex w (a grid edge): it starts on the river vertex's two edges to its land neighbours (the quad edges between the river tile and the two mouth cells), spans the river's water there (from one edge midpoint to the other). */
export function mouthChannel(g: Grid, v: number, w: number): MouthChannel {
  const P = g.positions, vx = P[v * 2]!, vz = -P[v * 2 + 1]!, wx = P[w * 2]!, wz = -P[w * 2 + 1]!, l = Math.hypot(wx - vx, wz - vz), dx = (wx - vx) / l, dz = (wz - vz) / l;
  const lx = -dz, lz = dx;
  let r0 = MOUTH_R_DEFAULT, off = 0, n1 = [dx, dz], n2 = [dx, dz];
  // The water's edge on each side: the midpoint of the edge from v to its lateral neighbour in each of the two quads that hold the edge v-w.
  const arms = g.vertexQuads[v]!.filter((q) => [0, 1, 2, 3].some((k) => g.quads[q * 4 + k] === w)).map((q) => {
    const k = [0, 1, 2, 3].find((j) => g.quads[q * 4 + j] === v)!, n = [g.quads[q * 4 + (k + 1) % 4]!, g.quads[q * 4 + (k + 3) % 4]!].find((u) => u !== w)!;
    return [(P[n * 2]! - P[v * 2]!) / 2, -(P[n * 2 + 1]! - P[v * 2 + 1]!) / 2]; // (midpoint minus v)
  });
  if (arms.length === 2) {
    const [a1, a2] = arms[0]![0]! * lx + arms[0]![1]! * lz > 0 ? [arms[0]!, arms[1]!] : [arms[1]!, arms[0]!];
    const normal = (a: number[]) => { const ul = Math.hypot(a[0]!, a[1]!); let nx = a[1]! / ul, nz = -a[0]! / ul; if (nx * dx + nz * dz < 0) { nx = -nx; nz = -nz; } return [nx, nz]; };
    n1 = normal(a1!); n2 = normal(a2!);
    const l1 = a1![0]! * lx + a1![1]! * lz, l2 = a2![0]! * lx + a2![1]! * lz;
    r0 = (l1 - l2) / 2; off = (l1 + l2) / 2;
  }
  const cx = vx + lx * off, cz = vz + lz * off, ax = cx - dx * MOUTH_BACK, az = cz - dz * MOUTH_BACK, len0 = (wx - cx) * dx + (wz - cz) * dz + MOUTH_AFTER, bx = cx + dx * len0, bz = cz + dz * len0, len = MOUTH_BACK + len0;
  return { ax, az, bx, bz, mx: vx, mz: vz, n1x: n1[0]!, n1z: n1[1]!, n2x: n2[0]!, n2z: n2[1]!, lx, lz, r0, r1: Math.max(MOUTH_R1, r0 + 1), flare: Math.min(0.95, Math.max(0, ((wx - ax) * dx + (wz - az) * dz) / len)) }; // (the channel keeps its width until it is past the sea vertex, where the land beside it ends, then opens out)
}

const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Signed distance from world (x, z) to the channel (negative inside), the distance along it from the river end, and the distance without the river-end cut-off: the same maths as the shaders' `mouth()`. */
export function mouthSd(c: MouthChannel, x: number, z: number): { sd: number; along: number; cap: number } {
  const bax = c.bx - c.ax, baz = c.bz - c.az, L = Math.hypot(bax, baz), dx = bax / L, dz = baz / L, pax = x - c.ax, paz = z - c.az, d = pax * dx + paz * dz;
  const h = Math.min(1, Math.max(0, d / L)), r = c.r0 + (c.r1 - c.r0) * sstep(c.flare, 1, h), cap = Math.hypot(pax - dx * h * L, paz - dz * h * L) - r;
  const qx = x - c.mx, qz = z - c.mz, side = qx * c.lx + qz * c.lz, along = side >= 0 ? qx * c.n1x + qz * c.n1z : qx * c.n2x + qz * c.n2z;
  return { sd: Math.max(cap, -MOUTH_OVERLAP - along), along, cap };
}
