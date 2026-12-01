import { FLOOR_HEIGHT, QUAD, ROOF_RISE, SHINGLE_COLS } from '../config';
import { clamp, Frame, Kit, mid, norm, P, rnd, SLOT, sub, Tris, type NV, type V3 } from './kit';
import { cupolaV2 } from './walls';
import type { States } from './select';
import { terraceCorner } from './terrace';
import { fieldNormal, rimV2, rollV2, slabV2, RIM_R } from './roof2';
import { STYLE_V2 } from '../config';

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
const SHOULDER_H = 0.06; // shoulder step above the roof edge (0.25 P)
const HALF = QUAD * 0.5; // metres per unit of s or t
const OV = 0.055 / HALF; // eave overhang in s/t units
const FLARE = 0.015, SAG = 0.012; // metres (gentle: the references flare a little, never a pagoda)
const COURSES = STYLE_V2 ? 9 : 5; // shingle courses (and columns) per quadrant side (V2: course pitch 0.1 m, tiles about 0.14 m wide, like the hero)
const COLS_V2 = STYLE_V2 ? 0.75 : 1;
const LOD_CELLS = 3; // baked tile cells per quadrant side in the light copy
const sq = (x: number) => x * x;
/** Column spans of one course: `cols` tiles over `ext`; V2 shifts odd courses by half a tile (clipped at both ends) so the joints do not line up. */
const spans = (ext: number, cols: number, odd: boolean): [number, number][] => {
  const w = ext / cols, out: [number, number][] = [];
  for (let j = 0; j <= cols; j++) {
    const a = Math.max(0, (j - (STYLE_V2 && odd ? 0.5 : 0)) * w), b = Math.min(ext, (j + 1 - (STYLE_V2 && odd ? 0.5 : 0)) * w);
    if (b - a > 0.3 * w) out.push([a, b]);
  }
  return out;
};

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
  /** STYLE_V2: gable windows, 2 bits per gable slot (k for the s border, 4+k for the t border): 0 none, 1 diamond, 2 round. Chosen per shared edge so both halves agree. */
  gw?: number;
  /** Bit k: the vertex of corner k is a terrace (a taller neighbour: flat cobble deck, never a slope). */
  terr: number;
  /** Bit k: s border of corner k is a valley (row gables: an eave at height 0 against the next house); bit 4+k: t border. */
  valley?: number;
  /** Bits as `valley`: the gable end on that border has a shoulder (wall stepped above the roof edge). */
  shoulder?: number;
  /** Bit k: corner k belongs to a tower cone (steep flared roof). */
  tower?: number;
  /** This cell draws the finial at the apex of its tower cone. */
  finial?: boolean;
  /** Where the chimney stands: 0 on the slope, 1 on a party wall (valley border `chimSide`), 2 on the shoulder of the gable end `chimSide` (0 = s border, 1 = t border). */
  chimMode?: number;
  chimSide?: number;
  /** Shingle style per corner (0 scallop, 1 square slate, 2 wood shake), same for a whole building: assigned per district (town/district.ts). */
  shingle?: readonly number[];
  /** Shared by the corners of one cell: at most one dormer per cell, and none in a cell that holds a chimney. Dormer footprints (metres, cell frame) are recorded here. */
  cell?: CellMarks;
  /** Per-corner roof rise multiplier (1 = ROOF_RISE); border heights use the mean of the two vertices so neighbours always meet. */
  rise?: readonly number[];
  /** STYLE_V2 (S4), see `Mods`: gambrel/mansard corners, half-hip gable ends, wide-hall ridge borders. */
  prof?: number; half?: number; wide?: number;
  /** This cell draws the cupola at the apex of this corner. */
  cupola?: boolean;
  /** Probability of a dormer per eligible corner (default 0.4). */
  dormerP?: number;
}

/** Footprints (centre and radius, metres in the cell frame) of the things that stand on the roofs of one cell, for the overlap tests. */
export interface CellMarks { chimney: boolean; dormers: Circle[]; chimneys: Circle[] }
export interface Circle { x: number; y: number; r: number }

export interface RoofSurf {
  eaveS: boolean; eaveT: boolean; gA: boolean; gB: boolean; nA: boolean; nB: boolean;
  sMax: number; tMax: number;
  valS: boolean; valT: boolean; shS: boolean; shT: boolean;
  /** Flat terrace deck (height 0 everywhere). */
  terrace: boolean;
  /** STYLE_V2: the slope rises along s (wS or lS: the s border is a wide-hall ridge or a taller wall) or along t; the courses run from the vertex up to that border. */
  upS: boolean; upT: boolean; lean: boolean;
  xy(s: number, t: number): [number, number];
  /** Surface height in metres. */
  h(s: number, t: number): number;
  p3(s: number, t: number): V3;
}

const ONES = [1, 1, 1, 1] as const;

/** `prof` bit k: corner k has the gambrel/mansard profile; `half` as `shoulder`: half-hip on that gable end; `wide` bit k: the s border of corner k is the ridge of a wide hall (bit 4+k: the t border). */
export interface Mods { valley: number; shoulder: number; tower: number; prof?: number; half?: number; wide?: number }
const NO_MODS: Mods = { valley: 0, shoulder: 0, tower: 0 };
/** STYLE_V2 gambrel/mansard fall-off: x is the distance from the ridge to the eave (0 to 1), the result the height fraction (shallow upper half, steep lower half). */
const G = (x: number) => (x < 0.5 ? 1 - 0.56 * x : 0.72 - 1.44 * (x - 0.5));
const smin = (a: number, b: number, k: number) => { const hh = clamp(0.5 + (0.5 * (b - a)) / k); return b + (a - b) * hh - k * hh * (1 - hh); };
const HIP_CUT = 0.62, HIP_LEN = 0.38; // half-hip: gable wall rises to this fraction of the ridge; the little hip slopes back over this much of s

