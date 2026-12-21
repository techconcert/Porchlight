// Wildwood flora (R14): hand-made looking procedural trees and undergrowth in the shared Builder (smooth normals, rounded forms, no sharp edges).
// Foliage is built from lumpy lobes (`lump`): a displaced ellipsoid shaded dark underneath, bright on top, darker where it nears the trunk (soft AO in the vertex colours), so a canopy reads as layered clusters and not as balls.
// Species: oak (layered broadleaf, flared trunk and root fingers, visible forks), spruce (drooping scalloped boughs in tiers), birch (slim pale trunk with nicks and an airy crown). Undergrowth: ferns, grass tufts, flowers, bushes (plain, berry, blossom),
// mushrooms, mossy rocks, logs and stumps. Every builder takes a level of detail (0 detail, 1 mid, 2 far) so the far tier is the same shape reduced.
import { Builder, V, RGB, col, mulc, mixc, rnd, circleSec, sweep, blob, smooth, clamp } from '../geo';
import type { TreeKind } from '../types';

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

/** A tapering limb from A to B bent through a control point (a fork), radius r0 to r1. */
function limb(b: Builder, A: V, M: V, B: V, r0: number, r1: number, color: RGB, lod: number): void {
  sweep(b, [A, M, B], circleSec(r0, lod ? 5 : 7), (t, m) => mulc(color, (0.85 + 0.15 * ((m % 3) / 2)) * (0.9 + 0.15 * t)), { up: [0, 1, 0], round: 0.7, scale: (t) => 1 - (1 - r1 / r0) * t });
}
/** A trunk with root flare, a soft S-curve and bark ridges; root fingers dive into the ground. */
function trunk(b: Builder, h: number, r: number, bark: RGB, lod: number, seed: number, roots = 3): void {
  const path: V[] = [[0, -0.04, 0], [0.012, h * 0.3, 0.008], [-0.01, h * 0.65, -0.006], [0.008, h, 0.004]];
  const sec = lod ? circleSec(r, 6) : circleSec(r, 14).map(([u, v], m): [number, number] => (m % 2 ? [u * 0.84, v * 0.84] : [u * 1.08, v * 1.08]));
  sweep(b, path, sec, (t, m) => mulc(mixc(C.moss, bark, smooth(0.02, 0.3, t + 0.08 * (m % 3))), (0.85 + 0.3 * t) * (lod || m % 2 === 0 ? 1.1 : 0.8)), { up: [0, 0, 1], round: 0.5, scale: (t) => (1 + 1.0 * Math.exp(-8 * t)) * (1 - 0.35 * t) });
  if (!lod) for (let k = 0; k < roots; k++) { const a = (k / roots) * Math.PI * 2 + rnd(seed, k) * 1.2, l = r * 3.2; limb(b, [Math.cos(a) * r * 0.6, 0.07, Math.sin(a) * r * 0.6], [Math.cos(a) * l * 0.55, 0.045, Math.sin(a) * l * 0.55], [Math.cos(a) * l, -0.012, Math.sin(a) * l], r * 0.55, r * 0.2, bark, 1); }
}

