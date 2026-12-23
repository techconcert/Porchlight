// Cloudrest's craft (#168, #207): little airships (common), cargo gondolas on their cable, balloon taxis and pedal gliders, all on the road graph at a travel height above the walks. Everything flies or glides.
// Rounded and toy-like, about 0.6 long, heading +x, with turning propellers. They never park on the ground (a hangar: out of sight at the bay).
import { Builder, V, RGB, col, mulc, roundRect, sweep, circleSec } from '../geo';
import { LANTERN, aboard, hullBox, lamp, pod, ride, rod, rotor } from '../rides';
import { residents } from './residents';
import type { MobilityKit, VehicleKind } from '../kits';

const ENV = [col(0xe9dcc0), col(0xdcd2bc), col(0xf0e8d4), col(0xc9d6dc)], BAND = [col(0xb8503c), col(0x4e6a84), col(0xc9963a), col(0x4a7a60)];
const wood = col(0x9a6a40), woodD = col(0x6a4a30), brass = col(0xc99c48), steel = col(0x5a6a74), rope = col(0xc9a66b), glow = col(0xffd890), canvas = col(0xf0e6cc);
const flyer = (seed: number) => ({ coat: [col(0x8a4a3c), col(0x4e6a84), col(0x4a7a60)][seed % 3]!, hat: [col(0x6a4a30), col(0xb8503c)][seed % 2]! });
const rider = (b: Builder, x: number, y: number, z: number, seed: number, lod: number, sit: 'sit' | 'astride' = 'sit', s = 0.5, light = false): void => aboard(b, residents.figure, { x, y, z, s, seed, sit, leaves: false, light }, flyer(seed), lod);
/** A round basket or car of woven boards from y0 to y1. */
function basket(b: Builder, y0: number, y1: number, r: number, lod: number, x = 0): void {
  const n = [18, 10, 7][lod]!;
  sweep(b, [[x, y0, 0], [x, (y0 + y1) / 2, 0], [x, y1, 0]], circleSec(r, n), (_t, m) => mulc(wood, m % 2 ? 1.12 : 0.9), { up: [1, 0, 0], round: 0.3, scale: (t) => 0.82 + 0.18 * t });
  rod(b, Array.from({ length: n + 1 }, (_, i): V => [x + Math.cos((i / n) * Math.PI * 2) * r, y1, Math.sin((i / n) * Math.PI * 2) * r]), 0.012, woodD, lod);
}
/** An envelope round the upright or forward axis: gores of cloth with one coloured band, lofted as one smooth skin. `rad(t)` the radius along it. */
function envelope(b: Builder, at: (t: number, a: number) => V, inside: V, lod: number, env: RGB, band: RGB, banded: (t: number) => boolean): void {
  const rows = [14, 9, 6][lod]!, cols = [20, 12, 8][lod]!;
  b.add(Array.from({ length: rows + 1 }, (_, i) => Array.from({ length: cols }, (_, j): V => at(i / rows, (j / cols) * Math.PI * 2))), (i, j) => mulc(banded(i / rows) ? band : env, (j % 2 ? 1.05 : 0.95) * (0.9 + 0.16 * Math.sin((j / cols) * Math.PI * 2 + 0.3))), { wrapJ: true, inside, group: 'skin' });
}

