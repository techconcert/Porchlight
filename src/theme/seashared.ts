// Shared by the period worlds' open sea (R10): the plank-and-pile jetty of the ferry landing, and small helpers. The Bay keeps its own (theme/bay/ferry.ts).
import { Builder, RGB, V, circleSec, col, mulc, rnd, roundRect, sweep } from './geo';

/** A timber landing: uneven planks laid across heavy beams, thick piles with irregular tops, a mooring post at the sea end. x = 0 on the beach, deck top at y = 0, piles `depth` down. */
export function timberJetty(b: Builder, length: number, depth: number, plank: RGB, pile: RGB, seed = 1): void {
  const planks = Math.max(5, Math.round(length / 0.34));
  const step = length / planks;
  for (let i = 0; i < planks; i++) {
    const w = 1.24 + 0.06 * (rnd(i, seed) - 0.5), x = (i + 0.5) * step, off = 0.04 * (rnd(i, seed + 3) - 0.5);
    sweep(b, [[x, -0.06, -w / 2 + off], [x, -0.06, w / 2 + off]], roundRect(step * 0.84, 0.12, 0.035, 1), () => mulc(plank, 0.82 + 0.3 * rnd(i, seed + 1)), { round: 0.2, full: true });
  }
  // Two long beams under the deck.
  for (const z of [-0.45, 0.45]) sweep(b, [[0.02, -0.17, z], [length - 0.02, -0.17, z]], roundRect(0.12, 0.1, 0.03, 1), () => mulc(pile, 0.9), { up: [0, 1, 0], round: 0.2, full: true });
  const bays = Math.max(2, Math.round(length / 1.7));
  for (let i = 0; i <= bays; i++) for (const s of [-1, 1]) {
    const x = 0.1 + ((length - 0.2) * i) / bays, top = 0.1 + 0.16 * rnd(i, seed + 5 + (s > 0 ? 1 : 0)) + (i === bays ? 0.12 : 0);
    sweep(b, [[x, -depth, s * 0.66], [x, top, s * 0.66]], circleSec(i === bays ? 0.13 : 0.11, 7), (t) => mulc(pile, 0.85 + 0.2 * t), { up: [1, 0, 0], full: true, round: 0.35 });
  }
}
export const wood = (hex: number): RGB => col(hex);
export type { V };
