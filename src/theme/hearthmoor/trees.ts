// Hearthmoor trees: the Bay's 'round' tree becomes an oak (broad crown in deep greens on a thick short trunk), its 'blossom' tree a birch; the conifer stays. Same local units as the Bay's tree: about 1.5 tall at s = 1.
import { Builder, col } from '../geo';
import type { TreeKind } from '../types';
import { birch, broadleaf, tones } from '../foliage';
import { tree as bayTree } from '../bay/props';
import type { YardStyle } from '../yard';

const OAKS = [tones(0x22402f, 0x3d6434, 0x6d8a46), tones(0x2e3f2a, 0x536434, 0x838a48), tones(0x27412f, 0x476a3a, 0x748e4a)], BARK = col(0x72543a);
const BIRCH = [tones(0x44603a, 0x6e8a4a, 0x9cac66), tones(0x4e5c36, 0x7a8444, 0xaaa862), tones(0x3c5a3c, 0x62824a, 0x90a466)];

//                                  bush flowers tuft hedge fence store bed stones rock
export const YARDS: YardStyle = { greens: OAKS, blooms: [0xf4ecd8, 0xe8c04a, 0xb8506a, 0x8c7ac0], rock: 0x9c9486, home: [18, 14, 16, 8, 18, 9, 12, 2, 3], open: [22, 14, 45, 0, 3, 0, 0, 0, 16], groves: 0.3 };

export function tree(b: Builder, kind: TreeKind, x: number, z: number, s: number, lod: number, seed = 1): void {
  if (kind === 'conifer') return bayTree(b, kind, x, z, s, lod, seed);
  const xf = b.xf, v = Math.max(0, seed - 1) % 3;
  b.xf = (p) => xf([p[0] * s + x, p[1] * s, p[2] * s + z]);
  try {
    if (kind === 'round') broadleaf(b, { variant: v, lod, tones: OAKS[v]!, bark: BARK, thick: 1.6, wide: 1.1 });
    else birch(b, { variant: v, lod, tones: BIRCH[v]! });
  } finally { b.xf = xf; }
}
