import { gableShell, gableSwell, gableTop, GABLE_TUCK } from './walls2';
import { FLOOR_HEIGHT, QUAD } from '../../../config';
import { rules } from '../rules';
import { clamp, cross, Frame, Kit, mid, norm, P, rnd, SLOT, sub, type NV, type V3 } from '../../../modules/kit';
import { cupola } from './walls';
import type { States } from '../../../modules/select';
import { terraceCorner } from './terrace';
import { fieldNormal, rim, roll, slab } from './roofparts';
import { extras } from './extras';
import { coverRoof, hoist, snowCap } from './roofcover';

/**
 * Roofs. Each roof corner (a vertex's quadrant of the cell) is a height field over (s, t) in 0..1 from the
 * vertex (s = t = 0, the apex) to the cell centre; s = 1 and t = 1 are the dual-cell borders towards the
 * neighbours k+1 and k-1. Corner heights depend only on the corner states, so neighbouring pieces meet exactly.
 * A border towards empty space is an eave (height 0, slightly flared, with a small overhang); towards another
 * roof corner it is a ridge (height R, with a gentle sag between vertices).
 * Detail: individual shingles laid in overlapping courses on a darker deck, ridge and hip caps, fascia boards,
 * gable ends and occasional dormers. `lod` replaces all of it by the bare deck with baked colour variation.
 */
const RM = rules.roofRise * FLOOR_HEIGHT; // roof rise in metres
const SHOULDER_H = 0.06; // shoulder step above the roof edge (0.25 P)
const HALF = QUAD * 0.5; // metres per unit of s or t
const OV = 0.055 / HALF; // eave overhang in s/t units
/** Extra eave reach (metres) of the shell roofs: deep eaves. */
export const SHELL_OV = 0.065;
const OV_E = 0.15 / HALF; // eastern eaves reach much further out
const FLARE_E = 0.06, CURL_E = 0.03; // eastern: the eave sweeps up, and the eave corners curl higher still
/** Eastern: the pitch is concave (a sagging curve from the ridge to the eave): heights below the standard ridge height follow z^CONC, so the roof is steep under the ridge and flattens towards the eave before the flare lifts the tip. A function of z alone, so neighbouring corners agree on shared borders. */
const CONC = 1.7;
const concave = (z: number, rm: number): number => (z <= 0 ? z : z < rm ? Math.pow(z / rm, CONC) * rm : z);
/** Tile style of the eastern roofs: pan tiles in long narrow rows that run down the slope, with dark joints between them. */
const STY_E = { gap: 0.16, wj: 0.02, bj: 0.01, lb: 0.024, lbj: 0.004, tone: 0.98, toneJ: 0.1, yaw: 0.002 };
/** Depth of the cone skirt below the eave: small, because the wall top is level with the eave and anything deeper shows the plaster and timber above the roof at the shaft corners. */
const SKIRT = 0.012;
const FLARE = 0.015, SAG = 0.012; // metres (gentle: the references flare a little, never a pagoda)
const COURSES = 9; // shingle courses per quadrant side (course pitch 0.1 m, tiles about 0.14 m wide, like the hero)
const COLS_F = 0.75; // columns per course relative to the courses
const LOD_CELLS = 3; // baked tile cells per quadrant side in the light copy
const sq = (x: number) => x * x;
/** Column spans of one course: `cols` tiles over `ext`; odd courses are shifted by half a tile (clipped at both ends) so the joints do not line up. */
const spans = (ext: number, cols: number, odd: boolean): [number, number][] => {
  const w = ext / cols, out: [number, number][] = [];
  for (let j = 0; j <= cols; j++) {
    const a = Math.max(0, (j - (odd ? 0.5 : 0)) * w), b = Math.min(ext, (j + 1 - (odd ? 0.5 : 0)) * w);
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
  /** Gable windows, 2 bits per gable slot (k for the s border, 4+k for the t border): 0 none, 1 diamond, 2 round. Chosen per shared edge so both halves agree. */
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
  /** Per-corner roof rise multiplier (1 = the rules' roofRise); border heights use the mean of the two vertices so neighbours always meet. */
  rise?: readonly number[];
  /** See `Mods`: gambrel/mansard corners, half-hip gable ends, wide-hall ridge borders. */
  prof?: number; half?: number; wide?: number; bell?: number;
  /** This cell draws the cupola at the apex of this corner. */
  cupola?: boolean;
  /** Kit v2 (docs/visual-guide.md): the roof surface, tiles, caps and rims are built per building (roof2.ts); this corner draws only gable ends, finials and cupolas. */
  shell?: boolean;
  /** Probability of a dormer per eligible corner (default 0.4). */
  dormerP?: number;
  /** Bit k: corner k stands on a stone building, so its gable end is masonry too (only stone is multi-storey in Hearthmoor). */
  stone?: number;
  /** Terrace decks of this cell are crenellated (merlons) instead of railed (Hearthmoor keeps). */
  crenel?: boolean;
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
  /** The slope rises along s (wS or lS: the s border is a wide-hall ridge or a taller wall) or along t; the courses run from the vertex up to that border. */
  upS: boolean; upT: boolean; lean: boolean;
  xy(s: number, t: number): [number, number];
  /** Surface height in metres. */
  h(s: number, t: number): number;
  p3(s: number, t: number): V3;
}

const ONES = [1, 1, 1, 1] as const;

/** `prof` bit k: corner k has the gambrel/mansard profile; `half` as `shoulder`: half-hip on that gable end; `wide` bit k: the s border of corner k is the ridge of a wide hall (bit 4+k: the t border). */
export interface Mods { valley: number; shoulder: number; tower: number; prof?: number; half?: number; wide?: number; bell?: number; /** Extra eave overhang in metres (thatch). */ ov?: number }
const NO_MODS: Mods = { valley: 0, shoulder: 0, tower: 0 };
/** Gambrel/mansard fall-off: x is the distance from the ridge to the eave (0 to 1), the result the height fraction (shallow upper half, steep lower half). */
const G = (x: number) => (x < 0.5 ? 1 - 0.56 * x : 0.72 - 1.44 * (x - 0.5));
/** G(x) / (1 - x): a corner with no eave of its own but a profile (mansard) neighbour follows the same fall-off along the border they share. */
const WG = (x: number) => (x >= 1 ? 1.44 : G(x) / (1 - x));
const smin = (a: number, b: number, k: number) => { const hh = clamp(0.5 + (0.5 * (b - a)) / k); return b + (a - b) * hh - k * hh * (1 - hh); };
/** Bell hub: share of the apex height that is dome (the rest is the plain pyramid). */
const BELL = 0.5;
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
  const cone = ((mods.tower >> k) & 1) === 1 && !extras().eastern; // (eastern: a pagoda is a steep hip with curled eaves, not a cone)
  const nA = low(k1) || valS, nB = low(k3) || valT;
  // Gambrel/mansard profile, half-hip gable ends, wide hall ridge borders, and a lean-to (a roof corner whose neighbour is a taller wall: only a lone annex gets here).
  const bell = extras().eastern || extras().alpine ? 0 : ((mods.bell ?? 0) >> k) & 1,
    pf = extras().eastern || extras().alpine ? 0 : ((mods.prof ?? 0) >> k) & 1, halfS = gA && (((mods.half ?? 0) >> k) & 1) === 1, halfT = gB && (((mods.half ?? 0) >> (4 + k)) & 1) === 1;
  const wS = (((mods.wide ?? 0) >> k) & 1) === 1, wT = (((mods.wide ?? 0) >> (4 + k)) & 1) === 1, lS = c[k1] === 2, lT = c[k3] === 2;
  const eaveS = nA && !gA, eaveT = nB && !gB;
  const fB = eaveS ? 0 : 1, fD = eaveT ? 0 : 1, fC = nA || nB || low(k2) ? 0 : 1;
  // Border ridge heights are symmetric functions of the two vertices that share the border (mean rise), so cells always meet.
  // Interior of a block (no eave, no gable around the cell centre): crown the centre so a roof is never a flat plateau.
  const crown = fC === 1 && fB === 1 && fD === 1 && !wS && !wT && !extras().eastern ? 1.1 : 1;
  const ra = rise[k]!;
  // A wide hall (or lean-to) vertex stands at half the ridge height: the ridge at the partner border is the sum of the two halves, and so is the cell centre next to it.
  const rs = wS ? ra + rise[k1]! : lS ? 2 * ra : gA ? ra : (ra + rise[k1]!) / 2, rt = wT ? ra + rise[k3]! : lT ? 2 * ra : gB ? ra : (ra + rise[k3]!) / 2;
  const rc = wS ? ra + rise[k1]! : wT ? ra + rise[k3]! : crown * (ra + rise[k1]! + rise[k2]! + rise[k3]!) / 4;
  const E = !!extras().eastern, OVx = E ? OV_E : OV, FL = E ? FLARE_E : FLARE;
  const vkLean = !!extras().viking && lS !== lT;
  const leanEnd = (x: number) => { const u = clamp((x - 0.35) / 0.65); return 1 - u * u * (3 - 2 * u); };
  const h = (s: number, t: number) => {
    // A hip is a straight-edged pyramid (planar faces, straight hips); everything else a bilinear patch through the corner heights.
    let z: number;
    if (eaveS && eaveT) {
      if (cone) { const m = Math.max(s, t, (s + t) * 0.7071); z = m <= 1 ? RM * ra * Math.pow(1 - m, 1.35) : -SKIRT * clamp((m - 1) / 0.41); } // 8-sided cone; outside the octagon a short skirt drops over the shaft corners (no flat ledge)
      else z = RM * ra * (pf ? G(Math.max(s, t)) : Math.min(1 - s, 1 - t));
    } else if (pf && eaveS !== eaveT) z = eaveT ? RM * G(t) * ((1 - s) * ra + s * fB * rs) : RM * G(s) * ((1 - t) * ra + t * fD * rt);
    else if (pf && !eaveS && !eaveT && fC === 0) z = RM * ((1 - s) * (1 - t) * ra + s * (1 - t) * fB * rs * (nA ? 1 : WG(t)) + (1 - s) * t * fD * rt * (nB ? 1 : WG(s))); // shares its profile with the corner next door (roofgap.test.ts)
    else if (bell) z = RM * ((1 - s) * (1 - t) * ra * (1 - BELL) + s * (1 - t) * fB * rs + s * t * fC * rc + (1 - s) * t * fD * rt + ra * BELL * (1 - s * s) * (1 - t * t)); // dome: the apex stays at ra, rounded; zero extra on the two borders shared with the arms
    else if (vkLean && lS && eaveT) z = RM * ((1 - s) * (1 - t) * ra + s * rs * leanEnd(t)); // Viking lean-to: one clean pitched plane up to the wall, level along it, hipped down at the open end (no peak at the wall midpoint)
    else if (vkLean && lT && eaveS) z = RM * ((1 - s) * (1 - t) * ra + t * rt * leanEnd(s));
    else z = RM * ((1 - s) * (1 - t) * ra + s * (1 - t) * fB * rs + s * t * fC * rc + (1 - s) * t * fD * rt);
    if (E) z = concave(z, RM);
    // Half-hip: the gable wall stops at HIP_CUT of the ridge and a small hip slopes back from it.
    if (halfS && eaveT) z = smin(z, RM * ra * (HIP_CUT + (1 - HIP_CUT) * ((1 - s) / HIP_LEN)), 0.02);
    if (halfT && eaveS) z = smin(z, RM * ra * (HIP_CUT + (1 - HIP_CUT) * ((1 - t) / HIP_LEN)), 0.02);
    // Flare fades out towards a border shared with another roof corner, which does not know about this eave.
    const fl = (x: number) => (E ? sq(clamp((x - 0.45) / 0.55, 0, 1.3)) : sq(clamp((x - 0.5) / 0.5))); // eastern: the sweep goes on past the wall line, over the deep overhang
    if (eaveS) z += FL * fl(s) * (nB ? 1 : 1 - t * t);
    if (eaveT) z += FL * fl(t) * (nA ? 1 : 1 - s * s);
    if (E) { // upturned eave corners: where an eave meets a gable end (or a hip corner) the edge curls up
      const cu = (x: number) => sq(clamp((x - 0.62) / 0.4, 0, 1)); // a gentle, rounded upturn (no hooks)
      if (eaveS && gB) z += CURL_E * cu(s) * cu(t);
      if (eaveT && gA) z += CURL_E * cu(t) * cu(s);
      if (eaveS && eaveT) z += CURL_E * cu(s) * cu(t);
    }
    if (!E && !nA) z -= SAG * s * s * sq(1 - clamp(t));
    if (!E && !nB) z -= SAG * t * t * sq(1 - clamp(s));
    return z;
  };
  const ovx = (mods.ov ?? 0) / HALF;
  return { eaveS, eaveT, gA, gB, nA, nB, sMax: nA && !valS && !shS ? 1 + OVx + ovx : 1, tMax: nB && !valT && !shT ? 1 + OVx + ovx : 1, valS, valT, shS, shT, terrace: false, upS: wS || lS, upT: wT || lT, lean: lS || lT, xy, h, p3: (s, t) => [...xy(s, t), h(s, t)] };
}

