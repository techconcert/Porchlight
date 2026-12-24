// The balloon basket (#229): a passenger strolls up to climb aboard, a goat nips in first and the balloon leaves without him. It drifts round and comes home.
import { beam, blob, circleSec, col, mulc, sweep, type Builder, type V } from '../geo';
import type { Point, StoryProp } from '../stories';
import { ball, icon, rod, TAU } from '../wildwood/storykit';
import { goat } from './storycreatures';

const WICKER = col(0xbc8444), DEEP = col(0x8a5a2e), RED = col(0xd8452e), CREAM = col(0xf6efdc), SUN = col(0xf0b030), ROPE = col(0xd0ac6c), BRASS = col(0xd9a441), CANVAS = col(0xcdb890), FLAME = col(0xffa020);
const R = 0.23, RIM = 0.27, MID = 1.08;

/** The balloon and its basket, hanging over the prop's middle. */
function balloon(b: Builder, lod: number): void {
  // woven basket: in and out, row by row, with a padded leather rim and a floor
  const rows = lod ? 3 : 4, cols = lod ? 14 : 20;
  for (const [k, shade] of [[1, 1], [0.9, 0.7]] as const) b.add(Array.from({ length: rows + 1 }, (_, i) => Array.from({ length: cols }, (_, j): V => {
    const u = i / rows, a = (j / cols) * TAU, r = R * k * (0.86 + 0.14 * u) * (k === 1 && !lod ? 1 + 0.035 * ((i + j) % 2) : 1);
    return [Math.cos(a) * r, 0.02 + (RIM - 0.02) * u, Math.sin(a) * r];
  })), (i, j) => mulc((i + j) % 2 ? WICKER : DEEP, shade * (k === 1 ? 1 : 0.8)), { wrapJ: true, out: [0, 0, 0] });
  blob(b, [0, 0.035, 0], [R * 0.86, 0.02, R * 0.86], () => DEEP, { rows: 3, cols: 14 });
  sweep(b, Array.from({ length: 15 }, (_, i): V => [Math.cos((i / 14) * TAU) * R * 0.97, RIM, Math.sin((i / 14) * TAU) * R * 0.97]), circleSec(0.028, lod ? 4 : 5), (t) => (Math.floor(t * 14) % 2 ? DEEP : mulc(DEEP, 1.2)), { up: [0, 1, 0], round: 0.3 });
  // the envelope: twelve fat gores, red and cream, with a golden band
  const N = lod ? 7 : 10, C = lod ? 24 : 24, per = C / 12;
  const prof = (u: number): [number, number] => { const a = u * Math.PI; const top = u < 0.6; return [MID + 0.5 * Math.cos(a) * (top ? 0.9 : 1.04), Math.max(u >= 1 ? 0.1 : 0, 0.46 * Math.sin(a) ** (top ? 0.8 : 1.15), u > 0.8 ? 0.1 : 0)]; };
  b.add(Array.from({ length: N + 1 }, (_, i) => Array.from({ length: C }, (_, j): V => {
    const [y, r] = prof(i / N), a = (j / C) * TAU, k = r * (1 + 0.055 * Math.sin((((j % per) + 0.0) / per) * Math.PI));
    return [Math.cos(a) * k, y, Math.sin(a) * k];
  })), (i, j) => { const u = i / N; return u > 0.55 && u < 0.67 ? SUN : Math.floor(j / per) % 2 ? CREAM : RED; }, { wrapJ: true, inside: [0, MID, 0] });
  ball(b, [0, MID + 0.45, 0], [0.09, 0.035, 0.09], SUN, 4, 10);
  sweep(b, Array.from({ length: 13 }, (_, i): V => [Math.cos((i / 12) * TAU) * 0.1, MID - 0.52, Math.sin((i / 12) * TAU) * 0.1]), circleSec(0.02, 5), () => DEEP, { up: [0, 1, 0], round: 0.3 });
  for (let k = 0; k < 4; k++) { const a = k * (TAU / 4) + 0.6; rod(b, [Math.cos(a) * R * 0.95, RIM, Math.sin(a) * R * 0.95], [Math.cos(a) * 0.1, MID - 0.52, Math.sin(a) * 0.1], 0.013, ROPE); }
  // the burner
  rod(b, [-0.1, 0.5, 0], [0.1, 0.5, 0], 0.02, BRASS);
  ball(b, [0, 0.52, 0], [0.04, 0.025, 0.04], BRASS, 4, 8);
  b.glow = 0.9; ball(b, [0, 0.56, 0], [0.022, 0.045, 0.022], FLAME, 4, 8); b.glow = 0;
}
/** What stays on the ground: sandbags and a mooring stake with its coil. */
function moorings(b: Builder, lod: number): void {
  for (const [x, z, a] of [[-0.34, 0.14, 0.4], [-0.31, -0.18, -0.7], [0.3, -0.24, 1.1]]) {
    blob(b, [x!, 0.05, z!], [0.085, 0.058, 0.06], (i) => mulc(CANVAS, i % 2 ? 1 : 0.92), { rows: lod ? 3 : 4, cols: lod ? 6 : 8, rot: a! });
    ball(b, [x!, 0.112, z!], [0.022, 0.026, 0.022], ROPE, 3, 7);
  }
  beam(b, [0.42, -0.02, 0.06], [0.45, 0.2, 0.06], 0.055, 0.055, 0.022, () => DEEP, { up: [0, 0, 1] });
  ball(b, [0.45, 0.21, 0.06], 0.033, BRASS, 4, 8);
  if (lod < 2) sweep(b, Array.from({ length: 17 }, (_, i): V => { const a = i * 0.8, r = 0.11 - i * 0.002; return [0.4 + Math.cos(a) * r, 0.012 + i * 0.0012, 0.2 + Math.sin(a) * r * 0.8]; }), circleSec(0.012, 3), () => ROPE, { up: [0, 1, 0], round: 0.3 });
}

