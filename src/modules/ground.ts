import { DECK_H, STYLE_V2, WATER_Y } from '../config';
import { mid, P, SLOT, type Tris, type V3 } from './kit';
import type { States } from './select';

/** Ground corner states: 0 empty, 1 house, 2 road, 3 river, 4 bridge (road over river). */
export const isRoad = (s: number) => s === 2 || s === 4;
export const isRiver = (s: number) => s === 3 || s === 4;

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

const ARC_N = 6, FILLET = 0.4, WALL_BOT = WATER_Y - 0.03, SHADE_TOP = 1.15, SHADE_LOW = 0.6;
/** STYLE_V2 bank: a stone wall down to a ledge just above the water, then a darker wet wall to the bed. Ledge height and width (metres, width in half-edge units of the cell). */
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
    const A = P[k]!, Ma = mid(k), Mb = mid((k + 3) % 4);
    const du = [Ma[0] - A[0], Ma[1] - A[1]], dt = [Mb[0] - A[0], Mb[1] - A[1]];
    const pt = (u: number, t: number, z: number): V3 => [A[0] + u * du[0]! + t * dt[0]!, A[1] + u * du[1]! + t * dt[1]!, z];
    const rA = isRiver(s[(k + 1) % 4]!), rB = isRiver(s[(k + 3) % 4]!), rD = isRiver(s[(k + 2) % 4]!);
    /** Bank wall along a polyline of (u, t) points; `toward(i)` is the horizontal direction (cell vector) the wall faces, into the water. */
    const wall = (path: [number, number][], toward: (i: number) => V3, shift: (q: [number, number]) => [number, number]) => {
      for (let i = 0; i + 1 < path.length; i++) {
        const [u0, t0] = path[i]!, [u1, t1] = path[i + 1]!;
        if (!STYLE_V2) { T.face([pt(u0, t0, 0), pt(u1, t1, 0), pt(u1, t1, WALL_BOT), pt(u0, t0, WALL_BOT)], SLOT.STONE, toward(i), [SHADE_TOP, SHADE_TOP, SHADE_LOW, SHADE_LOW]); continue; }
        const [a0, b0] = shift([u0, t0]), [a1, b1] = shift([u1, t1]);
        T.face([pt(u0, t0, 0), pt(u1, t1, 0), pt(u1, t1, LEDGE_Z), pt(u0, t0, LEDGE_Z)], SLOT.STONE, toward(i), [1.2, 1.2, 1.0, 1.0]); // upper wall, lit coping at the top
        T.face([pt(u0, t0, LEDGE_Z), pt(u1, t1, LEDGE_Z), pt(a1, b1, LEDGE_Z), pt(a0, b0, LEDGE_Z)], SLOT.STONE, UP, [1.28, 1.28, 1.28, 1.28]); // the ledge
        T.face([pt(a0, b0, LEDGE_Z), pt(a1, b1, LEDGE_Z), pt(a1, b1, WALL_BOT), pt(a0, b0, WALL_BOT)], SLOT.STONE, toward(i), [0.82, 0.82, 0.5, 0.5]); // wet wall into the water
      }
    };
    /** Water surface with a depth value per vertex in the shade channel (1 mid-stream, 0 at a bank): the shader tints deep and shallow. */
    const depth = (u: number, t: number) => 1 - Math.max(rA ? 0 : Math.min(1, Math.max(0, (u - 0.55) / 0.45)), rB ? 0 : Math.min(1, Math.max(0, (t - 0.55) / 0.45)));
    const waterSquare = () => {
      if (!STYLE_V2) return T.face([pt(0, 0, WATER_Y), pt(1, 0, WATER_Y), pt(1, 1, WATER_Y), pt(0, 1, WATER_Y)], SLOT.WATER, UP);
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
      } else {
        waterSquare();
        const end = rD ? 1 - FILLET : 1;
        if (!rA) wall([[1, 0], [1, end]], () => vec(-1, 0), ([u, t]) => [u - LEDGE_W, t]);
        if (!rB) wall([[0, 1], [end, 1]], () => vec(0, -1), ([u, t]) => [u, t - LEDGE_W]);
      }
    } else if (rA && rB) {
      const c = 1 - FILLET, arc = arcPts(c, c, FILLET, 0, Math.PI / 2);
      const p = (q: [number, number], z: number) => pt(q[0], q[1], z);
      T.tri(pt(0, 0, 0), pt(1, 0, 0), p(arc[0]!, 0), SLOT.MEADOW, UP);
      for (let i = 0; i < ARC_N; i++) {
        T.tri(pt(0, 0, 0), p(arc[i]!, 0), p(arc[i + 1]!, 0), SLOT.MEADOW, UP);
        T.tri(pt(1, 1, WATER_Y), p(arc[i]!, WATER_Y), p(arc[i + 1]!, WATER_Y), SLOT.WATER, UP, [1, 0, 0]);
      }
      T.tri(pt(0, 0, 0), p(arc[ARC_N]!, 0), pt(0, 1, 0), SLOT.MEADOW, UP);
      wall(arc, (i) => vec((arc[i]![0] + arc[i + 1]![0]) / 2 - c, (arc[i]![1] + arc[i + 1]![1]) / 2 - c), ([u, t]) => [c + (u - c) * (1 + LEDGE_W / FILLET), c + (t - c) * (1 + LEDGE_W / FILLET)]);
    } else square(0, SLOT.MEADOW);
  }
}