type Surf3 = (along: number, across: number) => V3;

/**
 * Shingle styles (spec 4.1, three of them): per style the joint gap, jitter of width and length, tile thickness, tone range and tilt.
 * All share one tile layout (about 10 triangles), so the cost per tile is the same.
 */
const STY = [
  { gap: 0.06, wj: 0.02, bj: 0.02, lb: 0.02, lbj: 0.004, tone: 0.92, toneJ: 0.16, yaw: 0.004 }, // scallop: regular courses of rounded tiles, small variation (R5 #88)
  { gap: 0.025, wj: 0.01, bj: 0.01, lb: 0.016, lbj: 0.004, tone: 0.94, toneJ: 0.12, yaw: 0.002 }, // square slate: tight joints, even
  { gap: 0.09, wj: 0.1, bj: 0.15, lb: 0.026, lbj: 0.01, tone: 0.78, toneJ: 0.3, yaw: 0.012 }, // shake: irregular, thick, uneven tone
  { gap: 0.05, wj: 0.02, bj: 0.02, lb: 0.02, lbj: 0.004, tone: 0.9, toneJ: 0.08, yaw: 0.004 }, // thatch (Hearthmoor): no tiles, a smooth thick slab; the entry feeds the far copy and the tower cone
] as const;
/** Thatch: shingle style 3. Extra eave overhang (metres) and the radius of its rolled eave lip and ridge. */
/** Tiled roofs: radius of the bead along every free eave and rake, and how far it rides above the roof surface (above the lifted tile edges). */
const BEAD_R = 0.05, BEAD_LIFT = 0.03;
const THATCH_OV = 0.05, THATCH_RIM = 0.055, THATCH_CAP = 0.058;

type Ring = [number, number, number, number][];
/** Tile outline from the top edge down the right side, round the bottom, and up the left side: [across, along fraction down (0 top .. 1 bottom), lift factor, shade factor]. A round pillow: straight flanks, a full round lower edge (10 points). */
function outline(x0: number, x1: number, wd: number, eave = false): Ring {
  // The eave course ends in a straight, tidy edge (small corner radius) instead of the scallop that shows ragged teeth against the deck or terrace behind it.
  if (eave) return [
    [x0, 0, -0.2, 0.84], [x1, 0, -0.2, 0.84],
    [x1, 0.6, 0.35, 0.96], [x1, 0.9, 0.9, 1.0], [x1 - 0.05 * wd, 0.99, 1, 1.05],
    [x1 - 0.2 * wd, 1, 1, 1.08], [x0 + 0.2 * wd, 1, 1, 1.08], [x0 + 0.05 * wd, 0.99, 1, 1.05], [x0, 0.9, 0.9, 1.0], [x0, 0.6, 0.35, 0.96],
  ];
  return [
    [x0, 0, -0.2, 0.84], [x1, 0, -0.2, 0.84],
    [x1, 0.55, 0.35, 0.96], [x1 - 0.04 * wd, 0.82, 0.8, 1.0], [x1 - 0.16 * wd, 0.96, 1, 1.05],
    [x1 - 0.4 * wd, 1, 1, 1.08], [x0 + 0.4 * wd, 1, 1, 1.08], [x0 + 0.16 * wd, 0.96, 1, 1.05], [x0 + 0.04 * wd, 0.82, 0.8, 1.0], [x0, 0.55, 0.35, 0.96],
  ];
}

/**
 * One chunky shingle on a surface: a thick tile whose lower edge lifts off the surface (so each course laps over the one
 * below), with a thick front edge, mild per-tile jitter in tone, size and tilt, and baked occlusion at its top edge (under
 * the course above). `along` runs down the slope, `across` is sideways; `lim` optionally caps `across` as a function of
 * `along` (clips tiles cleanly at a hip). `style` picks the joint and jitter (see STY).
 */
