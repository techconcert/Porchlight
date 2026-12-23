// Frostfjord's snow story props (R15 #228): snowman, steaming pool, sledging slope.
import { CREATURES } from '../creatures';
import { beam, blob, circleSec, col, mulc, smooth, sweep, type Builder, type RGB, type V } from '../geo';
import { SKINS, type Character } from '../people';
import * as hair from '../hairkit';
import type { Point, StoryProp } from '../stories';
import { ball, rod, icon, TAU } from '../wildwood/storykit';
import { frostCast } from './cast';

const SNOW = col(0xeaf1f7), SNOWD = col(0xc9d8e6), TROD = col(0xc2d3e8), MUSTARD = col(0xf0a818), COAL = col(0x22222a), CARROT = col(0xee7a1e), LEAF = col(0x4e7a3a), RED = col(0xb8382c), WOAD = col(0x2e4a78), STICK = col(0x5a3e2a);
const STRAW = col(0xd8b458), STRAWD = col(0xb08a3a), SACK = col(0xc7ac7e), OAK = col(0x7a5434), STONE = col(0x8c8678), MOSS = col(0x66784a), WARM = col(0x2fb0b8), FOAM = col(0x86dcdc), SKIN = col(SKINS[3]!), IRON = col(0x5a626c);
const [jarl, child, , , weaver, , , seer] = frostCast as readonly Character[] as Character[];
const child2: Character = { ...child!, name: 'child in red', top: () => col(0xa8362c), hairColour: col(0x6a3a22) };

