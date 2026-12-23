// Frostfjord's snow story props (R15 #228): snowman, steaming pool, sledging slope.
import { CREATURES } from '../creatures';
import { beam, blob, circleSec, col, mulc, smooth, sweep, type Builder, type V } from '../geo';
import type { Character } from '../people';
import type { Point, StoryProp } from '../stories';
import { ball, rod, icon, TAU } from '../wildwood/storykit';
import { frostCast } from './cast';

const SNOW = col(0xeaf1f7), SNOWD = col(0xc9d8e6), COAL = col(0x22222a), CARROT = col(0xee7a1e), LEAF = col(0x4e7a3a), RED = col(0xb8382c), WOAD = col(0x2e4a78), STICK = col(0x5a3e2a);
const STRAW = col(0xd8b458), STRAWD = col(0xb08a3a), SACK = col(0xc7ac7e), OAK = col(0x7a5434), STONE = col(0x8c8678), MOSS = col(0x66784a), WARM = col(0x6fc4c4), FOAM = col(0xbfe8e4), IRON = col(0x5a626c);
const [jarl, child, , , weaver, , , seer] = frostCast as readonly Character[] as Character[];
const child2: Character = { ...child!, name: 'child in red', top: () => col(0xa8362c), hairColour: col(0x6a3a22) };

/**
 * Open water that the winter snow leaves dark: close rings of upright ribbon, so no face looks at the sky (the season whitens those).
 * From the play pitch each ring hides the gap behind it.
 */
export function openWater(b: Builder, [x, y, z]: V, rx: number, rz: number, h: number, n: number, cols: number, colour: (k: number) => ReturnType<typeof col>): void {
  for (let k = 1; k <= n; k++) {
    const r = k / n;
    b.add([0, h].map((up) => Array.from({ length: cols + 1 }, (_, j): V => [x + Math.sin((j / cols) * TAU) * rx * r, y + up, z + Math.cos((j / cols) * TAU) * rz * r])), () => colour(k), { inside: [x, y + h / 2, z] });
  }
}

