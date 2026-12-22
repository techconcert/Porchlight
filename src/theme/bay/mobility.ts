// Porchlight Bay's vehicles (#207): a rounded little hatchback, a delivery van with an awning, an open-top shuttle bus for a harbour outing, an ice-cream truck and a scooter. Toy-like and chunky, heading +x,
// the engine's paint (`body`) on the hatchback, the van's box and the scooter.
import { Builder, RGB, V, col, mulc, mixc, blob, sweep, roundRect } from '../geo';
import { LAMP, TAIL, aboard, arch, hullBox, lamp, pod, ride, rod, wheel, type Folk } from '../rides';
import type { MobilityKit, VehicleKind } from '../kits';
import { COATS, person } from './props';

const TYRE = col(0x35333d), CHROME = col(0xd9dde2), CREAM = col(0xf7f0de), DARK = col(0x3c3a48), RED = col(0xd9594a), TEAL = col(0x4f9c94), PINK = col(0xf2a9b8), WAFFLE = col(0xd59a4e), WOOD = col(0xb9793f);
const W = { tyre: TYRE, hub: CHROME };
const folk = (seed: number): Folk => ({ coat: COATS[seed % COATS.length]!, hair: [col(0x4a3222), col(0x2c241f), col(0xc08a4a)][seed % 3]! });

/** Four wheels under their arches. */
function axles(b: Builder, x0: number, x1: number, z: number, r: number, trim: RGB, lod: number): void {
  for (const x of [x0, x1]) for (const sg of [-1, 1]) {
    wheel(b, x, sg * z, r, W, lod);
    if (lod < 2) arch(b, x, r, sg * (z - 0.004), r * 1.24, 0.05, trim, lod);
  }
}
/** Head and tail lamps and the two bumpers. */
function ends(b: Builder, g: Builder, x0: number, x1: number, y: number, z: number, lod: number): void {
  for (const sg of [-1, 1]) { lamp(g, [x1, y, sg * z], 0.022, LAMP, lod); lamp(g, [x0, y, sg * z], 0.017, TAIL, lod); }
  if (lod < 2) for (const x of [x0 + 0.004, x1 - 0.004]) rod(b, [[x, y - 0.042, -z - 0.03], [x, y - 0.042, z + 0.03]], 0.016, CHROME, lod);
}
/** A roof on four pillars with open windows. */
function cab(b: Builder, x0: number, x1: number, lean: number, y0: number, y1: number, w: number, pillar: RGB, roof: RGB, lod: number): void {
  hullBox(b, x0 - 0.008, x1 - lean + 0.014, y1, w * 1.04, 0.04, 0.019, roof, lod);
  for (const sg of [-1, 1]) for (const [a, c] of [[x1 + 0.014, x1 - lean], [x0, x0 + 0.012]]) rod(b, [[a!, y0, sg * (w / 2 - 0.014)], [c!, y1, sg * (w / 2 - 0.018)]], 0.013, pillar, lod);
}

/** The hatchback: a round little egg of a car with a cream roof. */
function hatch(b: Builder, g: Builder, lod: number, seed: number, body: RGB): void {
  hullBox(b, -0.205, 0.2, 0.112, 0.21, 0.108, 0.05, body, lod);
  pod(b, [0.185, 0.108, 0], [0.062, 0.05, 0.103], body, lod); // the round nose
  hullBox(b, -0.2, -0.13, 0.172, 0.2, 0.05, 0.022, body, lod); // the hatch
  cab(b, -0.175, 0.085, 0.05, 0.155, 0.296, 0.196, body, CREAM, lod);
  axles(b, -0.135, 0.14, 0.112, 0.058, mulc(body, 0.72), lod);
  aboard(b, person, { x: -0.015, y: 0.105, s: 0.5, seed: 1 + seed }, folk(seed), lod);
  if (lod < 2) { rod(b, [[0.07, 0.17, -0.035], [0.07, 0.17, 0.035]], 0.008, DARK, lod); rod(b, [[-0.16, 0.308, 0.05], [-0.05, 0.308, 0.05]], 0.008, CHROME, lod); }
  if (lod === 0) for (const sg of [-1, 1]) pod(b, [0.1, 0.178, sg * 0.118], [0.012, 0.016, 0.02], body, lod); // mirrors
  ends(b, g, -0.222, 0.238, 0.118, 0.064, lod);
}

