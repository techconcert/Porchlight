// Frostfjord mobility (R10 #163): a dog sled (common) and a reindeer sledge (rare), both procedural, rounded and low-poly, car-sized (a car is about 0.58 long and 0.24 wide) and heading along +x.
// Three levels of detail like the Bay's cars: 0 detail (near), 1 mid, 2 far (a few soft shapes that still read as a sled and its team). The blanket and the coat come from fixed Nordic textile colours (the engine's car tint is ignored: the figure builder passes a marker colour and a Bay tint read as purple).
// A dog is a body, a chest, a neck, a head with a muzzle and prick ears, four legs in a trot, a curled tail and a coloured harness: it reads as a dog from the mid ring on.
import { beam, blob, circleSec, col, inFrame, mixc, mulc, roundRect, sweep, type Builder, type RGB, type V } from '../geo';
import type { MobilityKit, VehicleKind } from '../kits';
import { bayTheme } from '../bay';

const wood = col(0xc3925a), woodD = col(0x8a6040), ash = col(0xd8b884), steel = col(0x8e9aa4), rope = col(0xd9cfb8), dark = col(0x2b2530), skin = col(0xf0c8a4), cream = col(0xece0c8);
const sd = 1.05; // dog scale

interface Fur { top: RGB; belly: RGB; face: RGB; ear: RGB }
const FUR: readonly Fur[] = [
  { top: col(0x7a8794), belly: col(0xefeae0), face: col(0xe6e2da), ear: col(0x5f6b78) }, // grey husky
  { top: col(0x8a5a3a), belly: col(0xe8d6b8), face: col(0xdcc29c), ear: col(0x6a4430) }, // brown
  { top: col(0x33343c), belly: col(0xe8e4de), face: col(0xd8d4ce), ear: col(0x23242a) }, // black and white
  { top: col(0xd8b88a), belly: col(0xf6ecd8), face: col(0xf0e2c6), ear: col(0xb89466) }, // cream
];
const HARNESS = [col(0xb8403a), col(0x35607a), col(0xd9a33f), col(0x2e7a5c)];

/** One dog at (x, z) facing +x. `stride` -1..1 sets the trot pose of the legs. */
function dog(b: Builder, x: number, z: number, lod: number, f: Fur, harness: RGB, stride: number): void {
  const v = (X: number, Y: number, Z: number): V => [x + X * sd, Y * sd, z + Z * sd], r = (a: number, c: number, d: number): V => [a * sd, c * sd, d * sd];
  const rows = lod === 0 ? 4 : lod === 1 ? 3 : 2, cols = lod === 0 ? 8 : lod === 1 ? 6 : 5;
  const coat = (i: number) => mixc(f.top, f.belly, Math.min(1, (i / rows) * 1.15));
  blob(b, v(0, 0.062, 0), r(0.043, 0.025, 0.021), coat, { rows, cols });
  blob(b, v(0.034, 0.068, 0), r(0.026, 0.028, 0.02), coat, { rows, cols });
  blob(b, v(0.06, 0.082, 0), r(0.02, 0.019, 0.017), (i) => (i < 2 ? f.top : f.face), { rows, cols });
  blob(b, v(0.077, 0.076, 0), r(0.0135, 0.01, 0.01), () => f.face, { rows: 2, cols: lod === 0 ? 6 : 5 });
  if (lod === 2) { sweep(b, [v(-0.04, 0.07, 0), v(-0.062, 0.09, 0)], circleSec(0.007 * sd, 4), () => f.top, { up: [0, 0, 1], round: 0.5 }); return; }
  for (const sg of [-1, 1]) blob(b, v(0.055, 0.103, sg * 0.011), r(0.0062, 0.0115, 0.0045), () => f.ear, { rows: 2, cols: 5 });
  // legs in a trot: the front pair and hind pair swing opposite ways
  const swing = 0.014 * stride;
  for (const [lx, s0] of [[0.032, 1], [-0.03, -1]] as const) for (const sg of [-1, 1]) {
    const o = swing * s0 * sg;
    beam(b, v(lx, 0.05, sg * 0.013), v(lx + o, 0.006, sg * 0.013), 0.011 * sd, 0.011 * sd, 0.004, (t) => (t > 0.82 ? f.belly : mixc(f.top, f.belly, t)), { up: [1, 0, 0] });
  }
  sweep(b, [v(-0.05, 0.066, 0), v(-0.068, 0.078, 0), v(-0.07, 0.097, 0), v(-0.058, 0.108, 0)], circleSec(0.0075 * sd, lod === 0 ? 5 : 4), (t) => mixc(f.top, f.belly, t * 0.6), { up: [0, 0, 1], round: 0.5, scale: (t) => 1 - 0.3 * t });
  blob(b, v(0.012, 0.064, 0), r(0.007, 0.0285, 0.0225), () => harness, { rows: 2, cols });
  if (lod === 0) {
    blob(b, v(0.089, 0.079, 0), r(0.0045, 0.0038, 0.0045), () => dark, { rows: 2, cols: 4 });
    for (const sg of [-1, 1]) blob(b, v(0.07, 0.09, sg * 0.0115), r(0.0032, 0.0032, 0.0028), () => dark, { rows: 2, cols: 4 });
    blob(b, v(-0.03, 0.062, 0), r(0.022, 0.024, 0.0195), (i) => mixc(f.top, f.belly, Math.min(1, i / rows)), { rows, cols });
  }
}

