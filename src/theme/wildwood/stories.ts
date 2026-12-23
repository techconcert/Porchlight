// Wildwood's five story props (R15 #221), in the order of the island codes: campsite, honey tree, mushroom ring, acorn stash, log bridge. The Campsite is the only one with people.
import { CREATURES } from '../creatures';
import { beam, blob, col, dome, mulc, type Builder, type V } from '../geo';
import type { Character } from '../people';
import type { Point, StoryKit, StoryProp } from '../stories';
import * as hair from '../hairkit';
import { acornStash, honeyTree, logBridge, mushroomRing } from './storyanimals';
import { ball, rod, icon, CREAM, DARK, PALEWOOD, RED, STONE, WOOD, TAU } from './storykit';

const CANVAS = col(0xe58a32), TRIM = col(0xf6e2b0), LINING = col(0x6a3a22), FLAME = col(0xff7a1a), CORE = col(0xffd850), WICKER = col(0xbc8444), MALLOW = col(0xfff6ee), LOAF = col(0xd99a44), CHEESE = col(0xf8cc3c), BARK = col(0x6a4a30);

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
    } else c.hat(1.12, 0.72, 1.75, 0.55, h, DARK);
    // the backpack with its bedroll
    c.on('body', () => { c.ell([0, 0.128, -0.052], [0.04, 0.046, 0.028], p, 1, 0.65); c.ell([0, 0.176, -0.052], [0.05, 0.017, 0.018], col(0xd8c9a0), 0.8, 0.7); });
  },
});
const ADA = camper('camper in red', 0xd8463a, 0x3f7a48, 0x2f6a8a, 0x5a3020, false);
const BEN = camper('camper in blue', 0x2f80b0, 0xf0b428, 0xc8502c, 0x2a1c18, true);

