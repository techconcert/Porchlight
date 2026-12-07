// Default theme occasions (R7): market stalls (#71, +z towards the customers, standing at y = 0) window boxes (#72, wall frame), floating lanterns and festival poles (#86).
import { Builder, RGB, col, mulc, circleSec, rnd, roundRect, sweep } from '../geo';
import type { EventKit } from '../types';
import { alongX, upright, rr, ball, shade } from './decor';

const wood = col(0xc58a4c), woodD = col(0x8a5a30), cream = col(0xf6ecd9);
/** Canopy colour and the goods on the counter: bread, fruit, greens, flowers. */
const CANOPY: RGB[] = [col(0xd9694f), col(0x6c82ba), col(0x6fa85a), col(0xe8b23f)];
const GOODS: RGB[][] = [[col(0xd99552), col(0xe8b774)], [col(0xd24b3c), col(0xf2a03a)], [col(0x62b049), col(0x93d466)], [col(0xf48fb1), col(0xffd54f)]];

function stall(b: Builder, v: number, lod: number): void {
  const c = CANOPY[v]!, goods = GOODS[v]!;
  // Counter: a rounded box with a lighter top board, a cloth in the canopy colour in front.
  alongX(b, -0.2, 0.2, 0.062, 0.05, rr(0.11, 0.1, 0.02), woodD);
  alongX(b, -0.23, 0.23, 0.122, 0.055, rr(0.15, 0.022, 0.01), wood);
  alongX(b, -0.17, 0.17, 0.075, 0.108, rr(0.012, 0.07, 0.005), mulc(c, 0.95));
  // Posts: short ones in front, taller behind, so the canopy slopes towards the customers.
  for (const x of [-0.215, 0.215]) {
    upright(b, x, -0.09, 0, 0.43, circleSec(0.011, lod ? 4 : 7), woodD);
    upright(b, x, 0.115, 0, 0.35, circleSec(0.011, lod ? 4 : 7), woodD);
  }
  // Canopy: rounded stripes from the back posts down to the front, with a scalloped edge.
  const n = lod ? 4 : 7, w = 0.52 / n;
  for (let i = 0; i < n; i++) {
    const x = -0.26 + w * (i + 0.5), s = i % 2 ? cream : c;
    sweep(b, [[x, 0.455, -0.12], [x, 0.415, 0.025], [x, 0.37, 0.17]], roundRect(w * 1.04, 0.026, 0.012, 3), shade(s), { up: [0, 1, 0], round: 0.5 });
    ball(b, [x, 0.357, 0.175], [w * 0.5, 0.022, 0.014], s, lod, i);
  }
  // Goods: heaps along the counter.
  const m = lod ? 3 : 4;
  for (let i = 0; i < m; i++) {
    const x = -0.15 + (0.3 * i) / (m - 1);
    if (lod) { ball(b, [x, 0.15, 0.06], [0.036, 0.025, 0.04], goods[i % 2]!, lod, i); continue; }
    alongX(b, x - 0.036, x + 0.036, 0.138, 0.06, rr(0.085, 0.022, 0.009), mulc(wood, 0.85));
    for (let j = 0; j < 5; j++) ball(b, [x - 0.02 + 0.02 * (j % 3), 0.157 + (j > 2 ? 0.018 : 0), 0.045 + 0.028 * rnd(i, j)], [0.018, 0.016, 0.018], goods[(i + (j > 2 ? 1 : 0)) % 2]!, 0, i * 7 + j);
  }
}

/** Paint of the box and its blooms. */
const BOX: RGB[] = [col(0xe8d9bd), col(0x5b83c7), col(0x6fae92)];
const BLOOM: RGB[][] = [[col(0xf48fb1), col(0xffffff)], [col(0xffd54f), col(0xff8a65)], [col(0xd24b3c), col(0xb39ddb)]];
const LEAF: RGB[] = [col(0x62b049), col(0x7cc45a), col(0x93d466)], soil = col(0x6e4a30);

/** A box under a ground-floor window, in the wall frame (wall surface at z = 0): hung just under the sill (0.2), growing over stages 0..3. */
function windowBox(b: Builder, stage: number, v: number, lod: number): void {
  const z = -0.004, top = 0.2;
  alongX(b, -0.165, 0.165, top - 0.032, z, rr(0.062, 0.058, 0.018), BOX[v]!);
  alongX(b, -0.172, 0.172, top - 0.004, z, rr(0.07, 0.012, 0.005), mulc(BOX[v]!, 1.08));
  alongX(b, -0.15, 0.15, top + 0.002, z, rr(0.048, 0.008, 0.003), soil);
  const n = lod ? 4 : 6;
  for (let i = 0; i < n; i++) {
    const x = -0.13 + (0.26 * i) / (n - 1), k = v * 17 + i;
    if (stage === 0) { ball(b, [x, top + 0.012, z], [0.009, 0.014, 0.009], LEAF[2]!, lod, k); continue; }
    const s = [0, 0.024, 0.034, 0.04][stage]! * (0.85 + 0.3 * rnd(k, 3));
    ball(b, [x, top + s * 0.55, z + 0.004], [s * 1.1, s * 0.85, s], LEAF[k % 3]!, lod, k);
    if (stage < 2) continue;
    const m = stage === 2 ? (i % 2 ? 1 : 0) : lod ? 1 : 3;
    for (let j = 0; j < m; j++) {
      const r = stage === 2 ? 0.01 : 0.018, a = rnd(k, j + 7) * 6.28, front = j === 2;
      ball(b, [x + Math.cos(a) * 0.016, top + s * (front ? 0.3 : 1.2) + 0.006 * j, z + (front ? 0.045 : 0.012 + Math.sin(a) * 0.016)], [r, r * 0.9, r], BLOOM[v]![(i + j) % 2]!, lod, k + j);
    }
  }
}

/** Paper shades of the floating lanterns: gold, peach, cream. */
const PAPER: RGB[] = [col(0xffc55c), col(0xff9a66), col(0xfff0c4)];

/** A floating lantern at the water surface (y = 0): `b` the float and cap, `g` the glowing paper shade. */
function floatLantern(b: Builder, g: Builder, v: number): void {
  upright(b, 0, 0, -0.012, 0.016, circleSec(0.072, 9), woodD);
  upright(g, 0, 0, 0.014, 0.13, circleSec(0.048, 9), PAPER[v]!, (t) => 0.82 + 0.34 * Math.sin(Math.PI * t));
  upright(b, 0, 0, 0.126, 0.14, circleSec(0.034, 9), woodD);
}

/** A festival pole h tall with a knob, standing on a small round foot. */
function pole(b: Builder, h: number): void {
  upright(b, 0, 0, 0, 0.03, circleSec(0.05, 8), woodD);
  upright(b, 0, 0, 0, h + 0.02, circleSec(0.014, 7), wood);
  ball(b, [0, h + 0.035, 0], [0.024, 0.024, 0.024], CANOPY[0]!, 0);
}

export const events: EventKit = { stalls: CANOPY.length, stall, boxes: BOX.length, windowBox, lanterns: PAPER.length, floatLantern, pole };
