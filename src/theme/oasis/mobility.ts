// Palm Oasis mobility (#158): camels (common; a rider or packs; now and then a string of two roped nose to tail) and donkeys with panniers (rare). No carts as normal traffic: wheels were rare in the Sahara.
// Procedural, rounded, low-poly, three levels of detail, a car-sized footprint (about 0.6 long before the 1.1 scale), heading +x, slow (0.6). The camels of a string do not park (they wait out of sight at a bay like a hangar car).
import { Builder, V, RGB, col, mulc, blob, sweep, circleSec, beam } from '../geo';
import type { MobilityKit, VehicleKind } from '../kits';

const SC = 1.1;
const COATS = [col(0xc9a070), col(0xb08a5c), col(0xd6b886), col(0x9a7650), col(0xc4a47a)];
const rug = [col(0xb7573a), col(0x2f4a6a), col(0xd6a548), col(0x5f6f4a)];
const rope = col(0xb09a6c), leather = col(0x4a3426), bundle = col(0xd8c08c), robe = [col(0xf2ebdd), col(0x2f4a6a), col(0xe6dcc4), col(0x8a5a3c)];
const skinT = [col(0xc88a60), col(0xa87048), col(0xdfaa84)];
const DONK = [col(0x8a8478), col(0x6e665a), col(0xa8a090)];

/**
 * A dromedary facing +x, hind quarters at x = ox - 0.17, head at about ox + 0.3: a long barrel, a single hump over the back, a long S-curved neck, a small head with a split lip, long jointed legs with soft pads, a short tail.
 * `load`: 0 none, 1 rider (robe and headscarf on a rug), 2 packs (two round bundles slung on each side of the hump, a rug under them).
 */
