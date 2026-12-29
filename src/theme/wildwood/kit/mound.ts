// Wildwood dens (R13 round 3): a den is NOT a house. Each den cell is a low, rounded earth and grass mound (a cosine dome over the vertex, well under one storey) that blends into the ground, with the home's own parts at ground
// level on its flanks: sett mouths with spoil heaps, warren holes, a beaver lodge (stick dome), a hollow tree (thick gnarled trunk with roots and a dark opening), a squirrel drey in a real tree crown, a rock outcrop with a cave.
// Stacked floors never make walls: the top cell carries one taller grassy hill that reaches down to the ground. Everything is a smooth rounded surface (no sharp edges, no gables, no timber).
import { FLOOR_HEIGHT as FH, QUAD } from '../../../config';
import { Kit, Tris, SLOT, P, mid, rnd, sub, norm, cross, type NV, type Template, type V3 } from '../../../modules/kit';
import type { BuildingOpts } from '../../../modules/layout';
import type { States } from '../../../modules/select';
import { unionRadius, type Ball } from '../union';

/** Height of a mound (metres) and the radius over which it falls to the ground at a lesser neighbour. */
const H0 = 0.46 * FH, FALL = 0.5 * QUAD;
/** How high each den's ground rises (share of H0), by den type: the banks and hills of those that dig, nearly flat ground under trees, lodges, beds and wallows. */
const TALL = [0.95, 0.7, 0.15, 0.1, 0.2, 0.85, 0.75, 0.35, 0.15, 0.1, 0.2, 0.08];

