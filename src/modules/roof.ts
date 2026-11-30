import { FLOOR_HEIGHT, QUAD, ROOF_RISE } from '../config';
import { clamp, Frame, Kit, mid, P, rnd, SLOT, type V3 } from './kit';
import type { States } from './select';
import { terraceCorner } from './terrace';

/**
 * Roofs. Each roof corner (a vertex's quadrant of the cell) is a height field over (s, t) in 0..1 from the
 * vertex (s = t = 0, the apex) to the cell centre; s = 1 and t = 1 are the dual-cell borders towards the
 * neighbours k+1 and k-1. Corner heights depend only on the corner states, so neighbouring pieces meet exactly.
 * A border towards empty space is an eave (height 0, slightly flared, with a small overhang); towards another
 * roof corner it is a ridge (height R, with a gentle sag between vertices).
 * Detail: individual shingles laid in overlapping courses on a darker deck, ridge and hip caps, fascia boards,
 * gable ends and occasional dormers. `lod` replaces all of it by the bare deck with baked colour variation.
 */
const RM = ROOF_RISE * FLOOR_HEIGHT; // roof rise in metres
const HALF = QUAD * 0.5; // metres per unit of s or t
const OV = 0.055 / HALF; // eave overhang in s/t units
const FLARE = 0.015, SAG = 0.012; // metres (gentle: the references flare a little, never a pagoda)
const COURSES = 5; // shingle courses (and columns) per quadrant side
const DR = 1 / COURSES;
const LOD_CELLS = 3; // baked tile cells per quadrant side in the light copy
const sq = (x: number) => x * x;

export interface RoofCtx {
  lod: boolean;
  /** Stable jitter seed (0..15 from the cell position). */
  seed: number;
  /** Bit k: corner k has a gable end on its s border; bit 4+k: on its t border. */
  gable: number;
  /** Bit i: arm i faces another building (no dormer window on that side). */
  blind: number;
  /** This corner owns the building's chimney (no dormer). */
  chimney: boolean;
  /** Bit k: the vertex of corner k is a terrace (a taller neighbour: flat cobble deck, never a slope). */
  terr: number;
  /** Per-corner roof rise multiplier (1 = ROOF_RISE); border heights use the mean of the two vertices so neighbours always meet. */
  rise?: readonly number[];
}

export interface RoofSurf {
  eaveS: boolean; eaveT: boolean; gA: boolean; gB: boolean; nA: boolean; nB: boolean;
  sMax: number; tMax: number;
  /** Flat terrace deck (height 0 everywhere). */
  terrace: boolean;
  xy(s: number, t: number): [number, number];
  /** Surface height in metres. */
  h(s: number, t: number): number;
  p3(s: number, t: number): V3;
}

const ONES = [1, 1, 1, 1] as const;