/** A striped awning along the side, its outer edge scalloped. */
function awning(b: Builder, x0: number, x1: number, y: number, z: number, a: RGB, lod: number): void {
  const n = lod === 2 ? 3 : 5, w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * w, c = i % 2 ? CREAM : a;
    sweep(b, [[x, y, z - 0.012], [x, y - 0.028, z + 0.055]], roundRect(w * 1.02, 0.014, 0.006, lod === 0 ? 2 : 0), () => c, { up: [0, 1, 0], round: 0.2 });
    if (lod === 0) pod(b, [x, y - 0.036, z + 0.057], [w * 0.5, 0.014, 0.008], c, lod);
  }
}

/** The delivery van: a tall rounded box in the house colour with a shop awning over its side. */
function van(b: Builder, g: Builder, lod: number, seed: number, body: RGB): void {
  hullBox(b, -0.25, 0.245, 0.11, 0.215, 0.096, 0.042, mulc(body, 0.85), lod);
  hullBox(b, -0.255, 0.04, 0.232, 0.212, 0.175, 0.03, body, lod); // the load box
  cab(b, 0.06, 0.2, 0.04, 0.155, 0.306, 0.198, body, body, lod);
  axles(b, -0.16, 0.165, 0.114, 0.058, DARK, lod);
  aboard(b, person, { x: 0.11, y: 0.115, s: 0.5, seed: 3 + seed }, folk(seed + 2), lod);
  awning(b, -0.21, 0.01, 0.3, 0.11, RED, lod);
  if (lod < 2) {
    for (const sg of [-1, 1]) hullBox(b, -0.2, 0.0, 0.212, 0.006, 0.07, 0.003, CREAM, lod, { z: sg * 0.108 }); // the sign panel
    for (let i = 0; i < 3; i++) pod(b, [-0.16 + i * 0.07, 0.325 + 0.006 * (i % 2), -0.03], [0.034, 0.026, 0.04], [WOOD, mixc(WOOD, CREAM, 0.4), WOOD][i]!, lod); // parcels on the roof
  }
  ends(b, g, -0.268, 0.258, 0.11, 0.068, lod);
}

/** The shuttle: a long open-top bus with benches, a brass-capped rail and passengers. */
function shuttle(b: Builder, g: Builder, lod: number, seed: number): void {
  const paint = [TEAL, RED, col(0x5b83c7)][seed % 3]!;
  hullBox(b, -0.29, 0.285, 0.125, 0.23, 0.11, 0.048, paint, lod);
  for (const sg of [-1, 1]) {
    hullBox(b, -0.28, 0.14, 0.205, 0.022, 0.06, 0.01, CREAM, lod, { z: sg * 0.104 }); // the low side walls
    if (lod < 2) rod(b, [[-0.28, 0.252, sg * 0.106], [0.14, 0.252, sg * 0.106]], 0.009, col(0xc9a04a), lod);
  }
  hullBox(b, -0.292, -0.27, 0.215, 0.215, 0.085, 0.01, CREAM, lod); // the back
  hullBox(b, 0.18, 0.285, 0.2, 0.215, 0.07, 0.035, paint, lod); // the bonnet
  cab(b, 0.14, 0.235, 0.03, 0.2, 0.356, 0.2, paint, CREAM, lod);
  axles(b, -0.19, 0.19, 0.12, 0.062, mulc(paint, 0.7), lod);
  for (const [i, x] of [-0.21, -0.09, 0.03].entries()) {
    if (lod < 2) hullBox(b, x - 0.045, x - 0.02, 0.215, 0.17, 0.075, 0.012, WOOD, lod); // a bench back
    aboard(b, person, { x, y: 0.19, z: i % 2 ? -0.035 : 0.035, s: 0.55, seed: seed + 4 * i, light: true }, folk(seed + i), lod);
  }
  aboard(b, person, { x: 0.165, y: 0.165, s: 0.5, seed: seed + 9 }, { coat: col(0x2f4a6e), hat: col(0x2f4a6e) }, lod);
  ends(b, g, -0.286, 0.298, 0.125, 0.07, lod);
}