function camel(b: Builder, ox: number, coat: RGB, lod: number, load: number, seed: number): void {
  const dark = mulc(coat, 0.72), seg = lod === 0 ? 8 : 5, bl = (c: V, r: V, colr: RGB, rows = 3, cols = 9) => blob(b, c, r, (i) => mulc(colr, 0.84 + 0.18 * (1 - i / rows)), { rows, cols });
  if (lod === 2) {
    bl([ox, 0.2, 0], [0.16, 0.075, 0.06], coat, 2, 7);
    bl([ox - 0.04, 0.29, 0], [0.05, 0.06, 0.04], coat, 2, 5);
    sweep(b, [[ox + 0.16, 0.24, 0], [ox + 0.24, 0.34, 0], [ox + 0.27, 0.4, 0]], circleSec(0.026, 5), () => coat, { up: [0, 0, 1], round: 0.5, full: true, scale: (t) => 1 - 0.4 * t });
    for (const sx of [-0.1, 0.1]) sweep(b, [[ox + sx, 0.15, 0], [ox + sx, 0.01, 0]], circleSec(0.016, 4), () => dark, { up: [1, 0, 0], round: 0.2 });
    if (load === 1) bl([ox - 0.03, 0.37, 0], [0.03, 0.05, 0.03], robe[seed % robe.length]!, 2, 5);
    return;
  }
  const rows = lod === 0 ? 6 : 4, cols = lod === 0 ? 16 : 9;
  // barrel: chest and rump ellipsoids joined by a tube; the hump rises over the middle of the back
  bl([ox + 0.07, 0.2, 0], [0.08, 0.08, 0.056], coat, rows, cols);
  bl([ox - 0.09, 0.205, 0], [0.085, 0.082, 0.06], coat, rows, cols);
  sweep(b, [[ox - 0.08, 0.2, 0], [ox, 0.2, 0], [ox + 0.07, 0.2, 0]], circleSec(0.07, seg), (t) => mulc(coat, 0.92 + 0.08 * Math.sin(t * 3)), { up: [0, 1, 0], round: 0.5, full: true, scale: (t) => 1 + 0.04 * Math.sin(Math.PI * t) });
  bl([ox - 0.03, 0.285, 0], [0.058, 0.07, 0.045], mulc(coat, 1.04), rows, cols); // the hump
  bl([ox + 0.005, 0.145, 0], [0.12, 0.03, 0.05], mulc(coat, 0.85), 2, lod ? 7 : 10); // a pale belly
  // neck: an S of round tubes from the chest, up and forward, then the head hangs level; ears, a drooping lip
  sweep(b, [[ox + 0.12, 0.22, 0], [ox + 0.17, 0.27, 0], [ox + 0.2, 0.34, 0], [ox + 0.24, 0.395, 0]], circleSec(0.037, seg), (t) => mulc(coat, 0.95 + 0.06 * t), { up: [0, 0, 1], round: 0.5, full: true, scale: (t) => 1 - 0.45 * t });
  bl([ox + 0.262, 0.4, 0], [0.032, 0.022, 0.02], coat, 3, 8);
  sweep(b, [[ox + 0.27, 0.396, 0], [ox + 0.31, 0.38, 0]], circleSec(0.016, seg), () => mulc(coat, 0.95), { up: [0, 0, 1], round: 0.6, full: true, scale: (t) => 1 - 0.2 * t });
  bl([ox + 0.314, 0.376, 0], [0.012, 0.011, 0.011], dark, 2, 5);
  if (lod === 0) for (const sg of [-1, 1]) {
    bl([ox + 0.25, 0.418, sg * 0.016], [0.007, 0.011, 0.005], coat, 2, 5); // ears
    bl([ox + 0.275, 0.405, sg * 0.019], [0.004, 0.004, 0.003], col(0x1c1614), 2, 5); // eyes
  }
  // legs: long, with a knee, a slim cannon and a broad soft pad (camels stand on pads, not hooves)
  for (const [lx, lz, hind] of [[ox + 0.09, 0.034, 0], [ox + 0.09, -0.034, 0], [ox - 0.12, 0.034, 1], [ox - 0.12, -0.034, 1]] as const) {
    const kx = lx + (hind ? 0.02 : -0.01);
    sweep(b, [[lx, 0.17, lz], [kx, 0.095, lz], [lx + (hind ? -0.012 : 0.006), 0.025, lz]], circleSec(0.026, seg), (t) => mulc(coat, 0.92 + 0.08 * (1 - t)), { up: [1, 0, 0], round: 0.5, full: true, scale: (t) => 1 - 0.55 * t });
    bl([lx + (hind ? -0.012 : 0.006), 0.012, lz], [0.02, 0.012, 0.016], dark, 2, 6);
  }
  sweep(b, [[ox - 0.17, 0.25, 0], [ox - 0.2, 0.2, 0], [ox - 0.2, 0.13, 0]], circleSec(0.012, 5), () => dark, { up: [0, 0, 1], round: 0.6, full: true, scale: (t) => 1 - 0.4 * t });
  // load: a rug over the hump, then a rider or two bundles
  if (load) {
    bl([ox - 0.03, 0.31, 0], [0.066, 0.05, 0.062], rug[seed % rug.length]!, 3, 9);
    if (load === 1) {
      const rc = robe[seed % robe.length]!, sk = skinT[seed % skinT.length]!;
      bl([ox - 0.03, 0.385, 0], [0.034, 0.055, 0.032], rc, 3, 8);
      bl([ox - 0.03, 0.445, 0], [0.021, 0.021, 0.021], sk, 3, 7);
      bl([ox - 0.03, 0.455, -0.002], [0.026, 0.02, 0.026], mulc(rc, 0.95), 3, 8); // headscarf
      bl([ox - 0.055, 0.36, 0], [0.03, 0.045, 0.04], mulc(rc, 0.85), 2, 7); // robe falling behind
      for (const sg of [-1, 1]) bl([ox - 0.01, 0.34, sg * 0.04], [0.014, 0.034, 0.012], rc, 2, 5); // legs hanging on the sides
    } else {
      for (const sg of [-1, 1]) {
        bl([ox - 0.03, 0.27, sg * 0.074], [0.044, 0.05, 0.036], bundle, 3, 8);
        if (lod === 0) bl([ox - 0.03, 0.31, sg * 0.074], [0.046, 0.01, 0.038], rope, 2, 8);
      }
      bl([ox - 0.03, 0.37, 0], [0.03, 0.03, 0.026], mulc(bundle, 0.92), 2, 7);
    }
  }
  if (lod === 0) { sweep(b, [[ox + 0.2, 0.34, 0.03], [ox + 0.15, 0.33, 0.03], [ox + 0.12, 0.25, 0.04]], circleSec(0.004, 4), () => leather, { up: [0, 1, 0], round: 0.3 }); } // halter line
}

