// Hearthmoor mobility (R9-HM-05, #153): horse carts (common), hay wagons (rare) and the occasional mounted rider. Procedural, rounded, low-poly, three levels of detail, car-sized footprint (about 0.6 long,
// 0.22 wide before the 1.1 scale, heading +x). The horse leads (+x), the cart or wagon trails behind (-x) on two shafts; a rider does not park. A night lantern hangs from the cart (glow builder).
import { BEASTS, placeCreature, spin } from '../creatures';
import { residents } from './residents';
import { placeFigure } from '../people';
import { Builder, V, RGB, col, mulc, blob, sweep, circleSec, roundRect, beam, dome } from '../geo';
import type { MobilityKit, VehicleKind } from '../kits';

const SC = 1.1;
/** Cart and wagon boards: natural oak and weathered wood, now and then a muted red or blue painted board. The engine's car tint (purple, green) is ignored. */
const BOARDS = [col(0xb08a58), col(0x9a7448), col(0x8a6a4a), col(0x7a6650), col(0xa88458), col(0x6d5a44), col(0xb08a58), col(0x9a4a3a), col(0x4f6f94), col(0x8a6a4a)];
const boardsFor = (seed: number): RGB => BOARDS[((seed * 2654435761) >>> 0) % BOARDS.length]!;
const COATS_H = [col(0x6b4a32), col(0x3b2b24), col(0x9a7a55), col(0xcfc9ba), col(0x8a5a38)];
const MANE = [col(0x2b1f1a), col(0x14100e), col(0xd8c8a0), col(0x8a8478), col(0x2b1f1a)];
const wood = col(0x8a6240), woodD = col(0x5a3e2b), iron = col(0x35323a), hay = col(0xd6b04c), hayD = col(0xb8923a), leather = col(0x4a3426), lantern = col(0xffbd60);

const sec = (w: number, h: number, r: number, lod: number) => roundRect(w, h, r, lod === 0 ? 2 : 1);

/** A horse facing +x about (ox, 0): the shared animal, in a padded collar when in harness, under a saddle cloth when ridden. */
function horse(b: Builder, ox: number, coat: RGB, mane: RGB, lod: number, harness: boolean, saddle: boolean): void {
  placeCreature(b, BEASTS.horse({ coat, mane, tack: harness ? leather : saddle ? col(0x8a2f2a) : undefined }), Math.min(2, lod + 1), { x: ox, yaw: Math.PI / 2, k: 0.85, fwd: 0 });
  if (harness && lod === 0) for (const sg of [-1, 1]) beam(b, [ox + 0.06, 0.16, sg * 0.05], [ox - 0.06, 0.145, sg * 0.05], 0.007, 0.006, 0.002, () => leather); // the traces
}

function wheel(b: Builder, x: number, y: number, z: number, r: number, lod: number): void {
  spin(b, x, y, 0, r, () => rim(b, x, y, z, r, lod));
}
function rim(b: Builder, x: number, y: number, z: number, r: number, lod: number): void {
  const half = 0.009, sg = Math.sign(z) || 1;
  if (lod === 2) { sweep(b, [[x, y, z - half], [x, y, z + half]], circleSec(r, 8), () => woodD, { up: [1, 0, 0], round: 0.3 }); return; }
  // A felloe rim (a smooth ring) with spokes and a turned hub: open between the spokes, no solid disc.
  const n = lod === 0 ? 24 : 10, rim: [number, number, number][] = Array.from({ length: n + 1 }, (_, i) => [x + Math.cos((i / n) * Math.PI * 2) * r * 0.93, y + Math.sin((i / n) * Math.PI * 2) * r * 0.93, z]);
  sweep(b, rim, circleSec(r * 0.1, lod === 0 ? 7 : 5), (t) => mulc(woodD, 0.9 + 0.15 * Math.sin(t * 40)), { up: [0, 0, 1], round: 0.5 });
  const ns = lod === 0 ? 8 : 4;
  for (let k = 0; k < ns; k++) { const a = (k / ns) * Math.PI * 2 + 0.2; sweep(b, [[x, y, z], [x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86, z]], circleSec(lod === 0 ? 0.0048 : 0.0055, 5), () => wood, { up: [0, 0, 1], round: 0.5 }); }
  sweep(b, [[x, y, z - half * 1.1], [x, y, z + half * 1.1]], circleSec(r * 0.2, lod === 0 ? 8 : 6), () => mulc(wood, 0.85), { up: [1, 0, 0], round: 0.5 });
  dome(b, [x, y, z + sg * half * 1.1], [0, 0, sg], [1, 0, 0], r * 0.13, r * 0.13, 0.008, () => iron, 2, lod === 0 ? 8 : 5);
}

