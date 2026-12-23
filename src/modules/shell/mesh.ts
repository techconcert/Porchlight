// Kit v2 shell helpers (M0): an indexed triangle mesh with closedness and winding checks, prisms, outline sweeps and tube sweeps. World space (x, y up, z).
import { area2, ccw, earClip, mitre, type V2 } from './poly';

export type V3 = [number, number, number];

/** Indexed triangle soup. Vertices are shared by index, so an edge between two parts is bit-identical by construction. */
export class Mesh {
  pos: number[] = []; idx: number[] = [];
  get vertexCount() { return this.pos.length / 3; }
  vertex(x: number, y: number, z: number): number { this.pos.push(x, y, z); return this.pos.length / 3 - 1; }
  tri(a: number, b: number, c: number) { this.idx.push(a, b, c); }
  quad(a: number, b: number, c: number, d: number) { this.tri(a, b, c); this.tri(a, c, d); }
  /** Reverse every triangle. */
  flip() { for (let i = 0; i < this.idx.length; i += 3) { const t = this.idx[i + 1]!; this.idx[i + 1] = this.idx[i + 2]!; this.idx[i + 2] = t; } }
  /** Signed volume (positive when triangles wind counter-clockwise seen from outside); meaningful for a closed mesh. */
  volume(): number {
    let v = 0; const p = this.pos;
    for (let i = 0; i < this.idx.length; i += 3) { const a = this.idx[i]! * 3, b = this.idx[i + 1]! * 3, c = this.idx[i + 2]! * 3; v += p[a]! * (p[b + 1]! * p[c + 2]! - p[b + 2]! * p[c + 1]!) - p[a + 1]! * (p[b]! * p[c + 2]! - p[b + 2]! * p[c]!) + p[a + 2]! * (p[b]! * p[c + 1]! - p[b + 1]! * p[c]!); }
    return v / 6;
  }
  /** Directed edges (a to b) without an opposite partner: the open boundary, plus edges used twice in the same direction (a winding mismatch). */
  edgeReport(): { open: [number, number][]; mismatched: [number, number][] } {
    const cnt = new Map<number, number>(), n = this.vertexCount, open: [number, number][] = [], mismatched: [number, number][] = [];
    const key = (a: number, b: number) => a * n + b;
    for (let i = 0; i < this.idx.length; i += 3) for (let j = 0; j < 3; j++) { const k = key(this.idx[i + j]!, this.idx[i + (j + 1) % 3]!); cnt.set(k, (cnt.get(k) ?? 0) + 1); }
    for (const [k, c] of cnt) { const a = Math.floor(k / n), b = k % n; if (c > 1) mismatched.push([a, b]); else if (!cnt.has(key(b, a))) open.push([a, b]); }
    return { open, mismatched };
  }
  /** Closed, consistently wound and outward (positive volume); throws with the reason otherwise. */
  assertSolid(name = 'mesh'): this {
    const { open, mismatched } = this.edgeReport();
    if (open.length) throw new Error(`${name}: ${open.length} open edges`);
    if (mismatched.length) throw new Error(`${name}: ${mismatched.length} edges with inconsistent winding`);
    if (!(this.volume() > 0)) throw new Error(`${name}: faces point inward (volume ${this.volume()})`);
    return this;
  }
}

/** Flip a closed, consistently wound mesh so that it points outward. */
const outward = (m: Mesh): Mesh => { if (m.volume() < 0) m.flip(); return m; };

/** Closed prism over a simple loop (x, z) between heights y0 < y1: walls plus triangulated caps. The loop may run either way. */
export function prism(loop: readonly V2[], y0: number, y1: number): Mesh {
  const p = ccw(loop), m = new Mesh(), n = p.length;
  const lo = p.map((q) => m.vertex(q[0], y0, q[1])), hi = p.map((q) => m.vertex(q[0], y1, q[1]));
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; m.quad(lo[i]!, lo[j]!, hi[j]!, hi[i]!); }
  for (const [a, b, c] of earClip(p)) { m.tri(hi[a]!, hi[b]!, hi[c]!); m.tri(lo[a]!, lo[c]!, lo[b]!); }
  return outward(m);
}

