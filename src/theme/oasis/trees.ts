// Palm Oasis trees (#156 first pass): the engine's three tree kinds map to: round -> a tall date palm (slim curved ringed trunk, an arching crown of fronds, a hanging bunch of dates), blossom -> a smaller young date palm,
// conifer -> an acacia (a flat umbrella crown on a leaning trunk; a desert tree needs no water). Same local units as the Bay's tree: about 1.5 tall at s = 1, canopy radius within the Bay's, so placement is unchanged.
import { Builder, V, blob, circleSec, col, mixc, mulc, rnd, roundRect, sweep } from '../geo';
import type { TreeKind } from '../types';

const TRUNK = col(0x8a6a44), TRUNK_D = col(0x6a4a2c), FROND = [col(0x5f7a3c), col(0x6f8a46), col(0x7a9650)], FROND_D = col(0x4a6230), DATES = col(0xb7573a), DATES_D = col(0x8a3a24), ACACIA = [col(0x7a8a46), col(0x8a9a52), col(0x6a7a3c)];

/** A frond: a flat blade arching out from the crown at angle `a`, drooping at the tip; its cross-section is a thin round-edged strip so it reads as a leaf, not a stick. */
function frond(b: Builder, base: V, a: number, len: number, rise: number, c: [number, number, number], lod: number): void {
  const n = lod ? 3 : 5, pts: V[] = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, r = len * t;
    return [base[0] + Math.cos(a) * r, base[1] + rise * Math.sin(Math.PI * 0.62 * t) * 1 - len * 0.34 * t * t, base[2] + Math.sin(a) * r] as V;
  });
  sweep(b, pts, roundRect(0.075 * len * 0.6, 0.012, 0.005, 1), (t) => mulc(c, 1.12 - 0.3 * t), { up: [0, 1, 0], round: 0.3, scale: (t) => Math.max(0.12, Math.sin(Math.PI * Math.min(1, 0.18 + 0.82 * (1 - t) * 1.0)) * 1.05) });
}

export function tree(b: Builder, kind: TreeKind, x: number, z: number, s: number, lod: number, seed = 1): void {
  const xf = b.xf;
  b.xf = (p) => xf([p[0] * s + x, p[1] * s, p[2] * s + z]);
  try {
    if (kind === 'conifer') {
      // acacia: a leaning trunk with two limbs under a wide flat crown of small lumps
      const sides = lod ? 5 : 7, lean = 0.12 * (rnd(seed, 1) - 0.5) * 2;
      sweep(b, [[0, -0.02, 0], [lean * 0.5, 0.45, 0], [lean, 0.8, 0.03]], circleSec(0.07, sides), (t) => mulc(TRUNK_D, 1 - 0.1 * t), { up: [1, 0, 0], round: 0.4, scale: (t) => 1.25 - 0.55 * t, full: lod === 0 });
      if (lod === 2) { blob(b, [lean, 0.95, 0.03], [0.7, 0.2, 0.62], () => ACACIA[1]!, { rows: 3, cols: 9 }); return; }
      const lumps: [number, number, number, number][] = [[0, 0, 0, 0.42], [-0.44, -0.04, 0.1, 0.32], [0.46, -0.06, -0.08, 0.34], [0.1, 0.02, 0.4, 0.3], [-0.12, 0.0, -0.4, 0.3], [0.3, 0.04, -0.36, 0.26], [-0.34, 0.02, 0.36, 0.26]];
      (lod ? lumps.slice(0, 4) : lumps).forEach(([dx, dy, dz, r], k) => blob(b, [lean + dx, 0.95 + dy, 0.03 + dz], [r, r * 0.4, r], (i) => mulc(ACACIA[k % 3]!, 0.84 + 0.2 * (1 - i / 3)), { rows: lod ? 2 : 3, cols: lod ? 8 : 12 }));
      return;
    }
    const big = kind === 'round', h = big ? 1.1 : 0.78, lean = (rnd(seed, 2) - 0.5) * 0.3, sides = lod ? 5 : 8;
    // trunk: a slim curved column, faint rings (alternating shade bands), thicker at the foot
    const rings = lod ? 5 : 11;
    const path: V[] = Array.from({ length: rings + 1 }, (_, i) => { const t = i / rings; return [lean * t * t, -0.02 + (h + 0.02) * t, 0.04 * Math.sin(t * 2.2 + seed)] as V; });
    sweep(b, path, circleSec(0.062, sides), (t) => mulc(mixc(TRUNK, TRUNK_D, 0.4 * t), Math.floor(t * rings) % 2 ? 0.88 : 1.04), { up: [1, 0, 0], round: 0.5, scale: (t) => 1.35 - 0.55 * t, full: lod === 0 });
    const top: V = [lean, h, 0.04 * Math.sin(2.2 + seed)];
    if (lod === 2) { blob(b, [top[0], top[1] + 0.02, top[2]], [big ? 0.72 : 0.55, 0.16, big ? 0.72 : 0.55], () => FROND[1]!, { rows: 2, cols: 8 }); return; }
    // crown: fronds in two rings (the upper ones stand up, the lower droop), a boss of leaf bases, a hanging bunch of dates
    const nf = lod ? 7 : big ? 12 : 9, len = big ? 0.78 : 0.58;
    blob(b, [top[0], top[1] + 0.02, top[2]], [0.09, 0.07, 0.09], () => FROND_D, { rows: 2, cols: 7 });
    for (let i = 0; i < nf; i++) {
      const a = (i / nf) * Math.PI * 2 + rnd(seed, i) * 0.4, up = i % 2 === 0;
      frond(b, [top[0], top[1] + (up ? 0.05 : 0.0), top[2]], a, len * (up ? 0.9 : 1), up ? 0.3 : 0.14, FROND[(i + seed) % 3]!, lod);
    }
    if (!lod) for (let k = 0; k < 2; k++) {
      const a = 1.2 + k * 2.6 + rnd(seed, 9) * 2;
      blob(b, [top[0] + Math.cos(a) * 0.06, top[1] - 0.08, top[2] + Math.sin(a) * 0.06], [0.05, 0.075, 0.05], (i) => mulc(i % 2 ? DATES : DATES_D, 0.9 + 0.1 * (1 - i / 3)), { rows: 3, cols: 7 });
    }
  } finally { b.xf = xf; }
}
