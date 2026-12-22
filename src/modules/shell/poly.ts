// Kit v2 shell helpers (docs/visual-guide.md, M0): 2D outline maths. Points are [x, z] on the ground plane. Nothing here is used by a world until its `build.kit2` flag is on.
export type V2 = [number, number];

/** The only fillet radii the kit may use (spec section 2, principle 6), in world units (metres of the scale bible). */
export const R_SMALL = 0.04, R_MED = 0.08, R_LARGE = 0.16;
export const RADII: readonly number[] = [R_SMALL, R_MED, R_LARGE];

/** Shoelace area; positive when the loop runs counter-clockwise in the (x, z) plane (x right, z up the page). */
export function area2(p: readonly V2[]): number {
  let a = 0;
  for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]!; a += p[i]![0] * q[1] - q[0] * p[i]![1]; }
  return a / 2;
}
/** The loop as a counter-clockwise copy (the input is not changed). */
export const ccw = (p: readonly V2[]): V2[] => (area2(p) < 0 ? [...p].reverse() : [...p]);

const unit = (a: V2, b: V2): V2 => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };

/** Mitre vector at vertex i of a CCW loop: add `d` times this to move the vertex outward by `d` along both edges (`d` < 0 insets). Capped for very sharp corners. */
export function mitre(p: readonly V2[], i: number): V2 {
  const n = p.length, a = p[(i + n - 1) % n]!, v = p[i]!, b = p[(i + 1) % n]!, e0 = unit(a, v), e1 = unit(v, b);
  const n0: V2 = [e0[1], -e0[0]], n1: V2 = [e1[1], -e1[0]], k = 1 / Math.max(0.25, 1 + n0[0] * n1[0] + n0[1] * n1[1]);
  return [(n0[0] + n1[0]) * k, (n0[1] + n1[1]) * k];
}

/** Offset a loop by `d` (outward for d > 0, inward for d < 0), mitred, so every edge of the result is parallel to its source edge at distance exactly |d|. Result is counter-clockwise. */
export function offsetPolygon(poly: readonly V2[], d: number): V2[] {
  const p = ccw(poly);
  return p.map((v, i) => { const m = mitre(p, i); return [v[0] + m[0] * d, v[1] + m[1] * d] as V2; });
}

/** Sutherland-Hodgman: `subject` clipped to the convex `clip` loop (exact cuts on the clip edges). Both are made counter-clockwise; a concave `clip` is not supported (split it into convex pieces). */
export function clipConvex(subject: readonly V2[], clip: readonly V2[]): V2[] {
  const c = ccw(clip); let out: V2[] = ccw(subject);
  for (let i = 0; i < c.length && out.length; i++) {
    const a = c[i]!, b = c[(i + 1) % c.length]!, inside = (p: V2) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= 0;
    const cut = (p: V2, q: V2): V2 => { const sp = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), sq = (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]), t = sp / (sp - sq); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
    const inp = out; out = [];
    for (let j = 0; j < inp.length; j++) {
      const p = inp[j]!, q = inp[(j + 1) % inp.length]!, pi = inside(p), qi = inside(q);
      if (pi && qi) out.push(q); else if (pi && !qi) out.push(cut(p, q)); else if (!pi && qi) { out.push(cut(p, q)); out.push(q); }
    }
  }
  return out;
}

/** Radius for a corner: `convex` says which kind it is. Default: medium convex, small concave (spec 3.5). */
export type RadiusAt = number | ((i: number, convex: boolean) => number);
export const wallRadius: RadiusAt = (_i, convex) => (convex ? R_MED : R_SMALL);

/**
 * Round every corner of a loop with a circular arc of the requested radius (tangent to both edges), at most `maxStep` radians per arc segment. The radius is reduced where a short edge cannot hold it (never more than half of each adjacent edge is used).
 * Collinear vertices stay. Returns a counter-clockwise loop.
 */
export function filletLoop(poly: readonly V2[], radius: RadiusAt, maxStep = Math.PI / 8): V2[] {
  const p = ccw(poly), n = p.length, out: V2[] = [];
  for (let i = 0; i < n; i++) {
    const a = p[(i + n - 1) % n]!, v = p[i]!, b = p[(i + 1) % n]!, ua = unit(v, a), ub = unit(v, b);
    const cr = (v[0] - a[0]) * (b[1] - v[1]) - (v[1] - a[1]) * (b[0] - v[0]), convex = cr > 0;
    const r0 = typeof radius === 'number' ? radius : radius(i, convex), cosT = Math.max(-1, Math.min(1, ua[0] * ub[0] + ua[1] * ub[1])), th = Math.acos(cosT);
    if (r0 <= 0 || th > Math.PI - 1e-3 || th < 1e-3) { out.push(v); continue; }
    const la = Math.hypot(a[0] - v[0], a[1] - v[1]), lb = Math.hypot(b[0] - v[0], b[1] - v[1]);
    const t = Math.min(r0 / Math.tan(th / 2), la / 2, lb / 2), r = t * Math.tan(th / 2);
    const bis = unit([0, 0], [ua[0] + ub[0], ua[1] + ub[1]]), dc = r / Math.sin(th / 2), c: V2 = [v[0] + bis[0] * dc, v[1] + bis[1] * dc];
    const t1: V2 = [v[0] + ua[0] * t, v[1] + ua[1] * t], t2: V2 = [v[0] + ub[0] * t, v[1] + ub[1] * t];
    const a1 = Math.atan2(t1[1] - c[1], t1[0] - c[0]); let sweep = Math.atan2(t2[1] - c[1], t2[0] - c[0]) - a1;
    while (sweep > Math.PI) sweep -= 2 * Math.PI; while (sweep < -Math.PI) sweep += 2 * Math.PI;
    const k = Math.max(1, Math.ceil(Math.abs(sweep) / maxStep));
    for (let j = 0; j <= k; j++) { const ang = a1 + (sweep * j) / k; out.push(j === 0 ? t1 : j === k ? t2 : [c[0] + Math.cos(ang) * r, c[1] + Math.sin(ang) * r]); }
  }
  return out;
}

/** Ear-clipping triangulation of a simple loop (no holes): index triples into `poly` as given (the loop is walked counter-clockwise internally, triples are counter-clockwise). */
export function earClip(poly: readonly V2[]): [number, number, number][] {
  const idx = poly.map((_, i) => i); if (area2(poly) < 0) idx.reverse();
  const tris: [number, number, number][] = [], cr = (a: V2, b: V2, c: V2) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let guard = idx.length * idx.length;
  while (idx.length > 3 && guard-- > 0) {
    let cut = false;
    for (let k = 0; k < idx.length && !cut; k++) {
      const i0 = idx[(k + idx.length - 1) % idx.length]!, i1 = idx[k]!, i2 = idx[(k + 1) % idx.length]!, a = poly[i0]!, b = poly[i1]!, c = poly[i2]!;
      if (cr(a, b, c) <= 1e-12) continue;
      if (idx.some((j) => j !== i0 && j !== i1 && j !== i2 && cr(a, b, poly[j]!) >= 0 && cr(b, c, poly[j]!) >= 0 && cr(c, a, poly[j]!) >= 0)) continue;
      tris.push([i0, i1, i2]); idx.splice(k, 1); cut = true;
    }
    if (!cut) idx.splice(0, 1); // degenerate (collinear) leftover: drop a vertex rather than loop
  }
  if (idx.length === 3) tris.push([idx[0]!, idx[1]!, idx[2]!]);
  return tris;
}