/** An airship: a long cigar envelope, a timber car slung under it, four tail fins and a propeller pushing at the stern. y = 0 is the keel of the car. */
function airship(b: Builder, g: Builder, lod: number, seed: number): void {
  const env = ENV[seed % ENV.length]!, band = BAND[(seed >> 1) % BAND.length]!, EY = 0.372, EL = 0.31, ER = 0.11;
  envelope(b, (t, a) => { const x = -EL + 2 * EL * t, r = ER * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) * (0.86 + 0.14 * t); return [x, EY + Math.sin(a) * r, Math.cos(a) * r]; }, [0, EY, 0], lod, env, band, (t) => Math.abs(t - 0.55) < 0.09 || t > 0.93);
  hullBox(b, -0.1, 0.12, 0.055, 0.11, 0.075, 0.032, wood, lod);
  hullBox(b, -0.102, 0.122, 0.093, 0.118, 0.016, 0.007, woodD, lod);
  rider(b, 0.045, 0.1, 0, seed + 2, lod, 'sit', 0.48);
  for (const [x, z] of [[-0.07, 1], [0.09, 1], [-0.07, -1], [0.09, -1]] as const) rod(b, [[x, 0.09, z * 0.045], [x * 1.25, EY - ER * 0.82, z * 0.065]], 0.0045, rope, lod);
  for (const [dy, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) sweep(b, [[-EL * 0.6, EY + dy * ER * 0.55, dz * ER * 0.55], [-EL * 0.96, EY + dy * ER * 1.25, dz * ER * 1.25]], roundRect(0.1, 0.014, 0.006, lod === 0 ? 2 : 0), () => band, { up: dz ? [0, 1, 0] : [0, 0, 1], round: 0.3, scale: (t) => 1 - 0.45 * t });
  rod(b, [[-0.1, 0.055, 0], [-0.165, 0.065, 0]], 0.01, steel, lod);
  rotor(b, -0.175, 0.065, 0, 0.072, brass, lod);
  for (const x of lod === 2 ? [0.02] : [-0.05, 0.01, 0.07]) for (const sg of [-1, 1]) lamp(g, [x, 0.058, sg * 0.058], 0.012, glow, lod);
  lamp(g, [EL, EY, 0], 0.012, col(0xff6a40), lod);
}

/** A cargo gondola: an open timber car of goods hanging under a two-wheeled pulley on a length of cable. */
function cargo(b: Builder, g: Builder, lod: number, seed: number): void {
  const CY = 0.37;
  hullBox(b, -0.1, 0.1, 0.075, 0.14, 0.08, 0.026, wood, lod);
  hullBox(b, -0.106, 0.106, 0.112, 0.15, 0.018, 0.008, woodD, lod);
  for (const [i, x] of [-0.06, 0.066].entries()) hullBox(b, x - 0.026, x + 0.024, 0.145, 0.07, 0.05, 0.012, [col(0xc89860), col(0xe9dcc0), col(0xb8503c)][(i + seed) % 3]!, lod, { z: i ? 0.015 : -0.02 });
  pod(b, [-0.064, 0.185, -0.006], [0.034, 0.028, 0.034], col(0xc9b48a), lod);
  rider(b, 0.0, 0.125, 0.006, seed + 7, lod, 'sit', 0.46);
  for (const x of [-0.095, 0.095]) for (const sg of [-1, 1]) rod(b, [[x, 0.11, sg * 0.064], [x * 0.6, CY - 0.02, 0]], 0.0048, rope, lod);
  rod(b, [[-0.36, CY + 0.035, 0], [0.36, CY + 0.035, 0]], 0.0065, steel, lod);
  for (const x of [-0.035, 0.035]) pod(b, [x, CY + 0.035, 0], [0.028, 0.028, 0.012], brass, lod);
  hullBox(b, -0.055, 0.055, CY, 0.03, 0.028, 0.012, steel, lod);
  lamp(g, [0.11, 0.085, 0], 0.016, LANTERN, lod);
}

/** A balloon taxi: a great striped envelope over a round basket with its passenger, a burner flame between them. */
function balloon(b: Builder, g: Builder, lod: number, seed: number): void {
  const env = [canvas, col(0xf2c84a), col(0xe9dcc0)][seed % 3]!, band = BAND[(seed + 1) % BAND.length]!, mid = 0.485;
  // (a teardrop: round on top, drawn in to the mouth below)
  envelope(b, (t, a) => { const th = t * Math.PI * 0.84, r = 0.17 * Math.sin(th) + 0.045 * t * t, y = mid + 0.17 * Math.cos(th) - 0.035 * t * t * t; return [Math.cos(a) * r, y, Math.sin(a) * r]; }, [0, mid, 0], lod, env, band, (t) => (t > 0.34 && t < 0.56) || t < 0.08);
  basket(b, 0.02, 0.1, 0.078, lod);
  rider(b, -0.022, 0.07, -0.03, seed + 1, lod, 'sit', 0.48); rider(b, 0.026, 0.07, 0.032, seed + 4, lod, 'sit', 0.5, true);
  for (let i = 0; i < 4; i++) { // the ropes up to the mouth of the envelope, and the burner's frame between them
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4, c = Math.cos(a), s = Math.sin(a);
    rod(b, [[c * 0.082, 0.1, s * 0.082], [c * 0.128, 0.317, s * 0.128]], 0.0055, rope, lod);
    rod(b, [[c * 0.11, 0.29, s * 0.11], [0, 0.29, 0]], 0.0055, steel, lod);
  }
  lamp(g, [0, 0.31, 0], 0.024, col(0xffa848), lod);
  lamp(g, [0.085, 0.085, 0], 0.012, LANTERN, lod);
  rod(b, [[-0.06, 0.06, 0], [-0.1, 0.06, 0]], 0.008, steel, lod);
  rotor(b, -0.1, 0.06, 0, 0.048, brass, lod); // the little push screw that steers it
}