/** A buried ellipsoid dome (upper half) at (cx, cy), centre height cz, with jitter and soft top shading; `tone` scales the shade. */
let thin = false; // far tier: halve every dome's rings and segments
function dome(K: Kit, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, slot: number, tone = 1, rows = 3, cols = 9, jit = 0, id = 0, rot = 0, low = false, capRow = 0.55): void {
  if (thin) { rows = Math.max(2, Math.ceil(rows / 2)); cols = Math.max(6, Math.ceil(cols / 2)); }
  const co = Math.cos(rot), si = Math.sin(rot);
  const pt = (i: number, j: number): V3 => {
    const th = (i / rows) * (Math.PI / 2), ph = (j / cols) * Math.PI * 2, k = i === rows ? 0 : j % cols; // (every column meets in one point at the pole: a jitter each left it open)
    const r = jit ? 1 + (rnd(id, i * 31 + k) - 0.5) * jit * 0.45 + jit * 0.6 * Math.sin(3 * (i === rows ? 0 : ph) + id) * Math.sin(2 * th + id * 0.7) : 1;
    const lx = Math.cos(th) * Math.cos(ph) * rx * r, ly = Math.cos(th) * Math.sin(ph) * ry * r;
    return [cx + lx * co - ly * si, cy + lx * si + ly * co, cz + (low ? -1 : 1) * Math.sin(th) * rz * r];
  };
  const sh = (i: number) => (slot === SLOT.MEADOW ? Math.max(1, tone) : tone * (0.66 + 0.42 * Math.sin((i / rows) * 1.5708))); // (a meadow-coloured dome carries no shade: the shade of a MEADOW triangle is its sand mix, so tone above 1 is soft earth)
  const vs = (i: number, j: number) => { if (slot !== SLOT.MOSSMIX) return sh(i); const t = i / rows, ph = (j / cols) * Math.PI * 2, m = Math.min(1, Math.max(0, (t - capRow + 0.22 * Math.sin(2 * ph + id) + 0.12 * Math.sin(5 * ph + id * 3) + 0.2 * (rnd(id + 9, i * 37 + (j % cols)) - 0.5)) / 0.32)); return m > 0.02 ? 1 + m : 0.8 + 0.2 * Math.min(1, t * 2.5); };
  // smooth ellipsoid normals (no facets): the gradient of the (unjittered) ellipsoid at each vertex
  const nv = (i: number, j: number): NV => {
    const th = (i / rows) * (Math.PI / 2), ph = (j / cols) * Math.PI * 2, nx = Math.cos(th) * Math.cos(ph) / rx, ny = Math.cos(th) * Math.sin(ph) / ry, nz = (low ? -1 : 1) * Math.sin(th) / rz;
    return norm([nx * co - ny * si, nx * si + ny * co, nz]) as NV;
  };
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const a = pt(i, j), b = pt(i, j + 1), c = pt(i + 1, j + 1), d = pt(i + 1, j), dir: V3 = [(a[0] + b[0] + c[0] + d[0]) / 4 - cx, (a[1] + b[1] + c[1] + d[1]) / 4 - cy, (i + 0.5) * (rx + ry) * 0.25];
    const up = [0, 0, low ? -1 : 1] as unknown as NV;
    if (i === rows - 1) { if (low) K.tri(b, a, [cx, cy, cz - rz], slot, dir, vs(i, j + 1), vs(i, j), vs(rows, j), [nv(i, j + 1), nv(i, j), up]); else K.tri(a, b, [cx, cy, cz + rz], slot, dir, vs(i, j), vs(i, j + 1), vs(rows, j), [nv(i, j), nv(i, j + 1), up]); }
    else if (low) K.quad(d, c, b, a, slot, dir, [vs(i + 1, j), vs(i + 1, j + 1), vs(i, j + 1), vs(i, j)], [nv(i + 1, j), nv(i + 1, j + 1), nv(i, j + 1), nv(i, j)]);
    else K.quad(a, b, c, d, slot, dir, [vs(i, j), vs(i, j + 1), vs(i + 1, j + 1), vs(i + 1, j)], [nv(i, j), nv(i, j + 1), nv(i + 1, j + 1), nv(i + 1, j)]);
  }
}
/** A full ellipsoid (two domes) centred at (cx, cy, cz). */
function ball(K: Kit, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, slot: number, tone = 1, rows = 3, cols = 9, jit = 0, id = 0): void {
  dome(K, cx, cy, cz, rx, ry, rz, slot, tone, rows, cols, jit, id); dome(K, cx, cy, cz, rx, ry, rz, slot, tone * 0.85, rows, cols, jit, id, 0, true);
}
/** A worn earth patch (soft lobed disc) lying on the ground at (x, y): reads from the overview as the den's doorstep. */
function apron(K: Kit, x: number, y: number, fz: (x: number, y: number) => number, rad: number, id: number): void {
  const n = thin ? 7 : 10, radii = [0.55, 1.15], mixes = [1.5, 1];
  // (the patch hugs the ground: rings close enough to follow the mound, and its normals are the ground's own, so only its colour shows)
  const vert = (px: number, py: number): { p: V3; n: NV } => ({ p: [px, py, fz(px, py) + 0.012], n: norm([-(fz(px + 0.02, py) - fz(px - 0.02, py)) / 0.04, -(fz(px, py + 0.02) - fz(px, py - 0.02)) / 0.04, 1]) as NV });
  const rings = radii.map((k) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.2832, r = rad * k * (1 + 0.18 * Math.sin(3 * a + id) + 0.1 * (rnd(id, i) - 0.5)); return vert(x + Math.cos(a) * r * 1.15, y + Math.sin(a) * r); }));
  const c = vert(x, y), r0 = rings[0]!;
  for (let i = 0; i < n; i++) { // (MEADOW: the shade is the earth mix, so the patch fades into the grass with no hard edge)
    const j = (i + 1) % n;
    K.tri(r0[i]!.p, r0[j]!.p, c.p, SLOT.MEADOW, [0, 0, 1], mixes[0]!, mixes[0]!, 1.7, [r0[i]!.n, r0[j]!.n, c.n]);
    for (let k = 0; k + 1 < rings.length; k++) { const a = rings[k]![i]!, b = rings[k + 1]![i]!, d = rings[k + 1]![j]!, e = rings[k]![j]!; K.quad(a.p, b.p, d.p, e.p, SLOT.MEADOW, [0, 0, 1], [mixes[k]!, mixes[k + 1]!, mixes[k + 1]!, mixes[k]!], [a.n, b.n, d.n, e.n]); }
  }
}
/** A patch of bare ground or litter hugging the mound, ragged at the edge: what colours a den's site when seen from above. */
function patch(K: Kit, x: number, y: number, fz: (x: number, y: number) => number, rad: number, slot: number, tone: number, id: number): void {
  const n = thin ? 7 : 12, up = [0, 0, 1] as unknown as NV;
  const at = (k: number, i: number): V3 => { const a = (i / n) * 6.2832, r = rad * k * (1 + 0.2 * Math.sin(3 * a + id) + 0.25 * (rnd(id, i % n) - 0.5)), px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; return [px, py, fz(px, py) + 0.016 - 0.006 * k]; };
  const c: V3 = [x, y, fz(x, y) + 0.02];
  for (let i = 0; i < n; i++) { K.tri(at(0.6, i), at(0.6, i + 1), c, slot, [0, 0, 1], tone, tone, tone * 1.05, [up, up, up]); K.quad(at(0.6, i), at(1, i), at(1, i + 1), at(0.6, i + 1), slot, [0, 0, 1], [tone, tone * 0.82, tone * 0.82, tone], [up, up, up, up]); }
}
/** Height of the mound as it is drawn (flat facets between grid points, or the bare ground) under (x, y), for the corner being dressed; set by `mound`. */
let drawnAt: (x: number, y: number) => number = () => 0;
/** Small flat things strewn on the ground (dry leaves, straw, feathers, nut shells): pointed diamonds, lying just over the earth patches (`patch`, up to 0.02). */
function strew(K: Kit, x: number, y: number, fz: (x: number, y: number) => number, rad: number, n: number, L: number, slot: number, tone: number, id: number): void {
  for (let i = 0; i < (thin ? n / 4 : K.mid ? n / 2 : n); i++) {
    const a = i * 2.39996 + id, q = rad * Math.sqrt((i + 0.5) / n) * (0.7 + 0.6 * rnd(id, i + 5)), px = x + Math.cos(a) * q, py = y + Math.sin(a) * q, lift = 0.021 + 0.004 * rnd(id, i + 9), t = rnd(id, i + 13) * 6.28, l = L * (thin ? 2 : 1), c = Math.cos(t) * l, s = Math.sin(t) * l, tn = tone * (0.8 + 0.4 * rnd(id, i + 17));
    // (every corner lies on the ground under it; a leaf past the half cell round its own vertex would hang where that ground falls away, so it is left out, #253)
    const flat: [number, number, number][] = [[px - c, py - s, 0], [px + s * 0.45, py - c * 0.45, 0.008], [px + c, py + s, 0], [px - s * 0.45, py + c * 0.45, 0.008]];
    const vx = Math.round(x / QUAD) * QUAD, vy = Math.round(y / QUAD) * QUAD;
    if (flat.some(([u, v]) => Math.abs(u - vx) > 0.5 * QUAD || Math.abs(v - vy) > 0.5 * QUAD || u < 0 || v < 0 || u > QUAD || v > QUAD)) continue;
    if (flat.some(([u, v]) => fz(u, v) - drawnAt(u, v) > 0.012)) continue; // (the drawn facets cut under the round field at a crest, and flat dens draw no mound: a leaf there would hang)
    const [p0, p1, p2, p3] = flat.map(([u, v, h]): V3 => [u, v, fz(u, v) + lift + h]) as [V3, V3, V3, V3];
    K.quad(p0, p1, p2, p3, slot, [0, 0, 1], [tn, tn, tn * 1.1, tn]);
  }
}
/** A boulder: a smooth lumpy stone dark at the foot, with a moss cap that hugs its crown. */
function rock(K: Kit, x: number, y: number, z: number, rx: number, ry: number, rz: number, slot: number, id: number, moss = true): void {
  dome(K, x, y, z, rx, ry, rz, moss ? SLOT.MOSSMIX : slot, 1.0, K.mid ? 3 : 6, K.mid ? 10 : 15, 0.14, id, rnd(id, 5) * 3, false, 0.5);
}
/** A soft clump of reeds: slim blades of varied height, each a gently bent strip tapering to a leaning tip, darker at the root, with now and then a taller blade or a cattail. */
function reedClump(K: Kit, x: number, y: number, z: number, id: number, size = 1): void {
  const nb = (K.mid ? 6 : 9) + Math.floor(rnd(id, 40) * 3);
  for (let b = 0; b < nb; b++) {
    const a = rnd(id, b) * 6.2832, r = (0.01 + 0.05 * Math.sqrt(rnd(id, b + 9))) * size, bx = x + Math.cos(a) * r, by = y + Math.sin(a) * r, tall = rnd(id, b + 50) < 0.2 ? 1.5 : 1;
    const h = (0.14 + 0.2 * rnd(id, b + 3)) * tall * size, w = (0.011 + 0.006 * rnd(id, b + 60)) * size, lean = (0.03 + 0.05 * rnd(id, b + 70)) * size, la = a + (rnd(id, b + 80) - 0.5) * 1.6, ca = Math.cos(la), sa = Math.sin(la);
    const tx = Math.cos(la + 1.57) * w, ty = Math.sin(la + 1.57) * w, tone = 0.9 + 0.25 * rnd(id, b + 90), dir: V3 = [ca * 0.5, sa * 0.5, 0.5];
    const p1: V3 = [bx + ca * lean * 0.25, by + sa * lean * 0.25, z + h * 0.5], p2: V3 = [bx + ca * lean, by + sa * lean, z + h];
    const f0: V3 = [bx - tx, by - ty, z], f1: V3 = [bx + tx, by + ty, z], m0: V3 = [p1[0] - tx * 0.62, p1[1] - ty * 0.62, p1[2]], m1: V3 = [p1[0] + tx * 0.62, p1[1] + ty * 0.62, p1[2]];
    K.tri(f0, f1, m1, SLOT.LEAF, dir, 0.6 * tone, 0.6 * tone, 0.95 * tone); K.tri(f0, m1, m0, SLOT.LEAF, dir, 0.6 * tone, 0.95 * tone, 0.95 * tone); K.tri(m0, m1, p2, SLOT.LEAF, dir, 0.95 * tone, 0.95 * tone, 1.2 * tone);
    if (b === 2 && rnd(id, 41) < 0.5 && !K.mid) { K.tri([p2[0] - 0.011, p2[1], p2[2] - 0.05], [p2[0] + 0.011, p2[1], p2[2] - 0.05], [p2[0], p2[1], p2[2] + 0.03], SLOT.TIMBER, [0, 1, 0], 0.8, 0.8, 1); K.tri([p2[0], p2[1] - 0.011, p2[2] - 0.05], [p2[0], p2[1] + 0.011, p2[2] - 0.05], [p2[0], p2[1], p2[2] + 0.03], SLOT.TIMBER, [1, 0, 0], 0.8, 0.8, 1); }
  }
}
/** A foliage mass for a bush or crown: one merged soft surface over a main ball and `n` satellites (see `unionRadius`), smooth normals, leaf-clump bumps, dark underneath and bright on top. */
function puffs(K: Kit, cx: number, cy: number, cz: number, R: number, id: number, n = 5, flat = 0.8): void {
  const balls: Ball[] = [[0, 0, 0.1 * R, R * 0.82]];
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + rnd(id, i) * 0.8, d = R * (0.55 + 0.2 * rnd(id, i + 9)); balls.push([Math.cos(a) * d, Math.sin(a) * d, R * 0.25 * (i % 2), R * (0.45 + 0.15 * rnd(id, i + 19))]); }
  const clumps = thin || K.mid ? 8 : 18;
  for (let i = 0; i < clumps; i++) { const h = 0.95 - 1.2 * ((i + 0.5) / clumps), a = i * 2.39996 + id, q = Math.sqrt(1 - h * h); balls.push([Math.cos(a) * q * R * 0.82, Math.sin(a) * q * R * 0.82, h * R * 0.85, R * (0.24 + 0.08 * rnd(id, i + 29))]); }
  const rows = thin ? 4 : K.mid ? 9 : 12, cols = thin ? 8 : K.mid ? 15 : 20;
  const G = Array.from({ length: rows + 1 }, (_, i) => Array.from({ length: cols }, (_, j): V3 => {
    const th = (i / rows) * Math.PI, ph = (j / cols) * 6.2832, u: V3 = [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), -Math.cos(th)];
    const k = unionRadius(balls, u, R * 0.5) * (1 + (i > 0 && i < rows ? 0.24 * (rnd(id, i * 31 + j) - 0.5) : 0));
    return [cx + u[0] * k, cy + u[1] * k, cz + u[2] * k * (u[2] < 0 ? flat * 0.6 : flat)];
  }));
  const N = G.map((row, i) => row.map((p, j): NV => {
    const v = i === 0 || i === rows ? ([0, 0, i ? 1 : -1] as V3) : norm(cross(sub(row[(j + 1) % cols]!, row[(j + cols - 1) % cols]!), sub(G[i + 1]![j]!, G[i - 1]![j]!)));
    const w = norm([p[0] - cx, p[1] - cy, p[2] - cz]);
    return norm([v[0] * 0.6 + w[0] * 0.4, v[1] * 0.6 + w[1] * 0.4, v[2] * 0.6 + w[2] * 0.4]) as unknown as NV;
  }));
  const sh = (i: number, j: number) => 0.68 + 0.72 * Math.min(1, Math.max(0, (G[i]![j]![2] - cz) / (R * flat * 1.1) * 0.7 + 0.4)) + 0.34 * (rnd(id + 5, i * 13 + j) - 0.5);
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const l = (j + 1) % cols, d: V3 = [G[i]![j]![0] + G[i + 1]![l]![0] - 2 * cx, G[i]![j]![1] + G[i + 1]![l]![1] - 2 * cy, G[i]![j]![2] + G[i + 1]![l]![2] - 2 * cz];
    K.quad(G[i]![j]!, G[i]![l]!, G[i + 1]![l]!, G[i + 1]![j]!, SLOT.LEAF, d, [sh(i, j), sh(i, l), sh(i + 1, l), sh(i + 1, j)], [N[i]![j]!, N[i]![l]!, N[i + 1]![l]!, N[i + 1]![j]!]);
  }
  if (thin) return;
  const leaves = K.mid ? 55 : 90;
  for (let k = 0; k < leaves; k++) { // leaf tips standing out of the mass
    const i = 1 + Math.floor(rnd(id, k + 200) * (rows - 1) * 0.999), j = Math.floor(rnd(id, k + 400) * cols), p = G[i]![j]!, v = N[i]![j]!, t = norm(cross(v as unknown as V3, [0.3, 0.5, 0.81])), b = cross(v as unknown as V3, t), a = rnd(id, k + 600) * 6.28, L = R * (K.mid ? 0.22 : 0.17);
    const d: V3 = [t[0] * Math.cos(a) + b[0] * Math.sin(a), t[1] * Math.cos(a) + b[1] * Math.sin(a), t[2] * Math.cos(a) + b[2] * Math.sin(a)], e = cross(v as unknown as V3, d), s0 = sh(i, j) * 1.08;
    K.tri([p[0] + e[0] * L * 0.4, p[1] + e[1] * L * 0.4, p[2] + e[2] * L * 0.4], [p[0] - e[0] * L * 0.4, p[1] - e[1] * L * 0.4, p[2] - e[2] * L * 0.4], [p[0] + d[0] * L + v[0] * L * 0.55, p[1] + d[1] * L + v[1] * L * 0.55, p[2] + d[2] * L + v[2] * L * 0.55], SLOT.LEAF, v as unknown as V3, s0, s0, s0 * 1.12, [v, v, v]);
  }
}
/** A round tube from A to B (radius r0 to r1, n sides, rounded cap at B): roots, limbs and sticks. */
function tube(K: Kit, A: V3, B: V3, r0: number, r1: number, slot: number, n = 6, shade = 1): void {
  const d = norm(sub(B, A)), s0 = norm(cross(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), s1 = cross(d, s0);
  const ring = (p: V3, r: number) => Array.from({ length: n }, (_, i): V3 => { const a = (i / n) * 6.2832; return [p[0] + (s0[0] * Math.cos(a) + s1[0] * Math.sin(a)) * r, p[1] + (s0[1] * Math.cos(a) + s1[1] * Math.sin(a)) * r, p[2] + (s0[2] * Math.cos(a) + s1[2] * Math.sin(a)) * r]; });
  const a = ring(A, r0), b = ring(B, r1);
  const nn = Array.from({ length: n }, (_, i): NV => { const q = (i / n) * 6.2832; return [s0[0] * Math.cos(q) + s1[0] * Math.sin(q), s0[1] * Math.cos(q) + s1[1] * Math.sin(q), s0[2] * Math.cos(q) + s1[2] * Math.sin(q)] as unknown as NV; });
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; K.quad(a[i]!, a[j]!, b[j]!, b[i]!, slot, [(a[i]![0] + a[j]![0]) / 2 - A[0], (a[i]![1] + a[j]![1]) / 2 - A[1], (a[i]![2] + a[j]![2]) / 2 - A[2]], [shade * 0.8, shade * 0.8, shade, shade], [nn[i]!, nn[j]!, nn[j]!, nn[i]!]); }
  const cap: V3 = [B[0] + d[0] * r1 * 0.6, B[1] + d[1] * r1 * 0.6, B[2] + d[2] * r1 * 0.6];
  for (let i = 0; i < n; i++) K.tri(b[i]!, b[(i + 1) % n]!, cap, slot, d, shade, shade, shade * 1.05, [nn[i]!, nn[(i + 1) % n]!, d as unknown as NV]);
}

