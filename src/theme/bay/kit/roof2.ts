// Kit v2 (docs/visual-guide.md, M1): one roof per building. The height field is still `roofSurface` (ridges, hips, gables, eaves of every roof corner), but every corner's patch is sampled on a regular grid, mapped into the world and WELDED to its neighbours,
// so a building's roof is ONE continuous surface whose boundary is the outline. On that surface: a top (tiles come from the surface shader), a soffit and edge,
// a rim bead swept once along every boundary loop, and ridge/hip caps swept along the crease chains. Nothing here is per cell: cell borders are interior edges.
import { FLOOR_HEIGHT, QUAD } from '../../../config';
import { theme } from '../../index';
import type { ShellRoofStyle } from '../../kits';
import type { RoofCellInfo, Warp } from '../../../modules/shell/roofinfo';
import { tubeSweep, type Mesh } from '../../../modules/shell';
import { Frame, P } from '../../../modules/kit';
import { roofSurface, SHELL_OV, chimAtFor, dormerWanted, dormerSite, dormerRoofSpec } from './roof';
import { rules } from '../rules';
import { extras, withExtras } from './extras';

/** Worlds built with shells: one roof per building (here) and a continuous wall shell (walls2.ts). The others still draw one roof per cell corner (roof.ts). */
const SHELL_WORLDS = ['bay', 'hearthmoor', 'frostfjord', 'lantern', 'cloudrest'];
let shells = true;
/** Tests of the per-cell roof templates turn shells off. */
export const setShells = (on: boolean): void => { shells = on; };
export const shellOn = (): boolean => shells && SHELL_WORLDS.includes(theme().id);

type V3 = [number, number, number];
/** One output vertex: position, normal, shade (the `sh` of a template vertex: below 1 darkens a little, above 1 lightens). */
export interface RV { p: V3; n: V3; s: number; /** grid vertex whose building colour this takes */ o?: number; uv?: [number, number]; /** bare timber instead of the roof's own covering */ wood?: boolean; /** 0..1: how deep drifted snow lies here */ snow?: number }
/** Width of one tile (metres) per roof material: a half cell of eave holds a whole number of them, so tiles cut cleanly at every cell border and hip. */
export const TILE_W: Partial<Record<string, number>> = { scallop: 0.16, slate: 0.17, shake: 0.13, pan: 0.18 };
export interface RoofGeo { tris: [RV, RV, RV][] }

const RM = rules.roofRise * FLOOR_HEIGHT;
const GRID_N = [6, 4, 2]; // samples per quadrant side at tier 0, 1, 2
const SOFFIT = 0.075;
const CAP_R = 0.06, CAP_TRIM = 0.09;
/** A ridge log under drifted snow lies this much lower, or its shoulders cut dark lines through the snow. */
const LOG_SINK = 0.075;
// Eave and verge: one rounded fascia section (outward a, up b from the surface edge) swept along every boundary loop. Radius 0.04 = the spec's small radius; it sticks 0.04 past the clip line, so with the 0.055 surface overhang the eave reaches about 0.095.
const FA = [-0.05, 0.065], FB = [-0.11, 0.05], FR = 0.06;

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Rounded-rectangle section of the fascia: points (a outward, b up) with their section normals, counter-clockwise when seen along the loop direction. */
function fasciaProfile(seg: number): { a: number; b: number; na: number; nb: number }[] {
  const out: { a: number; b: number; na: number; nb: number }[] = [];
  // corners in order: outer-top, inner-top, inner-bottom, outer-bottom (a: out is +, b: up is +)
  const C: [number, number, number, number][] = [[FA[1]! - FR, FB[1]! - FR, 0, 90], [FA[0]! + FR, FB[1]! - FR, 90, 180], [FA[0]! + FR, FB[0]! + FR, 180, 270], [FA[1]! - FR, FB[0]! + FR, 270, 360]];
  for (const [ca, cb, d0, d1] of C) for (let k = 0; k <= seg; k++) { const t = ((d0 + (d1 - d0) * (seg ? k / seg : 0.5)) * Math.PI) / 180; out.push({ a: ca + Math.cos(t) * FR, b: cb + Math.sin(t) * FR, na: Math.cos(t), nb: Math.sin(t) }); }
  return out;
}

/** The far copy's fascia: one chamfer from just inside the surface edge out and down under it (two faces instead of a rounded section). */
const FAR_PROFILE = [{ a: -0.03, b: 0.02, na: 0, nb: 1 }, { a: 0.075, b: -0.025, na: 1, nb: 0.3 }, { a: 0.02, b: -0.105, na: 0.3, nb: -1 }];
/** Far copy: drop the points of a polyline that stand less than this off the straight line of their neighbours (under a pixel from where the far copy is seen). */
const FAR_SLACK = 0.035;
export function thin(P: readonly V3[], closed: boolean, slack = FAR_SLACK): number[] {
  const keep = P.map((_, i) => i), off = (a: V3, b: V3, p: V3): number => { const d = sub(b, a), w = sub(p, a), t = Math.max(0, Math.min(1, dot(w, d) / (dot(d, d) || 1))); return Math.hypot(w[0] - d[0] * t, w[1] - d[1] * t, w[2] - d[2] * t); };
  for (let i = closed ? 0 : 1; keep.length > (closed ? 4 : 2) && i < keep.length - (closed ? 0 : 1); ) {
    const n = keep.length, a = keep[(i + n - 1) % n]!, b = keep[(i + 1) % n]!;
    let ok = true; // every point between the two neighbours stays near the new segment
    for (let j = (a + 1) % P.length; j !== b && ok; j = (j + 1) % P.length) ok = off(P[a]!, P[b]!, P[j]!) < slack;
    if (ok) keep.splice(i, 1); else i++;
  }
  return keep;
}

/** The welded surface of one building. */
export interface Hole { q: [number, number][]; box: [number, number, number, number]; /** the flashing collar loop (chimney): world xz points */ ring?: [number, number][]; /** the valley line where a dormer roof meets the main roof (flashing) */ valley?: [number, number][]; /** centre */ c: [number, number] }
export interface Surf { pos: V3[]; hl: number[]; tris: [number, number, number][]; holes: Hole[]; /** surface coordinates of each triangle's corners (see `TILE_W`) */ uv: [number, number][][]; /** vertices buried in the main roof (the back of a dormer roof): no fascia on edges between two of them */ bur: Set<number>; /** the dormer roofs' own vertices: their fascia is slimmer */ small: Set<number>; /** vertices of tower cones: their facets are no ridges */ cone: Set<number>; /** grid vertex of each triangle */ own: number[]; }

