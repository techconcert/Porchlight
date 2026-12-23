// Treasure chest (R15 #224): a diver lifts the lid, the octopus inside slams it shut, then offers one gold coin through the gap.
import { beam, blob, circleSec, col, mixc, mulc, smooth, sweep, type Builder, type RGB, type V } from '../geo';
import type { Point, StoryProp } from '../stories';
import { icon, TAU } from '../wildwood/storykit';
import { kelpCast } from './cast';

const WOOD = col(0x9a4a2c), WOOD2 = col(0x7e3a24), GOLD = col(0xf6bc2c), GOLDL = col(0xffe27a), INSIDE = col(0x3a1a18), SKIN = col(0xe8567c), SKIND = col(0xb83660), BELLY = col(0xffb6a8), WHITE = col(0xffffff), DARK = col(0x24141c);
/** Half width, half depth, wall height; the lid hinges on the back top edge. */
const W = 0.36, D = 0.23, H = 0.27;
/** A plank with wavy grain. */
const plank = (b: Builder, a: V, z: V, h: number, t: number, c: RGB, up: V = [0, 1, 0]) => beam(b, a, z, t, h, 0.016, (u, m) => mulc(c, 0.92 + 0.13 * Math.sin(m * 1.9 + u * 7)), { up, round: 0.4 });
const coin = (b: Builder, c: V, r: number, t: number, lod: number) => blob(b, c, [r, t, r], (i) => (i === 1 ? GOLDL : GOLD), { rows: 3, cols: lod ? 6 : 8 });

/** From far off: the shut chest as one arched shell with its two gold straps. */
function chestFar(b: Builder): void {
  const prof: [number, number][] = [[D, -0.01], [D, H], [D * 0.6, H + 0.13], [0, H + 0.18], [-D * 0.6, H + 0.13], [-D, H], [-D, -0.01]];
  const X = [-W - 0.03, -0.27, -0.19, 0.19, 0.27, W + 0.03];
  b.add(prof.map(([z, y]) => X.map((x): V => [x, y, z])), (_i, j) => (j === 1 || j === 3 ? GOLD : WOOD), { inside: [0, 0.2, 0] });
  for (const x of [X[0]!, X[5]!]) b.add([prof.map(([z, y]): V => [x, y, z]), prof.map((): V => [x, 0.17, 0])], () => WOOD2, { out: [x, 0, 0] });
}
function chest(b: Builder, lod: number): void {
  if (lod === 2) return chestFar(b);
  for (const [y, c] of [[0.07, WOOD2], [0.2, WOOD]] as const) {
    for (const z of [-D, D]) plank(b, [-W, y, z], [W, y, z], 0.142, 0.05, c);
    for (const x of [-W, W]) plank(b, [x, y, -D], [x, y, D], 0.142, 0.05, c);
  }
  plank(b, [-W, 0.04, 0], [W, 0.04, 0], 0.03, D * 2, INSIDE);
  // gold straps up the front and ends, a rim round the mouth and the lock plate
  for (const x of [-0.23, 0.23]) beam(b, [x, -0.01, D + 0.026], [x, H + 0.005, D + 0.026], 0.065, 0.022, 0.009, () => GOLD, { up: [0, 0, 1] });
  for (const x of [-W, W]) for (const z of [-D, D]) beam(b, [x, -0.01, z], [x, H + 0.008, z], 0.07, 0.07, 0.025, () => GOLD, { up: [0, 0, 1] });
  if (lod < 2) {
    for (const z of [-D, D]) beam(b, [-W, H, z], [W, H, z], 0.03, 0.06, 0.012, () => GOLD);
    blob(b, [0, 0.19, D + 0.035], [0.062, 0.07, 0.022], () => GOLDL, { rows: 4, cols: 10 });
    blob(b, [0, 0.19, D + 0.056], [0.016, 0.027, 0.008], () => DARK, { rows: 3, cols: 6 });
  }
  // spilt coins and a pearl string on the sand
  for (const [x, z, k] of [[-0.45, 0.2, 1], [-0.5, 0.3, 0.85], [-0.4, 0.34, 0.9], [0.47, 0.22, 0.8], [-0.47, 0.25, 0.7]] as const) coin(b, [x, k === 0.7 ? 0.04 : 0.016, z], 0.052 * k, 0.018, lod);
}
/** A point of the lid's barrel: a from the front edge (0) to the hinge (PI), x across. */
const arch = (a: number, x: number, k = 1): V => [x, H + 0.012 + Math.sin(a) * 0.17 * k, Math.cos(a) * (D + 0.028) * k];
function lid(b: Builder, lod: number): void {
  const A = lod ? 6 : 12, X = [-W - 0.035, -W * 0.72, -W * 0.56, -W * 0.1, W * 0.1, W * 0.56, W * 0.72, W + 0.035];
  b.add(Array.from({ length: A + 1 }, (_, i) => X.map((x) => arch((i / A) * Math.PI, x))), (i, j) => mulc(i % 3 ? WOOD : WOOD2, 0.94 + 0.1 * Math.sin(j * 2.3 + i)), { out: [0, 1, 0] });
  for (const x of [-0.23, 0.23]) sweep(b, Array.from({ length: A + 1 }, (_, i) => arch((i / A) * Math.PI, x, 1.035)), circleSec(0.03, 6), () => GOLD, { up: [1, 0, 0] });
  b.add(Array.from({ length: A + 1 }, (_, i) => [-W, W].map((x) => arch((i / A) * Math.PI, x, 0.9))), (i) => mulc(col(0xc0404a), 0.8 + 0.03 * (i % 2)), { out: [0, -1, 0] });
  for (const s of [-1, 1]) {
    b.add(Array.from({ length: A + 1 }, (_, i) => [arch((i / A) * Math.PI, s * (W + 0.035)), [s * (W + 0.035), H + 0.012, 0] as V]), () => WOOD2, { out: [s, 0, 0] });
    sweep(b, Array.from({ length: A + 1 }, (_, i) => arch((i / A) * Math.PI, s * (W + 0.035))), circleSec(0.028, 6), () => GOLD, { up: [1, 0, 0] });
  }
  for (const a of [0, Math.PI]) beam(b, arch(a, -W - 0.03), arch(a, W + 0.03), 0.045, 0.045, 0.016, () => GOLD);
  // (a speck far behind the hinge, so the part's foot, which it turns about, is the hinge)
  const z = -2 * (D + 0.028) - (D + 0.028);
  b.add([[[0, H + 0.012, z], [1e-4, H + 0.012, z]], [[0, H + 0.0121, z], [1e-4, H + 0.0121, z]]], () => INSIDE, { out: [0, -1, 0] });
}