/** The dog team of the sled: two pairs on a gangline from x0 forwards. */
function team(b: Builder, x0: number, lod: number): void {
  const xs = [x0, x0 + 0.14];
  let k = 0;
  xs.forEach((x, p) => { for (const sg of [-1, 1]) { dog(b, x, sg * 0.034, lod, FUR[(k + p) % FUR.length]!, HARNESS[k % HARNESS.length]!, (k % 2 ? 1 : -1) * (p % 2 ? -1 : 1)); k++; } });
  if (lod === 2) return;
  beam(b, [0.05, 0.05, 0], [xs[1]! - 0.012, 0.05, 0], 0.004, 0.004, 0.0015, () => rope, { up: [0, 1, 0] });
  if (lod === 0) for (const x of xs) for (const sg of [-1, 1]) beam(b, [x - 0.04, 0.05, 0], [x + 0.004, 0.058, sg * 0.03], 0.003, 0.003, 0.001, () => rope, { up: [0, 1, 0] });
}

/** Blanket and wrap colours of the sleds: Nordic textiles (red, cream, navy, mustard). The engine's car tint (`bodyCol`) is ignored: it is a Bay palette and read as purple here. */
const TEXTILE = [col(0xb8403a), col(0xece0c8), col(0x2d4272), col(0xd9a33f)];
const KNIT = [col(0xb8403a), col(0x2d4272), col(0xece0c8), col(0xd9a33f)];

/** The driver on the runner tails: the village's own rounded figure (the resident builder) in a knit coat, facing forward, hands out to the handlebar. */
function driver(b: Builder, x: number, lod: number, coat: RGB, seed: number): void {
  inFrame([b], [0, 0.03, 0], 0, () => bayTheme.residents.figure(b, 'adult', x, 0, Math.PI / 2, lod, seed + 1, coat));
}

/** A lantern on a short post, glowing at night. */
function lantern(b: Builder, g: Builder, x: number, y: number, z: number): void {
  beam(b, [x, 0.07, z], [x, y - 0.012, z], 0.006, 0.006, 0.002, () => woodD, { up: [1, 0, 0] });
  blob(g, [x, y, z], [0.011, 0.015, 0.011], () => col(0xffe0a0), { rows: 2, cols: 6 });
  blob(b, [x, y + 0.017, z], [0.013, 0.006, 0.013], () => dark, { rows: 2, cols: 6 });
}

