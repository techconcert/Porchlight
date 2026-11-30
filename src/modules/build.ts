import { DOOR_H, DOOR_W, FLOOR_HEIGHT, GARAGE_H, GARAGE_W, QUAD, ROOF_RISE, SIDEWALK_W, WINDOW_H, WINDOW_SILL, WINDOW_W } from '../config';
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
  /** Ground shade beside walls: vertex Z encodes occlusion (0.02 = none, 0.03 = full). */
  SKIRT: 16, LINE: 17,
  /** Window glass of a workplace (lights up and closes on its own schedule) and shop awning. */
  SHOPGLASS: 18, AWNING: 19,
  /** Garage door panel. */
  GARAGE: 20,
  /** Raised cream ribs on a garage door (kept when twisted quads drop other trim). */
  RIB: 21,
} as const;

const AO_Z = 0.2;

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

/** What a wall carries: windows, the front door, or a garage door. `blind` walls (facing another building) get no opening at all. */
export type Opening = 'window' | 'door' | 'garage' | 'blind';

const cw = (m: number) => m / QUAD, fz = (m: number) => m / FLOOR_HEIGHT;
/** Openings are centred on s = 0.25 of the arm (half-widths and heights in cell units). */
const DOOR_S = cw(DOOR_W) / 2, GARAGE_S = cw(GARAGE_W) / 2, DOOR_Z = fz(DOOR_H), GARAGE_Z = fz(GARAGE_H);