/** Two shafts from the cart to the horse's collar. */
function shafts(b: Builder, x0: number, x1: number, y0: number, y1: number, lod: number): void {
  if (lod === 2) return;
  for (const sg of [-1, 1]) beam(b, [x0, y0, sg * 0.052], [x1, y1, sg * 0.038], 0.012, 0.012, 0.005, () => wood);
}

/** A carter on the front board. */
function driver(b: Builder, x: number, y: number, seed: number, lod: number): void {
  if (lod) { // from further off: a coat and a head
    blob(b, [x, y + 0.04, 0], [0.028, 0.05, 0.034], () => col(0x4f6a52), { rows: 2, cols: 5 }); blob(b, [x + 0.006, y + 0.115, 0], [0.032, 0.032, 0.032], () => col(0xd8b090), { rows: 2, cols: 5 });
    return;
  }
  placeFigure(residents.figure, b, { x, y, z: 0, yaw: Math.PI / 2, s: 0.7, seed, coat: [col(0x4f6a52), col(0xa8322d)][seed % 4 ? 1 : 0]!, lod: 2, sit: 'sit' });
}

/** The cart: a low bed with side boards, a driver's bench and two big wheels. */
function cart(b: Builder, g: Builder, body: RGB, lod: number): void {
  const bed = (x0: number, x1: number, y: number, w: number) => sweep(b, [[x0, y, 0], [x1, y, 0]], sec(w, 0.018, 0.007, lod), (_t, m) => mulc(body, m % 4 === 3 ? 0.78 : 1), { up: [0, 1, 0], round: 0.4 });
  bed(-0.3, -0.04, 0.1, 0.17);
  for (const sg of [-1, 1]) {
    sweep(b, [[-0.3, 0.134, sg * 0.082], [-0.04, 0.134, sg * 0.082]], sec(0.012, 0.05, 0.005, lod), (_t, m) => mulc(body, m % 4 === 3 ? 0.7 : 0.9), { up: [0, 1, 0], round: 0.4 });
  }
  sweep(b, [[-0.3, 0.134, -0.082], [-0.3, 0.134, 0.082]], sec(0.012, 0.05, 0.005, lod), () => mulc(body, 0.85), { up: [0, 1, 0], round: 0.4 });
  if (lod === 0) {
    // sacks and a barrel in the bed, a bench seat
    blob(b, [-0.2, 0.15, 0.03], [0.034, 0.03, 0.03], () => col(0xd9c9a0), { rows: 3, cols: 8 });
    blob(b, [-0.255, 0.145, -0.025], [0.026, 0.025, 0.026], () => col(0xc9b48a), { rows: 3, cols: 8 });
    sweep(b, [[-0.1, 0.148, -0.05], [-0.1, 0.148, 0.05]], sec(0.024, 0.014, 0.006, 0), () => woodD, { up: [0, 1, 0], round: 0.4 });
  } else if (lod === 1) blob(b, [-0.2, 0.15, 0.02], [0.04, 0.03, 0.04], () => col(0xd9c9a0), { rows: 2, cols: 6 });
  for (const sg of [-1, 1]) wheel(b, -0.14, 0.072, sg * 0.104, 0.072, lod);
  if (lod < 2) driver(b, -0.1, 0.16, 2, lod);
  shafts(b, -0.1, 0.1, 0.092, 0.145, lod);
  if (lod < 2) { // night lantern at the back
    beam(b, [-0.3, 0.12, 0.08], [-0.3, 0.2, 0.08], 0.008, 0.008, 0.003, () => woodD);
    blob(g, [-0.3, 0.2, 0.08], [0.014, 0.017, 0.014], () => lantern, { rows: 2, cols: 6 });
  }
}

