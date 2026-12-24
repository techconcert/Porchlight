// Lantern Valley's five story props (R15 #225), in the order of the island codes: dumpling stall, koi pond, lion dance drum, floating lantern stand, fireworks rack (the last three in storyfest.ts).
import { thinned } from '../storylod';
import { CREATURES, placeCreature } from '../creatures';
import { beam, circleSec, col, mulc, sweep, type Builder, type V } from '../geo';
import type { Character } from '../people';
import type { Point, Stage, StoryKit, StoryProp } from '../stories';
import { ball, rod, icon, CREAM, DARK, STONE, TAU, WOOD, PALEWOOD } from '../wildwood/storykit';
import * as hair from '../hairkit';
import { lionDrum, lanternStand, fireworksRack } from './storyfest';
import { LRED, LGOLD, BAMBOO, lantern, pool, stick } from './storybits';

/** From the rim to `end` without walking through what stands behind the front: round the side first when the entry is at the back. */
export const approach = (s: Stage, end: Point): Point[] => {
  const e = s.entry(), sx = Math.sign(e[0]) || 1;
  return e[1] > 0.3 ? [e, end] : [e, [sx * 1.25, Math.min(-0.2, e[1] * 0.5)], [sx * 1.05, Math.max(0.6, end[1])], end];
};
export const back = (s: Stage, from: Point): Point[] => approach(s, from).reverse();