export function mound(c: States, o: BuildingOpts = {}): Template {
  const T = new Tris(), K = new Kit(T);
  const lod = !!o.lod, mid1 = !!o.mid, L = o.level ?? 0;
  // a stacked den is one taller hill: the top cell's dome starts at the ground, L floors below its own floor line, and rises (0.45 floor per floor) to a grassy knoll
  const base = -L * FH, peak = H0 + 0.15 * L * FH;
  K.mid = mid1;
  // The mound of corner k is a round dome over its vertex: height falls from the crest to the ground by a cosine ramp (zero slope at the crest and at the ground) over the distance FALL from the vertex and from the "ridge" segments that run along
  // the cell's edges towards a neighbouring den vertex (so two dens merge into one long soft ridge; across a cell edge both sides see the same distance, so the surface is continuous). Nothing is cut along a cell line, no plateau, no peak.
  const code = (k: number) => ((o.home ?? -1) >> (5 * k)) & 31, spot = (k: number) => (code(k) >= 12 && code(k) < 18) || code(k) >= 30; // (a feeding spot lies on a low swell of its own: no ridge joins it to a den)
  const pool = (k: number) => code(k) === 14 || code(k) === 30;
  const tall = (k: number) => (pool(k) ? 0 : spot(k) ? 0.12 : L ? 1 : TALL[code(k) % 18]!);
  const skeleton = (k: number): [V3, V3][] => {
    const A: V3 = [P[k]![0] * QUAD, P[k]![1] * QUAD, 0], segs: [V3, V3][] = [[A, A]];
    for (const [nb, m] of [[(k + 1) % 4, mid(k)], [(k + 3) % 4, mid((k + 3) % 4)]] as const) if (c[nb] === 1 && spot(nb) === spot(k)) segs.push([A, [m[0] * QUAD, m[1] * QUAD, 0]]);
    return segs;
  };
  const skel = [0, 1, 2, 3].map(skeleton);
  const dseg = (x: number, y: number, [a, b]: [V3, V3]) => { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, u = l2 < 1e-12 ? 0 : Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)); return Math.hypot(x - a[0] - u * dx, y - a[1] - u * dy); };
  /** The mound surface of corner k (metres) at (x, y). */
  const field = (x: number, y: number, k: number): number => {
    let d = 1e9, h = tall(k);
    for (const seg of skel[k]!) {
      const e = dseg(x, y, seg), [a, b] = seg;
      if (e >= d) continue;
      d = e;
      // (towards a neighbouring den the height runs to the mean of the two at the shared edge, so their mounds meet)
      const l2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, u = l2 < 1e-12 ? 0 : Math.min(1, Math.max(0, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / l2));
      const nb = [1, 3].map((o) => (k + o) % 4).find((i) => Math.hypot(b[0] - (P[k]![0] + P[i]![0]) / 2 * QUAD, b[1] - (P[k]![1] + P[i]![1]) / 2 * QUAD) < 1e-6);
      h = nb === undefined ? tall(k) : tall(k) + ((tall(nb) - tall(k)) / 2) * u;
    }
    return base + h * peak * 0.5 * (1 + Math.cos(Math.PI * Math.min(1, d / FALL)));
  };
  const xy = (k: number, s: number, t: number): [number, number] => {
    const A = P[k]!, Ma = mid(k), Mb = mid((k + 3) % 4);
    return [(A[0] + s * (Ma[0] - A[0]) + t * (Mb[0] - A[0])) * QUAD, (A[1] + s * (Ma[1] - A[1]) + t * (Mb[1] - A[1])) * QUAD];
  };
  const nrmAt = (k: number, x: number, y: number): NV => { const e = 0.02; return norm([-(field(x + e, y, k) - field(x - e, y, k)) / (2 * e), -(field(x, y + e, k) - field(x, y - e, k)) / (2 * e), 1]) as NV; };

  for (let k = 0; k < 4; k++) {
    if (c[k] !== 1) continue;
    // (flat ground needs no mound of its own: a lodge, a bed or a feeding spot with no hill beside it)
    const flat = Math.max(tall(k), ...[1, 3].map((o) => { const nb = (k + o) % 4; return c[nb] === 1 && spot(nb) === spot(k) ? tall(nb) : 0; })) < 0.15 && !L;
    const n = lod ? 3 : mid1 ? 4 : L ? 7 : 5, slot = SLOT.MEADOW; // (meadow colour: the mound is the ground itself, raised, and blends into it)
    // (earth on the crown, moss and grass round the skirt: the shade of a MEADOW vertex is one plus its share of earth, here by height, so cells agree)
    const vt = (i: number, j: number) => { const [x, y] = xy(k, i / n, j / n), z = field(x, y, k); return { p: [x, y, z - 0.004] as V3, n: nrmAt(k, x, y), sh: 1 + 0.75 * Math.min(1, Math.max(0, ((z - base) / peak - 0.15) / 0.6)) }; };
    const g = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => vt(i, j)));
    for (let i = 0; i < (flat ? 0 : n); i++) for (let j = 0; j < n; j++) {
      const a = g[i]![j]!, b = g[i + 1]![j]!, cc = g[i + 1]![j + 1]!, d = g[i]![j + 1]!;
      K.quad(a.p, b.p, cc.p, d.p, slot, [0, 0, 1], [a.sh, b.sh, cc.sh, d.sh], [a.n, b.n, cc.n, d.n]);
    }
    // snow: a soft cap over the crown (the season shader hides it when no snow lies)
    if (!lod) {
      const m = 2;
      for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) {
        const pts = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => { const [x, y] = xy(k, (a! / m) * 0.8, (b! / m) * 0.8); return { p: [x, y, field(x, y, k) + 0.012] as V3, n: nrmAt(k, x, y) }; });
        if (pts.every((q) => q.p[2] - base > peak * 0.7)) K.quad(pts[0]!.p, pts[1]!.p, pts[2]!.p, pts[3]!.p, SLOT.SNOWCAP, [0, 0, 1], [1, 1, 1, 1], [pts[0]!.n, pts[1]!.n, pts[2]!.n, pts[3]!.n]);
      }
    }
    if (pool(k)) pond(K, skel[k]!.filter(([, b]) => b === skel[k]![0]![0] || [1, 3].some((d) => { const nb = (k + d) % 4; return pool(nb) && Math.hypot(b[0] - (P[k]![0] + P[nb]![0]) / 2 * QUAD, b[1] - (P[k]![1] + P[nb]![1]) / 2 * QUAD) < 1e-6; })), (s, t) => xy(k, s, t), lod ? 4 : mid1 ? 6 : 9, (o.seed ?? 0) * 31 + k, mid1 || lod, lod);
    drawnAt = (x, y) => {
      if (flat) return 0;
      const A = P[k]!, Ma = mid(k), Mb = mid((k + 3) % 4), px = x / QUAD - A[0], py = y / QUAD - A[1];
      const s = (px * (Ma[0] - A[0]) + py * (Ma[1] - A[1])) / ((Ma[0] - A[0]) ** 2 + (Ma[1] - A[1]) ** 2), t = (px * (Mb[0] - A[0]) + py * (Mb[1] - A[1])) / ((Mb[0] - A[0]) ** 2 + (Mb[1] - A[1]) ** 2);
      const i = Math.min(n - 1, Math.max(0, Math.floor(s * n))), j = Math.min(n - 1, Math.max(0, Math.floor(t * n))), u = s * n - i, v = t * n - j;
      const za = g[i]![j]!.p[2], zb = g[i + 1]![j]!.p[2], zc = g[i + 1]![j + 1]!.p[2], zd = g[i]![j + 1]!.p[2];
      return u >= v ? za + u * (zb - za) + v * (zc - zb) : za + v * (zd - za) + u * (zc - zd); // (the two triangles `quad` draws)
    };
    feature(K, c, k, code(k), o.seed ?? 0, (s, t) => xy(k, s, t), (x, y) => field(x, y, k), mid1 || lod, lod); // (also in the far tier, thinned: the doorstep, dark entrance and big silhouettes must read from the overview)
  }

  return T.done();
}

/**
 * The fishing pool's water over one quadrant: everything within POND of the vertex and of the arms to neighbouring pool vertices, so joined spots are one pond with one shore. A muddy bank shows round it, with
 * stones and reeds on the open shore and lily pads on the water.
 */
function pond(K: Kit, segs: [V3, V3][], xy: (s: number, t: number) => [number, number], n: number, id: number, mid1: boolean, lod: boolean): void {
  K.mid = mid1; thin = lod;
  const POND = 0.42 * QUAD;
  /** (x, y) pulled to within r of the skeleton, and its distance from it before. */
  const clip = (x: number, y: number, r: number): [number, number, number] => {
    let d = 1e9, cx = 0, cy = 0;
    for (const [a, b] of segs) {
      const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, u = l2 < 1e-12 ? 0 : Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)), px = a[0] + u * dx, py = a[1] + u * dy, e = Math.hypot(x - px, y - py);
      if (e < d) { d = e; cx = px; cy = py; }
    }
    return d <= r ? [x, y, d] : [cx + ((x - cx) * r) / d, cy + ((y - cy) * r) / d, d];
  };
  const up = [0, 0, 1] as unknown as NV, ns: [NV, NV, NV, NV] = [up, up, up, up];
  const sheet = (r: number, z: number, slot: number, shade: (d: number) => number) => {
    const G = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => { const [x, y, d] = clip(...xy(i / n, j / n), r); return { p: [x, y, z] as V3, sh: shade(Math.min(d, r) / r) }; }));
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = G[i]![j]!, b = G[i + 1]![j]!, c = G[i + 1]![j + 1]!, d = G[i]![j + 1]!; K.quad(a.p, b.p, c.p, d.p, slot, [0, 0, 1], [a.sh, b.sh, c.sh, d.sh], ns); }
  };
  sheet(POND + 0.11, 0.008, SLOT.MEADOW, (t) => 1.1 + 0.65 * t * t); // (a muddy edge fading into the grass)
  sheet(POND, 0.016, SLOT.WATER, (t) => Math.max(0.15, 1 - t * t));
  const V0 = segs[0]![0], rnd2 = (i: number, j: number) => rnd(id + 77, i * 13 + j);
  // the shore: points on the outline, round the directions this quadrant covers
  const [ux, uy] = xy(1, 0), [vx, vy] = xy(0, 1), a0 = Math.atan2(uy - V0[1], ux - V0[0]);
  let span = Math.atan2(vy - V0[1], vx - V0[0]) - a0;
  if (span > Math.PI) span -= 6.2832; else if (span < -Math.PI) span += 6.2832;
  for (let i = 0; i < (lod ? 2 : 4); i++) {
    const a = a0 + (span * (i + 0.5)) / (lod ? 2 : 4), ca = Math.cos(a), sa = Math.sin(a);
    let lo = 0, hi = 2 * QUAD; // (the shore along this direction: bisect the distance)
    for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (clip(V0[0] + ca * m, V0[1] + sa * m, POND)[2] < POND) lo = m; else hi = m; }
    if (lo > 0.75 * QUAD) continue;
    const x = V0[0] + ca * (lo + 0.05), y = V0[1] + sa * (lo + 0.05), rr = 0.05 + 0.055 * rnd2(i, 1);
    if (rnd2(i, 2) < 0.55) dome(K, x, y, -0.01, rr * 1.2, rr, rr * 0.8, rnd2(i, 3) < 0.5 ? SLOT.STONE1 : SLOT.STONE2, 0.95 + 0.2 * rnd2(i, 4), lod ? 2 : 3, lod ? 6 : 9, 0.12, id + i);
    else if (!lod) reedClump(K, x, y, 0, id + 40 + i, 1.25);
  }
  if (!lod) for (let i = 0; i < 3; i++) {
    const [x, y] = clip(...xy(0.1 + 0.65 * rnd2(i, 5), 0.1 + 0.65 * rnd2(i, 6)), POND - 0.09), rr = 0.045 + 0.03 * rnd2(i, 7);
    if (rnd2(i, 8) < 0.7) dome(K, x, y, 0.018, rr, rr * 0.9, 0.006, SLOT.LEAF, 1.15, 2, 8, 0.1, id + 60 + i);
    if (i === 0) dome(K, x, y, 0.02, 0.022, 0.022, 0.028, SLOT.TRIM, 1.7, 2, 6);
  }
}