/** Only the Bay's and Cloudrest's cell templates draw dormer walls and brick stacks (the others have neither: theme/bay/kit/roof.ts `dormerWanted`, smoke louvres), so only their roofs carry dormer roofs and flashing. */
const hasDormers = () => theme().id === 'bay' || theme().id === 'cloudrest';

/** Sample every roof corner of the building and weld the patches into one indexed surface (triangles face up). */
export function weldSurface(cells: readonly RoofCellInfo[], warps: readonly Warp[], tier: number, tw = 0.16): Surf {
  // The far copy samples a building once per quadrant side when none of its roofs curves (tower cone, bell, gambrel, half-hip); the same count all over the building, so nothing tears.
  const curved = cells.some((c) => c.tower || c.bell || c.prof || c.half);
  const pos: V3[] = [], hl: number[] = [], uv: [number, number][][] = [], tris: [number, number, number][] = [], holes: Hole[] = [], bur = new Set<number>(), small = new Set<number>(), coneV = new Set<number>(), own: number[] = [], key = new Map<string, number>(), out = [0, 0, 0], N = tier === 2 && !curved ? 1 : GRID_N[tier]!;
  cells.forEach((c, ci) => {
    // The cell's dormer (the first corner the per-corner kit would give one; its walls, window and frame are in the cell template).
    let win = -1, wsite: ReturnType<typeof dormerSite> = null, wS: ReturnType<typeof roofSurface> | null = null;
    for (let k = 0; k < 4 && win < 0 && hasDormers(); k++) {
      if (c.canon[k] !== 1 || ((c.terr >> k) & 1)) continue;
      const S = roofSurface(c.canon as never, k, c.gable, c.terr, c.rise, { valley: c.valley, shoulder: c.shoulder, tower: c.tower, prof: c.prof, half: c.half, wide: c.wide, bell: c.bell, ov: SHELL_OV });
      if (S.terrace || !dormerWanted(S, c.canon, k, { gable: c.gable, blind: c.blind ?? 0, seed: c.seed, dormerP: c.dormerP, chimCell: !!c.chim })) continue;
      const site = dormerSite(S, k, !!S.eaveT);
      if (site) { win = k; wsite = site; wS = S; }
    }
    for (let k = 0; k < 4; k++) {
      if (c.canon[k] !== 1 || ((c.terr >> k) & 1) || (c.use !== undefined && !((c.use >> k) & 1))) continue;
      const S = roofSurface(c.canon as never, k, c.gable, c.terr, c.rise, { valley: c.valley, shoulder: c.shoulder, tower: c.tower, prof: c.prof, half: c.half, wide: c.wide, bell: c.bell, ov: SHELL_OV });
      if (c.chim && c.chim.k === k && hasDormers()) {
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
      // Surface coordinates: rows run level with this patch's eave (v = metres up the slope from it), and each half cell holds a whole number of tiles across, so the tiling runs on over cell borders and cuts cleanly at hips.
      const at = (a: number, b: number) => pos[id[a]![b]!]!, len3 = (p: V3, q: V3) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), plan = (p: V3, q: V3) => Math.hypot(p[0] - q[0], p[2] - q[2]);
      const Ls = plan(at(0, 0), at(nS, 0)) / S.sMax || 0.5, Lt = plan(at(0, 0), at(0, nT)) / S.tMax || 0.5, across = (L: number) => Math.max(1, Math.round(L / tw)) * tw;
      /** Slope distance from the eave of node i of n along a line of nodes; `low`: the eave is at node 0. */
      const rise = (n: number, node: (i: number) => V3, low: boolean): number[] => { const d = new Array<number>(n + 1).fill(0); for (let i = 1; i <= n; i++) { const j = low ? i : n - i; d[j] = d[low ? j - 1 : j + 1]! + len3(node(j), node(low ? j - 1 : j + 1)); } return d; };
      const lowS = !S.eaveS && (S.upS || at(0, 0)[1] < at(nS, 0)[1] - 0.01), lowT = !S.eaveT && (S.upT || at(0, 0)[1] < at(0, nT)[1] - 0.01);
      const vS = Array.from({ length: nT + 1 }, (_, b) => rise(nS, (a) => at(a, b), lowS)), vT = Array.from({ length: nS + 1 }, (_, a) => rise(nT, (b) => at(a, b), lowT));
      const cone = S.eaveS && S.eaveT && ((c.tower >> k) & 1) === 1;
      // Which way the patch falls: along s or along t (a hip: each side of the diagonal falls its own way).
      const dS = Math.abs(at(0, 0)[1] - at(nS, 0)[1]), dT = Math.abs(at(0, 0)[1] - at(0, nT)[1]);
      const fallsS = (s: number, t: number) => (S.eaveS && S.eaveT ? s > t : S.eaveS ? true : S.eaveT ? false : S.upS ? true : S.upT ? false : dS >= dT);
      // Pan tiles (eastern) are bare columns that must run down the slope: count them in world metres along the patch's eave edge, not along its own axes, which lean on a skewed quad.
      // A straight eave then carries straight, evenly spaced columns over any number of cells.
      const level = (alongS: boolean): [number, number] => { const p = alongS ? at(nS, 0) : at(0, nT), q = at(nS, nT), l = plan(p, q) || 1; return [(q[0] - p[0]) / l, (q[2] - p[2]) / l]; };
      const pan = extras().eastern ? [level(false), level(true)] : null;
      const coord = (a: number, b: number, alongS: boolean): [number, number] => {
        const s = (a / nS) * S.sMax, t = (b / nT) * S.tMax;
        if (cone) return [(Math.atan2(t, s) / (Math.PI / 2)) * across(Ls * 0.9), (1.5 - Math.max(s, t, (s + t) * 0.7071)) * Math.hypot(Ls, at(0, 0)[1] - at(nS, 0)[1])];
        const v = alongS ? vS[b]![a]! : vT[a]![b]!;
        if (pan) { const [ex, ez] = pan[alongS ? 1 : 0]!; return [at(a, b)[0] * ex + at(a, b)[2] * ez, v]; }
        return alongS ? [t * across(Lt), v] : [s * across(Ls), v];
      };
      const add = (n: [number, number][]) => {
        const [p, q, r] = n.map(([a, b]) => id[a]![b]!) as [number, number, number];
        if (p === q || q === r || p === r) return;
        if (cone) coneV.add(p).add(q).add(r);
        const A = pos[p]!, B = pos[q]!, C = pos[r]!, nn = cross(sub(B, A), sub(C, A));
        if (Math.hypot(nn[0], nn[1], nn[2]) < 1e-9) return;
        const alongS = fallsS((n[0]![0] + n[1]![0] + n[2]![0]) / 3 / nS * S.sMax, (n[0]![1] + n[1]![1] + n[2]![1]) / 3 / nT * S.tMax), w = n.map(([a, b]) => coord(a, b, alongS));
        const flip = nn[1] < 0;
        tris.push(flip ? [p, r, q] : [p, q, r]);
        uv.push(flip ? [w[0]!, w[2]!, w[1]!] : w);
        own.push(c.vid[k]!);
      };
      for (let a = 0; a < nS; a++) for (let b = 0; b < nT; b++) { add([[a, b], [a + 1, b], [a + 1, b + 1]]); add([[a, b], [a + 1, b + 1], [a, b + 1]]); }
      if (k === win && wsite && wS) {
        // The dormer's own roof: two planes from a ridge down to level eaves, ending on the main surface in two valley lines (their back vertices sit a hair below it). The tile layer of the main roof is cut along the valleys.
        const { base, dir, g } = wsite, F = new Frame(base, dir[0], dir[1]), sp = dormerRoofSpec(g, 0.86 * (QUAD * 0.5) - 0.13), ebT = sp.eb + 0.02, erT = sp.er + 0.02, NI = tier === 2 ? 1 : 3, NJ = NI, dkey = new Map<string, number>();
        const ridgeZ = sp.zt + sp.Rd, eaveZ = sp.zt - 0.02, dv = (e: number, cc: number, z: number): V3 => { const q = F.at(e, cc, z); warps[ci]!(q[0] / QUAD, q[1] / QUAD, q[2] / FLOOR_HEIGHT, out); return [out[0]!, out[1]!, out[2]!]; };
        for (const sg of [-1, 1]) {
          const rid: number[][] = [];
          for (let i = 0; i <= NI; i++) {
            rid.push([]);
            for (let j = 0; j <= NJ; j++) {
              const kk = `${i},${j},${i === 0 ? 0 : sg}`; let v = dkey.get(kk);
              if (v === undefined) {
                small.add(pos.length);
                const f = j / NJ, e0 = sp.ef + (sp.er - sp.ef) * f, e1 = sp.ef + (sp.eb - sp.ef) * f, e = e0 + (e1 - e0) * (i / NI), cc = sg * sp.cr * (i / NI), z = ridgeZ + (eaveZ - ridgeZ) * (i / NI);
                v = pos.length; pos.push(dv(e, cc, z)); hl.push(base[2]! + z); dkey.set(kk, v); if (j === NJ) bur.add(v);
              }
              rid[i]!.push(v);
            }
          }
          const down = Math.hypot(sp.cr, ridgeZ - eaveZ), duv = (i: number, j: number): [number, number] => { const e0 = sp.ef + (sp.er - sp.ef) * (j / NJ), e1 = sp.ef + (sp.eb - sp.ef) * (j / NJ); return [e0 + (e1 - e0) * (i / NI), (1 - i / NI) * down]; };
          for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) for (const n of [[[i, j], [i + 1, j], [i + 1, j + 1]], [[i, j], [i + 1, j + 1], [i, j + 1]]] as [number, number][][]) {
            const [p, q, r] = n.map(([a, b]) => rid[a]![b]!) as [number, number, number], A = pos[p]!, B = pos[q]!, C = pos[r]!, nn = cross(sub(B, A), sub(C, A)), w = n.map(([a, b]) => duv(a, b));
            if (Math.hypot(nn[0], nn[1], nn[2]) < 1e-9) continue;
            const flip = nn[1] < 0;
            tris.push(flip ? [p, r, q] : [p, q, r]);
            uv.push(flip ? [w[0]!, w[2]!, w[1]!] : w);
            own.push(c.vid[k]!);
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
  return { pos, hl, tris, holes, bur, uv, small, cone: coneV, own };
}

/** Smooth normal per triangle corner: face normals of the triangles around a vertex that are within 40 degrees of this face are averaged (creases at ridges and hips stay sharp). */
function cornerNormals(s: Surf, crease = 0.766): { fn: V3[]; cn: V3[][] } {
  const fn = s.tris.map(([a, b, c]) => unit(cross(sub(s.pos[b]!, s.pos[a]!), sub(s.pos[c]!, s.pos[a]!))));
  const around: number[][] = s.pos.map(() => []);
  s.tris.forEach((t, i) => { for (const v of t) around[v]!.push(i); });
  const cn = s.tris.map((t, i) => t.map((v) => { let x = 0, y = 0, z = 0; for (const j of around[v]!) if (dot(fn[i]!, fn[j]!) > crease) { x += fn[j]![0]; y += fn[j]![1]; z += fn[j]![2]; } return unit([x, y, z]); }));
  return { fn, cn };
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
    const a = Math.floor(e / V), b = e % V;
    if (s.cone.has(a) && s.cone.has(b)) continue; // (the facets of a tower cone are not ridges: caps along them stood out as spikes)
    const t2 = s.tris[f[1]!]!, opp = t2.find((v) => v !== a && v !== b)!;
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

/** Thatch: how much thicker and further out the eave roll is than a tiled roof's, and the radius of the ridge roll. */
const THATCH_EAVE = { out: 1.55, up: 1, down: 1.9 }, THATCH_RIDGE = 0.105;

/** The gable peaks of a boundary loop: points that stand high above the eaves and above the edge 0.22 m to either side. Calls `draw` with the peak, the outward direction and those two side points. */
function gablePeaks(P: readonly V3[], draw: (peak: V3, out: V3, sides: [V3, V3]) => void): void {
  const n = P.length, low = P.reduce((a, p) => Math.min(a, p[1]), Infinity), done: V3[] = [];
  const along = (i: number, step: number): V3 => { let j = i, run = 0; while (run < 0.22) { const k = (j + step + n) % n; run += Math.hypot(P[k]![0] - P[j]![0], P[k]![1] - P[j]![1], P[k]![2] - P[j]![2]); j = k; if (j === i) break; } return P[j]!; };
  for (let i = 0; i < n; i++) {
    const p = P[i]!;
    if (p[1] - low < 0.3 || p[1] < P[(i + 1) % n]![1] || p[1] < P[(i + n - 1) % n]![1]) continue;
    const a = along(i, -1), b = along(i, 1);
    if (p[1] - a[1] < 0.08 || p[1] - b[1] < 0.08 || done.some((q) => Math.hypot(q[0] - p[0], q[2] - p[2]) < 0.3)) continue;
    done.push(p);
    const e = sub(b, a), l = Math.hypot(e[0], e[2]) || 1;
    draw(p, [-e[2] / l, 0, e[0] / l], [a, b]);
  }
}

/** Snow drifted on a hall roof: on the slopes that face north (-z), patchily, and dusting the high ground along the ridge. */
const drift = (p: V3, n: V3, high: number): number => {
  const patch = 0.5 * (Math.sin(p[0] * 5.3 + p[2] * 2.1) + Math.sin(p[2] * 6.7 - p[0] * 1.9)), north = Math.min(1, Math.max(0, (-n[2] - 0.35) * 2.5));
  const k = Math.min(1, Math.max(0, north * (0.75 + 0.5 * patch), (high - 0.88) * 6 * (0.8 + 0.4 * patch)));
  return k * k * (3 - 2 * k); // (crisper edges: a drift, not a haze)
};

/** Parts of the storey below stop this far under the roof surface: inside its slab (`SOFFIT`), so nothing shows through from above and no slit opens under it. */
const UNDER = 0.012, EAVE_REACH = 0.07;
/**
 * The one rule for wall parts under a low roof: the greatest height a vertex of the storey below `cell` may have at (x, z) (Infinity where the roof is not over it).
 * Porches, hoods, awnings, torches, sign boards and wall heads taller than that are pressed down under it (render/town/place.ts).
 */
export function roofCeiling(cell: RoofCellInfo, warp: Warp, tier: number): (x: number, z: number) => number {
  const st = theme().build.shellRoof ?? {};
  const s = withExtras(st.eastern ? { eastern: true } : st.airy ? { alpine: true, airy: true } : extras(), () => weldSurface([cell], [shrunk(cell, warp)], tier));
  const tris = s.tris.map(([a, b, c]) => {
    const A = s.pos[a]!, B = s.pos[b]!, C = s.pos[c]!;
    return { A, B, C, d: (B[2] - C[2]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[2] - C[2]), x0: Math.min(A[0], B[0], C[0]), x1: Math.max(A[0], B[0], C[0]), z0: Math.min(A[2], B[2], C[2]), z1: Math.max(A[2], B[2], C[2]) };
  }).filter((t) => Math.abs(t.d) > 1e-9);
  // the eave roll reaches a little past the surface: its edges count too
  const count = new Map<string, number>(), ek = (a: number, b: number) => `${Math.min(a, b)},${Math.max(a, b)}`;
  for (const t of s.tris) for (let k = 0; k < 3; k++) { const e = ek(t[k]!, t[(k + 1) % 3]!); count.set(e, (count.get(e) ?? 0) + 1); }
  const rim = [...count].filter(([, n]) => n === 1).map(([e]) => e.split(',').map((i) => s.pos[+i]!) as [V3, V3]);
  return (x, z) => {
    let top = -Infinity; // (the highest surface: a dormer roof stands over the main one)
    for (const { A, B, C, d, x0, x1, z0, z1 } of tris) {
      if (x < x0 || x > x1 || z < z0 || z > z1) continue;
      const u = ((B[2] - C[2]) * (x - C[0]) + (C[0] - B[0]) * (z - C[2])) / d, v = ((C[2] - A[2]) * (x - C[0]) + (A[0] - C[0]) * (z - C[2])) / d;
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) top = Math.max(top, u * A[1] + v * B[1] + (1 - u - v) * C[1]);
    }
    if (top === -Infinity) {
      let near = EAVE_REACH;
      for (const [A, B] of rim) {
        const dx = B[0] - A[0], dz = B[2] - A[2], f = Math.max(0, Math.min(1, ((x - A[0]) * dx + (z - A[2]) * dz) / (dx * dx + dz * dz || 1))), e = Math.hypot(x - A[0] - dx * f, z - A[2] - dz * f);
        if (e < near) { near = e; top = A[1] + (B[1] - A[1]) * f; }
      }
    }
    return top === -Infinity ? Infinity : top + (st.lift ?? 0) - UNDER;
  };
}

/** A tapering tower storey's roof is drawn in towards its corner. */
const shrunk = (c: RoofCellInfo, w: Warp): Warp => {
  if (!c.shrink) return w;
  const [px, py] = P[c.shrink[0]]!, k = c.shrink[1];
  return (X, Y, Z, out) => w(px + (X - px) * k, py + (Y - py) * k, Z, out);
};

/**
 * The roof of one building at a tier (0 full, 1 mid, 2 far).
 * `warps[i]` maps the canonical points of cell i into the world.
 */
export function buildRoof(cells: readonly RoofCellInfo[], warps: readonly Warp[], tier: number, tw = 0.16, dress: ShellRoofStyle = {}): RoofGeo {
  const st: ShellRoofStyle = { ...theme().build.shellRoof, ...dress }; // the world's style, plus this building's covering and hall dressing
  const drawn = warps.map((w, i) => shrunk(cells[i]!, w));
  return withExtras(st.eastern ? { eastern: true } : st.airy ? { alpine: true, airy: true } : extras(), () => roofOf(cells, drawn, tier, tw, st));
}

function roofOf(cells: readonly RoofCellInfo[], warps: readonly Warp[], tier: number, tw: number, st: ShellRoofStyle): RoofGeo {
  const thatch = !!st.thatch, norse = st.norse;
  const surf = weldSurface(cells, warps, tier, tw), tris: [RV, RV, RV][] = [];
  if (!surf.tris.length) return { tris };
  if (st.lift) for (const p of surf.pos) p[1] += st.lift;
  const { fn, cn } = cornerNormals(surf, thatch ? 0.35 : undefined); // (thatch is one soft cushion: hips and folds shade round)
  const zr = (h: number) => 0.8 + 0.2 * Math.pow(Math.min(1, Math.max(0, h / RM)), 0.6);
  const rv = (p: V3, n: V3, s: number, uv?: [number, number]): RV => ({ p, n, s, uv });
  const push = (a: RV, b: RV, c: RV, hint: V3) => { const g = cross(sub(b.p, a.p), sub(c.p, a.p)); if (g[0] * g[0] + g[1] * g[1] + g[2] * g[2] < 1e-14) return; tris.push(dot(g, hint) >= 0 ? [a, b, c] : [a, c, b]); };

  // The roof surface is the same at every tier; the tiles are drawn on it by the surface shader (render/surface.ts).
  const top = norse ? surf.hl.reduce((a, h) => Math.max(a, h), 0.3) : 1;
  surf.tris.forEach((t, i) => push(...(t.map((v, k) => { const o = rv(surf.pos[v]!, cn[i]![k]!, 0.95 * zr(surf.hl[v]!), surf.uv[i]![k]!); if (norse) o.snow = drift(o.p, o.n, surf.hl[v]! / top); o.o = surf.own[i]; if (st.turf) { const p = o.p, v2 = Math.sin(p[0] * 7.1 + p[2] * 3.7) * Math.sin(p[2] * 8.3 - p[0] * 4.9) + 0.6 * Math.sin(p[0] * 17 - p[2] * 13); o.s *= 1 + 0.13 * v2; o.snow = Math.max(o.snow ?? 0, Math.max(0, v2 - 0.75) * 0.5); } return o; }) as [RV, RV, RV]), [0, 1, 0]));
  const far = tier === 2;
  // Near and mid: a soffit under the overhang and an edge wall along every boundary loop (shared vertices: no seam).
  if (!far) surf.tris.forEach((t, i) => push(...(t.map((v) => ({ ...rv([surf.pos[v]![0], surf.pos[v]![1] - SOFFIT, surf.pos[v]![2]], [0, -1, 0], 0.5), o: surf.own[i] })) as [RV, RV, RV]), [0, -1, 0]));
  const vown: number[] = [];
  surf.tris.forEach((t, i) => { for (const v of t) vown[v] ??= surf.own[i]!; });
  const loops = boundaryLoops(surf), mid = tier === 1;
  for (const L of loops) for (let i = 0; i < L.length; i++) {
    const a = surf.pos[L[i]!]!, b = surf.pos[L[(i + 1) % L.length]!]!, o = unit(cross(sub(b, a), [0, 1, 0]));
    const w = vown[L[i]!], A = { ...rv(a, o, 0.6), o: w }, B = { ...rv(b, o, 0.6), o: w }, C = { ...rv([b[0], b[1] - SOFFIT, b[2]], o, 0.5), o: w }, D = { ...rv([a[0], a[1] - SOFFIT, a[2]], o, 0.5), o: w };
    push(A, B, C, o); push(A, C, D, o);
  }

  // Eave and verge: one fascia swept along every boundary loop (the rake of a gable is the same loop as the eave, so the bargeboard is continuous with the eave rim).
  const k = st.eave ?? 1, E = thatch ? THATCH_EAVE : { out: k, up: k, down: k }, fTone = thatch ? 0.96 : st.airy ? 1.14 : 0.88; // (airy: a thick rounded eave, paler than the slope)
  const prof = (far ? FAR_PROFILE : fasciaProfile(mid ? (st.eastern ? 0 : 1) : 3)).map((q) => ({ ...q, a: q.a * E.out, b: q.b * (q.b > 0 ? E.up : E.down) }));
  for (const full of loops) {
    // (the mid and far copies thin the loop along straight runs, but keep the vertices a dormer is buried along)
    const L = tier > 0 && !full.some((v) => surf.bur.has(v) || surf.small.has(v)) ? thin(full.map((v) => surf.pos[v]!), true, far ? FAR_SLACK : st.eastern ? 0.02 : 0.008).map((i) => full[i]!) : full;
    const n = L.length, P = L.map((v) => surf.pos[v]!), on: V3[] = P.map((a, i) => { const b = P[(i + 1) % n]!, e = sub(b, a), l = Math.hypot(e[0], e[2]) || 1; return [-e[2] / l, 0, e[0] / l]; });
    const shr = L.map((v) => (surf.bur.has(v) ? 0.2 : surf.small.has(v) ? 0.6 : 1)); // the dormer fascia pinches into the main roof at its back
    const keep = L.map((v, i) => !(surf.bur.has(v) && surf.bur.has(L[(i + 1) % n]!))); // (edges buried in the main roof carry no fascia)
    if (!keep.some((x) => x)) continue;
    const ring = P.map((p, i) => {
      const kp = keep[(i + n - 1) % n]!, kn = keep[i]!;
      if (!kp && !kn) return null;
      const n1 = kp ? on[(i + n - 1) % n]! : on[i]!, n2 = kn ? on[i]! : on[(i + n - 1) % n]!, k = 1 + n1[0] * n2[0] + n1[2] * n2[2], mx = (n1[0] + n2[0]) / Math.max(0.4, k), mz = (n1[2] + n2[2]) / Math.max(0.4, k), ml = Math.hypot(mx, mz) || 1, cl = Math.min(1, 2.2 / ml), mu: V3 = [mx / ml, 0, mz / ml];
      const sh = shr[i]!; return prof.map((q) => ({ wood: st.turf, o: vown[L[i]!], ...rv([p[0] + mx * cl * q.a * sh, p[1] + q.b * sh, p[2] + mz * cl * q.a * sh], unit([mu[0] * q.na, q.nb, mu[2] * q.na]), fTone * (0.72 + 0.4 * (q.nb * 0.5 + 0.5))) }));
    });
    for (let i = 0; i < n; i++) {
      if (!keep[i]) continue;
      for (let j = 0; j < (far ? prof.length - 1 : prof.length); j++) { // (the far section is open towards the roof)
        const i2 = (i + 1) % n, j2 = (j + 1) % prof.length, a = ring[i]![j]!, b = ring[i2]![j]!, c = ring[i2]![j2]!, d = ring[i]![j2]!, h: V3 = [a.n[0] + c.n[0], a.n[1] + c.n[1], a.n[2] + c.n[2]];
        push(a, b, c, h); push(a, c, d, h);
      }
    }
  }

  // Turf: tufts of grass hanging over the edge log, near only.
  if (st.turf && !mid && !far) for (const L of loops) for (let i = 0; i < L.length; i++) {
    const a = surf.pos[L[i]!]!, b = surf.pos[L[(i + 1) % L.length]!]!, e = sub(b, a), len = Math.hypot(e[0], e[1], e[2]), flat = Math.hypot(e[0], e[2]) || 1, o: V3 = [-e[2] / flat, 0, e[0] / flat];
    if (Math.abs(e[1]) > 0.35 * flat) continue; // (eaves only: on a rake they read as teeth)
    for (let d = 0.02; d < len; d += 0.045) {
      const h = Math.sin((a[0] + d) * 91.7 + a[2] * 37.1 + d * 131), at = (along: number, out: number, up: number): V3 => [a[0] + (e[0] * along) / len + o[0] * out, a[1] + (e[1] * along) / len + up, a[2] + (e[2] * along) / len + o[2] * out];
      const tone = 0.95 + 0.3 * h, n = unit([o[0], 0.8, o[2]]);
      push(rv(at(d - 0.03, 0.0, 0.085), n, tone * 0.85), rv(at(d + 0.03, 0.0, 0.085), n, tone * 0.85), rv(at(d + 0.025 * h, 0.095 + 0.02 * h, 0.035 - 0.03 * Math.abs(h)), n, tone * 1.15), n);
    }
  }

  // Turf: tufts of grass standing out of the sod, near only (hashed from the triangle, so they never move).
  if (st.turf && !far) surf.tris.forEach((t, i) => {
    const [A, B, C] = t.map((v) => surf.pos[v]!) as [V3, V3, V3], nn = cross(sub(B, A), sub(C, A)), area = Math.hypot(nn[0], nn[1], nn[2]) / 2;
    const dice = Math.sin(A[0] * 57.3 + B[2] * 91.1 + C[1] * 13.7) * 43758.5453; // (a share of a tuft per small triangle)
    for (let k = 0, n = Math.floor(area * (mid ? 9 : 30) + dice - Math.floor(dice)); k < n; k++) {
      const h = (j: number) => { const x = Math.sin(A[0] * 127.1 + B[2] * 311.7 + k * 74.7 + j * 19.3) * 43758.5453; return x - Math.floor(x); };
      let u = h(1), w = h(2);
      if (u + w > 1) { u = 1 - u; w = 1 - w; }
      const x = A[0] + (B[0] - A[0]) * u + (C[0] - A[0]) * w, y = A[1] + (B[1] - A[1]) * u + (C[1] - A[1]) * w, z = A[2] + (B[2] - A[2]) * u + (C[2] - A[2]) * w, r = (mid ? 0.045 : 0.022) + 0.012 * h(3), a = h(4) * 6.2832, tone = 0.9 + 0.3 * h(5);
      for (const turn of [0, 1.57]) {
        const dx = Math.cos(a + turn) * r, dz = Math.sin(a + turn) * r, face: V3 = [-Math.sin(a + turn), 0.6, Math.cos(a + turn)];
        const a0 = { ...rv([x - dx, y - 0.005, z - dz], [0, 1, 0], tone * 0.9), o: surf.own[i] }, a1 = { ...rv([x + dx, y - 0.005, z + dz], [0, 1, 0], tone * 0.9), o: surf.own[i] }, tip = { ...rv([x + dz * 0.5, y + 0.028 + 0.03 * h(6), z - dx * 0.5], [0, 1, 0], tone * 1.12), o: surf.own[i] };
        push(a0, a1, tip, face); push(a0, a1, tip, [-face[0], -face[1], -face[2]]); // (both sides: a blade is seen from anywhere)
      }
    }
  });

  // Ridge and hip caps along the crease chains, a hub where three or more meet.
  const { chains, hubs } = creaseChains(surf, fn);
  const capMesh = (m: Mesh, tone: number, mark?: { wood?: boolean; snow?: number; o?: number }) => { const nv = meshVerts(m); for (let i = 0; i < m.idx.length; i += 3) { const [a, b, c] = [m.idx[i]!, m.idx[i + 1]!, m.idx[i + 2]!].map((j) => rv([m.pos[j * 3]!, m.pos[j * 3 + 1]!, m.pos[j * 3 + 2]!], nv[j]!, tone * (0.86 + 0.3 * Math.max(0, nv[j]![1])))).map((o) => ({ ...o, ...mark })) as [RV, RV, RV]; push(a, b, c, [a.n[0] + b.n[0] + c.n[0], a.n[1] + b.n[1] + c.n[1], a.n[2] + b.n[2] + c.n[2]]); } };
  const edge = new Set(loops.flat());
  const capR = thatch ? THATCH_RIDGE : st.capR ?? CAP_R, capTone = thatch ? 0.72 : st.capTone ?? 0.95;
  /** A thatcher's decoration along a ridge roll: crossed hazel spars pegged over it, every `step` metres. */
  const spars = (path: readonly V3[], step: number): void => {
    let done = step / 2;
    for (let i = 0; i + 1 < path.length; i++) {
      const a = path[i]!, b = path[i + 1]!, d = sub(b, a), len = Math.hypot(d[0], d[1], d[2]), flat = Math.hypot(d[0], d[2]) || 1, u = unit(d), sx = -d[2] / flat, sz = d[0] / flat, r = THATCH_RIDGE;
      for (; done < len; done += step) {
        const at = (along: number, side: number, up: number): V3 => [a[0] + u[0] * (done + along) + sx * side, a[1] + u[1] * (done + along) + up, a[2] + u[2] * (done + along) + sz * side];
        for (const g of [-1, 1]) capMesh(tubeSweep([at(-g * step * 0.42, -r, r * 0.25), at(0, 0, r * 1.12), at(g * step * 0.42, r, r * 0.25)], 0.011, 3, false), 0.5);
      }
      done -= len;
    }
  };
  const chainLen = (ch: number[]) => ch.reduce((a, v, i) => (i ? a + Math.hypot(...sub(surf.pos[v]!, surf.pos[ch[i - 1]!]!)) : 0), 0);
  const joint = new Set([...hubs, ...loops.flat()]);
  // (a swept roof has short stray creases round its curled corners and in the slopes: a cap only where a chain is long, or runs from a junction or edge to another)
  const caps = st?.ornaments ? chains.filter((ch) => ch.some((v) => surf.hl[v]! > 0.25 * RM) && (chainLen(ch) > 0.5 || (chainLen(ch) > 0.22 && joint.has(ch[0]!) && joint.has(ch[ch.length - 1]!)))) : chains; // (nor along the kink of the swept eave, which runs low and level)
  const surfY = (x: number, z: number): number | null => {
    for (const [a, b, c] of surf.tris) {
      const A = surf.pos[a]!, B = surf.pos[b]!, C = surf.pos[c]!, d = (B[2] - C[2]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[2] - C[2]);
      if (Math.abs(d) < 1e-12) continue;
      const l1 = ((B[2] - C[2]) * (x - C[0]) + (C[0] - B[0]) * (z - C[2])) / d, l2 = ((C[2] - A[2]) * (x - C[0]) + (A[0] - C[0]) * (z - C[2])) / d, l3 = 1 - l1 - l2;
      if (l1 >= -1e-6 && l2 >= -1e-6 && l3 >= -1e-6) return l1 * A[1] + l2 * B[1] + l3 * C[1];
    }
    return null;
  };
  /** Drifted snow along a level ridge: an uneven band lying on both slopes, heavier here, thin there and dying out at the ends (a swept tube read as a white pipe). */
  const drifts = (path: readonly V3[], who: number | undefined): void => {
    const step = far ? 0.5 : mid ? 0.2 : 0.1, pts: V3[] = [path[0]!];
    for (let i = 0; i + 1 < path.length; i++) { const a = path[i]!, b = path[i + 1]!, n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / step)); for (let k = 1; k <= n; k++) pts.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, a[2] + ((b[2] - a[2]) * k) / n]); }
    const run = pts.map(() => 0);
    for (let i = 1; i < pts.length; i++) run[i] = run[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![2] - pts[i - 1]![2]);
    // Across the band: a rounded section, the edges thin on the slopes. Far away only the edges and the crest.
    const across = far ? [-1, 0, 1] : [-1, -0.6, 0, 0.6, 1];
    const rows = pts.map((p, i): RV[] => {
      const d = sub(pts[Math.min(pts.length - 1, i + 1)]!, pts[Math.max(0, i - 1)]!), l = Math.hypot(d[0], d[2]) || 1, sx = -d[2] / l, sz = d[0] / l;
      // (long, slow swells: a width that changed within a tile or two read as a saw blade)
      const wave = (f: number) => 0.5 + 0.5 * Math.sin(p[0] * f + p[2] * f * 0.73) * Math.sin(p[2] * f * 0.61 - p[0] * f * 0.37 + 1.3);
      const e = Math.min(1, Math.min(run[i]!, run[run.length - 1]! - run[i]!) / 0.22), end = Math.sqrt(0.08 + 0.92 * e * (2 - e)); // a round tip
      return across.map((side) => {
        const w = side * end * (0.1 + 0.1 * wave(side < 0 ? 3.1 : 3.9)), x = p[0] + sx * w, z = p[2] + sz * w, a = Math.abs(side);
        const on = surfY(x, z) ?? p[1] - 0.12, y = side ? on + (a < 1 ? 0.04 * end : 0.006) : p[1] + 0.052 + 0.02 * end * (1 + wave(2.3)); // (the crest over the ridge log)
        return { ...rv([x, y, z], unit([sx * side * 0.8, 1, sz * side * 0.8]), a < 1 ? 1.04 : 0.95), o: who, snow: a < 1 ? 1 : 0.85 };
      });
    });
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < across.length; j++) { const a = rows[i]![j]!, b = rows[i + 1]![j]!, c = rows[i + 1]![j + 1]!, d = rows[i]![j + 1]!; push(a, b, c, [0, 1, 0]); push(a, c, d, [0, 1, 0]); }
  };
  for (const ch of caps) if (ch.length >= 2) {
    const path = ch.map((v) => [surf.pos[v]![0], surf.pos[v]![1] + 0.012, surf.pos[v]![2]] as V3), who = vown[ch[ch.length >> 1]!];
    // A cap that runs out to the eave stops inside the rim (its round end stood proud of the corner).
    for (const [i, j] of [[0, 1], [path.length - 1, path.length - 2]] as const) {
      if (st.ornaments || !edge.has(ch[i]!) || edge.has(ch[j]!) && path.length === 2) continue;
      const a = path[i]!, b = path[j]!, d = sub(b, a), l = Math.hypot(d[0], d[1], d[2]), f = Math.min(0.5, CAP_TRIM / (l || 1));
      path[i] = [a[0] + d[0] * f, a[1] + d[1] * f - 0.012, a[2] + d[2] * f];
    }
    // (on a hall the level ridge carries a drift of snow, the hips stay bare timber)
    const level = !!norse && Math.abs(path[path.length - 1]![1] - path[0]![1]) < 0.35 * Math.hypot(path[path.length - 1]![0] - path[0]![0], path[path.length - 1]![2] - path[0]![2]);
    // (thatch: only the level ridge gets its pegged roll; rolls down the hips drew a U round every fold)
    if (thatch && Math.abs(path[path.length - 1]![1] - path[0]![1]) > 0.3 * Math.hypot(path[path.length - 1]![0] - path[0]![0], path[path.length - 1]![2] - path[0]![2])) continue;
    if (norse && level) { drifts(path, who); if (!far) capMesh(tubeSweep(path.map((p): V3 => [p[0], p[1] - LOG_SINK, p[2]]), capR * 0.8, mid ? 4 : 6, false), capTone, { wood: true, o: who }); continue; }
    if (!far) { capMesh(tubeSweep(path, capR, mid ? (st.eastern ? 4 : 5) : 8, false), capTone, { o: who, ...(norse && { wood: true }) }); if (thatch && !mid) spars(path, 0.19); continue; } // (the pegs are under a pixel beyond the near tier)
    // Far: a low tent of two faces along the thinned chain.
    const P = thin(path, false).map((i) => path[i]!), side = P.map((p, i): [V3, V3, V3] => { const d = sub(P[Math.min(P.length - 1, i + 1)]!, P[Math.max(0, i - 1)]!), l = Math.hypot(d[0], d[2]) || 1, ox = (-d[2] / l) * capR, oz = (d[0] / l) * capR; return [[p[0] + ox, p[1] - 0.03, p[2] + oz], [p[0], p[1] + capR * 0.8, p[2]], [p[0] - ox, p[1] - 0.03, p[2] - oz]]; });
    for (let i = 0; i + 1 < side.length; i++) for (const j of [0, 1]) {
      const n: V3 = unit([side[i]![j * 2]![0] - P[i]![0], 0.05, side[i]![j * 2]![2] - P[i]![2]]), up: V3 = [0, 1, 0];
      const k = capTone / 0.95, lo = (j ? 1.1 : 0.85) * k, hi = (j ? 0.85 : 1.1) * k, a = rv(side[i]![j]!, j ? up : n, lo), b = rv(side[i + 1]![j]!, j ? up : n, lo), c = rv(side[i + 1]![j + 1]!, j ? n : up, hi), d = rv(side[i]![j + 1]!, j ? n : up, hi), h: V3 = [n[0], 1, n[2]];
      push(a, b, c, h); push(a, c, d, h);
      for (const o of [a, b, c, d]) o.o = who;
    }
  }
  // Halls: the two rake boards run on past the gable peak and cross; on a great hall each ends in a dragon head.
  if (norse) for (const L of loops) gablePeaks(L.map((v) => surf.pos[v]!), (peak, out, sides) => {
    for (const from of sides) {
      const d = unit(sub(peak, from)), f = unit([d[0], 0, d[2]]), at = (along: number, ahead = 0, up = 0): V3 => [peak[0] + out[0] * 0.04 + d[0] * along + f[0] * ahead, peak[1] + d[1] * along + up, peak[2] + out[2] * 0.04 + d[2] * along + f[2] * ahead];
      capMesh(tubeSweep([at(-0.12), at(0.17)], 0.024, far ? 3 : 6, false), 0.8, { wood: true });
      if (!norse.great) continue;
      capMesh(tubeSweep([at(0.16), at(0.19, 0.035, 0.04), at(0.19, 0.095, 0.045)], 0.032, far ? 3 : 6, false), 1.05, { wood: true }); // neck and skull
      capMesh(tubeSweep([at(0.19, 0.08, 0.038), at(0.19, 0.16, 0.062)], 0.018, far ? 3 : 5, false), 1.15, { wood: true }); // upturned snout
      if (far) continue;
      capMesh(tubeSweep([at(0.18, 0.075, 0.02), at(0.18, 0.135, 0.0)], 0.012, 5, false), 0.9, { wood: true }); // lower jaw
      capMesh(tubeSweep([at(0.18, 0.04, 0.06), at(0.19, 0.0, 0.11)], 0.011, 4, false), 1.2, { wood: true }); // horn
    }
  });
  if (st.ornaments) {
    // Ends of the ridges and hips at the roof's edge: a high one is a gable end of the main ridge and gets a tall curled tail (shibi), a low one is a hip at an eave corner and turns up into a tip.
    const done: V3[] = [];
    for (const ch of caps) for (const [v, u] of [[ch[0]!, ch[1]!], [ch[ch.length - 1]!, ch[ch.length - 2]!]] as const) {
      const at0 = surf.pos[v]!;
      if (!edge.has(v) || done.some((o) => Math.hypot(...sub(o, at0)) < 0.25)) continue;
      done.push(at0);
      const p = surf.pos[v]!, q = surf.pos[u]!, d = unit([p[0] - q[0], 0, p[2] - q[2]]), at = (o: number, z: number): V3 => [p[0] + d[0] * o, p[1] + z, p[2] + d[2] * o];
      const high = surf.hl[v]! > 0.3 * RM, path = high ? [at(-0.07, 0.02), at(0.03, 0.07), at(0.045, 0.15), at(-0.02, 0.21)] : [at(-0.08, 0.02), at(0.04, 0.035), at(0.11, 0.08), at(0.135, 0.15)];
      const r = high ? capR * 1.25 : capR * 0.85;
      for (let i = 0; i < 3; i++) capMesh(tubeSweep([path[i]!, path[i + 1]!], r * [1, 0.72, 0.42][i]!, far ? 3 : 5, false), capTone);
    }
  }
  if (far) return { tris };
  if (st.rafters && !mid) for (const L of loops) for (let i = 0; i < L.length; i++) {
    // Rafter ends under the deep eave: stubby beams running inward from the edge, along the level eaves only.
    const a = surf.pos[L[i]!]!, b = surf.pos[L[(i + 1) % L.length]!]!, len = Math.hypot(b[0] - a[0], b[2] - a[2]);
    if (len < 0.04 || Math.abs(b[1] - a[1]) > 0.3 * len || surf.hl[L[i]!]! > 0.3 * RM) continue;
    const ex = (b[0] - a[0]) / len, ez = (b[2] - a[2]) / len, out: V3 = unit(cross(sub(b, a), [0, 1, 0])), n = Math.max(1, Math.round(len / 0.11)), w = 0.017;
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n, at = (s: number, o: number, y: number): V3 => [a[0] + (b[0] - a[0]) * t + ex * s + out[0] * o, a[1] + (b[1] - a[1]) * t + y, a[2] + (b[2] - a[2]) * t + ez * s + out[2] * o];
      const quad = (p: V3, q: V3, r: V3, s: V3, h: V3, tone: number) => { push(rv(p, h, tone), rv(q, h, tone), rv(r, h, tone), h); push(rv(p, h, tone), rv(r, h, tone), rv(s, h, tone), h); };
      const y1 = -SOFFIT, y0 = -SOFFIT - 0.032, o1 = 0.01, o0 = -0.14;
      quad(at(-w, o0, y0), at(w, o0, y0), at(w, o1, y0), at(-w, o1, y0), [0, -1, 0], 0.62);
      quad(at(-w, o1, y0), at(w, o1, y0), at(w, o1, y1), at(-w, o1, y1), out, 1.25);
      for (const sg of [-1, 1]) quad(at(sg * w, o0, y0), at(sg * w, o1, y0), at(sg * w, o1, y1), at(sg * w, o0, y1), [ex * sg, 0, ez * sg], 0.55);
    }
  }
  for (const v of hubs) { // a small ball hides the flat ends of the three tubes
    const p = surf.pos[v]!;
    capMesh(tubeSweep([[p[0], p[1] + 0.004, p[2]], [p[0], p[1] + 0.03, p[2]]], capR * (st.ornaments ? 1.35 : 1.2), mid ? (st.eastern ? 4 : 5) : 8, false), capTone, { o: vown[v] });
  }
  // Chimney flashing: a rounded collar swept round the stack where it crosses the roof (the tile field is cut around it).
  for (const h of surf.holes) {
    const lift = (pts: [number, number][]) => pts.map(([x, z]) => [x, (surfY(x, z) ?? surfY(h.c[0], h.c[1]) ?? 0) + 0.012, z] as V3);
    if (h.ring) capMesh(tubeSweep(lift(h.ring), 0.03, mid ? 4 : 6, true), 0.74);
    if (h.valley) capMesh(tubeSweep(lift(h.valley), 0.02, mid ? 4 : 6, false), 0.74);
  }
  return { tris };
}
