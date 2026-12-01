import { FLOOR_HEIGHT, QUAD, STILT_DEPTH } from '../config';
import { Kit, P, SLOT, Tris, cross, mid, norm, sub, type NV, type Template, type V3 } from './kit';
import { ROUND_R, roundCorner, roundQuadrant } from './round';
import type { States } from './select';

/**
 * Stilts (issue #30): a gap cell is a level whose floor was demolished with floors still standing above it. The raised footprint is held up by a dark timber frame on its
 * outline, authored per cell (the outline of the floor above runs along the wall arms through the cell centre):
 *  - a post in every cell the outline passes through (so every corner of the footprint has one, and straight runs one per cell), just inside the outline, from the ground or the deck
 *    that caps the storey below up to the girder; its foot is a small stone block. It stands inside the open corner's quadrant, so never through a wall of a neighbour;
 *  - where the floor above rests on the corner (bit k of `above`, this is the topmost gap cell): the closed underside of that floor (a soffit, one quadrant per corner), a coping
 *    band round its outline, a continuous girder under the band (one bar per arm, centre to edge midpoint, so the neighbouring cell's bar carries on), and a knee brace from the
 *    post (or, with no post, from the neighbour's wall at the centre) up to the girder on every arm.
 * Over water (v3 #35) the same frame carries a house in the shallows: `sink` marks the corners whose posts run down the fixed length STILT_DEPTH to the seabed (no stone foot: the foot is hidden in the sea floor, so
 * the template never depends on the depth under it): the open level 0 of a house in the shallows is a gap like any other, and its posts reach from the seabed to the soffit.
 * `up` is the state pattern of the floor above with open corners counted as floor (the outline of what the gap carries), so the frame follows the same rounded outline as its
 * walls (the corner rounding maps posts and beams too); `low` the state pattern at this level.
 */
/** `posts`: bit k set where open corner k needs a post in this cell (see `ownsOutline`). `sink`: bit k set where corner k stands in water (post runs to the seabed). */
export interface StiltOpts { ground: boolean; lod: boolean; mid: boolean; posts: number; sink?: number }

const FH = FLOOR_HEIGHT, POST_OFF = 0.3, POST_R = 0.075, FOOT_R = 0.105, FOOT_H = 0.07, GIRDER_W = 0.1, GIRDER_H = 0.12, BRACE_W = 0.06, BRACE_L = 0.42, RIM_H = 0.16, RIM_D = 0.045, SOFFIT_Z = FH - 0.004;
const DARK = SLOT.DARK, ZG0 = FH - RIM_H - GIRDER_H, ZGC = ZG0 + GIRDER_H / 2;

/** Upright rounded-square post at (cx, cy) (a superellipse of exponent `pw` (4 unless a round post is asked for), `n` segments per quarter, smooth normals), tapering a little to the top. */
export function post(K: Kit, cx: number, cy: number, z0: number, z1: number, r0: number, r1: number, slot: number, n: number, pw = 4): void {
  const u = (i: number): [number, number] => { const th = (Math.PI / 2) * (i / n), c = Math.cos(th), s = Math.sin(th); return [c ** (2 / pw), s ** (2 / pw)]; }; // |x|^pw + |y|^pw = 1 in the first quadrant (4: a rounded square, 2: a circle)
  const SG: [number, number][] = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (let qd = 0; qd < 4; qd++) {
    const [sx, sy] = SG[qd]!;
    const at = (i: number, r: number, z: number): V3 => { const [a, b] = u(i); return [cx + sx * r * a, cy + sy * r * b, z]; };
    const nrm = (i: number): NV => { const [a, b] = u(i); return norm([sx * a ** (pw - 1), sy * b ** (pw - 1), 0]) as NV; };
    for (let i = 0; i < n; i++) {
      const a = nrm(i), b = nrm(i + 1);
      K.quad(at(i, r0, z0), at(i + 1, r0, z0), at(i + 1, r1, z1), at(i, r1, z1), slot, [a[0] + b[0], a[1] + b[1], 0], [0.75, 0.75, 1, 1], [a, b, b, a]);
    }
  }
}

/** Bar from A to B with a chamfered rectangular section (w across horizontally, h across vertically): beams and braces. Ends are left open (they butt into posts, beams and walls). */
export function bar(K: Kit, A: V3, B: V3, w: number, h: number, slot: number, shade = 1, sides = 8, ch = 0.3): void {
  const d = norm(sub(B, A));
  let sd = cross(d, [0, 0, 1]);
  sd = Math.hypot(...sd) < 1e-3 ? [1, 0, 0] : norm(sd);
  const up = norm(cross(sd, d)), c = Math.min(w, h) * ch, hw = w / 2, hh = h / 2;
  const ring: [number, number][] = sides === 4 ? [[hw, hh], [-hw, hh], [-hw, -hh], [hw, -hh]] : [[hw - c, hh], [-hw + c, hh], [-hw, hh - c], [-hw, -hh + c], [-hw + c, -hh], [hw - c, -hh], [hw, -hh + c], [hw, hh - c]];
  const p = (r: [number, number], e: V3): V3 => [e[0] + sd[0] * r[0] + up[0] * r[1], e[1] + sd[1] * r[0] + up[1] * r[1], e[2] + sd[2] * r[0] + up[2] * r[1]];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!, b = ring[(i + 1) % ring.length]!, m: [number, number] = [a[0] + b[0], a[1] + b[1]];
    const dir: V3 = [sd[0] * m[0] + up[0] * m[1], sd[1] * m[0] + up[1] * m[1], sd[2] * m[0] + up[2] * m[1]], sh = m[1] < 0 ? shade * 0.7 : shade;
    K.quad(p(a, A), p(b, A), p(b, B), p(a, B), slot, dir, [sh, sh, sh, sh]);
  }
}