/** Build `k` times bigger about `at`. */
export function grown(b: Builder, k: number, [x, y, z]: V, build: () => void): void {
  const xf = b.xf;
  b.xf = (p) => xf([x + (p[0] - x) * k, y + (p[1] - y) * k, z + (p[2] - z) * k]);
  build();
  b.xf = xf;
}
// ---------------------------------------------------------------------------------------------- snowman
// The moving parts are not told the season: `build` (which runs first) notes it for them. Every snowman of a town shares it.
let summer = false;
const HEAD: V = [0, 0.47, 0], BIG = 1.4;
const big = (b: Builder, f: () => void) => grown(b, BIG, [0, 0, 0], f);
/** A carrot pointing +z from its thick end. */
function carrot(b: Builder, [x, y, z]: V, l: number, r: number): void {
  sweep(b, [[x, y, z], [x, y - r * 0.15, z + l * 0.5], [x, y - r * 0.5, z + l]], circleSec(r, 7), (t) => mulc(CARROT, Math.sin(t * 34) > 0.8 ? 0.82 : 1), { up: [0, 1, 0], round: 0.6, scale: (t) => 1 - 0.85 * t });
  for (const d of [-1, 0, 1]) rod(b, [x, y, z], [x + d * r * 0.8, y + r * 1.1, z - r * 0.7], r * 0.45, LEAF, 0.3);
}
/** A bundle of straw: stalks hanging from a ring. */
function straw(b: Builder, y: number, r0: number, r1: number, h: number, n: number): void {
  for (let k = 0; k < n; k++) { const a = (k / n) * TAU, j = 1 + 0.12 * Math.sin(k * 5.1); rod(b, [Math.sin(a) * r0, y + h, Math.cos(a) * r0], [Math.sin(a) * r1 * j, y - 0.012 * (k % 3), Math.cos(a) * r1 * j], 0.034, k % 3 ? STRAW : STRAWD, 0.7); }
}
export const snowman: StoryProp = {
  id: 'snowman', label: 'Snowman', cells: 1, where: 'land', rest: [70, 160], length: 34, hours: [[9, 17]],
  icon: icon('M12 3a3 3 0 1 0 .1 0M12 9a5.5 5.5 0 1 0 .1 0M12 6h4'),
  build(b, { lod, season }) {
    summer = season === 'summer';
    // trodden snow: footprints round about and a few kicked lumps
    if (!summer && lod < 2) for (let k = 0; k < 22; k++) {
      const a = k * 2.4, r = 0.28 + 0.34 * ((k * 7) % 22) / 22;
      blob(b, [Math.sin(a) * r, k % 6 === 5 ? 0.012 : 0.002, Math.cos(a) * r], k % 6 === 5 ? [0.05, 0.028, 0.045] : [0.038, 0.004, 0.064], () => (k % 6 === 5 ? SNOW : TROD), { rows: 2, cols: lod ? 5 : 6, rot: a + 1.3 });
    }
    // far off the moving parts are not drawn: a plain snowman stands in
    if (lod === 2) big(b, () => { for (const [y, r] of [[0.12, 0.155], [0.29, 0.11], [0.45, 0.09]] as const) blob(b, [0, y, 0], [r, r * 0.9, r], () => (summer ? STRAW : SNOW), { rows: 3, cols: 6 }); });
    // the raven's post
    rod(b, [0.85, -0.02, -0.22], [0.85, 0.34, -0.22], 0.07, STICK, 0.8);
    ball(b, [0.85, 0.34, -0.22], [0.075, 0.028, 0.075], summer ? mulc(STICK, 1.4) : SNOW, 3, 8);
  },
  moving: {
    base: (b) => big(b, () => {
      if (summer) { rod(b, [0, -0.02, 0], [0, 0.3, 0], 0.06, STICK); straw(b, 0.02, 0.05, 0.17, 0.22, 36); }
      else blob(b, [0, 0.12, 0], [0.155, 0.135, 0.15], (_i, j) => (j % 7 === 0 ? SNOWD : SNOW), { rows: 7, cols: 13 });
    }),
    mid: (b) => big(b, () => {
      if (summer) { blob(b, [0, 0.29, 0], [0.085, 0.1, 0.075], () => STRAWD, { rows: 8, cols: 16 }); straw(b, 0.22, 0.05, 0.115, 0.14, 24); }
      else blob(b, [0, 0.29, 0], [0.112, 0.105, 0.108], () => SNOW, { rows: 6, cols: 11 });
      for (const s of [-1, 1]) { rod(b, [s * 0.08, 0.31, 0], [s * 0.25, 0.38, 0.02], 0.024, STICK, 0.6); rod(b, [s * 0.19, 0.355, 0.01], [s * 0.225, 0.43, 0.02], 0.014, STICK, 0.6); if (summer) for (const d of [-1, 0, 1]) rod(b, [s * 0.24, 0.375, 0.02], [s * 0.31, 0.375 + d * 0.035, 0.03], 0.012, STRAW); }
      for (const y of [0.33, 0.285, 0.24]) ball(b, [0, y, 0.108 - Math.abs(y - 0.29) * 0.12], 0.016, COAL, 3, 6);
      sweep(b, Array.from({ length: 13 }, (_, i): V => { const a = (i / 12) * TAU; return [Math.sin(a) * 0.086, 0.382, Math.cos(a) * 0.084]; }), circleSec(0.036, 6), (t) => (Math.floor(t * 12) % 3 ? RED : MUSTARD), { up: [0, 1, 0], round: 0.4 });
      beam(b, [0.05, 0.38, 0.095], [0.11, 0.22, 0.14], 0.07, 0.022, 0.01, (t) => (t > 0.75 ? MUSTARD : RED), { up: [0, 0, 1] });
    }),
    head: (b) => big(b, () => {
      const [x, y, z] = HEAD;
      blob(b, [x, y, z], [0.09, 0.086, 0.088], () => (summer ? SACK : SNOW), { rows: 6, cols: 11 });
      for (const s of [-1, 1]) ball(b, [s * 0.033, y + 0.02, 0.08], 0.017, COAL, 3, 6);
      for (let k = -2; k <= 2; k++) ball(b, [k * 0.019, y - 0.035 + k * k * 0.004, 0.08 - Math.abs(k) * 0.006], 0.0085, COAL, 2, 4);
      // a tall woollen cap: red band, mustard crown and a red bobble
      blob(b, [x, y + 0.062, z - 0.004], [0.094, 0.026, 0.092], () => RED, { rows: 4, cols: 10 });
      blob(b, [x, y + 0.082, z - 0.004], [0.076, 0.076, 0.074], () => MUSTARD, { rows: 5, cols: 10 });
      ball(b, [x, y + 0.168, z - 0.004], 0.034, RED, 3, 7);
    }),
    nose: (b) => big(b, () => carrot(b, [0, HEAD[1], 0.078], 0.13, 0.03)),
    big: (b) => big(b, () => carrot(b, [0, HEAD[1], 0.078], 0.3, 0.055)),
    ball: (b) => blob(b, [0, 0.115, 0], [0.12, 0.115, 0.12], (i, j) => ((i + j) % 5 === 0 ? SNOWD : SNOW), { rows: 6, cols: 10 }),
  },
  cast: {
    kid: { person: child! }, kid2: { person: child2 },
    raven: { beast: CREATURES.raven, scale: 1.15 }, flyer: { beast: CREATURES['raven-flying'], scale: 1.15 },
    carrot: { thing: (b) => carrot(b, [0, 0, 0], 0.34, 0.06) },
  },
  play(s, t) {
    const sx = Math.sign(s.entry()[0]) || 1, h = -sx;
    // the children roll up a snowball and bump the snowman: off comes the head, on the far side
    for (const p of ['head', 'nose']) s.part(p).move(4.8, 5.5, h * 0.42, -0.53, 0.31).move(7.2, 8.6, -h * 0.2, 0, 0.06).move(9.8, 11.4, -h * 0.22, 0.53, -0.37);
    s.part('head').turn(4.8, 5.5, 0, 0, -h * 0.5).turn(9.8, 11.4, 0, 0, h * 0.5);
    s.puff(h * 0.42, 0.1, 0.33, 5.45, 'dust'); s.sound('thud', 4.8);
    const push: Point = [sx * 0.5, 0.34];
    s.part('ball').hide(0, 0.2).move(0, 0, sx * 0.32, 0, 0.21).follow('kid', 0.2, 4.8, [0, 0, 0.21]);
    const kids: [string, number, number, Point][] = [['kid', sx, 0, [sx * 0.42, 0.2]], ['kid2', -sx, 0.5, [-sx * 0.42, 0.2]]];
    for (const [name, side, lag, home] of kids) {
      const a = s.actor(name).walk(0.2 + lag, 4.8 + lag, [s.entry(), [side * 0.8, 0.55], lag ? [-sx * 0.18, 0.55] : push]);
      a.look(h * 0.42, 0.33, 5.3).say(lag ? 'question' : 'alarm', 5.8).pose('crouch', 7, 9.2).walk(9.2, 9.9, [home]).look(0, 0, 9.9).pose('reach', 9.9, 12.2).look(home[0], 9, 12.3).pose('cheer', 12.8, 15.4).hop(13, 3).say('happy', 13 + lag);
      a.say('alarm', 19.6 + lag * 0.4).pose('point', 20.2, 22.4);
    }
    // the raven: down to the nose, off to its post with it
    const fly = s.actor('flyer').hide(0, 14.6).lift(0, 0.01, 1.1).walk(14.6, 17.4, [s.entry(), [0, 0.5], [0, 0.2]]).look(0, 0, 17.4).lift(14.8, 17.4, 0.4);
    fly.walk(19, 20.4, [[0.65, 0.15], [0.85, -0.22]]).lift(19, 19.6, 0.7).lift(19.8, 20.4, 0.37).hide(20.4, 30);
    fly.walk(30, 33.4, [s.entry()]).lift(30, 31.6, 1.2).hide(0, 14.6);
    const perch = s.actor('raven').at(0.85, -0.22, -0.5, 20.4).hide(0, 20.4).lift(0, 0.01, 0.37).hide(30, 34);
    perch.look(0, 0.3, 22).hop(21, 1).say('happy', 21.2).pose('eat', 23, 24.2).say('question', 28.4);
    const nose = s.part('nose');
    if (t >= 18.2 && t < 20.4) nose.follow('flyer', 18.2, 20.4, [0, 0.11, 0.135]);
    else if (t >= 20.4 && t < 30) nose.follow('raven', 20.4, 30, [0, 0.11, 0.135]);
    else if (t >= 30) nose.follow('flyer', 30, 34, [0, 0.11, 0.135]);
    s.sound('chatter', 17.8); s.sound('gasp', 19.6); s.sound('chatter', 21.2);
    // and they fetch a far bigger one
    const k = s.actor('kid').walk(22.6, 24, [s.entry(1.5), s.entry()]).walk(24.6, 27, [s.entry(), [sx * 0.6, 0.55], [sx * 0.04, 0.46]]).look(0, 0, 27).pose('reach', 27.1, 28.6).look(sx * 0.04, 9, 28.6).pose('cheer', 28.8, 31.4).say('music', 29);
    if (t >= 24.6 && t < 28) k.hold('carrot', 24.6, 28);
    s.actor('carrot').hide(0, 34);
    s.actor('kid2').look(-sx * 0.42, 9, 28.6).pose('cheer', 28.8, 31.4).hop(28.9, 2);
    s.part('big').hide(0, 28);
    s.sound('cheer', 13); s.sound('cheer', 28.8);
  },
};

