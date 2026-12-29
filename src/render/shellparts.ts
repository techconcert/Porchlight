// Shared geometry of the shell buildings (render/shells.ts): points along an outline, bands swept round it, roofs over it (vaults and flat decks), framed openings. Same shape at every level of detail, fewer segments.
import { Matrix4, Vector3 } from 'three';
import { SP, type Loop, type LoopPoint, type PV } from './region';
import { vaultHeight } from './vault';
import type { ShellCtx, SV, Surf, Tint } from './shells';

export const hash = (a: number, b: number) => { let x = (Math.imul(a + 1, 374761393) + Math.imul(b + 7, 668265263)) | 0; x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };

export interface Ring extends LoopPoint { s: number }
/** Longest straight step and the most the normal turns between two points, per level of detail. */
const STEP = [{ len: 0.28, turn: 0.2 }, { len: 0.55, turn: 0.34 }, { len: 1.8, turn: 0.75 }];
/** Points along an outline where it turns, few on the straights; the last closes onto the first. */
export function ringOf(L: Loop, lod: number): Ring[] {
  const made = rings.get(L) ?? rings.set(L, []).get(L)!;
  return (made[lod] ??= sample(L, lod));
}
const rings = new WeakMap<Loop, Ring[][]>();
function sample(L: Loop, lod: number): Ring[] {
  const q = STEP[lod]!, out: Ring[] = [{ ...L.at(0), s: 0 }], cos = Math.cos(q.turn);
  for (let s = 0.03, last = 0; s < L.len - 0.02; s += 0.03) {
    const p = L.at(s), o = out[out.length - 1]!;
    if (s - last >= q.len || p.nx * o.nx + p.nz * o.nz < cos) { out.push({ ...p, s }); last = s; }
  }
  return out.length >= 6 ? out : Array.from({ length: 8 }, (_, i) => ({ ...L.at((i / 8) * L.len), s: (i / 8) * L.len }));
}

/**
 * The wall as it is DRAWN at arc length s, for a thing `half` wide to either side. A level's ring cuts across the curve with straight steps (up to 1.8 long at the far one), which stand in front
 * of the true curve where the wall turns inwards: an opening placed on the curve is buried there. So: square to the drawn wall across its width, and out as far as the foremost of it.
 */
export function onWall(ring: readonly Ring[], L: Loop, s: number, half: number): Ring {
  const n = ring.length, len = L.len, wrap = (t: number) => ((t % len) + len) % len;
  const at = (t: number): [number, number] => {
    const u = wrap(t);
    let i = n - 1;
    while (i > 0 && ring[i]!.s > u) i--;
    const a = ring[i]!, b = ring[(i + 1) % n]!, k = (u - a.s) / ((i === n - 1 ? len : b.s) - a.s || 1);
    return [a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k];
  };
  const [cx, cz] = at(s), a = at(s - half), b = at(s + half), o = L.at(s), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let nx = l > 1e-6 ? (b[1] - a[1]) / l : o.nx, nz = l > 1e-6 ? -(b[0] - a[0]) / l : o.nz;
  if (nx * o.nx + nz * o.nz < 0) { nx = -nx; nz = -nz; }
  let out = 0;
  const reach = (x: number, z: number) => { out = Math.max(out, (x - cx) * nx + (z - cz) * nz); };
  reach(...a); reach(...b);
  for (const p of ring) { const d = wrap(p.s - s); if (d < half || d > len - half) reach(p.x, p.z); }
  return { x: cx + nx * out, z: cz + nz * out, nx, nz, s };
}

/** A profile row: distance out of the outline (negative in), and height. */
export type Row = [o: number, y: number];
/** A band swept round an outline: smooth across its rows, one colour. `col` may vary by row. */
export function band(c: ShellCtx, ring: Ring[], rows: Row[], col: Tint | ((k: number) => Tint), surf?: (p: Ring, k: number) => Surf): void {
  const S = c.sink, n = ring.length, win = S.win, at: number[] = [], spans: [number, number][] = [], used: Ring[] = win ? [] : ring;
  // in a window: only the steps whose middle lies in it, and the points at their ends
  const end = (i: number) => at[i] ?? (at[i] = used.push(ring[i]!) - 1);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    if (!win) spans.push([i, j]);
    else if (win.has((ring[i]!.x + ring[j]!.x) / 2, (ring[i]!.z + ring[j]!.z) / 2)) spans.push([end(i), end(j)]);
  }
  if (!spans.length) return;
  const nr = rows.map((_r, k): [number, number] => { const a = rows[Math.max(0, k - 1)]!, b = rows[Math.min(rows.length - 1, k + 1)]!, dO = b[0] - a[0], dY = b[1] - a[1], l = Math.hypot(dO, dY) || 1; return [dY / l, -dO / l]; });
  const vs = rows.map(([o, y], k) => {
    const tint = typeof col === 'function' ? col(k) : col;
    return used.map((p) => S.v(p.x + p.nx * o, y, p.z + p.nz * o, p.nx * nr[k]![0], nr[k]![1], p.nz * nr[k]![0], tint, surf?.(p, k)));
  });
  const was = S.whole;
  S.whole = true;
  for (const [i, j] of spans) for (let k = 0; k < rows.length - 1; k++) S.quad(vs[k]![i]!, vs[k]![j]!, vs[k + 1]![j]!, vs[k + 1]![i]!);
  S.whole = was;
}

