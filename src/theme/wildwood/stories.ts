// Wildwood's five story props (R15 #221), in the order of the island codes: campsite, honey tree, mushroom ring, acorn stash, log bridge. The Campsite is the only one with people.
import { CREATURES } from '../creatures';
import { beam, circleSec, col, mulc, sweep, type Builder, type RGB, type V } from '../geo';
import type { Character } from '../people';
import type { Point, StoryKit, StoryProp } from '../stories';
import { thinned } from '../storylod';
import { fireBase, fireLife, fireParts } from '../fire';
import * as hair from '../hairkit';
import { acornStash, honeyTree, logBridge, mushroomRing } from './storyanimals';
import { ball, rod, icon, CREAM, DARK, PALEWOOD, RED, WOOD, TAU } from './storykit';

const CANVAS = col(0xe58a32), TRIM = col(0xf6e2b0), LINING = col(0x6a3a22), WICKER = col(0xbc8444), MALLOW = col(0xfff6ee), LOAF = col(0xd99a44), CHEESE = col(0xf8cc3c), BARK = col(0x6a4a30);

// ---- the two campers
const camper = (name: string, jacket: number, hat: number, pack: number, hairs: number, beanie: boolean): Character => ({
  name, kind: 'adult', hairColour: col(hairs), build: { width: 1.14, head: 1.14 }, face: { ears: true, freckles: true },
  top: () => col(jacket), pants: () => col(0x4a5240), shoes: () => col(0x5a3a26), shoeLen: 1.15, hem: () => 0.078,
  trims: () => [[0.096, 0.106, col(0x4a3422), 0.0026]],
  hair: hair.under,
  dress: (c) => {
    const hr = c.hr, y = c.headY + hr * 0.5, h = col(hat), p = col(pack);
    if (beanie) {
      c.loft([[y, hr * 1.14, hr * 1.12, mulc(h, 0.8)], [y + hr * 0.25, hr * 1.14, hr * 1.12, h], [y + hr * 0.7, hr * 0.85, hr * 0.84, h], [y + hr * 0.95, 0, 0, h]]);
      c.ell([0, y + hr * 1.08, 0], [hr * 0.34, hr * 0.34, hr * 0.34], CREAM, 0.7);
    } else c.hat(1.12, 0.72, 1.5, 0.66, h, DARK);
    // the backpack with its bedroll
    c.on('body', () => { c.ell([0, 0.128, -0.052], [0.04, 0.046, 0.028], p, 1, 0.65); c.ell([0, 0.176, -0.052], [0.05, 0.017, 0.018], col(0xd8c9a0), 0.8, 0.7); });
  },
});
const ADA = camper('camper in red', 0xd8463a, 0x3f7a48, 0x2f6a8a, 0x5a3020, false);
const BEN = camper('camper in blue', 0x2f80b0, 0xf0b428, 0xc8502c, 0x2a1c18, true);

