// The Bay's sandcastle and kite spot (R15 #222).
import { CREATURES } from '../creatures';
import { beam, col, mulc, type Builder, type V } from '../geo';
import type { Point, StoryProp } from '../stories';
import { bayCast } from './cast';
import { ball, icon, put, ramp, rod, CREAM, MINT, PINK, RED, TAU, WOOD, YELLOW } from './storykit';

const person = (k: number) => bayCast[k]!;

// ---------------------------------------------------------------------------------------------- sandcastle
const WET = col(0xd69c4e), WETTER = col(0xb98040), POLE: V = [0, 0.5, -0.1];
/** A turret on the ground: a tapering drum, battlements and a dark window. */
function turret(b: Builder, x: number, z: number, r: number, h: number): void {
  beam(b, [x, 0, z], [x, h, z], r * 2, r * 2, r * 0.95, (u) => (u < 0.18 ? WETTER : WET), { up: [0, 0, 1], scale: (u) => 1.18 - 0.22 * u });
  for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + 0.5; ball(b, [x + Math.sin(a) * r * 0.75, h + 0.015, z + Math.cos(a) * r * 0.75], [r * 0.27, r * 0.34, r * 0.27], WET, 3, 6); }
  ball(b, [x, h * 0.55, z + r * 0.99], [r * 0.2, r * 0.32, r * 0.1], col(0x6a4420), 3, 6);
}
function flag(b: Builder, [x, y, z]: V, k = 1): void {
  rod(b, [x, y, z], [x, y + 0.34 * k, z], 0.022 * k, WOOD);
  b.add([[[x, y + 0.34 * k, z], [x + 0.22 * k, y + 0.28 * k, z + 0.02]], [[x, y + 0.2 * k, z], [x + 0.22 * k, y + 0.27 * k, z + 0.02]]], () => RED, { out: [0, 0, 1] });
}
const CRABT: V = [0.62, 0, 0.14];
export const sandcastle: StoryProp = {
  id: 'sandcastle', label: 'Sandcastle', cells: 1, where: 'beach', rest: [60, 140], length: 36, hours: [[9, 19]], seasons: ['spring', 'summer', 'autumn'], weather: ['clear', 'windy'],
  icon: icon('M3 21V11h3v2h2v-2h3V9h2v2h3v-1h0v3h2v-2h3v10H3zM11 9V3l5 2-5 2M10 21v-4a2 2 0 0 1 4 0v4'),
  build(b, { lod }) {
    ball(b, [-0.06, -0.012, 0.02], [0.95, 0.022, 0.72], col(0xf3dca4), 2, lod ? 12 : 20);
    ball(b, [0, 0, -0.1], [0.54, 0.06, 0.42], WET, 3, lod ? 10 : 16);
    turret(b, 0, -0.1, 0.17, 0.5);
    for (const [x, z] of [[-0.3, 0.1], [0.3, 0.1]] as const) turret(b, x, z, 0.095, 0.24);
    beam(b, [-0.3, 0.08, 0.1], [0.3, 0.08, 0.1], 0.08, 0.16, 0.03, () => WET);
    ball(b, [0, 0.05, 0.145], [0.06, 0.085, 0.02], col(0x6a4420), 3, 8);
    // bucket, spade and shells
    beam(b, [-0.66, 0, 0.22], [-0.66, 0.19, 0.22], 0.17, 0.17, 0.08, () => col(0x3a8ad8), { up: [0, 0, 1], scale: (u) => 0.75 + 0.3 * u });
    ball(b, [-0.66, 0.195, 0.22], [0.09, 0.018, 0.09], YELLOW, 2, 9);
    rod(b, [-0.55, 0.02, 0.42], [-0.34, 0.035, 0.47], 0.03, RED);
    ball(b, [-0.3, 0.025, 0.48], [0.07, 0.018, 0.055], RED, 3, 8);
    if (lod < 2) for (const [x, z, c] of [[0.2, 0.42, PINK], [-0.05, 0.5, CREAM], [0.46, -0.45, CREAM]] as const) ball(b, [x, 0.02, z], [0.045, 0.022, 0.04], c, 3, 7);
  },
  moving: {
    flag(b) { flag(b, POLE, 1.25); },
    left(b) { turret(b, -0.34, -0.34, 0.11, 0.36); },
    right(b) { turret(b, 0.34, -0.34, 0.11, 0.36); },
    crabtower(b) { turret(b, CRABT[0], CRABT[2], 0.16, 0.2); },
    wave(b) { for (let k = 0; k < 9; k++) ball(b, [-0.8 + k * 0.2, 0.02, 0.62 + (k % 2) * 0.06], [0.17, 0.04 + (k % 3) * 0.008, 0.12], k % 3 ? col(0x7cc8e0) : col(0xd8f2f8), 3, 8); },
  },
  cast: { girl: { person: person(1), coat: 0xe8607a }, boy: { person: person(1), coat: 0x3fa06a }, crab: { beast: CREATURES.crab, scale: 1.9 } },
  play(s, t) {
    const sx = Math.sign(s.entry()[0]) || 1;
    const G: Point = [-0.62 * sx, -0.3], B: Point = [sx * 0.66, -0.34];
    const girl = s.actor('girl').walk(0.2, 3, [s.entry(2.4, -0.3), [-sx * 0.2, -0.85], G]).look(0, -0.1, 3).pose('crouch', 3.4, 9.6).pose('eat', 3.6, 9.4).say('happy', 9.8).hop(10, 2);
    const boy = s.actor('boy').walk(0.8, 3.4, [s.entry(2.4, 0.3), B]).look(0, -0.1, 3.4).pose('crouch', 4, 10).pose('eat', 4.2, 9.8).hop(10.4, 2);
    // two new turrets rise under their hands
    const up = (name: string, a0: number, a1: number, d0: number, d1: number) => s.part(name).hide(0, a0).hide(d1, 36).scale(-1, -1, Math.max(0.05, ramp(t, a0, a1) - ramp(t, d0, d1)));
    up('left', 4.2, 8, 30.6, 31.6); up('right', 5.2, 9, 30.8, 31.8);
    for (let k = 4; k < 9; k += 0.8) { s.puff(-0.34, 0.12, -0.34, k, 'dust'); s.puff(0.34, 0.12, -0.34, k + 0.4, 'dust'); }
    // the crab: sideways across the beach, up to the flag, and it is his
    const AT: Point = [sx * 0.02, 0.4];
    const crab = s.actor('crab').walk(8, 11.5, [s.entry(2.4, 0.2), [sx * 0.7, 0.62], AT]).look(AT[0], 3, 11.5).hop(11.8, 2)
      .walk(12.4, 13.4, [[0, 0.2], [0, 0.04]]).lift(12.4, 13.4, 0.5);
    s.part('flag').follow('crab', 13.8, 31.4, [0.1, 0.13, 0.03]);
    crab.walk(14.6, 15.6, [[sx * 0.2, 0.5]]).lift(14.6, 15.6, 0);
    // the chase, the flag bobbing round the castle
    const ring = (from: number, n: number): Point[] => Array.from({ length: n }, (_, i): Point => { const a = from + sx * i * (TAU / 10); return [Math.sin(a) * 0.98, Math.cos(a) * 0.78 - 0.1]; });
    const a0 = sx * 0.3;
    crab.walk(15.8, 21.6, [...ring(a0, 12), [sx * 1.02, 0.16]]);
    girl.say('alarm', 13.6).hop(13.6, 2).walk(16.4, 22, [...ring(a0, 9), [-sx * 0.3, 0.72]]).pose('reach', 16.6, 21.6).look(CRABT[0] * sx, CRABT[2], 22);
    boy.say('alarm', 14).hop(14, 1).walk(16.8, 22, [[sx * 1.0, 0.55]]).look(CRABT[0] * sx, CRABT[2], 22).say('question', 20);
    // they give in and build him a tower of his own
    girl.walk(22.6, 23.4, [[CRABT[0] * sx - sx * 0.1, 0.55]]).look(CRABT[0] * sx, CRABT[2], 23.4).pose('crouch', 23.4, 26.6).pose('eat', 23.4, 26.4).say('heart', 27.6).pose('cheer', 27.4, 29.6).hop(27.6, 3);
    boy.pose('crouch', 23, 26.6).pose('eat', 23.2, 26.4).pose('cheer', 27.6, 29.6).hop(27.8, 3).say('happy', 28);
    // (the tower and the crab stand on the side he came from)
    s.part('crabtower').move(-1, -1, CRABT[0] * sx - CRABT[0], 0, 0).hide(0, 23.4).hide(32, 36).scale(-1, -1, Math.max(0.05, ramp(t, 23.4, 26) - ramp(t, 31, 32)));
    for (let k = 23.6; k < 26; k += 0.6) s.puff(CRABT[0] * sx, 0.1, CRABT[2], k, 'dust');
    crab.walk(26.4, 27.4, [[CRABT[0] * sx, CRABT[2]]]).lift(26.4, 27.4, 0.23).look(CRABT[0] * sx, 3, 27.4).say('heart', 28).hop(28.4, 3);
    // a wave comes in, takes the new towers, and the crab hands the flag back
    s.part('wave').hide(0, 29.8).hide(32.8, 36).move(-1, -1, 0, -0.1 + 0.1 * ramp(t, 29.8, 30.4) - 0.12 * ramp(t, 31.6, 32.8), 0.5 - 0.75 * ramp(t, 29.8, 31) + 0.75 * ramp(t, 31.4, 32.8));
    for (let k = 0; k < 6; k++) s.puff(-0.6 + k * 0.24, 0.1, 0.25, 30.7 + (k % 3) * 0.12, 'splash');
    crab.lift(31, 31.6, 0).walk(32, 35, [[sx * 1.4, 0.5], s.entry(2.4, 0.2)]);
    girl.walk(32.6, 35.8, [G, [-sx * 0.2, -0.85], s.entry(2.4, -0.3)]);
    boy.walk(32.6, 35.8, [B, s.entry(2.4, 0.3)]);
    s.sound('squeak', 13.6); s.sound('gasp', 14); s.sound('cheer', 27.6); s.sound('splash', 30.6);
  },
};

