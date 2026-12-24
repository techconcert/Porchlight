// Procedural geometry builder (art direction spec, section 4.2), shared by every theme's props and figures. Every part is a grid surface whose normals
// are smoothed (accumulated over adjacent faces, optionally welded across parts of one group), with a baked colour per vertex.
import { BufferGeometry, Color, Float32BufferAttribute } from 'three';

export type V = [number, number, number];
export type RGB = [number, number, number];

export const col = (hex: number): RGB => { const c = new Color(hex); return [c.r, c.g, c.b]; };
export const mulc = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
export const mixc = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V): V => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Deterministic noise in [0, 1) from integers. */
export function rnd(a: number, b = 0, c = 0): number {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export interface Opts {
  /** Join the first and last column (closed ring). */
  wrapJ?: boolean;
  /** Point (local frame) inside a closed shell: triangles are wound away from it. */
  inside?: V;
  /** Direction (local frame) the surface faces. */
  out?: V;
  flip?: boolean;
  /** Parts with the same group name get their normals welded where positions coincide (no creases at seams). */
  group?: string;
}

export class Builder {
  pos: number[] = [];
  nor: number[] = [];
  colr: number[] = [];
  idx: number[] = [];
  /** Local-to-world map (warp, rotation, offset), applied to positions before normals are computed. */
  xf: (p: V) => V = (p) => p;
  /** Rig of the vertices added next, from each vertex's local point. Set by the people builder; the figure shader reads it as `aRig` (theme/people.ts). */
  rig: ((p: V) => [number, number, number, number]) | null = null;
  private rigOf: number[] = [];
  private groupOf: number[] = [];
  /** 1 while adding foliage: the leaf shader (render/foliage.ts) reads it as `aLeaf`. */
  leaf = 0;
  private leafOf: number[] = [];
  /** How brightly the vertices added next shine by themselves (flames, embers, glowing caps): read by the story material as `aGlow`. */
  glow = 0;
  private glowOf: number[] = [];
  private groups = new Map<string, number>();

  get triangles() { return this.idx.length / 3; }
  get vertices() { return this.pos.length / 3; }

  /** Give every vertex added since `from` (a `vertices` count) this rig, over whatever its builder set. */
  retag(from: number, rig: [number, number, number, number]): void {
    for (let i = from; i < this.rigOf.length / 4; i++) this.rigOf.splice(i * 4, 4, ...rig);
  }

  add(P: V[][], colorAt: (i: number, j: number, p: V) => RGB, o: Opts = {}): void {
    const R = P.length, C = P[0]!.length;
    const W = P.map((r) => r.map((p) => this.xf(p)));
    const nv = R * C, base = this.pos.length / 3;
    const nrm = new Float64Array(nv * 3);
    const tris: number[] = [];
    const jmax = o.wrapJ ? C : C - 1;
    const id = (i: number, j: number) => i * C + (j % C);
    const same = (a: number, b: number) => { const p = W[Math.floor(a / C)]![a % C]!, q = W[Math.floor(b / C)]![b % C]!; return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) < 1e-9; };
    const push3 = (a: number, b: number, c: number) => { if (!same(a, b) && !same(b, c) && !same(a, c)) tris.push(a, b, c); };
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < jmax; j++) { push3(id(i, j), id(i, j + 1), id(i + 1, j + 1)); push3(id(i, j), id(i + 1, j + 1), id(i + 1, j)); }
    const w = (k: number) => W[Math.floor(k / C)]![k % C]!;
    let side = 0;
    const inside = o.inside ? this.xf(o.inside) : undefined;
    const ref = P[0]![0]!;
    const outDir = o.out ? sub(this.xf(add(ref, o.out)), this.xf(ref)) : undefined;
    const fn: V[] = [];
    for (let t = 0; t < tris.length; t += 3) {
      const a = w(tris[t]!), b = w(tris[t + 1]!), c = w(tris[t + 2]!);
      const n = cross(sub(b, a), sub(c, a));
      fn.push(n);
      if (inside) side += dot(n, sub(mul(add(add(a, b), c), 1 / 3), inside));
      else if (outDir) side += dot(n, outDir);
    }
    const flip = (o.flip ? -1 : 1) * (side < 0 ? -1 : 1) < 0;
    for (let t = 0, f = 0; t < tris.length; t += 3, f++) {
      const n = fn[f]!;
      for (let k = 0; k < 3; k++) { const v = tris[t + k]! * 3; nrm[v] = nrm[v]! + n[0]; nrm[v + 1] = nrm[v + 1]! + n[1]; nrm[v + 2] = nrm[v + 2]! + n[2]; }
    }
    const gid = o.group ? (this.groups.get(o.group) ?? (this.groups.set(o.group, this.groups.size + 1), this.groups.size)) : 0;
    for (let k = 0; k < nv; k++) {
      const p = w(k);
      this.pos.push(p[0], p[1], p[2]);
      const s = flip ? -1 : 1;
      this.nor.push(nrm[k * 3]! * s, nrm[k * 3 + 1]! * s, nrm[k * 3 + 2]! * s);
      const c = colorAt(Math.floor(k / C), k % C, P[Math.floor(k / C)]![k % C]!);
      this.colr.push(c[0], c[1], c[2]);
      this.groupOf.push(gid);
      this.leafOf.push(this.leaf);
      this.glowOf.push(this.glow);
      if (this.rig) this.rigOf.push(...this.rig(P[Math.floor(k / C)]![k % C]!));
    }
    for (let t = 0; t < tris.length; t += 3) {
      if (flip) this.idx.push(base + tris[t]!, base + tris[t + 2]!, base + tris[t + 1]!);
      else this.idx.push(base + tris[t]!, base + tris[t + 1]!, base + tris[t + 2]!);
    }
  }

  geometry(): BufferGeometry {
    // Weld normals inside groups (area-weighted sums are still in `nor` unnormalised).
    const sums = new Map<string, V>();
    const key = (i: number) => `${this.groupOf[i]}|${Math.round(this.pos[i * 3]! * 2000)}|${Math.round(this.pos[i * 3 + 1]! * 2000)}|${Math.round(this.pos[i * 3 + 2]! * 2000)}`;
    const n = this.pos.length / 3;
    for (let i = 0; i < n; i++) {
      if (!this.groupOf[i]) continue;
      const k = key(i), s = sums.get(k) ?? [0, 0, 0];
      s[0] += this.nor[i * 3]!; s[1] += this.nor[i * 3 + 1]!; s[2] += this.nor[i * 3 + 2]!;
      sums.set(k, s);
    }
    const out = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const s: V = this.groupOf[i] ? sums.get(key(i))! : [this.nor[i * 3]!, this.nor[i * 3 + 1]!, this.nor[i * 3 + 2]!];
      const l = Math.hypot(s[0], s[1], s[2]);
      if (l < 1e-12) { out[i * 3 + 1] = 1; continue; }
      out[i * 3] = s[0] / l; out[i * 3 + 1] = s[1] / l; out[i * 3 + 2] = s[2] / l;
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new Float32BufferAttribute(out, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.colr, 3));
    g.setIndex(this.idx);
    if (this.leafOf.some((l) => l > 0)) g.setAttribute('aLeaf', new Float32BufferAttribute(this.leafOf, 1));
    if (this.glowOf.some((l) => l > 0)) g.setAttribute('aGlow', new Float32BufferAttribute(this.glowOf, 1));
    if (this.rigOf.length && this.rigOf.length === n * 4) g.setAttribute('aRig', new Float32BufferAttribute(this.rigOf, 4));
    return g;
  }
}