/** The ice-cream truck: a mint and cream van with a serving hatch under a pink awning and a great cone on the roof. */
function icecream(b: Builder, g: Builder, lod: number, seed: number): void {
  const mint = col(0x9fd6c4);
  hullBox(b, -0.25, 0.245, 0.118, 0.22, 0.11, 0.046, mint, lod);
  hullBox(b, -0.245, 0.05, 0.25, 0.214, 0.17, 0.038, CREAM, lod);
  cab(b, 0.07, 0.205, 0.04, 0.17, 0.316, 0.2, mint, mint, lod);
  axles(b, -0.16, 0.165, 0.116, 0.058, PINK, lod);
  aboard(b, person, { x: 0.12, y: 0.125, s: 0.5, seed: 2 + seed }, { coat: CREAM, hat: PINK }, lod);
  for (const sg of [-1, 1]) hullBox(b, -0.185, -0.025, 0.245, 0.008, 0.08, 0.004, DARK, lod, { z: sg * 0.107 }); // the hatch
  awning(b, -0.2, -0.01, 0.318, 0.11, PINK, lod);
  // the cone: waffle, two scoops and a cherry
  sweep(b, [[-0.1, 0.33, 0], [-0.1, 0.43, 0]], roundRect(0.07, 0.07, 0.035, lod === 0 ? 3 : 1), () => WAFFLE, { up: [1, 0, 0], scale: (t) => 0.3 + 0.7 * t, round: 0.3 });
  pod(b, [-0.1, 0.455, 0], [0.056, 0.042, 0.056], PINK, lod);
  pod(b, [-0.1, 0.505, 0], [0.042, 0.036, 0.042], CREAM, lod);
  if (lod < 2) pod(b, [-0.1, 0.545, 0], [0.013, 0.013, 0.013], RED, lod);
  if (lod < 2) lamp(g, [-0.105, 0.262, 0.112], 0.012, col(0xffd98a), lod);
  ends(b, g, -0.266, 0.258, 0.118, 0.07, lod);
}

/** A round scooter with its rider. */
function scooter(b: Builder, g: Builder, lod: number, seed: number, body: RGB): void {
  for (const x of [-0.11, 0.125]) wheel(b, x, 0, 0.056, { ...W, width: 0.042 }, lod);
  pod(b, [-0.095, 0.115, 0], [0.095, 0.055, 0.058], body, lod); // the round tail
  hullBox(b, -0.06, 0.09, 0.066, 0.07, 0.026, 0.012, body, lod); // the running board
  sweep(b, [[0.085, 0.066, 0], [0.108, 0.13, 0], [0.104, 0.195, 0]], roundRect(0.085, 0.032, 0.015, lod === 0 ? 3 : 1), () => body, { up: [1, 0, 0], round: 0.6 }); // the leg shield
  rod(b, [[0.102, 0.2, -0.06], [0.102, 0.2, 0.06]], 0.011, DARK, lod);
  if (lod < 2) { arch(b, 0.125, 0.056, 0, 0.072, 0.05, body, lod); hullBox(b, -0.13, -0.035, 0.168, 0.06, 0.022, 0.01, DARK, lod); }
  lamp(g, [0.128, 0.19, 0] as V, 0.02, LAMP, lod);
  lamp(g, [-0.19, 0.12, 0], 0.014, TAIL, lod);
  aboard(b, person, { x: -0.045, y: 0.178, s: 0.72, seed: 5 + seed, sit: 'astride' }, { ...folk(seed + 1), helmet: CREAM }, lod);
  if (lod === 2) blob(b, [-0.02, 0.135, 0], [0.03, 0.05, 0.05], () => folk(seed + 1).coat, { rows: 2, cols: 5 });
}

const kind = (id: string, share: number, speed: number, k: number, fn: (b: Builder, g: Builder, lod: number, seed: number, body: RGB) => void): VehicleKind => ({
  id, share, speed, travelHeight: 0, parks: true,
  build(b, g, x, z, yaw, lod, seed = 0, body = COATS[seed % COATS.length]!) { ride(b, g, x, z, yaw, k, () => fn(b, g, lod, seed, body)); },
});
export const mobility: MobilityKit = { vehicles: [
  kind('hatch', 40, 1, 1.15, hatch),
  kind('van', 20, 1, 1.13, van),
  kind('shuttle', 15, 0.85, 1.1, shuttle),
  kind('icecream', 10, 0.85, 1.1, icecream),
  kind('scooter', 15, 1.1, 1.15, scooter),
] };
