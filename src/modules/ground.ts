import { DECK_H, FALL_BAND, FLOOR_HEIGHT, QUAD, WATER_Y } from '../config';
import { Kit, mid, mixShade, P, SLOT, type Tris, type V3 } from './kit';
import { stoneWall } from './stone';
import type { States } from './select';

/** Ground corner states: 0 empty, 1 house, 2 road, 3 river, 4 bridge (road over river), 5 sea (water vertex with nothing built), 6 stilt house (a house in the shallows; the ground layer treats it as a house), 7 pier (modules/pier.ts), 8 causeway (a road over the shallows, level with land roads). */
export const isRoad = (s: number) => s === 2 || s === 4 || s === 8;
export const isRiver = (s: number) => s === 3 || s === 4;
export const isSea = (s: number) => s === 5;

/**
 * Rise of the road surface above ground at cell point (x, y): the bilinear weights of the road corners only, renormalised, applied to
 * their heights (DECK_H on bridge corners, 0 on land). It ignores non-road corners, so the surface is level across a road, slopes along
 * it, and the value on any edge depends only on that edge's own road corners (neighbouring cells always agree).
 */
export function liftAt(s: States, x: number, y: number): number {
  const w = [(1 - x) * (1 - y), x * (1 - y), x * y, (1 - x) * y];
  let num = 0, den = 0;
  for (let k = 0; k < 4; k++) if (isRoad(s[k]!)) { num += w[k]! * (s[k] === 4 ? DECK_H : 0); den += w[k]!; }
  return den > 1e-9 ? num / den : 0;
}

const ARC_N = 12, FILLET = 0.4, WALL_BOT = WATER_Y - 0.03;
/**
 * A house corner whose three other corners are all water: its walls, plinth and corner post reach past the dual cell, so the ground must wrap round them.
 * The bank leaves the straight arm smoothly TAPER (half-edge units) before the centre, swells out by SWELL beyond the arm, and turns the corner on an arc of radius ROUND
 * (tangent at both ends), so the corner is round and nothing hangs over the water.
 */
/** Fillet radius (half-edge units) of a land corner with water on both sides: open meadow rounds wide, a road corner keeps its curbs. */
const filletOf = (state: number) => (state === 0 ? 0.7 : FILLET);
/** The water shade value the river tiles end on at a mouth (the pale tint of open shallows); the sea's channel starts from the river shader at the same value. */
export const MOUTH_D = 0.5;
/**
 * A river corner whose neighbours are the open sea on one side and land on the other: the river's mouth cell (v3 #38). Its ground is plain land that the shore system (render/sea.ts) carves: the channel
 * (render/mouth.ts) starts on the cell's edge to the land neighbour, where the river tile ends, and the shore plane, the beach, the foam and the seabed are all cut by the one shore distance. The cell builds no ground of its own.
 */
export const mouthCorner = (s: States, k: number): boolean => isRiver(s[k]!) && [1, 3].some((j) => isSea(s[(k + j) % 4]!) && !isRiver(s[(k + 4 - j) % 4]!) && !isSea(s[(k + 4 - j) % 4]!));
const TAPER = 0.45, SWELL = 0.22, ROUND = 0.34;
/** Bank: a stone wall down to a ledge just above the water, then a darker wet wall to the bed. Ledge height and width (metres, width in half-edge units of the cell). */
export const LEDGE_Z = -0.04;
const LEDGE_W = 0.05, WATER_N = 6;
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
const TAPER_L = 0.55, TAPER_N = 12;
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/**
 * River mouths (#60): over the last stretch of the river the stone bank eases into the beach. The stretch is measured by D, the distance (half-edge units) along the bank to where the wall's taper ends at the mouth
 * (the cut-off line, where the river tile meets the mouth cell, is D = TAPER_L). The sand mix is 1 up to there and eases out to 0 at BLEND_FAR (about two river quads further up); the meadow beside the bank sinks in a slope down to the water (see `profile`) and takes a sand strip as wide as the coast's beach (STRIP_W metres, fading over STRIP_FADE).
 */
const BLEND_N = 6, BLEND_NEAR = 0.3, BLEND_FAR = 4.4, STRIP_W = 0.31, STRIP_FADE = 0.1;
export const sandAt = (d: number): number => 1 - sstep(BLEND_NEAR, BLEND_FAR, d);
/**
 * Sand bank (#94): the bank stays inside the stone bank's footprint (same ledge width, same outer edge) and never reaches over the water. Where the stone wall stood, the ground beside the bank sinks in a smooth slope
 * (the meadow strip, `sandStrip`) down to a crest just above the water, so the bank is a rounded slope from the grass edge down to the water, not a slab laid out over it. Right at the mouth's cut-off line
 * the sink is 0 (the crest is at the beach's level, as the mouth cell's ground is) and it deepens over the first stretch upstream.
 */
