import { FALL_BAND, FLOOR_HEIGHT, QUAD, WATER_Y } from '../../../config';
import { Kit, mid, P, SLOT, rnd, type Tris, type V3 } from '../../../modules/kit';
import { stoneWall } from './stone';
import type { States } from '../../../modules/select';
import { MOUTH_D, isRiver, isSea, mouthCorner } from '../../../modules/layout';



const ARC_N = 12, FILLET = 0.4, WALL_BOT = WATER_Y - 0.03;
/**
 * A house corner whose three other corners are all water: its walls, plinth and corner post reach past the dual cell, so the ground must wrap round them.
 * The bank leaves the straight arm smoothly TAPER (half-edge units) before the centre, swells out by SWELL beyond the arm, and turns the corner on an arc of radius ROUND
 * (tangent at both ends), so the corner is round and nothing hangs over the water.
 */
/** Fillet radius (half-edge units) of a land corner with water on both sides: open meadow rounds wide, a road corner keeps its curbs. */
const filletOf = (state: number) => (state === 0 ? 0.7 : FILLET);
/** Palm Oasis seguia: the channel's share of a river quadrant. */
const SEGUIA = 0.38;
const TAPER = 0.45, SWELL = 0.22, ROUND = 0.34;
/** Bank: a stone wall down to a ledge just above the water, then a darker wet wall to the bed. Ledge height and width (metres, width in half-edge units of the cell). */
export const LEDGE_Z = -0.04;
const LEDGE_W = 0.05, WATER_N = 6, BANK_W = 0.28;
/** Wildwood bank dressing: a clump of reeds (thin green blades) and a stone or two at a bank point (q in cell units, in the water edge). */
function reeds(T: Tris, pt: (u: number, t: number, z: number) => V3, q: [number, number], id: number): void {
  const c = pt(q[0], q[1], WALL_BOT * 0.55);
  // a soft clump: ten to thirteen slim blades of varied height, each a gently bent three-part strip (wide at the foot, tapering to a leaning tip), darker at the root; a couple of taller blades and one cattail head
  const nb = 10 + Math.floor(rnd(id, 40) * 4);
  for (let b = 0; b < nb; b++) {
    const a = rnd(id, b) * 6.2832, r = 0.015 + 0.065 * Math.sqrt(rnd(id, b + 9)), x = c[0] + Math.cos(a) * r, y = c[1] + Math.sin(a) * r, tall = rnd(id, b + 50) < 0.2 ? 1.5 : 1;
    const h = (0.12 + 0.2 * rnd(id, b + 3)) * tall, w = 0.011 + 0.006 * rnd(id, b + 60), lean = 0.025 + 0.05 * rnd(id, b + 70), la = a + (rnd(id, b + 80) - 0.5) * 1.6, ca = Math.cos(la), sa = Math.sin(la);
    const tx = Math.cos(la + 1.57) * w, ty = Math.sin(la + 1.57) * w, nrm: V3 = [ca * 0.5, sa * 0.5, 0.5], tone = 0.9 + 0.25 * rnd(id, b + 90);
    const p0: V3 = [x, y, c[2]], p1: V3 = [x + ca * lean * 0.25, y + sa * lean * 0.25, c[2] + h * 0.5], p2: V3 = [x + ca * lean, y + sa * lean, c[2] + h];
    const f0: V3 = [p0[0] - tx, p0[1] - ty, p0[2]], f1: V3 = [p0[0] + tx, p0[1] + ty, p0[2]], m1: V3 = [p1[0] + tx * 0.62, p1[1] + ty * 0.62, p1[2]], m0: V3 = [p1[0] - tx * 0.62, p1[1] - ty * 0.62, p1[2]];
    T.tri(f0, f1, m1, SLOT.LEAF, nrm, [0.6 * tone, 0.6 * tone, 0.95 * tone]); T.tri(f0, m1, m0, SLOT.LEAF, nrm, [0.6 * tone, 0.95 * tone, 0.95 * tone]);
    T.tri([p1[0] - tx * 0.62, p1[1] - ty * 0.62, p1[2]], [p1[0] + tx * 0.62, p1[1] + ty * 0.62, p1[2]], p2, SLOT.LEAF, nrm, [0.95 * tone, 0.95 * tone, 1.2 * tone]);
    if (b === 2 && rnd(id, 41) < 0.5) { const hx = p2[0], hy = p2[1], hz = p2[2]; T.tri([hx - 0.011, hy, hz - 0.045], [hx + 0.011, hy, hz - 0.045], [hx, hy, hz + 0.03], SLOT.TIMBER, [0, 1, 0], [0.8, 0.8, 1]); T.tri([hx, hy - 0.011, hz - 0.045], [hx, hy + 0.011, hz - 0.045], [hx, hy, hz + 0.03], SLOT.TIMBER, [1, 0, 0], [0.8, 0.8, 1]); }
  }
  if (rnd(id, 20) < 0.6) { const x = c[0] + 0.1, y = c[1] - 0.06; for (let j = 0; j < 4; j++) { const a0 = (j / 4) * 6.2832, a1 = ((j + 1) / 4) * 6.2832; T.tri([x + Math.cos(a0) * 0.05, y + Math.sin(a0) * 0.05, c[2] - 0.01], [x + Math.cos(a1) * 0.05, y + Math.sin(a1) * 0.05, c[2] - 0.01], [x, y, c[2] + 0.045], SLOT.STONE, [Math.cos(a0 + 0.8), Math.sin(a0 + 0.8), 0.6], [0.9, 0.9, 1.1]); } }
}
/** A fern on the top of a Wildwood bank: a rosette of fronds that arch up and droop at the tip. */
function frond(T: Tris, pt: (u: number, t: number, z: number) => V3, q: [number, number], id: number): void {
  const c = pt(q[0], q[1], 0.004);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * 6.2832 + rnd(id, k), L = 0.07 + 0.05 * rnd(id, k + 7), ca = Math.cos(a), sa = Math.sin(a), tone = 0.85 + 0.35 * rnd(id, k + 14);
    const at = (d: number, w: number, z: number): V3 => [c[0] + ca * L * d - sa * w, c[1] + sa * L * d + ca * w, c[2] + z];
    const l = at(0.35, 0.016, 0.062), r = at(0.35, -0.016, 0.062), l2 = at(0.72, 0.014, 0.074), r2 = at(0.72, -0.014, 0.074), tip = at(1.05, 0, 0.035), n: V3 = [ca * 0.25, sa * 0.25, 1];
    T.tri(c, r, l, SLOT.LEAF, [0, 0, 1], [0.7 * tone, tone, tone]);
    T.tri(l, r, r2, SLOT.LEAF, n, [tone, tone, 1.15 * tone]); T.tri(l, r2, l2, SLOT.LEAF, n, [tone, 1.15 * tone, 1.15 * tone]);
    T.tri(l2, r2, tip, SLOT.LEAF, n, [1.15 * tone, 1.15 * tone, 1.3 * tone]);
  }
}
/** A fall edge: segments through the band (one quadrant holds half of it), how far down the stream the plunge pool's foam reaches (quadrant units), and the depth value of its foam. */
const BAND_N = 12, PRE_N = 10, PLUNGE_L = 0.8, FOAM_D = 0.03, CHEEK_ROWS = 5;
const UP: V3 = [0, 0, 1];
/**
 * Smooth bank normals (#62). The bank is a chain of small flat pieces (per quadrant, per branch of the ladder below), so flat shading would show every joint. Each vertex instead carries the normal of the
 * profile there, turned along the path by the average of its two segments, so the shading is one continuous curve along the bank across the pieces and across cell borders. The profile is rounded in the shading:
 * the coping lip tilts up, the ledge's outer edge tilts out and the wet wall's top eases from it. `n` is the horizontal outward direction (cell frame); a template normal has length 3 (see modules/stone.ts `sm3`).
 */
