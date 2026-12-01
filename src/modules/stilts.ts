import { FLOOR_HEIGHT, QUAD } from '../config';
import { Kit, P, SLOT, Tris, cross, mid, norm, sub, type NV, type Template, type V3 } from './kit';
import { ROUND_R, roundCorner, roundQuadrant } from './round';
import type { States } from './select';

/**
 * Stilts (issue #30): a gap cell is a level whose floor was demolished with floors still standing above it. The empty level gets a dark timber frame, authored per cell:
 *  - a post on every open corner (bit k of `open`): a quarter of a rounded-square post on the vertex (the quads around a vertex complete it), from the ground or the floor below up
 *    to the floor above; at ground level it stands on a stone foot;
 *  - where the floor above rests on the corner (bit k of `above`): the closed underside of that floor (a soffit, one quadrant per corner), a coping band round its outline (under
 *    the walls that stand on it), and a beam along each grid edge that joins two supported corners, or a supported corner and a solid neighbour (the bridge case: the beam runs from the
 *    post to the neighbour's wall) with a diagonal knee brace at each end (down to the post, or the wall).
 * `edges` bit i: this cell draws the beam on its edge i (corner i to i+1); the other quad that shares the edge does not, so the beam is drawn once.
 * `up` is the state pattern of the cell above, so the soffit follows the same rounded outline as its walls.
 */
export interface StiltOpts { ground: boolean; lod: boolean; mid: boolean; edges: number }

const FH = FLOOR_HEIGHT, POST_R = 0.07, FOOT_R = 0.12, FOOT_H = 0.07, BEAM_W = 0.1, BEAM_H = 0.13, BRACE_W = 0.065, BRACE_L = 0.42, RIM_H = 0.16, RIM_D = 0.045, SOFFIT_Z = FH - 0.004;
const DARK = SLOT.DARK;

/** Quarter of an upright rounded-square post on corner k (a superellipse of exponent 4, `n` segments, smooth normals), tapering a little to the top. */
function quarterPost(K: Kit, k: number, z0: number, z1: number, r0: number, r1: number, slot: number, n: number): void {
  const ox = P[k]![0] * QUAD, oy = P[k]![1] * QUAD, sx = P[k]![0] > 0.5 ? -1 : 1, sy = P[k]![1] > 0.5 ? -1 : 1;
  const u = (i: number): [number, number] => { const th = (Math.PI / 2) * (i / n), c = Math.cos(th), s = Math.sin(th); return [c ** 0.5, s ** 0.5]; }; // |x|^4 + |y|^4 = 1
  const at = (i: number, r: number, z: number): V3 => { const [a, b] = u(i); return [ox + sx * r * a, oy + sy * r * b, z]; };
  const nrm = (i: number): NV => { const [a, b] = u(i); return norm([sx * a ** 3, sy * b ** 3, 0]) as NV; };
  for (let i = 0; i < n; i++) {
    const a = nrm(i), b = nrm(i + 1);
    K.quad(at(i, r0, z0), at(i + 1, r0, z0), at(i + 1, r1, z1), at(i, r1, z1), slot, [a[0] + b[0], a[1] + b[1], 0], [0.75, 0.75, 1, 1], [a, b, b, a]);
  }
}

/** Bar from A to B with a chamfered rectangular section (w across horizontally, h across vertically): beams and braces. Ends are left open (they butt into posts, beams and walls). */
function bar(K: Kit, A: V3, B: V3, w: number, h: number, slot: number, shade = 1): void {
  const d = norm(sub(B, A));
  let sd = cross(d, [0, 0, 1]);
  sd = Math.hypot(...sd) < 1e-3 ? [1, 0, 0] : norm(sd);
  const up = norm(cross(sd, d)), c = Math.min(w, h) * 0.3, hw = w / 2, hh = h / 2;
  const ring: [number, number][] = [[hw - c, hh], [-hw + c, hh], [-hw, hh - c], [-hw, -hh + c], [-hw + c, -hh], [hw - c, -hh], [hw, -hh + c], [hw, hh - c]];
  const p = (r: [number, number], e: V3): V3 => [e[0] + sd[0] * r[0] + up[0] * r[1], e[1] + sd[1] * r[0] + up[1] * r[1], e[2] + sd[2] * r[0] + up[2] * r[1]];
  for (let i = 0; i < 8; i++) {
    const a = ring[i]!, b = ring[(i + 1) % 8]!, m: [number, number] = [a[0] + b[0], a[1] + b[1]];
    const dir: V3 = [sd[0] * m[0] + up[0] * m[1], sd[1] * m[0] + up[1] * m[1], sd[2] * m[0] + up[2] * m[1]], sh = m[1] < 0 ? shade * 0.7 : shade;
    K.quad(p(a, A), p(b, A), p(b, B), p(a, B), slot, dir, [sh, sh, sh, sh]);
  }
}