// ---------------------------------------------------------------------------------------------- dumpling stall
const cook: Character = {
  name: 'dumpling cook', kind: 'adult', hairColour: col(0x221c22), build: { width: 1.14, belly: 0.01, head: 1.06 }, face: { beard: 'goatee', brows: 'thick', ears: true },
  top: () => col(0x2f4a6e), pants: () => col(0x3a3440), shoes: () => col(0x26222a), hem: () => 0.064, flare: 1.2, cuffWidth: 1.4,
  armBands: () => [[1.1, 1.35, CREAM]],
  hair: hair.under,
  dress: (c) => {
    c.apron(0.04, 0.11, CREAM);
    c.shell(1.16, { front: 0.6, side: 0.2, back: -0.2 }, CREAM);
    c.roll(c.headY + c.hr * 0.52, c.hr * 0.11, c.hr * 0.09, LRED, c.hr * 1.14, c.hr * 1.1);
  },
};
const TOPY = 0.2, CZ = -0.14;
/** A plump pleated dumpling. */
function dumpling(b: Builder, x: number, y: number, z: number, s: number, lod: number): void {
  ball(b, [x, y + 0.022 * s, z], [0.038 * s, 0.026 * s, 0.034 * s], col(0xfbeccb), lod ? 2 : 5, lod ? 5 : 9);
  if (lod === 0) for (let k = -1; k <= 1; k++) ball(b, [x + k * 0.013 * s, y + (0.046 - Math.abs(k) * 0.005) * s, z], [0.006 * s, 0.009 * s, 0.016 * s], col(0xeed49c), 3, 5);
}
/** Stacked bamboo steamers: ribbed hoops, the top one open and full. */
function steamer(b: Builder, x: number, z: number, n: number, lod: number): void {
  if (lod === 2) { stick(b, [x, TOPY, z], [x, TOPY + n * 0.045, z], 0.17, BAMBOO, 2); return; }
  for (let k = 0; k < n; k++) {
    const y = TOPY + 0.022 + k * 0.045;
    sweep(b, [[x, y - 0.022, z], [x, y + 0.02, z]], circleSec(0.095, lod ? 7 : 14), (_t, m) => mulc(BAMBOO, m % 2 ? 1.08 : 0.92), { up: [0, 0, 1], round: lod ? 0 : 0.15 });
    if (lod === 0) sweep(b, Array.from({ length: 11 }, (_, i): V => [x + Math.cos((i / 10) * TAU) * 0.098, y + 0.018, z + Math.sin((i / 10) * TAU) * 0.098]), circleSec(0.008, 4), () => mulc(BAMBOO, 0.7), { up: [0, 1, 0] });
  }
  const y = TOPY + n * 0.045;
  ball(b, [x, y - 0.002, z], [0.088, 0.008, 0.088], mulc(PALEWOOD, 0.8), 2, lod ? 7 : 12);
  for (const [dx, dz] of [[-0.036, -0.02], [0.038, -0.016], [0.002, 0.036]] as const) dumpling(b, x + dx, y, z + dz, 1, lod);
}
const stall: StoryProp = {
  id: 'dumplingstall', label: 'Dumpling stall', cells: 1, where: 'land', rest: [70, 150], length: 30, hours: [[7, 21]],
  icon: icon('M4 15c0-9 16-9 16 0zM9 9.500l1.500 3M13 8.500v3.500M3 19h18M8 4c-1-1 1-2 0-3M15 4c-1-1 1-2 0-3'),
  build(b, { lod }) {
    // the counter cart: plank front, thick top, two big spoked wheels
    beam(b, [-0.42, 0.11, CZ], [0.42, 0.11, CZ], 0.2, 0.13, 0.03, () => col(0x8a4a30));
    if (lod === 0) for (let k = 0; k < 6; k++) rod(b, [-0.35 + k * 0.14, 0.06, CZ + 0.105], [-0.35 + k * 0.14, 0.165, CZ + 0.105], 0.012, col(0x5c2e20));
    beam(b, [-0.48, TOPY - 0.012, CZ], [0.48, TOPY - 0.012, CZ], 0.28, 0.035, 0.014, () => PALEWOOD);
    // grain along the top and its pale end rings
    if (lod === 0) for (let k = 0; k < 7; k++) rod(b, [-0.44 + 0.05 * Math.sin(k * 3), TOPY + 0.0048, CZ - 0.105 + k * 0.035], [0.44 - 0.07 * Math.sin(k * 2 + 1), TOPY + 0.0048, CZ - 0.105 + k * 0.035], 0.0035, mulc(PALEWOOD, k % 2 ? 0.78 : 0.86));
    for (const s of [-1, 1]) {
      const x = s * 0.49, seg = [16, 8, 6][lod]!;
      sweep(b, Array.from({ length: seg + 1 }, (_, i): V => { const a = (i / seg) * TAU; return [x, 0.1 + Math.sin(a) * 0.092, CZ + Math.cos(a) * 0.092]; }), circleSec(0.016, [7, 4, 3][lod]!), () => DARK, { up: [1, 0, 0] });
      if (lod === 0) for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI; rod(b, [x, 0.1 + Math.sin(a) * 0.085, CZ + Math.cos(a) * 0.085], [x, 0.1 - Math.sin(a) * 0.085, CZ - Math.cos(a) * 0.085], 0.012, WOOD); }
      // awning posts, at the back so the cook is in view
      stick(b, [s * 0.44, 0, -0.74], [s * 0.44, 0.74, -0.74], 0.035, BAMBOO, lod);
    }
    steamer(b, -0.27, CZ, 3, lod); steamer(b, 0.3, CZ - 0.02, 2, lod);
    // the striped cloth awning, sagging between its poles, with a scalloped hem
    const N = lod === 2 ? 4 : 10, M = lod === 0 ? 5 : 2;
    for (let k = 0; k < N; k++) {
      const x0 = -0.55 + (k / N) * 1.1, w = 1.1 / N, c = k % 2 ? CREAM : LRED;
      b.add(Array.from({ length: M + 1 }, (_, i) => Array.from({ length: 4 }, (_, j): V => { const u = i / M, x = x0 + (j / 3) * w; return [x, 0.76 - 0.1 * u - 0.035 * Math.sin(Math.PI * u) + 0.014 * Math.sin((j / 3) * Math.PI), -0.92 + 0.44 * u]; })), () => c, { out: [0, 1, 0.3] });
      if (lod === 0) ball(b, [x0 + w / 2, 0.65, -0.477], [w * 0.5, 0.035, 0.01], c, 4, 8);
    }
    stick(b, [-0.55, 0.755, -0.91], [0.55, 0.755, -0.91], 0.022, WOOD, lod);
    stick(b, [-0.56, 0.665, -0.485], [0.56, 0.665, -0.485], 0.018, WOOD, lod);
    lantern(b, -0.56, 0.54, -0.5, 1, lod);
    if (lod === 0) { ball(b, [0.62, 0.075, -0.45], [0.09, 0.085, 0.09], col(0x8a5a3a), 8, 12); ball(b, [0.62, 0.155, -0.45], [0.055, 0.018, 0.055], DARK, 4, 10); }
  },
  idle(s, t) { for (let k = Math.floor(t / 0.8), i = 0; i < 2 && k >= 0; i++, k--) s.puff(k % 2 ? -0.27 : 0.3, k % 2 ? 0.36 : 0.32, CZ, k * 0.8, 'smoke'); },
  moving: {
    coin(b) { b.glow = 0.35; ball(b, [0.14, TOPY + 0.018, CZ + 0.06], [0.05, 0.012, 0.05], LGOLD, 5, 14); b.glow = 0; ball(b, [0.14, TOPY + 0.03, CZ + 0.06], [0.014, 0.004, 0.014], col(0x7a5a18), 3, 8); },
    leaf(b) { ball(b, [0.14, TOPY + 0.016, CZ + 0.06], [0.085, 0.009, 0.048], col(0x5a9a3a), 5, 14); rod(b, [0.04, TOPY + 0.022, CZ + 0.06], [0.21, TOPY + 0.027, CZ + 0.06], 0.008, col(0x9ac25a)); },
  },
  cast: { cook: { person: cook }, tanuki: { beast: CREATURES.tanuki, scale: 1.1 }, bun: { thing: (b) => dumpling(b, 0, -0.03, 0.01, 1.7, 0) } },
  play(s) {
    const front: Point = [0.32, 0.24];
    s.actor('cook').at(0, -0.44, 0).pose('reach', 1, 2.2).pose('reach', 3.4, 4.6).say('music', 1.5).look(front[0], front[1], 7)
      .say('heart', 10).hop(10.2, 2).pose('reach', 11.4, 12.8).look(0, CZ, 15.6).say('question', 16.2).look(front[0], front[1], 18.6).say('angry', 19).hop(19, 3).pose('cheer', 19, 22.6).pose('crouch', 23.6, 26).say('question', 24);
    s.actor('tanuki').walk(3, 7.4, approach(s, front)).look(-0.6, 0.02, 7.4).say('happy', 7.6).pose('reach', 8.6, 10.4).look(front[0] - 0.2, 2, 13.2).pose('sit', 13.6, 17.8).hold('bun', 13, 30).say('heart', 14.6)
      .look(-0.6, 0.02, 18.2).say('alarm', 18.4).hop(18.4, 2).walk(20.4, 24.4, back(s, front));
    s.actor('bun').at(0, -9).hide(0, 13);
    s.part('coin').hide(0, 9.4).hide(16, 30);
    s.part('leaf').hide(0, 16).hide(28.5, 30);
    s.puff(0.14, TOPY + 0.08, CZ + 0.06, 9.4, 'spark'); s.puff(0.14, TOPY + 0.05, CZ + 0.06, 16, 'dust'); s.puff(0.14, TOPY + 0.12, CZ + 0.06, 16.1, 'wisp');
    s.sound('pop', 9.4); s.sound('pop', 16); s.sound('squeak', 18.4);
  },
};