const bn = (n: readonly [number, number], out: number, up: number): V3 => { const k = 3 / (Math.hypot(out, up) || 1); return [n[0] * out * k, n[1] * out * k, up * k]; };
const N_LIP = [0.64, 0.77] as const, N_LEDGE_IN = [0, 1] as const, N_LEDGE_OUT = [0.45, 0.89] as const, N_WET_TOP = [0.8, 0.6] as const, N_FOOT = [1, 0] as const;
/** Where a river wall ends at a mouth: its length (half-edge units), how far it curves out under the beach, and its segments. */
const TAPER_L = 0.55, TAPER_N = 12, SHIFT = 0.2;
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };


/**
 * Water in a ground cell, per corner quadrant (a quadrant is half an edge square; u runs toward the next corner, t toward the previous):
 *  - a river corner with no river neighbour is a quarter disc of radius half an edge (round pond or river end);
 *  - otherwise it fills its quadrant, with a stone bank wall along every arm that faces land;
 *  - a land corner whose two neighbours are river has its corner at the cell centre rounded by a fillet arc (water takes the rest).
 * Everything else in a cell that holds water is meadow top at ground level (the scene's plinth is cut out under these cells).
 * Banks are walls from ground down to below the water surface; the water surface itself is a flat sheet at WATER_Y.
 * `fall` (v4 #57): the waterfall code of the cell's four edges, base 3 digits (edge e = corners e to e + 1: 0 none, 1 water runs from e to e + 1, 2 the other way). Along a fall edge the sheet and the bank walls
 * are cut finer through the band of the drop (the renderer lifts them, render/falls.ts), and the water at the foot of the drop is the foam of the plunge pool.
 */
