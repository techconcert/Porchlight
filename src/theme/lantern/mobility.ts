// Lantern Valley mobility (R9-LV-05, #148): palanquins (kago) carried by two bearers and porters with shoulder poles are the common traffic; ox carts and Chinese wheelbarrows are rare. No rickshaws, no bicycles.
// Procedural, rounded, low-poly, three levels of detail, car-sized footprint (about 0.6 long, 0.22 wide before the 1.1 scale), heading +x. A palanquin and an ox cart park (at a rest); a porter and a wheelbarrow do not.
import { Builder, V, RGB, col, mulc, mixc, blob, sweep, circleSec, roundRect, beam, dome } from '../geo';
import type { MobilityKit, VehicleKind } from '../kits';

const SC = 1.1;
const bamboo = col(0xb8a458), bambooD = col(0x8a7a40), wood = col(0x8a6240), woodD = col(0x5a3e2b), rope = col(0xcdbf98), straw = col(0xd8c07a), strawD = col(0xb89c5c), iron = col(0x3a3a3e);
const SKIN = [col(0xf2c9a5), col(0xdfaa84), col(0xb98060), col(0xf6d6b4)];
/** Bearers' and porters' clothes: indigo, undyed hemp, brown, with a lacquer red sash now and then. */
const JACKETS = [col(0x2f4a6e), col(0x3b5a82), col(0xc9bb98), col(0x6a5238), col(0x4a5a68), col(0xd8cfb4)];
const LACQ = col(0x7a2420), RED = col(0xc84a2e);
/** Palanquin cloth: indigo, madder, undyed with a dark border. */
const CURTAINS = [col(0x2f4a6e), col(0xa8483a), col(0xd8cfb4), col(0x4a6a58)];
const seedPick = <T>(a: readonly T[], seed: number, k = 0): T => a[(((seed + k) * 2654435761) >>> 0) % a.length]!;
const sec = (w: number, h: number, r: number, lod: number) => roundRect(w, h, r, lod === 0 ? 2 : 1);

function withFrame(b: Builder, g: Builder, x: number, z: number, yaw: number, fn: () => void): void {
  const xf = b.xf, gxf = g.xf, cs = Math.cos(yaw), sn = Math.sin(yaw);
  const m = (p: V): V => [(p[0] * cs + p[2] * sn) * SC + x, p[1] * SC, (-p[0] * sn + p[2] * cs) * SC + z];
  b.xf = (p) => xf(m(p)); g.xf = (p) => gxf(m(p));
  try { fn(); } finally { b.xf = xf; g.xf = gxf; }
}

/**
 * A walking man facing +x at (x, z), about 0.27 tall: legs in stride, a tunic in `coat`, a head and a wide conical straw hat. `lift` raises the near arm to a pole on the shoulder (y of the pole).
 */