// ---------------------------------------------------------------------------------------------- steaming pool
const WATERY = 0.1;
/** A bather: bare skin, no hat, the hair dark with water. */
const bare = (c: Character, wet: number, style: Character['hair'], top: RGB): Character => ({ name: `${c.name} bathing`, kind: c.kind, build: c.build, face: c.face?.beard ? { ...c.face, beardColour: col(wet) } : c.face, hairColour: col(wet), hair: style, top: () => top, pants: () => WOAD, armBands: () => [[0, 2, SKIN]], shoes: () => SKIN });
function steam(s: Parameters<NonNullable<StoryProp['idle']>>[0], t: number): void {
  // slow soft wisps, each from its own place on the water
  for (let k = Math.floor(t / 0.45), i = 0; i < 9 && k >= 0; i++, k--) s.puff(0.34 * Math.sin(k * 2.4), WATERY + 0.06, 0.24 * Math.cos(k * 1.7) - 0.05, k * 0.45, 'steam');
}
/** The pool's outline: not a true oval. */
const shore = (a: number): [number, number] => { const k = 1 + 0.08 * Math.sin(a * 2 + 1) + 0.06 * Math.sin(a * 3 + 2.5); return [Math.sin(a) * 0.55 * k, Math.cos(a) * 0.46 * k]; };
export const pool: StoryProp = {
  id: 'hotpool', label: 'Steaming pool', cells: 1, where: 'land', near: 'rock', face: 'away', rest: [70, 160], length: 33, weather: ['clear', 'snow'],
  icon: icon('M3 15c0 7 18 7 18 0M3 15c0-3 18-3 18 0M8 3c-2 3 2 4 0 7M14 3c-2 3 2 4 0 7'),
  build(b, { lod }) {
    // calm turquoise water in a low bank of trodden snow and earth
    const C = lod === 2 ? 10 : lod ? 16 : 24;
    const ring = (y: number, f: number, ragged = 0): V[] => Array.from({ length: C + 1 }, (_, j): V => { const t = ((j % C) / C) * TAU, [x, z] = shore(t), k = f * (1 + ragged * (0.6 * Math.sin(t * 5 + 2) + 0.4 * Math.sin(t * 11))); return [x * k, y, z * k]; });
    b.add([ring(WATERY, 1), ring(WATERY, 0)], () => WARM, { out: [0, 1, 0] });
    b.add([ring(WATERY - 0.002, 1), ring(WATERY + 0.012, 1.05), ring(WATERY - 0.012, 1.14, 0.03), ring(0.035, 1.3, 0.08), ring(-0.004, 1.48, 0.13)], (i) => (i === 0 ? mulc(STONE, 0.6) : i === 1 ? mulc(STONE, 0.85) : SNOW), { out: [0, 1, 0] });
    // stones as they fell: heaps at the back and one side, a few flat ones, gaps between, none in front of the bathers
    const rocks = [[2.75, 1.04, 0.2, 0.19], [3.2, 1.12, 0.13, 0.11], [3.5, 1.02, 0.17, 0.25], [3.85, 1.13, 0.09, 0.07], [2.2, 1.08, 0.11, 0.09], [4.55, 1.05, 0.15, 0.12], [4.8, 1.2, 0.08, 0.05], [1.45, 1.1, 0.16, 0.1], [1.2, 1.22, 0.07, 0.05], [5.45, 1.1, 0.13, 0.05], [0.55, 1.12, 0.1, 0.045], [0.3, 1.22, 0.055, 0.035]] as const;
    for (const [k, [a, f, r, h]] of rocks.entries()) {
      if (lod === 2 && r < 0.11) continue;
      const [x, z] = shore(a);
      blob(b, [x * f, h * 0.45 + 0.04, z * f], [r, h, r * (0.62 + 0.11 * (k % 4))], (i) => (k % 5 === 0 && i < 2 ? MOSS : mulc(STONE, 0.72 + 0.13 * ((k * 3) % 4))), { rows: lod === 2 ? 3 : 4, cols: lod === 2 ? 5 : lod ? 6 : 7, rot: a + k * 1.3 });
    }
    // a bucket and folded cloths by the water
    if (lod === 2) return;
    sweep(b, [[0.72, 0, 0.28], [0.72, 0.1, 0.28]], circleSec(0.065, 7), () => OAK, { up: [1, 0, 0], round: 0.2, scale: (t) => 0.85 + 0.15 * t });
    sweep(b, [[0.72, 0.055, 0.28], [0.72, 0.07, 0.28]], circleSec(0.068, 7), () => IRON, { up: [1, 0, 0], round: 0.3 });
    for (const [y, c] of [[0.015, RED], [0.038, col(0xe8dfc8)], [0.06, WOAD]] as const) beam(b, [-0.8, y, 0.18], [-0.64, y, 0.27], 0.11, 0.024, 0.01, () => c, { up: [0, 1, 0] });
  },
  idle: steam,
  moving: {
    // a few soft ripples, short arcs here and there
    ripple(b) { for (const [x, z, r, a0] of [[-0.16, 0.1, 0.13, 5.6], [0.18, -0.12, 0.1, 2.4], [0.1, 0.2, 0.09, 0.2]] as const) sweep(b, Array.from({ length: 8 }, (_, i): V => [x + Math.sin(a0 + i * 0.28) * r, WATERY + 0.002, z + Math.cos(a0 + i * 0.28) * r * 0.8]), circleSec(0.007, 4), () => FOAM, { up: [0, 1, 0], round: 0.3, scale: (t) => 0.2 + 0.8 * Math.sin(Math.PI * t) }); },
  },
  cast: { jarl: { person: jarl! }, weaver: { person: weaver! }, jarlb: { person: bare(jarl!, 0x6e3016, hair.under, SKIN) }, weaverb: { person: bare(weaver!, 0x9a6a24, hair.bun(), col(0xe8dfc8)) }, deer: { beast: CREATURES.reindeer, scale: 1.1 } },
  play(s, t) {
    s.part('ripple').scale(0, 0, 1 + 0.08 * Math.sin(t * 2.4)).scale(12.6, 13.4, 1.5).scale(14, 16, 0.67);
    for (const [name, side, lag] of [['jarl', -1, 0], ['weaver', 1, 0.6]] as const) {
      const seat: Point = [side * 0.27, 0.04], edge: Point = [side * 0.8, 0.12];
      // in at the edge they shed their clothes (the dressed one gives way to the bare one)
      s.actor(name).walk(0.3 + lag, 4 + lag, [s.entry(), [side * 0.9, 0.55], edge]).hop(4 + lag, 1).hide(4.3 + lag, 22 + lag)
        // out they creep, without a sound
        .hop(22.1 + lag, 1).pose('crouch', 22, 26).walk(23 + lag, 27.5 + lag, [[side * 0.9, 0.6], s.entry(1.5), s.entry()]);
      const wet = s.actor(`${name}b`).at(edge[0], edge[1], 0, 4.3 + lag).hop(4.3 + lag, 1).walk(4.3 + lag, 5.2 + lag, [seat]).look(0, 3, 5.2 + lag)
        .pose('sit', 5.2 + lag, 20.4 + lag, 0.06).say('heart', 6.6 + lag).say('music', 9 + lag).say('alarm', 11.6 + lag * 0.3).say('question', 16.5 + lag)
        .walk(20.6 + lag, 22 + lag, [edge]).hop(20.8 + lag, 1);
      wet.hide(0, 4.3 + lag).hide(22 + lag, 33);
    }
    const deer = s.actor('deer').walk(8.6, 11.6, [s.entry(), [0.04, -0.02 + 0.85]]).look(0, 0, 11.6).pose('eat', 11.8, 12.4).hop(12.6, 1).walk(12.6, 13.8, [[0, 0.02]]).look(0.25, 1, 14);
    deer.pose('sleep', 14.4, 27.4).say('heart', 15).say('sleep', 22).hop(27.6, 1).walk(27.8, 29, [[0, 0.85]]).pose('cheer', 29.2, 30).walk(30.2, 32.8, [s.entry()]);
    for (const k of [13.5, 13.9, 28.2]) { s.puff(0.25 * Math.sin(k * 9), 0.2, 0.2, k, 'splash'); s.sound('splash', k); }
    for (const k of [17.4, 19]) s.puff(0.08, 0.3, 0.24, k, 'wisp');
    s.sound('honk', 12); s.sound('gasp', 11.8); s.sound('bleat', 29.3);
  },
};