export function roofSurface(c: States, k: number, gable: number, terr = 0, rise: readonly number[] = ONES): RoofSurf {
  const k1 = (k + 1) % 4, k3 = (k + 3) % 4, k2 = (k + 2) % 4;
  const A = P[k]!, Ma = mid(k), Mb = mid(k3);
  const xy = (s: number, t: number): [number, number] => [(A[0] + s * (Ma[0] - A[0]) + t * (Mb[0] - A[0])) * QUAD, (A[1] + s * (Ma[1] - A[1]) + t * (Mb[1] - A[1])) * QUAD];
  if ((terr >> k) & 1) return { eaveS: false, eaveT: false, gA: false, gB: false, nA: false, nB: false, sMax: 1, tMax: 1, terrace: true, xy, h: () => 0, p3: (s, t) => [...xy(s, t), 0] };
  const gA = ((gable >> k) & 1) === 1, gB = ((gable >> (4 + k)) & 1) === 1;
  // A neighbour that is empty or a terrace deck (height 0) ends this roof in an eave; a taller wall never gets here (its neighbours are terraces).
  const low = (j: number) => c[j] === 0 || ((terr >> j) & 1) === 1;
  const nA = low(k1), nB = low(k3);
  const eaveS = nA && !gA, eaveT = nB && !gB;
  const fB = eaveS ? 0 : 1, fD = eaveT ? 0 : 1, fC = nA || nB || low(k2) ? 0 : 1;
  // Border ridge heights are symmetric functions of the two vertices that share the border (mean rise), so cells always meet.
  const ra = rise[k]!, rs = (ra + rise[k1]!) / 2, rt = (ra + rise[k3]!) / 2, rc = (ra + rise[k1]! + rise[k2]! + rise[k3]!) / 4;
  const h = (s: number, t: number) => {
    // A hip is a straight-edged pyramid (planar faces, straight hips); everything else a bilinear patch through the corner heights.
    let z = eaveS && eaveT ? RM * ra * Math.min(1 - s, 1 - t) : RM * ((1 - s) * (1 - t) * ra + s * (1 - t) * fB * rs + s * t * fC * rc + (1 - s) * t * fD * rt);
    // Flare fades out towards a border shared with another roof corner, which does not know about this eave.
    if (eaveS) z += FLARE * sq(clamp((s - 0.5) / 0.5)) * (nB ? 1 : 1 - t * t);
    if (eaveT) z += FLARE * sq(clamp((t - 0.5) / 0.5)) * (nA ? 1 : 1 - s * s);
    if (!nA) z -= SAG * s * s * sq(1 - clamp(t));
    if (!nB) z -= SAG * t * t * sq(1 - clamp(s));
    return z;
  };
  return { eaveS, eaveT, gA, gB, nA, nB, sMax: nA ? 1 + OV : 1, tMax: nB ? 1 + OV : 1, terrace: false, xy, h, p3: (s, t) => [...xy(s, t), h(s, t)] };
}

type Surf3 = (along: number, across: number) => V3;

/**
 * One chunky slate shingle on a surface: a thick tile with soft rounded lower corners whose lower edge lifts off the
 * surface (so each course laps over the one below), with a thick front edge, mild per-tile jitter in tone, size and
 * tilt, and baked occlusion at its top edge (under the course above). `along` runs down the slope, `across` is
 * sideways; `lim` optionally caps `across` as a function of `along` (clips tiles cleanly at a hip).
 */
