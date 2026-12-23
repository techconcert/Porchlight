// Kelp Hollow's craft (#207, R13 #143): a two-seat submersible (common), a diver on a propulsion scooter, a cargo sub trailing a net of goods and a manta-shaped glider with slow beating wings. They glide above the
// road line (the Tube, for now a plain road), heading +x, rounded and toy-like, with spinning screws and lamps. No wheels. They never stand on a bay: parked, they wait out of sight.
import { RIG } from '../creatures';
import { Builder, V, RGB, col, mulc, mixc, sweep, circleSec } from '../geo';
import { LAMP, aboard, hullBox, lamp, pod, ride, rod, rotor } from '../rides';
import { residents } from './residents';
import type { MobilityKit, VehicleKind } from '../kits';

const HULL = col(0xe8f4f6), TEAL = col(0x2e7d7a), STEEL = col(0x5f6b73), BRASS = col(0xd9a84e), DOME = col(0x8fd0e0), RED = col(0xff4a3a), CREWB = col(0x2f6fa8), YEL = col(0xf2c94a), NET = col(0xd8c8a0);
const BODIES = [HULL, col(0xf0a070), col(0xe8837a), col(0x6aa89a)];
const diver = (coat: RGB = CREWB) => ({ coat, helmet: DOME });
const pilot = (b: Builder, x: number, y: number, seed: number, lod: number, sit: 'sit' | 'astride' = 'sit', s = 0.55): void => aboard(b, residents.figure, { x, y, s, seed, sit }, diver(), lod);
/** A screw in its guard ring at the stern, pushing along the axis. */
function screw(b: Builder, x: number, y: number, z: number, r: number, lod: number, hull = 0.06): void {
  rod(b, [[x, y, z], [x + hull, y, z]], r * 0.16, STEEL, lod); // the shaft, into the hull
  for (const sg of [-1, 1]) rod(b, [[x, y, z + sg * r], [x + hull, y, z + sg * r * 0.25]], r * 0.11, BRASS, lod); // the guard's stays
  const n = [20, 12, 8][lod]!;
  sweep(b, Array.from({ length: n + 1 }, (_, i): V => [x, y + Math.sin((i / n) * Math.PI * 2) * r, z + Math.cos((i / n) * Math.PI * 2) * r]), circleSec(r * 0.14, lod === 0 ? 6 : 3), () => BRASS, { up: [1, 0, 0], round: 0.3 });
  rotor(b, x, y, z, r * 0.85, STEEL, lod);
}
/** An open bubble: two brass hoops over the cockpit and its rim. */
function bubble(b: Builder, x: number, y: number, r: number, lod: number): void {
  const n = [12, 8, 5][lod]!;
  for (const turn of [0.1, Math.PI / 2]) rod(b, Array.from({ length: n + 1 }, (_, i): V => { const a = (i / n) * Math.PI; return [x + Math.cos(a) * r * Math.cos(turn), y + Math.sin(a) * r * 1.3, Math.cos(a) * r * Math.sin(turn)]; }), 0.0065, DOME, lod);
}

