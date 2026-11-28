import { ROOF_RISE } from '../config';
import type { States } from './select';

/**
 * Procedural modules, authored in a unit cell: X, Y span the quad (canonical corners
 * 0..3 at (0,0) (1,0) (1,1) (0,1), counter-clockwise), Z is height in cell units.
 * The renderer deforms them bilinearly onto real quads, then lifts by height.
 *
 * Every quad is cut into 4 quadrants, one per corner. A corner's quadrant is the
 * corner's share of the dual cell. "Arms" are the 4 half-lines from the cell centre to
 * the edge midpoints; they separate neighbouring quadrants and carry the walls.
 */
export const SLOT = {
  WALL: 0, // + canonical corner (0..3): wall colour of that corner's vertex
  ROOF: 4, // + canonical corner (0..3)
  TRIM: 8, GLASS: 9, DOOR: 10, SHUTTER: 11, CHIMNEY: 12, ROAD: 13, SIDEWALK: 14, CURB: 15,
} as const;

export interface Template {
  /** 3 vertices per triangle, xyz each. */
  pos: Float32Array;
  /** One slot per triangle. */
  slot: Uint8Array;
}

type V3 = [number, number, number];
const P: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
const C: [number, number] = [0.5, 0.5];
const mid = (i: number): [number, number] => [(P[i]![0] + P[(i + 1) % 4]![0]) / 2, (P[i]![1] + P[(i + 1) % 4]![1]) / 2];
const UP: V3 = [0, 0, 1];

class Tris {
  pos: number[] = [];
  slot: number[] = [];

  /** Quad (any vertex order, planar) wound so its normal faces `dir`. */
  face(pts: V3[], slot: number, dir: V3): void {
    const [a, b, c, d] = pts as [V3, V3, V3, V3];
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    const flip = n[0]! * dir[0] + n[1]! * dir[1] + n[2]! * dir[2] < 0;
    const order = flip ? [a, c, b, a, d, c] : [a, b, c, a, c, d];
    for (const p of order) this.pos.push(p[0], p[1], p[2]);
    this.slot.push(slot, slot);
  }

  tri(a: V3, b: V3, c: V3, slot: number, dir: V3): void {
    this.face([a, b, c, c], slot, dir);
    this.pos.length -= 9; // drop the degenerate second triangle
    this.slot.length -= 1;
  }

