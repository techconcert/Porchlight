// Old shipwreck (R15 #224), two cells: two divers poke about the broken hull, a big shark turns up and circles, they hide among the ribs; it only wants its teeth cleaned, and three cleaner fish get to work.
import { beam, blob, circleSec, col, mixc, mulc, rnd, smooth, sweep, type Builder, type RGB, type V } from '../geo';
import type { Point, StoryProp } from '../stories';
import { icon, TAU } from '../wildwood/storykit';
import { kelpCast } from './cast';
import { beat, cleaner, shark } from './storyswim';

const WOOD = col(0x8c5230), WOOD2 = col(0x6e3c26), OLD = col(0xa9744a), DARKW = col(0x46281c), SAIL = col(0xf0e4c8), RED = col(0xd8483c), WEED = col(0x3f9a54), WEEDL = col(0x8fc258), IRON = col(0x3c4a52), BRASS = col(0xf0b030);
/** The hull lies along x from the stern (-1) to the stem (1.05). */
const X0 = -1, X1 = 1.05;
/** Half beam and height of the rail along the hull. */
const beamAt = (x: number) => { const u = (x - X0) / (X1 - X0); return 0.34 * Math.sin(Math.PI * (0.2 + 0.8 * u)) ** 0.7; };
const railAt = (x: number) => 0.34 + 0.16 * smooth(-0.55, -1, x) + 0.14 * smooth(0.6, 1.05, x);
/** A point of the hull's side s (+1 front) at x, v from the keel (0) to the rail (1). */
const hull = (s: number, x: number, v: number, k = 1): V => [x, 0.015 + (railAt(x) - 0.015) * v ** 1.5, s * beamAt(x) * Math.sin((v * Math.PI) / 2) ** 0.8 * k];
/** A strake: one plank bent along the hull between heights v0 and v1, both faces, its ends broken off ragged. */
function strake(b: Builder, lod: number, s: number, x0: number, x1: number, v0: number, v1: number, tone: RGB): void {
  const n = Math.max(2, Math.round((x1 - x0) * (lod ? 3 : 6)));
  const rows = Array.from({ length: n + 1 }, (_, i) => [v0, v1].map((v, k): V => {
    let x = x0 + ((x1 - x0) * i) / n;
    if (i === 0 && x0 > X0 + 0.01) x += k * 0.09 * rnd(Math.round(v0 * 9), s + 2) - 0.04;
    if (i === n && x1 < X1 - 0.01) x += k * 0.11 * rnd(Math.round(v0 * 7), s + 5) - 0.05;
    return hull(s, x, v);
  }));
  b.add(rows, (i) => mulc(tone, 0.94 + 0.1 * Math.sin(i * 2.7 + v0 * 9)), { out: [0, -0.3, s] });
  b.add(rows.map((r) => r.map((p): V => [p[0], p[1] + 0.004, p[2] - s * 0.028])), () => mulc(tone, 0.68), { out: [0, 0.3, -s] });
  if (!lod) b.add(rows.map((r): V[] => [r[1]!, [r[1]![0], r[1]![1] + 0.004, r[1]![2] - s * 0.028]]), () => mulc(tone, 1.18), { out: [0, 1, 0] });
}
const rib = (b: Builder, lod: number, s: number, x: number, top: number) => sweep(b, (lod ? [0, 0.5, 1] : [0, 0.33, 0.67, 1]).map((t) => hull(s, x, t * top, 0.94)), circleSec(0.028, lod ? 3 : 4), (t) => mixc(DARKW, OLD, t), { up: [1, 0, 0], round: 0.5 });

