// Palm Oasis vehicles (#207, #158): camel riders (common), a small caravan of two roped nose to tail, donkeys with panniers, a two-wheeled date cart and a camel litter under a canopy. Rounded, toy-like,
// about 0.6 long, heading +x, slow. The caravan does not park (it waits out of sight at its bay like a hangar car).
import { BEASTS, placeCreature } from '../creatures';
import { residents } from './residents';
import { Builder, V, col, roundRect, sweep } from '../geo';
import { LANTERN, aboard, hullBox, lamp, pod, ride, rod, wheel } from '../rides';
import type { MobilityKit, VehicleKind } from '../kits';

const COATS = [col(0xc9a070), col(0xb08a5c), col(0xd6b886), col(0x9a7650), col(0xc4a47a)];
const rug = [col(0xb7573a), col(0x2f4a6a), col(0xd6a548), col(0x5f6f4a)];
const rope = col(0xb09a6c), bundle = col(0xd8c08c), robe = [col(0xf2ebdd), col(0x2f4a6a), col(0xe6dcc4), col(0x8a5a3c)], wrap = [col(0xf2ebdd), col(0x2f4a6a), col(0xb7573a)];
const DONK = [col(0x8a8478), col(0x6e665a), col(0xa8a090)];
const palmW = col(0x9a7248), palmD = col(0x6e4e32), date = col(0xa8561e), basket = col(0xcfa964), cream = col(0xefe4c8);
const folk = (seed: number) => ({ coat: robe[seed % robe.length]!, hat: wrap[seed % wrap.length]! });

/** A dromedary facing +x (hind quarters at about ox - 0.17): `load` 1 a rider on a rug, 2 two round bundles slung beside the hump, 3 a litter under a canopy. */
function camel(b: Builder, g: Builder, ox: number, lod: number, load: number, seed: number): void {
  placeCreature(b, BEASTS.camel({ coat: COATS[seed % COATS.length]! }), lod, { x: ox, yaw: Math.PI / 2, k: 0.9, fwd: 0 });
  const cloth = rug[seed % rug.length]!;
  pod(b, [ox - 0.01, 0.29, 0], [0.076, 0.05, 0.078], cloth, lod);
  if (lod < 2) for (const sg of [-1, 1]) sweep(b, [[ox - 0.05, 0.262, sg * 0.076], [ox + 0.03, 0.262, sg * 0.076]], roundRect(0.008, 0.02, 0.003, 0), () => cream, { up: [0, 1, 0] }); // the rug's fringe
  if (load === 1) aboard(b, residents.figure, { x: ox - 0.02, y: 0.335, s: 0.8, seed: seed * 3, sit: 'astride', leaves: false }, folk(seed), lod);
  if (load === 2) {
    for (const sg of [-1, 1]) {
      pod(b, [ox - 0.03, 0.27, sg * 0.082], [0.054, 0.058, 0.04], bundle, lod);
      if (lod < 2) pod(b, [ox - 0.03, 0.298, sg * 0.084], [0.056, 0.011, 0.043], rope, lod);
    }
    rod(b, [[ox - 0.03, 0.355, -0.085], [ox - 0.03, 0.355, 0.085]], 0.024, rug[(seed + 1) % rug.length]!, lod); // a rolled mat
  }
  if (load === 3) {
    hullBox(b, ox - 0.085, ox + 0.07, 0.336, 0.17, 0.03, 0.012, palmW, lod);
    for (const sg of [-1, 1]) for (const x of [-0.075, 0.06]) rod(b, [[ox + x, 0.34, sg * 0.074], [ox + x, 0.59, sg * 0.072]], 0.007, palmD, lod);
    aboard(b, residents.figure, { x: ox - 0.015, y: 0.355, s: 0.7, seed: seed + 4, leaves: false }, folk(seed + 1), lod);
    // the striped canopy
    const n = [8, 6, 4][lod]!, arc = (x: number, r: number): V[] => Array.from({ length: n + 1 }, (_, i): V => [x, 0.555 + Math.sin((i / n) * Math.PI) * r, -Math.cos((i / n) * Math.PI) * 0.095]);
    const xs = [-0.105, -0.06, -0.015, 0.03, 0.085];
    for (let k = 0; k + 1 < xs.length; k++) b.add([arc(ox + xs[k]!, 0.055 + 0.012 * (k % 2)), arc(ox + xs[k + 1]!, 0.067 - 0.012 * (k % 2))], () => (k % 2 ? cream : cloth), { inside: [ox, 0.48, 0] });
    lamp(g, [ox + 0.06, 0.54, 0.082], 0.015, LANTERN, lod);
  } else lamp(g, [ox - 0.055, 0.272, 0.072], 0.013, LANTERN, lod);
}