  /** Axis-aligned box; skips the bottom (if on the floor) and the face looking along `skip`. */
  box(lo: V3, hi: V3, slot: number, skip?: V3): void {
    const [x0, y0, z0] = lo, [x1, y1, z1] = hi;
    const f = (pts: V3[], dir: V3) => {
      if (skip && dir[0] === skip[0] && dir[1] === skip[1] && dir[2] === skip[2]) return;
      this.face(pts, slot, dir);
    };
    f([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], UP);
    if (z0 > 0) f([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1]);
    f([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0]);
    f([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0]);
    f([[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], [-1, 0, 0]);
    f([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [1, 0, 0]);
  }

  done(): Template {
    return { pos: Float32Array.from(this.pos), slot: Uint8Array.from(this.slot) };
  }
}

/** A wall on arm i, owned (coloured) by canonical corner `owner`, facing the quadrant `other`. */
function wall(T: Tris, arm: number, owner: number, other: number, variant: number, door: boolean): void {
  const M = mid(arm);
  const L = 0.5;
  const ux = (M[0] - C[0]) / L, uy = (M[1] - C[1]) / L;
  const qc = (k: number) => [(P[k]![0] + C[0]) / 2, (P[k]![1] + C[1]) / 2];
  let nx = qc(other)[0]! - qc(owner)[0]!, ny = qc(other)[1]! - qc(owner)[1]!;
  const nl = Math.hypot(nx, ny);
  nx /= nl;
  ny /= nl;
  const wp = (s: number, o: number, z: number): V3 => [C[0] + ux * s + nx * o, C[1] + uy * s + ny * o, z];
  const N: V3 = [nx, ny, 0], U: V3 = [ux, uy, 0];
  const neg = (v: V3): V3 => [-v[0], -v[1], -v[2]];
  const slot = SLOT.WALL + owner;
  const box = (s0: number, s1: number, o0: number, o1: number, z0: number, z1: number, sl: number) => {
    const a = wp(s0, o0, z0), b = wp(s1, o1, z1);
    T.box([Math.min(a[0], b[0]), Math.min(a[1], b[1]), z0], [Math.max(a[0], b[0]), Math.max(a[1], b[1]), z1], sl, neg(N));
  };

  // Opening: [s1,s2] x [z0,z1], recessed by `depth`.
  let s1 = 0.15, s2 = 0.35, z0 = 0.38, z1 = 0.76;
  if (door) [s1, s2, z0, z1] = [0.15, 0.35, 0, 0.62];
  else if (variant === 1) [s1, s2, z0, z1] = [0.17, 0.33, 0.34, 0.76];
  else if (variant === 2) [s1, s2, z0, z1] = [0.12, 0.38, 0.4, 0.7];
  const depth = 0.04;
  T.face([wp(0, 0, 0), wp(s1, 0, 0), wp(s1, 0, 1), wp(0, 0, 1)], slot, N);
  T.face([wp(s2, 0, 0), wp(L, 0, 0), wp(L, 0, 1), wp(s2, 0, 1)], slot, N);
  if (z0 > 0) T.face([wp(s1, 0, 0), wp(s2, 0, 0), wp(s2, 0, z0), wp(s1, 0, z0)], slot, N);
  T.face([wp(s1, 0, z1), wp(s2, 0, z1), wp(s2, 0, 1), wp(s1, 0, 1)], slot, N);
  T.face([wp(s1, -depth, z0), wp(s2, -depth, z0), wp(s2, -depth, z1), wp(s1, -depth, z1)], door ? SLOT.DOOR : SLOT.GLASS, N);
  T.face([wp(s1, 0, z0), wp(s1, -depth, z0), wp(s1, -depth, z1), wp(s1, 0, z1)], slot, U);
  T.face([wp(s2, 0, z0), wp(s2, -depth, z0), wp(s2, -depth, z1), wp(s2, 0, z1)], slot, neg(U));
  if (z0 > 0) T.face([wp(s1, 0, z0), wp(s2, 0, z0), wp(s2, -depth, z0), wp(s1, -depth, z0)], slot, UP);
  T.face([wp(s1, 0, z1), wp(s2, 0, z1), wp(s2, -depth, z1), wp(s1, -depth, z1)], slot, [0, 0, -1]);

  // Details, one per variant.
  if (door) {
    if (variant === 0) box(0.12, 0.38, 0, 0.025, 0.62, 0.69, SLOT.TRIM);
    else if (variant === 1) box(0.11, 0.39, 0, 0.07, 0, 0.04, SLOT.TRIM);
    else T.face([wp(0.09, 0, 0.74), wp(0.41, 0, 0.74), wp(0.41, 0.13, 0.66), wp(0.09, 0.13, 0.66)], SLOT.ROOF + owner, [nx, ny, 1]);
  } else if (variant === 1) {
    box(0.1, 0.16, 0, 0.025, 0.34, 0.76, SLOT.SHUTTER);
    box(0.34, 0.4, 0, 0.025, 0.34, 0.76, SLOT.SHUTTER);
  } else if (variant === 2) {
    box(0.1, 0.4, 0, 0.035, 0.36, 0.4, SLOT.TRIM);
  }
}

/** Roof over quadrant k: dips to the eave at arms that border empty space, else stays at the ridge. */
function roof(T: Tris, c: States, k: number): { pt: (s: number, t: number) => [number, number]; hAt: (s: number, t: number) => number } {
  const A = P[k]!, Ma = mid(k), Mb = mid((k + 3) % 4);
  const pt = (s: number, t: number): [number, number] => [A[0] + s * (Ma[0] - A[0]) + t * (Mb[0] - A[0]), A[1] + s * (Ma[1] - A[1]) + t * (Mb[1] - A[1])];
  const wa = c[(k + 1) % 4] === 0, wb = c[(k + 3) % 4] === 0;
  const hAt = (s: number, t: number) => ROOF_RISE * Math.min(wa ? 1 - s : 1, wb ? 1 - t : 1);
  const v = (s: number, t: number, h: number): V3 => [...pt(s, t), h];
  const [A3, B, Cc, D] = [v(0, 0, ROOF_RISE), v(1, 0, wa ? 0 : ROOF_RISE), v(1, 1, wa || wb ? 0 : ROOF_RISE), v(0, 1, wb ? 0 : ROOF_RISE)];
  T.tri(A3, B, Cc, SLOT.ROOF + k, UP);
  T.tri(A3, Cc, D, SLOT.ROOF + k, UP);
  return { pt, hAt };
}

/** Building cell: walls where a full corner meets a lesser one, roofs over roof-level corners. */
export function buildingTemplate(c: States, variant: number, door: boolean): Template {
  const T = new Tris();
  let first = true;
  for (let i = 0; i < 4; i++) {
    const a = c[i]!, b = c[(i + 1) % 4]!;
    if (a === 2 && b < 2) wall(T, i, i, (i + 1) % 4, variant, door && first), (first = false);
    else if (b === 2 && a < 2) wall(T, i, (i + 1) % 4, i, variant, door && first), (first = false);
  }
  let chimney = variant === 1, finial = variant === 2;
  for (let k = 0; k < 4; k++) {
    if (c[k] !== 1) continue;
    const { pt, hAt } = roof(T, c, k);
    if (c[(k + 1) % 4] !== 0 && c[(k + 3) % 4] !== 0) continue; // no clutter on flat tops
    if (finial) {
      finial = false;
      const [x, y] = pt(0.12, 0.12), r = 0.03;
      T.box([x - r, y - r, hAt(0.12, 0.12) - 0.03], [x + r, y + r, ROOF_RISE + 0.07], SLOT.TRIM);
    }
    if (chimney) {
      chimney = false;
      const [x, y] = pt(0.38, 0.38), r = 0.04;
      T.box([x - r, y - r, hAt(0.38, 0.38) - 0.06], [x + r, y + r, ROOF_RISE + 0.1], SLOT.CHIMNEY);
    }
  }
  return T.done();
}

const ROAD_Z = 0.02, SIDEWALK_Z = 0.07, CURB_Z = 0.06, SIDEWALK_W = 0.16, CURB_W = 0.08;

/** Ground slot: road surface over road corners, with sidewalk (beside houses) or curb (beside empty) strips. */
export function groundTemplate(s: States): Template {
  const T = new Tris();
  for (let k = 0; k < 4; k++) {
    if (s[k] !== 2) continue;
    const A = P[k]!, Ma = mid(k), Mb = mid((k + 3) % 4);
    const pt = (u: number, t: number, z: number): V3 => [A[0] + u * (Ma[0] - A[0]) + t * (Mb[0] - A[0]), A[1] + u * (Ma[1] - A[1]) + t * (Mb[1] - A[1]), z];
    const dS: V3 = [Math.sign(Ma[0] - A[0]), Math.sign(Ma[1] - A[1]), 0], dT: V3 = [Math.sign(Mb[0] - A[0]), Math.sign(Mb[1] - A[1]), 0];
    const neg = (v: V3): V3 => [-v[0], -v[1], -v[2]];
    T.face([pt(0, 0, ROAD_Z), pt(1, 0, ROAD_Z), pt(1, 1, ROAD_Z), pt(0, 1, ROAD_Z)], SLOT.ROAD, UP);

    const nA = s[(k + 1) % 4]!, nB = s[(k + 3) % 4]!, nD = s[(k + 2) % 4]!;
    const strip = (n: number) => ({ w: (n === 1 ? SIDEWALK_W : CURB_W) / 0.5, z: n === 1 ? SIDEWALK_Z : CURB_Z, slot: n === 1 ? SLOT.SIDEWALK : SLOT.CURB });
    const a = nA !== 2 ? strip(nA) : null, b = nB !== 2 ? strip(nB) : null;
    const sa = a ? 1 - a.w : 1, tb = b ? 1 - b.w : 1;
    if (a) {
      T.face([pt(sa, 0, a.z), pt(1, 0, a.z), pt(1, 1, a.z), pt(sa, 1, a.z)], a.slot, UP);
      T.face([pt(sa, 0, ROAD_Z), pt(sa, tb, ROAD_Z), pt(sa, tb, a.z), pt(sa, 0, a.z)], a.slot, neg(dS));
      if (nA === 0) T.face([pt(1, 0, 0), pt(1, 1, 0), pt(1, 1, a.z), pt(1, 0, a.z)], SLOT.CURB, dS);
    }
    if (b) {
      T.face([pt(0, tb, b.z), pt(sa, tb, b.z), pt(sa, 1, b.z), pt(0, 1, b.z)], b.slot, UP);
      T.face([pt(0, tb, ROAD_Z), pt(sa, tb, ROAD_Z), pt(sa, tb, b.z), pt(0, tb, b.z)], b.slot, neg(dT));
      if (nB === 0) T.face([pt(0, 1, 0), pt(1, 1, 0), pt(1, 1, b.z), pt(0, 1, b.z)], SLOT.CURB, dT);
    }
    if (!a && !b && nD !== 2) {
      // Diagonal pocket: fill the curb corner at the cell centre.
      const d = strip(nD), e = 1 - d.w;
      T.face([pt(e, e, d.z), pt(1, e, d.z), pt(1, 1, d.z), pt(e, 1, d.z)], d.slot, UP);
      T.face([pt(e, e, ROAD_Z), pt(e, 1, ROAD_Z), pt(e, 1, d.z), pt(e, e, d.z)], d.slot, neg(dS));
      T.face([pt(e, e, ROAD_Z), pt(1, e, ROAD_Z), pt(1, e, d.z), pt(e, e, d.z)], d.slot, neg(dT));
    }
  }
  return T.done();
}