/** Rounded rectangle section (w across, h tall), `seg` points per corner arc. */
export function roundRect(w: number, h: number, r: number, seg = 3): [number, number][] {
  const out: [number, number][] = [];
  const hw = w / 2, hh = h / 2, rr = Math.min(r, hw, hh);
  const corners: [number, number, number][] = [[hw - rr, hh - rr, 0], [-hw + rr, hh - rr, 90], [-hw + rr, -hh + rr, 180], [hw - rr, -hh + rr, 270]];
  for (const [cx, cy, a0] of corners) for (let k = 0; k <= seg; k++) { const a = ((a0 + 90 * (seg ? k / seg : 0.5)) * Math.PI) / 180; out.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]); }
  return out;
}

export function circleSec(r: number, n = 10): [number, number][] {
  return Array.from({ length: n }, (_, k) => [r * Math.cos((k / n) * Math.PI * 2), r * Math.sin((k / n) * Math.PI * 2)] as [number, number]);
}

/**
 * Sweep a closed section along a path (N, B perpendicular to the path, (N, B, T) right-handed). Ends are rounded off by
 * two shrinking rings. `scale(t)` tapers the section along the path (t in 0..1).
 */
export function sweep(b: Builder, path: V[], sec: [number, number][], colorAt: (t: number, m: number, p: V) => RGB, o: { up?: V; scale?: (t: number) => number; group?: string; round?: number; full?: boolean } = {}): void {
  const up = o.up ?? [0, 1, 0];
  const rows: V[][] = [];
  const ts: number[] = [];
  let sz = 0;
  for (const [a, c] of sec) sz = Math.max(sz, Math.abs(a), Math.abs(c));
  const e = (o.round ?? 0.6) * sz;
  const frame = (k: number) => {
    const T = norm(sub(path[Math.min(k + 1, path.length - 1)]!, path[Math.max(k - 1, 0)]!));
    let N = cross(up, T);
    if (len(N) < 1e-6) N = cross([1, 0, 0], T);
    N = norm(N);
    return { T, N, B: cross(T, N) };
  };
  const ring = (k: number, s: number, shift: number): V[] => {
    const { T, N, B } = frame(k);
    const c = add(path[k]!, mul(T, shift));
    return sec.map(([a, bb]) => add(add(c, mul(N, a * s)), mul(B, bb * s)));
  };
  const last = path.length - 1;
  const f0 = frame(0), fL = frame(last);
  rows.push(new Array(sec.length).fill(add(path[0]!, mul(f0.T, -e * (o.full ? 1 : 0.6)))) as V[]); ts.push(0);
  if (o.full) { rows.push(ring(0, 0.72, -e * 0.7)); ts.push(0); }
  for (let k = 0; k <= last; k++) { rows.push(ring(k, (o.scale ? o.scale(k / last) : 1), 0)); ts.push(k / last); }
  if (o.full) { rows.push(ring(last, 0.72 * (o.scale ? o.scale(1) : 1), e * 0.7)); ts.push(1); }
  rows.push(new Array(sec.length).fill(add(path[last]!, mul(fL.T, e * (o.full ? 1 : 0.6)))) as V[]); ts.push(1);
  b.add(rows, (i, j, p) => colorAt(ts[i]!, j, p), { wrapJ: true, group: o.group });
}

