import { DOOR_W, FLOOR_HEIGHT, QUAD, SIDEWALK_M, STILT_DEPTH } from '../config';
import { Kit, mid, P, rnd, SLOT, Tris, type Template, type V3 } from './kit';
import { bar, post } from './stilts';
import type { States } from './select';

/**
 * Piers (v3 #36): a boardwalk of pedestrian decks over the shallows and onto the shore. A pier vertex is a deck junction; every grid edge between two pier vertices (or between a pier and a land road, the
 * shore joint) is a strip of two sidewalk widths (two people side by side), whose top is the sidewalk top so a pier joins a sidewalk flush. The deck is the union of a strip along every such edge and a disc at
 * every pier vertex, so it is round at the ends and on the outside of every bend, and an inner corner (a bend, a T) is filled with a fillet. Authored per pier corner (a quadrant of the cell, u toward the next
 * corner, t toward the previous one, both from 0 at the vertex to 1 at the edge midpoint), so straight, bend, T, cross and end all fall out of the corner pattern; the end detail is the only part chosen by hash.
 * Everything is timber in the stilt kit: light weathered planks on a dark frame, a chamfered top rail on posts that run down to the seabed (a foam ring marks each where it meets the sea).
 * Z is in metres here (ground cells author z in metres, unlike the Kit's floor units: the parts are scaled on the way out).
 */
export const DECK_Z = 0.07; // the sidewalk top (build.ts SIDEWALK_Z): a pier joins a sidewalk flush
const SLAB = 0.07, BEVEL_Z = 0.02, BEVEL_U = 0.023, GAP_U = 0.013, RAIL_H = 0.22, RAIL_IN = 0.035, POST_R = 0.04, FILLET = 0.24, BOARDS = 4;
/** Half width of the deck in quadrant units (a quadrant side is half a quad edge). */
const HQ = SIDEWALK_M / (QUAD / 2);
const FH = FLOOR_HEIGHT;
type UT = [number, number];

/** The stair of a stilt house door (walls.ts draws it): run out from the wall and half width, in metres. */
export const STAIR_RUN = 0.86, STAIR_HW = DOOR_W / 2 + 0.07;
export interface PierStair { arm: number; owner: number }
/**
 * Frame of the stair of the door on wall arm `arm` of a cell, owned by corner `owner`, in cell metres: D the foot of the stair at the sill (the door stands halfway along the arm from the centre), `n` the unit direction it runs
 * (straight out from the wall, towards the neighbouring corner), `u` the unit direction along the wall.
 */
export function stairFrame(arm: number, owner: number): { d: [number, number]; n: [number, number]; u: [number, number] } {
  const M = mid(arm), C: UT = [0.5, 0.5], ux = (M[0] - C[0]) / 0.5, uy = (M[1] - C[1]) / 0.5, other = owner === arm ? (arm + 1) % 4 : arm;
  let nx = (P[other]![0] - P[owner]![0]) / 2, ny = (P[other]![1] - P[owner]![1]) / 2;
  const l = Math.hypot(nx, ny); nx /= l; ny /= l;
  const ac = (0.5 * QUAD) / 2;
  return { d: [C[0] * QUAD + ux * ac, C[1] * QUAD + uy * ac], n: [nx, ny], u: [ux, uy] };
}
export interface PierOpts {
  /** Bit i: grid edge i (corner i to i + 1) carries deck (both ends pier, or one end pier and the other a land road). */
  edges: number;
  /** Bit k: corner k is the end of a pier and this cell draws its end detail; `endVar` bit k picks the lantern post (1) or the mooring bollard (0). */
  ends: number;
  endVar: number;
  /** Cell seed (board tones). */
  seed: number;
  /** The far copy: fewer segments on the arcs, one rail, thinner posts, two boards a strip. */
  lod?: boolean;
  /** The stairs of stilt house doors in this cell: the rail leaves a gap exactly where a stair comes down. */
  stairs?: PierStair[];
  /** Unused (the stair gap is now exact, see `stairs`); kept optional so older callers still compile. */
  gates?: number;
}

/** Deck outline of one quadrant for a half width h (quadrant units): the polylines are the open edges; `fan` the filled shapes besides the strips. */
function outlines(a: boolean, b: boolean, h: number, c: number, n: number): UT[][] {
  const arc = (cx: number, cy: number, r: number, t0: number, t1: number): UT[] => Array.from({ length: n + 1 }, (_, i) => { const th = t0 + ((t1 - t0) * i) / n; return [cx + r * Math.cos(th), cy + r * Math.sin(th)] as UT; });
  if (a && b) return [[[1, h], [c, h]], arc(c, c, c - h, -Math.PI / 2, -Math.PI), [[h, c], [h, 1]]];
  if (a) return [[[0, h], [1, h]]];
  if (b) return [[[h, 0], [h, 1]]];
  return [arc(0, 0, h, 0, Math.PI / 2)];
}

