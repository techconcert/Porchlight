// Wildwood trees: nine species, each its own silhouette: great oak (broad, heavy boughs), beech (tall smooth trunk, high oval crown), old hollow oak; two spruces and a full-headed pine; birch, a rare autumn
// maple, and the willow with its trailing curtain over the water. `kind` and the variant (seed 1..3) pick the species: round = oak / beech / hollow oak, conifer = spruce / spruce / pine,
// blossom = birch / maple / willow. Crowns are overlapping leaf clumps shaded as one mass (`canopy`); the three detail levels draw the same outline with fewer faces.
import { Builder, V, RGB, col, mulc, mixc, rnd, circleSec, sweep, blob, smooth, clamp } from '../geo';
import type { TreeKind } from '../types';
import { conifer, tuft as leafTip, tones, type Tones } from '../foliage';
import { C, placed } from './flora';

// (deep, mid and fresh greens of one family, a sage willow, and one rare autumn crown)
const OAK = tones(0x172b24, 0x335638, 0x6e8c50), BEECH = tones(0x223625, 0x486c38, 0x8aa45a), OLD = tones(0x152521, 0x2d4e3e, 0x5c8052);
const SPRUCE = [tones(0x0c2224, 0x1c4238, 0x41704e), tones(0x102a1e, 0x274a30, 0x557c42)], PINE = tones(0x102a26, 0x24503e, 0x558058);
const BIRCH = tones(0x2e4428, 0x5e7e42, 0x9eb266), AUTUMN = tones(0x521e14, 0xa8481e, 0xe29a38), WILLOW = tones(0x22402c, 0x4a7648, 0x93b068);
const BARK = C.bark, SMOOTH = col(0x756c60), PINEBARK = col(0x7c4e36), PALE = col(0xd8d3c6), NICK = col(0x46403a), HOLLOW = col(0x17120d);

/** One leaf clump of a crown [x, y, z, radius]. */
type Clump = readonly [number, number, number, number];
/**
 * A full soft crown of overlapping leaf clumps: colour runs from a dark base to a sunlit top over the whole crown (each clump a little its own tone), and the normals lean away from the crown's middle,
 * so it shades as one mass. The far level draws the first `far` clumps, a little bigger, with few faces.
 */
