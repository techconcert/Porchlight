import { DECK_H, FALL_BAND, FLOOR_HEIGHT, QUAD, WATER_Y } from '../config';
import { Kit, mid, P, SLOT, type Tris, type V3 } from './kit';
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
const LEDGE_Z = -0.04, LEDGE_W = 0.05, WATER_N = 6;
/** A fall edge: segments through the band (one quadrant holds half of it), how far down the stream the plunge pool's foam reaches (quadrant units), and the depth value of its foam. */
const BAND_N = 6, PLUNGE_L = 0.8, FOAM_D = 0.03, CHEEK_ROWS = 5;
const UP: V3 = [0, 0, 1];
/** Where a river wall ends at a mouth: its length (half-edge units), how far it curves out under the beach, and its segments. */
const TAPER_L = 0.55, TAPER_OUT = 0, TAPER_N = 8;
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
export function waterLayer(T: Tris, s: States, fall = 0): void {
  if (!s.some(isRiver)) return;
  const mouth = [0, 1, 2, 3].some((k) => mouthCorner(s, k));
  for (let k = 0; k < 4; k++) {
    if (isSea(s[k]!) || (mouth && !isRiver(s[k]!))) continue; // (open sea, and the whole of a mouth cell: the sea and shore planes draw it, the channel (render/mouth.ts) is water from the cell's edge on)
    const A = P[k]!, Ma = mid(k), Mb = mid((k + 3) % 4);
    const du = [Ma[0] - A[0], Ma[1] - A[1]], dt = [Mb[0] - A[0], Mb[1] - A[1]];
    const pt = (u: number, t: number, z: number): V3 => [A[0] + u * du[0]! + t * dt[0]!, A[1] + u * du[1]! + t * dt[1]!, z];
    // A river corner treats the sea as open water in every direction (a river mouth, v3 #38): no bank wall toward it; the water fades to the shallow tint as it leaves the river.
    const open = (n: number) => isRiver(n) || (isRiver(s[k]!) && isSea(n));
    const rA = open(s[(k + 1) % 4]!), rB = open(s[(k + 3) % 4]!), rD = open(s[(k + 2) % 4]!);
    const seaA = isRiver(s[k]!) && isSea(s[(k + 1) % 4]!), seaB = isRiver(s[k]!) && isSea(s[(k + 3) % 4]!);
    /** Bank wall along a polyline of (u, t) points; `toward(i)` is the horizontal direction (cell vector) the wall faces, into the water. */
    const wall = (path: [number, number][], toward: (i: number) => V3, shift: (q: [number, number]) => [number, number], slot: (i: number) => number = () => SLOT.STONE, cheek = -1) => {
      for (let i = 0; i + 1 < path.length; i++) {
        const [u0, t0] = path[i]!, [u1, t1] = path[i + 1]!;
        const [a0, b0] = shift([u0, t0]), [a1, b1] = shift([u1, t1]);
        T.face([pt(u0, t0, 0), pt(u1, t1, 0), pt(u1, t1, LEDGE_Z), pt(u0, t0, LEDGE_Z)], slot(i), toward(i), [1.2, 1.2, 1.0, 1.0]); // upper wall, lit coping at the top
        T.face([pt(u0, t0, LEDGE_Z), pt(u1, t1, LEDGE_Z), pt(a1, b1, LEDGE_Z), pt(a0, b0, LEDGE_Z)], slot(i), UP, [1.28, 1.28, 1.28, 1.28]); // the ledge
        if (cheek < 0 || i < cheek) T.face([pt(a0, b0, LEDGE_Z), pt(a1, b1, LEDGE_Z), pt(a1, b1, WALL_BOT), pt(a0, b0, WALL_BOT)], slot(i), toward(i), [0.82, 0.82, 0.5, 0.5]); // wet wall into the water
      }
      if (cheek >= 0) {
        // The stone cheek of a waterfall (v4 #57): below the drop the bank wall stands tall between the low water and the bank, so its wet face is laid in stacked stone (modules/stone.ts). It is authored in
        // CHEEK_ROWS courses between the foot and the ledge; the renderer stretches it to the real height (render/falls.ts), so the courses end up about a hand high where the wall is tallest.
        const xy = (q: [number, number]) => { const [a, b] = shift(q), p = pt(a, b, 0); return [p[0] * QUAD, p[1] * QUAD] as const; };
        const [x0, y0] = xy(path[cheek]!), [x1, y1] = xy(path[path.length - 1]!), len = Math.hypot(x1 - x0, y1 - y0), tw = toward(cheek), tl = Math.hypot(tw[0], tw[1]) || 1;
        const n: V3 = [tw[0] / tl, tw[1] / tl, 0], u: V3 = [(x1 - x0) / len, (y1 - y0) / len, 0];
        stoneWall(new Kit(T), { at: (s2, z, o) => [x0 + u[0] * s2 + n[0] * o, y0 + u[1] * s2 + n[1] * o, z * FLOOR_HEIGHT], n, u, s0: 0, s1: len, z0: WALL_BOT, z1: LEDGE_Z, seed: 4001 + k * 17 + (n[0] > 0.5 ? 1 : 0), row: (LEDGE_Z - WALL_BOT) / CHEEK_ROWS, proud: 0.012 });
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
      return banded ? [...b.filter((x) => x < 1 - FALL_BAND - 0.02), ...Array.from({ length: BAND_N + 1 }, (_, i) => 1 - FALL_BAND + (FALL_BAND * i) / BAND_N)] : b;
    };
    /** Stations along a wall that runs to `end` (finer through the band of a fall edge, so the wall follows the drop). */
    const along = (end: number, banded: boolean) => (banded ? breaks(true).filter((x) => x < end) : [0]).concat([end]);
    // The plunge pool: below the band the water is foam (a depth value near the bank's), clearing over PLUNGE_L.
    const pool = (x: number) => (x > 1 - FALL_BAND + 1e-6 ? FOAM_D + (0.5 - FOAM_D) * sstep(0, 1, (x - 1 + FALL_BAND) / (0.6 * FALL_BAND)) : FOAM_D + (1 - FOAM_D) * sstep(0, 1, (1 - FALL_BAND - x) / PLUNGE_L));
    /** Where the stone cheek of a fall wall starts along its stations: from the start on the downstream side (the tall wall), and on the upstream side from just above the band, so the two banks of the drop match. */
    const cheekAt = (on: boolean, low: boolean) => { if (!on) return -1; if (low) return 0; const st = along(1, true); return st.findIndex((x) => x >= 2 / 3 - 1e-6); };
    const poolD = (u: number, t: number) => Math.min(uLow ? pool(u) : 1, tLow ? pool(t) : 1);
    const waterSquare = () => {
      const ub = breaks(uF), tb = breaks(tF);
      for (let i = 0; i + 1 < ub.length; i++) for (let j = 0; j + 1 < tb.length; j++) {
        const u0 = ub[i]!, u1 = ub[i + 1]!, t0 = tb[j]!, t1 = tb[j + 1]!, d = (u: number, t: number) => Math.min(depth(u, t), poolD(u, t));
        T.face([pt(u0, t0, WATER_Y), pt(u1, t0, WATER_Y), pt(u1, t1, WATER_Y), pt(u0, t1, WATER_Y)], SLOT.WATER, UP, [d(u0, t0), d(u1, t0), d(u1, t1), d(u0, t1)]);
      }
    };
    const vec = (u: number, t: number): V3 => [u * du[0]! + t * dt[0]!, u * du[1]! + t * dt[1]!, 0];
    if (mouthCorner(s, k)) {
      // The river's stone wall ends where the river tile meets the mouth cell (the cell's edge to the land neighbour, at the water's edge): it runs on a short way, curving away under the beach, its foot rising to the top, so it ends in a soft taper with no cap.
      // The channel's edge (render/mouth.ts) is the waterline on that same line. m runs toward the sea, n across toward the land neighbour (the bank is at n = 1).
      const sa = isSea(s[(k + 1) % 4]!), at = (m: number, n: number, z: number) => (sa ? pt(m, n, z) : pt(n, m, z));
      for (let i = 0; i < TAPER_N; i++) {
        const m0 = (TAPER_L * i) / TAPER_N, m1 = (TAPER_L * (i + 1)) / TAPER_N, e0 = sstep(0, 1, i / TAPER_N), e1 = sstep(0, 1, (i + 1) / TAPER_N);
        T.face([at(m0, 1 + TAPER_OUT * e0 * e0, 0), at(m1, 1 + TAPER_OUT * e1 * e1, 0), at(m1, 1 + TAPER_OUT * e1 * e1, WALL_BOT * (1 - 0.97 * e1)), at(m0, 1 + TAPER_OUT * e0 * e0, WALL_BOT * (1 - 0.97 * e0))], SLOT.STONE, sa ? vec(0, -1) : vec(-1, 0), [1.2, 1.2, 0.9 + 0.3 * e1, 0.9 + 0.3 * e0]);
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
          T.tri(pt(0, 0, WATER_Y), pt(arc[i]![0], arc[i]![1], WATER_Y), pt(arc[i + 1]![0], arc[i + 1]![1], WATER_Y), SLOT.WATER, UP, [1, 0, 0]);
          T.tri(pt(1, 1, 0), pt(arc[i]![0], arc[i]![1], 0), pt(arc[i + 1]![0], arc[i + 1]![1], 0), SLOT.MEADOW, UP);
        }
        wall(arc, (i) => { const m = vec(-(arc[i]![0] + arc[i + 1]![0]) / 2, -(arc[i]![1] + arc[i + 1]![1]) / 2); return m; }, ([u, t]) => [u * (1 - LEDGE_W), t * (1 - LEDGE_W)]);
      } else {
        waterSquare();
        if (!rA) wall(along(endA, tF).map((t): [number, number] => [1, t]), () => vec(-1, 0), ([u, t]) => [u - LEDGE_W, t], undefined, cheekAt(tF, tLow));
        if (!rB) wall(along(endB, uF).map((u): [number, number] => [u, 1]), () => vec(0, -1), ([u, t]) => [u, t - LEDGE_W], undefined, cheekAt(uF, uLow));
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
      wall(bank, (i) => { const a = n(bank[i]!), b = n(bank[i + 1]!); return vec(a[0] + b[0], a[1] + b[1]); }, (q) => { const d = n(q); return [q[0] + LEDGE_W * d[0], q[1] + LEDGE_W * d[1]]; });
    } else if (rA && rB) {
      const fl = filletOf(s[k]!), c = 1 - fl, arc = arcPts(c, c, fl, 0, Math.PI / 2);
      const p = (q: [number, number], z: number) => pt(q[0], q[1], z);
      T.tri(pt(0, 0, 0), pt(1, 0, 0), p(arc[0]!, 0), SLOT.MEADOW, UP);
      for (let i = 0; i < ARC_N; i++) {
        T.tri(pt(0, 0, 0), p(arc[i]!, 0), p(arc[i + 1]!, 0), SLOT.MEADOW, UP);
        T.tri(pt(1, 1, WATER_Y), p(arc[i]!, WATER_Y), p(arc[i + 1]!, WATER_Y), SLOT.WATER, UP, [1, 0, 0]);
      }
      T.tri(pt(0, 0, 0), p(arc[ARC_N]!, 0), pt(0, 1, 0), SLOT.MEADOW, UP);
      wall(arc, (i) => vec((arc[i]![0] + arc[i + 1]![0]) / 2 - c, (arc[i]![1] + arc[i + 1]![1]) / 2 - c), ([u, t]) => [c + (u - c) * (1 + LEDGE_W / fl), c + (t - c) * (1 + LEDGE_W / fl)]);
    } else square(0, SLOT.MEADOW);
  }
}
