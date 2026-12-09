// Hearthmoor trees (R9-HM-04, #151 phase 2 part): the Bay's 'round' tree becomes an oak (broad, lumpy crown in deep greens on a thick short trunk), its 'blossom' tree an orchard tree (smaller round crown
// with tiny red and yellow fruit); the conifer stays. Same local units as the Bay's tree: about 1.5 tall at s = 1, canopy radius within the Bay's, so placement is unchanged.
import { Builder, V, blob, circleSec, col, mixc, mulc, rnd, sweep } from '../geo';
import type { TreeKind } from '../types';
import { tree as bayTree } from '../bay/props';

// Crown hues by tree: deep green, olive, yellow-green (an oak wood is never one green); an orchard in softer, lighter greens.
const OAKS = [[col(0x2f6a30), col(0x3d7c36), col(0x4f8c3c)], [col(0x4a6a2c), col(0x5a7a32), col(0x6c8a3a)], [col(0x5f7f2e), col(0x74903a), col(0x8aa046)]], ORCHARDS = [[col(0x58943c), col(0x6aa646), col(0x7cb752)], [col(0x6a9a44), col(0x7eac4e), col(0x92bc5a)]], BARK = col(0x6a4a30), BARK_D = col(0x4a3422);
const FRUIT = [col(0xc9382e), col(0xe5c248), col(0xd24a32)];

export function tree(b: Builder, kind: TreeKind, x: number, z: number, s: number, lod: number, seed = 1): void {
  if (kind === 'conifer') return bayTree(b, kind, x, z, s, lod, seed);
  const oak = kind === 'round', xf = b.xf;
  b.xf = (p) => xf([p[0] * s + x, p[1] * s, p[2] * s + z]);
  try {
    const pal = oak ? OAKS[seed % OAKS.length]! : ORCHARDS[seed % ORCHARDS.length]!, sides = lod ? 6 : 10;
    // trunk: thick and short on an oak (flared at the foot, two stout limbs under the crown), slim on an orchard tree
    const th = oak ? 0.5 : 0.42, tr = oak ? 0.11 : 0.055;
    sweep(b, [[0, -0.02, 0], [0.015, th * 0.5, 0.008], [0, th + 0.1, 0]], circleSec(tr, sides), (t) => mulc(mixc(BARK, BARK_D, 0.3 * t), 1 - 0.2 * t), { up: [1, 0, 0], round: 0.4, scale: (t) => (oak ? 1.45 - 0.7 * Math.min(1, t * 2.2) + 0.1 * t : 1.2 - 0.35 * t), full: lod === 0 });
    if (oak && lod === 0) for (const [dx, dz] of [[-0.2, 0.08], [0.18, -0.1]] as const) sweep(b, [[0, th, 0], [dx * 0.6, th + 0.16, dz * 0.6], [dx, th + 0.3, dz]], circleSec(0.045, 6), (t) => mulc(BARK, 0.95 - 0.1 * t), { up: [0, 0, 1], round: 0.4, scale: (t) => 1 - 0.35 * t, full: true });
    // crown: overlapping lumps, broad and low on an oak, a round head on an orchard tree
    const j = (n: number, a = 0.07) => (rnd(seed, n, 9) - 0.5) * 2 * a; // a little jitter per tree so no two crowns are the same
    const lumps: [number, number, number, number][] = oak
      ? [[0, 0.95, 0, 0.52], [-0.46 + j(1), 0.82, 0.14 + j(2), 0.42], [0.48 + j(3), 0.86, -0.1 + j(4), 0.44], [-0.12, 1.2, 0.04, 0.44], [0.2, 1.12, 0.4, 0.4], [-0.2, 0.94, -0.42, 0.42], [0.36, 1.02, -0.38, 0.36], [-0.38, 1.08, 0.38, 0.32], [0.05 + j(5), 1.38, -0.05, 0.3], [-0.55, 0.98, -0.2, 0.26], [0.58, 1.0, 0.24, 0.26]]
      : [[0, 0.92, 0, 0.44], [-0.24, 0.8, 0.1, 0.32], [0.26, 0.84, -0.06, 0.32], [0.04, 1.18, 0.02, 0.32], [0.06, 0.82, 0.28, 0.28], [-0.06, 0.96, -0.3, 0.26]];
    if (lod === 2) { blob(b, [0, 0.98, 0], oak ? [0.78, 0.5, 0.74] : [0.52, 0.46, 0.5], (i) => mulc(pal[1]!, 0.8 + 0.25 * (1 - i / 3)), { rows: 3, cols: 10 }); return; }
    const use = lod ? lumps.slice(0, oak ? 7 : 4) : lumps, rows = lod ? 5 : 8, cols = lod ? 10 : 16;
    use.forEach(([dx, dy, dz, r], k) => blob(b, [dx, dy, dz], [r, r * 0.8, r], (i) => mulc(mixc(pal[k % 3]!, pal[(k + 1) % 3]!, 0.3), 0.84 + 0.22 * (1 - i / rows) + 0.04 * rnd(seed, k)), { rows, cols }));
    if (!oak && lod < 2) {
      // fruit: small round dots over the crown
      const nf = lod ? 6 : 16;
      for (let k = 0; k < nf; k++) {
        const a = rnd(seed, k, 1) * Math.PI * 2, el = 0.1 + rnd(seed, k, 2) * 1.1, L = use[k % use.length]!, rr = L[3] * 0.96;
        const n: V = [Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)];
        blob(b, [L[0] + n[0] * rr, L[1] + n[1] * rr * 0.8, L[2] + n[2] * rr], [0.04, 0.04, 0.04], () => FRUIT[Math.floor(rnd(seed, k, 3) * 3)]!, { rows: 2, cols: 5 });
      }
    }
  } finally { b.xf = xf; }
}