/** Tile extras: the surface normal at (along, across) (same argument order as the tile's `S3`) and the baked occlusion factor at a point. */
export interface Tile { nf: (along: number, across: number) => NV; ao: (p: V3) => number }
const addN = (n: NV, d: V3, k: number): NV => { const v: NV = [n[0] + d[0] * k, n[1] + d[1] * k, n[2] + d[2] * k]; const l = Math.hypot(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; v.f = n.f; return v; };
const scaleN = (n: NV, k: number): NV => { const v: NV = [n[0] * k, n[1] * k, n[2] * k]; v.f = n.f; return v; };

function tile(K: Kit, S3: Surf3, slot: number, id: number, bot: number, top: number, a0: number, a1: number, zRef: number, lim: ((along: number) => number) | undefined, even: boolean, style: number, tv: Tile, ext = Infinity): void {
  const r = (n: number) => rnd(id, n), st = extras().eastern && style === 1 ? STY_E : STY[style]!;
  const w = a1 - a0, g = st.gap * w;
  // Jitter never pushes a tile past the edge of the roof (the first and last columns stop exactly at the verge, with the joint gap on the inside only).
  const x0 = a0 <= 1e-9 ? 0 : a0 + g + (r(1) - 0.5) * st.wj * w, x1 = a1 >= ext - 1e-9 ? ext : a1 - g + (r(2) - 0.5) * st.wj * w;
  const bb = even ? bot : bot + (r(3) - 0.5) * st.bj * (bot - top), len = bb - top;
  if (len < 0.03 || x1 - x0 < 0.02) return;
  const dd = S3(bb, (x0 + x1) / 2), ee = S3(top, (x0 + x1) / 2);
  const ks = clamp(Math.hypot(dd[0] - ee[0], dd[1] - ee[1], dd[2] - ee[2]) / 0.25, 0.4, 1); // small tiles (dormers) are thinner
  const lb = (st.lb + st.lbj * r(4)) * ks * 0.8, yaw = (r(5) - 0.5) * st.yaw * ks, xc = (x0 + x1) / 2;
  const base = 1 + (r(6) - 0.5 + 0.2 * (r(7) - 0.5)) * st.toneJ * 0.8; // one tone per roof with a small per-tile variation (R5 #88: the strong variation read as blotches)
  const wd = x1 - x0;
  const ring = outline(x0, x1, wd, even);
  const P3: V3[] = [], sh: number[] = [], NN: NV[] = [];
  let dx = dd[0] - ee[0], dy = dd[1] - ee[1];
  const dl = Math.hypot(dx, dy) || 1;
  dx /= dl; dy /= dl;
  const DN: V3 = [dx, dy, 0], AC: V3 = [-dy, dx, 0];
  // Tilt of the normal at each outline point (down the slope and sideways): rounds the tile so each one catches light on its lower edge and flanks.
  const KD = [-0.15, -0.15, 0.1, 0.3, 0.5, 0.55, 0.55, 0.5, 0.3, 0.1], KS = [0.05, 0.05, 0.22, 0.3, 0.3, 0.1, 0.1, 0.3, 0.3, 0.22];
  let ri = 0;
  for (const [x, f, lf, hs] of ring) {
    const y = top + f * len, xx = lim ? Math.min(x, lim(y)) : x;
    const p = S3(y, xx);
    P3.push([p[0], p[1], p[2] + lb * lf + yaw * (xx - xc) / (w || 1)]);
    const ao = tv.ao(p);
    let n = addN(tv.nf(y, xx), DN, KD[ri]! * ks);
    n = addN(n, AC, (xx > xc ? 1 : -1) * KS[ri]! * ks);
    NN.push(scaleN(n, 2)); // length 2 marks tile normals (the renderer normalises; the border test only compares slab and rim, length 1)
    sh.push(base * hs * ao * (0.8 + 0.2 * Math.pow(clamp(p[2] / zRef), 0.6)));
    ri++;
  }
  if (lim && lim(top) - x0 < 0.02) return;
  const UP: V3 = [0, 0, 1];
  const nq = (a: number, b: number, c: number, d: number) => [NN[a]!, NN[b]!, NN[c]!, NN[d]!] as const;
  // Tiles are smooth pillows with no skirt (the soft occlusion on the course below replaces a dark lip). Tier 1: two flat quads per tile (no relief, nearly the full pillow outline).
  const quads = K.mid ? ([[0, 1, 2, 9], [9, 2, 4, 7]] as const) : ([[0, 1, 2, 9], [9, 2, 3, 8], [8, 3, 4, 7], [7, 4, 5, 6]] as const);
  for (const [a, b, c, d] of quads) K.quad(P3[a]!, P3[b]!, P3[c]!, P3[d]!, slot, UP, [sh[a]!, sh[b]!, sh[c]!, sh[d]!], nq(a, b, c, d));
}

/** A rectangular plane of baked slate cells (rows along the slope, cols across): clean silhouettes for small roofs such as dormers. */
function plane(K: Kit, S3: Surf3, slot: number, id0: number, rows: number, cols: number, style = 0): void {
  const up: V3 = [0, 0, 1];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const a0 = r / rows, a1 = (r + 1) / rows, x0 = c / cols, x1 = (c + 1) / cols, base = STY[style]!.tone + STY[style]!.toneJ * 0.95 * rnd(id0 + r * 31, c);
    const top = base * 0.7, bot = base * 0.84;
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

/** Dark double-sided under-layer a little below the slab, reaching 5 cm past every border shared with another roof (not eaves or gables): nothing can show through a seam between slabs, rims or shingle runs. */
function underlay(K: Kit, S: RoofSurf, slot: number): void {
  const nu = K.mid ? 2 : 3, U = 0.03, e0 = -0.05, eS = S.sMax + (S.eaveS || S.gA ? 0 : 0.05), eT = S.tMax + (S.eaveT || S.gB ? 0 : 0.05);
  const un = (i: number, j: number): V3 => { const q = S.p3(e0 + (i / nu) * (eS - e0), e0 + (j / nu) * (eT - e0)); return [q[0], q[1], q[2] - U]; };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nu; j++) {
    const a = un(i, j), b = un(i + 1, j), c = un(i + 1, j + 1), d = un(i, j + 1);
    K.quad(a, b, c, d, slot, [0, 0, 1], [0.55, 0.55, 0.55, 0.55]); K.quad(d, c, b, a, slot, [0, 0, -1], [0.5, 0.5, 0.5, 0.5]);
  }
}

/** Does corner k of a cell carry a dormer? (the per-corner roof and the kit v2 building roof ask the same question). `chimCell`: the cell has a chimney. */
export function dormerWanted(S: RoofSurf, canon: readonly number[], k: number, o: { gable: number; blind: number; seed: number; dormerP?: number; chimCell: boolean }): boolean {
  const slopeUp = S.upS || S.upT, eaveS = canon[(k + 1) % 4] === 0 && !((o.gable >> k) & 1), arm = eaveS ? k : (k + 3) % 4;
  return !extras().viking && !extras().rustic && S.eaveS !== S.eaveT && !slopeUp && !S.valS && !S.valT && !S.shS && !S.shT && !o.chimCell && ((o.blind >> arm) & 1) !== 1 && rnd(o.seed, k + 50) < (o.dormerP ?? 0.4) + 0.05;
}

/** Where a dormer stands on a roof corner: canonical base point on the surface, outward axis (unit, plan), and the rise per metre going up the slope (null: too flat for a dormer). */
export function dormerSite(S: RoofSurf, k: number, alongT: boolean): { base: V3; dir: [number, number]; g: number } | null {
  const sd = 0.86, td = 0.5, surf = (a: number, x: number) => (alongT ? S.p3(x, a) : S.p3(a, x)), base = alongT ? S.p3(td, sd) : S.p3(sd, td), eps = 0.05;
  const g = (surf(sd - eps, 0.5)[2] - surf(sd + eps, 0.5)[2]) / (2 * eps * HALF);
  if (g < 0.45) return null; // (on a flat or low roof a dormer stands proud of the ridge and reads as a ledge from behind)
  const dirv: V3 = alongT ? [Math.sign(mid((k + 3) % 4)[0] - P[k]![0]), Math.sign(mid((k + 3) % 4)[1] - P[k]![1]), 0] : [Math.sign(mid(k)[0] - P[k]![0]), Math.sign(mid(k)[1] - P[k]![1]), 0];
  return { base, dir: [dirv[0], dirv[1]], g };
}
/** Kit v2 dormer measures (metres): half width of the roof incl. overhang, wall height, roof rise, front overhang, and where the ridge and the eave line meet the main roof (negative e = up the slope). */
export function dormerRoofSpec(g: number, ridgeDist: number): { hw: number; cr: number; zt: number; Rd: number; ef: number; eb: number; er: number } {
  const hw = 0.205, Hd = 0.25, Rd = 0.22;
  return { hw, cr: hw + 0.035, zt: Hd, Rd, ef: 0.05, eb: Math.max(-(Hd - 0.02) / g - 0.02, -ridgeDist), er: Math.max(-(Hd + Rd) / g - 0.02, -ridgeDist) };
}

/** Where the chimney of a roof corner stands in the corner's (s, t) coordinates. Kit v2: a stack on a party wall or gable end is moved in so it stands wholly on the roof surface (a flashing collar round it) instead of half over the wall top. */
export function chimAtFor(mode: number, side: number, shell: boolean): [number, number] {
  const d = shell ? 0.17 / HALF : 0;
  return mode === 1 ? (side === 0 ? [1 - d, 0.45] : [0.45, 1 - d]) : mode === 2 ? (side === 0 ? [1 - d, 0.3] : [0.3, 1 - d]) : [0.28, 0.28];
}

/** Everything one roof corner needs: deck, shingles, caps, fascia, gable end, dormer. */
export function roofCorner(K: Kit, c: States, k: number, o: RoofCtx, eaveArmBlind: boolean): RoofOut {
  const thatch = o.shingle?.[k] === 3 && ((o.tower ?? 0) >> k & 1) === 0;
  const S = roofSurface(c, k, o.gable, o.terr, o.rise, { valley: o.valley ?? 0, shoulder: o.shoulder ?? 0, tower: o.tower ?? 0, prof: o.prof ?? 0, half: o.half ?? 0, wide: o.wide ?? 0, bell: o.bell ?? 0, ov: (thatch ? THATCH_OV : extras().alpine ? 0.11 : 0) + (o.shell ? SHELL_OV : 0) });
  if (S.terrace) {
    terraceCorner(K, S, c, k, o.terr, o.seed, o.lod, o.crenel);
    return { hf: () => 0, xy: S.xy, chimAt: [0.38, 0.38] };
  }
  const slot = SLOT.ROOF + k;
  const sty = o.shingle?.[k] ?? 0, colsF = rules.shingle.cols[sty]! * COLS_F * (extras().eastern && sty === 1 ? 2 : 1);
  const id = (o.seed * 131 + k * 17) * 1009;
  const side = o.chimSide ?? 0;
  const out: RoofOut = { hf: (s, t) => S.h(s, t) / FLOOR_HEIGHT, xy: S.xy, chimAt: chimAtFor(o.chimMode ?? 0, side, !!o.shell) };
  const { sMax, tMax } = S;
  const up: V3 = [0, 0, 1];
  // Smooth normals from the height field (near copies only), occlusion spots (chimney, dormer) and the tile extras.
  const NF = o.lod ? null : fieldNormal(S, k);
  const cellD = o.cell;
  const slopeUp = S.upS || S.upT, dp = (o.dormerP ?? 0.4) + (o.shell ? 0.05 : 0);
  const wantDormer = !extras().viking && !extras().rustic && S.eaveS !== S.eaveT && !slopeUp && !S.valS && !S.valT && !S.shS && !S.shT && !o.chimney && !cellD?.chimney && !cellD?.dormers.length && !eaveArmBlind && rnd(o.seed, k + 50) < dp;
  const spots: { x: number; y: number; r: number }[] = [];
  if (!o.lod) {
    if (o.chimney) { const [x, y] = S.xy(out.chimAt[0], out.chimAt[1]); spots.push({ x, y, r: 0.34 }); }
    if (wantDormer) { const b = S.eaveT ? S.p3(0.5, 0.86) : S.p3(0.86, 0.5); spots.push({ x: b[0], y: b[1], r: 0.5 }); }
  }
  const aoAt = (p: V3): number => { let a = 1; for (const sp of spots) { const t = clamp((Math.hypot(p[0] - sp.x, p[1] - sp.y) - sp.r * 0.45) / (sp.r * 0.55)); a = Math.min(a, 0.55 + 0.45 * t * t * (3 - 2 * t)); } return a; };
  const tvS: Tile = { nf: (a, x) => NF!(a, x), ao: aoAt }, tvT: Tile = { nf: (a, x) => NF!(x, a), ao: aoAt };

  if (o.shell) { /* per-building roof: no deck here */ } else if (o.lod) {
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
      K.quad(on(0, 0), on(1, 0), on(1, w), on(0, w), sty === 1 && extras().eastern ? SLOT.CHIMNEY : slot, up, sty === 1 ? [1, 1, 0.95, 0.95] : [1.25, 1.25, 1.1, 1.1]);
    }
  } else {
    underlay(K, S, slot);
    if (thatch) {
      // Thatch: golden, the weathered lower edge darker; straw courses are soft bands of tone along the contours (a function of height) with streaks running down the slope (a function of position): neighbouring cells agree.
      const tone = (p: V3) => (0.74 + 0.34 * Math.pow(clamp(p[2] / RM + 0.05), 0.7)) * aoAt(p) * (1 + 0.055 * Math.sin(p[2] * 62) + 0.035 * Math.sin((p[0] * 41 + p[1] * 37) + 1.7 * Math.sin(p[0] * 13 - p[1] * 17)) * Math.sin(p[2] * 11 + 2));
      slab(K, S, NF!, slot, K.mid ? 5 : 14, tone);
    }
    else slab(K, S, NF!, slot, K.mid ? (extras().eastern ? 4 : 3) : extras().eastern ? 6 : 4, (p) => (K.mid ? 0.95 : 0.74) * (0.85 + 0.15 * clamp(p[2] / RM + 0.1)) * aoAt(p));
  }

  /** Gable end: king post, collar beam and a strut (half round timber sweeps), and a half diamond or round window (`win` 1 or 2, glows like the others) on the centre line. Each cell draws its half; the two meet at u = 0. */
  const gableFrame = (edge: (u: number, ext?: number) => V3, dirOut: V3, win: number, valley: boolean, inShell = false) => {
    const e0 = edge(0), e1 = edge(1), hw = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]), H = e0[2];
    if (hw < 0.2 || H < 0.2) return;
    const ax: V3 = [(e1[0] - e0[0]) / hw, (e1[1] - e0[1]) / hw, 0];
    let nn: V3 = [ax[1], -ax[0], 0]; if (nn[0] * dirOut[0] + nn[1] * dirOut[1] < 0) nn = [-nn[0], -nn[1], 0];
    const W = (d: number, z: number, off = 0.006): V3 => { const b = off + (inShell ? gableSwell(d / hw, z / Math.max(1e-6, gableTop(zAt(d)))) : 0); return [e0[0] + ax[0] * d + nn[0] * b, e0[1] + ax[1] * d + nn[1] * b, z]; }; // (on the swelling shell)
    // Height of the roof edge above the wall at distance d from the centre line (sampled: it is not always straight).
    const ds: number[] = [], zs: number[] = [];
    for (let i = 0; i <= 8; i++) { const p = edge(i / 8); ds.push(Math.hypot(p[0] - e0[0], p[1] - e0[1])); zs.push(p[2]); }
    const zAt = (d: number) => { for (let i = 1; i <= 8; i++) if (d <= ds[i]!) return zs[i - 1]! + (zs[i]! - zs[i - 1]!) * clamp((d - ds[i - 1]!) / Math.max(1e-6, ds[i]! - ds[i - 1]!)); return zs[8]!; };
    const dAt = (z: number) => { for (let i = 1; i <= 8; i++) if (zs[i]! <= z) return ds[i - 1]! + (ds[i]! - ds[i - 1]!) * clamp((zs[i - 1]! - z) / Math.max(1e-6, zs[i - 1]! - zs[i]!)); return ds[8]!; };
    if (inShell) {
      // Kit v2 layout: king post on the centre line, a collar at half height, one upright from the floor line to the rake, the window (if any) under the collar on the post.
      const tim = (pts: V3[], r: number) => roll(K, pts, null, r, -0.1, Math.PI + 0.1, SLOT.TIMBER, (_i, phi) => 0.78 + 0.32 * Math.sin(phi), false, nn, 0);
      const run = (d0: number, z0: number, d1: number, z1: number, r: number) => tim(Array.from({ length: 5 }, (_, i) => W(d0 + ((d1 - d0) * i) / 4, z0 + ((z1 - z0) * i) / 4, 0.002)), r);
      const top = gableTop(H), r = Math.min(0.095, 0.2 * H), zw = 0.36 * H, glass = win > 0 && !valley && r > 0.05 && H > 0.34;
      if (glass) {
        const pts: [number, number][] = win === 2 ? Array.from({ length: 9 }, (_, i) => [r * Math.sin((i / 8) * Math.PI), zw + r * Math.cos((i / 8) * Math.PI)] as [number, number]) : [[0, zw + r], [r, zw], [0, zw - r]];
        for (let i = 0; i + 1 < pts.length; i++) K.tri(W(0, zw, 0.006), W(pts[i]![0], pts[i]![1], 0.006), W(pts[i + 1]![0], pts[i + 1]![1], 0.006), SLOT.GLASS, nn, 1, 0.9, 0.9);
        tim(pts.map(([d, z]) => W(d, z, 0.008)), 0.017);
        run(0, 0.01, 0, zw - r, 0.022); run(0, zw + r, 0, top - 0.01, 0.022);
      } else run(0, 0.01, 0, top - 0.01, 0.022);
      const zc = Math.max(0.6 * H, glass ? zw + r + 0.045 : 0);
      if (zc < top - 0.07) run(0, zc, Math.max(0, dAt(zc + GABLE_TUCK) - 0.012), zc, 0.019);
      const dq = dAt(0.4 * H + GABLE_TUCK);
      if (dq > (glass ? r + 0.05 : 0.11) && !valley) run(dq, 0.01, dq, gableTop(zAt(dq)) - 0.008, 0.018);
      return;
    }
    const sw = (pts: V3[], r = 0.013) => roll(K, pts, null, r, -0.1, Math.PI + 0.1, SLOT.TIMBER, (_i, phi) => 0.78 + 0.32 * Math.sin(phi), false, nn, 0);
    sw([W(0, 0.02), W(0, H * 0.5), W(0, H - 0.07)], 0.016); // king post
    if (extras().hoist && win === 0 && !valley && H > 0.5) hoist(K, W(0, H, 0), nn, ax);
    if (extras().viking) {
      // Viking gable: no window, a collar or strut; the two rake boards run on past the ridge and cross, each ending in a carved dragon head (red ochre).
      if (valley || H < 0.2) return;
      const rake: V3[] = [];
      for (let i = 8; i >= 0; i--) rake.push(W(ds[i]!, zs[i]! + 0.01, 0.014));
      const sl = Math.max(0.2, (zs[0]! - zs[1]!) / Math.max(1e-4, ds[1]! - ds[0]!)), past = 0.16;
      rake.push(W(-past, H + 0.01 + sl * past, 0.014));
      roll(K, rake, null, 0.024, -0.1, Math.PI + 0.1, SLOT.TIMBER, (_i, phi) => 0.7 + 0.3 * Math.sin(phi), false, nn, 0);
      // The carved dragon head (about 1.8 times the old one so it reads at mid distance): the board rises in a curved neck, the head has an upturned snout, a lower jaw, a crest and an eye.
      const tip = W(-past, H + 0.01 + sl * past, 0.018), dl = Math.hypot(1, sl), dx = -ax[0] / dl, dy = -ax[1] / dl, dz = sl / dl;
      const P1: V3 = [tip[0] + dx * 0.045, tip[1] + dy * 0.045, tip[2] + dz * 0.045 + 0.03];
      const head: V3 = [P1[0] + dx * 0.05, P1[1] + dy * 0.05, P1[2] + 0.045];
      const snout: V3 = [head[0] + dx * 0.075, head[1] + dy * 0.075, head[2] + 0.018];
      K.beam(tip, P1, nn, 0.05, 0.034, SLOT.AWNINGB + k, 1, 0.012);
      K.beam(P1, head, nn, 0.05, 0.036, SLOT.AWNINGB + k, 1.02, 0.012);
      K.beam(head, snout, nn, 0.044, 0.03, SLOT.AWNINGB + k, 1.08, 0.01);
      K.beam([head[0] + dx * 0.01, head[1] + dy * 0.01, head[2] - 0.01], [snout[0] + dx * 0.005, snout[1] + dy * 0.005, snout[2] - 0.05], nn, 0.03, 0.022, SLOT.AWNINGB + k, 0.9, 0.008); // lower jaw
      K.beam([P1[0], P1[1], P1[2] + 0.01], [P1[0] - dx * 0.03, P1[1] - dy * 0.03, P1[2] + 0.075], nn, 0.02, 0.016, SLOT.AWNINGB + k, 1.1, 0.006); // crest
      K.prism(head[0] + dx * 0.004, head[1] + dy * 0.004, 0.014, head[2] + 0.014, head[2] + 0.04, SLOT.TIMBER, 0.004, 0.9); // the eye socket, dark
      return;
    }
    const r = Math.min(0.1, 0.22 * H), zw = 0.5 * H;
    if (win && extras().rustic && !valley && zw + r < H - 0.04 && zAt(0.03) > zw + 0.1 && r > 0.04) {
      // Medieval gable (no glass): a narrow dark vent slit on the post (each cell draws its half), with a timber lintel; it glows warm at night like the wall slits.
      const hs = 0.022, h0 = zw - r * 0.5, h1 = zw + r * 0.6;
      K.quad(W(0, h0, 0.003), W(hs, h0, 0.003), W(hs, h1, 0.003), W(0, h1, 0.003), SLOT.GLASS, nn, [0.5, 0.5, 0.5, 0.5]);
      sw([W(hs + 0.008, h0), W(hs + 0.008, h1), W(0, h1 + 0.012)], 0.009);
      return;
    }
    if (win && !extras().rustic && !valley && zw + r < H - 0.04 && zAt(r) > zw + 0.02 && r > 0.04) {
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
    const n = o.shell && o.lod ? 2 : 4, wallSlot = extras().eastern ? SLOT.TRIM : ((o.stone ?? 0) >> k) & 1 ? SLOT.STONEB + k : SLOT.WALL + k; // (eastern: a dark timber gable end)
    const edge = (u: number, ext = 1): V3 => (alongS ? S.p3(1, u * ext) : S.p3(u * ext, 1));
    const m = alongS ? mid(k) : mid((k + 3) % 4);
    const dirOut: V3 = [Math.sign(m[0] - P[k]![0]), Math.sign(m[1] - P[k]![1]), 0];
    // Horse-head firewall (eastern): the wall is cut at the same stations as the steps above it (and at the ridge), so no sliver of roof shows between wall top and step foot.
    const inShell = !!o.shell && !extras().eastern && !o.lod; // kit v2: the gable is a part of the wall shell
    const horse = extras().eastern && !(alongS ? S.valS : S.valT), extH = alongS ? tMax : sMax;
    const us = horse ? [...new Set([...Array.from({ length: n + 1 }, (_, i) => i / n), ...Array.from({ length: 4 }, (_, i) => (i / 3) * extH)])].filter((u) => u <= 1 + 1e-9).sort((x, y) => x - y) : Array.from({ length: n + 1 }, (_, i) => i / n);
    if (inShell) { let nn: V3 = [edge(1)[1] - edge(0)[1], edge(0)[0] - edge(1)[0], 0]; const l = Math.hypot(nn[0], nn[1]) || 1, sn = nn[0] * dirOut[0] + nn[1] * dirOut[1] < 0 ? -1 : 1; nn = [(nn[0] / l) * sn, (nn[1] / l) * sn, 0]; gableShell(K, (u) => edge(u), nn, wallSlot, K.far ? 2 : K.mid ? 3 : 6, K.far ? 2 : K.mid ? 3 : 6); }
    else for (let i = 0; i + 1 < us.length; i++) {
      const a = edge(us[i]!), b = edge(us[i + 1]!);
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-6) continue;
      K.quad([a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], b[2]], [a[0], a[1], a[2]], wallSlot, dirOut, [0.85, 0.85, 1, 1]);
    }
    if (horse) {
      // Horse-head (Huizhou) firewall: the white end wall rises above the roof in three flat steps, each capped with black tile; low houses keep the plain rake.
      const nb = 3, th = 0.05, ext = alongS ? tMax : sMax, lift = 0.13;
      const stepTop = (i: number) => Math.max(edge(i / nb, ext)[2]!, edge((i + 1) / nb, ext)[2]!) + lift; // each step is flat-topped, a stair above the slope
      const inward = (p: V3, z: number): V3 => [p[0] - dirOut[0] * th, p[1] - dirOut[1] * th, z];
      for (let i = 0; i < nb; i++) {
        const a = edge(i / nb, ext), b = edge((i + 1) / nb, ext), top = stepTop(i), d: V3 = [b[0] - a[0], b[1] - a[1], 0];
        // The step foot follows the same stations as the wall strips below (a straight chord a-b crosses the curved eave line and opens a thin gap with the dark roof behind it).
        const inStep = us.filter((u) => u > (i / nb) * ext + 1e-6 && u < ((i + 1) / nb) * ext - 1e-6);
        let pa = a;
        for (const pb of [...inStep.map((u) => edge(u)), b]) { K.quad(pa, pb, [pb[0], pb[1], top], [pa[0], pa[1], top], wallSlot, dirOut, [0.95, 0.95, 1, 1]); pa = pb; }
        const nxt = i < nb - 1 ? stepTop(i + 1) : b[2];
        K.quad([b[0], b[1], nxt], [b[0], b[1], top], inward(b, top), inward(b, nxt), wallSlot, d, [0.9, 0.9, 1, 1]); // the step face (down towards the eave)
        if (o.lod) { K.quad([a[0], a[1], top], [b[0], b[1], top], inward(b, top), inward(a, top), SLOT.ROOF + k, up, [0.9, 0.9, 0.9, 0.9]); continue; }
        K.quad(inward(a, a[2]), inward(b, b[2]), inward(b, top), inward(a, top), wallSlot, [-dirOut[0], -dirOut[1], 0], [0.7, 0.7, 0.9, 0.9]);
        const ca: V3 = [a[0] - dirOut[0] * th / 2, a[1] - dirOut[1] * th / 2, top], cb: V3 = [b[0] - dirOut[0] * th / 2, b[1] - dirOut[1] * th / 2, top];
        K.beam(ca, cb, up, th + 0.03, 0.018, SLOT.ROOF + k, 0.85, 0.014); // black tile cap, a little proud of the wall each side
      }
      return;
    }
    if (extras().eastern && !(alongS ? S.shS : S.shT)) return; // plain whitewashed gable end: no king post, bargeboard or gable window
    // Shoulder: the end wall steps up above the roof edge (two steps, higher towards the ridge) under a rounded cap in the roof colour.
    if ((alongS ? S.shS : S.shT) && !o.shell) { // (kit v2: the verge fascia is the rake, no wall steps above it)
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
    if (alongS ? S.shS : S.shT) { if (!extras().eastern) gableFrame(edge, dirOut, 0, true, inShell); return; }
    {
      // A rolled rim in the roof colour finishes the rake (below); under it a timber bargeboard follows the roof edge and curls out at the eave end.
      const ext = alongS ? tMax : sMax, nb = 8, off = 0.026, pts: V3[] = [];
      for (let i = 0; i <= nb; i++) { const p = edge(i / nb, ext); pts.push([p[0] + dirOut[0] * off, p[1] + dirOut[1] * off, p[2] - 0.052]); }
      const e = pts[nb]!, d = norm(sub(e, pts[nb - 1]!));
      pts.push([e[0] + d[0] * 0.02 + dirOut[0] * 0.03, e[1] + d[1] * 0.02 + dirOut[1] * 0.03, e[2] + d[2] * 0.02 - 0.004], [e[0] + d[0] * 0.025 + dirOut[0] * 0.055, e[1] + d[1] * 0.025 + dirOut[1] * 0.055, e[2] + 0.018]);
      if (inShell) { // the rake board lies on the shell, tucked up under the roof fascia (no curl: nothing stands off the wall)
        const rake = Array.from({ length: nb + 1 }, (_, i) => edge(i / nb)).filter((p) => p[2] > GABLE_TUCK + 0.01).map((p): V3 => [p[0] + dirOut[0] * 0.006, p[1] + dirOut[1] * 0.006, gableTop(p[2]) - 0.008]);
        if (rake.length > 1) roll(K, rake, null, 0.022, -0.1, Math.PI + 0.1, SLOT.TIMBER, (_i, phi) => 0.78 + 0.32 * Math.sin(phi), false, dirOut, 0);
      } else roll(K, pts, null, 0.013, -0.1, Math.PI + 0.1, SLOT.TIMBER, (_i, phi) => 0.78 + 0.32 * Math.sin(phi), false, dirOut, 0);
      if (!(((o.stone ?? 0) >> k) & 1)) gableFrame(edge, dirOut, ((o.gw ?? 0) >> (2 * (alongS ? k : 4 + k))) & 3, alongS ? S.valS : S.valT, inShell);
      return;
    }
  };
  if (S.gA) gableWall(true);
  if (S.gB) gableWall(false);
  if (o.finial) finial(K, S.p3(0, 0)); // also in the far copy: a bird perches on its bead
  if (o.shell && wantDormer) dormer(K, S, o, k, S.eaveT, id, sty); // the same dormer at every distance
  if (o.lod) return out;
  if (o.cupola) cupola(K, S.p3(0, 0), SLOT.WALL + k, o.seed * 31 + k);
  if (o.shell) return out;

  // Shingles.
  const EAST = !!extras().eastern && sty === 1, idBase = id, NC = EAST ? (K.mid ? 3 : 6) : K.mid ? 4 : COURSES, dr = 1 / NC; // tier 1: fewer, larger tiles (eastern: long courses, many columns, so the pan tiles run down the slope)
  const cover = extras().cover?.(sty) ?? null; // a world's own covering (sod, planks) in place of the tiles
  if (cover) coverRoof(K, S, NF!, cover, slot, aoAt, id);
  const coneCorner = ((o.tower ?? 0) >> k & 1) === 1;
  if (coneCorner) {
    // Tower cone: its eight sides have creases that L-shaped courses of tiles cannot follow (they crumple), so the cone is laid in rings of small baked cells on the surface, smooth normals, one tone per course.
    const n = K.mid ? 6 : 12, st = STY[sty]!;
    const nrm = (s: number, t: number) => scaleN(NF!(s, t), 2);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const s0 = (i / n) * sMax, s1 = ((i + 1) / n) * sMax, t0 = (j / n) * tMax, t1 = ((j + 1) / n) * tMax, ring = Math.max(i, j);
      const base = (st.tone + 0.1 + st.toneJ * 0.9 * rnd(idBase + 31 * i, j)) * (ring % 2 ? 0.93 : 1.05);
      const p = [S.p3(s0, t0), S.p3(s1, t0), S.p3(s1, t1), S.p3(s0, t1)];
      const sh = p.map((q, m) => base * aoAt(q) * [0.86, 0.95, 1.06, 0.95][m]!);
      K.quad(p[0]!, p[1]!, p[2]!, p[3]!, slot, up, sh as [number, number, number, number], [nrm(s0, t0), nrm(s1, t0), nrm(s1, t1), nrm(s0, t1)]);
    }
  } else if (S.eaveS && S.eaveT) {
    // Hip: courses as L-shaped rings round the apex; the two arms of a ring run towards their own eave.
    for (let i = 0; !thatch && !cover && i * dr < 1 - 1e-6; i++) {
      const m = 1 - i * dr;
      const bS = i === 0 ? sMax : m, bT = i === 0 ? tMax : m;
      const ext1 = i === 0 ? tMax : m, cols1 = Math.max(1, Math.round(ext1 * NC * colsF));
      spans(ext1, cols1, i % 2 === 1).forEach(([a0, a1], j) => tile(K, (a, x) => S.p3(a, x), slot, idBase + i * 211 + j, bS, Math.max(bS - dr * 1.45, 0), a0, a1, RM, (y) => y, i === 0, sty, tvS, ext1));
      const ext = m - dr;
      if (ext > 0.05) {
        const cols2 = Math.max(1, Math.round(ext * NC * colsF));
        spans(ext, cols2, i % 2 === 1).forEach(([a0, a1], j) => tile(K, (a, x) => S.p3(x, a), slot, idBase + 5000 + i * 211 + j, bT, Math.max(bT - dr * 1.45, 0), a0, a1, RM, (y) => y, i === 0, sty, tvT, ext));
      }
    }
  } else {
    // Single slope (or flat): courses run down towards the eave, from the eave back to the ridge.
    const alongT = slopeUp ? S.upT : S.eaveT && !S.eaveS;
    const aMax = alongT ? tMax : sMax, across = alongT ? sMax : tMax;
    const cols = Math.max(1, Math.round(across * NC * colsF));
    // Wide hall and lean-to (S4): the slope rises from the vertex towards a ridge or wall border, so the courses are flipped: laid from the vertex side up.
    const surf: Surf3 = slopeUp ? (alongT ? (a, x) => S.p3(x, aMax - a) : (a, x) => S.p3(aMax - a, x)) : alongT ? (a, x) => S.p3(x, a) : (a, x) => S.p3(a, x);
    const tvU: Tile = { nf: alongT ? (a, x) => NF!(x, aMax - a) : (a, x) => NF!(aMax - a, x), ao: aoAt };
    for (let r = 0; !thatch && !cover && aMax - r * dr > 0.05; r++) {
      const b = aMax - r * dr, top = Math.max(b - dr * 1.45, 0);
      spans(across, cols, r % 2 === 1).forEach(([a0, a1], j) => tile(K, surf, slot, idBase + r * 97 + j, b, top, a0, a1, RM, undefined, r === 0, sty, slopeUp ? tvU : alongT ? tvT : tvS, across));
    }
    // Alpine: rafter ends under the deep eave, one every 0.17 m along the edge
    if (extras().alpine && !o.lod && !K.mid && !slopeUp && S.eaveS !== S.eaveT) {
      const n = Math.max(2, Math.round(across * 5));
      for (let i = 0; i <= n; i++) { const p = surf(aMax, (across * i) / n); K.prism(p[0], p[1], 0.012, p[2] - 0.045, p[2] - 0.006, SLOT.RAIL, 0.01, 0.85); }
    }
    // Ridge half cap along the border opposite the eave (the neighbouring quad adds its own half).
    if (slopeUp ? !S.lean : S.eaveS !== S.eaveT) {
      const on = (u: number, off: number): V3 => (slopeUp ? (alongT ? S.p3(u * sMax, 1 - off) : S.p3(1 - off, u * tMax)) : alongT ? S.p3(u * sMax, off) : S.p3(off, u * tMax));
      const capSlot = sty === 1 && extras().eastern ? SLOT.CHIMNEY : slot; // (R14: caps are in the roof colour: a terracotta cap on grey slate read as a stray orange stick) a thick rolled ridge
      const sgn = slopeUp ? -1 : 1; // a wide hall ridge is at the far border: this quadrant's half falls back towards the vertex
      const acrossDir: V3 = alongT ? [sgn * Math.sign(mid((k + 3) % 4)[0] - P[k]![0]), sgn * Math.sign(mid((k + 3) % 4)[1] - P[k]![1]), 0] : [sgn * Math.sign(mid(k)[0] - P[k]![0]), sgn * Math.sign(mid(k)[1] - P[k]![1]), 0];
      // A rounded roll along the ridge (this quadrant's half, from the crest down to its own side; the neighbour adds the other half).
      const N = 10, tone = sty === 1 ? 1.1 : 1.0;
      // Eastern: the ridge is a fat rolled tile cap whose gable end rises in a little horn.
      const endGable = alongT ? S.gA : S.gB, horn = (u: number) => (extras().eastern && !thatch && endGable ? 0.13 * sq(clamp((u - 0.6) / 0.4)) : 0);
      const line = Array.from({ length: N + 1 }, (_, i) => { const q = on(i / N, 0); return horn(i / N) ? ([q[0], q[1], q[2] + horn(i / N)] as V3) : q; });
      roll(K, line, acrossDir, thatch ? THATCH_CAP : extras().eastern ? 0.075 : sty === 2 ? 0.062 : 0.046, Math.PI / 2, -0.15, capSlot, (i, phi) => tone * (0.86 + 0.3 * rnd(idBase, i >> 1)) * (0.8 + 0.4 * Math.max(0, Math.sin(phi))), thatch);
      if (extras().eastern && !thatch && endGable) { const q = line[N]!; K.prism(q[0], q[1], 0.034, q[2] - 0.01, q[2] + 0.075, capSlot, 0.014, 1.1); K.prism(q[0], q[1], 0.02, q[2] + 0.075, q[2] + 0.12, SLOT.LAMP, 0.01, 1.1); } // the ridge-end ornament: a fat tile cap with a pale knob (shibi)
    }
  }

  // Viking lean-to: a dark flashing board where the pitched plane meets the taller wall (this quadrant's half of the run; the neighbour adds the rest).
  if (S.lean && extras().viking && !o.lod && S.upS !== S.upT) {
    const alongS = S.upS, N = 10, line = Array.from({ length: N + 1 }, (_, i) => (alongS ? S.p3(1, i / N) : S.p3(i / N, 1)));
    const back: V3 = alongS ? [-Math.sign(mid(k)[0] - P[k]![0]), -Math.sign(mid(k)[1] - P[k]![1]), 0] : [-Math.sign(mid((k + 3) % 4)[0] - P[k]![0]), -Math.sign(mid((k + 3) % 4)[1] - P[k]![1]), 0];
    roll(K, line, back, 0.034, Math.PI / 2, -0.15, SLOT.TIMBER, (_i, phi) => 0.7 + 0.3 * Math.max(0, Math.sin(phi)), false);
  }

  // Hip caps: a rounded roll down the hip, tapering to a soft end at the eave corner (terracotta on slate, a thick roll on shake).
  if (S.eaveS && S.eaveT && (!((o.tower ?? 0) >> k & 1) || extras().eastern)) { // not on a tower cone: its eight sides have no hips, and the diagonal runs out past the eave
    const capSlot = sty === 1 && extras().eastern ? SLOT.CHIMNEY : slot;
    const N = 10, line = Array.from({ length: N + 1 }, (_, i) => S.p3((i / N) * (extras().eastern ? Math.min(sMax, tMax) * 0.9 : 0.98), (i / N) * (extras().eastern ? Math.min(sMax, tMax) * 0.9 : 0.98))), tone = sty === 1 ? 1.1 : 1.0;
    roll(K, line, null, thatch ? THATCH_CAP * 0.85 : sty === 2 ? 0.062 : extras().eastern ? 0.038 : 0.046, -0.15, Math.PI + 0.15, capSlot, (i, phi) => tone * (0.86 + 0.3 * rnd(idBase + 77, i >> 1)) * (0.8 + 0.4 * Math.max(0, Math.sin(phi))), !thatch);
  }

  // Rolled rim along every free eave.
  {
    const outS: V3 = [Math.sign(mid(k)[0] - P[k]![0]), Math.sign(mid(k)[1] - P[k]![1]), 0], outT: V3 = [Math.sign(mid((k + 3) % 4)[0] - P[k]![0]), Math.sign(mid((k + 3) % 4)[1] - P[k]![1]), 0];
    const rimShade = (p: V3) => (thatch ? 0.84 : 0.92) * aoAt(p) * (0.88 + 0.12 * clamp(p[2] / RM + 0.2));
    const rr = thatch ? THATCH_RIM : cover ? undefined : BEAD_R; // thatch: a fat rolled eave lip
    const bl = thatch || cover ? 0 : BEAD_LIFT, bi = thatch || cover ? 0 : BEAD_R * 0.3; // tiled roofs: a bead above the tile tops, covering the course ends
    const tS = (o.terr >> ((k + 1) % 4) & 1) === 1, tT = (o.terr >> ((k + 3) % 4) & 1) === 1; // a valley border against a terrace deck has no roof to meet: it ends in a free eave like any other
    if ((S.eaveS && (!S.valS || tS)) || (S.gA && !S.shS)) rim(K, S, NF!, slot, true, outS, rimShade, S.gA || S.eaveT || S.gB, rr, bl, bi);
    if ((S.eaveT && (!S.valT || tT)) || (S.gB && !S.shT)) rim(K, S, NF!, slot, false, outT, rimShade, S.gB || S.eaveS || S.gA, rr, bl, bi);
  }

  // Snow cap (a world that asks for it): over every roof, curling over the free eaves and rakes.
  if (extras().snow) {
    const dirS: V3 = [Math.sign(mid(k)[0] - P[k]![0]), Math.sign(mid(k)[1] - P[k]![1]), 0], dirT: V3 = [Math.sign(mid((k + 3) % 4)[0] - P[k]![0]), Math.sign(mid((k + 3) % 4)[1] - P[k]![1]), 0];
    snowCap(K, S, NF!, (S.eaveS && !S.valS) || (S.gA && !S.shS), (S.eaveT && !S.valT) || (S.gB && !S.shT), dirS, dirT, aoAt, id);
  }

  // Dormer: a small gabled box on a single-slope corner, window facing the open side.
  if (wantDormer) dormer(K, S, o, k, S.eaveT, idBase, sty);
  return out;
}

