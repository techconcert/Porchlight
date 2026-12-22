// Kit v2 (docs/visual-guide.md, M1): one roof per building. The height field is still `roofSurface` (ridges, hips, gables, eaves of every roof corner), but every corner's patch is sampled on a regular grid, mapped into the world and WELDED to its neighbours,
// so a building's roof is ONE continuous surface whose boundary is the outline. On that surface: a slab (top, soffit, edge), shingles laid in courses that are contour bands of the height field and CLIPPED to the surface triangles (exact cuts, never clamped),
// a rim bead swept once along every boundary loop, and ridge/hip caps swept along the crease chains. Nothing here is per cell: cell borders are interior edges.
import { FLOOR_HEIGHT, QUAD } from '../../../config';
import { theme } from '../../index';
import { kit2Flag } from '../../../modules/shell/flag';
import type { RoofCellInfo, Warp } from '../../../modules/shell/roofinfo';
import { tubeSweep, type Mesh } from '../../../modules/shell';
import { Frame } from '../../../modules/kit';
import { roofSurface, chimAtFor, dormerWanted, dormerSite, dormerRoofSpec } from './roof';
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
  { w: 0.18, tt: 0.034, gap: 0.09, tone: 0.95, tj: 0.22, cs: 1, ej: 0.2, tl: 0.03, lj: 0.5 }, // scallop
  { w: 0.15, tt: 0.03, gap: 0.07, tone: 0.95, tj: 0.18, cs: 1, ej: 0.15, tl: 0.035, lj: 0.5 }, // square slate
  { w: 0.17, tt: 0.05, gap: 0.16, tone: 0.8, tj: 0.4, cs: 0.72, ej: 0.7, tl: 0.07, lj: 1 }, // shake: short, narrow-ish irregular boards with open joints
] as const;
const COURSE = 0.14; // metres along the slope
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
export interface Hole { q: [number, number][]; box: [number, number, number, number]; /** the flashing collar loop (chimney): world xz points */ ring?: [number, number][]; /** the valley line where a dormer roof meets the main roof (flashing) */ valley?: [number, number][]; /** centre */ c: [number, number] }
export interface Surf { pos: V3[]; hl: number[]; tris: [number, number, number][]; style: number[]; holes: Hole[]; /** vertices buried in the main roof (the back of a dormer roof): no fascia on edges between two of them */ bur: Set<number>; /** per triangle: index of the hole whose dormer roof it is (-1: main roof) */ own: number[]; }

