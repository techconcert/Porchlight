// Wildwood's four animal story props (R15 #221): honey tree, mushroom ring, acorn stash, log bridge.
import { CREATURES, placeCreature } from '../creatures';
import { WATER_Y } from '../../config';
import { beam, circleSec, col, mixc, mulc, smooth, sweep, type Builder, type V } from '../geo';
import type { Point, StoryProp } from '../stories';
import { C, fern, lump, tuft } from './flora';
import { acorn, ball, icon, rod, toadstool, CREAM, DARK, EARTH, HONEY, PALEWOOD, WOOD, TAU } from './storykit';

/** Points round a circle from angle a0, `laps` times (negative: clockwise). */
const ring = (cx: number, cz: number, r: number, a0: number, laps: number): Point[] => Array.from({ length: Math.ceil(Math.abs(laps) * 10) + 1 }, (_, i): Point => { const a = a0 + Math.sign(laps) * (i / 10) * TAU; return [cx + Math.sin(a) * r, cz + Math.cos(a) * r]; });
/** A leafy crown of a few lumps. */
function crown(b: Builder, at: V, r: number, lod: number, seed: number): void {
  b.leaf = 1;
  for (const [k, [x, y, z, s]] of ([[0, 0.12, 0, 1], [-0.7, -0.12, 0.1, 0.7], [0.72, -0.08, -0.05, 0.68], [0.1, -0.1, 0.55, 0.55]] as const).slice(0, lod === 2 ? 2 : 4).entries())
    lump(b, [at[0] + x * r, at[1] + y * r, at[2] + z * r], [r * s, r * s * 0.72, r * s], k % 2 ? C.bushD : C.bushM, { seed: seed + k, rows: lod ? 3 : 5, cols: lod ? 6 : 10, amp: 0.14, hi: C.bushL });
  b.leaf = 0;
}
/** A fat old trunk with root toes. */
function trunk(b: Builder, x: number, z: number, r: number, h: number, lod: number): void {
  sweep(b, [[x, -0.03, z], [x, h * 0.15, z], [x - 0.02, h * 0.55, z], [x + 0.02, h, z]], circleSec(r, lod ? 7 : 12), (t, m) => mulc(mixc(C.bark, C.moss, (1 - smooth(0, 0.4, t)) * (m % 3 ? 0.2 : 0.7)), (lod || m % 2 ? 1.1 : 0.82)), { up: [1, 0, 0], round: 0.35, scale: (t) => 1 - 0.3 * t + 0.55 * Math.exp(-t * 9) });
  if (lod < 2) for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + 0.5; rod(b, [x + Math.sin(a) * r * 0.7, r * 0.6, z + Math.cos(a) * r * 0.7], [x + Math.sin(a) * r * 2, -0.01, z + Math.cos(a) * r * 2], r * 0.55, C.bark, 0.4); }
}