function bearer(b: Builder, x: number, z: number, lod: number, coat: RGB, skin: RGB, stride: number, sash: boolean, poleY = 0): void {
  if (lod === 2) {
    blob(b, [x, 0.1, z], [0.032, 0.085, 0.03], () => coat, { rows: 2, cols: 5 });
    blob(b, [x, 0.235, z], [0.05, 0.022, 0.05], () => straw, { rows: 2, cols: 6 });
    return;
  }
  const seg = lod === 0 ? 6 : 4, tr = mulc(coat, 0.7);
  for (const sg of [-1, 1]) {
    const sw = stride * sg * 0.025;
    sweep(b, [[x + sw, 0.075, z + sg * 0.014], [x + sw * 1.1, 0.01, z + sg * 0.014]], circleSec(0.014, seg), () => tr, { up: [0, 0, 1], round: 0.5, full: true });
    blob(b, [x + sw * 1.15 + 0.008, 0.008, z + sg * 0.014], [0.02, 0.01, 0.014], () => woodD, { rows: 2, cols: 5 });
  }
  sweep(b, [[x, 0.06, z], [x, 0.12, z], [x, 0.175, z]], circleSec(0.04, lod ? 6 : 9), (t) => mulc(coat, 0.85 + 0.2 * t), { up: [1, 0, 0], round: 0.8, full: true, scale: (t) => 1.1 - 0.3 * t });
  if (sash) blob(b, [x, 0.092, z], [0.042, 0.009, 0.042], () => RED, { rows: 2, cols: 7 });
  blob(b, [x, 0.18, z], [0.036, 0.022, 0.044], () => mulc(coat, 1.05), { rows: 2, cols: lod ? 5 : 7 }); // shoulders
  blob(b, [x + 0.004, 0.215, z], [0.025, 0.027, 0.024], () => skin, { rows: lod ? 2 : 4, cols: lod ? 6 : 8 });
  dome(b, [x, 0.228, z], [0, 1, 0], [1, 0, 0], 0.056, 0.056, 0.034, (i) => (i === 0 ? straw : strawD), 2, lod ? 7 : 10); // conical straw hat
  if (poleY > 0) for (const sg of [-1, 1]) sweep(b, [[x, 0.172, z + sg * 0.036], [x + 0.012, poleY - 0.01, z + sg * 0.028]], circleSec(0.011, 4), () => coat, { up: [0, 0, 1], round: 0.6, full: true });
}

const pole = (b: Builder, a: V, c: V, r: number): void => { sweep(b, [a, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 + 0.006, (a[2] + c[2]) / 2], c], circleSec(r, 5), (t) => mixc(bamboo, bambooD, 0.4 * t), { up: [0, 0, 1], round: 0.5, full: true }); };

/** A kago: a woven bamboo basket-cabin with a rounded mat roof and a curtain, slung under a long pole that two bearers carry on their shoulders. */
function palanquin(b: Builder, g: Builder, seed: number, lod: number, bob: number): void {
  const curtain = seedPick(CURTAINS, seed), jy = 0.19;
  const bx = 0.215, coat1 = seedPick(JACKETS, seed), coat2 = seedPick(JACKETS, seed, 3);
  bearer(b, -bx, 0, lod, coat2, seedPick(SKIN, seed, 1), 0.7, seed % 3 === 0, jy);
  bearer(b, bx, 0, lod, coat1, seedPick(SKIN, seed, 2), -0.7, seed % 3 === 1, jy);
  if (lod === 2) {
    blob(b, [0, 0.12, 0], [0.1, 0.06, 0.07], () => mulc(curtain, 1), { rows: 2, cols: 6 });
    pole(b, [-0.33, jy, 0], [0.33, jy, 0], 0.011);
    return;
  }
  pole(b, [-0.34, jy + 0.005, 0], [0.34, jy + 0.005, 0], 0.012);
  const y0 = 0.075;
  // cabin: a wide rounded basket body, a slatted floor, a woven mat roof curved over it, a curtain across the side
  sweep(b, [[-0.095, y0 + 0.05, 0], [0.095, y0 + 0.05, 0]], sec(0.1, 0.09, 0.03, lod), (_t, m) => mulc(mixc(bamboo, straw, 0.4), m % 4 === 3 ? 0.78 : 1), { up: [0, 1, 0], round: 0.7 });
  sweep(b, [[-0.1, y0 + 0.1, 0], [0.1, y0 + 0.11, 0]], sec(0.118, 0.025, 0.012, lod), () => strawD, { up: [0, 1, 0], round: 0.6 });
  dome(b, [0, y0 + 0.108, 0], [0, 1, 0], [1, 0, 0], 0.112, 0.112, 0.045, (i) => (i === 0 ? straw : strawD), 2, lod ? 8 : 12);
  for (const sg of [-1, 1]) sweep(b, [[-0.072, y0 + 0.058, sg * 0.054], [0.072, y0 + 0.058, sg * 0.054]], sec(0.008, 0.085, 0.003, lod), () => mulc(curtain, sg > 0 ? 1.05 : 0.9), { up: [0, 1, 0], round: 0.5 });
  if (lod === 0) {
    for (const sg of [-1, 1]) blob(b, [0, y0 + 0.062, sg * 0.058], [0.074, 0.004, 0.003], () => LACQ, { rows: 2, cols: 8 });
    // hanging ropes from the pole to the cabin, a small paper lantern at the back (glow)
    for (const sx of [-0.07, 0.07]) beam(b, [sx, jy, 0], [sx, y0 + 0.11, 0], 0.005, 0.005, 0.002, () => rope);
    beam(b, [-0.095, jy - 0.02, 0.045], [-0.095, jy - 0.05, 0.045], 0.003, 0.003, 0.001, () => rope);
    blob(g, [-0.095, jy - 0.075, 0.045], [0.017, 0.022, 0.017], () => col(0xff9a50), { rows: 2, cols: 6 });
  }
  void bob;
}

