// The Bay's kite spot (R15 #222).
import { beam, col, mulc, type Builder, type V } from '../geo';
import type { Point, StoryProp } from '../stories';
import { bayCast } from './cast';
import { ball, icon, put, ramp, rod, CREAM, MINT, PINK, RED, TAU, WOOD, YELLOW } from './storykit';

const person = (k: number) => bayCast[k]!;
// the kite flyer has both hands for the string: no balloon
const FLYER = { ...person(1), name: 'kite child', dress: undefined };

// ---------------------------------------------------------------------------------------------- kite spot
const SHED = col(0x7fb0c8), ROOF = col(0x54607e), KITE0: V = [0.62, 0, 0.02], ROOFAT: V = [0.08, 0.52, -0.29] /* leaning on the front slope, a hair above the tiles */;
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
    // plank seams on the front and a window with a cross bar
    if (lod < 2) for (const x of [-0.27, -0.14, -0.01, 0.39]) rod(b, [x, 0.03, z + 0.282], [x, 0.5, z + 0.282], 0.008, mulc(SHED, 0.72));
    ball(b, [-0.16, 0.3, z + 0.285], [0.085, 0.085, 0.012], CREAM, 4, 16); ball(b, [-0.16, 0.3, z + 0.294], [0.062, 0.062, 0.012], col(0x3f5a78), 4, 16);
    rod(b, [-0.22, 0.3, z + 0.31], [-0.1, 0.3, z + 0.31], 0.01, CREAM); rod(b, [-0.16, 0.24, z + 0.31], [-0.16, 0.36, z + 0.31], 0.01, CREAM);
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
  cast: { kid: { person: FLYER, coat: 0x3a80d0 }, neighbour: { person: person(3) } },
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
    lean = -0.7 * (ramp(t, 17, 17.8) - ramp(t, 27, 28));
    go(26.6, 27.8, [ROOFAT[0], 0.42, -0.12]);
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