/** The sample lattice and the extra cuts near the rim (where the roof is steep), per level of detail. */
const SKIN = [{ sp: 0.13, bands: [0.015, 0.06] }, { sp: 0.19, bands: [0.02, 0.08] }, { sp: 0.42, bands: [0.045] }];
/** A flat floor needs no rim cuts and far fewer samples: only its edge (under the parapet) has to follow the outline. */
const FLAT = [{ sp: 0.28, bands: [0.045] }, { sp: 0.36, bands: [0.045] }, { sp: 0.42, bands: [0.045] }];
export interface Vault { at: (x: number, z: number) => number; normal: (x: number, z: number, rim: boolean) => [number, number, number]; /** 0 at the rim, 1 at the crown: the radius from the middle for a round dome. */ inward: (x: number, z: number) => number; zMax: number }
/** The membrane roof over the region (render/vault.ts): heights above the rim, `k` times Kelp's vault. */
export function vaultOf(c: ShellCtx, k: number): Vault {
  const { read, nodeU, uMax } = c.plan, zMax = Math.sqrt(2 * uMax);
  const z = (x: number, y: number) => Math.sqrt(Math.max(0, 2 * read(nodeU, x, y)));
  /** Height of the membrane at z and its slope in z. */
  const rise = (q: number) => vaultHeight(q, zMax);
  return {
    zMax,
    at: (x, y) => k * rise(z(x, y))[0],
    inward: (x, y) => 1 - Math.sqrt(Math.max(0, 1 - Math.min(1, z(x, y) / zMax) ** 2)),
    normal: (x, y, rim) => {
      const e = SP, ux = (read(nodeU, x + e, y) - read(nodeU, x - e, y)) / (2 * e), uz = (read(nodeU, x, y + e) - read(nodeU, x, y - e)) / (2 * e);
      const q = rim ? 0 : z(x, y), dh = k * rise(q)[1], nx = -dh * ux, ny = Math.max(q, 0.012), nz = -dh * uz, l = Math.hypot(nx, ny, nz) || 1;
      return [nx / l, ny / l, nz / l];
    },
  };
}
/** Walk the triangles of the region's plan from `from` inside the outline: `vert` makes each corner (shared between neighbours), `tri` takes them. */
export function skin<T>(c: ShellCtx, from: number, vert: (p: PV) => T, tri: (a: T, b: T, d: T) => void, q = SKIN[c.lod]!): void {
  const ids = new Map<string, T>();
  const v = (p: PV): T => { const k = `${Math.round(p.x * 1e4)},${Math.round(p.z * 1e4)}`; let o = ids.get(k); if (o === undefined) ids.set(k, (o = vert(p))); return o; };
  const S = c.sink, was = S.whole;
  S.whole = true; // (the window is taken on the lattice itself)
  c.plan.bands(q.sp, from > 0 ? [from, ...q.bands.map((b) => b + from)] : q.bands, (a, b, d) => { if (a.d >= from - 1e-6 && b.d >= from - 1e-6 && d.d >= from - 1e-6) tri(v(a), v(b), v(d)); }, undefined, S.win ?? undefined);
  S.whole = was;
}
/** A flat floor at height y inside the outline (from `from` in), facing up. */
export function deck(c: ShellCtx, y: number, col: Tint | ((x: number, z: number) => Tint), from = 0, surf: Surf = {}): void {
  const S = c.sink;
  // (the rim cuts add nothing to a flat floor of one colour and more than double its triangles, in the picture and in the shadow map (#247): only a varying tint needs them)
  const q = FLAT[c.lod]!;
  skin<SV>(c, from, (p) => S.v(p.x, y, p.z, 0, 1, 0, typeof col === 'function' ? col(p.x, p.z) : col, surf), (a, b, d) => S.tri(a, b, d), typeof col === 'function' ? q : { sp: q.sp, bands: [] });
}