/** Sample every roof corner of the building and weld the patches into one indexed surface (triangles face up). */
export function weldSurface(cells: readonly RoofCellInfo[], warps: readonly Warp[], tier: number): Surf {
  const pos: V3[] = [], hl: number[] = [], tris: [number, number, number][] = [], style: number[] = [], holes: Hole[] = [], bur = new Set<number>(), own: number[] = [], key = new Map<string, number>(), out = [0, 0, 0], N = GRID_N[tier]!;
  cells.forEach((c, ci) => {
    // The cell's dormer (the first corner the per-corner kit would give one; its walls, window and frame are in the cell template).
    let win = -1, wsite: ReturnType<typeof dormerSite> = null, wS: ReturnType<typeof roofSurface> | null = null;
    for (let k = 0; k < 4 && win < 0; k++) {
      if (c.canon[k] !== 1 || ((c.terr >> k) & 1)) continue;
      const S = roofSurface(c.canon as never, k, c.gable, c.terr, c.rise, { valley: c.valley, shoulder: c.shoulder, tower: c.tower, prof: c.prof, half: c.half, wide: c.wide, bell: c.bell });
      if (S.terrace || !dormerWanted(S, c.canon, k, { gable: c.gable, blind: c.blind ?? 0, seed: c.seed, dormerP: c.dormerP, chimCell: !!c.chim })) continue;
      const site = dormerSite(S, k, !!S.eaveT);
      if (site) { win = k; wsite = site; wS = S; }
    }
    for (let k = 0; k < 4; k++) {
      if (c.canon[k] !== 1 || ((c.terr >> k) & 1) || (c.use !== undefined && !((c.use >> k) & 1))) continue;
      const S = roofSurface(c.canon as never, k, c.gable, c.terr, c.rise, { valley: c.valley, shoulder: c.shoulder, tower: c.tower, prof: c.prof, half: c.half, wide: c.wide, bell: c.bell });
      if (c.chim && c.chim.k === k) {
        const [cs, ct] = chimAtFor(c.chim.mode, c.chim.side, true), [cx, cy] = S.xy(cs, ct), hh = S.h(cs, ct) / FLOOR_HEIGHT, wp = (gx: number, gy: number): [number, number] => { warps[ci]!((cx + gx) / QUAD, (cy + gy) / QUAD, hh, out); return [out[0]!, out[2]!]; };
        const hx = 0.08 + 0.036, hy = 0.066 + 0.036, q = [wp(hx, hy), wp(-hx, hy), wp(-hx, -hy), wp(hx, -hy)] as [number, number][];
        const ar = q.reduce((a, p, i) => a + (p[0] * q[(i + 1) % 4]![1] - q[(i + 1) % 4]![0] * p[1]), 0);
        if (ar < 0) q.reverse();
        const rx = 0.08 + 0.012, ry = 0.066 + 0.012, rr = 0.03, ring = ([[rx, -(ry - rr)], [rx, ry - rr], [rx - rr, ry], [-(rx - rr), ry], [-rx, ry - rr], [-rx, -(ry - rr)], [-(rx - rr), -ry], [rx - rr, -ry]] as [number, number][]).map(([gx, gy]) => wp(gx, gy));
        if (ar < 0) ring.reverse();
        const cc = wp(0, 0);
        holes.push({ q, ring, c: cc, box: [Math.min(...q.map((p) => p[0])), Math.max(...q.map((p) => p[0])), Math.min(...q.map((p) => p[1])), Math.max(...q.map((p) => p[1]))] });
      }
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
        tris.push(n[1] >= 0 ? [p, q, r] : [p, r, q]); style.push(sty); own.push(-1);
      };
      for (let a = 0; a < nS; a++) for (let b = 0; b < nT; b++) { add(id[a]![b]!, id[a + 1]![b]!, id[a + 1]![b + 1]!); add(id[a]![b]!, id[a + 1]![b + 1]!, id[a]![b + 1]!); }
      if (k === win && wsite && wS) {
        // The dormer's own roof: two planes from a ridge down to level eaves, ending on the main surface in two valley lines (their back vertices sit a hair below it). The tile layer of the main roof is cut along the valleys.
        const { base, dir, g } = wsite, F = new Frame(base, dir[0], dir[1]), sp = dormerRoofSpec(g, 0.86 * (QUAD * 0.5) - 0.13), ebT = sp.eb + 0.02, erT = sp.er + 0.02, NI = 3, NJ = 3, dkey = new Map<string, number>();
        const ridgeZ = sp.zt + sp.Rd, eaveZ = sp.zt - 0.02, dv = (e: number, cc: number, z: number): V3 => { const q = F.at(e, cc, z); warps[ci]!(q[0] / QUAD, q[1] / QUAD, q[2] / FLOOR_HEIGHT, out); return [out[0]!, out[1]!, out[2]!]; };
        for (const sg of [-1, 1]) {
          const rid: number[][] = [];
          for (let i = 0; i <= NI; i++) {
            rid.push([]);
            for (let j = 0; j <= NJ; j++) {
              const kk = `${i},${j},${i === 0 ? 0 : sg}`; let v = dkey.get(kk);
              if (v === undefined) {
                const f = j / NJ, e0 = sp.ef + (sp.er - sp.ef) * f, e1 = sp.ef + (sp.eb - sp.ef) * f, e = e0 + (e1 - e0) * (i / NI), cc = sg * sp.cr * (i / NI), z = ridgeZ + (eaveZ - ridgeZ) * (i / NI);
                v = pos.length; pos.push(dv(e, cc, z)); hl.push(base[2]! + z); dkey.set(kk, v); if (j === NJ) bur.add(v);
              }
              rid[i]!.push(v);
            }
          }
          for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) for (const [p, q, r] of [[rid[i]![j]!, rid[i + 1]![j]!, rid[i + 1]![j + 1]!], [rid[i]![j]!, rid[i + 1]![j + 1]!, rid[i]![j + 1]!]] as [number, number, number][]) {
            const A = pos[p]!, B = pos[q]!, C = pos[r]!, n = cross(sub(B, A), sub(C, A));
            if (Math.hypot(n[0], n[1], n[2]) < 1e-9) continue;
            tris.push(n[1] >= 0 ? [p, q, r] : [p, r, q]); style.push(Math.min(2, c.shingle[k] ?? 0)); own.push(holes.length);
          }
        }
        const cp = (e: number, cc: number): [number, number] => { const w = dv(e, cc, eaveZ); return [w[0], w[2]]; };
        const q = [cp(sp.ef + 0.012, -sp.cr - 0.012), cp(sp.ef + 0.012, sp.cr + 0.012), cp(ebT, sp.cr + 0.012), cp(erT, 0), cp(ebT, -sp.cr - 0.012)] as [number, number][];
        const ar = q.reduce((a, p, i) => a + (p[0] * q[(i + 1) % q.length]![1] - q[(i + 1) % q.length]![0] * p[1]), 0);
        if (ar < 0) q.reverse();
        holes.push({ q, box: [Math.min(...q.map((p) => p[0])), Math.max(...q.map((p) => p[0])), Math.min(...q.map((p) => p[1])), Math.max(...q.map((p) => p[1]))], valley: [cp(ebT, -sp.cr), cp(erT, 0), cp(ebT, sp.cr)], c: cp(sp.ef * 0.5 + ebT * 0.5, 0) });
      }
    }
  });
  return { pos, hl, tris, style, holes, bur, own };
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

