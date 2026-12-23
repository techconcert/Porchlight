// Frostfjord's five story props (R15 #228), in the order of the island codes: ice fishing hole, snowman, steaming pool, feast table, sledging slope.
import { CREATURES } from '../creatures';
import { beam, blob, circleSec, col, mulc, sweep, type Builder, type V } from '../geo';
import type { Character } from '../people';
import type { Point, StoryKit, StoryProp } from '../stories';
import { ball, rod, icon, TAU } from '../wildwood/storykit';
import { frostCast } from './cast';
import { grown, pool, sledging, snowman } from './storysnow';

const ICE = col(0xb9d8e8), SNOW = col(0xeaf1f7), WATER = col(0x123a62), SHINE = col(0x4f8cc0), SHARD = col(0xd4ecf8), OAK = col(0x7a5434), OAKD = col(0x4c3424), PALE = col(0xc9a878), IRON = col(0x5a626c);
const FISH = col(0x7fa6b8), BELLY = col(0xf0ead8), ROAST = col(0xa85a24), GLAZE = col(0xd9842c), BONE = col(0xf2e8d0), HORN = col(0xe8d8b0), BRONZE = col(0xd9a441), RED = col(0xd0201a), GREEN = col(0x3f9a22), BLUE = col(0x1c5aa8), APPLE = col(0xc81e1e), CHEESE = col(0xf8bc10), BREAD = col(0xd9861a), CLOTH = col(0xe8dfc8), STONE = col(0x8c8678);
const [jarl, , shieldBearer, shipwright, weaver, , fishDrier] = frostCast as readonly Character[] as Character[];

