import { FLOOR_HEIGHT, QUAD } from '../config';
import { Kit, P, SLOT, Tris, cross, mid, norm, sub, type NV, type Template, type V3 } from './kit';
import { ROUND_R, roundCorner, roundQuadrant } from './round';
import type { States } from './select';

/**
 * Stilts (issue #30): a gap cell is a level whose floor was demolished with floors still standing above it. The raised footprint is held up by a dark timber frame on its
 * outline, authored per cell (the outline of the floor above runs along the wall arms through the cell centre):
 *  - a post at the centre of every cell the outline passes through (so every corner of the footprint has one, and straight runs one per cell), from the ground or the floor below up
 *    to the girder; at ground level it stands on a stone foot. No post where the cell has a wall of its own at this level (a neighbour's wall holds the floor there);
 *  - where the floor above rests on the corner (bit k of `above`, this is the topmost gap cell): the closed underside of that floor (a soffit, one quadrant per corner), a coping
 *    band round its outline, a continuous girder under the band (one bar per arm, centre to edge midpoint, so the neighbouring cell's bar carries on), and a knee brace from the
 *    post (or, with no post, from the neighbour's wall at the centre) up to the girder on every arm.
 * `up` is the state pattern of the floor above with open corners counted as floor (the outline of what the gap carries), so the frame follows the same rounded outline as its
 * walls (the corner rounding maps posts and beams too); `low` the state pattern at this level.
 */
export interface StiltOpts { ground: boolean; lod: boolean; mid: boolean }

const FH = FLOOR_HEIGHT, POST_R = 0.075, FOOT_R = 0.105, FOOT_H = 0.07, GIRDER_W = 0.1, GIRDER_H = 0.12, BRACE_W = 0.06, BRACE_L = 0.42, RIM_H = 0.16, RIM_D = 0.045, SOFFIT_Z = FH - 0.004;
const DARK = SLOT.DARK, ZG0 = FH - RIM_H - GIRDER_H, ZGC = ZG0 + GIRDER_H / 2;

/** Upright rounded-square post at (cx, cy) (a superellipse of exponent 4, `n` segments per quarter, smooth normals), tapering a little to the top. */
function post(K: Kit, cx: number, cy: number, z0: number, z1: number, r0: number, r1: number, slot: number, n: number): void {
  const u = (i: number): [number, number] => { const th = (Math.PI / 2) * (i / n), c = Math.cos(th), s = Math.sin(th); return [Math.sqrt(c), Math.sqrt(s)]; }; // |x|^4 + |y|^4 = 1 in the first quadrant
  const SG: [number, number][] = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (let qd = 0; qd < 4; qd++) {
    const [sx, sy] = SG[qd]!;
    const at = (i: number, r: number, z: number): V3 => { const [a, b] = u(i); return [cx + sx * r * a, cy + sy * r * b, z]; };
    const nrm = (i: number): NV => { const [a, b] = u(i); return norm([sx * a ** 3, sy * b ** 3, 0]) as NV; };
    for (let i = 0; i < n; i++) {
      const a = nrm(i), b = nrm(i + 1);
      K.quad(at(i, r0, z0), at(i + 1, r0, z0), at(i + 1, r1, z1), at(i, r1, z1), slot, [a[0] + b[0], a[1] + b[1], 0], [0.75, 0.75, 1, 1], [a, b, b, a]);
    }
  }
}

/** Bar from A to B with a chamfered rectangular section (w across horizontally, h across vertically): beams and braces. Ends are left open (they butt into posts, beams and walls). */
function bar(K: Kit, A: V3, B: V3, w: number, h: number, slot: number, shade = 1, sides = 8): void {
  const d = norm(sub(B, A));
  let sd = cross(d, [0, 0, 1]);
  sd = Math.hypot(...sd) < 1e-3 ? [1, 0, 0] : norm(sd);
  const up = norm(cross(sd, d)), c = Math.min(w, h) * 0.3, hw = w / 2, hh = h / 2;
  const ring: [number, number][] = sides === 4 ? [[hw, hh], [-hw, hh], [-hw, -hh], [hw, -hh]] : [[hw - c, hh], [-hw + c, hh], [-hw, hh - c], [-hw, -hh + c], [-hw + c, -hh], [hw - c, -hh], [hw, -hh + c], [hw, hh - c]];
  const p = (r: [number, number], e: V3): V3 => [e[0] + sd[0] * r[0] + up[0] * r[1], e[1] + sd[1] * r[0] + up[1] * r[1], e[2] + sd[2] * r[0] + up[2] * r[1]];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!, b = ring[(i + 1) % ring.length]!, m: [number, number] = [a[0] + b[0], a[1] + b[1]];
    const dir: V3 = [sd[0] * m[0] + up[0] * m[1], sd[1] * m[0] + up[1] * m[1], sd[2] * m[0] + up[2] * m[1]], sh = m[1] < 0 ? shade * 0.7 : shade;
    K.quad(p(a, A), p(b, A), p(b, B), p(a, B), slot, dir, [sh, sh, sh, sh]);
  }
}

