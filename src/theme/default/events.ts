// Default theme occasions (R7 #71): market stalls. Built with +z towards the customers, standing on the ground at y = 0.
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

export const events: EventKit = { stalls: CANOPY.length, stall };