// ---------------------------------------------------------------------------------------------- honey tree
const TZ = -0.55, TR = 0.3, COMB: V = [0, 0.48, TZ + 0.3];
export const honeyTree: StoryProp = {
  id: 'honeytree', label: 'Honey tree', cells: 1, where: 'land', rest: [70, 160], length: 30, seasons: ['spring', 'summer', 'autumn'], hours: [[7, 19]],
  icon: icon('M12 3c-4 0-7 3-7 6s3 3 3 6v6h8v-6c0-3 3-3 3-6s-3-6-7-6zM10 13a2 2.5 0 1 1 4 0z'),
  build(b, { lod }) {
    trunk(b, 0, TZ, TR, 1.25, lod);
    for (const s of [-1, 1]) rod(b, [0, 0.95, TZ], [s * 0.55, 1.4, TZ - 0.05], 0.13, C.bark, 0.55);
    crown(b, [0, 1.62, TZ - 0.12], 0.58, lod, 5);
    // the hollow: a dark mouth in a thick lip, full of golden comb
    const [hx, hy, hz] = COMB;
    ball(b, [hx, hy, hz - 0.045], [0.17, 0.23, 0.06], DARK, 5, 10);
    sweep(b, Array.from({ length: lod ? 9 : 15 }, (_, i): V => { const a = (i / (lod ? 8 : 14)) * TAU - 1.57; return [hx + Math.cos(a) * 0.18, hy + Math.sin(a) * 0.245, hz - 0.015]; }), circleSec(0.05, lod ? 5 : 7), () => mulc(C.bark, 1.2), { up: [0, 0, 1], round: 0.5 });
    for (let k = 0; k < 4; k++) ball(b, [hx - 0.075 + k * 0.05, hy - 0.09 + (k % 2) * 0.03, hz + 0.005], [0.048, 0.062, 0.03], mulc(HONEY, 0.92 + 0.05 * k), 3, 7);
    for (const [dx, l] of [[-0.07, 0.1], [0.05, 0.16]] as const) { rod(b, [hx + dx, hy - 0.2, hz + 0.035], [hx + dx, hy - 0.2 - l, hz + 0.055], 0.032, HONEY); ball(b, [hx + dx, hy - 0.2 - l, hz + 0.058], 0.026, HONEY, 3, 6); }
    if (lod < 2) { fern(b, -0.55, TZ + 0.1, 1.2, 3, lod + 1); tuft(b, 0.55, TZ + 0.2, 1.4, 6, lod); toadstool(b, 0.45, TZ - 0.05, 0.6, lod); }
  },
  moving: {
    bees(b) { // a swarm round the stage origin of its own, moved into place by the scene
      for (let k = 0; k < 14; k++) {
        const a = k * 2.4, r = 0.06 + 0.13 * ((k * 0.37) % 1), p: V = [COMB[0] + Math.cos(a) * r, COMB[1] + 0.12 * Math.sin(k * 1.7), COMB[2] + 0.06 + Math.sin(a) * r];
        ball(b, p, [0.016, 0.013, 0.013], HONEY, 5, 8);
        ball(b, p, [0.0055, 0.014, 0.014], DARK, 5, 8);
        ball(b, [p[0], p[1] + 0.016, p[2]], [0.009, 0.004, 0.013], CREAM, 3, 6);
      }
    },
    paw(b) { ball(b, [0, 0.03, 0], [0.08, 0.075, 0.08], HONEY); ball(b, [0, -0.05, 0.02], [0.028, 0.055, 0.028], HONEY, 3, 6); },
  },
  cast: { bear: { beast: CREATURES.bear, scale: 1.25 } },
  play(s, t) {
    const sx = Math.sign(s.entry()[0]) || 1, stand: Point = [sx * 0.36, 0.22], C0: Point = [0, 0.75], a0 = Math.atan2(stand[0], stand[1] - C0[1]);
    const laps = ring(C0[0], C0[1], 0.72, a0, sx * 1.9), sit = laps[laps.length - 1]!;
    s.actor('bear').walk(0.3, 4.8, [s.entry(), [sx * 1.1, 0.6], stand]).look(0, TZ, 4.8)
      // sniffs, rears up and dips a paw
      .pose('eat', 5.2, 6.6).pose('reach', 7, 11).say('heart', 9).hop(11.6, 1).say('alarm', 11.6)
      .walk(12.6, 19.6, laps).look(sit[0] + sx * 0.3, sit[1] + 2, 19.6).pose('sit', 20, 26).say('heart', 24).walk(26.2, 29.8, [s.entry(1.4), s.entry()]);
    // the bees: buzzing at the comb, pouring out, then on the bear's tail round and round, and home again
    const wob = 0.035 * Math.sin(t * 17), lag = Math.max(0, Math.min(1, (t - 13.4) / 6.8)) * (laps.length - 1), i = Math.min(laps.length - 2, Math.floor(lag)), f = lag - i;
    const bx = laps[i]![0] + (laps[i + 1]![0] - laps[i]![0]) * f, bz = laps[i]![1] + (laps[i + 1]![1] - laps[i]![1]) * f;
    const mix = (from: number, to: number, t0: number, t1: number) => from + (to - from) * smooth(t0, t1, t);
    const x = mix(mix(mix(0, stand[0], 10.6, 12.6), bx, 12.6, 13.8), 0, 21, 24), z = mix(mix(mix(COMB[2], stand[1], 10.6, 12.6), bz, 12.6, 13.8), COMB[2], 21, 24), y = mix(mix(COMB[1], 0.62, 10.6, 12.6), COMB[1], 21, 24);
    s.part('bees').move(0, 0, x + wob, y - COMB[1] + 0.03 * Math.sin(t * 9), z - COMB[2] + wob).scale(10, 11.5, 1.7).scale(21, 24, 0.6);
    // honey on the paw: a golden gob held up while it sits
    const paw: Point = [sit[0] + sx * 0.08, sit[1] + 0.34];
    s.part('paw').move(0, 0, paw[0], 0.36, paw[1]).hide(0, 20.6).hide(25.8, 30);
    s.sound('buzz', 11); s.sound('buzz', 13); s.sound('buzz', 15);
  },
};

