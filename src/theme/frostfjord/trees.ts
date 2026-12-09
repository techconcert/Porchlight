// Frostfjord trees (R10 FF-D17): dark drooping firs in five flared tiers (the season shader lays snow on the boughs), and slim white birches with sparse yellow-green crowns. The engine's three tree kinds map to:
// round -> birch, conifer -> fir, blossom -> a smaller second birch. Same builder contract as the Bay's (src/theme/bay/props.ts); about 1.5 tall at s = 1.
import { Builder, col, mulc, mixc, rnd, circleSec, sweep, blob } from '../geo';
import type { TreeKind } from '../types';

const FIR = col(0x27493a), FIR_L = col(0x3f6e55), TRUNK = col(0x4a3a2c), BARK = col(0xe9e5da), MARK = col(0x3a342e), LEAF = col(0x90a862), LEAF_L = col(0xb4bf74);

export function tree(b: Builder, kind: TreeKind, x: number, z: number, s: number, lod: number, seed = 1): void {
  const xf = b.xf;
  b.xf = (p) => xf([p[0] * s + x, p[1] * s, p[2] * s + z]);
  try {
    if (kind === 'conifer') {
      if (lod === 2) { sweep(b, [[0, 0.1, 0], [0, 1.65, 0]], circleSec(0.34, 6), (t) => mixc(FIR, FIR_L, t * 0.8), { up: [1, 0, 0], round: 0.1, scale: (t) => Math.max(0.04, 1 - t * 0.95) }); return; }
      sweep(b, [[0, -0.02, 0], [0, 0.3, 0]], circleSec(0.05, lod ? 5 : 7), () => TRUNK, { up: [1, 0, 0], round: 0.3, full: lod === 0 });
      const tiers = lod ? 4 : 5;
      for (let k = 0; k < tiers; k++) {
        const y0 = 0.2 + k * (lod ? 0.33 : 0.27), r = (0.5 - k * (lod ? 0.1 : 0.085)) * (0.94 + 0.12 * rnd(seed, k)), hgt = lod ? 0.5 : 0.42;
        // each tier droops: wide at the bough tips, a soft curved flank to a pointed top
        sweep(b, [[0, y0, 0], [0, y0 + hgt * 0.4, 0], [0, y0 + hgt, 0]], circleSec(r, lod ? 8 : 12), (t) => mulc(mixc(FIR, FIR_L, 0.15 + 0.7 * t + 0.1 * rnd(seed, k)), 0.72 + 0.3 * t), { up: [1, 0, 0], round: 0.5, full: lod === 0, scale: (t) => Math.max(0.05, (1 - t) ** 1.15 * (t < 0.1 ? 0.88 + t : 1)) });
      }
      return;
    }
    // birch
    const sm = kind === 'blossom' ? 0.82 : 1;
    const h = (lod === 2 ? 0.9 : 1.1) * sm;
    sweep(b, [[0, -0.02, 0], [0.02 * sm, h * 0.5, 0.012], [0, h, 0]], circleSec(0.035, lod ? 5 : 6), (t) => (Math.sin(t * 46 + seed) > 0.82 ? MARK : BARK), { up: [1, 0, 0], round: 0.25, scale: (t) => 1 - 0.4 * t, full: lod === 0 });
    const lumps: [number, number, number, number][] = [[0, h + 0.2, 0, 0.3], [-0.2, h + 0.05, 0.1, 0.22], [0.2, h + 0.1, -0.08, 0.24], [0.04, h + 0.42, 0.02, 0.2], [0.06, h - 0.02, 0.22, 0.2]];
    (lod === 2 ? lumps.slice(0, 2) : lod ? lumps.slice(0, 4) : lumps).forEach(([dx, dy, dz, r], k) => blob(b, [dx * sm, dy, dz * sm], [r * sm, r * 0.8 * sm, r * sm], (i) => mulc(mixc(LEAF, LEAF_L, 0.3 + 0.2 * rnd(seed, k)), 0.75 + 0.35 * (1 - i / 6)), { rows: lod ? 4 : 6, cols: lod ? 8 : 12 }));
  } finally { b.xf = xf; }
}
export type { Builder };