function canopy(b: Builder, list: readonly Clump[], far: number, lod: number, t: Tones, seed: number, squash = 0.82): void {
  const n = lod >= 2 ? far : list.length, grow = lod >= 2 ? 1.12 : 1, rows = lod >= 2 ? 4 : lod ? 5 : 8, cols = lod >= 2 ? 6 : lod ? 9 : 13;
  let y0 = 1e9, y1 = -1e9, cx = 0, cy = 0, cz = 0;
  for (const [x, y, z, r] of list) { y0 = Math.min(y0, y - r * squash); y1 = Math.max(y1, y + r * squash); cx += x / list.length; cy += y / list.length; cz += z / list.length; }
  const mid: V = [cx, cy - (y1 - y0) * 0.12, cz], was = b.leaf;
  b.leaf = 0.45;
  for (let k = 0; k < n; k++) {
    const [x, y, z, r0] = list[k]!, r = r0 * grow, c: V = [x, y, z], tone = 0.9 + 0.22 * rnd(seed, k), P: V[][] = [];
    for (let i = 0; i <= rows; i++) {
      const th = (i / rows) * Math.PI, row: V[] = [];
      for (let j = 0; j < cols; j++) {
        const ph = ((j + (i % 2) * 0.5) / cols) * Math.PI * 2 + k, bumpy = 1 + Math.sin(th) * ((rnd(seed + k, i, j) - 0.5) * (lod >= 2 ? 0.2 : 0.07) + (lod ? 0 : 0.07 * Math.sin(5 * ph + k) * Math.sin(4 * th)));
        row.push([x + r * Math.sin(th) * Math.cos(ph) * bumpy, y + r * squash * Math.cos(th) * (Math.cos(th) < 0 ? 0.8 : 1), z + r * Math.sin(th) * Math.sin(ph) * bumpy]);
      }
      P.push(row);
    }
    const at = (p: V): RGB => {
      const h = clamp(((p[1] - y0) / (y1 - y0)) * 0.65 + (0.5 + 0.5 * clamp((p[1] - y) / (r * squash), -1, 1)) * 0.35);
      return mulc(h < 0.5 ? mixc(t[0], t[1], smooth(0.05, 0.5, h)) : mixc(t[1], t[2], smooth(0.5, 0.95, h)), tone);
    };
    const from = b.pos.length;
    b.add(P, (_i, _j, p) => at(p), { wrapJ: true, inside: c, group: `c${seed}:${k}` });
    const q = b.xf(mid);
    for (let v = from; v < b.pos.length; v += 3) {
      const l = Math.hypot(b.nor[v]!, b.nor[v + 1]!, b.nor[v + 2]!) || 1, dx = b.pos[v]! - q[0], dy = b.pos[v + 1]! - q[1], dz = b.pos[v + 2]! - q[2], m = Math.hypot(dx, dy, dz) || 1;
      b.nor[v] = (b.nor[v]! / l) * 0.3 + (dx / m) * 0.7; b.nor[v + 1] = (b.nor[v + 1]! / l) * 0.3 + (dy / m) * 0.7; b.nor[v + 2] = (b.nor[v + 2]! / l) * 0.3 + (dz / m) * 0.7;
    }
    // leaf points standing out of each clump, so the outline is leafy close up
    b.leaf = 1;
    const leaves = lod >= 2 ? 0 : lod ? 6 : 30;
    for (let i = 0; i < leaves; i++) {
      const h = 1 - (1.5 * (i + 0.5)) / leaves, a = i * 2.39996 + k, s = Math.sqrt(1 - h * h), d: V = [s * Math.cos(a), h, s * Math.sin(a)], p: V = [x + d[0] * r * 0.92, y + d[1] * r * squash * 0.92, z + d[2] * r * 0.92];
      leafTip(b, p, d, (lod ? 0.07 : 0.055) * (0.85 + 0.3 * rnd(seed, k, i)), mulc(at(p), 1 + 0.08 * rnd(seed + 1, k, i))); // (small and close to the clump: a soft leafy edge, not torn)
    }
    b.leaf = 0.45;
  }
  b.leaf = was;
}