// ---------------------------------------------------------------------------------------------- trees
function oak(b: Builder, lod: number, seed: number): void {
  const j = (i: number, a = 1) => (rnd(seed, i) - 0.5) * 2 * a;
  if (lod === 2) {
    sweep(b, [[0, -0.02, 0], [0, 0.55, 0]], circleSec(0.075, 5), () => C.bark, { up: [0, 0, 1], round: 0.3, scale: (t) => 1.5 - 0.7 * t });
    lump(b, [0, 1.0, 0], [0.62, 0.5, 0.58], C.oakM, { seed, rows: 3, cols: 11, amp: 0.2, ao: 0.4 });
    lump(b, [0.05, 1.34, 0.02], [0.3, 0.2, 0.28], C.oakM, { seed: seed + 1, rows: 3, cols: 9, amp: 0.2, tone: 1.1 });
    return;
  }
  trunk(b, 0.62, 0.075, C.bark, lod, seed);
  // forks under the canopy
  limb(b, [0.01, 0.5, 0], [0.12, 0.62, 0.02], [0.3, 0.86, 0.1], 0.034, 0.014, C.bark, lod);
  limb(b, [0.01, 0.52, 0], [-0.1, 0.66, -0.06], [-0.28, 0.92, -0.14], 0.032, 0.014, C.bark, lod);
  if (!lod) limb(b, [0.0, 0.55, 0], [0.0, 0.7, 0.12], [-0.04, 0.9, 0.3], 0.028, 0.012, C.bark, lod);
  const rows = lod ? 4 : 6, cols = lod ? 9 : 13, f = 1, soft: V = [0, 0.98, 0];
  // lower ring, middle ring, crown, and the dark under-fill that hides the fork tops
  lump(b, [0, 0.82, 0], [0.34, 0.2, 0.34], C.oakD, { seed: seed + 20, rows: 3, cols, amp: 0.1, ao: 0.3, tone: 0.9 });
  const ring1 = lod ? 3 : 5;
  for (let k = 0; k < ring1; k++) { const a = (k / ring1) * Math.PI * 2 + j(k, 0.35), d = 0.36 + 0.04 * j(k + 9), r = 0.29 + 0.07 * rnd(seed, k + 3); lump(b, [Math.cos(a) * d * f, 0.86 + 0.08 * j(k + 4), Math.sin(a) * d * f], [r, r * 0.78, r * 0.95], [C.oakD, C.oakM, C.oakM][k % 3]!, { seed: seed + k, rows, cols, amp: 0.2, soft, leaves: lod ? 0 : 34, ao: 0.25, tone: 0.94 + 0.08 * (k % 2) }); }
  const ring2 = lod ? 2 : 4;
  for (let k = 0; k < ring2; k++) { const a = (k / ring2) * Math.PI * 2 + 0.6 + j(k + 12, 0.4), d = 0.2 + 0.05 * j(k + 14), r = 0.27 + 0.05 * rnd(seed, k + 16); lump(b, [Math.cos(a) * d, 1.1 + 0.06 * j(k + 18), Math.sin(a) * d], [r, r * 0.8, r], [C.oakM, C.oakL, C.oakM][k % 3]!, { seed: seed + 30 + k, rows, cols, amp: 0.2, soft, leaves: lod ? 0 : 34, tone: 1.0 }); }
  lump(b, [0.03 * j(40), 1.34, 0.03 * j(41)], [0.31, 0.24, 0.3], C.oakL, { seed: seed + 50, rows, cols, amp: 0.2, soft, leaves: lod ? 0 : 44, tone: 1.02 });
  if (!lod) for (let k = 0; k < 9; k++) { const a = rnd(seed, k + 60) * Math.PI * 2, el = -0.1 + rnd(seed, k + 70) * 1.3, R = 0.4 + 0.22 * Math.cos(el) * 0.6, y = 0.98 + 0.42 * Math.sin(el) - 0.1; lump(b, [Math.cos(a) * Math.cos(el) * R, y, Math.sin(a) * Math.cos(el) * R], [0.11, 0.085, 0.11], k % 3 ? C.oakL : C.oakM, { seed: seed + 80 + k, rows: 3, cols: 7, soft, leaves: 9, amp: 0.3, hi: C.oakT, tone: 1.05 }); }
}

