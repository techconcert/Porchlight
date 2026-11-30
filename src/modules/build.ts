import { FLOOR_HEIGHT, GARAGE_W, QUAD, SIDEWALK_W } from '../config';

const cw = (m: number) => m / QUAD;
import type { States } from './select';
import { C, Kit, mid, P, SLOT, Tris, type Template, type V3 } from './kit';
import { roofCorner } from './roof';
import { chimney, wallArm, type CornerPost, type Opening } from './walls';

/**
 * Procedural modules, authored in a unit cell: X, Y span the quad (canonical corners
 * 0..3 at (0,0) (1,0) (1,1) (0,1), counter-clockwise), Z is height in cell units.
 * The renderer deforms them bilinearly onto real quads, then lifts by height.
 *
 * Every quad is cut into 4 quadrants, one per corner. A corner's quadrant is the
 * corner's share of the dual cell. "Arms" are the 4 half-lines from the cell centre to
 * the edge midpoints; they separate neighbouring quadrants and carry the walls.
 */
export { SLOT };
export type { Template };

const UP: V3 = [0, 0, 1];

export type { Opening } from './walls';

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
  /** Detail level: false = shingles, stones and timber; true = simplified slabs with baked colour. */
  lod?: boolean;
  /** Stable jitter seed (0..15) from the cell position. */
  seed?: number;
  /** Roof gable ends (see `RoofCtx.gable`). */
  gable?: number;
}

/** Building cell: walls where a full corner meets a lesser one, roofs over roof-level corners. */
export function buildingTemplate(c: States, variant: number, o: BuildingOpts = {}): Template {
  const T = new Tris();
  const doorArm = o.doorArm ?? -1, garageArm = o.garageArm ?? -1, blind = o.blind ?? 0, chimneyK = o.chimney ?? -1, ground = o.ground ?? false, work = o.work ?? 0;
  const gable = o.gable ?? 0, seed = o.seed ?? 0, lod = o.lod ?? false;
  const shop = (k: number) => ((work >> k) & 1) === 1;
  const kind = (i: number): Opening => (doorArm === i ? 'door' : garageArm === i ? 'garage' : (blind >> i) & 1 ? 'blind' : 'window');
  const isWall = (i: number) => { const a = c[i]!, b = c[(i + 1) % 4]!; return (a === 2 && b < 2) || (b === 2 && a < 2); };
  const K = new Kit(T);
  const allWalls = [0, 1, 2, 3].every(isWall);
  for (let i = 0; i < 4; i++) {
    if (!isWall(i)) continue;
    const a = c[i]!, owner = a === 2 ? i : (i + 1) % 4, other = a === 2 ? (i + 1) % 4 : i;
    // Centre end: a half post on a straight run, the one corner post where two walls turn.
    const next = isWall((i + 1) % 4), opp = isWall((i + 2) % 4);
    // One post per junction: a corner post where two walls turn; on a straight run the lower-numbered of the two arms owns it.
    const prev = isWall((i + 3) % 4);
    const post: CornerPost = allWalls ? (i === 0 ? 'full' : 'none') : next ? 'full' : opp && i < 2 ? 'full' : 'none';
    wallArm(K, { arm: i, owner, other, variant, kind: kind(i), ground, shop: shop(owner), lod, seed, post, flush: next || prev || opp });
  }
  for (let k = 0; k < 4; k++) {
    if (c[k] !== 1) continue;
    const eaveS = c[(k + 1) % 4] === 0 && !((gable >> k) & 1), arm = eaveS ? k : (k + 3) % 4;
    const hasChimney = k === chimneyK && (c[(k + 1) % 4] === 0 || c[(k + 3) % 4] === 0);
    const r = roofCorner(K, c, k, { lod, seed, gable, blind, chimney: hasChimney }, ((blind >> arm) & 1) === 1);
    if (hasChimney) {
      const [x, y] = r.xy(0.38, 0.38);
      chimney(K, x, y, r.hf(0.38, 0.38) * FLOOR_HEIGHT - 0.14, r.hf(0.38, 0.38) * FLOOR_HEIGHT + 0.36, lod);
    }
  }
  return T.done();
}

const ARC_N = 6; // segments in a rounded curb quarter circle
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
    if (a && b) {
      // Outer side of a bend (or a dead end): the curb and sidewalk follow a quarter circle round the road vertex,
      // radius = half an edge (tangent to the straight curbs of the neighbouring quads at both edge midpoints).
      const sw = nA === 1 || nB === 1, z = sw ? SIDEWALK_Z : CURB_Z, slot = sw ? SLOT.SIDEWALK : SLOT.CURB;
      const rin = 1 - w, arc = (i: number, r: number, zz: number) => { const th = (Math.PI / 2) * (i / ARC_N); return pt(r * Math.cos(th), r * Math.sin(th), zz); };
      const radial = (i: number): V3 => { const th = (Math.PI / 2) * ((i + 0.5) / ARC_N); return [dS[0] * Math.cos(th) + dT[0] * Math.sin(th), dS[1] * Math.cos(th) + dT[1] * Math.sin(th), 0]; };
      for (let i = 0; i < ARC_N; i++) {
        T.tri(pt(0, 0, ROAD_Z), arc(i, 1, ROAD_Z), arc(i + 1, 1, ROAD_Z), SLOT.ROAD, UP);
        T.face([arc(i, 1, z), arc(i + 1, 1, z), arc(i + 1, rin, z), arc(i, rin, z)], slot, UP);
        T.face([arc(i, rin, ROAD_Z), arc(i + 1, rin, ROAD_Z), arc(i + 1, rin, z), arc(i, rin, z)], slot, neg(radial(i)));
        if (nA === 0 || nB === 0) T.face([arc(i, 1, 0), arc(i + 1, 1, 0), arc(i + 1, 1, z), arc(i, 1, z)], SLOT.CURB, radial(i));
      }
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
      // Concave bend: fill the curb corner at the cell centre, its inner corner rounded by a quarter circle.
      const d = strip(nD), e = 1 - w, rr = 0.6 * w, cc = e + rr;
      const ring: [number, number][] = [];
      for (let i = 0; i <= ARC_N / 2; i++) { const th = Math.PI + ((Math.PI / 2) * i) / (ARC_N / 2); ring.push([cc + rr * Math.cos(th), cc + rr * Math.sin(th)]); }
      const top = (q: [number, number]) => pt(q[0], q[1], d.z), foot = (q: [number, number]) => pt(q[0], q[1], ROAD_Z);
      for (let i = 0; i + 1 < ring.length; i++) {
        T.tri(pt(1, 1, d.z), top(ring[i]!), top(ring[i + 1]!), d.slot, UP);
        const mx = (ring[i]![0] + ring[i + 1]![0]) / 2 - cc, my = (ring[i]![1] + ring[i + 1]![1]) / 2 - cc;
        T.face([foot(ring[i]!), foot(ring[i + 1]!), top(ring[i + 1]!), top(ring[i]!)], d.slot, [dS[0] * mx + dT[0] * my, dS[1] * mx + dT[1] * my, 0]);
      }
      const first = ring[0]!, last = ring[ring.length - 1]!;
      T.tri(pt(1, 1, d.z), top(last), pt(1, e, d.z), d.slot, UP);
      T.tri(pt(1, 1, d.z), pt(e, 1, d.z), top(first), d.slot, UP);
      T.face([foot(last), pt(1, e, ROAD_Z), pt(1, e, d.z), top(last)], d.slot, neg(dT));
      T.face([foot(first), pt(e, 1, ROAD_Z), pt(e, 1, d.z), top(first)], d.slot, neg(dS));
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