function sub(b: Builder, g: Builder, lod: number, seed: number): void {
  const body = BODIES[seed % BODIES.length]!;
  pod(b, [0, 0.17, 0], [0.24, 0.1, 0.125], body, lod);
  if (lod < 2) pod(b, [0, 0.15, 0], [0.244, 0.018, 0.129], TEAL, lod);
  pod(b, [-0.2, 0.17, 0], [0.11, 0.055, 0.058], body, lod); // the tail cone
  if (lod < 2) pod(b, [0.1, 0.25, 0], [0.09, 0.024, 0.085], TEAL, lod); // the coaming
  pilot(b, 0.095, 0.235, 3 + seed, lod, 'sit', 0.48);
  bubble(b, 0.1, 0.255, 0.12, lod);
  rod(b, [[-0.2, 0.2, 0], [-0.29, 0.32, 0]], 0.018, TEAL, lod); // the fin
  screw(b, -0.33, 0.17, 0, 0.055, lod);
  if (lod < 2) for (const sg of [-1, 1]) {
    rod(b, [[-0.14, 0.055, sg * 0.075], [0.14, 0.055, sg * 0.075], [0.18, 0.08, sg * 0.075]], 0.012, STEEL, lod);
    for (const x of [-0.08, 0.09]) rod(b, [[x, 0.055, sg * 0.075], [x, 0.11, sg * 0.06]], 0.008, STEEL, lod);
  }
  for (const sg of [-1, 1]) lamp(g, [lod === 2 ? 0.17 : 0.214, 0.165, sg * 0.055], 0.018, LAMP, lod);
  lamp(g, [-0.29, 0.335, 0], 0.012, RED, lod);
}
function scooter(b: Builder, g: Builder, lod: number, seed: number): void {
  const body = BODIES[(seed + 1) % BODIES.length]!;
  pod(b, [0, 0.16, 0], [0.165, 0.05, 0.05], body, lod);
  screw(b, -0.19, 0.16, 0, 0.055, lod);
  if (lod < 2) for (const sg of [-1, 1]) rod(b, [[0.02, 0.17, sg * 0.04], [0.09, 0.22, sg * 0.072]], 0.008, STEEL, lod);
  pilot(b, -0.04, 0.205, 5 + seed, lod, 'astride', 0.66);
  pod(b, [-0.09, 0.265, 0], [0.027, 0.045, 0.036], YEL, lod); // the air tank
  lamp(g, [0.16, 0.16, 0], 0.018, LAMP, lod);
}
/** The cargo sub: a stubby tug towing a bulging net of crates and jars under a float. */
function cargo(b: Builder, g: Builder, lod: number, seed: number): void {
  pod(b, [0.13, 0.17, 0], [0.13, 0.085, 0.1], YEL, lod);
  if (lod < 2) pod(b, [0.19, 0.2, 0], [0.072, 0.05, 0.07], DOME, lod);
  else pod(b, [0.2, 0.22, 0], [0.05, 0.038, 0.055], DOME, lod);
  pilot(b, 0.09, 0.235, seed + 2, lod, 'sit', 0.5);
  screw(b, -0.01, 0.17, 0.11, 0.042, lod); screw(b, -0.01, 0.17, -0.11, 0.042, lod);
  for (const sg of [-1, 1]) rod(b, [[0.05, 0.17, sg * 0.11], [0.1, 0.17, sg * 0.06]], 0.01, STEEL, lod); // the screws' mounts
  lamp(g, [0.262, 0.16, 0], 0.018, LAMP, lod);
  rod(b, [[0.02, 0.17, 0], [-0.1, 0.19, 0], [-0.19, 0.14, 0]], 0.008, STEEL, lod); // the tow bar
  // the net and its goods
  for (const [x, y, z, c] of [[-0.19, 0.11, 0.035, 0xc98a4e], [-0.25, 0.12, -0.04, 0x6aa89a], [-0.15, 0.13, -0.035, 0xe8837a]] as const) pod(b, [x, y, z], [0.058, 0.052, 0.055], col(c), lod);
  const hoop = (turn: number): void => { const n = [10, 7, 4][lod]!; rod(b, Array.from({ length: n + 1 }, (_, i): V => { const a = Math.PI + (i / n) * Math.PI; return [-0.2 + Math.cos(a) * 0.11 * Math.cos(turn), 0.17 + Math.sin(a) * 0.125, Math.cos(a) * 0.11 * Math.sin(turn)]; }), 0.005, NET, lod); };
  hoop(0.25); hoop(Math.PI / 2 + 0.25);
  if (lod < 2) { hoop(-0.55); hoop(Math.PI / 2 - 0.55); }
  for (const x of [-0.26, -0.14]) rod(b, [[x, 0.17, 0], [x, 0.255, 0]], 0.005, NET, lod);
  pod(b, [-0.2, 0.27, 0], [0.085, 0.042, 0.072], HULL, lod); // the float the net hangs from
  lamp(g, [-0.29, 0.27, 0], 0.012, RED, lod);
}
/** The manta glider: a flat rounded body with two broad wings that beat slowly, a long tail and the pilot lying in its back. */
function manta(b: Builder, g: Builder, lod: number, seed: number): void {
  const back = [col(0x3d5f8a), col(0x2e7d7a), col(0x6a5a8a)][seed % 3]!, belly = col(0xd8ecec);
  pod(b, [0, 0.17, 0], [0.19, 0.055, 0.1], back, lod);
  if (lod < 2) pod(b, [0.01, 0.142, 0], [0.175, 0.03, 0.09], belly, lod);
  const n = [8, 6, 4][lod]!;
  for (const sg of [-1, 1]) {
    const prev = b.rig, root = b.xf([0, 0.17, sg * 0.07]);
    b.rig = () => [RIG.WING, sg * -0.42, -root[2], root[1]];
    const row = (u: number): V[] => {
      // from the leading edge (top and under side) back to the trailing edge, narrowing to the tip
      const z = sg * (0.07 + 0.22 * u), lead = 0.13 - 0.2 * u * u, trail = -0.13 + 0.03 * u, mid = (lead + trail) / 2, t = 0.022 * (1 - u) + 0.003;
      return [[lead, 0.17, z], [mid, 0.17 + t, z], [trail, 0.17, z], [mid, 0.17 - t, z]];
    };
    b.add(Array.from({ length: n + 1 }, (_, i) => row(i / n)), (i, j) => (j === 3 ? belly : mulc(mixc(back, DOME, (i / n) * 0.45), j === 1 ? 1.08 : 0.9)), { wrapJ: true, inside: [-0.03, 0.17, sg * 0.14], group: `wing${sg}` });
    b.rig = prev;
    rod(b, [[0.11, 0.172, sg * 0.05], [0.23, 0.18, sg * 0.07], [0.25, 0.165, sg * 0.05]], 0.016, back, lod); // the head fins
    lamp(g, [0.185, 0.185, sg * 0.06], 0.014, LAMP, lod);
  }
  rod(b, [[-0.17, 0.17, 0], [-0.3, 0.18, 0], [-0.4, 0.21, 0]], 0.012, back, lod);
  lamp(g, [-0.41, 0.213, 0], 0.012, RED, lod);
  pilot(b, 0.03, 0.212, seed + 4, lod, 'astride', 0.6);
  hullBox(b, 0.09, 0.115, 0.232, 0.085, 0.03, 0.012, DOME, lod); // the windshield
}

const kind = (id: string, share: number, speed: number, travelHeight: number, fn: (b: Builder, g: Builder, lod: number, seed: number) => void): VehicleKind => ({
  id, share, speed, travelHeight, parks: false,
  build(b, g, x, z, yaw, lod, seed = 0) { ride(b, g, x, z, yaw, 1.12, () => fn(b, g, lod, seed)); },
});
export const mobility: MobilityKit = { vehicles: [
  kind('sub', 40, 0.8, 0.62, sub),
  kind('divescooter', 25, 1.1, 0.66, scooter),
  kind('cargosub', 20, 0.6, 0.62, cargo),
  kind('manta', 15, 0.9, 0.7, manta),
] };
