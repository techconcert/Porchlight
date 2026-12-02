import { DECK_H, WATER_Y } from '../config';
import { mid, P, SLOT, type Tris, type V3 } from './kit';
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
export const MOUTH_D = 0.2;
/** How far the banks of a river mouth curve in toward the channel by the edge midpoint (fraction of the half edge): the water is narrower there than the river, so the shore's sand strip rounds the corners of the land beside it. */
export const MOUTH_TAPER = 0.3;
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const TAPER = 0.45, SWELL = 0.22, ROUND = 0.34;
/** Bank: a stone wall down to a ledge just above the water, then a darker wet wall to the bed. Ledge height and width (metres, width in half-edge units of the cell). */
const LEDGE_Z = -0.04, LEDGE_W = 0.05, WATER_N = 6;
const UP: V3 = [0, 0, 1];

/**
 * Water in a ground cell, per corner quadrant (a quadrant is half an edge square; u runs toward the next corner, t toward the previous):
 *  - a river corner with no river neighbour is a quarter disc of radius half an edge (round pond or river end);
 *  - otherwise it fills its quadrant, with a stone bank wall along every arm that faces land;
 *  - a land corner whose two neighbours are river has its corner at the cell centre rounded by a fillet arc (water takes the rest).
 * Everything else in a cell that holds water is meadow top at ground level (the scene's plinth is cut out under these cells).
 * Banks are walls from ground down to below the water surface; the water surface itself is a flat sheet at WATER_Y.
 */