// ---------------------------------------------------------------------------------------------- mushroom ring
const MZ = 0.1, MR = 0.58;
const shroom = (k: number): [number, number, number] => { const a = (k / 9) * TAU + 0.35; return [Math.sin(a) * MR, MZ + Math.cos(a) * MR, [0.66, 0.48, 0.57][k % 3]!]; };
export const mushroomRing: StoryProp = {
  id: 'mushroomring', label: 'Mushroom ring', cells: 1, where: 'land', rest: [70, 160], length: 32, hours: [[20, 5]], fire: [0, 0, MZ], lit: 0.45,
  icon: icon('M3 12c0-9 18-9 18 0H3zM9 12v8h6v-8M9 8h.01M14 7h.01'),
  build(b, { lod }) {
    for (let k = 0; k < 9; k++) { const [x, z, s] = shroom(k); toadstool(b, x, z, s, lod); }
    if (lod < 2) for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; tuft(b, Math.sin(a) * MR * 1.08, MZ + Math.cos(a) * MR * 1.08, 0.7, k, lod + 1); }
    // the owl's stump behind the ring
    trunk(b, 0, -1.3, 0.15, 0.5, lod);
    ball(b, [0, 0.5, -1.3], [0.11, 0.025, 0.11], PALEWOOD, 2, 10);
  },
  moving: {
    glow(b) { b.glow = 0.55; for (let k = 0; k < 9; k++) { const [x, z, s] = shroom(k); ball(b, [x, 0.175 * s, z], [0.142 * s, 0.082 * s, 0.142 * s], col(0xffe27a), 7, 14); for (let q = 0; q < 4; q++) ball(b, [x + Math.cos(q * 1.57 + k) * 0.08 * s, 0.245 * s, z + Math.sin(q * 1.57 + k) * 0.08 * s], 0.024 * s, col(0xffffff), 4, 7); } b.glow = 0; },
    flies(b) { b.glow = 1; for (let k = 0; k < 16; k++) { const a = k * 2.39, r = 0.25 + 0.75 * ((k * 0.41) % 1); ball(b, [Math.sin(a) * r, 0.35 + 0.45 * ((k * 0.73) % 1), MZ + Math.cos(a) * r], 0.012, col(0xf4ff6a), 4, 7); } b.glow = 0; },
    owl(b) { placeCreature(b, CREATURES.owl(), 0, { y: 0.49, z: -1.3, k: 0.52 }); },
  },
  cast: { hogA: { beast: CREATURES.hedgehog, scale: 0.85 }, bunA: { beast: CREATURES.rabbit, scale: 0.72 }, hogB: { beast: CREATURES.hedgehog, scale: 0.8 }, bunB: { beast: CREATURES.rabbit, scale: 0.66 } },
  play(s, t) {
    // the caps light up one after the other, the fireflies gather
    s.part('glow').hide(0, 1.5).hide(27, 32);
    s.part('flies').hide(0, 2.5).hide(28, 32).move(0, 0, 0.07 * Math.sin(t * 1.3), 0.06 * Math.sin(t * 2.1), 0.07 * Math.cos(t * 1.7));
    const names = ['hogA', 'bunA', 'hogB', 'bunB'] as const, D = 0.3;
    names.forEach((n, k) => {
      const a0 = (k / 4) * TAU + 0.5, at = ring(0, MZ, D, a0, 1.4), end = at[at.length - 1]!, out = Math.atan2(end[0], end[1] - MZ);
      const a = s.actor(n).walk(3 + k * 0.5, 7 + k * 0.5, [s.entry(2.4, (k - 1.5) * 0.25), s.entry(1.3, (k - 1.5) * 0.2), [Math.sin(a0) * D, MZ + Math.cos(a0) * D]]).look(0, MZ, 7 + k * 0.5)
        // the dance: round one way with hops, a bow to the middle, up on their toes
        .walk(10, 17.5, at).look(0, MZ, 17.5);
      for (let h = 10.3 + k * 0.25; h < 17.4; h += 1.4) a.hop(h, 1);
      a.pose('cheer', 18, 19.6).hop(18.2 + k * 0.1, 3).pose('cheer', 20.2, 21.6)
        // the hoot: freeze, then everyone runs for it
        .say('alarm', 22.7).hop(22.7, 1).look(0, -1.3, 22.6)
        .walk(23.8 + k * 0.15, 26 + k * 0.15, [end, [Math.sin(out) * 2.4, MZ + Math.abs(Math.cos(out)) * 2.2]]); // (never back through the owl's stump)
    });
    s.part('owl').hide(0, 20.8).hide(30, 32).move(0, 0, 0, -0.42, 0).move(20.8, 22, 0, 0.42, 0).move(28.6, 29.8, 0, -0.42, 0);
    for (const [dy, k] of [[0, 22.5], [0.12, 22.9]] as const) s.puff(0.2, 1.05 + dy, -1.25, k, 'spark');
    s.sound('hoot', 22.4);
  },
};

