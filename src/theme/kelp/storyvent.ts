// Bubble ring vent (R15 #224): the vent blows bubble rings, two dolphins race through them; a diver tries too, ends up wearing one like a swim ring and floats off until a dolphin pops it.
import { blob, circleSec, col, mixc, mulc, rnd, smooth, sweep, type Builder, type RGB, type V } from '../geo';
import type { Point, StoryProp } from '../stories';
import { icon, TAU } from '../wildwood/storykit';
import { kelpCast } from './cast';
import { beat, dolphin } from './storyswim';

const ROCK = col(0x6c5e54), FOOT = col(0x8a8176), CRUST = col(0xd89a4a), EMBER = col(0xff7a1e), WORM = col(0xf2ead8), PLUME = col(0xe8303c);
/** The race course: a long oval turned by TILT; its near straight goes through the three rings. */
const A = 1.1, B = 0.36, TILT = -0.55, H = 0.66, R = 0.2;
const ct = Math.cos(TILT), sn = Math.sin(TILT);
/** A point of the course at angle q (q = PI/2 is the middle of the near straight) and the heading there. */
function course(q: number): { x: number; z: number; yaw: number } {
  const u = -A * Math.cos(q), w = B * Math.sin(q) - B * 0.5, du = A * Math.sin(q), dw = B * Math.cos(q);
  return { x: u * ct - w * sn, z: u * sn + w * ct, yaw: -Math.atan2(du * sn + dw * ct, du * ct - dw * sn) };
}
const RINGS = [Math.PI / 2 - 1.05, Math.PI / 2, Math.PI / 2 + 1.05];

/** A chimney of knobbly rock with a glowing mouth. */
function chimney(b: Builder, x: number, z: number, h: number, r: number, seed: number, lod: number): void {
  const prof: [number, number][] = lod === 2 ? [[0, 1.3], [0.5, 0.75], [1, 0.55], [0.9, 0.1]] : [[-0.03, 1.45], [0.15, 1.05], [0.35, 0.8], [0.55, 0.82], [0.75, 0.6], [0.92, 0.56], [1, 0.66], [0.96, 0.4], [0.86, 0.08]];
  const C = lod === 2 ? 5 : lod ? 7 : 11;
  b.add(prof.map(([t, w], k) => Array.from({ length: C }, (_, j): V => { const a = (j / C) * TAU, l = 1 + 0.3 * (rnd(j, k, seed) - 0.5); return [x + Math.cos(a) * r * w * l, h * t + 0.025 * (rnd(k, j, seed + 3) - 0.5), z + Math.sin(a) * r * w * l]; })),
    (k, j) => { const t = prof[k]![0]; return k >= prof.length - 2 ? CRUST : mulc(mixc(FOOT, ROCK, Math.min(1, t * 2.5)), 0.85 + 0.3 * rnd(k, j, seed)); }, { wrapJ: true, inside: [x, h * 0.45, z] });
  b.glow = 0.7;
  blob(b, [x, h * 0.9, z], [r * 0.34, 0.014, r * 0.34], () => EMBER, { rows: 2, cols: lod ? 6 : 9 });
  b.glow = 0;
}
function vent(b: Builder, lod: number): void {
  RINGS.forEach((q, i) => { const p = course(q); chimney(b, p.x, p.z, [0.3, 0.42, 0.26][i]!, 0.13, i + 2, lod); });
  // giant tube worms: white tubes with red plumes
  const tufts: [number, number, number][] = [[-0.28, -0.14, 0.24], [-0.19, -0.2, 0.3], [-0.34, -0.23, 0.18], [0.3, 0.27, 0.2], [0.38, 0.2, 0.27], [0.23, 0.33, 0.14]];
  for (const [x, z, h] of lod === 2 ? [tufts[1]!, tufts[4]!] : tufts) {
    sweep(b, [[x, 0, z], [x + 0.015, h * 0.55, z], [x + 0.008, h, z + 0.01]], circleSec(0.022, lod ? 3 : 5), () => WORM, { up: [1, 0, 0], round: 0.4 });
    blob(b, [x + 0.008, h + 0.04, z + 0.01], [0.034, 0.058, 0.034], (_i, j) => mulc(PLUME, j % 2 ? 0.78 : 1.1), { rows: lod ? 3 : 5, cols: lod ? 6 : 9 });
  }
}

