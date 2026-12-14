// Lantern Valley trees (#146): conifer -> Japanese black pine (a twisted leaning trunk under flat layered cloud pads), round -> maple (a rounded crown of green lumps that the season tints red and orange in autumn;
// every fourth one is a clump of bamboo instead), blossom -> the Bay's cherry. Same local units as the Bay's tree (about 1.5 tall at s = 1), so placement is unchanged.
import { Builder, V, blob, circleSec, col, mixc, mulc, rnd, sweep } from '../geo';
import { tree as bayTree } from '../bay/props';
import type { TreeKind } from '../types';

const BARK = col(0x4e3a2c), BARK_D = col(0x3a2c22), PINE = [col(0x2f5a3c), col(0x3a6a44), col(0x274d34)], MAPLE = [col(0x4f8a3a), col(0x62a047), col(0x78b250)], CANE = col(0x8fb04e), CANE_D = col(0x6f9038), BAMB_LEAF = col(0x66a63e);

/** A flat cloud pad of needles: a wide squashed blob with a slightly lighter crown. */
function pad(b: Builder, c: V, r: number, k: number, lod: number): void {
  blob(b, c, [r, r * 0.3, r * 0.82], (i) => mulc(PINE[k % 3]!, 0.8 + 0.28 * (1 - i / 3)), { rows: lod ? 2 : 3, cols: lod ? 8 : 11 });
}

function bamboo(b: Builder, lod: number, seed: number): void {
  const n = lod ? 4 : 7;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd(seed, i), d = 0.05 + 0.1 * rnd(seed, i, 1), h = 1.0 + 0.55 * rnd(seed, i, 2), lean = 0.12 * (rnd(seed, i, 3) - 0.3);
    const x = Math.cos(a) * d, z = Math.sin(a) * d, dx = Math.cos(a) * lean, dz = Math.sin(a) * lean;
    sweep(b, [[x, -0.02, z], [x + dx * 0.5, h * 0.5, z + dz * 0.5], [x + dx, h, z + dz]], circleSec(0.028, lod ? 4 : 6), (t) => mixc(CANE, CANE_D, 0.5 * ((Math.floor(t * 9) & 1) ? 1 : 0.3)), { up: [1, 0, 0], round: 0.3, scale: (t) => 1 - 0.35 * t, full: lod === 0 });
    blob(b, [x + dx, h - 0.05, z + dz], [0.17, 0.13, 0.17], (j) => mulc(BAMB_LEAF, 0.85 + 0.2 * (1 - j / 3)), { rows: lod ? 2 : 3, cols: lod ? 6 : 8 });
    if (!lod) blob(b, [x + dx * 0.8, h * 0.62, z + dz * 0.8], [0.11, 0.08, 0.11], () => BAMB_LEAF, { rows: 2, cols: 6 });
  }
}

export function tree(b: Builder, kind: TreeKind, x: number, z: number, s: number, lod: number, seed = 1): void {
  if (kind === 'blossom') { bayTree(b, kind, x, z, s, lod, seed); return; }
  const xf = b.xf;
  b.xf = (p) => xf([p[0] * s + x, p[1] * s, p[2] * s + z]);
  try {
    if (kind === 'conifer') {
      const lean = 0.16 * (rnd(seed, 1) - 0.5) * 2, top = 1.12;
      if (lod === 2) { sweep(b, [[0, 0.0, 0], [lean, 0.6, 0]], circleSec(0.05, 5), () => BARK, { up: [1, 0, 0] }); blob(b, [lean, 1.0, 0], [0.55, 0.26, 0.46], () => PINE[1]!, { rows: 3, cols: 9 }); return; }
      // a twisted trunk (an S bend), three branches each ending in a pad, a crown pad on top
      const np = lod ? 4 : 7, path: V[] = Array.from({ length: np }, (_, i) => { const t = i / (np - 1); return [lean * t + 0.07 * Math.sin(t * 5 + seed), -0.02 + top * 0.82 * t, 0.06 * Math.cos(t * 4 + seed)] as V; });
      sweep(b, path, circleSec(0.07, lod ? 5 : 8), (t) => mulc(mixc(BARK, BARK_D, 0.5 * t), 1 - 0.1 * t), { up: [1, 0, 0], round: 0.4, scale: (t) => 1.25 - 0.6 * t, full: lod === 0 });
      const pads: [number, number, number, number][] = [[-0.34, 0.55, 0.1, 0.34], [0.38, 0.72, -0.08, 0.36], [0.02, 0.9, 0.34, 0.32], [lean, top, 0.02, 0.4]];
      pads.forEach(([dx, y, dz, r], k) => {
        if (!lod && k < 3) sweep(b, [[lean * y / top, y - 0.14, 0], [dx * 0.6 + lean * y / top, y - 0.06, dz * 0.6], [dx, y - 0.02, dz]], circleSec(0.026, 5), () => BARK, { up: [0, 0, 1], scale: (t) => 1 - 0.4 * t });
        pad(b, [dx, y, dz], r, k, lod);
      });
      return;
    }
    // maple, or one time in four a bamboo clump
    if (Math.floor(seed) % 4 === 3) { bamboo(b, lod, seed); return; }
    const sec = lod ? 5 : 8;
    sweep(b, [[0, -0.02, 0], [0.03, 0.3, 0.01], [0, 0.55, 0]], circleSec(0.06, sec), (t) => mulc(BARK, 1 - 0.2 * t), { up: [1, 0, 0], round: 0.3, scale: (t) => 1.2 - 0.35 * t, full: lod === 0 });
    if (lod === 2) { blob(b, [0, 0.95, 0], [0.62, 0.5, 0.58], () => MAPLE[1]!, { rows: 4, cols: 12 }); return; }
    const lumps: [number, number, number, number][] = [[0, 0.95, 0, 0.5], [-0.36, 0.82, 0.12, 0.34], [0.38, 0.88, -0.08, 0.36], [0.04, 1.3, 0.04, 0.38], [0.1, 0.84, 0.38, 0.32], [-0.1, 1.04, -0.36, 0.34]];
    (lod ? lumps.slice(0, 4) : lumps).forEach(([dx, dy, dz, r], k) => blob(b, [dx, dy, dz], [r, r * 0.82, r], (i) => mulc(MAPLE[k % 3]!, 0.75 + 0.35 * (1 - i / (lod ? 4 : 8))), { rows: lod ? 3 : 6, cols: lod ? 8 : 10 }));
  } finally { b.xf = xf; }
}
