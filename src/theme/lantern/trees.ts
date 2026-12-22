// Lantern Valley trees: conifer -> Japanese black pine (a twisted leaning trunk under flat layered cloud pads), round -> maple (green to red), or a clump of bamboo for the third shape, blossom -> the Bay's cherry.
// Same local units as the Bay's tree (about 1.5 tall at s = 1), so placement is unchanged.
import { Builder, V, circleSec, col, mixc, mulc, rnd, sweep } from '../geo';
import { broadleaf, crown, tones, tuft } from '../foliage';
import { tree as bayTree } from '../bay/props';
import type { YardStyle } from '../yard';
import type { TreeKind } from '../types';

const BARK = col(0x5a4434), BARK_D = col(0x3a2c22), CANE = col(0x9cb85a), CANE_D = col(0x6f9038);
const PINE = [tones(0x163430, 0x2f5c40, 0x6a9450), tones(0x14302c, 0x2a5444, 0x58845a), tones(0x223826, 0x43663a, 0x849a50)];
const MAPLE = [tones(0x6e2a26, 0xb4432e, 0xee8244), tones(0x34582e, 0x679240, 0xb4c856)], BAMBOO = col(0x78b446);

//                                  bush flowers tuft hedge fence store bed stones rock
export const YARDS: YardStyle = { greens: PINE, blooms: [0xf6b8cc, 0xfff0f2, 0xe86a7c], rock: 0x86887e, home: [24, 14, 14, 14, 8, 8, 6, 10, 7], open: [24, 10, 42, 0, 0, 0, 0, 0, 20], groves: 0.3 };

function bamboo(b: Builder, lod: number, seed: number): void {
  const n = lod >= 2 ? 5 : 8;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd(seed, i), d = 0.06 + 0.12 * rnd(seed, i, 1), h = 1.1 + 0.55 * rnd(seed, i, 2), lean = 0.14 * (rnd(seed, i, 3) - 0.3);
    const x = Math.cos(a) * d, z = Math.sin(a) * d, dx = Math.cos(a) * lean, dz = Math.sin(a) * lean;
    sweep(b, [[x, -0.02, z], [x + dx * 0.5, h * 0.5, z + dz * 0.5], [x + dx, h, z + dz]], circleSec(0.024, lod ? 4 : 6), (t) => mixc(CANE, CANE_D, (Math.floor(t * 9) & 1) * 0.6), { up: [1, 0, 0], round: 0.3, scale: (t) => 1 - 0.35 * t });
    // sprays of long leaves down the upper half
    const sprays = lod >= 2 ? 5 : lod ? 9 : 18, was = b.leaf; b.leaf = 1;
    for (let k = 0; k < sprays; k++) {
      const t = 0.5 + 0.55 * (k / sprays), q = k * 2.4 + i, nrm: V = [Math.cos(q), 0.35, Math.sin(q)];
      tuft(b, [x + dx * t, h * Math.min(1.02, t), z + dz * t], nrm, (lod >= 2 ? 0.24 : lod ? 0.2 : 0.16) * (1.1 - 0.3 * t), mulc(BAMBOO, 0.75 + 0.45 * t));
    }
    b.leaf = was;
  }
}

export function tree(b: Builder, kind: TreeKind, x: number, z: number, s: number, lod: number, seed = 1): void {
  if (kind === 'blossom') { bayTree(b, kind, x, z, s, lod, seed); return; }
  const xf = b.xf, v = Math.max(0, seed - 1) % 3;
  b.xf = (p) => xf([p[0] * s + x, p[1] * s, p[2] * s + z]);
  try {
    if (kind === 'round') { if (v === 2) bamboo(b, lod, seed); else broadleaf(b, { variant: v * 2, lod, tones: MAPLE[v]!, bark: BARK }); return; }
    // pine: a twisted trunk (an S bend), three branches each ending in a pad, a crown pad on top
    const lean = [0.18, -0.12, 0.06][v]!, top = [1.18, 1.32, 1.02][v]!, np = lod >= 2 ? 4 : 7;
    const path: V[] = Array.from({ length: np }, (_, i) => { const t = i / (np - 1); return [lean * t + 0.08 * Math.sin(t * 5 + seed), -0.02 + top * 0.86 * t, 0.06 * Math.cos(t * 4 + seed)] as V; });
    sweep(b, path, circleSec(0.072, lod ? 5 : 8), (t) => mulc(mixc(BARK, BARK_D, 0.5 * t), 1 - 0.1 * t), { up: [1, 0, 0], round: 0.4, scale: (t) => (t < 0.06 ? 1.8 : 1.25 - 0.6 * t) });
    const pads: [number, number, number, number][] = [[-0.34, 0.56, 0.1, 0.33], [0.36, 0.74, -0.08, 0.34], [0.0, 0.9, 0.3, 0.27], [lean, top, 0, 0.42]];
    pads.forEach(([dx, y, dz, r], k) => {
      if (lod < 2 && k < 3) sweep(b, [[lean * y / top, y - 0.16, 0], [dx * 0.6 + lean * y / top, y - 0.08, dz * 0.6], [dx, y - 0.02, dz]], circleSec(0.028, 5), () => BARK, { up: [0, 0, 1], scale: (t) => 1 - 0.4 * t });
      crown(b, [dx, y, dz], [r, r * 0.34, r * 0.86], { seed: seed * 7 + k, lod, tones: PINE[v]!, lobes: 8, tufts: 36 });
    });
  } finally { b.xf = xf; }
}
