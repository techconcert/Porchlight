// Palm Oasis's rug line and storyteller's fire (R15 #227).
import { BEASTS } from '../creatures';
import { fireBase, fireLife, fireParts } from '../fire';
import { circleSec, col, mixc, mulc, sweep, type Builder, type RGB, type V } from '../geo';
import type { Point, StoryProp } from '../stories';
import { ball, rod, icon } from '../wildwood/storykit';
import { oasisCast } from './cast';

const harvester = oasisCast[0]!, child = oasisCast[1]!, guide = oasisCast[2]!, potter = oasisCast[3]!, trader = oasisCast[5]!, weaver = oasisCast[6]!, carrier = oasisCast[7]!;
const WOOD = col(0x7a5234), ROPE = col(0x8a6a44), CREAM = col(0xf6ead0), RED = col(0xc22e24), INDIGO = col(0x27408a), SAFFRON = col(0xe89c1c), TEAL = col(0x1f8a80), STONE = col(0xc2a57c);

// ---- rug line
const LINE = 0.72, TALL = 0.46, WIDE = 0.4, RZ = -0.1;
const RUGS = [[-0.47, RED, SAFFRON], [0, INDIGO, CREAM], [0.47, SAFFRON, TEAL]] as const;
/** A woven rug hanging from the line at x: borders, a row of diamonds, soft folds and a fringe at both ends. */
function rug(b: Builder, x: number, main: RGB, second: RGB, lod: number): void {
  const U = lod === 0 ? 12 : 6, W = lod === 0 ? 10 : 6;
  const at = (i: number, j: number, off: number): V => { const u = i / U, v = j / W; return [x + (v - 0.5) * WIDE * (1 - 0.05 * Math.sin(u * 3)), LINE - u * TALL - 0.018 * Math.sin(Math.PI * v) * (1 - u), RZ + off + 0.028 * Math.sin(v * 10 + x * 9) * u]; };
  const colour = (i: number, j: number): RGB => { const u = i / U, v = j / W, d = Math.abs(u - 0.5) * 2.2 + Math.abs(v - 0.5) * 2.6; return u < 0.09 || u > 0.91 || v < 0.1 || v > 0.9 ? second : d < 0.45 ? CREAM : d < 0.85 ? second : u < 0.2 || u > 0.8 ? mulc(main, 0.7) : main; };
  for (const [off, out] of [[0.014, 1], [-0.014, -1]] as const) b.add(Array.from({ length: U + 1 }, (_, i) => Array.from({ length: W + 1 }, (_, j) => at(i, j, off))), colour, { out: [0, 0, out] });
  sweep(b, Array.from({ length: 6 }, (_, k): V => at(0, (k * W) / 5, 0)), circleSec(0.022, lod ? 5 : 8), () => main, { up: [0, 0, 1], round: 0.8 });
  for (let k = 0; k <= (lod ? 4 : 9); k++) { const p = at(U, (k * W) / (lod ? 4 : 9), 0); rod(b, p, [p[0], p[1] - 0.05, p[2] + 0.004], 0.014, CREAM); }
}
function rugPoles(b: Builder, lod: number): void {
  for (const x of [-0.75, 0.75]) {
    sweep(b, [[x, -0.02, RZ], [x * 1.01, 0.4, RZ], [x, LINE + 0.1, RZ]], circleSec(0.04, [9, 7, 4][lod]!), (_t, m) => mulc(WOOD, m % 3 ? 1.1 : 0.75), { up: [1, 0, 0], round: 0.5 });
    if (lod < 2) for (let k = 0; k < 4; k++) ball(b, [x + Math.cos(k * 1.57) * 0.07, 0.025, RZ + Math.sin(k * 1.57) * 0.07], [0.05, 0.04, 0.045], mulc(STONE, 0.85 + 0.08 * k), 3, 7);
  }
  sweep(b, Array.from({ length: 7 }, (_, i): V => [-0.75 + i * 0.25, LINE + 0.06 - 0.06 * Math.sin((i / 6) * Math.PI), RZ]), circleSec(0.011, 5), () => ROPE, { up: [0, 1, 0] });
}
/** A dust devil: ribbons of sand winding up a widening funnel. */
function devil(b: Builder, { lod }: { lod: 0 | 1 }): void {
  const N = lod ? 12 : 22;
  for (let k = 0; k < 4; k++) sweep(b, Array.from({ length: N }, (_, i): V => { const t = i / (N - 1), a = k * 1.57 + t * 7.5, r = 0.04 + 0.24 * t ** 1.3; return [Math.cos(a) * r, 0.03 + t * (0.82 + 0.06 * k), Math.sin(a) * r]; }), circleSec(0.032, lod ? 5 : 7), (t) => mixc(col(0x9a6a36), col(0xe8cc90), k % 2 ? t : 1 - t), { up: [0, 1, 0], round: 0.8, scale: (t) => 0.3 + 0.9 * Math.sin(Math.PI * (0.08 + 0.84 * t)) });
  for (let k = 0; k < 10; k++) { const t = (k * 0.37) % 1, a = k * 2.4, r = 0.12 + 0.24 * t; ball(b, [Math.cos(a) * r, 0.1 + t * 0.85, Math.sin(a) * r], 0.02, col(k % 3 ? 0x9a7a48 : 0x7a8a3a), 3, 5); }
}
/** A rug flung over a camel's head: a saddle of cloth with its two ends hanging. */
function drape(b: Builder): void {
  const U = 12, W = 6, at = (i: number, j: number, k: number): V => { const s = (i / U) * 2 - 1, v = j / W - 0.5, a = Math.max(-1, Math.min(1, s * 1.7)) * 1.5; return [Math.sin(a) * 0.082 * k + s * 0.012, Math.cos(a) * 0.07 * k - 0.04 - Math.max(0, Math.abs(s) - 0.59) * 0.32, v * 0.19 + 0.012 * Math.sin(v * 12) * Math.abs(s)]; };
  for (const [k, sign] of [[1.08, 1], [0.96, -1]] as const) b.add(Array.from({ length: U + 1 }, (_, i) => Array.from({ length: W + 1 }, (_, j) => at(i, j, k))), (i, j) => (i < 1.5 || i > U - 1.5 ? CREAM : j % (W) === 0 ? SAFFRON : Math.abs(i - U / 2) % 3 < 1 ? SAFFRON : RED), { inside: sign > 0 ? [0, -0.1, 0] : [0, 0.4, 0] });
}
export const rugLine: StoryProp = {
  id: 'rugline', label: 'Rug line', cells: 1, where: 'land', near: 'home', face: 'away', rest: [70, 160], length: 34, hours: [[8, 18]],
  icon: icon('M3 6h18M5 6v11h6V6M14 6v11h5V6M6 17v3M10 17v3M15 17v3M18 17v3'),
  build(b, { lod }) { rugPoles(b, lod); },
  moving: Object.fromEntries(RUGS.map(([x, main, second], k) => [`rug${k}`, (b: Builder, { lod }: { lod: 0 | 1 }) => rug(b, x, main, second, lod)])),
  idle: (s, t) => { RUGS.forEach((_, k) => { s.part(`rug${k}`).turn(0, 0, 0.05 * Math.sin(t * 1.7 + k * 2)); }); },
  cast: {
    devil: { thing: devil }, camel: { beast: () => BEASTS.camel({ coat: col(0xd8ac72) }), scale: 1.3 }, drape: { thing: (b) => { const x = b.xf; b.xf = (p) => x([p[0] * 1.3, p[1] * 1.3, p[2] * 1.3]); drape(b); b.xf = x; } },
    woman: { person: weaver }, man: { person: harvester }, kid: { person: child },
  },
  play(s) {
    const sx = Math.sign(s.entry()[0]) || 1, stand: Point = [sx * 0.8, 0.72];
    // a camel strolls up to have a look, a little whirl of dust comes the other way
    const c = s.actor('camel').walk(0.3, 4.5, [s.entry(), [sx * 1.15, 0.7], stand]).look(0, 0.75, 4.5);
    const d = s.actor('devil').hide(0, 3).walk(3, 7, [[-sx * 1.7, 0.1], [-sx * 0.8, 0.02]]).walk(7, 11, [[-sx * 0.2, 0.05], [sx * 0.5, 0], [0, 0.5]]).walk(11, 14, [[-sx * 0.9, 0.9], [-sx * 2, 0.6]]).hide(14, 34);
    d.spin(3, 14, 16);
    for (let t = 3.2; t < 13.8; t += 0.35) { const u = t < 7 ? -sx * (1.7 - 0.9 * ((t - 3) / 4)) : t < 11 ? sx * (-0.8 + (t - 7) * 0.3) : -sx * (t - 11) * 0.6; s.puff(u, 0.06, t < 11 ? 0.12 : 0.5 + 0.1 * (t - 11), t, 'dust'); }
    s.sound('whoosh', 5); s.sound('whoosh', 9);
    // up go the rugs: round and round in the air
    const up = (k: number, t0: number, pts: V[], rest: V) => {
      const p = s.part(`rug${k}`), x0 = RUGS[k]![0];
      let from: V = [0, 0, 0], t = t0;
      for (const [x, y, z] of pts) { const to: V = [x - x0, y - (LINE - TALL), z - RZ]; p.move(t, t + 1.3, to[0] - from[0], to[1] - from[1], to[2] - from[2]); from = to; t += 1.3; }
      p.move(t, t + 1.2, rest[0] - x0 - from[0], rest[1] - (LINE - TALL) - from[1], rest[2] - RZ - from[2]);
      return p;
    };
    const A: Point = [-sx * 0.55, 0.62], B: Point = [sx * 0.1, 0.8];
    const r0 = up(0, 7.6, [[-0.7, 0.9, 0.2], [-0.2, 1.15, 0.4], [-0.8, 0.8, 0.5]], [A[0], 0.03, A[1] - 0.2]);
    const r1 = up(1, 8.2, [[0.3, 1.1, 0.2], [-0.3, 0.9, 0.5], [0.4, 1.2, 0.3]], [B[0], 0.03, B[1] - 0.2]);
    r0.turn(7.6, 9, -0.6, 2, 0.5).turn(9, 11.5, 1.2, 4, -0.9).turn(11.5, 13.2, 0.9, -5.5, 0.4); // (ends lying flat: the turns sum to a quarter turn about x)
    r1.turn(8.2, 9.6, 0.7, -2, -0.6).turn(9.6, 12, -0.9, -4, 0.8).turn(12, 13.6, 1.7, 6, -0.2);
    // the third sails over and comes down on the camel's head
    up(2, 8.8, [[0.6, 1.2, 0.2], [sx * 0.2, 1.3, 0.6]], [stand[0] - sx * 0.3, 0.55, stand[1]]).turn(8.8, 11.4, 1.5, sx * 5).turn(11.4, 12.6, -0.2, 0, 0).hide(12.6, 27.5)
      .move(13, 14, 0, -0.52, 0).turn(13, 14, 0.2).follow('woman', 29.6, 32.2, [0, 0.16, 0.14])
      .move(32.2, 32.21, RUGS[2][0] - stand[0] + sx * 0.3, 0.52 - 0.23, RZ - stand[1]).turn(32.2, 33.2, -1.5, -sx * 5);
    s.actor('drape').hide(0, 12.6).ride('camel', 12.6, 27.5, [0, 0.49, 0.235]).hide(27.5, 34);
    c.say('alarm', 12.8).hop(13, 1).say('question', 15).say('question', 18.5);
    s.sound('honk', 13);
    // the neighbours run out, arms up, after their rugs
    const w = s.actor('woman').walk(8.6, 10.6, [s.entry(), [-sx * 0.3, 0.75]]).say('alarm', 8.8).pose('reach', 10.6, 11.6).walk(11.6, 13, [[-sx * 0.9, 0.5]]).pose('cheer', 13, 14).walk(14, 15.4, [[A[0] - sx * 0.3, A[1]]]).look(A[0], A[1], 15.4).pose('crouch', 15.6, 17);
    const m = s.actor('man').walk(9.2, 11.4, [s.entry(2.4, 0.4), [sx * 0.35, 0.55]]).pose('cheer', 11.4, 12.6).hop(11.5, 2).walk(12.8, 15, [[-sx * 0.15, 1.0], [B[0] + sx * 0.3, B[1]]]).look(B[0], B[1], 15).pose('crouch', 15.8, 17.2);
    // the child sees the camel and laughs
    s.actor('kid').walk(12, 14, [s.entry(), [sx * 0.55, 1.15]]).look(stand[0], stand[1], 14).pose('point', 14.2, 18).say('happy', 14.4).hop(16, 3).pose('cheer', 18, 21).say('happy', 19).walk(27, 32, [[sx * 1.1, 1.0], s.entry()]);
    // and they hang them back up
    for (const [k, p, a, t] of [[0, r0, w, 17], [1, r1, m, 17.4]] as const) {
      const home: Point = [RUGS[k]![0], 0.24];
      a.walk(t + 0.4, t + 3.4, [[home[0], home[1] + 0.25], home]).look(home[0], -1, t + 3.4).pose('reach', t + 3.5, t + 5.5).say('happy', t + 6);
      if (k) a.walk(t + 9, t + 13, [[home[0] + sx * 0.6, 0.6], s.entry()]);
      p.follow(k ? 'man' : 'woman', t + 0.2, t + 4.6, [0, 0.16, 0.14]);
    }
    r0.turn(17.2, 18, -1.5, 3.5, 0); r1.turn(17.6, 18.4, -1.5, -0, 0); // (upright again for the line)
    r0.move(21.6, 22.6, RUGS[0][0] - A[0], 0.23, RZ - A[1] + 0.2); r1.move(22, 23, -B[0], 0.23, RZ - B[1] + 0.2);
    // the camel shakes its head free, and the last rug is fetched home
    c.hop(27.4, 2).say('happy', 28).walk(28.5, 33, [[sx * 1.3, 0.9], s.entry()]);
    w.say('happy', 27).walk(27.8, 29.3, [[stand[0] - sx * 0.3, stand[1] + 0.3]]).pose('crouch', 29.3, 29.9).walk(30, 32.2, [[RUGS[2][0], 0.3]]).pose('reach', 32.3, 33.6);
  },
};