function tile(K: Kit, S3: Surf3, slot: number, id: number, bot: number, top: number, a0: number, a1: number, zRef: number, sunk = 0.004, lim?: (along: number) => number, even = false): void {
  const r = (n: number) => rnd(id, n);
  const w = a1 - a0, g = 0.06 * w;
  const x0 = a0 + g + (r(1) - 0.5) * 0.03 * w, x1 = a1 - g + (r(2) - 0.5) * 0.03 * w;
  const bb = even ? bot : bot + (r(3) - 0.5) * 0.05 * (bot - top), len = bb - top;
  if (len < 0.03 || x1 - x0 < 0.02) return;
  const dd = S3(bb, (x0 + x1) / 2), ee = S3(top, (x0 + x1) / 2);
  const ks = clamp(Math.hypot(dd[0] - ee[0], dd[1] - ee[1], dd[2] - ee[2]) / 0.25, 0.4, 1); // small tiles (dormers) are thinner
  const lb = (0.02 + 0.008 * r(4)) * ks, yaw = (r(5) - 0.5) * 0.008 * ks, xc = (x0 + x1) / 2;
  sunk *= ks;
  const base = 0.84 + 0.32 * r(6);
  const wd = x1 - x0;
  // Outline from the top edge down the right side, round the lower corners, and up the left side: [across, along fraction down (0 top .. 1 bottom), lift factor, shade factor].
  const ring: [number, number, number, number][] = [
    [x0, 0, -0.2, 0.8], [x1, 0, -0.2, 0.8],
    [x1, 0.62, 0.35, 0.95], [x1 - 0.1 * wd, 0.9, 0.8, 1.0], [x1 - 0.3 * wd, 1, 1, 1.06],
    [x0 + 0.3 * wd, 1, 1, 1.06], [x0 + 0.1 * wd, 0.9, 0.8, 1.0], [x0, 0.62, 0.35, 0.95],
  ];
  const P3: V3[] = [], sh: number[] = [];
  for (const [x, f, lf, hs] of ring) {
    const y = top + f * len, xx = lim ? Math.min(x, lim(y)) : x;
    const p = S3(y, xx);
    P3.push([p[0], p[1], p[2] + lb * lf + yaw * (xx - xc) / (w || 1) + (lf < 0 ? -sunk * 0 : 0)]);
    sh.push(base * hs * (0.8 + 0.2 * Math.pow(clamp(p[2] / zRef), 0.6)));
  }
  if (lim && lim(top) - x0 < 0.02) return;
  const UP: V3 = [0, 0, 1];
  K.quad(P3[0]!, P3[1]!, P3[2]!, P3[7]!, slot, UP, [sh[0]!, sh[1]!, sh[2]!, sh[7]!]);
  K.quad(P3[7]!, P3[2]!, P3[3]!, P3[6]!, slot, UP, [sh[7]!, sh[2]!, sh[3]!, sh[6]!]);
  K.quad(P3[6]!, P3[3]!, P3[4]!, P3[5]!, slot, UP, [sh[6]!, sh[3]!, sh[4]!, sh[5]!]);
  // Thick front edge and the two rounded corners, dropping to the deck.
  let dx = dd[0] - ee[0], dy = dd[1] - ee[1];
  const dl = Math.hypot(dx, dy) || 1;
  dx /= dl; dy /= dl;
  const th = 0.014 * ks + lb;
  const dn = (p: V3): V3 => [p[0] + dx * 0.004 * ks, p[1] + dy * 0.004 * ks, p[2] - th];
  const dr: V3 = [dx, dy, -0.4];
  const [r2, r3, l3, l2] = [P3[3]!, P3[4]!, P3[5]!, P3[6]!];
  K.quad(l3, r3, dn(r3), dn(l3), slot, dr, [sh[5]! * 0.9, sh[4]! * 0.9, sh[4]! * 0.6, sh[5]! * 0.6]);
  K.tri(r2, r3, dn(r3), slot, [dx + 0.8, dy, -0.3], sh[3]! * 0.85, sh[4]! * 0.85, sh[4]! * 0.55);
  K.tri(l2, l3, dn(l3), slot, [dx - 0.8, dy, -0.3], sh[6]! * 0.85, sh[5]! * 0.85, sh[5]! * 0.55);
}

/** A rectangular plane of baked slate cells (rows along the slope, cols across): clean silhouettes for small roofs such as dormers. */
function plane(K: Kit, S3: Surf3, slot: number, id0: number, rows: number, cols: number): void {
  const up: V3 = [0, 0, 1];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const a0 = r / rows, a1 = (r + 1) / rows, x0 = c / cols, x1 = (c + 1) / cols, base = 0.84 + 0.3 * rnd(id0 + r * 31, c);
    const top = base * 0.88, bot = base * 1.02;
    K.quad(S3(a0, x0), S3(a0, x1), S3(a1, x1), S3(a1, x0), slot, up, [top, top, bot, bot]);
  }
}

export interface RoofOut {
  /** Roof height (floors) at the point (s, t) of this corner, for things that stand on the roof. */
  hf: (s: number, t: number) => number;
  xy: (s: number, t: number) => [number, number];
}