const isWall = (s: States, i: number) => { const a = s[i]!, b = s[(i + 1) % 4]!; return (a === 2 && b < 2) || (b === 2 && a < 2); };

export function stiltTemplate(open: number, above: number, up: States, low: States, o: StiltOpts): Template {
  const T = new Tris(), K = new Kit(T);
  K.mid = o.mid;
  const n = o.lod ? 1 : o.mid ? 2 : 4, bit = (m: number, k: number) => ((m >> k) & 1) === 1;
  const owner = (i: number) => (up[i] === 2 ? i : (i + 1) % 4);
  // Outline arms the gap carries here: walls of the floor above on an open corner, unless this level has a wall of its own on that arm.
  const arms = [0, 1, 2, 3].filter((i) => isWall(up, i) && bit(open, owner(i)) && !isWall(low, i));
  const girders = arms.filter((i) => bit(above, owner(i)));
  const C: V3 = [0.5 * QUAD, 0.5 * QUAD, 0];
  if (arms.length && ![0, 1, 2, 3].some((i) => isWall(low, i))) {
    const z1 = girders.length ? ZG0 : FH;
    if (o.ground) { post(K, C[0], C[1], 0, FOOT_H, FOOT_R, FOOT_R * 0.92, SLOT.STONE, n); post(K, C[0], C[1], FOOT_H, z1, POST_R, POST_R * 0.9, DARK, n); } else post(K, C[0], C[1], 0, z1, POST_R, POST_R * 0.9, DARK, n);
  }
  // Soffit: the underside of the floor above, one quadrant per supported corner (corner, edge midpoint, cell centre, edge midpoint).
  for (let k = 0; k < 4; k++) {
    if (!bit(above, k)) continue;
    const pt = (p: readonly [number, number]): V3 => [p[0] * QUAD, p[1] * QUAD, SOFFIT_Z];
    K.quad(pt(P[k]!), pt(mid(k)), pt([0.5, 0.5]), pt(mid((k + 3) % 4)), DARK, [0, 0, -1], [0.62, 0.62, 0.62, 0.62]);
  }
  for (const i of girders) {
    const m = mid(i), ow = owner(i), other = ow === i ? (i + 1) % 4 : i;
    const d = norm([m[0] - 0.5, m[1] - 0.5, 0]), out = norm([P[other]![0] - P[ow]![0], P[other]![1] - P[ow]![1], 0]);
    const at = (t: number, z: number): V3 => [C[0] + d[0] * t, C[1] + d[1] * t, z], L = Math.hypot((m[0] - 0.5) * QUAD, (m[1] - 0.5) * QUAD);
    // The girder starts GIRDER_W/2 behind the centre so two bars that turn a corner overlap and close the notch on the outside.
    bar(K, at(-GIRDER_W / 2, ZGC), at(L, ZGC), GIRDER_W, GIRDER_H, DARK, 1, o.lod ? 4 : 8);
    if (o.lod) continue;
    // Coping band proud of the wall's face towards the empty side, starting RIM_D past the centre for the same reason.
    K.beam(at(-RIM_D * 1.5, FH - RIM_H / 2), at(L, FH - RIM_H / 2), out, RIM_H, RIM_D, SLOT.TIMBER, 1, 0.035);
    // Knee brace: from the post (or the neighbour's wall) at the centre up to the girder.
    const bl = Math.min(BRACE_L, L * 0.9);
    bar(K, at(POST_R * 0.6, ZG0 - bl), at(bl + POST_R * 0.6, ZGC), BRACE_W, BRACE_W, DARK, 0.95, 8);
  }
  const rq = roundQuadrant(up);
  if (rq >= 0) roundCorner(T, rq, ROUND_R, o.lod ? 1e9 : o.mid ? 0.4 : 0.2);
  return T.done();
}