/** A bubble ring: one thin smooth hoop of air, silver-bright on top, its thickness swelling a little; upright across x from y = 0, or flat (the one the diver wears). Each segment is wound away from its own core. */
function hoop(b: Builder, lod: number, r: number, flat = false): void {
  const N = lod ? 14 : 30, K = lod ? 5 : 8, t = 0.026, y0 = flat ? 0 : r;
  const pt = (i: number, k: number, fat = 1): V => {
    const a = (i / N) * TAU, c = (k / K) * TAU, w = t * fat * (1 + 0.25 * Math.sin(a * 3 + 1)), out = r + w * Math.cos(c), up = w * Math.sin(c);
    return flat ? [Math.cos(a) * out, up, Math.sin(a) * out] : [up, y0 + Math.sin(a) * out, Math.cos(a) * out];
  };
  b.glow = 0.45;
  for (let i = 0; i < N; i++) {
    const rows = [i, i + 1].map((n) => Array.from({ length: K }, (_, k) => pt(n, k)));
    const c = pt(i + 0.5, 0, 0);
    b.add(rows, (_i, k): RGB => mixc(col(0x6fcdec), col(0xffffff), Math.max(0, Math.sin((k / K) * TAU + (flat ? 0 : 0.8)))), { wrapJ: true, inside: c });
  }
  b.glow = 0;
}

