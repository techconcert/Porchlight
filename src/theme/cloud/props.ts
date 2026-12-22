// Cloudrest props (#164 phase 1): gas lamps on iron posts, wind-bent mountain pines, mooring cleats in place of painted bays; the rest is the Bay's garden and street furniture in their own colours.
import { Builder, V, col, mulc, circleSec, sweep, blob } from '../geo';
import type { PropKit, TreeKind } from '../types';
import { bayTheme } from '../bay';
import { broadleaf, crown, tones } from '../foliage';
import { YARD } from '../yard';
import type { YardStyle } from '../yard';
import { coatsRGB } from './palette';

const bayProps = bayTheme.props;
const iron = col(0x3a444c), brass = col(0xb5893a), flame = col(0xffcf80), flameC = col(0xffe8b0), timber = col(0x7a5230);

/** A gas lamp (about 0.45 high): a slim iron post with a brass collar and a glass lantern whose mantle glows. Returns the halo position. */
function lamp(b: Builder, g: Builder, x: number, z: number): V {
  sweep(b, [[x, -0.01, z], [x, 0.2, z], [x, 0.37, z]], circleSec(0.014, 7), (t) => mulc(iron, 1 - 0.15 * t), { up: [1, 0, 0], round: 0.4, scale: (t) => 1 - 0.35 * t });
  blob(b, [x, 0.0, z], [0.035, 0.02, 0.035], () => iron, { rows: 2, cols: 8 });
  blob(b, [x, 0.3, z], [0.02, 0.006, 0.02], () => brass, { rows: 2, cols: 8 });
  sweep(b, [[x, 0.375, z], [x, 0.43, z]], circleSec(0.026, 8), () => brass, { up: [1, 0, 0], round: 0.6, scale: (t) => 1 - 0.3 * t });
  blob(b, [x, 0.445, z], [0.03, 0.01, 0.03], () => iron, { rows: 2, cols: 8 });
  blob(g, [x, 0.405, z], [0.016, 0.026, 0.016], () => flame, { rows: 2, cols: 6 });
  blob(g, [x, 0.405, z], [0.008, 0.016, 0.008], () => flameC, { rows: 2, cols: 5 });
  return [x, 0.41, z];
}
const LARCH = [tones(0x4a5a2c, 0x86983c, 0xd6cc5c), tones(0x5c522a, 0xa4863a, 0xe8bc54), tones(0x3a5434, 0x6a8c46, 0xb4c862)];
const PINE = [tones(0x163832, 0x2f6446, 0x72a058), tones(0x183434, 0x2c5c50, 0x5e9070), tones(0x253a28, 0x46683a, 0x8ca24e)];
//                                  bush flowers tuft hedge fence store bed stones rock
const YARDS: YardStyle = { greens: PINE, blooms: [0xf4f0e4, 0xf2c84a, 0x9c8ce0, 0xe86a5c], rock: 0xa8a69e, home: [18, 26, 20, 7, 8, 9, 6, 4, 4], open: [18, 34, 40, 0, 0, 0, 0, 0, 8], groves: 0.22, single: [3, 5], own: yardThing };
/** Wind-blown mountain trees, leaning along +x with height: the conifer kind a pine of three rounded cloud-pads, the others round larches in their spring-to-autumn tones. */
function tree(b: Builder, kind: TreeKind, x: number, z: number, s: number, lod: number, seed = 1): void {
  const xf = b.xf, v = Math.max(0, seed - 1) % 3, lean = 0.12 + 0.06 * v;
  b.xf = (p) => xf([(p[0] + Math.max(0, p[1]) ** 2 * lean * 0.5) * s + x, p[1] * s, p[2] * s + z]);
  try {
    if (kind !== 'conifer') { broadleaf(b, { variant: v, lod, tones: LARCH[v]!, bark: timber }); return; }
    sweep(b, [[0, -0.02, 0], [0, 0.55, 0], [0, 1.05, 0]], circleSec(0.065, lod ? 5 : 8), (t) => mulc(timber, 0.7 + 0.2 * t), { up: [1, 0, 0], round: 0.3, scale: (t) => 1.3 - 0.8 * t });
    ([[0.55, 0.46], [0.9, 0.36], [1.22, 0.25]] as const).forEach(([y, r], k) => crown(b, [(k - 1) * 0.04 * (v - 1), y, 0], [r, r * 0.62, r], { seed: seed * 7 + k, lod, tones: PINE[v]!, lobes: 8, tufts: 30 }));
  } finally { b.xf = xf; }
}

