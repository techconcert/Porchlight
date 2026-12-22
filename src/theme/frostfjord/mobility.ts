// Frostfjord's vehicles (#207, R10): a dog sled (common), a reindeer sleigh, a log sledge behind a stocky pony and a kick-sled, rounded, car-sized (about 0.6 long) and heading along +x.
// Three levels of detail: 0 detail (near), 1 mid, 2 far (soft shapes that still read as a sled and its team; the play view shows this one). The blanket and the coat come from fixed Nordic textile colours (the engine's car tint is ignored: the figure builder passes a marker colour and a Bay tint read as purple).
// A dog is a body, a chest, a neck, a head with a muzzle and prick ears, four legs in a trot, a curled tail and a coloured harness: it reads as a dog from the mid ring on.
import { BEASTS, placeCreature } from '../creatures';
import { residents } from './residents';
import { aboard, lamp, pod, rod } from '../rides';
import { beam, blob, circleSec, col, inFrame, mixc, mulc, roundRect, sweep, type Builder, type RGB } from '../geo';
import type { MobilityKit, VehicleKind } from '../kits';

const wood = col(0xc3925a), woodD = col(0x8a6040), ash = col(0xd8b884), steel = col(0x8e9aa4), rope = col(0xd9cfb8), dark = col(0x2b2530);

const FUR: readonly RGB[] = [col(0x7a8794), col(0x9a6440), col(0x3a3b44), col(0xd8b88a)]; // grey, brown, black and cream huskies
const HARNESS = [col(0xb8403a), col(0x35607a), col(0xd9a33f), col(0x2e7a5c)];

/** One dog at (x, z) facing +x, in its harness. */
function dog(b: Builder, x: number, z: number, lod: number, coat: RGB, tack: RGB): void {
  if (lod === 2) { // from far off: a body in its harness, a head and two legs
    pod(b, [x, 0.062, z], [0.052, 0.028, 0.026], coat, lod);
    pod(b, [x + 0.052, 0.095, z], [0.024, 0.024, 0.022], coat, lod);
    pod(b, [x + 0.01, 0.07, z], [0.014, 0.03, 0.028], tack, lod, { rows: 2, cols: 5 });
    for (const dx of [-0.03, 0.028]) rod(b, [[x + dx, 0.002, z], [x + dx, 0.05, z]], 0.012, mixc(coat, col(0xf6f1e6), 0.6), lod);
    return;
  }
  placeCreature(b, BEASTS.husky({ coat, tack }), lod, { x, z, yaw: Math.PI / 2, k: 0.72, fwd: 0 });
}

/** The dog team of the sled: two pairs on a gangline from x0 forwards. */
function team(b: Builder, x0: number, lod: number): void {
  const xs = [x0, x0 + 0.14];
  let k = 0;
  xs.forEach((x, p) => { for (const sg of [-1, 1]) { dog(b, x, sg * 0.04, lod, FUR[(k + p) % FUR.length]!, HARNESS[k % HARNESS.length]!); k++; } });
  beam(b, [0.0, 0.06, 0], [xs[1]! + 0.02, 0.06, 0], 0.008, 0.008, 0.003, () => rope, { up: [0, 1, 0] }); // the gang line, from the sled to the leaders
  if (lod !== 1) for (const x of xs) for (const sg of [-1, 1]) beam(b, [x - 0.04, 0.06, 0], [x + 0.004, 0.062, sg * 0.032], 0.005, 0.005, 0.002, () => rope, { up: [0, 1, 0] });
}

/** Blanket and wrap colours of the sleds: Nordic textiles (red, cream, navy, mustard). The engine's car tint (`bodyCol`) is ignored: it is a Bay palette and read as purple here. */
const TEXTILE = [col(0xb8403a), col(0xece0c8), col(0x2d4272), col(0xd9a33f)];
const KNIT = [col(0xb8403a), col(0x2d4272), col(0xece0c8), col(0xd9a33f)];

/** The driver on the runner tails in a knit coat and a fur cap, facing forward. Gone while the sled rests. */
function driver(b: Builder, x: number, lod: number, coat: RGB, seed: number): void {
  aboard(b, residents.figure, { x, y: 0.03, s: 1, seed, sit: false }, { coat, hat: col(0x6a5040) }, lod);
}

/** A lantern on a short post, glowing at night. */
function lantern(b: Builder, g: Builder, x: number, y: number, z: number, lod: number): void {
  rod(b, [[x, 0.07, z], [x, y - 0.012, z]], 0.005, woodD, lod);
  lamp(g, [x, y, z], 0.014, col(0xffe0a0), lod);
  if (lod < 2) pod(b, [x, y + 0.017, z], [0.014, 0.007, 0.014], dark, lod);
}