function donkey(b: Builder, ox: number, lod: number, seed: number): void {
  placeCreature(b, BEASTS.donkey({ coat: DONK[seed % DONK.length]!, tack: rug[(seed + 2) % rug.length]! }), lod, { x: ox, yaw: Math.PI / 2, k: 0.9, fwd: 0 });
}
/** A donkey with a pannier basket slung on each side, its driver walking behind. */
function panniers(b: Builder, g: Builder, lod: number, seed: number): void {
  donkey(b, 0.09, lod, seed);
  pod(b, [0.09, 0.205, 0], [0.056, 0.02, 0.064], rug[seed % rug.length]!, lod);
  for (const sg of [-1, 1]) {
    pod(b, [0.09, 0.15, sg * 0.082], [0.05, 0.052, 0.036], basket, lod);
    pod(b, [0.09, 0.196, sg * 0.082], [0.042, 0.022, 0.03], sg > 0 ? date : col(0x6a8a4a), lod);
  }
  aboard(b, residents.figure, { x: -0.16, y: 0, s: 0.9, seed: seed + 2, sit: 'stride', leaves: false }, folk(seed), lod);
  rod(b, [[-0.15, 0.2, 0.035], [-0.07, 0.19, 0.02], [0.005, 0.16, 0]], 0.0055, palmD, lod); // the lead rope
  lamp(g, [0.09, 0.2, 0.11], 0.012, LANTERN, lod);
}
/** Two tall wheels, a palm-wood bed heaped with baskets of dates, a donkey in the shafts. */
function dateCart(b: Builder, g: Builder, lod: number, seed: number): void {
  const st = { tyre: palmD, hub: col(0x45424a), spokes: 8, width: 0.028 };
  hullBox(b, -0.29, -0.05, 0.12, 0.165, 0.028, 0.012, palmW, lod);
  rod(b, [[-0.18, 0.092, -0.11], [-0.18, 0.092, 0.11]], 0.011, palmD, lod); // the axle
  for (const sg of [-1, 1]) {
    hullBox(b, -0.29, -0.05, 0.155, 0.022, 0.045, 0.009, palmW, lod, { z: sg * 0.078 });
    wheel(b, -0.18, sg * 0.11, 0.092, st, lod);
    rod(b, [[-0.06, 0.12, sg * 0.062], [0.14, 0.16, sg * 0.05]], 0.009, palmD, lod);
  }
  for (const [x, z] of [[-0.25, -0.032], [-0.245, 0.04], [-0.17, -0.005]] as const) {
    pod(b, [x, 0.165, z], [0.042, 0.034, 0.042], basket, lod);
    pod(b, [x, 0.195, z], [0.036, 0.026, 0.036], date, lod);
  }
  hullBox(b, -0.11, -0.055, 0.152, 0.14, 0.045, 0.012, palmD, lod); // the driver's bench
  aboard(b, residents.figure, { x: -0.08, y: 0.17, s: 0.7, seed: seed + 1 }, folk(seed + 2), lod);
  donkey(b, 0.16, lod, seed + 1);
  lamp(g, [-0.29, 0.182, 0.08], 0.015, LANTERN, lod);
}
/** A rope from the follower's nose to the tail ahead. */
const lead = (b: Builder, x0: number, x1: number, lod: number): void => rod(b, [[x0, 0.36, 0], [(x0 + x1) / 2, 0.25, 0], [x1, 0.2, 0]], lod === 2 ? 0.006 : 0.0045, rope, lod);

const kind = (id: string, share: number, speed: number, parks: boolean, fn: (b: Builder, g: Builder, lod: number, seed: number) => void): VehicleKind => ({
  id, share, speed, travelHeight: 0, parks,
  build(b, g, x, z, yaw, lod, seed = 0) { ride(b, g, x, z, yaw, 1.1, () => fn(b, g, lod, seed)); },
});
export const mobility: MobilityKit = { vehicles: [
  kind('camel', 30, 0.6, true, (b, g, lod, seed) => camel(b, g, 0.04, lod, 1, seed)),
  kind('camelstring', 15, 0.55, false, (b, g, lod, seed) => { camel(b, g, 0.2, lod, 1, seed + 1); camel(b, g, -0.35, lod, 2, seed + 3); lead(b, -0.07, 0.08, lod); }),
  kind('donkey', 20, 0.6, true, panniers),
  kind('datecart', 20, 0.55, true, dateCart),
  kind('litter', 15, 0.5, true, (b, g, lod, seed) => camel(b, g, 0.04, lod, 3, seed + 2)),
] };
