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
    const seg = lod === 2 ? 8 : lod ? 18 : 32;
    ring(b, 0.34, 0.48, 0.028, ORANGE, seg); ring(b, 0.2, 0.34, 0.022, WHITE, seg); ring(b, 0, 0.2, 0.026, ORANGE, seg);
    if (lod < 2) for (const s of [-1, 1]) sweep(b, [[PAD[0] - 0.12, 0.033, PAD[1] - 0.12 * s], [PAD[0] + 0.12, 0.033, PAD[1] + 0.12 * s]], circleSec(0.022, 6), () => WHITE, { up: [0, 1, 0], round: 0.6 });
    // lamps round the pad
    if (lod < 2) for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.79, p: Point = [PAD[0] + Math.cos(a) * 0.54, PAD[1] + Math.sin(a) * 0.54]; drum(b, p, 0, 0.07, 0.03, DARK, 6); b.glow = 0.6; ball(b, [p[0], 0.085, p[1]], 0.028, GOLD, 4, 7); b.glow = 0; }
    // the windsock mast
    const mx = PAD[0] - 0.5, mz = PAD[1] - 0.3;
    drum(b, [mx, mz], 0, 0.05, 0.075, DARK, lod ? 6 : 10);
    rod(b, [mx, 0.03, mz], [mx, 0.86, mz], 0.032, STEEL);
    const sock = lod === 2 ? 2 : 6;
    for (let k = 0; k < sock; k++) { const u0 = k / sock, u1 = (k + 1) / sock; sweep(b, [[mx + u0 * 0.42, 0.82 - 0.09 * u0 * u0, mz], [mx + u1 * 0.42, 0.82 - 0.09 * u1 * u1, mz]], circleSec(1, lod ? 7 : 12), () => (k % 2 ? WHITE : ORANGE), { up: [0, 1, 0], scale: (t) => 0.095 - 0.055 * (u0 + (u1 - u0) * t) }); }
    ball(b, [mx, 0.88, mz], 0.035, RED, 4, 8);
  },
  moving: {
    chute: (b) => chute(b, 0), heap: (b) => heap(b, 0), crate: (b) => crate(b, 0), lid: (b) => lid(b, 0), cake: (b) => cake(b, 0), flames,
  },
  cast: { boss: { person: redCast[0]! }, kid: { person: redCast[1]! }, chef: { person: redCast[6]! } },
  play(s, t) {
    // the drop: down under the canopy, swinging, and wide of the mark
    const u = Math.min(1, t / 9), fall = 2.1 * (1 - u), dx = -0.72 * (1 - u) ** 0.6 + 0.16 * Math.sin(t * 1.9) * (1 - u), dz = -0.7 * (1 - u);
    const CARRY = 25, cy = (name: string, lift = 0) => s.part(name).follow('boss', CARRY, 33, [BOX[0], 0.11 + lift, BOX[1]]);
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
    if (t >= CARRY) { cy('crate'); cy('cake', 0.05); cy('flames', 0.05); }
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

export const reddustStories: StoryKit = { props: [supplyDrop] };
