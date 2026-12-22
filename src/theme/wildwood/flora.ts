// Wildwood flora (R14): hand-made looking procedural trees and undergrowth in the shared Builder (smooth normals, rounded forms, no sharp edges).
// Foliage is built from lumpy lobes (`lump`): a displaced ellipsoid shaded dark underneath, bright on top, darker where it nears the trunk (soft AO in the vertex colours), so a canopy reads as layered clusters and not as balls.
// The trees are the shared oak, spruce and birch (theme/foliage.ts). Undergrowth: ferns, grass tufts, flowers, bushes (plain, berry, blossom),
// mushrooms, mossy rocks, logs and stumps. Every builder takes a level of detail (0 detail, 1 mid, 2 far) so the far tier is the same shape reduced.
import { Builder, V, RGB, col, mulc, mixc, rnd, circleSec, sweep, blob, smooth, clamp } from '../geo';
import type { TreeKind } from '../types';
import { birch, broadleaf, conifer, tones } from '../foliage';

// ---------------------------------------------------------------------------------------------- palette
export const C = {
  oakD: col(0x2c6234), oakM: col(0x4a8c3a), oakL: col(0x86be4c), oakT: col(0xb2d75a),
  spD: col(0x1c5238), spM: col(0x2c7648), spL: col(0x4a9658), spT: col(0x78b46c),
  biD: col(0x5a9c3e), biM: col(0x86c04e), biL: col(0xb4dc62),
  bark: col(0x5c4632), barkD: col(0x3e2e20), barkL: col(0x7a5e42), birchBark: col(0x8e8676), birchD: col(0x2e2a26),
  moss: col(0x5f8a42), mossL: col(0x86ac52), rock: col(0x9a9488), rockL: col(0xb4aea0), rockD: col(0x6e695f),
  fernD: col(0x3a6a34), fernL: col(0x6ea848), grass: col(0x5a9440), grassL: col(0x8cc454),
  bushD: col(0x2e6a38), bushM: col(0x48863c), bushL: col(0x7cb44c),
  berry: col(0xc03a52), berryB: col(0x4a5a9c), berryD: col(0x8a2438),
  wood: col(0xd2b488), woodD: col(0x9a7a50), cream: col(0xe8e0cc), capRed: col(0xc4443a), capTan: col(0xb88a58), capBrown: col(0x8a5e3c),
};
const FLOWERS = [col(0xf4eaf0), col(0xf2c44e), col(0xe68aa8), col(0x9c88dc), col(0xf08a52)];

/** Run `fn` with the builder's frame moved to (x, z) and scaled by s. */
export function placed(b: Builder, x: number, z: number, s: number, fn: () => void): void {
  const xf = b.xf;
  b.xf = (p) => xf([p[0] * s + x, p[1] * s, p[2] * s + z]);
  try { fn(); } finally { b.xf = xf; }
}