// ---- storyteller's fire
const WZ = -0.62, FIRE: V = [0.34, 0, 0.12], SKIN = col(0x2c1a14);
function wall(b: Builder, lod: number): void {
  const U = lod === 0 ? 12 : lod === 1 ? 8 : 5, top = (u: number) => 1.2 + 0.07 * Math.sin(u * 13) + 0.05 * Math.sin(u * 31) - 0.3 * Math.max(0, Math.abs(u - 0.5) * 2 - 0.8) * 5;
  const plaster = (u: number, v: number) => mulc(col(0xe0bc8a), 0.93 + 0.07 * Math.sin(u * 23 + v * 9) * Math.sin(v * 17) - (v < 0.14 ? 0.18 : 0));
  const R = [5, 3, 1][lod]!, face = (z: number, out: number) => b.add(Array.from({ length: R + 1 }, (_, i) => Array.from({ length: U + 1 }, (_, j): V => { const u = j / U, v = i / R; return [(u - 0.5) * 1.5, -0.02 + v * top(u), z]; })), (i, j) => plaster(j / U, i / R), { out: [0, 0, out] });
  face(WZ, 1); face(WZ - 0.16, -1);
  sweep(b, Array.from({ length: U + 1 }, (_, j): V => [(j / U - 0.5) * 1.5, top(j / U) - 0.02, WZ - 0.08]), circleSec(0.095, [8, 6, 4][lod]!), () => col(0xc89a6a), { up: [0, 0, 1], round: 0.8 });
  for (const x of [-0.75, 0.75]) sweep(b, [[x, -0.02, WZ - 0.08], [x, 0.45, WZ - 0.08], [x, 0.9, WZ - 0.08]], circleSec(0.095, [8, 6, 4][lod]!), () => col(0xb88a62), { up: [1, 0, 0], round: 0.6 });
  if (lod < 2) for (const [x, y] of [[-0.62, 0.35], [-0.5, 0.35], [0.6, 0.72], [0.5, 0.6]] as const) ball(b, [x, y, WZ + 0.004], [0.055, 0.022, 0.012], col(0xa8744e), 3, 8); // bricks showing through
}
const flat = (b: Builder, x: number, y: number, rx: number, ry: number): void => ball(b, [x, y, WZ + 0.012], [rx, ry, 0.007], SKIN, 4, 14);
export const storyFire: StoryProp = {
  id: 'storyfire', label: "Storyteller's fire", cells: 1, where: 'land', rest: [70, 150], length: 34, hours: [[18, 23]],
  icon: icon('M3 21V6l4-2 4 2 5-3 5 3v15M12 20c-4 0-4-5 0-9 1 3 3 3 3 6a3 3 0 0 1-3 3z'),
  build(b, { lod }) {
    wall(b, lod); fireBase(b, FIRE, 1.1, lod || 1);
    // a striped carpet for the audience and the teller's cushion
    b.add(Array.from({ length: lod === 2 ? 5 : 15 }, (_, i) => Array.from({ length: 5 }, (_, j): V => { const u = i / (lod === 2 ? 4 : 14), v = j / 4; return [-0.86 + v * 0.62 + u * 0.1, 0.008 + 0.006 * Math.sin(u * 17 + v * 5), 0.08 + u * 0.82]; })), (i, j) => (j < 0.5 || j > 3.5 ? CREAM : [RED, RED, SAFFRON, INDIGO][Math.floor(i) % 4]!), { out: [0, 1, 0] });
    ball(b, [0.6, 0.04, -0.2], [0.14, 0.055, 0.12], RED, lod === 2 ? 2 : 4, lod ? 7 : 12);
  },
  fire: FIRE,
  idle: (s, t) => fireLife(s, FIRE, 1.1, t),
  moving: {
    ...fireParts(FIRE, 1.1),
    man(b) { flat(b, 0.06, 0.2, 0.12, 0.2); flat(b, 0.06, 0.47, 0.09, 0.09); flat(b, 0.06, 0.55, 0.11, 0.045); for (const s of [-1, 1]) flat(b, 0.06 + s * 0.14, 0.31, 0.08, 0.032); },
    beast(b) { // a horned giant with claws up and a gaping mouth
      flat(b, 0, 0.25, 0.2, 0.26); flat(b, 0, 0.56, 0.15, 0.14);
      for (const s of [-1, 1]) {
        sweep(b, [[s * 0.1, 0.64, WZ + 0.012], [s * 0.25, 0.74, WZ + 0.012], [s * 0.23, 0.9, WZ + 0.012]], circleSec(0.04, 7), () => SKIN, { up: [0, 0, 1], scale: (t) => 1 - 0.85 * t });
        sweep(b, [[s * 0.12, 0.4, WZ + 0.012], [s * 0.34, 0.38, WZ + 0.012], [s * 0.4, 0.6, WZ + 0.012]], circleSec(0.05, 7), () => SKIN, { up: [0, 0, 1], round: 0.8 });
        for (let k = -1; k <= 1; k++) rod(b, [s * 0.4, 0.6, WZ + 0.012], [s * (0.4 + k * 0.07), 0.72 - Math.abs(k) * 0.02, WZ + 0.012], 0.028, SKIN, 0.2);
        ball(b, [s * 0.055, 0.6, WZ + 0.022], [0.03, 0.018, 0.004], col(0xffd060), 3, 8);
      }
      for (let k = -2; k <= 2; k++) rod(b, [k * 0.03, 0.53, WZ + 0.022], [k * 0.033, 0.49 - (k % 2) * 0.012, WZ + 0.022], 0.02, col(0xe0bc8a), 0.2);
    },
  },
  cast: { teller: { person: carrier }, a: { person: potter }, b: { person: child }, c: { person: trader }, d: { person: guide } },
  play(s) {
    // the listeners come in and settle in a half ring facing the fire, the teller by the wall
    s.actor('teller').walk(0.3, 4, [s.entry(), [0.75, 0.3], [0.6, -0.2]]).look(-0.4, 0.5, 4).pose('sit', 4.2, 13, 0.09).pose('reach', 13, 16).pose('cheer', 16.4, 22).say('happy', 25).pose('sit', 25, 30, 0.09).walk(30.2, 33.6, [[0.9, 0.3], s.entry()]).say('music', 6);
    const seats: [string, Point][] = [['a', [-0.66, 0.2]], ['b', [-0.42, 0.55]], ['c', [-0.1, 0.8]], ['d', [0.66, 0.66]]];
    seats.forEach(([n, p], k) => {
      s.actor(n).walk(1 + k * 0.6, 5 + k * 0.6, [s.entry(2.4, (k - 1.5) * 0.2), [p[0] * 1.3, p[1] + 0.25], p]).look(FIRE[0], -0.4, 5 + k * 0.6).pose('sit', 7.6, 18)
        // gasp: up they jump; then they see it is only him, and laugh
        .say('alarm', 18 + k * 0.1).hop(18 + k * 0.1, 1).pose('cheer', 18, 20.5).pose('sit', 20.6, 22.6).say('happy', 23 + k * 0.3).hop(23.2 + k * 0.2, 3).pose('cheer', 23, 26)
        .walk(28 + k * 0.4, 32.5 + k * 0.4, [[p[0] * 1.3, p[1] + 0.3], s.entry()]);
    });
    // his shadow: a man's, that swells, and is suddenly a beast
    s.part('man').hide(0, 6).hide(15, 24).hide(30.5, 34).scale(12, 15, 1.5).scale(23.9, 24, 1 / 1.5);
    s.part('beast').hide(0, 15).hide(24, 34).scale(0, 0, 0.55).scale(15, 17.8, 2.1);
    s.sound('growl', 17.5); s.sound('gasp', 18); s.sound('cheer', 23);
  },
};
