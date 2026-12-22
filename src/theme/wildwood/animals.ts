// Wildwood's animals (R14, #207): the twelve household species as residents and the herds of the trails, all built by the shared animal model (theme/creatures.ts) at their size in this forest.
import { Builder, type V } from '../geo';
import { buildCreature, CREATURES, WILD, type CreatureName, type Forward } from '../creatures';
import type { FigureBuilder } from '../kits';

export const SPECIES = WILD;
/** How large each animal stands here (a grown person is 0.38 tall): large enough to read from the play view. */
export const SIZE: Record<CreatureName, number> = { fox: 1.15, rabbit: 1.1, badger: 1.15, hedgehog: 1.3, squirrel: 1.15, beaver: 1.15, deer: 1.25, stag: 1.3, fawn: 0.75, otter: 1.15, owl: 1.15, mole: 1.25, boar: 1.3, bear: 1.55 };

/** One animal at (x, z) of the builder, `scale` times its size here, its nose towards `yaw` (0: +z). */
export function animal(b: Builder, name: CreatureName, lod: number, x = 0, z = 0, scale = 1, fwd: Forward = 2, yaw = 0): void {
  const xf = b.xf, k = SIZE[name] * scale, cs = Math.cos(yaw), sn = Math.sin(yaw);
  b.xf = (p: V) => xf([(p[0] * cs + p[2] * sn) * k + x, p[1] * k, (-p[0] * sn + p[2] * cs) * k + z]);
  try { buildCreature(b, CREATURES[name](), lod, fwd); } finally { b.xf = xf; }
}

/** The residents' figure: the species index is the figure variant (`seed - 1`). */
export const figure: FigureBuilder = (b, _kind, x, z, yaw, lod, seed = 1) => animal(b, SPECIES[((seed - 1) % SPECIES.length + SPECIES.length) % SPECIES.length]!, lod, x, z, 1, 2, yaw);