// ---------------------------------------------------------------------------------------------- lobes
interface LumpOpts { seed: number; amp?: number; rows?: number; cols?: number; hi?: RGB; lo?: RGB; ao?: number; tone?: number; moss?: number; rot?: number; /** Number of small pointed leaves standing out of the surface: they break the round outline. */ leaves?: number; /** Crown centre: normals lean away from it, so a canopy shades as one soft mass and not as separate balls. */ soft?: V }
/** A lumpy lobe: ellipsoid centred at c with radii r, surface displaced by `amp`, colour from `lo` (underside) to the base `col` to `hi` (top), darker near the trunk axis below `ao`. */
export function lump(b: Builder, c: V, r: V, base: RGB, o: LumpOpts): void {
  const R = o.rows ?? 6, Cn = o.cols ?? 12, amp = o.amp ?? 0.1, hi = o.hi ?? mixc(base, [1, 1, 0.55], 0.28), lo = o.lo ?? mixc(mulc(base, 0.66), [0.02, 0.08, 0.16], 0.16), rot = o.rot ?? 0;
  const P: V[][] = [];
  for (let i = 0; i <= R; i++) {
    const th = (i / R) * Math.PI, row: V[] = [];
    for (let j = 0; j < Cn; j++) {
      const ph = (j / Cn) * Math.PI * 2 + rot, env = Math.sin(th), k = 1 + amp * env * ((rnd(o.seed, i, j) - 0.5) * 1.3 + 0.55 * Math.sin(3 * ph + o.seed * 1.7) * Math.cos(2 * th + o.seed) + (R >= 5 ? 0.55 * Math.sin(6 * ph + o.seed) * Math.sin(5 * th + o.seed * 2.3) : 0));
      row.push([c[0] + r[0] * Math.sin(th) * Math.cos(ph) * k, c[1] + r[1] * Math.cos(th) * (1 + (k - 1) * 0.5), c[2] + r[2] * Math.sin(th) * Math.sin(ph) * k]);
    }
    P.push(row);
  }
  const from = b.pos.length / 3;
  b.add(P, (i, j, p) => {
    const ny = clamp((p[1] - c[1]) / r[1], -1, 1), t = smooth(-0.85, 0.9, ny);
    let k = t < 0.5 ? mixc(lo, base, t * 2) : mixc(base, hi, (t - 0.5) * 2);
    if (o.ao && p[1] < c[1] + r[1] * 0.2) k = mulc(k, 1 - o.ao * (1 - smooth(0, 0.34, Math.hypot(p[0], p[2]))));
    if (o.moss) { const m = smooth(0.3, 0.7, ny + (rnd(o.seed + 5, i, j) - 0.5) * 0.7) * o.moss; k = mixc(k, mulc(C.moss, 0.85 + 0.3 * ny), m); }
    return mulc(k, (o.tone ?? 1) * (0.98 + 0.04 * rnd(o.seed + 9, i, j)));
  }, { wrapJ: true, inside: c, group: 'leaf' }); // (welded: no pinched shading at the poles)
  for (let k = 0; k < (o.leaves ?? 0); k++) {
    // a pointed leaf fixed near the surface, sticking out and drooping a little
    const y = 1 - 2 * ((k + 0.5) / o.leaves!), h = Math.sqrt(1 - y * y), ph = k * 2.39996 + o.seed, n: V = [h * Math.cos(ph), y, h * Math.sin(ph)];
    const at: V = [c[0] + r[0] * n[0] * 0.93, c[1] + r[1] * n[1] * 0.93, c[2] + r[2] * n[2] * 0.93], L = 0.052 + 0.034 * rnd(o.seed + 3, k), a = rnd(o.seed + 4, k) * 6.28;
    const u: V = [-Math.sin(ph) * Math.cos(a) - y * Math.cos(ph) * Math.sin(a), h * Math.sin(a), Math.cos(ph) * Math.cos(a) - y * Math.sin(ph) * Math.sin(a)];
    const v: V = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
    const p = (du: number, dv: number, dn: number): V => [at[0] + u[0] * du + v[0] * dv + n[0] * dn, at[1] + u[1] * du + v[1] * dv + n[1] * dn - dn * 0.3, at[2] + u[2] * du + v[2] * dv + n[2] * dn];
    const t = smooth(-0.85, 0.9, y), k0 = mulc(t < 0.5 ? mixc(lo, base, t * 2) : mixc(base, hi, (t - 0.5) * 2), (o.tone ?? 1) * (0.9 + 0.25 * rnd(o.seed + 6, k)));
    b.add([[p(-L * 0.15, 0, 0), p(-L * 0.15, 0, 0)], [p(L * 0.3, -L * 0.45, L * 0.55), p(L * 0.3, L * 0.45, L * 0.55)], [p(L, 0, L * 0.8), p(L, 0, L * 0.8)]], () => k0, { out: n, group: 'leaf' });
  }
  if (!o.soft) return;
  const q = b.xf(o.soft);
  for (let v = from * 3; v < b.pos.length; v += 3) {
    const l = Math.hypot(b.nor[v]!, b.nor[v + 1]!, b.nor[v + 2]!) || 1, dx = b.pos[v]! - q[0], dy = b.pos[v + 1]! - q[1], dz = b.pos[v + 2]! - q[2], m = Math.hypot(dx, dy, dz) || 1;
    b.nor[v] = b.nor[v]! / l * 0.45 + dx / m * 0.55; b.nor[v + 1] = b.nor[v + 1]! / l * 0.45 + dy / m * 0.55; b.nor[v + 2] = b.nor[v + 2]! / l * 0.45 + dz / m * 0.55;
  }
}

