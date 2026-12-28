// QA mesh-integrity checker : builds a window of quad columns of a town at a distance tier, headlessly, and checks the triangle soup. Used by e2e/swarm.mjs (through e2e/pagekit.mjs) and the shell tests; the gap and hole check of the drawn town is e2e/holes.mjs.
// Units are world units: P = 0.25 is one person (about 1.7 m), so 1 mm is about 0.00015 units.
import { Scene } from 'three';
import { P as PERSON } from '../config';
import { SLOT } from '../modules/kit';
import { vertexNeighbors } from '../grid/grid';
import { createWorld, type World } from '../world';
import { newGeo, type Geo } from '../render/town/place';
import { shellOn } from '../theme/bay/kit/roof2';
import { theme } from '../theme';

export const SLOT_NAME: Record<number, string> = {};
for (const [k, v] of Object.entries(SLOT)) SLOT_NAME[v] = k;
const slotName = (s: number) => (s < 4 ? `WALL${s}` : s < 8 ? `ROOF${s - 4}` : s >= 41 && s <= 44 ? `STONEB${s - 41}` : s >= 47 && s <= 50 ? `AWNINGB${s - 47}` : SLOT_NAME[s] ?? `slot${s}`);

export interface Finding { world: string; town: number; win: number; tier: number; check: string; cls: string; part: string; cell: string; x: number; y: number; z: number; size: number; note?: string }
export interface Soup { n: number; pos: Float32Array; nor: Float32Array; col: Float32Array; slot: Uint8Array; cell: Int32Array; cells: { q: number; s: number; kind: string }[] }

/** Slots that are solid matter (not ground shading or paint): what a ray may hit as a wall. */
const SOLID = (sl: number) => sl < 16 && sl !== SLOT.GLASS && sl !== SLOT.SHUTTER && sl !== SLOT.DOOR || sl === SLOT.TIMBER || sl === SLOT.STONE || (sl >= SLOT.STONE1 && sl <= SLOT.STONEB + 3) || sl === SLOT.CHIMNEY;
/** Structural surfaces (walls, roofs, stone bodies, ground layers): an open edge here is a visible defect. The rest is relief (beams, shutters, rails, stones laid on a wall) whose edges are open by design (beam ends are left open, see Kit.beam); findings there are classed `detail`. */
const STRUCT = (sl: number) => sl < 8 || sl === SLOT.STONE || (sl >= SLOT.STONE1 && sl <= SLOT.STONE5) || (sl >= SLOT.STONEB && sl < SLOT.STONEB + 4) || sl === SLOT.CHIMNEY || sl === SLOT.ROAD || sl === SLOT.SIDEWALK || sl === SLOT.CURB || sl === SLOT.WATER || sl === SLOT.MEADOW || sl === SLOT.SAND || sl === SLOT.BANKMIX || sl === SLOT.BANKWET || sl === SLOT.PLANK || sl === SLOT.DARK;
const E_WELD = 1e-4, E_MM = 1.5e-4; // ~0.5 mm weld, ~1 mm tolerance
const sub = (a: number[], b: number[]) => [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!];
const cross = (a: number[], b: number[]) => [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!];
const dot = (a: number[], b: number[]) => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;

/** Window: the centre quad and every quad sharing a vertex with it. */
export function windowOf(w: World, c: number): number[] {
  const { grid } = w, out = new Set<number>([c]);
  for (let k = 0; k < 4; k++) for (const q of grid.vertexQuads[grid.quads[c * 4 + k]!]!) out.add(q);
  return [...out];
}

/** Build the window's triangle soup at `tier`, cell by cell (ground slot 0, building slots, stilts), keeping which cell each triangle came from. */
export function buildSoup(w: World, quads: number[], tier: number): Soup {
  const town = w.town as unknown as { appendCell(q: number, s: number, g: Geo, tier: number): boolean; appendStilts(q: number, s: number, g: Geo, tier: number): boolean; appendRoofGroup(gi: number, g: Geo, tier: number): boolean; excluded: Set<number>; slots: number };
  const { grid, occ } = w, pos: number[] = [], nor: number[] = [], col: number[] = [], slot: number[] = [], cell: number[] = [], cells: Soup['cells'] = [];
  const add = (q: number, s: number, kind: string, f: (g: Geo) => boolean) => {
    const g = newGeo(); g.tag = [];
    if (!f(g) || !g.pos.length) return;
    const id = cells.push({ q, s, kind }) - 1;
    for (const a of g.pos) pos.push(a);
    for (const a of g.nor) nor.push(a);
    for (const a of g.col) col.push(a);
    for (const a of g.tag!) { slot.push(a); cell.push(id); }
  };
  for (const q of quads) {
    let maxH = 0, any = false;
    for (let k = 0; k < 4; k++) { const v = grid.quads[q * 4 + k]!; maxH = Math.max(maxH, occ.floors(v)); any ||= occ.ground(v) !== 0; }
    if (!any) continue;
    for (let s = 0; s <= maxH + 1; s++) {
      if (town.excluded.has(q * town.slots + s)) continue;
      add(q, s, s === 0 ? 'ground' : 'cell', (g) => town.appendCell(q, s, g, tier));
      if (s > 0) add(q, s, 'stilt', (g) => town.appendStilts(q, s, g, tier));
    }
  }
  if (shellOn()) for (const gi of (w.town as unknown as { roofGroupsOf(q: number[]): number[] }).roofGroupsOf(quads)) add(quads[0]!, 1, 'roof2', (g) => town.appendRoofGroup(gi, g, tier));
  return { n: slot.length, pos: Float32Array.from(pos), nor: Float32Array.from(nor), col: Float32Array.from(col), slot: Uint8Array.from(slot), cell: Int32Array.from(cell), cells };
}