export function waterLayer(T: Tris, s: States, fall = 0, narrow = false, earth = false): void {
  if (!s.some(isRiver)) return;
  const mouth = [0, 1, 2, 3].some((k) => mouthCorner(s, k));
  for (let k = 0; k < 4; k++) {
    if (isSea(s[k]!) || (mouth && !isRiver(s[k]!))) continue; // (open sea, and the whole of a mouth cell: the sea and shore planes draw it, the channel (render/mouth.ts) is water from the cell's edge on)
    const A = P[k]!, Ma = mid(k), Mb = mid((k + 3) % 4);
    const du = [Ma[0] - A[0], Ma[1] - A[1]], dt = [Mb[0] - A[0], Mb[1] - A[1]];
    let su = 1, sv = 1; // (Palm Oasis: a narrow seguia, the water and its banks are drawn inside this share of the quadrant)
    const pt = (u: number, t: number, z: number): V3 => [A[0] + u * su * du[0]! + t * sv * dt[0]!, A[1] + u * su * du[1]! + t * sv * dt[1]!, z];
    // A river corner treats the sea as open water in every direction (a river mouth, v3 #38): no bank wall toward it; the water fades to the shallow tint as it leaves the river.
    const open = (n: number) => isRiver(n) || (isRiver(s[k]!) && isSea(n));
    const rA = open(s[(k + 1) % 4]!), rB = open(s[(k + 3) % 4]!), rD = open(s[(k + 2) % 4]!);
    const seaA = isRiver(s[k]!) && isSea(s[(k + 1) % 4]!), seaB = isRiver(s[k]!) && isSea(s[(k + 3) % 4]!);
    /** Bank wall along a polyline of (u, t) points; `toward(i)` is the horizontal direction (cell vector) the wall faces, into the water. */
    const EK = narrow ? 0.74 : earth ? 0.9 : 1; // (seguia: a tall bank face at a drop is a darker earth, not a pale wall)
    const wall = (path: [number, number][], toward: (i: number) => V3, shift: (q: [number, number], w: number) => [number, number], slot: (i: number) => number = () => (earth ? SLOT.PLANK : SLOT.STONE), cheek = -1) => {
      // Outward horizontal unit normal of each segment (perpendicular to it, on the side `toward` faces), and at each path point the average of its two segments': one shared normal per point.
      const segN = path.slice(0, -1).map((q, i): [number, number] => {
        const a = pt(q[0], q[1], 0), b = pt(path[i + 1]![0], path[i + 1]![1], 0), tw = toward(i), tl = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (tl < 1e-9) { const l = Math.hypot(tw[0], tw[1]) || 1; return [tw[0] / l, tw[1] / l]; }
        const nx = (b[1] - a[1]) / tl, ny = -(b[0] - a[0]) / tl, sg = nx * tw[0] + ny * tw[1] < 0 ? -1 : 1;
        return [nx * sg, ny * sg];
      });
      // (an end point has one segment: its normal continues the turn of the next one back by half a step, so it is the tangent normal there and the neighbouring piece, whose end is its own, agrees)
      const nAt = (i: number): [number, number] => {
        const a = segN[i - 1], b = segN[i], o = segN.length > 1 ? (i === 0 ? segN[1]! : segN[segN.length - 2]!) : null;
        const e = a && b ? [a[0] + b[0], a[1] + b[1]] : o ? [1.5 * (a ?? b!)[0] - 0.5 * o[0], 1.5 * (a ?? b!)[1] - 0.5 * o[1]] : [(a ?? b!)[0], (a ?? b!)[1]], l = Math.hypot(e[0]!, e[1]!) || 1;
        return [e[0]! / l, e[1]! / l];
      };
      const nrm = (i: number, p: readonly [number, number]) => bn(nAt(i), p[0], p[1]);
      for (let i = 0; i + 1 < path.length; i++) {
        const [u0, t0] = path[i]!, [u1, t1] = path[i + 1]!;
        if (earth && !narrow && cheek < 0) { // Wildwood: a soft grassy bank sloping down into the water (rounded shading, no vertical wall, no ledge)
          const rows: [number, number, number, number, number][] = [[0, 0, SLOT.MEADOW, 0.1, 1], [BANK_W * 0.35, LEDGE_Z * 0.45, SLOT.MEADOW, 0.5, 0.85], [BANK_W * 0.7, WALL_BOT * 0.42, SLOT.MEADOW, 0.8, 0.6], [BANK_W, WALL_BOT, SLOT.TIMBER, 1, 0.2]];
          for (let r = 0; r + 1 < rows.length; r++) {
            const [w0, z0, s0] = rows[r]!, [w1, z1, s1] = rows[r + 1]!, q0a = shift(path[i]!, w0), q0b = shift(path[i + 1]!, w0), q1a = shift(path[i]!, w1), q1b = shift(path[i + 1]!, w1);
            T.face([pt(q0a[0], q0a[1], z0), pt(q0b[0], q0b[1], z0), pt(q1b[0], q1b[1], z1), pt(q1a[0], q1a[1], z1)], s1 === s0 ? s0 : s1, toward(i), s1 === SLOT.MEADOW ? [1 + 0.14 * r, 1 + 0.14 * r, 1.14 + 0.14 * r, 1.14 + 0.14 * r] : [0.6, 0.6, 0.5, 0.5], [bn(nAt(i), rows[r]![3], rows[r]![4]), bn(nAt(i + 1), rows[r]![3], rows[r]![4]), bn(nAt(i + 1), rows[r + 1]![3], rows[r + 1]![4]), bn(nAt(i), rows[r + 1]![3], rows[r + 1]![4])]);
          }
          if (i % 2 === 1 && rnd(k * 29 + i, 3) < 0.6) reeds(T, pt, shift(path[i]!, BANK_W * 0.8), 5 * k + i);
          else if (i % 2 === 0 && rnd(k * 29 + i, 4) < 0.45) frond(T, pt, shift(path[i]!, BANK_W * 0.05), 7 * k + i);
          continue;
        }
        const [a0, b0] = shift(path[i]!, LEDGE_W), [a1, b1] = shift(path[i + 1]!, LEDGE_W);
        T.face([pt(u0, t0, 0), pt(u1, t1, 0), pt(u1, t1, LEDGE_Z), pt(u0, t0, LEDGE_Z)], slot(i), toward(i), [1.2 * EK, 1.2 * EK, 1.0 * EK, 1.0 * EK], [nrm(i, N_LIP), nrm(i + 1, N_LIP), nrm(i + 1, N_FOOT), nrm(i, N_FOOT)]); // upper wall, lit coping at the top
        T.face([pt(u0, t0, LEDGE_Z), pt(u1, t1, LEDGE_Z), pt(a1, b1, LEDGE_Z), pt(a0, b0, LEDGE_Z)], slot(i), UP, [1.28, 1.28, 1.28, 1.28], [nrm(i, N_LEDGE_IN), nrm(i + 1, N_LEDGE_IN), nrm(i + 1, N_LEDGE_OUT), nrm(i, N_LEDGE_OUT)]); // the ledge
        if (cheek < 0 || i < cheek) T.face([pt(a0, b0, LEDGE_Z), pt(a1, b1, LEDGE_Z), pt(a1, b1, WALL_BOT), pt(a0, b0, WALL_BOT)], slot(i), toward(i), [0.82, 0.82, 0.5, 0.5], [nrm(i, N_WET_TOP), nrm(i + 1, N_WET_TOP), nrm(i + 1, N_FOOT), nrm(i, N_FOOT)]); // wet wall into the water
      }
      if (cheek >= 0) {
        // The stone cheek of a waterfall (v4 #57): below the drop the bank wall stands tall between the low water and the bank, so its wet face is laid in stacked stone (modules/stone.ts). It is authored in
        // CHEEK_ROWS courses between the foot and the ledge; the renderer stretches it to the real height (render/falls.ts), so the courses end up about a hand high where the wall is tallest.
        const xy = (q: [number, number]) => { const [a, b] = shift(q, LEDGE_W), p = pt(a, b, 0); return [p[0] * QUAD, p[1] * QUAD] as const; };
        const [x0, y0] = xy(path[cheek]!), [x1, y1] = xy(path[path.length - 1]!), len = Math.hypot(x1 - x0, y1 - y0), tw = toward(cheek), tl = Math.hypot(tw[0], tw[1]) || 1;
        const n: V3 = [tw[0] / tl, tw[1] / tl, 0], u: V3 = [(x1 - x0) / len, (y1 - y0) / len, 0];
        stoneWall(new Kit(T), { at: (s2, z, o) => [x0 + u[0] * s2 + n[0] * o, y0 + u[1] * s2 + n[1] * o, z * FLOOR_HEIGHT], n, u, s0: 0, s1: len, z0: WALL_BOT, z1: LEDGE_Z, slot: SLOT.STONE, seed: 4001 + k * 17 + (n[0] > 0.5 ? 1 : 0), row: (LEDGE_Z - WALL_BOT) / CHEEK_ROWS, proud: 0.012 });
      }
    };
    /** Water surface with a depth value per vertex in the shade channel (1 mid-stream, 0 at a bank): the shader tints deep and shallow. */
    const endAt = (corner: number) => (rD ? 1 - (s[corner] === 1 ? TAPER : filletOf(s[corner]!)) : 1);
    const endA = endAt((k + 1) % 4), endB = endAt((k + 3) % 4);
    // The bank tint fades out along the last stretch of an arm, where the bank ends and open water (the land corner's wedge) takes over: no cyan flash at the corner.
    const fade = (x: number, e: number) => (e >= 1 || x <= e ? 1 : 1 - (x - e) / (1 - e));
    const ramp = (x: number) => Math.min(1, Math.max(0, (x - 0.55) / 0.45));
    // Toward the sea the depth value falls to MOUTH_D at the edge midpoint (the pale tint of open shallows), so the river's colour blends into the sea's instead of ending in a line.
    const toSea = (x: number) => Math.min(1, x / 0.66), flat = (base: number, w: number) => base + (MOUTH_D - base) * w; // (the whole width of the water has the one value MOUTH_D from 66 percent of the way to the edge midpoint on (a linear ease, so no band edge shows), bank highlight included: the sea's channel, which overlaps the tile's last stretch, starts from exactly that colour)
    const depth = (u: number, t: number) => flat(1 - Math.max(rA ? 0 : ramp(u) * fade(t, endA), rB ? 0 : ramp(t) * fade(u, endB)), Math.max(seaA ? toSea(u) : 0, seaB ? toSea(t) : 0));
    // Fall edges of this corner: along u (toward the next corner) and along t (toward the previous one). The band of the drop sits at the end of the quadrant, round the edge midpoint.
    const fo = (e: number) => Math.floor(fall / 3 ** e) % 3, uF = fo(k) > 0, tF = fo((k + 3) % 4) > 0, uLow = fo(k) === 2, tLow = fo((k + 3) % 4) === 1;
    const breaks = (banded: boolean) => {
      const b = Array.from({ length: WATER_N + 1 }, (_, i) => i / WATER_N);
      const pre = 1 - FALL_BAND - 0.02; // (a fall quadrant is sampled finer all along, so the lifted bank and water read as one smooth curve, not a polygon)
      return banded ? [...Array.from({ length: PRE_N }, (_, i) => (pre * i) / PRE_N), ...Array.from({ length: BAND_N + 1 }, (_, i) => 1 - FALL_BAND + (FALL_BAND * i) / BAND_N)] : b;
    };
    /** Stations along a wall that runs to `end` (finer through the band of a fall edge, so the wall follows the drop). */
    const along = (end: number, banded: boolean) => (banded ? breaks(true).filter((x) => x < end) : [0]).concat([end]);
    // The plunge pool: below the band the water is foam (a depth value near the bank's), clearing over PLUNGE_L.
    const pool = (x: number) => (x > 1 - FALL_BAND + 1e-6 ? FOAM_D + (0.5 - FOAM_D) * sstep(0, 1, (x - 1 + FALL_BAND) / (0.6 * FALL_BAND)) : FOAM_D + (1 - FOAM_D) * sstep(0, 1, (1 - FALL_BAND - x) / PLUNGE_L));
    /** Where the stone cheek of a fall wall starts along its stations: from the start on the downstream side (the tall wall), and on the upstream side from just above the band, so the two banks of the drop match. */
    const cheekAt = (on: boolean, low: boolean) => { if (!on || narrow) return -1; /* (seguia: a plain earth bank all along, no stacked-stone cheek at a drop) */ if (low) return 0; const st = along(1, true); return st.findIndex((x) => x >= 2 / 3 - 1e-6); };
    const poolD = (u: number, t: number) => Math.min(uLow ? pool(u) : 1, tLow ? pool(t) : 1);
    const waterSquare = (uBand = uF, tBand = tF, tLo = 0, dep?: (u: number, t: number) => number) => {
      const withEnd = (b: number[], e: number) => (e < 1 - 1e-9 && e > 1e-9 ? [...b, e].sort((x, y) => x - y).filter((x, i, a) => i === 0 || x - a[i - 1]! > 1e-9) : b); // (the bank's end on the line to the centre is a vertex of the bend fan or ring beside it)
      const ub = rB ? breaks(uBand) : withEnd(breaks(uBand), endB);
      let tb = rA ? breaks(tBand) : withEnd(breaks(tBand), endA);
      if (tLo > 0) tb = [tLo, ...tb.filter((x) => x > tLo + 1e-9)];
      for (let i = 0; i + 1 < ub.length; i++) for (let j = 0; j + 1 < tb.length; j++) {
        const u0 = ub[i]!, u1 = ub[i + 1]!, t0 = tb[j]!, t1 = tb[j + 1]!, d = (u: number, t: number) => dep ? dep(u, t) : Math.min(depth(u, t), poolD(u, t));
        T.face([pt(u0, t0, WATER_Y), pt(u1, t0, WATER_Y), pt(u1, t1, WATER_Y), pt(u0, t1, WATER_Y)], SLOT.WATER, UP, [d(u0, t0), d(u1, t0), d(u1, t1), d(u0, t1)]);
      }
    };
    /**
     * Water fan from `apex` over an arc (depth 1 at the apex, 0 on the arc). Its two straight edges lie on lines that the neighbouring water squares sample at their own stations (`sA`, `sB`: fractions from the apex along the edge to the
     * arc's first and last point), so they get those stations too: the water follows the lifted ground along them with no crack (#62).
     */
    const fan = (apex: [number, number], arc: [number, number][], sA: number[], sB: number[]) => {
      const N = arc.length - 1, W = (q: [number, number]) => pt(q[0], q[1], WATER_Y), lerp = (a: [number, number], b: [number, number], f: number): [number, number] => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
      const fa = [0, ...sA, 1], fb = [0, ...sB, 1]; // (from the apex)
      for (let j = 0; j + 1 < fa.length; j++) T.tri(W(arc[1]!), W(lerp(apex, arc[0]!, fa[j]!)), W(lerp(apex, arc[0]!, fa[j + 1]!)), SLOT.WATER, UP, [0, 1 - fa[j]!, 1 - fa[j + 1]!]);
      for (let i = 1; i + 1 < N; i++) T.tri(W(apex), W(arc[i]!), W(arc[i + 1]!), SLOT.WATER, UP, [1, 0, 0]);
      for (let j = fb.length - 1; j > 0; j--) T.tri(W(arc[N - 1]!), W(lerp(apex, arc[N]!, fb[j]!)), W(lerp(apex, arc[N]!, fb[j - 1]!)), SLOT.WATER, UP, [0, 1 - fb[j]!, 1 - fb[j - 1]!]);
    };
    const inner = (b: number[]) => b.filter((x) => x > 1e-9 && x < 1 - 1e-9);
    const vec = (u: number, t: number): V3 => [u * du[0]! + t * dt[0]!, u * du[1]! + t * dt[1]!, 0];
    if (mouthCorner(s, k)) {
      // The river's stone wall ends where the river tile meets the mouth cell (the cell's edge to the land neighbour, at the water's edge): it runs on a short way, curving away under the beach, its foot rising to the top, so it ends in a soft taper with no cap.
      // The channel's edge (render/mouth.ts) is the waterline on that same line. m runs toward the sea, n across toward the land neighbour (the bank is at n = 1).
      const sa = isSea(s[(k + 1) % 4]!), at = (m: number, n: number, z: number) => (sa ? pt(m, n, z) : pt(n, m, z)), toward = sa ? vec(0, -1) : vec(-1, 0);
      // From the cut-off line the stone kerb (the river tile's own profile) collapses into the ground (the foot rising to the top, the ledge narrowing) and ends in a rounded tip with no cap; the beach (render/sea.ts) owns the sand from there.
      for (let i = 0; i < TAPER_N; i++) {
        const m0 = (TAPER_L * i) / TAPER_N, m1 = (TAPER_L * (i + 1)) / TAPER_N, e0 = 1 - Math.sqrt(1 - (i / TAPER_N) ** 2), e1 = 1 - Math.sqrt(1 - ((i + 1) / TAPER_N) ** 2); // (the collapse is a quarter ellipse: the tongue ends in a round tip)
        const k0 = 1 - 0.97 * e0, k1 = 1 - 0.97 * e1, h0 = SHIFT * e0, h1 = SHIFT * e1; // (the tongue also curves away from the channel into the land, so its tip sinks under the meadow)
        T.face([at(m0, 1 + h0, 0), at(m1, 1 + h1, 0), at(m1, 1 + h1, LEDGE_Z * k1), at(m0, 1 + h0, LEDGE_Z * k0)], SLOT.STONE, toward, [1.2, 1.2, 1.0, 1.0]);
        T.face([at(m0, 1 + h0, LEDGE_Z * k0), at(m1, 1 + h1, LEDGE_Z * k1), at(m1, 1 + h1 - LEDGE_W * k1, LEDGE_Z * k1), at(m0, 1 + h0 - LEDGE_W * k0, LEDGE_Z * k0)], SLOT.STONE, UP, [1.28, 1.28, 1.28, 1.28]);
        T.face([at(m0, 1 + h0 - LEDGE_W * k0, LEDGE_Z * k0), at(m1, 1 + h1 - LEDGE_W * k1, LEDGE_Z * k1), at(m1, 1 + h1 - LEDGE_W * k1, WALL_BOT * k1), at(m0, 1 + h0 - LEDGE_W * k0, WALL_BOT * k0)], SLOT.STONE, toward, [0.82, 0.82, 0.5, 0.5]);
      }
      continue;
    }
    const arcPts = (cu: number, ct: number, r: number, a0: number, a1: number) =>
      Array.from({ length: ARC_N + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / ARC_N; return [cu + r * Math.cos(a), ct + r * Math.sin(a)] as [number, number]; });
    const square = (z: number, slot: number) => T.face([pt(0, 0, z), pt(1, 0, z), pt(1, 1, z), pt(0, 1, z)], slot, UP);
    if (isRiver(s[k]!)) {
      if (!rA && !rB) {
        const arc = arcPts(0, 0, 1, 0, Math.PI / 2);
        if (narrow) su = sv = SEGUIA; // (a channel end: a quarter disc of the seguia's width, earth round it)
        for (let i = 0; i < ARC_N; i++) {
          if (narrow) { su = sv = 1; T.tri(pt(1, 1, 0), pt(arc[i]![0] * SEGUIA, arc[i]![1] * SEGUIA, 0), pt(arc[i + 1]![0] * SEGUIA, arc[i + 1]![1] * SEGUIA, 0), SLOT.MEADOW, UP); }
          else T.tri(pt(1, 1, 0), pt(arc[i]![0], arc[i]![1], 0), pt(arc[i + 1]![0], arc[i + 1]![1], 0), SLOT.MEADOW, UP);
        }
        if (narrow) {
          T.tri(pt(1, 1, 0), pt(1, 0, 0), pt(SEGUIA, 0, 0), SLOT.MEADOW, UP); T.tri(pt(1, 1, 0), pt(0, SEGUIA, 0), pt(0, 1, 0), SLOT.MEADOW, UP);
          su = sv = SEGUIA;
        }
        fan([0, 0], arc, inner(breaks(uF)), inner(breaks(tF)));
        wall(arc, (i) => { const m = vec(-(arc[i]![0] + arc[i + 1]![0]) / 2, -(arc[i]![1] + arc[i + 1]![1]) / 2); return m; }, ([u, t], w) => [u * (1 - w), t * (1 - w)]);
        su = sv = 1;
      } else if (narrow && rA && rB && !rD) {
        // Seguia bend: the channel is the two arms' bands (hugging the edges to the next and previous corner), the earth corner between them rounded by a fillet, so the width is the same all along.
        const S = SEGUIA, r = 0.55, cu = S + r, ar = arcPts(cu, cu, r, 1.5 * Math.PI, Math.PI);
        const g = (v: number) => ramp(v / S), dB = (u: number, t: number) => 1 - Math.max(ramp(u / S) * g(t), ramp(t / S) * g(u));
        su = 1; sv = S; waterSquare(uF, false, 0, (u, t) => dB(u, t * S)); // (arm along u: logical t in 0..1 is real 0..S)
        su = S; sv = 1; waterSquare(false, tF, S, (u, t) => dB(u * S, t));
        su = sv = 1;
        for (let i = 0; i < ARC_N; i++) T.tri(pt(S, S, WATER_Y), pt(ar[i]![0], ar[i]![1], WATER_Y), pt(ar[i + 1]![0], ar[i + 1]![1], WATER_Y), SLOT.WATER, UP, [0, 0, 0]);
        const ln1 = along(1, uF).filter((x) => x > cu + 1e-9).reverse().map((x): [number, number] => [x, S]), ln2 = along(1, tF).filter((x) => x > cu + 1e-9).map((y): [number, number] => [S, y]);
        const path: [number, number][] = [...ln1, ...ar, ...ln2];
        const rad = (q: [number, number], w: number): [number, number] => [cu + (q[0] - cu) * (1 + w / r), cu + (q[1] - cu) * (1 + w / r)];
        wall(path, (i) => { const a = path[i]!, b = path[i + 1]!, m: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return m[1] <= S + 1e-9 && m[0] >= cu ? vec(0, -1) : m[0] <= S + 1e-9 && m[1] >= cu ? vec(-1, 0) : vec(m[0] - cu, m[1] - cu); },
          (q, w) => (q[1] <= S + 1e-9 && q[0] >= cu - 1e-9 ? [q[0], q[1] - w] : q[0] <= S + 1e-9 && q[1] >= cu - 1e-9 ? [q[0] - w, q[1]] : rad(q, w)));
        const pts: [number, number][] = [[1, S], ...ar, [S, 1]];
        for (let i = 0; i + 1 < pts.length; i++) T.tri(pt(1, 1, 0), pt(pts[i]![0], pts[i]![1], 0), pt(pts[i + 1]![0], pts[i + 1]![1], 0), SLOT.MEADOW, UP);
      } else {
        if (narrow) { // narrow seguia: the channel is a part of the quadrant, earth ground on either side
          if (!rA) su = SEGUIA; if (!rB) sv = SEGUIA;
        }
        waterSquare();
        if (!rA) wall(along(endA, tF).map((t): [number, number] => [1, t]), () => vec(-1, 0), ([u, t], w) => [u - w, t], undefined, cheekAt(tF, tLow));
        if (!rB) wall(along(endB, uF).map((u): [number, number] => [u, 1]), () => vec(0, -1), ([u, t], w) => [u, t - w], undefined, cheekAt(uF, uLow));
        if (su !== 1 || sv !== 1) { // earth either side of the channel (flush with the meadow)
          const a = su, b = sv; su = sv = 1;
          if (a !== 1) T.face([pt(a, 0, 0), pt(1, 0, 0), pt(1, 1, 0), pt(a, 1, 0)], SLOT.MEADOW, UP);
          if (b !== 1) T.face([pt(0, b, 0), pt(1, b, 0), pt(1, 1, 0), pt(0, 1, 0)], SLOT.MEADOW, UP);
        }
      }
    } else if (narrow || (rA && rB && !rD)) {
      square(0, SLOT.MEADOW); // water on two sides only: the centre stays land (no pocket of water inside the cell)
    } else if (rA && rB && s[k] === 1) {
      // House corner in open water: ground and bank wrap round the walls (see SWELL).
      const cu = 1 + SWELL - ROUND, span = TAPER + SWELL - ROUND, ss = (x: number) => { const y = Math.min(1, Math.max(0, x)); return y * y * (3 - 2 * y); };
      const off = (t: number) => SWELL * ss((t - (1 - TAPER)) / span);
      const NT = 4, side: [number, number][] = Array.from({ length: NT + 1 }, (_, i) => { const t = 1 - TAPER + (span * i) / NT; return [1 + off(t), t] as [number, number]; });
      const arc = arcPts(cu, cu, ROUND, 0, Math.PI / 2);
      const ring: [number, number][] = [...side, ...arc, ...side.map(([u, t]) => [t, u] as [number, number]).reverse()];
      const p = (q: [number, number], z: number) => pt(q[0], q[1], z);
      const outer: [number, number][] = [[1, 0], ...ring, [0, 1]];
      for (let i = 0; i + 1 < outer.length; i++) T.tri(pt(0, 0, 0), p(outer[i]!, 0), p(outer[i + 1]!, 0), SLOT.MEADOW, UP);
      const n = (q: [number, number]): [number, number] => (q[1] < cu && q[0] >= 1 ? [1, 0] : q[0] < cu && q[1] >= 1 ? [0, 1] : [(q[0] - cu) / ROUND, (q[1] - cu) / ROUND]);
      const bank = ring;
      wall(bank, (i) => { const a = n(bank[i]!), b = n(bank[i + 1]!); return vec(a[0] + b[0], a[1] + b[1]); }, (q, w) => { const i = Math.max(0, bank.indexOf(q)), a = bank[Math.max(0, i - 1)]!, b = bank[Math.min(bank.length - 1, i + 1)]!, tl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = n(q); let nx = (b[1] - a[1]) / tl, ny = -(b[0] - a[0]) / tl; if (nx * d[0] + ny * d[1] < 0) { nx = -nx; ny = -ny; } return [q[0] + w * nx, q[1] + w * ny]; });
    } else if (rA && rB) {
      const fl = filletOf(s[k]!), c = 1 - fl, arc = arcPts(c, c, fl, 0, Math.PI / 2);
      const p = (q: [number, number], z: number) => pt(q[0], q[1], z);
      T.tri(pt(0, 0, 0), pt(1, 0, 0), p(arc[0]!, 0), SLOT.MEADOW, UP);
      for (let i = 0; i < ARC_N; i++) {
        T.tri(pt(0, 0, 0), p(arc[i]!, 0), p(arc[i + 1]!, 0), SLOT.MEADOW, UP);
      }
      const nbr = (e: number) => inner(breaks(fo(e) > 0)).filter((x) => x > c + 1e-9).map((x) => (1 - x) / fl).reverse(); // (the neighbouring arms' stations on the lines from the edge midpoints to the centre)
      fan([1, 1], arc, nbr((k + 1) % 4), nbr((k + 2) % 4));
      T.tri(pt(0, 0, 0), p(arc[ARC_N]!, 0), pt(0, 1, 0), SLOT.MEADOW, UP);
      wall(arc, (i) => vec((arc[i]![0] + arc[i + 1]![0]) / 2 - c, (arc[i]![1] + arc[i + 1]![1]) / 2 - c), ([u, t], w) => [c + (u - c) * (1 + w / fl), c + (t - c) * (1 + w / fl)]);
    } else square(0, SLOT.MEADOW);
  }
}

