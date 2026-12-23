// Lantern Valley's vehicles (#207, R9-LV-05): palanquins (kago) carried by two bearers and porters with shoulder poles are the common traffic; ox carts, single-wheel barrows and a festival cart hung with lanterns. No rickshaws, no bicycles.
// Procedural, rounded, low-poly, three levels of detail, car-sized footprint (about 0.6 long, 0.22 wide before the 1.1 scale), heading +x. A palanquin and an ox cart park (at a rest); a porter and a wheelbarrow do not.
import { BEASTS, placeCreature, spin } from '../creatures';
import { residents } from './residents';
import { LANTERN, aboard, hullBox, lamp, pod, ride, rod } from '../rides';
import { Builder, V, RGB, col, mulc, mixc, blob, sweep, circleSec, roundRect, beam, dome } from '../geo';
import type { MobilityKit, VehicleKind } from '../kits';

const bamboo = col(0xb8a458), bambooD = col(0x8a7a40), wood = col(0x8a6240), woodD = col(0x5a3e2b), rope = col(0xcdbf98), straw = col(0xd8c07a), strawD = col(0xb89c5c);
/** Bearers' and porters' clothes: indigo, undyed hemp, brown, with a lacquer red sash now and then. */
const JACKETS = [col(0x2f4a6e), col(0x3b5a82), col(0xc9bb98), col(0x6a5238), col(0x4a5a68), col(0xd8cfb4)];
const LACQ = col(0x7a2420);
/** Palanquin cloth: indigo, madder, undyed with a dark border. */
const CURTAINS = [col(0x2f4a6e), col(0xa8483a), col(0xd8cfb4), col(0x4a6a58)];
const seedPick = <T>(a: readonly T[], seed: number, k = 0): T => a[(((seed + k) * 2654435761) >>> 0) % a.length]!;
const sec = (w: number, h: number, r: number, lod: number) => roundRect(w, h, r, lod === 0 ? 2 : 1);

/** A walking man facing +x at (x, z) in the village's own clothes, caught mid-step; a porter's load rests on his shoulder. */
function bearer(b: Builder, x: number, z: number, lod: number, coat: RGB, seed: number): void {
  aboard(b, residents.figure, { x, y: 0, z, s: 0.86, seed: 3 + 3 * (seed % 2), sit: 'stride', leaves: false }, { coat, hat: straw }, lod);
}

const pole = (b: Builder, a: V, c: V, r: number): void => { sweep(b, [a, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 + 0.006, (a[2] + c[2]) / 2], c], circleSec(r, 5), (t) => mixc(bamboo, bambooD, 0.4 * t), { up: [0, 0, 1], round: 0.5, full: true }); };

