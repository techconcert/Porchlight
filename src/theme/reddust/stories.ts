// Red Dust's story props (R15 #223). Low gravity is the running joke: everything bounces slow and high. Everyone outside wears a suit.
import { circleSec, col, mulc, sweep, type Builder, type RGB, type V } from '../geo';
import { ball, icon, rod, TAU } from '../wildwood/storykit';
import type { ActorVerbs, Point, StoryKit, StoryProp } from '../stories';
import { redCast } from './cast';

const ORANGE = col(0xf07024), WHITE = col(0xf4f4f2), STEEL = col(0x8c96a4), DARK = col(0x3a404a), GOLD = col(0xf6c23c), CYAN = col(0x58dce8), PINK = col(0xf58aa8), SPONGE = col(0xf6d9a0), RED = col(0xd8342c), CHOC = col(0x6a3a26);

/** n slow, high bounces from t0, each `d` seconds long (a sixth of a g). */
const bounce = (a: ActorVerbs, t0: number, n: number, h = 0.34, d = 1.1): ActorVerbs => { for (let i = 0; i < n; i++) a.lift(t0 + i * d, t0 + (i + 0.5) * d, h).lift(t0 + (i + 0.5) * d, t0 + (i + 1) * d, 0); return a; };
/** An upright rounded drum from y0 to y1. */
const drum = (b: Builder, [x, z]: Point, y0: number, y1: number, r: number, colour: RGB, seg: number): void => { sweep(b, [[x, y0, z], [x, (y0 + y1) / 2, z], [x, y1, z]], circleSec(r, seg), () => colour, { up: [0, 0, 1], round: 0.25 }); };

// ---------------------------------------------------------------------------------------------- supply drop
const PAD: Point = [-0.3, -0.25], BOX: Point = [0.42, 0.45], BW = 0.2, BH = 0.26;
/** A flat ring of the landing target, slightly domed. */
function ring(b: Builder, r0: number, r1: number, y: number, colour: RGB, seg: number): void {
  b.add([r0, r0 + 0.02, r1 - 0.02, r1].map((r, i) => Array.from({ length: seg }, (_, j): V => { const a = (j / seg) * TAU; return [PAD[0] + Math.cos(a) * r, i === 0 || i === 3 ? 0.002 : y, PAD[1] + Math.sin(a) * r]; })), () => colour, { wrapJ: true, out: [0, 1, 0] });
}
/** One gore-striped canopy, with its four lines down to the crate. */
function chute(b: Builder, lod: number): void {
  const [x, z] = BOX, C = lod ? 12 : 24, R = lod ? 4 : 7, top = 1.12;
  b.add(Array.from({ length: R + 1 }, (_, i) => Array.from({ length: C }, (_, j): V => { const a = (j / C) * TAU, u = (i / R) * 1.45, scallop = 1 + 0.07 * (i / R) ** 3 * (j % (C / 6) ? 1 : -1); return [x + Math.cos(a) * 0.5 * Math.sin(u) * scallop, top - 0.34 * (1 - Math.cos(u)), z + Math.sin(a) * 0.5 * Math.sin(u) * scallop]; })), (_i, j) => (Math.floor((j / C) * 6) % 2 ? WHITE : ORANGE), { wrapJ: true, inside: [x, top - 0.4, z] });
  for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; rod(b, [x + Math.cos(a) * 0.49, top - 0.3, z + Math.sin(a) * 0.49], [x + Math.cos(a) * BW * 0.7, BH, z + Math.sin(a) * BW * 0.7], 0.009, WHITE); }
}
/** The chute come to rest: a heap of folded cloth. */
function heap(b: Builder, lod: number): void {
  const C = lod ? 14 : 30, R = lod ? 4 : 7, x = BOX[0] - 0.05, z = BOX[1] - 0.5;
  b.add(Array.from({ length: R + 1 }, (_, i) => Array.from({ length: C }, (_, j): V => { const a = (j / C) * TAU, u = i / R, fold = 0.5 + 0.5 * Math.sin(a * 7 + u * 4), r = 0.38 * u * (1 + 0.16 * Math.sin(a * 3 + 1)); return [x + Math.cos(a) * r, 0.006 + (1 - u * u) * (0.06 + 0.085 * fold) + 0.02 * fold * (1 - u), z + Math.sin(a) * r * 0.72]; })), (_i, j) => mulc(Math.floor((j / C) * 6) % 2 ? WHITE : ORANGE, 0.9 + 0.14 * Math.sin((j / C) * TAU * 7)), { wrapJ: true, out: [0, 1, 0] });
}
function crate(b: Builder, lod: number): void {
  const [x, z] = BOX, seg = lod ? 3 : 8;
  // a rounded case: orange sides, white corner posts and bands, steel latches
  sweep(b, [[x, 0.005, z], [x, BH / 2, z], [x, BH - 0.02, z]], squircle(BW, seg), () => ORANGE, { up: [0, 0, 1], round: 0.15 });
  for (const y of [0.04, BH - 0.05]) sweep(b, [[x, y - 0.018, z], [x, y + 0.018, z]], squircle(BW + 0.012, seg), () => WHITE, { up: [0, 0, 1], round: 0.5 });
  for (const s of [-1, 1]) { ball(b, [x + s * 0.09, BH * 0.52, z + BW + 0.004], [0.028, 0.04, 0.012], STEEL, 4, 8); ball(b, [x + s * 0.09, BH * 0.52, z + BW + 0.014], [0.012, 0.016, 0.008], GOLD, 3, 6); }
  drum(b, [x, z], BH - 0.024, BH - 0.012, BW * 0.8, DARK, lod ? 8 : 16); // the dark inside
}
/** A rounded square of half-width w. */
function squircle(w: number, seg: number): [number, number][] {
  return Array.from({ length: seg * 4 }, (_, i): [number, number] => { const a = (i / (seg * 4)) * TAU, c = Math.cos(a), s = Math.sin(a), k = w / (Math.abs(c) ** 4 + Math.abs(s) ** 4) ** 0.25; return [c * k, s * k]; });
}
function lid(b: Builder, lod: number): void {
  const [x, z] = BOX;
  sweep(b, [[x, BH - 0.015, z], [x, BH + 0.02, z], [x, BH + 0.04, z]], squircle(BW + 0.014, lod ? 3 : 8), () => mulc(ORANGE, 1.12), { up: [0, 0, 1], round: 0.6 });
  drum(b, [x, z], BH + 0.03, BH + 0.055, 0.07, WHITE, lod ? 8 : 14);
}
const CY = BH - 0.02;
function cake(b: Builder, lod: number): void {
  const [x, z] = BOX, n = lod ? 10 : 24;
  drum(b, [x, z], CY, CY + 0.016, 0.185, STEEL, n);
  for (const [y, r, h] of [[0.016, 0.16, 0.09], [0.106, 0.11, 0.08]] as const) {
    drum(b, [x, z], CY + y, CY + y + h, r, SPONGE, n);
    drum(b, [x, z], CY + y + h * 0.42, CY + y + h * 0.56, r * 1.015, RED, n); // jam
    drum(b, [x, z], CY + y + h - 0.022, CY + y + h + 0.008, r * 1.05, PINK, n); // icing and its drips
    for (let k = 0; k < (lod ? 6 : 13); k++) { const a = (k / (lod ? 6 : 13)) * TAU; ball(b, [x + Math.cos(a) * r, CY + y + h - 0.022 - 0.012 * (k % 3), z + Math.sin(a) * r], [0.017, 0.022 + 0.008 * (k % 2), 0.017], PINK, 4, 7); }
  }
  for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU + 0.2; ball(b, [x + Math.cos(a) * 0.137, CY + 0.13, z + Math.sin(a) * 0.137], [0.024, 0.027, 0.024], RED, 5, 8); }
  for (const [k, c] of [CYAN, GOLD, CHOC].entries()) { const a = (k / 3) * TAU + 0.5, p: V = [x + Math.cos(a) * 0.055, CY + 0.19, z + Math.sin(a) * 0.055]; rod(b, p, [p[0], p[1] + 0.085, p[2]], 0.022, c); }
}
function flames(b: Builder): void {
  const [x, z] = BOX;
  b.glow = 0.9;
  for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU + 0.5, p: V = [x + Math.cos(a) * 0.055, CY + 0.297, z + Math.sin(a) * 0.055]; ball(b, p, [0.019, 0.033, 0.019], col(0xff8a10), 5, 8); ball(b, [p[0], p[1] - 0.006, p[2] + 0.008], [0.01, 0.016, 0.013], col(0xfff0a0), 4, 6); }
  b.glow = 0;
}