/** The checker for one soup. `inner(x, z)` says whether a world point belongs to the centre quad (findings elsewhere in the window are ignored: the ring is only context). */
export class Checker {
  readonly out: Finding[] = [];
  private tri: number[][][] = []; private nrm: number[][] = []; private area: Float64Array;
  private bins = new Map<number, number[]>(); private readonly BIN = 0.25;
  constructor(private readonly s: Soup, private readonly w: World, private readonly inner: (x: number, z: number) => boolean, private readonly base: Pick<Finding, 'world' | 'town' | 'win' | 'tier'>, private readonly maxPerCheck = 40) {
    const { n, pos } = s; this.area = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const a = [pos[i * 9]!, pos[i * 9 + 1]!, pos[i * 9 + 2]!], b = [pos[i * 9 + 3]!, pos[i * 9 + 4]!, pos[i * 9 + 5]!], c = [pos[i * 9 + 6]!, pos[i * 9 + 7]!, pos[i * 9 + 8]!];
      this.tri.push([a, b, c]);
      const nn = cross(sub(b, a), sub(c, a)), l = Math.hypot(nn[0]!, nn[1]!, nn[2]!);
      this.area[i] = l / 2; this.nrm.push(l > 0 ? [nn[0]! / l, nn[1]! / l, nn[2]! / l] : [0, 0, 0]);
      const x0 = Math.floor(Math.min(a[0]!, b[0]!, c[0]!) / this.BIN), x1 = Math.floor(Math.max(a[0]!, b[0]!, c[0]!) / this.BIN), z0 = Math.floor(Math.min(a[2]!, b[2]!, c[2]!) / this.BIN), z1 = Math.floor(Math.max(a[2]!, b[2]!, c[2]!) / this.BIN);
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const k = x * 100003 + z; const l2 = this.bins.get(k); if (l2) l2.push(i); else this.bins.set(k, [i]); }
    }
  }
  private ground(x: number, z: number) { return this.w.groundAt(x, -z); }
  private part(i: number) { const c = this.s.cells[this.s.cell[i]!]!; return `${c.kind}:${slotName(this.s.slot[i]!)}`; }
  private cellOf(i: number) { const c = this.s.cells[this.s.cell[i]!]!; return `q${c.q}s${c.s}`; }
  private count: Record<string, number> = {};
  private push(check: string, cls: string, i: number, p: number[], size: number, note?: string) {
    if (!this.inner(p[0]!, p[2]!)) return;
    if ((check === 'hole' || check === 'crack') && !STRUCT(this.s.slot[i]!)) cls += '-detail';
    const k = check + cls; this.count[k] = (this.count[k] ?? 0) + 1;
    if (this.count[k]! > this.maxPerCheck) return;
    this.out.push({ ...this.base, check, cls, part: this.part(i), cell: this.cellOf(i), x: +p[0]!.toFixed(3), y: +p[1]!.toFixed(3), z: +p[2]!.toFixed(3), size: +size.toFixed(5), note });
  }
  /** Per-class totals before the per-class cap (findings are capped per window; the totals are what the rates use). */
  get totals() { return this.count; }

  /** Moller-Trumbore, first hit along dir from o (any direction); returns [t, tri] of the nearest hit with t in (tmin, tmax]. */
  private firstHit(o: number[], d: number[], tmax: number, skip: (i: number) => boolean, tmin = 1e-5): [number, number] | null {
    const hl = Math.hypot(d[0]!, d[2]!), steps = hl < 1e-9 ? 1 : Math.max(1, Math.ceil((tmax * hl) / (this.BIN * 0.7)));
    let best = Infinity, bi = -1; const seen = new Set<number>(), seenBin = new Set<number>();
    for (let st = 0; st <= steps; st++) {
      const t = (st / steps) * tmax, bx = Math.floor((o[0]! + d[0]! * t) / this.BIN), bz = Math.floor((o[2]! + d[2]! * t) / this.BIN), key = bx * 100003 + bz;
      if (seenBin.has(key)) continue; seenBin.add(key);
      for (const i of this.bins.get(key) ?? []) {
        if (seen.has(i)) continue; seen.add(i);
        if (skip(i)) continue;
        const [a, b, c] = this.tri[i]!, e1 = sub(b!, a!), e2 = sub(c!, a!), pv = cross(d, e2), det = dot(e1, pv);
        if (Math.abs(det) < 1e-12) continue;
        const inv = 1 / det, tv = sub(o, a!), u = dot(tv, pv) * inv; if (u < 0 || u > 1) continue;
        const qv = cross(tv, e1), v = dot(d, qv) * inv; if (v < 0 || u + v > 1) continue;
        const tt = dot(e2, qv) * inv; if (tt > tmin && tt < best && tt <= tmax) { best = tt; bi = i; }
      }
    }
    return bi < 0 ? null : [best, bi];
  }
  /** Is point p inside a solid of the soup (first hit of an upward ray is a back face), ignoring triangles for which `skip` is true? */
  private inside(p: number[], skip: (i: number) => boolean): boolean {
    const h = this.firstHit(p, [0, 1, 0], 6, (i) => skip(i) || !SOLID(this.s.slot[i]!) || this.s.cells[this.s.cell[i]!]!.kind === 'ground');
    return !!h && this.nrm[h[1]!]![1]! > 0.02;
  }

  /** Camera view directions (travel direction of a view ray): 8 yaws, two pitches above the horizon looking down. */
  private readonly views: number[][] = (() => { const o: number[][] = []; for (const pit of [28, 58]) for (let k = 0; k < 8; k++) { const p = pit * Math.PI / 180, y = k * Math.PI / 4 + 0.2; o.push([Math.cos(p) * Math.sin(y), -Math.sin(p), Math.cos(p) * Math.cos(y)]); } return o; })();
  /** Can a camera see through the surface at p (a point in the gap, in the open surface's plane, normal n)? A view ray enters at p from the front side with nothing in front of it (back faces are culled by the game, so they do not block), and the first thing behind p is the back of a surface (the inside of a part) or nothing, not a painted front face. */
  private seeThrough(p: number[], n: number[]): boolean {
    for (const v of this.views) {
      if (dot(n, v) > -0.15) continue;
      const h = this.firstHit(p, v, 3, () => false, 2e-4);
      if (!h || dot(this.nrm[h[1]]!, v) < 1e-6) continue; // ground or a front face behind: painted
      const nv = [-v[0]!, -v[1]!, -v[2]!];
      if (this.firstHit(p, nv, 4, (j) => dot(this.nrm[j]!, v) >= -1e-6, 2e-4)) continue; // something in front hides it
      return true;
    }
    return false;
  }
  /** Is p inside a solid? Majority of 5 rays (up and four horizontal): the first solid triangle each meets is a back face. */
  private insideVote(p: number[], skip: (i: number) => boolean): boolean {
    let yes = 0;
    for (const d of [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) {
      const h = this.firstHit(p, d, 3, (i) => skip(i) || !SOLID(this.s.slot[i]!) || this.s.cells[this.s.cell[i]!]!.kind === 'ground', 1e-4);
      if (h && dot(this.nrm[h[1]!]!, d) > 0.02) yes++;
    }
    return yes >= 3;
  }

  // ---- 5: degenerate, NaN
  degenerate() {
    const { s } = this;
    for (let i = 0; i < s.n; i++) {
      const bad = [...this.tri[i]!.flat(), ...s.nor.subarray(i * 9, i * 9 + 9), ...s.col.subarray(i * 9, i * 9 + 9)].some((x) => !Number.isFinite(x));
      const c = this.tri[i]![0]!;
      if (bad) this.push('degenerate', 'nan', i, c, 0);
      else if (this.area[i]! < 1e-9) this.push('degenerate', 'zero-area', i, c, this.area[i]!);
      else if (this.area[i]! > 5e-6) { // (a sliver smaller than float32 noise at 20 m from the origin has no reliable face normal) stored normal against the triangle: a smooth normal that points into the solid
        let d = 0; for (let j = 0; j < 3; j++) d += s.nor[i * 9 + j * 3]! * this.nrm[i]![0]! + s.nor[i * 9 + j * 3 + 1]! * this.nrm[i]![1]! + s.nor[i * 9 + j * 3 + 2]! * this.nrm[i]![2]!;
        if (d / 3 < -0.2) this.push('degenerate', 'normal-flipped-vs-winding', i, c, d / 3);
      }
    }
  }

  /** Is p on (within 1 mm) another triangle's surface, or inside a solid? (`self`: the triangle p belongs to.) */
  private embedded(p: number[], self: number): boolean {
    for (let bx = Math.floor((p[0]! - E_MM) / this.BIN); bx <= Math.floor((p[0]! + E_MM) / this.BIN); bx++) for (let bz = Math.floor((p[2]! - E_MM) / this.BIN); bz <= Math.floor((p[2]! + E_MM) / this.BIN); bz++) for (const j of this.bins.get(bx * 100003 + bz) ?? []) if (j !== self && pointTri(p, this.tri[j]!) < E_MM * 1.5) return true;
    return this.inside(p, (j) => j === self);
  }

  // ---- 1 and 2: holes, T-junctions, cracks
  edges() {
    const { s } = this, ids = new Map<string, number>(), vid = (p: number[]) => { const k = `${Math.round(p[0]! / E_WELD)},${Math.round(p[1]! / E_WELD)},${Math.round(p[2]! / E_WELD)}`; let v = ids.get(k); if (v === undefined) { v = ids.size; ids.set(k, v); } return v; };
    const ed = new Map<number, { n: number; i: number; a: number[]; b: number[] }>();
    for (let i = 0; i < s.n; i++) {
      const t = this.tri[i]!, v = t.map(vid);
      for (let j = 0; j < 3; j++) {
        const a = v[j]!, b = v[(j + 1) % 3]!; if (a === b) continue;
        const k = Math.min(a, b) * 4194304 + Math.max(a, b), e = ed.get(k);
        if (e) e.n++; else ed.set(k, { n: 1, i, a: t[j]!, b: t[(j + 1) % 3]! });
      }
    }
    const open: { i: number; a: number[]; b: number[] }[] = [];
    for (const e of ed.values()) {
      if (e.n !== 1) continue;
      const ga = this.ground(e.a[0]!, e.a[2]!), gb = this.ground(e.b[0]!, e.b[2]!), ya = e.a[1]! - ga, yb = e.b[1]! - gb;
      if ((ya < 0.003 && yb < 0.003)) continue; // on or under the ground: a wall foot, a sunk foundation, a river bed (the ground and plinth close those)
      open.push(e);
    }
    const hash = new Map<number, number[]>(), HB = 0.1;
    open.forEach((e, k) => { const key = Math.floor(((e.a[0]! + e.b[0]!) / 2) / HB) * 100003 + Math.floor(((e.a[2]! + e.b[2]!) / 2) / HB); const l = hash.get(key); if (l) l.push(k); else hash.set(key, [k]); });
    const inn: number[] = []; open.forEach((e, k) => { if (this.inner((e.a[0]! + e.b[0]!) / 2, (e.a[2]! + e.b[2]!) / 2)) inn.push(k); });
    const stride = Math.max(1, Math.ceil(inn.length / 1500)); // (a window with very many open edges, mostly stone relief, is sampled)
    inn.forEach((k, ord) => {
      if (ord % stride) return;
      const e = open[k]!, mid = [(e.a[0]! + e.b[0]!) / 2, (e.a[1]! + e.b[1]!) / 2, (e.a[2]! + e.b[2]!) / 2];
      if ([0.25, 0.5, 0.75].every((f) => this.embedded([e.a[0]! + (e.b[0]! - e.a[0]!) * f, e.a[1]! + (e.b[1]! - e.a[1]!) * f, e.a[2]! + (e.b[2]! - e.a[2]!) * f], e.i))) { // buried in another surface or solid: a stone or beam sunk into a wall
        if (!STRUCT(s.slot[e.i]!)) this.push('embedded', 'in-shell', e.i, mid, Math.hypot(e.b[0]! - e.a[0]!, e.b[1]! - e.a[1]!, e.b[2]! - e.a[2]!)); // (kit v2: relief may have open edges only when embedded; counted, not a defect)
        return;
      }
      const d = sub(e.b, e.a), L = Math.hypot(d[0]!, d[1]!, d[2]!); if (L < 1e-6) return;
      const u = [d[0]! / L, d[1]! / L, d[2]! / L];
      { // beyond the edge, in the surface's plane: if that point is inside a solid or on another surface, the edge is closed from the outside (a wall meeting a neighbour's rounded edge, a roof tucked into a wall)
        const tt = this.tri[e.i]!, nn = this.nrm[e.i]!, cen = [0, 1, 2].map((a) => (tt[0]![a]! + tt[1]![a]! + tt[2]![a]!) / 3);
        let w = cross(nn, u); if (dot(w, sub(cen, mid)) > 0) w = [-w[0]!, -w[1]!, -w[2]!];
        const wl = Math.hypot(w[0]!, w[1]!, w[2]!); if (wl > 1e-6) {
          const hid = [0.25, 0.5, 0.75].every((f) => { const b = [e.a[0]! + d[0]! * f, e.a[1]! + d[1]! * f, e.a[2]! + d[2]! * f]; return [0.0015, 0.006].some((o) => this.embedded([b[0]! + w[0]! / wl * o, b[1]! + w[1]! / wl * o, b[2]! + w[2]! / wl * o], e.i)); });
          if (hid) return;
        }
      }
      let cover: [number, number][] = [], gap = Infinity, gapOverlap = 0, gapMid = mid;
      const bx = Math.floor(mid[0]! / HB), bz = Math.floor(mid[2]! / HB), R = Math.ceil((L / 2 + 0.2) / HB) + 0;
      for (let ix = bx - R; ix <= bx + R; ix++) for (let iz = bz - R; iz <= bz + R; iz++) for (const m of hash.get(ix * 100003 + iz) ?? []) {
        if (m === k) continue; const f = open[m]!;
        const fa = sub(f.a, e.a), fb = sub(f.b, e.a);
        const ta = dot(fa, u), tb = dot(fb, u);
        const pa = [fa[0]! - u[0]! * ta, fa[1]! - u[1]! * ta, fa[2]! - u[2]! * ta], pb = [fb[0]! - u[0]! * tb, fb[1]! - u[1]! * tb, fb[2]! - u[2]! * tb];
        const da = Math.hypot(pa[0]!, pa[1]!, pa[2]!), db = Math.hypot(pb[0]!, pb[1]!, pb[2]!);
        const lo = Math.max(0, Math.min(ta, tb)), hi = Math.min(L, Math.max(ta, tb));
        if (hi - lo <= 0) continue;
        if (da < E_MM * 1.5 && db < E_MM * 1.5) cover.push([lo, hi]); // collinear partner: the two meet along a line without sharing vertices (a T-junction)
        else if (Math.abs(ta - tb) > 1e-6 && Math.abs(da - db) / Math.abs(ta - tb) < 0.15 && Math.max(da, db) < 0.006 && hi - lo > 0.3 * Math.min(L, Math.abs(ta - tb))) { // near-parallel partner at a distance: a gap
          const dm = (da + db) / 2; if (dm < gap) { gap = dm; gapOverlap = hi - lo; gapMid = [mid[0]! + (pa[0]! + pb[0]!) / 4, mid[1]! + (pa[1]! + pb[1]!) / 4, mid[2]! + (pa[2]! + pb[2]!) / 4]; }
        }
      }
      cover.sort((x, y) => x[0] - y[0]); let reach = 0; for (const [lo, hi] of cover) if (lo <= reach + E_MM) reach = Math.max(reach, hi);
      if (reach >= L - E_MM * 2) this.push('crack', 'tjunction', e.i, mid, L);
      else if (gap < Infinity && gap > E_MM * 1.5 && gapOverlap > 0.3 * L) { // two surfaces end a measured `gap` apart: a crack only if a camera can look through it and it is wide enough to cover a pixel at the near tier (2 mm of world is about 1 px)
        const see = gap >= 0.002 && this.seeThrough(gapMid, this.nrm[e.i]!);
        this.push('crack', see ? 'gap-seethrough' : gap < 0.002 ? 'gap-subpixel' : 'gap-hidden', e.i, gapMid, gap, `width ${(gap / PERSON * 1.7 * 1000).toFixed(1)} mm`);
      } else {
        const nn = this.nrm[e.i]!, tt = this.tri[e.i]!; let w = cross(nn, u); const cen = [0, 1, 2].map((a) => (tt[0]![a]! + tt[1]![a]! + tt[2]![a]!) / 3); if (dot(w, sub(cen, mid)) > 0) w = [-w[0]!, -w[1]!, -w[2]!];
        const wl = Math.hypot(w[0]!, w[1]!, w[2]!) || 1, pb = [mid[0]! + w[0]! / wl * 0.003, mid[1]! + w[1]! / wl * 0.003, mid[2]! + w[2]! / wl * 0.003];
        this.push('hole', this.seeThrough(pb, nn) ? 'seethrough' : 'hidden', e.i, mid, L);
      }
    });
  }

  /**
   * Kit v2 shared-edge rule: two vertices of different triangles that lie within 1 mm of each other must be bit-identical (a shared edge is computed once and both sides take its vertices). Positions are compared as stored (float32).
   * Off in `all()` unless `strictEdges` is set (today's warped kit fails it by design). Vertices are bucketed on a 1 mm grid, so pairs that straddle a bucket border are not seen.
   */
  strictEdges = false;
  bitIdentity() {
    const { s } = this, first = new Map<string, number>(); let seen = 0;
    for (let i = 0; i < s.n; i++) for (let j = 0; j < 3; j++) {
      const o = i * 9 + j * 3, x = s.pos[o]!, y = s.pos[o + 1]!, z = s.pos[o + 2]!, key = `${Math.round(x / E_MM)},${Math.round(y / E_MM)},${Math.round(z / E_MM)}`, f = first.get(key);
      if (f === undefined) { first.set(key, o); continue; }
      if (s.pos[f] !== x || s.pos[f + 1] !== y || s.pos[f + 2] !== z) { seen++; this.push('shared-edge', 'not-bit-identical', i, [x, y, z], Math.hypot(s.pos[f]! - x, s.pos[f + 1]! - y, s.pos[f + 2]! - z)); }
    }
    return seen;
  }

  // ---- 3: z-fighting
  zfight() {
    const { s } = this, seen = new Set<string>(), samples = [[1 / 3, 1 / 3, 1 / 3], [0.6, 0.2, 0.2], [0.2, 0.6, 0.2], [0.2, 0.2, 0.6]];
    const inTri = (p: number[], t: number[][], n: number[]) => { // p on t's plane: same-side test
      for (let j = 0; j < 3; j++) { const a = t[j]!, b = t[(j + 1) % 3]!; if (dot(cross(sub(b, a), sub(p, a)), n) < -1e-10) return false; }
      return true;
    };
    for (let i = 0; i < s.n; i++) {
      if (this.area[i]! < 1e-7) continue;
      const t = this.tri[i]!, n = this.nrm[i]!, mid = [(t[0]![0]! + t[1]![0]! + t[2]![0]!) / 3, 0, (t[0]![2]! + t[1]![2]! + t[2]![2]!) / 3];
      if (!this.inner(mid[0]!, mid[2]!)) continue;
      const d0 = dot(n, t[0]!);
      const x0 = Math.floor(Math.min(t[0]![0]!, t[1]![0]!, t[2]![0]!) / this.BIN), x1 = Math.floor(Math.max(t[0]![0]!, t[1]![0]!, t[2]![0]!) / this.BIN), z0 = Math.floor(Math.min(t[0]![2]!, t[1]![2]!, t[2]![2]!) / this.BIN), z1 = Math.floor(Math.max(t[0]![2]!, t[1]![2]!, t[2]![2]!) / this.BIN);
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) for (const j of this.bins.get(x * 100003 + z) ?? []) {
        if (j <= i || this.s.slot[j] === this.s.slot[i] || this.area[j]! < 1e-7) continue;
        const nj = this.nrm[j]!; if (dot(n, nj) < 0.9995) continue;
        const tj = this.tri[j]!; if (Math.abs(dot(n, tj[0]!) - d0) > 7e-5) continue;
        // overlap: a sample point of one lies inside the other
        let hit = false;
        for (const [a, b, c] of samples) { const p = [0, 1, 2].map((k) => a! * t[0]![k]! + b! * t[1]![k]! + c! * t[2]![k]!); if (inTri(p, tj, nj)) { hit = true; break; } }
        if (!hit) for (const [a, b, c] of samples) { const p = [0, 1, 2].map((k) => a! * tj[0]![k]! + b! * tj[1]![k]! + c! * tj[2]![k]!); if (inTri(p, t, n)) { hit = true; break; } }
        if (!hit) continue;
        const key = `${this.s.cell[i]}:${this.s.slot[i]}|${this.s.cell[j]}:${this.s.slot[j]}`; if (seen.has(key)) continue; seen.add(key);
        this.push('zfight', `${slotName(this.s.slot[i]!)}~${slotName(this.s.slot[j]!)}`, i, mid.map((_, k) => (t[0]![k]! + t[1]![k]! + t[2]![k]!) / 3), Math.min(this.area[i]!, this.area[j]!), this.part(j));
      }
    }
  }

  // ---- 4: poke-through: a part of one cell whose triangle goes through a surface triangle of another cell (a shingle past the eave, a beam through a roof, a prop in a wall)
  poke() {
    const { s } = this, seen = new Set<string>(), TOL = 6e-4;
    const pl = (t: number[][], n: number[], p: number[]) => dot(n, sub(p, t[0]!));
    for (let i = 0; i < s.n; i++) {
      const si = s.slot[i]!, ci = s.cells[s.cell[i]!]!;
      if (ci.kind === 'ground' || this.area[i]! < 1e-7 || !SOLID(si)) continue;
      const t = this.tri[i]!, n = this.nrm[i]!, c = [0, 1, 2].map((a) => (t[0]![a]! + t[1]![a]! + t[2]![a]!) / 3);
      if (!this.inner(c[0]!, c[2]!)) continue;
      const x0 = Math.floor(Math.min(t[0]![0]!, t[1]![0]!, t[2]![0]!) / this.BIN), x1 = Math.floor(Math.max(t[0]![0]!, t[1]![0]!, t[2]![0]!) / this.BIN), z0 = Math.floor(Math.min(t[0]![2]!, t[1]![2]!, t[2]![2]!) / this.BIN), z1 = Math.floor(Math.max(t[0]![2]!, t[1]![2]!, t[2]![2]!) / this.BIN);
      const tested = new Set<number>();
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) for (const j of this.bins.get(x * 100003 + z) ?? []) {
        if (j <= i || tested.has(j)) continue; tested.add(j);
        const cj = s.cells[s.cell[j]!]!; if (s.cell[j] === s.cell[i] || cj.kind === 'ground' || !SOLID(s.slot[j]!) || this.area[j]! < 1e-7) continue;
        const tj = this.tri[j]!, nj = this.nrm[j]!;
        const dj = tj.map((p) => pl(t, n, p)), di = t.map((p) => pl(tj, nj, p));
        if (!(Math.max(...dj) > TOL && Math.min(...dj) < -TOL && Math.max(...di) > TOL && Math.min(...di) < -TOL)) continue; // both go through the other's plane
        const L = cross(n, nj), ll = Math.hypot(L[0]!, L[1]!, L[2]!); if (ll < 1e-3) continue;
        const iv = (tt: number[][], d: number[]) => { const ts: number[] = []; for (let a = 0; a < 3; a++) { const b = (a + 1) % 3; if ((d[a]! > 0) !== (d[b]! > 0)) { const f = d[a]! / (d[a]! - d[b]!); ts.push(dot(L, [0, 1, 2].map((k) => tt[a]![k]! + (tt[b]![k]! - tt[a]![k]!) * f))); } } return ts.length >= 2 ? [Math.min(...ts), Math.max(...ts)] : null; };
        const a = iv(t, di), b = iv(tj, dj); if (!a || !b) continue;
        const len = (Math.min(a[1]!, b[1]!) - Math.max(a[0]!, b[0]!)) / ll; if (len < 0.004) continue; // at least about 2.5 cm of the two surfaces cut through each other
        const key = `${s.cell[i]}:${si}|${s.cell[j]}:${s.slot[j]}`; if (seen.has(key)) continue; seen.add(key);
        this.push('poke', `${slotName(si)}>>${slotName(s.slot[j]!)}`, i, c, len, `crosses ${cj.kind}${this.cellOf(j)} ${slotName(s.slot[j]!)}`);
      }
    }
  }
  floating() {
    const { s } = this, par = new Int32Array(s.n).map((_, i) => i), find = (x: number): number => { while (par[x] !== x) { par[x] = par[par[x]!]!; x = par[x]!; } return x; };
    const vk = new Map<string, number>();
    for (let i = 0; i < s.n; i++) for (const p of this.tri[i]!) { const k = `${Math.round(p[0]! / 3e-4)},${Math.round(p[1]! / 3e-4)},${Math.round(p[2]! / 3e-4)}`, o = vk.get(k); if (o === undefined) vk.set(k, i); else par[find(i)] = find(o); }
    const comps = new Map<number, number[]>(); for (let i = 0; i < s.n; i++) { const r = find(i), l = comps.get(r); if (l) l.push(i); else comps.set(r, [i]); }
    for (const [r, tris] of comps) {
      if (tris.length > 600) continue;
      const cen = [0, 1, 2].map((a) => tris.reduce((m, i) => m + (this.tri[i]![0]![a]! + this.tri[i]![1]![a]! + this.tri[i]![2]![a]!) / 3, 0) / tris.length);
      if (!this.inner(cen[0]!, cen[2]!)) continue;
      // A world of shell houses draws walls, floors and roofs apart from these cells (render/shells.ts), so the underside of a floor on stilts has nothing here to hang on: in the middle of a wide house no post reaches it inside the window.
      if (theme().build.shells?.bareCells && tris.every((i) => s.cells[s.cell[i]!]!.kind === 'stilt' && this.nrm[i]![1]! < -0.99)) continue;
      // In the middle of a wide house on stilts, the floor's underside has no post of its own: all four corners of its cells stand on the same stilts, and the posts are round the rim, which may be outside the window.
      const { grid, occ } = this.w;
      if (tris.every((i) => { const c = s.cells[s.cell[i]!]!; return c.kind === 'stilt' && this.nrm[i]![1]! < -0.99 && [0, 1, 2, 3].every((k) => occ.isGap(grid.quads[c.q * 4 + k]!, c.s - 1)); })) continue;
      if (s.cells[s.cell[tris[0]!]!]!.kind === 'ground' && tris.every((i) => s.cells[s.cell[i]!]!.kind === 'ground')) continue;
      let near = Infinity;
      outer: for (const i of tris) for (const p of this.tri[i]!) {
        if (p[1]! - this.ground(p[0]!, p[2]!) < 0.004) { near = 0; break outer; }
        for (let bx = Math.floor((p[0]! - 0.01) / this.BIN); bx <= Math.floor((p[0]! + 0.01) / this.BIN); bx++) for (let bz = Math.floor((p[2]! - 0.01) / this.BIN); bz <= Math.floor((p[2]! + 0.01) / this.BIN); bz++) for (const j of this.bins.get(bx * 100003 + bz) ?? []) {
          if (find(j) === r) continue;
          const d = pointTri(p, this.tri[j]!); if (d < near) near = d; if (near < 0.002) break outer;
        }
      }
      // (vertices alone miss a long board that lies across another, or a soffit whose wall stands in from its rim: measure the drawn surfaces themselves, edges and crossings included)
      if (near >= 0.012) surfaces: for (const i of tris) {
        const t = this.tri[i]!, xs = t.map((p) => p[0]!), zs = t.map((p) => p[2]!);
        for (let bx = Math.floor((Math.min(...xs) - 0.012) / this.BIN); bx <= Math.floor((Math.max(...xs) + 0.012) / this.BIN); bx++) for (let bz = Math.floor((Math.min(...zs) - 0.012) / this.BIN); bz <= Math.floor((Math.max(...zs) + 0.012) / this.BIN); bz++) for (const j of this.bins.get(bx * 100003 + bz) ?? []) {
          if (find(j) === r) continue;
          const d = triTri(t, this.tri[j]!); if (d < near) near = d; if (near < 0.012) break surfaces;
        }
      }
      if (near >= 0.012) {
        const tip = this.tri[tris[0]!]![0]!;
        if (!this.inside(tip, (i) => find(i) === r)) this.push('floating', 'detached-part', tris[0]!, cen, near, `${tris.length} tris, gap ${(near / PERSON * 1.7 * 1000).toFixed(0)} mm`);
      }
    }
  }

  // ---- 5: outward faces pointing into a solid (wall, roof, stone slots only)
  inverted(cap = 2500) {
    const { s } = this, ids: number[] = [];
    for (let i = 0; i < s.n; i++) { const sl = s.slot[i]!; if (s.cells[s.cell[i]!]!.kind !== 'ground' && (sl < 8 || sl === SLOT.STONE || (sl >= SLOT.STONEB && sl < SLOT.STONEB + 4)) && this.area[i]! > 1e-7) ids.push(i); }
    const step = Math.max(1, Math.ceil(ids.length / cap));
    for (let k = 0; k < ids.length; k += step) {
      const i = ids[k]!, t = this.tri[i]!, n = this.nrm[i]!, c = [0, 1, 2].map((a) => (t[0]![a]! + t[1]![a]! + t[2]![a]!) / 3);
      if (!this.inner(c[0]!, c[2]!)) continue;
      const o = [c[0]! + n[0]! * 0.004, c[1]! + n[1]! * 0.004, c[2]! + n[2]! * 0.004];
      const h = this.firstHit(o, n, 0.6, (j) => j === i || s.cell[j] !== s.cell[i] || !SOLID(s.slot[j]!));
      if (h && s.cell[h[1]!] === s.cell[i] && dot(this.nrm[h[1]!]!, n) > 0.2 && this.insideVote(o, (j) => j === i) && !this.insideVote([c[0]! - n[0]! * 0.004, c[1]! - n[1]! * 0.004, c[2]! - n[2]! * 0.004], (j) => j === i)) this.push('inverted', 'outer-face-into-solid', i, c, h[0], `meets back of ${this.part(h[1])}`);
    }
  }
  /** Milliseconds per check of the last `all()` (speed report). */
  readonly ms: Record<string, number> = {};
  all() {
    for (const [k, f] of [['degenerate', () => this.degenerate()], ['edges', () => this.edges()], ['zfight', () => this.zfight()], ['poke', () => this.poke()], ['floating', () => this.floating()], ['inverted', () => this.inverted()], ...(this.strictEdges ? [['bitIdentity', () => this.bitIdentity()] as const] : [])] as const) { const t = performance.now(); f(); this.ms[k] = performance.now() - t; }
    return this.out;
  }
}

