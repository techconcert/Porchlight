// Kit v2 (docs/specs/kit-v2.md, M1): one roof per building. The height field is still `roofSurface` (ridges, hips, gables, eaves of every roof corner), but every corner's patch is sampled on a regular grid, mapped into the world and WELDED to its neighbours,
// so a building's roof is ONE continuous surface whose boundary is the outline. On that surface: a slab (top, soffit, edge), shingles laid in courses that are contour bands of the height field and CLIPPED to the surface triangles (exact cuts, never clamped),
// a rim bead swept once along every boundary loop, and ridge/hip caps swept along the crease chains. Nothing here is per cell: cell borders are interior edges.
import { FLOOR_HEIGHT, QUAD } from '../../../config';
import { theme } from '../../index';
import { kit2Flag } from '../../../modules/shell/flag';
import type { RoofCellInfo, Warp } from '../../../modules/shell/roofinfo';
import { tubeSweep, type Mesh } from '../../../modules/shell';
import { roofSurface } from './roof';
import { rules } from '../rules';

/** Is the per-building roof on for the current world? (Bay only in M1.) */
export const kit2On = (): boolean => kit2Flag() && theme().id === 'bay';

type V3 = [number, number, number];
/** One output vertex: position, normal, shade (the `sh` of a template vertex: below 1 darkens a little, above 1 lightens). */
export interface RV { p: V3; n: V3; s: number }
export interface RoofGeo { tris: [RV, RV, RV][] }

const RM = rules.roofRise * FLOOR_HEIGHT;
const GRID_N = [6, 4, 3]; // samples per quadrant side at tier 0, 1, 2
const SLAB_DROP = 0.012, SOFFIT = 0.05;
const STYLE = [
  { w: 0.15, tt: 0.03, gap: 0.09, tone: 0.95, tj: 0.22 }, // scallop
  { w: 0.125, tt: 0.026, gap: 0.07, tone: 0.95, tj: 0.18 }, // square slate
  { w: 0.2, tt: 0.036, gap: 0.09, tone: 0.8, tj: 0.26 }, // shake
] as const;
const COURSE = 0.115; // metres along the slope
const CAP_R = 0.045;
// Eave and verge: one rounded fascia section (outward a, up b from the surface edge) swept along every boundary loop. Radius 0.04 = the spec's small radius; it sticks 0.04 past the clip line, so with the 0.055 surface overhang the eave reaches about 0.095.
const FA = [-0.04, 0.04], FB = [-0.065, 0.04], FR = 0.04;

const hash2 = (a: number, b: number): number => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35); h ^= h >>> 13; h = Math.imul(h, 0x27d4eb2f); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Rounded-rectangle section of the fascia: points (a outward, b up) with their section normals, counter-clockwise when seen along the loop direction. */
function fasciaProfile(seg: number): { a: number; b: number; na: number; nb: number }[] {
  const out: { a: number; b: number; na: number; nb: number }[] = [];
  // corners in order: outer-top, inner-top, inner-bottom, outer-bottom (a: out is +, b: up is +)
  const C: [number, number, number, number][] = [[FA[1]! - FR, FB[1]! - FR, 0, 90], [FA[0]! + FR, FB[1]! - FR, 90, 180], [FA[0]! + FR, FB[0]! + FR, 180, 270], [FA[1]! - FR, FB[0]! + FR, 270, 360]];
  for (const [ca, cb, d0, d1] of C) for (let k = 0; k <= seg; k++) { const t = ((d0 + ((d1 - d0) * k) / seg) * Math.PI) / 180; out.push({ a: ca + Math.cos(t) * FR, b: cb + Math.sin(t) * FR, na: Math.cos(t), nb: Math.sin(t) }); }
  return out;
}

/** The welded surface of one building. */
export interface Surf { pos: V3[]; hl: number[]; tris: [number, number, number][]; style: number[]; }