const m = new Matrix4(), X = new Vector3(), Y = new Vector3(), Z = new Vector3();
/** A frame on a wall: x along the wall, y up, z out of it, origin on the wall at height y, `o` out. */
export function wallFrame(p: LoopPoint, y: number, o = 0): Matrix4 {
  Z.set(p.nx, 0, p.nz); Y.set(0, 1, 0); X.crossVectors(Y, Z);
  return m.makeBasis(X, Y, Z).setPosition(p.x + p.nx * o, y, p.z + p.nz * o).clone();
}

/** A point of an opening's outline in wall coordinates with the direction away from the opening. */
export interface Edge { x: number; y: number; ex: number; ey: number }
/** A rounded window outline: half sizes (w, h), `p` the squareness (2 round, higher squarer). */
export function roundOutline(w: number, h: number, p: number, n: number): Edge[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), pw = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e;
    const x = w * pw(ca, 2 / p), y = h * pw(sa, 2 / p), ex = pw(ca, 2 - 2 / p) / w, ey = pw(sa, 2 - 2 / p) / h, l = Math.hypot(ex, ey) || 1;
    return { x, y, ex: ex / l, ey: ey / l };
  });
}
/** An arched doorway outline, open at the foot: up the left jamb, round the arch, down the right one. `spring` is where the arch starts. */
export function archOutline(w: number, spring: number, n: number, rise = w): Edge[] {
  const out: Edge[] = [{ x: -w, y: 0, ex: -1, ey: 0 }];
  for (let i = 0; i <= n; i++) { const a = Math.PI * (1 - i / n); out.push({ x: w * Math.cos(a), y: spring + rise * Math.sin(a), ex: Math.cos(a), ey: Math.sin(a) }); }
  out.push({ x: w, y: 0, ex: 1, ey: 0 });
  return out;
}
/** A moulding along an outline on a wall frame: `rows` are [distance outside the opening, distance out of the wall]. `closed` joins the ends. */
export function moulding(c: ShellCtx, f: Matrix4, path: Edge[], rows: [number, number][], col: Tint, closed = true, surf: Surf = {}): void {
  const S = c.sink, v = new Vector3(), n = new Vector3();
  if (!S.take(f.elements[12]!, f.elements[13]!, f.elements[14]!)) return;
  const was = S.whole;
  S.whole = true;
  const nr = rows.map((_r, k): [number, number] => { const a = rows[Math.max(0, k - 1)]!, b = rows[Math.min(rows.length - 1, k + 1)]!, dr = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dr, dz) || 1; return [-dz / l, dr / l]; });
  // (the outward normal of the profile: rows run from the outer foot over the crown into the throat)
  const vs = rows.map(([r, z], k) => path.map((p) => {
    v.set(p.x + p.ex * r, p.y + p.ey * r, z).applyMatrix4(f);
    n.set(p.ex * -nr[k]![0], p.ey * -nr[k]![0], nr[k]![1] < 0 ? -nr[k]![1] : nr[k]![1]).transformDirection(f);
    return S.v(v.x, v.y, v.z, n.x, n.y, n.z, col, surf);
  }));
  const len = closed ? path.length : path.length - 1;
  for (let i = 0; i < len; i++) for (let k = 0, j = (i + 1) % path.length; k < rows.length - 1; k++) S.quad(vs[k]![i]!, vs[k]![j]!, vs[k + 1]![j]!, vs[k + 1]![i]!);
  S.whole = was;
}
/** The flat fill of an outline at `z` out of the wall (a pane, a door leaf), fanned from its middle; `col` may follow the height. */
export function pane(c: ShellCtx, f: Matrix4, path: Edge[], z: number, col: Tint | ((y: number) => Tint), glow = 0, bulge = 0): void {
  const S = c.sink, v = new Vector3(), n = new Vector3().set(0, 0, 1).transformDirection(f);
  if (!S.take(f.elements[12]!, f.elements[13]!, f.elements[14]!)) return;
  const was = S.whole;
  S.whole = true;
  let cy = 0; for (const p of path) cy += p.y / path.length;
  const at = (x: number, y: number, d: number) => { v.set(x, y, d).applyMatrix4(f); return S.v(v.x, v.y, v.z, n.x, n.y, n.z, typeof col === 'function' ? col(y) : col, { glow }); };
  const mid = at(0, cy, z + bulge), rim = path.map((p) => at(p.x, p.y, z));
  for (let i = 0; i < rim.length; i++) S.tri(mid, rim[i]!, rim[(i + 1) % rim.length]!);
  S.whole = was;
}