// ---------------------------------------------------------------------------------------------- acorn stash
const HOLE: Point = [0.05, 0.55], ASH: V = [-0.85, 0, -0.45], PERCH: V = [-0.32, 0.6, -0.3];
export const acornStash: StoryProp = {
  id: 'acornstash', label: 'Acorn stash', cells: 1, where: 'land', rest: [70, 150], length: 32, hours: [[7, 19]], seasons: ['summer', 'autumn', 'winter'],
  icon: icon('M5 10c0-6 14-6 14 0H5zM6.5 10c0 7 4 10 5.500 11 1.500-1 5.500-4 5.500-11M12 5.500V3'),
  build(b, { lod }) {
    trunk(b, ASH[0], ASH[2], 0.19, 1.05, lod);
    beam(b, [ASH[0], 0.55, ASH[2]], [PERCH[0] + 0.14, PERCH[1] - 0.05, PERCH[2]], 0.11, 0.1, 0.045, () => mulc(C.bark, 1.1), { round: 0.9 });
    crown(b, [ASH[0] - 0.08, 1.4, ASH[2] - 0.1], 0.46, lod, 21);
    ball(b, [ASH[0] + 0.05, 0.26, ASH[2] + 0.185], [0.075, 0.1, 0.03], DARK, 4, 8);
    // the stash: a ring of turned clods with the winter's acorns beside it (not one flat disc: under snow that was a pale plate)
    for (let k = 0; k < 11; k++) { const a = k * 2.4, d = 0.05 + 0.15 * Math.sqrt((k + 1) / 11), r = 0.04 + 0.014 * ((k * 7) % 4); ball(b, [HOLE[0] + Math.cos(a) * d, 0.004, HOLE[1] + Math.sin(a) * d * 0.85], [r, r * 0.42, r * 0.85], mulc(EARTH, 0.9 + 0.07 * (k % 4)), 3, 6); }
    for (const [dx, dz] of [[-0.3, 0.06], [-0.24, 0.17], [-0.35, 0.18]] as const) acorn(b, HOLE[0] + dx, 0, HOLE[1] + dz, 0.7);
  },
  moving: {
    mound(b) { ball(b, [HOLE[0], 0.02, HOLE[1]], [0.17, 0.085, 0.15], mulc(EARTH, 1.2), 4, 9); for (let k = 0; k < 5; k++) ball(b, [HOLE[0] + Math.cos(k * 1.3) * 0.13, 0.05, HOLE[1] + Math.sin(k * 1.3) * 0.11], 0.035, mulc(EARTH, 0.85), 3, 6); },
    loot(b) { for (let k = 0; k < 6; k++) acorn(b, HOLE[0] + Math.cos(k * 1.9) * (0.06 + 0.03 * k), 0, HOLE[1] + 0.06 + Math.sin(k * 1.9) * (0.05 + 0.012 * k), 0.75); },
    perched(b) { placeCreature(b, CREATURES.squirrel(), 0, { x: PERCH[0], y: PERCH[1], z: PERCH[2], yaw: 0.9, k: 0.6 }); },
    shot(b) { acorn(b, 0, 0, 0, 0.9); },
  },
  cast: { squirrel: { beast: CREATURES.squirrel, scale: 0.6 }, boar: { beast: CREATURES.boar, scale: 1.1 } },
  play(s, t) {
    const sx = Math.sign(s.entry()[0]) || 1, dig: Point = [HOLE[0] + sx * 0.34, HOLE[1]], by: Point = [HOLE[0] - 0.06, HOLE[1] - 0.26], foot: Point = [ASH[0] + 0.12, ASH[2] + 0.36];
    // the squirrel buries with great care, looks about, pats it down, and goes; the boar digs it all up
    s.actor('squirrel').walk(0.3, 3, [s.entry(), s.entry(1.2), by]).look(HOLE[0], HOLE[1], 3).pose('eat', 3.4, 6.4).look(2, 1, 6.6).look(-2, 1, 7.4).look(HOLE[0], HOLE[1], 8.2).pose('eat', 8.4, 9.8).hop(10, 2).say('heart', 10.2)
      .walk(10.8, 12.6, [[HOLE[0] - 0.4, HOLE[1] - 0.2], foot]).hide(12.7, 32);
    s.part('mound').hide(0, 5).scale(5, 9.6, 1.25).hide(17.4, 32);
    s.actor('boar').walk(12, 15.6, [s.entry(), [sx * 1.2, HOLE[1] + 0.1], dig]).look(HOLE[0], HOLE[1], 15.6).pose('eat', 16, 20.4).say('heart', 19).say('alarm', 24.6).hop(24.6, 2)
      .look(PERCH[0], PERCH[2], 25).walk(27, 30.8, [[sx * 1.2, HOLE[1] + 0.2], s.entry()]);
    for (let k = 16.3; k < 20; k += 0.45) s.puff(HOLE[0], 0.12, HOLE[1], k, 'dust');
    s.part('loot').hide(0, 17.4).hide(31.6, 32);
    // up on the branch, cross, takes aim
    const hop = Math.abs(Math.sin(Math.max(0, Math.min(3, (t - 21) / 0.35)) * Math.PI)) * 0.09;
    s.part('perched').hide(0, 20.2).hide(29.5, 32).move(0, 0, 0, hop, 0).move(29, 29.5, ASH[0] - PERCH[0], -0.2, ASH[2] - PERCH[2]);
    s.puff(PERCH[0], PERCH[1] + 0.45, PERCH[2], 21, 'alarm');
    const u = Math.max(0, Math.min(1, (t - 23.6) / 1)), head: V = [dig[0] - sx * 0.22, 0.34, dig[1]], v = Math.max(0, Math.min(1, (t - 24.6) / 0.7));
    const at = (i: 0 | 1 | 2, from: number) => from + (head[i] - from) * u;
    s.part('shot').move(0, 0, at(0, PERCH[0] + 0.2) + sx * 0.4 * v, at(1, PERCH[1] + 0.2) + 0.3 * Math.sin(u * Math.PI) + 0.25 * Math.sin(v * Math.PI) - 0.34 * v, at(2, PERCH[2] + 0.1)).hide(0, 22.4).hide(25.3, 32);
    s.puff(head[0], head[1] + 0.05, head[2], 24.6, 'spark');
    s.sound('chatter', 21); s.sound('bonk', 24.6);
  },
};

