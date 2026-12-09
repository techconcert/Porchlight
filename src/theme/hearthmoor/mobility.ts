// Hearthmoor mobility (R9-HM-05, #153): horse carts (common), hay wagons (rare) and the occasional mounted rider. Procedural, rounded, low-poly, three levels of detail, car-sized footprint (about 0.6 long,
// 0.22 wide before the 1.1 scale, heading +x). The horse leads (+x), the cart or wagon trails behind (-x) on two shafts; a rider does not park. A night lantern hangs from the cart (glow builder).
import { Builder, V, RGB, col, mulc, blob, sweep, circleSec, roundRect, beam, dome } from '../geo';
import type { MobilityKit, VehicleKind } from '../kits';

const SC = 1.1;
const COATS_H = [col(0x6b4a32), col(0x3b2b24), col(0x9a7a55), col(0xcfc9ba), col(0x8a5a38)];
const MANE = [col(0x2b1f1a), col(0x14100e), col(0xd8c8a0), col(0x8a8478), col(0x2b1f1a)];
const wood = col(0x8a6240), woodD = col(0x5a3e2b), iron = col(0x35323a), hay = col(0xd6b04c), hayD = col(0xb8923a), red = col(0xa8322d), leather = col(0x4a3426), lantern = col(0xffbd60);

const sec = (w: number, h: number, r: number, lod: number) => roundRect(w, h, r, lod === 0 ? 2 : 1);

/** A horse facing +x with its hind quarters at x = ox - 0.1 and its nose at about ox + 0.15. `harness`: collar and traces; `saddle`: saddle cloth. */
function horse(b: Builder, ox: number, coat: RGB, mane: RGB, lod: number, harness: boolean, saddle: boolean): void {
  const dark = mulc(coat, 0.72);
  if (lod === 2) {
    sweep(b, [[ox - 0.07, 0.115, 0], [ox + 0.07, 0.12, 0]], sec(0.07, 0.09, 0.03, 2), () => coat, { up: [0, 1, 0], round: 0.4 });
    sweep(b, [[ox + 0.08, 0.14, 0], [ox + 0.15, 0.2, 0]], sec(0.04, 0.05, 0.02, 2), () => coat, { up: [0, 1, 0], round: 0.4 });
    for (const sx of [-0.06, 0.07]) sweep(b, [[ox + sx, 0.075, 0], [ox + sx, 0.01, 0]], sec(0.05, 0.02, 0.008, 2), () => dark, { up: [1, 0, 0], round: 0.2 });
    return;
  }
  // barrel: one rounded tube from croup to chest, deeper in the middle
  sweep(b, [[ox - 0.1, 0.12, 0], [ox, 0.118, 0], [ox + 0.1, 0.126, 0]], roundRect(0.092, 0.1, 0.042, lod === 0 ? 2 : 1), (t, m) => mulc(coat, (m % 4 === 3 ? 0.78 : 0.96) + 0.06 * Math.sin(t * 3)), { up: [0, 1, 0], round: 0.5, full: true, scale: (t) => 0.78 + 0.26 * Math.sin(Math.PI * (0.12 + 0.76 * t)) });
  // neck up and forward, then the head as a tapering tube with a muzzle and ears
  sweep(b, [[ox + 0.075, 0.13, 0], [ox + 0.115, 0.185, 0], [ox + 0.14, 0.222, 0]], circleSec(0.032, lod === 0 ? 8 : 5), (t) => mulc(coat, 0.92 + 0.1 * t), { up: [1, 0, 0], round: 0.4, scale: (t) => 1 - 0.42 * t });
  sweep(b, [[ox + 0.14, 0.232, 0], [ox + 0.205, 0.19, 0]], circleSec(0.02, lod === 0 ? 8 : 5), (t) => mulc(coat, 1 - 0.1 * t), { up: [0, 0, 1], round: 0.5, full: true, scale: (t) => 1 - 0.34 * t });
  blob(b, [ox + 0.205, 0.188, 0], [0.012, 0.012, 0.011], () => dark, { rows: 2, cols: 6 });
  for (const sg of [-1, 1]) {
    beam(b, [ox + 0.136, 0.246, sg * 0.011], [ox + 0.13, 0.275, sg * 0.013], 0.012, 0.009, 0.003, () => coat, { scale: (t) => 1 - 0.7 * t });
    if (lod === 0) blob(b, [ox + 0.172, 0.218, sg * 0.0165], [0.0045, 0.0045, 0.002], () => col(0x1c1614), { rows: 2, cols: 5 });
  }
  // mane along the neck, tail
  sweep(b, [[ox + 0.08, 0.158, 0], [ox + 0.115, 0.215, 0], [ox + 0.138, 0.245, 0]], sec(0.012, 0.016, 0.005, lod), () => mane, { up: [1, 0, 0], round: 0.5 });
  sweep(b, [[ox - 0.105, 0.14, 0], [ox - 0.125, 0.1, 0], [ox - 0.128, 0.055, 0]], sec(0.016, 0.02, 0.007, lod), (t) => mulc(mane, 1 + 0.2 * t), { up: [1, 0, 0], round: 0.5, scale: (t) => 1 - 0.3 * t });
  // four legs with hooves
  for (const [lx, lz] of [[ox + 0.075, 0.02], [ox + 0.075, -0.02], [ox - 0.07, 0.02], [ox - 0.07, -0.02]] as const) {
    sweep(b, [[lx, 0.1, lz], [lx, 0.026, lz]], sec(0.018, 0.02, 0.008, lod), () => coat, { up: [1, 0, 0], round: 0.3, scale: (t) => 1 - 0.28 * t });
    blob(b, [lx, 0.014, lz], [0.012, 0.014, 0.011], () => leather, { rows: 2, cols: 5 });
  }
  if (harness) {
    blob(b, [ox + 0.1, 0.168, 0], [0.016, 0.034, 0.034], () => red, { rows: 2, cols: 8 }); // collar
    if (lod === 0) blob(b, [ox + 0.012, 0.114, 0], [0.01, 0.052, 0.049], () => leather, { rows: 2, cols: 8 });
  }
  if (saddle) {
    blob(b, [ox + 0.005, 0.162, 0], [0.04, 0.012, 0.046], () => red, { rows: 2, cols: 8 });
    blob(b, [ox + 0.005, 0.176, 0], [0.026, 0.012, 0.026], () => leather, { rows: 2, cols: 7 });
  }
}

