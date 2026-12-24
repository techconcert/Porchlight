// Small shared shapes of Lantern Valley's story props (R15 #225).
import { lump } from '../wildwood/flora';
import { ball, rod, DARK, STONE, TAU } from '../wildwood/storykit';
import { circleSec, col, mixc, mulc, sweep, type Builder, type RGB, type V } from '../geo';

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
/** A shallow garden pool: deep jade in the middle, clearer at the margin, with soft streaks of sky on it; rough stones of all sizes half sunk round it, some in the water, some in the grass. */
export function pool(b: Builder, x: number, z: number, rx: number, rz: number, lod: number): void {
  const n = [32, 20, 8][lod]!, ring = (k: number, y: number): V[] => Array.from({ length: n + 1 }, (_, j): V => { const a = (j / n) * TAU; return [x + Math.sin(a) * rx * k, y, z + Math.cos(a) * rz * k]; });
  const tones = [0x1d4a60, 0x245a6c, 0x37767e, 0x5a9a98, 0x86b8a8].map((c) => col(c));
  b.add([ring(0.001, 0.048), ring(0.4, 0.048), ring(0.68, 0.048), ring(0.88, 0.047), ring(1.02, 0.01)], (i) => tones[i]!, { out: [0, 1, 0], group: 'water' });
  // highlights: thin crescents, thick in the middle and fading into the water at both ends
  if (lod < 2) for (const [dx, dz, r, a0, w] of [[-0.25, -0.2, 0.32, 3.4, 0.022], [-0.15, -0.1, 0.17, 3.6, 0.014], [0.3, 0.22, 0.26, 0.5, 0.018], [0.34, -0.3, 0.14, 2.2, 0.011], [-0.38, 0.3, 0.12, 4.9, 0.01]] as const) {
    const arc = (grow: number): V[] => Array.from({ length: 8 }, (_, i): V => { const u = i / 7, a = a0 + u * 1.3, q = r + grow * w * Math.sin(u * Math.PI); return [x + dx * rx + Math.sin(a) * q, 0.0495, z + dz * rz + Math.cos(a) * q * (rz / rx)]; });
    b.add([arc(0), arc(1)], (_i, j) => mixc(tones[2]!, col(0xd8f0e8), Math.sin((j / 7) * Math.PI) * 0.85), { out: [0, 1, 0] });
  }
  const m = [17, 11, 7][lod]!, rnd = (i: number) => (((Math.sin(i * 91.7 + rx * 37) * 43758.5) % 1) + 1) % 1;
  for (let k = 0; k < m; k++) {
    const a = ((k + 0.5 * (rnd(k) - 0.5)) / m) * TAU, q = 0.96 + 0.14 * rnd(k + 40), big = rnd(k + 80) ** 1.5;
    const sx = (0.075 + 0.11 * big) * [1, 1.35, 2][lod]!, sz = 0.06 + 0.065 * rnd(k + 120), h = 0.035 + 0.05 * big;
    // (the long side lies along the bank, a little askew)
    const t = a + (rnd(k + 160) - 0.5) * 0.9, c: V = [x + Math.sin(a) * rx * q, 0.026 - 0.012 * rnd(k + 200), z + Math.cos(a) * rz * q], xf = b.xf, cs = Math.cos(t), sn = Math.sin(t);
    b.xf = (p: V) => xf([c[0] + (p[0] - c[0]) * cs + (p[2] - c[2]) * sn, p[1], c[2] - (p[0] - c[0]) * sn + (p[2] - c[2]) * cs]);
    lump(b, c, [sx, h, sz], mulc(mixc(STONE, col(0x7c8478), rnd(k + 240)), 0.8 + 0.3 * rnd(k + 280)), { seed: k + 3, amp: 0.3, rows: [4, 3, 2][lod]!, cols: [9, 6, 4][lod]! });
    b.xf = xf;
  }
}