/** A donkey: shorter and rounder than a camel, big ears, a tufted tail, a pannier basket slung on each side. */
function donkey(b: Builder, ox: number, coat: RGB, lod: number, seed: number): void {
  const dark = mulc(coat, 0.7), seg = lod === 0 ? 8 : 5, bl = (c: V, r: V, colr: RGB, rows = 3, cols = 9) => blob(b, c, r, (i) => mulc(colr, 0.84 + 0.18 * (1 - i / rows)), { rows, cols });
  if (lod === 2) {
    bl([ox, 0.15, 0], [0.12, 0.06, 0.05], coat, 2, 7); bl([ox + 0.13, 0.2, 0], [0.035, 0.05, 0.03], coat, 2, 5);
    for (const sx of [-0.07, 0.08]) sweep(b, [[ox + sx, 0.11, 0], [ox + sx, 0.01, 0]], circleSec(0.014, 4), () => dark, { up: [1, 0, 0], round: 0.2 });
    return;
  }
  const rows = lod === 0 ? 5 : 3, cols = lod === 0 ? 14 : 8;
  bl([ox + 0.05, 0.15, 0], [0.065, 0.062, 0.05], coat, rows, cols); bl([ox - 0.06, 0.153, 0], [0.07, 0.064, 0.052], coat, rows, cols);
  sweep(b, [[ox - 0.05, 0.15, 0], [ox + 0.05, 0.15, 0]], circleSec(0.056, seg), () => coat, { up: [0, 1, 0], round: 0.5, full: true });
  sweep(b, [[ox + 0.08, 0.17, 0], [ox + 0.12, 0.215, 0], [ox + 0.145, 0.245, 0]], circleSec(0.03, seg), (t) => mulc(coat, 0.95 + 0.05 * t), { up: [0, 0, 1], round: 0.5, full: true, scale: (t) => 1 - 0.4 * t });
  bl([ox + 0.16, 0.248, 0], [0.028, 0.022, 0.02], coat, 3, 8);
  sweep(b, [[ox + 0.165, 0.244, 0], [ox + 0.205, 0.222, 0]], circleSec(0.016, seg), () => mulc(coat, 1.1), { up: [0, 0, 1], round: 0.6, full: true, scale: (t) => 1 - 0.2 * t });
  bl([ox + 0.208, 0.22, 0], [0.011, 0.01, 0.01], dark, 2, 5);
  for (const sg of [-1, 1]) sweep(b, [[ox + 0.15, 0.262, sg * 0.014], [ox + 0.14, 0.31, sg * 0.022]], circleSec(0.011, 5), () => coat, { up: [1, 0, 0], round: 0.6, full: true, scale: (t) => 1 - 0.6 * t }); // long ears
  for (const [lx, lz, hind] of [[ox + 0.07, 0.026, 0], [ox + 0.07, -0.026, 0], [ox - 0.07, 0.026, 1], [ox - 0.07, -0.026, 1]] as const) {
    sweep(b, [[lx, 0.115, lz], [lx + (hind ? 0.008 : -0.003), 0.06, lz], [lx, 0.02, lz]], circleSec(0.021, seg), (t) => mulc(coat, 0.92 + 0.08 * (1 - t)), { up: [1, 0, 0], round: 0.5, full: true, scale: (t) => 1 - 0.5 * t });
    bl([lx, 0.011, lz], [0.014, 0.011, 0.013], dark, 2, 6);
  }
  sweep(b, [[ox - 0.12, 0.17, 0], [ox - 0.14, 0.11, 0], [ox - 0.14, 0.06, 0]], circleSec(0.009, 5), () => dark, { up: [0, 0, 1], round: 0.6, full: true });
  bl([ox - 0.14, 0.05, 0], [0.012, 0.022, 0.012], dark, 2, 5);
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
