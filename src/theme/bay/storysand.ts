// The Bay's sandcastle story (R15 #222): two children build on the beach, a crab takes their flag, and a wave comes in.
import { CREATURES } from '../creatures';
import { beam, blob, circleSec, col, mixc, mulc, sweep, type Builder, type RGB, type V } from '../geo';
import type { Character } from '../people';
import type { Point, StoryProp } from '../stories';
import { bayCast } from './cast';
import { ball, icon, ramp, rod, CREAM, PINK, RED, TAU, WHITE, WOOD, YELLOW } from './storykit';

const child = bayCast[1]!;
// two children at the seaside: no balloons; a sun hat for one, a cap for the other
const GIRL: Character = { ...child, name: 'beach girl', dress: (c) => c.hat(1.05, 0.55, 1.75, 0.6, col(0xf0d488), RED) };
const BOY: Character = { ...child, name: 'beach boy', dress: (c) => c.hat(1.08, 0.5, 1.35, 0.3, col(0x3a80d0), WHITE) };

const SAND = col(0xf0d49a), BEACH = col(0xf1dcaa), WET = col(0xe2b064), WETTER = col(0xc28c48), HOLE = col(0x7a5228), DRIFT = col(0xc6d2e4), POLE: V = [0, 0.52, -0.1];
/** Grains: a little light and shade over the sand. */
const grain = (x: number, z: number) => 1 + 0.05 * Math.sin(x * 41 + z * 17) * Math.sin(z * 37 - x * 13);
/** Where the patch's rim is, at angle `a`, in units of its size (k 1: the edge). The side towards the sea (+z) is squarer and longer, so the sand runs down to the water. */
function outline(a: number, k: number): [number, number] {
  const s = Math.sin(a), c = Math.cos(a), f = Math.max(0, c), w = k * (1 + 0.04 * Math.sin(a * 2 + 2.2) + 0.03 * Math.sin(a * 3 + 1) + 0.012 * Math.sin(a * 5));
  return [Math.sign(s) * Math.abs(s) ** (1 - 0.3 * f) * 1.3 * w, 0.05 + Math.sign(c) * Math.abs(c) ** (1 - 0.25 * f) * (c > 0 ? 1.5 : 1.05) * w];
}
/** The sand patch: a low mound with a rounded shoulder that goes steeply into the grass (an even edge), grains strewn past it, paler towards the beach (+z). */
function beach(b: Builder, lod: number, winter: boolean): void {
  // (size, height) from the middle out; the rim goes under the ground at a slant, so the outline stays clean
  const rows: [number, number][] = [[0, 0.022], [0.3, 0.022], [0.55, 0.022], [0.74, 0.022], [0.86, 0.025], [0.93, 0.026], [0.975, 0.018], [1, -0.02]];
  const C = lod === 0 ? 48 : 28, paint = (x: number, z: number) => mulc(mixc(mixc(SAND, BEACH, Math.min(1, Math.max(0, z - 0.5))), DRIFT, winter ? 0.9 : 0), grain(x, z)); // (snow lies on the sand too)
  b.add(rows.map(([k, y]) => Array.from({ length: C + 1 }, (_, j): V => {
    const [x, z] = outline((j / C) * TAU, k);
    // (towards the beach it lies down flat, to run into the beach's own sand)
    return [x, y * (1 - 0.8 * Math.min(1, Math.max(0, (z - 0.6) * 1.4))) + (k < 0.8 && z < 0.6 ? 0.004 * Math.sin(x * 13 + z * 5) * Math.sin(z * 17) : 0), z];
  })), (i, _j, p) => mulc(paint(p[0], p[2]), i > 4 && p[2] < 0.8 ? 0.93 : 1), { out: [0, 1, 0], group: 'sand' });
  // spilled sand, in loose clumps of uneven grains
  const rnd = (i: number) => (((Math.sin(i * 127.1) * 43758.5) % 1) + 1) % 1;
  if (lod === 0) for (let i = 0; i < 40; i++) {
    const clump = i >> 3, [x, z] = outline(rnd(clump) * TAU + (rnd(i + 90) - 0.5) * 0.3, 0.99 + 0.14 * rnd(i + 30) ** 2), r = 0.007 + 0.017 * rnd(i + 60) ** 2;
    blob(b, [x, 0.002, z], [r, r * 0.4, r * (0.6 + 0.5 * rnd(i))], () => paint(x, z), { rows: 2, cols: 4 });
  }
}
/** A round tower of packed sand: a flared foot, courses, a lip, battlements, and arched windows. */
function turret(b: Builder, x: number, z: number, r: number, h: number, lod = 0): void {
  const n = lod ? 10 : 14, rows: [number, number][] = [[0, 1.3], [h * 0.12, 1.08], [h * 0.45, 0.96], [h * 0.82, 0.92], [h * 0.86, 1.1], [h * 0.98, 1.1], [h, 0.8], [h - 0.004, 0.01]];
  b.add(rows.map(([y, k]) => Array.from({ length: n + 1 }, (_, j): V => { const a = (j / n) * TAU; return [x + Math.sin(a) * r * k, y, z + Math.cos(a) * r * k]; })), (i, j) => mulc(i < 1 ? WETTER : WET, grain(j * 0.07 + x, i * 0.13 + z) * (i === 2 ? 0.94 : 1)), { inside: [x, h / 2, z] });
  for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; beam(b, [x + Math.sin(a) * r * 0.86, h - 0.004, z + Math.cos(a) * r * 0.86], [x + Math.sin(a) * r * 0.86, h + r * 0.45, z + Math.cos(a) * r * 0.86], r * 0.48, r * 0.4, r * 0.14, () => mulc(WET, 1.06), { up: [Math.sin(a), 0, Math.cos(a)] }); }
  // an arched window facing the sea
  const face = z + r * 0.93;
  ball(b, [x, h * 0.54, face], [r * 0.17, r * 0.24, r * 0.08], HOLE, 5, 8);
  ball(b, [x, h * 0.54 + r * 0.16, face], [r * 0.17, r * 0.16, r * 0.08], HOLE, 5, 8);
}
function flag(b: Builder, [x, y, z]: V): void {
  rod(b, [x, y, z], [x, y + 0.36, z], 0.02, WOOD);
  ball(b, [x, y + 0.37, z], 0.018, YELLOW, 4, 8);
  const n = 8, p = (i: number, v: number): V => { const u = i / n; return [x + u * 0.24, y + 0.35 - u * 0.06 * (1 - v) - (1 - u * 0.62) * 0.14 * v, z + 0.022 * Math.sin(u * 7) * u]; };
  b.add([0, 0.5, 1].map((v) => Array.from({ length: n + 1 }, (_, i) => p(i, v))), (i) => (i ? CREAM : RED), { out: [0, 0, 1] });
}
/** A scallop shell lying on the sand: a ribbed fan. */
function shell(b: Builder, x: number, z: number, yaw: number, c: RGB, k = 1): void {
  for (let i = -2; i <= 2; i++) { const a = yaw + i * 0.45; sweep(b, [[x, 0.018, z], [x + Math.sin(a) * 0.035 * k, 0.034, z + Math.cos(a) * 0.035 * k], [x + Math.sin(a) * 0.065 * k, 0.022, z + Math.cos(a) * 0.065 * k]], circleSec(0.01 * k, 4), () => mulc(c, i % 2 ? 1 : 0.86), { up: [0, 1, 0], round: 0.8, scale: (t) => 0.4 + t }); }
  ball(b, [x, 0.022, z], 0.014 * k, mulc(c, 0.85), 4, 7);
}
/** A starfish: five plump arms with pale dots. */
function starfish(b: Builder, x: number, z: number, c: RGB): void {
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3; sweep(b, [[x, 0.028, z], [x + Math.sin(a) * 0.05, 0.028, z + Math.cos(a) * 0.05], [x + Math.sin(a + 0.14) * 0.095, 0.022, z + Math.cos(a + 0.14) * 0.095]], circleSec(0.026, 6), () => c, { up: [0, 1, 0], round: 0.9, scale: (t) => 1 - 0.65 * t }); ball(b, [x + Math.sin(a) * 0.04, 0.052, z + Math.cos(a) * 0.04], [0.008, 0.005, 0.008], CREAM, 2, 4); }
}
/** A bucket with a rim, bands and a wire handle, full of sand. */
function bucket(b: Builder, x: number, z: number): void {
  const n = 18, rows: [number, number, RGB][] = [[0, 0.066, col(0x2f70b8)], [0.05, 0.075, col(0x3a8ad8)], [0.07, 0.079, WHITE], [0.092, 0.082, col(0x3a8ad8)], [0.19, 0.1, col(0x3a8ad8)], [0.205, 0.11, col(0x5aa8ee)], [0.198, 0.092, WET], [0.23, 0.01, mulc(WET, 1.08)]];
  b.add(rows.map(([y, r]) => Array.from({ length: n + 1 }, (_, j): V => [x + Math.sin((j / n) * TAU) * r, y, z + Math.cos((j / n) * TAU) * r])), (i) => rows[i]![2], { inside: [x, 0.1, z] });
  sweep(b, Array.from({ length: 11 }, (_, i): V => { const a = (i / 10) * Math.PI; return [x - Math.cos(a) * 0.105, 0.19 + Math.sin(a) * 0.04, z + Math.sin(a) * 0.12]; }), circleSec(0.008, 6), () => WHITE, { up: [0, 1, 0], round: 0.5 });
}
/** A breaking wave running up the sand: a thin foamy lip with a scalloped edge, a rolled crest and clear green-blue water behind, streaked with foam. Its leading edge is towards -z. */
function wave(b: Builder): void {
  const NX = 44, NZ = 14, W = 1.15, Z = 0.56;
  const at = (i: number, j: number): V => {
    const u = j / NZ, x = -W + (i / NX) * 2 * W, end = Math.sqrt(Math.max(0, 1 - (x / W) ** 2));
    const lip = 0.06 * Math.abs(Math.sin(x * 7.5)) + 0.03 * Math.sin(x * 17);
    const crest = Math.exp(-(((u - 0.34) / 0.17) ** 2)) * (0.15 + 0.04 * Math.sin(x * 5)) + 0.022 * Math.sin(Math.PI * u);
    return [x, 0.012 + crest * end, Z + lip * (1 - u) + (u - 0.5) * 0.5 * (0.35 + 0.65 * end)];
  };
  b.add(Array.from({ length: NZ + 1 }, (_, j) => Array.from({ length: NX + 1 }, (_, i) => at(i, j))), (j, i) => {
    const u = j / NZ, streak = Math.sin(i * 0.9 + j * 1.7) + Math.sin(i * 0.37 - j * 1.1);
    if (j < 2 || (u > 0.3 && u < 0.44)) return WHITE;
    if (j < 3 || (u > 0.55 && streak > 1.3)) return col(0xd8f4f4);
    return mixc(col(0x8fe0dc), col(0x3f9ec8), Math.min(1, Math.max(0, (u - 0.2) * 1.3)));
  }, { out: [0, 1, 0], group: 'wave' });
  // beads of foam along the lip and the crest
  for (let k = 0; k <= 28; k++) { const i = (k / 28) * NX, a = at(i, 0), c = at(Math.min(NX, Math.max(0, i + (k % 2 ? 0.7 : -0.7))), 5); ball(b, [a[0], 0.02, a[2]], 0.018 + 0.008 * (k % 3), WHITE, 4, 7); if (k % 2) ball(b, [c[0], c[1] + 0.008, c[2]], [0.035, 0.022, 0.028], WHITE, 4, 8); }
}
/** The castle from far off: the sand, the keep, its towers and the bucket. */
function farCastle(b: Builder, winter: boolean): void {
  blob(b, [0, -0.002, 0.3], [1.3, 0.024, 1.3], () => (winter ? DRIFT : SAND), { rows: 3, cols: 12 });
  const tower = (x: number, z: number, r: number, h: number) => b.add([[0, 1.2], [h * 0.82, 0.92], [h, 1.05], [h, 0.02]].map(([y, k]) => Array.from({ length: 7 }, (_, j): V => [x + Math.sin((j / 6) * TAU) * r * k!, y!, z + Math.cos((j / 6) * TAU) * r * k!])), () => WET, { inside: [x, h / 2, z] });
  tower(0, -0.14, 0.17, 0.52); tower(0, -0.14, 0.09, 0.62);
  for (const x of [-0.3, 0.3]) tower(x, 0.1, 0.1, 0.3);
  beam(b, [-0.3, 0.08, 0.1], [0.3, 0.08, 0.1], 0.07, 0.16, 0, () => WET);
  blob(b, [-0.72, 0.11, 0.26], [0.1, 0.11, 0.1], () => col(0x3a8ad8), { rows: 3, cols: 7 });
}
const CRABT: V = [0.64, 0, 0.14];
export const sandcastle: StoryProp = {
  id: 'sandcastle', label: 'Sandcastle', cells: 1, where: 'edge', rest: [60, 140], length: 36, hours: [[9, 19]], seasons: ['spring', 'summer', 'autumn'], weather: ['clear', 'windy'],
  icon: icon('M3 21V11h3v2h2v-2h3V9h2v2h3v-1h0v3h2v-2h3v10H3zM11 9V3l5 2-5 2M10 21v-4a2 2 0 0 1 4 0v4'),
  build(b, { lod, season }) {
    if (lod === 2) return farCastle(b, season === 'winter');
    beach(b, lod, season === 'winter');
    // the keep on its mound, four towers and walls between, a moat ring of wet sand
    blob(b, [0, 0.005, -0.1], [0.5, 0.055, 0.4], (_i, _j, p) => mulc(WET, grain(p[0], p[2])), { rows: 6, cols: lod ? 14 : 28 });
    sweep(b, Array.from({ length: 33 }, (_, i): V => { const a = (i / 32) * TAU; return [Math.sin(a) * 0.58, 0.012, -0.1 + Math.cos(a) * 0.46]; }), circleSec(0.028, 5), () => WETTER, { up: [0, 1, 0], round: 0.4 });
    turret(b, 0, -0.14, 0.17, 0.5, lod);
    turret(b, 0, -0.14, 0.09, 0.58, lod);
    for (const x of [-0.3, 0.3]) turret(b, x, 0.1, 0.095, 0.25, lod);
    for (const [from, to] of [[[-0.3, 0.1], [0.3, 0.1]], [[-0.3, 0.1], [-0.3, -0.26]], [[0.3, 0.1], [0.3, -0.26]]] as const) {
      beam(b, [from[0], 0.08, from[1]], [to[0], 0.08, to[1]], 0.07, 0.15, 0, (_t, m) => mulc(WET, m % 3 ? 1 : 0.93));
      if (lod < 2) for (let k = 1; k < 4; k++) { const u = k / 4, x = from[0] + (to[0] - from[0]) * u, z = from[1] + (to[1] - from[1]) * u; ball(b, [x, 0.165, z], [0.026, 0.03, 0.026], mulc(WET, 1.06), 4, 7); }
    }
    // the gate, with a little drawbridge of sticks over the moat
    ball(b, [0, 0.055, 0.135], [0.055, 0.075, 0.02], HOLE, 6, 10);
    for (let k = -2; k <= 2; k++) rod(b, [k * 0.022, 0.035, 0.16], [k * 0.022, 0.028, 0.43], 0.019, mulc(WOOD, k % 2 ? 1.15 : 1));
    // bucket, spade, shells, a starfish and pebbles
    bucket(b, -0.72, 0.26);
    rod(b, [-0.56, 0.03, 0.46], [-0.36, 0.045, 0.52], 0.026, YELLOW);
    ball(b, [-0.57, 0.035, 0.455], [0.035, 0.016, 0.05], RED, 4, 8);
    ball(b, [-0.3, 0.032, 0.54], [0.085, 0.016, 0.06], RED, 5, 10);
    starfish(b, 0.62, 0.55, col(0xf4863a));
    shell(b, 0.24, 0.55, 0.3, PINK, 1.2); shell(b, -0.02, 0.68, -0.5, CREAM); shell(b, 0.56, -0.5, 2.4, CREAM, 1.3);
    if (lod < 2) for (const [x, z, r] of [[0.95, 0.15, 0.04], [1.0, 0.3, 0.025], [-0.9, -0.3, 0.035], [0.4, 0.75, 0.022], [-0.6, 0.7, 0.028]] as const) ball(b, [x, 0.02, z], [r, r * 0.6, r * 0.8], col(0xb8b0a4), 4, 9);
  },
  moving: {
    flag(b) { flag(b, [POLE[0], 0.57, POLE[2] - 0.04]); },
    left(b) { turret(b, -0.34, -0.36, 0.11, 0.38); },
    right(b) { turret(b, 0.34, -0.36, 0.11, 0.38); },
    crabtower(b) { turret(b, CRABT[0], CRABT[2], 0.16, 0.2); },
    wave(b) { wave(b); },
  },
  cast: { girl: { person: GIRL, coat: 0xe8607a }, boy: { person: BOY, coat: 0x3fa06a }, crab: { beast: CREATURES.crab, scale: 0.85 } },
  play(s, t) {
    const sx = Math.sign(s.entry()[0]) || 1;
    const G: Point = [-0.62 * sx, -0.3], B: Point = [sx * 0.66, -0.34];
    const girl = s.actor('girl').walk(0.2, 3, [s.entry(2.4, -0.3), [-sx * 0.2, -0.85], G]).look(0, -0.1, 3).pose('sit', 3.4, 9.6).pose('eat', 3.6, 9.4).say('happy', 9.8).hop(10, 2);
    const boy = s.actor('boy').walk(0.8, 3.4, [s.entry(2.4, 0.3), B]).look(0, -0.1, 3.4).pose('sit', 4, 10).pose('eat', 4.2, 9.8).hop(10.4, 2);
    // two new turrets rise under their hands
    const up = (name: string, a0: number, a1: number, d0: number, d1: number) => s.part(name).hide(0, a0).hide(d1, 36).scale(-1, -1, Math.max(0.05, ramp(t, a0, a1) - ramp(t, d0, d1)));
    up('left', 4.2, 8, 30.6, 31.6); up('right', 5.2, 9, 30.8, 31.8);
    for (let k = 4; k < 9; k += 0.8) { s.puff(-0.34, 0.12, -0.34, k, 'dust'); s.puff(0.34, 0.12, -0.34, k + 0.4, 'dust'); }
    // the crab: sideways across the beach, up to the flag, and it is his
    const AT: Point = [sx * 0.02, 0.4];
    const crab = s.actor('crab').walk(8, 11.5, [s.entry(2.4, 0.2), [sx * 0.7, 0.62], AT]).look(AT[0], 3, 11.5).hop(11.8, 2)
      .walk(12.4, 13.4, [[0, 0.2], [0, 0.04]]).lift(12.4, 13.4, 0.5);
    s.part('flag').follow('crab', 13.8, 31.4, [0.05, 0.075, 0.015]);
    crab.walk(14.6, 15.6, [[sx * 0.2, 0.5]]).lift(14.6, 15.6, 0);
    // the chase, the flag bobbing round the castle
    const ring = (from: number, n: number): Point[] => Array.from({ length: n }, (_, i): Point => { const a = from + sx * i * (TAU / 10); return [Math.sin(a) * 0.98, Math.cos(a) * 0.78 - 0.1]; });
    const a0 = sx * 0.3;
    crab.walk(15.8, 21.6, [...ring(a0, 12), [sx * 1.02, 0.16]]);
    girl.say('alarm', 13.6).hop(13.6, 2).walk(16.4, 22, [...ring(a0, 9), [-sx * 0.3, 0.72]]).pose('reach', 16.6, 21.6).look(CRABT[0] * sx, CRABT[2], 22);
    boy.say('alarm', 14).hop(14, 1).walk(16.8, 22, [[sx * 1.0, 0.55]]).look(CRABT[0] * sx, CRABT[2], 22).say('question', 20);
    // they give in and build him a tower of his own
    girl.walk(22.6, 23.4, [[CRABT[0] * sx - sx * 0.1, 0.55]]).look(CRABT[0] * sx, CRABT[2], 23.4).pose('sit', 23.4, 26.6).pose('eat', 23.4, 26.4).say('heart', 27.6).pose('cheer', 27.4, 29.6).hop(27.6, 3);
    boy.walk(22.6, 23.4, [[CRABT[0] * sx + sx * 0.34, -0.12]]).look(CRABT[0] * sx, CRABT[2], 23.4).pose('sit', 23.4, 26.6).pose('eat', 23.2, 26.4).pose('cheer', 27.6, 29.6).hop(27.8, 3).say('happy', 28);
    // (the tower and the crab stand on the side he came from)
    s.part('crabtower').move(-1, -1, CRABT[0] * sx - CRABT[0], 0, 0).hide(0, 23.4).hide(32, 36).scale(-1, -1, Math.max(0.05, ramp(t, 23.4, 26) - ramp(t, 31, 32)));
    for (let k = 23.6; k < 26; k += 0.6) s.puff(CRABT[0] * sx, 0.1, CRABT[2], k, 'dust');
    crab.walk(26.4, 27.4, [[CRABT[0] * sx, CRABT[2]]]).lift(26.4, 27.4, 0.23).look(CRABT[0] * sx, 3, 27.4).say('heart', 28).hop(28.4, 3);
    // a wave comes in, takes the new towers, and the crab hands the flag back
    s.part('wave').hide(0, 29.2).hide(33.4, 36).move(-1, -1, 0, -0.03 * ramp(t, 32, 33.4), 1.25 - 1.5 * ramp(t, 29.2, 31.2) + 1.45 * ramp(t, 31.8, 33.4));
    for (let k = 0; k < 6; k++) s.puff(-0.6 + k * 0.24, 0.12, 0.2, 30.9 + (k % 3) * 0.12, 'splash');
    crab.lift(31, 31.6, 0).walk(32, 35, [[sx * 1.4, 0.5], s.entry(2.4, 0.2)]);
    girl.walk(32.6, 35.8, [G, [-sx * 0.2, -0.85], s.entry(2.4, -0.3)]);
    boy.walk(32.6, 35.8, [B, s.entry(2.4, 0.3)]);
    s.sound('squeak', 13.6); s.sound('gasp', 14); s.sound('cheer', 27.6); s.sound('splash', 30.6);
  },
};