const supplyDrop: StoryProp = {
  id: 'supplydrop', label: 'Supply drop', cells: 1, where: 'land', rest: [80, 170], length: 33,
  icon: icon('M4 9a8 6 0 0 1 16 0H4zM4 9l6 7M20 9l-6 7M12 9v7M9 16h6v5H9z'),
  build(b, { lod }) {
    const seg = lod === 2 ? 6 : lod ? 18 : 32;
    ring(b, 0.34, 0.48, 0.028, ORANGE, seg); ring(b, 0.2, 0.34, 0.022, WHITE, seg); ring(b, 0, 0.2, 0.026, ORANGE, seg);
    if (lod < 2) for (const s of [-1, 1]) sweep(b, [[PAD[0] - 0.12, 0.033, PAD[1] - 0.12 * s], [PAD[0] + 0.12, 0.033, PAD[1] + 0.12 * s]], circleSec(0.022, 6), () => WHITE, { up: [0, 1, 0], round: 0.6 });
    // lamps round the pad
    if (lod < 2) for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.79, p: Point = [PAD[0] + Math.cos(a) * 0.54, PAD[1] + Math.sin(a) * 0.54]; drum(b, p, 0, 0.07, 0.03, DARK, 6); b.glow = 0.6; ball(b, [p[0], 0.085, p[1]], 0.028, GOLD, 4, 7); b.glow = 0; }
    // the windsock mast
    const mx = PAD[0] - 0.5, mz = PAD[1] - 0.3;
    drum(b, [mx, mz], 0, 0.05, 0.075, DARK, lod ? 6 : 10);
    rod(b, [mx, 0.03, mz], [mx, 0.86, mz], 0.032, STEEL);
    const sock = lod === 2 ? 2 : 6;
    for (let k = 0; k < sock; k++) { const u0 = k / sock, u1 = (k + 1) / sock; sweep(b, [[mx + u0 * 0.42, 0.82 - 0.09 * u0 * u0, mz], [mx + u1 * 0.42, 0.82 - 0.09 * u1 * u1, mz]], circleSec(1, lod === 2 ? 4 : lod ? 7 : 12), () => (k % 2 ? WHITE : ORANGE), { up: [0, 1, 0], scale: (t) => 0.095 - 0.055 * (u0 + (u1 - u0) * t) }); }
    ball(b, [mx, 0.88, mz], 0.035, RED, 4, 8);
  },
  moving: {
    chute: (b) => chute(b, 0), heap: (b) => heap(b, 0), crate: (b) => crate(b, 0), lid: (b) => lid(b, 0), cake: (b) => cake(b, 0), flames,
  },
  cast: { boss: { person: redCast[0]! }, kid: { person: redCast[1]! }, chef: { person: redCast[6]! } },
  play(s, t) {
    // the drop: down under the canopy, swinging, and wide of the mark
    const u = Math.min(1, t / 9), fall = 2.1 * (1 - u), dx = -0.72 * (1 - u) ** 0.6 + 0.16 * Math.sin(t * 1.9) * (1 - u), dz = -0.7 * (1 - u);
    const CARRY = 25, carry = (name: string, y: number) => s.part(name).follow('boss', CARRY, 33, [0, y, 0.25]);
    for (const n of ['chute', 'heap', 'crate', 'lid', 'cake', 'flames']) s.part(n).hide(0, 0.3).hide(32.4, 34);
    s.part('chute').move(0, 0, dx, fall, dz).hide(9, 34);
    s.part('heap').hide(0, 9);
    // the others bring the lid and the folded chute, held over their heads
    if (t >= CARRY + 0.3) s.part('lid').follow('kid', CARRY + 0.3, 33, [0, 0.42, 0]).scale(31.1, 31.7, 0.05);
    if (t >= CARRY + 0.7) s.part('heap').follow('chef', CARRY + 0.7, 33, [0, 0.42, 0]).scale(CARRY + 0.7, CARRY + 1.2, 0.55).scale(31.5, 32.1, 0.05);
    if (t < CARRY) { s.part('crate').move(0, 0, dx, fall, dz); s.part('lid').move(0, 0, dx, fall, dz); }
    s.puff(BOX[0] - 0.2, 0.03, BOX[1] + 0.1, 9, 'dust'); s.puff(BOX[0] + 0.2, 0.03, BOX[1], 9.05, 'dust'); s.sound('thud', 9);
    // the lid sails off in a slow arc and lands behind
    if (t < CARRY + 0.3) s.part('lid').move(14, 15.4, 0.3, 0.75, -0.25).move(15.4, 17, 0.22, -1.01, -0.2).turn(14, 17, -TAU, 0, -0.25);
    s.sound('pop', 14);
    // the cake rises out on its tray
    s.part('cake').hide(0, 14.2).move(14.2, 14.3, 0, -0.14, 0).move(14.4, 16, 0, 0.19, 0);
    s.part('flames').hide(0, 15.6).move(14.2, 14.3, 0, -0.14, 0).move(14.4, 16, 0, 0.19, 0).hide(21.6, 34);
    for (let k = 0; k < 3; k++) s.puff(BOX[0] - 0.05 + 0.05 * k, CY + 0.36, BOX[1], 21.6 + 0.1 * k, 'wisp');
    if (t >= CARRY) { carry('crate', 0.1); carry('cake', 0.335); }
    for (const n of ['crate', 'cake']) s.part(n).scale(31.8, 32.4, 0.05);
    // the crew: wait at the mark, watch it miss, bounce over
    const [bx, bz] = BOX;
    const crew = [
      ['boss', [PAD[0] + 0.02, PAD[1] + 0.18], [bx - 0.46, bz + 0.02], 0],
      ['kid', [PAD[0] + 0.3, PAD[1] - 0.12], [bx + 0.44, bz + 0.12], 0.25],
      ['chef', [PAD[0] - 0.3, PAD[1] - 0.02], [bx + 0.08, bz - 0.44], 0.5],
    ] as const;
    for (const [i, [name, wait, round, lag]] of crew.entries()) {
      const a = s.actor(name), W: Point = [wait[0], wait[1]], R: Point = [round[0], round[1]];
      a.walk(0.2 + lag, 4 + lag, [s.entry(undefined, i * 0.2 - 0.2), W]).look(-0.4, 1.2, 4 + lag).pose('point', 4.5 + lag, 6.5).say(i ? 'happy' : 'question', 4.6 + lag);
      if (t >= 6.5) a.look(bx + dx, bz + dz, 6.5);
      a.say('alarm', 9.1 + lag * 0.4).walk(10.2 + lag, 13.5 + lag, [name === 'chef' ? [bx - 0.3, bz - 0.55] : W, R]).look(bx, bz, 13.5 + lag);
      bounce(a, 10.2 + lag, 3);
      if (name === 'boss') a.pose('reach', 13.6, 14.3);
      bounce(a.say('heart', 16 + lag * 2), 15.6 + lag, 3, 0.42 - lag * 0.2, 1.3).pose('cheer', 15.6 + lag, 19.6);
      if (name === 'kid') a.pose('crouch', 20.4, 22.4).say('music', 22.4);
      else a.pose('point', 20.4, 22.4).say('happy', 22 + lag);
    }
    s.sound('cheer', 15.6);
    // off home with it, the cake held level while everybody else bounces
    s.actor('boss').walk(CARRY, 32.6, [s.entry(1.5, -0.1), s.entry(undefined, -0.1)]);
    for (const [name, side, lag] of [['kid', 0.35, 0.3], ['chef', -0.45, 0.7]] as const) bounce(s.actor(name).walk(CARRY + lag, 31.4 + lag, [s.entry(1.5, side), s.entry(undefined, side)]), CARRY + lag, 5, 0.28, 1.2);
  },
};