/** A pedal glider: a winged bench with a tail, its rider astride and a screw at the back. */
function glider(b: Builder, g: Builder, lod: number, seed: number): void {
  const cloth = [col(0xb8503c), col(0x4e6a84), col(0xc9963a)][seed % 3]!, n = [8, 6, 4][lod]!;
  hullBox(b, -0.13, 0.15, 0.08, 0.065, 0.045, 0.02, wood, lod);
  pod(b, [0.155, 0.082, 0], [0.045, 0.032, 0.038], cloth, lod);
  for (const sg of [-1, 1]) {
    // the wing: a cambered sheet of canvas swept back to a rounded tip, seen from above and below
    const row = (u: number): V[] => { const z = sg * (0.02 + 0.32 * u), y = 0.29 + 0.05 * u * u, lead = 0.09 - 0.13 * u * u, chord = 0.15 * Math.sqrt(1 - 0.7 * u * u); return [[lead, y - 0.008, z], [lead - chord * 0.45, y + 0.02, z], [lead - chord, y, z], [lead - chord * 0.45, y + 0.006, z]]; };
    b.add(Array.from({ length: n + 1 }, (_, i) => row(i / n)), (i, j) => mulc(i % 2 ? canvas : cloth, j === 3 ? 0.8 : 1), { wrapJ: true, inside: [0, 0.195, sg * 0.17], group: `w${sg}` });
    rod(b, [[0.03, 0.09, sg * 0.025], [0.02, 0.3, sg * 0.14]], 0.006, woodD, lod);
  }
  rod(b, [[-0.12, 0.085, 0], [-0.27, 0.12, 0]], 0.009, woodD, lod);
  sweep(b, [[-0.25, 0.12, -0.085], [-0.25, 0.12, 0.085]], roundRect(0.065, 0.012, 0.005, 0), () => cloth, { up: [0, 1, 0] });
  sweep(b, [[-0.245, 0.12, 0], [-0.29, 0.21, 0]], roundRect(0.06, 0.012, 0.005, 0), () => canvas, { up: [0, 0, 1], scale: (t) => 1 - 0.4 * t });
  rider(b, -0.02, 0.105, 0, seed + 3, lod, 'astride', 0.52);
  rotor(b, -0.15, 0.05, 0, 0.058, brass, lod);
  lamp(g, [0.205, 0.082, 0], 0.015, LANTERN, lod);
}

const kind = (id: string, share: number, speed: number, travelHeight: number, fn: (b: Builder, g: Builder, lod: number, seed: number) => void): VehicleKind => ({
  id, share, speed, travelHeight, parks: false,
  build(b, g, x, z, yaw, lod, seed = 0) { ride(b, g, x, z, yaw, 1.1, () => fn(b, g, lod, seed)); },
});
export const mobility: MobilityKit = { vehicles: [
  kind('airship', 40, 0.55, 0.55, airship),
  kind('cargo-gondola', 15, 0.45, 0.4, cargo),
  kind('balloon-taxi', 25, 0.4, 0.45, balloon),
  kind('glider', 20, 0.8, 0.5, glider),
] };
/** The drifting airship of the cloud sea, built at the origin (the surround scales it). */
export const skyShip = (b: Builder, lod: number): void => { const g = new Builder(); airship(b, g, lod ? 1 : 0, 1); };
