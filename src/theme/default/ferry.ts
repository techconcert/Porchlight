// Default theme ferry and jetty (R7 #82).
import { Builder, RGB, V, blob, circleSec, col, mulc, roundRect, sweep } from '../geo';
import { FERRY_LENGTH, type FerryKit } from '../ferry';

const white = col(0xf6f1e6), band = col(0x4f86a8), red = col(0xc4543f), iron = col(0x3c3a48), deck = col(0xc58a4c), wood = col(0x8a5a30), glass = col(0x8fc4de), skin = col(0xf0c4a0);
const COATS: RGB[] = [col(0xd9694f), col(0x6fa85a), col(0xe8b23f)];

const box = (b: Builder, A: V, B: V, w: number, h: number, r: number, c: RGB) => sweep(b, [A, B], roundRect(w, h, r, 2), () => c, { round: 0.2, full: true });

function boat(b: Builder): void {
  const L = FERRY_LENGTH / 2, xs = [-1, -0.88, -0.65, -0.35, 0, 0.35, 0.65, 0.88, 1];
  /** Half width along the hull: full amidships, drawn to a soft point at both ends. */
  const wide = [0.46, 0.72, 0.9, 0.98, 1, 0.98, 0.9, 0.72, 0.46];
  const hullPart = (y: number, w: number, h: number, c: RGB, k = 1) => sweep(b, xs.map((x) => [x * L * k, y, 0] as V), roundRect(w, h, h * 0.45, 3), () => c, { scale: (t) => wide[Math.round(t * (xs.length - 1))]!, full: true, round: 0.3 });
  hullPart(0.05, 1.2, 0.34, white);
  hullPart(0.2, 1.3, 0.12, band);
  hullPart(0.28, 1.14, 0.06, deck, 0.97);
  // Cabin with a window strip, a roof that overhangs, and a funnel.
  box(b, [-0.78, 0.56, 0], [0.62, 0.56, 0], 0.76, 0.5, 0.12, white);
  for (const z of [-0.385, 0.385]) for (const x of [-0.58, -0.24, 0.1, 0.44]) box(b, [x - 0.1, 0.62, z], [x + 0.1, 0.62, z], 0.02, 0.18, 0.008, glass);
  for (const x of [-0.79, 0.63]) box(b, [x, 0.62, -0.22], [x, 0.62, 0.22], 0.02, 0.18, 0.008, glass);
  box(b, [-0.88, 0.85, 0], [0.74, 0.85, 0], 0.92, 0.1, 0.045, red);
  sweep(b, [[-0.28, 0.9, 0], [-0.3, 1.28, 0]], circleSec(0.13, 12), (t) => (t > 0.7 ? iron : red), { up: [1, 0, 0], full: true, round: 0.2 });
  // Rails at both open ends, and two passengers looking out.
  for (const s of [-1, 1]) {
    const rail: V[] = [[s * 0.9, 0.5, -0.46], [s * 1.35, 0.5, -0.28], [s * 1.52, 0.5, 0], [s * 1.35, 0.5, 0.28], [s * 0.9, 0.5, 0.46]];
    sweep(b, rail, circleSec(0.022, 6), () => wood, { full: true });
    for (const k of [0, 2, 4]) sweep(b, [[rail[k]![0], 0.28, rail[k]![2]], rail[k]!], circleSec(0.018, 5), () => wood, { up: [1, 0, 0] });
  }
  for (const [x, z, k] of [[1.08, 0.14, 0], [-1.12, -0.12, 1]] as const) {
    blob(b, [x, 0.44, z], [0.085, 0.15, 0.085], () => COATS[k]!, { rows: 6, cols: 8 });
    blob(b, [x, 0.65, z], [0.072, 0.072, 0.072], () => skin, { rows: 6, cols: 8 });
  }
}

function jetty(b: Builder, length: number, depth: number): void {
  const planks = Math.max(4, Math.round(length / 0.42)), step = length / planks;
  for (let i = 0; i < planks; i++) box(b, [(i + 0.5) * step, -0.06, -0.62], [(i + 0.5) * step, -0.06, 0.62], step * 0.88, 0.12, 0.04, mulc(deck, 0.9 + 0.18 * ((i * 7) % 3) / 2));
  const bays = Math.max(2, Math.round(length / 1.8));
  for (let i = 0; i <= bays; i++) for (const z of [-0.6, 0.6]) sweep(b, [[0.1 + ((length - 0.2) * i) / bays, -depth, z], [0.1 + ((length - 0.2) * i) / bays, 0.16, z]], circleSec(0.1, 8), () => wood, { up: [1, 0, 0], full: true, round: 0.4 });
}

export const ferry: FerryKit = { boat, jetty, note: 'The ferry is calling at your pier' };
