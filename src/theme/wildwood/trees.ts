// Wildwood trees: six kinds, each its own silhouette. Great oak (broad, heavy boughs), beech (tall smooth trunk, high oval crown), old hollow oak (twisted, dark hollow, a dead bough), layered spruce,
// pine (bare trunk, flat clumps) and birch; willows hang over the water. `kind` and the variant (seed 1..3) pick the species: round = oak / beech / hollow oak, conifer = spruce / spruce / pine,
// blossom = birch / birch pair / willow. Root flares and bark gradients on every trunk; crowns are leaf-clump masses (theme/foliage.ts). The three detail levels draw the same outline with fewer parts.
import { Builder, V, RGB, col, mulc, mixc, rnd, circleSec, sweep, blob, smooth, clamp } from '../geo';
import type { TreeKind } from '../types';
import { conifer, crown, tones, type Tones } from '../foliage';
import { C, placed } from './flora';

const OAK = tones(0x1c3a28, 0x3e6630, 0x88a048), BEECH = tones(0x284424, 0x52762e, 0x8c9c46), OLD = tones(0x202f22, 0x485c30, 0x838c46);
const SPRUCE = [tones(0x0e2a2a, 0x204a3a, 0x4c7c54), tones(0x14301e, 0x2e5230, 0x64823c)], PINE = tones(0x14332e, 0x2f5a44, 0x6a8e58);
const BIRCH = [tones(0x3c5a2e, 0x6a8a3e, 0x9cae58), tones(0x4c5a28, 0x7e8234, 0xb0a84c)], WILLOW = tones(0x39553a, 0x6e8c56, 0xa9bc7c);
const BARK = C.bark, SMOOTH = col(0x8a8272), PINEBARK = col(0x8c5a3c), PALE = col(0xe4dfd2), NICK = col(0x46403a), HOLLOW = col(0x17120d);