/** Squashed sphere (stone, cobble, foliage, knob). `rot` yaws it about +y. */
export function blob(b: Builder, c: V, r: V, colorAt: (i: number, j: number, p: V) => RGB, o: { rows?: number; cols?: number; rot?: number; tilt?: V } = {}): void {
  const R = o.rows ?? 5, C = o.cols ?? 8, rot = o.rot ?? 0, cs = Math.cos(rot), sn = Math.sin(rot);
  const P: V[][] = [];
  for (let i = 0; i <= R; i++) {
    const th = (i / R) * Math.PI;
    const row: V[] = [];
    for (let j = 0; j < C; j++) {
      const ph = (j / C) * Math.PI * 2;
      const x = r[0] * Math.sin(th) * Math.cos(ph), y = r[1] * Math.cos(th), z = r[2] * Math.sin(th) * Math.sin(ph);
      row.push([c[0] + x * cs - z * sn, c[1] + y, c[2] + x * sn + z * cs]);
    }
    P.push(row);
  }
  b.add(P, (i, j, p) => colorAt(i, j, p), { wrapJ: true, inside: c });
}

/** Straight beam from A to B with a rounded-rectangle section (w across `side`, h along `up`). */
export function beam(b: Builder, A: V, B: V, w: number, h: number, r: number, colorAt: (t: number, m: number, p: V) => RGB, o: { up?: V; scale?: (t: number) => number; mid?: V; round?: number } = {}): void {
  const path: V[] = o.mid ? [A, o.mid, B] : [A, B];
  sweep(b, path, roundRect(w, h, r, w > 0.07 ? 1 : 0), colorAt, { up: o.up ?? [0, 1, 0], scale: o.scale, round: o.round });
}

