// Palm Oasis mobility (#158): camels (common; a rider or packs; now and then a string of two roped nose to tail) and donkeys with panniers (rare). No carts as normal traffic: wheels were rare in the Sahara.
// Procedural, rounded, low-poly, three levels of detail, a car-sized footprint (about 0.6 long before the 1.1 scale), heading +x, slow (0.6). The camels of a string do not park (they wait out of sight at a bay like a hangar car).
import { BEASTS, placeCreature } from '../creatures';
import { residents } from './residents';
import { placeFigure } from '../people';
import { Builder, V, RGB, col, mulc, blob, sweep, circleSec, beam } from '../geo';
import type { MobilityKit, VehicleKind } from '../kits';

const SC = 1.1;
const COATS = [col(0xc9a070), col(0xb08a5c), col(0xd6b886), col(0x9a7650), col(0xc4a47a)];
const rug = [col(0xb7573a), col(0x2f4a6a), col(0xd6a548), col(0x5f6f4a)];
const rope = col(0xb09a6c), bundle = col(0xd8c08c), robe = [col(0xf2ebdd), col(0x2f4a6a), col(0xe6dcc4), col(0x8a5a3c)];
const DONK = [col(0x8a8478), col(0x6e665a), col(0xa8a090)];

/**
 * A dromedary facing +x, hind quarters at x = ox - 0.17, head at about ox + 0.3: a long barrel, a single hump over the back, a long S-curved neck, a small head with a split lip, long jointed legs with soft pads, a short tail.
 * `load`: 0 none, 1 rider (robe and headscarf on a rug), 2 packs (two round bundles slung on each side of the hump, a rug under them).
 */
function camel(b: Builder, ox: number, coat: RGB, lod: number, load: number, seed: number): void {
  const bl = (c: V, r: V, colr: RGB, rows = 3, cols = 9) => blob(b, c, r, (i) => mulc(colr, 0.84 + 0.18 * (1 - i / rows)), { rows, cols });
  placeCreature(b, BEASTS.camel({ coat }), lod, { x: ox, yaw: Math.PI / 2, k: 0.9, fwd: 0 });
  if (lod === 2) { if (load === 1) bl([ox - 0.01, 0.39, 0], [0.04, 0.07, 0.04], robe[seed % robe.length]!, 3, 6); return; }
  // load: a rug over the hump, then a rider or two bundles
  if (load) {
    bl([ox - 0.01, 0.29, 0], [0.072, 0.052, 0.072], rug[seed % rug.length]!, 3, 9);
    if (load === 1) {
      placeFigure(residents.figure, b, { x: ox - 0.03, y: 0.335, z: 0, yaw: Math.PI / 2, s: 0.8, seed: seed * 3, coat: robe[seed % robe.length]!, lod, sit: 'astride' });
    } else {
      for (const sg of [-1, 1]) {
        bl([ox - 0.03, 0.27, sg * 0.076], [0.05, 0.055, 0.036], bundle, 4, 12);
        if (lod === 0) bl([ox - 0.03, 0.305, sg * 0.076], [0.052, 0.012, 0.039], rope, 2, 10);
      }
      sweep(b, [[ox - 0.03, 0.352, -0.07], [ox - 0.03, 0.352, 0.07]], circleSec(0.022, lod ? 5 : 8), () => mulc(rug[(seed + 1) % rug.length]!, 0.95), { up: [1, 0, 0], round: 0.5, full: true }); // a rolled mat across the top
    }
  }
}

/** A donkey: shorter and rounder than a camel, big ears, a tufted tail, a pannier basket slung on each side. */
function donkey(b: Builder, ox: number, coat: RGB, lod: number, seed: number): void {
  const bl = (c: V, r: V, colr: RGB, rows = 3, cols = 9) => blob(b, c, r, (i) => mulc(colr, 0.84 + 0.18 * (1 - i / rows)), { rows, cols });
  placeCreature(b, BEASTS.donkey({ coat }), lod, { x: ox, yaw: Math.PI / 2, k: 0.9, fwd: 0 });
  if (lod === 2) return;
  // panniers: a woven basket slung on each side over a rug
  bl([ox, 0.205, 0], [0.05, 0.016, 0.06], rug[seed % rug.length]!, 2, 8);
  for (const sg of [-1, 1]) {
    bl([ox, 0.15, sg * 0.074], [0.044, 0.046, 0.032], bundle, 3, 8);
    if (lod === 0) bl([ox, 0.19, sg * 0.074], [0.046, 0.008, 0.034], rope, 2, 8);
  }
}

/** A rope from the nose-ring of the follower to the tail of the camel ahead (a string of camels is roped nose to tail). */
function lead(b: Builder, x0: number, x1: number): void {
  beam(b, [x0, 0.34, 0], [x1, 0.2, 0], 0.006, 0.006, 0.002, () => rope);
}

function withFrame(b: Builder, g: Builder, x: number, z: number, yaw: number, fn: () => void): void {
  const xf = b.xf, gxf = g.xf, cs = Math.cos(yaw), sn = Math.sin(yaw);
  const m = (p: V): V => [(p[0] * cs + p[2] * sn) * SC + x, p[1] * SC, (-p[0] * sn + p[2] * cs) * SC + z];
  b.xf = (p) => xf(m(p)); g.xf = (p) => gxf(m(p));
  try { fn(); } finally { b.xf = xf; g.xf = gxf; }
}
const coatFor = (seed: number, k = 0): RGB => COATS[(seed + k) % COATS.length]!;

const camelRider: VehicleKind = {
  id: 'camel', share: 60, speed: 0.6, travelHeight: 0, parks: true,
  build(b, g, x, z, yaw, lod, seed = 0) { withFrame(b, g, x, z, yaw, () => camel(b, 0.04, coatFor(seed), lod, seed % 3 === 0 ? 2 : 1, seed)); },
};
/** Two camels roped nose to tail: the leader with a rider, the follower loaded. */
const camelString: VehicleKind = {
  id: 'camelstring', share: 25, speed: 0.6, travelHeight: 0, parks: false,
  build(b, g, x, z, yaw, lod, seed = 0) {
    withFrame(b, g, x, z, yaw, () => {
      camel(b, 0.2, coatFor(seed, 1), lod, 1, seed + 1); camel(b, -0.35, coatFor(seed, 3), lod, 2, seed + 2);
      if (lod < 2) lead(b, -0.02, -0.17);
    });
  },
};
const donkeyPanniers: VehicleKind = {
  id: 'donkey', share: 15, speed: 0.6, travelHeight: 0, parks: true,
  build(b, g, x, z, yaw, lod, seed = 0) { withFrame(b, g, x, z, yaw, () => donkey(b, 0.02, DONK[seed % DONK.length]!, lod, seed)); },
};

export const mobility: MobilityKit = { vehicles: [camelRider, camelString, donkeyPanniers] };