/** A porter: a man walking under a shoulder pole across his shoulder (along z) with a load hanging at each end: baskets, pails or bundles of brushwood. */
function porter(b: Builder, seed: number, lod: number): void {
  const kind = seed % 3, coat = seedPick(JACKETS, seed), py = 0.19, half = 0.115;
  bearer(b, 0.0, 0, lod, coat, seedPick(SKIN, seed, 1), 0.7, seed % 2 === 0, py);
  if (lod === 2) { for (const sg of [-1, 1]) blob(b, [0, 0.1, sg * half], [0.04, 0.03, 0.04], () => (kind === 0 ? straw : kind === 1 ? wood : strawD), { rows: 2, cols: 5 }); return; }
  sweep(b, [[0, py, -half - 0.05], [0, py + 0.012, 0], [0, py, half + 0.05]], circleSec(0.011, 5), (t) => mixc(bamboo, bambooD, 0.4 * t), { up: [1, 0, 0], round: 0.5, full: true });
  for (const sg of [-1, 1]) {
    const z = sg * half;
    if (lod === 0) for (const dx of [-0.016, 0.016]) beam(b, [dx, py, z], [dx, 0.092, z], 0.003, 0.003, 0.001, () => rope);
    if (kind === 0) { // woven baskets
      sweep(b, [[0, 0.04, z], [0, 0.085, z]], circleSec(0.042, lod ? 6 : 9), (t) => mulc(mixc(straw, strawD, t), 0.9 + 0.12 * t), { up: [1, 0, 0], round: 0.6, full: true, scale: (t) => 1.1 - 0.3 * t });
      blob(b, [0, 0.088, z], [0.04, 0.012, 0.04], () => col(0x6a9a4c), { rows: 2, cols: lod ? 6 : 8 });
    } else if (kind === 1) { // wooden pails
      sweep(b, [[0, 0.03, z], [0, 0.095, z]], circleSec(0.036, lod ? 6 : 9), (t) => mulc(wood, 0.9 + 0.2 * t), { up: [1, 0, 0], round: 0.5, full: true, scale: (t) => 0.9 + 0.2 * t });
      blob(b, [0, 0.092, z], [0.032, 0.006, 0.032], () => col(0x6a8a92), { rows: 2, cols: 7 });
    } else { // brushwood bundles
      sweep(b, [[0, 0.02, z], [0, 0.07, z], [0, 0.11, z]], circleSec(0.04, lod ? 6 : 8), (t) => mulc(mixc(col(0x8a6a40), col(0x6a4a2e), t), 0.95), { up: [1, 0, 0], round: 0.5, full: true, scale: (t) => 0.9 + 0.2 * Math.sin(Math.PI * t) });
      if (lod === 0) beam(b, [0, 0.062, z - 0.044], [0, 0.062, z + 0.044], 0.01, 0.01, 0.004, () => rope);
    }
  }
}