/** The dog sled: low wooden basket on curved runners, a blanket on the load, a handlebar, the driver standing at the back and four dogs in two pairs. About 0.67 long. */
function dogSled(b: Builder, g: Builder, x: number, z: number, yaw: number, lod: number, _seed?: number): void {
  inFrame([b, g], [x - 0.01, 0, z], yaw, () => {
    const blanket = TEXTILE[2]!, coatC = KNIT[0]!, seg = lod === 0 ? 1 : 0;
    if (lod === 2) {
      sweep(b, [[-0.28, 0.05, 0], [0.04, 0.07, 0]], roundRect(0.12, 0.05, 0.02, 0), () => wood, { up: [0, 1, 0], round: 0.5 });
      blob(b, [-0.12, 0.09, 0], [0.07, 0.03, 0.05], () => blanket, { rows: 2, cols: 5 });
      for (const sg of [-1, 1]) rod(b, [[-0.31, 0.02, sg * 0.052], [0, 0.014, sg * 0.052], [0.066, 0.052, sg * 0.052]], 0.009, woodD, lod);
      rod(b, [[-0.225, 0.04, 0], [-0.225, 0.14, 0]], 0.009, woodD, lod);
      driver(b, -0.29, 2, coatC, 0);
      lantern(b, g, 0.02, 0.138, 0.052, lod);
      team(b, 0.15, 2);
      return;
    }
    for (const sg of [-1, 1]) {
      sweep(b, [[-0.31, 0.024, sg * 0.052], [-0.25, 0.014, sg * 0.052], [-0.1, 0.012, sg * 0.052], [0, 0.013, sg * 0.052], [0.045, 0.026, sg * 0.052], [0.068, 0.052, sg * 0.052]], roundRect(0.013, 0.017, 0.006, seg), (t) => mixc(woodD, ash, t), { up: [0, 1, 0], round: 0.6 });
      for (const sx of [-0.2, -0.1, -0.01]) beam(b, [sx, 0.018, sg * 0.052], [sx, 0.056, sg * 0.056], 0.009, 0.009, 0.003, () => woodD, { up: [1, 0, 0] });
      beam(b, [-0.205, 0.07, sg * 0.062], [-0.01, 0.076, sg * 0.062], 0.008, 0.03, 0.003, () => mulc(wood, 0.92), { up: [0, 1, 0] }); // the side plank
    }
    sweep(b, [[-0.22, 0.055, 0], [-0.12, 0.055, 0], [0.02, 0.057, 0]], roundRect(0.13, 0.014, 0.006, seg), (t, m) => mulc(wood, 0.96 + 0.05 * Math.sin(t * 9 + m)), { up: [0, 1, 0], round: 0.5 });
    // the curved bow of the basket: rail round the front, joining both side planks
    sweep(b, [[-0.205, 0.087, -0.062], [-0.02, 0.092, -0.062], [0.03, 0.098, -0.036], [0.046, 0.102, 0], [0.03, 0.098, 0.036], [-0.02, 0.092, 0.062], [-0.205, 0.087, 0.062]], roundRect(0.011, 0.014, 0.005, seg), () => wood, { up: [0, 1, 0], round: 0.5 });
    blob(b, [0.026, 0.078, 0], [0.018, 0.026, 0.056], () => mulc(wood, 0.9), { rows: 3, cols: 8 });
    blob(b, [-0.11, 0.092, 0], [0.075, 0.024, 0.053], (i) => mulc(blanket, 0.82 + 0.2 * (1 - i / 3)), { rows: 3, cols: lod ? 6 : 9 });
    blob(b, [-0.18, 0.108, -0.014], [0.026, 0.02, 0.026], () => col(0xc9b58a), { rows: 2, cols: 6 }); // a sack
    // handlebar with the driver behind it
    for (const sg of [-1, 1]) beam(b, [-0.19, 0.06, sg * 0.05], [-0.225, 0.122, sg * 0.07], 0.01, 0.01, 0.004, () => woodD, { up: [0, 0, 1] });
    beam(b, [-0.225, 0.122, -0.07], [-0.225, 0.122, 0.07], 0.01, 0.01, 0.004, () => woodD, { up: [1, 0, 0] });
    driver(b, -0.29, lod, coatC, 0);
    lantern(b, g, 0.02, 0.138, 0.052, lod);
    team(b, 0.15, lod);
  });
}

// ---------------------------------------------------------------------------------------------- reindeer sledge

const hide: RGB = col(0x8a664e), brass: RGB = col(0xd9b04a);

