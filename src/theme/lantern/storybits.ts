// Small shared shapes of Lantern Valley's story props (R15 #225).
import { ball, rod, DARK, STONE, TAU } from '../wildwood/storykit';
import { circleSec, col, mulc, sweep, type Builder, type RGB, type V } from '../geo';

export const LRED = col(0xd0402a), LGOLD = col(0xf2b83a), BAMBOO = col(0xc4ac5c);
/** A rod near at hand; a plain few-sided stick further off (the town is close to its triangle limit). */
export function stick(b: Builder, a: V, z: V, w: number, colour: RGB, lod: number, taper = 1): void {
  if (lod === 0) rod(b, a, z, w, colour, taper);
  else sweep(b, [a, z], circleSec(w * 0.55, lod === 1 ? 4 : 3), () => colour, { up: [1, 0, 0], round: 0, scale: (t) => 1 + (taper - 1) * t });
}
/** A round ribbed paper lantern with dark caps and a tassel, glowing. */
export function lantern(b: Builder, x: number, y: number, z: number, s: number, lod: number, colour = LRED): void {
  b.glow = 0.4;
  ball(b, [x, y, z], [0.08 * s, 0.072 * s, 0.08 * s], colour, [8, 3, 2][lod]!, [14, 6, 5][lod]!);
  b.glow = 0;
  if (lod < 2) {
    for (const d of [-1, 1]) ball(b, [x, y + d * 0.07 * s, z], [0.038 * s, 0.014 * s, 0.038 * s], DARK, lod ? 2 : 3, lod ? 5 : 8);
    stick(b, [x, y + 0.075 * s, z], [x, y + 0.13 * s, z], 0.008 * s, DARK, lod); stick(b, [x, y - 0.08 * s, z], [x, y - 0.14 * s, z], 0.022 * s, LGOLD, lod, 0.4);
  }
}
/** A shallow garden pool: jade water in a rim of rounded stones. */
export function pool(b: Builder, x: number, z: number, rx: number, rz: number, lod: number): void {
  ball(b, [x, 0.012, z], [rx, 0.038, rz], col(0x3f7880), lod ? 2 : 3, [20, 12, 8][lod]!);
  const n = [18, 12, 7][lod]!;
  for (let k = 0; k < n; k++) { const a = (k / n) * TAU; ball(b, [x + Math.sin(a) * rx, 0.035, z + Math.cos(a) * rz], [[0.11 + 0.018 * (k % 3), 0.18, 0.24][lod]!, 0.055 + 0.01 * (k % 2), 0.095], mulc(STONE, 0.86 + 0.1 * (k % 3)), [4, 2, 2][lod]!, [8, 5, 4][lod]!); }
}