// ---------------------------------------------------------------------------------------------- kite spot
const SHED = col(0x7fb0c8), ROOF = col(0x54607e), KITE0: V = [0.62, 0, 0.02], ROOFAT: V = [0.08, 0.76, -0.7];
function kite(b: Builder, [x, y, z]: V): void {
  // bottom tip at y + 0.2, the tail hanging to the ground
  const w = 0.25, c: V = [x, y + 0.55, z + 0.03], tip: V = [x, y + 0.82, z], low: V = [x, y + 0.2, z], l: V = [x - w, y + 0.6, z], r: V = [x + w, y + 0.6, z];
  for (const [a, d, colour] of [[tip, l, RED], [tip, r, YELLOW], [low, l, YELLOW], [low, r, RED]] as const) b.add([[a, c], [d, d]], () => colour, { out: [0, 0, 1] });
  rod(b, low, tip, 0.016, WOOD); rod(b, l, r, 0.016, WOOD);
  let at = low;
  for (let k = 0; k < 3; k++) { const to: V = [x + (k % 2 ? -0.05 : 0.05), y + 0.2 - (k + 1) * 0.063, z + 0.04]; rod(b, at, to, 0.01, CREAM); ball(b, to, [0.04, 0.022, 0.015], [MINT, PINK, YELLOW][k]!, 3, 6); at = to; }
}
export const kitespot: StoryProp = {
  id: 'kitespot', label: 'Kite spot', cells: 1, where: 'grass', rest: [60, 140], length: 38, hours: [[9, 19]], weather: ['windy'],
  icon: icon('M14 3l6 6-8 6-4-4 6-8zM14 3l-2 12M8 11l12-2M12 15c-2 3-6 1-8 6'),
  build(b, { lod }) {
    // the garden shed: blue boards, a slate roof with rounded tiles rows, a door
    const z = -0.82;
    beam(b, [-0.4, 0.27, z], [0.4, 0.27, z], 0.52, 0.56, 0.06, (_t, m) => (m % 2 ? SHED : mulc(SHED, 0.9)), { round: 0.6 });
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const y = 0.6 + k * 0.13, dz = s * (0.3 - k * 0.11); beam(b, [-0.52, y, z + dz], [0.52, y, z + dz], 0.15, 0.085, 0.035, () => mulc(ROOF, 1 + k * 0.08)); }
    for (const s of [-1, 1]) b.add([[[-0.49, 0.52, z + s * 0.34], [0.49, 0.52, z + s * 0.34]], [[-0.49, 0.93, z], [0.49, 0.93, z]]], () => mulc(ROOF, 0.85), { out: [0, 1, s] });
    beam(b, [-0.54, 0.95, z], [0.54, 0.95, z], 0.09, 0.08, 0.035, () => CREAM);
    for (const s of [-1, 1]) b.add([[[s * 0.42, 0.52, z + 0.28], [s * 0.42, 0.52, z - 0.28]], [[s * 0.42, 0.93, z], [s * 0.42, 0.93, z]]], () => SHED, { out: [s, 0, 0] });
    for (const [x0, x1, top, dz, c] of [[0.08, 0.34, 0.46, 0.284, CREAM], [0.11, 0.31, 0.43, 0.288, col(0xc8543c)]] as const) b.add([[[x0, 0, z + dz], [x1, 0, z + dz]], [[x0, top, z + dz], [x1, top, z + dz]]], () => c, { out: [0, 0, 1] });
    ball(b, [0.27, 0.22, z + 0.3], 0.018, YELLOW, 3, 6);
    // the kite's post with its reel
    rod(b, [KITE0[0] + 0.02, 0, KITE0[2] - 0.08], [KITE0[0] + 0.02, 0.5, KITE0[2] - 0.08], 0.05, WOOD);
    ball(b, [KITE0[0] + 0.02, 0.51, KITE0[2] - 0.08], 0.042, RED, 3, 8);
    if (lod < 2) for (const [x, fz, c] of [[-0.66, -0.4, PINK], [-0.72, -0.62, YELLOW], [0.6, -0.55, CREAM]] as const) { rod(b, [x, 0, fz], [x, 0.12, fz], 0.014, col(0x5a8a4a)); ball(b, [x, 0.14, fz], 0.045, c, 3, 7); }
  },
  moving: {
    kite(b) { kite(b, KITE0); },
    string(b) { rod(b, [0, 0, 0], [0, 1, 0], 0.007, CREAM); },
    ladder(b) {
      const x = -0.3, foot: V = [0, 0, -0.24], top: V = [0, 0.74, -0.52];
      for (const s of [-1, 1]) rod(b, [x + s * 0.1, foot[1], foot[2]], [x + s * 0.1, top[1], top[2]], 0.035, col(0xe0a040));
      for (let k = 1; k < 7; k++) { const u = k / 7; rod(b, [x - 0.1, top[1] * u, foot[2] + (top[2] - foot[2]) * u], [x + 0.1, top[1] * u, foot[2] + (top[2] - foot[2]) * u], 0.025, col(0xe0a040)); }
    },
  },
  cast: { kid: { person: person(1), coat: 0x3a80d0 }, neighbour: { person: person(3) } },
  play(s, t) {
    const sx = Math.sign(s.entry()[0]) || 1;
    const PICK: Point = [0.62, 0.3], FLY: Point = [-sx * 0.45, 0.6], HAND: V = [FLY[0] + 0.07, 0.2, FLY[1]];
    const kid = s.actor('kid').walk(0.2, 3, [s.entry(), PICK]).look(KITE0[0], KITE0[2], 3).pose('reach', 3, 4).walk(4.2, 5.6, [FLY]).look(sx * 1.2, -0.2, 5.6).pose('point', 5.8, 15.4).say('happy', 8).hop(9, 2).hop(11.5, 2);
    // where the kite is: from its post into the kid's hands, up into the wind, down onto the roof, down the ladder, home
    const foot = (p: Point, y: number): V => [p[0] + 0.02, y, p[1] + 0.08];
    let at: V = KITE0, lean = 0, roll = 0;
    const go = (t0: number, t1: number, to: V, arc = 0) => { const u = ramp(t, t0, t1); if (t < t0) return; at = [at[0] + (to[0] - at[0]) * u, at[1] + (to[1] - at[1]) * u + arc * Math.sin(u * Math.PI), at[2] + (to[2] - at[2]) * u]; };
    // carried overhead to the launch
    go(3.6, 4.2, foot(PICK, 0.25));
    if (t >= 4.2 && t < 5.6) { const u = ramp(t, 4.2, 5.6); at = foot([PICK[0] + (FLY[0] - PICK[0]) * u, PICK[1] + (FLY[1] - PICK[1]) * u], 0.25); }
    if (t >= 5.6) at = foot(FLY, 0.25);
    const HIGH: V = [sx * 0.75, 1.35, -0.15];
    go(6, 10, HIGH, 0.2);
    const flying = ramp(t, 7, 10) - ramp(t, 16, 17);
    at = [at[0] + 0.16 * Math.sin(t * 1.9) * flying, at[1] + 0.09 * Math.sin(t * 3.1) * flying, at[2]];
    roll = 0.28 * Math.sin(t * 2.3) * flying;
    // the gust: it is torn off, tumbles and lands on the roof
    go(15.4, 16, [-sx * 0.7, 1.7, -0.5]);
    go(16, 17.8, ROOFAT, 0.2);
    roll += ramp(t, 15.6, 17.8) * TAU * 2;
    lean = -0.95 * (ramp(t, 17, 17.8) - ramp(t, 27, 28));
    go(26.6, 27.8, [ROOFAT[0], 0.42, -0.24]);
    go(28.4, 29.8, [0.05, 0.02, 0.12]);
    go(30.4, 31.4, foot(PICK, 0.2));
    go(33.6, 34.6, KITE0);
    put(s, 'kite', at[0] - KITE0[0], at[1] - KITE0[1], at[2] - KITE0[2]).turn(-1, -1, lean, 0, roll);
    // the string runs from the kid's hand to the kite's middle, until it snaps
    const d: V = [at[0] - HAND[0], at[1] + 0.45 - HAND[1], at[2] - HAND[2]], L = Math.hypot(...d) || 1;
    put(s, 'string', HAND[0], HAND[1], HAND[2]).scale(-1, -1, L).turn(-1, -1, Math.atan2(d[2], d[1]), 0, -Math.asin(d[0] / L)).hide(0, 5.6).hide(15.4, 38);
    for (let k = 0; k < 7; k++) s.puff(sx * (1.1 - k * 0.3), 0.7 + 0.18 * (k % 3), -0.2, 14.6 + k * 0.14, 'dust');
    kid.say('alarm', 15.6).hop(15.6, 2).walk(17.2, 18.6, [[sx * 0.55, 0.3]]).look(0, -0.8, 18.6).pose('point', 18.6, 20.6).say('question', 19.4).hop(20.2, 1);
    // the neighbour brings the ladder across and climbs
    const n = s.actor('neighbour').walk(19.4, 22, [s.entry(2.4, -0.4), [-sx * 0.9, -0.1], [-0.52, -0.2]]).look(-0.3, -0.4, 22).pose('reach', 22, 23.8).walk(22.4, 23.6, [[-0.14, -0.2]]).walk(23.8, 24.2, [[0.08, -0.16]]);
    const slide = 0.38 * (ramp(t, 22.4, 23.6) - ramp(t, 31.6, 32.8));
    put(s, 'ladder', slide, 0.05 * (Math.sin(ramp(t, 22.4, 23.6) * Math.PI) + Math.sin(ramp(t, 31.6, 32.8) * Math.PI)), 0);
    n.look(0.08, -0.8, 24.2).walk(24.4, 26, [[0.08, -0.46]]).lift(24.4, 26, 0.46).pose('reach', 25.8, 27).say('happy', 26.6)
      .walk(27.4, 28.8, [[0.08, -0.16]]).lift(27.4, 28.8, 0).look(0.55, 0.3, 29).pose('reach', 29, 30.6).say('heart', 30.6)
      .walk(31.4, 32.8, [[-0.52, -0.2]]).walk(33.4, 36.6, [[-sx * 0.9, -0.1], s.entry(2.4, -0.4)]);
    kid.walk(29.4, 30.2, [[PICK[0], PICK[1] + 0.06]]).look(0.05, -0.1, 30.2).hop(31, 3).say('heart', 31.4).pose('cheer', 31.6, 33.2).walk(33, 33.6, [PICK]).look(KITE0[0], KITE0[2], 33.6).pose('reach', 33.6, 34.6).walk(35, 37.8, [s.entry()]);
    s.sound('whoosh', 14.8); s.sound('gasp', 15.6); s.sound('thud', 17.8); s.sound('cheer', 31);
  },
};