/** A solid plank wheel (Chinese carts have heavy plank wheels with a rim and a hub): a rounded disc, an iron-bound rim, a bulging hub. */
function plankWheel(b: Builder, x: number, y: number, z: number, r: number, lod: number, thick = 0.016): void {
  sweep(b, [[x, y, z - thick / 2], [x, y, z + thick / 2]], circleSec(r, lod === 2 ? 8 : lod ? 12 : 18), (_t, m) => mulc(wood, m % 4 === 3 ? 0.85 : 1), { up: [1, 0, 0], round: 0.35, full: true });
  if (lod === 2) return;
  sweep(b, [[x, y, z - thick * 0.75], [x, y, z + thick * 0.75]], circleSec(r * 0.28, lod ? 6 : 9), () => mulc(woodD, 1.1), { up: [1, 0, 0], round: 0.5, full: true });
  if (lod === 0) sweep(b, [[x, y, z - thick * 0.6], [x, y, z + thick * 0.6]], circleSec(r * 1.01, 18), () => mulc(woodD, 0.8), { up: [1, 0, 0], round: 0.25, full: true, scale: (t) => (t < 0.15 || t > 0.85 ? 1 : 0.94) });
}

/** An ox facing +x with its rump at x = ox - 0.1: a bulky rounded body, a hump, a short neck and a head with two curved horns, four legs and cloven round feet, a yoke. */
function ox(b: Builder, ox0: number, coat: RGB, lod: number): void {
  const dark = mulc(coat, 0.7), seg = lod === 0 ? 8 : 6, bl = (c: V, r: V, colr: RGB, rows = 3, cols = 9) => blob(b, c, r, (i) => mulc(colr, 0.84 + 0.18 * (1 - i / rows)), { rows, cols });
  if (lod === 2) {
    bl([ox0 + 0.0, 0.13, 0], [0.125, 0.07, 0.06], coat, 2, 7); bl([ox0 + 0.125, 0.16, 0], [0.04, 0.045, 0.035], coat, 2, 5);
    for (const sx of [-0.07, 0.08]) sweep(b, [[ox0 + sx, 0.085, 0], [ox0 + sx, 0.01, 0]], circleSec(0.016, 5), () => dark, { up: [1, 0, 0], round: 0.2 });
    return;
  }
  const rows = lod === 0 ? 5 : 3, cols = lod === 0 ? 14 : 8;
  bl([ox0 + 0.05, 0.13, 0], [0.075, 0.08, 0.06], coat, rows, cols);
  bl([ox0 - 0.05, 0.13, 0], [0.08, 0.075, 0.062], coat, rows, cols);
  sweep(b, [[ox0 - 0.05, 0.126, 0], [ox0, 0.125, 0], [ox0 + 0.05, 0.126, 0]], circleSec(0.062, seg), (t) => mulc(coat, 0.9 + 0.1 * Math.sin(t * 3)), { up: [0, 1, 0], round: 0.5, full: true });
  bl([ox0 + 0.065, 0.195, 0], [0.04, 0.03, 0.035], mulc(coat, 0.95), 2, 8); // the shoulder hump
  sweep(b, [[ox0 + 0.09, 0.15, 0], [ox0 + 0.12, 0.165, 0], [ox0 + 0.15, 0.15, 0]], circleSec(0.04, seg), () => coat, { up: [1, 0, 0], round: 0.5, full: true, scale: (t) => 1 - 0.25 * t });
  bl([ox0 + 0.175, 0.135, 0], [0.036, 0.032, 0.028], coat, 3, 8); // head
  bl([ox0 + 0.205, 0.118, 0], [0.018, 0.015, 0.016], col(0xd9b8a0), 2, 6); // muzzle
  for (const sg of [-1, 1]) {
    sweep(b, [[ox0 + 0.168, 0.158, sg * 0.022], [ox0 + 0.162, 0.185, sg * 0.04], [ox0 + 0.17, 0.2, sg * 0.036]], circleSec(0.008, 5), (t) => mixc(col(0xe8dcc0), col(0xb8a888), t), { up: [1, 0, 0], round: 0.6, full: true, scale: (t) => 1 - 0.7 * t });
    if (lod === 0) bl([ox0 + 0.19, 0.145, sg * 0.027], [0.004, 0.004, 0.003], col(0x1c1614), 2, 5);
  }
  sweep(b, [[ox0 - 0.125, 0.15, 0], [ox0 - 0.145, 0.1, 0], [ox0 - 0.14, 0.06, 0]], circleSec(0.009, 4), () => mulc(coat, 0.8), { up: [1, 0, 0], round: 0.6, full: true });
  for (const [lx, lz] of [[ox0 + 0.07, 0.03], [ox0 + 0.07, -0.03], [ox0 - 0.07, 0.03], [ox0 - 0.07, -0.03]] as const) {
    sweep(b, [[lx, 0.1, lz], [lx, 0.05, lz], [lx, 0.016, lz]], circleSec(0.02, seg), (t) => mulc(coat, 0.9 + 0.1 * (1 - t)), { up: [1, 0, 0], round: 0.5, full: true, scale: (t) => 1 - 0.4 * t });
    blob(b, [lx, 0.01, lz], [0.0185, 0.012, 0.018], () => dark, { rows: 2, cols: 6 });
  }
  if (lod === 0) sweep(b, [[ox0 + 0.1, 0.188, -0.045], [ox0 + 0.1, 0.196, 0], [ox0 + 0.1, 0.188, 0.045]], circleSec(0.009, 5), () => wood, { up: [1, 0, 0], round: 0.5 }); // the yoke
}
const OXEN = [col(0x8a5a3a), col(0x5a4030), col(0xb89468), col(0x3b2b24), col(0x9a7a55)];

