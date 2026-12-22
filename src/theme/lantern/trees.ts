// Lantern Valley trees: conifer -> Japanese black pine (a twisted leaning trunk under flat layered cloud pads), round -> maple (green to red), or a clump of bamboo for the third shape, blossom -> the Bay's cherry.
// Same local units as the Bay's tree (about 1.5 tall at s = 1), so placement is unchanged.
import { Builder, V, type RGB, blob, circleSec, col, mixc, mulc, rnd, roundRect, sweep } from '../geo';
import { broadleaf, crown, tones, tuft } from '../foliage';
import { tree as bayTree } from '../bay/props';
import { YARD, type YardStyle } from '../yard';
import type { TreeKind } from '../types';

const BARK = col(0x5a4434), BARK_D = col(0x3a2c22), CANE = col(0x9cb85a), CANE_D = col(0x6f9038);
const PINE = [tones(0x163430, 0x2f5c40, 0x6a9450), tones(0x14302c, 0x2a5444, 0x58845a), tones(0x223826, 0x43663a, 0x849a50)];
const MAPLE = [tones(0x6e2a26, 0xb4432e, 0xee8244), tones(0x34582e, 0x679240, 0xb4c856)], BAMBOO = col(0x78b446);

//                                  bush flowers pond wall fence store bed stones gravel
export const YARDS: YardStyle = { greens: PINE, blooms: [0xf6b8cc, 0xfff0f2, 0xe86a7c], rock: 0x86887e, home: [26, 14, 9, 16, 7, 6, 8, 9, 6], open: [50, 18, 22, 0, 0, 0, 0, 10, 0], single: [2, 8], groves: 0.3, own: { [YARD.rock]: gravelGarden, [YARD.tuft]: koiPond, [YARD.hedge]: gardenWall, [YARD.bush]: bambooBush } };

const GRAVEL = col(0xbab29c), RAKE = col(0x9d967f), ROCK = col(0x7b7d74), MOSS = col(0x6f8a48), POOL = col(0x3f6f72), KOI = [col(0xee6a22), col(0xf4ead8), col(0xf4a224)], WALL = col(0xeee8da), TILE = col(0x4c5660);
/** A flat band between two radii (an ellipse squashed to `sq` across). */
function band(b: Builder, r0: number, r1: number, y: number, c: RGB, n: number, sq: number): void {
  const at = (r: number): V[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [Math.cos(a) * r, y, Math.sin(a) * r * sq]; });
  b.add([at(r0), at(r1)], () => c, { wrapJ: true, out: [0, 1, 0] });
}
// The yard things that are Lantern Valley's own.
/** Karesansui: pale raked gravel inside a stone edge, two mossy stones. */
function gravelGarden(b: Builder, _v: number, lod: number): void {
  const n = lod ? 9 : 16;
  band(b, 0, 0.4, 0.022, GRAVEL, n, 0.72); band(b, 0.4, 0.45, 0.028, ROCK, n, 0.72);
  for (const r of lod ? [0.24] : [0.17, 0.25, 0.33]) band(b, r, r + 0.028, 0.025, RAKE, n, 0.72);
  for (const [x, z, r] of [[-0.06, 0.02, 0.085], [0.09, -0.03, 0.055]] as const) blob(b, [x, 0.03, z], [r, r * 0.85, r * 0.8], (j) => (j === 0 ? MOSS : mulc(ROCK, 1.1 - 0.08 * j)), { rows: lod ? 2 : 3, cols: lod ? 5 : 8 });
}
/** A ring of stones, dark water, three carp and a lily pad. */
function koiPond(b: Builder, _v: number, lod: number): void {
  const n = lod ? 9 : 16;
  band(b, 0, 0.3, 0.024, POOL, n, 0.75);
  const m = lod ? 6 : 11;
  for (let i = 0; i < m; i++) { const a = (i / m) * Math.PI * 2; blob(b, [Math.cos(a) * 0.32, 0.015, Math.sin(a) * 0.24], [lod ? 0.1 : 0.068, 0.045, lod ? 0.085 : 0.06], (j) => mulc(ROCK, (j === 0 ? 1.3 : 0.95) + 0.12 * rnd(i, 4)), { rows: 2, cols: lod ? 4 : 6, rot: a }); }
  // three carp, kept very light (there are many ponds): a tapering patched body and a forked tail
  if (!lod) for (let i = 0; i < 3; i++) {
    const a = i * 2.3 + 0.4, x = Math.cos(a) * 0.14, z = Math.sin(a) * 0.1, dx = Math.sin(a), dz = -Math.cos(a), c = KOI[i]!;
    sweep(b, [[x - 0.045 * dx, 0.03, z - 0.045 * dz], [x, 0.033, z], [x + 0.05 * dx, 0.03, z + 0.05 * dz]], circleSec(0.02, 5), (t) => (i === 1 && t > 0.4 && t < 0.6 ? KOI[0]! : c), { up: [0, 1, 0], scale: (t) => 0.3 + Math.sin(Math.PI * (0.1 + 0.7 * t)) * 0.8 });
    const tip = (side: number): V => [x - 0.082 * dx + side * 0.024 * dz, 0.032, z - 0.082 * dz - side * 0.024 * dx];
    b.add([[[x - 0.042 * dx, 0.032, z - 0.042 * dz], [x - 0.042 * dx, 0.032, z - 0.042 * dz]], [tip(-1), tip(1)]], () => c, { out: [0, 1, 0] });
  }
  if (!lod) blob(b, [0.1, 0.027, 0.11], [0.05, 0.006, 0.045], () => MOSS, { rows: 2, cols: 7 });
}
/** A low whitewashed garden wall under a tile coping. */
function gardenWall(b: Builder, _v: number, lod: number): void {
  sweep(b, [[-0.36, 0.09, 0], [0.36, 0.09, 0]], roundRect(0.055, 0.2, 0.012, 0), () => WALL, { up: [0, 1, 0], round: 0.2 });
  sweep(b, [[-0.385, 0.205, 0], [0.385, 0.205, 0]], roundRect(0.11, 0.045, 0.02, lod ? 0 : 1), () => TILE, { up: [0, 1, 0], round: 0.3 });
  if (!lod) sweep(b, [[-0.39, 0.232, 0], [0.39, 0.232, 0]], circleSec(0.018, 5), () => mulc(TILE, 0.8), { up: [0, 1, 0], round: 0.4 });
}
/** The second bush is a bamboo clump. */
function bambooBush(b: Builder, v: number, lod: number): void | false {
  if (v !== 1) return false;
  const xf = b.xf;
  b.xf = (p) => xf([p[0] * 0.62, p[1] * 0.62, p[2] * 0.62]);
  try { bamboo(b, lod ? 3 : 1, 5); } finally { b.xf = xf; }
}