/**
 * Red Dust (R12 #135): the River tool is a water pipeline. No water, banks or falls: every corner of a river cell is bare regolith at ground level (the plinth is cut out under these cells, so the template draws its own ground),
 * and along the river path runs one smooth white pipe on saddle trestles, from each river corner to the midpoint of each edge shared with a river neighbour. A round valve hub covers every corner the arms meet at, so the
 * pipe has no broken joints, and a flange ring marks each length.
 */
export function pipelineLayer(T: Tris, s: States): void {
  const PIPE_R = 0.066, PIPE_Y = 0.115, SEG = 10, M = 1 / QUAD; // (x and y of a template are in cell units, z in metres)
  for (let k = 0; k < 4; k++) {
    if (isSea(s[k]!) || s[k] === 7) continue; // (open sea, and a pier corner: the terrain mesh is the ground there, a template sand patch showed as a pale slab under a moon pool)
    const A = P[k]!, Ma = mid(k), Mb = mid((k + 3) % 4);
    const pt = (u: number, t: number, z: number): V3 => [A[0] + u * (Ma[0] - A[0]) + t * (Mb[0] - A[0]), A[1] + u * (Ma[1] - A[1]) + t * (Mb[1] - A[1]), z];
    T.face([pt(0, 0, 0), pt(1, 0, 0), pt(1, 1, 0), pt(0, 1, 0)], SLOT.MEADOW, UP);
    if (!isRiver(s[k]!)) continue;
    const ends: [number, number][] = [];
    if (isRiver(s[(k + 1) % 4]!)) ends.push([1, 0]);
    if (isRiver(s[(k + 3) % 4]!)) ends.push([0, 1]);
    const lone = !ends.length;
    if (lone) ends.push([0.45, 0]); // a lone corner: a short stub
    const a = pt(0, 0, PIPE_Y);
    /** A ring of the round section of radius r about `p`, across the horizontal direction n; `from`..`to` sweeps along the run. */
    const sleeve = (from: V3, to: V3, n: [number, number], r: number, slot: number) => {
      const ring = (p: V3, i: number): [V3, V3] => { const th = (i / SEG) * Math.PI * 2, c = Math.cos(th), h = Math.sin(th); return [[p[0] + n[0] * c * r * M, p[1] + n[1] * c * r * M, p[2] + h * r], [n[0] * c, n[1] * c, h]]; };
      for (let i = 0; i < SEG; i++) {
        const a0 = ring(from, i), b0 = ring(to, i), b1 = ring(to, i + 1), a1 = ring(from, i + 1), m = (i + 0.5) / SEG * Math.PI * 2;
        T.face([a0[0], b0[0], b1[0], a1[0]], slot, [n[0] * Math.cos(m), n[1] * Math.cos(m), Math.sin(m)], undefined, [a0[1], b0[1], b1[1], a1[1]]);
      }
    };
    /** A flat disc closing a sleeve's end, facing `dir`. */
    const lid = (p: V3, n: [number, number], r: number, dir: V3, slot: number) => {
      for (let i = 0; i < SEG; i++) { const v = (j: number): V3 => { const th = (j / SEG) * Math.PI * 2; return [p[0] + n[0] * Math.cos(th) * r * M, p[1] + n[1] * Math.cos(th) * r * M, p[2] + Math.sin(th) * r]; }; T.tri(p, v(i), v(i + 1), slot, dir); }
    };
    const post = (p: V3) => {
      const w = 0.042 * M;
      T.box([p[0] - w, p[1] - w, 0], [p[0] + w, p[1] + w, PIPE_Y - PIPE_R * 0.6], SLOT.RAIL);
      T.box([p[0] - w * 2, p[1] - w * 2, 0], [p[0] + w * 2, p[1] + w * 2, 0.022], SLOT.TRIM);
    };
    for (const [u, t] of ends) {
      const b = pt(u, t, PIPE_Y), d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(d[0]!, d[1]!) || 1, e: [number, number] = [d[0]! / l, d[1]! / l], n: [number, number] = [-e[1], e[0]];
      const along = (m: number): V3 => [a[0] + e[0] * m * M, a[1] + e[1] * m * M, PIPE_Y], len = l * QUAD;
      sleeve(a, b, n, PIPE_R, SLOT.PLANK);
      // a flange ring halfway, on its trestle
      const f = len * 0.55;
      sleeve(along(f - 0.02), along(f + 0.02), n, PIPE_R * 1.28, SLOT.AWNING);
      for (const [m, s_] of [[f - 0.02, -1], [f + 0.02, 1]] as const) lid(along(m), n, PIPE_R * 1.28, [e[0] * s_, e[1] * s_, 0], SLOT.AWNING);
      if (len > 0.22) post(along(f));
      if (lone) { sleeve(along(len - 0.03), along(len), n, PIPE_R * 1.3, SLOT.AWNING); lid(b, n, PIPE_R * 1.3, [e[0], e[1], 0], SLOT.AWNING); }
    }
    // the hub: a round valve body with a dome cap, over the joint
    const R = PIPE_R * 1.45, at = (i: number, r: number, z: number): V3 => [a[0] + Math.cos((i / SEG) * Math.PI * 2) * r * M, a[1] + Math.sin((i / SEG) * Math.PI * 2) * r * M, z];
    const profile: [number, number, number, number][] = [[R * 0.9, PIPE_Y - PIPE_R, 0.8, -0.6], [R, PIPE_Y - PIPE_R * 0.5, 1, 0], [R, PIPE_Y + PIPE_R * 0.6, 1, 0.1], [R * 0.72, PIPE_Y + PIPE_R * 1.25, 0.6, 0.8], [R * 0.25, PIPE_Y + PIPE_R * 1.45, 0.15, 1]];
    for (let j = 0; j + 1 < profile.length; j++) for (let i = 0; i < SEG; i++) {
      const [r0, z0, x0, y0] = profile[j]!, [r1, z1, x1, y1] = profile[j + 1]!, nr = (q: number, x: number, y: number): V3 => [Math.cos((q / SEG) * Math.PI * 2) * x, Math.sin((q / SEG) * Math.PI * 2) * x, y];
      T.face([at(i, r0, z0), at(i + 1, r0, z0), at(i + 1, r1, z1), at(i, r1, z1)], j === 2 ? SLOT.AWNING : SLOT.PLANK, nr(i + 0.5, (x0 + x1) / 2, (y0 + y1) / 2), undefined, [nr(i, x0, y0), nr(i + 1, x0, y0), nr(i + 1, x1, y1), nr(i, x1, y1)]);
    }
    post(a);
  }
}