export function roofSurface(c: States, k: number, gable: number, terr = 0, rise: readonly number[] = ONES, mods: Mods = NO_MODS): RoofSurf {
  const k1 = (k + 1) % 4, k3 = (k + 3) % 4, k2 = (k + 2) % 4;
  const A = P[k]!, Ma = mid(k), Mb = mid(k3);
  const xy = (s: number, t: number): [number, number] => [(A[0] + s * (Ma[0] - A[0]) + t * (Mb[0] - A[0])) * QUAD, (A[1] + s * (Ma[1] - A[1]) + t * (Mb[1] - A[1])) * QUAD];
  if ((terr >> k) & 1) return { eaveS: false, eaveT: false, gA: false, gB: false, nA: false, nB: false, sMax: 1, tMax: 1, valS: false, valT: false, shS: false, shT: false, terrace: true, upS: false, upT: false, lean: false, xy, h: () => 0, p3: (s, t) => [...xy(s, t), 0] };
  const gA = ((gable >> k) & 1) === 1, gB = ((gable >> (4 + k)) & 1) === 1;
  // A neighbour that is empty or a terrace deck (height 0) ends this roof in an eave; a taller wall never gets here (its neighbours are terraces).
  const low = (j: number) => c[j] === 0 || ((terr >> j) & 1) === 1;
  const valS = ((mods.valley >> k) & 1) === 1, valT = ((mods.valley >> (4 + k)) & 1) === 1;
  const shS = gA && ((mods.shoulder >> k) & 1) === 1, shT = gB && ((mods.shoulder >> (4 + k)) & 1) === 1;
  const cone = ((mods.tower >> k) & 1) === 1;
  const nA = low(k1) || valS, nB = low(k3) || valT;
  // STYLE_V2 (S4): gambrel/mansard profile, half-hip gable ends, wide hall ridge borders, and a lean-to (a roof corner whose neighbour is a taller wall: only a lone annex gets here).
  const v2 = STYLE_V2, pf = v2 && ((mods.prof ?? 0) >> k) & 1, halfS = v2 && gA && (((mods.half ?? 0) >> k) & 1) === 1, halfT = v2 && gB && (((mods.half ?? 0) >> (4 + k)) & 1) === 1;
  const wS = v2 && (((mods.wide ?? 0) >> k) & 1) === 1, wT = v2 && (((mods.wide ?? 0) >> (4 + k)) & 1) === 1, lS = v2 && c[k1] === 2, lT = v2 && c[k3] === 2;
  const eaveS = nA && !gA, eaveT = nB && !gB;
  const fB = eaveS ? 0 : 1, fD = eaveT ? 0 : 1, fC = nA || nB || low(k2) ? 0 : 1;
  // Border ridge heights are symmetric functions of the two vertices that share the border (mean rise), so cells always meet.
  // Interior of a block (no eave, no gable around the cell centre): crown the centre so a roof is never a flat plateau.
  const crown = fC === 1 && fB === 1 && fD === 1 && !wS && !wT ? 1.4 : 1;
  const ra = rise[k]!;
  // A wide hall (or lean-to) vertex stands at half the ridge height: the ridge at the partner border is the sum of the two halves, and so is the cell centre next to it.
  const rs = wS ? ra + rise[k1]! : lS ? 2 * ra : gA ? ra : (ra + rise[k1]!) / 2, rt = wT ? ra + rise[k3]! : lT ? 2 * ra : gB ? ra : (ra + rise[k3]!) / 2;
  const rc = wS ? ra + rise[k1]! : wT ? ra + rise[k3]! : crown * (ra + rise[k1]! + rise[k2]! + rise[k3]!) / 4;
  const h = (s: number, t: number) => {
    // A hip is a straight-edged pyramid (planar faces, straight hips); everything else a bilinear patch through the corner heights.
    let z: number;
    if (eaveS && eaveT) {
      if (cone && v2) { const m = Math.max(s, t, (s + t) * 0.7071); z = m <= 1 ? RM * ra * Math.pow(1 - m, 1.35) : -0.05 * clamp((m - 1) / 0.41); } // 8-sided cone; outside the octagon a short skirt drops over the shaft corners (no flat ledge)
      else z = RM * ra * (cone ? Math.pow(Math.max(0, 1 - Math.max(s, t)), 1.35) : pf ? G(Math.max(s, t)) : Math.min(1 - s, 1 - t));
    } else if (pf && eaveS !== eaveT) z = eaveT ? RM * G(t) * ((1 - s) * ra + s * fB * rs) : RM * G(s) * ((1 - t) * ra + t * fD * rt);
    else z = RM * ((1 - s) * (1 - t) * ra + s * (1 - t) * fB * rs + s * t * fC * rc + (1 - s) * t * fD * rt);
    // Half-hip: the gable wall stops at HIP_CUT of the ridge and a small hip slopes back from it.
    if (halfS && eaveT) z = smin(z, RM * ra * (HIP_CUT + (1 - HIP_CUT) * ((1 - s) / HIP_LEN)), 0.02);
    if (halfT && eaveS) z = smin(z, RM * ra * (HIP_CUT + (1 - HIP_CUT) * ((1 - t) / HIP_LEN)), 0.02);
    // Flare fades out towards a border shared with another roof corner, which does not know about this eave.
    if (eaveS) z += FLARE * sq(clamp((s - 0.5) / 0.5)) * (nB ? 1 : 1 - t * t);
    if (eaveT) z += FLARE * sq(clamp((t - 0.5) / 0.5)) * (nA ? 1 : 1 - s * s);
    if (!nA) z -= SAG * s * s * sq(1 - clamp(t));
    if (!nB) z -= SAG * t * t * sq(1 - clamp(s));
    return z;
  };
  return { eaveS, eaveT, gA, gB, nA, nB, sMax: nA && !valS && !shS ? 1 + OV : 1, tMax: nB && !valT && !shT ? 1 + OV : 1, valS, valT, shS, shT, terrace: false, upS: wS || lS, upT: wT || lT, lean: lS || lT, xy, h, p3: (s, t) => [...xy(s, t), h(s, t)] };
}

type Surf3 = (along: number, across: number) => V3;

/**
 * Shingle styles (spec 4.1, three of them): per style the joint gap, jitter of width and length, tile thickness, tone range and tilt.
 * All share one tile layout (about 10 triangles), so the cost per tile is the same.
 */
const STY = [
  { gap: 0.06, wj: 0.03, bj: 0.05, lb: 0.02, lbj: 0.008, tone: 0.84, toneJ: 0.32, yaw: 0.008 }, // scallop
  { gap: 0.025, wj: 0.01, bj: 0.01, lb: 0.016, lbj: 0.004, tone: 0.9, toneJ: 0.2, yaw: 0.003 }, // square slate: tight joints, even
  { gap: 0.09, wj: 0.2, bj: 0.3, lb: 0.026, lbj: 0.016, tone: 0.6, toneJ: 0.5, yaw: 0.02 }, // shake: irregular, thick, uneven tone
] as const;