/** Everything one roof corner needs: deck, shingles, caps, fascia, gable end, dormer. */
export function roofCorner(K: Kit, c: States, k: number, o: RoofCtx, eaveArmBlind: boolean): RoofOut {
  const S = roofSurface(c, k, o.gable, o.terr, o.rise);
  if (S.terrace) {
    terraceCorner(K, S, c, k, o.terr, o.seed, o.lod);
    return { hf: () => 0, xy: S.xy };
  }
  const slot = SLOT.ROOF + k;
  const id = (o.seed * 131 + k * 17) * 1009;
  const out: RoofOut = { hf: (s, t) => S.h(s, t) / FLOOR_HEIGHT, xy: S.xy };
  const { sMax, tMax } = S;
  const up: V3 = [0, 0, 1];

  if (o.lod) {
    // Light copy: one flat quad per shingle cell with baked tone and a darker top edge, so the courses still read from afar.
    const nS = Math.max(1, Math.round(sMax * LOD_CELLS)), nT = Math.max(1, Math.round(tMax * LOD_CELLS));
    const alongT = S.eaveT && !S.eaveS;
    for (let i = 0; i < nS; i++) for (let j = 0; j < nT; j++) {
      const s0 = (i / nS) * sMax, s1 = ((i + 1) / nS) * sMax, t0 = (j / nT) * tMax, t1 = ((j + 1) / nT) * tMax;
      const base = 0.74 + 0.3 * rnd(o.seed * 41 + k * 7 + i, j);
      const lo = 0.88, hi = 1.0; // top (ridge side) and bottom (eave side) of the course
      const sa = alongT ? lo : lo, sb = alongT ? hi : hi;
      const shS = (s: boolean, t: boolean): number => base * (alongT ? (t ? sb : sa) : (s ? sb : sa));
      const zr = (p: V3) => 0.8 + 0.2 * Math.pow(clamp(p[2] / RM), 0.6);
      const p00 = S.p3(s0, t0), p10 = S.p3(s1, t0), p11 = S.p3(s1, t1), p01 = S.p3(s0, t1);
      K.quad(p00, p10, p11, p01, slot, up, [shS(false, false) * zr(p00), shS(true, false) * zr(p10), shS(true, true) * zr(p11), shS(false, true) * zr(p01)]);
    }
  } else {
    // Deck: 2 x 2 patches following the surface, a little below the shingles (it shows as dark joints between them).
    const node = (i: number, j: number): V3 => { const p = S.p3((i / 2) * sMax, (j / 2) * tMax); return [p[0], p[1], p[2] - 0.05]; };
    const nodeShade = (i: number, j: number) => 0.6 * (0.85 + 0.15 * clamp(node(i, j)[2] / RM + 0.1));
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) K.quad(node(i, j), node(i + 1, j), node(i + 1, j + 1), node(i, j + 1), slot, up, [nodeShade(i, j), nodeShade(i + 1, j), nodeShade(i + 1, j + 1), nodeShade(i, j + 1)]);
  }

  const gableWall = (alongS: boolean) => {
    // Vertical gable end on the dual border s = 1 (or t = 1): plaster up to the roof edge, with a rake board under the overhanging shingles.
    const n = 4, wallSlot = SLOT.WALL + k;
    const edge = (u: number, ext = 1): V3 => (alongS ? S.p3(1, u * ext) : S.p3(u * ext, 1));
    const m = alongS ? mid(k) : mid((k + 3) % 4);
    const dirOut: V3 = [Math.sign(m[0] - P[k]![0]), Math.sign(m[1] - P[k]![1]), 0];
    for (let i = 0; i < n; i++) {
      const a = edge(i / n), b = edge((i + 1) / n);
      K.quad([a[0], a[1], 0], [b[0], b[1], 0], b, a, wallSlot, dirOut, [0.85, 0.85, 1, 1]);
    }
    if (o.lod) return;
    // Rake board: follows the roof edge from the apex down the slope and out to the eave overhang.
    const ext = alongS ? tMax : sMax, nb = 6, off = 0.02;
    for (let i = 0; i < nb; i++) {
      const a = edge(i / nb, ext), b = edge((i + 1) / nb, ext);
      const pa: V3 = [a[0] + dirOut[0] * off, a[1] + dirOut[1] * off, a[2] - 0.012], pb: V3 = [b[0] + dirOut[0] * off, b[1] + dirOut[1] * off, b[2] - 0.012];
      K.quad(pa, pb, [pb[0], pb[1], pb[2] - 0.06], [pa[0], pa[1], pa[2] - 0.06], SLOT.TIMBER, dirOut, [1, 1, 0.85, 0.85]);
    }
  };
  if (S.gA) gableWall(true);
  if (S.gB) gableWall(false);
  if (o.lod) return out;

  // Shingles.
  const idBase = id;
  if (S.eaveS && S.eaveT) {
    // Hip: courses as L-shaped rings round the apex; the two arms of a ring run towards their own eave.
    for (let i = 0; i * DR < 1 - 1e-6; i++) {
      const m = 1 - i * DR;
      const bS = i === 0 ? sMax : m, bT = i === 0 ? tMax : m;
      const ext1 = i === 0 ? tMax : m, cols1 = Math.max(1, Math.round(ext1 * COURSES));
      for (let j = 0; j < cols1; j++) tile(K, (a, x) => S.p3(a, x), slot, idBase + i * 211 + j, bS, Math.max(bS - DR * 1.45, 0), (j / cols1) * ext1, ((j + 1) / cols1) * ext1, RM, 0.004, (y) => y, i === 0);
      const ext = m - DR;
      if (ext > 0.05) {
        const cols2 = Math.max(1, Math.round(ext * COURSES));
        for (let j = 0; j < cols2; j++) tile(K, (a, x) => S.p3(x, a), slot, idBase + 5000 + i * 211 + j, bT, Math.max(bT - DR * 1.45, 0), (j / cols2) * ext, ((j + 1) / cols2) * ext, RM, 0.007, (y) => y, i === 0);
      }
    }
  } else {
    // Single slope (or flat): courses run down towards the eave, from the eave back to the ridge.
    const alongT = S.eaveT && !S.eaveS;
    const aMax = alongT ? tMax : sMax, across = alongT ? sMax : tMax;
    const cols = Math.max(1, Math.round(across * COURSES));
    for (let r = 0; aMax - r * DR > 0.05; r++) {
      const b = aMax - r * DR, top = Math.max(b - DR * 1.45, 0);
      for (let j = 0; j < cols; j++) {
        const a0 = (j / cols) * across, a1 = ((j + 1) / cols) * across;
        tile(K, alongT ? (a, x) => S.p3(x, a) : (a, x) => S.p3(a, x), slot, idBase + r * 97 + j, b, top, a0, a1, RM, 0.004, undefined, r === 0);
      }
    }
    // Ridge half cap along the border opposite the eave (the neighbouring quad adds its own half).
    if (S.eaveS !== S.eaveT) {
      const n = 4, wcap = 0.06;
      const on = (u: number, off: number): V3 => (alongT ? S.p3(u * sMax, off) : S.p3(off, u * tMax));
      for (let i = 0; i < n; i++) {
        const ra = on(i / n, 0), rb = on((i + 1) / n, 0), qa = on(i / n, wcap), qb = on((i + 1) / n, wcap);
        const lift = (p: V3, z: number): V3 => [p[0], p[1], p[2] + z];
        const sh = 0.8 + 0.3 * rnd(idBase, i);
        K.quad(lift(ra, 0.045), lift(rb, 0.045), lift(qb, 0.012), lift(qa, 0.012), slot, up, [sh * 1.15, sh * 1.15, sh, sh]);
        // Thickness on the outer side of the half cap: normal points away from the ridge line (towards +across).
        const acrossDir: V3 = alongT ? [Math.sign(mid((k + 3) % 4)[0] - P[k]![0]), Math.sign(mid((k + 3) % 4)[1] - P[k]![1]), 0] : [Math.sign(mid(k)[0] - P[k]![0]), Math.sign(mid(k)[1] - P[k]![1]), 0];
        K.quad(lift(qa, 0.012), lift(qb, 0.012), lift(qb, -0.01), lift(qa, -0.01), slot, acrossDir, [sh * 0.8, sh * 0.8, sh * 0.5, sh * 0.5]);
      }
    }
  }

  // Hip caps: a bevelled beam down the hip from apex to eave corner.
  if (S.eaveS && S.eaveT) {
    const n = 5, e = 0.045;
    for (let i = 0; i < n; i++) {
      const u0 = (i / n) * 0.98, u1 = ((i + 1) / n) * 0.98;
      const rd = (u: number): V3 => { const p = S.p3(u, u); return [p[0], p[1], p[2] + 0.05]; };
      const lf = (u: number): V3 => { const p = S.p3(Math.min(u + e, sMax), Math.max(u - e, 0)); return [p[0], p[1], p[2] + 0.012]; };
      const rt = (u: number): V3 => { const p = S.p3(Math.max(u - e, 0), Math.min(u + e, tMax)); return [p[0], p[1], p[2] + 0.012]; };
      const sh = 0.85 + 0.2 * rnd(idBase + 77, i);
      K.quad(rd(u0), rd(u1), lf(u1), lf(u0), slot, up, [sh * 1.15, sh * 1.1, sh, sh]);
      K.quad(rd(u0), rd(u1), rt(u1), rt(u0), slot, up, [sh * 1.15, sh * 1.1, sh * 0.9, sh * 0.9]);
    }
  }

  // Fascia boards and soffits along every eave.
  const fascia = (alongS: boolean) => {
    const n = 4, ext = alongS ? tMax : sMax;
    const tip = (u: number): V3 => (alongS ? S.p3(sMax, u * ext) : S.p3(u * ext, tMax));
    const wall = (u: number): V3 => (alongS ? S.p3(1, Math.min(u * ext, 1)) : S.p3(Math.min(u * ext, 1), 1));
    const dirOut: V3 = alongS ? [Math.sign(mid(k)[0] - P[k]![0]), Math.sign(mid(k)[1] - P[k]![1]), 0] : [Math.sign(mid((k + 3) % 4)[0] - P[k]![0]), Math.sign(mid((k + 3) % 4)[1] - P[k]![1]), 0];
    for (let i = 0; i < n; i++) {
      const a = tip(i / n), b = tip((i + 1) / n);
      const la: V3 = [a[0], a[1], a[2] - 0.065], lb: V3 = [b[0], b[1], b[2] - 0.065];
      K.quad([a[0], a[1], a[2] - 0.022], [b[0], b[1], b[2] - 0.022], lb, la, SLOT.TIMBER, dirOut, [0.95, 0.95, 0.8, 0.8]);
      const wa = wall(i / n), wb = wall((i + 1) / n);
      K.quad([wa[0], wa[1], wa[2] - 0.03], [wb[0], wb[1], wb[2] - 0.03], lb, la, SLOT.TIMBER, [0, 0, -1], [0.45, 0.45, 0.55, 0.55]);
    }
  };
  if (S.eaveS) fascia(true);
  if (S.eaveT) fascia(false);

  // Dormer: a small gabled box on a single-slope corner, window facing the open side.
  if (S.eaveS !== S.eaveT && !o.chimney && !eaveArmBlind && rnd(o.seed, k + 50) < 0.4) dormer(K, S, o, k, S.eaveT, idBase);
  return out;
}