/** A trunk or bough along `path`: bark ridged at full detail, mossy and dark at the foot, lighter upward, flaring into the ground. */
function limb(b: Builder, path: V[], r: number, lod: number, o: { bark?: RGB; taper?: number; flare?: number; moss?: number } = {}): void {
  const n = lod >= 2 ? 4 : lod ? 7 : 12, bark = o.bark ?? BARK, taper = o.taper ?? 0.45, flare = o.flare ?? 0, moss = o.moss ?? 0;
  sweep(b, lod >= 2 && path.length > 3 ? path.filter((_, i) => i !== 1) : path, circleSec(r, n), (t, m) => { // (the far tree stands for thousands of others: four sides and one bend fewer, under its crown, #247)
    const k = mulc(bark, (0.72 + 0.4 * smooth(0, 0.7, t)) * (lod || m % 2 ? 1.04 : 0.8));
    return moss ? mixc(k, mulc(C.moss, 0.9), clamp((1 - smooth(0.05, 0.55, t)) * moss * (0.5 + rnd(m, Math.round(t * 9))))) : k;
  }, { up: [0.02, 0, 1], round: 0.35, scale: (t) => (1 - taper * t) * (1 + flare * Math.exp(-t * 11)) });
}
/** Root toes running out from the foot into the ground. */
function roots(b: Builder, r: number, lod: number, n: number, seed: number): void {
  if (lod >= 2) return;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * 6.2832 + rnd(seed, k), L = r * (2.3 + 1.1 * rnd(seed, k, 1)), c = Math.cos(a), s = Math.sin(a);
    sweep(b, [[c * r * 0.5, r * 1.3, s * r * 0.5], [c * L * 0.62, r * 0.35, s * L * 0.62], [c * L, -0.02, s * L]], circleSec(r * 0.42, lod ? 4 : 6), (t) => mulc(mixc(BARK, C.moss, k % 2 ? 0.25 * (1 - t) : 0), 0.82 - 0.1 * t), { up: [0, 1, 0], round: 0.5, scale: (t) => 1 - 0.65 * t });
  }
}
const OAK_CROWN: readonly Clump[] = [[0, 1.4, 0, 0.6], [-0.52, 1.12, 0.14, 0.46], [0.54, 1.2, -0.12, 0.47], [0.1, 1.12, 0.54, 0.43], [-0.1, 1.24, -0.52, 0.44], [0.08, 1.8, 0.04, 0.38], [0.34, 1.58, 0.28, 0.36], [-0.34, 1.6, -0.18, 0.38], [-0.4, 1.18, 0.44, 0.32], [0.44, 1.1, 0.36, 0.31], [0.38, 1.3, -0.44, 0.3]];
const BEECH_CROWN: readonly Clump[] = [[0, 1.6, 0, 0.52], [-0.28, 1.25, 0.1, 0.38], [0.3, 1.36, -0.12, 0.38], [0.02, 2.08, 0.02, 0.36], [0, 1.24, -0.3, 0.33], [0.2, 1.75, 0.26, 0.3], [-0.26, 1.82, -0.16, 0.3], [0.08, 1.18, 0.32, 0.3]];
const OLD_CROWN: readonly Clump[] = [[-0.55, 1.25, 0.04, 0.48], [0.52, 1.3, -0.08, 0.47], [0, 1.55, -0.16, 0.54], [-0.08, 1.2, -0.56, 0.38], [0.14, 1.18, 0.52, 0.36], [-0.34, 1.68, -0.1, 0.36], [0.34, 1.7, -0.14, 0.34]];
const BIRCH_CROWN: readonly Clump[] = [[0.06, 1.52, 0, 0.38], [-0.18, 1.22, 0.1, 0.3], [0.24, 1.32, -0.1, 0.28], [0.06, 1.9, 0, 0.26], [0, 1.2, -0.22, 0.25], [0.12, 1.62, 0.2, 0.23], [-0.14, 1.7, -0.1, 0.23]];
const PINE_CROWN: readonly Clump[] = [[0, 1.25, 0, 0.5], [0, 1.66, 0, 0.4], [-0.3, 1.14, 0.12, 0.3], [0.3, 1.18, -0.1, 0.3], [0, 2.0, 0, 0.27], [0.1, 1.16, 0.3, 0.27], [-0.14, 1.2, -0.3, 0.27]];