export const balloonBasket: StoryProp = {
  id: 'balloon', label: 'Balloon basket', icon: icon('M12 3a6 6 0 0 1 6 6c0 3-4 6-4 7h-4c0-1-4-4-4-7a6 6 0 0 1 6-6zM10 18h4v3h-4z'),
  cells: 1, where: 'grass', weather: ['clear'], rest: [80, 170], length: 32,
  build(b, { lod }) { moorings(b, lod); },
  moving: { balloon: (b, { lod }) => balloon(b, lod) },
  cast: { man: { person: 6 }, goat: { beast: goat, scale: 1.15 } },
  play(s) {
    const sx = Math.sign(s.entry()[0]) || 1;
    const by: Point = [sx * 0.52, 0.34], wait: Point = [sx * 0.7, 0.6];
    // up it goes, once round, and down again
    s.part('balloon').move(8.6, 11.4, 0, 0.6, 0)
      .move(11.4, 13.4, -sx * 0.6, 0, 0.1).move(13.4, 15.8, sx * 0.4, 0.05, -0.7).move(15.8, 18.4, sx * 0.8, -0.05, 0.25).move(18.4, 20.8, -sx * 0.6, 0, 0.35).move(20.8, 23.4, 0, -0.6, 0);
    const man = s.actor('man');
    man.walk(0.5, 4.2, [s.entry(), [sx * 0.95, 0.5], by]).look(0, 0, 4.2).say('happy', 4.3).look(0, 0, 8.6).say('alarm', 8.2).pose('reach', 8.8, 11.4).hop(9.6, 2)
      .walk(11.6, 13.4, [by, wait]).look(-sx, 0.2, 13.4).say('angry', 13.6).look(0, -1, 16).pose('point', 16.2, 18.4).look(sx, 0.3, 19).say('angry', 19.4)
      // home again: he climbs in at last
      .walk(26, 27.4, [wait, by]).look(0, 0, 27.4).say('heart', 29.4);
    man.walk(27.8, 28.4, [by, [sx * 0.24, 0.16]]).lift(27.8, 28.4, 0.3).ride('balloon', 28.4, 32, [0, 0.05, 0]).pose('cheer', 29.4, 31.4);
    const g = s.actor('goat');
    // it trots up behind him, stops, then dashes past and hops in first
    g.walk(3, 5.6, [s.entry(), [sx * 1.0, -0.15], [sx * 0.62, -0.1]]).look(sx * 0.5, 0.4, 5.6).say('question', 5.7).pose('crouch', 6.4, 7.2)
      .walk(7.2, 7.7, [[sx * 0.62, -0.1], [sx * 0.2, 0]]).lift(7.2, 7.55, 0.42).lift(7.55, 7.85, 0.14).hide(27.6, 27.7)
      .ride('balloon', 7.8, 23.8, [0, 0.14, 0]).say('heart', 9).say('music', 17);
    // out again, pleased with itself
    g.walk(23.8, 24.6, [[0, 0], [sx * 0.34, -0.32]]).lift(23.8, 24.2, 0.4).lift(24.2, 24.6, 0).walk(24.8, 28, [[sx * 0.34, -0.32], [sx, -0.3], s.entry()]).say('music', 25);
    s.sound('bleat', 5.8); s.sound('whoosh', 8.6); s.sound('bleat', 9.2); s.sound('bleat', 17);
  },
};