// ---------------------------------------------------------------------------------------------- odd little hatch
const HY = 0.17, HR = 0.25, HZ = 0.1;
const LIME = col(0x8ee03c), ROCK = col(0x8a5440);
/** A weathered rock like the world's own mesas: flat beds laid one on another, each with a ragged rounded edge and a shade of its own. */
function boulder(b: Builder, x: number, z: number, r: number, h: number, lod: number, k: number): void {
  const n = r > 0.2 ? 3 : 2, step = h / n, C = lod === 2 ? 6 : lod ? 10 : 15;
  const profile: [number, number][] = lod === 2 ? [[1, -0.05], [0.95, 0.9], [0, 1]] : [[0.94, -0.05], [1.04, 0.35], [0.98, 0.8], [0.84, 1], [0, 1.04]];
  for (let i = 0; i < n; i++) {
    const w = r * (1 - 0.17 * i), cx = x + 0.025 * Math.sin(k * 2 + i * 2.4) * i, cz = z + 0.025 * Math.cos(k + i * 1.9) * i, tone = mulc(ROCK, [0.9, 1.18, 1.02][i]!);
    b.add(profile.map(([f, y]) => Array.from({ length: C }, (_, j): V => {
      const a = (j / C) * TAU, q = w * f * (1 + 0.15 * Math.sin(a * 3 + k + i * 2) + 0.09 * Math.sin(a * 5 - k * 2 + i));
      return [cx + Math.cos(a) * q, step * (i + y * (1 + 0.12 * Math.sin(a * 2 + k + i))), cz + Math.sin(a) * q * 0.86];
    })), (row) => mulc(tone, row >= profile.length - 2 ? 1.28 : 1), { wrapJ: true, inside: [cx, step * (i + 0.4), cz] });
  }
}
function collar(b: Builder, lod: number): void {
  const n = lod === 2 ? 8 : lod ? 12 : 18;
  // an open ring of a wall round a dark shaft, with a lip of bright metal
  b.add([[HR + 0.05, 0], [HR + 0.02, HY - 0.02], [HR, HY], [HR - 0.06, HY], [HR - 0.075, HY - 0.03], [HR - 0.09, 0.02]].map(([r, y]) => Array.from({ length: n }, (_, j): V => [Math.cos((j / n) * TAU) * r!, y!, HZ + Math.sin((j / n) * TAU) * r!])), (i) => (i === 0 ? GOLD : i < 4 ? STEEL : DARK), { wrapJ: true, inside: [0, -0.3, HZ] });
  drum(b, [0, HZ], 0, 0.02, HR - 0.08, col(0x14181c), n);
  if (lod === 0) for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + 0.2; ball(b, [Math.cos(a) * (HR + 0.035), 0.075, HZ + Math.sin(a) * (HR + 0.035)], 0.018, DARK, 3, 6); }
}
/** The lid, shut: a domed cap with a wheel, plated and ribbed underneath. Its hinge is at the back of the collar. */
function cap(b: Builder, lod: number): void {
  const n = lod ? 10 : 16;
  b.add([[HR - 0.02, HY], [HR - 0.015, HY + 0.035], [HR - 0.07, HY + 0.065], [0.09, HY + 0.085], [0, HY + 0.09]].map(([r, y]) => Array.from({ length: n }, (_, j): V => [Math.cos((j / n) * TAU) * r!, y!, HZ + Math.sin((j / n) * TAU) * r!])), (i) => (i === 1 ? ORANGE : mulc(WHITE, 0.92)), { wrapJ: true, inside: [0, HY - 0.3, HZ] });
  sweep(b, Array.from({ length: n + 1 }, (_, i): V => [Math.cos((i / n) * TAU) * 0.09, HY + 0.12, HZ + Math.sin((i / n) * TAU) * 0.09]), circleSec(0.018, 5), () => ORANGE, { up: [0, 1, 0] });
  for (const a of [0, Math.PI / 2]) rod(b, [-Math.cos(a) * 0.09, HY + 0.12, HZ - Math.sin(a) * 0.09], [Math.cos(a) * 0.09, HY + 0.12, HZ + Math.sin(a) * 0.09], 0.022, ORANGE);
  rod(b, [0, HY + 0.08, HZ], [0, HY + 0.125, HZ], 0.035, STEEL);
  b.add([0, 0.09, HR - 0.02].map((r) => Array.from({ length: n }, (_, j): V => [Math.cos((j / n) * TAU) * r, HY, HZ + Math.sin((j / n) * TAU) * r])), (i) => (i === 1 ? DARK : STEEL), { wrapJ: true, out: [0, -1, 0] });
  for (const a of [0.78, -0.78]) rod(b, [-Math.cos(a) * 0.17, HY - 0.006, HZ - Math.sin(a) * 0.17], [Math.cos(a) * 0.17, HY - 0.006, HZ + Math.sin(a) * 0.17], 0.025, DARK);
}
/** The little green one, its feet at the origin, facing +z. */
function alien(b: Builder, lod: number): void {
  const d = lod ? 0 : 1;
  sweep(b, [[0, 0, 0], [0, 0.08, 0], [0, 0.19, 0]], circleSec(0.075, d ? 14 : 8), () => LIME, { up: [0, 0, 1], round: 0.8, scale: (t) => 1.1 - 0.45 * t });
  ball(b, [0, 0.27, 0], [0.135, 0.105, 0.11], LIME, d ? 10 : 6, d ? 18 : 10);
  for (const s of [-1, 1]) {
    ball(b, [s * 0.056, 0.285, 0.087], [0.043, 0.052, 0.03], WHITE, 6, 10);
    ball(b, [s * 0.052, 0.282, 0.115], [0.022, 0.028, 0.01], col(0x101418), 5, 8);
    ball(b, [s * 0.046, 0.294, 0.125], 0.007, WHITE, 3, 5);
    rod(b, [s * 0.05, 0.35, 0], [s * 0.1, 0.44, 0], 0.016, LIME);
    ball(b, [s * 0.105, 0.455, 0], 0.028, PINK, 5, 8);
    sweep(b, [[s * 0.06, 0.15, 0], [s * 0.12, 0.13, 0.04], [s * 0.13, 0.18, 0.08]], circleSec(0.022, 7), () => LIME, { up: [0, 0, 1], round: 0.9 });
  }
  sweep(b, [[-0.035, 0.225, 0.104], [0, 0.212, 0.112], [0.035, 0.225, 0.104]], circleSec(0.007, 5), () => col(0x2a5a1a), { up: [0, 0, 1], round: 0.9 });
}
/** A big daisy of a flower that nothing on Mars could have grown. */
function flower(b: Builder): void {
  sweep(b, [[0, 0, 0], [0.015, 0.08, 0], [0, 0.16, 0]], circleSec(0.012, 6), () => col(0x3aa040), { up: [0, 0, 1], round: 0.6 });
  ball(b, [0.035, 0.06, 0], [0.035, 0.009, 0.018], col(0x3aa040), 4, 8);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; ball(b, [Math.cos(a) * 0.055, 0.17 + Math.sin(a) * 0.055, 0], [0.038, 0.038, 0.016], PINK, 5, 8); }
  ball(b, [0, 0.17, 0.016], [0.033, 0.033, 0.018], GOLD, 5, 10);
}
const oddHatch: StoryProp = {
  id: 'oddhatch', label: 'Odd little hatch', cells: 1, where: 'land', near: 'rock', face: 'away', rest: [80, 170], length: 30, hours: [[17, 21]],
  icon: icon('M4 18h16M6 18v-3h12v3M7 15c0-4 10-4 10 0M12 11V7M10 5h4'),
  build(b, { lod }) {
    collar(b, lod);
    boulder(b, -0.45, -0.28, 0.25, 0.4, lod, 1);
    boulder(b, 0.1, -0.48, 0.3, 0.55, lod, 4);
    if (lod < 2) { boulder(b, 0.5, -0.22, 0.16, 0.22, lod, 2); boulder(b, -0.55, 0.12, 0.09, 0.12, 1, 5); }
  },
  moving: { cap: (b) => cap(b, 0), flower },
  cast: { green: { thing: (b) => alien(b, 0) }, walker: { person: redCast[5]! } },
  play(s, t) {
    const sx = Math.sign(s.entry()[0]) || 1;
    // the lid: a crack, then wide open on its back hinge, and shut again
    const open = (t0: number, t1: number, a: number, b = a) => (t < t0 || t >= t1 ? 0 : a + (b - a) * Math.min(1, (t - t0) / 0.5)) * Math.min(1, Math.max(0, (t1 - t) / 0.3));
    const swing = open(3, 6.9, 0.55) + open(8.6, 11.6, 1.9) + open(14.2, 16.2, 1.9) + open(19, 23.2, 1.9);
    // (the part turns about the middle of its foot: move it so that the back edge stays put)
    const back = HR - 0.02;
    s.part('cap').turn(0, 0, -swing).move(0, 0, 0, back * Math.sin(swing), -back * (1 - Math.cos(swing)));
    s.sound('pop', 3); s.sound('squeak', 9); s.sound('squeak', 19.5);
    // the alien: eyes over the rim, then right out; down in a flash when looked at
    const a = s.actor('green').at(0, HZ).hide(0, 3.1).lift(0, 0, -0.34);
    a.lift(3.3, 4.3, -0.14).look(sx * 0.6, 1.6, 4.5).look(-sx * 0.6, 1.6, 5.6).lift(6.5, 6.75, -0.34).hide(6.9, 8.7)
      .lift(8.8, 9.6, 0.13).say('music', 9.4).look(sx * 0.3, 1.5, 9.8).hop(10.3, 2).lift(11.25, 11.5, -0.34).hide(11.6, 14.4)
      .lift(14.5, 15, 0.02).say('question', 14.6).lift(15.9, 16.1, -0.34).hide(16.2, 19.2)
      // the flower
      .lift(19.3, 20.1, 0.13).say('heart', 20.4).lift(22.7, 23.1, -0.34).hide(23.2, 30);
    // the flower comes up in its arms, is set down on the shut lid
    const put = Math.min(1, Math.max(0, (t - 21.4) / 0.9));
    s.part('flower').hide(0, 19.3).hide(29.4, 30);
    s.part('flower').move(0, 0, 0.13 - 0.06 * put, t < 21.4 ? Math.min(0.26, -0.2 + (t - 19.3) * 0.6) : 0.26 - (0.26 - HY) * put + 0.1 * Math.sin(Math.PI * put), HZ + 0.1 + (HR - 0.095) * put);
    // the walker: in, a look back over the shoulder just too late, twice, then finds the flower
    const w = s.actor('walker'), spot: Point = [sx * 0.7, 0.55];
    w.walk(1, 5, [s.entry(), spot]).look(sx * 2.4, 1.4, 5).say('question', 6.3).look(0, HZ, 6.4).say('question', 7)
      .look(sx * 2.4, 1.4, 8).look(0, HZ, 11.2).say('alarm', 11.3).hop(11.3, 1);
    // creeps closer, turns away once more
    w.walk(12, 13.8, [[sx * 0.5, 0.42]]).look(0, HZ, 13.8).pose('crouch', 14, 16.4).look(sx * 2.4, 1.4, 17)
      .look(0, HZ, 23.6).say('heart', 24.2);
    bounce(w, 24.4, 2, 0.3, 1.1);
    w.walk(27, 29.8, [s.entry(1.3), s.entry()]);
    if (t >= 25) s.part('flower').follow('walker', 25, 30, [0.09, 0.1, 0.09]);
    s.part('flower').scale(29, 29.4, 0.05);
  },
};