function wreck(b: Builder, lod: number): void {
  if (lod === 2) {
    for (const s of [-1, 1]) { strake(b, 2, s, X0, -0.15, 0, 0.95, WOOD); strake(b, 2, s, -0.15, X1, 0, 0.28, WOOD2); for (const x of [0.2, 0.6]) rib(b, 2, s, x, 1); }
    beam(b, [-0.5, 0.1, -0.08], [-0.62, 0.95, -0.2], 0.07, 0.07, 0.02, () => WOOD2);
    return;
  }
  // the stern half still planked, the bow half bare ribs above two low strakes
  const V_ = [0, 0.25, 0.47, 0.69, 0.91];
  for (const s of [-1, 1]) {
    V_.slice(0, 4).forEach((v, i) => strake(b, lod, s, X0, -0.08 - 0.13 * i + (s < 0 ? 0.08 : 0), v, V_[i + 1]! - 0.02, i % 2 ? OLD : WOOD));
    strake(b, lod, s, -0.1, X1, 0, 0.24, WOOD2);
    strake(b, lod, s, 0.62, X1, 0.78, 0.98, OLD); strake(b, lod, s, X0, -0.6, 0.92, 1.06, BRASS);
    for (const x of [0.05, 0.3, 0.55, 0.8]) rib(b, lod, s, x, x === 0.3 && s > 0 ? 0.68 : 1);
    for (const x of [-0.75, -0.35]) rib(b, lod, s, x, 1.06);
  }
  // keel, the rising stem and the flat stern with its windows
  beam(b, [X0, 0.025, 0], [0.9, 0.025, 0], 0.07, 0.06, 0.02, () => DARKW);
  sweep(b, [[0.86, 0.02, 0], [1.03, 0.2, 0], [1.08, 0.46, 0], [1.14, 0.66, 0]], circleSec(0.04, lod ? 4 : 6), () => WOOD2, { up: [0, 0, 1], round: 0.6 });
  const stern = Array.from({ length: 6 }, (_, i) => [hull(-1, X0, i / 5), hull(1, X0, i / 5)]);
  b.add(stern, (i) => mulc(i % 2 ? WOOD : WOOD2, 1), { out: [-1, 0, 0] });
  b.add(stern.map((r) => r.map((p): V => [p[0] + 0.035, p[1], p[2]])), () => DARKW, { out: [1, 0, 0] });
  for (const z of [-0.09, 0.09]) { blob(b, [X0 - 0.01, 0.33, z], [0.014, 0.065, 0.055], () => BRASS, { rows: 4, cols: 8 }); blob(b, [X0 - 0.022, 0.33, z], [0.008, 0.045, 0.036], () => IRON, { rows: 3, cols: 8 }); }
  // the broken mast leaning aft, its yard with a torn striped sail, the snapped top on the sand
  sweep(b, [[-0.45, 0.04, -0.08], [-0.55, 0.55, -0.15], [-0.63, 1.02, -0.21]], circleSec(0.05, lod ? 5 : 8), (t) => mulc(WOOD2, 1 + 0.2 * t), { up: [1, 0, 0], round: 0.2, scale: (t) => 1 - 0.3 * t });
  for (const [dx, h] of [[-0.02, 0.1], [0.025, 0.06]] as const) sweep(b, [[-0.63 + dx, 1.01, -0.21], [-0.64 + dx * 1.6, 1.01 + h, -0.215]], circleSec(0.018, 4), () => OLD, { up: [1, 0, 0], round: 0.1, scale: (t) => 1 - 0.8 * t });
  beam(b, [-0.94, 0.8, -0.14], [-0.2, 0.93, -0.22], 0.035, 0.035, 0.012, () => DARKW);
  const sail = Array.from({ length: 4 }, (_, i) => Array.from({ length: 9 }, (_, j): V => {
    const u = j / 8, drop = (i / 3) * (0.34 - (j % 2 ? 0.11 : 0) * (i === 3 ? 1 : 0));
    return [-0.9 + 0.66 * u, 0.795 + 0.12 * u - drop, -0.13 - 0.075 * u + 0.07 * Math.sin((i / 3) * Math.PI) * Math.sin(u * Math.PI)];
  }));
  for (const s of [-1, 1]) b.add(sail, (i, j) => (j % 4 < 2 && i < 3 ? RED : SAIL), { out: [0, 0, s] });
  sweep(b, [[0.2, 0.05, 0.42], [0.55, 0.04, 0.5], [0.82, 0.04, 0.46]], circleSec(0.038, lod ? 4 : 7), () => WOOD, { up: [0, 1, 0], round: 0.15 });
  // fallen planks, an anchor against the side, weed on the wood
  for (const [a, z] of [[[-0.3, 0.02, 0.45], [0.06, 0.02, 0.38]], [[0.75, 0.02, -0.45], [1.05, 0.02, -0.33]]] as [V, V][]) beam(b, a, z, 0.09, 0.025, 0.008, () => OLD);
  sweep(b, [[-0.86, 0.34, 0.38], [-0.82, 0.04, 0.43]], circleSec(0.022, 4), () => IRON, { up: [1, 0, 0] });
  sweep(b, [[-0.98, 0.13, 0.43], [-0.83, 0.025, 0.44], [-0.67, 0.13, 0.43]], circleSec(0.026, 4), () => IRON, { up: [0, 0, 1], round: 0.6 });
  const weed: [V, number][] = [[[-0.99, 0.4, 0.14], 0.2], [[-0.3, 0.02, -0.4], 0.3], [[1.08, 0.46, 0], 0.2], [[0.95, 0.02, 0.3], 0.26], [[0.55, 0.36, -0.29], 0.2], [[-0.63, 0.98, -0.2], 0.16], [[-0.62, 0.02, 0.4], 0.24]];
  weed.forEach(([p, h], i) => {
    for (const k of [-1, 1]) {
      const rows = [0, 0.35, 0.7, 1].map((t): V[] => { const x = p[0] + k * (0.03 + 0.04 * t) + 0.025 * Math.sin(t * 7 + i), w = 0.026 * (1 - t * 0.9); return [[x - w, p[1] + h * t * (k > 0 ? 1 : 0.7), p[2]], [x + w, p[1] + h * t * (k > 0 ? 1 : 0.7), p[2]]]; });
      for (const s of [-1, 1]) b.add(rows, (r) => mixc(WEED, WEEDL, r / 3), { out: [0, 0, s] });
    }
  });
}

