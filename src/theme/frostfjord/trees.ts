// Frostfjord trees: dark firs with snow lying on their boughs, and slim white birches. The engine's three tree kinds map to: round -> birch, conifer -> spruce, blossom -> a smaller second birch. About 1.5 tall at s = 1.
import { Builder, col } from '../geo';
import type { TreeKind } from '../types';
import { birch, conifer, tones } from '../foliage';
import type { YardStyle } from '../yard';

const FIRS = [tones(0x14302e, 0x27493c, 0x4f7a5c), tones(0x132c34, 0x24444a, 0x477066), tones(0x1c3428, 0x324e36, 0x5e7c50)], TRUNK = col(0x55412e), SNOW = col(0xeaf0f6);
const LEAF = [tones(0x5a7048, 0x93a866, 0xc8cc86), tones(0x706a40, 0xab9c58, 0xdcc878), tones(0x52684e, 0x84a076, 0xbccca0)];

//                                  bush flowers tuft hedge fence store bed stones rock
export const YARDS: YardStyle = { greens: FIRS, blooms: [], rock: 0x8c8678, snow: true, home: [3, 0, 8, 2, 52, 18, 0, 9, 2], open: [8, 0, 70, 0, 0, 0, 0, 0, 6], groves: 0.2, bare: 0.8 };

export function tree(b: Builder, kind: TreeKind, x: number, z: number, s: number, lod: number, seed = 1): void {
  const xf = b.xf, v = Math.max(0, seed - 1) % 3, sm = kind === 'blossom' ? 0.82 : 1;
  b.xf = (p) => xf([p[0] * s * sm + x, p[1] * s * sm, p[2] * s * sm + z]);
  try {
    if (kind === 'conifer') conifer(b, { seed: 5 + v, lod, tones: FIRS[v]!, bark: TRUNK, snow: SNOW, h: [1.7, 1.85, 1.45][v]!, r: [0.5, 0.42, 0.56][v]!, tiers: [5, 6, 4][v]! });
    else birch(b, { variant: v, lod, tones: LEAF[v]! });
  } finally { b.xf = xf; }
}
