// Giant clam (R15 #224): a diver reaches for the pearl and the clam snaps shut; a turtle tickles it, it sneezes bubbles and the pearl rolls out.
import { CREATURES } from '../creatures';
import { beam, blob, col, mixc, mulc, smooth, type Builder, type RGB, type V } from '../geo';
import type { Point, StoryProp } from '../stories';
import { icon, TAU } from '../wildwood/storykit';
import { kelpCast } from './cast';

const SHELL = col(0xeadfcf), BAND = col(0xb59ac0), NACRE = col(0xfff0ea), FLESH = col(0xc9788c), MANTLE = col(0x2458e8), VIOLET = col(0x7a2fc0), SPOT = col(0x2ef0d0), PEARL = col(0xfffdf6), SHINE = col(0xffffff);
/** Half width and half depth of the shell, the height of its lips, the hinge at the back, and how far it stands open at rest. */
const RX = 0.45, RZ = 0.33, LIP = 0.19, HZ = -RZ, OPEN = 0.62;
/** Radial ribs from the hinge: 1 on a crest, -1 in a groove. */
const rib = (a: number) => Math.cos(Math.atan2(Math.cos(a) * RX, Math.sin(a) * RZ - HZ) * 8);
/** The plan of the shell at angle a, v from the middle (0) to the lip (1): both valves share it, so they close with no gap. */
function at(a: number, v: number, y: (r: number, lip: number) => number): V {
  const r = rib(a), k = v * (1 + 0.09 * r * v), z = HZ * 0.72 * (1 - v) + Math.sin(a) * RZ * k; // (the rings crowd towards the umbo by the hinge, as a real shell grows)
  return [Math.cos(a) * RX * k, y(r, LIP + 0.05 * r * v * v * v * smooth(-0.15, 0.25, z)), z];
}
/** One valve's surface: rings from the middle to the lip. */
function face(b: Builder, lod: number, y: (v: number, r: number, lip: number) => number, colour: (v: number, r: number) => RGB, up: number, xf: (p: V) => V = (p) => p): void {
  const C = lod === 0 ? 32 : lod === 1 ? 20 : 10, V_ = lod === 0 ? [0, 0.55, 0.85, 1] : lod === 1 ? [0, 0.65, 1] : [0, 0.75, 1];
  b.add(V_.map((v) => Array.from({ length: C }, (_, j) => xf(at((j / C) * TAU, v, (r, lip) => y(v, r, lip))))), (i, j) => colour(V_[i]!, rib((j / C) * TAU)), { wrapJ: true, out: [0, up, up < 0 ? 0 : 0.01] });
}
const outside = (v: number, r: number) => mixc(mixc(BAND, SHELL, 0.62 + 0.38 * r), BAND, v > 0.7 && v < 0.9 ? 0.75 : v < 0.3 ? 0.5 : 0);
/** The fleshy mantle: a broad frilled lip that spills over the shell's edge in deep folds, blue to turquoise with a violet seam. `dir` -1 hangs it from the upper valve. */
function mantle(b: Builder, lod: number, from: number, to: number, dir: number, xf: (p: V) => V = (p) => p): void {
  const N = lod ? 20 : 56, across: [number, number, number, RGB][] = [[0.72, -0.035, 0, VIOLET], [0.86, 0.012, 0.3, MANTLE], [0.98, 0.022, 0.7, MANTLE], [1.1, 0.004, 1, SPOT]];
  const rows = across.map(([v, h, w]) => Array.from({ length: N + 1 }, (_, i): V => {
    const a = from + ((to - from) * i) / N, end = Math.min(1, (6 * Math.min(i, N - i)) / N), wave = Math.sin((i / N) * Math.PI * (lod ? 13 : 19));
    return xf(at(a, v + 0.05 * wave * w * end, (_r, lip) => lip + dir * (h + 0.038 * wave * w) * (0.3 + 0.7 * end)));
  }));
  // (both faces, the under one a hair lower)
  for (const s of [1, -1]) b.add(s > 0 ? rows : rows.map((r) => r.map((p): V => [p[0], p[1] - 0.006, p[2]])), (i, j) => mulc(i === 1 && !lod && j % 5 === 2 ? SPOT : across[i]![3], s > 0 ? 1 : 0.75), { out: [0, s * dir, 0] });
}
function lower(b: Builder, lod: number): void {
  face(b, lod, (v, r, lip) => 0.012 + (lip - 0.012) * v ** 3 + 0.014 * r * v * (1 - v), outside, -1);
  face(b, lod, (v, _r, lip) => 0.075 + (lip - 0.075) * v ** 5, (v) => mixc(FLESH, NACRE, smooth(0.5, 0.95, v)), 1);
  if (lod < 2) mantle(b, lod, -0.35, Math.PI + 0.35, 1);
}
/** A point of the upper valve turned open about the hinge. */
const swing = (k: number) => (p: V): V => { const y = p[1] - LIP, z = p[2] - HZ; return [p[0], LIP + y * Math.cos(k) + z * Math.sin(k), HZ + z * Math.cos(k) - y * Math.sin(k)]; };
function upper(b: Builder, lod: number, open: number): void {
  const xf = swing(open), dome = (v: number) => (1 - v * v) ** 0.6;
  face(b, lod, (v, r, lip) => lip + 0.17 * dome(v) * (1 + 0.14 * r), outside, 1, xf);
  if (lod === 2) return;
  face(b, lod, (v, _r, lip) => lip + 0.08 * dome(v), (v) => mixc(NACRE, FLESH, 0.4 * (1 - v)), -1, xf);
  mantle(b, lod, 0.1, Math.PI - 0.1, -1, xf);
  // (a speck behind the hinge, so the part's foot, which it turns about, is the hinge)
  let front = HZ;
  for (let v = 0; v <= 1; v += 0.1) front = Math.max(front, xf(at(Math.PI / 2, v, (_r, lip) => lip + 0.17 * dome(v) * 1.14))[2], xf(at(Math.PI / 2, v, (_r, lip) => lip))[2]);
  const z = 2 * HZ - front;
  b.add([[[0, LIP, z], [1e-4, LIP, z]], [[0, LIP + 1e-4, z], [1e-4, LIP + 1e-4, z]]], () => SHELL, { out: [0, -1, 0] });
}
const PY = 0.15;
function pearl(b: Builder, lod: number): void {
  blob(b, [0, PY, 0.05], [0.082, 0.082, 0.082], (i) => mixc(col(0xe6d4f0), PEARL, Math.min(1, i / 4)), { rows: lod ? 5 : 7, cols: lod ? 8 : 12 });
  blob(b, [-0.028, PY + 0.052, 0.102], [0.018, 0.018, 0.012], () => SHINE, { rows: 3, cols: 6 });
}