/** A trunk or bough along `path`: bark ridged at full detail, mossy and dark at the foot, lighter upward, flaring into the ground. */
function limb(b: Builder, path: V[], r: number, lod: number, o: { bark?: RGB; taper?: number; flare?: number; moss?: number } = {}): void {
  const n = lod >= 2 ? 5 : lod ? 7 : 12, bark = o.bark ?? BARK, taper = o.taper ?? 0.45, flare = o.flare ?? 0, moss = o.moss ?? 0;
  sweep(b, path, circleSec(r, n), (t, m) => {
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
/** Crown heads [x, y, z, radius, height, tufts]; the far level draws only the first `far`, each a little bigger. */
function heads(b: Builder, list: readonly (readonly number[])[], far: number, lod: number, t: Tones, seed: number, bump = 0.34): void {
  const n = lod >= 2 ? far : list.length, grow = lod >= 2 && far < list.length ? 1.07 : 1;
  for (let i = 0; i < n; i++) {
    const [x, y, z, r, h, tu] = list[i]!;
    crown(b, [x!, y!, z!], [r! * grow, h! * grow, r! * grow], { seed: seed + i * 3, lod, tones: t, lobes: i ? 8 : 12, bump, tufts: tu });
  }
}

function greatOak(b: Builder, lod: number): void {
  limb(b, [[0, -0.04, 0], [0, 0.12, 0], [0.02, 0.36, 0], [0, 0.6, 0.01]], 0.13, lod, { flare: 0.9, taper: 0.22, moss: 0.8 });
  roots(b, 0.12, lod, 6, 3);
  for (const [x, y, z] of [[-0.46, 0.94, 0.12], [0.48, 1.0, -0.1], [0.06, 1.02, 0.42], [-0.04, 1.2, -0.3]] as const) if (lod < 2 || x * x > 0.1) limb(b, [[0, 0.46, 0], [x * 0.5, y * 0.74, z * 0.5], [x, y, z]], 0.062, lod);
  heads(b, [[0, 1.22, 0, 0.55, 0.42, 60], [-0.52, 1.0, 0.14, 0.38, 0.29, 30], [0.54, 1.06, -0.12, 0.4, 0.3, 30], [0.08, 0.99, 0.48, 0.34, 0.25, 22], [-0.08, 1.33, -0.36, 0.36, 0.27, 22], [0.12, 1.56, 0.08, 0.32, 0.25, 22]], 3, lod, OAK, 11);
}
function beech(b: Builder, lod: number): void {
  limb(b, [[0, -0.04, 0], [0, 0.14, 0], [-0.015, 0.6, 0], [0.01, 1.15, 0]], 0.078, lod, { bark: SMOOTH, flare: 0.85, taper: 0.4, moss: 0.5 });
  roots(b, 0.075, lod, 4, 5);
  for (const s of [-1, 1]) if (lod < 2) limb(b, [[0, 0.72, 0], [s * 0.14, 1.0, s * 0.05], [s * 0.25, 1.22, s * 0.08]], 0.038, lod, { bark: SMOOTH });
  heads(b, [[0, 1.5, 0, 0.4, 0.5, 58], [-0.21, 1.17, 0.08, 0.3, 0.27, 26], [0.23, 1.27, -0.08, 0.29, 0.28, 26], [0.02, 1.95, 0.02, 0.26, 0.28, 22]], 2, lod, BEECH, 29, 0.28);
}
function hollowOak(b: Builder, lod: number): void {
  limb(b, [[-0.02, -0.04, 0], [0.05, 0.14, 0.02], [-0.07, 0.4, 0], [0.03, 0.66, -0.03], [0.09, 0.9, 0]], 0.17, lod, { flare: 0.75, taper: 0.5, moss: 1 });
  roots(b, 0.155, lod, 7, 9);
  // the hollow: a dark opening with a thick bark lip, a knot above it
  blob(b, [-0.035, 0.34, 0.135], [0.062, 0.115, 0.034], () => HOLLOW, { rows: lod >= 2 ? 3 : 5, cols: lod >= 2 ? 5 : 10 });
  if (lod < 2) {
    sweep(b, Array.from({ length: 11 }, (_, i): V => { const a = (i / 10) * 6.2832 - 1.57; return [-0.035 + Math.cos(a) * 0.07, 0.34 + Math.sin(a) * 0.125, 0.158 - 0.012 * Math.abs(Math.sin(a))]; }), circleSec(0.022, 6), () => mulc(BARK, 1.08), { up: [0, 0, 1], round: 0.5 });
    blob(b, [0.08, 0.58, 0.085], [0.028, 0.034, 0.02], () => HOLLOW, { rows: 3, cols: 7 });
  }
  limb(b, [[0, 0.66, 0], [-0.3, 0.88, 0.04], [-0.5, 1.1, 0.02]], 0.075, lod);
  limb(b, [[0.04, 0.6, 0], [0.34, 0.82, -0.06], [0.44, 1.14, -0.08]], 0.07, lod);
  limb(b, [[0.06, 0.82, 0], [0.16, 1.14, 0.06], [0.1, 1.5, 0.1]], 0.04, lod, { bark: mulc(SMOOTH, 1.05), taper: 0.8 }); // (a dead bough)
  if (lod < 2) limb(b, [[0.14, 1.1, 0.05], [0.3, 1.26, 0.12], [0.38, 1.44, 0.1]], 0.018, lod, { bark: mulc(SMOOTH, 1.05), taper: 0.7 });
  heads(b, [[-0.5, 1.2, 0.02, 0.38, 0.28, 34], [0.46, 1.22, -0.08, 0.35, 0.27, 30], [-0.1, 1.24, -0.22, 0.34, 0.27, 24]], 3, lod, OLD, 41, 0.42);
}
/** Birch trunk: pale with dark nicks, leaning by (lx, lz), h tall. */
function birchStem(b: Builder, lx: number, lz: number, h: number, lod: number, seed: number): void {
  sweep(b, [[0, -0.03, 0], [lx * 0.1, 0.12, lz * 0.1], [lx * 0.5, h * 0.55, lz * 0.5], [lx, h, lz]], circleSec(0.046, lod >= 2 ? 4 : lod ? 7 : 10), (t) => (Math.sin(t * 43 + seed) > 0.78 || t < 0.05 ? NICK : PALE), { up: [1, 0, 0], round: 0.3, scale: (t) => (t < 0.05 ? 1.8 : 1.05 - 0.55 * t) });
}
function birch(b: Builder, pair: boolean, lod: number): void {
  if (!pair) {
    birchStem(b, 0.06, 0, 1.45, lod, 1); roots(b, 0.035, lod, 3, 7);
    heads(b, [[0.06, 1.55, 0, 0.29, 0.36, 46], [-0.16, 1.22, 0.08, 0.23, 0.22, 26], [0.24, 1.32, -0.08, 0.22, 0.23, 24], [0.05, 1.92, 0, 0.18, 0.21, 16]], 2, lod, BIRCH[0]!, 31);
    return;
  }
  birchStem(b, -0.24, 0.03, 1.35, lod, 2); birchStem(b, 0.2, -0.04, 1.08, lod, 4);
  heads(b, [[-0.25, 1.46, 0.03, 0.28, 0.33, 42], [0.23, 1.16, -0.04, 0.27, 0.27, 34], [-0.36, 1.14, 0.1, 0.19, 0.19, 18], [-0.22, 1.82, 0, 0.17, 0.18, 14]], 2, lod, BIRCH[1]!, 57);
}
function willow(b: Builder, lod: number): void {
  limb(b, [[0, -0.04, 0], [0, 0.14, 0], [0.07, 0.36, 0], [0.05, 0.62, 0]], 0.13, lod, { flare: 0.8, taper: 0.3, moss: 0.9 });
  roots(b, 0.115, lod, 5, 13);
  for (const [x, z] of [[-0.3, 0.1], [0.36, -0.08], [0.06, 0.3]] as const) if (lod < 2) limb(b, [[0.05, 0.54, 0], [x * 0.7, 0.92, z * 0.7], [x, 1.08, z]], 0.055, lod);
  heads(b, [[0.05, 1.12, 0, 0.55, 0.34, 40]], 1, lod, WILLOW, 71, 0.3);
  // the curtain: long tapered strands falling from the rim of the crown, bowed outward
  const n = lod >= 2 ? 16 : lod ? 30 : 56, was = b.leaf; b.leaf = 1;
  for (let k = 0; k < n; k++) {
    const a = k * 2.39996, ring = k % 3 === 0 ? 0.42 : 0.56, c = Math.cos(a), s = Math.sin(a), y0 = 1.14 - 0.06 * rnd(k, 2), len = 0.5 + 0.42 * rnd(k, 3), w = (lod >= 2 ? 0.085 : lod ? 0.06 : 0.042) * (0.8 + 0.4 * rnd(k, 4));
    const P: V[][] = (lod >= 2 ? [0, 0.55, 1] : [0, 0.3, 0.65, 1]).map((t) => {
      const rr = ring * (0.86 + 0.3 * smooth(0, 0.5, t)) + 0.05, ww = w * (1 - t * t * 0.9), x = 0.05 + c * rr, z = s * rr, y = y0 - len * t;
      return [[x + s * ww, y, z - c * ww], [x - s * ww, y, z + c * ww]];
    });
    b.add(P, (i) => mulc(mixc(WILLOW[1], WILLOW[2], i / P.length + 0.3 * rnd(k, 5)), 0.85 + 0.25 * rnd(k, 6)), { out: [c, 0.25, s] });
  }
  b.leaf = was;
}
function pine(b: Builder, lod: number): void {
  limb(b, [[0, -0.04, 0], [0, 0.14, 0], [0.03, 0.8, 0], [-0.02, 1.5, 0]], 0.07, lod, { bark: PINEBARK, flare: 0.7, taper: 0.55 });
  roots(b, 0.066, lod, 4, 17);
  for (const [x, y, z] of [[-0.34, 1.22, 0.1], [0.3, 1.02, -0.1]] as const) if (lod < 2) limb(b, [[0.02, y - 0.22, 0], [x * 0.6, y - 0.04, z * 0.6], [x, y, z]], 0.028, lod, { bark: PINEBARK });
  heads(b, [[-0.02, 1.62, 0, 0.36, 0.2, 40], [-0.34, 1.27, 0.1, 0.3, 0.14, 26], [0.31, 1.07, -0.1, 0.28, 0.13, 24], [0.02, 1.84, 0.02, 0.2, 0.16, 14]], 3, lod, PINE, 83, 0.4);
}

export const TREE_VARIANTS = 3;
/** A tree of the given kind at (x, z), scale s (the engine yaws and scales each instance). */
export function tree(b: Builder, kind: TreeKind, x: number, z: number, s: number, lod: number, seed = 1): void {
  const v = (seed - 1) % TREE_VARIANTS;
  placed(b, x, z, s * 1.12, () => {
    if (kind === 'round') [greatOak, beech, hollowOak][v]!(b, lod);
    else if (kind === 'conifer') {
      if (v === 2) pine(b, lod);
      else conifer(b, { seed: 8 + v, lod, tones: SPRUCE[v]!, bark: BARK, h: v ? 1.85 : 2.2, r: v ? 0.62 : 0.52, tiers: v ? 6 : 8, base: v ? 0.26 : 0.32 });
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