const SAND_Z = WATER_Y + 0.03;
const sink = (g: number): number => g * sstep(0.99, 0.5, g);
/** z of the crest of a bank at sand mix g (0 for stone). */
export const crestZ = (g: number): number => SAND_Z * sink(g);
/**
 * Bank profile at sand mix g and collapse c (0 the full bank, 1 flat on the ground): z of the crest, width of the slope (it runs from the crest down to the ledge, 45 degrees where the crest is high above it: the little
 * run the mouth's last stretch needs, since the crest is at the beach's level there), z of the ledge, z of the wet wall's foot. At g = c = 0 it is the stone wall's (a wall to the ledge, LEDGE_W wide, as one slanted face).
 */
const profile = (g: number, c = 0) => { const k = 1 - c, zt = crestZ(g) * k, zl = (LEDGE_Z * (1 - g) + SAND_Z * g) * k; return [zt, LEDGE_W * k + Math.max(0, zt - zl) / QUAD, zl, WALL_BOT * k] as const; };

/**
 * Water in a ground cell, per corner quadrant (a quadrant is half an edge square; u runs toward the next corner, t toward the previous):
 *  - a river corner with no river neighbour is a quarter disc of radius half an edge (round pond or river end);
 *  - otherwise it fills its quadrant, with a stone bank wall along every arm that faces land;
 *  - a land corner whose two neighbours are river has its corner at the cell centre rounded by a fillet arc (water takes the rest).
 * Everything else in a cell that holds water is meadow top at ground level (the scene's plinth is cut out under these cells).
 * Banks are walls from ground down to below the water surface; the water surface itself is a flat sheet at WATER_Y.
 * `fall` (v4 #57): the waterfall code of the cell's four edges, base 3 digits (edge e = corners e to e + 1: 0 none, 1 water runs from e to e + 1, 2 the other way). Along a fall edge the sheet and the bank walls
 * are cut finer through the band of the drop (the renderer lifts them, render/falls.ts), and the water at the foot of the drop is the foam of the plunge pool.
 * `blend` (#60): per corner, base 4, 1 + the river steps from a river mouth (0 none, so 1 the mouth vertex, 2 its river neighbour, 3 the next): the banks of those corners ease into the beach (`sandAt`).
 */
