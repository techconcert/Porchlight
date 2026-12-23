// Palm Oasis's buried pot (R15 #227): a fennec fox digs up a painted jar, people come to look, and the fox takes it for a bed.
import { CREATURES } from '../creatures';
import { circleSec, col, mulc, sweep, type Builder, type RGB, type V } from '../geo';
import type { Point, StoryProp } from '../stories';
import { ball, icon } from '../wildwood/storykit';
import { oasisCast } from './cast';
import { shrub } from './storyshrub';

const child = oasisCast[1]!, potter = oasisCast[3]!, trader = oasisCast[5]!;
const CLAY = col(0xc4552e), CLAYD = col(0x8e3a22), CREAM = col(0xf7ecd2), TEAL = col(0x1f8a80), SAND = col(0xe6c58c), STONE = col(0xc2a57c), FUR = col(0xeab46c), PALE = col(0xfff4e0), EAR = col(0xf0a090), DARK = col(0x2a1a14);
/** How far the jar sits in the sand at rest, and how tall it stands. */
const SUNK = 0.24, TALL = 0.34, DOWN = 0.6;

/** A turned clay jar: round belly, painted bands, a thick rim and a dark inside. */
function jar(b: Builder, lod: number): void {
  const C = [26, 16, 7][lod]!, y0 = -SUNK;
  const lathe = (prof: [number, number][], colour: (i: number, j: number) => RGB, inward = false): void => {
    b.add(prof.map(([r, y]) => Array.from({ length: C }, (_, j): V => { const a = (j / C) * Math.PI * 2; return [Math.cos(a) * r, y0 + y, Math.sin(a) * r]; })), colour, { wrapJ: true, ...(inward ? { inside: [0, y0 + 0.9, 0] as V } : { inside: [0, y0 + 0.16, 0] as V }) });
  };
  const belly: [number, number][] = [[0.07, 0], [0.13, 0.035], [0.178, 0.1], [0.19, 0.155], [0.185, 0.19], [0.172, 0.225], [0.152, 0.26], [0.128, 0.292], [0.13, 0.31], [0.15, TALL]];
  if (lod === 2) lathe([belly[0]!, belly[2]!, belly[3]!, belly[5]!, belly[7]!, belly[9]!], (i) => [CLAY, CLAY, TEAL, CREAM, CLAYD][i]!);
  else lathe(belly, (i, j) => {
    if (i === 3 || i === 4) return (Math.floor((j / C) * 14) + i) % 2 ? CREAM : TEAL; // the chequered band on the belly
    if (i === 6) return CREAM;
    return mulc(i > 7 ? CLAYD : CLAY, 0.95 + 0.08 * Math.sin(j * 7 + i * 3));
  });
  if (lod < 2) sweep(b, Array.from({ length: C + 1 }, (_, j): V => { const a = (j / C) * Math.PI * 2; return [Math.cos(a) * 0.14, y0 + TALL, Math.sin(a) * 0.14]; }), circleSec(0.02, lod ? 4 : 7), () => mulc(CLAY, 1.1), { up: [0, 1, 0] });
  if (lod < 2) lathe([[0.125, TALL], [0.12, 0.27], [0.11, 0.24]], () => mulc(CLAYD, 0.45), true);
  b.add([Array.from({ length: C }, (): V => [0, y0 + (lod === 2 ? TALL - 0.005 : 0.235), 0]), Array.from({ length: C }, (_, j): V => { const a = (j / C) * Math.PI * 2; return [Math.cos(a) * (lod === 2 ? 0.15 : 0.112), y0 + (lod === 2 ? TALL : 0.24), Math.sin(a) * (lod === 2 ? 0.15 : 0.112)]; })], () => mulc(CLAYD, 0.3), { wrapJ: true, out: [0, 1, 0] });
}
/** A low ring of drifted sand with ripples round a centre. */
function drift(b: Builder, x: number, z: number, r0: number, r1: number, h: number, lod: number, seed: number): void {
  const C = [22, 12, 7][lod]!, R = lod ? 3 : 5;
  b.add(Array.from({ length: R + 1 }, (_, i) => Array.from({ length: C }, (_, j): V => {
    const t = i / R, a = (j / C) * Math.PI * 2, r = (r0 + (r1 - r0) * t) * (1 + 0.14 * Math.sin(a * 3 + seed) + 0.07 * Math.sin(a * 7));
    return [x + Math.cos(a) * r, h * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.15)) * (1 + 0.3 * Math.sin(a * 5 + seed)) * (t < 1 ? 1 : 0) - 0.004, z + Math.sin(a) * r];
  })), (i, j) => mulc(SAND, (i + j) % 2 ? 0.94 : 1.02), { wrapJ: true, out: [0, 1, 0] });
}
/** The fennec asleep in the jar's mouth: a round back, the brush round in front, chin on the brush and the two great ears up. */
function curl(b: Builder, lod: number): void {
  const n = lod ? 8 : 16, y = TALL - SUNK + SUNK - 0.04 - DOWN, at = (a: number, r: number, h: number): V => [Math.cos(a) * r, y + h, Math.sin(a) * r];
  sweep(b, Array.from({ length: n + 1 }, (_, i): V => at(2.6 + (i / n) * 3.8, 0.052, 0.026)), circleSec(0.062, lod ? 7 : 12), (t) => mulc(FUR, 0.95 + 0.08 * Math.sin(t * 9)), { up: [0, 1, 0], round: 1, scale: (t) => 0.75 + 0.3 * Math.sin(Math.PI * t) });
  sweep(b, Array.from({ length: n + 1 }, (_, i): V => { const t = i / n; return at(0.25 + t * 2.4, 0.088 - 0.012 * t, 0.038); }), circleSec(0.042, lod ? 6 : 10), (t) => (t > 0.72 ? PALE : FUR), { up: [0, 1, 0], round: 1, scale: (t) => 0.55 + 0.65 * Math.sin(Math.PI * (0.1 + 0.8 * t)) });
  const h: V = [-0.022, y + 0.088, 0.045];
  ball(b, h, [0.062, 0.052, 0.055], FUR, lod ? 5 : 9, lod ? 8 : 14);
  ball(b, [h[0] + 0.012, h[1] - 0.02, h[2] + 0.05], [0.028, 0.022, 0.034], PALE, lod ? 4 : 6, 10);
  ball(b, [h[0] + 0.015, h[1] - 0.012, h[2] + 0.083], 0.011, DARK, 4, 8);
  for (const s of [-1, 1]) {
    // shut eyes: little smiling arcs
    sweep(b, [[h[0] + s * 0.04, h[1] + 0.01, h[2] + 0.042], [h[0] + s * 0.027, h[1] - 0.001, h[2] + 0.055], [h[0] + s * 0.012, h[1] + 0.01, h[2] + 0.055]], circleSec(0.0045, 4), () => DARK, { up: [0, 0, 1] });
    const root: V = [h[0] + s * 0.034, h[1] + 0.025, h[2] - 0.008], tip: V = [h[0] + s * 0.102, h[1] + 0.135, h[2] - 0.035];
    for (const [w, c, dz] of [[0.036, FUR, 0], [0.022, EAR, 0.009]] as const) sweep(b, Array.from({ length: 6 }, (_, i): V => { const t = i / 5; return [root[0] + (tip[0] - root[0]) * t, root[1] + (tip[1] - root[1]) * t, root[2] + (tip[2] - root[2]) * t + dz]; }), circleSec(1, lod ? 6 : 10).map(([u, v]): [number, number] => [u * w, v * 0.01]), () => c, { up: [0, 0, 1], round: 0.7, scale: (t) => Math.max(0.1, Math.sin(Math.PI * (0.28 + 0.7 * t))) });
  }
}

