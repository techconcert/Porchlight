// Palm Oasis's story props (R15 #227), in the order of the island codes: goat tree, camel race post, rug line, storyteller's fire, buried pot.
import { BEASTS, CREATURES } from '../creatures';
import { circleSec, col, mulc, sweep, type Builder, type V } from '../geo';
import type { Point, StoryKit, StoryProp } from '../stories';
import { crown, tones } from '../foliage';
import { ball, rod, icon } from '../wildwood/storykit';
import { oasisCast } from './cast';
import { rugLine, storyFire } from './storyhome';
import { buriedPot } from './storypot';
import { shrub } from './storyshrub';

const guide = oasisCast[2]!, trader = oasisCast[5]!, child = oasisCast[1]!;
const BARK = col(0x80603f), NUT = col(0xf2b822), WOOD = col(0x7a5234), ROPE = col(0xe8d8b0), RED = col(0xd23c2a), STONE = col(0xc2a57c);

// ---- goat tree
/** Where the goats stand: the ends of the argan's limbs, low to high. */
const PERCH: V[] = [[-0.56, 0.3, 0.14], [0.56, 0.4, 0.12], [-0.36, 0.64, 0.04], [0.38, 0.76, -0.02], [-0.02, 0.96, -0.08]];
const ARGAN = tones(0x2e4228, 0x52702f, 0x8aa246);
function argan(b: Builder, lod: number): void {
  const bark = (t: number, m: number) => mulc(BARK, (m % 3 ? 1.05 : 0.72) * (1 + 0.1 * Math.sin(t * 19 + m)));
  // a gnarled limb: each span gets a knee pushed off its line, and the girth swells at the knots while it tapers
  const limb = (path: V[], r: number, end: number, seed: number) => {
    const P: V[] = lod === 2 ? path : path.flatMap((p, i): V[] => { const q = path[i + 1]; return q ? [p, [(p[0] + q[0]) / 2 + 0.035 * Math.sin(seed + i * 2.6), (p[1] + q[1]) / 2 + 0.025 * Math.cos(seed * 2 + i), (p[2] + q[2]) / 2 + 0.03 * Math.cos(seed + i * 3.1)]] : [p]; });
    sweep(b, P, circleSec(r, [6, 5, 3][lod]!), bark, { up: [0, 0, 1], round: 0.5, scale: (t) => (1 - (1 - end) * t) * (1 + 0.2 * Math.sin(t * 17 + seed)) });
  };
  // a twisted double trunk
  limb([[0.07, -0.02, -0.14], [-0.07, 0.25, -0.13], [0.06, 0.55, -0.19], [-0.02, 0.96, -0.2]], 0.13, 0.35, 1);
  limb([[-0.14, -0.02, -0.07], [0.06, 0.22, -0.1], [-0.06, 0.45, -0.16]], 0.08, 0.6, 4);
  PERCH.forEach(([x, y, z], k) => {
    const root: V = [0, Math.max(0.15, y - 0.26), -0.16], tip: V = [x * 1.2, y + 0.08, z - 0.22];
    limb([root, [x * 0.5, y - 0.14, (z - 0.16) / 2], [x, y - 0.05, z]], 0.075, 0.6, k * 1.7);
    if (lod < 2) limb([[x, y - 0.05, z], tip], 0.038, 0.4, k); // on into the leaves, thinning
    ball(b, [x, y - 0.033, z], [0.09, 0.028, 0.06], mulc(BARK, 1.15), 2, [7, 6, 4][lod]!); // the worn knot a goat stands on
  });
  // soft leafy clumps behind the perches, so each goat stands clear against them
  const clumps: [V, number][] = [[[-0.02, 1.12, -0.34], 0.3], [[-0.6, 0.52, -0.14], 0.2], [[0.62, 0.62, -0.14], 0.2], [[-0.44, 0.88, -0.24], 0.19], [[0.45, 0.98, -0.26], 0.2]];
  clumps.slice(0, lod === 2 ? 3 : 5).forEach(([c, r], k) => {
    crown(b, c, [r, r * 0.68, r * 0.8], { seed: 3 + k * 5, lod: Math.max(1, lod), tones: ARGAN, lobes: 8, bump: 0.42, tufts: lod === 2 ? 0 : 40 });
    if (lod === 0) for (let i = 0; i < 2; i++) ball(b, [c[0] + (i ? 0.09 : -0.07), c[1] - 0.02 + 0.06 * i, c[2] + r * 0.8], 0.026, NUT, 2, 5);
  });
  if (lod === 0) for (let i = 0; i < 5; i++) ball(b, [Math.cos(i * 2.4) * (0.25 + 0.05 * i), 0.012, Math.sin(i * 2.4) * 0.3], [0.025, 0.018, 0.025], NUT, 2, 5);
}
const goatTree: StoryProp = {
  id: 'goattree', label: 'Goat tree', cells: 1, where: 'land', rest: [70, 160], length: 36, hours: [[7, 18]],
  icon: icon('M12 21v-7M12 14 6 10M12 14l6-5M3 9c0-4 6-4 6 0zM15 8c0-4 6-4 6 0zM8 5c0-4 8-4 8 0z'),
  build(b, { lod }) { argan(b, lod); },
  cast: {
    g0: { beast: CREATURES.goat, scale: 1.4 }, g1: { beast: CREATURES['goat-black'], scale: 1.35 }, g2: { beast: CREATURES['goat-brown'], scale: 1.35 },
    g3: { beast: CREATURES.goat, scale: 1.2 }, g4: { beast: CREATURES['goat-black'], scale: 1.1 }, herder: { person: guide },
  },
  play(s) {
    const sx = Math.sign(s.entry()[0]) || 1;
    // one after another: trot to the foot, spring up limb by limb, turn to face out
    const order = [4, 3, 2, 1, 0]; // the first goat takes the top
    order.forEach((p, k) => {
      const name = `g${k}`, [x, y, z] = PERCH[p]!, side = Math.sign(x) || sx, t0 = 0.4 + k * 1.8, foot: Point = [side * 0.55, 0.45];
      const low = PERCH[side < 0 ? 0 : 1]!, via = y > low[1] + 0.1;
      const a = s.actor(name).walk(t0, t0 + 2.2, [s.entry(), [side * 0.95, 0.6], foot]).hop(t0 + 2.3, 1);
      let t = t0 + 2.3;
      if (via) { a.walk(t, t + 0.6, [[low[0], low[2]]]).lift(t, t + 0.6, low[1]); t += 0.75; }
      a.walk(t, t + 0.7, [[x, z]]).lift(t, t + 0.7, y).look(x * 2.2 - sx * 0.2, 2, t + 0.8).say(k % 2 ? 'music' : 'happy', t + 1);
      // down again when it suits them, last up first
      const d = 27 + (4 - k) * 0.7;
      a.walk(d, d + 0.8, [[side * 0.62, 0.45]]).lift(d, d + 0.8, 0).walk(d + 1, d + 4.5, [[side * 0.9, 0.75], s.entry()]);
      s.sound('bleat', t0 + 2.4);
    });
    // the herder: runs in, pleads, waves, pleads again, sits down with his back half turned and gives up
    const stand: Point = [sx * 0.2, 0.82], h = s.actor('herder');
    h.walk(10.5, 13.5, [s.entry(), [sx * 0.9, 0.95], stand]).look(0, -0.1, 13.5).say('alarm', 13).pose('reach', 14, 16.2).say('question', 14.6).pose('cheer', 16.4, 18.6).hop(16.6, 2).say('angry', 17)
      .pose('point', 18.8, 20).pose('reach', 20.2, 22).look(stand[0], 3, 22.4).pose('sit', 23, 31.5).say('sleep', 25).say('sleep', 28)
      .walk(31.8, 35.4, [[sx * 0.9, 0.95], s.entry()]);
    for (const [k, t] of [[0, 15], [2, 17.5], [1, 19.5], [4, 23.8]] as const) { s.actor(`g${k}`).say('music', t).hop(t + 0.1, 1); s.sound('bleat', t); }
  },
};

