// Red Dust vehicles (#207, R12 #137): an open rover (common), the pressurised crew rover, a cargo crawler on tracks, a one-wheeled hopper bike and a little lander that hops along the Track on its thruster.
// Rounded white hulls, safety orange and fat dark tyres, a car-sized footprint, heading +x. The wheeled ones park in the marked bays of the Track (drawn by `props.hitch` as a berm-edged charging bay); the lander flies.
import { Builder, V, RGB, col, mulc, sweep, circleSec } from '../geo';
import { LAMP, aboard, arch, hullBox, lamp, pod, ride, rod, rotor, wheel } from '../rides';
import { spin } from '../creatures';
import { residents } from './residents';
import type { MobilityKit, VehicleKind } from '../kits';

const WHITE = col(0xedebe6), ALU = col(0xc9ced3), ALU_D = col(0x8f969f), ORANGE = col(0xd06238), TYRE = col(0x3a3c42), HUB = col(0xd8dbdc), SEAT = col(0x4a4e54), PANEL = col(0x35507a), GOLD = col(0xd9a84e), RED = col(0xff4a3a), GLASS = col(0x5a92b4), JET = col(0x8fd8ff);
const BODIES = [WHITE, ALU, col(0xe8d8b8), col(0xd8a050)];
const W = { tyre: TYRE, hub: HUB };
const suit = (seed: number) => ({ coat: WHITE, helmet: seed % 3 ? WHITE : ORANGE });
const crewman = (b: Builder, x: number, y: number, z: number, seed: number, lod: number, sit: 'sit' | 'astride' = 'sit'): void => aboard(b, residents.figure, { x, y, z, s: 0.66, seed, sit }, suit(seed), lod);
function headlamps(g: Builder, x: number, y: number, z: number, lod: number): void { for (const sg of [-1, 1]) lamp(g, [x, y, sg * z], 0.015, LAMP, lod); }

