// The cloud fishing pier (#229): a fisher drops a line into the clouds and hooks something heavy. A sky whale rises, looks at him, and sinks back. The pier's far end (+z) is the open-sky side.
import { beam, blob, circleSec, col, mulc, mixc, smooth, sweep, type Builder, type V } from '../geo';
import type { Point, StoryProp } from '../stories';
import { ball, icon, rod } from '../wildwood/storykit';

const WOOD = col(0x8a5a36), PALE = col(0xc69a62), ROPE = col(0xd0ac6c), RED = col(0xd8452e), CREAM = col(0xf6efdc), BRASS = col(0xd9a441), TIN = col(0x4e7a8a), DARK = col(0x241a22);
const WHALE = col(0x5f93c6), DEEP = col(0x33598c), BELLY = col(0xf1ead9), GROOVE = col(0xc9bfae), INK = col(0x22344f), CLOUD = col(0xf6f9ff), SHADE = col(0xc4d2ea), FISH = col(0xf08a3a);
const DECK = 0.16, START = -0.62, END = 1.3, SIT = 1.02;

function pier(b: Builder, lod: number): void {
  // planks, each a little its own, on two bearers and posts; the far half hangs out over the sky on raking braces set into the cliff
  const n = lod === 2 ? 1 : 11, step = (END - START) / n;
  for (let i = 0; i < n; i++) {
    const z = START + (i + 0.5) * step, w = 0.31 + 0.015 * ((i * 5) % 3);
    beam(b, [-w, DECK - 0.022, z], [w, DECK - 0.022, z + 0.006 * ((i % 3) - 1)], step * 0.9, 0.042, 0.016, () => mulc(PALE, 0.86 + 0.1 * ((i * 7) % 3)), { up: [0, 1, 0] });
  }
  for (const x of [-0.25, 0.25]) {
    rod(b, [x, DECK - 0.07, START], [x, DECK - 0.07, END], 0.075, WOOD);
    rod(b, [x, -0.95, -0.2], [x, DECK - 0.08, 0.95], 0.085, WOOD);
    if (lod < 2) rod(b, [x, -0.5, -0.15], [x, DECK - 0.08, 0.5], 0.065, WOOD);
    for (const z of lod === 2 ? [END - 0.05] : [START + 0.05, 0.3, END - 0.05]) {
      const high = z > -0.3 ? 0.36 : 0.3;
      beam(b, [x * 1.28, z < 0 ? -0.2 : DECK - 0.14, z], [x * 1.28, high, z], 0.075, 0.075, 0.032, () => WOOD, { up: [0, 0, 1] });
      if (lod < 2) ball(b, [x * 1.28, high + 0.012, z], [0.048, 0.03, 0.048], PALE, 4, 8);
    }
    if (lod < 2) sweep(b, Array.from({ length: 11 }, (_, i): V => [x * 1.28, 0.32 - 0.07 * Math.abs(Math.sin((i / 10) * Math.PI * 2)), START + 0.05 + (i / 10) * (END - START - 0.1)]), circleSec(0.014, 3), () => ROPE, { up: [0, 1, 0], round: 0.4 });
  }
  if (lod === 2) return;
  // a stool near the end, a bait tin, and a sign shaped like a fish on a post at the landward end
  blob(b, [0, DECK + 0.082, SIT], [0.095, 0.026, 0.095], () => RED, { rows: 4, cols: lod ? 8 : 14 });
  rod(b, [0, DECK, SIT], [0, DECK + 0.08, SIT], 0.055, WOOD);
  blob(b, [-0.19, DECK + 0.045, SIT - 0.14], [0.05, 0.05, 0.05], (i) => (i < 2 ? CREAM : TIN), { rows: 5, cols: lod ? 7 : 12 });
  rod(b, [-0.36, -0.02, START], [-0.36, 0.62, START], 0.05, WOOD);
  blob(b, [-0.33, 0.66, START + 0.02], [0.17, 0.095, 0.035], () => FISH, { rows: 6, cols: lod ? 8 : 14 });
  beam(b, [-0.47, 0.66, START + 0.02], [-0.58, 0.66, START + 0.02], 0.03, 0.05, 0.012, () => FISH, { up: [0, 1, 0], scale: (t) => 1 + 2.4 * t });
  ball(b, [-0.25, 0.685, START + 0.058], 0.02, DARK, 4, 7);
}
/** The rod, from the hand: it rises forward and its line drops away into the cloud. */
function fishingRod(b: Builder): void {
  const tip: V = [-0.03, 0.27, 0.46];
  sweep(b, [[0, -0.02, -0.02], [-0.01, 0.13, 0.2], tip], circleSec(0.017, 6), (t) => (t < 0.2 ? RED : WOOD), { up: [1, 0, 0], round: 0.5, scale: (t) => 1 - 0.55 * t });
  rod(b, tip, [-0.04, -0.42, 0.56], 0.007, CREAM);
  ball(b, [0, 0.03, 0.04], 0.025, BRASS, 4, 8);
}
/** The whale's stations, nose to +z: along, height of the middle, half width, half height. A small tail stock, a great round head. */
const HULL: [number, number, number, number][] = [[-0.98, 0.09, 0.001, 0.001], [-0.93, 0.085, 0.04, 0.035], [-0.76, 0.05, 0.055, 0.075], [-0.54, 0.015, 0.11, 0.14], [-0.26, -0.01, 0.24, 0.25], [0.08, -0.015, 0.35, 0.33], [0.4, -0.005, 0.37, 0.32], [0.64, 0, 0.33, 0.26], [0.8, -0.005, 0.24, 0.18], [0.89, -0.01, 0.13, 0.1], [0.92, -0.01, 0.001, 0.001]];
const hull = (z: number): [number, number, number] => {
  let i = 0;
  while (i < HULL.length - 2 && z > HULL[i + 1]![0]) i++;
  const a = HULL[i]!, c = HULL[i + 1]!, k = Math.min(1, Math.max(0, (z - a[0]) / (c[0] - a[0])));
  return [a[1] + (c[1] - a[1]) * k, a[2] + (c[2] - a[2]) * k, a[3] + (c[3] - a[3]) * k];
};
/** The height of the mouth line, which is also where the dark back meets the pale throat: low at the corner under the eye, rising to the snout. */
const lip = (z: number) => -0.085 + 0.075 * smooth(0.4, 0.9, z) - 0.03 * smooth(0.36, 0.5, z) * (1 - smooth(0.5, 0.62, z)) + 0.05 * smooth(0.2, -0.8, z);
/** The point of the skin at height y on side s, a touch proud of it. */
const skin = (z: number, y: number, s: number, proud = 1): V => { const [cy, w, h] = hull(z), u = Math.max(-1, Math.min(1, (y - cy) / h)); return [s * w * Math.sqrt(1 - u * u) * proud, y, z]; };
/** The sky whale, about its own middle. */
function whale(b: Builder, lod: number): void {
  const cols = lod ? 16 : 36, rows = lod ? 12 : 26, n = lod ? 6 : 10;
  // back paint: deep blue above, soft sky blue on the flanks, a cream belly ruled with throat grooves
  b.add(Array.from({ length: rows + 1 }, (_, i): V[] => {
    const u = i / rows, z = -0.98 + 1.9 * u, [cy, w, h] = hull(z);
    return Array.from({ length: cols }, (_, j): V => { const a = (j / cols) * Math.PI * 2, groove = !lod && j % 2 && Math.cos(a) < -0.35 && z > -0.3 && z < 0.82 ? 0.955 : 1; return [Math.sin(a) * w * groove, cy + Math.cos(a) * h * groove, z]; });
  }), (_i, j, p) => {
    const top = mixc(WHALE, DEEP, smooth(0.05, 0.28, p[1])), under = !lod && j % 2 && p[2] > -0.3 && p[2] < 0.82 ? GROOVE : BELLY;
    return mixc(under, top, smooth(-0.035, 0.035, p[1] - lip(p[2])));
  }, { wrapJ: true, inside: [0, 0, 0] });
  const leaf = (path: V[], w: number, t: number, c = DEEP) => sweep(b, path, Array.from({ length: n }, (_, k): [number, number] => [Math.cos((k / n) * Math.PI * 2) * w, Math.sin((k / n) * Math.PI * 2) * t]), () => c, { up: [0, 1, 0], round: 0.6, scale: (u) => (u < 0.5 ? 0.55 + 0.9 * u : 1.45 - 1.15 * u) });
  for (const s of [-1, 1]) {
    leaf([[0, 0.085, -0.9], [s * 0.15, 0.13, -1.03], [s * 0.34, 0.17, -1.08]], 0.11, 0.028); // flukes
    leaf([skin(0.16, -0.16, s, 0.92), [s * 0.5, -0.27, 0.03], [s * 0.64, -0.29, -0.15]], 0.09, 0.028, WHALE); // flippers
    // the mouth line, a small calm eye low on the side behind its corner, a lid over it and a rosy cheek
    sweep(b, Array.from({ length: lod ? 7 : 14 }, (_, i): V => { const z = 0.36 + (i / (lod ? 6 : 13)) * 0.54; return skin(z, lip(z), s, 1.012); }), circleSec(0.011, lod ? 3 : 5), () => INK, { up: [0, 1, 0], round: 0.4 });
    const e = skin(0.42, -0.005, s, 1.0);
    ball(b, e, [0.026, 0.046, 0.046], DARK, 6, 10);
    ball(b, [e[0] + s * 0.024, e[1] + 0.016, e[2] + 0.013], 0.011, CREAM, 3, 6);
    sweep(b, [0, 1, 2, 3, 4].map((i): V => { const a = (i / 4 - 0.5) * 2.2; return skin(0.42 + Math.sin(a) * 0.075, -0.005 + Math.cos(a) * 0.075, s, 1.02); }), circleSec(0.012, 4), () => DEEP, { up: [0, 1, 0], round: 0.4 });
    ball(b, skin(0.55, 0.0, s, 0.97), [0.02, 0.032, 0.05], col(0xe79aa8), 3, 8);
  }
}
/** The cloud the whale comes up through: soft lumps in a wide ring. */
function bank(b: Builder): void {
  for (let k = 0; k < 11; k++) {
    const a = (k / 11) * Math.PI * 2, r = 0.2 + 0.05 * ((k * 3) % 4);
    blob(b, [Math.sin(a) * 0.55, 0.03 * ((k * 5) % 3), Math.cos(a) * 0.9], [r, r * 0.6, r], (i) => (i > 6 ? SHADE : CLOUD), { rows: 10, cols: 16 });
  }
}

