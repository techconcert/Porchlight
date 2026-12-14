import { QUAD } from '../../../config';
import { P, type Tris } from '../../../modules/kit';
import type { States } from '../../../modules/select';

/**
 * Rounded building outlines (issue #28). The plan of a building follows the grid: walls, plinth, eave and roof edge meet at the cell centre in a hard
 * corner. One map of the cell plane, applied to every vertex the cell holds (walls, posts, roofs, rims, rails, openings alike), makes that corner a
 * real arc, so every layer of the building follows the same outline and the facade parts stay where they are.
 *
 * The map works in the frame of the rounded quadrant (x, y >= 0 inside it; the cell centre is the origin). Points with x, y < r move radially about
 * the arc centre (r, r) from the square rings (Chebyshev radius) to circles: the corner at the cell centre becomes an arc of radius r, every offset
 * curve of the outline (plinth, eave, coping) a concentric arc. Everything with x >= r or y >= r stays, so the straight walls and the cell borders keep
 * their place and neighbouring cells meet exactly; a fade keeps the far side of the cell fixed too (it matters at inner corners, where the rest of the cell is building).
 */
export let ROUND_R = 0.6; // arc radius in metres (live binding: a world with squarer houses sets it once at load)
export const setRoundR = (r: number): void => { ROUND_R = r; };
/** The map is full strength up to F0 (metres of ring radius) beyond the arc and gone at F1: a building keeps its far side nearly still, the paving round a corner needs the kerb strip (about 0.35 m) inside it. */
export type Fade = readonly [number, number];
export const FADE_BUILDING: Fade = [0.15, 0.5], FADE_GROUND: Fade = [0.4, 0.9];
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The corner of the cell whose quadrant is rounded at the cell centre, or -1: a lone solid corner (convex outline) or a lone free one (inner corner). Walls decide first, roofs second. */
export function roundQuadrant(c: States): number {
  for (const lvl of [2, 1]) {
    const hit = [0, 1, 2, 3].filter((k) => c[k]! >= lvl);
    if (hit.length === 1) return hit[0]!;
    if (hit.length === 3) return [0, 1, 2, 3].find((k) => c[k]! < lvl)!;
  }
  return -1;
}

/** The map in the local frame: new position and Jacobian [a b; c d] (rows = new x, new y). */
function phi(x: number, y: number, r: number, fade: Fade = FADE_BUILDING): { x: number; y: number; J: [number, number, number, number] } {
  const qx = r - x, qy = r - y;
  if (qx <= 0 || qy <= 0) return { x, y, J: [1, 0, 0, 1] };
  const e = 1e-4, at = (u: number, v: number): [number, number] => {
    const ax = r - u, ay = r - v;
    if (ax <= 0 || ay <= 0) return [u, v];
    const m = Math.max(ax, ay), n = Math.hypot(ax, ay), w = 1 - sstep(r + fade[0], r + fade[1], m), k = 1 + w * (m / n - 1);
    return [r - ax * k, r - ay * k];
  };
  const [p0, p1] = at(x, y), [ax, ay] = at(x + e, y), [bx, by] = at(x - e, y), [cx, cy] = at(x, y + e), [dx, dy] = at(x, y - e);
  return { x: p0, y: p1, J: [(ax - bx) / (2 * e), (cx - dx) / (2 * e), (ay - by) / (2 * e), (cy - dy) / (2 * e)] };
}

/**
 * Round the corner of quadrant `k` in place. Triangles in the strip the map moves are bisected until their horizontal edges are at most `h` metres
 * (the arc then has a few segments per tile row), then every vertex is mapped, smooth normals with the inverse transpose of the map's Jacobian.
 */