// ---- campsite
const TW = 0.5, TH = 0.76, TZ0 = -1.2, TZ1 = -0.22;
const FIRE: V = [0, 0, 0.34], PICNIC: Point = [0, 1.05], SEAT = 0.62, LOG = 0.1;
/** A point of one half of the canvas (side -1 or 1): u from the ground (0) to the ridge (1), v from the back (0) to the front (1). The cloth hangs slack between its poles and falls in soft folds. */
function cloth(side: number, u: number, v: number, k = 1): V {
  const slack = Math.sin(Math.PI * u), folds = 0.012 * Math.sin(v * 17 + u * 2) * slack * (1 - 0.5 * u) + 0.01 * Math.sin(v * 6.5 - u * 9) * slack;
  const ridge = 1 - 0.045 * Math.sin(Math.PI * v); // the ridge sags
  return [side * (TW * (1 - u) * (1 - 0.13 * slack) + folds) * k, (TH * u * ridge) * k, TZ0 + (TZ1 - TZ0) * v];
}
function tent(b: Builder, lod: number): void {
  const U = lod === 0 ? 12 : 6, W = lod === 0 ? 26 : 8;
  const sheet = (side: number, k: number, colour: (u: number, v: number) => RGB, out: V) => b.add(Array.from({ length: U + 1 }, (_, i) => Array.from({ length: W + 1 }, (_, j) => cloth(side, i / U, j / W, k))), (i, j) => colour(i / U, j / W), { out });
  for (const s of [-1, 1]) {
    sheet(s, 1, (u, v) => mulc(CANVAS, (u < 0.12 ? 0.82 : 1) * (1 + 0.05 * Math.sin(v * 17 + u * 2))), [s, 0.6, 0]);
    sheet(s, 0.955, (u, v) => mulc(LINING, 0.45 + 0.65 * v * (1 - 0.4 * u)), [-s, -0.6, 0]); // dark at the back: the inside has depth
    // stitched seams along and across the canvas
    if (lod === 0) for (const [u0, v0, u1, v1] of [[0.13, 0, 0.13, 1], [0, 0.5, 1, 0.5]] as const) sweep(b, Array.from({ length: 9 }, (_, i): V => { const p = cloth(s, u0 + (u1 - u0) * (i / 8), v0 + (v1 - v0) * (i / 8), 1.012); return p; }), circleSec(0.0055, 5), () => mulc(CANVAS, 0.66), { up: [s, 0.6, 0], round: 0.5 });
    // the rolled hems, front and back
    for (const v of [0, 1]) sweep(b, Array.from({ length: 10 }, (_, i): V => cloth(s, i / 9, v)), circleSec(0.024, lod ? 6 : 10), () => TRIM, { up: [0, 0, 1], round: 0.7 });
    // the door flap drawn back and tied: a gathered drape from the peak to the corner, with its cord
    const R = lod === 0 ? 12 : 6;
    b.add(Array.from({ length: R + 1 }, (_, i) => { const u = i / R, edge = cloth(s, u, 1), tie = 1 - Math.min(1, Math.abs(u - 0.34) / 0.34), wide = 0.17 * (1 - u) ** 0.6 * (1 - 0.62 * Math.max(0, tie)); return Array.from({ length: 7 }, (_, j): V => [edge[0] - s * wide * (j / 6), edge[1], TZ1 + 0.012 + 0.022 * Math.sin((j / 6) * Math.PI * 3) * (1 - u) + 0.01]); }), (_i, j) => mulc(CANVAS, j % 2 ? 1.1 : 0.88), { out: [0, 0, 1] });
    const t = cloth(s, 0.34, 1);
    sweep(b, [[t[0] + s * 0.005, t[1], TZ1 + 0.04], [t[0] - s * 0.04, t[1] - 0.008, TZ1 + 0.055], [t[0] - s * 0.085, t[1] + 0.004, TZ1 + 0.035]], circleSec(0.01, 6), () => TRIM, { up: [0, 1, 0], round: 0.7 });
  }
  // the back wall, the ridge pole with its knobs, the groundsheet and a rolled sleeping bag inside
  for (const s of [-1, 1]) b.add(Array.from({ length: U + 1 }, (_, i) => { const p = cloth(s, i / U, 0.02, 0.975); return [p, [0, p[1], p[2]] as V]; }), () => mulc(CANVAS, 0.7), { out: [0, 0, -1] });
  rod(b, [0, TH * 0.985, TZ0 - 0.07], [0, TH * 0.985, TZ1 + 0.07], 0.045, WOOD);
  for (const z of [TZ0 - 0.07, TZ1 + 0.07]) ball(b, [0, TH * 0.985, z], 0.03, PALEWOOD, 6, 10);
  b.add(Array.from({ length: 2 }, (_, i) => Array.from({ length: 2 }, (_, j): V => [(j - 0.5) * TW * 1.8, 0.006, TZ0 + 0.02 + (TZ1 - TZ0 - 0.04) * i])), () => mulc(LINING, 0.6), { out: [0, 1, 0] });
  rod(b, [-0.2, 0.06, TZ0 + 0.3], [0.2, 0.06, TZ0 + 0.3], 0.11, col(0x3f7a9a));
  // guy ropes pulled taut to pegs
  if (lod < 2) for (const [v, d] of [[0, -1], [1, 1]] as const) for (const s of [-1, 1]) {
    const from = cloth(s, 0.62, v), peg: V = [s * TW * 1.38, 0.03, from[2] + d * 0.06];
    rod(b, from, peg, 0.008, CREAM);
    rod(b, [peg[0] - s * 0.012, -0.01, peg[2]], [peg[0] + s * 0.022, 0.075, peg[2]], 0.024, WOOD);
    ball(b, [peg[0] + s * 0.022, 0.075, peg[2]], 0.017, PALEWOOD, 5, 8);
  }
}
/** A log to sit on: ridged bark, two knots, growth rings on the sawn ends. */
function seatLog(b: Builder, x: number, z: number, lod: number): void {
  const r = LOG / 2;
  sweep(b, Array.from({ length: 7 }, (_, i): V => [x + 0.004 * Math.sin(i * 2.1), r, z - 0.3 + i * 0.1]), circleSec(r, lod ? 8 : 18), (t, m) => mulc(BARK, (m % 3 === 0 ? 0.72 : 1) * (1 + 0.12 * Math.sin(t * 23 + m * 2.4))), { up: [0, 1, 0], round: 0.25 });
  for (const d of [-1, 1]) for (const [k, c] of [[0.86, PALEWOOD], [0.56, mulc(PALEWOOD, 0.8)], [0.28, PALEWOOD]] as const) ball(b, [x, r, z + d * (0.306 + (1 - k) * 0.012)], [r * k, r * k, 0.008], c, 6, 14);
  if (lod < 2) for (const [a, dz] of [[0.5, -0.1], [-0.9, 0.14]] as const) {
    const p: V = [x + Math.sin(a) * r, r + Math.cos(a) * r, z + dz];
    ball(b, p, [0.017, 0.012, 0.024], mulc(BARK, 1.3), 5, 9);
    ball(b, [p[0] + Math.sin(a) * 0.009, p[1] + Math.cos(a) * 0.009, p[2]], [0.008, 0.006, 0.012], mulc(BARK, 0.45), 4, 7);
  }
}
/** The height of the picnic cloth at (x, z) of the stage: it lies in soft wrinkles. */
const wrinkle = (x: number, z: number) => 0.012 + 0.005 * Math.sin(x * 23 + z * 9) * Math.sin(z * 31 - x * 7);
/** A checked cloth with a fringe, the basket with its weave and handle, and a bottle and apples beside the food. */
function picnic(b: Builder, [px, pz]: Point, lod: number): void {
  const NX = 6, NZ = 4, c = 0.085, x0 = px - (NX * c) / 2, z0 = pz - (NZ * c) / 2;
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) b.add(Array.from({ length: 4 }, (_, a) => Array.from({ length: 4 }, (_, d): V => { const x = x0 + (i + a / 3) * c, z = z0 + (j + d / 3) * c; return [x, wrinkle(x, z), z]; })), () => ((i + j) % 2 ? CREAM : (i % 2 ? RED : mulc(RED, 1.35))), { out: [0, 1, 0], group: 'cloth' });
  if (lod === 0) for (const [z, d] of [[z0, -1], [z0 + NZ * c, 1]] as const) for (let k = 0; k <= 24; k++) rod(b, [x0 + (k / 24) * NX * c, wrinkle(x0 + (k / 24) * NX * c, z), z], [x0 + (k / 24) * NX * c, 0.004, z + d * 0.022], 0.006, CREAM);
  const bx = px - 0.14, bz = pz - 0.09;
  for (let k = 0; k < 5; k++) { const y = 0.028 + k * 0.026, w = 0.09 + k * 0.006; sweep(b, Array.from({ length: 17 }, (_, i): V => { const a = (i / 16) * TAU; return [bx + Math.cos(a) * w, y + 0.004 * Math.sin(a * 8 + k * 3), bz + Math.sin(a) * w * 0.72]; }), circleSec(0.0155, lod ? 5 : 8), (t) => mulc(WICKER, Math.floor(t * 16 + k) % 2 ? 1.12 : 0.85), { up: [0, 1, 0], round: 0.3 }); }
  // what is in it: a red napkin, a long loaf sticking out and a round of fruit
  ball(b, [bx, 0.108, bz], [0.095, 0.022, 0.068], mulc(RED, 1.1), 6, 16);
  sweep(b, [[bx - 0.02, 0.1, bz], [bx - 0.075, 0.165, bz - 0.01], [bx - 0.125, 0.215, bz - 0.02]], circleSec(0.026, 10), () => LOAF, { up: [0, 0, 1], round: 0.9 });
  ball(b, [bx + 0.045, 0.13, bz + 0.012], 0.029, col(0x8ab83c), 8, 12);
  sweep(b, Array.from({ length: 11 }, (_, i): V => { const a = (i / 10) * Math.PI; return [bx - Math.cos(a) * 0.11, 0.13 + Math.sin(a) * 0.13, bz]; }), circleSec(0.012, 8), () => mulc(WICKER, 0.7), { up: [0, 0, 1], round: 0.5 });
  // a bottle of juice and two apples
  const jx = px + 0.19, jz = pz - 0.1;
  sweep(b, [[jx, 0.012, jz], [jx, 0.09, jz], [jx, 0.115, jz], [jx, 0.14, jz]], circleSec(0.034, 14), (t) => (t > 0.9 ? col(0xf4efe0) : col(0xf29a2e)), { up: [1, 0, 0], round: 0.4, scale: (t) => (t > 0.6 ? 0.45 : 1) });
  for (const [dx, dz] of [[0.05, -0.02], [0.02, -0.075]] as const) { ball(b, [px + dx, 0.043, pz + dz], [0.033, 0.03, 0.033], RED, 8, 12); rod(b, [px + dx, 0.066, pz + dz], [px + dx + 0.006, 0.086, pz + dz], 0.006, WOOD); }
}
const campsite: StoryProp = {
  id: 'campsite', label: 'Campsite', cells: 1, where: 'land', rest: [70, 150], length: 37, hours: [[17, 23]],
  icon: icon('M2 19 9 6l7 13H2zM9 19l-2.5-4.5L4 19M19 19c-3-1-2-4 0-6 2 2 3 5 0 6z'),
  build(b, { lod }) {
    tent(b, lod);
    const fz = FIRE[2];
    fireBase(b, FIRE, 1, lod);
    // a log at each camper's back
    for (const s of [-1, 1]) seatLog(b, s * (SEAT + 0.02), fz, lod); // (they sit on it, facing the fire)
    picnic(b, PICNIC, lod);
  },
  fire: FIRE,
  idle: (s, t) => fireLife(s, FIRE, 1, t),
  moving: {
    ...fireParts(FIRE, 1),
    flap(b) { // (the tent is shut at rest: the campers are inside)
      for (const s of [-1, 1]) b.add(Array.from({ length: 9 }, (_, i) => { const p = cloth(s, i / 8 * 0.96, 1); return Array.from({ length: 7 }, (_, j): V => [p[0] * (1 - j / 6) + s * 0.003, p[1], TZ1 + 0.052 + 0.014 * Math.sin((j / 6) * Math.PI * 3) * (1 - i / 9)]); }), (_i, j) => mulc(CANVAS, (s < 0 ? 1.05 : 0.95) * (j % 2 ? 1.04 : 0.96)), { out: [0, 0, 1] });
      rod(b, [0, 0.02, TZ1 + 0.07], [0, TH * 0.9, TZ1 + 0.062], 0.016, TRIM);
      for (const y of [0.14, 0.3, 0.46]) ball(b, [0, y, TZ1 + 0.082], 0.014, WOOD, 5, 8);
    },
    loaf(b) { // a crusty loaf with three slashes
      ball(b, [0.07, 0.055, PICNIC[1] - 0.04], [0.095, 0.045, 0.05], LOAF, 10, 16);
      for (const d of [-1, 0, 1]) ball(b, [0.07 + d * 0.042, 0.096 - Math.abs(d) * 0.006, PICNIC[1] - 0.04], [0.009, 0.007, 0.032], col(0xf6d998), 5, 8);
    },
    cheese(b) { // a wedge with holes
      const z = 1.1, y0 = 0.018, y1 = 0.07;
      beam(b, [0.13, (y0 + y1) / 2, z], [0.25, (y0 + y1) / 2, z - 0.02], 0.07, y1 - y0, 0.01, () => CHEESE, { scale: (t) => 1 - 0.6 * t });
      for (const [x, dz, r] of [[0.15, 0.008, 0.012], [0.19, -0.022, 0.009], [0.21, 0.004, 0.007]] as const) ball(b, [x, y1, z + dz], [r, 0.004, r], col(0xd69a1e), 4, 9);
    },
    cake(b) {
      for (const [y, r, h, c] of [[0.035, 0.07, 0.024, col(0xf3d9b0)], [0.062, 0.072, 0.007, col(0xc8404c)], [0.082, 0.068, 0.018, col(0xf3d9b0)], [0.102, 0.072, 0.012, col(0xf6a0b4)]] as const) ball(b, [-0.05, y, 1.13], [r, h, r], c, 8, 18);
      ball(b, [-0.05, 0.125, 1.13], 0.019, RED, 7, 10);
    },
  },
  cast: {
    ada: { person: ADA }, ben: { person: BEN },
    bear: { beast: CREATURES.bear, scale: 1.78 },
    stickA: { thing: (b) => toaster(b) }, stickB: { thing: (b) => toaster(b) },
  },
  play(s) {
    const sx = Math.sign(s.entry()[0]) || 1;
    s.part('flap').hide(0.5, 14.8).hide(27.2, 34.6);
    // the campers come out, toast marshmallows, freeze at the sight of the bear, dive into the tent and peek out when it has gone
    for (const [name, side, lag, stick] of [['ada', -1, 0, 'stickA'], ['ben', 1, 0.7, 'stickB']] as const) {
      const inside: Point = [side * 0.07, -0.6], door: Point = [side * 0.16, -0.08], seat: Point = [side * SEAT, FIRE[2]];
      const a = s.actor(name).hide(0, 0.8 + lag);
      a.walk(0.8 + lag, 3.6 + lag, [inside, door, seat]).look(FIRE[0], FIRE[2], 3.6 + lag).pose('sit', 3.8 + lag, 10.6, LOG).hold(stick, 4, 10.8).say('heart', 6.2 + lag)
        .look(sx * 1.5, PICNIC[1], 10.8).say('alarm', 11).hop(11, 1)
        .walk(12.7 + lag * 0.3, 14.1 + lag * 0.3, [door, inside]).hide(14.5, 28)
        // peeking: two heads in the doorway
        .walk(28, 28.8, [inside, [side * 0.17, -0.12]]).look(side * 0.17 + sx * 0.6, 1, 28.8).pose('crouch', 28.8, 31)
        .walk(31.2, 32, [[side * 0.3, 0.1]]).look(sx * 2, 1, 32).pose('cheer', 32.1, 33.4).hop(32.2, 2)
        .walk(33.4, 34.4, [door, inside]).hide(34.5, 37);
    }
    // the bear ambles in, eats the lot, sits, burps and ambles off
    const stand: Point = [sx * 0.78, PICNIC[1] + 0.14]; // (clear of the log's end when it sits)
    s.actor('bear').walk(8, 14.6, [s.entry(), [sx * 1.4, PICNIC[1] + 0.14], stand]).look(0, PICNIC[1], 14.6).pose('eat', 15.2, 21.8)
      .pose('sit', 22.2, 25.4).look(sx * 2, 2.4, 22.2).hop(23.9, 1).say('heart', 22.6).walk(25.6, 30.6, [[sx * 1.4, PICNIC[1]], s.entry()]);
    s.part('loaf').hide(17, 37); s.part('cheese').hide(19, 37); s.part('cake').hide(21, 37);
    for (let k = 15.6; k < 21.5; k += 0.8) s.puff(sx * 0.12, 0.14, PICNIC[1], k, 'dust');
    // the burp: a small green wisp curls up from the mouth and is gone
    for (let k = 0; k < 3; k++) s.puff(sx * (0.12 - 0.04 * k), 0.48 + 0.05 * k, PICNIC[1], 23.9 + 0.3 * k, 'wisp');
    s.sound('growl', 11); s.sound('burp', 23.9);
  },
};
/** A toasting stick with a marshmallow, built from the hand. */
function toaster(b: Builder): void {
  rod(b, [0, 0, 0], [0, 0.07, 0.3], 0.018, WOOD);
  ball(b, [0, 0.074, 0.315], [0.026, 0.024, 0.03], MALLOW, 8, 12);
}

export const wildwoodStories: StoryKit = { props: [campsite, honeyTree, mushroomRing, acornStash, logBridge].map(thinned) };