// ---------------------------------------------------------------------------------------------- golf tee
const TEE: Point = [-0.5, 0.45], DOME: Point = [0.55, -0.6], DR = 0.4, BR = 0.065;
/** Where the ball strikes the dome: high on the side the camera sees. */
const HIT_AT: V = [DOME[0] - DR * 0.42, 0.06 + DR * 0.92 * 0.8 + BR, DOME[1] + DR * 0.45];
/** A silver-white pressure dome on a graphite ring, seamed, with a lamp on top: what the ball pings off. */
function domelet(b: Builder, lod: number): void {
  const [x, z] = DOME, n = lod === 2 ? 6 : lod ? 12 : 24, R = lod === 2 ? 2 : lod ? 4 : 8;
  drum(b, DOME, 0, 0.07, DR + 0.035, DARK, n);
  b.add(Array.from({ length: R + 1 }, (_, i) => { const th = (i / R) * Math.PI / 2; return Array.from({ length: n }, (_, j): V => [x + Math.cos((j / n) * TAU) * DR * Math.cos(th), 0.06 + DR * 0.92 * Math.sin(th), z + Math.sin((j / n) * TAU) * DR * Math.cos(th)]); }), (i, j) => mulc(WHITE, (j % (n / 4) === 0 ? 0.68 : 0.94) * (i === 2 ? 0.8 : 1)), { wrapJ: true, inside: [x, 0, z] });
  drum(b, DOME, 0.06 + DR * 0.9, 0.06 + DR * 0.92 + 0.05, 0.07, ORANGE, lod ? 6 : 12);
  if (lod < 2) for (const a of [1.2, 2.2]) ball(b, [x + Math.cos(a) * DR * 0.93, 0.2, z + Math.sin(a) * DR * 0.93], [0.06, 0.06, 0.035], CYAN, 4, 8);
}
/** A round green mat, the bag of clubs and a tall flag. */
function teeing(b: Builder, lod: number): void {
  const [x, z] = TEE, n = lod === 2 ? 8 : lod ? 12 : 18;
  drum(b, [x + 0.08, z], 0, 0.02, 0.3, col(0x2fa866), n);
  if (lod < 2) { rod(b, [x + 0.2, 0.01, z], [x + 0.2, 0.05, z], 0.018, WHITE); if (lod === 0) drum(b, [x + 0.08, z], 0.014, 0.024, 0.23, col(0x3cbc74), n); }
  const bx = x - 0.24, bz = z - 0.22;
  sweep(b, [[bx, 0, bz], [bx - 0.02, 0.17, bz], [bx - 0.045, 0.34, bz]], circleSec(0.08, lod ? 7 : 14), (t) => (t > 0.9 || t < 0.1 ? DARK : ORANGE), { up: [0, 0, 1], round: 0.3 });
  if (lod < 2) for (const [dx, dz, h] of [[-0.03, 0.02, 0.17], [0.02, -0.02, 0.13], [-0.01, -0.03, 0.2]] as const) { rod(b, [bx - 0.045 + dx, 0.32, bz + dz], [bx - 0.08 + dx * 2, 0.34 + h, bz + dz * 2], 0.016, STEEL); ball(b, [bx - 0.08 + dx * 2, 0.34 + h, bz + dz * 2], [0.035, 0.028, 0.024], mulc(STEEL, 1.3), 4, 7); }
  // the flag
  const fx = -0.8, fz = -0.45;
  rod(b, [fx, 0, fz], [fx, 0.9, fz], 0.028, WHITE);
  const W = lod === 2 ? 2 : 8;
  b.add([0, 1].map((i) => Array.from({ length: W + 1 }, (_, j): V => { const u = j / W; return [fx + u * 0.38, 0.88 - i * 0.24 * (1 - u * 0.75) - u * 0.04, fz + 0.045 * Math.sin(u * 7)]; })), (_i, j) => mulc(RED, 1 + 0.15 * Math.sin((j / W) * 7)), { out: [0, 0, 1] });
  ball(b, [fx, 0.92, fz], 0.032, GOLD, 4, 8);
}
/** The club, held at its grip (the origin): a shaft down and forward to a fat head. */
function club(b: Builder): void {
  rod(b, [0, 0.03, 0], [0, -0.17, 0.17], 0.026, STEEL);
  ball(b, [0.03, -0.18, 0.18], [0.08, 0.04, 0.05], GOLD, 5, 9);
}
/** The fetch rover: a low orange tray on four fat wheels with a camera mast and a scoop, facing +z. */
function fetcher(b: Builder, lod: number): void {
  const n = lod ? 8 : 14;
  sweep(b, [[0, 0.11, -0.14], [0, 0.11, 0], [0, 0.11, 0.14]], squircle(1, lod ? 2 : 4).map(([u, v]): [number, number] => [u * 0.11, v * 0.05]), () => ORANGE, { up: [0, 1, 0], round: 0.6 });
  for (const s of [-1, 1]) for (const z of [-0.11, 0.11]) { sweep(b, [[s * 0.11, 0.065, z], [s * 0.17, 0.065, z]], circleSec(0.065, n), () => DARK, { up: [0, 1, 0], round: 0.5 }); ball(b, [s * 0.172, 0.065, z], [0.012, 0.028, 0.028], WHITE, 4, 8); }
  rod(b, [-0.05, 0.14, -0.08], [-0.05, 0.3, -0.08], 0.022, STEEL);
  ball(b, [-0.05, 0.33, -0.07], [0.055, 0.042, 0.045], WHITE, 5, 9);
  ball(b, [-0.05, 0.33, -0.025], 0.022, CYAN, 4, 7);
  for (const s of [-1, 1]) rod(b, [s * 0.055, 0.11, 0.14], [s * 0.04, 0.05, 0.23], 0.022, STEEL);
}
const golfTee: StoryProp = {
  id: 'golftee', label: 'Golf tee', cells: 1, where: 'land', rest: [80, 170], length: 30,
  icon: icon('M10 21V3l8 3-8 4M6 21h9M16 17.5a1 1 0 1 0 2 0 1 1 0 0 0-2 0z'),
  build(b, { lod }) { teeing(b, lod); domelet(b, lod); },
  moving: {
    ball(b) { ball(b, [TEE[0] + 0.2, 0.05 + BR, TEE[1]], BR, WHITE, 6, 10); },
    // the flight's trail (three fading copies) and the star where it strikes
    ...Object.fromEntries([0.8, 0.62, 0.46].map((k, i) => [`trail${i}`, (b: Builder) => { b.glow = 0.5; ball(b, [TEE[0] + 0.2, 0.05 + BR, TEE[1]], BR * k, WHITE, 4, 7); b.glow = 0; }])),
    ping(b) {
      const [px, py, pz] = HIT_AT; b.glow = 1;
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, r = i % 2 ? 0.17 : 0.27; rod(b, [px + Math.cos(a) * 0.08, py + Math.sin(a) * 0.08, pz + 0.04], [px + Math.cos(a) * r, py + Math.sin(a) * r, pz + 0.04], 0.04, GOLD, 0.1); }
      b.glow = 0;
    },
  },
  cast: { golfer: { person: redCast[0]! }, pal: { person: redCast[1]! }, rover: { thing: (b) => fetcher(b, 0) }, iron: { thing: club } },
  play(s, t) {
    const [x, z] = TEE, home: V = [x + 0.2, 0.05 + BR, z];
    const g = s.actor('golfer'), pal = s.actor('pal'), stand: Point = [home[0] - 0.22, z]; // (side-on to the camera, so the whole swing shows)
    g.walk(0.2, 4, [s.entry(), [x + 0.1, z + 0.4], stand]).look(home[0], home[2], 4).hold('iron', 0, 30);
    // two waggles, a long look, and the swing: back and up, through the ball, and a held follow-through
    g.pose('point', 4.8, 5.4).pose('point', 5.8, 6.4).pose('backswing', 7.1, 9.02).pose('followthrough', 8.78, 10.8);
    pal.walk(0.6, 4.4, [s.entry(undefined, 0.4), [0.3, 0.75]]).look(x, z, 4.4);
    // the ball: a slow arc that stays in the picture, ping off the dome's near side, up again and down behind it
    const land: V = [-0.02, BR, -0.78];
    const arc = (a: V, c: V, t0: number, t1: number, h: number, at: number): V => { const u = Math.min(1, Math.max(0, (at - t0) / (t1 - t0))); return [a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u + 4 * h * u * (1 - u), a[2] + (c[2] - a[2]) * u]; };
    const rest: Point = [land[0], land[2]];
    const fly = (at: number): V => at < 8.9 ? home : at < 12.4 ? arc(home, HIT_AT, 8.9, 12.4, 0.7, at) : at < 15.2 ? arc(HIT_AT, land, 12.4, 15.2, 0.6, at) : at < 23.8 ? arc(land, land, 15.2, 16.4, 0.16, at) : home;
    const p = fly(t);
    [0.22, 0.44, 0.66].forEach((lag, i) => { const q = fly(t - lag); s.part(`trail${i}`).hide(0, 8.9 + lag).hide(15.2, 30).move(0, 0, q[0] - home[0], q[1] - home[1], q[2] - home[2]); });
    s.part('ping').hide(0, 12.4).hide(13.9, 30);
    s.sound('whoosh', 8.9); s.sound('bonk', 12.4); s.puff(HIT_AT[0], HIT_AT[1], HIT_AT[2], 12.4, 'spark'); s.puff(land[0], 0.02, land[2], 15.2, 'dust');
    g.look(DOME[0], DOME[1], 10.4).say('question', 10.6).say('alarm', 12.5);
    pal.look(DOME[0], DOME[1], 9.4).say('happy', 9.8).say('alarm', 12.6).hop(12.6, 1);
    // the rover trundles in, scoops the ball up and brings it back to the tee
    const r = s.actor('rover'), grab: Point = [rest[0], rest[1] + 0.21], drop: Point = [home[0] + 0.22, home[2]];
    r.walk(16.4, 19.6, [s.entry(), [0.75, 0.1], [rest[0], 0.05], grab]).look(rest[0], rest[1], 19.6).hop(20, 1)
      .walk(20.8, 23.6, [[0, 0.1], [0.2, z], drop]).look(x, z, 23.6).hop(24, 2).say('music', 24);
    const nose: V = [0, 0.085, 0.21];
    s.part('ball').move(0, 0, p[0] - home[0], p[1] - home[1], p[2] - home[2]);
    if (t >= 20.2 && t < 23.8) s.part('ball').follow('rover', 20.2, 23.8, nose);
    g.look(grab[0], grab[1], 17).look(drop[0], drop[1], 22.5).say('heart', 24.2);
    bounce(g, 24.3, 2);
    bounce(pal.look(drop[0], drop[1], 23).pose('cheer', 24, 27), 24.6, 2, 0.4);
    g.walk(26.9, 29.6, [[x + 0.2, z + 0.4], s.entry()]); pal.walk(27, 29.8, [s.entry(1.2, 0.4), s.entry(undefined, 0.4)]);
    r.walk(27.2, 29.9, [[0.5, 0.7], s.entry(undefined, -0.3)]);
  },
};