/** A tentacle: a tapering curl with pale suckers along the side `under`. */
function arm(b: Builder, pts: V[], r: number, lod: number, under: V = [0, 1, 0]): void {
  const path: V[] = [], n = pts.length - 1, N = lod ? 6 : 14;
  for (let k = 0; k <= N; k++) {
    const s = (k / N) * n, i = Math.min(n - 1, Math.floor(s)), t = s - i, p = pts[Math.max(0, i - 1)]!, q = pts[i]!, u = pts[i + 1]!, v = pts[Math.min(n, i + 2)]!;
    path.push([0, 1, 2].map((a) => 0.5 * (2 * q[a]! + (u[a]! - p[a]!) * t + (2 * p[a]! - 5 * q[a]! + 4 * u[a]! - v[a]!) * t * t + (3 * q[a]! - p[a]! - 3 * u[a]! + v[a]!) * t * t * t)) as V);
  }
  sweep(b, path, circleSec(r, lod ? 6 : 10), (t) => mixc(SKIN, SKIND, smooth(0, 1, t) * 0.5), { up: [1, 0, 0], round: 0.9, scale: (t) => 1 - 0.75 * t });
  if (!lod) for (let k = 2; k < N; k += 2) { const p = path[k]!, rr = r * (1 - 0.75 * (k / N)); blob(b, [p[0] + under[0] * rr * 0.85, p[1] + under[1] * rr * 0.85, p[2] + under[2] * rr * 0.85], [rr * 0.45, rr * 0.45, rr * 0.45], () => BELLY, { rows: 3, cols: 6 }); }
}
/** The octopus: a big soft mantle, two bulging eyes, arms flopped over the rim. */
function octopus(b: Builder, lod: number): void {
  // mantle: one lofted bulb, narrow at the neck, full and tipped back at the crown
  const rows: [number, number, number][] = [[0.14, 0.13, 0.04], [0.24, 0.12, 0.04], [0.31, 0.15, 0.03], [0.4, 0.19, -0.01], [0.49, 0.185, -0.045], [0.56, 0.135, -0.07], [0.6, 0.06, -0.085], [0.61, 0, -0.09]];
  const C = lod ? 10 : 22;
  b.add(rows.map(([y, r, z]) => Array.from({ length: C }, (_, j): V => { const a = (j / C) * TAU; return [Math.sin(a) * r, y, z + Math.cos(a) * r * 0.85]; })), (i, j) => mixc(mulc(SKIN, i > 2 && (i * 7 + j * 3) % 11 === 0 ? 0.82 : 1), BELLY, i < 2 ? 0.25 : 0), { wrapJ: true, inside: [0, 0.38, -0.02] });
  for (const s of [-1, 1]) {
    blob(b, [s * 0.078, 0.39, 0.13], [0.062, 0.07, 0.05], () => WHITE, { rows: 7, cols: 12 });
    blob(b, [s * 0.07, 0.385, 0.176], [0.03, 0.037, 0.016], () => DARK, { rows: 5, cols: 10 });
    blob(b, [s * 0.06, 0.402, 0.192], [0.01, 0.01, 0.005], () => WHITE, { rows: 3, cols: 6 });
    sweep(b, [[s * 0.135, 0.445, 0.135], [s * 0.08, 0.475, 0.16], [s * 0.022, 0.455, 0.158]], circleSec(0.017, 6), () => SKIND, { up: [0, 0, 1], round: 0.8 });
    // arms over the front rim and the ends, curling at the tips
    arm(b, [[s * 0.06, 0.22, 0.08], [s * 0.17, 0.335, 0.21], [s * 0.21, 0.2, 0.3], [s * 0.26, 0.09, 0.31], [s * 0.33, 0.1, 0.32], [s * 0.33, 0.16, 0.315]], 0.048, lod, [0, 0.3, 1]);
    arm(b, [[s * 0.1, 0.22, 0], [s * 0.27, 0.33, 0.04], [s * 0.41, 0.3, 0.06], [s * 0.47, 0.17, 0.08], [s * 0.53, 0.18, 0.1], [s * 0.52, 0.25, 0.11]], 0.046, lod, [s, 0.3, 0.3]);
  }
  sweep(b, [[-0.03, 0.305, 0.15], [0, 0.292, 0.164], [0.03, 0.305, 0.15]], circleSec(0.008, 5), () => DARK, { up: [0, 0, 1], round: 0.8 });
}
/** Just the eyes on stalks of skin, peeking through the gap. */
function peek(b: Builder, lod: number): void {
  blob(b, [0, 0.22, 0.09], [0.14, 0.09, 0.11], () => SKIN, { rows: lod ? 4 : 8, cols: lod ? 8 : 16 });
  for (const s of [-1, 1]) {
    blob(b, [s * 0.062, 0.3, 0.17], [0.043, 0.04, 0.036], () => WHITE, { rows: 6, cols: 10 });
    blob(b, [s * 0.056, 0.298, 0.203], [0.021, 0.023, 0.01], () => DARK, { rows: 4, cols: 8 });
    sweep(b, [[s * 0.11, 0.33, 0.175], [s * 0.062, 0.345, 0.2], [s * 0.015, 0.33, 0.19]], circleSec(0.014, 6), () => SKIND, { up: [0, 0, 1], round: 0.8 });
  }
}
const TIP: V = [0, 0.43, 0.56];
const bigCoin = (b: Builder, at: V) => {
  // drawn K times the size it was first modelled at, so that the offer reads from the play view
  const K = 1.28, c: V = [at[0] / K, at[1] / K, at[2] / K], prev = b.xf;
  b.xf = (p) => prev([p[0] * K, p[1] * K, p[2] * K]);
  blob(b, c, [0.135, 0.135, 0.03], () => GOLD, { rows: 6, cols: 18 });
  for (const d of [-1, 1]) {
    blob(b, [c[0], c[1], c[2] + d * 0.026], [0.088, 0.088, 0.01], () => GOLDL, { rows: 4, cols: 16 });
    blob(b, [c[0], c[1], c[2] + d * 0.034], [0.034, 0.05, 0.008], () => GOLD, { rows: 4, cols: 8 });
    blob(b, [c[0] - 0.06, c[1] + 0.06, c[2] + d * 0.036], [0.018, 0.018, 0.008], () => WHITE, { rows: 3, cols: 6 });
  }
  b.xf = prev;
};