/** Inward offset of a closed polygon (counter-clockwise or clockwise, any) by d along the averaged vertex normals. */
export function offsetPoly(pts: [number, number][], d: number): [number, number][] {
  const n = pts.length;
  let area = 0;
  for (let i = 0; i < n; i++) { const [x0, y0] = pts[i]!, [x1, y1] = pts[(i + 1) % n]!; area += x0 * y1 - x1 * y0; }
  const s = area > 0 ? 1 : -1; // ccw: inward is to the left of travel
  return pts.map((p, i) => {
    const a = pts[(i + n - 1) % n]!, c = pts[(i + 1) % n]!;
    const e1 = [p[0] - a[0], p[1] - a[1]], e2 = [c[0] - p[0], c[1] - p[1]];
    const l1 = Math.hypot(e1[0]!, e1[1]!) || 1, l2 = Math.hypot(e2[0]!, e2[1]!) || 1;
    const n1 = [-e1[1]! / l1, e1[0]! / l1], n2 = [-e2[1]! / l2, e2[0]! / l2];
    let nx = n1[0]! + n2[0]!, ny = n1[1]! + n2[1]!;
    const nl = Math.hypot(nx, ny) || 1;
    const cosHalf = Math.max(0.5, nl / 2);
    nx /= nl; ny /= nl;
    return [p[0] + (s * nx * d) / cosHalf, p[1] + (s * ny * d) / cosHalf] as [number, number];
  });
}

/** Round the corners of a closed polygon with radius r (arc of `seg` segments), and subdivide long edges to at most `maxLen`. */
export function roundPoly(pts: [number, number][], r: number | number[], seg = 4, maxLen = 0.25): [number, number][] {
  const n = pts.length, out: [number, number][] = [];
  const rad = (i: number) => (Array.isArray(r) ? r[i]! : r);
  const arcs: [number, number][][] = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i]!, a = pts[(i + n - 1) % n]!, c = pts[(i + 1) % n]!;
    const d1 = [a[0] - p[0], a[1] - p[1]], d2 = [c[0] - p[0], c[1] - p[1]];
    const l1 = Math.hypot(d1[0]!, d1[1]!), l2 = Math.hypot(d2[0]!, d2[1]!);
    const u1 = [d1[0]! / l1, d1[1]! / l1], u2 = [d2[0]! / l2, d2[1]! / l2];
    const ang = Math.acos(clamp(u1[0]! * u2[0]! + u1[1]! * u2[1]!, -1, 1));
    const rr = rad(i);
    if (rr <= 0 || ang > Math.PI - 0.02) { arcs.push([p]); continue; }
    const t = Math.min(rr / Math.tan(ang / 2), l1 * 0.45, l2 * 0.45);
    const s: [number, number] = [p[0] + u1[0]! * t, p[1] + u1[1]! * t], e: [number, number] = [p[0] + u2[0]! * t, p[1] + u2[1]! * t];
    const bis = [u1[0]! + u2[0]!, u1[1]! + u2[1]!], bl = Math.hypot(bis[0]!, bis[1]!) || 1;
    const rEff = t * Math.tan(ang / 2), cd = rEff / Math.sin(ang / 2);
    const cc: [number, number] = [p[0] + (bis[0]! / bl) * cd, p[1] + (bis[1]! / bl) * cd];
    const a0 = Math.atan2(s[1] - cc[1], s[0] - cc[0]);
    let da = Math.atan2(e[1] - cc[1], e[0] - cc[0]) - a0;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    const arc: [number, number][] = [];
    for (let k = 0; k <= seg; k++) arc.push([cc[0] + rEff * Math.cos(a0 + (da * k) / seg), cc[1] + rEff * Math.sin(a0 + (da * k) / seg)]);
    arcs.push(arc);
  }
  for (let i = 0; i < n; i++) {
    const arc = arcs[i]!, nextArc = arcs[(i + 1) % n]!;
    for (const q of arc) out.push(q);
    const a = arc[arc.length - 1]!, c = nextArc[0]!, l = Math.hypot(c[0] - a[0], c[1] - a[1]), m = Math.floor(l / maxLen);
    for (let k = 1; k <= m; k++) out.push([a[0] + ((c[0] - a[0]) * k) / (m + 1), a[1] + ((c[1] - a[1]) * k) / (m + 1)]);
  }
  return out;
}