export const ringVent: StoryProp = {
  id: 'ringvent', label: 'Bubble ring vent', cells: 1, where: 'land', rest: [70, 150], length: 34,
  icon: icon('M8 7a4 2.5 0 1 0 8 0a4 2.5 0 1 0-8 0M6 13a6 3 0 0 0 12 0M9 22l1-4h4l1 4'),
  build(b, { lod }) { vent(b, lod); },
  moving: {
    ring0: (b, { lod }) => hoop(b, lod, R), ring1: (b, { lod }) => hoop(b, lod, R), ring2: (b, { lod }) => hoop(b, lod, R),
    trap: (b, { lod }) => hoop(b, lod, 0.125, true),
    ...Object.fromEntries([['dolA', 0x2f6ea8], ['dolB', 0x6a5a9e]].flatMap(([name, back]) => [-1, 0, 1].map((wave, j) => [`${name}${j}`, (b: Builder, { lod }: { lod: 0 | 1 }) => dolphin(b, lod, col(back as number), wave)]))),
  },
  cast: { diver: { person: kelpCast[1]! } },
  play(s, t) {
    const sx = Math.sign(s.entry()[0]) || 1, k = (a: number, b: number) => smooth(a, b, t);
    // the rings rise out of the chimneys one after another and hang at the racing height; the middle one is the diver's
    RINGS.forEach((q, i) => {
      const p = course(q), born = 1 + i * 0.7, up = k(born, born + 3), gone = i === 1 ? 19.6 : 29.5;
      const y = 0.3 + (H - 0.3) * up + 0.018 * Math.sin(t * 2.4 + i * 2), grow = 0.35 + 0.65 * k(born, born + 1.4);
      s.part(`ring${i}`).hide(0, born).hide(gone + (i === 1 ? 0 : 1), 34).turn(0, 0, 0, p.yaw).move(0, 0, p.x, y - R * grow, p.z).scale(0, 0, grow);
    });
    // two dolphins: in from the side, two laps nose to tail through the rings, a nudge for the diver, and away
    for (const [name, lag, out] of [['dolA', 0, 1], ['dolB', 1.25, -1]] as const) {
      const lap = 5.2, q = ((t - 5) / lap) * TAU - lag;
      const p = course(q), inn = k(3.2 + lag * 0.3, 5 + lag * 0.3), away = k(29, 33);
      let x = p.x, z = p.z, y = H - 0.05 + 0.035 * Math.sin(t * 7 + lag), yaw = p.yaw, pitch = 0.09 * Math.cos(t * 7 + lag);
      x += -out * 1.6 * (1 - inn); y += 0.5 * (1 - inn) + away * 0.6; x += out * away * 1.7;
      if (away > 0.2) { yaw = out > 0 ? 0 : Math.PI; pitch += 0.3; }
      // the first one stops its race to poke the ring the diver is stuck in
      if (name === 'dolA') {
        const go = k(23.2, 25.6) * (1 - k(26.6, 28)), poke: V = [-0.46 * sx, 0.86, 0.34];
        x += (poke[0] - x) * go; y += (poke[1] - y) * go; z += (poke[2] - z) * go;
        if (go > 0.5) { yaw = sx > 0 ? 0 : Math.PI; pitch = 0.1; }
      }
      // one body per shape of the tail beat, all in the same place, one of them showing
      for (let j = 0; j < 3; j++) s.part(`${name}${j}`).hide(0, j === beat(t + lag * 0.2) ? 3.2 + lag * 0.3 : 34).hide(33, 34).turn(0, 0, 0, yaw, pitch).move(0, 0, x, y, z).scale(0, 0, 0.3 + 0.7 * inn * (1 - 0.7 * k(31.5, 33)));
    }
    for (let n = 0; n < 8; n++) { const at = 7.6 + n * 1.3; const p = course(((at - 5) / 5.2) * TAU); if (at < 23) s.puff(p.x, H + 0.1, p.z, at, 'splash'); }
    // the diver: watches, cheers, has an idea, swims up into the middle ring and it shrinks round his middle
    const mid = course(Math.PI / 2), stand: Point = [sx * 0.68, 0.52], under: Point = [mid.x, mid.z], drift: Point = [-sx * 0.04, 0.4];
    const d = s.actor('diver').walk(3.6, 6.4, [s.entry(), s.entry(1.3), stand]).look(0, 0, 6.4).pose('cheer', 9, 12).say('happy', 9).hop(9.2, 3).say('heart', 13).say('question', 15.6)
      .look(under[0], under[1], 16.6).hop(17, 1).walk(18, 19.6, [stand, under]).pose('swim', 18, 20.4).lift(18, 19.6, H - 0.2)
      .look(0, 3, 20).say('alarm', 20.6).walk(20.8, 23, [under, drift]).lift(20.8, 23.4, 0.72).spin(21, 23.6, 2).pose('cheer', 21, 25.8)
      .lift(26, 26.7, 0).say('happy', 27.6).pose('cheer', 27.4, 29).look(0, 0, 27).walk(29.4, 33.4, [drift, stand, s.entry(1.3), s.entry()]);
    d.say('alarm', 23.4);
    // the ring he wears follows him up and pops at the dolphin's nose
    const up = k(18, 19.6), rise = k(20.8, 23.4), dx = under[0] + (drift[0] - under[0]) * k(20.8, 23), dz = under[1] + (drift[1] - under[1]) * k(20.8, 23);
    const dy = (H - 0.2) * up + (0.72 - (H - 0.2)) * rise;
    const loose = 1 + 0.7 * (1 - k(19.6, 20.2));
    s.part('trap').hide(0, 19.6).hide(26, 34).move(0, 0, dx, dy + 0.085 + 0.012 * Math.sin(t * 9), dz).scale(0, 0, loose);
    s.puff(dx, dy + 0.2, dz + 0.1, 19.7, 'spark');
    for (const a of [-0.14, 0, 0.14]) s.puff(-sx * 0.05 + a, 0.92, 0.42, 26, 'splash');
    for (const [t0, x] of [[1, -0.4], [2, 0], [3, 0.4], [15, 0], [30, -0.3]] as const) s.puff(x, 0.45, 0, t0, 'splash');
    s.sound('pop', 1.2); s.sound('squeak', 6); s.sound('whoosh', 9); s.sound('squeak', 14); s.sound('pop', 19.7); s.sound('squeak', 23); s.sound('pop', 26); s.sound('cheer', 27.5);
  },
};