/** A kago: a woven bamboo basket-cabin with a rounded mat roof and a curtain, slung under a long pole that two bearers carry on their shoulders. */
function palanquin(b: Builder, g: Builder, seed: number, lod: number, bob: number): void {
  const curtain = seedPick(CURTAINS, seed), jy = 0.19;
  const bx = 0.215, coat1 = seedPick(JACKETS, seed), coat2 = seedPick(JACKETS, seed, 3);
  bearer(b, -bx, lod === 2 ? 0.03 : 0.058, lod, coat2, seed);
  bearer(b, bx, lod === 2 ? 0.03 : 0.058, lod, coat1, seed + 1);
  if (lod === 2) {
    sweep(b, [[-0.095, 0.125, 0], [0.095, 0.125, 0]], sec(0.1, 0.09, 0.03, lod), () => curtain, { up: [0, 1, 0], round: 0.7 });
    dome(b, [0, 0.182, 0], [0, 1, 0], [1, 0, 0], 0.115, 0.1, 0.05, () => straw, 1, 6);
    pole(b, [-0.33, jy, 0], [0.33, jy, 0], 0.011);
    for (const sx of [-0.07, 0.07]) rod(b, [[sx, jy, 0], [sx, 0.17, 0]], 0.005, rope, lod);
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
  bearer(b, 0.05, 0, lod, coat, seed);
  if (lod === 2) {
    pole(b, [0, py, -half - 0.04], [0, py, half + 0.04], 0.01);
    for (const sg of [-1, 1]) { rod(b, [[0, py, sg * half], [0, 0.09, sg * half]], 0.005, rope, lod); pod(b, [0, 0.07, sg * half], [0.044, 0.042, 0.044], kind === 0 ? straw : kind === 1 ? wood : strawD, lod); }
    return;
  }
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
  spin(b, x, y, z, r, () => planks(b, x, y, z, r, lod, thick));
}
function planks(b: Builder, x: number, y: number, z: number, r: number, lod: number, thick: number): void {
  sweep(b, [[x, y, z - thick / 2], [x, y, z + thick / 2]], circleSec(r, lod === 2 ? 8 : lod ? 12 : 18), (_t, m) => mulc(wood, m % 4 === 3 ? 0.85 : 1), { up: [1, 0, 0], round: 0.35, full: true });
  if (lod === 2) return;
  // cross battens and iron studs on both faces: the turning reads from the street
  for (const sg of [-1, 1]) for (const a of [0.4, 0.4 + Math.PI / 2]) sweep(b, [[x - Math.cos(a) * r * 0.82, y - Math.sin(a) * r * 0.82, z + sg * thick * 0.52], [x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82, z + sg * thick * 0.52]], circleSec(r * 0.08, lod ? 4 : 5), () => woodD, { up: [0, 0, 1], round: 0.5 });
  sweep(b, [[x, y, z - thick * 0.75], [x, y, z + thick * 0.75]], circleSec(r * 0.28, lod ? 6 : 9), () => mulc(woodD, 1.1), { up: [1, 0, 0], round: 0.5, full: true });
  if (lod === 0) sweep(b, [[x, y, z - thick * 0.6], [x, y, z + thick * 0.6]], circleSec(r * 1.01, 18), () => mulc(woodD, 0.8), { up: [1, 0, 0], round: 0.25, full: true, scale: (t) => (t < 0.15 || t > 0.85 ? 1 : 0.94) });
}

/** An ox facing +x about (ox0, 0), under its yoke. */
function ox(b: Builder, ox0: number, coat: RGB, lod: number): void {
  placeCreature(b, BEASTS.ox({ coat }), Math.min(2, lod + 1), { x: ox0, yaw: Math.PI / 2, k: 0.9, fwd: 0 });
  if (lod === 0) sweep(b, [[ox0 + 0.085, 0.19, -0.06], [ox0 + 0.085, 0.215, 0], [ox0 + 0.085, 0.19, 0.06]], circleSec(0.01, 5), () => wood, { up: [1, 0, 0], round: 0.5 });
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
  aboard(b, residents.figure, { x: -0.065, y: 0.125, s: 0.68, seed: seed + 5 }, { coat: seedPick(JACKETS, seed), hat: straw }, lod);
  if (lod === 2) pod(b, [-0.19, 0.17, 0], [0.11, 0.065, 0.09], strawD, lod);
  for (const sg of [-1, 1]) beam(b, [-0.1, 0.09, sg * 0.05], [0.12, 0.17, sg * 0.036], 0.012, 0.012, 0.005, () => wood);
  rod(b, [[-0.3, 0.11, 0.08], [-0.3, 0.2, 0.08]], 0.005, woodD, lod); // the night lantern at the back
  lamp(g, [-0.3, 0.205, 0.08], 0.017, col(0xff9a50), lod);
}

/** A Chinese wheelbarrow: one big central wheel with a wooden frame (a guard over it) and two long handles; a man pushes it behind, loaded with sacks. */
function wheelbarrow(b: Builder, seed: number, lod: number): void {
  const cx = 0.03, r = 0.085;
  plankWheel(b, cx, r, 0, r, lod, 0.02);
  if (lod === 2) {
    pod(b, [cx, 0.23, 0], [0.1, 0.048, 0.07], col(0xd9c9a0), lod);
    for (const sg of [-1, 1]) rod(b, [[0.12, 0.17, sg * 0.062], [-0.19, 0.12, sg * 0.05]], 0.011, wood, lod);
    for (const sg of [-1, 1]) rod(b, [[cx, 0.215, sg * 0.05], [cx, r, sg * 0.022]], 0.008, woodD, lod);
    bearer(b, -0.2, 0, lod, seedPick(JACKETS, seed), seed);
    return;
  }
  for (const sg of [-1, 1]) {
    // handle: from the front of the frame past the wheel back to the pusher's hands
    sweep(b, [[0.12, 0.15, sg * 0.065], [cx, 0.17, sg * 0.065], [-0.19, 0.125, sg * 0.05]], circleSec(0.011, 5), () => wood, { up: [0, 0, 1], round: 0.5, full: true });
    sweep(b, [[cx, 0.17, sg * 0.065], [cx, r, sg * 0.04]], circleSec(0.007, 4), () => woodD, { up: [0, 0, 1], round: 0.5 }); // wheel support
  }
  for (const sg of [-1, 1]) for (const dx of [-0.06, 0.06]) rod(b, [[cx + dx, 0.215, sg * 0.055], [cx + dx, 0.155, sg * 0.062]], 0.007, woodD, lod); // the posts under the load
  sweep(b, [[cx - 0.085, 0.215, 0], [cx + 0.085, 0.215, 0]], sec(0.13, 0.02, 0.008, lod), () => bamboo, { up: [0, 1, 0], round: 0.5 }); // load platform
  const cols = [col(0xd9c9a0), col(0xc9b48a), col(0xe0d4b8)];
  for (let i = 0; i < 3; i++) blob(b, [cx - 0.05 + i * 0.05, 0.245 + 0.012 * (i % 2), (i - 1) * 0.03], [0.034, 0.03, 0.034], (k) => mulc(cols[i]!, 0.8 + 0.2 * (1 - k / 3)), { rows: 3, cols: lod ? 6 : 8 });
  if (lod === 0) beam(b, [cx - 0.1, 0.27, -0.06], [cx + 0.1, 0.27, 0.06], 0.007, 0.007, 0.003, () => rope);
  bearer(b, -0.2, 0, lod, seedPick(JACKETS, seed), seed);
  if (lod === 0) for (const sg of [-1, 1]) sweep(b, [[-0.2, 0.17, sg * 0.036], [-0.185, 0.125, sg * 0.05]], circleSec(0.011, 4), () => seedPick(JACKETS, seed), { up: [0, 0, 1], round: 0.6, full: true });
}

/** A festival cart: a red lacquer deck on solid wheels, a little pavilion with a swept tile roof hung with paper lanterns, a drummer under it and a man drawing it by two shafts. */
function festival(b: Builder, g: Builder, seed: number, lod: number): void {
  const cloth = seedPick(CURTAINS, seed), tile = col(0x565e66), gold = col(0xd9a84e);
  hullBox(b, -0.27, -0.01, 0.105, 0.17, 0.052, 0.018, LACQ, lod);
  if (lod < 2) hullBox(b, -0.265, -0.015, 0.136, 0.178, 0.014, 0.006, gold, lod);
  for (const sg of [-1, 1]) for (const x of [-0.215, -0.065]) plankWheel(b, x, 0.064, sg * 0.102, 0.064, lod);
  for (const sg of [-1, 1]) for (const x of [-0.25, -0.03]) rod(b, [[x, 0.13, sg * 0.072], [x, 0.37, sg * 0.072]], 0.01, LACQ, lod);
  // the roof: a swept hip with lifted eaves and a gold finial
  const n = [8, 6, 4][lod]!, eave = (x: number, y: number, w: number): V[] => Array.from({ length: n + 1 }, (_, k): V => { const u = (k / n) * 2 - 1; return [x, y - 0.045 * Math.abs(u) + 0.03 * u * u * u * u, u * w]; });
  b.add([eave(-0.3, 0.425, 0.115), eave(-0.23, 0.445, 0.09), eave(-0.14, 0.455, 0.082), eave(-0.05, 0.445, 0.09), eave(0.02, 0.425, 0.115)], (i, j) => mulc(tile, (j % 2 ? 1.12 : 0.95) * (i === 0 || i === 4 ? 0.85 : 1)), { inside: [-0.14, 0.27, 0], group: 'roof' });
  hullBox(b, -0.27, -0.01, 0.378, 0.19, 0.02, 0.008, mulc(LACQ, 0.85), lod);
  for (const x of [-0.25, -0.03]) rod(b, [[x, 0.37, 0], [x, 0.445, 0]], 0.009, LACQ, lod);
  for (const sg of [-1, 1]) for (const x of lod === 2 ? [-0.27, -0.01] : [-0.27, -0.14, -0.01]) rod(b, [[x, 0.34, sg * 0.108], [x === -0.14 ? x : x * 0.93 - 0.01, 0.42, sg * 0.085]], 0.004, woodD, lod); // the lanterns' cords
  rod(b, [[-0.25, 0.455, 0], [-0.03, 0.455, 0]], 0.012, mulc(tile, 0.7), lod);
  pod(b, [-0.14, 0.475, 0], [0.022, 0.026, 0.022], gold, lod);
  for (const sg of [-1, 1]) for (const x of lod === 2 ? [-0.27, -0.01] : [-0.27, -0.14, -0.01]) pod(g, [x, 0.33, sg * 0.108], [0.022, 0.03, 0.022], col(0xff8a4a), lod === 0 ? 1 : 2);
  aboard(b, residents.figure, { x: -0.15, y: 0.145, s: 0.62, seed: seed + 2 }, { coat: cloth, hat: col(0xb8352c) }, lod);
  if (lod < 2) sweep(b, [[-0.085, 0.17, 0], [-0.04, 0.17, 0]], circleSec(0.032, lod ? 6 : 10), () => col(0xc9552f), { up: [0, 1, 0], round: 0.3, full: true }); // the drum
  for (const sg of [-1, 1]) rod(b, [[-0.02, 0.11, sg * 0.05], [0.17, 0.14, sg * 0.05]], 0.008, woodD, lod);
  aboard(b, residents.figure, { x: 0.18, y: 0, s: 0.86, seed: seed + 5, sit: 'stride', leaves: false }, { coat: seedPick(JACKETS, seed), hat: straw }, lod);
  lamp(g, [0.0, 0.118, 0.05], 0.014, LANTERN, lod);
}

const kind = (id: string, share: number, speed: number, parks: boolean, fn: (b: Builder, g: Builder, lod: number, seed: number) => void): VehicleKind => ({
  id, share, speed, travelHeight: 0, parks,
  build(b, g, x, z, yaw, lod, seed = 0) { ride(b, g, x, z, yaw, 1.1, () => fn(b, g, lod, seed)); },
});
export const mobility: MobilityKit = { vehicles: [
  kind('kago', 35, 0.6, true, (b, g, lod, seed) => { palanquin(b, g, seed, lod, 0); rod(b, [[-0.32, 0.195, 0], [-0.32, 0.16, 0]], 0.004, woodD, lod); lamp(g, [-0.32, 0.15, 0], 0.018, LANTERN, lod); }),
  kind('porter', 28, 0.6, false, (b, g, lod, seed) => { porter(b, seed, lod); rod(b, [[0, 0.192, 0.16], [0, 0.158, 0.165]], 0.004, woodD, lod); lamp(g, [0.0, 0.15, 0.165], 0.016, LANTERN, lod); }),
  kind('oxcart', 12, 0.5, true, (b, g, lod, seed) => oxcart(b, g, seed, lod)),
  kind('wheelbarrow', 12, 0.6, false, (b, g, lod, seed) => { wheelbarrow(b, seed, lod); lamp(g, [0.12, 0.165, 0.066], 0.014, LANTERN, lod); }),
  kind('festival', 13, 0.45, true, (b, g, lod, seed) => festival(b, g, seed, lod)),
] };