function greatOak(b: Builder, lod: number): void {
  limb(b, [[0, -0.04, 0], [0, 0.12, 0], [0.02, 0.45, 0], [0, 0.85, 0.01]], 0.14, lod, { flare: 0.9, taper: 0.22, moss: 0.8 });
  roots(b, 0.13, lod, 6, 3);
  for (const [x, y, z] of [[-0.46, 1.04, 0.12], [0.48, 1.1, -0.1], [0.06, 1.05, 0.46], [-0.04, 1.2, -0.42]] as const) if (lod < 2) limb(b, [[0, 0.52, 0], [x * 0.5, y * 0.76, z * 0.5], [x, y, z]], 0.066, lod);
  canopy(b, OAK_CROWN, 6, lod, OAK, 11);
}
function beech(b: Builder, lod: number): void {
  limb(b, [[0, -0.04, 0], [0, 0.14, 0], [-0.015, 0.7, 0], [0.01, 1.3, 0]], 0.092, lod, { bark: SMOOTH, flare: 0.85, taper: 0.4, moss: 0.5 });
  roots(b, 0.088, lod, 4, 5);
  for (const s of [-1, 1]) if (lod < 2) limb(b, [[0, 0.72, 0], [s * 0.14, 1.0, s * 0.05], [s * 0.25, 1.22, s * 0.08]], 0.042, lod, { bark: SMOOTH });
  canopy(b, BEECH_CROWN, 5, lod, BEECH, 29);
}
function hollowOak(b: Builder, lod: number): void {
  limb(b, [[-0.02, -0.04, 0], [0.05, 0.14, 0.02], [-0.07, 0.4, 0], [0.03, 0.66, -0.03], [0.09, 1.0, 0]], 0.19, lod, { flare: 0.75, taper: 0.45, moss: 1 });
  roots(b, 0.175, lod, 7, 9);
  // the hollow: a dark opening with a thick bark lip, a knot above it
  blob(b, [-0.035, 0.36, 0.155], [0.068, 0.125, 0.036], () => HOLLOW, { rows: lod >= 2 ? 3 : 5, cols: lod >= 2 ? 5 : 10 });
  if (lod < 2) {
    sweep(b, Array.from({ length: 11 }, (_, i): V => { const a = (i / 10) * 6.2832 - 1.57; return [-0.035 + Math.cos(a) * 0.076, 0.36 + Math.sin(a) * 0.135, 0.18 - 0.012 * Math.abs(Math.sin(a))]; }), circleSec(0.024, 6), () => mulc(BARK, 1.08), { up: [0, 0, 1], round: 0.5 });
    limb(b, [[0, 0.7, 0], [-0.3, 0.95, 0.04], [-0.55, 1.2, 0.02]], 0.085, lod);
    limb(b, [[0.04, 0.66, 0], [0.34, 0.9, -0.06], [0.5, 1.22, -0.08]], 0.08, lod);
  }
  canopy(b, OLD_CROWN, 4, lod, OLD, 41, 0.78);
}
/** Birch trunk: pale with dark nicks, leaning by (lx, lz), h tall. */
function birchStem(b: Builder, lx: number, lz: number, h: number, lod: number, seed: number): void {
  sweep(b, [[0, -0.03, 0], [lx * 0.1, 0.12, lz * 0.1], [lx * 0.5, h * 0.55, lz * 0.5], [lx, h, lz]], circleSec(0.052, lod >= 2 ? 4 : lod ? 7 : 10), (t) => (Math.sin(t * 43 + seed) > 0.78 || t < 0.05 ? NICK : PALE), { up: [1, 0, 0], round: 0.3, scale: (t) => (t < 0.05 ? 1.8 : 1.05 - 0.55 * t) });
}
function birch(b: Builder, autumn: boolean, lod: number): void {
  if (autumn) { // the one warm accent: a round maple
    limb(b, [[0, -0.04, 0], [0, 0.14, 0], [0.02, 0.6, 0], [0, 1.0, 0]], 0.09, lod, { flare: 0.8, taper: 0.35, moss: 0.5 });
    roots(b, 0.085, lod, 4, 7);
    canopy(b, OAK_CROWN.map(([x, y, z, r]): Clump => [x * 0.8, y * 0.95, z * 0.8, r * 0.82]), 5, lod, AUTUMN, 57);
    return;
  }
  birchStem(b, 0.06, 0, 1.5, lod, 1); roots(b, 0.04, lod, 3, 7);
  if (lod < 2) birchStem(b, -0.26, 0.04, 1.2, lod, 2);
  canopy(b, BIRCH_CROWN, 4, lod, BIRCH, 31);
}
/** The willow: a low round crown, and from it long hanging strands of leaves that arch out and fall almost to the ground, in two rings of ragged length round a dim core. */
function willow(b: Builder, lod: number): void {
  limb(b, [[0, -0.04, 0], [0, 0.2, 0], [0.07, 0.5, 0], [0.05, 0.9, 0]], 0.14, lod, { flare: 0.8, taper: 0.3, moss: 0.9 });
  roots(b, 0.125, lod, 5, 13);
  const was = b.leaf, n = lod >= 2 ? 16 : lod ? 40 : 92, m = lod >= 2 ? 2 : lod ? 3 : 7;
  b.leaf = 1;
  for (let k = 0; k < n; k++) {
    // (by the golden angle: the strands of the two rings fill each other's gaps)
    const a = k * 2.39996, inner = k % 3 === 0, ca = Math.cos(a), sa = Math.sin(a), tone = (inner ? 0.78 : 1) * (0.86 + 0.28 * rnd(k, 3));
    const r0 = (inner ? 0.2 : 0.4) + 0.1 * rnd(k, 1), r1 = (inner ? 0.55 : 0.8) + 0.16 * rnd(k, 2), y0 = (inner ? 1.62 : 1.45) + 0.14 * rnd(k, 4), hem = 0.14 + 0.46 * rnd(k, 5);
    const wide = (lod >= 2 ? 0.14 : lod ? 0.085 : 0.05) * (0.8 + 0.4 * rnd(k, 6)), swing = 0.07 * (rnd(k, 7) - 0.5);
    const rows = Array.from({ length: m + 1 }, (_, i): V[] => {
      const t = i / m, r = r0 + (r1 - r0) * Math.sin(Math.min(1, t * 1.6) * 1.5708), y = y0 + 0.16 * Math.sin(Math.min(1, t * 2.5) * Math.PI) - (y0 - hem) * Math.pow(t, 1.5);
      // (leaflets: the near strand's edge goes in and out)
      const w = 0.5 * wide * (1 - 0.8 * t * t) * (lod ? 1 : i % 2 ? 1.35 : 0.6), x = 0.05 + ca * r - sa * swing * t, z = sa * r + ca * swing * t;
      return [[x + sa * w, y, z - ca * w], [x - sa * w, y, z + ca * w]];
    });
    const at = (i: number) => mulc(mixc(WILLOW[1], WILLOW[2], (i / m) * 0.8), tone);
    b.add(rows, at, { out: [ca, 0.7, sa] });
    b.add(rows, (i) => mulc(at(i), 0.7), { out: [-ca, -0.2, -sa] });
  }
  b.leaf = was;
  canopy(b, [[0.05, 1.47, 0, 0.46], [-0.24, 1.35, 0.14, 0.34], [0.3, 1.36, -0.1, 0.34], [0.05, 1.12, 0, 0.36]], 2, lod, WILLOW, 71, 0.72);
}
function pine(b: Builder, lod: number): void {
  limb(b, [[0, -0.04, 0], [0, 0.14, 0], [0.03, 0.8, 0], [0, 1.4, 0]], 0.088, lod, { bark: PINEBARK, flare: 0.7, taper: 0.5 });
  roots(b, 0.082, lod, 4, 17);
  canopy(b, PINE_CROWN, 4, lod, PINE, 83, 0.66);
}