// ---- campsite
const TW = 0.5, TH = 0.76, TZ0 = -1.2, TZ1 = -0.22;
const FIRE: V = [0, 0, 0.34], PICNIC: Point = [0, 1.05], SEAT = 0.62, LOG = 0.1;
/** Half the tent's section: from a foot up to the ridge. */
const SIDE: [number, number][] = [[1, 0], [0.74, 0.28], [0.45, 0.6], [0.17, 0.9], [0, 1]];
function tent(b: Builder, lod: number): void {
  const prof = (k: number, z: number): V[] => [...SIDE.map(([x, y]): V => [-x * TW * k, y * TH * k, z]), ...SIDE.slice(0, -1).reverse().map(([x, y]): V => [x * TW * k, y * TH * k, z])];
  const zs = [TZ0, (TZ0 + TZ1) / 2, TZ1], sag = [1, 0.95, 1];
  b.add(zs.map((z, i) => prof(sag[i]!, z)), () => CANVAS, { out: [0, 1, 0] });
  b.add(zs.map((z, i) => prof(sag[i]! * 0.93, z)), () => LINING, { out: [0, -1, 0] });
  b.add([prof(0.97, TZ0 + 0.02), prof(0.97, TZ0 + 0.02).map((): V => [0, TH * 0.34, TZ0 + 0.02])], () => mulc(CANVAS, 0.82), { out: [0, 0, -1] });
  // fat rolled hems, the ridge pole, the floor, pegs and guy ropes
  for (const z of [TZ0, TZ1]) for (const s of [-1, 1]) beam(b, [s * TW * 0.99, 0.015, z], [0, TH * 0.99, z], 0.055, 0.055, 0.024, () => TRIM, { mid: [s * TW * 0.45, TH * 0.585, z] });
  rod(b, [0, TH * 0.98, TZ0 - 0.07], [0, TH * 0.98, TZ1 + 0.07], 0.055, WOOD);
  blob(b, [0, 0.006, (TZ0 + TZ1) / 2], [TW * 0.93, 0.014, (TZ1 - TZ0) / 2], () => mulc(LINING, 0.8), { rows: 2, cols: 8 });
  if (lod < 2) for (const [z, d] of [[TZ0, -1], [TZ1, 1]] as const) for (const s of [-1, 1]) {
    rod(b, [s * TW * 0.45, TH * 0.57, z], [s * TW * 1.35, 0.03, z + d * 0.04], 0.012, CREAM);
    rod(b, [s * TW * 1.35, -0.01, z + d * 0.04], [s * TW * 1.42, 0.07, z + d * 0.04], 0.028, WOOD);
  }
}
const campsite: StoryProp = {
  id: 'campsite', label: 'Campsite', cells: 1, where: 'land', rest: [70, 150], length: 37, hours: [[17, 23]],
  icon: icon('M2 19 9 6l7 13H2zM9 19l-2.5-4.5L4 19M19 19c-3-1-2-4 0-6 2 2 3 5 0 6z'),
  build(b, { lod }) {
    tent(b, lod);
    const [fx, , fz] = FIRE;
    if (lod < 2) for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; ball(b, [fx + Math.cos(a) * 0.17, 0.035, fz + Math.sin(a) * 0.17], [0.058, 0.048, 0.058], mulc(STONE, 0.9 + 0.05 * (i % 3)), 3, 6); }
    ball(b, [fx, 0.008, fz], [0.15, 0.014, 0.15], col(0x4a403a), 2, 8);
    for (const a of [0.3, 1.4, 2.5]) rod(b, [fx - Math.cos(a) * 0.14, 0.035, fz - Math.sin(a) * 0.14], [fx + Math.cos(a) * 0.14, 0.07, fz + Math.sin(a) * 0.14], 0.055, BARK);
    // a log at each camper's back
    for (const s of [-1, 1]) {
      const x = s * (SEAT + 0.02); // (they sit on it, facing the fire)
      rod(b, [x, LOG / 2, fz - 0.26], [x, LOG / 2, fz + 0.26], LOG, BARK);
      for (const d of [-1, 1]) ball(b, [x, LOG / 2, fz + d * 0.325], [0.042, 0.042, 0.012], PALEWOOD, 3, 8);
    }
    // the picnic: a checked blanket and the basket
    const [px, pz] = PICNIC;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) blob(b, [px - 0.225 + i * 0.15, 0.006, pz - 0.13 + j * 0.13], [0.092, 0.012, 0.08], () => ((i + j) % 2 ? CREAM : RED), { rows: 2, cols: 4, rot: Math.PI / 4 });
    ball(b, [px - 0.12, 0.085, pz - 0.08], [0.13, 0.085, 0.095], WICKER, 4, 10);
    if (lod < 2) beam(b, [px - 0.23, 0.11, pz - 0.08], [px - 0.01, 0.11, pz - 0.08], 0.03, 0.03, 0.012, () => mulc(WICKER, 0.75), { mid: [px - 0.12, 0.27, pz - 0.08] });
  },
  moving: {
    flame(b) {
      const [x, , z] = FIRE;
      dome(b, [x, 0.04, z], [0, 1, 0], [1, 0, 0], 0.12, 0.12, 0.3, (i) => (i < 2 ? FLAME : CORE), 4, 8);
      dome(b, [x + 0.07, 0.04, z + 0.03], [0, 1, 0], [1, 0, 0], 0.055, 0.055, 0.17, () => FLAME, 3, 6);
    },
    flap(b) { // (the tent is shut at rest: the campers are inside)
      for (const s of [-1, 1]) b.add([[[s * TW * 0.95, 0.01, TZ1], [s * 0.004, TH * 0.95, TZ1]], [[s * 0.004, 0.01, TZ1 + 0.035], [s * 0.004, TH * 0.95, TZ1]]], () => mulc(CANVAS, s < 0 ? 1.06 : 0.96), { out: [0, 0, 1] });
      rod(b, [0, 0.02, TZ1 + 0.04], [0, TH * 0.9, TZ1 + 0.012], 0.022, LINING);
    },
    burp(b) { // (built at the origin: the scene carries it to the bear's mouth)
      for (const [x, y, z, r] of [[0, 0.07, 0, 0.09], [-0.09, 0.05, 0, 0.06], [0.09, 0.06, 0.02, 0.065], [0.02, 0.14, 0, 0.055]] as const) ball(b, [x, y, z], r, col(0xd5e6a8), 3, 7);
    },
    loaf(b) { ball(b, [0.07, 0.065, PICNIC[1] - 0.04], [0.105, 0.055, 0.06], LOAF); },
    cheese(b) { beam(b, [0.14, 0.05, 1.11], [0.24, 0.05, 1.08], 0.09, 0.075, 0.02, () => CHEESE); },
    cake(b) { ball(b, [-0.05, 0.05, 1.13], [0.08, 0.045, 0.08], col(0xf3d9b0)); ball(b, [-0.05, 0.096, 1.13], [0.066, 0.018, 0.066], col(0xe8708a), 3); ball(b, [-0.05, 0.12, 1.13], 0.024, RED, 3, 6); },
  },
  cast: {
    ada: { person: ADA }, ben: { person: BEN },
    bear: { beast: CREATURES.bear, scale: 2 },
    stickA: { thing: (b) => toaster(b) }, stickB: { thing: (b) => toaster(b) },
  },
  play(s, t) {
    s.part('flame').scale(0, 0, 1 + 0.18 * Math.sin(t * 11) * Math.sin(t * 4.3));
    for (let k = 0.3; k < 37; k += 0.6) s.puff(FIRE[0], 0.34, FIRE[2], k, 'smoke');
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
    const stand: Point = [sx * 0.6, PICNIC[1]];
    s.actor('bear').walk(8, 14.6, [s.entry(), [sx * 1.25, PICNIC[1] + 0.05], stand]).look(0, PICNIC[1], 14.6).pose('eat', 15.2, 21.8)
      .pose('sit', 22.2, 25.4).look(sx * 2, 2.4, 22.2).hop(23.9, 1).say('heart', 22.6).walk(25.6, 30.6, [[sx * 1.25, PICNIC[1]], s.entry()]);
    s.part('loaf').hide(17, 37); s.part('cheese').hide(19, 37); s.part('cake').hide(21, 37);
    for (let k = 15.6; k < 21.5; k += 0.8) s.puff(sx * 0.12, 0.14, PICNIC[1], k, 'dust');
    // the burp: a great green-cream cloud rolls out of the mouth, swells and goes
    s.part('burp').hide(0, 23.8).hide(25.8, 37).move(0, 0, sx * 0.02, 0.5, PICNIC[1] + 0.1).move(23.8, 25.6, -sx * 0.5, 0.5, 0.25).scale(23.8, 24.4, 3.2).scale(25, 25.8, 0.2);
    for (let k = 0; k < 4; k++) s.puff(sx * 0.1, 0.55, PICNIC[1] + 0.2, 23.8 + 0.2 * k, 'dust');
    s.sound('growl', 11); s.sound('burp', 23.9);
  },
};
/** A toasting stick with a marshmallow, built from the hand. */
function toaster(b: Builder): void {
  rod(b, [0, 0, 0], [0, 0.07, 0.3], 0.018, WOOD);
  ball(b, [0, 0.074, 0.315], [0.036, 0.034, 0.036], MALLOW, 3, 7);
}

export const wildwoodStories: StoryKit = { props: [campsite, honeyTree, mushroomRing, acornStash, logBridge] };