export const treasureChest: StoryProp = {
  id: 'chest', label: 'Treasure chest', cells: 1, where: 'land', rest: [70, 150], length: 30,
  icon: icon('M3 11c0-8 18-8 18 0v9H3zM3 11h18M12 11v4'),
  build(b, { lod }) { chest(b, lod); },
  moving: {
    lid: (b, { lod }) => lid(b, lod),
    octo: (b, { lod }) => octopus(b, lod),
    peek: (b, { lod }) => peek(b, lod),
    arm(b, { lod }) {
      arm(b, [[0, 0.2, 0.02], [0.02, 0.33, 0.2], [0.01, 0.31, 0.36], [0, 0.29, 0.49], [0, 0.34, 0.565], [0, 0.4, 0.545]], 0.052, lod, [0, 1, 0]);
      bigCoin(b, TIP);
    },
    bare(b, { lod }) { arm(b, [[0, 0.2, 0.02], [0.02, 0.33, 0.2], [0.01, 0.31, 0.36], [0, 0.29, 0.49], [0, 0.34, 0.565], [0, 0.4, 0.545]], 0.052, lod, [0, 1, 0]); },
  },
  cast: { diver: { person: kelpCast[0]! }, coin: { thing: (b) => bigCoin(b, [0, 0.11, 0]) } },
  play(s, t) {
    const sx = Math.sign(s.entry()[0]) || 1, stand: Point = [sx * 0.5, 0.56], back: Point = [sx * 0.66, 0.72];
    const d = s.actor('diver').walk(0.2, 3.4, [s.entry(), s.entry(1.3), stand]).look(0, 0, 3.4).pose('reach', 3.8, 6.2);
    // the slam, the jump back, waiting, then taking the coin
    d.say('alarm', 6.7).hop(6.7, 1).walk(9.4, 10, [stand, back]).look(0, 0, 9.4).say('question', 11).walk(16.4, 17.2, [back, stand]).look(0, 0.4, 17.2).pose('reach', 17.3, 18.5)
      .say('heart', 18.8).hold('coin', 18.3, 30).look(0, 3, 19).pose('cheer', 19.4, 22.6).hop(19.6, 3).walk(25.2, 29.6, [stand, s.entry(1.3), s.entry()]);
    s.actor('coin').hide(0, 18.3);
    const k = (a: number, b: number) => smooth(a, b, t);
    // the lid: a rattle, creeping up, SLAM, a careful crack, shut again
    const rattle = t > 2.8 && t < 4 ? Math.max(0, Math.sin(t * 28)) * 0.07 : 0;
    const open = rattle + 1.85 * k(4.2, 6.2) - 1.85 * k(9.2, 9.45) + 0.58 * k(11.4, 12.6) - 0.58 * k(20.2, 20.8) + (t > 23 && t < 24 ? 0.35 * Math.sin((t - 23) * Math.PI) : 0);
    s.part('lid').turn(0, 0, -open);
    s.part('octo').hide(0, 5.2).hide(9.4, 30).move(0, 0, 0, -0.25 * (1 - k(5.4, 6.4)) + 0.018 * Math.sin(t * 5) * k(6.4, 7) - 0.2 * k(9.1, 9.4), 0);
    s.part('peek').hide(0, 11.4).hide(20.8, 23.1).hide(24, 30);
    const out = k(13.4, 14.8), gone = k(18.9, 20);
    const wave = 0.012 * Math.sin(t * 4);
    s.part('arm').hide(0, 13.4).hide(18.3, 30).move(0, 0, 0, wave, -0.42 * (1 - out));
    s.part('bare').hide(0, 18.3).hide(20.1, 30).move(0, 0, 0, 0, -0.42 * gone);
    for (const t0 of [3, 3.6, 4.6]) s.puff(sx * 0.1, H + 0.1, D, t0, 'splash');
    for (const x of [-0.3, 0, 0.3]) s.puff(x, H, D + 0.05, 9.45, 'dust');
    s.puff(0, 0.55, TIP[2], 15, 'spark'); s.puff(0, 0.55, TIP[2], 16.3, 'spark');
    s.puff(0, 0.6, 0, 6.4, 'splash');
    s.sound('pop', 5.4); s.sound('thud', 9.45); s.sound('squeak', 14); s.sound('cheer', 19.5);
  },
};