// ---------------------------------------------------------------------------------------------- survey robot
const DOCK: Point = [-0.55, 0.05], PIT: Point = [0.42, 0.4], YELLOW = col(0xffcc18), SOFT = col(0xe8b878);
/** The soft sand: a ragged pale patch in ripples. */
function pit(b: Builder, lod: number): void {
  const [x, z] = PIT, n = lod === 2 ? 9 : lod ? 14 : 24, R = lod === 2 ? 2 : lod ? 4 : 7;
  b.add(Array.from({ length: R + 1 }, (_, i) => Array.from({ length: n }, (_, j): V => { const a = (j / n) * TAU, r = 0.46 * (i / R) * (1 + 0.13 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 7)); return [x + Math.cos(a) * r, i === R ? 0.002 : 0.022 + 0.012 * (i % 2 ? 1 : -0.4), z + Math.sin(a) * r * 0.85]; })), (i) => mulc(SOFT, i % 2 ? 1.08 : 0.86), { wrapJ: true, out: [0, 1, 0] });
}
function dock(b: Builder, lod: number): void {
  const [x, z] = DOCK, n = lod === 2 ? 8 : lod ? 12 : 22;
  drum(b, DOCK, 0, 0.022, 0.25, DARK, n);
  if (lod < 2) drum(b, DOCK, 0.015, 0.05, 0.19, CYAN, n);
  rod(b, [x - 0.24, 0, z - 0.2], [x - 0.24, 0.55, z - 0.2], 0.035, STEEL);
  sweep(b, [[x - 0.4, 0.55, z - 0.22], [x - 0.08, 0.63, z - 0.18]], squircle(1, lod ? 2 : 3).map(([u, v]): [number, number] => [u * 0.12, v * 0.016]), () => col(0x2b4a8a), { up: [0, 1, 0.4], round: 0.4 });
}
/** The robot, standing on the dock and facing +x: four fat wheels, a yellow body and one big eye on a neck. */
function bot(b: Builder, lod: number): void {
  const [x, z] = DOCK, n = lod ? 8 : 12;
  sweep(b, [[x - 0.15, 0.17, z], [x, 0.17, z], [x + 0.15, 0.17, z]], squircle(1, lod ? 2 : 3).map(([u, v]): [number, number] => [u * 0.13, v * 0.085]), () => YELLOW, { up: [0, 1, 0], round: 0.6 });
  for (const s of [-1, 1]) for (const dx of [-0.12, 0.12]) { sweep(b, [[x + dx, 0.09, z + s * 0.12], [x + dx, 0.09, z + s * 0.2]], circleSec(0.075, n), () => DARK, { up: [0, 1, 0], round: 0.5 }); ball(b, [x + dx, 0.09, z + s * 0.205], [0.03, 0.03, 0.012], WHITE, 3, 7); }
  rod(b, [x + 0.08, 0.24, z], [x + 0.1, 0.4, z], 0.035, STEEL);
  ball(b, [x + 0.11, 0.45, z], [0.095, 0.085, 0.105], WHITE, 6, 12);
  ball(b, [x + 0.19, 0.45, z + 0.012], [0.035, 0.055, 0.06], DARK, 5, 10);
  ball(b, [x + 0.217, 0.458, z + 0.018], [0.016, 0.028, 0.03], CYAN, 4, 8);
  rod(b, [x - 0.1, 0.24, z - 0.07], [x - 0.14, 0.44, z - 0.07], 0.012, STEEL);
  ball(b, [x - 0.14, 0.45, z - 0.07], 0.028, RED, 4, 7);
}
/** Its arm, from the shoulder on the camera side: two joints and a two-fingered claw, held up. */
function botArm(b: Builder): void {
  const x = DOCK[0] - 0.02, z = DOCK[1] + 0.15;
  rod(b, [x, 0.22, z], [x - 0.08, 0.36, z + 0.03], 0.035, YELLOW);
  rod(b, [x - 0.08, 0.36, z + 0.03], [x, 0.49, z + 0.04], 0.028, STEEL);
  ball(b, [x - 0.08, 0.36, z + 0.03], 0.03, DARK, 4, 7);
  for (const s of [-1, 1]) rod(b, [x, 0.49, z + 0.04], [x + s * 0.045, 0.56, z + 0.04], 0.022, ORANGE);
}
const surveyBot: StoryProp = {
  id: 'surveybot', label: 'Survey robot', cells: 1, where: 'land', rest: [70, 160], length: 30,
  icon: icon('M5 16h11v-5H5zM7 19.5a1.5 1.5 0 1 0 .1 0M14 19.5a1.5 1.5 0 1 0 .1 0M13 11V7M13 4.5a2 2 0 1 0 .1 0M5 12 3 8l2-3'),
  build(b, { lod }) { dock(b, lod); pit(b, lod); },
  moving: { bot: (b) => bot(b, 1), arm: botArm },
  cast: { one: { person: redCast[3]! }, two: { person: redCast[4]! } },
  play(s, t) {
    const k = (t0: number, t1: number) => { const u = Math.min(1, Math.max(0, (t - t0) / (t1 - t0))); return u * u * (3 - 2 * u); };
    // out over the sand, stuck and sinking; freed with a jump; a dance; home
    const stuck = k(4.5, 6) * (1 - k(16.6, 17)), go = k(1.5, 4.8), out = k(16.6, 18), home = k(25, 29);
    const x = DOCK[0] + (PIT[0] - DOCK[0]) * go * (1 - home) + 0.14 * out * (1 - home), z = DOCK[1] + (PIT[1] - DOCK[1]) * go * (1 - home);
    const strain = t > 6 && t < 16.6 ? Math.sin(t * 14) * 0.02 : 0;
    const hop = (t0: number, h: number) => { const u = (t - t0) / 1.2; return u > 0 && u < 1 ? 4 * h * u * (1 - u) : 0; };
    const y = -0.075 * stuck + hop(16.7, 0.35) + hop(19, 0.2) + hop(20.3, 0.2);
    const yaw = -0.35 * go + 0.35 * k(16.6, 18) + TAU * 3 * k(19, 23) + Math.PI * (k(24, 25) - k(29, 29.8));
    s.part('bot').move(0, 0, x - DOCK[0] + strain, y, z - DOCK[1]).turn(0, 0, 0, yaw, 0.22 * stuck);
    const wave = (t > 7 && t < 14 ? Math.sin(t * 6) * 0.7 : 0) + (t > 18.5 && t < 23.5 ? Math.sin(t * 9) * 0.5 : 0);
    s.part('arm').follow('bot', 0, 99, [DOCK[0] - 0.02, 0.22, DOCK[1] + 0.15]).turn(0, 0, 0, yaw, wave + 0.22 * stuck);
    for (let q = 6.2; q < 15; q += 0.9) s.puff(x - 0.22, 0.05, z + 0.08, q, 'dust');
    s.puff(x, 0.05, z, 16.7, 'dust'); s.puff(x, 0.05, z, 17.9, 'dust');
    s.sound('buzz', 6.5); s.sound('buzz', 9); s.sound('pop', 16.7); s.sound('cheer', 18);
    // two friends bounce in, get behind it and heave
    for (const [name, side, lag] of [['one', 0.28, 0], ['two', -0.24, 0.3]] as const) {
      const a = s.actor(name), behind: Point = [PIT[0] - 0.36 - lag * 0.9, PIT[1] + side];
      a.walk(7.5 + lag, 12.5 + lag, [s.entry(undefined, side), [-0.35, 0.95], behind]).look(PIT[0], PIT[1], 12.5 + lag).say(lag ? 'question' : 'alarm', 8 + lag);
      bounce(a, 7.5 + lag, 4, 0.3, 1.25);
      a.pose('reach', 13, 16.8).pose('crouch', 13.4, 14.4).pose('crouch', 15.2, 16.4).walk(16.6, 17.2, [[behind[0] + 0.14, behind[1]]]).pose('cheer', 18.3 + lag, 22).say('heart', 19 + lag);
      bounce(a, 18.3 + lag, 3, 0.3, 1.1);
      a.walk(24 + lag, 29.5, [s.entry(1.5, side), s.entry(undefined, side)]);
    }
    s.actor('one').say('music', 22);
  },
};