// ---------------------------------------------------------------------------------------------- koi pond
const PR = 0.78, WY = 0.05;
/** A koi's place on its round of the pond at time t. */
const swim = (k: number, t: number): [number, number, number] => { const a = t * (0.34 + 0.05 * k) * (k === 2 ? -1 : 1) + k * 2.1, r = 0.3 + 0.12 * k; return [Math.sin(a) * r, Math.cos(a) * r, a + (k === 2 ? -Math.PI / 2 : Math.PI / 2)]; };
const koiAt = (b: Builder, k: number, lod: number) => { const [x, z, yaw] = swim(k, 0); placeCreature(b, CREATURES[k === 1 ? 'koi-gold' : 'koi'](), lod ? 2 : 0, { x, y: WY - 0.062, z, yaw, k: 0.9 }); };
const pond: StoryProp = {
  id: 'koipond', label: 'Koi pond', cells: 1, where: 'land', rest: [70, 160], length: 29, hours: [[6, 20]],
  icon: icon('M3 12c4-6 10-6 14 0-4 6-10 6-14 0zM17 12l4-4v8zM7.500 11h.01'),
  build(b, { lod }) {
    pool(b, 0, 0, PR, PR, lod);
    if (lod === 2) return;
    for (const [x, z, r] of [[-0.45, 0.28, 0.11], [-0.3, 0.46, 0.075], [0.46, -0.34, 0.1]] as const) ball(b, [x, WY + 0.004, z], [r, 0.006, r * 0.9], col(0x5c9a48), 2, lod ? 6 : 12);
    if (lod === 0) for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU; ball(b, [-0.45 + Math.cos(a) * 0.028, WY + 0.028, 0.28 + Math.sin(a) * 0.028], [0.022, 0.016, 0.022], col(0xf4a8c0), 3, 6); }
    ball(b, [-0.45, WY + 0.04, 0.28], lod ? 0.045 : 0.015, lod ? col(0xf4a8c0) : LGOLD, lod ? 2 : 3, lod ? 5 : 6);
    // a stone lantern on the bank and a clump of iris
    const lx = -0.82, lz = -0.55;
    stick(b, [lx, 0, lz], [lx, 0.24, lz], 0.085, STONE, lod); ball(b, [lx, 0.26, lz], [0.11, 0.03, 0.11], STONE, lod ? 2 : 4, lod ? 6 : 10);
    b.glow = 0.8; ball(b, [lx, 0.315, lz], [0.052, 0.045, 0.052], col(0xffc062), lod ? 3 : 5, lod ? 6 : 9); b.glow = 0;
    sweep(b, [[lx, 0.35, lz], [lx, 0.39, lz], [lx, 0.43, lz]], circleSec(0.13, lod ? 5 : 10), () => mulc(STONE, 0.85), { up: [1, 0, 0], scale: (t) => 1 - 0.8 * t });
    for (let k = 0; k < 8; k += lod ? 2 : 1) { const x = 0.72 + 0.1 * Math.sin(k * 2.4), z = -0.55 + 0.09 * Math.cos(k * 1.7); stick(b, [x, 0, z], [x + 0.05 * Math.sin(k), 0.2 + 0.02 * (k % 3), z], 0.016 + 0.008 * lod, col(0x4f8a48), lod, 0.3); if (k % 3 === 0) ball(b, [x + 0.05 * Math.sin(k), 0.23, z], [0.03, 0.02, 0.03], col(0x6a58b8), lod ? 2 : 3, lod ? 5 : 7); }
  },
  idle(s, t) { for (let k = 0; k < 3; k++) { const [x0, z0, y0] = swim(k, 0), [x, z, yaw] = swim(k, t); s.part(`koi${k}`).move(0, 0, x - x0, 0, z - z0).turn(0, 0, 0, yaw - y0 + 0.14 * Math.sin(t * 5 + k), 0); } },
  moving: { koi0: (b, o) => koiAt(b, 0, o.lod), koi1: (b, o) => koiAt(b, 1, o.lod), koi2: (b, o) => koiAt(b, 2, o.lod) },
  cast: { heron: { beast: CREATURES.heron, scale: 1.7 } },
  play(s, t) {
    const sx = Math.sign(s.entry()[0]) || 1, edge: Point = [sx * 0.95, 0.12], stand: Point = [sx * 0.34, 0.06];
    s.actor('heron').walk(0.4, 4.6, [s.entry(), s.entry(1.3), edge]).walk(5.2, 7.4, [stand]).look(-sx * 0.4, 0.06, 7.4)
      // waits, very still, then strikes, and again
      .say('question', 8.4).pose('eat', 10.2, 11.4).pose('eat', 12.8, 14.6)
      // drenched: startled, knocked back, fishes leaping over it
      .say('alarm', 14.8).hop(14.8, 2).pose('sit', 16, 20.4).say('angry', 17.6).walk(21.4, 23, [edge]).walk(23, 27.6, [s.entry(1.3), s.entry()]);
    // the koi gang up: one leaps at its face, two over its back
    for (const [k, t0] of [[0, 14.3], [1, 15.6], [2, 17.2]] as const) {
      const [x0, z0, y0] = swim(k, t), u = Math.max(0, Math.min(1, (t - t0) / 1.3));
      if (t < t0 - 0.6 || t > t0 + 1.9) continue;
      const w = Math.min(1, (t - t0 + 0.6) / 0.6, (t0 + 1.9 - t) / 0.6), from = -sx * 0.55, x = from + (sx * 1.1) * u, z = 0.06 + (k - 1) * 0.06;
      s.part(`koi${k}`).move(0, 0, (x - x0) * w, Math.sin(u * Math.PI) * 0.55, (z - z0) * w).turn(0, 0, 0, (sx * Math.PI / 2 - y0) * w, 0).turn(0, 0, -(1 - 2 * u) * (u > 0 && u < 1 ? 0.9 : 0));
    }
    for (const [x, t0] of [[-0.55, 14.3], [0.55, 15.5], [-0.55, 15.6], [0.55, 16.8], [-0.55, 17.2], [0.55, 18.4]] as const) { s.puff(sx * x, WY + 0.04, 0.06, t0, 'splash'); s.puff(sx * x, WY + 0.12, 0.06, t0 + 0.1, 'splash'); }
    for (let k = 14.9; k < 16.2; k += 0.25) s.puff(sx * 0.34, 0.3, 0.06, k, 'splash');
    for (let k = 21; k < 22; k += 0.3) s.puff(edge[0], 0.3, edge[1], k, 'splash');
    s.sound('splash', 14.3); s.sound('splash', 15.6); s.sound('splash', 17.2);
  },
};

export const lanternStories: StoryKit = { props: [thinned(stall), thinned(pond), lionDrum, thinned(lanternStand), fireworksRack] };