// ---------------------------------------------------------------------------------------------- snowman
// The moving parts are not told the season: `build` (which runs first) notes it for them. Every snowman of a town shares it.
let summer = false;
const HEAD: V = [0, 0.47, 0];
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
    if (!summer) blob(b, [0, 0.004, 0], [0.42, 0.018, 0.4], () => SNOW, { rows: 3, cols: 14 });
    // far off the moving parts are not drawn: a plain snowman stands in
    if (lod === 2) for (const [y, r] of [[0.12, 0.155], [0.29, 0.11], [0.45, 0.09]] as const) blob(b, [0, y, 0], [r, r * 0.9, r], () => (summer ? STRAW : SNOW), { rows: 3, cols: 6 });
    // the raven's post
    rod(b, [0.66, -0.02, -0.22], [0.66, 0.34, -0.22], 0.07, STICK, 0.8);
    ball(b, [0.66, 0.34, -0.22], [0.075, 0.028, 0.075], summer ? mulc(STICK, 1.4) : SNOW, 3, 8);
  },
  moving: {
    base(b) {
      if (summer) { rod(b, [0, -0.02, 0], [0, 0.3, 0], 0.06, STICK); straw(b, 0.02, 0.05, 0.17, 0.22, 36); }
      else blob(b, [0, 0.12, 0], [0.155, 0.135, 0.15], (_i, j) => (j % 7 === 0 ? SNOWD : SNOW), { rows: 7, cols: 13 });
    },
    mid(b) {
      if (summer) { blob(b, [0, 0.29, 0], [0.085, 0.1, 0.075], () => STRAWD, { rows: 8, cols: 16 }); straw(b, 0.22, 0.05, 0.115, 0.14, 24); }
      else blob(b, [0, 0.29, 0], [0.112, 0.105, 0.108], () => SNOW, { rows: 6, cols: 11 });
      for (const s of [-1, 1]) { rod(b, [s * 0.08, 0.31, 0], [s * 0.25, 0.38, 0.02], 0.024, STICK, 0.6); rod(b, [s * 0.19, 0.355, 0.01], [s * 0.225, 0.43, 0.02], 0.014, STICK, 0.6); if (summer) for (const d of [-1, 0, 1]) rod(b, [s * 0.24, 0.375, 0.02], [s * 0.31, 0.375 + d * 0.035, 0.03], 0.012, STRAW); }
      for (const y of [0.33, 0.285, 0.24]) ball(b, [0, y, 0.108 - Math.abs(y - 0.29) * 0.12], 0.016, COAL, 3, 6);
      sweep(b, Array.from({ length: 13 }, (_, i): V => { const a = (i / 12) * TAU; return [Math.sin(a) * 0.082, 0.382, Math.cos(a) * 0.08]; }), circleSec(0.026, 6), (t) => (Math.floor(t * 12) % 3 ? RED : mulc(RED, 1.35)), { up: [0, 1, 0], round: 0.4 });
      beam(b, [0.045, 0.38, 0.085], [0.085, 0.27, 0.125], 0.046, 0.016, 0.008, (t) => (t > 0.8 ? mulc(RED, 1.35) : RED), { up: [0, 0, 1] });
    },
    head(b) {
      const [x, y, z] = HEAD;
      blob(b, [x, y, z], [0.09, 0.086, 0.088], () => (summer ? SACK : SNOW), { rows: 6, cols: 11 });
      for (const s of [-1, 1]) ball(b, [s * 0.033, y + 0.02, 0.08], 0.015, COAL, 3, 6);
      for (let k = -2; k <= 2; k++) ball(b, [k * 0.019, y - 0.035 + k * k * 0.004, 0.08 - Math.abs(k) * 0.006], 0.0075, COAL, 2, 4);
      // a woollen cap with a bobble
      blob(b, [x, y + 0.062, z - 0.004], [0.08, 0.05, 0.078], (i) => (i < 4 ? mulc(WOAD, 1.5) : WOAD), { rows: 5, cols: 10 });
      ball(b, [x, y + 0.12, z - 0.004], 0.028, SNOW, 3, 7);
    },
    nose: (b) => carrot(b, [0, HEAD[1], 0.078], 0.085, 0.022),
    big: (b) => carrot(b, [0, HEAD[1], 0.078], 0.26, 0.048),
  },
  cast: {
    kid: { person: child! }, kid2: { person: child2 },
    raven: { beast: CREATURES.raven, scale: 1.15 }, flyer: { beast: CREATURES['raven-flying'], scale: 1.15 },
    carrot: { thing: (b) => carrot(b, [0, 0, 0], 0.24, 0.046) },
  },
  play(s, t) {
    const sx = Math.sign(s.entry()[0]) || 1;
    // the head tumbles off; the children roll it about and heave it back up
    for (const p of ['head', 'nose']) s.part(p).move(0.6, 1.3, sx * 0.3, -0.38, 0.22).move(7.2, 8.6, -sx * 0.14, 0, 0.04).move(9.8, 11.4, -sx * 0.16, 0.38, -0.26);
    s.part('head').turn(0.6, 1.3, 0, 0, -sx * 0.5).turn(9.8, 11.4, 0, 0, sx * 0.5);
    s.puff(sx * 0.3, 0.1, 0.25, 1.25, 'dust'); s.sound('thud', 1.2);
    const kids: [string, number, number, Point][] = [['kid', sx, 0, [sx * 0.27, 0.06]], ['kid2', -sx, 0.5, [-sx * 0.27, 0.06]]];
    for (const [name, side, lag, home] of kids) {
      const a = s.actor(name).walk(1.4 + lag, 5.6 + lag, [s.entry(), [side * 0.6, 0.5], name === 'kid' ? [sx * 0.52, 0.26] : [sx * 0.1, 0.34]]);
      a.look(sx * 0.3, 0.22, 5.6 + lag).say(lag ? 'question' : 'alarm', 6).pose('crouch', 7, 9.2).walk(9.2, 9.9, [home]).look(0, 0, 9.9).pose('reach', 9.9, 12.2).pose('cheer', 12.8, 15.4).hop(13, 3).say('happy', 13 + lag);
      a.say('alarm', 19.6 + lag * 0.4).pose('point', 20.2, 22.4);
    }
    // the raven: down to the nose, off to its post with it
    const fly = s.actor('flyer').hide(0, 14.6).lift(0, 0.01, 1.1).walk(14.6, 17.4, [s.entry(), [0, 0.5], [0, 0.2]]).look(0, 0, 17.4).lift(14.8, 17.4, 0.4);
    fly.walk(19, 20.4, [[0.45, 0.15], [0.66, -0.22]]).lift(19, 19.6, 0.7).lift(19.8, 20.4, 0.37).hide(20.4, 30);
    fly.walk(30, 33.4, [s.entry()]).lift(30, 31.6, 1.2).hide(0, 14.6);
    const perch = s.actor('raven').at(0.66, -0.22, -0.5, 20.4).hide(0, 20.4).lift(0, 0.01, 0.37).hide(30, 34);
    perch.look(0, 0.3, 22).hop(21, 1).say('happy', 21.2).pose('eat', 23, 24.2).say('question', 28.4);
    const nose = s.part('nose');
    if (t >= 18.2 && t < 20.4) nose.follow('flyer', 18.2, 20.4, [0, 0.11, 0.135]);
    else if (t >= 20.4 && t < 30) nose.follow('raven', 20.4, 30, [0, 0.11, 0.135]);
    else if (t >= 30) nose.follow('flyer', 30, 34, [0, 0.11, 0.135]);
    s.sound('chatter', 17.8); s.sound('gasp', 19.6); s.sound('chatter', 21.2);
    // and they fetch a far bigger one
    const k = s.actor('kid').walk(22.6, 24, [s.entry(1.5), s.entry()]).walk(24.6, 27, [s.entry(), [sx * 0.6, 0.45], [sx * 0.04, 0.36]]).look(0, 0, 27).pose('reach', 27.1, 28.6).pose('cheer', 28.8, 31.4).say('music', 29);
    if (t >= 24.6 && t < 28) k.hold('carrot', 24.6, 28);
    s.actor('carrot').hide(0, 34);
    s.actor('kid2').pose('cheer', 28.8, 31.4).hop(28.9, 2);
    s.part('big').hide(0, 28);
    s.sound('cheer', 13); s.sound('cheer', 28.8);
  },
};