/** Least distance between two triangles: 0 where an edge of one passes through the other, else the nearest vertex to face or edge to edge. */
export function triTri(s: number[][], t: number[][]): number {
  let d = Infinity;
  for (const [a, b] of [[s, t], [t, s]] as const) for (let i = 0; i < 3; i++) {
    const p = a[i]!, q = a[(i + 1) % 3]!, n = cross(sub(b[1]!, b[0]!), sub(b[2]!, b[0]!)), dp = dot(n, sub(p, b[0]!)), dq = dot(n, sub(q, b[0]!));
    if (dp * dq < 0) { const f = dp / (dp - dq); if (pointTri([0, 1, 2].map((k) => p[k]! + (q[k]! - p[k]!) * f), b) < 1e-7) return 0; }
    d = Math.min(d, pointTri(p, b));
    for (let j = 0; j < 3; j++) d = Math.min(d, segSeg(p, q, b[j]!, b[(j + 1) % 3]!));
  }
  return d;
}
/** Least distance between the segments pq and rs. */
function segSeg(p: number[], q: number[], r: number[], s: number[]): number {
  const u = sub(q, p), v = sub(s, r), w = sub(p, r), a = dot(u, u), b = dot(u, v), c = dot(v, v), d = dot(u, w), e = dot(v, w), den = a * c - b * b, clamp = (x: number) => Math.min(1, Math.max(0, x));
  let k = den > 1e-12 ? clamp((b * e - c * d) / den) : 0;
  const l = c > 1e-12 ? clamp((b * k + e) / c) : 0;
  k = a > 1e-12 ? clamp((b * l - d) / a) : 0;
  return Math.hypot(w[0]! + u[0]! * k - v[0]! * l, w[1]! + u[1]! * k - v[1]! * l, w[2]! + u[2]! * k - v[2]! * l);
}

function pointTri(p: number[], t: number[][]): number {
  const [a, b, c] = t as [number[], number[], number[]], ab = sub(b, a), ac = sub(c, a), ap = sub(p, a);
  const d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return Math.hypot(...ap);
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return Math.hypot(...bp);
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return Math.hypot(ap[0]! - ab[0]! * v, ap[1]! - ab[1]! * v, ap[2]! - ab[2]! * v); }
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return Math.hypot(...cp);
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return Math.hypot(ap[0]! - ac[0]! * w, ap[1]! - ac[1]! * w, ap[2]! - ac[2]! * w); }
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + d5 - d6); const bc = sub(c, b); return Math.hypot(bp[0]! - bc[0]! * w, bp[1]! - bc[1]! * w, bp[2]! - bc[2]! * w); }
  const den = 1 / (va + vb + vc), v = vb * den, w = vc * den;
  return Math.hypot(ap[0]! - ab[0]! * v - ac[0]! * w, ap[1]! - ab[1]! * v - ac[1]! * w, ap[2]! - ab[2]! * v - ac[2]! * w);
}

export { createWorld, Scene, vertexNeighbors };