/** One drooping bough tier of a spruce at height y: a soft cone that sags to scalloped bough ends which turn up at the tip, and a dark underside tucking back to the trunk. */
function skirt(b: Builder, y: number, r: number, h: number, seed: number, lod: number, tone: number): void {
  const Cn = lod === 2 ? 6 : lod ? 10 : 18, lobes = 6 + (seed % 3), ph = rnd(seed, 3) * 6.28;
  const all: { r: number; y: number; c: RGB; sc: number; tip: number }[] = [
    { r: 0, y: h, c: mixc(C.spL, C.spT, 0.5), sc: 0, tip: 0 },
    { r: 0.24, y: h * 0.74, c: C.spL, sc: 0.1, tip: 0 },
    { r: 0.52, y: h * 0.42, c: C.spM, sc: 0.4, tip: 0 },
    { r: 0.8, y: h * 0.12, c: C.spM, sc: 0.8, tip: -0.03 },
    { r: 1, y: 0, c: mixc(C.spL, C.spT, 0.6), sc: 1, tip: 0.045 },
    { r: 0.84, y: -h * 0.1, c: mulc(C.spD, 0.8), sc: 0.9, tip: 0 },
    { r: 0.4, y: h * 0.02, c: mulc(C.spD, 0.5), sc: 0.3, tip: 0 },
    { r: 0.06, y: h * 0.12, c: mulc(C.spD, 0.4), sc: 0, tip: 0 },
  ], rows = lod === 2 ? [all[0]!, all[4]!, all[6]!] : lod ? [all[0]!, all[2]!, all[4]!, all[5]!, all[7]!] : [all[0]!, all[2]!, all[3]!, all[4]!, all[5]!, all[6]!, all[7]!];
  const P = rows.map((row) => Array.from({ length: Cn }, (_, j): V => { const a = (j / Cn) * Math.PI * 2, w = Math.sin(lobes * a + ph), sc = 1 + row.sc * 0.16 * w, rr = row.r * r * sc; return [Math.cos(a) * rr, y + row.y + row.tip * Math.max(0, w) - 0.035 * row.sc * (1 - w) * 0.5, Math.sin(a) * rr]; }));
  b.add(P, (i, j) => mulc(rows[i]!.c, tone * (1 + (rows[i]!.sc > 0.3 ? 0.14 * Math.sin(lobes * (j / Cn) * Math.PI * 2 + ph) : 0))), { wrapJ: true, inside: [0, y + h * 0.25, 0], group: 'leaf' });
}
function spruce(b: Builder, lod: number, seed: number): void {
  if (lod < 2) sweep(b, [[0, -0.03, 0], [0, 0.35, 0]], circleSec(0.05, lod ? 5 : 9), (t) => mulc(C.bark, 0.8 + 0.3 * t), { up: [1, 0, 0], round: 0.4, scale: (t) => 1.9 - 0.9 * t });
  const tiers = lod === 2 ? 3 : lod ? 4 : 6;
  for (let k = 0; k < tiers; k++) { const t = k / (tiers - 1); skirt(b, (lod === 2 ? 0.14 : 0.24) + t * 1.18, 0.55 - 0.4 * t + 0.03 * rnd(seed, k), [0.3, 0.4, 0.55][lod]! + 0.08 * (1 - t), seed + k * 5, lod, 0.82 + 0.3 * t); }
}

function birch(b: Builder, lod: number, seed: number): void {
  const j = (i: number, a = 1) => (rnd(seed, i) - 0.5) * 2 * a;
  if (lod === 2) {
    sweep(b, [[0, -0.02, 0], [0, 0.8, 0]], circleSec(0.045, 5), () => C.birchBark, { up: [0, 0, 1], round: 0.3, scale: (t) => 1.3 - 0.6 * t });
    lump(b, [0, 1.15, 0], [0.4, 0.45, 0.38], C.biM, { seed, rows: 4, cols: 10, amp: 0.22, ao: 0.3 });
    return;
  }
  const path: V[] = [[0, -0.03, 0], [0.02, 0.3, 0.01], [-0.015, 0.62, -0.01], [0.01, 0.95, 0.005]];
  sweep(b, path, circleSec(0.044, lod ? 6 : 9), (t, m) => mulc(C.birchBark, (0.8 + 0.2 * t) * (m % 4 === 1 ? 0.84 : 1)), { up: [0, 0, 1], round: 0.5, scale: (t) => (1 + 0.8 * Math.exp(-9 * t)) * (1 - 0.4 * t) });
  if (!lod) for (let k = 0; k < 11; k++) { const y = 0.12 + 0.085 * k, a = k * 2.4 + rnd(seed, k) * 2, rr = 0.044 * (1 - 0.4 * y) * 0.95; blob(b, [Math.cos(a) * rr + 0.01 * Math.sin(y * 6), y, Math.sin(a) * rr], [0.014 + 0.01 * rnd(seed, k + 8), 0.006, 0.014], () => C.birchD, { rows: 2, cols: 5, rot: -a }); }
  limb(b, [0.01, 0.72, 0], [0.12, 0.86, 0.04], [0.26, 1.1, 0.08], 0.022, 0.01, C.birchBark, lod);
  limb(b, [0.01, 0.76, 0], [-0.1, 0.92, -0.04], [-0.22, 1.18, -0.1], 0.02, 0.009, C.birchBark, lod);
  const rows = lod ? 4 : 6, cols = lod ? 9 : 12, ring = lod ? 3 : 6, soft: V = [0, 1.12, 0];
  for (let k = 0; k < ring; k++) { const a = (k / ring) * Math.PI * 2 + j(k, 0.4), d = 0.2 + 0.05 * j(k + 3), y = 0.98 + 0.1 * (k % 3) + 0.05 * j(k + 7), r = 0.19 + 0.05 * rnd(seed, k + 11); lump(b, [Math.cos(a) * d, y, Math.sin(a) * d], [r, r * 1.05, r], [C.biD, C.biM, C.biL][k % 3]!, { seed: seed + k, rows, cols, amp: 0.22, soft, leaves: lod ? 0 : 26, ao: 0.2, tone: 0.95 + 0.08 * (k % 2) }); }
  lump(b, [0.02, 1.34, 0], [0.22, 0.26, 0.2], C.biL, { seed: seed + 40, rows, cols, amp: 0.22, soft, leaves: lod ? 0 : 30, tone: 1.04 });
  lump(b, [0, 1.1, 0], [0.26, 0.3, 0.26], C.biD, { seed: seed + 41, rows: 3, cols, amp: 0.1, ao: 0.3, tone: 0.9 });
  if (!lod) for (let k = 0; k < 6; k++) { const a = rnd(seed, k + 50) * Math.PI * 2, y = 1.0 + 0.4 * rnd(seed, k + 55); lump(b, [Math.cos(a) * 0.3, y, Math.sin(a) * 0.3], [0.085, 0.075, 0.085], C.biL, { seed: seed + 60 + k, rows: 3, cols: 6, soft, leaves: 8, amp: 0.3, hi: [0.8, 0.9, 0.35], tone: 1.05 }); }
}

