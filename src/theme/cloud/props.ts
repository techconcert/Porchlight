// Cloudrest props (#164 phase 1): gas lamps on iron posts, wind-bent mountain pines, mooring cleats in place of painted bays; the rest is the Bay's garden and street furniture in their own colours.
import { Builder, V, col, mulc, circleSec, sweep, blob } from '../geo';
import type { PropKit, TreeKind } from '../types';
import { bayTheme } from '../bay';
import { conifer, tones } from '../foliage';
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
const YARDS: YardStyle = { greens: PINE, blooms: [0xf4f0e4, 0xf2c84a, 0x9c8ce0, 0xe86a5c], rock: 0xa8a69e, home: [18, 18, 20, 6, 12, 10, 8, 4, 8], open: [20, 18, 44, 0, 0, 0, 0, 0, 20], groves: 0.22 };
/** Wind-bent mountain trees, sheared along +x with height: the conifer kind is a pine, the others larches in their autumn-to-summer tones. */
function tree(b: Builder, kind: TreeKind, x: number, z: number, s: number, lod: number, seed = 1): void {
  const xf = b.xf, v = Math.max(0, seed - 1) % 3, lean = 0.2 + 0.08 * v, larch = kind !== 'conifer';
  b.xf = (p) => xf([(p[0] + Math.max(0, p[1]) ** 2 * lean * 0.5) * s + x, p[1] * s, p[2] * s + z]);
  try { conifer(b, { seed: 40 + v, lod, tones: (larch ? LARCH : PINE)[v]!, bark: timber, h: [1.5, 1.7, 1.3][v]!, r: larch ? [0.44, 0.38, 0.5][v]! : [0.5, 0.44, 0.56][v]!, tiers: [5, 6, 4][v]! }); } finally { b.xf = xf; }
}
/** A mooring cleat post in a bay's place: a short timber post with a brass cleat and a coil of rope (local frame x along the bay, z toward the road). */
function hitch(b: Builder, seed: number): void {
  sweep(b, [[0, -0.005, 0.02], [0, 0.1, 0.02]], circleSec(0.02, 7), (t) => mulc(timber, 0.9 + 0.2 * t), { up: [1, 0, 0], round: 0.5, scale: (t) => 1 - 0.1 * t });
  blob(b, [0, 0.105, 0.02], [0.034, 0.008, 0.01], () => brass, { rows: 2, cols: 7 });
  blob(b, [0.06 * (seed % 2 ? 1 : -1), 0.012, 0.03], [0.026, 0.012, 0.026], () => col(0xc9a66b), { rows: 2, cols: 8 });
}
export const props: PropKit = { ...bayProps, coats: coatsRGB, lamp, tree, hitch, yard: YARDS };
