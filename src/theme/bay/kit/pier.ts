import { FLOOR_HEIGHT, QUAD, SIDEWALK_M, STILT_DEPTH } from '../../../config';
import { Kit, mid, P, rnd, SLOT, Tris, type Template, type V3 } from '../../../modules/kit';
import { bar, lift, post } from './stilts';
import type { States } from '../../../modules/select';
import { theme } from '../../index';
import { DECK_Z, STAIR_HW, STAIR_RUN, stairFrame, type PierOpts } from '../../../modules/layout';

/**
 * Piers (v3 #36): a boardwalk of pedestrian decks over the shallows and onto the shore. A pier vertex is a deck junction; every grid edge between two pier vertices (or between a pier and a land road, the
 * shore joint) is a strip of two sidewalk widths (two people side by side), whose top is the sidewalk top so a pier joins a sidewalk flush. The deck is the union of a strip along every such edge and a disc at
 * every pier vertex, so it is round at the ends and on the outside of every bend, and an inner corner (a bend, a T) is filled with a fillet. Authored per pier corner (a quadrant of the cell, u toward the next
 * corner, t toward the previous one, both from 0 at the vertex to 1 at the edge midpoint), so straight, bend, T, cross and end all fall out of the corner pattern; the end detail is the only part chosen by hash.
 * Everything is timber in the stilt kit: light weathered planks on a dark frame, a chamfered top rail on posts that run down to the seabed (a foam ring marks each where it meets the sea); a `hung` theme has no posts below the deck (see `hungQuadrant`).
 * Z is in metres here (ground cells author z in metres, unlike the Kit's floor units: the parts are scaled on the way out).
 */
const SLAB = 0.07, BEVEL_Z = 0.02, BEVEL_U = 0.023, GAP_U = 0.013, RAIL_H = 0.22, RAIL_IN = 0.035, POST_R = 0.04, FILLET = 0.24, BOARDS = 4;
/** Half width of the deck in quadrant units (a quadrant side is half a quad edge). */
const HQ = SIDEWALK_M / (QUAD / 2);
const FH = FLOOR_HEIGHT;
type UT = [number, number];


/** Deck outline of one quadrant for a half width h (quadrant units): the polylines are the open edges; `fan` the filled shapes besides the strips. */
function outlines(a: boolean, b: boolean, h: number, c: number, n: number): UT[][] {
  const arc = (cx: number, cy: number, r: number, t0: number, t1: number): UT[] => Array.from({ length: n + 1 }, (_, i) => { const th = t0 + ((t1 - t0) * i) / n; return [cx + r * Math.cos(th), cy + r * Math.sin(th)] as UT; });
  if (a && b) return [[[1, h], [c, h]], arc(c, c, c - h, -Math.PI / 2, -Math.PI), [[h, c], [h, 1]]];
  if (a) return [[[0, h], [1, h]]];
  if (b) return [[[h, 0], [h, 1]]];
  return [arc(0, 0, h, 0, Math.PI / 2)];
}