/** The dog sled: low wooden basket on curved runners, a blanket on the load, a handlebar, the driver standing at the back and four dogs in two pairs. About 0.67 long. */
function dogSled(b: Builder, g: Builder, x: number, z: number, yaw: number, lod: number, _seed?: number): void {
  inFrame([b, g], [x - 0.01, 0, z], yaw, () => {
    const blanket = TEXTILE[2]!, coatC = KNIT[0]!, seg = lod === 0 ? 1 : 0;
    if (lod === 2) {
      sweep(b, [[-0.28, 0.05, 0], [0.04, 0.07, 0]], roundRect(0.12, 0.05, 0.02, 0), () => wood, { up: [0, 1, 0], round: 0.5 });
      blob(b, [-0.12, 0.09, 0], [0.07, 0.03, 0.05], () => blanket, { rows: 2, cols: 5 });
      driver(b, -0.29, 2, coatC, 0);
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
    if (lod === 0) lantern(b, g, 0.02, 0.138, 0.052);
    team(b, 0.15, lod);
  });
}

// ---------------------------------------------------------------------------------------------- reindeer sledge

const hide: RGB = col(0x8a6a52), hideL: RGB = col(0xd8cbb5), hideF: RGB = col(0x6d5240), bone: RGB = col(0xdccdb0), hoof: RGB = col(0x3a3030), brass: RGB = col(0xd9b04a);

/** One reindeer facing +x with its head up, antlers swept back, a red harness and a brass bell. */
function reindeer(b: Builder, x: number, lod: number): void {
  const v = (X: number, Y: number, Z: number): V => [x + X, Y, Z], rows = lod === 0 ? 4 : lod === 1 ? 3 : 2, cols = lod === 0 ? 9 : lod === 1 ? 7 : 5;
  const coat = (i: number) => mixc(hide, hideL, Math.min(1, (i / rows) * 1.1));
  blob(b, v(0, 0.105, 0), [0.075, 0.04, 0.035], coat, { rows, cols });
  blob(b, v(0.046, 0.112, 0), [0.04, 0.046, 0.033], coat, { rows, cols });
  blob(b, v(-0.05, 0.106, 0), [0.035, 0.04, 0.032], (i) => mixc(hideL, hide, Math.min(1, i / rows) * 0.5), { rows, cols });
  sweep(b, [v(0.07, 0.125, 0), v(0.095, 0.158, 0), v(0.112, 0.178, 0)], circleSec(0.021, lod === 0 ? 8 : 6), (t) => mixc(hide, hideL, 0.2 * (1 - t)), { up: [0, 0, 1], round: 0.5, scale: (t) => 1 - 0.28 * t });
  blob(b, v(0.128, 0.182, 0), [0.027, 0.02, 0.018], (i) => (i < 2 ? hide : hideF), { rows, cols });
  blob(b, v(0.152, 0.17, 0), [0.017, 0.012, 0.0125], () => hideL, { rows: 2, cols: lod === 0 ? 7 : 5 });
  if (lod === 2) {
    for (const sg of [-1, 1]) beam(b, v(0.03 * sg * 0, 0.08, sg * 0.02), v(0.03 * sg * 0, 0.01, sg * 0.02), 0.014, 0.014, 0.005, () => hide, { up: [1, 0, 0] });
    return;
  }
  blob(b, v(0.164, 0.172, 0), [0.0045, 0.0042, 0.0048], () => hoof, { rows: 2, cols: 4 });
  for (const sg of [-1, 1]) blob(b, v(0.117, 0.203, sg * 0.02), [0.007, 0.012, 0.004], () => hideF, { rows: 2, cols: 5 });
  const swing = 0.016;
  // legs: a rounded thigh and a smooth tapered shin with a slight bend at the knee, ending in a round hoof
  for (const [lx, s0] of [[0.05, 1], [-0.05, -1]] as const) for (const sg of [-1, 1]) {
    const o = swing * s0 * sg, z = sg * 0.02;
    blob(b, v(lx, 0.088, z), [0.021, 0.026, 0.016], (i) => mixc(hide, hideL, Math.min(1, i / rows) * 0.3), { rows: 3, cols: 7 });
    sweep(b, [v(lx, 0.075, z), v(lx + o * 0.4 - 0.004 * s0, 0.046, z), v(lx + o, 0.012, z)], circleSec(0.0125, lod === 0 ? 8 : 6), (t) => mixc(hide, hideL, t * 0.6), { up: [0, 1, 0], round: 0.5, scale: (t) => 1 - 0.5 * t });
    blob(b, v(lx + o, 0.008, z), [0.0095, 0.0085, 0.0095], () => hoof, { rows: 2, cols: 6 });
  }
  blob(b, v(-0.085, 0.112, 0), [0.012, 0.014, 0.012], () => cream, { rows: 2, cols: 5 });
  blob(b, v(0.032, 0.11, 0), [0.008, 0.046, 0.038], () => col(0xb8403a), { rows: 2, cols });
  blob(b, v(0.09, 0.14, 0), [0.012, 0.012, 0.012], () => hide, { rows: 2, cols: 5 });
  blob(b, v(0.094, 0.126, 0), [0.0075, 0.0075, 0.0075], () => brass, { rows: 2, cols: 5 });
  // antlers: one soft curved beam each side with a short brow tine, every tip a round knob (no spikes)
  for (const sg of [-1, 1]) {
    const main: V[] = [v(0.12, 0.2, sg * 0.012), v(0.112, 0.232, sg * 0.026), v(0.102, 0.262, sg * 0.04), v(0.104, 0.284, sg * 0.05), v(0.118, 0.298, sg * 0.058)];
    sweep(b, main, circleSec(0.0046, lod === 0 ? 6 : 5), () => bone, { up: [0, 1, 0], round: 0.5, scale: (t) => 1 - 0.35 * t });
    blob(b, main[4]!, [0.0042, 0.0042, 0.0042], () => bone, { rows: 2, cols: 5 });
    if (lod === 0) {
      const brow: V[] = [v(0.118, 0.214, sg * 0.018), v(0.134, 0.226, sg * 0.026), v(0.142, 0.24, sg * 0.03)];
      sweep(b, brow, circleSec(0.0036, 5), () => bone, { up: [0, 1, 0], round: 0.5, scale: (t) => 1 - 0.3 * t });
      blob(b, brow[2]!, [0.0036, 0.0036, 0.0036], () => bone, { rows: 2, cols: 5 });
    }
  }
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
    blob(b, [-0.15, 0.092, 0], [0.07, 0.022, 0.04], (i) => mulc(blanket, 0.82 + 0.2 * (1 - i / 3)), { rows: 3, cols: lod ? 6 : 9 });
    blob(b, [-0.215, 0.13, 0], [0.03, 0.04, 0.036], () => col(0x2d4272), { rows: lod ? 2 : 3, cols: lod ? 6 : 8 });
    blob(b, [-0.208, 0.188, 0], [0.032, 0.032, 0.032], () => skin, { rows: lod ? 2 : 3, cols: lod ? 6 : 8 });
    blob(b, [-0.208, 0.206, 0], [0.037, 0.025, 0.037], () => cream, { rows: 2, cols: lod ? 6 : 8 });
    if (lod < 2) {
      blob(b, [-0.208, 0.232, 0], [0.01, 0.01, 0.01], () => col(0xb8403a), { rows: 2, cols: 5 });
      for (const sg of [-1, 1]) beam(b, [0.2, 0.108, sg * 0.032], [0.0, 0.07, sg * 0.036], 0.004, 0.004, 0.0015, () => rope, { up: [0, 1, 0] }); // traces to the sledge
    }
    if (lod === 0) {
      beam(b, [-0.18, 0.15, 0.03], [0.2, 0.128, 0.0], 0.0025, 0.0025, 0.001, () => rope, { up: [0, 1, 0] }); // the reins
      lantern(b, g, -0.31, 0.16, 0.04);
    }
    reindeer(b, 0.205, lod);
  });
}

const vehicles: VehicleKind[] = [
  { id: 'dogsled', build: dogSled, share: 80, speed: 1.1, travelHeight: 0, parks: true },
  { id: 'reindeer', build: reindeerSledge, share: 20, speed: 0.9, travelHeight: 0, parks: true },
];
export const mobility: MobilityKit = { vehicles };