// ---------------------------------------------------------------------------------------------- ice fishing hole
const HOLE: Point = [0, 0.22], STOOL: Point = [0, -0.4], BUCKET: Point = [0.48, -0.28];
function stool(b: Builder, x: number, z: number, lod: number): void {
  for (let k = 0; k < (lod === 2 ? 0 : 3); k++) { const a = (k / 3) * TAU + 0.5; rod(b, [x + Math.sin(a) * 0.085, -0.01, z + Math.cos(a) * 0.085], [x + Math.sin(a) * 0.04, 0.1, z + Math.cos(a) * 0.04], 0.03, OAKD); }
  ball(b, [x, 0.105, z], [0.095, 0.022, 0.095], OAK, lod === 2 ? 2 : lod ? 3 : 4, lod === 2 ? 6 : lod ? 8 : 12);
}
/** A plump cod lying along x, its middle at c. */
function cod(b: Builder, [x, y, z]: V, s: number, lod: number): void {
  sweep(b, Array.from({ length: 7 }, (_, i): V => [x + (i / 6 - 0.5) * 0.24 * s, y, z]), circleSec(0.05 * s, lod ? 7 : 14), (_t, _m, p) => (p[1] < y - 0.012 * s ? BELLY : FISH), { up: [0, 1, 0], round: 0.9, scale: (t) => 0.28 + 0.8 * Math.sin(Math.PI * Math.min(0.92, 0.1 + t * 0.85)) ** 0.8 });
  for (const d of [-1, 1]) rod(b, [x - 0.11 * s, y, z], [x - 0.18 * s, y + d * 0.05 * s, z], 0.028 * s, mulc(FISH, 0.75), 0.4);
  rod(b, [x, y + 0.042 * s, z], [x - 0.035 * s, y + 0.072 * s, z], 0.02 * s, mulc(FISH, 0.75), 0.4);
  for (const d of [-1, 1]) { ball(b, [x + 0.078 * s, y + 0.012 * s, z + d * 0.034 * s], 0.012 * s, BELLY, 4, 8); ball(b, [x + 0.08 * s, y + 0.012 * s, z + d * 0.043 * s], 0.006 * s, OAKD, 3, 6); }
}
const fishing: StoryProp = {
  id: 'icefishing', label: 'Ice fishing', cells: 1, where: 'edge', rest: [70, 160], length: 31, hours: [[8, 17]], seasons: ['winter'],
  icon: icon('M3 18h18M7 18a5 2 0 0 0 10 0M4 4l12 3v9M16 14c-2 0-2 3 0 3'),
  build(b, { lod, season }) {
    const [hx, hz] = HOLE, winter = season === 'winter';
    // a round frozen pool with a snowy rim (winter), or a rock pool among pebbles (the rest of the year)
    if (winter) {
      blob(b, [hx, 0.002, hz], [0.8, 0.022, 0.68], (_i, j) => mulc(ICE, j % 5 === 0 ? 1.07 : 1), { rows: lod === 2 ? 2 : lod ? 3 : 4, cols: lod === 2 ? 10 : lod ? 14 : 20 });
      for (const [a, r] of lod === 2 ? [] : [[2.2, 0.19], [2.6, 0.13], [3.9, 0.17], [4.6, 0.11]] as const) ball(b, [hx + Math.sin(a) * 0.82, 0.006, hz + Math.cos(a) * 0.7], [r * 1.25, r * 0.5, r], SNOW, lod ? 3 : 4, lod ? 6 : 9);
    }
    // the hole: plain deep water with a slight shine, in a rim of broken ice
    blob(b, [hx, 0.026, hz], [0.33, 0.008, 0.29], () => WATER, { rows: lod === 2 ? 2 : 3, cols: lod === 2 ? 8 : lod ? 12 : 18 });
    for (const [r, a0, w] of lod === 2 ? [] : [[0.21, 3.5, 0.014], [0.15, 3.9, 0.008]] as const) sweep(b, Array.from({ length: 6 }, (_, i): V => { const a = a0 + i * 0.2; return [hx + Math.sin(a) * r, 0.036, hz + Math.cos(a) * r * 0.85]; }), circleSec(w, 4), () => SHINE, { up: [0, 1, 0], round: 0.6, scale: (t) => 0.2 + 0.8 * Math.sin(Math.PI * t) });
    const lip = lod === 2 ? 7 : 13;
    for (let k = 0; k < lip; k++) {
      const a = (k / lip) * TAU + 0.12 * Math.sin(k * 3.7), j = 0.8 + 0.45 * (((k * 5) % 7) / 6), c = winter ? (k % 3 ? SHARD : SNOW) : mulc(STONE, 0.85 + 0.12 * (k % 3));
      blob(b, [hx + Math.sin(a) * 0.35, 0.025, hz + Math.cos(a) * 0.31], [0.085 * j, 0.032 * j, 0.052 * j], () => c, { rows: lod === 2 ? 2 : 3, cols: lod === 2 ? 4 : lod ? 5 : 6, rot: a + 0.5 * Math.sin(k * 2.3) });
    }
    stool(b, STOOL[0], STOOL[1], lod);
    // a bucket with two tails sticking out
    if (lod === 2) return;
    const [bx, bz] = BUCKET;
    grown(b, 1.3, [bx, 0, bz], () => {
      sweep(b, [[bx, 0, bz], [bx, 0.13, bz]], circleSec(0.075, lod ? 8 : 10), (_t, m) => mulc(OAK, m % 3 ? 1 : 0.8), { up: [1, 0, 0], round: 0.2, scale: (t) => 0.85 + 0.15 * t });
      for (const y of [0.03, 0.11]) sweep(b, [[bx, y, bz], [bx, y + 0.014, bz]], circleSec(0.079, lod ? 6 : 10), () => IRON, { up: [1, 0, 0], round: 0.3 });
      blob(b, [bx, 0.13, bz], [0.062, 0.006, 0.062], () => mulc(OAKD, 0.5), { rows: 2, cols: 8 });
      for (const d of [-1, 1]) for (const e of [-1, 1]) rod(b, [bx + d * 0.025, 0.12, bz], [bx + d * 0.025 + e * 0.028, 0.21, bz + d * 0.015], 0.026, mulc(FISH, 0.9), 0.3);
    });
  },
  moving: {
    fish: (b) => cod(b, [HOLE[0], 0.06, HOLE[1]], 2.2, 0),
  },
  cast: {
    fisher: { person: fishDrier!, coat: 0 }, seal: { beast: CREATURES.seal, scale: 2.1 },
    rod: { thing: (b) => { rod(b, [0, 0, -0.03], [0, 0.13, 0.27], 0.022, OAK, 0.5); rod(b, [0, 0.13, 0.27], [0, -0.1, 0.34], 0.005, CLOTH); } },
    flipL: { thing: (b) => grown(b, 1.3, [0, 0, 0], () => flipper(b)) }, flipR: { thing: (b) => grown(b, 1.3, [0, 0, 0], () => flipper(b)) },
  },
  play(s, t) {
    const [hx, hz] = HOLE, seat: Point = [STOOL[0], STOOL[1]], back: Point = [-0.08, -0.62];
    s.actor('fisher').walk(0.2, 3.6, [s.entry(), [s.entry(1)[0] * 0.8, -0.6], seat]).look(hx, hz, 3.6).pose('sit', 3.8, 9, 0.11).say('sleep', 6).say('alarm', 9)
      // the big pull
      .pose('crouch', 9.2, 10.4).pose('reach', 10.2, 16).hop(9.3, 1).hop(11.8, 2).say('happy', 13.6)
      .walk(16.6, 17.1, [back]).look(hx, hz, 17.1).pose('fall', 17.2, 19.6).say('angry', 20.4).pose('point', 21, 24).say('question', 25.6).walk(27.6, 30.8, [s.entry(1.3), s.entry()]);
    s.actor('rod').hide(0, 31);
    if (t > 4 && t < 17.2) s.actor('fisher').hold('rod', 4, 17.2);
    // the fish: out of the hole, held high and wriggling, then in the seal's mouth
    const fish = s.part('fish').hide(0, 11.6).move(11.6, 12.8, 0, 0.4, 0.02).move(15.8, 16.8, -0.3, 0.02, -0.1);
    if (t > 12.8 && t < 16) fish.turn(0, 0, 0, 0, 0.35 * Math.sin(t * 11));
    fish.follow('seal', 17, 22.5, [0, 0.31, 0.28]).hide(22.5, 31);
    // the seal comes up through the hole, takes the fish, claps and dives
    s.actor('seal').at(hx, hz, 0.35, 15.4).hide(0, 15.4).lift(0, 0.01, -0.62).lift(15.6, 17, 0.02).pose('eat', 22, 23.4).say('heart', 19.4).lift(25, 26.4, -0.62).hide(26.6, 31);
    const clap = t > 18.2 && t < 21.8 ? Math.abs(Math.sin((t - 18.2) * 7)) : 1, y = t > 18 && t < 22 ? 0.19 : 0.13, x = 0.022 + 0.09 * clap;
    s.actor('flipL').ride('seal', 15.4, 26.6, [-x, y, 0.175]);
    s.actor('flipR').ride('seal', 15.4, 26.6, [x, y, 0.175]);
    for (const k of [15.6, 25.6]) s.puff(hx, 0.08, hz, k, 'splash');
    for (let k = 18.45; k < 21.6; k += 0.9) { s.puff(hx + 0.02, 0.34, hz + 0.2, k, 'spark'); s.sound('pop', k); }
    s.sound('splash', 11.8); s.sound('splash', 15.6); s.sound('honk', 18); s.sound('splash', 25.6);
  },
};
/** A seal's fore flipper, flat side to the other. */
function flipper(b: Builder): void {
  blob(b, [0, 0, 0.012], [0.022, 0.042, 0.072], () => col(0x56616f), { rows: 7, cols: 12, tilt: [0, 0.35, 0.94] });
}

