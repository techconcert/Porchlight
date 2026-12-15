// Cloudrest props (#164 phase 1): gas lamps on iron posts, wind-bent mountain pines, mooring cleats in place of painted bays; the rest is the Bay's garden and street furniture in their own colours.
import { Builder, V, col, mulc, circleSec, sweep, blob } from '../geo';
import type { PropKit, TreeKind } from '../types';
import { bayTheme } from '../bay';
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
/** The Bay's conifer, bent by the wind: sheared along +x with height, a touch smaller. Every tree kind is a pine here. */
function tree(b: Builder, _kind: TreeKind, x: number, z: number, s: number, lod: number, seed = 1): void {
  const xf = b.xf, lean = 0.18 + 0.1 * ((seed * 7919) % 5) / 5;
  b.xf = (p) => xf([p[0] + p[1] * p[1] * lean * 0.5, p[1], p[2]]);
  try { bayProps.tree(b, 'conifer', x, z, s * 0.95, lod, seed); } finally { b.xf = xf; }
}
/** A mooring cleat post in a bay's place: a short timber post with a brass cleat and a coil of rope (local frame x along the bay, z toward the road). */
function hitch(b: Builder, seed: number): void {
  sweep(b, [[0, -0.005, 0.02], [0, 0.1, 0.02]], circleSec(0.02, 7), (t) => mulc(timber, 0.9 + 0.2 * t), { up: [1, 0, 0], round: 0.5, scale: (t) => 1 - 0.1 * t });
  blob(b, [0, 0.105, 0.02], [0.034, 0.008, 0.01], () => brass, { rows: 2, cols: 7 });
  blob(b, [0.06 * (seed % 2 ? 1 : -1), 0.012, 0.03], [0.026, 0.012, 0.026], () => col(0xc9a66b), { rows: 2, cols: 8 });
}
export const props: PropKit = { ...bayProps, coats: coatsRGB, lamp, tree, hitch };