// ---------------------------------------------------------------------------------------------- trees
// The trees are the shared leafy ones (theme/foliage.ts) in an old forest's deep greens: broad thick-boled oaks, tall spruces and birches.
const OAKS = [tones(0x1d3a2a, 0x3f6a30, 0x84a046), tones(0x233626, 0x4e6a2e, 0x97a048), tones(0x17342c, 0x335c34, 0x6c9050)];
const SPRUCES = [tones(0x10302a, 0x245038, 0x528050), tones(0x0f2a30, 0x1f4640, 0x436e5a), tones(0x18321e, 0x33532e, 0x67803c)];
const BIRCHES = [tones(0x3e5e2e, 0x739440, 0xb4c660), tones(0x4c5a2a, 0x8a903a, 0xc8bc58), tones(0x34583a, 0x5f8a48, 0x9cbc68)];

export const TREE_VARIANTS = 3;
/** A tree of the given kind at (x, z), scale s: round = oak, conifer = spruce, blossom = birch (the seed varies the lobes; the engine yaws and scales each instance). */
export function tree(b: Builder, kind: TreeKind, x: number, z: number, s: number, lod: number, seed = 1): void {
  const v = (seed - 1) % TREE_VARIANTS;
  placed(b, x, z, s * 1.15, () => { // (old forest: a little bigger than its placement spot; the spots themselves stay as released codes expect them)
    if (kind === 'conifer') conifer(b, { seed: 8 + v, lod, tones: SPRUCES[v]!, bark: C.bark, h: [1.85, 2.05, 1.6][v]!, r: [0.54, 0.46, 0.6][v]!, tiers: [6, 7, 5][v]! });
    else if (kind === 'round') broadleaf(b, { variant: [2, 0, 1][v]!, lod, tones: OAKS[v]!, bark: C.bark, thick: 2, wide: 1.15 });
    else birch(b, { variant: v, lod, tones: BIRCHES[v]! });
  });
}
/** Fireflies drift round the crown (night glow shell). */
export function treeGlow(b: Builder, kind: TreeKind, lod: number): boolean {
  if (lod === 2) return false;
  const n = kind === 'conifer' ? 8 : 12, R = kind === 'conifer' ? 0.36 : 0.5;
  for (let k = 0; k < n; k++) { const a = rnd(k, 1) * 6.28, r = R * (0.5 + 0.6 * rnd(k, 2)); blob(b, [Math.cos(a) * r, 0.2 + 0.9 * rnd(k, 3), Math.sin(a) * r], [0.03, 0.03, 0.03], () => (k % 2 ? col(0xe8f27a) : col(0xfaffc0)), { rows: 2, cols: 5 }); }
  return true;
}