export const buriedPot: StoryProp = {
  id: 'buriedpot', label: 'Buried pot', cells: 1, where: 'land', rest: [70, 160], length: 36, hours: [[7, 19]],
  icon: icon('M8 4h8M9 4v3c-4 2-5 6-3 10l2 4h8l2-4c2-4 1-8-3-10V4M6.5 12h11'),
  build(b, { lod }) {
    drift(b, 0, 0, 0.15, 0.36, 0.045, lod, 1);
    shrub(b, -0.5, -0.28, 0.85, 3, lod);
    if (lod === 2) return;
    // shards of an older jar, and pebbles
    for (const [x, z, k] of [[0.42, 0.16, 0], [0.5, 0.02, 1], [0.34, -0.3, 2]] as const) {
      sweep(b, [[x - 0.05, 0.012, z], [x, 0.05, z + 0.012], [x + 0.05, 0.02, z - 0.01]], circleSec(1, 6).map(([u, v]): [number, number] => [u * 0.035, v * 0.008]), (t) => (k === 1 && t > 0.3 && t < 0.7 ? TEAL : CLAY), { up: [0, 0, 1], round: 0.6 });
      ball(b, [x - 0.08, 0.012, z + 0.06], [0.028, 0.02, 0.025], mulc(STONE, 0.9 + 0.1 * k), 3, 6);
    }
  },
  moving: {
    jar: (b, { lod }) => jar(b, lod),
    spoil(b, { lod }) { const x = b.xf; b.xf = (p) => x([p[0], p[1] - 0.2, p[2]]); drift(b, -0.3, 0.17, 0, 0.16, 0.09, lod, 4); b.xf = x; },
    curl: (b, { lod }) => curl(b, lod),
  },
  cast: { fox: { beast: CREATURES.fennec, scale: 1.3 }, kid: { person: child }, potter: { person: potter }, trader: { person: trader } },
  play(s) {
    const sx = Math.sign(s.entry()[0]) || 1, dig: Point = [-0.1, 0.27];
    // the fox trots in, sniffs, and sets about it
    const f = s.actor('fox').walk(0.3, 3, [s.entry(), [sx * 0.6, 0.6], dig]).look(0, 0, 3).say('question', 3.2).pose('eat', 4, 10);
    for (let k = 0; k < 6; k++) f.walk(4 + k, 4.5 + k, [[dig[0] + (k % 2 ? -0.05 : 0.07), dig[1]]]).look(0, 0, 4.5 + k);
    for (let t = 4; t < 10; t += 0.3) s.puff(-0.2 - 0.05 * Math.sin(t * 9), 0.05, 0.18, t, 'dust');
    s.part('spoil').move(4, 10, 0, 0.19, 0).move(32, 35.5, 0, -0.19, 0);
    // up comes the jar, a jerk at a time
    const jar = s.part('jar');
    for (const [t, h] of [[5, 0.05], [6.8, 0.07], [8.6, 0.12]] as const) { jar.move(t, t + 0.7, 0, h, 0); s.sound('thud', t); }
    f.walk(10.2, 11, [[sx * 0.05, 0.42]]).look(0, 0, 11).say('happy', 11).hop(11.2, 2);
    // the neighbours gather behind and beside it
    const seats: [string, Point, Point][] = [['kid', [-0.42, 0.2], [-0.33, 0.14]], ['potter', [-0.26, -0.36], [-0.2, -0.27]], ['trader', [0.42, -0.16], [0.33, -0.11]]];
    seats.forEach(([n, p, near], k) => {
      const a = s.actor(n).walk(10 + k * 0.8, 13.5 + k * 0.8, [s.entry(2.4, (k - 1) * 0.35), [p[0] * 1.6, p[1] * 1.4 + 0.1], p]).look(0, 0, 13.5 + k * 0.8);
      a.say('question', 14.6 + k * 0.4).pose('point', 15.4, 17).say('alarm', 17.6).say('heart', 21 + k * 0.7).pose('crouch', 23.5, 27.5);
      if (n === 'kid') a.walk(22, 23.2, [near]).look(0, 0, 23.2).say('heart', 25.5);
      a.walk(28.2 + k * 0.4, 32.4 + k * 0.4, [[p[0] * 1.6, p[1] * 1.4 + 0.2], s.entry()]);
    });
    // and the fox hops in, turns about and goes to sleep
    f.look(0, 0, 16).walk(17, 17.8, [[0, 0.02]]).lift(17, 17.45, 0.46).lift(17.45, 17.8, 0.2).hide(17.8, 31);
    s.sound('pop', 17.8);
    s.part('curl').move(17.8, 17.8, 0, DOWN, 0).scale(17.8, 18.3, 1.12).scale(18.3, 18.8, 1 / 1.12).move(31, 31, 0, -DOWN, 0);
    for (const t of [19, 22, 24.5, 27, 29]) s.puff(0.05, 0.42, 0.05, t, 'wisp');
    for (const t of [19.4, 23, 26.5, 29.2]) f.say('sleep', t);
    // awake again: out it pops and off, and the sand takes the jar back
    f.lift(31, 31.4, 0.46).walk(31, 31.8, [[sx * 0.32, 0.36]]).lift(31.4, 31.8, 0).say('happy', 32).walk(32.3, 35.5, [[sx * 0.9, 0.7], s.entry()]);
    jar.move(32, 35.5, 0, -0.24, 0);
  },
};