export function pierLayer(T: Tris, s: States, o: PierOpts): { x: number; y: number; z: number; top: number }[] {
  const look = theme().piers, K2 = new Tris(), K = new Kit(K2), posts: { x: number; y: number; z: number; top: number }[] = [];
  const sides = o.lod ? 6 : 8, NA = o.lod ? 3 : 8, NB = o.lod ? 2 : BOARDS, PN = o.lod ? 1 : 2; // (a round post has PN + 1 segments per quarter)
  const hT = HQ - BEVEL_U, rf = FILLET, c = HQ + rf, PAD = !!look?.pad, TOP = !PAD ? SLOT.PLANK : look?.moon ? SLOT.SIDEWALK : SLOT.ROAD; // (a pad in the walk colour vanished into the dust it lies on, leaving its berm lines)
  const H = new Tris(), HK = new Kit(H); // (the hanging gear of a `hung` dock, in metres throughout)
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

    if (look?.dam) { damQuadrant(K, mt, a, b, o.seed * 31 + k, !!o.lod); continue; }

    // ---- Top: boards along every strip, fans for the fillet and the end disc (plank colour); then the underside, closed, at the outer outline.
    const strip = (alongU: boolean, from: number, to: number, h: number) => {
      // Underlay (dark gaps between boards), then the boards.
      const q = (t0: number, t1: number, z: number, sh: number, sl: number, f = from, e = to) => alongU ? T.face([pt(f, t0, z), pt(e, t0, z), pt(e, t1, z), pt(f, t1, z)], sl, UP, topShade(sh)) : T.face([pt(t0, f, z), pt(t1, f, z), pt(t1, e, z), pt(t0, e, z)], sl, UP, topShade(sh));
      if (PAD) { q(0, h, DECK_Z, 1, TOP); return; }
      q(0, h, DECK_Z - 0.004, 0.45, SLOT.DARK);
      // The underlay's rim edge sits 4 mm below the bevel or fan that continues the deck there: close the step with a thin wall so no sea shows through the slit.
      const lo = alongU && b ? h : 0;
      if (alongU) { if (lo < 1) T.face([pt(lo, h, DECK_Z - 0.004), pt(to, h, DECK_Z - 0.004), pt(to, h, DECK_Z), pt(lo, h, DECK_Z)], SLOT.DARK, dir(0, 1), [0.45, 0.45, 0.45, 0.45]); }
      else T.face([pt(h, from, DECK_Z - 0.004), pt(h, to, DECK_Z - 0.004), pt(h, to, DECK_Z), pt(h, from, DECK_Z)], SLOT.DARK, dir(1, 0), [0.45, 0.45, 0.45, 0.45]);
      for (let j = 0; j < NB; j++) {
        const t0 = (j * h) / NB + GAP_U / 2, t1 = ((j + 1) * h) / NB - GAP_U / 2;
        if (!look?.plain) { q(t0, t1, DECK_Z, tone(j), SLOT.PLANK); continue; }
        // Rough planks: every board is cut once at a butt joint (its own place along the strip) with a dark seam, and each length has its own tone.
        const cut = from + (to - from) * (0.28 + 0.44 * rnd(j, 29)), g = 0.012;
        q(t0, t1, DECK_Z, 0.8 + 0.28 * rnd(j, 31), SLOT.PLANK, from, cut - g);
        q(t0, t1, DECK_Z, 0.8 + 0.28 * rnd(j, 37), SLOT.PLANK, cut + g, to);
      }
    };
    const fan = (pts: UT[], apex: UT, z: number, up: boolean, sh: number) => {
      for (let i = 0; i + 1 < pts.length; i++) T.tri(pt(apex[0], apex[1], z), pt(pts[i]![0], pts[i]![1], z), pt(pts[i + 1]![0], pts[i + 1]![1], z), up ? TOP : SLOT.DARK, up ? UP : DOWN, [sh, sh, sh]);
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
        T.face([pt(t0[0], t0[1], DECK_Z), pt(t1[0], t1[1], DECK_Z), pt(o1[0], o1[1], bz), pt(o0[0], o0[1], bz)], TOP, dir(om[0] - tm[0], om[1] - tm[1], 0.8), [1.05, 1.05, 0.9, 0.9]);
        const zb = PAD ? -STILT_DEPTH : DECK_Z - SLAB; // (a pad stands on a solid sintered footing down to the bed)
        T.face([pt(o0[0], o0[1], bz), pt(o1[0], o1[1], bz), pt(o1[0], o1[1], zb), pt(o0[0], o0[1], zb)], PAD ? SLOT.STEP : SLOT.DARK, out, [0.85, 0.85, 0.6, 0.6]);
      }
    });

    // ---- Landing pad: a blast berm (a low rounded ridge, sloped both sides) along the open edges, set in from the rim.
    if (PAD) {
      const at = (m: number) => outlines(a, b, HQ - m / (QUAD / 2), c, NA);
      const lo = at(0.05), hi = at(0.14), ri = at(0.26);
      lo.forEach((l0, li) => {
        for (let i = 0; i + 1 < l0.length; i++) {
          const rows = [lo, hi, ri].map((ln) => [ln[li]![i]!, ln[li]![i + 1]!]);
          const zs = [DECK_Z, DECK_Z + 0.075, DECK_Z], sh = [0.9, 1.08, 0.95];
          for (let r = 0; r < 2; r++) {
            const A0 = rows[r]![0]!, A1 = rows[r]![1]!, B0 = rows[r + 1]![0]!, B1 = rows[r + 1]![1]!;
            const nn = dir((B0[0] + B1[0] - A0[0] - A1[0]) / 2, (B0[1] + B1[1] - A0[1] - A1[1]) / 2, 0);
            const flip = r === 0 ? -1 : 1, nz = r === 0 ? 0.9 : -0.9;
            T.face([pt(A0[0], A0[1], zs[r]!), pt(A1[0], A1[1], zs[r]!), pt(B1[0], B1[1], zs[r + 1]!), pt(B0[0], B0[1], zs[r + 1]!)], SLOT.STEP, [nn[0] * flip * 0.8, nn[1] * flip * 0.8, nz > 0 ? 0.9 : 0.9], [sh[r]!, sh[r]!, sh[r + 1]!, sh[r + 1]!]);
          }
        }
      });
    }

    // ---- Period extras (only a theme with `piers`): fish-drying racks along an open strip, a faering moored alongside.
    if (look?.racks && a && !b && rnd(o.seed + k, 41) < 0.4) rack(K, (u, t) => mt(u, t, 0), HQ - 0.07, PN + 1);
    if (look?.boats && !o.lod && a && !b && rnd(o.seed + k, 43) < 0.3) moored(K, (u, t, z) => mt(u, t, z), HQ + 0.17);

    if (look?.hung) hungQuadrant(HK, mt, a, b, k, s, o);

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
        if (look?.plain || PAD) continue; // (no railings: heavy posts only, below)
        bar(K, rz(m[i]!, DECK_Z + RAIL_H), rz(m[i + 1]!, DECK_Z + RAIL_H), 0.065, 0.058, SLOT.DARK, 1, sides, 0.5);
        if (!o.lod) bar(K, rz(m[i]!, DECK_Z + RAIL_H * 0.5), rz(m[i + 1]!, DECK_Z + RAIL_H * 0.5), 0.036, 0.032, SLOT.DARK, 0.95, 8, 0.5);
      }
      // Posts: halfway along each straight run, the middle of an arc; a newel where a rail ends at a shore joint.
      const at: UT[] = [];
      if (pts.length === 2) { at.push([(pts[0]![0] + pts[1]![0]) / 2, (pts[0]![1] + pts[1]![1]) / 2]); }
      else at.push(pts[Math.floor(pts.length / 2)]!);
      at.forEach(([u, t], pi) => {
        if (PAD || gap(u, t)) return;
        const p = mt(u, t, 0), pc = pt(u, t, 0);
        // Period piers: heavy round piles standing out of the deck edge, every top at its own height and cut on a slant.
        const top = look?.plain ? DECK_Z + 0.06 + 0.15 * rnd(Math.round(p[0] * 997) + k, Math.round(p[1] * 991) + pi) : DECK_Z + RAIL_H - 0.02;
        post(K, p[0], p[1], look?.hung ? -0.3 : -STILT_DEPTH, top, look?.plain ? POST_R * 1.35 : POST_R, look?.plain ? POST_R * 1.25 : 0.03, SLOT.DARK, PN + 1, 2);
        if (look?.plain) K.prism(p[0], p[1], POST_R * 1.3, top, top + 0.012, SLOT.TIMBER, 0.02, 1);
        if (look?.hung) { if (!o.lod) K.prism(p[0], p[1], POST_R * 1.55, -0.36, -0.28, SLOT.TIMBER, 0.02, 1); return; } // (a hung dock has stubs, no piles: each capped underneath, nothing to foam round)
        posts.push({ x: pc[0], y: pc[1], z: -STILT_DEPTH / FH, top: top / FH });
      });
      if (!PAD && !look?.plain && ((isA && stop) || (isB && stopB))) {
        const e = pts[pts.length - 1]!, p = mt(e[0], e[1], 0);
        post(K, p[0], p[1], 0.02, DECK_Z + RAIL_H - 0.02, POST_R * 1.2, POST_R * 1.1, SLOT.DARK, PN + 1, 2);
      }
    });

    // ---- End detail: a lantern post or a mooring bollard on the vertex itself (drawn by one cell only).
    if ((o.ends >> k) & 1) {
      const p = mt(0, 0, 0);
      if (PAD && look?.moon) {
        // Kelp Hollow moon pool: a round open pool at the end of the pad, a raised rounded steel rim with a lit inner ring, a small sub docked in it. A full circle drawn from this one cell about the vertex (u and t run on past 0).
        const NR = 28, RP = 0.2, RR = 0.31, ZR = DECK_Z + 0.055, ZW = DECK_Z + 0.012, ring = (r: number, z: number, i: number): V3 => { const th = (i / NR) * Math.PI * 2; return pt(r * Math.cos(th), r * Math.sin(th), z); };
        for (let i = 0; i < NR; i++) {
          const j = i + 1, sh = 0.9 + 0.15 * Math.cos((i / NR) * Math.PI * 2 - 0.8);
          T.face([ring(RP, ZW, i), ring(RP, ZW, j), ring(0.0001, ZW, j), ring(0.0001, ZW, i)], SLOT.LAMP, UP, [0.85, 0.85, 1, 1]); // the water, lit from below
          T.face([ring(RR - 0.025, ZR, i), ring(RR - 0.025, ZR, j), ring(RP + 0.02, ZR, j), ring(RP + 0.02, ZR, i)], SLOT.RIB, UP, [sh, sh, sh, sh]); // the rim top (a brass band, so the ring reads against the deck)
          T.face([ring(RR, DECK_Z, i), ring(RR, DECK_Z, j), ring(RR - 0.025, ZR - 0.005, j), ring(RR - 0.025, ZR - 0.005, i)], SLOT.RAIL, dir(Math.cos((i + 0.5) / NR * Math.PI * 2), Math.sin((i + 0.5) / NR * Math.PI * 2), 0.7), [0.8, 0.8, sh, sh]); // the outer rounded flank
          T.face([ring(RP + 0.02, ZR, i), ring(RP + 0.02, ZR, j), ring(RP, ZW + 0.03, j), ring(RP, ZW + 0.03, i)], SLOT.LAMP, UP, [1.1, 1.1, 0.9, 0.9]); // the lit inner lip
          T.face([ring(RP, ZW + 0.03, i), ring(RP, ZW + 0.03, j), ring(RP, ZW, j), ring(RP, ZW, i)], SLOT.LAMP, UP, [0.9, 0.9, 0.8, 0.8]);
        }
        { // the docked sub: a rounded hull peeking above the water with an acrylic bubble and a nav lamp (a half ellipsoid by rings)
          const dome = (rx: number, ry: number, h: number, z0: number, slot: number, rows: number) => {
            for (let rr = 0; rr < rows; rr++) {
              const a0 = (rr / rows) * (Math.PI / 2), a1 = ((rr + 1) / rows) * (Math.PI / 2);
              for (let i = 0; i < 16; i++) {
                const th0 = (i / 16) * Math.PI * 2, th1 = ((i + 1) / 16) * Math.PI * 2, q = (a: number, th: number): V3 => pt(rx * Math.cos(a) * Math.cos(th), ry * Math.cos(a) * Math.sin(th), z0 + h * Math.sin(a));
                const nm = dir(Math.cos((th0 + th1) / 2), Math.sin((th0 + th1) / 2), 0.6), lit = 0.85 + 0.2 * Math.sin(a1);
                T.face([q(a0, th0), q(a0, th1), q(a1, th1), q(a1, th0)], slot, nm, [0.9, 0.9, lit, lit]);
              }
            }
          };
          dome(0.11, 0.08, 0.05, ZW, SLOT.TRIM, 2); // the hull
          dome(0.055, 0.05, 0.045, ZW + 0.035, SLOT.GLASS, 2); // the bubble
          K.prism(p[0] + 0.08, p[1] + 0.02, 0.016, (ZW + 0.04) / FH, (ZW + 0.075) / FH, SLOT.LAMP, 0.008, 1);
        }
      } else if (PAD) {
        // A pad light: a low dark stub with a warm lamp (the Red Dust pad lights).
        post(K, p[0], p[1], DECK_Z, DECK_Z + 0.07, 0.05, 0.045, SLOT.DARK, PN + 1, 2);
        K.prism(p[0], p[1], 0.05, DECK_Z + 0.07, DECK_Z + 0.1, SLOT.LAMP, 0.015, 1);
      } else if (look?.plain) {
        // A thick mooring post wrapped in rope, a stub of a second one beside it.
        post(K, p[0], p[1], DECK_Z, DECK_Z + 0.2, 0.065, 0.055, SLOT.DARK, PN + 1, 2);
        K.prism(p[0], p[1], 0.07, DECK_Z + 0.08, DECK_Z + 0.12, SLOT.TIMBER, 0.02, 1);
        if (look.crane && (a || b) && (o.seed + k) % 3 !== 1) {
          const base = a ? mt(0.38, 0, 0) : mt(0, 0.38, 0), d = a ? dir(-1, 0) : dir(0, -1), l = Math.hypot(d[0], d[1]) || 1;
          crane(K, base[0], base[1], d[0] / l, d[1] / l, PN + 1);
        }
      } else if ((o.endVar >> k) & 1) {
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
  append(T, H);
  T.pos.push(...K2.pos); T.slot.push(...K2.slot); T.shade.push(...K2.shade); T.nrm.push(...K2.nrm); T.fad.push(...K2.fad); T.hasN ||= K2.hasN;
  return posts;
}

const append = (T: Tris, H: Tris): void => { T.pos.push(...H.pos); T.slot.push(...H.slot); T.shade.push(...H.shade); T.nrm.push(...H.nrm); T.fad.push(...H.fad); T.hasN ||= H.hasN; };

/**
 * Cloudrest's docks are held from the island and the air, never from below. Per pier quadrant: a girder and a cross beam under the planks, now and then a rope with a tassel or a lantern; where a neighbouring
 * corner is land, a curved timber bracket braces from under the deck back into the island's rock; a `hang` vertex (out over open cloud) hangs on ropes from small striped lift balloons, at the round outer
 * corners of an end and along both sides of a run. Heights are metres.
 */
function hungQuadrant(K: Kit, at: (u: number, t: number, z: number) => V3, a: boolean, b: boolean, k: number, s: States, o: PierOpts): void {
  const Z = DECK_Z - SLAB, far = !!o.lod, id = o.seed * 7 + k, m = 2 / QUAD; // (m: metres to quadrant units)
  const arm = (i: number) => (l: number, c: number, z: number) => (i === 0 ? at(l, c, z) : at(c, l, z));
  const arms = [...(a ? [arm(0)] : []), ...(b ? [arm(1)] : [])];
  if (!far) arms.forEach((f, i) => {
    bar(K, f(0, HQ * 0.72, Z - 0.02), f(1, HQ * 0.72, Z - 0.02), 0.035, 0.04, SLOT.TIMBER, 0.85, 4); // girder
    bar(K, f(0.55, 0, Z - 0.045), f(0.55, HQ + 0.06, Z - 0.045), 0.04, 0.035, SLOT.TIMBER, 1, 4); // cross beam, its end standing proud
    const h = rnd(id, 51 + i);
    if (h > 0.55) return;
    const top = f(0.55, HQ + 0.05, Z - 0.05), drop = 0.13 + 0.3 * h, end: V3 = [top[0], top[1], top[2] - drop];
    bar(K, top, end, 0.012, 0.012, SLOT.STEP, 1, 4);
    const lamp = h < 0.16;
    K.prism(end[0], end[1], lamp ? 0.035 : 0.022, end[2] - (lamp ? 0.07 : 0.055), end[2], lamp ? SLOT.LAMP : SLOT.SIGNAL, 0.012, 1);
    if (lamp) K.prism(end[0], end[1], 0.045, end[2], end[2] + 0.018, SLOT.TIMBER, 0.012, 1);
  });

  // ---- The island end: a curved bracket from under the deck back and down into the rock under the land corner.
  for (const [j, f] of [[1, arm(0)], [3, arm(1)]] as const) {
    const n = s[(k + j) % 4]!;
    if (n === 5 || n === 6 || n === 7) continue;
    const c = HQ * 0.5, pts = ([[0.04, Z], [0.55, Z - 0.1], [0.92, Z - 0.3], [1.15, Z - 0.66]] as const).map(([l, z]) => f(l, c, z));
    for (let i = 0; i + 1 < pts.length; i++) bar(K, pts[i]!, pts[i + 1]!, 0.075 + 0.012 * i, 0.075 + 0.012 * i, SLOT.TIMBER, 0.95, far ? 4 : 8);
    if (!far) bar(K, f(0.55, c, Z - 0.1), f(0.55, c, Z), 0.04, 0.04, SLOT.TIMBER, 0.9, 4);
  }

  // ---- The air end: a little striped balloon outboard of the deck, its ropes down to the rim.
  const round = !a && !b, tip = ((o.hang! >> (4 + k)) & 1) === 1;
  if (!((o.hang! >> k) & 1) || (tip ? !round : !(round || (a && !b)))) return;
  const out = HQ + 0.18 * m, H = DECK_Z + 0.78 + 0.1 * rnd(id, 57), q = out * Math.SQRT1_2;
  const [bu, bt] = round ? [q, q] : [0, out], c = at(bu, bt, H);
  const feet = round ? [0.25, Math.PI / 2 - 0.25].map((th) => at(HQ * Math.cos(th), HQ * Math.sin(th), DECK_Z)) : [at(0, HQ, DECK_Z), at(0.32, HQ, DECK_Z)];
  const neck: V3 = [c[0], c[1], H - 0.25];
  for (const p of feet) bar(K, p, neck, 0.016, 0.016, SLOT.STEP, 1, 4);
  lift(K, c[0], c[1], H, 0.21, far);
}

/**
 * A beaver dam over one quadrant (instead of the deck): a ridge of mud from the bed to just under the walking height along each arm (rounded off at an end), stuck full of peeled and barked logs and sticks
 * that cross each other, with a few big ones along the crest.
 */
function damQuadrant(K: Kit, at: (u: number, t: number, z: number) => V3, a: boolean, b: boolean, id: number, lod: boolean): void {
  const W = HQ * 1.15, TOP = DECK_Z - 0.012, prof: [number, number][] = [[0, TOP], [0.45, TOP - 0.015], [0.8, TOP - 0.09], [1, -0.02], [1.3, -0.24]]; // [across / W, z]
  const arms: ((along: number, across: number, z: number) => V3)[] = [];
  if (a) arms.push((l, c, z) => at(l, c, z));
  if (b) arms.push((l, c, z) => at(c, l, z));
  for (const arm of arms) for (let i = 0; i + 1 < prof.length; i++) {
    const [c0, z0] = prof[i]!, [c1, z1] = prof[i + 1]!, sh = i < 2 ? 0.9 : i < 3 ? 0.75 : 0.55;
    for (const side of [-1, 1]) { const p = arm(0, side * c0 * W, z0), q = arm(1, side * c0 * W, z0), r = arm(1, side * c1 * W, z1), s = arm(0, side * c1 * W, z1), o = arm(0, side, 0), m = arm(0, 0, 0); K.quad(p, q, r, s, SLOT.TIMBER, [o[0] - m[0], o[1] - m[1], 0.6], [sh * 0.7, sh * 0.7, sh * 0.6, sh * 0.6]); }
  }
  if (!(a && b)) { // (the round end, or the outside of a single arm)
    const N = lod ? 6 : 12;
    for (let i = 0; i + 1 < prof.length; i++) for (let j = 0; j < N; j++) {
      const [c0, z0] = prof[i]!, [c1, z1] = prof[i + 1]!, th0 = (j / N) * Math.PI * 2, th1 = ((j + 1) / N) * Math.PI * 2;
      if (a && Math.cos((th0 + th1) / 2) > 0.1) continue;
      if (b && Math.sin((th0 + th1) / 2) > 0.1) continue;
      const v = (c: number, th: number, z: number) => at(c * W * Math.cos(th), c * W * Math.sin(th), z), o = v(1, (th0 + th1) / 2, 0), m = at(0, 0, 0), sh = i < 2 ? 0.9 : 0.65;
      K.quad(v(c0, th0, z0), v(c0, th1, z0), v(c1, th1, z1), v(c1, th0, z1), SLOT.TIMBER, [o[0] - m[0], o[1] - m[1], 0.6], [sh * 0.65, sh * 0.65, sh * 0.65, sh * 0.65]);
    }
  }
  const n = lod ? 14 : 58; // (a heap of sticks and mud: they stick out on every side)
  for (const [ai, arm] of arms.entries()) for (let i = 0; i < n; i++) {
    const h = (j: number) => rnd(id + ai * 997, i * 13 + j), l = h(1), crest = i % 5 === 0, c = (crest ? (h(2) - 0.5) * 0.7 : (h(2) - 0.5) * 2.3) * W, z = crest ? TOP - 0.005 : TOP - 0.02 - 0.22 * Math.abs(c / W) ** 2 * h(3);
    const along = 0.2 + 0.2 * h(4), turn = (i % 2 ? 1 : -1) * (crest ? 0.3 + 0.5 * h(5) : 0.6 + 1.0 * h(5)), dl = (Math.cos(turn) * along) / 2, dc = (Math.sin(turn) * along) / 2, w = (crest ? 0.045 : 0.018 + 0.016 * h(6)) * (lod ? 1.5 : 1);
    const A = arm(Math.max(0, l - dl), c - dc * 1.5, z - 0.035 * h(7)), B = arm(Math.min(1, l + dl), c + dc * 1.5, z + 0.075 * h(8));
    K.beam(A, B, [0, 0, 1], w, w, i % 6 === 1 ? SLOT.PLANK : SLOT.TIMBER, 0.75 + 0.7 * h(9), w * 0.45);
  }
}

/** Template of a pier cell alone (tests). */
export function pierTemplate(s: States, o: PierOpts): Template {
  const T = new Tris();
  const posts = pierLayer(T, s, o);
  const t = T.done();
  t.posts = posts;
  return t;
}

/** A timber jib crane on a deck (HM quays): a mast, a jib leaning out over the water on a brace, a rope with a hook and a hanging crate, a crate and a barrel at its foot. (x, y) the foot, (ox, oy) the unit direction to the water. */
function crane(K: Kit, x: number, y: number, ox: number, oy: number, n: number): void {
  const H = DECK_Z + 0.5, sx = -oy, sy = ox;
  post(K, x, y, DECK_Z, H, 0.045, 0.036, SLOT.TIMBER, n, 2);
  const jx = x + ox * 0.4, jy = y + oy * 0.4;
  bar(K, [x, y, H - 0.05], [jx, jy, H + 0.06], 0.045, 0.045, SLOT.TIMBER, 1, 8, 0.4);
  bar(K, [x, y, DECK_Z + 0.26], [x + ox * 0.24, y + oy * 0.24, H + 0.02], 0.03, 0.03, SLOT.TIMBER, 0.95, 4, 0.2);
  bar(K, [jx, jy, H + 0.05], [jx, jy, DECK_Z + 0.22], 0.014, 0.014, SLOT.RIB, 1, 4, 0.2);
  K.prism(jx, jy, 0.04, DECK_Z + 0.12, DECK_Z + 0.22, SLOT.PLANK, 0.012, 1);
  K.prism(x + ox * 0.12 + sx * 0.13, y + oy * 0.12 + sy * 0.13, 0.05, DECK_Z, DECK_Z + 0.1, SLOT.PLANK, 0.012, 1);
  post(K, x - ox * 0.06 - sx * 0.13, y - oy * 0.06 - sy * 0.13, DECK_Z, DECK_Z + 0.1, 0.045, 0.04, SLOT.TIMBER, n, 2);
}
/** A fish-drying rack (FF): two A-frames of crossed legs carry one pole, split cod hang in pale pairs from it (reads as a rack, not a balustrade: no vertical bars standing on the deck). */
function rack(K: Kit, at: (u: number, t: number) => V3, t: number, n: number): void {
  const top = DECK_Z + 0.4, UPV: V3 = [0, 0, 1];
  for (const u of [0.2, 0.8]) {
    const m = at(u, t), l = at(u, t - 0.07), r = at(u, t + 0.07);
    K.beam([l[0], l[1], DECK_Z], [m[0], m[1], top + 0.02], UPV, 0.022, 0.022, SLOT.DARK, 1, 0.004);
    K.beam([r[0], r[1], DECK_Z], [m[0], m[1], top + 0.02], UPV, 0.022, 0.022, SLOT.DARK, 1, 0.004);
  }
  const a = at(0.17, t), b = at(0.83, t);
  K.beam([a[0], a[1], top], [b[0], b[1], top], UPV, 0.03, 0.03, SLOT.DARK, 1, 0.006);
  for (let i = 0; i < 5; i++) for (const d of [-0.016, 0.016]) { const p = at(0.28 + i * 0.11, t + d); K.prism(p[0], p[1], 0.02, top - 0.17, top - 0.012, SLOT.TRIM, 0.008, 1.1); }
  void n;
}
/** A small faering (FF) moored beside the deck: a pointed lens hull in plan, planked outside and inside, a stem post at each end, lying along the strip at t = `t` (quadrant units). */
function moored(K: Kit, at: (u: number, t: number, z: number) => V3, t: number): void {
  const ST = 8, RING = 5, rows: V3[][] = [];
  const wd = (s: number) => 0.09 * Math.pow(Math.sin(Math.PI * (0.04 + 0.92 * s)), 0.75);
  for (let i = 0; i <= ST; i++) {
    const s = i / ST, u = 0.18 + 0.6 * s, w = wd(s), rim = -0.005 + 0.03 * Math.pow(2 * s - 1, 2), row: V3[] = [];
    for (let j = 0; j <= RING; j++) { const a = (j / RING) * Math.PI, c = Math.cos(a), sn = Math.sin(a); row.push(at(u, t + w * c, rim - sn * 0.06)); }
    rows.push(row);
  }
  for (let i = 0; i < ST; i++) for (let j = 0; j < RING; j++) {
    const A = rows[i]![j]!, B = rows[i + 1]![j]!, C = rows[i + 1]![j + 1]!, D = rows[i]![j + 1]!, c: V3 = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2, (A[2] + C[2]) / 2];
    const out: V3 = [c[0] - (rows[i]![0]![0] + rows[i]![RING]![0]) / 2, c[1] - (rows[i]![0]![1] + rows[i]![RING]![1]) / 2, -0.05];
    K.quad(A, B, C, D, j % 2 ? SLOT.DARK : SLOT.GARAGE, out, [0.9, 0.9, 0.8, 0.8]);
  }
  // Inside: a plank floor strip, and curved stem posts.
  const f0 = at(0.26, t, -0.012), f1 = at(0.7, t, -0.012), g0 = at(0.26, t + 0.03, -0.012), g1 = at(0.7, t + 0.03, -0.012), h0 = at(0.26, t - 0.03, -0.012), h1 = at(0.7, t - 0.03, -0.012);
  K.quad(h0, h1, g1, g0, SLOT.PLANK, [0, 0, 1]);
  void f0; void f1;
  for (const u of [0.17, 0.79]) { const p = at(u, t, 0.0), q = at(u + (u < 0.5 ? -0.02 : 0.02), t, 0.07); bar(K, p, q, 0.022, 0.022, SLOT.GARAGE, 1, 4, 0.2); }
}