/** An earth bump with a dark arched opening and a spoil heap in front: the half dome stands behind a vertical cut face (earth) holding the dark arch. `hood`: slot of the bump, `down`: the horizontal direction the opening faces. */
function hole(K: Kit, x: number, y: number, z: number, r: number, down: [number, number], id: number, heap = true, hood: number = SLOT.MEADOW, hoodTone = 1): void {
  const R = r * 1.18, RZ = r * 1.08, up = [-down[1], down[0]] as const, n = thin ? 5 : K.mid ? 8 : 12, rows = thin ? 2 : K.mid ? 3 : 4;
  const P3 = (e: number, l: number, zz: number): V3 => [x + down[0] * e + up[0] * l, y + down[1] * e + up[1] * l, z + zz];
  // half dome behind the cut plane (e <= 0 is inward)
  const q = (i: number, j: number): V3 => { const th = (i / rows) * (Math.PI / 2), ph = -Math.PI / 2 + (j / n) * Math.PI; return P3(-Math.cos(th) * Math.cos(ph) * R, Math.cos(th) * Math.sin(ph) * R, Math.sin(th) * RZ - 0.01); };
  const sh = (i: number) => (hood === SLOT.MEADOW ? 1 : hoodTone * (0.78 + 0.3 * (i / rows)));
  for (let i = 0; i < rows; i++) for (let j = 0; j < n; j++) {
    const a = q(i, j), b = q(i, j + 1), c = q(i + 1, j + 1), d = q(i + 1, j), dir: V3 = [(a[0] + b[0] + c[0] + d[0]) / 4 - x, (a[1] + b[1] + c[1] + d[1]) / 4 - y, 0.5];
    const nq = (ii: number, jj: number): NV => { const th = (ii / rows) * (Math.PI / 2), ph = -Math.PI / 2 + (jj / n) * Math.PI, ex = -Math.cos(th) * Math.cos(ph) / R, el = Math.cos(th) * Math.sin(ph) / R, ez = Math.sin(th) / RZ; const v = norm([down[0] * ex + up[0] * el, down[1] * ex + up[1] * el, ez]); return (hood === SLOT.MEADOW ? norm([v[0] * 0.45, v[1] * 0.45, v[2] * 0.45 + 0.55]) : v) as NV; }; // (a grass bank shades like the mound it grows out of)
    if (i === rows - 1) K.tri(a, b, P3(0, 0, RZ - 0.01), hood, dir, sh(i), sh(i), sh(rows), [nq(i, j), nq(i, j + 1), [0, 0, 1] as unknown as NV]); else K.quad(a, b, c, d, hood, dir, [sh(i), sh(i), sh(i + 1), sh(i + 1)], [nq(i, j), nq(i, j + 1), nq(i + 1, j + 1), nq(i + 1, j)]);
  }
  // the cut face: an earth half-disc, then the dark arch in front of it, framed by stones and a root
  const soft = hood === SLOT.MEADOW;
  const face = (rr: number, rz: number, off: number, slot: number, rim: number, mid: number) => {
    const m = K.mid ? 7 : 11, ring = Array.from({ length: m + 1 }, (_, i): V3 => { const a = (i / m) * Math.PI; return P3(off, Math.cos(a) * rr, Math.sin(a) * rz - 0.01); }), nf = [down[0], down[1], 0] as unknown as NV;
    for (let i = 0; i < m; i++) K.tri(ring[i]!, ring[i + 1]!, P3(off, 0, -0.012), slot, [down[0], down[1], 0], rim, rim, mid, [nf, nf, nf]);
  };
  face(R, RZ, 0.002, soft ? SLOT.PLANK : hood, soft ? 1.0 : hoodTone * 0.95, soft ? 0.7 : hoodTone * 0.6);
  face(r * 1.02, r, 0.012, SLOT.DARK, 0.9, 0.3);
  if (!thin && hood !== SLOT.TIMBER) { // (a hole in bark has no stones)
    const m = K.mid ? 5 : 8;
    for (let i = 0; i < m; i++) { const a = (i / (m - 1)) * Math.PI, rr = r * (0.24 + 0.09 * rnd(id, i + 3)), p = P3(0.018, Math.cos(a) * (r * 1.14), Math.sin(a) * r * 1.1); dome(K, p[0], p[1], p[2] - rr * 0.35, rr, rr, rr * 1.1, i % 3 ? SLOT.STONE1 : SLOT.STONE, 1.0, 3, K.mid ? 7 : 9, 0.1, id + i); }
    const arc = (i: number): V3 => { const a = (i / 6) * Math.PI; return P3(0.012 - 0.02 * Math.sin(a), Math.cos(a) * r * 1.34, Math.sin(a) * r * 1.28 - 0.012); };
    for (let i = 0; i < 6; i++) tube(K, arc(i), arc(i + 1), r * (0.1 + 0.05 * Math.abs(i - 2.5) / 2.5), r * (0.1 + 0.05 * Math.abs(i - 1.5) / 2.5), SLOT.TIMBER, 6, 0.95); // (a root arching over the mouth)
  }
  if (heap) dome(K, x + down[0] * r * 2.1, y + down[1] * r * 2.1, z - r * 0.6, r * 1.6, r * 1.25, r * 0.5, SLOT.PLANK, 1.1, 2, 10, 0.18, id + 7);
}

/**
 * A burrow entrance: a small earth mound of its own with a recessed tunnel mouth. One continuous surface swept over the arch: the back of the hummock rising from the grass, a rounded lip of soil, then the tunnel walls
 * receding into darkness; a soil floor closes it (no grass inside), with pebbles, a root and a few grass blades on top. Feet follow the ground `fz`.
 */
function burrow(K: Kit, x: number, y: number, r: number, down: [number, number], fz: (x: number, y: number) => number, id: number, grass = true): void {
  const up = [-down[1], down[0]] as const, m = thin ? 6 : K.mid ? 8 : 12, body = grass ? SLOT.MEADOW : SLOT.PLANK;
  // profile: (radius, distance forward, slot, shade) in mouth radii; a MEADOW shade is 1 + the share of earth
  const all: [number, number, number, number][] = [[0.02, -3.3, body, 1.3], [1.0, -2.6, body, grass ? 1.4 : 0.9], [1.45, -1.45, body, grass ? 1.6 : 1], [1.72, -0.35, body, grass ? 1.75 : 1.05], [1.5, 0.08, SLOT.PLANK, 1.25], [1.25, 0.12, SLOT.PLANK, 1.0], [1.12, -0.08, SLOT.PLANK, 0.45], [0.92, -0.5, SLOT.DARK, 0.95], [0.55, -0.95, SLOT.DARK, 0.4], [0.02, -1.15, SLOT.DARK, 0.12]];
  const prof = thin ? [0, 2, 3, 4, 6, 7, 9].map((i) => all[i]!) : all, n = prof.length;
  const at = (rad: number, e: number, a: number): V3 => {
    const back = Math.min(1, Math.max(0, (-e - 0.35) / 2.3)), lean = e > -1 ? 0.55 * Math.max(0, Math.sin(a)) : 0, tall = 1 + 0.45 * (1 - back), l = Math.cos(a) * rad * r * 1.15 * (1 + 1.1 * back * (rad > 0.5 ? 1 : 0)), f = (e - lean) * r, px = x + down[0] * f + up[0] * l, py = y + down[1] * f + up[1] * l, wob = 1 + 0.14 * (rnd(id, Math.round(a * 40) + Math.round(e * 17)) - 0.5) * (rad > 0.9 ? 1.7 : 0.3);
    return [px, py, fz(px, py) - 0.008 + Math.sin(a) * rad * r * 0.82 * wob * (1 - 0.65 * back) * tall];
  };
  const G = prof.map(([rad, e]) => Array.from({ length: m + 1 }, (_, j) => at(rad, e, -0.14 + (j / m) * (Math.PI + 0.28))));
  const raw = G.map((row, i) => row.map((_, j): V3 => cross(sub(row[Math.min(m, j + 1)]!, row[Math.max(0, j - 1)]!), sub(G[Math.min(n - 1, i + 1)]![j]!, G[Math.max(0, i - 1)]![j]!))));
  const flip = raw[2]![Math.round(m / 2)]![2] < 0 ? -1 : 1;
  const N = raw.map((row) => row.map((v): NV => { const u = norm([v[0] * flip, v[1] * flip, v[2] * flip]); return (Math.hypot(u[0], u[1], u[2]) > 0.5 ? u : [0, 0, 1]) as unknown as NV; }));
  for (let i = 0; i + 1 < n; i++) for (let j = 0; j < m; j++) {
    const s0 = prof[i]!, s1 = prof[i + 1]!, slot = s1[2], sa = s0[2] === slot ? s0[3] : slot === SLOT.DARK ? 1.3 : slot === SLOT.PLANK ? 1 : s1[3], sb = s1[3];
    const d = N[i]![j]!, e = N[i + 1]![j + 1]!, dir: V3 = [d[0] + e[0], d[1] + e[1], d[2] + e[2]];
    K.quad(G[i]![j]!, G[i]![j + 1]!, G[i + 1]![j + 1]!, G[i + 1]![j]!, slot, dir, [sa, sa, sb, sb], [N[i]![j]!, N[i]![j + 1]!, N[i + 1]![j + 1]!, N[i + 1]![j]!]);
  }
  if (grass && !thin) { const [mx, my] = [x - down[0] * r * 1.1, y - down[1] * r * 1.1]; dome(K, mx, my, fz(mx, my) + r * 0.55, r * 1.05, r * 0.9, r * 0.45, SLOT.LEAF, 0.95, 3, K.mid ? 8 : 12, 0.3, id + 5); }
  // the floor of the tunnel and the trodden soil on its doorstep
  const floor: [number, number, number, number][] = [[1.6, 0.6, SLOT.PLANK, 1.05], [1.2, 0.1, SLOT.PLANK, 0.7], [1.0, -0.3, SLOT.DARK, 1.2], [0.75, -0.8, SLOT.DARK, 0.3], [0.05, -1.2, SLOT.DARK, 0.1]];
  const F = floor.map(([w, e]) => [-1, 0, 1].map((s): V3 => { const l = s * w * r * 1.1, px = x + down[0] * e * r + up[0] * l, py = y + down[1] * e * r + up[1] * l; return [px, py, fz(px, py) + (e > 0.3 ? 0.002 : 0.007)]; }));
  for (let i = 0; i + 1 < floor.length; i++) for (let j = 0; j < 2; j++) K.quad(F[i]![j]!, F[i]![j + 1]!, F[i + 1]![j + 1]!, F[i + 1]![j]!, floor[i + 1]![2], [0, 0, 1], [floor[i]![3], floor[i]![3], floor[i + 1]![3], floor[i + 1]![3]]);
  if (thin) return;
  // mossy stones at both sides of the mouth and a root bent over it: it belongs to the earth
  for (const s of [-1, 1]) {
    const px = x + up[0] * s * r * 1.55 + down[0] * r * 0.15, py = y + up[1] * s * r * 1.55 + down[1] * r * 0.15, rr = r * (0.42 + 0.14 * rnd(id, s + 41));
    rock(K, px, py, fz(px, py) - rr * 0.25, rr, rr * 0.9, rr * 0.85, SLOT.STONE1, id + s + 3);
  }
  const bow = (i: number) => { const a = (i / 6) * Math.PI, p = at(1.5, 0.06, a); return [p[0] + down[0] * r * 0.12, p[1] + down[1] * r * 0.12, p[2]] as V3; };
  for (let i = 0; i < 6; i++) tube(K, bow(i), bow(i + 1), r * 0.13, r * 0.13, SLOT.TIMBER, K.mid ? 4 : 6, 0.9);
  const P2 = (e: number, l: number): [number, number] => [x + down[0] * e * r + up[0] * l * r, y + down[1] * e * r + up[1] * l * r];
  for (let k = 0; k < (K.mid ? 3 : 6); k++) { // pebbles and crumbs spilled downhill
    const [px, py] = P2(0.5 + 1.3 * rnd(id, k + 1), 3 * (rnd(id, k + 11) - 0.5)), rr = r * (0.1 + 0.13 * rnd(id, k + 21));
    dome(K, px, py, fz(px, py) - 0.004, rr, rr * 0.85, rr * 0.75, k % 3 === 0 ? SLOT.STONE1 : k % 3 === 1 ? SLOT.PLANK : SLOT.STONE2, 1.05, 2, 6, 0.15, id + k);
  }
  for (let k = 0; k < (K.mid ? 2 : 3); k++) { // root ends hanging from the soil of the lip
    const a = 0.8 + 0.75 * k + 0.4 * (rnd(id, k + 31) - 0.5), p = at(1.22, 0.14, a), h = r * (0.3 + 0.35 * rnd(id, k + 35));
    tube(K, p, [p[0] + down[0] * r * 0.08, p[1] + down[1] * r * 0.08, p[2] - h], r * 0.055, r * 0.02, SLOT.TIMBER, 4, 1.1);
  }
  if (grass) for (let k = 0; k < (K.mid ? 5 : 11); k++) { // grass on the crown of the hummock
    const a = 0.45 + 2.25 * rnd(id, k + 51), e = -0.5 - 1.3 * rnd(id, k + 61), b = at(1.55, e, a), h = r * (0.35 + 0.35 * rnd(id, k + 71)), t = rnd(id, k + 81) * 6.28, w = r * 0.09, dx = Math.cos(t), dy = Math.sin(t);
    K.tri([b[0] - dy * w, b[1] + dx * w, b[2] - 0.01], [b[0] + dy * w, b[1] - dx * w, b[2] - 0.01], [b[0] + dx * h * 0.5, b[1] + dy * h * 0.5, b[2] + h], SLOT.LEAF, [dx, dy, 0.6], 1.15, 1.15, 1.5);
  }
}