export const TREE_VARIANTS = 3;
/** A tree of the given kind at (x, z), scale s: round = oak, conifer = spruce, blossom = birch (the seed varies the lobes; the engine yaws and scales each instance). */
export function tree(b: Builder, kind: TreeKind, x: number, z: number, s: number, lod: number, seed = 1): void {
  const v = (seed - 1) % TREE_VARIANTS, lean = [0, 0.05, -0.045][v]!, wide = [1, 1.14, 0.86][v]!, tall = [1, 0.92, 1.08][v]!, tone = [1, 1.08, 0.9][v]!;
  placed(b, x, z, s, () => {
    const xf = b.xf, start = b.colr.length;
    b.xf = (p) => { const up = clamp((p[1] - 0.3) / 0.5), w = 1 + (wide - 1) * up; return xf([p[0] * w + lean * p[1] * p[1], p[1] * tall, p[2] * w]); };
    try { if (kind === 'conifer') spruce(b, lod, seed); else if (kind === 'blossom') birch(b, lod, seed); else oak(b, lod, seed); } finally { b.xf = xf; }
    for (let i = start; i < b.colr.length; i += 3) { b.colr[i] = b.colr[i]! * (v === 1 ? 1.14 : tone); b.colr[i + 1] = b.colr[i + 1]! * tone; } // (tone: variant 1 warmer, variant 2 darker)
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
  lumps.forEach(([lx, ly, lz, rr], k) => lump(b, [lx, ly, lz], [rr, rr * 0.8, rr], [C.bushD, C.bushM, C.bushM][k % 3]!, { seed: seed + k * 3, rows: lod ? 3 : 4, cols: lod ? 6 : 9, amp: 0.13, ao: 0.2, hi: C.bushL, tone: 0.95 + 0.1 * (k % 2) }));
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
/** A fallen mossy log along x: bark ridges, a flared root-end with a pale cut ring at the other, a branch stub and bracket fungi. */
export function log(b: Builder, x: number, z: number, len: number, lod: number, seed = 1): void {
  const r = 0.034, n = lod ? 6 : 9;
  sweep(b, [[x - len / 2, r * 0.85, z], [x, r * 0.95, z + 0.004], [x + len / 2, r * 0.85, z]], circleSec(r, n), (t, m) => mulc(mixc(C.bark, C.moss, smooth(0.3, 0.9, (0.5 + 0.5 * Math.sin(t * 9 + seed + m * 0.9)) * (m < n / 2 ? 1 : 0.4))), 0.85 + 0.2 * ((m % 3) / 2)), { up: [0, 1, 0], round: 0.5, scale: (t) => 1 + 0.25 * Math.exp(-14 * (1 - t)) });
  blob(b, [x + len / 2 + 0.004, r * 0.85, z], [0.006, r * 0.96, r * 0.96], (i) => (i % 2 ? C.wood : C.woodD), { rows: 3, cols: 8 });
  if (lod < 2) { sweep(b, [[x - len * 0.1, r * 1.5, z + 0.01], [x - len * 0.12, r * 2.6, z + 0.03]], circleSec(0.011, 5), () => C.barkD, { up: [1, 0, 0], round: 0.6 }); }
  if (!lod) for (let k = 0; k < 2; k++) blob(b, [x - len * (0.2 - 0.3 * k), r * 1.55, z - r * 0.7], [0.022, 0.007, 0.016], (i) => (i < 2 ? C.capTan : C.cream), { rows: 2, cols: 6 });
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
