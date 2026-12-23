// The rain cloud jar (#229): a child lifts the cork, a tiny rain cloud squeezes out and follows them about until an umbrella gives it somewhere to nap.
import { beam, blob, col, mulc, sweep, circleSec, type Builder, type V } from '../geo';
import type { Point, StoryProp } from '../stories';
import { ball, icon, rod, TAU } from '../wildwood/storykit';

const WOOD = col(0x8a5a36), PALE = col(0xd2b488), BRASS = col(0xd9a441), GLASS = col(0xbfe6ee), CORK = col(0xd8452e), CLOUD = col(0xf4f8ff), SHADE = col(0xb9c8e0), RAIN = col(0x3f9ae0), DARK = col(0x2a2430), TEAL = col(0x2e8a82), CREAM = col(0xf6efdc);
const SEAT = 0.2, MOUTH = 0.74, INSIDE = 0.47;
/** A ring of round section about the y axis. */
const hoop = (b: Builder, y: number, r: number, w: number, colour = BRASS, n = 20) => sweep(b, Array.from({ length: n + 1 }, (_, i): V => [Math.cos((i / n) * TAU) * r, y, Math.sin((i / n) * TAU) * r]), circleSec(w, 6), () => colour, { up: [0, 1, 0], round: 0.3 });

function stand(b: Builder, lod: number): void {
  // a round three-legged table with a grained top
  for (let k = 0; k < 3; k++) { const a = k * (TAU / 3) + 0.5; rod(b, [Math.cos(a) * 0.23, -0.01, Math.sin(a) * 0.23], [Math.cos(a) * 0.14, SEAT - 0.03, Math.sin(a) * 0.14], 0.06, WOOD); }
  blob(b, [0, SEAT - 0.02, 0], [0.28, 0.034, 0.28], (i, j) => mulc(PALE, (i + Math.floor(j / 2)) % 2 ? 0.92 : 1), { rows: 4, cols: lod ? 8 : 12 });
  hoop(b, SEAT + 0.04, 0.2, 0.034, BRASS, lod ? 8 : 12);
  // the glass: fine pale ribs and shining streaks round an open belly, so the cloud is seen inside
  const bulge: [number, number][] = [[0.26, 0.2], [0.36, 0.245], [0.5, 0.25], [0.62, 0.22], [0.69, 0.14], [MOUTH, 0.125]];
  if (lod < 2) for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + 0.26; sweep(b, bulge.map(([y, r]): V => [Math.cos(a) * r, y, Math.sin(a) * r]), circleSec(0.011, 3), () => GLASS, { up: [0, 0, 1], round: 0.3 }); }
  for (const [y, r] of [[0.265, 0.215], [0.655, 0.19]] as const) hoop(b, y, r, 0.013, GLASS, lod ? 8 : 12);
  hoop(b, MOUTH, 0.128, 0.028, BRASS, lod ? 8 : 12);
  if (lod === 0) { // a paper label tied on with twine, a cloud drawn on it
    blob(b, [0, 0.31, 0.255], [0.085, 0.05, 0.012], () => CREAM, { rows: 4, cols: 10 });
    for (const [x, y, r] of [[-0.03, 0.305, 0.022], [0.002, 0.322, 0.03], [0.034, 0.305, 0.022]]) ball(b, [x!, y!, 0.268], [r!, r!, 0.006], RAIN, 3, 8);
  }
}
function cork(b: Builder, lod: number): void {
  blob(b, [0, MOUTH + 0.05, 0], [0.135, 0.075, 0.135], (i) => (i > 3 ? mulc(PALE, 0.85) : CORK), { rows: 6, cols: lod ? 9 : 16 });
  ball(b, [0, MOUTH + 0.135, 0], 0.04, BRASS, 5, 10);
}
/** The little cloud, about its own middle, with a sleepy face to the front. */
function cloud(b: Builder, lod: number): void {
  const n = lod ? 1 : 0;
  for (const [x, y, z, r] of [[0, 0.02, 0, 0.11], [-0.1, -0.015, 0, 0.078], [0.1, -0.015, 0, 0.082], [-0.045, 0.05, -0.02, 0.078], [0.055, 0.045, -0.015, 0.072], [0, -0.02, 0.045, 0.075]]) {
    blob(b, [x!, y!, z!], [r!, r! * 0.82, r! * 0.9], (i) => (i > (n ? 2 : 3) ? SHADE : CLOUD), { rows: n ? 4 : 5, cols: n ? 6 : 8 });
  }
  for (const s of [-1, 1]) { ball(b, [s * 0.038, 0.012, 0.118], [0.014, 0.019, 0.01], DARK, 4, 7); ball(b, [s * 0.075, -0.016, 0.105], [0.018, 0.011, 0.008], col(0xf2a0a8), 3, 7); }
}
const drops = (b: Builder) => {
  for (const [x, y, z] of [[-0.09, 0, 0.02], [0.02, -0.06, 0.04], [0.09, -0.015, -0.02], [-0.025, -0.13, -0.03], [0.055, -0.16, 0.03]]) {
    blob(b, [x!, y!, z!], [0.016, 0.022, 0.016], () => RAIN, { rows: 4, cols: 6 });
    beam(b, [x!, y! + 0.008, z!], [x!, y! + 0.045, z!], 0.012, 0.012, 0.005, () => RAIN, { up: [0, 0, 1], scale: (t) => 1 - 0.85 * t });
  }
};
/** An open umbrella built from the hand that holds it, leaning in over the head. */
function umbrella(b: Builder): void {
  const top: V = [-0.065, 0.33, -0.065];
  rod(b, [0, -0.03, 0], top, 0.016, WOOD);
  const R = 5, C = 24;
  b.add(Array.from({ length: R + 1 }, (_, i) => Array.from({ length: C }, (_, j): V => {
    const u = i / R, a = (j / C) * TAU, r = 0.21 * Math.sin((u * Math.PI) / 2.15) * (j % 3 ? 1 - 0.04 * u : 1);
    return [top[0] + Math.cos(a) * r, top[1] + 0.025 - 0.11 * u * u + (j % 3 ? 0.012 * u : 0), top[2] + Math.sin(a) * r];
  })), (_i, j) => (Math.floor(j / 3) % 2 ? CREAM : TEAL), { wrapJ: true, out: [0, 1, 0] });
  ball(b, [top[0], top[1] + 0.05, top[2]], 0.02, BRASS, 4, 8);
}