export const TREE_VARIANTS = 3;
/** A tree of the given kind at (x, z), scale s (the engine yaws and scales each instance). */
export function tree(b: Builder, kind: TreeKind, x: number, z: number, s: number, lod: number, seed = 1): void {
  const v = (seed - 1) % TREE_VARIANTS;
  placed(b, x, z, s * 1.12, () => {
    if (kind === 'round') [greatOak, beech, hollowOak][v]!(b, lod);
    else if (kind === 'conifer') {
      if (v === 2) pine(b, lod);
      else conifer(b, { seed: 8 + v, lod, tones: SPRUCE[v]!, bark: BARK, h: v ? 2.0 : 2.35, r: v ? 0.7 : 0.62, tiers: v ? 6 : 8, base: v ? 0.24 : 0.3 });
    } else if (v === 2) willow(b, lod);
    else birch(b, v === 1, lod);
  });
}
/** Fireflies drift round the crown (night glow shell). */
export function treeGlow(b: Builder, kind: TreeKind, lod: number): boolean {
  if (lod === 2) return false;
  const n = kind === 'conifer' ? 6 : 9, R = kind === 'conifer' ? 0.42 : 0.6;
  for (let k = 0; k < n; k++) { const a = rnd(k, 1) * 6.28, r = R * (0.5 + 0.6 * rnd(k, 2)); blob(b, [Math.cos(a) * r, 0.2 + 1.1 * rnd(k, 3), Math.sin(a) * r], [0.016, 0.016, 0.016], () => (k % 2 ? col(0xe8f27a) : col(0xfaffc0)), { rows: 2, cols: 5 }); }
  return true;
}