/**
 * Kelp Hollow (R13 #143): the River tool is a bubble vent line. No water surface, banks or falls: every corner of a river cell is bare sand at ground level (the plinth is cut out under these cells, so the template draws its own
 * ground), and along the river path runs a low garden edge: the vent's small warm openings, lined by cushions, seagrass tufts and little corals (from each river corner to the midpoint of each edge shared
 * with a river neighbour, so it is one line across cells). The streams of rising bubbles are drawn by the surround (render/seafloor.ts).
 */
export function ventLayer(T: Tris, s: States): void {
  if (!s.some(isRiver)) return; // (no vent here: the plinth or the terrain mesh is the ground, a template patch showed as a pale slab around a pier far from the island)
  for (let k = 0; k < 4; k++) {
    if (isSea(s[k]!)) continue;
    const A = P[k]!, Ma = mid(k), Mb = mid((k + 3) % 4);
    const pt = (u: number, t: number, z: number): V3 => [A[0] + u * (Ma[0] - A[0]) + t * (Mb[0] - A[0]), A[1] + u * (Ma[1] - A[1]) + t * (Mb[1] - A[1]), z];
    T.face([pt(0, 0, 0), pt(1, 0, 0), pt(1, 1, 0), pt(0, 1, 0)], SLOT.MEADOW, UP);
    if (!isRiver(s[k]!)) continue;
    const ends: [number, number][] = [];
    if (isRiver(s[(k + 1) % 4]!)) ends.push([1, 0]);
    if (isRiver(s[(k + 3) % 4]!)) ends.push([0, 1]);
    if (!ends.length) ends.push([0.4, 0]);
    const a = pt(0, 0, 0.004);
    for (const [u, t] of ends) {
      const b = pt(u, t, 0), d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(d[0]!, d[1]!) || 1, e = [d[0]! / l, d[1]! / l], n = [-e[1]!, e[0]!];
      const M = 1 / QUAD, wd = 0.12 * M, z0 = 0.003, nst = Math.max(1, Math.round(l * QUAD / 0.25)), len = l / nst;
      const at = (s_: number, o: number, z: number): V3 => [a[0] + e[0]! * s_ + n[0]! * o, a[1] + e[1]! * s_ + n[1]! * o, z];
      for (let k = 0; k < nst; k++) {
        const s0 = k * len;
        if (k % 3 === 1) { const c = s0 + len / 2, h = 0.05 * M, w = 0.018 * M; T.face([at(c - h, 0, z0 + 0.002), at(c, -w, z0 + 0.002), at(c + h, 0, z0 + 0.002), at(c, w, z0 + 0.002)], SLOT.LAMP, UP); } // the vent's warm openings
        for (const sg of [-1, 1]) {
          const jit = ((k * 37 + (sg > 0 ? 17 : 5)) % 11) / 11, sm = s0 + len * (0.25 + 0.5 * jit), o = sg * (wd * 0.8 + 0.015 * M * jit), kind = (k + (sg > 0 ? 2 : 0)) % 4;
          if (kind === 1) { // a tuft of seagrass
            for (let q = 0; q < 3; q++) { // bent blades, seen from both sides
              const g = q * 2.1 + jit * 6, ca = Math.cos(g), sa = Math.sin(g), h = 0.085 + 0.05 * ((q * 3 + k) % 4) / 3;
              const side = (f: number, out: number, w: number, z: number) => at(sm + (ca * out - sa * w * f) * M, o + (sa * out + ca * w * f) * M, z);
              const l0 = side(-1, 0.015, 0.014, z0), r0 = side(1, 0.015, 0.014, z0), l1 = side(-1, 0.03, 0.01, h * 0.65), r1 = side(1, 0.03, 0.01, h * 0.65), tip = side(0, 0.065, 0, h);
              T.face([l0, r0, r1, l1], SLOT.LEAF, UP, [0.75, 0.75, 1, 1]); T.face([r0, l0, l1, r1], SLOT.LEAF, UP, [0.75, 0.75, 1, 1]);
              T.tri(l1, r1, tip, SLOT.LEAF, UP, [1, 1, 1.25]); T.tri(r1, l1, tip, SLOT.LEAF, UP, [1, 1, 1.25]);
            }
          } else if (kind === 3) { // a little coral: three rounded fingers
            for (let q = 0; q < 3; q++) {
              const g = q * 2.1 + jit * 5, cx = sm + Math.cos(g) * 0.028 * M * Math.min(1, q), cy = o + Math.sin(g) * 0.028 * M * Math.min(1, q), r = (0.022 - 0.003 * q) * M, tip = at(cx + Math.cos(g) * 0.012 * M, cy + Math.sin(g) * 0.012 * M, 0.075 - 0.018 * q);
              const rim = (j: number): V3 => at(cx + Math.cos(j * 1.571) * r, cy + Math.sin(j * 1.571) * r, z0), nr = (j: number): V3 => [e[0]! * Math.cos(j * 1.571) + n[0]! * Math.sin(j * 1.571), e[1]! * Math.cos(j * 1.571) + n[1]! * Math.sin(j * 1.571), 0.5];
              for (let j = 0; j < 4; j++) T.tri(rim(j), rim(j + 1), tip, SLOT.AWNING, nr(j + 0.5), [0.8, 0.8, 1.2], [nr(j), nr(j + 1), UP]);
            }
          } else { // a low rounded cushion, mossy or bare: two bands with smooth normals
            const r = (0.07 + 0.03 * jit) * M, top = at(sm, o, 0.045 + 0.02 * jit), slot = kind ? SLOT.STONE3 : SLOT.LEAF;
            const ang = (q: number) => (q / 5) * Math.PI * 2 + jit * 3, out = (q: number, up: number): V3 => { const ca = Math.cos(ang(q)), sa = Math.sin(ang(q)), x = e[0]! * ca + n[0]! * sa, y = e[1]! * ca + n[1]! * sa, l_ = Math.hypot(x, y, up); return [x / l_, y / l_, up / l_]; };
            const ring = (q: number, f: number, z: number): V3 => at(sm + Math.cos(ang(q)) * r * 1.2 * f, o + Math.sin(ang(q)) * r * f, z), zm = z0 + (top[2] - z0) * 0.75;
            for (let q = 0; q < 5; q++) {
              T.face([ring(q, 1, z0), ring(q + 1, 1, z0), ring(q + 1, 0.72, zm), ring(q, 0.72, zm)], slot, out(q + 0.5, 0.6), undefined, [out(q, 0.4), out(q + 1, 0.4), out(q + 1, 1.4), out(q, 1.4)]);
              T.tri(ring(q, 0.72, zm), ring(q + 1, 0.72, zm), top, slot, UP, undefined, [out(q, 1.4), out(q + 1, 1.4), UP]);
            }
          }
        }
      }
    }
  }
}
