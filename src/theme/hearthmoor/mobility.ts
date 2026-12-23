// Hearthmoor's vehicles (#207, R9-HM-05): a horse cart (common), a hay wagon, a merchant's covered wagon, a mounted rider and a hand barrow. Timber, iron and canvas on spoked wheels, heading +x; the horse leads and
// the cart trails on two shafts. A night lantern hangs from the carts (glow builder).
import { BEASTS, placeCreature } from '../creatures';
import { residents } from './residents';
import { Builder, RGB, col, mulc, mixc, beam, sweep, roundRect, type V } from '../geo';
import { LANTERN, aboard, hullBox, lamp, pod, ride, rod, wheel, type Folk } from '../rides';
import type { MobilityKit, VehicleKind } from '../kits';
/** Cart and wagon boards: natural oak and weathered wood, now and then a muted red or blue painted board. The engine's car tint (purple, green) is ignored. */
const BOARDS = [col(0xb08a58), col(0x9a7448), col(0x8a6a4a), col(0x7a6650), col(0xa88458), col(0x6d5a44), col(0xb08a58), col(0x9a4a3a), col(0x4f6f94), col(0x8a6a4a)];
const boardsFor = (seed: number): RGB => BOARDS[((seed * 2654435761) >>> 0) % BOARDS.length]!;
const COATS_H = [col(0x6b4a32), col(0x3b2b24), col(0x9a7a55), col(0xcfc9ba), col(0x8a5a38)];
const MANE = [col(0x2b1f1a), col(0x14100e), col(0xd8c8a0), col(0x8a8478), col(0x2b1f1a)];
const wood = col(0x8a6240), woodD = col(0x5a3e2b), iron = col(0x45424a), hay = col(0xd6b04c), hayD = col(0xb8923a), leather = col(0x4a3426), canvas = col(0xe4d8ba), sack = col(0xd4c296);

const W = { tyre: woodD, hub: iron, spokes: 8, width: 0.028 };
const folk = (seed: number): Folk => ({ coat: [col(0xa8322d), col(0x4f6a52), col(0x4f6f94), col(0x9a7a4a)][seed % 4]!, hat: [col(0x6a5038), col(0x8a3a34), col(0xc9a562)][seed % 3]! });

/** A horse facing +x about (ox, 0): the shared animal, in a padded collar when in harness, under a saddle cloth when ridden. */
function horse(b: Builder, ox: number, seed: number, lod: number, harness: boolean): void {
  placeCreature(b, BEASTS.horse({ coat: COATS_H[seed % COATS_H.length]!, mane: MANE[seed % MANE.length]!, tack: harness ? leather : col(0x8a2f2a) }), Math.min(2, lod + 1), { x: ox, yaw: Math.PI / 2, k: 0.85, fwd: 0 });
  if (harness && lod === 0) for (const sg of [-1, 1]) beam(b, [ox + 0.06, 0.16, sg * 0.05], [ox - 0.06, 0.145, sg * 0.05], 0.007, 0.006, 0.002, () => leather); // the traces
}
/** A plank bed with low boards round it. */
function bed(b: Builder, x0: number, x1: number, y: number, w: number, board: number, body: RGB, lod: number): void {
  if (lod === 2) return hullBox(b, x0, x1, y + board / 2, w, board + 0.03, 0.014, body, lod);
  hullBox(b, x0, x1, y, w, 0.03, 0.012, mulc(body, 0.85), lod);
  for (const sg of [-1, 1]) hullBox(b, x0, x1, y + 0.015 + board / 2, 0.022, board, 0.009, body, lod, { z: sg * (w / 2 - 0.008) });
  for (const x of [x0 + 0.01, x1 - 0.01]) hullBox(b, x - 0.01, x + 0.01, y + 0.015 + board / 2, w, board, 0.008, mulc(body, 0.92), lod);
  if (lod === 0) for (const sg of [-1, 1]) for (const x of [x0 + 0.015, (x0 + x1) / 2, x1 - 0.015]) rod(b, [[x, y, sg * w / 2], [x, y + board + 0.03, sg * w / 2]], 0.008, woodD, lod);
}
function shafts(b: Builder, x0: number, x1: number, y0: number, y1: number, lod: number): void {
  for (const sg of [-1, 1]) rod(b, [[x0, y0, sg * 0.06], [x1, y1, sg * 0.046]], 0.009, wood, lod);
}
function lanternOn(b: Builder, g: Builder, x: number, y: number, z: number, lod: number): void {
  rod(b, [[x, y - 0.105, z], [x, y + 0.012, z]], 0.006, woodD, lod);
  lamp(g, [x, y, z], 0.017, LANTERN, lod);
}
const carter = (b: Builder, x: number, y: number, seed: number, lod: number): void => aboard(b, residents.figure, { x, y, s: 0.7, seed }, folk(seed), lod);