/** One reindeer facing +x, in a red harness with a brass bell. */
function reindeer(b: Builder, x: number, lod: number): void {
  placeCreature(b, BEASTS.reindeer({ coat: hide, tack: col(0xb8403a) }), lod, { x, yaw: Math.PI / 2, k: 0.85, fwd: 0 });
  if (lod === 0) blob(b, [x + 0.115, 0.135, 0], [0.011, 0.011, 0.011], () => brass, { rows: 3, cols: 7 });
}

/** The reindeer sledge: a boat-shaped sledge with a raised bow on two runners, a rider wrapped in a blanket on the load and one reindeer. About 0.63 long. */
function reindeerSledge(b: Builder, g: Builder, x: number, z: number, yaw: number, lod: number, _seed?: number): void {
  inFrame([b, g], [x - 0.02, 0, z], yaw, () => {
    const blanket = TEXTILE[3]!, hull = col(0xb88a5a), seg = lod === 0 ? 1 : 0;
    sweep(b, [[-0.33, 0.072, 0], [-0.27, 0.05, 0], [-0.12, 0.044, 0], [-0.03, 0.058, 0], [0.02, 0.098, 0]], roundRect(0.105, 0.05, 0.022, seg), (t, m) => mulc(hull, 0.9 + 0.12 * (1 - Math.abs(m / 4 - 0.5)) + 0.04 * t), { up: [0, 1, 0], round: 0.6, scale: (t) => 1 - 0.4 * t * t * t });
    // curled prow: the bow rolls up and back into a round scroll, with a gunwale rail along each side
    sweep(b, [[0.02, 0.098, 0], [0.05, 0.118, 0], [0.066, 0.15, 0], [0.056, 0.178, 0], [0.036, 0.184, 0]], roundRect(0.08, 0.026, 0.012, seg), (t) => mulc(hull, 1.0 + 0.1 * t), { up: [0, 1, 0], round: 0.6, scale: (t) => 1 - 0.55 * t });
    blob(b, [0.034, 0.184, 0], [0.016, 0.016, 0.016], () => mulc(hull, 1.12), { rows: lod ? 2 : 3, cols: lod ? 5 : 7 });
    if (lod < 2) for (const sg of [-1, 1]) {
      sweep(b, [[-0.33, 0.096, sg * 0.05], [-0.2, 0.093, sg * 0.056], [-0.05, 0.1, sg * 0.05], [0.02, 0.118, sg * 0.03]], roundRect(0.009, 0.011, 0.004, seg), () => mulc(hull, 1.1), { up: [0, 1, 0], round: 0.6 });
    }
    if (lod < 2) for (const sg of [-1, 1]) {
      sweep(b, [[-0.33, 0.026, sg * 0.04], [-0.2, 0.013, sg * 0.04], [0, 0.013, sg * 0.04], [0.045, 0.034, sg * 0.04], [0.058, 0.066, sg * 0.04]], roundRect(0.011, 0.015, 0.005, seg), (t) => mixc(woodD, steel, t), { up: [0, 1, 0], round: 0.6 });
      for (const sx of [-0.22, -0.07]) beam(b, [sx, 0.016, sg * 0.04], [sx, 0.05, sg * 0.04], 0.008, 0.008, 0.003, () => woodD, { up: [1, 0, 0] });
    }
    blob(b, [-0.17, 0.084, 0], [0.1, 0.012, 0.038], () => mulc(hull, 0.55), { rows: 2, cols: 7 }); // the hollow
    blob(b, [-0.15, lod === 2 ? 0.084 : 0.092, 0], [0.07, 0.022, 0.04], (i) => mulc(blanket, 0.82 + 0.2 * (1 - i / 3)), { rows: 3, cols: lod ? 6 : 9 });
    if (lod === 2) blob(b, [-0.18, 0.07, 0], [0.042, 0.032, 0.036], () => mulc(hull, 0.8), { rows: 3, cols: 6 }); // the rider's seat
    aboard(b, residents.figure, { x: -0.18, y: lod === 2 ? 0.09 : 0.11, s: 0.82, seed: 2 }, { coat: col(0x2d4272), hat: col(0xb8403a) }, lod);
    for (const sg of [-1, 1]) beam(b, [0.2, 0.108, sg * 0.032], [0.0, 0.07, sg * 0.036], 0.006, 0.006, 0.002, () => rope, { up: [0, 1, 0] }); // traces to the sledge
    if (lod === 0) {
      beam(b, [-0.18, 0.15, 0.03], [0.2, 0.128, 0.0], 0.0025, 0.0025, 0.001, () => rope, { up: [0, 1, 0] }); // the reins
    }
    lantern(b, g, -0.31, 0.16, 0.04, lod);
    reindeer(b, 0.205, lod);
  });
}

// ---------------------------------------------------------------------------------------------- log sledge and kick-sled

const bark = col(0x6e4a30), cut = col(0xd8b080);