/** A thick trunk, smooth shaded: bark ridges and furrows, buttress roots running into the ground, moss at the foot, a couple of branch stubs. Radii in metres. */
function gnarl(K: Kit, x: number, y: number, z0: number, z1: number, r0: number, r1: number, sides: number, id: number, lean: number, slot: number): void {
  const L = thin ? 4 : K.mid ? 6 : 9, n = thin ? 8 : K.mid ? 12 : sides + 12 - ((sides + 12) % 2), roots = 5, H = z1 - z0;
  const at = (l: number, i: number): V3 => {
    const t = Math.pow(l / L, 1.35), a = (i / n) * 6.2832, taper = r0 + (r1 - r0) * t, but = Math.pow(Math.max(0, Math.cos(roots * a + id)), 2);
    const flare = 1 + Math.exp((-7 * t * H) / Math.max(0.5, r0 * 4)) * (0.3 + 1.1 * but), ridge = 1 + (K.mid || thin ? 0.08 : (i % 2 ? -0.1 : 0.08)) + 0.06 * Math.sin(3 * a - t * 6 + id);
    const off = lean * t * t + 0.03 * Math.sin(t * 5 + id), rr = taper * flare * ridge;
    return [x + off + Math.cos(a) * rr, y + 0.02 * Math.sin(t * 4 + id * 2) + Math.sin(a) * rr, z0 + H * t];
  };
  const G = Array.from({ length: L + 1 }, (_, l) => Array.from({ length: n }, (_, i) => at(l, i)));
  const N = G.map((row, l) => row.map((_, i): NV => { let v = norm(cross(sub(row[(i + 1) % n]!, row[(i + n - 1) % n]!), sub(G[Math.min(L, l + 1)]![i]!, G[Math.max(0, l - 1)]![i]!))); if (v[0] * (row[i]![0] - x) + v[1] * (row[i]![1] - y) < 0) v = [-v[0], -v[1], -v[2]]; return v as unknown as NV; }));
  const sh = (l: number, i: number) => { const t = Math.pow(l / L, 1.35), a = (i / n) * 6.2832; return (0.72 + 0.42 * Math.min(1, t * 1.8) - 0.18 * Math.max(0, t - 0.8) * 3) * (K.mid || thin ? 1 + 0.2 * Math.sin(5 * a + t * 3) : (i % 2 ? 0.62 : 1.18) * (1 + 0.12 * rnd(id, i * 13 + Math.floor(l / 2)))); };
  for (let l = 0; l < L; l++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = G[l]![i]!;
    K.quad(a, G[l]![j]!, G[l + 1]![j]!, G[l + 1]![i]!, slot, [a[0] - x, a[1] - y, 0], [sh(l, i), sh(l, j), sh(l + 1, j), sh(l + 1, i)], [N[l]![i]!, N[l]![j]!, N[l + 1]![j]!, N[l + 1]![i]!]);
  }
  const top = G[L]!, cx = top.reduce((s, p) => s + p[0], 0) / n, cy = top.reduce((s, p) => s + p[1], 0) / n, up = [0, 0, 1] as unknown as NV;
  for (let i = 0; i < n; i++) K.tri(top[i]!, top[(i + 1) % n]!, [cx, cy, z1 + r1 * 0.6], slot, [0, 0, 1], 1, 1, 1.1, [N[L]![i]!, N[L]![(i + 1) % n]!, up]);
  if (thin) return;
  for (let k = 0; k < (K.mid ? 2 : 4); k++) { const a = id + k * 1.9 + rnd(id, k), R = r0 * 1.15; dome(K, x + Math.cos(a) * R, y + Math.sin(a) * R, z0 + 0.04, r0 * 0.6, r0 * 0.55, r0 * (0.4 + 0.4 * rnd(id, k + 3)), SLOT.LEAF, 0.85 + 0.1 * (k % 2), 2, 9, 0.25, id + 50 + k); } // (moss cushions among the roots)
  if (H > 0.9) for (let k = 0; k < 2; k++) { const a = id * 0.7 + k * 2.6, z = z0 + H * (0.45 + 0.22 * k), R = (r0 + (r1 - r0) * 0.55) * 0.8; tube(K, [x + Math.cos(a) * R, y + Math.sin(a) * R, z], [x + Math.cos(a) * (R + r0 * 0.7), y + Math.sin(a) * (R + r0 * 0.7), z + r0 * 0.5], r1 * 0.34, r1 * 0.2, slot, 7, 0.9); }
}

/** A fallen log: a round ridged trunk with moss along its back and pale cut ends with rings. */
function roundLog(K: Kit, A: V3, B: V3, r: number, id: number): void {
  const d = norm(sub(B, A)), s0 = norm(cross(d, [0, 0, 1])), s1 = cross(s0, d), n = thin ? 7 : K.mid ? 10 : 16, L = thin ? 2 : 5;
  const out = (a: number): V3 => [s0[0] * Math.cos(a) + s1[0] * Math.sin(a), s0[1] * Math.cos(a) + s1[1] * Math.sin(a), s0[2] * Math.cos(a) + s1[2] * Math.sin(a)];
  const at = (l: number, i: number, k = 1): V3 => { const t = l / L, o = out((i / n) * 6.2832), rr = r * k * (1.06 - 0.14 * t) * (i % 2 ? 0.94 : 1.04); return [A[0] + (B[0] - A[0]) * t + o[0] * rr, A[1] + (B[1] - A[1]) * t + o[1] * rr, A[2] + (B[2] - A[2]) * t + o[2] * rr]; };
  for (let l = 0; l < L; l++) for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832, moss = Math.sin(a + Math.PI / n) > 0.55 && rnd(id, l * 17 + i) < 0.75;
    K.quad(at(l, i), at(l, i + 1), at(l + 1, i + 1), at(l + 1, i), moss ? SLOT.LEAF : SLOT.TIMBER, out((a + b) / 2), moss ? [1.05, 1.05, 1.05, 1.05] : [i % 2 ? 0.7 : 1.15, i % 2 ? 1.15 : 0.7, i % 2 ? 1.15 : 0.7, i % 2 ? 0.7 : 1.15], [out(a), out(b), out(b), out(a)] as unknown as [NV, NV, NV, NV]);
  }
  for (const [l, sg] of [[0, -1], [L, 1]] as const) {
    const c: V3 = l ? B : A, dir: V3 = [d[0] * sg, d[1] * sg, d[2] * sg], ring = (i: number, k: number): V3 => { const p = at(l, i, k); return [p[0] + dir[0] * 0.003 * (1 - k), p[1] + dir[1] * 0.003 * (1 - k), p[2]]; };
    const ks = [1, 0.8, 0.55, 0.3], tones = [0.55, 1.45, 1.05, 1.4];
    for (let q = 0; q < ks.length; q++) for (let i = 0; i < n; i++) { if (q + 1 < ks.length) K.quad(ring(i, ks[q]!), ring(i + 1, ks[q]!), ring(i + 1, ks[q + 1]!), ring(i, ks[q + 1]!), SLOT.PLANK, dir, [tones[q]!, tones[q]!, tones[q]!, tones[q]!]); else K.tri(ring(i, ks[q]!), ring(i + 1, ks[q]!), [c[0] + dir[0] * 0.003, c[1] + dir[1] * 0.003, c[2]], SLOT.PLANK, dir, tones[q]!); }
  }
}

/** A sawn stump h tall: bark with root toes, a pale ringed top. */
function stumpTable(K: Kit, x: number, y: number, z: number, r: number, h: number, id: number): void {
  const n = thin ? 7 : K.mid ? 10 : 16, up = [0, 0, 1] as V3;
  const at = (k: number, zz: number, i: number): V3 => { const a = (i / n) * 6.2832, w = 1 + 0.07 * Math.sin(5 * a + id); return [x + Math.cos(a) * k * r * w, y + Math.sin(a) * k * r * w, z + zz]; };
  const rows: [number, number, number][] = [[1.4, -0.02, 0.7], [1.08, h * 0.25, 0.85], [1, h, 1.05]];
  for (let q = 0; q + 1 < rows.length; q++) for (let i = 0; i < n; i++) { const [k0, z0, s0] = rows[q]!, [k1, z1, s1] = rows[q + 1]!, a = at(k0, z0, i), sh = i % 2 ? 0.82 : 1.12; K.quad(a, at(k0, z0, i + 1), at(k1, z1, i + 1), at(k1, z1, i), SLOT.TIMBER, [a[0] - x, a[1] - y, 0.2], [s0 * sh, s0 * sh, s1 * sh, s1 * sh]); }
  const rings: [number, number][] = [[1, 0.9], [0.86, 1.75], [0.62, 1.4], [0.56, 1.75], [0.3, 1.45], [0.24, 1.7]];
  for (let q = 0; q < rings.length; q++) for (let i = 0; i < n; i++) {
    const [k, sh] = rings[q]!, next = rings[q + 1];
    if (next) K.quad(at(k, h, i), at(k, h, i + 1), at(next[0], h, i + 1), at(next[0], h, i), SLOT.PLANK, up, [sh, sh, sh, sh]);
    else K.tri(at(k, h, i), at(k, h, i + 1), [x, y, z + h], SLOT.PLANK, up, sh);
  }
}
/** A little clump of flowers in the spot's colour. */
function flowers(K: Kit, x: number, y: number, z: number, rr: number, k: number, id: number): void {
  for (let j = 0; j < (thin ? 2 : 6); j++) { const a = j * 2.39996 + id, d = rr * Math.sqrt((j + 0.5) / 6); dome(K, x + Math.cos(a) * d, y + Math.sin(a) * d, z + 0.035, 0.022, 0.022, 0.018, j % 2 ? SLOT.TRIM : SLOT.AWNINGB + k, j % 2 ? 1.75 : 1.2, 2, 6); }
}