// ---------------------------------------------------------------------------------------------- sledging slope
const HI = 0.55, X0 = -0.9;
/** The snow hill along x: a back, a flat top, a long run down to the right. */
const rise = (x: number) => HI * smooth(-1.75, -0.95, x) * (1 - smooth(-0.75, 0.5, x));
/** Half its width at x: widest where it is highest, so its foot is a rounded, uneven outline with no straight edge. */
const half = (x: number) => (0.16 + 0.62 * Math.sqrt(Math.max(0, rise(x)) / HI)) * (1 + 0.06 * Math.sin(x * 7));
/** Rounded over the top and running out flat into the ground at the foot. */
const hill = (x: number, z: number) => rise(x) * (1 - smooth(0.08, half(x), Math.abs(z)));
function sled(b: Builder): void {
  const x = X0, y = HI + 0.006;
  for (const s of [-1, 1]) {
    sweep(b, [[x - 0.23, y, s * 0.085], [x + 0.17, y, s * 0.085], [x + 0.25, y + 0.025, s * 0.082], [x + 0.28, y + 0.085, s * 0.078], [x + 0.245, y + 0.115, s * 0.076]], circleSec(0.017, 5), () => mulc(OAK, 0.7), { up: [0, 0, 1], round: 0.6 });
    for (const dx of [-0.18, 0, 0.15]) rod(b, [x + dx, y, s * 0.085], [x + dx, y + 0.045, s * 0.075], 0.022, OAK);
  }
  // tall red side rails: upright, so the snow leaves them their colour
  for (const s of [-1, 1]) beam(b, [x - 0.21, y + 0.085, s * 0.105], [x + 0.2, y + 0.085, s * 0.105], 0.02, 0.055, 0.008, () => RED, { up: [0, 1, 0] });
  for (let k = 0; k < 6; k++) beam(b, [x - 0.18 + k * 0.07, y + 0.052, -0.11], [x - 0.18 + k * 0.07, y + 0.052, 0.11], 0.044, 0.018, 0.007, () => (k % 4 === 1 ? RED : mulc(OAK, k % 2 ? 1.2 : 1.05)), { up: [0, 1, 0] });
}
export const sledging: StoryProp = {
  id: 'sledging', label: 'Sledging slope', cells: 1, where: 'land', rest: [70, 160], length: 31, seasons: ['winter'], hours: [[9, 16]],
  icon: icon('M2 8l20 11H2zM9 7h6l2 4M8 7l2 3'),
  deck: (x, z) => (x > -1.75 && x < 0.5 && Math.abs(z) < half(x) ? hill(x, z) : undefined),
  build(b, { lod, season }) {
    const NX = lod === 2 ? 8 : lod ? 14 : 18, winter = season === 'winter';
    // across: fixed lines in the middle (the sled's tracks), the rest spread out to the foot
    const lines = lod === 2 ? [-1, -0.5, 0, 0.5, 1] : [-1, -0.82, -0.6, -0.36, -0.13, -0.06, 0, 0.06, 0.13, 0.36, 0.6, 0.82, 1], NZ = lines.length - 1;
    const at = (i: number, j: number): V => {
      const x = -1.75 + (i / NX) * 2.25, k = lines[j]!, w = half(x), inner = 0.13 * Math.min(1, w / 0.45);
      const z = lod === 2 ? k * w : Math.abs(k) <= 0.13 ? (k / 0.13) * inner : Math.sign(k) * (inner + (w - inner) * ((Math.abs(k) - 0.13) / 0.87));
      return [x, hill(x, z) - 0.006, z];
    };
    b.add(Array.from({ length: NX + 1 }, (_, i) => Array.from({ length: NZ + 1 }, (_, j) => at(i, j))),
      (i, j) => { const [x, , z] = at(i, j), run = Math.abs(Math.abs(z) - 0.1) < 0.045 && x > -0.9; return winter ? (run ? SNOWD : SNOW) : (run ? col(0x8a7a52) : col(0x8fa46a)); }, { out: [0, 1, 0] });
    // the deep drift at the bottom (over a rider's shoulders): one wind-blown bank, highest off centre, its foot ragged
    const M = lod === 2 ? 8 : lod ? 12 : 20, F = lod === 2 ? [0, 0.6, 1] : [0, 0.25, 0.5, 0.72, 0.88, 1];
    b.add(F.map((f) => Array.from({ length: M + 1 }, (_, j): V => {
      const a = ((j % M) / M) * TAU, R = 0.4 * (1 + 0.16 * Math.sin(a * 2 + 1) + 0.1 * Math.sin(a * 5)), x = 0.93 + Math.sin(a) * R * f * 1.05 - 0.05 * (1 - f), z = -0.01 + Math.cos(a) * R * f * 0.85;
      return [x, f === 1 ? -0.006 : 0.34 * (1 - f * f) ** 0.8 * (1 + 0.14 * Math.sin(x * 17 + z * 5) * Math.sin(z * 13)), z];
    })), () => (winter ? SNOW : STRAW), { out: [0, 1, 0] });
    // red-capped marker poles down the run, and a flag at the top
    if (lod === 0) for (const x of [-0.5, 0.2]) for (const d of [-0.36, 0.36]) { const y = hill(x, d); rod(b, [x, y - 0.03, d], [x, y + 0.19, d], 0.03, STICK); rod(b, [x, y + 0.17, d], [x, y + 0.25, d], 0.045, RED, 0.8); }
    rod(b, [-1.08, 0.4, -0.27], [-1.08, 1.0, -0.27], 0.035, STICK);
    beam(b, [-1.07, 0.9, -0.27], [-0.72, 0.86, -0.27], 0.014, 0.18, 0.006, () => RED, { scale: (t) => 1 - 0.8 * t });
  },
  moving: { sled },
  cast: { jarl: { person: jarl! }, weaver: { person: weaver! }, kid: { person: child! }, seer: { person: seer! } },
  play(s, t) {
    const e = s.entry(), zr = e[1] < -0.5 ? -0.8 : 0.8;
    const climb: Point[] = e[0] < -1 ? [e, [-1.7, 0]] : [e, [1.3, zr], [-1.6, zr], [-1.7, 0]];
    // down the run, faster and faster, and into the drift
    const u = Math.max(0, Math.min(1, (t - 11) / 2.4)), x = X0 + u * u * 1.7, slope = Math.atan2(rise(x + 0.12) - rise(x - 0.12), 0.24);
    s.part('sled').move(0, 0, x - X0, rise(x) - HI, 0).turn(0, 0, 0, 0, slope * (1 - smooth(0.9, 1, u))).hide(13.5, 27);
    const riders: [string, number, Point, number][] = [['kid', 0.13, [1.02, 0.12], 0], ['weaver', 0.005, [0.72, 0.02], 0.35], ['jarl', -0.13, [0.92, -0.14], 0.7]];
    riders.forEach(([name, dx, pop, lag], i) => {
      const a = s.actor(name).walk(0.2 + i * 1.1, 7 + i * 1.1, [...climb, [X0 + dx, 0]]).look(2, 0, 7 + i * 1.1).say('happy', 8.6 + i * 0.3);
      a.ride('sled', 9.6 + lag * 0.5, 13.4, [X0 + dx, HI + 0.05, 0]).pose('sit', 9.4 + lag * 0.5, 13.4).say('alarm', 11.6 + lag);
      // gone in the snow; up come the heads, then off they all go
      a.hide(13.4, 16 + lag);
      if (t >= 16 + lag) a.at(pop[0], pop[1], 0, 16 + lag).lift(0, 0.01, -0.22).lift(16 + lag, 16.4 + lag, 0.02).say(i ? 'happy' : 'music', 17.4 + lag).look(1.14, 0, 20).say('question', 22.2 + lag)
        .lift(24, 24.6, 0).walk(24.4 + lag, 30.4, [[pop[0], 0.6], s.entry()]);
    });
    const old = s.actor('seer').at(1.14, 0.06, 0, 19.4).lift(0, 0.01, -0.25).lift(19.6, 20.2, 0.05).say('question', 20.6).say('angry', 23).lift(25, 25.5, 0).walk(25.6, 30.8, [[1.2, 0.6], s.entry()]);
    old.look(0.8, 0, 21.4).hide(0, 19.4);
    for (const k of [13.3, 13.5]) s.puff(x, 0.2, 0, k, 'dust');
    for (const [px, k] of [[1.02, 16], [0.72, 16.35], [0.92, 16.7], [1.14, 19.6]] as const) { s.puff(px, 0.25, 0, k, 'dust'); s.sound('pop', k); }
    s.sound('whoosh', 11); s.sound('thud', 13.4); s.sound('cheer', 11.4);
  },
};