export function stiltTemplate(open: number, above: number, up: States, o: StiltOpts): Template {
  const T = new Tris(), K = new Kit(T);
  K.mid = o.mid;
  const n = o.lod ? 1 : o.mid ? 2 : 4, bit = (m: number, k: number) => ((m >> k) & 1) === 1;
  for (let k = 0; k < 4; k++) {
    if (!bit(open, k)) continue;
    if (o.ground) { quarterPost(K, k, 0, FOOT_H, FOOT_R, FOOT_R * 0.92, SLOT.STONE, n); quarterPost(K, k, FOOT_H, FH, POST_R, POST_R * 0.9, DARK, n); } else quarterPost(K, k, 0, FH, POST_R, POST_R * 0.9, DARK, n);
  }
  // Soffit: the underside of the floor above, one quadrant per supported corner (corner, edge midpoint, cell centre, edge midpoint).
  for (let k = 0; k < 4; k++) {
    if (!bit(above, k)) continue;
    const pt = (p: readonly [number, number]): V3 => [p[0] * QUAD, p[1] * QUAD, SOFFIT_Z];
    K.quad(pt(P[k]!), pt(mid(k)), pt([0.5, 0.5]), pt(mid((k + 3) % 4)), DARK, [0, 0, -1], [0.62, 0.62, 0.62, 0.62]);
  }
  if (!o.lod) {
    // Coping band under each wall of the floor above that stands on a supported corner (arms run from the cell centre to the edge midpoints), proud of the wall towards the empty side.
    for (let i = 0; i < 4; i++) {
      const a = up[i]!, b = up[(i + 1) % 4]!;
      if (!((a === 2 && b < 2) || (b === 2 && a < 2))) continue;
      const owner = a === 2 ? i : (i + 1) % 4, other = owner === i ? (i + 1) % 4 : i;
      if (!bit(above, owner)) continue;
      const m = mid(i), z = FH - RIM_H / 2, out = norm([P[other]![0] - P[owner]![0], P[other]![1] - P[owner]![1], 0]);
      // The beam runs RIM_D past the cell centre so two bands that turn a corner overlap and close the notch on the outside.
      const a0 = norm([0.5 - m[0], 0.5 - m[1], 0]);
      K.beam([0.5 * QUAD + a0[0] * RIM_D * 1.5, 0.5 * QUAD + a0[1] * RIM_D * 1.5, z], [m[0] * QUAD, m[1] * QUAD, z], out, RIM_H, RIM_D, SLOT.TIMBER, 1, 0.035);
    }
    // Beams on the grid edges the cell owns, with a knee brace at each end.
    for (let i = 0; i < 4; i++) {
      if (!bit(o.edges, i)) continue;
      const j = (i + 1) % 4, pi: V3 = [P[i]![0] * QUAD, P[i]![1] * QUAD, 0], pj: V3 = [P[j]![0] * QUAD, P[j]![1] * QUAD, 0];
      const mp: V3 = [(pi[0] + pj[0]) / 2, (pi[1] + pj[1]) / 2, 0];
      // The far end is the other post, or (only one corner open) the neighbour's wall at the edge midpoint.
      const bothOpen = bit(open, i) && bit(open, j), from = bit(open, i) ? pi : pj, to = bothOpen ? (from === pi ? pj : pi) : mp, wallEnd = !bothOpen;
      const L = Math.hypot(to[0] - from[0], to[1] - from[1]), d: V3 = [(to[0] - from[0]) / L, (to[1] - from[1]) / L, 0];
      const zb = FH - BEAM_H / 2, at = (t: number, z: number): V3 => [from[0] + d[0] * t, from[1] + d[1] * t, z];
      bar(K, at(bothOpen ? POST_R : POST_R, zb), at(wallEnd ? L : L - POST_R, zb), BEAM_W, BEAM_H, DARK, 1);
      const bl = Math.min(BRACE_L, L / 2.5), top = FH - BEAM_H;
      bar(K, at(POST_R * 0.7, top - bl), at(bl + POST_R * 0.7, top + BEAM_H * 0.3), BRACE_W, BRACE_W, DARK, 0.95); // post end: from the post up to the beam
      bar(K, at(L - (wallEnd ? 0 : POST_R * 0.7), top - bl), at(L - bl - (wallEnd ? 0 : POST_R * 0.7), top + BEAM_H * 0.3), BRACE_W, BRACE_W, DARK, 0.95); // far end: from the post or the wall up to the beam
    }
  }
  const rq = roundQuadrant(up);
  if (rq >= 0) roundCorner(T, rq, ROUND_R, o.lod ? 1e9 : o.mid ? 0.4 : 0.2);
  return T.done();
}