/** A pair of wheels on their axle. */
function pair(b: Builder, x: number, z: number, r: number, lod: number): void {
  rod(b, [[x, r, -z], [x, r, z]], 0.011, woodD, lod);
  rod(b, [[x, r, 0], [x, 0.11, 0]], 0.014, woodD, lod); // the bolster up to the bed
  for (const sg of [-1, 1]) wheel(b, x, sg * z, r, W, lod);
}
/** The cart: a low bed with side boards, sacks and a barrel, two big wheels. */
function cart(b: Builder, g: Builder, body: RGB, lod: number, seed: number): void {
  bed(b, -0.3, -0.04, 0.105, 0.17, 0.05, body, lod);
  pod(b, [-0.235, 0.155, 0.03], [0.042, 0.04, 0.04], sack, lod);
  pod(b, [-0.175, 0.15, -0.025], [0.038, 0.034, 0.036], mulc(sack, 0.86), lod);
  if (lod < 2) { sweep(b, [[-0.255, 0.12, -0.04], [-0.255, 0.19, -0.04]], roundRect(0.055, 0.055, 0.027, lod ? 1 : 2), () => wood, { up: [1, 0, 0], round: 0.3 }); }
  pair(b, -0.16, 0.112, 0.082, lod);
  carter(b, -0.085, 0.17, seed + 2, lod);
  shafts(b, -0.08, 0.12, 0.1, 0.148, lod);
  lanternOn(b, g, -0.305, 0.225, 0.082, lod);
}
/** A hay wagon: longer bed, four wheels, a great rounded heap. */
function wagon(b: Builder, g: Builder, body: RGB, lod: number, seed: number): void {
  bed(b, -0.32, -0.02, 0.105, 0.17, 0.04, body, lod);
  pod(b, [-0.2, 0.175, 0], [0.135, 0.082, 0.1], hay, lod, { rows: [6, 4, 3][lod]!, cols: [14, 10, 7][lod]! });
  pod(b, [-0.175, 0.235, 0.01], [0.075, 0.05, 0.062], mixc(hay, hayD, 0.35), lod);
  if (lod === 0) for (let k = 0; k < 9; k++) { const a = k * 2.4; rod(b, [[-0.2 + Math.cos(a) * 0.1, 0.19, Math.sin(a) * 0.07], [-0.2 + Math.cos(a) * 0.16, 0.18 + 0.02 * (k % 2), Math.sin(a) * 0.125]], 0.004, hayD, lod); }
  pair(b, -0.07, 0.112, 0.064, lod); pair(b, -0.265, 0.114, 0.078, lod);
  carter(b, -0.045, 0.165, seed + 4, lod);
  shafts(b, -0.05, 0.12, 0.092, 0.148, lod);
  lanternOn(b, g, -0.325, 0.22, 0.086, lod);
}
/** The merchant's wagon: a canvas tilt on hoops over the goods. */
function covered(b: Builder, g: Builder, body: RGB, lod: number, seed: number): void {
  bed(b, -0.33, -0.02, 0.105, 0.172, 0.055, body, lod);
  const n = [9, 6, 4][lod]!, arc = (x: number, r: number): V[] => Array.from({ length: n + 1 }, (_, i): V => [x, 0.175 + Math.sin((i / n) * Math.PI) * r, -Math.cos((i / n) * Math.PI) * 0.09]);
  const stations: [number, number][] = [[-0.325, 0.125], [-0.29, 0.15], [-0.2, 0.142], [-0.11, 0.152], [-0.088, 0.128]];
  b.add(stations.map(([x, r]) => arc(x, r)), (i, j) => mulc(canvas, (0.86 + 0.18 * Math.sin((j / n) * Math.PI)) * (i === 0 || i === 4 ? 0.82 : 1)), { inside: [-0.19, 0.17, 0], group: 'tilt' });
  if (lod < 2) { for (const [x, r] of [stations[0]!, stations[2]!, stations[4]!]) rod(b, arc(x, r + 0.004), 0.007, woodD, lod); }
  pod(b, [-0.3, 0.19, 0], [0.02, 0.05, 0.06], mulc(sack, 0.6), lod); // the goods under the tilt
  pair(b, -0.07, 0.114, 0.07, lod); pair(b, -0.26, 0.116, 0.082, lod);
  carter(b, -0.022, 0.172, seed + 1, lod);
  shafts(b, -0.05, 0.12, 0.092, 0.148, lod);
  lanternOn(b, g, -0.015, 0.27, 0.085, lod);
}
/** A rider astride, a staff and a saddle roll. */
function rider(b: Builder, seed: number, lod: number): void {
  horse(b, 0, seed + 1, lod, false);
  const seat = lod === 2 ? 0.02 : 0; // (the far rider sits down onto the far horse)
  aboard(b, residents.figure, { x: 0, y: 0.215 - seat, s: 0.8, seed: seed * 3, sit: 'astride', leaves: false }, folk(seed), lod);
  pod(b, [-0.085, 0.235 - seat, 0], [0.028, 0.028, 0.07], sack, lod);
  if (lod < 2) rod(b, [[0.05, 0.19, -0.08], [0.03, 0.345, -0.08]], 0.006, woodD, lod); // the staff ends below the chin
}
/** A hand barrow: one wheel at the front, a basket of turnips and cabbages, somebody walking behind it. */
function barrow(b: Builder, g: Builder, body: RGB, lod: number, seed: number): void {
  wheel(b, 0.14, 0, 0.07, { ...W, width: 0.034 }, lod);
  for (const sg of [-1, 1]) rod(b, [[0.14, 0.072, sg * 0.03], [-0.02, 0.12, sg * 0.065], [-0.17, 0.165, sg * 0.052]], 0.009, woodD, lod);
  hullBox(b, -0.04, 0.1, 0.14, 0.14, 0.06, 0.022, body, lod, { taper: (t) => 1 - 0.3 * t });
  for (const [x, z, c] of [[0.0, 0.025, 0x7fa05a], [0.055, -0.02, 0xc98a6a], [0.02, -0.035, 0x7fa05a], [0.07, 0.025, 0xe0d0b0]] as const) pod(b, [x, 0.185, z], [0.032, 0.03, 0.032], col(c), lod);
  if (lod < 2) for (const sg of [-1, 1]) rod(b, [[-0.02, 0.115, sg * 0.06], [-0.035, 0, sg * 0.075]], 0.007, woodD, lod);
  aboard(b, residents.figure, { x: -0.18, y: 0, s: 0.86, seed: seed + 5, sit: 'stride' }, folk(seed + 1), lod);
  lanternOn(b, g, 0.095, 0.24, 0.055, lod);
}

