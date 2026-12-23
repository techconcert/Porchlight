// Underwater gramophone (R15 #224): a diver winds it up, three crabs line up and dance, jellyfish pulse in time and the diver joins in; the record sticks, everybody freezes, one thump and they are off again.
import { CREATURES } from '../creatures';
import { beam, blob, circleSec, col, mixc, mulc, sweep, type Builder, type RGB, type V } from '../geo';
import type { Point, StoryProp } from '../stories';
import { icon, TAU } from '../wildwood/storykit';
import { kelpCast } from './cast';

const WOOD = col(0x8a4428), TRIM = col(0x5e2c1c), BRASS = col(0xf0b030), INNER = col(0xc87a1c), RIM = col(0xffdc70), BLACK = col(0x1c1a22), LABEL = col(0xe8484e), STEEL = col(0xb8c4cc);
/** Top of the case, and the record's middle on it. */
const TOP = 0.27, REC: V = [-0.03, TOP + 0.035, 0.03];
/** The horn's spine, neck to mouth, and its radius along it (t from 0 to 1). */
const SPINE: V[] = [[0.13, 0.3, -0.1], [0.14, 0.44, -0.18], [0.12, 0.57, -0.18], [0.08, 0.65, -0.09], [0.04, 0.69, 0.03], [0.02, 0.72, 0.13]];
const radius = (t: number) => 0.028 + 0.05 * t + 0.22 * t ** 4;
function spine(t: number): { p: V; u: V; v: V } {
  const n = SPINE.length - 1, x = Math.min(n - 1e-6, t * n), i = Math.floor(x), f = x - i, a = SPINE[i]!, z = SPINE[i + 1]!;
  const p = [0, 1, 2].map((k) => a[k]! + (z[k]! - a[k]!) * f) as V;
  // (the section's frame: u to the side, v across the spine)
  const s0 = Math.max(0, i - 1), s1 = Math.min(n, i + 2), dy = SPINE[s1]![1] - SPINE[s0]![1], dz = SPINE[s1]![2] - SPINE[s0]![2], l = Math.hypot(dy, dz) || 1;
  return { p, u: [1, 0, 0], v: [0, -dz / l, dy / l] };
}
/** A point of the fluted horn: a round the section, t along it. */
function hornAt(a: number, t: number, k = 1): V {
  const s = spine(t), r = radius(t) * k * (1 + 0.07 * t * t * Math.cos(a * 8));
  return [0, 1, 2].map((i) => s.p[i]! + (s.u[i]! * Math.cos(a) + s.v[i]! * Math.sin(a)) * r) as V;
}
function horn(b: Builder, lod: number): void {
  const R = lod === 0 ? 8 : lod === 1 ? 5 : 3, C = lod === 0 ? 22 : lod === 1 ? 14 : 8;
  const T = Array.from({ length: R + 1 }, (_, i) => 1 - (1 - i / R) ** 1.4);
  for (let i = 0; i < R; i++) for (const [k, flip] of [[1, false], [0.93, true]] as const) {
    if (lod === 2 && flip && i < R - 1) continue;
    b.add([T[i]!, T[i + 1]!].map((t) => Array.from({ length: C }, (_, j) => hornAt((j / C) * TAU, t, k))), (_r, j) => (flip ? mixc(mulc(INNER, 0.55), INNER, T[i]!) : mulc(BRASS, j % 3 ? 1 : 1.14)), { wrapJ: true, inside: spine((T[i]! + T[i + 1]!) / 2).p, flip });
  }
  if (lod < 2) sweep(b, Array.from({ length: C + 1 }, (_, j) => hornAt((j / C) * TAU, 1, 0.97)), circleSec(0.017, lod ? 4 : 6), () => RIM, { up: [0, 0, 1] });
}
function gramophone(b: Builder, lod: number): void {
  // the case: planks on four round feet, a moulding at top and bottom
  beam(b, [-0.23, 0.155, 0], [0.23, 0.155, 0], 0.36, 0.21, 0.02, (u) => mulc(WOOD, 0.92 + 0.12 * Math.sin(u * 30)), { round: 0.25 });
  for (const y of lod === 2 ? [] : [0.06, TOP]) beam(b, [-0.25, y, 0], [0.25, y, 0], 0.4, 0.035, 0.012, () => TRIM, { round: 0.3 });
  if (lod < 2) for (const x of [-0.2, 0.2]) for (const z of [-0.15, 0.15]) blob(b, [x, 0.025, z], [0.04, 0.03, 0.04], () => BRASS, { rows: 3, cols: 7 });
  horn(b, lod);
  if (lod === 2) return;
  // the tone arm from its pivot to the needle on the record, and the crank's boss
  sweep(b, [[0.19, TOP, 0.12], [0.18, TOP + 0.09, 0.11], [0.08, TOP + 0.085, 0.09], [0.04, TOP + 0.045, 0.07]], circleSec(0.012, 5), () => STEEL, { up: [0, 0, 1], round: 0.7 });
  blob(b, [0.04, TOP + 0.052, 0.07], [0.028, 0.016, 0.028], () => STEEL, { rows: 3, cols: 8 });
}
function record(b: Builder, lod: number): void {
  const C = lod ? 12 : 22, r = [0, 0.055, 0.1, 0.15], y = [0.007, 0.007, 0.004, 0];
  b.add(r.map((q, i) => Array.from({ length: C }, (_, j): V => [REC[0] + Math.cos((j / C) * TAU) * q, REC[1] + y[i]!, REC[2] + Math.sin((j / C) * TAU) * q])), (i, j): RGB => (i < 1 ? LABEL : j % (C / 2) === 0 ? mulc(STEEL, 0.55) : BLACK), { wrapJ: true, out: [0, 1, 0] });
}
function crank(b: Builder, lod: number): void {
  sweep(b, [[0.245, 0.15, 0], [0.31, 0.15, 0], [0.31, 0.06, 0], [0.37, 0.06, 0]], circleSec(0.014, lod ? 4 : 6), () => STEEL, { up: [0, 0, 1], round: 0.5 });
  blob(b, [0.37, 0.06, 0], [0.035, 0.025, 0.025], () => LABEL, { rows: 4, cols: 8 });
}
/** A moon jelly: a domed bell with a frilled skirt, four rings on top and trailing arms; its foot is at y = 0. */
function jelly(b: Builder, lod: number, skin: RGB, pale: RGB): void {
  const C = lod ? 10 : 24, rows: [number, number][] = [[0.001, 0.36], [0.07, 0.345], [0.12, 0.3], [0.14, 0.235], [0.11, 0.232]];
  b.add(rows.map(([r, y], i) => Array.from({ length: C }, (_, j): V => { const a = (j / C) * TAU, k = i > 2 ? 1 + 0.08 * Math.cos(a * 8) : 1; return [Math.cos(a) * r * k, y, Math.sin(a) * r * k]; })), (i, j) => (i > 2 ? skin : mixc(pale, skin, (i + (j % 6 < 2 ? 0 : 1)) / 3)), { wrapJ: true, inside: [0, 0.27, 0] });
  for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU, c = Math.cos(a), s = Math.sin(a); sweep(b, [[c * 0.08, 0.25, s * 0.08], [c * 0.1, 0.17, s * 0.1], [c * 0.065, 0.09, s * 0.065], [c * 0.09, 0, s * 0.09]], circleSec(0.012, lod ? 3 : 5), () => pale, { up: [1, 0, 0], round: 0.8, scale: (t) => 1 - 0.6 * t }); }
}