function bamboo(b: Builder, lod: number, seed: number): void {
  const n = lod >= 3 ? 4 : lod >= 2 ? 5 : 8;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd(seed, i), d = 0.06 + 0.12 * rnd(seed, i, 1), h = 1.1 + 0.55 * rnd(seed, i, 2), lean = 0.14 * (rnd(seed, i, 3) - 0.3);
    const x = Math.cos(a) * d, z = Math.sin(a) * d, dx = Math.cos(a) * lean, dz = Math.sin(a) * lean;
    sweep(b, [[x, -0.02, z], [x + dx * 0.5, h * 0.5, z + dz * 0.5], [x + dx, h, z + dz]], circleSec(0.024, lod >= 3 ? 3 : lod ? 4 : 6), (t) => mixc(CANE, CANE_D, (Math.floor(t * 9) & 1) * 0.6), { up: [1, 0, 0], round: 0.3, scale: (t) => 1 - 0.35 * t });
    // sprays of long leaves down the upper half
    const sprays = lod >= 3 ? 3 : lod >= 2 ? 5 : lod ? 9 : 18, was = b.leaf; b.leaf = 1;
    for (let k = 0; k < sprays; k++) {
      const t = 0.5 + 0.55 * (k / sprays), q = k * 2.4 + i, nrm: V = [Math.cos(q), 0.35, Math.sin(q)];
      tuft(b, [x + dx * t, h * Math.min(1.02, t), z + dz * t], nrm, (lod >= 2 ? 0.24 : lod ? 0.2 : 0.16) * (1.1 - 0.3 * t), mulc(BAMBOO, 0.75 + 0.45 * t));
    }
    b.leaf = was;
  }
}

export function tree(b: Builder, kind: TreeKind, x: number, z: number, s: number, lod: number, seed = 1): void {
  if (kind === 'blossom') { bayTree(b, kind, x, z, s, lod, seed); return; }
  const xf = b.xf, v = Math.max(0, seed - 1) % 3;
  b.xf = (p) => xf([p[0] * s + x, p[1] * s, p[2] * s + z]);
  try {
    if (kind === 'round') { if (v === 2) bamboo(b, lod, seed); else broadleaf(b, { variant: v * 2, lod, tones: MAPLE[v]!, bark: BARK }); return; }
    // pine: a twisted trunk (an S bend), three branches each ending in a pad, a crown pad on top
    const lean = [0.18, -0.12, 0.06][v]!, top = [1.18, 1.32, 1.02][v]!, np = lod >= 2 ? 4 : 7;
    const path: V[] = Array.from({ length: np }, (_, i) => { const t = i / (np - 1); return [lean * t + 0.08 * Math.sin(t * 5 + seed), -0.02 + top * 0.86 * t, 0.06 * Math.cos(t * 4 + seed)] as V; });
    sweep(b, path, circleSec(0.072, lod ? 5 : 8), (t) => mulc(mixc(BARK, BARK_D, 0.5 * t), 1 - 0.1 * t), { up: [1, 0, 0], round: 0.4, scale: (t) => (t < 0.06 ? 1.8 : 1.25 - 0.6 * t) });
    const pads: [number, number, number, number][] = [[-0.34, 0.56, 0.1, 0.33], [0.36, 0.74, -0.08, 0.34], [0.0, 0.9, 0.3, 0.27], [lean, top, 0, 0.42]];
    pads.forEach(([dx, y, dz, r], k) => {
      if (lod < 2 && k < 3) sweep(b, [[lean * y / top, y - 0.16, 0], [dx * 0.6 + lean * y / top, y - 0.08, dz * 0.6], [dx, y - 0.02, dz]], circleSec(0.028, 5), () => BARK, { up: [0, 0, 1], scale: (t) => 1 - 0.4 * t });
      crown(b, [dx, y, dz], [r, r * 0.34, r * 0.86], { seed: seed * 7 + k, lod, tones: PINE[v]!, lobes: 8, tufts: lod ? 28 : 36 });
    });
  } finally { b.xf = xf; }
}
