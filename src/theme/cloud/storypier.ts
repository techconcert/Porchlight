// The cloud fishing pier (#229): a fisher drops a line into the clouds and hooks something heavy. A sky whale rises, looks at him, and sinks back. The pier's far end (+z) is the open-sky side.
import { beam, blob, circleSec, col, mulc, mixc, smooth, sweep, type Builder, type V } from '../geo';
import type { Point, StoryProp } from '../stories';
import { ball, icon, rod } from '../wildwood/storykit';

const WOOD = col(0x8a5a36), PALE = col(0xc69a62), ROPE = col(0xd0ac6c), RED = col(0xd8452e), CREAM = col(0xf6efdc), BRASS = col(0xd9a441), TIN = col(0x4e7a8a), DARK = col(0x241a22);
const WHALE = col(0x4a78b4), BELLY = col(0xdce8f2), FISH = col(0xf08a3a);
const DECK = 0.16, END = 0.72;

function pier(b: Builder, lod: number): void {
  // planks, each a little its own, on two bearers and four posts
  for (let i = 0; i < 9; i++) {
    const z = -0.42 + i * 0.138, w = 0.3 + 0.015 * ((i * 5) % 3);
    beam(b, [-w, DECK - 0.022, z], [w, DECK - 0.022, z + 0.006 * ((i % 3) - 1)], 0.122, 0.042, 0.016, () => mulc(PALE, 0.86 + 0.1 * ((i * 7) % 3)), { up: [0, 1, 0] });
  }
  for (const x of [-0.24, 0.24]) {
    rod(b, [x, DECK - 0.07, -0.46], [x, DECK - 0.07, END], 0.07, WOOD);
    for (const z of [-0.38, 0.1, 0.66]) {
      const high = z > -0.3 ? 0.36 : 0.3;
      beam(b, [x * 1.3, -0.25, z], [x * 1.3, high, z], 0.075, 0.075, 0.032, () => WOOD, { up: [0, 0, 1] });
      ball(b, [x * 1.3, high + 0.012, z], [0.048, 0.03, 0.048], PALE, 4, 8);
    }
    if (lod < 2) sweep(b, Array.from({ length: 13 }, (_, i): V => [x * 1.3, 0.31 - 0.07 * Math.abs(Math.sin((i / 12) * Math.PI * 2)), -0.38 + (i / 12) * 1.04]), circleSec(0.014, 5), () => ROPE, { up: [0, 1, 0], round: 0.4 });
  }
  // a stool near the end, a bait tin, and a sign shaped like a fish on a post
  blob(b, [0, DECK + 0.082, 0.42], [0.095, 0.026, 0.095], () => RED, { rows: 4, cols: lod ? 8 : 14 });
  rod(b, [0, DECK, 0.42], [0, DECK + 0.08, 0.42], 0.055, WOOD);
  blob(b, [-0.19, DECK + 0.045, 0.3], [0.05, 0.05, 0.05], (i) => (i < 2 ? CREAM : TIN), { rows: 5, cols: lod ? 7 : 12 });
  rod(b, [-0.34, -0.02, -0.46], [-0.34, 0.62, -0.46], 0.05, WOOD);
  blob(b, [-0.31, 0.66, -0.44], [0.17, 0.095, 0.035], () => FISH, { rows: 6, cols: lod ? 8 : 14 });
  beam(b, [-0.45, 0.66, -0.44], [-0.56, 0.66, -0.44], 0.03, 0.05, 0.012, () => FISH, { up: [0, 1, 0], scale: (t) => 1 + 2.4 * t });
  ball(b, [-0.23, 0.685, -0.402], 0.02, DARK, 4, 7);
}
/** The rod, from the hand: it rises forward and its line drops away into the cloud. */
function fishingRod(b: Builder): void {
  const tip: V = [-0.03, 0.27, 0.46];
  sweep(b, [[0, -0.02, -0.02], [-0.01, 0.13, 0.2], tip], circleSec(0.017, 6), (t) => (t < 0.2 ? RED : WOOD), { up: [1, 0, 0], round: 0.5, scale: (t) => 1 - 0.55 * t });
  rod(b, tip, [-0.04, -0.42, 0.56], 0.007, CREAM);
  ball(b, [0, 0.03, 0.04], 0.025, BRASS, 4, 8);
}
/** The sky whale, about its own middle, nose to +z. */
function whale(b: Builder, lod: number): void {
  const n = lod ? 8 : 13, st: [number, number, number][] = [[-0.6, 0.06, 0.05], [-0.42, 0.04, 0.09], [-0.2, 0, 0.19], [0.06, 0, 0.28], [0.3, 0.01, 0.29], [0.46, 0.015, 0.23], [0.55, 0.02, 0.13]];
  const colour = (p: V) => mixc(BELLY, WHALE, smooth(-0.12, -0.01, p[1]));
  const cols = lod ? 14 : 28;
  const rows = [[-0.63, 0.06, 0.001], ...st, [0.6, 0.02, 0.001]].map(([z, y, r]) => Array.from({ length: cols }, (_, j): V => { const a = (j / cols) * Math.PI * 2; return [Math.sin(a) * r! * 1.12, y! + Math.cos(a) * r! * 0.9, z!]; }));
  b.add(rows, (_i, _j, p) => colour(p), { wrapJ: true, inside: [0, 0, 0] });
  const leaf = (path: V[], w: number, t: number, c = WHALE) => sweep(b, path, Array.from({ length: n }, (_, k): [number, number] => [Math.cos((k / n) * Math.PI * 2) * w, Math.sin((k / n) * Math.PI * 2) * t]), () => c, { up: [0, 1, 0], round: 0.6, scale: (u) => (u < 0.5 ? 0.6 + 0.8 * u : 1.5 - 1.1 * u) });
  for (const s of [-1, 1]) {
    leaf([[0, 0.055, -0.6], [s * 0.13, 0.11, -0.7], [s * 0.27, 0.15, -0.74]], 0.085, 0.026); // flukes
    leaf([[s * 0.26, -0.08, 0.2], [s * 0.4, -0.15, 0.1], [s * 0.48, -0.17, -0.03]], 0.075, 0.025); // flippers
    // big calm eyes with a lid and a glint, and a rosy cheek
    ball(b, [s * 0.29, 0.055, 0.38], [0.045, 0.062, 0.055], CREAM, 6, 10);
    ball(b, [s * 0.325, 0.055, 0.395], [0.022, 0.04, 0.036], DARK, 6, 10);
    ball(b, [s * 0.345, 0.075, 0.41], 0.011, CREAM, 3, 6);
    ball(b, [s * 0.26, -0.04, 0.44], [0.035, 0.028, 0.045], col(0xeaa0ac), 3, 8);
  }
  // a long wide smile and the pleats of the throat
  sweep(b, Array.from({ length: 13 }, (_, i): V => { const a = (i / 12 - 0.5) * 2.6; return [Math.sin(a) * 0.265, -0.075 + 0.035 * (a / 1.3) ** 2, 0.36 + Math.cos(a) * 0.19]; }), circleSec(0.012, 5), () => mulc(WHALE, 0.55), { up: [0, 1, 0], round: 0.4 });
  if (!lod) for (const x of [-0.1, 0, 0.1]) sweep(b, [[x * 1.2, -0.262, 0.08], [x, -0.245, 0.28], [x * 0.6, -0.19, 0.46]], circleSec(0.009, 4), () => mulc(BELLY, 0.8), { up: [1, 0, 0], round: 0.4 });
}