export function roundCorner(T: Tris, k: number, r: number, h: number, fade: Fade = FADE_BUILDING, tangent = false): void {
  const FADE1 = fade[1];
  const sx = P[k]![0] > 0.5 ? 1 : -1, sy = P[k]![1] > 0.5 ? 1 : -1;
  const pos: number[] = [], slot: number[] = [], shade: number[] = [], nrm: number[] = [], fad: number[] = [];
  type V = { p: number[]; s: number; n: number[]; f: number[] };
  const vert = (i: number): V => ({ p: T.pos.slice(i * 3, i * 3 + 3), s: T.shade[i]!, n: T.nrm.slice(i * 3, i * 3 + 3), f: T.fad.slice(i * 4, i * 4 + 4) });
  // Local metric coordinates of a vertex (metres from the cell centre, towards the quadrant).
  const lx = (v: V) => (v.p[0]! - 0.5) * QUAD * sx;
  const ly = (v: V) => (v.p[1]! - 0.5) * QUAD * sy;
  const mix = (a: V, b: V, t = 0.5): V => {
    const lp = (x: number, y: number) => x + (y - x) * t;
    const n = a.n.map((x, i) => lp(x, b.n[i]!)), l0 = lp(Math.hypot(a.n[0]!, a.n[1]!, a.n[2]!), Math.hypot(b.n[0]!, b.n[1]!, b.n[2]!)), l1 = Math.hypot(n[0]!, n[1]!, n[2]!);
    return { p: a.p.map((x, i) => lp(x, b.p[i]!)), s: lp(a.s, b.s), n: l1 > 1e-9 ? n.map((x) => (x * l0) / l1) : n, f: a.f.map((x, i) => lp(x, b.f[i]!)) };
  };
  const hlen = (a: V, b: V) => Math.hypot((a.p[0]! - b.p[0]!) * QUAD, (a.p[1]! - b.p[1]!) * QUAD);
  const slab = (sl: number, len: number) => sl >= 4 && sl < 8 && Math.abs(len - 1) < 0.1; // roof slab: its normals keep their border fade data, which the map would break (it lies under the tiles anyway)
  const emit = (t: V[], sl: number) => {
    for (const v of t) {
      const x = lx(v), y = ly(v), m = phi(x, y, r, fade);
      pos.push(0.5 + (m.x * sx) / QUAD, 0.5 + (m.y * sy) / QUAD, v.p[2]!);
      shade.push(v.s);
      const nx = v.n[0]!, ny = v.n[1]!, nz = v.n[2]!, len = Math.hypot(nx, ny, nz);
      if (len < 1e-9 || slab(sl, len) || (m.J[0] === 1 && m.J[1] === 0 && m.J[2] === 0 && m.J[3] === 1)) nrm.push(nx, ny, nz);
      else {
        const [a, b, c, d] = m.J, det = a * d - b * c || 1e-9, ux = nx * sx, uy = ny * sy;
        const hx = ((d * ux - c * uy) / det) * sx, hy = ((-b * ux + a * uy) / det) * sy, l = Math.hypot(hx, hy, nz) || 1;
        nrm.push((hx / l) * len, (hy / l) * len, (nz / l) * len);
      }
      fad.push(...v.f);
    }
    slot.push(sl);
  };
  // An edge is cut when it touches the strip the map moves: at its midpoint while it is longer than `h`, or (`tangent`, the far copy) once where it crosses the line the arc starts on,
  // so a corner gets one vertex per arc end and the arc mid point. The cut depends on the edge alone, so triangles that share an edge always agree on it: no cracks.
  const cut = (a: V, b: V, sl: number): number => {
    const la = Math.hypot(a.n[0]!, a.n[1]!, a.n[2]!);
    const xa = lx(a), xb = lx(b), ya = ly(a), yb = ly(b);
    if (Math.min(xa, xb) >= r || Math.min(ya, yb) >= r || Math.max(Math.min(r - xa, r - xb), Math.min(r - ya, r - yb), 0) > r + FADE1) return 0;
    if (sl >= 4 && sl < 8 && Math.abs(la - 2) < 0.1 && hlen(a, b) < 0.16) return 0; // shingles are small and move whole (the big baked tiles of the coarser copies are cut)
    if (tangent) {
      const ts = [(r - xa) / (xb - xa), (r - ya) / (yb - ya)].filter((t) => t > 0.03 && t < 0.97);
      return ts.length ? Math.min(...ts) : 0;
    }
    return hlen(a, b) > (sl === 16 ? Math.max(h, 0.25) : slab(sl, la) ? Math.min(h, 0.05) : h) ? 0.5 : 0; // slot 16: the soft contact shade on the ground; the roof slab (few triangles, the base surface the roofs close over) is always cut fine
  };
  const go = (t: V[], sl: number, depth: number) => {
    let e = -1, et = 0, el = 0;
    for (let i = 0; i < 3; i++) { const u = cut(t[i]!, t[(i + 1) % 3]!, sl), l = u ? hlen(t[i]!, t[(i + 1) % 3]!) : 0; if (u && l > el) { el = l; e = i; et = u; } }
    if (e < 0 || depth > 14) return emit(t, sl);
    const a = t[e]!, b = t[(e + 1) % 3]!, c = t[(e + 2) % 3]!, m = mix(a, b, et);
    if (slab(sl, Math.hypot(a.n[0]!, a.n[1]!, a.n[2]!)) || Math.hypot(a.n[0]!, a.n[1]!, a.n[2]!) < 1e-9 || Math.hypot(b.n[0]!, b.n[1]!, b.n[2]!) < 1e-9) { m.n = [0, 0, 0]; m.f = [0, 0, 0, 0]; } // a cut slab edge gets a flat normal: the slab lies under the tiles, and its border fade data cannot be interpolated
    go([a, m, c], sl, depth + 1);
    go([m, b, c], sl, depth + 1);
  };
  const n = T.slot.length, tp = T.pos;
  for (let i = 0; i < n; i++) {
    // Most triangles lie wholly beyond the strip the map moves: copy them untouched.
    const a = i * 9, x0 = (tp[a]! - 0.5) * QUAD * sx, x1 = (tp[a + 3]! - 0.5) * QUAD * sx, x2 = (tp[a + 6]! - 0.5) * QUAD * sx, y0 = (tp[a + 1]! - 0.5) * QUAD * sy, y1 = (tp[a + 4]! - 0.5) * QUAD * sy, y2 = (tp[a + 7]! - 0.5) * QUAD * sy;
    if (Math.min(x0, x1, x2) >= r || Math.min(y0, y1, y2) >= r || Math.max(r - Math.max(x0, x1, x2), r - Math.max(y0, y1, y2), 0) > r + FADE1) {
      for (let j = 0; j < 9; j++) { pos.push(tp[a + j]!); nrm.push(T.nrm[a + j]!); }
      for (let j = 0; j < 3; j++) shade.push(T.shade[i * 3 + j]!);
      for (let j = 0; j < 12; j++) fad.push(T.fad[i * 12 + j]!);
      slot.push(T.slot[i]!);
      continue;
    }
    go([vert(i * 3), vert(i * 3 + 1), vert(i * 3 + 2)], T.slot[i]!, 0);
  }
  T.pos = pos; T.slot = slot; T.shade = shade; T.nrm = nrm; T.fad = fad;
}

/** Where the map puts the point (X, Y) of the cell (unit coordinates) when the corner of quadrant `k` is rounded (for tests that follow a line through the cell). */
export function roundUnit(k: number, X: number, Y: number): [number, number] {
  const sx = P[k]![0] > 0.5 ? 1 : -1, sy = P[k]![1] > 0.5 ? 1 : -1, m = phi((X - 0.5) * QUAD * sx, (Y - 0.5) * QUAD * sy, ROUND_R);
  return [0.5 + (m.x * sx) / QUAD, 0.5 + (m.y * sy) / QUAD];
}