/** A spoked wheel at (x, y) with its axle along z, rim and hub discs on both faces. */
function wheel(b: Builder, x: number, y: number, z: number, r: number, lod: number): void {
  const half = 0.009, sg = Math.sign(z) || 1;
  sweep(b, [[x, y, z - half], [x, y, z + half]], circleSec(r, lod === 0 ? 14 : 8), () => woodD, { up: [1, 0, 0], round: 0.3 });
  if (lod === 2) return;
  sweep(b, [[x, y, z - half * 0.55], [x, y, z + half * 0.55]], circleSec(r * 0.8, lod === 0 ? 14 : 8), () => mulc(wood, 0.8), { up: [1, 0, 0], round: 0.3 });
  if (lod === 0) {
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI; sweep(b, [[x - Math.cos(a) * r * 0.78, y - Math.sin(a) * r * 0.78, z + sg * 0.0075], [x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78, z + sg * 0.0075]], circleSec(0.0045, 4), () => wood, { up: [0, 0, 1], round: 0.5 }); }
  }
  dome(b, [x, y, z + sg * half], [0, 0, sg], [1, 0, 0], r * 0.26, r * 0.26, 0.012, () => iron, 2, lod === 0 ? 8 : 5);
}

/** Two shafts from the cart to the horse's collar. */
function shafts(b: Builder, x0: number, x1: number, y0: number, y1: number, lod: number): void {
  if (lod === 2) return;
  for (const sg of [-1, 1]) beam(b, [x0, y0, sg * 0.052], [x1, y1, sg * 0.038], 0.012, 0.012, 0.005, () => wood);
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
  for (const sg of [-1, 1]) wheel(b, -0.14, 0.062, sg * 0.1, 0.062, lod);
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
  for (const sg of [-1, 1]) { wheel(b, -0.075, 0.056, sg * 0.1, 0.056, lod); wheel(b, -0.245, 0.056, sg * 0.1, 0.056, lod); }
  shafts(b, -0.1, 0.1, 0.092, 0.145, lod);
  if (lod < 2) { beam(b, [-0.31, 0.12, 0.085], [-0.31, 0.19, 0.085], 0.008, 0.008, 0.003, () => woodD); blob(g, [-0.31, 0.19, 0.085], [0.013, 0.016, 0.013], () => lantern, { rows: 2, cols: 6 }); }
}