type Ring = [number, number, number, number][];
/** Tile outline from the top edge down the right side, round the bottom, and up the left side: [across, along fraction down (0 top .. 1 bottom), lift factor, shade factor]. */
function outline(style: number, x0: number, x1: number, wd: number, r: (n: number) => number, v2 = false): Ring {
  if (v2) return [ // round pillow: straight flanks, a full round lower edge (10 points)
    [x0, 0, -0.2, 0.84], [x1, 0, -0.2, 0.84],
    [x1, 0.55, 0.35, 0.96], [x1 - 0.04 * wd, 0.82, 0.8, 1.0], [x1 - 0.16 * wd, 0.96, 1, 1.05],
    [x1 - 0.4 * wd, 1, 1, 1.08], [x0 + 0.4 * wd, 1, 1, 1.08], [x0 + 0.16 * wd, 0.96, 1, 1.05], [x0 + 0.04 * wd, 0.82, 0.8, 1.0], [x0, 0.55, 0.35, 0.96],
  ];
  if (style === 1) return [
    [x0, 0, -0.2, 0.8], [x1, 0, -0.2, 0.8],
    [x1, 0.7, 0.45, 0.95], [x1, 0.94, 0.9, 1.0], [x1 - 0.07 * wd, 1, 1, 1.06],
    [x0 + 0.07 * wd, 1, 1, 1.06], [x0, 0.94, 0.9, 1.0], [x0, 0.7, 0.45, 0.95],
  ];
  if (style === 2) { // ragged lower edge: three jitter points
    const j = (n: number) => r(10 + n) - 0.5;
    return [
      [x0, 0, -0.2, 0.8], [x1, 0, -0.2, 0.8],
      [x1, 0.6, 0.35, 0.95], [x1 - 0.04 * wd, 0.9 + 0.2 * j(0), 0.8, 1.0], [x1 - 0.4 * wd, 1 + 0.3 * j(1), 1, 1.05],
      [x0 + 0.4 * wd, 1 + 0.3 * j(2), 1, 1.05], [x0 + 0.04 * wd, 0.9 + 0.2 * j(3), 0.8, 1.0], [x0, 0.6, 0.35, 0.95],
    ];
  }
  return [
    [x0, 0, -0.2, 0.8], [x1, 0, -0.2, 0.8],
    [x1, 0.62, 0.35, 0.95], [x1 - 0.1 * wd, 0.9, 0.8, 1.0], [x1 - 0.3 * wd, 1, 1, 1.06],
    [x0 + 0.3 * wd, 1, 1, 1.06], [x0 + 0.1 * wd, 0.9, 0.8, 1.0], [x0, 0.62, 0.35, 0.95],
  ];
}

/**
 * One chunky shingle on a surface: a thick tile whose lower edge lifts off the surface (so each course laps over the one
 * below), with a thick front edge, mild per-tile jitter in tone, size and tilt, and baked occlusion at its top edge (under
 * the course above). `along` runs down the slope, `across` is sideways; `lim` optionally caps `across` as a function of
 * `along` (clips tiles cleanly at a hip). `style` picks the outline and jitter (see STY).
 */
/** STYLE_V2 tile extras: the surface normal at (along, across) (same argument order as the tile's `S3`) and the baked occlusion factor at a point. */
export interface TileV2 { nf: (along: number, across: number) => NV; ao: (p: V3) => number }
const addN = (n: NV, d: V3, k: number): NV => { const v: NV = [n[0] + d[0] * k, n[1] + d[1] * k, n[2] + d[2] * k]; const l = Math.hypot(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; v.f = n.f; return v; };
const scaleN = (n: NV, k: number): NV => { const v: NV = [n[0] * k, n[1] * k, n[2] * k]; v.f = n.f; return v; };

function tile(K: Kit, S3: Surf3, slot: number, id: number, bot: number, top: number, a0: number, a1: number, zRef: number, sunk = 0.004, lim?: (along: number) => number, even = false, style = 0, v2?: TileV2): void {
  const r = (n: number) => rnd(id, n), st = STY[style]!;
  const w = a1 - a0, g = st.gap * w;
  const x0 = a0 + g + (r(1) - 0.5) * st.wj * w, x1 = a1 - g + (r(2) - 0.5) * st.wj * w;
  const bb = even ? bot : bot + (r(3) - 0.5) * st.bj * (bot - top), len = bb - top;
  if (len < 0.03 || x1 - x0 < 0.02) return;
  const dd = S3(bb, (x0 + x1) / 2), ee = S3(top, (x0 + x1) / 2);
  const ks = clamp(Math.hypot(dd[0] - ee[0], dd[1] - ee[1], dd[2] - ee[2]) / 0.25, 0.4, 1); // small tiles (dormers) are thinner
  const lb = (st.lb + st.lbj * r(4)) * ks * (v2 ? 0.8 : 1), yaw = (r(5) - 0.5) * st.yaw * ks, xc = (x0 + x1) / 2;
  sunk *= ks;
  const base = v2 ? 0.9 + 0.42 * r(6) + 0.1 * (r(7) - 0.5) : st.tone + st.toneJ * r(6); // STYLE_V2: periwinkle with strong per-tile variation, like the hero roofs
  const wd = x1 - x0;
  const ring = outline(style, x0, x1, wd, r, !!v2);
  const P3: V3[] = [], sh: number[] = [], NN: NV[] = [];
  let dx = dd[0] - ee[0], dy = dd[1] - ee[1];
  const dl = Math.hypot(dx, dy) || 1;
  dx /= dl; dy /= dl;
  const DN: V3 = [dx, dy, 0], AC: V3 = [-dy, dx, 0];
  // Tilt of the normal at each outline point (down the slope and sideways): rounds the tile so each one catches light on its lower edge and flanks.
  const KD = v2 ? [-0.15, -0.15, 0.1, 0.3, 0.5, 0.55, 0.55, 0.5, 0.3, 0.1] : [-0.15, -0.15, 0.05, 0.25, 0.5, 0.5, 0.25, 0.05], KS = v2 ? [0.05, 0.05, 0.22, 0.3, 0.3, 0.1, 0.1, 0.3, 0.3, 0.22] : [0.05, 0.05, 0.2, 0.25, 0.12, 0.12, 0.25, 0.2];
  let ri = 0;
  for (const [x, f, lf, hs] of ring) {
    const y = top + f * len, xx = lim ? Math.min(x, lim(y)) : x;
    const p = S3(y, xx);
    P3.push([p[0], p[1], p[2] + lb * lf + yaw * (xx - xc) / (w || 1) + (lf < 0 ? -sunk * 0 : 0)]);
    let ao = 1;
    if (v2) {
      ao = v2.ao(p);
      let n = addN(v2.nf(y, xx), DN, KD[ri]! * ks);
      n = addN(n, AC, (xx > xc ? 1 : -1) * KS[ri]! * ks);
      NN.push(scaleN(n, 2)); // length 2 marks tile normals (the renderer normalises; the border test only compares slab and rim, length 1)
    }
    sh.push(base * hs * ao * (0.8 + 0.2 * Math.pow(clamp(p[2] / zRef), 0.6)));
    ri++;
  }
  if (lim && lim(top) - x0 < 0.02) return;
  const UP: V3 = [0, 0, 1];
  const nq = (a: number, b: number, c: number, d: number) => v2 ? ([NN[a]!, NN[b]!, NN[c]!, NN[d]!] as const) : undefined;
  if (v2 && K.mid) {
    for (const [a, b, c, d] of [[0, 1, 2, 9], [9, 2, 4, 7]] as const) K.quad(P3[a]!, P3[b]!, P3[c]!, P3[d]!, slot, UP, [sh[a]!, sh[b]!, sh[c]!, sh[d]!], nq(a, b, c, d)); // tier 1: two flat quads per tile (no relief, nearly the full pillow outline)
    return;
  }
  if (v2) {
    for (const [a, b, c, d] of [[0, 1, 2, 9], [9, 2, 3, 8], [8, 3, 4, 7], [7, 4, 5, 6]] as const) K.quad(P3[a]!, P3[b]!, P3[c]!, P3[d]!, slot, UP, [sh[a]!, sh[b]!, sh[c]!, sh[d]!], nq(a, b, c, d));
    return; // V2 tiles are smooth pillows: no skirt (the soft occlusion on the course below replaces the dark lip)
  }
  K.quad(P3[0]!, P3[1]!, P3[2]!, P3[7]!, slot, UP, [sh[0]!, sh[1]!, sh[2]!, sh[7]!], nq(0, 1, 2, 7));
  K.quad(P3[7]!, P3[2]!, P3[3]!, P3[6]!, slot, UP, [sh[7]!, sh[2]!, sh[3]!, sh[6]!], nq(7, 2, 3, 6));
  K.quad(P3[6]!, P3[3]!, P3[4]!, P3[5]!, slot, UP, [sh[6]!, sh[3]!, sh[4]!, sh[5]!], nq(6, 3, 4, 5));
  // Thick front edge and the two rounded corners, dropping to the deck.
  const th = 0.014 * ks + lb;
  const dn = (p: V3): V3 => [p[0] + dx * 0.004 * ks, p[1] + dy * 0.004 * ks, p[2] - th];
  const dr: V3 = [dx, dy, -0.4];
  const [r2, r3, l3, l2] = [P3[3]!, P3[4]!, P3[5]!, P3[6]!];
  const lowN = scaleN(norm([dx, dy, -0.25]), 2), sideR = scaleN(addN(NN[3] ?? [0, 0, 1], AC, 1), 2), sideL = scaleN(addN(NN[6] ?? [0, 0, 1], AC, -1), 2);
  K.quad(l3, r3, dn(r3), dn(l3), slot, dr, [sh[5]! * 0.9, sh[4]! * 0.9, sh[4]! * 0.6, sh[5]! * 0.6], v2 ? [NN[5]!, NN[4]!, lowN, lowN] : undefined);
  K.tri(r2, r3, dn(r3), slot, [dx + 0.8, dy, -0.3], sh[3]! * 0.85, sh[4]! * 0.85, sh[4]! * 0.55, v2 ? [NN[3]!, NN[4]!, sideR] : undefined);
  K.tri(l2, l3, dn(l3), slot, [dx - 0.8, dy, -0.3], sh[6]! * 0.85, sh[5]! * 0.85, sh[5]! * 0.55, v2 ? [NN[6]!, NN[5]!, sideL] : undefined);
}

/** Triangles of one tile of a style (the spec 8.1 budget is 14 per tile). */
export function tileTriangles(style: number): number {
  const K = new Kit(new Tris());
  tile(K, (a, x) => [x, a, 0], SLOT.ROOF, 1, 0.4, 0, 0, 0.2, 0.3, 0.004, undefined, true, style);
  return K.T.slot.length;
}

/** A rectangular plane of baked slate cells (rows along the slope, cols across): clean silhouettes for small roofs such as dormers. */
function plane(K: Kit, S3: Surf3, slot: number, id0: number, rows: number, cols: number, style = 0): void {
  const up: V3 = [0, 0, 1];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const a0 = r / rows, a1 = (r + 1) / rows, x0 = c / cols, x1 = (c + 1) / cols, base = STY[style]!.tone + STY[style]!.toneJ * 0.95 * rnd(id0 + r * 31, c);
    const top = base * 0.88, bot = base * 1.02;
    K.quad(S3(a0, x0), S3(a0, x1), S3(a1, x1), S3(a1, x0), slot, up, [top, top, bot, bot]);
  }
}