const isWall = (s: States, i: number) => { const a = s[i]!, b = s[(i + 1) % 4]!; return (a === 2 && b < 2) || (b === 2 && a < 2); };
/** Does corner k own a wall of the floor pattern `up` (an outline arm with the floor on corner k's side)? Then the floor of corner k needs a post here. */
export const ownsOutline = (up: States, k: number): boolean => [0, 1, 2, 3].some((i) => isWall(up, i) && (up[i] === 2 ? i : (i + 1) % 4) === k);

export function stiltTemplate(open: number, above: number, up: States, low: States, o: StiltOpts): Template {
  const T = new Tris(), K = new Kit(T);
  K.mid = o.mid;
  const n = o.lod ? 1 : o.mid ? 2 : 4, bit = (m: number, k: number) => ((m >> k) & 1) === 1;
  const owner = (i: number) => (up[i] === 2 ? i : (i + 1) % 4);
  // Outline arms the gap carries here: walls of the floor above on an open corner (a post is needed wherever one passes); girders and braces only where this level has no wall of its own on the arm.
  const arms = [0, 1, 2, 3].filter((i) => isWall(up, i) && bit(open, owner(i)));
  const girders = arms.filter((i) => bit(above, owner(i)) && !isWall(low, i));
  const C: V3 = [0.5 * QUAD, 0.5 * QUAD, 0], posts: { x: number; y: number; z: number; top?: number }[] = [];
  // A post stands inside the quadrant of each open corner that owns an outline here, POST_OFF in from the centre on each axis: on that corner's deck (or the ground) whatever the corner
  // rounding does to the deck's edge, clear of the walls a neighbour has on the arms through the centre, and at the same place on every level of a tall gap. It is not rounded; the
  // soffit, girders and braces follow the outline above (`up`).
  const PT = new Tris(), PK = new Kit(PT), rqUp = roundQuadrant(up);
  PK.mid = o.mid;
  const off = (k: number): [number, number] => [(P[k]![0] > 0.5 ? 1 : -1) * POST_OFF, (P[k]![1] > 0.5 ? 1 : -1) * POST_OFF];
  const z1 = girders.length ? ZG0 : FH;
  for (let k = 0; k < 4; k++) {
    if (!bit(o.posts, k)) continue;
    const [px, py] = off(k);
    if (bit(o.sink ?? 0, k)) {
      // Fixed length down to the seabed; the template is the same for any depth under it.
      post(PK, C[0] + px, C[1] + py, -STILT_DEPTH, SOFFIT_Z, POST_R, POST_R * 0.9, DARK, n);
      posts.push({ x: 0.5 + px / QUAD, y: 0.5 + py / QUAD, z: -STILT_DEPTH / FH, top: SOFFIT_Z / FH });
      continue;
    }
    if (o.ground) { post(PK, C[0] + px, C[1] + py, 0, FOOT_H, FOOT_R, FOOT_R * 0.92, SLOT.STONE, n); post(PK, C[0] + px, C[1] + py, FOOT_H, z1, POST_R, POST_R * 0.9, DARK, n); } else post(PK, C[0] + px, C[1] + py, 0, z1, POST_R, POST_R * 0.9, DARK, n);
    posts.push({ x: 0.5 + px / QUAD, y: 0.5 + py / QUAD, z: 0 });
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
    // Knee brace: from the post up to the girder (to the girder point beside the post, or with no post to the centre).
    const bl = Math.min(BRACE_L, L * 0.9), hasPost = bit(o.posts, ow), [pox, poy] = off(ow), pa = hasPost ? pox * d[0] + poy * d[1] : 0;
    const from: V3 = hasPost ? [C[0] + pox, C[1] + poy, ZG0 - bl] : [C[0], C[1], ZG0 - bl];
    bar(PK, from, at(Math.max(0, pa) + bl * 0.7, ZGC), BRACE_W, BRACE_W, DARK, 0.95, 8); // with the post, not rounded: its foot end must meet the post
  }
  if (rqUp >= 0) roundCorner(T, rqUp, ROUND_R, o.lod ? 1e9 : o.mid ? 0.4 : 0.2);
  T.pos.push(...PT.pos); T.slot.push(...PT.slot); T.shade.push(...PT.shade); T.nrm.push(...PT.nrm); T.fad.push(...PT.fad); T.hasN ||= PT.hasN;
  const t = T.done();
  t.posts = posts;
  return t;
}