export function waterLayer(T: Tris, s: States): void {
  if (!s.some(isRiver)) return;
  for (let k = 0; k < 4; k++) {
    if (isSea(s[k]!)) continue; // (open sea: the sea and shore planes draw it; the river water ends at the edge midpoint and the sea's mouth channel (render/sea.ts) takes over)
    const A = P[k]!, Ma = mid(k), Mb = mid((k + 3) % 4);
    const du = [Ma[0] - A[0], Ma[1] - A[1]], dt = [Mb[0] - A[0], Mb[1] - A[1]];
    const pt = (u: number, t: number, z: number): V3 => [A[0] + u * du[0]! + t * dt[0]!, A[1] + u * du[1]! + t * dt[1]!, z];
    // A river corner treats the sea as open water in every direction (a river mouth, v3 #38): no bank wall toward it; the water fades to the shallow tint as it leaves the river.
    const open = (n: number) => isRiver(n) || (isRiver(s[k]!) && isSea(n));
    const rA = open(s[(k + 1) % 4]!), rB = open(s[(k + 3) % 4]!), rD = open(s[(k + 2) % 4]!);
    const seaA = isRiver(s[k]!) && isSea(s[(k + 1) % 4]!), seaB = isRiver(s[k]!) && isSea(s[(k + 3) % 4]!);
    /** Bank wall along a polyline of (u, t) points; `toward(i)` is the horizontal direction (cell vector) the wall faces, into the water. */
    const wall = (path: [number, number][], toward: (i: number) => V3, shift: (q: [number, number]) => [number, number], slot: (i: number) => number = () => SLOT.STONE) => {
      for (let i = 0; i + 1 < path.length; i++) {
        const [u0, t0] = path[i]!, [u1, t1] = path[i + 1]!;
        const [a0, b0] = shift([u0, t0]), [a1, b1] = shift([u1, t1]);
        T.face([pt(u0, t0, 0), pt(u1, t1, 0), pt(u1, t1, LEDGE_Z), pt(u0, t0, LEDGE_Z)], slot(i), toward(i), [1.2, 1.2, 1.0, 1.0]); // upper wall, lit coping at the top
        T.face([pt(u0, t0, LEDGE_Z), pt(u1, t1, LEDGE_Z), pt(a1, b1, LEDGE_Z), pt(a0, b0, LEDGE_Z)], slot(i), UP, [1.28, 1.28, 1.28, 1.28]); // the ledge
        T.face([pt(a0, b0, LEDGE_Z), pt(a1, b1, LEDGE_Z), pt(a1, b1, WALL_BOT), pt(a0, b0, WALL_BOT)], slot(i), toward(i), [0.82, 0.82, 0.5, 0.5]); // wet wall into the water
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
    const waterSquare = () => {
      for (let i = 0; i < WATER_N; i++) for (let j = 0; j < WATER_N; j++) {
        const u0 = i / WATER_N, u1 = (i + 1) / WATER_N, t0 = j / WATER_N, t1 = (j + 1) / WATER_N;
        T.face([pt(u0, t0, WATER_Y), pt(u1, t0, WATER_Y), pt(u1, t1, WATER_Y), pt(u0, t1, WATER_Y)], SLOT.WATER, UP, [depth(u0, t0), depth(u1, t0), depth(u1, t1), depth(u0, t1)]);
      }
    };
    const vec = (u: number, t: number): V3 => [u * du[0]! + t * dt[0]!, u * du[1]! + t * dt[1]!, 0];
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
      } else if ((seaA && !rB) || (seaB && !rA)) {
        // River mouth: the lateral bank (a land neighbour on one side, the open sea ahead) curves in to a narrower channel by the edge midpoint, so the banks round into the beach beyond (the shore plane keeps its sand strip round the corner of the
        // land's dual cell); the ground between the curved bank and the cell's own boundary is meadow. m runs toward the sea, n across, both 0 to 1.
        const sa = seaA, bank = (m: number) => 1 - MOUTH_TAPER * sstep(0.3, 1, m), at = (m: number, n: number, z: number) => (sa ? pt(m, n, z) : pt(n, m, z));
        const quadMN = (p: [number, number][], z: number, slot: number, sh: number[]) => {
          const ord = (sa ? [0, 1, 2, 3] : [3, 2, 1, 0]).filter((i, j, a) => Math.hypot(p[i]![0] - p[a[(j + 3) % 4]!]![0], p[i]![1] - p[a[(j + 3) % 4]!]![1]) > 1e-9); // (a strip with no width at one end is a triangle)
          if (ord.length === 3) T.tri(at(p[ord[0]!]![0], p[ord[0]!]![1], z), at(p[ord[1]!]![0], p[ord[1]!]![1], z), at(p[ord[2]!]![0], p[ord[2]!]![1], z), slot, UP, ord.map((i) => sh[i]!));
          else if (ord.length === 4) T.face(ord.map((i) => at(p[i]![0], p[i]![1], z)), slot, UP, ord.map((i) => sh[i]!));
        };
        const endLat = sa ? endB : endA, shade = (m: number, nf: number) => flat(1 - ramp(nf) * fade(m, endLat), toSea(m));
        for (let i = 0; i < WATER_N; i++) for (let j = 0; j < WATER_N; j++) {
          const m0 = i / WATER_N, m1 = (i + 1) / WATER_N, f0 = j / WATER_N, f1 = (j + 1) / WATER_N;
          quadMN([[m0, bank(m0) * f0], [m1, bank(m1) * f0], [m1, bank(m1) * f1], [m0, bank(m0) * f1]], WATER_Y, SLOT.WATER, [shade(m0, f0), shade(m1, f0), shade(m1, f1), shade(m0, f1)]);
        }
        // Between the curved bank and the cell's own edge: a rim of sand along the bank (widening with the taper, like the shore's sand strip beyond the cell), then meadow.
        const NM = 12, ms = Array.from({ length: NM + 1 }, (_, i) => i / NM), rim = (m: number) => bank(m) + (1 - bank(m)) * sstep(0.3, 0.8, m); // (the rim widens to the whole strip by 80 percent of the way to the edge midpoint, so no tapering sliver of meadow reaches the shore plane's own sand strip)
        for (let i = 0; i < NM; i++) {
          const a = ms[i]!, b = ms[i + 1]!;
          if (rim(a) - bank(a) > 1e-6 || rim(b) - bank(b) > 1e-6) quadMN([[a, bank(a)], [b, bank(b)], [b, rim(b)], [a, rim(a)]], 0, SLOT.SAND, [1, 1, 1, 1]);
          if (1 - rim(a) > 1e-6 || 1 - rim(b) > 1e-6) quadMN([[a, rim(a)], [b, rim(b)], [b, 1], [a, 1]], 0, SLOT.MEADOW, [1, 1, 1, 1]); // (where the bank has not curved in yet the strips have no width)
        }
        quadMN([[1, bank(1)], [1.25, bank(1)], [1.25, 1], [1, 1]], 0, SLOT.SAND, [1, 1, 1, 1]); // (the rim runs a little past the edge midpoint over the shore plane's own sand, so the two overlap and no corner of meadow or open water is left between them)
        const path = ms.map((m) => (sa ? [m, bank(m)] : [bank(m), m]) as [number, number]);
        const slope = (i: number) => (bank(ms[i + 1]!) - bank(ms[i]!)) / (1 / NM);
        // Stone wall over the first 7 of 12 steps; from there the bank is one smooth sand slope (no coping, no ledge) that runs flush out of the wall's end into the rim and the beach.
        const NW = 7, shiftW = (q: [number, number]): [number, number] => (sa ? [q[0], q[1] - LEDGE_W] : [q[0] - LEDGE_W, q[1]]);
        wall(path.slice(0, NW + 1), (i) => (sa ? vec(slope(i), -1) : vec(-1, slope(i))), shiftW);
        for (let i = NW; i < NM; i++) {
          const [u0, t0] = path[i]!, [u1, t1] = path[i + 1]!, f0 = 1 - sstep(0.6, 1, ms[i]!), f1 = 1 - sstep(0.6, 1, ms[i + 1]!), [a0, b0] = sa ? [u0, t0 - LEDGE_W * f0] : [u0 - LEDGE_W * f0, t0], [a1, b1] = sa ? [u1, t1 - LEDGE_W * f1] : [u1 - LEDGE_W * f1, t1]; // (the slope narrows to nothing at the edge midpoint, where the channel's own edge takes over)
          T.face([pt(u0, t0, 0), pt(u1, t1, 0), pt(a1, b1, WALL_BOT), pt(a0, b0, WALL_BOT)], SLOT.SAND, sa ? vec(slope(i), -1) : vec(-1, slope(i)), [1, 1, 0.8, 0.8]);
        }
      } else {
        waterSquare();
        if (!rA) wall([[1, 0], [1, endA]], () => vec(-1, 0), ([u, t]) => [u - LEDGE_W, t]);
        if (!rB) wall([[0, 1], [endB, 1]], () => vec(0, -1), ([u, t]) => [u, t - LEDGE_W]);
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