// ---------------------------------------------------------------------------------------------- steaming pool
const WATERY = 0.1;
function steam(s: Parameters<NonNullable<StoryProp['idle']>>[0], t: number): void {
  for (let k = Math.floor(t / 0.55), i = 0; i < 4 && k >= 0; i++, k--) s.puff(0.3 * Math.sin(k * 2.4), WATERY + 0.06, 0.22 * Math.cos(k * 1.7), k * 0.55, 'smoke');
}
export const pool: StoryProp = {
  id: 'hotpool', label: 'Steaming pool', cells: 1, where: 'land', near: 'rock', rest: [70, 160], length: 33, weather: ['clear', 'snow'],
  icon: icon('M3 15c0 7 18 7 18 0M3 15c0-3 18-3 18 0M8 3c-2 3 2 4 0 7M14 3c-2 3 2 4 0 7'),
  build(b, { lod }) {
    openWater(b, [0, WATERY - 0.045, 0], 0.55, 0.46, 0.045, lod === 2 ? 4 : lod ? 6 : 9, lod === 2 ? 8 : lod ? 12 : 18, (k) => (k % 4 === 0 ? FOAM : WARM));
    // a rim of rounded stones, mossy here and there, with the tall ones at the back
    const n = lod === 2 ? 8 : 14;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU, back = smooth(0.2, -0.8, Math.cos(a)), r = (lod === 2 ? 0.17 : 0.105) + 0.022 * ((k * 7) % 3), h = 0.075 + 0.02 * (k % 2) + back * 0.13;
      blob(b, [Math.sin(a) * 0.58, h * 0.4, Math.cos(a) * 0.49], [r, h, r * 0.9], (i) => (k % 4 === 0 && i > 5 ? MOSS : mulc(STONE, 0.84 + 0.1 * (k % 3))), { rows: lod === 2 ? 3 : lod ? 4 : 5, cols: lod === 2 ? 6 : lod ? 7 : 9, rot: a });
    }
    // a bucket and folded cloths by the water
    if (lod === 2) return;
    sweep(b, [[0.72, 0, 0.28], [0.72, 0.1, 0.28]], circleSec(0.065, 10), () => OAK, { up: [1, 0, 0], round: 0.2, scale: (t) => 0.85 + 0.15 * t });
    sweep(b, [[0.72, 0.055, 0.28], [0.72, 0.07, 0.28]], circleSec(0.068, 10), () => IRON, { up: [1, 0, 0], round: 0.3 });
    for (const [y, c] of [[0.015, RED], [0.038, col(0xe8dfc8)], [0.06, WOAD]] as const) beam(b, [-0.8, y, 0.18], [-0.64, y, 0.27], 0.11, 0.024, 0.01, () => c, { up: [0, 1, 0] });
  },
  idle: steam,
  moving: { ripple(b) { for (const r of [0.14, 0.26]) sweep(b, Array.from({ length: 17 }, (_, i): V => [Math.sin((i / 16) * TAU) * r, WATERY + 0.002, Math.cos((i / 16) * TAU) * r * 0.82]), circleSec(0.006, 4), () => FOAM, { up: [0, 1, 0], round: 0.3 }); } },
  cast: { jarl: { person: jarl! }, weaver: { person: weaver! }, deer: { beast: CREATURES.reindeer, scale: 1.1 } },
  play(s, t) {
    s.part('ripple').scale(0, 0, 1 + 0.12 * Math.sin(t * 2.4)).scale(12.6, 13.4, 1.5).scale(14, 16, 0.67);
    for (const [name, side, lag] of [['jarl', -1, 0], ['weaver', 1, 0.6]] as const) {
      const seat: Point = [side * 0.3, -0.04], edge: Point = [side * 0.8, 0.12];
      s.actor(name).walk(0.3 + lag, 4 + lag, [s.entry(), [side * 0.9, 0.55], edge]).hop(4 + lag, 1).walk(4 + lag, 4.8 + lag, [seat]).look(0, 0.25, 4.8 + lag)
        .pose('sit', 5 + lag, 20.4 + lag, 0.07).say('heart', 6.6 + lag).say('music', 9 + lag).say('alarm', 11.6 + lag * 0.3).say('question', 16.5 + lag)
        // out they creep, without a sound
        .walk(20.6 + lag, 22.4 + lag, [edge]).hop(20.8 + lag, 1).pose('crouch', 21.6, 26).walk(23 + lag, 27.5 + lag, [[side * 0.9, 0.6], s.entry(1.5), s.entry()]);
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
/** The snow hill along x: a steep back, a flat top, a long run down to the right. */
const rise = (x: number) => HI * smooth(-1.45, -1.0, x) * (1 - smooth(-0.75, 0.45, x));
const hill = (x: number, z: number) => rise(x) * (1 - smooth(0.2, 0.44, Math.abs(z)));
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
  deck: (x, z) => (x > -1.45 && x < 0.45 && Math.abs(z) < 0.44 ? hill(x, z) : undefined),
  build(b, { lod, season }) {
    const NX = lod === 2 ? 8 : lod ? 14 : 18, NZ = lod === 2 ? 4 : lod ? 6 : 8, winter = season === 'winter';
    const at = (i: number, j: number): V => { const x = -1.45 + (i / NX) * 1.9, z = (j / NZ - 0.5) * 0.9; return [x, hill(x, z) - 0.006, z]; };
    b.add(Array.from({ length: NX + 1 }, (_, i) => Array.from({ length: NZ + 1 }, (_, j) => at(i, j))),
      (i, j) => { const [x, , z] = at(i, j), run = Math.abs(Math.abs(z) - 0.1) < 0.05 && x > -0.9; return winter ? (run ? SNOWD : SNOW) : (run ? col(0x8a7a52) : col(0x8fa46a)); }, { out: [0, 1, 0] });
    // the deep drift at the bottom (over a rider's shoulders)
    const heaps = [[0.86, -0.02, 0.4, 0.3], [1.08, 0.16, 0.22, 0.2], [0.74, -0.24, 0.2, 0.17], [1.1, -0.16, 0.2, 0.15]] as const;
    for (const [x, z, r, h] of lod === 2 ? heaps.slice(0, 2) : heaps) blob(b, [x, 0.01, z], [r, h, r * 0.85], () => (winter ? SNOW : STRAW), { rows: lod === 2 ? 3 : lod ? 4 : 5, cols: lod === 2 ? 7 : lod ? 9 : 12 });
    // red-capped marker poles down the run, and a flag at the top
    if (lod === 0) for (const x of [-0.5, 0.2]) for (const d of [-0.36, 0.36]) { const y = hill(x, d); rod(b, [x, y - 0.03, d], [x, y + 0.19, d], 0.03, STICK); rod(b, [x, y + 0.17, d], [x, y + 0.25, d], 0.045, RED, 0.8); }
    rod(b, [-1.08, 0.4, -0.27], [-1.08, 1.0, -0.27], 0.035, STICK);
    beam(b, [-1.07, 0.9, -0.27], [-0.72, 0.86, -0.27], 0.014, 0.18, 0.006, () => RED, { scale: (t) => 1 - 0.8 * t });
  },
  moving: { sled },
  cast: { jarl: { person: jarl! }, weaver: { person: weaver! }, kid: { person: child! }, seer: { person: seer! } },
  play(s, t) {
    const e = s.entry(), zr = e[1] < -0.5 ? -0.65 : 0.65;
    const climb: Point[] = e[0] < -1 ? [e, [-1.45, 0]] : [e, [1.3, zr], [-1.45, zr], [-1.45, 0]];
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