/** A rider astride: legs, torso in a madder-red cloak, head with a cap. */
function rider(b: Builder, x: number, lod: number, seed: number): void {
  const cloak = [col(0xa8322d), col(0x4f6a52), col(0x4f6f94)][seed % 3]!, skin = [col(0xf2c9a5), col(0xdfaa84), col(0xb98060)][seed % 3]!, hose = col(0x4a3f33);
  if (lod === 2) { blob(b, [x, 0.235, 0], [0.032, 0.05, 0.03], () => cloak, { rows: 2, cols: 5 }); blob(b, [x + 0.004, 0.3, 0], [0.022, 0.022, 0.022], () => skin, { rows: 2, cols: 5 }); return; }
  for (const sg of [-1, 1]) sweep(b, [[x, 0.2, sg * 0.04], [x + 0.012, 0.155, sg * 0.047]], circleSec(0.013, lod === 0 ? 6 : 4), () => hose, { up: [0, 0, 1], round: 0.3 });
  blob(b, [x, 0.235, 0], [0.034, 0.055, 0.034], (i) => mulc(cloak, 0.82 + 0.2 * (1 - i / 3)), { rows: 3, cols: 8 });
  blob(b, [x - 0.022, 0.2, 0], [0.03, 0.034, 0.04], () => mulc(cloak, 0.8), { rows: 2, cols: 7 }); // cloak flowing behind
  for (const sg of [-1, 1]) blob(b, [x + 0.034, 0.235, sg * 0.03], [0.014, 0.034, 0.013], () => cloak, { rows: 2, cols: 5, rot: 0.5 });
  blob(b, [x + 0.004, 0.3, 0], [0.023, 0.025, 0.023], () => skin, { rows: 3, cols: 7 });
  blob(b, [x, 0.318, 0], [0.026, 0.016, 0.026], () => leather, { rows: 2, cols: 7 });
  if (lod === 0) beam(b, [x + 0.05, 0.19, -0.05], [x + 0.02, 0.4, -0.05], 0.006, 0.006, 0.002, () => woodD); // a staff
}

function withFrame(b: Builder, g: Builder, x: number, z: number, yaw: number, fn: () => void): void {
  const xf = b.xf, gxf = g.xf, cs = Math.cos(yaw), sn = Math.sin(yaw);
  const m = (p: V): V => [(p[0] * cs + p[2] * sn) * SC + x, p[1] * SC, (-p[0] * sn + p[2] * cs) * SC + z];
  b.xf = (p) => xf(m(p)); g.xf = (p) => gxf(m(p));
  try { fn(); } finally { b.xf = xf; g.xf = gxf; }
}

const horseCart: VehicleKind = {
  id: 'horsecart', share: 80, speed: 0.7, travelHeight: 0, parks: true,
  build(b, g, x, z, yaw, lod, seed = 0, bodyCol) {
    withFrame(b, g, x, z, yaw, () => { horse(b, 0.14, COATS_H[seed % COATS_H.length]!, MANE[seed % MANE.length]!, lod, true, false); cart(b, g, bodyCol ?? wood, lod); });
  },
};
const hayWagon: VehicleKind = {
  id: 'haywagon', share: 15, speed: 0.7, travelHeight: 0, parks: true,
  build(b, g, x, z, yaw, lod, seed = 0, bodyCol) {
    withFrame(b, g, x, z, yaw, () => { horse(b, 0.14, COATS_H[(seed + 2) % COATS_H.length]!, MANE[(seed + 2) % MANE.length]!, lod, true, false); wagon(b, g, bodyCol ?? wood, lod); });
  },
};
const mounted: VehicleKind = {
  id: 'rider', share: 5, speed: 0.7, travelHeight: 0, parks: false,
  build(b, g, x, z, yaw, lod, seed = 0) {
    withFrame(b, g, x, z, yaw, () => { horse(b, 0, COATS_H[(seed + 1) % COATS_H.length]!, MANE[(seed + 1) % MANE.length]!, lod, false, true); rider(b, 0.005, lod, seed); });
  },
};

export const mobility: MobilityKit = { vehicles: [horseCart, hayWagon, mounted] };
