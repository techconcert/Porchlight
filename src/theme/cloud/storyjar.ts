import { beam, blob, col, mulc, sweep, circleSec, type Builder, type V } from '../geo';
import type { Character } from '../people';
import type { Point, Stage, StoryProp } from '../stories';
import * as hair from '../hairkit';
import { ball, icon, rod, TAU } from '../wildwood/storykit';

const WOOD = col(0x8a5a36), PALE = col(0xd2b488), BRASS = col(0xd9a441), GLASS = col(0x8fd6e6), GLINT = col(0xffffff), PANE = col(0xc9edf2), CORK = col(0xc58a52), CLOUD = col(0xf6f9ff), SHADE = col(0xaebfdd), RAIN = col(0x2f8fe0), DARK = col(0x2a2430), TEAL = col(0x2e8a82), CREAM = col(0xf6efdc), RED = col(0xd8452e), SUN = col(0xffcb2e), NAVY = col(0x23305a), BOOT = col(0x5a3e2b);
const FOOT = 0.11, MOUTH = 0.82, INSIDE = 0.55, BIG = 1.75;
/** The jar's outline: height and radius. */
const BULGE: [number, number][] = [[FOOT, 0.22], [0.22, 0.33], [0.44, 0.37], [0.62, 0.33], [0.73, 0.23], [MOUTH, 0.215]];
/** A ring of round section about the y axis. */
const hoop = (b: Builder, y: number, r: number, w: number, colour = BRASS, n = 14, sides = 4) => sweep(b, Array.from({ length: n + 1 }, (_, i): V => [Math.cos((i / n) * TAU) * r, y, Math.sin((i / n) * TAU) * r]), circleSec(w, sides), () => colour, { up: [0, 1, 0], round: 0.3 });