/** The ox cart: a low plank bed with woven bamboo sides, two heavy plank wheels, a rounded bamboo-mat canopy over the back, a shaft to the ox. */
function oxcart(b: Builder, g: Builder, seed: number, lod: number): void {
  ox(b, 0.14, seedPick(OXEN, seed), lod);
  const body = mulc(wood, 0.95 + 0.1 * ((seed % 4) / 4));
  sweep(b, [[-0.3, 0.1, 0], [-0.04, 0.1, 0]], sec(0.17, 0.018, 0.007, lod), (_t, m) => mulc(body, m % 4 === 3 ? 0.78 : 1), { up: [0, 1, 0], round: 0.4 });
  for (const sg of [-1, 1]) sweep(b, [[-0.3, 0.13, sg * 0.082], [-0.04, 0.13, sg * 0.082]], sec(0.01, 0.04, 0.004, lod), () => mulc(bamboo, 0.95), { up: [0, 1, 0], round: 0.4 });
  if (lod < 2) {
    dome(b, [-0.17, 0.165, 0], [0, 1, 0], [1, 0, 0], 0.15, 0.1, 0.07, (i) => (i === 0 ? straw : strawD), 2, lod ? 8 : 12); // mat canopy
    if (lod === 0) { blob(b, [-0.09, 0.14, 0.02], [0.03, 0.03, 0.03], () => col(0xd9c9a0), { rows: 3, cols: 8 }); }
  }
  for (const sg of [-1, 1]) plankWheel(b, -0.14, 0.066, sg * 0.1, 0.066, lod);
  if (lod < 2) for (const sg of [-1, 1]) beam(b, [-0.1, 0.09, sg * 0.05], [0.1, 0.17, sg * 0.036], 0.012, 0.012, 0.005, () => wood);
  if (lod < 2) { // night lantern at the back
    beam(b, [-0.3, 0.12, 0.08], [-0.3, 0.2, 0.08], 0.006, 0.006, 0.002, () => woodD);
    blob(g, [-0.3, 0.2, 0.08], [0.015, 0.019, 0.015], () => col(0xff9a50), { rows: 2, cols: 6 });
  }
}