export interface RoofOut {
  /** Chimney stack position (s, t) on this corner. */
  chimAt: [number, number];
  /** Roof height (floors) at the point (s, t) of this corner, for things that stand on the roof. */
  hf: (s: number, t: number) => number;
  xy: (s: number, t: number) => [number, number];
}

/** Everything one roof corner needs: deck, shingles, caps, fascia, gable end, dormer. */
export function roofCorner(K: Kit, c: States, k: number, o: RoofCtx, eaveArmBlind: boolean): RoofOut {
  const S = roofSurface(c, k, o.gable, o.terr, o.rise, { valley: o.valley ?? 0, shoulder: o.shoulder ?? 0, tower: o.tower ?? 0, prof: o.prof ?? 0, half: o.half ?? 0, wide: o.wide ?? 0 });
  if (S.terrace) {
    terraceCorner(K, S, c, k, o.terr, o.seed, o.lod || K.mid);
    return { hf: () => 0, xy: S.xy, chimAt: [0.38, 0.38] };
  }
  const slot = SLOT.ROOF + k;
  const sty = o.shingle?.[k] ?? 0, colsF = SHINGLE_COLS[sty]! * COLS_V2;
  const id = (o.seed * 131 + k * 17) * 1009;
  const side = o.chimSide ?? 0;
  const out: RoofOut = { hf: (s, t) => S.h(s, t) / FLOOR_HEIGHT, xy: S.xy, chimAt: o.chimMode === 1 ? (side === 0 ? [1, 0.45] : [0.45, 1]) : o.chimMode === 2 ? (side === 0 ? [1, 0.3] : [0.3, 1]) : [0.28, 0.28] };
  const { sMax, tMax } = S;
  const up: V3 = [0, 0, 1];
  // STYLE_V2: smooth normals from the height field, occlusion spots (chimney, dormer) and the tile extras.
  const v2on = STYLE_V2 && !o.lod;
  const NF = v2on ? fieldNormal(S, k) : null;
  const cellD = o.cell;
  const slopeUp = S.upS || S.upT, dp = o.dormerP ?? 0.4;
  const wantDormer = S.eaveS !== S.eaveT && !slopeUp && !S.valS && !S.valT && !S.shS && !S.shT && !o.chimney && !cellD?.chimney && !cellD?.dormers.length && !eaveArmBlind && rnd(o.seed, k + 50) < dp;
  const spots: { x: number; y: number; r: number }[] = [];
  if (v2on) {
    if (o.chimney) { const [x, y] = S.xy(out.chimAt[0], out.chimAt[1]); spots.push({ x, y, r: 0.34 }); }
    if (wantDormer) { const b = S.eaveT ? S.p3(0.5, 0.86) : S.p3(0.86, 0.5); spots.push({ x: b[0], y: b[1], r: 0.5 }); }
  }
  const aoAt = (p: V3): number => { let a = 1; for (const sp of spots) { const t = clamp((Math.hypot(p[0] - sp.x, p[1] - sp.y) - sp.r * 0.45) / (sp.r * 0.55)); a = Math.min(a, 0.55 + 0.45 * t * t * (3 - 2 * t)); } return a; };
  const tvS: TileV2 | undefined = NF ? { nf: (a, x) => NF(a, x), ao: aoAt } : undefined;
  const tvT: TileV2 | undefined = NF ? { nf: (a, x) => NF(x, a), ao: aoAt } : undefined;

  if (o.lod) {
    // Light copy: one flat quad per shingle cell with baked tone and a darker top edge, so the courses still read from afar.
    // Each style keeps its character: slate is finer and even, shake is coarse with strong course contrast and a rolled ridge, scallop is the default.
    const cells = sty === 1 ? 4 : LOD_CELLS, st = STY[sty]!;
    const nS = Math.max(1, Math.round(sMax * cells)), nT = Math.max(1, Math.round(tMax * cells));
    const alongT = slopeUp ? S.upT : S.eaveT && !S.eaveS;
    for (let i = 0; i < nS; i++) for (let j = 0; j < nT; j++) {
      const s0 = (i / nS) * sMax, s1 = ((i + 1) / nS) * sMax, t0 = (j / nT) * tMax, t1 = ((j + 1) / nT) * tMax;
      const base = st.tone - 0.1 + st.toneJ * 0.95 * rnd(o.seed * 41 + k * 7 + i, j) * (sty === 1 ? 0.7 : 1);
      const lo = sty === 2 ? 0.78 : sty === 1 ? 0.92 : 0.88, hi = 1.0; // top (ridge side) and bottom (eave side) of the course
      const shS = (s: boolean, t: boolean): number => base * (alongT ? (t ? hi : lo) : (s ? hi : lo));
      const zr = (p: V3) => 0.8 + 0.2 * Math.pow(clamp(p[2] / RM), 0.6);
      const p00 = S.p3(s0, t0), p10 = S.p3(s1, t0), p11 = S.p3(s1, t1), p01 = S.p3(s0, t1);
      K.quad(p00, p10, p11, p01, slot, up, [shS(false, false) * zr(p00), shS(true, false) * zr(p10), shS(true, true) * zr(p11), shS(false, true) * zr(p01)]);
    }
    // Ridge strip (slate: terracotta cap; shake: a rolled, lighter ridge).
    if (sty > 0 && S.eaveS !== S.eaveT) {
      const on = (u: number, off: number): V3 => { const p = alongT ? S.p3(u * sMax, off) : S.p3(off, u * tMax); return [p[0], p[1], p[2] + 0.02]; };
      const w = sty === 1 ? 0.05 : 0.08;
      K.quad(on(0, 0), on(1, 0), on(1, w), on(0, w), sty === 1 ? SLOT.CHIMNEY : slot, up, sty === 1 ? [1, 1, 0.95, 0.95] : [1.25, 1.25, 1.1, 1.1]);
    }
  } else if (NF) {
    slabV2(K, S, NF, slot, K.mid ? 2 : 4, (p) => (K.mid ? 0.95 : 0.74) * (0.85 + 0.15 * clamp(p[2] / RM + 0.1)) * aoAt(p));
  } else {
    // Deck: 2 x 2 patches following the surface, a little below the shingles (it shows as dark joints between them).
    const node = (i: number, j: number): V3 => { const p = S.p3((i / 2) * sMax, (j / 2) * tMax); return [p[0], p[1], p[2] - 0.05]; };
    const nodeShade = (i: number, j: number) => 0.6 * (0.85 + 0.15 * clamp(node(i, j)[2] / RM + 0.1));
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) K.quad(node(i, j), node(i + 1, j), node(i + 1, j + 1), node(i, j + 1), slot, up, [nodeShade(i, j), nodeShade(i + 1, j), nodeShade(i + 1, j + 1), nodeShade(i, j + 1)]);
  }

  /** STYLE_V2 gable end: king post, collar beam and a strut (half round timber sweeps), and a half diamond or round window (`win` 1 or 2, glows like the others) on the centre line. Each cell draws its half; the two meet at u = 0. */
  const gableFrame = (edge: (u: number, ext?: number) => V3, dirOut: V3, win: number, valley: boolean) => {
    const e0 = edge(0), e1 = edge(1), hw = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]), H = e0[2];
    if (hw < 0.2 || H < 0.2) return;
    const ax: V3 = [(e1[0] - e0[0]) / hw, (e1[1] - e0[1]) / hw, 0];
    let nn: V3 = [ax[1], -ax[0], 0]; if (nn[0] * dirOut[0] + nn[1] * dirOut[1] < 0) nn = [-nn[0], -nn[1], 0];
    const W = (d: number, z: number, off = 0.006): V3 => [e0[0] + ax[0] * d + nn[0] * off, e0[1] + ax[1] * d + nn[1] * off, z];
    // Height of the roof edge above the wall at distance d from the centre line (sampled: it is not always straight).
    const ds: number[] = [], zs: number[] = [];
    for (let i = 0; i <= 8; i++) { const p = edge(i / 8); ds.push(Math.hypot(p[0] - e0[0], p[1] - e0[1])); zs.push(p[2]); }
    const zAt = (d: number) => { for (let i = 1; i <= 8; i++) if (d <= ds[i]!) return zs[i - 1]! + (zs[i]! - zs[i - 1]!) * clamp((d - ds[i - 1]!) / Math.max(1e-6, ds[i]! - ds[i - 1]!)); return zs[8]!; };
    const dAt = (z: number) => { for (let i = 1; i <= 8; i++) if (zs[i]! <= z) return ds[i - 1]! + (ds[i]! - ds[i - 1]!) * clamp((zs[i - 1]! - z) / Math.max(1e-6, zs[i - 1]! - zs[i]!)); return ds[8]!; };
    const sw = (pts: V3[], r = 0.013) => rollV2(K, pts, null, r, -0.1, Math.PI + 0.1, SLOT.TIMBER, (_i, phi) => 0.78 + 0.32 * Math.sin(phi), false, nn, 0);
    sw([W(0, 0.02), W(0, H * 0.5), W(0, H - 0.07)], 0.016); // king post
    const r = Math.min(0.1, 0.22 * H), zw = 0.5 * H;
    if (win && !valley && zw + r < H - 0.04 && zAt(r) > zw + 0.02 && r > 0.04) {
      // Window on the post: a half diamond or round (the post is its mullion), glowing like the other windows.
      const pts: [number, number][] = win === 2 ? Array.from({ length: 7 }, (_, i) => [r * Math.sin((i / 6) * Math.PI), zw + r * Math.cos((i / 6) * Math.PI)] as [number, number]) : [[0, zw + r], [r, zw], [0, zw - r]];
      for (let i = 0; i + 1 < pts.length; i++) K.tri(W(0, zw, 0.003), W(pts[i]![0], pts[i]![1], 0.003), W(pts[i + 1]![0], pts[i + 1]![1], 0.003), SLOT.GLASS, nn, 1, 0.9, 0.9);
      sw(pts.map(([d, z]) => W(d, z, 0.008)), 0.012);
      return;
    }
    // No window: a collar beam and a strut from its end down to the post foot.
    const zc = 0.42 * H, dc = Math.max(0.05, dAt(zc + 0.06) - 0.03);
    sw([W(0, zc), W(dc / 2, zc), W(dc, zc)]);
    sw([W(dc - 0.01, zc - 0.01), W(dc / 2, zc / 2), W(0.02, 0.025)], 0.011);
  };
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
    // Shoulder: the end wall steps up above the roof edge (two steps, higher towards the ridge) under a rounded cap in the roof colour.
    if (alongS ? S.shS : S.shT) {
      const nb = 6, th = 0.045, hgt = (i: number) => (i < 2 ? SHOULDER_H * 1.8 : SHOULDER_H);
      const inward = (p: V3, z: number): V3 => [p[0] - dirOut[0] * th, p[1] - dirOut[1] * th, z];
      const lift = (p: V3, z: number): V3 => [p[0], p[1], p[2] + z];
      for (let i = 0; i < nb; i++) {
        const a = edge(i / nb, (alongS ? tMax : sMax)), b = edge((i + 1) / nb, (alongS ? tMax : sMax)), ha = hgt(i);
        K.quad(a, b, lift(b, ha), lift(a, ha), wallSlot, dirOut, [0.95, 0.95, 1, 1]);
        if (o.lod) { K.quad(lift(a, ha), lift(b, ha), inward(b, b[2] + ha), inward(a, a[2] + ha), SLOT.ROOF + k, up, [1.1, 1.1, 1.1, 1.1]); continue; }
        K.quad(inward(a, a[2]), inward(b, b[2]), inward(b, b[2] + ha), inward(a, a[2] + ha), wallSlot, [-dirOut[0], -dirOut[1], 0], [0.7, 0.7, 0.9, 0.9]);
        const ca: V3 = [a[0] - dirOut[0] * th / 2, a[1] - dirOut[1] * th / 2, a[2] + ha], cb: V3 = [b[0] - dirOut[0] * th / 2, b[1] - dirOut[1] * th / 2, b[2] + ha];
        K.beam(ca, cb, up, th + 0.014, 0.012, SLOT.ROOF + k, 1.1, 0.012);
        const dir: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        if (i === 2) K.quad(lift(a, SHOULDER_H), lift(a, SHOULDER_H * 1.8), inward(a, a[2] + SHOULDER_H * 1.8), inward(a, a[2] + SHOULDER_H), wallSlot, dir, [1, 1, 0.9, 0.9]); // the step, facing down the slope
        if (i === nb - 1) K.quad(b, lift(b, ha), inward(b, b[2] + ha), inward(b, b[2]), wallSlot, dir, [0.9, 1, 1, 0.9]);
      }
    }
    
    if (o.lod) return;
    if (alongS ? S.shS : S.shT) { if (NF) gableFrame(edge, dirOut, 0, true); return; }
    if (NF) {
      // V2: a rolled rim in the roof colour finishes the rake (below); under it a timber bargeboard follows the roof edge and curls out at the eave end.
      const ext = alongS ? tMax : sMax, nb = 8, off = 0.026, pts: V3[] = [];
      for (let i = 0; i <= nb; i++) { const p = edge(i / nb, ext); pts.push([p[0] + dirOut[0] * off, p[1] + dirOut[1] * off, p[2] - 0.052]); }
      const e = pts[nb]!, d = norm(sub(e, pts[nb - 1]!));
      pts.push([e[0] + d[0] * 0.02 + dirOut[0] * 0.03, e[1] + d[1] * 0.02 + dirOut[1] * 0.03, e[2] + d[2] * 0.02 - 0.004], [e[0] + d[0] * 0.025 + dirOut[0] * 0.055, e[1] + d[1] * 0.025 + dirOut[1] * 0.055, e[2] + 0.018]);
      rollV2(K, pts, null, 0.013, -0.1, Math.PI + 0.1, SLOT.TIMBER, (_i, phi) => 0.78 + 0.32 * Math.sin(phi), false, dirOut, 0);
      gableFrame(edge, dirOut, ((o.gw ?? 0) >> (2 * (alongS ? k : 4 + k))) & 3, alongS ? S.valS : S.valT);
      return;
    }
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
  if (o.finial) finial(K, S.p3(0, 0));
  if (o.cupola && NF) cupolaV2(K, S.p3(0, 0), SLOT.WALL + k, o.seed * 31 + k);

  // Shingles.
  const idBase = id, NC = K.mid ? 4 : COURSES, dr = 1 / NC; // tier 1: fewer, larger tiles
  if (S.eaveS && S.eaveT) {
    // Hip: courses as L-shaped rings round the apex; the two arms of a ring run towards their own eave.
    for (let i = 0; i * dr < 1 - 1e-6; i++) {
      const m = 1 - i * dr;
      const bS = i === 0 ? sMax : m, bT = i === 0 ? tMax : m;
      const ext1 = i === 0 ? tMax : m, cols1 = Math.max(1, Math.round(ext1 * NC * colsF));
      spans(ext1, cols1, i % 2 === 1).forEach(([a0, a1], j) => tile(K, (a, x) => S.p3(a, x), slot, idBase + i * 211 + j, bS, Math.max(bS - dr * 1.45, 0), a0, a1, RM, 0.004, (y) => y, i === 0, sty, tvS));
      const ext = m - dr;
      if (ext > 0.05) {
        const cols2 = Math.max(1, Math.round(ext * NC * colsF));
        spans(ext, cols2, i % 2 === 1).forEach(([a0, a1], j) => tile(K, (a, x) => S.p3(x, a), slot, idBase + 5000 + i * 211 + j, bT, Math.max(bT - dr * 1.45, 0), a0, a1, RM, 0.007, (y) => y, i === 0, sty, tvT));
      }
    }
  } else {
    // Single slope (or flat): courses run down towards the eave, from the eave back to the ridge.
    const alongT = slopeUp ? S.upT : S.eaveT && !S.eaveS;
    const aMax = alongT ? tMax : sMax, across = alongT ? sMax : tMax;
    const cols = Math.max(1, Math.round(across * NC * colsF));
    // Wide hall and lean-to (S4): the slope rises from the vertex towards a ridge or wall border, so the courses are flipped: laid from the vertex side up.
    const surf: Surf3 = slopeUp ? (alongT ? (a, x) => S.p3(x, aMax - a) : (a, x) => S.p3(aMax - a, x)) : alongT ? (a, x) => S.p3(x, a) : (a, x) => S.p3(a, x);
    const tvU: TileV2 | undefined = NF ? { nf: alongT ? (a, x) => NF(x, aMax - a) : (a, x) => NF(aMax - a, x), ao: aoAt } : undefined;
    for (let r = 0; aMax - r * dr > 0.05; r++) {
      const b = aMax - r * dr, top = Math.max(b - dr * 1.45, 0);
      spans(across, cols, r % 2 === 1).forEach(([a0, a1], j) => tile(K, surf, slot, idBase + r * 97 + j, b, top, a0, a1, RM, 0.004, undefined, r === 0, sty, slopeUp ? tvU : alongT ? tvT : tvS));
    }
    // Ridge half cap along the border opposite the eave (the neighbouring quad adds its own half).
    if (slopeUp ? !S.lean : S.eaveS !== S.eaveT) {
      const n = sty === 1 ? 6 : 4, wcap = sty === 2 ? 0.09 : 0.06, hcap = sty === 2 ? 0.07 : 0.045;
      const on = (u: number, off: number): V3 => (slopeUp ? (alongT ? S.p3(u * sMax, 1 - off) : S.p3(1 - off, u * tMax)) : alongT ? S.p3(u * sMax, off) : S.p3(off, u * tMax));
      const capSlot = sty === 1 ? SLOT.CHIMNEY : slot; // slate: segmented terracotta cap; shake: a thick rolled ridge
      const sgn = slopeUp ? -1 : 1; // a wide hall ridge is at the far border: this quadrant's half falls back towards the vertex
      const acrossDir: V3 = alongT ? [sgn * Math.sign(mid((k + 3) % 4)[0] - P[k]![0]), sgn * Math.sign(mid((k + 3) % 4)[1] - P[k]![1]), 0] : [sgn * Math.sign(mid(k)[0] - P[k]![0]), sgn * Math.sign(mid(k)[1] - P[k]![1]), 0];
      if (NF) {
        // V2: a rounded roll along the ridge (this quadrant's half, from the crest down to its own side; the neighbour adds the other half).
        const N = 10, line = Array.from({ length: N + 1 }, (_, i) => on(i / N, 0)), tone = sty === 1 ? 1.1 : 1.0;
        rollV2(K, line, acrossDir, sty === 2 ? 0.05 : 0.036, Math.PI / 2, -0.15, capSlot, (i, phi) => tone * (0.86 + 0.3 * rnd(idBase, i >> 1)) * (0.8 + 0.4 * Math.max(0, Math.sin(phi))));
      } else for (let i = 0; i < n; i++) {
        const ra = on(i / n, 0), rb = on((i + 1) / n, 0), qa = on(i / n, wcap), qb = on((i + 1) / n, wcap), ma = on(i / n, wcap * 0.5), mb = on((i + 1) / n, wcap * 0.5);
        const lift = (p: V3, z: number): V3 => [p[0], p[1], p[2] + z];
        const sh = (0.8 + 0.3 * rnd(idBase, i)) * (sty === 1 ? (i % 2 ? 1.08 : 0.96) : 1);
        if (sty === 2) {
          K.quad(lift(ra, hcap * 0.8), lift(rb, hcap * 0.8), lift(mb, hcap), lift(ma, hcap), slot, up, [sh * 1.1, sh * 1.1, sh * 1.2, sh * 1.2]);
          K.quad(lift(ma, hcap), lift(mb, hcap), lift(qb, 0.012), lift(qa, 0.012), slot, up, [sh * 1.2, sh * 1.2, sh, sh]);
        } else K.quad(lift(ra, hcap), lift(rb, hcap), lift(qb, 0.012), lift(qa, 0.012), capSlot, up, [sh * 1.15, sh * 1.15, sh, sh]);
        // Thickness on the outer side of the half cap: normal points away from the ridge line (towards +across).
        K.quad(lift(qa, 0.012), lift(qb, 0.012), lift(qb, -0.01), lift(qa, -0.01), capSlot, acrossDir, [sh * 0.8, sh * 0.8, sh * 0.5, sh * 0.5]);
      }
    }
  }

  // Hip caps: a bevelled beam down the hip from apex to eave corner (same cap as the ridge: terracotta on slate, a thick roll on shake).
  if (S.eaveS && S.eaveT) {
    const n = 5, e = sty === 2 ? 0.065 : 0.045, hz = sty === 2 ? 0.07 : 0.05, capSlot = sty === 1 ? SLOT.CHIMNEY : slot;
    if (NF) {
      // V2: a rounded roll down the hip, tapering to a soft end at the eave corner.
      const N = 10, line = Array.from({ length: N + 1 }, (_, i) => S.p3((i / N) * 0.98, (i / N) * 0.98)), tone = sty === 1 ? 1.1 : 1.0;
      rollV2(K, line, null, sty === 2 ? 0.05 : 0.036, -0.15, Math.PI + 0.15, capSlot, (i, phi) => tone * (0.86 + 0.3 * rnd(idBase + 77, i >> 1)) * (0.8 + 0.4 * Math.max(0, Math.sin(phi))), true);
    } else for (let i = 0; i < n; i++) {
      const u0 = (i / n) * 0.98, u1 = ((i + 1) / n) * 0.98;
      const rd = (u: number): V3 => { const p = S.p3(u, u); return [p[0], p[1], p[2] + hz]; };
      const lf = (u: number): V3 => { const p = S.p3(Math.min(u + e, sMax), Math.max(u - e, 0)); return [p[0], p[1], p[2] + 0.012]; };
      const rt = (u: number): V3 => { const p = S.p3(Math.max(u - e, 0), Math.min(u + e, tMax)); return [p[0], p[1], p[2] + 0.012]; };
      const sh = (0.85 + 0.2 * rnd(idBase + 77, i)) * (sty === 1 ? (i % 2 ? 1.08 : 0.96) : 1);
      K.quad(rd(u0), rd(u1), lf(u1), lf(u0), capSlot, up, [sh * 1.15, sh * 1.1, sh, sh]);
      K.quad(rd(u0), rd(u1), rt(u1), rt(u0), capSlot, up, [sh * 1.15, sh * 1.1, sh * 0.9, sh * 0.9]);
    }
  }

  // STYLE_V2: rolled rim along every free eave.
  if (NF) {
    const outS: V3 = [Math.sign(mid(k)[0] - P[k]![0]), Math.sign(mid(k)[1] - P[k]![1]), 0], outT: V3 = [Math.sign(mid((k + 3) % 4)[0] - P[k]![0]), Math.sign(mid((k + 3) % 4)[1] - P[k]![1]), 0];
    const rimShade = (p: V3) => 1.0 * aoAt(p) * (0.88 + 0.12 * clamp(p[2] / RM + 0.2));
    if ((S.eaveS && !S.valS) || (S.gA && !S.shS)) rimV2(K, S, NF, slot, true, outS, rimShade, S.gA || S.eaveT || S.gB);
    if ((S.eaveT && !S.valT) || (S.gB && !S.shT)) rimV2(K, S, NF, slot, false, outT, rimShade, S.gB || S.eaveS || S.gA);
  }

  // Fascia boards and soffits along every eave.
  const fascia = (alongS: boolean) => {
    const n = 4, ext = alongS ? tMax : sMax;
    const tip = (u: number): V3 => (alongS ? S.p3(sMax, u * ext) : S.p3(u * ext, tMax));
    const wall = (u: number): V3 => (alongS ? S.p3(1, Math.min(u * ext, 1)) : S.p3(Math.min(u * ext, 1), 1));
    const dirOut: V3 = alongS ? [Math.sign(mid(k)[0] - P[k]![0]), Math.sign(mid(k)[1] - P[k]![1]), 0] : [Math.sign(mid((k + 3) % 4)[0] - P[k]![0]), Math.sign(mid((k + 3) % 4)[1] - P[k]![1]), 0];
    for (let i = 0; i < n; i++) {
      const a = tip(i / n), b = tip((i + 1) / n);
      // Edge treatment per style: scallop a timber fascia; slate a thin cream eave line; shake none (a soft edge, the thick shakes show).
      const drop = NF ? RIM_R * 2 : sty === 1 ? 0.04 : 0.065;
      const la: V3 = [a[0], a[1], a[2] - drop], lb: V3 = [b[0], b[1], b[2] - drop];
      if (sty !== 2 && !NF) K.quad([a[0], a[1], a[2] - 0.022], [b[0], b[1], b[2] - 0.022], lb, la, sty === 1 ? SLOT.TRIM : SLOT.TIMBER, dirOut, [0.95, 0.95, 0.8, 0.8]);
      const wa = wall(i / n), wb = wall((i + 1) / n);
      if (!NF) K.quad([wa[0], wa[1], wa[2] - 0.03], [wb[0], wb[1], wb[2] - 0.03], lb, la, SLOT.TIMBER, [0, 0, -1], [0.45, 0.45, 0.55, 0.55]);
    }
  };
  if (S.eaveS && !S.valS) fascia(true);
  if (S.eaveT && !S.valT) fascia(false);

  // Dormer: a small gabled box on a single-slope corner, window facing the open side.
  if (wantDormer) dormer(K, S, o, k, S.eaveT, idBase, sty);
  return out;
}

