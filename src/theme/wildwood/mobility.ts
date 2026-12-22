// Wildwood herds (R13 #173, R14 #207): roe deer and foxes walk the game trails as the vehicles do (the trail graph, the same give-way rules), in small family groups with their young. They never park. Heading +x.
import type { MobilityKit, VehicleKind } from '../kits';
import { animal } from './animals';
import type { CreatureName } from '../creatures';
import { inFrame } from '../geo';

/** A grown animal with `young` behind it: [name, ahead, aside, scale]. */
const group = (id: string, share: number, speed: number, members: readonly (readonly [CreatureName, number, number, number])[]): VehicleKind => ({
  id, share, speed, travelHeight: 0, parks: false,
  build(b, g, x, z, yaw, lod) {
    inFrame([b, g], [x, 0, z], yaw, () => {
      const xf = b.xf;
      for (const [name, ahead, aside, k] of members) {
        b.xf = (p) => xf([p[2] + ahead, p[1], -p[0] + aside]); // (the animal's nose along +x)
        animal(b, name, lod, 0, 0, k, 0);
      }
      b.xf = xf;
    });
  },
});
export const mobility: MobilityKit = { vehicles: [
  group('deer', 55, 0.55, [['deer', 0.1, 0, 1], ['fawn', -0.3, 0, 1]]),
  group('fox', 25, 0.8, [['fox', 0.08, 0, 1], ['fox', -0.24, 0, 0.62], ['fox', -0.42, 0, 0.56]]),
  group('stag', 20, 0.5, [['stag', 0, 0, 1]]),
] };