/**
 * Extrude a closed profile (u, v) along x from -xHalf to xHalf with rounded rims; the end faces are puffed pillows.
 * `colorAt(u, v, x)` gives the baked colour of each vertex.
 */
export function extrudeX(b: Builder, prof: [number, number][], xHalf: number, rim: number, puff: number, xs: number[], colorAt: (u: number, v: number, x: number) => RGB, group?: string, coarse = 0): void {
  const cx = prof.reduce((a, p) => a + p[0], 0) / prof.length, cy = prof.reduce((a, p) => a + p[1], 0) / prof.length;
  const at = (u: number, v: number, x: number): V => [x, v, u]; // profile u is depth (z), v is height (y)
  const rows: V[][] = [];
  const rowCols: ([number, number] | null)[][] = [];
  const centre = (x: number) => { rows.push(new Array(prof.length).fill(at(cx, cy, x)) as V[]); rowCols.push(prof.map(() => [cx, cy])); };
  const ringAt = (pp: [number, number][], x: number) => { rows.push(pp.map(([u, v]) => at(u, v, x))); rowCols.push(pp.map((p) => p)); };
  const faceRows = (sign: number, x0: number) => {
    // from centre outwards: centre (puffed), a mid ring, the inset ring at the face, then round the rim.
    centre(x0 - sign * puff);
    const inset = offsetPoly(prof, rim);
    if (!coarse) {
      ringAt(inset.map(([u, v]) => [cx + (u - cx) * 0.55, cy + (v - cy) * 0.55] as [number, number]), x0 - sign * puff * 0.55);
      ringAt(inset, x0);
    }
    const nr = coarse ? 1 : 3;
    for (let k = coarse ? 0 : 1; k <= nr; k++) {
      const phi = (k / nr) * (Math.PI / 2);
      ringAt(offsetPoly(prof, rim * Math.cos(phi)), x0 + sign * rim * (1 - Math.sin(phi)));
    }
  };
  faceRows(1, -xHalf);
  const interior = xs.filter((x) => x > -xHalf + rim + 0.01 && x < xHalf - rim - 0.01);
  for (const x of interior) ringAt(prof, x);
  const start = rows.length;
  faceRows(-1, xHalf);
  // The second face's rows were written centre-first; reverse them so the section runs along +x.
  const tail = rows.splice(start), tailCols = rowCols.splice(start);
  tail.reverse(); tailCols.reverse();
  rows.push(...tail); rowCols.push(...tailCols);
  b.add(rows, (i, j) => { const q = rowCols[i]![j]!; return colorAt(q[0], q[1], rows[i]![j]![0]); }, { wrapJ: true, inside: [0, cy, cx], group });
}

/** Half ellipsoid standing on a surface: base centre c, outward normal N, tangent T; a across, hh along N x T, hd high. Stones, cobbles, buttons. */
export function dome(b: Builder, c: V, N: V, T: V, a: number, hh: number, hd: number, colorAt: (i: number, j: number, p: V) => RGB, rows = 2, cols = 6): void {
  const B = cross(N, T);
  const P: V[][] = [];
  for (let i = 0; i <= rows; i++) {
    const th = (i / rows) * (Math.PI / 2), row: V[] = [];
    for (let j = 0; j < cols; j++) {
      const ph = (j / cols) * Math.PI * 2;
      row.push(add(add(add(c, mul(T, a * Math.sin(th) * Math.cos(ph))), mul(B, hh * Math.sin(th) * Math.sin(ph))), mul(N, hd * Math.cos(th))));
    }
    P.push(row);
  }
  b.add(P, colorAt, { wrapJ: true, inside: sub(c, mul(N, 0.03)) });
}

/** Build parts in a local frame: origin `o`, yaw about +y (same convention as the house warp). Composes with the builders' current maps. */
export function inFrame(bs: Builder[], o: V, yaw: number, fn: () => void): void {
  const olds = bs.map((b) => b.xf), cs = Math.cos(yaw), sn = Math.sin(yaw);
  const place = (p: V): V => [p[0] * cs + p[2] * sn + o[0], p[1] + o[1], -p[0] * sn + p[2] * cs + o[2]];
  bs.forEach((b, i) => { const old = olds[i]!; b.xf = (p) => old(place(p)); });
  try { fn(); } finally { bs.forEach((b, i) => { b.xf = olds[i]!; }); }
}