/** Small gabled dormer: plaster cheeks and front, timber-framed mullioned window, shingled roof. */
function dormer(K: Kit, S: RoofSurf, o: RoofCtx, k: number, alongT: boolean, id: number, style: number): void {
  const sd = 0.86, td = 0.5;
  const a0 = sd; // dormer position along the slope axis (s or t)
  const surf = (a: number, x: number) => (alongT ? S.p3(x, a) : S.p3(a, x));
  const base = alongT ? S.p3(td, sd) : S.p3(sd, td);
  const eps = 0.05;
  const g = (surf(a0 - eps, 0.5)[2] - surf(a0 + eps, 0.5)[2]) / (2 * eps * HALF); // rise per metre going up the slope
  if (g < 0.2) return;
  o.cell?.dormers.push({ x: base[0], y: base[1], r: 0.28 });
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
  const v2d = STYLE_V2, shT = (_i: number, phi: number) => 0.78 + 0.32 * Math.sin(phi);
  /** STYLE_V2 half-round timber sweep on the dormer front (bulging along the front normal). */
  const sw = (pts: V3[], rad: number) => rollV2(K, pts, null, rad, -0.1, Math.PI + 0.1, T, shT, false, wd(1, 0, 0), 0);
  if (v2d) {
    sw([wp(0.0, wx0 - 0.012, wz0 - 0.012), wp(0.0, wx0 - 0.012, wz1 + 0.014)], 0.017);
    sw([wp(0.0, wx1 + 0.012, wz0 - 0.012), wp(0.0, wx1 + 0.012, wz1 + 0.014)], 0.017);
    sw([wp(0.0, wx0 - 0.012, wz1 + 0.014), wp(0.0, 0, wz1 + 0.014), wp(0.0, wx1 + 0.012, wz1 + 0.014)], 0.017);
    sw([wp(0.012, wx0 - 0.026, wz0 - 0.014), wp(0.012, 0, wz0 - 0.014), wp(0.012, wx1 + 0.026, wz0 - 0.014)], 0.021);
    sw([wp(-0.012, 0, wz0), wp(-0.012, 0, wz1)], 0.008);
    sw([wp(-0.012, wx0, (wz0 + wz1) / 2), wp(-0.012, wx1, (wz0 + wz1) / 2)], 0.008);
  } else {
  K.box(F, [-0.03, wx0 - fr, wz0 - fr], [0.022, wx0, wz1 + fr], T, 1, 'b');
  K.box(F, [-0.03, wx1, wz0 - fr], [0.022, wx1 + fr, wz1 + fr], T, 1, 'b');
  K.box(F, [-0.03, wx0, wz0 - fr], [0.026, wx1, wz0], T, 1, 'b');
  K.box(F, [-0.03, wx0, wz1], [0.022, wx1, wz1 + fr], T, 1, 'b');
  K.box(F, [-0.022, -0.012, wz0], [0.012, 0.012, wz1], T, 1, 'bt');
  K.box(F, [-0.022, wx0, (wz0 + wz1) / 2 - 0.01], [0.012, wx1, (wz0 + wz1) / 2 + 0.01], T, 1, 'bt');
  }
  // Gabled roof: two shingled planes meeting at a ridge, with a small overhang at the front.
  const ef = 0.05, cr = hw + 0.035;
  for (const sgn of [-1, 1]) {
    const S3: Surf3 = (along, across) => wp(ef + across * (er - ef), sgn * cr * along, zt + Rd - (Rd + 0.02) * along);
    plane(K, S3, SLOT.ROOF + k, id + 40000 + (sgn > 0 ? 500 : 0), 3, style === 1 ? 4 : 5, style);
    // Bargeboard along the eave edge of the plane (STYLE_V2: a rolled rim in the roof colour).
    if (v2d) rollV2(K, [wp(ef, sgn * cr, zt - 0.02), wp((ef + er) / 2, sgn * cr, zt - 0.02), wp(er, sgn * cr, zt - 0.02)], null, 0.012, -0.1, Math.PI + 0.1, SLOT.ROOF + k, (_i, phi) => 0.9 + 0.3 * Math.sin(phi), false, wd(0, sgn, 0), 0);
    else K.quad(wp(ef, sgn * cr, zt - 0.02), wp(er, sgn * cr, zt - 0.02), wp(er, sgn * cr, zt - 0.07), wp(ef, sgn * cr, zt - 0.07), T, wd(0, sgn, 0), [0.9, 0.9, 0.7, 0.7]);
  }
  // Ridge cap along the apex and bargeboards framing the gable front (a finished little roof, not a bare wedge).
  if (v2d) {
    rollV2(K, [wp(ef + 0.01, 0, zt + Rd + 0.004), wp((ef + er * 0.6) / 2, 0, zt + Rd + 0.004), wp(er * 0.6, 0, zt + Rd + 0.004)], null, 0.02, -0.1, Math.PI + 0.1, SLOT.ROOF + k, (_i, phi) => 0.9 + 0.3 * Math.sin(phi), true);
    for (const sgn of [-1, 1]) sw([wp(ef + 0.008, sgn * cr, zt - 0.03), wp(ef + 0.008, sgn * cr * 0.5, zt + Rd * 0.5 - 0.01), wp(ef + 0.008, 0, zt + Rd + 0.006)], 0.013);
    return;
  }
  K.box(F, [er * 0.6, -0.018, zt + Rd - 0.02], [ef + 0.01, 0.018, zt + Rd + 0.012], style === 1 ? SLOT.CHIMNEY : T, 1, 'b');
  for (const sgn of [-1, 1]) K.beam(wp(ef + 0.004, sgn * cr, zt - 0.03), wp(ef + 0.004, 0, zt + Rd + 0.008), wd(1, 0, 0), 0.036, 0.012, T, 1, 0.008);
  void sd;
}

/** Finial on a tower cone: a turned post, a bead and a tip (terracotta), chamfered like everything else. */
function finial(K: Kit, [x, y, z]: V3): void {
  K.prism(x, y, 0.016, z - 0.03, z + 0.11, SLOT.TIMBER, 0.006, 1);
  K.prism(x, y, 0.034, z + 0.11, z + 0.16, SLOT.CHIMNEY, 0.012, 1);
  K.prism(x, y, 0.014, z + 0.16, z + 0.23, SLOT.TIMBER, 0.005, 1);
}