export const fishingPier: StoryProp = {
  id: 'cloudpier', label: 'Cloud fishing pier', icon: icon('M2 16h13M5 16v5M12 16v5M9 13l12-10v11a2 2 0 0 1-4 0'),
  cells: 1, where: 'edge', hours: [[6, 20]], weather: ['clear', 'windy'], rest: [80, 170], length: 30,
  deck: (x, z) => (Math.abs(x) < 0.34 && z > -0.5 && z < END ? DECK : undefined),
  build(b, { lod }) { pier(b, lod); },
  cast: { fisher: { person: 5 }, rod: { thing: fishingRod }, whale: { thing: (b, { lod }) => whale(b, lod) } },
  play(s, t) {
    const sx = Math.sign(s.entry()[0]) || 1;
    const seat: Point = [0, 0.42], back: Point = [-sx * 0.02, 0.02], at: Point = [sx * 0.72, 0.95];
    const f = s.actor('fisher');
    f.walk(0.5, 4, [s.entry(), [sx * 0.6, -0.55], [0, -0.45], seat]).look(0, 3, 4).pose('sit', 4.2, 10.8, 0.09).hold('rod', 4, 23.6).say('music', 5.5)
      // a bite: up he gets and heaves
      .say('alarm', 9.4).hop(10.8, 3).walk(12.2, 13, [seat, back]).look(at[0], at[1], 13).say('question', 17).say('heart', 21.2)
      .walk(23.8, 26, [back, [0, -0.45]]).walk(26, 29.6, [[0, -0.45], [sx * 0.6, -0.55], s.entry()]);
    // the whale: up out of the cloud, a long look (with one slow tilt of the head), and down again
    const w = s.actor('whale').hide(0, 11).hide(25, 30);
    w.at(at[0], at[1], 0, 11).look(-sx * 0.05, 0.1, 11).lift(0, 0.01, -1.6).lift(11.5, 14.5, 0.12);
    if (t > 15 && t < 22) w.lift(15, 22, 0.12 + 0.035 * Math.sin((t - 15) * 1.8));
    w.look(sx * 2, 3, 22.4).lift(22.4, 24.8, -1.6).say('question', 16.2).say('happy', 19.4);
    for (let k = 0; k < 3; k++) s.puff(at[0] - 0.1 + k * 0.1, 0.05, at[1], 11.6 + k * 0.15, 'wisp');
    for (let k = 0; k < 3; k++) s.puff(at[0] - 0.12 * sx, 0.5 + 0.12 * k, at[1] - 0.15, 20 + k * 0.2, 'splash');
    for (let k = 0; k < 3; k++) s.puff(at[0] - 0.1 + k * 0.1, -0.05, at[1], 23.8 + k * 0.2, 'wisp');
    s.sound('thud', 9.4); s.sound('whoosh', 11.6); s.sound('hoot', 16.2); s.sound('splash', 23.8);
  },
};