/** The sneeze: a burst of big bubbles, each with its glint. */
function bubbles(b: Builder, lod: number): void {
  for (const [x, y, z, r] of [[0, 0.3, 0.3, 0.09], [-0.2, 0.36, 0.34, 0.055], [0.19, 0.4, 0.32, 0.066], [0.08, 0.52, 0.28, 0.045], [-0.1, 0.55, 0.36, 0.034], [0.26, 0.24, 0.38, 0.032]] as const) {
    blob(b, [x, y, z], [r, r, r], (i) => mixc(col(0x8fd8ea), SHINE, i / (lod ? 5 : 8)), { rows: lod ? 4 : 7, cols: lod ? 7 : 12 });
    blob(b, [x - r * 0.35, y + r * 0.55, z + r * 0.75], [r * 0.2, r * 0.2, r * 0.12], () => SHINE, { rows: 3, cols: 6 });
  }
}

export const giantClam: StoryProp = {
  id: 'clam', label: 'Giant clam', cells: 1, where: 'land', rest: [70, 150], length: 32,
  icon: icon('M2 15c3 7 17 7 20 0-4 2-6-2-10 0s-6-2-10 0zM3 12C5 2 19 2 21 12M12 12v.1'),
  build(b, { lod }) {
    lower(b, lod);
    if (lod === 2) { upper(b, 2, OPEN); return; }
    beam(b, [-0.09, 0.03, HZ], [0.09, 0.03, HZ], 0.05, 0.05, 0.02, () => BAND);
    beam(b, [0, 0.02, HZ], [0, LIP, HZ], 0.12, 0.05, 0.02, () => mulc(BAND, 0.9), { up: [0, 0, 1] });
  },
  moving: { top: (b, { lod }) => upper(b, lod, OPEN), pearl: (b, { lod }) => pearl(b, lod), bubbles: (b, { lod }) => bubbles(b, lod) },
  cast: { diver: { person: kelpCast[2]! }, turtle: { beast: CREATURES.turtle, scale: 1.7 } },
  play(s, t) {
    const sx = Math.sign(s.entry()[0]) || 1, stand: Point = [sx * 0.42, 0.5], back: Point = [sx * 0.68, 0.66];
    const d = s.actor('diver').walk(0.2, 3.2, [s.entry(), s.entry(1.3), stand]).look(0, 0, 3.2).pose('reach', 3.6, 6.4);
    d.say('alarm', 6.5).hop(6.5, 1).walk(6.7, 7.4, [stand, back]).look(0, 0, 7.4).say('question', 9).look(-sx, 0.2, 11).look(0, 0.3, 21)
      .walk(22.6, 23.4, [back, stand]).pose('reach', 23.6, 25).pose('cheer', 25.2, 27.4).say('heart', 25.2).walk(28.2, 31.6, [stand, s.entry(1.3), s.entry()]);
    // the turtle swims in from the other side, tickles the rib by the hinge and paddles off
    const home: Point = [-sx * 0.7, 0.22], near: Point = [-sx * 0.56, 0.18];
    const u = s.actor('turtle').hide(0, 9.5).walk(9.5, 14, [[-sx * 2, -0.3], [-sx * 1.2, 0.4], home]).lift(0, 0.1, 0.55).lift(12, 14, 0.14).look(0, 0, 14);
    for (let k = 0; k < 7; k++) u.walk(14.6 + k * 0.6, 14.9 + k * 0.6, [home, near]).walk(14.9 + k * 0.6, 15.2 + k * 0.6, [near, home]);
    u.say('happy', 16).look(0, 0.5, 21).say('heart', 25.6).look(-sx * 2, 0.4, 27.5).lift(27.5, 28.5, 0.6).walk(27.8, 31.8, [home, [-sx * 1.4, 0.6], [-sx * 2.1, 0.4]]);
    const k = (a: number, b: number) => smooth(a, b, t);
    // open at rest; SNAP; shivering with the giggles; a great sneeze; open again
    const giggle = t > 15 && t < 18.8 ? Math.sin(t * 22) * 0.05 * k(15, 18) : 0;
    const open = OPEN - OPEN * k(6.3, 6.5) + giggle - 0.1 * k(18.8, 19.6) * (1 - k(19.9, 20)) + 0.95 * k(19.9, 20.15) - (0.95 - OPEN) * k(26, 27);
    s.part('top').turn(0, 0, OPEN - open);
    // the pearl pops out over the lip and rolls to the diver, who holds it up and puts it back
    const out = k(20.1, 21.8), home2 = k(26.4, 28), go = out * (1 - home2), lift = k(24, 24.6) * (1 - k(26, 26.6));
    s.part('pearl').move(0, 0, sx * 0.3 * go, -(PY - 0.082) * go + 0.22 * Math.sin(Math.PI * Math.min(1, out * 1.6)) * (out < 0.625 ? 1 : 0) + 0.2 * lift, 0.45 * go);
    s.part('bubbles').hide(0, 19.95).hide(22, 32).move(19.95, 22, 0, 0.55, 0.25);
    for (const [t0, x, y] of [[6.5, -0.3, 0.2], [6.5, 0.3, 0.2], [19.9, 0, 0.3], [20, -0.2, 0.45], [20.1, 0.2, 0.45], [20.4, 0, 0.65], [20.8, 0.1, 0.8]] as const) s.puff(x, y, 0.3, t0, 'splash');
    s.puff(-sx * 0.4, 0.3, 0.15, 17, 'spark');
    s.sound('thud', 6.4); s.sound('squeak', 16); s.sound('whoosh', 19.9); s.sound('pop', 20.2); s.sound('cheer', 25.3);
  },
};