// ---- camel race post
const LANE_A = 0.34, LANE_B = 0.86, FINISH = 0.92, BUSH: Point = [0.12, LANE_A];
function post(b: Builder, lod: number): void {
  const rows = [4, 3, 2][lod]!, cols = [10, 7, 5][lod]!;
  // the finish: a tall striped pole with its stones, a second short post for the start, a rope of pennants between two poles behind the track
  for (const [x, h] of [[FINISH, 1.25], [-1.12, 0.62]] as const) {
    sweep(b, Array.from({ length: 9 }, (_, i): V => [x + 0.008 * Math.sin(i * 1.7), -0.02 + (h * i) / 8, -0.04]), circleSec(0.04, [9, 7, 4][lod]!), (t, m) => (Math.floor(t * 6) % 2 ? mulc(ROPE, 1) : mulc(WOOD, m % 3 ? 1 : 0.75)), { up: [1, 0, 0], round: 0.5 });
    for (let k = 0; k < (lod === 2 ? 2 : 5); k++) ball(b, [x + Math.cos(k * 1.26) * 0.085, 0.03, -0.04 + Math.sin(k * 1.26) * 0.085], [0.06, 0.045, 0.055], mulc(STONE, 0.85 + 0.09 * (k % 3)), rows, cols);
    ball(b, [x, h, -0.04], 0.05, col(0xe8b84a), rows, cols);
  }
  const sag = (u: number): V => [-1.12 + u * (FINISH + 1.12), 0.6 + 0.0 * u - 0.12 * Math.sin(Math.PI * u), -0.04];
  sweep(b, Array.from({ length: lod ? 7 : 15 }, (_, i): V => sag(i / (lod ? 6 : 14))), circleSec(0.009, 4), () => ROPE, { up: [0, 1, 0] });
  if (lod < 2) for (let k = 1; k < 11; k++) { const p = sag(k / 11), c = [RED, col(0x2e8a82), col(0xe2a232)][k % 3]!; b.add([[[p[0] - 0.055, p[1], p[2]], [p[0], p[1], p[2] + 0.008], [p[0] + 0.055, p[1], p[2]]], [[p[0] - 0.004, p[1] - 0.13, p[2] + 0.02], [p[0], p[1] - 0.135, p[2] + 0.025], [p[0] + 0.004, p[1] - 0.13, p[2] + 0.02]]], () => c, { out: [0, 0, 1] }); }
}
const flag = (b: Builder): void => { // a big red pennant with folds
  const W = 8;
  b.add(Array.from({ length: 4 }, (_, i) => Array.from({ length: W + 1 }, (_, j): V => { const u = j / W; return [FINISH - u * 0.46, 1.22 - (i / 3) * 0.26 * (1 - u) - 0.13 * u, -0.04 + 0.04 * Math.sin(u * 9) * u]; })), (_i, j) => mulc(RED, j % 3 === 2 ? 0.82 : 1.08), { out: [0, 0, 1] });
};
const bush = (b: Builder, { lod }: { lod: 0 | 1 }): void => shrub(b, BUSH[0] + 0.13, BUSH[1], 1.25, 5, lod);
/** Camels are drawn this big; what sits on them is placed in the camel's own frame and scaled to match. */
const CAMEL = 1.7;
const SADDLE = (hex: number) => (b: Builder): void => { // a saddle cloth with a fringe, in the rider's colour
  const x = b.xf; b.xf = (p) => x([p[0] * 0.95, p[1] * 0.95, p[2] * 0.95]);
  ball(b, [0, 0.04, 0], [0.125, 0.07, 0.14], col(hex), 6, 14);
  for (const sx of [-1, 1]) for (let k = -2; k <= 2; k++) rod(b, [sx * 0.11, 0.025, k * 0.048], [sx * 0.126, -0.065, k * 0.05], 0.014, ROPE);
  rod(b, [0, 0.09, 0.115], [0, 0.17, 0.13], 0.026, WOOD);
  b.xf = x;
};
/** The same neighbour, child-sized, so the camel under them looks like a camel. */
const jockey = (c: typeof trader): typeof trader => ({ ...c, kind: 'kid', tall: -0.02 });
const camelRace: StoryProp = {
  id: 'camelrace', label: 'Camel race', cells: 2, where: 'land', rest: [80, 170], length: 33, hours: [[7, 19]],
  icon: icon('M5 21V3l11 4-11 4M14 21h6M17 21v-4'),
  build(b, { lod }) { post(b, lod); },
  moving: { flag, bush },
  idle: (s, t) => { s.part('flag').turn(0, 0, 0, 0.14 * Math.sin(t * 2.3), 0); },
  cast: {
    fast: { beast: () => BEASTS.camel({ coat: col(0xe0bc86) }), scale: CAMEL }, slow: { beast: () => BEASTS.camel({ coat: col(0x8a5a36) }), scale: CAMEL },
    saddleA: { thing: SADDLE(0xd23c2a) }, saddleB: { thing: SADDLE(0x2e8a82) },
    riderA: { person: jockey(trader) }, riderB: { person: jockey(guide) }, starter: { person: child },
  },
  play(s) {
    const START = -0.85;
    const A = s.actor('fast').walk(0.3, 2.6, [s.entry(), [START - 0.35, 0.3], [START, LANE_A]]).look(2, LANE_A, 2.6);
    const B = s.actor('slow').walk(0.8, 3.4, [s.entry(2.4, 0.3), [START - 0.3, LANE_B], [START, LANE_B]]).look(2, LANE_B, 3.4);
    // saddles and riders go with their camels
    for (const [c, sd, r, z] of [['fast', 'saddleA', 'riderA', LANE_A], ['slow', 'saddleB', 'riderB', LANE_B]] as const) {
      s.actor(sd).at(START, z).ride(c, 0, 33, [0, 0.305, -0.085]);
      s.actor(r).ride(c, 0, 33, [0, 0.318, -0.095]).pose('sit', 0, 33);
    }
    // the starter drops their arms and they are off
    const st = s.actor('starter').at(START + 0.12, -0.3, 0).look(START, LANE_B, 0).pose('cheer', 3.6, 5).say('alarm', 5).hop(5, 1);
    s.sound('pop', 5);
    // the favourite flies out in front, smells the bush and stops dead
    A.hop(4.9, 1).walk(5, 7.2, [[BUSH[0] - 0.28, LANE_A]]).say('question', 7.4).look(BUSH[0] + 0.13, BUSH[1], 7.6).pose('eat', 8, 22).say('heart', 9);
    s.sound('honk', 7.4);
    const rA = s.actor('riderA').say('happy', 6).say('alarm', 8.2).pose('cheer', 10, 12).say('angry', 10.5).pose('point', 12.4, 14).pose('reach', 14.4, 16.4).say('angry', 15.5);
    // the slow one plods up, looks across on its way past, and takes it
    B.walk(6.5, 18, [[FINISH + 0.12, LANE_B]]).look(FINISH + 0.3, 3, 18.4);
    s.actor('riderB').say('music', 9).say('happy', 14).pose('cheer', 18.2, 23).say('heart', 19);
    rA.say('alarm', 18.2).pose('cheer', 18.3, 19).say('sleep', 21);
    st.look(FINISH, LANE_B, 17).hop(18.3, 3).pose('cheer', 18.3, 21.5);
    s.sound('cheer', 18.2);
    for (let t = 8.6; t < 17; t += 0.9) s.puff(BUSH[0] + 0.1, 0.2, BUSH[1], t, 'dust');
    for (let t = 5; t < 7.2; t += 0.22) s.puff(START + ((t - 5) / 2.2) * (BUSH[0] - 0.4 - START), 0.04, LANE_A, t, 'dust');
    s.part('bush').scale(9, 17, 0.55).scale(30, 32, 1);
    // off home: the winner steps high, the favourite comes with a last mouthful
    A.walk(23.5, 29.5, [[FINISH, 0.1], [1.35, 0.3], s.entry(2.4, -0.3)]);
    B.walk(23, 29, [[1.3, 0.9], s.entry()]);
    st.walk(25, 30, [[START, 0.2], s.entry()]);
  },
};

export const stories: StoryKit = { props: [goatTree, camelRace, rugLine, storyFire, buriedPot] };