/** A wall on arm i, owned (coloured) by canonical corner `owner`, facing the quadrant `other`. */
function wall(T: Tris, arm: number, owner: number, other: number, variant: number, kind: Opening, ground: boolean, shop: boolean): void {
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

  const door = kind === 'door', garage = kind === 'garage';
  const wz0 = fz(WINDOW_SILL), wz1 = fz(WINDOW_SILL + WINDOW_H), uz0 = 0.37, uz1 = uz0 + fz(WINDOW_H); // ground-floor windows end at the door head
  const ww = cw(WINDOW_W) / 2;
  // Opening: [s1,s2] x [z0,z1], recessed by `depth`.
  let s1 = 0.25 - ww, s2 = 0.25 + ww, z0 = ground ? wz0 : uz0, z1 = ground ? wz1 : uz1;
  const front = ground && shop && kind === 'window'; // shopfront: one wide window
  if (door) [s1, s2, z0, z1] = [0.25 - DOOR_S, 0.25 + DOOR_S, 0, DOOR_Z];
  else if (garage) [s1, s2, z0, z1] = [0.25 - GARAGE_S, 0.25 + GARAGE_S, 0, GARAGE_Z];
  else if (front) [s1, s2, z0, z1] = [0.07, 0.43, fz(0.4 * WINDOW_SILL), DOOR_Z];
  else if (variant === 1) [s1, s2] = [0.25 - ww * 0.8, 0.25 + ww * 0.8];
  else if (variant === 2) [s1, s2, z1] = [0.25 - ww * 1.15, 0.25 + ww * 1.15, z1 - 0.03];
  const depth = 0.04;
  // Ground walls get a cut at AO_Z so the baked contact shade stays in the bottom of the wall.
  const wq = (a: number, b: number, za: number, zb: number) => {
    const cut = ground && za < AO_Z && zb > AO_Z;
    if (cut) T.face([wp(a, 0, za), wp(b, 0, za), wp(b, 0, AO_Z), wp(a, 0, AO_Z)], slot, N);
    T.face([wp(a, 0, cut ? AO_Z : za), wp(b, 0, cut ? AO_Z : za), wp(b, 0, zb), wp(a, 0, zb)], slot, N);
  };
  if (kind === 'blind') wq(0, L, 0, 1);
  else {
    wq(0, s1, 0, 1);
    wq(s2, L, 0, 1);
    if (z0 > 0) wq(s1, s2, 0, z0);
    T.face([wp(s1, 0, z1), wp(s2, 0, z1), wp(s2, 0, 1), wp(s1, 0, 1)], slot, N);
    T.face([wp(s1, -depth, z0), wp(s2, -depth, z0), wp(s2, -depth, z1), wp(s1, -depth, z1)], door ? SLOT.DOOR : garage ? SLOT.GARAGE : shop ? SLOT.SHOPGLASS : SLOT.GLASS, N);
    T.face([wp(s1, 0, z0), wp(s1, -depth, z0), wp(s1, -depth, z1), wp(s1, 0, z1)], slot, U);
    T.face([wp(s2, 0, z0), wp(s2, -depth, z0), wp(s2, -depth, z1), wp(s2, 0, z1)], slot, neg(U));
    if (z0 > 0) T.face([wp(s1, 0, z0), wp(s2, 0, z0), wp(s2, -depth, z0), wp(s1, -depth, z0)], slot, UP);
    T.face([wp(s1, 0, z1), wp(s2, 0, z1), wp(s2, -depth, z1), wp(s1, -depth, z1)], slot, [0, 0, -1]);
  }
  if (ground) T.face([wp(0, 0, 0.03), wp(L, 0, 0.03), wp(L, 0.13, 0.02), wp(0, 0.13, 0.02)], SLOT.SKIRT, UP);

  // Details sit inset from the cell edges and are sunk into the wall (o < 0), so the quad
  // deformation cannot lift them off the wall face.
  const SINK = -0.03;
  if (door) {
    if (variant === 0) box(s1 - 0.01, s2 + 0.01, SINK, 0.025, DOOR_Z, DOOR_Z + 0.04, SLOT.TRIM);
    else if (variant === 1) box(s1 - 0.01, s2 + 0.01, SINK, 0.07, 0, 0.015, SLOT.TRIM);
    else box(s1 - 0.01, s2 + 0.01, SINK, 0.045, DOOR_Z, DOOR_Z + 0.05, SLOT.TRIM);
  } else if (garage) {
    // Lintel, jambs and three raised cream panel ribs.
    box(s1 - 0.01, s2 + 0.01, SINK, 0.03, GARAGE_Z, GARAGE_Z + 0.035, SLOT.TRIM);
    box(s1 - 0.012, s1, SINK, 0.03, 0, GARAGE_Z, SLOT.TRIM);
    box(s2, s2 + 0.012, SINK, 0.03, 0, GARAGE_Z, SLOT.TRIM);
    for (const f of [0.25, 0.5, 0.75]) box(s1, s2, -depth, -depth + 0.032, GARAGE_Z * f - 0.011, GARAGE_Z * f + 0.011, SLOT.RIB);
  } else if (front) {
    box(0.06, 0.44, SINK, 0.03, z0 - 0.04, z0, SLOT.TRIM);
  } else if (kind === 'window' && variant === 1) {
    box(s1 - 0.045, s1, SINK, 0.025, z0, z1, SLOT.SHUTTER);
    box(s2, s2 + 0.045, SINK, 0.025, z0, z1, SLOT.SHUTTER);
  } else if (kind === 'window' && variant === 2) {
    box(s1 - 0.005, s2 + 0.005, SINK, 0.035, z0 - 0.03, z0, SLOT.TRIM);
  }
  if (ground && shop && kind !== 'blind') {
    // Awning: a sloped sheet over the shopfront or door, with a cream valance and closed sides.
    const [a0, a1, top, low, out] = [0.08, 0.42, 0.6, 0.5, 0.14];
    T.face([wp(a0, SINK, top), wp(a1, SINK, top), wp(a1, out, low), wp(a0, out, low)], SLOT.AWNING, [nx * 0.4, ny * 0.4, 1]);
    T.face([wp(a0, out, low), wp(a1, out, low), wp(a1, out, low - 0.05), wp(a0, out, low - 0.05)], SLOT.TRIM, N);
    T.tri(wp(a0, SINK, top), wp(a0, out, low), wp(a0, SINK, low), SLOT.AWNING, neg(U));
    T.tri(wp(a1, SINK, top), wp(a1, out, low), wp(a1, SINK, low), SLOT.AWNING, U);
  }
}

/** Roof over quadrant k: dips to the eave at arms that border empty space, else stays at the ridge. */
function roof(T: Tris, c: States, k: number): { pt: (s: number, t: number) => [number, number]; hAt: (s: number, t: number) => number } {
  const A = P[k]!, Ma = mid(k), Mb = mid((k + 3) % 4);
  const pt = (s: number, t: number): [number, number] => [A[0] + s * (Ma[0] - A[0]) + t * (Mb[0] - A[0]), A[1] + s * (Ma[1] - A[1]) + t * (Mb[1] - A[1])];
  const wa = c[(k + 1) % 4] === 0, wb = c[(k + 3) % 4] === 0;
  const hAt = (s: number, t: number) => ROOF_RISE * Math.min(wa ? 1 - s : 1, wb ? 1 - t : 1);
  const v = (s: number, t: number, h: number): V3 => [...pt(s, t), h];
  const [A3, B, Cc, D] = [v(0, 0, ROOF_RISE), v(1, 0, wa ? 0 : ROOF_RISE), v(1, 1, wa || wb || c[(k + 2) % 4] === 0 ? 0 : ROOF_RISE), v(0, 1, wb ? 0 : ROOF_RISE)];
  T.tri(A3, B, Cc, SLOT.ROOF + k, UP);
  T.tri(A3, Cc, D, SLOT.ROOF + k, UP);
  return { pt, hAt };
}