/** Sample every roof corner of the building and weld the patches into one indexed surface (triangles face up). */
export function weldSurface(cells: readonly RoofCellInfo[], warps: readonly Warp[], tier: number): Surf {
  const pos: V3[] = [], hl: number[] = [], tris: [number, number, number][] = [], style: number[] = [], key = new Map<string, number>(), out = [0, 0, 0], N = GRID_N[tier]!;
  cells.forEach((c, ci) => {
    for (let k = 0; k < 4; k++) {
      if (c.canon[k] !== 1 || ((c.terr >> k) & 1) || (c.use !== undefined && !((c.use >> k) & 1))) continue;
      const S = roofSurface(c.canon as never, k, c.gable, c.terr, c.rise, { valley: c.valley, shoulder: c.shoulder, tower: c.tower, prof: c.prof, half: c.half, wide: c.wide, bell: c.bell });
      const nS = Math.max(1, Math.round(S.sMax * N)), nT = Math.max(1, Math.round(S.tMax * N)), id: number[][] = [];
      for (let a = 0; a <= nS; a++) {
        id.push([]);
        for (let b = 0; b <= nT; b++) {
          const s = (a / nS) * S.sMax, t = (b / nT) * S.tMax, [x, y] = S.xy(s, t), h = S.h(s, t);
          warps[ci]!(x / QUAD, y / QUAD, h / FLOOR_HEIGHT, out);
          const kk = `${Math.round(out[0]! * 1e5)},${Math.round(out[2]! * 1e5)}`;
          let v = key.get(kk);
          if (v === undefined) { v = pos.length; pos.push([out[0]!, out[1]!, out[2]!]); hl.push(h); key.set(kk, v); }
          id[a]!.push(v);
        }
      }
      const sty = Math.min(2, c.shingle[k] ?? 0);
      const add = (p: number, q: number, r: number) => {
        if (p === q || q === r || p === r) return;
        const A = pos[p]!, B = pos[q]!, C = pos[r]!, n = cross(sub(B, A), sub(C, A));
        if (Math.hypot(n[0], n[1], n[2]) < 1e-9) return;
        tris.push(n[1] >= 0 ? [p, q, r] : [p, r, q]); style.push(sty);
      };
      for (let a = 0; a < nS; a++) for (let b = 0; b < nT; b++) { add(id[a]![b]!, id[a + 1]![b]!, id[a + 1]![b + 1]!); add(id[a]![b]!, id[a + 1]![b + 1]!, id[a]![b + 1]!); }
    }
  });
  return { pos, hl, tris, style };
}

/** Smooth normal per triangle corner: face normals of the triangles around a vertex that are within 40 degrees of this face are averaged (creases at ridges and hips stay sharp). */
function cornerNormals(s: Surf): { fn: V3[]; cn: V3[][] } {
  const fn = s.tris.map(([a, b, c]) => unit(cross(sub(s.pos[b]!, s.pos[a]!), sub(s.pos[c]!, s.pos[a]!))));
  const around: number[][] = s.pos.map(() => []);
  s.tris.forEach((t, i) => { for (const v of t) around[v]!.push(i); });
  const cn = s.tris.map((t, i) => t.map((v) => { let x = 0, y = 0, z = 0; for (const j of around[v]!) if (dot(fn[i]!, fn[j]!) > 0.766) { x += fn[j]![0]; y += fn[j]![1]; z += fn[j]![2]; } return unit([x, y, z]); }));
  return { fn, cn };
}

/** Flat vertices of a clipped tile polygon: x y z u hl nx ny nz. */
type TV = number[];
const lerpV = (a: TV, b: TV, t: number): TV => a.map((x, i) => x + (b[i]! - x) * t);
/** A convex tile polygon; `e[k]` flags the edge arriving at vertex k: 0 = mesh or hidden edge, 1 = tile edge (gets a step face). */
interface Poly { v: TV[]; e: number[] }
/** Keep the part of the convex polygon with field `f` >= val (ge) or <= val. Exact cut: the new vertices lie on the line; the cut edge carries `flag`. */
function clip(P: Poly, f: number, val: number, ge: boolean, flag: number): Poly {
  const v: TV[] = [], e: number[] = [], n = P.v.length, inside = (x: TV) => (ge ? x[f]! >= val : x[f]! <= val);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, p = P.v[i]!, q = P.v[j]!, pi = inside(p), qi = inside(q), fq = P.e[j]!;
    if (pi && qi) { v.push(q); e.push(fq); }
    else if (pi !== qi) {
      const x = lerpV(p, q, (val - p[f]!) / (q[f]! - p[f]!)); x[f] = val;
      if (qi) { v.push(x); e.push(flag); v.push(q); e.push(fq); } else { v.push(x); e.push(fq); }
    }
  }
  return { v, e };
}