function stand(b: Builder, lod: number): void {
  const far = lod === 2;
  // a low round plinth with a grained top, and the jar's thick glass foot and lip
  blob(b, [0, 0.055, 0], [0.36, 0.062, 0.36], (i, j) => (i > 2 ? WOOD : mulc(PALE, Math.floor(j / 2) % 2 ? 0.9 : 1)), { rows: far ? 3 : 4, cols: far ? 8 : 14 });
  hoop(b, FOOT, 0.225, 0.03, GLASS, far ? 7 : 14, far ? 3 : 4);
  hoop(b, MOUTH, 0.22, 0.04, GLASS, far ? 7 : 14, far ? 3 : 4);
  // the back wall of the jar in pale glass (the front is left out, so the cloud inside is in full view)
  b.add((far ? [BULGE[0]!, BULGE[2]!, BULGE[5]!] : BULGE).map(([y, r]) => Array.from({ length: far ? 5 : 11 }, (_, j): V => { const a = Math.PI + (j / (far ? 4 : 10)) * Math.PI; return [Math.cos(a) * r, y, Math.sin(a) * r]; })), (_i, j, q) => (q[1] < 0.2 || (!far && j === 3) ? GLASS : PANE), { out: [0, 0, 1] });
  // the glass: its two sides and three ribs behind, the front left clear so the cloud is seen; two bright glints make it shine
  for (const a of [0, Math.PI]) sweep(b, (far ? [BULGE[0]!, BULGE[2]!, BULGE[5]!] : BULGE).map(([y, r]): V => [Math.cos(a) * r, y, Math.sin(a) * r]), circleSec(0.018, 3), () => GLASS, { up: [0, 0, 1], round: 0.3 });
  if (far) { blob(b, [0, INSIDE, 0], [0.24, 0.15, 0.2], () => CLOUD, { rows: 4, cols: 8 }); return; }
  for (const [a, lo, hi] of [[2.45, 1, 4], [0.6, 3, 4]] as const) sweep(b, BULGE.slice(lo, hi + 1).map(([y, r]): V => [Math.cos(a) * r, y, Math.sin(a) * r]), circleSec(0.012, 3), () => GLINT, { up: [0, 0, 1], round: 0.3 });
}
function cork(b: Builder, lod: number): void {
  // a tapered cork, narrow end in the neck, speckled, with a red pull knob
  const n = lod ? 9 : 14, rows: [number, number][] = [[-0.02, 0.001], [-0.02, 0.15], [0.05, 0.19], [0.11, 0.205], [0.125, 0.17], [0.13, 0.001]];
  b.add(rows.map(([y, r]) => Array.from({ length: n }, (_, j): V => { const a = (j / n) * TAU; return [Math.cos(a) * r, MOUTH + y, Math.sin(a) * r]; })), (i, j) => mulc(CORK, (i * 3 + j * 5) % 7 < 2 ? 0.8 : 1), { wrapJ: true, inside: [0, MOUTH + 0.05, 0] });
  ball(b, [0, MOUTH + 0.155, 0], 0.045, RED, 4, 8);
}
/** The little cloud, about its own middle, with a face to the front. */
function cloud(b: Builder, lod: number): void {
  for (const [x, y, z, r] of [[0, 0.02, 0, 0.11], [-0.1, -0.015, 0, 0.078], [0.1, -0.015, 0, 0.082], [-0.045, 0.05, -0.02, 0.078], [0.055, 0.045, -0.015, 0.072]]) {
    blob(b, [x! * BIG, y! * BIG, z! * BIG], [r! * BIG, r! * 0.82 * BIG, r! * 0.9 * BIG], (i) => (i > (lod ? 2 : 3) ? SHADE : CLOUD), { rows: lod ? 4 : 6, cols: lod ? 7 : 9 });
  }
  for (const s of [-1, 1]) {
    ball(b, [s * 0.062, 0.035, 0.172], [0.024, 0.034, 0.014], DARK, 4, 7);
    ball(b, [s * 0.12, -0.012, 0.155], [0.03, 0.017, 0.012], col(0xf28c9a), 3, 7);
  }
  sweep(b, [[-0.035, -0.018, 0.176], [0, -0.042, 0.182], [0.035, -0.018, 0.176]], circleSec(0.009, 3), () => DARK, { up: [0, 0, 1], round: 0.4 });
}
/** Rain streaks under a cloud whose middle is at y = 0: long, thin and very blue. */
const drops = (b: Builder) => {
  for (const [x, y, z] of [[-0.14, -0.15, 0.06], [-0.07, -0.25, 0.1], [0.01, -0.17, 0.12], [0.08, -0.27, 0.08], [0.15, -0.16, 0.04], [-0.03, -0.31, -0.02], [0.06, -0.19, -0.08], [-0.12, -0.28, -0.04]]) {
    beam(b, [x!, y!, z!], [x! - 0.01, y! + 0.11, z!], 0.03, 0.03, 0.012, () => RAIN, { up: [0, 0, 1], scale: (t) => 1 - 0.8 * t });
  }
};
/** Its minder: a tall grown-up in a red coat and a yellow sou'wester. */
const minder: Character = {
  name: 'jar minder', kind: 'dress', tall: 0.02, build: { leg: 1.14, width: 1.06, shoulders: 1.06 },
  top: () => RED, pants: () => NAVY, shoes: () => BOOT, hem: () => 0.04, flare: 1.35, hair: hair.under,
  dress: (c) => {
    c.shell(1.2, { front: 0.6, side: -0.1, back: -0.35, lift: 0.08 }, SUN);
    c.roll(c.headY + c.hr * 0.5, c.hr * 0.3, c.hr * 0.14, SUN, c.hr * 1.3, c.hr * 1.3);
    c.roll(0.094, 0.006, 0.004, SUN);
  },
};
/** An open umbrella built from the hand that holds it, leaning in over the head. */
function umbrella(b: Builder): void {
  const top: V = [-0.065, 0.36, -0.065];
  rod(b, [0, -0.03, 0], top, 0.016, WOOD);
  const R = 5, C = 24;
  b.add(Array.from({ length: R + 1 }, (_, i) => Array.from({ length: C }, (_, j): V => {
    const u = i / R, a = (j / C) * TAU, r = 0.28 * Math.sin((u * Math.PI) / 2.15) * (j % 3 ? 1 - 0.04 * u : 1);
    return [top[0] + Math.cos(a) * r, top[1] + 0.025 - 0.13 * u * u + (j % 3 ? 0.012 * u : 0), top[2] + Math.sin(a) * r];
  })), (_i, j) => (Math.floor(j / 3) % 2 ? CREAM : TEAL), { wrapJ: true, out: [0, 1, 0] });
  ball(b, [top[0], top[1] + 0.05, top[2]], 0.02, BRASS, 4, 8);
}