/** Three logs on two heavy runners behind a stocky shaggy pony, the woodsman sitting on top. */
function logSledge(b: Builder, g: Builder, x: number, z: number, yaw: number, lod: number, seed = 0): void {
  inFrame([b, g], [x, 0, z], yaw, () => {
    for (const sg of [-1, 1]) {
      rod(b, [[-0.33, 0.02, sg * 0.07], [-0.06, 0.016, sg * 0.07], [-0.01, 0.055, sg * 0.07]], 0.015, woodD, lod);
      if (lod < 2) for (const sx of [-0.26, -0.1]) rod(b, [[sx, 0.02, sg * 0.07], [sx, 0.075, sg * 0.072]], 0.01, woodD, lod);
      rod(b, [[-0.06, 0.06, sg * 0.062], [0.14, 0.11, sg * 0.05]], 0.008, wood, lod); // the shafts
    }
    for (const sx of [-0.26, -0.1]) rod(b, [[sx, 0.078, -0.09], [sx, 0.078, 0.09]], 0.012, woodD, lod);
    for (const [y, lz] of [[0.11, -0.044], [0.11, 0.044], [0.17, 0]] as const) {
      sweep(b, [[-0.34, y, lz], [-0.02, y, lz]], circleSec(0.038, lod === 0 ? 12 : lod === 1 ? 8 : 6), (_t, m) => mulc(bark, m % 2 ? 1.15 : 0.95), { up: [0, 1, 0], round: 0.1 });
      for (const sx of [-0.343, -0.017]) pod(b, [sx, y, lz], [0.006, 0.033, 0.033], cut, lod, { rows: 2, cols: lod === 2 ? 6 : 10 });
    }
    aboard(b, residents.figure, { x: -0.09, y: 0.2, s: 0.7, seed: seed + 3 }, { coat: col(0x2e7a5c), hat: col(0x6a5040) }, lod);
    lantern(b, g, -0.34, 0.22, 0.09, lod);
    placeCreature(b, BEASTS.horse({ coat: [col(0xc79a62), col(0x8a6a4a), col(0xb8b0a0)][seed % 3]!, mane: col(0x3a2c24), tack: col(0x35607a) }), Math.min(2, lod + 1), { x: 0.19, yaw: Math.PI / 2, k: 0.72, fwd: 0 });
  });
}

/** A kick-sled: a little chair on two long steel runners, a parcel on the seat, the rider standing on a runner and kicking. */
function kickSled(b: Builder, g: Builder, x: number, z: number, yaw: number, lod: number, seed = 0): void {
  inFrame([b, g], [x, 0, z], yaw, () => {
    const paint = [col(0xb8403a), col(0x35607a), col(0x2e7a5c)][seed % 3]!;
    for (const sg of [-1, 1]) {
      rod(b, [[-0.22, 0.012, sg * 0.055], [0.1, 0.012, sg * 0.055], [0.16, 0.06, sg * 0.055]], 0.008, steel, lod);
      rod(b, [[-0.02, 0.012, sg * 0.055], [-0.02, 0.19, sg * 0.055]], 0.012, paint, lod); // the back posts
      rod(b, [[0.09, 0.012, sg * 0.055], [0.08, 0.092, sg * 0.055], [-0.02, 0.092, sg * 0.055]], 0.01, paint, lod);
    }
    sweep(b, [[-0.02, 0.098, 0], [0.085, 0.098, 0]], roundRect(0.125, 0.02, 0.009, lod === 0 ? 2 : 0), () => wood, { up: [0, 1, 0], round: 0.4 });
    rod(b, [[-0.02, 0.19, -0.07], [-0.02, 0.19, 0.07]], 0.012, woodD, lod);
    pod(b, [0.038, 0.135, 0], [0.042, 0.034, 0.046], col(0xd9c49a), lod);
    aboard(b, residents.figure, { x: -0.095, y: 0.012, s: 0.95, seed: seed + 1, sit: false }, { coat: col([0x2d4272, 0xb8403a, 0xd9a33f][seed % 3]!), hat: col(0xece0c8) }, lod);
    lantern(b, g, 0.11, 0.14, 0, lod);
  });
}

const vehicles: VehicleKind[] = [
  { id: 'dogsled', build: dogSled, share: 45, speed: 1.1, travelHeight: 0, parks: true },
  { id: 'reindeer', build: reindeerSledge, share: 20, speed: 0.9, travelHeight: 0, parks: true },
  { id: 'logsledge', build: logSledge, share: 15, speed: 0.65, travelHeight: 0, parks: true },
  { id: 'kicksled', build: kickSled, share: 20, speed: 0.8, travelHeight: 0, parks: true },
];
export const mobility: MobilityKit = { vehicles };