/** Roof planes: triangles grouped by the direction of their contour lines (flood fill; a neighbour joins when its contour direction is within 10 degrees of the seed's). */
function regions(s: Surf): { reg: Int32Array; dir: [number, number][] } {
  const T = s.tris.length, g: [number, number][] = [], reg = new Int32Array(T).fill(-1), dir: [number, number][] = [];
  for (const [a, b, c] of s.tris) {
    const A = s.pos[a]!, B = s.pos[b]!, C = s.pos[c]!, e1: [number, number] = [B[0] - A[0], B[2] - A[2]], e2: [number, number] = [C[0] - A[0], C[2] - A[2]], d1 = s.hl[b]! - s.hl[a]!, d2 = s.hl[c]! - s.hl[a]!, det = e1[0] * e2[1] - e1[1] * e2[0] || 1e-12;
    const gx = (d1 * e2[1] - d2 * e1[1]) / det, gz = (e1[0] * d2 - e2[0] * d1) / det, l = Math.hypot(gx, gz);
    g.push(l < 0.08 ? [0, 0] : [-gz / l, gx / l]);
  }
  const edge = new Map<number, number[]>(), V = s.pos.length;
  s.tris.forEach((t, i) => { for (let k = 0; k < 3; k++) { const a = t[k]!, b = t[(k + 1) % 3]!, e = Math.min(a, b) * V + Math.max(a, b); (edge.get(e) ?? edge.set(e, []).get(e)!).push(i); } });
  for (let i = 0; i < T; i++) {
    if (reg[i]! >= 0 || (g[i]![0] === 0 && g[i]![1] === 0)) continue;
    const id = dir.length, seed = g[i]!; dir.push(seed); reg[i] = id;
    const stack = [i];
    while (stack.length) {
      const t = s.tris[stack.pop()!]!;
      for (let k = 0; k < 3; k++) {
        const a = t[k]!, b = t[(k + 1) % 3]!;
        for (const j of edge.get(Math.min(a, b) * V + Math.max(a, b))!) if (reg[j]! < 0 && Math.abs(g[j]![0] * seed[0] + g[j]![1] * seed[1]) > 0.985) { reg[j] = id; stack.push(j); }
      }
    }
  }
  return { reg, dir };
}

/** Welded boundary loops (vertex index lists, in triangle direction) of the surface. */
function boundaryLoops(s: Surf): number[][] {
  const cnt = new Map<string, number>(), V = s.pos.length;
  for (const t of s.tris) for (let k = 0; k < 3; k++) { const a = t[k]!, b = t[(k + 1) % 3]!, e = Math.min(a, b) * V + Math.max(a, b); cnt.set(`${e}`, (cnt.get(`${e}`) ?? 0) + 1); }
  const next = new Map<number, number[]>();
  for (const t of s.tris) for (let k = 0; k < 3; k++) { const a = t[k]!, b = t[(k + 1) % 3]!; if (cnt.get(`${Math.min(a, b) * V + Math.max(a, b)}`) === 1) (next.get(a) ?? next.set(a, []).get(a)!).push(b); }
  const loops: number[][] = [];
  for (const [start] of next) {
    while (next.get(start)?.length) {
      const loop = [start]; let cur = start;
      for (;;) { const n = next.get(cur)?.pop(); if (n === undefined || n === start) break; loop.push(n); cur = n; }
      if (loop.length >= 3) loops.push(loop);
    }
  }
  return loops;
}