/** A hay wagon: longer bed, four wheels, a rounded heap of hay. */
function wagon(b: Builder, g: Builder, body: RGB, lod: number): void {
  sweep(b, [[-0.31, 0.105, 0], [-0.04, 0.105, 0]], sec(0.18, 0.018, 0.007, lod), (_t, m) => mulc(body, m % 4 === 3 ? 0.78 : 1), { up: [0, 1, 0], round: 0.4 });
  for (const sg of [-1, 1]) sweep(b, [[-0.31, 0.13, sg * 0.086], [-0.04, 0.13, sg * 0.086]], sec(0.01, 0.036, 0.004, lod), () => mulc(body, 0.88), { up: [0, 1, 0], round: 0.4 });
  const r = lod === 2 ? 2 : lod === 1 ? 3 : 4, c = lod === 2 ? 7 : lod === 1 ? 9 : 12;
  blob(b, [-0.175, 0.15, 0], [0.145, 0.085, 0.092], (i) => mulc(i < 2 ? hay : hayD, 0.9 + 0.12 * (1 - i / r)), { rows: r, cols: c });
  if (lod === 0) for (let k = 0; k < 5; k++) blob(b, [-0.27 + k * 0.055, 0.214 - 0.012 * Math.sin((k / 4) * Math.PI), (k % 2 ? 1 : -1) * 0.025], [0.032, 0.014, 0.03], () => hay, { rows: 2, cols: 6, rot: k });
  for (const sg of [-1, 1]) { wheel(b, -0.075, 0.064, sg * 0.104, 0.064, lod); wheel(b, -0.245, 0.064, sg * 0.104, 0.064, lod); }
  if (lod < 2) driver(b, -0.06, 0.15, 4, lod);
  shafts(b, -0.1, 0.1, 0.092, 0.145, lod);
  if (lod < 2) { beam(b, [-0.31, 0.12, 0.085], [-0.31, 0.19, 0.085], 0.008, 0.008, 0.003, () => woodD); blob(g, [-0.31, 0.19, 0.085], [0.013, 0.016, 0.013], () => lantern, { rows: 2, cols: 6 }); }
}

/** A rider astride in the village's own clothes, holding a staff. */
function rider(b: Builder, x: number, lod: number, seed: number): void {
  placeFigure(residents.figure, b, { x, y: 0.215, z: 0, yaw: Math.PI / 2, s: 0.8, seed: seed * 3, coat: [col(0xa8322d), col(0x4f6a52), col(0x4f6f94)][seed % 3]!, lod, sit: 'astride' });
  if (lod === 0) beam(b, [x + 0.05, 0.19, -0.07], [x + 0.02, 0.4, -0.07], 0.006, 0.006, 0.002, () => woodD); // a staff
}

function withFrame(b: Builder, g: Builder, x: number, z: number, yaw: number, fn: () => void): void {
  const xf = b.xf, gxf = g.xf, cs = Math.cos(yaw), sn = Math.sin(yaw);
  const m = (p: V): V => [(p[0] * cs + p[2] * sn) * SC + x, p[1] * SC, (-p[0] * sn + p[2] * cs) * SC + z];
  b.xf = (p) => xf(m(p)); g.xf = (p) => gxf(m(p));
  try { fn(); } finally { b.xf = xf; g.xf = gxf; }
}

const horseCart: VehicleKind = {
  id: 'horsecart', share: 80, speed: 0.7, travelHeight: 0, parks: true,
  build(b, g, x, z, yaw, lod, seed = 0) {
    withFrame(b, g, x, z, yaw, () => { horse(b, 0.14, COATS_H[seed % COATS_H.length]!, MANE[seed % MANE.length]!, lod, true, false); cart(b, g, boardsFor(seed), lod); });
  },
};
const hayWagon: VehicleKind = {
  id: 'haywagon', share: 15, speed: 0.7, travelHeight: 0, parks: true,
  build(b, g, x, z, yaw, lod, seed = 0) {
    withFrame(b, g, x, z, yaw, () => { horse(b, 0.14, COATS_H[(seed + 2) % COATS_H.length]!, MANE[(seed + 2) % MANE.length]!, lod, true, false); wagon(b, g, boardsFor(seed + 5), lod); });
  },
};
const mounted: VehicleKind = {
  id: 'rider', share: 5, speed: 0.7, travelHeight: 0, parks: false,
  build(b, g, x, z, yaw, lod, seed = 0) {
    withFrame(b, g, x, z, yaw, () => { horse(b, 0, COATS_H[(seed + 1) % COATS_H.length]!, MANE[(seed + 1) % MANE.length]!, lod, false, true); rider(b, 0.005, lod, seed); });
  },
};

export const mobility: MobilityKit = { vehicles: [horseCart, hayWagon, mounted] };