const CANVAS = [col(0xd27a66), col(0xf2e8d0), col(0x6f97c2), col(0xe9c46a)], ROPE = col(0xb89a6a);
/** The yard things that are Cloudrest's own: a tethered balloon on its mooring, and a little sail mill with a wind chime under it. */
function yardThing(b: Builder, kind: number, v: number, lod: number): boolean {
  if (kind === YARD.store) {
    const y = 1.15 + 0.25 * v, r = 0.32, stripe = (j: number) => CANVAS[j % 2 ? 1 : v * 2]!;
    blob(b, [0, y, 0], [r, r * 1.08, r], (_i, j) => stripe(j), { rows: lod ? 4 : 7, cols: lod ? 8 : 12 });
    blob(b, [0, y - r * 1.08, 0], [0.07, 0.05, 0.07], () => stripe(1), { rows: 2, cols: 8 });
    blob(b, [0, y - r * 1.55, 0], [0.065, 0.055, 0.065], () => mulc(timber, 1.1), { rows: 3, cols: 8 });
    for (const sx of [-1, 1]) sweep(b, [[sx * 0.05, y - r * 1.5, 0], [sx * 0.13, y - r * 0.8, 0]], circleSec(0.006, 3), () => ROPE, { up: [0, 0, 1] });
    sweep(b, [[0.14, 0, 0.05], [0.07, y * 0.3, 0.02], [0, y - r * 1.6, 0]], circleSec(0.008, 3), () => ROPE, { up: [0, 0, 1] });
    sweep(b, [[0.14, -0.01, 0.05], [0.14, 0.09, 0.05]], circleSec(0.028, 6), () => timber, { up: [1, 0, 0], round: 0.5 });
  } else if (kind === YARD.hedge) {
    const h = 0.82, hub: V = [0, h, 0.05], L = 0.34;
    sweep(b, [[0, -0.01, 0], [0, h + 0.03, 0]], circleSec(0.03, lod ? 4 : 7), (t) => mulc(timber, 0.9 + 0.2 * t), { up: [1, 0, 0], round: 0.4, scale: (t) => 1.3 - 0.6 * t });
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * 6.2832 + 0.5, dx = Math.cos(a), dy = Math.sin(a), at = (l: number, w: number): V => [dx * l - dy * w, h + dy * l + dx * w, 0.06];
      sweep(b, [hub, at(L, 0)], circleSec(0.009, 3), () => timber, { up: [0, 0, 1] });
      sweep(b, [at(0.08, 0.045), at(L * 0.6, 0.085), at(L, 0.008)], circleSec(0.016, lod ? 3 : 4), () => CANVAS[v ? 2 : k % 2]!, { up: [0, 0, 1], scale: (t) => 2.6 - 1.6 * Math.abs(t - 0.5) * 2 });
    }
    blob(b, hub, [0.035, 0.035, 0.035], () => brass, { rows: 3, cols: 6 });
    if (!lod) { // the chime: a crossbar and four brass tubes of unequal length
      sweep(b, [[0, 0.5, 0], [0.16, 0.5, 0]], circleSec(0.009, 4), () => timber, { up: [0, 1, 0] });
      for (let k = 0; k < 4; k++) sweep(b, [[0.07 + k * 0.028, 0.48, 0], [0.07 + k * 0.028, 0.39 - 0.02 * (k % 3), 0]], circleSec(0.009, 5), () => brass, { up: [1, 0, 0] });
    }
  } else return false;
  return true;
}
/** A mooring cleat post in a bay's place: a short timber post with a brass cleat and a coil of rope (local frame x along the bay, z toward the road). */
function hitch(b: Builder, seed: number): void {
  sweep(b, [[0, -0.005, 0.02], [0, 0.1, 0.02]], circleSec(0.02, 7), (t) => mulc(timber, 0.9 + 0.2 * t), { up: [1, 0, 0], round: 0.5, scale: (t) => 1 - 0.1 * t });
  blob(b, [0, 0.105, 0.02], [0.034, 0.008, 0.01], () => brass, { rows: 2, cols: 7 });
  blob(b, [0.06 * (seed % 2 ? 1 : -1), 0.012, 0.03], [0.026, 0.012, 0.026], () => col(0xc9a66b), { rows: 2, cols: 8 });
}
export const props: PropKit = { ...bayProps, coats: coatsRGB, lamp, tree, hitch, yard: YARDS };
