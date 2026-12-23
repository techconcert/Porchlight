// Small shared shapes of Lantern Valley's story props (R15 #225).
import { ball, rod, DARK, STONE, TAU } from '../wildwood/storykit';
import { col, mulc, type Builder } from '../geo';

export const LRED = col(0xd0402a), LGOLD = col(0xf2b83a), BAMBOO = col(0xc4ac5c);
/** A round ribbed paper lantern with dark caps and a tassel, glowing. */
export function lantern(b: Builder, x: number, y: number, z: number, s: number, lod: number, colour = LRED): void {
  b.glow = 0.4;
  ball(b, [x, y, z], [0.08 * s, 0.072 * s, 0.08 * s], colour, lod ? 5 : 8, lod ? 8 : 14);
  b.glow = 0;
  for (const d of [-1, 1]) ball(b, [x, y + d * 0.07 * s, z], [0.038 * s, 0.014 * s, 0.038 * s], DARK, 3, 8);
  if (lod < 2) { rod(b, [x, y + 0.075 * s, z], [x, y + 0.13 * s, z], 0.008 * s, DARK); rod(b, [x, y - 0.08 * s, z], [x, y - 0.14 * s, z], 0.022 * s, LGOLD, 0.4); }
}
/** A shallow garden pool: jade water in a rim of rounded stones. */
export function pool(b: Builder, x: number, z: number, rx: number, rz: number, lod: number): void {
  ball(b, [x, 0.012, z], [rx, 0.038, rz], col(0x3f7880), 4, lod === 2 ? 10 : 24);
  const n = lod === 2 ? 8 : 22;
  for (let k = 0; k < n; k++) { const a = (k / n) * TAU; ball(b, [x + Math.sin(a) * rx, 0.035, z + Math.cos(a) * rz], [(lod === 2 ? 0.2 : 0.1 + 0.018 * (k % 3)), 0.055 + 0.01 * (k % 2), 0.095], mulc(STONE, 0.86 + 0.1 * (k % 3)), lod ? 3 : 6, lod ? 5 : 9); }
}