/** The scene's size: the wreck, the shark and everybody's places are drawn this much larger, to read from the play view. */
const K = 1.2;
function big(b: Builder, k: number, draw: () => void): void {
  const prev = b.xf;
  b.xf = (p) => prev([p[0] * k, p[1] * k, p[2] * k]);
  draw();
  b.xf = prev;
}

export const shipwreck: StoryProp = {
  id: 'shipwreck', label: 'Old shipwreck', cells: 2, where: 'land', rest: [80, 160], length: 38,
  icon: icon('M3 15l3 5h11l4-7M7 15l-1-4M11 15V4l6 5h-6M15 15v-3'),
  build(b, { lod }) { big(b, K, () => wreck(b, lod)); },
  moving: {
    shark0: (b, { lod }) => big(b, K, () => shark(b, lod, 0.12, -1)), shark1: (b, { lod }) => big(b, K, () => shark(b, lod, 0.12)), shark2: (b, { lod }) => big(b, K, () => shark(b, lod, 0.12, 1)), gape: (b, { lod }) => big(b, K, () => shark(b, lod, 0.85)),
    fishA: (b, { lod }) => big(b, 1.4, () => cleaner(b, lod)), fishB: (b, { lod }) => big(b, 1.4, () => cleaner(b, lod)), fishC: (b, { lod }) => big(b, 1.4, () => cleaner(b, lod)),
  },
  cast: { diver: { person: kelpCast[0]! }, mate: { person: kelpCast[2]! } },
  play(s, t) {
    const sx = Math.sign(s.entry()[0]) || 1, k = (a: number, b: number) => smooth(a, b, t);
    // the shark: in from one side, a lap and a half round the wreck, then it pulls up in front of the camera side and opens wide
    const oval = (q: number): V => [1.25 * Math.cos(q), 0.74 + 0.06 * Math.sin(q * 2), 0.78 * Math.sin(q)];
    const q = Math.PI - ((t - 4) / 7.5) * TAU, prev = oval(q + 0.05);
    const park: V = [-0.22, 0.22, 0.74], TURN = -0.45, leave = k(31.5, 36), come = k(4, 6), stop = k(13.6, 16);
    // (before it stops it follows the oval, whose near side it swims from left to right in the picture)
    const o = oval(q);
    let x = o[0] + (park[0] - o[0]) * stop, y = o[1] + (park[1] - o[1]) * stop, z = o[2] + (park[2] - o[2]) * stop;
    let yaw = Math.atan2(-(o[2] - prev[2]), o[0] - prev[0]);
    yaw = Math.atan2(Math.sin(yaw) * (1 - stop) + Math.sin(TURN) * stop, Math.cos(yaw) * (1 - stop) + Math.cos(TURN) * stop);
    x += -1.3 * (1 - come) + leave * 2.2; y += 0.4 * (1 - come) + leave * 0.55;
    const open = t >= 17 && t < 29.6, giggle = t > 22 && t < 26 ? 0.025 * Math.sin(t * 15) : 0;
    const spin = k(30, 31.5) * TAU;
    // the tail beats as it swims (one of three shapes showing), slower once it has stopped
    const shows = open ? 'gape' : `shark${beat(t, stop > 0.9 && leave === 0 ? 3 : 7)}`;
    for (const name of ['shark0', 'shark1', 'shark2', 'gape']) s.part(name).hide(0, name === shows ? 4 : 38).hide(36, 38).turn(0, 0, giggle, yaw + spin, 0.03 * Math.sin(t * 3) + 0.22 * stop * (1 - leave) + leave * 0.25).move(0, 0, x * K, (y + 0.012 * Math.sin(t * 2.2)) * K, z * K).scale(0, 0, 0.5 + 0.5 * come * (1 - 0.6 * k(34.5, 36)));
    // the cleaners: out from the ribs, into the mouth, busy, and home again
    (['fishA', 'fishB', 'fishC'] as const).forEach((name, i) => {
      const go = k(17.5 + i * 0.7, 19.5 + i * 0.7), back = k(28 + i * 0.3, 29.8 + i * 0.3), at = go * (1 - back);
      const home: V = [0.55 + i * 0.12, 0.25, 0.2], work: V[] = [[0.27, 0.25, 0.99], [0.34, 0.36, 0.95], [0.17, 0.16, 1.03]];
      const buzz = at > 0.95 ? Math.sin(t * 7 + i * 2) : 0;
      const w = work[i]!;
      s.part(name).hide(0, 17.5 + i * 0.7).hide(29.8 + i * 0.3, 38).turn(0, 0, 0, Math.PI * (go < 1 || back === 0 ? 1 : 0) + buzz * 0.35 * (at > 0.95 ? 1 : 0), buzz * 0.2)
        .move(0, 0, K * (home[0] + (w[0] - home[0]) * at + buzz * 0.03), K * (home[1] + (w[1] - home[1]) * at + 0.14 * Math.sin(Math.PI * at) + buzz * 0.018), K * (home[2] + (w[2] - home[2]) * at));
    });
    for (let n = 0; n < 7; n++) s.puff(K * (0.24 + 0.07 * (n % 3)), K * (0.25 + 0.06 * (n % 2)), K * 1.05, 20.5 + n * 1.1, 'spark');
    s.puff(0.4, 0.6, 1.05, 29.8, 'spark'); s.puff(-0.25, 0.85, 0.9, 26, 'heart');
    // the divers: in from the side to look over the wreck; at the sight of the shark they bolt in among the bow's ribs and crouch; then they peek, and dare
    ([['diver', 0.3, 0.42], ['mate', 0.68, 0.7]] as const).forEach(([name, hx, ox], i) => {
      const P_ = (x: number, z: number): Point => [x * K, z * K];
      const look = P_(sx * (0.3 + i * 0.4), 0.55), hide = P_(hx, -0.04), round = P_(sx > 0 ? 1.3 : ox, sx > 0 ? 0.05 : 0.5), gapIn = P_(sx > 0 ? 1.15 : 0.15, sx > 0 ? -0.05 : 0.3);
      const d = s.actor(name).walk(0.2 + i * 0.4, 3.4 + i * 0.4, [s.entry(), s.entry(1.75, i * 0.2), look]).look(0, 0, 3.8).pose(i ? 'reach' : 'point', 3.8, 5.4).say(i ? 'question' : 'happy', 3.8);
      d.say('alarm', 6 + i * 0.3).hop(6 + i * 0.3, 1).walk(7 + i * 0.2, 9 + i * 0.2, sx > 0 ? [look, round, gapIn, hide] : [look, gapIn, hide]).look(0, 3, 9.3).pose('crouch', 9.4, 22 + i * 0.5)
        .say('alarm', 11.5 + i).say('question', 18.5 + i * 0.6).say('happy', 24 + i * 0.5).pose('cheer', 26, 29).say('heart', 30 + i * 0.3).pose('cheer', 31, 34).hop(31, 3)
        .look(x * K, z * K, 34);
      if (t > 9.3 && t < 30) d.look(x * K, z * K, 9.3);
    });
    s.sound('gasp', 6.2); s.sound('thud', 7); s.sound('whoosh', 14); s.sound('squeak', 20); s.sound('squeak', 24); s.sound('pop', 29.7); s.sound('cheer', 31);
  },
};