export const rainJar: StoryProp = {
  id: 'rainjar', label: 'Rain cloud jar', icon: icon('M9 3h6M8 6h8M8 6c-5 4-4 12 0 15h8c4-3 5-11 0-15M9 14a2 2 0 0 1 2-2 2.5 2.5 0 0 1 4 1 1.8 1.8 0 0 1 0 3H10a1.6 1.6 0 0 1-1-2'),
  cells: 1, where: 'land', near: 'home', weather: ['clear', 'windy'], rest: [70, 150], length: 30,
  build(b, { lod }) { stand(b, lod); },
  moving: { cork: (b, { lod }) => cork(b, lod), shut: (b, { lod }) => { const xf = b.xf; b.xf = (p) => xf([p[0] * 0.95, p[1] * 0.95 + INSIDE, p[2] * 0.95]); cloud(b, lod); b.xf = xf; } },
  cast: { kid: { person: 1 }, cloud: { thing: (b, { lod }) => cloud(b, lod) }, rain: { thing: drops }, umbrella: { thing: umbrella } },
  play(s, t) {
    const sx = Math.sign(s.entry()[0]) || 1;
    const by: Point = [sx * 0.34, 0.36], far: Point = [sx * -0.75, 0.75], mid: Point = [sx * 0.55, 0.85];
    // the cork flies off and lies beside the table; it goes back at the end
    s.part('shut').hide(5.4, 27.4);
    s.part('cork').move(5.2, 5.6, -sx * 0.22, 0.22, 0).move(5.6, 6.1, -sx * 0.2, -0.87, 0.3).move(27.2, 27.9, sx * 0.42, 0.65, -0.3);
    const kid = s.actor('kid');
    kid.walk(0.5, 3.6, [s.entry(), [sx * 0.75, 0.5], by]).look(0, 0, 3.6).say('question', 3.7).pose('reach', 4.4, 5.6)
      .look(0, 0.6, 7.2).say('happy', 7.3).walk(10.2, 13.2, [by, mid, far]).say('alarm', 10).walk(14.2, 16.4, [far, [0, 0.95], mid]).look(mid[0], 2, 16.4).say('angry', 16.6)
      .hold('umbrella', 18.4, 26.4).say('heart', 21.8).walk(22.6, 24.8, [mid, by]).look(0, 0, 24.8).walk(27.6, 29.8, [by, s.entry()]);
    // the cloud: out of the mouth, then always a little behind its person
    const c = s.actor('cloud').hide(0, 5.4).at(0, 0, 0, 5.4).lift(0, 0.01, INSIDE).lift(5.4, 6.2, 1).hide(27.4, 30);
    c.walk(6.6, 8.2, [[0, 0], by]).lift(6.6, 8.2, 0.66);
    c.walk(10.9, 13.9, [by, mid, far]).walk(14.9, 17.1, [far, [0, 0.95], mid]);
    c.lift(20, 21.2, 0.6).say('sleep', 21.4).say('sleep', 24.4).walk(22.7, 24.9, [mid, by]).walk(26, 27, [by, [0, 0]]).lift(26, 26.8, 1).lift(26.8, 27.4, INSIDE);
    // rain falls while it is awake and out
    const raining = (t > 8.3 && t < 20.4);
    if (raining) s.actor('rain').ride('cloud', 8.3, 20.4, [0, -0.08 - ((t * 1.3) % 0.16), 0]);
    else s.actor('rain').hide(0, 30);
    for (let k = 9; k < 18.4; k += 1.4) s.puff(far[0] * (k > 12.5 && k < 15 ? 1 : 0.5), 0.02, 0.8, k, 'splash');
    s.sound('pop', 5.3); s.sound('gasp', 10); s.sound('whoosh', 18.4);
  },
};