// ---------------------------------------------------------------------------------------------- undergrowth
/** A flat, pointed leaf along direction angle a from (x, z): arches up then over, widest at a third, tip drooping; `serr` gives the fern's leaflet zigzag. */
function leaf(b: Builder, x: number, z: number, a: number, len: number, wid: number, lift: number, c0: RGB, c1: RGB, serr: boolean, lod: number): void {
  const n = lod ? 3 : 5, ca = Math.cos(a), sa = Math.sin(a), P: V[][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, w = wid * Math.sin(Math.PI * Math.pow(t, 0.7)) * (serr && i % 2 ? 0.62 : 1), d = len * t, h = 0.008 + lift * Math.sin(Math.PI * Math.min(1, t * 0.78)) * (1 - 0.2 * t);
    P.push([-1, 0, 1].map((s): V => [x + ca * d - sa * w * s, h + (s === 0 ? 0.006 : 0), z + sa * d + ca * w * s]));
  }
  b.add(P, (i, j) => mulc(mixc(c0, c1, i / n), j === 1 ? 1.08 : 0.92), { out: [0, 1, 0] });
}
/** A fern: arching fronds from one root. */
export function fern(b: Builder, x: number, z: number, s: number, seed: number, lod: number): void {
  const n = lod >= 2 ? 3 : lod ? 5 : 8;
  for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + rnd(seed, k) * 0.5, L = (0.2 + 0.08 * rnd(seed, k, 1)) * s; leaf(b, x, z, a, L, 0.03 * s, 0.055 * s * (0.7 + 0.5 * rnd(seed, k, 2)), C.fernD, C.fernL, lod < 1, lod); }
}
/** A tuft of grass: blades bending out from a point, dark at the root, bright at the tip. */
export function tuft(b: Builder, x: number, z: number, s: number, seed: number, lod: number): void {
  const n = lod >= 2 ? 3 : lod ? 5 : 8;
  for (let k = 0; k < n; k++) {
    const a = rnd(seed, k) * Math.PI * 2, d = 0.012 * s * rnd(seed, k, 1), h = (0.08 + 0.07 * rnd(seed, k, 2)) * s, bend = (0.03 + 0.04 * rnd(seed, k, 3)) * s, ca = Math.cos(a), sa = Math.sin(a), w = 0.011 * s, P: V[][] = [];
    for (let i = 0; i <= 3; i++) { const t = i / 3, ww = w * (1 - t * t), cx = x + ca * (d + bend * t * t), cz = z + sa * (d + bend * t * t); P.push([[cx - sa * ww, h * t, cz + ca * ww], [cx + sa * ww, h * t, cz - ca * ww]]); }
    b.add(P, (i) => mulc(mixc(C.grass, C.grassL, i / 3), 0.85 + 0.25 * rnd(seed, k, 9)), { out: [ca, 0.3, sa] });
  }
}
/** A flower patch: a few short stems with petal heads. */
export function blossoms(b: Builder, x: number, z: number, s: number, seed: number, lod: number): void {
  const n = lod >= 2 ? 3 : lod ? 4 : 6;
  tuft(b, x, z, s * 0.9, seed + 3, lod ? 2 : 0);
  for (let k = 0; k < n; k++) {
    const a = rnd(seed, k) * 6.28, d = 0.07 * s * Math.sqrt(rnd(seed, k, 1)), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, h = (0.06 + 0.05 * rnd(seed, k, 2)) * s, c = FLOWERS[(seed + k * 3) % FLOWERS.length]!;
    if (lod === 0) sweep(b, [[px, 0, pz], [px + 0.004, h * 0.5, pz], [px, h, pz]], circleSec(0.003 * s, 4), () => C.grass, { up: [0, 0, 1], round: 0.4 });
    if (lod === 0) { for (let p = 0; p < 5; p++) { const pa = (p / 5) * 6.28 + k; blob(b, [px + Math.cos(pa) * 0.014 * s, h, pz + Math.sin(pa) * 0.014 * s], [0.011 * s, 0.006 * s, 0.011 * s], () => c, { rows: 2, cols: 5 }); } blob(b, [px, h + 0.003, pz], [0.008 * s, 0.006 * s, 0.008 * s], () => col(0xf2c44e), { rows: 2, cols: 5 }); }
    else blob(b, [px, h * (lod ? 0.45 : 1), pz], [0.02 * s, 0.012 * s, 0.02 * s], () => c, { rows: 2, cols: lod ? 5 : 4 });
  }
}
/** A clustered rounded bush of lumps; `kind` 0 plain, 1 berries, 2 blossom, with a ring of leaf-tips at the foot. */
export function bush(b: Builder, x: number, z: number, r: number, seed: number, lod: number, kind = 0): void {
  const n = lod >= 2 ? 1 : lod ? 2 : 5, lumps: [number, number, number, number][] = [];
  for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + rnd(seed, k) * 1.2, d = k === 0 ? 0 : r * (0.45 + 0.2 * rnd(seed, k, 1)), rr = r * (k === 0 ? 0.75 : 0.5 + 0.2 * rnd(seed, k, 2)); lumps.push([x + Math.cos(a) * d, rr * 0.55, z + Math.sin(a) * d, rr]); }
  b.leaf = 1;
  lumps.forEach(([lx, ly, lz, rr], k) => lump(b, [lx, ly, lz], [rr, rr * 0.8, rr], [C.bushD, C.bushM, C.bushM][k % 3]!, { seed: seed + k * 3, rows: lod ? 3 : 4, cols: lod ? 6 : 9, amp: 0.13, ao: 0.2, hi: C.bushL, tone: 0.95 + 0.1 * (k % 2) }));
  b.leaf = 0;
  if (kind && lod < 2) for (let k = 0; k < (lod ? 4 : 12); k++) {
    const L = lumps[k % lumps.length]!, a = rnd(seed, k + 40) * 6.28, el = 0.25 + 0.9 * rnd(seed, k + 50), nx = Math.cos(a) * Math.cos(el), ny = Math.sin(el), nz = Math.sin(a) * Math.cos(el), rr = L[3];
    const c = kind === 1 ? ([C.berry, C.berry, C.berryB][seed % 3]!) : FLOWERS[(seed + k) % 3 === 0 ? 0 : (seed + k) % 2 ? 2 : 4]!, e = kind === 1 ? 0.016 : 0.017;
    blob(b, [L[0] + nx * rr * 0.98, L[1] + ny * rr * 0.8, L[2] + nz * rr * 0.98], [e * r * 4, e * r * 4, e * r * 4], () => c, { rows: 2, cols: lod ? 4 : 5 });
  }
}
/** A toadstool group: tapered cream stems under domed caps (underside pale), a few with white spots. */
export function mushrooms(b: Builder, x: number, z: number, n: number, seed: number, lod = 0): void {
  for (let k = 0; k < n; k++) {
    const px = x + (rnd(seed, k) - 0.5) * 0.24, pz = z + (rnd(seed, k, 1) - 0.5) * 0.24, r = 0.017 + 0.014 * rnd(seed, k, 2), h = r * (1.3 + 0.8 * rnd(seed, k, 3)), cap = [C.capRed, C.capTan, C.capBrown][(seed + k) % 3]!;
    if (lod === 0) sweep(b, [[px, -0.005, pz], [px + 0.002, h * 0.5, pz], [px, h, pz]], circleSec(r * 0.32, lod ? 4 : 6), () => C.cream, { up: [0, 0, 1], round: 0.5, scale: (t) => 1.25 - 0.45 * t });
    blob(b, [px, lod ? r * 0.5 : h + r * 0.1, pz], [r, r * 0.62, r], (i) => (i > 2 ? mulc(C.cream, 0.9) : mulc(cap, 0.9 + 0.12 * (1 - i / 2))), { rows: lod ? 3 : 4, cols: lod ? 6 : 8 });
    if (!lod && cap === C.capRed) for (let q = 0; q < 3; q++) { const a = q * 2.1 + k; blob(b, [px + Math.cos(a) * r * 0.5, h + r * 0.62 - r * 0.12, pz + Math.sin(a) * r * 0.5], [r * 0.16, r * 0.07, r * 0.16], () => col(0xf4eee0), { rows: 2, cols: 5 }); }
  }
}
/** A boulder of lumpy stones: grey, lighter on top, moss creeping up from the top, with a few pebbles at the foot. */
export function boulder(b: Builder, x: number, z: number, r: number, lod: number, seed = 1): void {
  const rows = lod ? 3 : 4, cols = lod ? 7 : 10;
  lump(b, [x, r * 0.42, z], [r * 1.15, r * 0.8, r * 0.95], C.rock, { seed, rows, cols, amp: 0.16, hi: C.rockL, lo: C.rockD, moss: lod < 2 ? 0.85 : 0.4, rot: seed });
  if (lod < 2) lump(b, [x + r * 0.7, r * 0.22, z + r * 0.35], [r * 0.5, r * 0.4, r * 0.45], C.rock, { seed: seed + 4, rows: 3, cols: 7, amp: 0.15, hi: C.rockL, lo: C.rockD, moss: 0.6 });
  if (!lod) { lump(b, [x - r * 0.75, r * 0.12, z + r * 0.5], [r * 0.3, r * 0.22, r * 0.28], C.rockL, { seed: seed + 6, rows: 3, cols: 6, amp: 0.12, lo: C.rockD }); tuft(b, x - r * 0.3, z - r * 0.8, r * 4, seed, 1); }
}
/** A fallen mossy log along x: a fat round trunk with bark ridges, moss along its back, pale cut ends with rings, a branch stub and bracket fungi. */
export function log(b: Builder, x: number, z: number, len: number, lod: number, seed = 1): void {
  const r = 0.052, n = lod ? 8 : 16, sec = circleSec(r, n).map(([u, v], m): [number, number] => (lod || m % 2 === 0 ? [u * 1.05, v * 1.05] : [u * 0.9, v * 0.9]));
  sweep(b, [[x - len / 2, r * 0.82, z], [x, r * 0.9, z + 0.004], [x + len / 2, r * 0.82, z]], sec, (t, m) => mulc(mixc(C.bark, C.moss, smooth(0.35, 0.8, (0.55 + 0.45 * Math.sin(t * 11 + seed + m * 1.3)) * (m < n / 2 ? 1.15 : 0.25))), lod || m % 2 === 0 ? 1.18 : 0.72), { up: [0, 1, 0], round: 0.35, scale: (t) => 1.08 - 0.12 * t });
  for (const sg of [-1, 1]) for (const [k, c, d] of [[1, C.barkD, 0], [0.82, C.wood, 0.002], [0.56, C.woodD, 0.004], [0.3, C.wood, 0.006]] as const) { const rr = r * k * (sg < 0 ? 1.08 : 0.96); blob(b, [x + sg * (len / 2 + d), r * 0.82, z], [0.004, rr, rr], () => c, { rows: 2, cols: lod ? 8 : 14 }); }
  if (lod < 2) sweep(b, [[x - len * 0.1, r * 1.5, z + 0.01], [x - len * 0.14, r * 2.5, z + 0.04]], circleSec(0.015, 6), () => C.bark, { up: [1, 0, 0], round: 0.6 });
  if (!lod) { for (let k = 0; k < 2; k++) blob(b, [x - len * (0.2 - 0.3 * k), r * 1.4, z - r * 0.95], [0.026, 0.008, 0.02], (i) => (i < 2 ? C.capTan : C.cream), { rows: 2, cols: 6 }); tuft(b, x + len * 0.28, z + r * 1.2, 0.8, seed, 1); }
}
/** A stump: flared roots, pale cut top with rings, moss on one side. */
export function stump(b: Builder, x: number, z: number, lod: number, seed = 1): void {
  const n = lod ? 6 : 9;
  sweep(b, [[x, -0.01, z], [x, 0.04, z], [x, 0.085, z]], circleSec(0.04, n), (t, m) => mulc(mixc(C.bark, C.moss, smooth(0.45, 0.9, (m % n) / n) * 0.5 * (1 - t)), 0.82 + 0.25 * t), { up: [1, 0, 0], round: 0.4, scale: (t) => 1.45 - 0.5 * Math.pow(t, 0.6) });
  blob(b, [x, 0.085, z], [0.036, 0.007, 0.036], (i) => (i < 2 ? C.wood : mulc(C.woodD, 0.9)), { rows: 3, cols: 9 });
  if (!lod) { blob(b, [x, 0.09, z], [0.016, 0.005, 0.016], () => C.woodD, { rows: 2, cols: 8 }); mushrooms(b, x + 0.05, z + 0.02, 2, seed, 1); }
}

/** A forest-floor cluster: ferns, a grass tuft, mushrooms or flowers, by seed. */
export function floorBit(b: Builder, x: number, z: number, seed: number, lod: number): void {
  const k = seed % 5;
  if (k === 0) { fern(b, x, z, 1.1, seed, lod); if (!lod) tuft(b, x + 0.12, z + 0.05, 1, seed + 2, lod); }
  else if (k === 1) { blossoms(b, x, z, 1.2, seed, lod); if (lod < 2) fern(b, x - 0.12, z, 0.7, seed + 1, lod + 1); }
  else if (k === 2) { tuft(b, x, z, 1.3, seed, lod); tuft(b, x + 0.1, z + 0.06, 1, seed + 1, lod); if (!lod) mushrooms(b, x - 0.1, z + 0.08, 3, seed, lod); }
  else if (k === 3) { bush(b, x, z, 0.13, seed, lod, seed % 2 ? 1 : 2); if (lod < 2) fern(b, x + 0.16, z + 0.1, 0.8, seed, lod + 1); }
  else { fern(b, x, z, 1.0, seed, lod); if (lod < 2) mushrooms(b, x + 0.1, z - 0.08, 3, seed, lod); }
}