export interface BuildingOpts {
  /** Canonical arm that holds the door, or -1. */
  doorArm?: number;
  /** Canonical arm that holds the garage door, or -1. */
  garageArm?: number;
  /** Bit i set: arm i faces another building closely, so it gets no windows. */
  blind?: number;
  /** Canonical roof corner that carries the chimney, or -1. */
  chimney?: number;
  /** Ground floor: contact shade at the wall base. */
  ground?: boolean;
  /** Bit k set: canonical corner k belongs to a workplace (shop windows; shopfront and awning on the ground floor). */
  work?: number;
}

/** Building cell: walls where a full corner meets a lesser one, roofs over roof-level corners. */
export function buildingTemplate(c: States, variant: number, o: BuildingOpts = {}): Template {
  const T = new Tris();
  const doorArm = o.doorArm ?? -1, garageArm = o.garageArm ?? -1, blind = o.blind ?? 0, chimney = o.chimney ?? -1, ground = o.ground ?? false, work = o.work ?? 0;
  const shop = (k: number) => ((work >> k) & 1) === 1;
  const kind = (i: number): Opening => (doorArm === i ? 'door' : garageArm === i ? 'garage' : (blind >> i) & 1 ? 'blind' : 'window');
  for (let i = 0; i < 4; i++) {
    const a = c[i]!, b = c[(i + 1) % 4]!;
    if (a === 2 && b < 2) wall(T, i, i, (i + 1) % 4, variant, kind(i), ground, shop(i));
    else if (b === 2 && a < 2) wall(T, i, (i + 1) % 4, i, variant, kind(i), ground, shop((i + 1) % 4));
  }
  for (let k = 0; k < 4; k++) {
    if (c[k] !== 1) continue;
    const { pt, hAt } = roof(T, c, k);
    if (k === chimney && (c[(k + 1) % 4] === 0 || c[(k + 3) % 4] === 0)) {
      const [x, y] = pt(0.38, 0.38), r = 0.045;
      T.box([x - r, y - r, hAt(0.38, 0.38) - 0.06], [x + r, y + r, ROOF_RISE + 0.1], SLOT.CHIMNEY);
    }
  }
  return T.done();
}

const ROAD_Z = 0.02, SIDEWALK_Z = 0.07, CURB_Z = 0.06, STRIP_W = SIDEWALK_W;
/** The dropped-curb apron spans the garage door's width (c = 1 - 2s along the wall) plus a little. */
const APRON: [number, number] = [1 - 2 * (0.25 + cw(GARAGE_W) / 2) - 0.03, 1 - 2 * (0.25 - cw(GARAGE_W) / 2) + 0.03];

/**
 * Ground slot: road surface over road corners, with sidewalk (beside houses) or curb (beside
 * empty) strips of one constant width. Where both neighbours of a road corner are not road
 * (a bend or end), the edge is cut on the diagonal so it reads as one smooth line.
 * `lines` bit i marks canonical edge i (corner i to i+1) as carrying a dashed centre line.
 * `apron` bit i: a garage door on arm i, so the sidewalk strip beside it dips to the asphalt (a dropped curb).
 */