/** The home's parts on the mound of corner k (one quadrant; each vertex shows up to four of them). */
function feature(K: Kit, c: States, k: number, home: number, seed: number, xy: (s: number, t: number) => [number, number], fz: (x: number, y: number) => number, mid1: boolean, lod = false): void {
  if (home > 17) return;
  K.mid = mid1; thin = lod;
  const id = (seed * 131 + k * 17) * 1009 + 5, r = (i: number) => rnd(id, i);
  const at = (s: number, t: number): V3 => { const [x, y] = xy(s, t); return [x, y, fz(x, y)]; };
  const downAt = (p: V3, ang = 0): [number, number] => { // downhill (towards the lesser arms), else away from the vertex
    const e = 0.03; let gx = -(fz(p[0] + e, p[1]) - fz(p[0] - e, p[1])), gy = -(fz(p[0], p[1] + e) - fz(p[0], p[1] - e)); let l = Math.hypot(gx, gy);
    if (l < 1e-4) { const v = P[k]!; gx = p[0] - v[0] * QUAD; gy = p[1] - v[1] * QUAD; l = Math.hypot(gx, gy) || 1; }
    const a = Math.atan2(gy, gx) + ang; return [Math.cos(a), Math.sin(a)];
  };
  void c;
  const T = lod ? () => {} : tube; // (no thin sticks and roots in the far tier)
  const H = (x: number, y: number, z: number, rr: number, down: [number, number], hid: number, heap = true, hood: number = SLOT.MEADOW, tone = 1) => { if (hood === SLOT.MEADOW) { apron(K, x + down[0] * rr * 1.9, y + down[1] * rr * 1.9, fz, rr * (heap ? 2.3 : 1.8), hid); burrow(K, x, y, rr, down, fz, hid); } else if (hood === SLOT.PLANK) burrow(K, x, y, rr, down, (px, py) => fz(px, py) + 0.015, hid, false); else { apron(K, x + down[0] * rr * 1.6, y + down[1] * rr * 1.6, fz, rr * 2.8, hid); hole(K, x, y, z, rr, down, hid, heap, hood, tone); } };
  /** A burrow at (s, t) of the quadrant, its mouth facing away from the den's middle. */
  const entry = (s: number, t: number, rr: number, hid: number, heap = true, hood: number = SLOT.MEADOW) => { const p = at(s, t), v = P[k]!, a = Math.atan2(p[1] - v[1] * QUAD, p[0] - v[0] * QUAD) + 0.3 * (rnd(hid, 3) - 0.5); H(p[0], p[1], p[2], rr, [Math.cos(a), Math.sin(a)], hid, heap, hood); };
  const soil = (s: number, t: number, rad: number, slot: number, tone: number, hid: number) => { const q = at(s, t); patch(K, q[0], q[1], fz, rad, slot, tone, hid); };
  if (home === 0) { // badger sett: big arched entrances round the bank, fans of dug-out earth and dragged-in straw
    soil(0.8, 0.1, 0.22, SLOT.PLANK, 1.3, id); soil(0.1, 0.8, 0.2, SLOT.PLANK, 1.25, id + 1);
    entry(0.66, 0.08, 0.12 + 0.015 * r(8), id);
    entry(0.08, 0.66, 0.112 + 0.015 * r(9), id + 3);
    entry(0.56, 0.56, 0.1, id + 6, false);
    const q = at(0.82, 0.2); strew(K, q[0], q[1], fz, 0.18, 22, 0.05, SLOT.PLANK, 1.9, id);
  } else if (home === 1) { // rabbit warren: many small round holes, each with its scrape of pale sand
    ([[0.72, 0.07], [0.62, 0.62], [0.07, 0.72], [0.28, 0.3], [0.45, 0.05], [0.05, 0.4]] as const).forEach(([s, t], i) => { soil(s * 1.08, t * 1.08, 0.17, SLOT.PLANK, 1.3, id + i); entry(s, t, 0.076 + 0.012 * r(i), id + 11 + i, false); });
    const q = at(0.5, 0.35); strew(K, q[0], q[1], fz, 0.4, 14, 0.016, SLOT.TIMBER, 0.7, id);
  } else if (home === 2) { // squirrel drey: a tall pine-red tree with the big twig ball in its fork, under a small leafy crown; nut shells below
    const p = at(0.45, 0.45), z1 = p[2] + 1.15 + 0.15 * r(2), lean = 0.08 * (r(3) - 0.5), x = p[0] + lean, zd = z1 - 0.3;
    gnarl(K, p[0], p[1], p[2] - 0.05, z1, 0.09, 0.055, 8, id, lean, SLOT.TIMBER);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * 6.2832 + r(i); T(K, [x, p[1], z1 - 0.15], [x + Math.cos(a) * 0.3, p[1] + Math.sin(a) * 0.3, z1 + 0.22], 0.04, 0.018, SLOT.TIMBER, 5); puffs(K, x + Math.cos(a) * 0.3, p[1] + Math.sin(a) * 0.3, z1 + 0.28, 0.24, id + 20 + i * 60, 3, 0.75); }
    const dx = x + 0.17, dy = p[1] - 0.08;
    dome(K, dx, dy, zd, 0.2, 0.2, 0.17, SLOT.PLANK, 1.05, 4, 11, 0.45, id + 3); dome(K, dx, dy, zd, 0.2, 0.2, 0.13, SLOT.PLANK, 0.75, 3, 11, 0.45, id + 3, 0, true); // (the two halves share their rim: no slit round the drey)
    for (let i = 0; i < (thin ? 6 : 26); i++) { const a = i * 2.39996, e = -0.6 + 1.7 * r(40 + i), c = Math.cos(e) * 0.19, d: V3 = [dx + Math.cos(a) * c, dy + Math.sin(a) * c, zd + Math.sin(e) * 0.15]; tube(K, d, [d[0] + Math.cos(a + 1.6) * 0.09, d[1] + Math.sin(a + 1.6) * 0.09, d[2] + 0.06 * (r(70 + i) - 0.4)], 0.01, 0.006, i % 3 ? SLOT.TIMBER : SLOT.PLANK, 4, 1.1); }
    dome(K, dx + 0.16, dy - 0.06, zd - 0.02, 0.05, 0.05, 0.055, SLOT.DARK, 1, 2, 8);
    strew(K, p[0] + 0.1, p[1] - 0.1, fz, 0.3, 24, 0.022, SLOT.PLANK, 1.5, id);
  } else if (home === 3) { // beaver lodge: a mud dome piled with crossing sticks, a dark entrance, peeled logs beside it
    const p = at(0.3, 0.3), R = 0.5, RZ = 0.4, z0 = p[2] - 0.05;
    apron(K, p[0], p[1], fz, R * 1.05, id + 1);
    dome(K, p[0], p[1], z0, R, R * 0.92, RZ, SLOT.PLANK, 0.8, 6, 20, 0.05, id); // (mud, smooth between the sticks)
    // short sticks woven over the mud: they lean one way and the other in turn, hugging the dome, thick at the foot
    const n = lod ? 34 : mid1 ? 130 : 230;
    for (let i = 0; i < n; i++) {
      const th = 0.05 + 1.3 * Math.pow((i + 0.5) / n, 1.15), a0 = i * 2.39996 + 0.5 * r(50 + i), o = (i % 2 ? 0.55 : -0.55) + 0.6 * (r(190 + i) - 0.5), len = 0.14 + 0.12 * r(260 + i);
      const da = (Math.cos(o) * len) / (R * Math.max(0.3, Math.cos(th))), dt = (Math.sin(o) * len) / R;
      const sp = (aa: number, tt: number, lift: number): V3 => [p[0] + Math.cos(aa) * R * Math.cos(tt) * lift, p[1] + Math.sin(aa) * R * 0.92 * Math.cos(tt) * lift, z0 + Math.sin(tt) * RZ * lift];
      const w = (0.012 + 0.008 * r(120 + i)) * (lod ? 2 : 1);
      tube(K, sp(a0 - da / 2, th - dt / 2, 1.015), sp(a0 + da / 2, th + dt / 2, 1.07), w, w * 0.55, i % 5 === 0 ? SLOT.PLANK : SLOT.TIMBER, 3, 0.7 + 0.75 * r(330 + i));
    }
    const dd = downAt(p); H(p[0] + dd[0] * 0.46, p[1] + dd[1] * 0.46, p[2] - 0.02, 0.085, dd, id + 2, false, SLOT.PLANK, 0.8);
    for (let i = 0; i < 3; i++) roundLog(K, [p[0] - dd[0] * 0.5 + 0.06 * i, p[1] - dd[1] * 0.5 - 0.09 * i, fz(p[0], p[1]) + 0.04], [p[0] - dd[0] * 0.5 + 0.42 + 0.06 * i, p[1] - dd[1] * 0.5 + 0.12 - 0.09 * i, fz(p[0], p[1]) + 0.045], 0.04, id + i);
  } else if (home === 4) { // owl tree: a tall, thick, gnarled trunk, the round hole high up, a perch branch below it, a broken leafy crown
    const p = at(0.45, 0.45), z1 = p[2] + 1.6 + 0.25 * r(2), lean = 0.1 * (r(3) - 0.5), dd = downAt(p, 0.2), zh = p[2] + 1.05;
    gnarl(K, p[0], p[1], p[2] - 0.06, z1, 0.27, 0.17, 10, id, lean, SLOT.TIMBER);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.2832 + r(4 + i), len = 0.4 + 0.18 * r(9 + i); T(K, [p[0] + Math.cos(a) * 0.18, p[1] + Math.sin(a) * 0.18, p[2] + 0.14], [p[0] + Math.cos(a) * len, p[1] + Math.sin(a) * len, p[2] - 0.01], 0.08, 0.03, SLOT.TIMBER, 6, 0.85); }
    T(K, [p[0] + lean * 0.8, p[1], z1 - 0.2], [p[0] + lean + 0.32, p[1] + 0.2, z1 + 0.14], 0.06, 0.03, SLOT.TIMBER, 6);
    T(K, [p[0] + lean * 0.8, p[1], z1 - 0.1], [p[0] + lean - 0.3, p[1] - 0.24, z1 + 0.18], 0.05, 0.025, SLOT.TIMBER, 6);
    T(K, [p[0] + dd[0] * 0.2, p[1] + dd[1] * 0.2, zh - 0.3], [p[0] + dd[0] * 0.56, p[1] + dd[1] * 0.56, zh - 0.24], 0.035, 0.02, SLOT.TIMBER, 6); // perch
    H(p[0] + dd[0] * 0.25, p[1] + dd[1] * 0.25, zh, 0.13, dd, id + 5, false, SLOT.TIMBER, 0.75);
    puffs(K, p[0] + lean + 0.34, p[1] + 0.22, z1 + 0.2, 0.28, id + 30, 4, 0.75); puffs(K, p[0] + lean - 0.32, p[1] - 0.26, z1 + 0.24, 0.25, id + 130, 3, 0.75);
    strew(K, p[0] + dd[0] * 0.45, p[1] + dd[1] * 0.45, fz, 0.2, 12, 0.03, SLOT.TRIM, 1.7, id);
  } else if (home === 5) { // bear cave: a rock outcrop, stacked rounded boulders with a cave, moss on top
    const p = at(0.45, 0.45), dd = downAt(p);
    rock(K, p[0], p[1], p[2] - 0.08, 0.54, 0.46, 0.55, SLOT.STONE, id);
    rock(K, p[0] + 0.4, p[1] + 0.3, p[2] - 0.05, 0.32, 0.29, 0.34, SLOT.STONE1, id + 1);
    rock(K, p[0] - 0.16, p[1] - 0.05, p[2] + 0.34, 0.3, 0.27, 0.26, SLOT.STONE2, id + 2);
    rock(K, p[0] - 0.3, p[1] + 0.42, p[2] - 0.05, 0.22, 0.19, 0.17, SLOT.STONE1, id + 3, false);
    for (let i = 0; i < (lod ? 0 : 5); i++) { const a = r(20 + i) * 6.2832, x = p[0] + Math.cos(a) * 0.64, y = p[1] + Math.sin(a) * 0.55; rock(K, x, y, fz(x, y) - 0.015, 0.07, 0.06, 0.05, SLOT.STONE1, id + 30 + i, false); }
    patch(K, p[0] + dd[0] * 0.6, p[1] + dd[1] * 0.6, fz, 0.24, SLOT.TIMBER, 1.15, id + 8);
    H(p[0] + dd[0] * 0.46, p[1] + dd[1] * 0.46, p[2] - 0.02, 0.17, dd, id + 6, false, SLOT.STONE, 0.85);
  } else if (home === 6) { // fox earth: a red earth bank with a wide hole under thin arching roots, feathers at the door, a tree behind
    const p = at(0.45, 0.45), dd = downAt(p, 0.2), side: V3 = [-dd[1], dd[0], 0];
    patch(K, p[0] + dd[0] * 0.2, p[1] + dd[1] * 0.2, fz, 0.42, SLOT.PLANK, 1.15, id);
    H(p[0] + dd[0] * 0.12, p[1] + dd[1] * 0.12, fz(p[0], p[1]) - 0.06, 0.17, dd, id + 5, true, SLOT.PLANK, 1.1);
    for (const i of [-1, 1]) { const a: V3 = [p[0] - dd[0] * 0.14 + side[0] * i * 0.1, p[1] - dd[1] * 0.14 + side[1] * i * 0.1, p[2] + 0.3], b: V3 = [p[0] + dd[0] * 0.12 + side[0] * i * 0.25, p[1] + dd[1] * 0.12 + side[1] * i * 0.25, p[2] + 0.19], c: V3 = [p[0] + dd[0] * 0.28 + side[0] * i * 0.32, p[1] + dd[1] * 0.28 + side[1] * i * 0.32, p[2] - 0.02]; T(K, a, b, 0.035, 0.028, SLOT.TIMBER, 6); T(K, b, c, 0.028, 0.012, SLOT.TIMBER, 6, 0.9); }
    strew(K, p[0] + dd[0] * 0.5, p[1] + dd[1] * 0.5, fz, 0.2, 10, 0.045, SLOT.TRIM, 1.75, id);
    const tr: V3 = [p[0] - dd[0] * 0.45 + side[0] * 0.2, p[1] - dd[1] * 0.45 + side[1] * 0.2, 0], tz = fz(tr[0], tr[1]);
    gnarl(K, tr[0], tr[1], tz - 0.05, tz + 0.85, 0.11, 0.07, 8, id + 2, 0, SLOT.TIMBER);
    puffs(K, tr[0], tr[1], tz + 1.0, 0.36, id + 90, 4, 0.7);
  } else if (home === 7) { // otter holt: a dark gap under a slab of river rock, a slick mud slide, fish bones, reeds
    const p = at(0.45, 0.45), dd = downAt(p, 0.15), side: V3 = [-dd[1], dd[0], 0];
    for (const i of [-1, 1]) rock(K, p[0] + side[0] * i * 0.2, p[1] + side[1] * i * 0.2, p[2] - 0.04, 0.14, 0.13, 0.17, SLOT.STONE1, id + i + 3, false);
    dome(K, p[0], p[1], p[2] - 0.02, 0.15, 0.15, 0.15, SLOT.DARK, 1, 3, 9);
    rock(K, p[0] - dd[0] * 0.04, p[1] - dd[1] * 0.04, p[2] + 0.11, 0.34, 0.28, 0.11, SLOT.STONE, id + 7);
    for (let i = 1; i <= 3; i++) patch(K, p[0] + dd[0] * (0.16 + 0.13 * i), p[1] + dd[1] * (0.16 + 0.13 * i), fz, 0.12 - 0.012 * i, SLOT.TIMBER, 1.25 - 0.1 * i, id + i);
    for (let i = 0; i < 3; i++) strew(K, p[0] + side[0] * 0.34 + 0.06 * i, p[1] + side[1] * 0.34, fz, 0.06, 4, 0.04, SLOT.TRIM, 1.75, id + i);
    for (let i = 0; i < 4; i++) reedClump(K, p[0] - side[0] * (0.34 + 0.07 * i) + dd[0] * 0.1 * (i % 2), p[1] - side[1] * (0.34 + 0.07 * i) + dd[1] * 0.1 * (i % 2), p[2] - 0.01, id + 20 + i, 1.1);
  } else if (home === 8) { // molehills: a line of fresh dark earth heaps
    ([[0.14, 0.16, 0.13], [0.62, 0.14, 0.11], [0.16, 0.68, 0.1], [0.66, 0.66, 0.12], [0.42, 0.42, 0.08]] as const).forEach(([s, t, rr], i) => {
      const q = at(s + 0.1 * (r(1 + i) - 0.5), t + 0.1 * (r(7 + i) - 0.5));
      patch(K, q[0], q[1], fz, rr * 1.35, SLOT.TIMBER, 1.2, id + i);
      dome(K, q[0], q[1], q[2] - 0.015, rr, rr * 0.92, rr * 0.78, SLOT.TIMBER, 1.15, K.mid ? 3 : 4, K.mid ? 9 : 12, 0.3, id + i);
      for (let j = 0; j < (thin ? 0 : 7); j++) { const a = r(40 + i * 9 + j) * 6.2832, d = rr * (0.7 + 0.8 * r(90 + i * 9 + j)), x = q[0] + Math.cos(a) * d, y = q[1] + Math.sin(a) * d, cr = rr * (0.1 + 0.12 * r(140 + i * 9 + j)); dome(K, x, y, fz(x, y) - 0.005, cr, cr, cr * 0.8, SLOT.TIMBER, 1.1 + 0.3 * (j % 2), 2, 6, 0.2, id + j); }
    });
  } else if (home === 9) { // boar: a churned muddy wallow and a great nest of branches and dry grass
    const w = at(0.22, 0.45), nst = at(0.7, 0.66);
    patch(K, w[0], w[1], fz, 0.38, SLOT.TIMBER, 1.0, id + 3);
    dome(K, w[0], w[1], w[2] + 0.012, 0.22, 0.17, 0.012, SLOT.TIMBER, 0.55, 2, 12, 0.1, id + 1);
    for (let i = 0; i < (thin ? 5 : 14); i++) { const a = r(20 + i) * 6.2832, x = w[0] + Math.cos(a) * 0.29, y = w[1] + Math.sin(a) * 0.24, cr = 0.025 + 0.025 * r(40 + i); dome(K, x, y, fz(x, y), cr, cr, cr * 0.8, SLOT.TIMBER, 0.9 + 0.3 * (i % 2), 2, 6, 0.3, id + i); }
    dome(K, nst[0], nst[1], nst[2] - 0.03, 0.3, 0.27, 0.16, SLOT.PLANK, 1.4, 3, 12, 0.3, id + 2);
    strew(K, nst[0], nst[1], (x, y) => fz(x, y) + 0.12 * Math.max(0, 1 - Math.hypot(x - nst[0], y - nst[1]) / 0.3), 0.36, 34, 0.07, SLOT.PLANK, 1.85, id);
    for (let i = 0; i < 14; i++) { const a = r(60 + i) * 6.2832, l = 0.3 + 0.12 * r(80 + i), cx = nst[0] + Math.cos(a) * 0.2, cy = nst[1] + Math.sin(a) * 0.17, z0 = nst[2] + 0.06 + 0.08 * r(90 + i), t = a + 1.2 + r(70 + i) * 2; T(K, [cx - Math.cos(t) * l / 2, cy - Math.sin(t) * l / 2, z0], [cx + Math.cos(t) * l / 2, cy + Math.sin(t) * l / 2, z0 + 0.05 * r(105 + i)], 0.018, 0.012, SLOT.TIMBER, 4, 0.8 + 0.3 * r(110 + i)); }
  } else if (home === 10) { // hedgehog: a heap of russet leaves tucked against a fallen log
    const p = at(0.45, 0.45), a = r(1) * 3.1416, ux = Math.cos(a), uy = Math.sin(a);
    const heap = (x: number, y: number) => Math.max(fz(x, y), p[2] - 0.04 + 0.19 * Math.sqrt(Math.max(0, 1 - ((x - p[0]) / 0.32) ** 2 - ((y - p[1]) / 0.29) ** 2))); // (the dome below: leaves lie on it, not in the air over its rim or a slope)
    dome(K, p[0], p[1], p[2] - 0.02, 0.32, 0.29, 0.2, SLOT.PLANK, 1.0, 4, 12, 0.3, id);
    strew(K, p[0], p[1], heap, 0.36, 60, 0.055, SLOT.PLANK, 1.7, id); strew(K, p[0], p[1], heap, 0.36, 30, 0.05, SLOT.TIMBER, 1.5, id + 3);
    strew(K, p[0], p[1], fz, 0.55, 20, 0.04, SLOT.PLANK, 1.5, id + 5);
    dome(K, p[0] - uy * 0.27, p[1] + ux * 0.27, p[2] - 0.01, 0.08, 0.08, 0.09, SLOT.DARK, 1, 2, 8);
    roundLog(K, [p[0] - ux * 0.45 + uy * 0.27, p[1] - uy * 0.45 - ux * 0.27, p[2] + 0.08], [p[0] + ux * 0.42 + uy * 0.27, p[1] + uy * 0.42 - ux * 0.27, p[2] + 0.085], 0.095, id + 5);
  } else if (home === 11) { // deer bed: a wide oval of pressed straw-pale grass in a ring of tall ferns
    const p = at(0.45, 0.45);
    patch(K, p[0], p[1], fz, 0.4, SLOT.PLANK, 1.9, id);
    strew(K, p[0], p[1], fz, 0.38, 50, 0.07, SLOT.PLANK, 2.2, id);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 5.2 + r(i) * 0.3 + r(30) * 6; const x = p[0] + Math.cos(a) * 0.5, y = p[1] + Math.sin(a) * 0.42, z = fz(x, y);
      for (let j = 0; j < (thin ? 4 : 8); j++) { const b = j * (thin ? 1.571 : 0.785) + i, L = 0.16 + 0.07 * r(i * 9 + j), c = Math.cos(b), s = Math.sin(b), mx = x + c * L * 0.55, my = y + s * L * 0.55; K.tri([x, y, z + 0.02], [mx + s * 0.035, my - c * 0.035, z + 0.13], [x + c * L, y + s * L, z + 0.08], SLOT.LEAF, [c * 0.3, s * 0.3, 1], 0.7, 1.05, 1.3); K.tri([x, y, z + 0.02], [x + c * L, y + s * L, z + 0.08], [mx - s * 0.035, my + c * 0.035, z + 0.13], SLOT.LEAF, [c * 0.3, s * 0.3, 1], 0.7, 1.3, 1.05); }
    }
  } else if (home === 12) { // berry thicket: a bank of bushes close together, thick with berries
    const spots = [[0.45, 0.45, 0.27], [0.18, 0.62, 0.2], [0.72, 0.3, 0.21], [0.25, 0.22, 0.17], [0.7, 0.72, 0.18]] as const;
    spots.forEach(([s0, t0, R0], i) => {
      const q = at(s0 + 0.08 * (r(2 + i) - 0.5), t0 + 0.08 * (r(6 + i) - 0.5)), R = R0 * (1.05 + 0.3 * r(10 + i)), RZ = R * 0.9, z0 = q[2] - 0.02;
      puffs(K, q[0], q[1], z0, R, id + i * 70, K.mid ? 3 : 5, 0.85);
      for (let j = 0; j < (thin ? 3 : K.mid ? 6 : 12); j++) { const a = r(30 + i * 9 + j) * 6.2832, rr = R * (0.2 + 0.75 * r(50 + i * 9 + j)), zz = z0 + RZ * Math.sqrt(Math.max(0, 1 - (rr / R) ** 2)) * 0.95; for (let g = 0; g < (K.mid || thin ? 1 : 3); g++) dome(K, q[0] + Math.cos(a) * rr + g * 0.028, q[1] + Math.sin(a) * rr + (g % 2) * 0.026, zz + 0.012 - g * 0.006, thin ? 0.035 : 0.022, thin ? 0.035 : 0.022, 0.028, SLOT.AWNINGB + k, 1.1 + 0.2 * (j % 2), 2, 6); }
    });
  } else if (home === 13) { // nut stump table: a broad sawn stump heaped with acorns and hazelnuts, small stumps round it and a young oak behind
    const p = at(0.45, 0.45);
    apron(K, p[0], p[1], fz, 0.46, id + 2);
    stumpTable(K, p[0], p[1], p[2], 0.23, 0.2, id);
    for (let i = 0; i < (thin ? 7 : 22); i++) { const a = i * 2.39996, rr = 0.15 * Math.sqrt((i + 0.5) / 22); dome(K, p[0] + Math.cos(a) * rr, p[1] + Math.sin(a) * rr, p[2] + 0.2 + 0.05 * (1 - rr / 0.15), 0.028, 0.028, 0.038, i % 3 === 0 ? SLOT.PLANK : SLOT.AWNINGB + k, 0.9 + 0.3 * r(i), 2, 7); }
    for (let i = 0; i < 3; i++) { const a = r(40) * 6.28 + i * 2.2; stumpTable(K, p[0] + Math.cos(a) * 0.42, p[1] + Math.sin(a) * 0.38, p[2], 0.08, 0.08, id + 5 + i); }
    for (let i = 0; i < (thin ? 0 : 8); i++) { const a = r(60 + i) * 6.2832, rr = 0.28 + 0.2 * r(70 + i); dome(K, p[0] + Math.cos(a) * rr, p[1] + Math.sin(a) * rr, p[2] + 0.005, 0.024, 0.024, 0.032, SLOT.AWNINGB + k, 1, 2, 6); }
  } else if (home === 14) { // fishing rock: a flat ledge leaning into the pond, reeds behind it (the water itself is `pond`)
    const p = at(0.3, 0.55);
    rock(K, p[0], p[1], p[2] - 0.04, 0.24, 0.18, 0.13, SLOT.STONE, id);
    rock(K, p[0] + 0.2, p[1] + 0.1, p[2] - 0.03, 0.12, 0.1, 0.08, SLOT.STONE1, id + 1, false);
  } else if (home === 15) { // beehive oak: one great old tree, a comb hanging from its bough and a hollow full of bees
    const p = at(0.45, 0.45), z1 = p[2] + 1.15, dd = downAt(p, 0.2);
    gnarl(K, p[0], p[1], p[2] - 0.05, z1, 0.2, 0.12, 9, id, 0.04, SLOT.TIMBER);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.2832 + r(i); T(K, [p[0] + Math.cos(a) * 0.1, p[1] + Math.sin(a) * 0.1, p[2] + 0.11], [p[0] + Math.cos(a) * 0.34, p[1] + Math.sin(a) * 0.34, p[2] - 0.01], 0.065, 0.02, SLOT.TIMBER, 6, 0.85); }
    for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.2832 + r(20), e = 0.4; T(K, [p[0], p[1], z1 - 0.25], [p[0] + Math.cos(a) * e * 0.8, p[1] + Math.sin(a) * e * 0.8, z1 + 0.08], 0.07, 0.035, SLOT.TIMBER, 6); puffs(K, p[0] + Math.cos(a) * e, p[1] + Math.sin(a) * e, z1 + 0.1 + 0.05 * (i % 2), 0.33, id + 300 + i * 80, 3, 0.72); }
    puffs(K, p[0], p[1], z1 + 0.34, 0.42, id + 700, 4, 0.8);
    const hx = p[0] + dd[0] * 0.46, hy = p[1] + dd[1] * 0.46, hz = z1 - 0.3;
    T(K, [p[0], p[1], hz + 0.06], [hx + dd[0] * 0.06, hy + dd[1] * 0.06, hz + 0.18], 0.045, 0.025, SLOT.TIMBER, 6);
    for (let i = 0; i < 5; i++) { const w = [0.07, 0.115, 0.125, 0.1, 0.055][i]!; ball(K, hx, hy, hz + 0.09 - 0.062 * i, w, w, 0.045, SLOT.PLANK, i % 2 ? 1.25 : 1.6, 2, 12, 0.04, id + 5 + i); }
    dome(K, hx + dd[0] * 0.115, hy + dd[1] * 0.115, hz - 0.08, 0.025, 0.025, 0.035, SLOT.DARK, 1, 2, 7);
    for (let i = 0; i < (thin ? 0 : 9); i++) { const a = r(70 + i) * 6.2832, l = i % 5, w = [0.07, 0.115, 0.125, 0.1, 0.055][l]!; ball(K, hx + Math.cos(a) * w, hy + Math.sin(a) * w, hz + 0.09 - 0.062 * l, 0.016, 0.014, 0.012, i % 2 ? SLOT.DARK : SLOT.AWNINGB + k, 1.3, 2, 5); } // (bees crawling on the comb: hung in the air round it they read as floating berries, #253)
    for (let i = 0; i < 4; i++) { const q = at(0.15 + 0.7 * r(90 + i), 0.15 + 0.7 * r(95 + i)); flowers(K, q[0], q[1], q[2], 0.09, k, id + i); }
  } else if (home === 16) { // clover patch with a mushroom ring: a thick cushion of three-leaved clover, white heads, a ring of toadstools
    const p = at(0.45, 0.45);
    for (let i = 0; i < (thin ? 10 : K.mid ? 26 : 55); i++) {
      const a = i * 2.39996 + r(1), rr = 0.34 * Math.sqrt((i + 0.5) / (thin ? 10 : K.mid ? 26 : 55)), x = p[0] + Math.cos(a) * rr, y = p[1] + Math.sin(a) * rr, z = fz(x, y), L = (thin ? 0.07 : 0.042) * (0.8 + 0.5 * r(100 + i));
      for (let j = 0; j < 3; j++) { const b = j * 2.094 + i; K.tri([x, y, z + 0.022], [x + Math.cos(b - 0.62) * L, y + Math.sin(b - 0.62) * L, z + 0.035], [x + Math.cos(b) * L * 1.05, y + Math.sin(b) * L * 1.05, z + 0.03], SLOT.LEAF, [0, 0, 1], 1.0, 1.35, 1.2); K.tri([x, y, z + 0.022], [x + Math.cos(b) * L * 1.05, y + Math.sin(b) * L * 1.05, z + 0.03], [x + Math.cos(b + 0.62) * L, y + Math.sin(b + 0.62) * L, z + 0.035], SLOT.LEAF, [0, 0, 1], 1.0, 1.2, 1.35); }
      if (i % 7 === 3) dome(K, x, y, z + 0.05, 0.022, 0.022, 0.026, SLOT.TRIM, 1.75, 2, 6);
    }
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.2832 + 0.25 * r(i), rr = 0.42 + 0.05 * r(10 + i), x = p[0] + Math.cos(a) * rr, y = p[1] + Math.sin(a) * rr * 0.85, z = fz(x, y), cap = 0.055 + 0.04 * r(20 + i), hh = 0.06 + 0.06 * r(30 + i);
      T(K, [x, y, z - 0.01], [x, y, z + hh], 0.022, 0.018, SLOT.TRIM, K.mid ? 4 : 6, 1.5);
      dome(K, x, y, z + hh - 0.01, cap, cap, cap * 0.62, SLOT.AWNINGB + k, 1.0, K.mid ? 2 : 3, K.mid ? 8 : 10, 0, id + i);
    }
  } else if (home === 17) { // salt lick: pale salt boulders in a trampled hollow the deer have worn bare, hoof marks round it
    const p = at(0.45, 0.45);
    apron(K, p[0], p[1], fz, 0.55, id + 4);
    ([[0, 0, 0.15, 0.17], [0.19, 0.08, 0.1, 0.11], [-0.14, 0.13, 0.09, 0.08], [-0.05, -0.18, 0.07, 0.06]] as const).forEach(([dx, dy, rr, hh], i) => dome(K, p[0] + dx, p[1] + dy, p[2] - 0.02, rr, rr * 0.85, hh, SLOT.STONE1, 1.5 + 0.12 * (i % 2), K.mid ? 3 : 4, K.mid ? 8 : 12, 0.22, id + i));
    for (let i = 0; i < (thin ? 0 : 14); i++) { const a = r(20 + i) * 6.2832, rr = 0.3 + 0.2 * r(40 + i), x = p[0] + Math.cos(a) * rr, y = p[1] + Math.sin(a) * rr; dome(K, x, y, fz(x, y) + 0.012, 0.022, 0.028, 0.006, SLOT.DARK, 2.2, 2, 6); }
    rock(K, p[0] + 0.4, p[1] - 0.22, p[2] - 0.04, 0.14, 0.11, 0.09, SLOT.STONE2, id + 9);
  }
}