export const rainJar: StoryProp = {
  id: 'rainjar', label: 'Rain cloud jar', icon: icon('M9 3h6M8 6h8M8 6c-5 4-4 12 0 15h8c4-3 5-11 0-15M9 14a2 2 0 0 1 2-2 2.5 2.5 0 0 1 4 1 1.8 1.8 0 0 1 0 3H10a1.6 1.6 0 0 1-1-2'),
  cells: 1, where: 'land', near: 'home', face: 'away', weather: ['clear', 'windy'], rest: [70, 150], length: 30,
  build(b, { lod }) { stand(b, lod); },
  moving: {
    cork: (b, { lod }) => cork(b, lod),
    shut: (b, { lod }) => { const xf = b.xf; b.xf = (p) => xf([p[0], p[1] + INSIDE, p[2]]); cloud(b, lod); b.xf = xf; },
    drizzle: (b) => { const xf = b.xf; b.xf = (p) => xf([p[0] * 0.95, p[1] * 0.8 + INSIDE, p[2] * 0.95]); drops(b); b.xf = xf; },
  },
  idle(s, t) { inside(s, t); },
  cast: { kid: { person: minder }, cloud: { thing: (b, { lod }) => cloud(b, lod) }, rain: { thing: drops }, umbrella: { thing: umbrella } },
  play(s, t) {
    const sx = Math.sign(s.entry()[0]) || 1;
    const by: Point = [sx * 0.5, 0.42], far: Point = [sx * -0.8, 0.8], mid: Point = [sx * 0.6, 0.9];
    // the cork flies off and lies beside the jar; it goes back at the end
    if (t < 5.4 || t > 27.4) inside(s, t);
    s.part('shut').hide(5.4, 27.4);
    s.part('drizzle').hide(5.4, 27.4);
    s.part('cork').move(5.2, 5.6, -sx * 0.24, 0.26, 0).move(5.6, 6.1, -sx * 0.36, -1.03, 0.3).move(27.2, 27.9, sx * 0.6, 0.77, -0.3);
    const kid = s.actor('kid');
    kid.walk(0.5, 3.6, [s.entry(), [sx * 0.85, 0.55], by]).look(0, 0, 3.6).say('question', 3.7).pose('reach', 4.4, 5.6)
      .look(0, 0.6, 7.2).say('happy', 7.3).walk(10.2, 13.2, [by, mid, far]).say('alarm', 10).walk(14.2, 16.4, [far, [0, 1], mid]).look(mid[0], 2, 16.4).say('angry', 16.6)
      .hold('umbrella', 18.4, 26.4).say('heart', 21.8).walk(22.6, 24.8, [mid, by]).look(0, 0, 24.8).walk(27.6, 29.8, [by, s.entry()]);
    // the cloud: out of the mouth, then always a little behind its person
    const c = s.actor('cloud').hide(0, 5.4).at(0, 0, 0, 5.4).lift(0, 0.01, INSIDE).lift(5.4, 6.2, 1.15).hide(27.4, 30);
    c.walk(6.6, 8.2, [[0, 0], by]).lift(6.6, 8.2, 0.78);
    c.look(0, 3, 8.2).walk(10.9, 13.9, [by, mid, far]).look(far[0], 3, 13.9).walk(14.9, 17.1, [far, [0, 1], mid]).look(mid[0], 3, 17.1);
    c.lift(20, 21.2, 0.7).say('sleep', 21.4).say('sleep', 24.4).walk(22.7, 24.9, [mid, by]).walk(26, 27, [by, [0, 0]]).lift(26, 26.8, 1.15).lift(26.8, 27.4, INSIDE);
    // rain falls while it is awake and out
    const raining = (t > 8.3 && t < 20.4);
    if (raining) s.actor('rain').ride('cloud', 8.3, 20.4, [0, -((t * 0.5) % 0.12), 0]);
    else s.actor('rain').hide(0, 30);
    for (let k = 9; k < 18.4; k += 1.4) s.puff(far[0] * (k > 12.5 && k < 15 ? 1 : 0.5), 0.02, 0.85, k, 'splash');
    s.sound('pop', 5.3); s.sound('gasp', 10); s.sound('whoosh', 18.4);
  },
};
/** At home in the jar: the cloud bobs and its rain keeps falling. */
function inside(s: Stage, t: number): void {
  s.part('shut').move(0, 0.001, 0, 0.016 * Math.sin(t * 1.7), 0);
  s.part('drizzle').move(0, 0.001, 0, -((t * 0.2) % 0.06), 0);
}