/** A Chinese wheelbarrow: one big central wheel with a wooden frame (a guard over it) and two long handles; a man pushes it behind, loaded with sacks. */
function wheelbarrow(b: Builder, seed: number, lod: number): void {
  const cx = 0.03, r = 0.085;
  plankWheel(b, cx, r, 0, r, lod, 0.02);
  if (lod === 2) { blob(b, [cx, 0.19, 0], [0.09, 0.05, 0.07], () => straw, { rows: 2, cols: 6 }); blob(b, [-0.18, 0.13, 0], [0.03, 0.08, 0.03], () => seedPick(JACKETS, seed), { rows: 2, cols: 5 }); return; }
  for (const sg of [-1, 1]) {
    // handle: from the front of the frame past the wheel back to the pusher's hands
    sweep(b, [[0.12, 0.15, sg * 0.065], [cx, 0.17, sg * 0.065], [-0.16, 0.115, sg * 0.05]], circleSec(0.011, 5), () => wood, { up: [0, 0, 1], round: 0.5, full: true });
    sweep(b, [[cx, 0.17, sg * 0.065], [cx, r, sg * 0.04]], circleSec(0.007, 4), () => woodD, { up: [0, 0, 1], round: 0.5 }); // wheel support
  }
  sweep(b, [[cx - 0.085, 0.215, 0], [cx + 0.085, 0.215, 0]], sec(0.13, 0.02, 0.008, lod), () => bamboo, { up: [0, 1, 0], round: 0.5 }); // load platform
  const cols = [col(0xd9c9a0), col(0xc9b48a), col(0xe0d4b8)];
  for (let i = 0; i < 3; i++) blob(b, [cx - 0.05 + i * 0.05, 0.245 + 0.012 * (i % 2), (i - 1) * 0.03], [0.034, 0.03, 0.034], (k) => mulc(cols[i]!, 0.8 + 0.2 * (1 - k / 3)), { rows: 3, cols: lod ? 6 : 8 });
  if (lod === 0) beam(b, [cx - 0.1, 0.27, -0.06], [cx + 0.1, 0.27, 0.06], 0.007, 0.007, 0.003, () => rope);
  bearer(b, -0.2, 0, lod, seedPick(JACKETS, seed), seedPick(SKIN, seed, 1), 0.6, seed % 2 === 0);
  if (lod === 0) for (const sg of [-1, 1]) sweep(b, [[-0.2, 0.17, sg * 0.036], [-0.185, 0.125, sg * 0.05]], circleSec(0.011, 4), () => seedPick(JACKETS, seed), { up: [0, 0, 1], round: 0.6, full: true });
}

const kago: VehicleKind = {
  id: 'kago', share: 50, speed: 0.6, travelHeight: 0, parks: true,
  build(b, g, x, z, yaw, lod, seed = 0) { withFrame(b, g, x, z, yaw, () => palanquin(b, g, seed, lod, 0)); },
};
const porterKind: VehicleKind = {
  id: 'porter', share: 36, speed: 0.6, travelHeight: 0, parks: false,
  build(b, g, x, z, yaw, lod, seed = 0) { withFrame(b, g, x, z, yaw, () => porter(b, seed, lod)); },
};
const oxCart: VehicleKind = {
  id: 'oxcart', share: 8, speed: 0.5, travelHeight: 0, parks: true,
  build(b, g, x, z, yaw, lod, seed = 0) { withFrame(b, g, x, z, yaw, () => oxcart(b, g, seed, lod)); },
};
const barrow: VehicleKind = {
  id: 'wheelbarrow', share: 6, speed: 0.6, travelHeight: 0, parks: false,
  build(b, g, x, z, yaw, lod, seed = 0) { withFrame(b, g, x, z, yaw, () => wheelbarrow(b, seed, lod)); },
};

export const mobility: MobilityKit = { vehicles: [kago, porterKind, oxCart, barrow] };