/** Crease chains (ridges and hips: convex edges whose faces differ by more than 20 degrees), as polylines of vertex indices, and the junction vertices where three or more meet. */
function creaseChains(s: Surf, fn: V3[]): { chains: number[][]; hubs: number[] } {
  const V = s.pos.length, faces = new Map<number, number[]>();
  s.tris.forEach((t, i) => { for (let k = 0; k < 3; k++) { const a = t[k]!, b = t[(k + 1) % 3]!, e = Math.min(a, b) * V + Math.max(a, b); (faces.get(e) ?? faces.set(e, []).get(e)!).push(i); } });
  const adj = new Map<number, number[]>();
  for (const [e, f] of faces) {
    if (f.length !== 2 || dot(fn[f[0]!]!, fn[f[1]!]!) > 0.94) continue;
    const a = Math.floor(e / V), b = e % V, t2 = s.tris[f[1]!]!, opp = t2.find((v) => v !== a && v !== b)!;
    if (dot(fn[f[0]!]!, sub(s.pos[opp]!, s.pos[a]!)) > -1e-6) continue; // concave: a valley, no cap
    (adj.get(a) ?? adj.set(a, []).get(a)!).push(b); (adj.get(b) ?? adj.set(b, []).get(b)!).push(a);
  }
  const used = new Set<string>(), chains: number[][] = [], hubs: number[] = [];
  const ek = (a: number, b: number) => `${Math.min(a, b)},${Math.max(a, b)}`;
  for (const [v, n] of adj) if (n.length >= 3) hubs.push(v);
  const walk = (start: number, first: number) => {
    const chain = [start]; let prev = start, cur = first; used.add(ek(start, first));
    for (;;) {
      chain.push(cur);
      const nx = adj.get(cur)!;
      if (nx.length !== 2) break;
      const nn = nx[0] === prev ? nx[1]! : nx[0]!;
      if (used.has(ek(cur, nn))) break;
      used.add(ek(cur, nn)); prev = cur; cur = nn;
    }
    chains.push(chain);
  };
  for (const [v, n] of adj) if (n.length !== 2) for (const m of n) if (!used.has(ek(v, m))) walk(v, m);
  for (const [v, n] of adj) for (const m of n) if (!used.has(ek(v, m))) walk(v, m); // closed rings
  return { chains, hubs };
}

/** Area-weighted smooth normals of an indexed mesh. */
function meshVerts(m: Mesh): V3[] {
  const n: V3[] = Array.from({ length: m.vertexCount }, () => [0, 0, 0]);
  for (let i = 0; i < m.idx.length; i += 3) {
    const a = m.idx[i]!, b = m.idx[i + 1]!, c = m.idx[i + 2]!, P = (j: number): V3 => [m.pos[j * 3]!, m.pos[j * 3 + 1]!, m.pos[j * 3 + 2]!], f = cross(sub(P(b), P(a)), sub(P(c), P(a)));
    for (const j of [a, b, c]) { n[j]![0] += f[0]; n[j]![1] += f[1]; n[j]![2] += f[2]; }
  }
  return n.map(unit);
}

/**
 * The roof of one building at a tier (0 full, 1 mid, 2 far).
 * `warps[i]` maps the canonical points of cell i into the world.
 */