export function groundTemplate(s: States, lines = 0, apron = 0): Template {
  const T = new Tris();
  const w = STRIP_W / 0.5;
  for (let k = 0; k < 4; k++) {
    if (s[k] !== 2) continue;
    const A = P[k]!, Ma = mid(k), Mb = mid((k + 3) % 4);
    const pt = (u: number, t: number, z: number): V3 => [A[0] + u * (Ma[0] - A[0]) + t * (Mb[0] - A[0]), A[1] + u * (Ma[1] - A[1]) + t * (Mb[1] - A[1]), z];
    const dS: V3 = [Math.sign(Ma[0] - A[0]), Math.sign(Ma[1] - A[1]), 0], dT: V3 = [Math.sign(Mb[0] - A[0]), Math.sign(Mb[1] - A[1]), 0];
    const neg = (v: V3): V3 => [-v[0], -v[1], -v[2]];

    const nA = s[(k + 1) % 4]!, nB = s[(k + 3) % 4]!, nD = s[(k + 2) % 4]!;
    const strip = (n: number) => ({ z: n === 1 ? SIDEWALK_Z : CURB_Z, slot: n === 1 ? SLOT.SIDEWALK : SLOT.CURB });
    const a = nA !== 2 ? strip(nA) : null, b = nB !== 2 ? strip(nB) : null;
    const sa = 1 - w, tb = 1 - w;
    if (a && b) {
      const sw = nA === 1 || nB === 1, z = sw ? SIDEWALK_Z : CURB_Z, slot = sw ? SLOT.SIDEWALK : SLOT.CURB;
      const dD: V3 = [dS[0] + dT[0], dS[1] + dT[1], 0];
      T.tri(pt(0, 0, ROAD_Z), pt(1, 0, ROAD_Z), pt(0, 1, ROAD_Z), SLOT.ROAD, UP);
      T.face([pt(1, 0, z), pt(0, 1, z), pt(0, tb, z), pt(sa, 0, z)], slot, UP);
      T.face([pt(sa, 0, ROAD_Z), pt(0, tb, ROAD_Z), pt(0, tb, z), pt(sa, 0, z)], slot, neg(dD));
      if (nA === 0 || nB === 0) T.face([pt(1, 0, 0), pt(0, 1, 0), pt(0, 1, z), pt(1, 0, z)], SLOT.CURB, dD);
      continue;
    }
    T.face([pt(0, 0, ROAD_Z), pt(1, 0, ROAD_Z), pt(1, 1, ROAD_Z), pt(0, 1, ROAD_Z)], SLOT.ROAD, UP);
    // One strip beside the arm `arm` of this corner. c runs along the wall (0 at the edge midpoint), d across the strip (1 at the wall).
    const side = (isA: boolean, st: { z: number; slot: number }, n: number, arm: number) => {
      const at = (c: number, d: number, z: number) => (isA ? pt(d, c, z) : pt(c, d, z));
      const dc = isA ? dT : dS, dd = isA ? dS : dT, d0 = 1 - w, [c0, c1] = (apron >> arm) & 1 ? APRON : [0, 0];
      const flat = (ca: number, cb: number) => {
        if (cb - ca < 1e-6) return;
        T.face([at(ca, d0, st.z), at(cb, d0, st.z), at(cb, 1, st.z), at(ca, 1, st.z)], st.slot, UP);
        T.face([at(ca, d0, ROAD_Z), at(cb, d0, ROAD_Z), at(cb, d0, st.z), at(ca, d0, st.z)], st.slot, neg(dd));
      };
      if (!c1) flat(0, 1);
      else {
        flat(0, c0);
        flat(c1, 1);
        T.face([at(c0, d0, ROAD_Z), at(c1, d0, ROAD_Z), at(c1, 1, st.z), at(c0, 1, st.z)], SLOT.CURB, UP);
        T.tri(at(c0, d0, ROAD_Z), at(c0, d0, st.z), at(c0, 1, st.z), st.slot, dc);
        T.tri(at(c1, d0, ROAD_Z), at(c1, d0, st.z), at(c1, 1, st.z), st.slot, neg(dc));
      }
      if (n === 0) T.face(isA ? [pt(1, 0, 0), pt(1, 1, 0), pt(1, 1, st.z), pt(1, 0, st.z)] : [pt(0, 1, 0), pt(1, 1, 0), pt(1, 1, st.z), pt(0, 1, st.z)], SLOT.CURB, dd);
    };
    if (a) side(true, a, nA, k);
    if (b) side(false, b, nB, (k + 3) % 4);
    if (!a && !b && nD !== 2) {
      // Concave bend: fill the curb corner at the cell centre.
      const d = strip(nD), e = 1 - w;
      T.face([pt(e, e, d.z), pt(1, e, d.z), pt(1, 1, d.z), pt(e, 1, d.z)], d.slot, UP);
      T.face([pt(e, e, ROAD_Z), pt(e, 1, ROAD_Z), pt(e, 1, d.z), pt(e, e, d.z)], d.slot, neg(dS));
      T.face([pt(e, e, ROAD_Z), pt(1, e, ROAD_Z), pt(1, e, d.z), pt(e, e, d.z)], d.slot, neg(dT));
    }
  }
  // Dashed centre line: one dash on the cell's half of each flagged edge (the neighbour draws the other half).
  for (let i = 0; i < 4; i++) {
    if (!((lines >> i) & 1)) continue;
    const A = P[i]!, B = P[(i + 1) % 4]!, M = mid(i);
    const nx = (C[0] - M[0]) / 0.5, ny = (C[1] - M[1]) / 0.5, hw = 0.02;
    const at = (t: number, o: number): V3 => [A[0] + (B[0] - A[0]) * t + nx * o, A[1] + (B[1] - A[1]) * t + ny * o, ROAD_Z + 0.004];
    T.face([at(0.2, 0), at(0.8, 0), at(0.8, hw), at(0.2, hw)], SLOT.LINE, UP);
  }
  return T.done();
}