export function pierLayer(T: Tris, s: States, o: PierOpts): { x: number; y: number; z: number; top: number }[] {
  const K2 = new Tris(), K = new Kit(K2), posts: { x: number; y: number; z: number; top: number }[] = [];
  const sides = o.lod ? 6 : 8, NA = o.lod ? 3 : 8, NB = o.lod ? 2 : BOARDS, PN = o.lod ? 1 : 2; // (a round post has PN + 1 segments per quarter)
  const hT = HQ - BEVEL_U, rf = FILLET, c = HQ + rf;
  for (let k = 0; k < 4; k++) {
    if (s[k] !== 7) continue;
    const a = ((o.edges >> k) & 1) === 1, b = ((o.edges >> ((k + 3) % 4)) & 1) === 1;
    const A = P[k]!, Ma = mid(k), Mb = mid((k + 3) % 4);
    const du = [Ma[0] - A[0], Ma[1] - A[1]], dt = [Mb[0] - A[0], Mb[1] - A[1]];
    /** Cell units for T (z in metres). */
    const pt = (u: number, t: number, z: number): V3 => [A[0] + u * du[0]! + t * dt[0]!, A[1] + u * du[1]! + t * dt[1]!, z];
    /** Metres for the Kit. */
    const mt = (u: number, t: number, z: number): V3 => { const p = pt(u, t, z); return [p[0] * QUAD, p[1] * QUAD, z]; };
    const dir = (du2: number, dt2: number, z = 0): V3 => [du2 * du[0]! + dt2 * dt[0]!, du2 * du[1]! + dt2 * dt[1]!, z];
    const UP: V3 = [0, 0, 1], DOWN: V3 = [0, 0, -1];
    // Board tone depends on the board's place in the strip only (not on the cell), so the two cells that share a strip agree and no seam shows; every board has a groove on both sides, so the grooves are even along the deck.
    const tone = (j: number) => 0.94 + 0.1 * rnd(j, 11);
    const topShade = (v: number): [number, number, number, number] => [v, v, v, v];

    // ---- Top: boards along every strip, fans for the fillet and the end disc (plank colour); then the underside, closed, at the outer outline.
    const strip = (alongU: boolean, from: number, to: number, h: number) => {
      // Underlay (dark gaps between boards), then the boards.
      const q = (t0: number, t1: number, z: number, sh: number, sl: number) => alongU ? T.face([pt(from, t0, z), pt(to, t0, z), pt(to, t1, z), pt(from, t1, z)], sl, UP, topShade(sh)) : T.face([pt(t0, from, z), pt(t1, from, z), pt(t1, to, z), pt(t0, to, z)], sl, UP, topShade(sh));
      q(0, h, DECK_Z - 0.004, 0.45, SLOT.DARK);
      for (let j = 0; j < NB; j++) { const t0 = (j * h) / NB + GAP_U / 2, t1 = ((j + 1) * h) / NB - GAP_U / 2; q(t0, t1, DECK_Z, tone(j), SLOT.PLANK); }
    };
    const fan = (pts: UT[], apex: UT, z: number, up: boolean, sh: number) => {
      for (let i = 0; i + 1 < pts.length; i++) T.tri(pt(apex[0], apex[1], z), pt(pts[i]![0], pts[i]![1], z), pt(pts[i + 1]![0], pts[i + 1]![1], z), up ? SLOT.PLANK : SLOT.DARK, up ? UP : DOWN, [sh, sh, sh]);
    };
    const arcPts = (cx: number, cy: number, r: number, t0: number, t1: number, n = NA): UT[] => Array.from({ length: n + 1 }, (_, i) => { const th = t0 + ((t1 - t0) * i) / n; return [cx + r * Math.cos(th), cy + r * Math.sin(th)] as UT; });
    const shape = (h: number, z: number, up: boolean) => {
      // The strips are drawn as boards on top, as plain slabs below.
      if (up) {
        if (a) strip(true, 0, 1, h);
        if (b) strip(false, a ? h : 0, 1, h);
        if (a && b) fan(arcPts(c, c, c - h, -Math.PI / 2, -Math.PI), [h, h], z, true, 0.98);
        if (!a && !b) fan(arcPts(0, 0, h, 0, Math.PI / 2), [0, 0], z, true, 1);
      } else {
        const face = (pts: UT[]) => T.face(pts.map(([u, t]) => pt(u, t, z)), SLOT.DARK, DOWN, [0.55, 0.55, 0.55, 0.55]);
        // (cut where the fillet starts, so every outline edge below is shared with exactly one face)
        const us = a && b ? [0, h, c, 1] : [0, 1], ts = a && b ? [h, c, 1] : [0, 1];
        if (a) for (let i = 0; i + 1 < us.length; i++) face([[us[i]!, 0], [us[i + 1]!, 0], [us[i + 1]!, h], [us[i]!, h]]);
        if (b) for (let i = 0; i + 1 < ts.length; i++) face(a ? [[0, ts[i]!], [h, ts[i]!], [h, ts[i + 1]!], [0, ts[i + 1]!]] : [[0, ts[i]!], [h, ts[i]!], [h, ts[i + 1]!], [0, ts[i + 1]!]]);
        if (a && b) fan(arcPts(c, c, c - h, -Math.PI / 2, -Math.PI), [h, h], z, false, 0.55);
        if (!a && !b) fan(arcPts(0, 0, h, 0, Math.PI / 2), [0, 0], z, false, 0.55);
      }
    };
    shape(hT, DECK_Z, true);
    shape(HQ, DECK_Z - SLAB, false);

    // ---- Edge: a bevel from the top outline down to the outer outline, then the skirt to the underside.
    const outer = outlines(a, b, HQ, c, NA), top = outlines(a, b, hT, c, NA);
    outer.forEach((line, li) => {
      const tl = top[li]!;
      for (let i = 0; i + 1 < line.length; i++) {
        const o0 = line[i]!, o1 = line[i + 1]!, t0 = tl[i]!, t1 = tl[i + 1]!, om: UT = [(o0[0] + o1[0]) / 2, (o0[1] + o1[1]) / 2], tm: UT = [(t0[0] + t1[0]) / 2, (t0[1] + t1[1]) / 2];
        const out = dir(om[0] - tm[0], om[1] - tm[1]), bz = DECK_Z - BEVEL_Z;
        T.face([pt(t0[0], t0[1], DECK_Z), pt(t1[0], t1[1], DECK_Z), pt(o1[0], o1[1], bz), pt(o0[0], o0[1], bz)], SLOT.PLANK, dir(om[0] - tm[0], om[1] - tm[1], 0.8), [1.05, 1.05, 0.9, 0.9]);
        T.face([pt(o0[0], o0[1], bz), pt(o1[0], o1[1], bz), pt(o1[0], o1[1], DECK_Z - SLAB), pt(o0[0], o0[1], DECK_Z - SLAB)], SLOT.DARK, out, [0.85, 0.85, 0.6, 0.6]);
      }
    });

    // ---- Rail: a chamfered top rail (and a slim mid rail) along every open edge, on posts that run down to the seabed. The rail line is the outline moved in by RAIL_IN.
    const hr = HQ - RAIL_IN / (QUAD / 2);
    const rail = outlines(a, b, hr, c, NA);
    const land = (n: number) => n !== 5 && n !== 6 && n !== 7; // the other end of a deck edge that is land is a road: the shore joint, where the rail stops at a newel
    const stop = a && land(s[(k + 1) % 4]!), stopB = b && land(s[(k + 3) % 4]!);
    /** Is this cell-metre point in the gap left for a stair: along its run and a hand's width either side? */
    const frames = (o.stairs ?? []).map((st) => stairFrame(st.arm, st.owner));
    const gapAt = (x: number, y: number) => frames.some((f) => { const dx = x - f.d[0], dy = y - f.d[1], along = dx * f.n[0] + dy * f.n[1], across = dx * f.u[0] + dy * f.u[1]; return along > -0.05 && along < STAIR_RUN + 0.08 && Math.abs(across) < STAIR_HW + 0.09; });
    const gap = (u: number, t: number) => { if (!frames.length) return false; const p = mt(u, t, 0); return gapAt(p[0], p[1]); };
    /** Split long segments so a gap can start and end inside one. */
    const refine = (l: UT[]): UT[] => { const out: UT[] = [l[0]!]; for (let i = 1; i < l.length; i++) { const p = l[i - 1]!, q = l[i]!, n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.12)); for (let j = 1; j <= n; j++) out.push([p[0] + ((q[0] - p[0]) * j) / n, p[1] + ((q[1] - p[1]) * j) / n]); } return out; };
    rail.forEach((line, li) => {
      let pts = line;
      // Trim the strips that run on to a land road: the rail ends at a newel just inside the edge midpoint.
      const trim = (l: UT[], alongU: boolean) => l.map(([u, t]) => (alongU ? [Math.min(u, 0.93), t] : [u, Math.min(t, 0.93)]) as UT);
      const isA = a && !b ? true : a && b ? li === 0 : false, isB = b && !a ? true : a && b ? li === 2 : false;
      if (isA && stop) pts = trim(pts, true);
      if (isB && stopB) pts = trim(pts, false);
      const dense = refine(pts), m = dense.map(([u, t]) => mt(u, t, DECK_Z));
      const rz = (v: V3, z: number): V3 => [v[0], v[1], z];
      for (let i = 0; i + 1 < m.length; i++) {
        if (m[i]![0] === m[i + 1]![0] && m[i]![1] === m[i + 1]![1]) continue;
        if (gap((dense[i]![0] + dense[i + 1]![0]) / 2, (dense[i]![1] + dense[i + 1]![1]) / 2)) continue;
        bar(K, rz(m[i]!, DECK_Z + RAIL_H), rz(m[i + 1]!, DECK_Z + RAIL_H), 0.065, 0.058, SLOT.DARK, 1, sides, 0.5);
        if (!o.lod) bar(K, rz(m[i]!, DECK_Z + RAIL_H * 0.5), rz(m[i + 1]!, DECK_Z + RAIL_H * 0.5), 0.036, 0.032, SLOT.DARK, 0.95, 8, 0.5);
      }
      // Posts: halfway along each straight run, the middle of an arc; a newel where a rail ends at a shore joint.
      const at: UT[] = [];
      if (pts.length === 2) at.push([(pts[0]![0] + pts[1]![0]) / 2, (pts[0]![1] + pts[1]![1]) / 2]);
      else at.push(pts[Math.floor(pts.length / 2)]!);
      for (const [u, t] of at) {
        if (gap(u, t)) continue;
        const p = mt(u, t, 0), pc = pt(u, t, 0);
        post(K, p[0], p[1], -STILT_DEPTH, DECK_Z + RAIL_H - 0.02, POST_R, 0.03, SLOT.DARK, PN + 1, 2);
        posts.push({ x: pc[0], y: pc[1], z: -STILT_DEPTH / FH, top: (DECK_Z + RAIL_H) / FH });
      }
      if ((isA && stop) || (isB && stopB)) {
        const e = pts[pts.length - 1]!, p = mt(e[0], e[1], 0);
        post(K, p[0], p[1], 0.02, DECK_Z + RAIL_H - 0.02, POST_R * 1.2, POST_R * 1.1, SLOT.DARK, PN + 1, 2);
      }
    });

    // ---- End detail: a lantern post or a mooring bollard on the vertex itself (drawn by one cell only).
    if ((o.ends >> k) & 1) {
      const p = mt(0, 0, 0);
      if ((o.endVar >> k) & 1) {
        post(K, p[0], p[1], DECK_Z, DECK_Z + 0.5, 0.034, 0.028, SLOT.DARK, PN + 1, 2);
        K.prism(p[0], p[1], 0.05, DECK_Z + 0.5, DECK_Z + 0.58, SLOT.LAMP, 0.015, 1);
        K.prism(p[0], p[1], 0.062, DECK_Z + 0.58, DECK_Z + 0.6, SLOT.DARK, 0.02, 1);
      } else {
        post(K, p[0], p[1], DECK_Z, DECK_Z + 0.13, 0.05, 0.045, SLOT.DARK, PN + 1, 2);
        K.prism(p[0], p[1], 0.06, DECK_Z + 0.13, DECK_Z + 0.16, SLOT.TIMBER, 0.02, 1);
      }
    }
  }
  // The Kit's parts are in floor units vertically; this layer is in metres.
  for (let i = 2; i < K2.pos.length; i += 3) K2.pos[i]! *= FH;
  T.pos.push(...K2.pos); T.slot.push(...K2.slot); T.shade.push(...K2.shade); T.nrm.push(...K2.nrm); T.fad.push(...K2.fad); T.hasN ||= K2.hasN;
  return posts;
}

/** Template of a pier cell alone (tests). */
export function pierTemplate(s: States, o: PierOpts): Template {
  const T = new Tris();
  const posts = pierLayer(T, s, o);
  const t = T.done();
  t.posts = posts;
  return t;
}