export function buildRoof(cells: readonly RoofCellInfo[], warps: readonly Warp[], tier: number, seed = 0): RoofGeo {
  const surf = weldSurface(cells, warps, tier), tris: [RV, RV, RV][] = [];
  if (!surf.tris.length) return { tris };
  const { fn, cn } = cornerNormals(surf);
  const zr = (h: number) => 0.8 + 0.2 * Math.pow(Math.min(1, Math.max(0, h / RM)), 0.6);
  const rv = (p: V3, n: V3, s: number): RV => ({ p, n, s });
  const push = (a: RV, b: RV, c: RV, hint: V3) => { const g = cross(sub(b.p, a.p), sub(c.p, a.p)); if (g[0] * g[0] + g[1] * g[1] + g[2] * g[2] < 1e-14) return; tris.push(dot(g, hint) >= 0 ? [a, b, c] : [a, c, b]); };

  // Far tier: the surface itself with a baked tone.
  if (tier === 2) {
    surf.tris.forEach((t, i) => push(...(t.map((v, k) => rv(surf.pos[v]!, cn[i]![k]!, 0.86 * zr(surf.hl[v]!))) as [RV, RV, RV]), [0, 1, 0]));
    return { tris };
  }

  // Slab: top a little under the tiles, soffit under the overhang, edge wall along every boundary loop (shared vertices: no seam).
  surf.tris.forEach((t, i) => {
    push(...(t.map((v, k) => rv([surf.pos[v]![0], surf.pos[v]![1] - SLAB_DROP, surf.pos[v]![2]], cn[i]![k]!, 0.3 * zr(surf.hl[v]!))) as [RV, RV, RV]), fn[i]!);
    push(...(t.map((v) => rv([surf.pos[v]![0], surf.pos[v]![1] - SOFFIT, surf.pos[v]![2]], [0, -1, 0], 0.5)) as [RV, RV, RV]), [0, -1, 0]);
  });
  const loops = boundaryLoops(surf);
  for (const L of loops) for (let i = 0; i < L.length; i++) {
    const a = surf.pos[L[i]!]!, b = surf.pos[L[(i + 1) % L.length]!]!, o = unit(cross(sub(b, a), [0, 1, 0]));
    const A = rv([a[0], a[1] - SLAB_DROP, a[2]], o, 0.6), B = rv([b[0], b[1] - SLAB_DROP, b[2]], o, 0.6), C = rv([b[0], b[1] - SOFFIT, b[2]], o, 0.5), D = rv([a[0], a[1] - SOFFIT, a[2]], o, 0.5);
    push(A, B, C, o); push(A, C, D, o);
  }

  // Shingles: courses are bands of the height field (straight, parallel to the eave on every face), columns run along the contours of each roof plane. Every triangle is clipped exactly; each tile is a polygon with a thickness step on its tile edges and chamfered (rounded) lower corners.
  const { reg, dir } = regions(surf), kV = Math.hypot(RM, QUAD * 0.5) / RM; // metres along the slope per metre of height, for the typical pitch
  const mid = tier === 1, mul = mid ? 2 : 1;
  const org = dir.map((d, r) => { let m = Infinity; surf.tris.forEach((t, i) => { if (reg[i] === r) for (const v of t) m = Math.min(m, surf.pos[v]![0] * d[0] + surf.pos[v]![2] * d[1]); }); return m; });
  surf.tris.forEach((t, i) => {
    const r = reg[i]!; if (r < 0) return;
    const st = STYLE[surf.style[i]!]!, d = dir[r]!, dH = (COURSE * mul) / kV, w = st.w * mul, gh = fn[i]!;
    const poly0: Poly = { v: t.map((v, k) => [surf.pos[v]![0], surf.pos[v]![1], surf.pos[v]![2], surf.pos[v]![0] * d[0] + surf.pos[v]![2] * d[1] - org[r]!, surf.hl[v]!, ...cn[i]![k]!, 0, 0]), e: [0, 0, 0] };
    const hs = poly0.v.map((p) => p[4]!), c0 = Math.floor(Math.min(...hs) / dH), c1 = Math.floor(Math.max(...hs) / dH);
    for (let c = c0; c <= c1; c++) {
      const band = clip(clip(poly0, 4, c * dH, true, 1), 4, (c + 1) * dH, false, 0);
      if (band.v.length < 3) continue;
      const off = (((c % 2) + 2) % 2) * 0.5 * w, us = band.v.map((p) => p[3]!), j0 = Math.floor((Math.min(...us) - off) / w), j1 = Math.floor((Math.max(...us) - off) / w);
      for (let j = j0; j <= j1; j++) {
        const u0 = j * w + off, g = st.gap * w * 0.5, uL = u0 + g, uR = u0 + w - g;
        let frag = clip(clip(band, 3, uL, true, 1), 3, uR, false, 1);
        if (frag.v.length < 3) continue;
        if (!mid) { // rounded lower corners: two chamfer cuts, linear in (u, v) so they are exact on the triangle
          const ch = Math.min(0.045, 0.3 * (uR - uL)), vB = c * COURSE;
          for (const p of frag.v) { const vv = p[4]! * kV - vB; p[8] = p[3]! - uL + vv; p[9] = uR - p[3]! + vv; }
          frag = clip(clip(frag, 8, ch, true, 1), 9, ch, true, 1);
          if (frag.v.length < 3) continue;
        }
        const hr = hash2(r * 977 + c * 31 + seed, j + 4001), hq = hash2(c * 131 + seed, j * 17 + r), tone = st.tone * (1 + (hr - 0.5) * st.tj), lift = st.tt * (0.75 + 0.5 * hq), tilt = (hash2(j * 53 + seed, c + r * 7) - 0.5) * 0.016;
        const top = (c + 1) * dH, vs = frag.v.map((p) => {
          const f = Math.min(1, Math.max(0, (top - p[4]!) / dH)), uu = Math.min(1, Math.max(0, (p[3]! - uL) / (uR - uL))), L = Math.max(0.003, 0.003 + (lift - 0.003) * Math.pow(f, 1.3) + tilt * (uu - 0.5) * f), n = unit([p[5]!, p[6]!, p[7]!]), ramp = Math.min(1, f / 0.45);
          return { L, v: rv([p[0]! + n[0] * L, p[1]! + n[1] * L, p[2]! + n[2] * L], n, tone * (0.42 + 0.72 * ramp * (2 - ramp)) * zr(p[4]!)), p, n };
        });
        for (let k = 1; k + 1 < vs.length; k++) push(vs[0]!.v, vs[k]!.v, vs[k + 1]!.v, gh);
        if (mid) continue;
        // step faces: every tile edge drops from the tile top to the level of the course below
        for (let k = 0; k < vs.length; k++) {
          if (frag.e[(k + 1) % vs.length] !== 1) continue;
          const a = vs[k]!, b = vs[(k + 1) % vs.length]!, o = unit(cross(sub(b.v.p, a.v.p), gh));
          const lo = (q: typeof a): RV => rv([q.p[0]! + q.n[0] * 0.003, q.p[1]! + q.n[1] * 0.003, q.p[2]! + q.n[2] * 0.003], o, tone * 0.4);
          const ta = rv(a.v.p, o, tone * 0.55), tb = rv(b.v.p, o, tone * 0.55);
          push(ta, tb, lo(b), o); push(ta, lo(b), lo(a), o);
        }
      }
    }
  });

  // Eave and verge: one fascia swept along every boundary loop (the rake of a gable is the same loop as the eave, so the bargeboard is continuous with the eave rim).
  const prof = fasciaProfile(mid ? 1 : 3), fTone = 0.88;
  for (const L of loops) {
    const n = L.length, P = L.map((v) => surf.pos[v]!), on: V3[] = P.map((a, i) => { const b = P[(i + 1) % n]!, e = sub(b, a), l = Math.hypot(e[0], e[2]) || 1; return [-e[2] / l, 0, e[0] / l]; });
    const ring = P.map((p, i) => {
      const n1 = on[(i + n - 1) % n]!, n2 = on[i]!, k = 1 + n1[0] * n2[0] + n1[2] * n2[2], mx = (n1[0] + n2[0]) / Math.max(0.4, k), mz = (n1[2] + n2[2]) / Math.max(0.4, k), ml = Math.hypot(mx, mz) || 1, cl = Math.min(1, 2.2 / ml), mu: V3 = [mx / ml, 0, mz / ml];
      return prof.map((q) => rv([p[0] + mx * cl * q.a, p[1] + q.b, p[2] + mz * cl * q.a], unit([mu[0] * q.na, q.nb, mu[2] * q.na]), fTone * (0.72 + 0.4 * (q.nb * 0.5 + 0.5))));
    });
    for (let i = 0; i < n; i++) for (let j = 0; j < prof.length; j++) {
      const i2 = (i + 1) % n, j2 = (j + 1) % prof.length, a = ring[i]![j]!, b = ring[i2]![j]!, c = ring[i2]![j2]!, d = ring[i]![j2]!, h: V3 = [a.n[0] + c.n[0], a.n[1] + c.n[1], a.n[2] + c.n[2]];
      push(a, b, c, h); push(a, c, d, h);
    }
  }

  // Ridge and hip caps along the crease chains, a hub where three or more meet.
  const { chains, hubs } = creaseChains(surf, fn);
  const capMesh = (m: Mesh, tone: number) => { const nv = meshVerts(m); for (let i = 0; i < m.idx.length; i += 3) { const [a, b, c] = [m.idx[i]!, m.idx[i + 1]!, m.idx[i + 2]!].map((j) => rv([m.pos[j * 3]!, m.pos[j * 3 + 1]!, m.pos[j * 3 + 2]!], nv[j]!, tone * (0.86 + 0.3 * Math.max(0, nv[j]![1])))) as [RV, RV, RV]; push(a, b, c, [a.n[0] + b.n[0] + c.n[0], a.n[1] + b.n[1] + c.n[1], a.n[2] + b.n[2] + c.n[2]]); } };
  for (const ch of chains) if (ch.length >= 2) capMesh(tubeSweep(ch.map((v) => [surf.pos[v]![0], surf.pos[v]![1] + 0.012, surf.pos[v]![2]] as V3), CAP_R, mid ? 5 : 8, false), 0.95);
  for (const v of hubs) { // a small ball hides the flat ends of the three tubes
    const p = surf.pos[v]!;
    capMesh(tubeSweep([[p[0], p[1] + 0.004, p[2]], [p[0], p[1] + 0.03, p[2]]], CAP_R * 1.35, mid ? 5 : 8, false), 0.95);
  }
  return { tris };
}