// ---------------------------------------------------------------------------------------------- meteor watch
const HIT: Point = [0.35, 0.3], SCOPE: Point = [-0.6, -0.2], HOT = col(0xff7a18);
/** A telescope on three legs: a fat white tube with orange bands, tipped to the sky, and a lamp box beside it. */
function scope(b: Builder, lod: number): void {
  const [x, z] = SCOPE, n = lod === 2 ? 5 : lod ? 9 : 16;
  for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU + 0.5; rod(b, [x + Math.cos(a) * 0.22, 0, z + Math.sin(a) * 0.22], [x, 0.4, z], 0.035, STEEL); }
  const at = (u: number): V => [x - 0.2 + 0.52 * u, 0.33 + 0.4 * u, z + 0.04 * u];
  for (const [u0, u1, r, c] of [[0, 0.14, 0.05, DARK], [0.14, 0.45, 0.085, WHITE], [0.45, 0.56, 0.095, ORANGE], [0.56, 0.86, 0.085, WHITE], [0.86, 1, 0.11, ORANGE]] as const) sweep(b, [at(u0), at(u1)], circleSec(r, n), () => c, { up: [0, 0, 1], round: 0.2 });
  ball(b, at(1.005), [0.05, 0.05, 0.075], CYAN, lod === 2 ? 3 : 5, n);
  drum(b, [x + 0.05, z + 0.36], 0, 0.11, 0.075, DARK, n);
  b.glow = 0.8; ball(b, [x + 0.05, 0.14, z + 0.36], 0.05, GOLD, lod === 2 ? 3 : 5, lod === 2 ? 5 : 8); b.glow = 0;
}
/** A dark pitted rock with glowing cracks, its foot at the origin of the landing spot. */
function meteor(b: Builder): void {
  const [x, z] = HIT, R = 12, C = 18;
  const unit = (th: number, a: number): V => [Math.sin(th) * Math.cos(a), Math.cos(th), Math.sin(th) * Math.sin(a)];
  const PITS: V[] = [unit(0.5, 1.4), unit(1.2, 0.3), unit(1.3, 2.3), unit(0.9, 4.2), unit(1.9, 1.4), unit(1.5, 5.4), unit(2.2, 3.3)];
  const pit = (d: V) => Math.max(0, ...PITS.map((p) => (d[0] * p[0] + d[1] * p[1] + d[2] * p[2] - 0.89) / 0.11));
  /** The surface in direction d, `out` proud of it: lumpy, with a bowl at each pit. */
  const at = (d: V, out = 0): V => {
    const q = 1 + 0.13 * Math.sin(d[0] * 5 + d[1] * 3) * Math.sin(d[2] * 4 + 1) - 0.17 * Math.sin(Math.PI * Math.min(1, pit(d))) ** 0.5 * (pit(d) > 0.2 ? 1 : 0.5) + out;
    return [x + d[0] * 0.135 * q, 0.11 + d[1] * 0.11 * q, z + d[2] * 0.125 * q];
  };
  b.add(Array.from({ length: R + 1 }, (_, i) => Array.from({ length: C }, (_, j): V => at(unit((i / R) * Math.PI, (j / C) * TAU)))), (i, j) => mulc(col(0x5c4a46), pit(unit((i / R) * Math.PI, (j / C) * TAU)) > 0.35 ? 0.55 : 0.9 + 0.14 * Math.sin(i * 3.1 + j * 1.7)), { wrapJ: true, inside: [x, 0.11, z] });
  // forking cracks that run over it, hot in the middle
  b.glow = 0.9;
  for (const [th, a, dth, da] of [[0.15, 0, 0.27, 0.12], [0.45, 2.7, 0.22, -0.3], [0.6, 4.9, 0.24, 0.25], [1.2, 1.3, 0.05, 0.36], [1.5, 3.5, -0.12, 0.34], [1.1, 5.6, 0.2, 0.22]] as const) {
    sweep(b, Array.from({ length: 7 }, (_, i): V => at(unit(th + dth * i * 0.75, a + da * i * 0.75 + (i % 2 ? 0.14 : -0.1)), 0.035)), circleSec(0.011, 4), (t) => (t < 0.55 ? col(0xffd040) : HOT), { up: [0, 0, 1], scale: (t) => 1.15 - 0.8 * t });
  }
  b.glow = 0;
}
/** The fiery tail, streaming up and back from the rock. */
function tail(b: Builder): void {
  const [x, z] = HIT;
  b.glow = 1;
  sweep(b, [[x - 0.08, 0.22, z - 0.04], [x - 0.26, 0.48, z - 0.12], [x - 0.6, 0.96, z - 0.27]], circleSec(1, 12), (t) => (t < 0.3 ? col(0xffe070) : t < 0.65 ? HOT : col(0xd83010)), { up: [0, 0, 1], scale: (t) => 0.085 * (1 - t) + 0.004 });
  b.glow = 0;
}
/** The little crater it leaves: a ring of thrown-up dust. */
function crater(b: Builder): void {
  const [x, z] = HIT, n = 24;
  b.add([[0.1, 0.008], [0.17, 0.02], [0.22, 0.065], [0.3, 0.002]].map(([r, y], i) => Array.from({ length: n }, (_, j): V => { const a = (j / n) * TAU, q = 1 + 0.1 * Math.sin(a * 5) * (i > 1 ? 1 : 0.3); return [x + Math.cos(a) * r! * q, y!, z + Math.sin(a) * r! * q]; })), (i) => col(i < 2 ? 0x5e3424 : i === 2 ? 0xc8805a : 0x9a5c40), { wrapJ: true, out: [0, 1, 0] });
}
const meteorWatch: StoryProp = {
  id: 'meteorwatch', label: 'Meteor watch', cells: 1, where: 'land', rest: [80, 170], length: 30, hours: [[20, 5]],
  icon: icon('M20 4 13 11M20 9l-4 4M15 4l-4 4M9 12a4 4 0 1 0 .1 0'),
  build(b, { lod }) { scope(b, lod); },
  moving: { meteor, tail, crater },
  cast: { one: { person: redCast[2]! }, two: { person: redCast[1]! } },
  play(s, t) {
    const [x, z] = HIT, u = Math.min(1, Math.max(0, (t - 4) / 2.6)), from: V = [-1.5, 2.3, -0.75];
    const a = s.actor('one'), c = s.actor('two');
    // two watchers by the telescope
    a.walk(0.2, 3.4, [s.entry(undefined, -0.2), [-0.35, 0.3]]).look(SCOPE[0], SCOPE[1], 3.4).say('question', 4.4).look(x - 0.8, z - 0.4, 4.6).say('alarm', 5);
    c.walk(0.6, 3.8, [s.entry(undefined, 0.3), [-0.1, 0.75]]).look(SCOPE[0], SCOPE[1], 3.8).pose('point', 4.6, 6.4).look(x - 0.8, z - 0.4, 4.4);
    // the streak, the thump and the dust
    s.part('meteor').hide(0, 4).move(0, 0, from[0] * (1 - u), from[1] * (1 - u), from[2] * (1 - u));
    s.part('tail').hide(0, 4).hide(6.6, 31).move(0, 0, from[0] * (1 - u), from[1] * (1 - u), from[2] * (1 - u));
    s.part('crater').hide(0, 6.6).scale(28, 29.8, 0.05).hide(29.8, 31);
    for (const [k, [dx, dz]] of [[0, 0], [0.2, 0.05], [-0.18, 0.08], [0.05, -0.18], [0.03, 0.2]].entries()) s.puff(x + dx!, 0.05, z + dz!, 6.6 + k * 0.05, 'dust');
    for (let q = 7; q < 14; q += 0.8) s.puff(x, 0.24, z, q, 'wisp');
    s.sound('whoosh', 4); s.sound('thud', 6.6);
    a.hop(6.7, 1).look(x, z, 6.7); c.hop(6.8, 1).look(x, z, 6.8);
    // they bounce over, marvel and take it home between them
    a.walk(9, 13.5, [[-0.5, 0.75], [x - 0.42, z + 0.1]]).look(x, z, 13.5);
    c.walk(9.4, 13.9, [[x, z + 0.55], [x + 0.44, z + 0.05]]).look(x, z, 13.9);
    bounce(a, 9, 4, 0.36, 1.12); bounce(c, 9.4, 4, 0.42, 1.12);
    a.pose('crouch', 14, 16.4).say('heart', 15); c.pose('crouch', 14.4, 16.8).say('happy', 16);
    bounce(c, 17, 2, 0.3, 1.2);
    a.pose('reach', 19, 29.4);
    a.walk(20, 29.6, [[x - 0.1, z + 0.55], s.entry(1.5, -0.1), s.entry(undefined, -0.1)]);
    c.walk(20.6, 29.9, [[x + 0.2, z + 0.7], s.entry(1.5, 0.3), s.entry(undefined, 0.3)]).say('music', 23);
    if (t >= 19.6) s.part('meteor').follow('one', 19.6, 31, [0, 0.11, 0.23]).scale(29, 29.5, 0.05);
    if (t >= 29.5) s.part('meteor').hide(29.5, 31);
  },
};

export const reddustStories: StoryKit = { props: [golfTee, surveyBot, meteorWatch, supplyDrop, oddHatch] };