// ---------------------------------------------------------------------------------------------- feast table
const TOP = 0.21, BENCH = 0.11, ROASTAT: V = [0, TOP, 0.07];
/** A golden roast on its board, centred on the board's foot. */
function roast(b: Builder, lod: number): void {
  blob(b, [0, 0.075, 0], [0.13, 0.072, 0.085], (i) => (i < 4 ? GLAZE : ROAST), { rows: lod ? 4 : 6, cols: lod ? 8 : 12 });
  for (const d of [-1, 1]) { rod(b, [d * 0.09, 0.085, 0], [d * 0.185, 0.13, 0], 0.032, BONE, 0.8); ball(b, [d * 0.19, 0.133, 0], 0.024, BONE, 3, 6); ball(b, [d * 0.115, 0.093, 0], [0.04, 0.038, 0.044], ROAST, 3, 7); }
}
function board(b: Builder, x0: number, x1: number, y: number, z: number, w: number, lod: number): void {
  if (lod === 2) { beam(b, [x0, y - 0.018, z], [x1, y - 0.018, z], w, 0.036, 0.012, () => OAK, { up: [0, 1, 0] }); return; }
  for (let k = 0; k < 3; k++) { const dz = (k - 1) * (w / 3); beam(b, [x0, y - 0.018, z + dz], [x1 - 0.012 * k, y - 0.018, z + dz], w / 3 - 0.004, 0.036, 0.012, (t, m) => mulc(OAK, (k === 1 ? 1.12 : 0.98) * (m % 4 === 0 ? 0.85 : 1) * (1 + 0.07 * Math.sin(t * 31 + k * 2))), { up: [0, 1, 0] }); }
  if (lod === 0) for (const x of [x0, x1]) for (let k = 0; k < 3; k++) ball(b, [x, y - 0.018, z + (k - 1) * (w / 3)], [0.006, 0.012, w / 9], PALE, 2, 5);
}
const feast: StoryProp = {
  id: 'feast', label: 'Feast table', cells: 1, where: 'land', near: 'home', face: 'away', rest: [70, 160], length: 36, hours: [[17, 23]],
  icon: icon('M2 12h20M5 12v8M19 12v8M8 12a4 3 0 0 1 8 0M4 4c0 4 2 5 5 5'),
  build(b, { lod }) {
    board(b, -0.62, 0.62, TOP, 0, 0.3, lod);
    for (const x of lod === 2 ? [] : [-0.45, 0.45]) { for (const z of [-0.11, 0.11]) rod(b, [x, -0.01, z * 1.25], [x, TOP - 0.02, z * 0.7], 0.05, OAKD); rod(b, [x, 0.07, -0.1], [x, 0.07, 0.1], 0.03, OAKD); }
    board(b, -0.6, 0.6, BENCH, -0.28, 0.13, lod);
    for (const x of lod === 2 ? [-0.45] : [-0.45, 0.45]) rod(b, [x, -0.01, -0.28], [x, BENCH - 0.02, -0.28], 0.06, OAKD);
    for (const s of [-1, 1]) { stool(b, s * 0.82, 0, lod); }
    // a broad red runner, then food in strong colours: loaves, a cheese, apples, cabbages, bowls and a blue jug
    beam(b, [-0.57, TOP + 0.005, -0.01], [0.57, TOP + 0.005, -0.01], 0.19, 0.012, 0.004, () => RED, { up: [0, 1, 0] });
    for (const d of [-1, 1]) beam(b, [d * 0.615, TOP + 0.005, -0.01], [d * 0.63, TOP - 0.1, -0.01], 0.19, 0.012, 0.004, () => RED, { up: [1, 0, 0] });
    if (lod === 2) return;
    for (const [x, z] of [[-0.42, 0.05], [0.34, -0.08]] as const) ball(b, [x, TOP + 0.045, z], [0.1, 0.05, 0.065], BREAD, lod ? 3 : 4, lod ? 7 : 9);
    blob(b, [0.45, TOP + 0.035, 0.07], [0.078, 0.045, 0.078], () => CHEESE, { rows: 4, cols: 9 });
    for (const [x, y, z] of [[-0.25, 0, 0.09], [-0.18, 0, 0.11], [-0.215, 0.05, 0.1]] as const) ball(b, [x, TOP + 0.038 + y, z], 0.038, APPLE, 3, 6);
    for (const [x, z] of [[-0.28, -0.08], [0.24, 0.08]] as const) ball(b, [x, TOP + 0.045, z], [0.058, 0.05, 0.058], GREEN, 3, 7);
    for (const [x, z] of [[-0.52, -0.05], [0.53, -0.05]] as const) { ball(b, [x, TOP + 0.022, z], [0.048, 0.026, 0.048], BLUE, 2, 7); ball(b, [x, TOP + 0.043, z], [0.035, 0.01, 0.035], CHEESE, 2, 6); }
    sweep(b, [[0.15, TOP, -0.09], [0.15, TOP + 0.09, -0.09], [0.15, TOP + 0.16, -0.09]], circleSec(0.052, lod ? 6 : 8), () => BLUE, { up: [1, 0, 0], round: 0.6, scale: (u) => 1 - 0.35 * u * u });
    ball(b, [ROASTAT[0], TOP + 0.012, ROASTAT[2]], [0.19, 0.016, 0.125], PALE, 3, 10);
  },
  moving: {
    roast: (b) => { const xf = b.xf; b.xf = (p) => xf([p[0] + ROASTAT[0], p[1] + ROASTAT[1], p[2] + ROASTAT[2]]); grown(b, 1.2, [0, 0, 0], () => roast(b, 0)); b.xf = xf; },
  },
  cast: {
    jarl: { person: jarl! }, weaver: { person: weaver! }, ship: { person: shipwright! }, maid: { person: shieldBearer! },
    fox: { beast: CREATURES.fox, scale: 0.95 },
    meat: { thing: (b) => { const xf = b.xf; b.xf = (p) => xf([p[0] * 0.8, p[1] * 0.8 - 0.07, p[2] * 0.8 + 0.02]); roast(b, 0); b.xf = xf; } },
    h0: { thing: (b) => horn(b) }, h1: { thing: (b) => horn(b) }, h2: { thing: (b) => horn(b) }, h3: { thing: (b) => horn(b) },
  },
  play(s, t) {
    // round the table: the fox leads, the whole table after it
    const lap: Point[] = [[0, 0.55], [0.75, 0.5], [1.12, 0], [0.8, -0.62], [0, -0.66], [-0.8, -0.62], [-1.12, 0], [-0.75, 0.5]];
    const round = (from: number, n: number): Point[] => Array.from({ length: n }, (_, i) => lap[(from + i) % 8]!);
    const seats: [string, number, number, number, Point, number][] = [['jarl', -0.82, 0, BENCH, [-1.12, 0], 6], ['weaver', -0.24, -0.28, BENCH, [-0.3, -0.66], 4], ['ship', 0.26, -0.28, BENCH, [0.3, -0.66], 4], ['maid', 0.82, 0, BENCH, [1.12, 0], 2]];
    seats.forEach(([name, x, z, h, out, at], i) => {
      const a = s.actor(name), lag = 0.45 * i;
      a.at(x, z, x < -0.5 ? Math.PI / 2 : x > 0.5 ? -Math.PI / 2 : 0).pose('sit', 0, 17.4 + lag * 0.3, h).hold(`h${i}`, 0, 17);
      // the toast and the song
      a.pose('cheer', 2.6 + i * 0.2, 6).say('music', 3 + i * 0.7).pose('eat', 7.5 + i * 0.4, 10);
      a.say('alarm', 15.4 + i * 0.15).hop(17.6 + lag * 0.3, 1);
      a.walk(18.2 + lag, 26.6 + lag * 0.6, [out, ...round(at, 9)]).walk(26.6 + lag * 0.6, 28.6 + lag * 0.4, [out, [x, z]]).look(x + (x < -0.5 ? 1 : x > 0.5 ? -1 : 0), z + 1, 28.6 + lag * 0.4)
        .pose('sit', 28.8 + lag * 0.4, 36, h).say(i % 2 ? 'question' : 'angry', 29.4 + i * 0.5);
    });
    for (let i = 0; i < 4; i++) s.actor(`h${i}`).hide(0, 36);
    // the fox creeps under the table, peeps out, rears up, takes the roast and is off
    s.actor('fox').walk(6, 10.6, [s.entry(), [s.entry(1.2)[0], 0.55], [0.28, 0.04], [0, 0.04]]).look(0, 2, 10.6).say('question', 11.4)
      .walk(12.6, 13.4, [[0, 0.3]]).look(0, -0.3, 13.4).pose('reach', 13.5, 15.2).hop(14.6, 1)
      .walk(15.6, 16.4, [[0, 0.55]]).say('happy', 16).walk(17.4, 27.6, [...round(0, 9), [s.entry(1.3)[0], 0.55]]).walk(27.6, 29.6, [s.entry(1.4), s.entry()]);
    s.part('roast').hide(14.8, 36);
    s.actor('meat').hide(0, 36);
    if (t >= 14.8 && t < 29.6) s.actor('fox').hold('meat', 14.8, 29.6);
    s.sound('cheer', 3); s.sound('music', 4.5); s.sound('gasp', 15.4); s.sound('chatter', 19);
    for (let k = 19; k < 27; k += 0.7) { const u = lap[Math.floor(k * 2) % 8]!; s.puff(u[0], 0.03, u[1], k, 'dust'); }
  },
};
/** A drinking horn with a bronze mouth, upright in the hand. */
function horn(b: Builder): void {
  sweep(b, [[0, -0.045, -0.02], [0, -0.022, 0.012], [0, 0.015, 0.022], [0, 0.058, 0.02]], circleSec(0.028, 10), (u) => (u > 0.86 ? BRONZE : HORN), { up: [1, 0, 0], round: 0.5, scale: (u) => 0.16 + 0.84 * u });
  ball(b, [0, 0.062, 0.02], [0.022, 0.006, 0.022], col(0xfdf0c8), 3, 10);
}

export const frostStories: StoryKit = { props: [fishing, snowman, pool, feast, sledging] };