/** Small gabled dormer: plaster cheeks and front, timber-framed mullioned window, shingled roof. */
function dormer(K: Kit, S: RoofSurf, o: RoofCtx, k: number, alongT: boolean, id: number): void {
  const sd = 0.86, td = 0.5;
  const a0 = sd; // dormer position along the slope axis (s or t)
  const surf = (a: number, x: number) => (alongT ? S.p3(x, a) : S.p3(a, x));
  const base = alongT ? S.p3(td, sd) : S.p3(sd, td);
  const eps = 0.05;
  const g = (surf(a0 - eps, 0.5)[2] - surf(a0 + eps, 0.5)[2]) / (2 * eps * HALF); // rise per metre going up the slope
  if (g < 0.2) return;
  const dirv: V3 = alongT ? [Math.sign(mid((k + 3) % 4)[0] - P[k]![0]), Math.sign(mid((k + 3) % 4)[1] - P[k]![1]), 0] : [Math.sign(mid(k)[0] - P[k]![0]), Math.sign(mid(k)[1] - P[k]![1]), 0];
  const F = new Frame(base, dirv[0], dirv[1]);
  const W = 0.46, Hd = 0.27, Rd = 0.14, z0 = 0;
  const zt = z0 + Hd, wallSlot = SLOT.WALL + k;
  const ridgeDist = a0 * HALF - 0.13; // do not poke through the ridge behind
  const eb = Math.max(-(Hd + 0.03) / g, -ridgeDist), er = Math.max(-(Hd + Rd) / g - 0.03, -ridgeDist);
  const wp = (e: number, c: number, z: number) => F.at(e, c, z), wd = (e: number, c: number, z: number) => F.dir(e, c, z);
  const hw = W / 2;
  // Cheeks (triangles that follow the main roof) and the gable triangle above the window wall.
  for (const sgn of [-1, 1]) K.tri(wp(0, sgn * hw, z0 - 0.04), wp(0, sgn * hw, zt), wp(eb, sgn * hw, zt), wallSlot, wd(0, sgn, 0), 0.8, 0.95, 0.95);
  K.tri(wp(0, -hw, zt), wp(0, hw, zt), wp(0, 0, zt + Rd), wallSlot, wd(1, 0, 0), 0.95, 0.95, 1);
  // Front wall with the window opening: sill block, lintel block and two jambs.
  const wx0 = -0.12, wx1 = 0.12, wz0 = z0 + 0.05, wz1 = wz0 + 0.17;
  const front = (c0: number, c1: number, za: number, zb: number) => K.quad(wp(0, c0, za), wp(0, c1, za), wp(0, c1, zb), wp(0, c0, zb), wallSlot, wd(1, 0, 0), [0.8, 0.8, 1, 1]);
  front(-hw, wx0, z0 - 0.04, zt); front(wx1, hw, z0 - 0.04, zt);
  front(wx0, wx1, z0 - 0.04, wz0); front(wx0, wx1, wz1, zt);
  const blind = o.blind !== 0 && false;
  const glassSlot = SLOT.GLASS;
  K.quad(wp(-0.025, wx0, wz0), wp(-0.025, wx1, wz0), wp(-0.025, wx1, wz1), wp(-0.025, wx0, wz1), blind ? wallSlot : glassSlot, wd(1, 0, 0), [0.9, 0.9, 1, 1]);
  const T = SLOT.TIMBER, fr = 0.03;
  K.box(F, [-0.03, wx0 - fr, wz0 - fr], [0.022, wx0, wz1 + fr], T, 1, 'b');
  K.box(F, [-0.03, wx1, wz0 - fr], [0.022, wx1 + fr, wz1 + fr], T, 1, 'b');
  K.box(F, [-0.03, wx0, wz0 - fr], [0.026, wx1, wz0], T, 1, 'b');
  K.box(F, [-0.03, wx0, wz1], [0.022, wx1, wz1 + fr], T, 1, 'b');
  K.box(F, [-0.022, -0.012, wz0], [0.012, 0.012, wz1], T, 1, 'bt');
  K.box(F, [-0.022, wx0, (wz0 + wz1) / 2 - 0.01], [0.012, wx1, (wz0 + wz1) / 2 + 0.01], T, 1, 'bt');
  // Gabled roof: two shingled planes meeting at a ridge, with a small overhang at the front.
  const ef = 0.05, cr = hw + 0.035;
  for (const sgn of [-1, 1]) {
    const S3: Surf3 = (along, across) => wp(ef + across * (er - ef), sgn * cr * along, zt + Rd - (Rd + 0.02) * along);
    plane(K, S3, SLOT.ROOF + k, id + 40000 + (sgn > 0 ? 500 : 0), 3, 5);
    // Bargeboard along the eave edge of the plane.
    K.quad(wp(ef, sgn * cr, zt - 0.02), wp(er, sgn * cr, zt - 0.02), wp(er, sgn * cr, zt - 0.07), wp(ef, sgn * cr, zt - 0.07), T, wd(0, sgn, 0), [0.9, 0.9, 0.7, 0.7]);
  }
  // Ridge board and front rake boards.
  K.box(F, [er * 0.5, -0.02, zt + Rd - 0.03], [ef, 0.02, zt + Rd + 0.01], T, 1, 'b');
  void sd;
}