/** The open rover: a low tray on four fat wheels, two seats, a roll frame, a battery box and a dish. */
function openRover(b: Builder, g: Builder, lod: number, seed: number): void {
  const body = BODIES[seed % BODIES.length]!;
  for (const x of [-0.17, 0.17]) for (const sg of [-1, 1]) { wheel(b, x, sg * 0.122, 0.068, W, lod); if (lod < 2) arch(b, x, 0.068, sg * 0.12, 0.084, 0.052, ORANGE, lod); }
  hullBox(b, -0.215, 0.215, 0.108, 0.19, 0.056, 0.024, body, lod);
  hullBox(b, -0.215, -0.1, 0.158, 0.165, 0.07, 0.028, ORANGE, lod); // the battery box
  hullBox(b, 0.12, 0.215, 0.14, 0.17, 0.04, 0.019, body, lod); // the nose
  for (const sg of [-1, 1]) {
    pod(b, [0.01, 0.145, sg * 0.046], [0.045, 0.024, 0.038], SEAT, lod);
    hullBox(b, -0.062, -0.036, 0.195, 0.066, 0.1, 0.013, SEAT, lod, { z: sg * 0.046 }); // the seat back
    rod(b, [[-0.075, 0.13, sg * 0.092], [-0.06, 0.39, sg * 0.092]], 0.008, ALU, lod);
    rod(b, [[-0.06, 0.39, sg * 0.092], [0.075, 0.385, sg * 0.095], [0.12, 0.15, sg * 0.098]], 0.008, ALU, lod);
  }
  rod(b, [[-0.06, 0.39, -0.092], [-0.06, 0.39, 0.092]], 0.008, ALU, lod);
  crewman(b, 0.02, 0.172, -0.05, seed + 1, lod); if (lod < 2) crewman(b, 0.02, 0.172, 0.05, seed + 4, lod);
  rod(b, [[-0.17, 0.19, 0.05], [-0.17, 0.33, 0.05]], 0.005, ALU_D, lod);
  pod(b, [-0.17, 0.34, 0.05], [0.026, 0.016, 0.038], HUB, lod); // the dish
  lamp(g, [-0.17, 0.2, -0.06], 0.012, RED, lod);
  headlamps(g, 0.222, 0.132, 0.058, lod);
}
/** The pressurised crew rover: a rounded hull with a wide viewport on six wheels. */
function crewRover(b: Builder, g: Builder, lod: number, seed: number): void {
  const body = BODIES[seed % 2]!;
  for (const x of [-0.19, 0, 0.19]) {
    rod(b, [[x, 0.058, -0.126], [x, 0.058, 0.126]], 0.012, ALU_D, lod); // the axle and its strut up into the hull
    rod(b, [[x, 0.058, 0], [x, 0.13, 0]], 0.016, ALU_D, lod);
    for (const sg of [-1, 1]) wheel(b, x, sg * 0.126, 0.058, W, lod);
  }
  hullBox(b, -0.25, 0.22, 0.18, 0.21, 0.16, 0.076, body, lod);
  hullBox(b, -0.256, 0.226, 0.155, 0.218, 0.03, 0.013, ORANGE, lod);
  pod(b, [0.262, 0.2, 0], [0.05, 0.06, 0.09], GLASS, lod);
  lamp(g, [0.306, 0.175, 0], 0.012, col(0xf0d8a8), lod);
  for (const x of [-0.12, -0.02, 0.08]) for (const sg of [-1, 1]) if (lod < 2 || x === -0.02) lamp(g, [x, 0.21, sg * 0.103], 0.017, col(0xf0d8a8), lod);
  if (lod < 2) { hullBox(b, -0.15, 0.04, 0.266, 0.13, 0.018, 0.008, PANEL, lod); rod(b, [[-0.2, 0.25, 0.05], [-0.2, 0.37, 0.05]], 0.005, ALU, lod); }
  pod(b, [0.09, 0.275, 0], [0.034, 0.018, 0.034], ALU, lod);
  lamp(g, [lod === 2 ? -0.255 : -0.296, 0.215, 0.05], 0.012, RED, lod);
  headlamps(g, 0.212, 0.13, 0.07, lod);
}
/** The cargo crawler: two tracks, a flat deck of canisters and crates, a driver's bubble forward. */
function crawler(b: Builder, g: Builder, lod: number, seed: number): void {
  for (const sg of [-1, 1]) {
    hullBox(b, -0.24, 0.23, 0.062, 0.07, 0.112, 0.055, TYRE, lod, { z: sg * 0.105 });
    for (const x of lod === 2 ? [-0.17, 0.16] : [-0.18, -0.06, 0.06, 0.17]) spin(b, x, 0.06, 0, 0.042, () => {
      sweep(b, [[x, 0.06, sg * 0.138], [x, 0.06, sg * 0.148]], circleSec(0.04, lod === 2 ? 6 : lod ? 8 : 14), () => HUB, { up: [1, 0, 0], round: 0.3 });
      if (lod < 2) for (const a of [0, Math.PI / 2]) rod(b, [[x - Math.cos(a) * 0.03, 0.06 - Math.sin(a) * 0.03, sg * 0.153], [x + Math.cos(a) * 0.03, 0.06 + Math.sin(a) * 0.03, sg * 0.153]], 0.006, ALU_D, lod);
    });
  }
  hullBox(b, -0.25, 0.22, 0.128, 0.21, 0.042, 0.018, ORANGE, lod);
  for (const [x, z, c] of [[-0.18, -0.045, WHITE], [-0.18, 0.05, ALU]] as const) sweep(b, [[x, 0.143, z], [x, 0.265, z]], circleSec(0.043, lod === 2 ? 6 : lod ? 8 : 14), () => c, { up: [1, 0, 0], round: 0.5, full: true });
  hullBox(b, -0.11, 0.015, 0.188, 0.15, 0.082, 0.018, seed % 2 ? GOLD : ALU, lod);
  pod(b, [0.145, 0.17, 0], [0.08, 0.035, 0.088], WHITE, lod);
  crewman(b, 0.135, 0.2, 0, seed + 2, lod);
  if (lod < 2) for (const sg of [-1, 1]) rod(b, [[0.19, 0.18, sg * 0.075], [0.205, 0.25, sg * 0.09], [0.15, 0.26, sg * 0.095]], 0.007, ALU, lod);
  lamp(g, [0.205, 0.25, 0], 0.018, col(0xffa040), lod);
  headlamps(g, 0.228, 0.145, 0.07, lod);
}
/** The hopper bike: one big wheel, the rider astride it, a counterweight pod behind. */
function hopper(b: Builder, g: Builder, lod: number, seed: number): void {
  wheel(b, 0, 0, 0.105, { ...W, width: 0.062 }, lod);
  arch(b, 0, 0.105, 0, 0.128, 0.07, ORANGE, lod);
  for (const sg of [-1, 1]) rod(b, [[-0.15, 0.17, sg * 0.05], [0, 0.105, sg * 0.055], [0.12, 0.21, sg * 0.045]], 0.011, ALU, lod);
  pod(b, [-0.15, 0.185, 0], [0.065, 0.046, 0.055], BODIES[seed % BODIES.length]!, lod);
  pod(b, [0.13, 0.215, 0], [0.038, 0.034, 0.045], BODIES[seed % BODIES.length]!, lod);
  hullBox(b, -0.1, 0.03, 0.245, 0.06, 0.028, 0.013, SEAT, lod);
  rod(b, [[0.11, 0.25, -0.065], [0.11, 0.25, 0.065]], 0.009, ALU_D, lod);
  crewman(b, -0.035, 0.262, 0, seed + 5, lod, 'astride');
  lamp(g, [0.17, 0.215, 0], 0.018, LAMP, lod);
  lamp(g, [-0.215, 0.185, 0], 0.012, RED, lod);
}
/** The lander: a squat capsule wrapped in gold foil on four splayed legs, its thruster burning under it and a sensor spinning on top. */
function lander(b: Builder, g: Builder, lod: number, seed: number): void {
  const n = lod === 2 ? 8 : lod ? 10 : 18;
  const drum = (y0: number, y1: number, r: number, c: RGB, taper: (t: number) => number = () => 1) => sweep(b, [[0, y0, 0], [0, (y0 + y1) / 2, 0], [0, y1, 0]], circleSec(r, n), (_t, m) => mulc(c, m % 2 ? 1.06 : 0.94), { up: [1, 0, 0], round: 0.25, scale: taper });
  drum(0.085, 0.165, 0.125, GOLD);
  drum(0.165, 0.29, 0.108, BODIES[seed % 2]!, (t) => 1 - 0.35 * t * t);
  pod(b, [0, 0.29, 0], [0.07, 0.04, 0.07], ORANGE, lod);
  pod(b, [0.092, 0.215, 0], [0.026, 0.036, 0.046], GLASS, lod);
  lamp(g, [0.112, 0.205, 0], 0.011, col(0xf0d8a8), lod);
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
    rod(b, [[x * 0.075, 0.14, z * 0.075], [x * 0.155, 0.012, z * 0.13]], 0.01, ALU, lod);
    pod(b, [x * 0.158, 0.012, z * 0.132], [0.032, 0.012, 0.032], ALU_D, lod, { rows: 2, cols: lod === 2 ? 5 : 8 });
    lamp(g, [x * 0.092, 0.135, z * 0.092], 0.009, x > 0 ? LAMP : RED, lod);
  }
  sweep(b, [[0, 0.09, 0], [0, 0.035, 0]], circleSec(0.045, n), () => ALU_D, { up: [1, 0, 0], round: 0.1, scale: (t) => 0.6 + 0.5 * t });
  const flame: V[] = [[0, 0.03, 0], [0, -0.045, 0]];
  sweep(g, flame, circleSec(0.036, lod ? 6 : 10), () => JET, { up: [1, 0, 0], round: 0.8, scale: (t) => 1 - 0.7 * t });
  rod(b, [[-0.02, 0.32, 0], [-0.02, 0.37, 0]], 0.005, ALU, lod);
  rotor(b, -0.02, 0.372, 0, 0.055, ALU, lod, { up: true, blades: 2 });
}

const kind = (id: string, share: number, speed: number, travelHeight: number, fn: (b: Builder, g: Builder, lod: number, seed: number) => void): VehicleKind => ({
  id, share, speed, travelHeight, parks: travelHeight === 0,
  build(b, g, x, z, yaw, lod, seed = 0) { ride(b, g, x, z, yaw, 1.08, () => fn(b, g, lod, seed)); },
});
export const mobility: MobilityKit = { vehicles: [
  kind('rover4', 35, 0.8, 0, openRover),
  kind('crew', 20, 0.55, 0, crewRover),
  kind('crawler', 20, 0.45, 0, crawler),
  kind('hopper', 15, 1.05, 0, hopper),
  kind('lander', 10, 0.7, 0.5, lander),
] };