const kind = (id: string, share: number, speed: number, parks: boolean, fn: (b: Builder, g: Builder, lod: number, seed: number) => void): VehicleKind => ({
  id, share, speed, travelHeight: 0, parks,
  build(b, g, x, z, yaw, lod, seed = 0) { ride(b, g, x, z, yaw, 1.1, () => fn(b, g, lod, seed)); },
});
export const mobility: MobilityKit = { vehicles: [
  kind('horsecart', 40, 0.7, true, (b, g, lod, seed) => { horse(b, 0.14, seed, lod, true); cart(b, g, boardsFor(seed), lod, seed); }),
  kind('haywagon', 20, 0.65, true, (b, g, lod, seed) => { horse(b, 0.14, seed + 2, lod, true); wagon(b, g, boardsFor(seed + 5), lod, seed); }),
  kind('merchant', 15, 0.65, true, (b, g, lod, seed) => { horse(b, 0.14, seed + 3, lod, true); covered(b, g, boardsFor(seed + 2), lod, seed); }),
  kind('rider', 10, 0.85, false, (b, g, lod, seed) => { rider(b, seed, lod); lamp(g, [-0.085, 0.205, 0.064], 0.014, LANTERN, lod); }),
  kind('barrow', 15, 0.5, true, (b, g, lod, seed) => barrow(b, g, boardsFor(seed + 1), lod, seed)),
] };