export const fishingPier: StoryProp = {
  id: 'cloudpier', label: 'Cloud fishing pier', icon: icon('M2 16h13M5 16v5M12 16v5M9 13l12-10v11a2 2 0 0 1-4 0'),
  cells: 1, where: 'edge', hours: [[6, 20]], weather: ['clear', 'windy'], rest: [80, 170], length: 30,
  deck: (x, z) => (Math.abs(x) < 0.34 && z > START - 0.02 && z < END ? DECK : undefined),
  build(b, { lod }) { pier(b, lod); },
  cast: { fisher: { person: 5 }, rod: { thing: fishingRod }, whale: { thing: (b, { lod }) => whale(b, lod) }, bank: { thing: bank } },
  play(s, t) {
    const sx = Math.sign(s.entry()[0]) || 1;
    const seat: Point = [0, SIT], back: Point = [-sx * 0.04, 0.62], at: Point = [-sx * 1.12, 1.72];
    const f = s.actor('fisher');
    f.walk(0.5, 4, [s.entry(), [0, -0.9], seat]).look(sx * 0.2, 4, 4).pose('sit', 4.2, 10.8, 0.09).hold('rod', 4, 23.6).say('music', 5.5)
      // a bite: up he gets and heaves
      .say('alarm', 9.4).hop(10.8, 3).walk(12.2, 13, [seat, back]).look(at[0], at[1], 13).say('question', 17).say('heart', 21.2)
      .walk(23.8, 26, [back, [0, -0.9]]).walk(26, 29.6, [[0, -0.9], s.entry()]);
    // the whale: up from the clouds far below the rim, side on with one eye to him, a slow nod, and down again
    const w = s.actor('whale').hide(0, 10).hide(26, 30);
    w.at(at[0], at[1], sx * 1.9, 10).lift(0, 0.01, -5).lift(10.2, 14.6, 0.02);
    if (t > 14.6 && t < 22.4) w.lift(14.6, 15.6, 0.02 + 0.045 * Math.sin((t - 14.6) * 1.6));
    w.lift(22.4, 25.8, -5).say('question', 15.8).say('happy', 19.4);
    const c = s.actor('bank').hide(0, 10).hide(26, 30);
    c.at(at[0], at[1], sx * 1.9, 10).lift(0, 0.01, -5.4).lift(10, 13.6, -0.62).lift(23, 26, -5.4);
    for (let k = 0; k < 4; k++) s.puff(at[0] - 0.4 + k * 0.25, -0.35, at[1], 12.4 + k * 0.15, 'wisp');
    for (let k = 0; k < 3; k++) s.puff(at[0] + 0.55 * sx, 0.55 + 0.14 * k, at[1] - 0.1, 17.6 + k * 0.2, 'splash');
    for (let k = 0; k < 3; k++) s.puff(at[0] - 0.2 + k * 0.2, -0.2, at[1], 24 + k * 0.2, 'wisp');
    s.sound('thud', 9.4); s.sound('whoosh', 11.6); s.sound('hoot', 16.2); s.sound('splash', 23.8);
  },
};