/**
 * Sweep a closed cross-section along a closed loop. `profile` is [out, up] pairs (out: horizontal distance from the loop, positive away from the inside; up: height above `y`), listed in either direction.
 * Corners are mitred, so the section keeps its width through a bend. One ring of vertices per loop vertex and profile point, shared by neighbours: no cracks. Result is closed and outward.
 */
export function sweepLoop(loop: readonly V2[], profile: readonly V2[], y = 0): Mesh {
  const p = ccw(loop), n = p.length, k = profile.length, m = new Mesh(), ring: number[][] = [];
  for (let i = 0; i < n; i++) { const mt = mitre(p, i); ring.push(profile.map(([o, h]) => m.vertex(p[i]![0] + mt[0] * o, y + h, p[i]![1] + mt[1] * o))); }
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const i2 = (i + 1) % n, j2 = (j + 1) % k; m.quad(ring[i]![j]!, ring[i2]![j]!, ring[i2]![j2]!, ring[i]![j2]!); }
  return outward(m);
}

const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot3 = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm3 = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/**
 * Round tube of `radius` along a polyline (ridge caps, rim beads, rails). Corners are mitred (the tube keeps its radius through a bend). A closed path gives a closed ring; an open one is closed with flat caps.
 * Closed and outward either way.
 */
export function tubeSweep(path: readonly V3[], radius: number, sides = 8, closed = false): Mesh {
  const n = path.length, m = new Mesh(), rings: number[][] = [];
  const dir = (i: number): V3 => norm3(sub3(path[(i + 1) % n]!, path[i]!));
  for (let i = 0; i < n; i++) {
    const din = closed || i > 0 ? dir((i + n - 1) % n) : dir(0), dout = closed || i < n - 1 ? dir(i) : dir(n - 2);
    const t = norm3([din[0] + dout[0], din[1] + dout[1], din[2] + dout[2]]);
    const upRef: V3 = Math.abs(t[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], u = norm3(sub3(upRef, [t[0] * dot3(upRef, t), t[1] * dot3(upRef, t), t[2] * dot3(upRef, t)])), s = cross3(t, u);
    const bend = sub3(dout, din), bl = Math.hypot(...bend), mdir: V3 = bl > 1e-9 ? [bend[0] / bl, bend[1] / bl, bend[2] / bl] : [0, 0, 0], k = 1 / Math.max(0.25, dot3(t, dout));
    const ring: number[] = [];
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * Math.PI * 2; let w: V3 = [(u[0] * Math.cos(a) + s[0] * Math.sin(a)) * radius, (u[1] * Math.cos(a) + s[1] * Math.sin(a)) * radius, (u[2] * Math.cos(a) + s[2] * Math.sin(a)) * radius];
      const along = dot3(w, mdir); w = [w[0] + mdir[0] * along * (k - 1), w[1] + mdir[1] * along * (k - 1), w[2] + mdir[2] * along * (k - 1)];
      ring.push(m.vertex(path[i]![0] + w[0], path[i]![1] + w[1], path[i]![2] + w[2]));
    }
    rings.push(ring);
  }
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) for (let j = 0; j < sides; j++) { const i2 = (i + 1) % n, j2 = (j + 1) % sides; m.quad(rings[i]![j]!, rings[i2]![j]!, rings[i2]![j2]!, rings[i]![j2]!); }
  if (!closed) for (const [e, rev] of [[0, true], [n - 1, false]] as const) {
    const c = m.vertex(...path[e]!);
    for (let j = 0; j < sides; j++) { const a = rings[e]![j]!, b = rings[e]![(j + 1) % sides]!; if (rev) m.tri(c, a, b); else m.tri(c, b, a); }
  }
  return outward(m);
}

export { area2 };