/** Small gabled dormer: plaster cheeks and front, timber-framed mullioned window, shingled roof. */
function dormer(K: Kit, S: RoofSurf, o: RoofCtx, k: number, alongT: boolean, id: number, style: number): void {
  const site = dormerSite(S, k, alongT);
  if (!site) return;
  const sd = 0.86, a0 = sd, { base, g } = site;
  o.cell?.dormers.push({ x: base[0], y: base[1], r: 0.28 });
  const F = new Frame(base, site.dir[0], site.dir[1]);
  const W = o.shell ? 0.41 : 0.46, Hd = o.shell ? 0.25 : 0.27, Rd = o.shell ? 0.22 : 0.2, z0 = 0;
  const zt = z0 + Hd, wallSlot = SLOT.WALL + k;
  const ridgeDist = a0 * HALF - 0.13; // do not poke through the ridge behind
  const eb = Math.max(-(Hd + 0.03) / g, -ridgeDist), er = Math.max(-(Hd + Rd) / g - 0.03, -ridgeDist);
  const wp = (e: number, c: number, z: number) => F.at(e, c, z), wd = (e: number, c: number, z: number) => F.dir(e, c, z);
  const hw = W / 2;
  // Cheeks (triangles that follow the main roof) and the gable triangle above the window wall.
  for (const sgn of [-1, 1]) K.tri(wp(0, sgn * hw, z0 - 0.04), wp(0, sgn * hw, zt), wp(eb, sgn * hw, zt), wallSlot, wd(0, sgn, 0), 0.8, 0.95, 0.95);
  K.tri(wp(0, -hw, zt), wp(0, hw, zt), wp(0, 0, zt + Rd), wallSlot, wd(1, 0, 0), 0.95, 0.95, 1);
  // Front wall with the window opening: sill block, lintel block and two jambs.
  const wx0 = -0.1, wx1 = 0.1, wz0 = z0 + 0.045, wz1 = wz0 + 0.145;
  const front = (c0: number, c1: number, za: number, zb: number) => K.quad(wp(0, c0, za), wp(0, c1, za), wp(0, c1, zb), wp(0, c0, zb), wallSlot, wd(1, 0, 0), [0.8, 0.8, 1, 1]);
  front(-hw, wx0, z0 - 0.04, zt); front(wx1, hw, z0 - 0.04, zt);
  front(wx0, wx1, z0 - 0.04, wz0); front(wx0, wx1, wz1, zt);
  const blind = o.blind !== 0 && false;
  const glassSlot = SLOT.GLASS;
  K.quad(wp(-0.025, wx0, wz0), wp(-0.025, wx1, wz0), wp(-0.025, wx1, wz1), wp(-0.025, wx0, wz1), blind ? wallSlot : glassSlot, wd(1, 0, 0), [0.9, 0.9, 1, 1]);
  const T = SLOT.TIMBER;
  const shT = (_i: number, phi: number) => 0.78 + 0.32 * Math.sin(phi);
  /** Half-round timber sweep on the dormer front (bulging along the front normal). */
  const sw = (pts: V3[], rad: number) => o.lod ? undefined : roll(K, pts, null, rad, -0.1, Math.PI + 0.1, T, shT, false, wd(1, 0, 0), 0);
  sw([wp(0.0, wx0 - 0.012, wz0 - 0.012), wp(0.0, wx0 - 0.012, wz1 + 0.014)], 0.017);
  sw([wp(0.0, wx1 + 0.012, wz0 - 0.012), wp(0.0, wx1 + 0.012, wz1 + 0.014)], 0.017);
  sw([wp(0.0, wx0 - 0.012, wz1 + 0.014), wp(0.0, 0, wz1 + 0.014), wp(0.0, wx1 + 0.012, wz1 + 0.014)], 0.017);
  sw([wp(0.012, wx0 - 0.026, wz0 - 0.014), wp(0.012, 0, wz0 - 0.014), wp(0.012, wx1 + 0.026, wz0 - 0.014)], 0.021);
  sw([wp(-0.012, 0, wz0), wp(-0.012, 0, wz1)], 0.008);
  sw([wp(-0.012, wx0, (wz0 + wz1) / 2), wp(-0.012, wx1, (wz0 + wz1) / 2)], 0.008);
  if (o.lod) for (const [c0, c1, za, zb] of [[wx0 - 0.03, wx1 + 0.03, wz0 - 0.03, wz0], [wx0 - 0.03, wx1 + 0.03, wz1, wz1 + 0.03], [wx0 - 0.03, wx0, wz0, wz1], [wx1, wx1 + 0.03, wz0, wz1]] as const) K.quad(wp(0.004, c0, za), wp(0.004, c1, za), wp(0.004, c1, zb), wp(0.004, c0, zb), T, wd(1, 0, 0));
  if (o.shell) return; // kit v2: the dormer roof (tiles, fascia, ridge cap) is part of the building roof surface (roof2.ts)
  // Gabled roof: two shingled planes meeting at a ridge, with a small overhang at the front.
  const ef = 0.05, cr = hw + 0.035;
  for (const sgn of [-1, 1]) {
    const S3: Surf3 = (along, across) => wp(ef + across * (er - ef), sgn * cr * along, zt + Rd - (Rd + 0.02) * along);
    plane(K, S3, SLOT.ROOF + k, id + 40000 + (sgn > 0 ? 500 : 0), 3, style === 1 ? 4 : 5, style);
    // Real shingle courses over the baked underlay (a bare flat plane reads as an untextured slab close up). Courses run from the ridge (along 0) down to the eave (along 1).
    const NR = 4, NCc = style === 1 ? 4 : 5, e = 0.02;
    const pa = S3(0.5, 0.5), pu = S3(0.5 + e, 0.5), pv = S3(0.5, 0.5 + e);
    const tu: V3 = sub(pu, pa), tv2: V3 = sub(pv, pa);
    let nrm = norm(cross(tu, tv2)); if (nrm[2] < 0) nrm = [-nrm[0], -nrm[1], -nrm[2]];
    const nfD = (): NV => [nrm[0], nrm[1], nrm[2]];
    const tvD: Tile = { nf: nfD, ao: () => 1 };
    for (let r = 0; r < NR; r++) {
      const b = 1 - r / NR, top = Math.max(b - (1 / NR) * 1.45, 0);
      spans(1, NCc, r % 2 === 1).forEach(([a0, a1], j) => tile(K, S3, SLOT.ROOF + k, id + 41000 + r * 53 + j + (sgn > 0 ? 700 : 0), b, top, a0, a1, 1.5, undefined, r === 0, style, tvD));
    }
    // Bargeboard along the eave edge of the plane: a rolled rim in the roof colour.
    roll(K, [wp(ef, sgn * cr, zt - 0.02), wp((ef + er) / 2, sgn * cr, zt - 0.02), wp(er, sgn * cr, zt - 0.02)], null, 0.012, -0.1, Math.PI + 0.1, SLOT.ROOF + k, (_i, phi) => 0.9 + 0.3 * Math.sin(phi), false, wd(0, sgn, 0), 0);
  }
  // Ridge cap along the apex and bargeboards framing the gable front (a finished little roof, not a bare wedge).
  roll(K, [wp(ef + 0.01, 0, zt + Rd + 0.004), wp((ef + er * 0.6) / 2, 0, zt + Rd + 0.004), wp(er * 0.6, 0, zt + Rd + 0.004)], null, 0.02, -0.1, Math.PI + 0.1, SLOT.ROOF + k, (_i, phi) => 0.9 + 0.3 * Math.sin(phi), true);
  for (const sgn of [-1, 1]) sw([wp(ef + 0.008, sgn * cr, zt - 0.03), wp(ef + 0.008, sgn * cr * 0.5, zt + Rd * 0.5 - 0.01), wp(ef + 0.008, 0, zt + Rd + 0.006)], 0.013);
}

/** Finial on a tower cone: a turned post, a bead and a tip (terracotta), chamfered like everything else. */
function finial(K: Kit, [x, y, z]: V3): void {
  if (extras().eastern) { // pagoda sōrin: a pole through nine stacked rings, a water flame and a jewel
    K.prism(x, y, 0.014, z - 0.03, z + 0.4, SLOT.TIMBER, 0.005, 1);
    for (let i = 0; i < 7; i++) K.prism(x, y, 0.05 - i * 0.004, z + 0.07 + i * 0.045, z + 0.095 + i * 0.045, SLOT.CHIMNEY, 0.012, 1.05);
    K.prism(x, y, 0.03, z + 0.04, z + 0.07, SLOT.CHIMNEY, 0.012, 0.95);
    K.prism(x, y, 0.02, z + 0.4, z + 0.47, SLOT.LAMP, 0.01, 1.2);
    return;
  }
  K.prism(x, y, 0.016, z - 0.03, z + 0.11, SLOT.TIMBER, 0.006, 1);
  K.prism(x, y, 0.034, z + 0.11, z + 0.16, SLOT.CHIMNEY, 0.012, 1);
  K.prism(x, y, 0.014, z + 0.16, z + 0.23, SLOT.TIMBER, 0.005, 1);
}
