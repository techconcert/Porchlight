// Palm Oasis trees (#156 first pass): the engine's three tree kinds map to: round -> a tall date palm (slim curved ringed trunk, an arching crown of fronds, a hanging bunch of dates), blossom -> a smaller young date palm,
// conifer -> an acacia (a flat umbrella crown on a leaning trunk; a desert tree needs no water). Same local units as the Bay's tree: about 1.5 tall at s = 1, canopy radius within the Bay's, so placement is unchanged.
import { Builder, V, blob, circleSec, col, mixc, mulc, rnd, roundRect, sweep } from '../geo';
import type { TreeKind } from '../types';
import { crown, tones } from '../foliage';
import type { YardStyle } from '../yard';

const TRUNK = col(0x9a7650), TRUNK_D = col(0x6a4a2c), FROND = [col(0x4f7c3a), col(0x6a9444), col(0x86a84e)], FROND_D = col(0x4a6230), DATES = col(0xd08a3a), DATES_D = col(0xa8522a);
const ACACIA = [tones(0x42542c, 0x748840, 0xb8bc62), tones(0x4c5428, 0x86863a, 0xc8b860), tones(0x34502e, 0x5e8240, 0x9cb85c)];

//                                  bush flowers tuft hedge fence store bed stones rock
export const YARDS: YardStyle = { greens: ACACIA, blooms: [0xd8487c, 0xf08a3c, 0xf8e8c8], rock: 0xc2a57c, home: [22, 14, 14, 10, 8, 12, 22, 4, 4], open: [24, 6, 30, 4, 0, 0, 14, 0, 24], groves: 0.2 };

/** A frond: a flat blade arching out from the crown at angle `a`, drooping at the tip; its cross-section is a thin round-edged strip so it reads as a leaf, not a stick. */
function frond(b: Builder, base: V, a: number, len: number, rise: number, c: [number, number, number], lod: number): void {
  const n = lod >= 3 ? 2 : lod >= 2 ? 4 : lod ? 8 : 14, pts: V[] = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, r = len * t;
    return [base[0] + Math.cos(a) * r, base[1] + rise * Math.sin(Math.PI * 0.62 * t) * 1 - len * 0.34 * t * t, base[2] + Math.sin(a) * r] as V;
  });
  const was = b.leaf; b.leaf = 1;
  const w = 0.34 * len * 0.6, sec = lod >= 3 ? circleSec(1, 3).map(([x, y]) => [-y * w * 0.58, x * 0.012] as [number, number]) : roundRect(w, 0.014, 0.006, 1); // (lean: a three-sided blade)
  sweep(b, pts, sec, (t) => mulc(c, 0.85 + 0.4 * t), { up: [0, 1, 0], round: 0.3, scale: (t) => Math.max(0.08, Math.sin(Math.PI * (0.12 + 0.86 * t))) * (lod < 2 && Math.round(t * n) % 2 ? 0.55 : 1) }); // (a serrated blade)
  b.leaf = was;
}

export function tree(b: Builder, kind: TreeKind, x: number, z: number, s: number, lod: number, seed = 1): void {
  const xf = b.xf;
  b.xf = (p) => xf([p[0] * s + x, p[1] * s, p[2] * s + z]);
  try {
    const v = Math.max(0, seed - 1) % 3;
    if (kind === 'conifer') {
      // acacia: a leaning trunk forking under a wide flat crown in two layers
      const lean = [0.16, -0.14, 0.05][v]!;
      sweep(b, [[0, -0.02, 0], [0, 0.07, 0], [lean * 0.5, 0.45, 0], [lean, 0.82, 0.03]], circleSec(0.065, lod ? 5 : 8), (t) => mulc(TRUNK_D, 0.85 + 0.35 * t), { up: [1, 0, 0], round: 0.4, scale: (t) => (t < 0.05 ? 1.9 : 1.2 - 0.5 * t) });
      for (const sg of [-1, 1]) sweep(b, [[lean * 0.5, 0.45, 0], [lean + sg * 0.2, 0.72, sg * 0.1], [lean + sg * 0.34, 0.94, sg * 0.12]], circleSec(0.032, lod ? 4 : 6), () => TRUNK_D, { up: [0, 0, 1], scale: (t) => 1 - 0.4 * t });
      crown(b, [lean - 0.08, 1.0, 0.03], [0.68, 0.2, 0.6], { seed: 21 + v, lod, tones: ACACIA[v]!, lobes: 14, tufts: 60 });
      crown(b, [lean + 0.24, 1.16, -0.06], [0.38, 0.15, 0.36], { seed: 24 + v, lod, tones: ACACIA[v]!, lobes: 9, tufts: 30 });
      return;
    }
    const big = kind === 'round', h = big ? [1.45, 1.7, 1.25][v]! : 0.85, lean = (rnd(seed, 2) - 0.5) * 0.3, sides = lod >= 3 ? 4 : lod ? 5 : 8;
    // trunk: a slim curved column, faint rings (alternating shade bands), thicker at the foot
    const rings = lod >= 3 ? 3 : lod ? 5 : 11;
    const path: V[] = Array.from({ length: rings + 1 }, (_, i) => { const t = i / rings; return [lean * t * t, -0.02 + (h + 0.02) * t, 0.04 * Math.sin(t * 2.2 + seed)] as V; });
    sweep(b, path, circleSec(0.062, sides), (t) => mulc(mixc(TRUNK, TRUNK_D, 0.4 * t), Math.floor(t * rings) % 2 ? 0.88 : 1.04), { up: [1, 0, 0], round: 0.5, scale: (t) => 1.35 - 0.55 * t, full: lod === 0 });
    const top: V = [lean, h, 0.04 * Math.sin(2.2 + seed)];
    // crown: fronds in two rings (the upper ones stand up, the lower droop), a boss of leaf bases, a hanging bunch of dates
    const nf = lod >= 2 ? 9 : lod ? 13 : big ? 19 : 14, len = big ? 0.92 : 0.66;
    blob(b, [top[0], top[1] + 0.02, top[2]], [0.09, 0.07, 0.09], () => FROND_D, { rows: 2, cols: 7 });
    for (let i = 0; i < nf; i++) {
      // (three tiers: upright young fronds, the spread ones, and the old ones hanging)
      const a = i * 2.39996 + rnd(seed, i) * 0.4, tier = i % 3;
      frond(b, [top[0], top[1] + [0.07, 0.02, -0.01][tier]!, top[2]], a, len * [0.72, 1, 0.9][tier]!, [0.46, 0.26, 0.08][tier]!, FROND[tier === 0 ? 2 : (i + seed) % 2]!, lod);
    }
    if (!lod) for (let k = 0; k < 2; k++) {
      const a = 1.2 + k * 2.6 + rnd(seed, 9) * 2;
      blob(b, [top[0] + Math.cos(a) * 0.06, top[1] - 0.08, top[2] + Math.sin(a) * 0.06], [0.05, 0.075, 0.05], (i) => mulc(i % 2 ? DATES : DATES_D, 0.9 + 0.1 * (1 - i / 3)), { rows: 3, cols: 7 });
    }
  } finally { b.xf = xf; }
}
