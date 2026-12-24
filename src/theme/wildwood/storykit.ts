// Shared shapes of Wildwood's story props (R15 #221).
import { beam, blob, col, type Builder, type RGB, type V } from '../geo';

export const TAU = Math.PI * 2;
export const ball = (b: Builder, c: V, r: V | number, colour: RGB, rows = 4, cols = 8): void => { blob(b, c, typeof r === 'number' ? [r, r, r] : r, () => colour, { rows, cols }); };
export const rod = (b: Builder, a: V, z: V, w: number, colour: RGB, taper = 1): void => { beam(b, a, z, w, w, w * 0.45, () => colour, { scale: (t) => 1 + (taper - 1) * t, round: 0.9 }); };
export const icon = (d: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
export const RED = col(0xd0413a), CREAM = col(0xf6efdc), HONEY = col(0xf5ae22), DARK = col(0x241a14), WOOD = col(0x8a5a36), PALEWOOD = col(0xd2b488), EARTH = col(0x6a4e34), STONE = col(0xaaa398);
/** A toadstool: fat stem, domed cap with white spots. */
export function toadstool(b: Builder, x: number, z: number, s: number, lod: number, cap: RGB = RED): void {
  beam(b, [x, -0.01, z], [x, 0.13 * s, z], 0.075 * s, 0.075 * s, 0.035 * s, () => CREAM, { up: [0, 0, 1], scale: (t) => 1.2 - 0.4 * t });
  blob(b, [x, 0.15 * s, z], [0.13 * s, 0.085 * s, 0.13 * s], (i) => (i > (lod ? 3 : 6) ? CREAM : cap), { rows: lod ? 5 : 9, cols: lod ? 9 : 18 });
  if (lod < 2) for (let k = 0; k < 5; k++) { const a = k * 1.26 + x * 7, d = k ? 0.078 * s : 0; ball(b, [x + Math.cos(a) * d, (k ? 0.213 : 0.232) * s, z + Math.sin(a) * d], [0.024 * s, 0.012 * s, 0.024 * s], CREAM, 2, 5); }
}
/** An acorn standing on y. */
export function acorn(b: Builder, x: number, y: number, z: number, s: number): void {
  ball(b, [x, y + 0.035 * s, z], [0.032 * s, 0.04 * s, 0.032 * s], col(0xc88a40), 7, 12);
  ball(b, [x, y + 0.064 * s, z], [0.038 * s, 0.022 * s, 0.038 * s], col(0x6e4a28), 6, 12);
  rod(b, [x, y + 0.075 * s, z], [x + 0.012 * s, y + 0.1 * s, z], 0.012 * s, DARK);
}