// ---------------------------------------------------------------------------------------------- log bridge
/** The log's walking top is just above the banks, so that feet stand on it. */
const TOP = 0.02 - WATER_Y, LR = 0.17, LL = 1.15;
export const logBridge: StoryProp = {
  id: 'logbridge', label: 'Log bridge', cells: 1, where: 'stream', rest: [70, 160], length: 31, hours: [[6, 20]],
  deck: (x, z) => (Math.abs(x) < LL + 0.05 && Math.abs(z) < 0.6 ? TOP : undefined),
  icon: icon('M3 9h15M3 15h15M18 9a2 3 0 1 0 0 6 2 3 0 1 0 0-6M2 20q3-3 6 0t6 0 6 0'),
  build(b) { // a bed of stones on each bank for the log's ends
    for (const s of [-1, 1]) for (const d of [-1, 0, 1]) ball(b, [s * (LL + 0.06 - 0.07 * Math.abs(d)), TOP - 0.19, d * 0.22], [0.15, 0.14, 0.13], col(d ? 0xaaa398 : 0x8f897f), 3, 7);
  },
  moving: {
    log(b) {
      const y = TOP - LR * 0.62;
      sweep(b, [[-LL, y, 0], [0, y - 0.008, 0], [LL, y, 0]], circleSec(LR, 14).map(([u, v]): [number, number] => [u * 1.15, Math.min(v, LR * 0.62)]), (_t, m) => mixc(mulc(C.bark, m % 2 ? 1.2 : 0.85), C.moss, m % 7 < 2 ? 0.7 : 0), { up: [0, 1, 0], round: 0.2 });
      // moss cushions along the edges and a broken branch: a tree, not a plank
      for (let k = 0; k < 9; k++) ball(b, [-0.95 + k * 0.235, TOP - 0.02, (k % 2 ? 1 : -1) * (LR * 0.9)], [0.085, 0.04, 0.055], k % 3 ? C.moss : C.mossL, 3, 7);
      rod(b, [0.7, TOP - 0.04, -LR * 0.8], [0.86, TOP + 0.12, -LR * 1.6], 0.07, C.bark, 0.6);
      for (const s of [-1, 1]) for (const [k, c] of [[0.8, PALEWOOD], [0.42, WOOD]] as const) ball(b, [s * (LL + 0.035 + (0.8 - k) * 0.02), y - 0.012, 0], [0.02, LR * k * 0.7, LR * k], c, 3, 10);
    },
  },
  cast: { deer: { beast: CREATURES.stag, scale: 1.25 }, badger: { beast: CREATURES.badger, scale: 1.3 }, otter: { beast: CREATURES.otter, scale: 1.3 } },
  play(s, t) {
    const deer = s.actor('deer').walk(0.4, 2.8, [[-2.4, 0.1], [-1.3, 0]]).walk(2.8, 7, [[-0.36, 0]]).say('alarm', 7.4)
      // head to head: neither gives way
      .pose('eat', 8, 10).pose('reach', 10.4, 11.6).pose('eat', 12, 14).hop(16.3, 1).say('alarm', 16.3);
    const badger = s.actor('badger').walk(0.8, 3.2, [[2.4, 0.1], [1.3, 0]]).walk(3.2, 7.2, [[0.34, 0]]).say('alarm', 7.8)
      .pose('crouch', 8, 9.6).hop(10.6, 2).pose('crouch', 12, 14).hop(14.4, 1).say('alarm', 16.3);
    // the otter pops up beside the log, eyes them, and tips it
    s.actor('otter').walk(12.5, 14.5, [[0.1, 2.3], [0.25, 0.85], [0, 0.36]]).look(0, 0, 14.5).hop(15, 2).pose('reach', 16, 17.6).say('heart', 19).hop(19.4, 3)
      .hide(26.4, 31); // (and dives)
    for (let k = 0; k < 3; k++) s.puff((k - 1) * 0.12, 0.1, 0.36, 26.4 + k * 0.1, 'splash');
    const rock = t > 16.4 && t < 18 ? 0.18 * Math.sin((t - 16.4) * 14) : 0;
    s.part('log').turn(0, 0, rock).turn(18, 18.4, 0.55).turn(24, 26, -0.55);
    // both in the water: down they go, heads out, and a long shake
    for (const [a, x] of [[deer, -0.36], [badger, 0.34]] as const) a.walk(18.2, 18.7, [[x, 0.46]]).look(x, 2, 18.7).lift(18.2, 18.7, -TOP - 0.05).lift(26.4, 26.9, 0);
    deer.pose('sleep', 18.2, 22).pose('fall', 18.2, 18.9).look(-0.36, 2, 22).walk(26.6, 29.4, [[-1.3, 0.3], [-2.4, 0.2]]);
    badger.pose('sleep', 18.2, 22).pose('fall', 18.3, 19.1).look(0.34, 2, 22).walk(26.8, 29.6, [[1.3, 0.3], [2.4, 0.2]]);
    for (let k = 0; k < 8; k++) { deer.look(-0.36 + (k % 2 ? 1 : -1), 1.2, 22.4 + k * 0.45); badger.look(0.34 + (k % 2 ? -1 : 1), 1.2, 22.4 + k * 0.45); }
    for (const x of [-0.36, 0.34]) { for (let k = 0; k < 3; k++) s.puff(x + (k - 1) * 0.12, 0.1 + 0.08 * k, 0.45, 18.4 + k * 0.15, 'splash'); for (let k = 22.4; k < 25.6; k += 0.5) s.puff(x, 0.34, 0.46, k, 'splash'); }
    s.sound('splash', 18.4);
  },
};