export const gramophoneProp: StoryProp = {
  id: 'gramophone', label: 'Gramophone', cells: 1, where: 'land', rest: [70, 150], length: 34, hours: [[17, 23]],
  icon: icon('M4 15h11v6H4zM9 15c0-6 3-8 5-8l6-4v11l-6-3'),
  build(b, { lod }) {
    gramophone(b, lod);
    if (lod === 2) { record(b, 1); }
  },
  moving: { record: (b, { lod }) => record(b, lod), crank: (b, { lod }) => crank(b, lod) },
  cast: {
    diver: { person: kelpCast[3]! },
    crab0: { beast: CREATURES.crab, scale: 1.25 }, crab1: { beast: CREATURES.crab, scale: 1.25 }, crab2: { beast: CREATURES.crab, scale: 1.25 },
    jellyA: { thing: (b, { lod }) => jelly(b, lod, col(0xe874b8), col(0xffd4ee)) }, jellyB: { thing: (b, { lod }) => jelly(b, lod, col(0x9a7ae8), col(0xe2d8ff)) },
  },
  play(s, t) {
    const sx = Math.sign(s.entry()[0]) || 1, wind: Point = [0.58, 0.04], spot: Point = [0.68, 0.42];
    // the diver winds it up, taps a foot, dances; thumps the case when the record sticks
    const d = s.actor('diver').walk(0.2, 3, [s.entry(), s.entry(1.3), wind]).look(0, 0, 3).pose('reach', 3.2, 5.4).walk(5.6, 6.6, [wind, spot]).look(0, 0.6, 6.6).say('music', 8).hop(10, 3)
      .say('question', 19.6).walk(20.8, 21.6, [spot, wind]).look(0, 0, 21.6).pose('reach', 21.8, 22.6).walk(23, 23.8, [wind, spot]).look(0, 0.6, 23.8)
      .pose('cheer', 24.2, 28).spin(25, 27, 2).say('happy', 27).walk(29.6, 33.6, [spot, s.entry(1.3), s.entry()]);
    d.hop(16, 3).hop(24.2, 5);
    const stuck = t > 18.4 && t < 22.4;
    /** The beat: it stands still while the needle is stuck. */
    const beat = t < 22.4 ? Math.min(t, 18.4) : t;
    for (let i = 0; i < 3; i++) {
      const x = [-0.56, -0.1, 0.56][i]!, home: Point = [x, 0.68], step = 0.11, from: Point = [(i - 1) * 1.2 - sx * 0.6, 1.7];
      const c = s.actor(`crab${i}`).hide(0, 5 + i * 0.5).walk(5 + i * 0.5, 7.6 + i * 0.5, [from, home]).look(x, 3, 7.6 + i * 0.5);
      // side steps in line, left and right; the last one always goes the wrong way
      const dir = i === 2 ? -1 : 1;
      let at: Point = home;
      for (const [a, z, ways] of [[9.4, 18.4, 8], [22.6, 28.6, 8]] as const) for (let k = 0; k < ways; k++) {
        const t0 = a + ((z - a) * k) / ways, to: Point = [x + (k % 2 ? 0 : step * dir), 0.68];
        c.walk(t0, t0 + (z - a) / ways - 0.1, [at, to]).look(to[0], 3, t0);
        at = to;
      }
      c.look(0, 0, 18.8 + i * 0.15).say(i === 1 ? 'question' : 'alarm', 19 + i * 0.3).look(at[0], 3, 22.6).hop(24 + i * 0.25, 2).hop(27.6, 2).walk(29, 32.5, [at, from]);
    }
    for (const [name, side, lag] of [['jellyA', -1, 0], ['jellyB', 1, 0.5]] as const) {
      const x = side * 0.78, a = s.actor(name).hide(0, 6.5 + lag).hide(32, 34).at(x, -0.1).lift(0, 0.1, -0.3);
      for (let k = 0; k < 17; k++) a.lift(7 + lag + k * 1.4, 7.6 + lag + k * 1.4, k % 2 ? 0.16 : 0.36);
      a.lift(30.6, 32, 1.4);
    }
    const playing = t > 5.4 && t < 29 && !stuck;
    s.part('record').turn(0, 0, 0, beat > 5.4 ? Math.min(beat, 29) * 5 : 0);
    s.part('crank').turn(0, 0, t > 3.4 && t < 5.4 ? (t - 3.4) * Math.PI * 3 : 0);
    if (playing) for (let k = 0; k < 16; k++) { const t0 = 6 + k * 1.45; if (t0 < 29 && (t0 < 18 || t0 > 22.5)) s.puff(0.02 + 0.12 * (k % 2 ? 1 : -1), 0.92, 0.25, t0, k % 3 ? 'spark' : 'heart'); }
    s.sound('pop', 4.2); s.sound('music', 6); s.sound('squeak', 18.6); s.sound('bonk', 22.2); s.sound('music', 23); s.sound('cheer', 28);
  },
};