/**
 * Roof planes: triangles joined across every edge that is not a crease (face normals within 20 degrees). On each plane the tile columns follow one smooth arc-length field `u`, the least-squares solution of grad u = the unit contour tangent of each triangle,
 * so on a plane u is the metre distance along the eave, and on a hub or cone the columns fan out radially and stay continuous (no shear between per-triangle directions). `uv[r]` holds u by vertex for region r.
 */
function regions(s: Surf, fn: V3[]): { reg: Int32Array; uv: Map<number, number>[] } {
  const T = s.tris.length, reg = new Int32Array(T).fill(-1), uv: Map<number, number>[] = [], edge = new Map<number, number[]>(), V = s.pos.length;
  s.tris.forEach((t, i) => { for (let k = 0; k < 3; k++) { const a = t[k]!, b = t[(k + 1) % 3]!, e = Math.min(a, b) * V + Math.max(a, b); (edge.get(e) ?? edge.set(e, []).get(e)!).push(i); } });
  for (let i = 0; i < T; i++) {
    if (reg[i]! >= 0) continue;
    const id = uv.length, members = [i]; reg[i] = id;
    for (let m = 0; m < members.length; m++) {
      const t = s.tris[members[m]!]!;
      for (let k = 0; k < 3; k++) { const a = t[k]!, b = t[(k + 1) % 3]!; for (const j of edge.get(Math.min(a, b) * V + Math.max(a, b))!) if (reg[j]! < 0 && dot(fn[j]!, fn[members[m]!]!) > 0.94) { reg[j] = id; members.push(j); } }
    }
    // least squares for u over the region
    const loc = new Map<number, number>(), verts: number[] = [];
    for (const j of members) for (const v of s.tris[j]!) if (!loc.has(v)) { loc.set(v, verts.length); verts.push(v); }
    const n = verts.length, gr: { v: number[]; g: V3[]; t: V3; w: number }[] = [];
    let tx = 0, tz = 0;
    for (const j of members) {
      const tr = s.tris[j]!, P = tr.map((v) => s.pos[v]!), nn = fn[j]!, A2 = Math.hypot(...cross(sub(P[1]!, P[0]!), sub(P[2]!, P[0]!))) || 1e-12, hl = Math.hypot(nn[0], nn[2]);
      const w = (A2 / 2) * Math.min(1, (hl / 0.25) ** 2), t: V3 = hl > 1e-6 ? [nn[2] / hl, 0, -nn[0] / hl] : [0, 0, 0];
      const g = [0, 1, 2].map((k) => { const e = sub(P[(k + 2) % 3]!, P[(k + 1) % 3]!), c = cross(nn, e); return [c[0] / A2, c[1] / A2, c[2] / A2] as V3; });
      gr.push({ v: tr.map((v) => loc.get(v)!), g, t, w }); tx += t[0] * w; tz += t[2] * w;
    }
    const tl = Math.hypot(tx, tz) || 1, u = verts.map((v) => (s.pos[v]![0] * tx + s.pos[v]![2] * tz) / tl), diag = new Float64Array(n).fill(1e-6), b = new Float64Array(n);
    for (const q of gr) for (let a = 0; a < 3; a++) { diag[q.v[a]!]! += q.w * dot(q.g[a]!, q.g[a]!); b[q.v[a]!]! += q.w * dot(q.g[a]!, q.t); }
    const mul = (x: Float64Array): Float64Array => { const y = new Float64Array(n); for (const q of gr) { let gx = 0, gy = 0, gz = 0; for (let a = 0; a < 3; a++) { const xv = x[q.v[a]!]!; gx += q.g[a]![0] * xv; gy += q.g[a]![1] * xv; gz += q.g[a]![2] * xv; } for (let a = 0; a < 3; a++) y[q.v[a]!]! += q.w * (q.g[a]![0] * gx + q.g[a]![1] * gy + q.g[a]![2] * gz); } for (let a = 0; a < n; a++) y[a]! += 1e-6 * x[a]!; return y; };
    // Jacobi-preconditioned conjugate gradient from the planar guess
    const x = Float64Array.from(u); const Ax = mul(x), r = new Float64Array(n); for (let a = 0; a < n; a++) r[a] = b[a]! - Ax[a]!;
    const z = r.map((v, a) => v / diag[a]!), pdir = Float64Array.from(z); let rz = 0; for (let a = 0; a < n; a++) rz += r[a]! * z[a]!;
    for (let it = 0; it < 60 && rz > 1e-14; it++) {
      const Ap = mul(pdir); let pAp = 0; for (let a = 0; a < n; a++) pAp += pdir[a]! * Ap[a]!;
      if (pAp < 1e-18) break;
      const al = rz / pAp; let rz2 = 0;
      for (let a = 0; a < n; a++) { x[a]! += al * pdir[a]!; r[a]! -= al * Ap[a]!; z[a] = r[a]! / diag[a]!; rz2 += r[a]! * z[a]!; }
      const be = rz2 / rz; rz = rz2; for (let a = 0; a < n; a++) pdir[a] = z[a]! + be * pdir[a]!;
    }
    const lo = Math.min(...x), m = new Map<number, number>(); verts.forEach((v, a) => m.set(v, x[a]! - lo)); uv.push(m);
  }
  return { reg, uv };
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
  const { reg, uv } = regions(surf, fn), kV = Math.hypot(RM, QUAD * 0.5) / RM; // metres along the slope per metre of height, for the typical pitch
  const mid = tier === 1, mul = mid ? 1.6 : 1;
  // Holes in the tile layer (chimney footprints): a convex piece of tile minus a convex quad is up to four convex pieces, one per outside half-plane (exact cuts).
  const cutHoles = (f0: Poly, ownHole: number): Poly[] => {
    let frags: Poly[] = [f0];
    for (const [hi, h] of surf.holes.entries()) {
      if (hi === ownHole) continue;
      const xs = f0.v.map((p) => p[0]!), zs = f0.v.map((p) => p[2]!);
      if (Math.max(...xs) < h.box[0] || Math.min(...xs) > h.box[1] || Math.max(...zs) < h.box[2] || Math.min(...zs) > h.box[3]) continue;
      const nf: Poly[] = [];
      for (const fr of frags) {
        let rest = fr;
        for (let m = 0; m < h.q.length && rest.v.length >= 3; m++) {
          const a = h.q[m]!, b = h.q[(m + 1) % h.q.length]!;
          for (const p of rest.v) p[10 + m] = (b[0] - a[0]) * (p[2]! - a[1]) - (b[1] - a[1]) * (p[0]! - a[0]);
          const outside = clip(rest, 10 + m, 0, false, 1);
          if (outside.v.length >= 3) nf.push(outside);
          rest = clip(rest, 10 + m, 0, true, 1);
        }
      }
      frags = nf;
    }
    return frags;
  };
  surf.tris.forEach((t, i) => {
    const r = reg[i]!; if (r < 0) return;
    const st = STYLE[surf.style[i]!]!, dH = (COURSE * st.cs * mul) / kV, w = st.w * mul, gh = fn[i]!, U = uv[r]!;
    const poly0: Poly = { v: t.map((v, k) => [surf.pos[v]![0], surf.pos[v]![1], surf.pos[v]![2], U.get(v)!, surf.hl[v]!, ...cn[i]![k]!, 0, 0, 0, 0, 0, 0]), e: [0, 0, 0] };
    const hs = poly0.v.map((p) => p[4]!), c0 = Math.floor(Math.min(...hs) / dH), c1 = Math.floor(Math.max(...hs) / dH);
    for (let c = c0; c <= c1; c++) {
      const band = clip(clip(poly0, 4, c * dH, true, 1), 4, (c + 1) * dH, false, 0);
      if (band.v.length < 3) continue;
      const off = (((c % 2) + 2) % 2) * 0.5 * w, us = band.v.map((p) => p[3]!), j0 = Math.floor((Math.min(...us) - off) / w) - 1, j1 = Math.floor((Math.max(...us) - off) / w) + 1;
      const edge = (j: number) => j * w + off + (hash2(c * 7919 + seed, j * 31 + r * 13) - 0.5) * st.ej * w; // irregular tile edges (shared by neighbours)
      for (let j = j0; j <= j1; j++) {
        const u0 = edge(j), u1 = edge(j + 1), g = st.gap * w * 0.5, uL = u0 + g, uR = u1 - g;
        if (uR - uL < 0.02) continue;
        const frag0 = clip(clip(band, 3, uL, true, 1), 3, uR, false, 1);
        if (frag0.v.length < 3) continue;
        for (let frag of cutHoles(frag0, surf.own[i]!)) {
        { // rounded lower corners: two chamfer cuts, linear in (u, v) so they are exact on the triangle
          const ch = Math.min(0.045 * mul, 0.3 * (uR - uL)), vB = c * COURSE * st.cs * mul;
          for (const p of frag.v) { const vv = p[4]! * kV - vB; p[8] = p[3]! - uL + vv; p[9] = uR - p[3]! + vv; }
          frag = clip(clip(frag, 8, ch, true, 1), 9, ch, true, 1);
          if (frag.v.length < 3) continue;
        }
        const hr = hash2(r * 977 + c * 31 + seed, j + 4001), hq = hash2(c * 131 + seed, j * 17 + r), tone = st.tone * (1 + (hr - 0.5) * st.tj * (mid ? 1.7 : 1)), lift = st.tt * (1 - 0.5 * st.lj + st.lj * hq), tilt = (hash2(j * 53 + seed, c + r * 7) - 0.5) * st.tl;
        const top = (c + 1) * dH, vs = frag.v.map((p) => {
          const f = Math.min(1, Math.max(0, (top - p[4]!) / dH)), uu = Math.min(1, Math.max(0, (p[3]! - uL) / (uR - uL))), L = Math.max(0.003, 0.003 + (lift - 0.003) * Math.pow(f, 1.3) + tilt * (uu - 0.5) * f), n = unit([p[5]!, p[6]!, p[7]!]), ramp = Math.min(1, f / 0.45);
          return { L, v: rv([p[0]! + n[0] * L, p[1]! + n[1] * L, p[2]! + n[2] * L], n, tone * (0.42 + 0.72 * ramp * (2 - ramp)) * zr(p[4]!)), p, n };
        });
        for (let k = 1; k + 1 < vs.length; k++) push(vs[0]!.v, vs[k]!.v, vs[k + 1]!.v, gh);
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
    }
  });

  // Eave and verge: one fascia swept along every boundary loop (the rake of a gable is the same loop as the eave, so the bargeboard is continuous with the eave rim).
  const prof = fasciaProfile(mid ? 1 : 3), fTone = 0.88;
  for (const L of loops) {
    const n = L.length, P = L.map((v) => surf.pos[v]!), on: V3[] = P.map((a, i) => { const b = P[(i + 1) % n]!, e = sub(b, a), l = Math.hypot(e[0], e[2]) || 1; return [-e[2] / l, 0, e[0] / l]; });
    const shr = L.map((v) => (surf.bur.has(v) ? 0.2 : 1)); // the dormer fascia pinches into the main roof at its back
    const keep = L.map((v, i) => !(surf.bur.has(v) && surf.bur.has(L[(i + 1) % n]!))); // (edges buried in the main roof carry no fascia)
    if (!keep.some((x) => x)) continue;
    const ring = P.map((p, i) => {
      const kp = keep[(i + n - 1) % n]!, kn = keep[i]!;
      if (!kp && !kn) return null;
      const n1 = kp ? on[(i + n - 1) % n]! : on[i]!, n2 = kn ? on[i]! : on[(i + n - 1) % n]!, k = 1 + n1[0] * n2[0] + n1[2] * n2[2], mx = (n1[0] + n2[0]) / Math.max(0.4, k), mz = (n1[2] + n2[2]) / Math.max(0.4, k), ml = Math.hypot(mx, mz) || 1, cl = Math.min(1, 2.2 / ml), mu: V3 = [mx / ml, 0, mz / ml];
      const sh = shr[i]!; return prof.map((q) => rv([p[0] + mx * cl * q.a * sh, p[1] + q.b * sh, p[2] + mz * cl * q.a * sh], unit([mu[0] * q.na, q.nb, mu[2] * q.na]), fTone * (0.72 + 0.4 * (q.nb * 0.5 + 0.5))));
    });
    for (let i = 0; i < n; i++) {
      if (!keep[i]) continue;
      for (let j = 0; j < prof.length; j++) {
        const i2 = (i + 1) % n, j2 = (j + 1) % prof.length, a = ring[i]![j]!, b = ring[i2]![j]!, c = ring[i2]![j2]!, d = ring[i]![j2]!, h: V3 = [a.n[0] + c.n[0], a.n[1] + c.n[1], a.n[2] + c.n[2]];
        push(a, b, c, h); push(a, c, d, h);
      }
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
  // Chimney flashing: a rounded collar swept round the stack where it crosses the roof (the tile field is cut around it).
  const surfY = (x: number, z: number): number | null => {
    for (const [a, b, c] of surf.tris) {
      const A = surf.pos[a]!, B = surf.pos[b]!, C = surf.pos[c]!, d = (B[2] - C[2]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[2] - C[2]);
      if (Math.abs(d) < 1e-12) continue;
      const l1 = ((B[2] - C[2]) * (x - C[0]) + (C[0] - B[0]) * (z - C[2])) / d, l2 = ((C[2] - A[2]) * (x - C[0]) + (A[0] - C[0]) * (z - C[2])) / d, l3 = 1 - l1 - l2;
      if (l1 >= -1e-6 && l2 >= -1e-6 && l3 >= -1e-6) return l1 * A[1] + l2 * B[1] + l3 * C[1];
    }
    return null;
  };
  for (const h of surf.holes) {
    const lift = (pts: [number, number][]) => pts.map(([x, z]) => [x, (surfY(x, z) ?? surfY(h.c[0], h.c[1]) ?? 0) + 0.012, z] as V3);
    if (h.ring) capMesh(tubeSweep(lift(h.ring), 0.03, mid ? 4 : 6, true), 0.74);
    if (h.valley) capMesh(tubeSweep(lift(h.valley), 0.02, mid ? 4 : 6, false), 0.74);
  }
  return { tris };
}