export function waterLayer(T: Tris, s: States, fall = 0, blend = 0): void {
  if (!s.some(isRiver)) return;
  const mouth = [0, 1, 2, 3].some((k) => mouthCorner(s, k));
  const first = T.slot.length, segs: number[][] = []; // (the banks that ease into the beach, as segments (x0, y0, x1, y1, mix0, mix1) in cell units: the meadow takes the sand strip beside them, below)
  for (let k = 0; k < 4; k++) {
    if (isSea(s[k]!) || (mouth && !isRiver(s[k]!))) continue; // (open sea, and the whole of a mouth cell: the sea and shore planes draw it, the channel (render/mouth.ts) is water from the cell's edge on)
    const A = P[k]!, Ma = mid(k), Mb = mid((k + 3) % 4);
    const du = [Ma[0] - A[0], Ma[1] - A[1]], dt = [Mb[0] - A[0], Mb[1] - A[1]];
    const pt = (u: number, t: number, z: number): V3 => [A[0] + u * du[0]! + t * dt[0]!, A[1] + u * du[1]! + t * dt[1]!, z];
    // A river corner treats the sea as open water in every direction (a river mouth, v3 #38): no bank wall toward it; the water fades to the shallow tint as it leaves the river.
    const open = (n: number) => isRiver(n) || (isRiver(s[k]!) && isSea(n));
    const rA = open(s[(k + 1) % 4]!), rB = open(s[(k + 3) % 4]!), rD = open(s[(k + 2) % 4]!);
    const seaA = isRiver(s[k]!) && isSea(s[(k + 1) % 4]!), seaB = isRiver(s[k]!) && isSea(s[(k + 3) % 4]!);
    /** D (see `sandAt`) along the bank beside river corner c, whose river neighbour in this cell is `other`, at x from the cell's edge (0) to its centre (1); null when c is not near a mouth. */
    const gOf = (c: number) => Math.floor(blend / 4 ** c) % 4 - 1;
    const bankD = (c: number, other: number): ((x: number) => number) | null => {
      const gc = gOf(c), go = gOf(other);
      if (gc < 0 || !isRiver(s[c]!) || !isRiver(s[other]!)) return null;
      const d0 = TAPER_L + 2 * gc, up = go < 0 || go > gc ? 1 : -1; // (beside corner c the bank is 2 half-edges per river step from the mouth; toward the centre of the cell it moves toward the other corner)
      return (x) => d0 + up * x;
    };
    const beyond = (d: ((x: number) => number) | null): ((x: number) => number) | null => (d ? (x) => d(x) + 2 : null); // (an arm with no blend is one river step farther from the mouth than the blended arm beside it: the arc or ring between them eases out over that step)
    const sandBank = (c: number, a: boolean, b: boolean) => (a !== b ? bankD(c, a ? (c + 1) % 4 : (c + 3) % 4) : null);
    /** Bank wall along a polyline of (u, t) points; `toward(i)` is the horizontal direction (cell vector) the wall faces, into the water. */
    const wall = (path: [number, number][], toward: (i: number) => V3, shift: (q: [number, number], w: number) => [number, number], slot: (i: number) => number = () => SLOT.STONE, cheek = -1, sand: (q: [number, number]) => number = () => 0) => {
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
        const g0 = sand(path[i]!), g1 = sand(path[i + 1]!);
        if (g0 > 0 || g1 > 0) {
          segs.push([...pt(u0, t0, 0).slice(0, 2), ...pt(u1, t1, 0).slice(0, 2), g0, g1, sink(g0), sink(g1)]);
          // The bank easing into the beach: the vertical piece shortens, the ledge widens into a slope down to just above the water, and the colour mixes stone to sand (carried in the shade).
          const [zt0, w0, zl0, zb0] = profile(g0), [zt1, w1, zl1, zb1] = profile(g1), [a0, b0] = shift(path[i]!, w0), [a1, b1] = shift(path[i + 1]!, w1);
          const m0 = mixShade(g0), m1 = mixShade(g1);
          const [ni, nj] = [i, i + 1];
          T.face([pt(u0, t0, zt0), pt(u1, t1, zt1), pt(a1, b1, zl1), pt(a0, b0, zl0)], SLOT.BANKMIX, UP, [m0, m1, m1, m0], [nrm(ni, N_LIP), nrm(nj, N_LIP), nrm(nj, N_LEDGE_OUT), nrm(ni, N_LEDGE_OUT)]); // the slope from the crest to the ledge
          if (zl0 - zb0 > 1e-4 || zl1 - zb1 > 1e-4) T.face([pt(a0, b0, zl0), pt(a1, b1, zl1), pt(a1, b1, zb1), pt(a0, b0, zb0)], SLOT.BANKWET, toward(i), [m0, m1, m1, m0], [nrm(ni, N_WET_TOP), nrm(nj, N_WET_TOP), nrm(nj, N_FOOT), nrm(ni, N_FOOT)]);
          continue;
        }
        const [a0, b0] = shift(path[i]!, LEDGE_W), [a1, b1] = shift(path[i + 1]!, LEDGE_W);
        T.face([pt(u0, t0, 0), pt(u1, t1, 0), pt(u1, t1, LEDGE_Z), pt(u0, t0, LEDGE_Z)], slot(i), toward(i), [1.2, 1.2, 1.0, 1.0], [nrm(i, N_LIP), nrm(i + 1, N_LIP), nrm(i + 1, N_FOOT), nrm(i, N_FOOT)]); // upper wall, lit coping at the top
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
    const cheekAt = (on: boolean, low: boolean) => { if (!on) return -1; if (low) return 0; const st = along(1, true); return st.findIndex((x) => x >= 2 / 3 - 1e-6); };
    const poolD = (u: number, t: number) => Math.min(uLow ? pool(u) : 1, tLow ? pool(t) : 1);
    const waterSquare = () => {
      const withEnd = (b: number[], e: number) => (e < 1 - 1e-9 && e > 1e-9 ? [...b, e].sort((x, y) => x - y).filter((x, i, a) => i === 0 || x - a[i - 1]! > 1e-9) : b); // (the bank's end on the line to the centre is a vertex of the bend fan or ring beside it)
      const ub = rB ? breaks(uF) : withEnd(breaks(uF), endB), tb = rA ? breaks(tF) : withEnd(breaks(tF), endA);
      for (let i = 0; i + 1 < ub.length; i++) for (let j = 0; j + 1 < tb.length; j++) {
        const u0 = ub[i]!, u1 = ub[i + 1]!, t0 = tb[j]!, t1 = tb[j + 1]!, d = (u: number, t: number) => Math.min(depth(u, t), poolD(u, t));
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
      // From the cut-off line (D = TAPER_L, the mix and the profile of the river tile's last stretch) the sand bank flattens into the ground (the foot rising to the top, the slope shrinking) and ends in a soft taper with no cap.
      for (let i = 0; i < TAPER_N; i++) {
        const m0 = (TAPER_L * i) / TAPER_N, m1 = (TAPER_L * (i + 1)) / TAPER_N, e0 = 1 - Math.sqrt(1 - (i / TAPER_N) ** 2), e1 = 1 - Math.sqrt(1 - ((i + 1) / TAPER_N) ** 2); // (the collapse is a quarter ellipse: the tongue of sand ends in a round tip)
        const g0 = sandAt(TAPER_L - m0), g1 = sandAt(TAPER_L - m1), [zt0, w0, zl0, zb0] = profile(g0, 0.97 * e0), [zt1, w1, zl1, zb1] = profile(g1, 0.97 * e1), f0 = mixShade(g0), f1 = mixShade(g1);
        T.face([at(m0, 1, zt0), at(m1, 1, zt1), at(m1, 1 - w1, zl1), at(m0, 1 - w0, zl0)], SLOT.BANKMIX, UP, [f0, f1, f1, f0]);
        if (zl0 - zb0 > 1e-4 || zl1 - zb1 > 1e-4) T.face([at(m0, 1 - w0, zl0), at(m1, 1 - w1, zl1), at(m1, 1 - w1, zb1), at(m0, 1 - w0, zb0)], SLOT.BANKWET, toward, [f0, f1, f1, f0]);
      }
      continue;
    }
    const arcPts = (cu: number, ct: number, r: number, a0: number, a1: number) =>
      Array.from({ length: ARC_N + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / ARC_N; return [cu + r * Math.cos(a), ct + r * Math.sin(a)] as [number, number]; });
    const square = (z: number, slot: number) => T.face([pt(0, 0, z), pt(1, 0, z), pt(1, 1, z), pt(0, 1, z)], slot, UP);
    if (isRiver(s[k]!)) {
      if (!rA && !rB) {
        const arc = arcPts(0, 0, 1, 0, Math.PI / 2);
        for (let i = 0; i < ARC_N; i++) {
          T.tri(pt(1, 1, 0), pt(arc[i]![0], arc[i]![1], 0), pt(arc[i + 1]![0], arc[i + 1]![1], 0), SLOT.MEADOW, UP);
        }
        fan([0, 0], arc, inner(breaks(uF)), inner(breaks(tF)));
        const sandPond = gOf(k) >= 0 ? () => sandAt(TAPER_L + 2 * gOf(k)) : undefined; // (the outside of a bend: the bank is beside the river vertex all the way round)
        wall(arc, (i) => { const m = vec(-(arc[i]![0] + arc[i + 1]![0]) / 2, -(arc[i]![1] + arc[i + 1]![1]) / 2); return m; }, ([u, t], w) => [u * (1 - w), t * (1 - w)], undefined, -1, sandPond);
      } else {
        waterSquare();
        // A bank easing into the beach (#60): the corner's distance from the mouth gives D along its wall (x runs from the cell edge, 0, to the cell centre, 1), the wall is cut in BLEND_N pieces to carry the gradient.
        const dFn = sandBank(k, rA, rB), sandX = dFn ? (x: number) => sandAt(dFn(x)) : null;
        const stations = (end: number, banded: boolean) => (sandX ? Array.from({ length: BLEND_N + 1 }, (_, i) => (end * i) / BLEND_N) : along(end, banded));
        if (!rA) wall(stations(endA, tF).map((t): [number, number] => [1, t]), () => vec(-1, 0), ([u, t], w) => [u - w, t], undefined, cheekAt(tF, tLow), sandX ? ([, t]) => sandX(t) : undefined);
        if (!rB) wall(stations(endB, uF).map((u): [number, number] => [u, 1]), () => vec(0, -1), ([u, t], w) => [u, t - w], undefined, cheekAt(uF, uLow), sandX ? ([u]) => sandX(u) : undefined);
      }
    } else if (rA && rB && !rD) {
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
      // Beside a mouth (#60) the bank round the house eases into the beach too: D runs from the one river corner's wall end to the other's along the ring.
      const hN0 = bankD((k + 1) % 4, (k + 2) % 4), hM0 = bankD((k + 3) % 4, (k + 2) % 4), hN = hN0 ?? beyond(hM0), hM = hM0 ?? beyond(hN0), at1 = 1 - TAPER; // (an arm with no blend is one step farther from the mouth: the ring runs on to it with no step)
      const sandRing = hN && hM ? (q: [number, number]) => sandAt(hN(at1) + (hM(at1) - hN(at1)) * Math.max(0, bank.indexOf(q)) / (bank.length - 1)) : undefined;
      wall(bank, (i) => { const a = n(bank[i]!), b = n(bank[i + 1]!); return vec(a[0] + b[0], a[1] + b[1]); }, (q, w) => { const i = Math.max(0, bank.indexOf(q)), a = bank[Math.max(0, i - 1)]!, b = bank[Math.min(bank.length - 1, i + 1)]!, tl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = n(q); let nx = (b[1] - a[1]) / tl, ny = -(b[0] - a[0]) / tl; if (nx * d[0] + ny * d[1] < 0) { nx = -nx; ny = -ny; } return [q[0] + w * nx, q[1] + w * ny]; }, undefined, -1, sandRing);
    } else if (rA && rB) {
      const fl = filletOf(s[k]!), c = 1 - fl, arc = arcPts(c, c, fl, 0, Math.PI / 2);
      const p = (q: [number, number], z: number) => pt(q[0], q[1], z);
      // A bend beside a mouth (#60): the arc between the banks of the two river corners eases into the beach too, its D running between theirs.
      const dN0 = s[k] === 0 ? bankD((k + 1) % 4, (k + 2) % 4) : null, dM0 = s[k] === 0 ? bankD((k + 3) % 4, (k + 2) % 4) : null, dN = dN0 ?? beyond(dM0), dM = dM0 ?? beyond(dN0);
      const sandArc = dN && dM ? ([u, t]: [number, number]) => sandAt(dN(c) + (dM(c) - dN(c)) * (Math.atan2(t - c, u - c) / (Math.PI / 2))) : undefined;
      T.tri(pt(0, 0, 0), pt(1, 0, 0), p(arc[0]!, 0), SLOT.MEADOW, UP);
      for (let i = 0; i < ARC_N; i++) {
        T.tri(pt(0, 0, 0), p(arc[i]!, 0), p(arc[i + 1]!, 0), SLOT.MEADOW, UP);
      }
      const nbr = (e: number) => inner(breaks(fo(e) > 0)).filter((x) => x > c + 1e-9).map((x) => (1 - x) / fl).reverse(); // (the neighbouring arms' stations on the lines from the edge midpoints to the centre)
      fan([1, 1], arc, nbr((k + 1) % 4), nbr((k + 2) % 4));
      T.tri(pt(0, 0, 0), p(arc[ARC_N]!, 0), pt(0, 1, 0), SLOT.MEADOW, UP);
      wall(arc, (i) => vec((arc[i]![0] + arc[i + 1]![0]) / 2 - c, (arc[i]![1] + arc[i + 1]![1]) / 2 - c), ([u, t], w) => [c + (u - c) * (1 + w / fl), c + (t - c) * (1 + w / fl)], undefined, -1, sandArc);
    } else square(0, SLOT.MEADOW);
  }
  if (segs.length) sandStrip(T, first, segs);
}

/** The cut of the meadow into the sand strip: the cell's meadow triangles (from index `from`) are clipped along a grid of GRID_N lines per cell unit, so that every grid node inside carries its own sand mix (in the shade, see kit.ts `sandMix`) and nothing is a T-junction. */
const GRID_N = 12;
function sandStrip(T: Tris, from: number, segs: number[][]): void {
  const n = T.slot.length, keep: number[] = [], meadow: number[][] = [];
  for (let i = from; i < n; i++) { if (T.slot[i] === SLOT.MEADOW) meadow.push(T.pos.slice(i * 9, i * 9 + 9)); else keep.push(i); }
  if (!meadow.length) return;
  const compact = (a: number[], w: number) => { const out = a.slice(0, from * w); for (const i of keep) for (let j = 0; j < w; j++) out.push(a[i * w + j]!); return out; };
  T.pos = compact(T.pos, 9); T.shade = compact(T.shade, 3); T.nrm = compact(T.nrm, 9); T.fad = compact(T.fad, 12);
  T.slot = T.slot.slice(0, from).concat(keep.map((i) => T.slot[i]!));
  // Sand mix at a point: the strongest of the banks' (mix along the bank, strip of the coast's width beside it: solid, then fading); and the sink of the ground there: a smooth slope from the grass level, STRIP_W out, down to the bank's crest.
  const field = (x: number, y: number): [number, number] => {
    let f = 0, z = 0;
    for (const [ax, ay, bx, by, sa, sb, ka, kb] of segs as [number, number, number, number, number, number, number, number][]) {
      const dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1e-12))), d = Math.hypot(x - ax - t * dx, y - ay - t * dy) * QUAD;
      f = Math.max(f, (sa + (sb - sa) * t) * (1 - sstep(STRIP_W - STRIP_FADE, STRIP_W, d)));
      z = Math.min(z, SAND_Z * (ka + (kb - ka) * t) * (1 - sstep(0, STRIP_W, d)));
    }
    return [f, z];
  };
  /** Distance (cell units) of a polygon's nearest vertex to any bank segment, less its own size: near when the strip can reach it. */
  const near = (poly: number[][]): boolean => {
    const cx = poly.reduce((a, p) => a + p[0]!, 0) / poly.length, cy = poly.reduce((a, p) => a + p[1]!, 0) / poly.length, r = Math.max(...poly.map((p) => Math.hypot(p[0]! - cx, p[1]! - cy)));
    return (segs as number[][]).some(([ax, ay, bx, by]) => { const dx = bx! - ax!, dy = by! - ay!, t = Math.min(1, Math.max(0, ((cx - ax!) * dx + (cy - ay!) * dy) / (dx * dx + dy * dy || 1e-12))); return Math.hypot(cx - ax! - t * dx, cy - ay! - t * dy) - r < STRIP_W / QUAD; });
  };
  const clip = (poly: number[][], axis: 0 | 1, at: number, keepLess: boolean): number[][] => {
    const out: number[][] = [], inside = (p: number[]) => (keepLess ? p[axis]! <= at + 1e-12 : p[axis]! >= at - 1e-12);
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i]!, b = poly[(i + 1) % poly.length]!, ia = inside(a), ib = inside(b);
      if (ia) out.push(a);
      if (ia !== ib) { const f = (at - a[axis]!) / (b[axis]! - a[axis]!); out.push([a[0]! + (b[0]! - a[0]!) * f, a[1]! + (b[1]! - a[1]!) * f]); }
    }
    return out;
  };
  const emit = (poly: number[][], z0: number) => {
    const v = poly.map((p): V3 => [p[0]!, p[1]!, z0 + field(p[0]!, p[1]!)[1]]), sh = poly.map((p) => mixShade(field(p[0]!, p[1]!)[0]));
    for (let q = 1; q + 1 < v.length; q++) {
      const a = v[0]!, b = v[q]!, c = v[q + 1]!;
      if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) < 1e-10) continue;
      T.tri(a, b, c, SLOT.MEADOW, UP, [sh[0]!, sh[q]!, sh[q + 1]!]);
    }
  };
  /** Cut a polygon along the grid of `n` lines per cell unit, within the box of its own vertices. */
  const cut = (poly: number[][], n: number, each: (p: number[][]) => void) => {
    const xs = poly.map((p) => p[0]!), ys = poly.map((p) => p[1]!);
    for (let i = Math.floor(Math.min(...xs) * n + 1e-9); i < Math.ceil(Math.max(...xs) * n - 1e-9); i++) for (let j = Math.floor(Math.min(...ys) * n + 1e-9); j < Math.ceil(Math.max(...ys) * n - 1e-9); j++) {
      const c = clip(clip(clip(clip(poly, 0, i / n, false), 0, (i + 1) / n, true), 1, j / n, false), 1, (j + 1) / n, true);
      if (c.length >= 3) each(c);
    }
  };
  for (const m of meadow) {
    // (the cut is finer near a bank, where the ground sinks: the pieces away from it are flat and level, so the coarser cut beside the finer one leaves no crack)
    cut([[m[0]!, m[1]!], [m[3]!, m[4]!], [m[6]!, m[7]!]], GRID_N, (poly) => { if (near(poly)) cut(poly, GRID_N * 2, (p) => emit(p, m[2]!)); else emit(poly, m[2]!); });
  }
}
