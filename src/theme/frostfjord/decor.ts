// Frostfjord street decor (R10): Viking farmstead things against the wall instead of the Bay's benches and flower planters: a log bench, a woodpile, a fish-drying rack, a barrel, a stool,
// a rune stone and a shield rack. Built in the wall frame (wall surface z = 0, +z out into the street, nothing reaches further than about 0.09).
import { Builder, col, mulc, circleSec, sweep, blob, rnd } from '../geo';
import type { DecorKind, DecorKit } from '../types';
import { bayTheme } from '../bay';
import { alongX, upright, rod, rr, ball } from '../bay/decor';

const bay = bayTheme.props.decor;
const wood = col(0x7a5a3c), woodD = col(0x4f3a28), bark = col(0x8a6e52), stone = col(0x8d9096), iron = col(0x34333a), fish = col(0xc9b79a), red = col(0x9c3f2b), ochre = col(0xc9a23c), black = col(0x2a2622);
const zs = 0.045;

/** A split log on two stumps. */
function bench(b: Builder, lod: number): void {
  alongX(b, -0.19, 0.19, 0.095, zs, rr(0.07, 0.04, 0.018), bark);
  for (const sx of [-0.14, 0.14]) upright(b, sx, zs, 0, 0.085, circleSec(0.032, lod ? 5 : 8), woodD);
}
/** Stacked firewood: two rows of round log ends and a top row. */
function woodpile(b: Builder, w: number, lod: number): void {
  const n = Math.max(3, Math.round(w / 0.07)), r = 0.03;
  for (let row = 0; row < 3; row++) {
    const m = n - row;
    for (let i = 0; i < m; i++) {
      const x = -((m - 1) * 0.062) / 2 + i * 0.062;
      sweep(b, [[x, r + row * 0.052, zs - 0.03], [x, r + row * 0.052, zs + 0.03]], circleSec(r, lod ? 5 : 8), (_t, k) => (k % 4 === 3 ? mulc(bark, 0.8) : mulc(wood, 0.9 + 0.2 * rnd(i, row))), { up: [0, 1, 0], round: 0.3 });
    }
  }
}
/** A fish-drying rack: two poles and a cross pole with split fish hanging. */
function rack(b: Builder, lod: number): void {
  for (const sx of [-0.2, 0.2]) upright(b, sx, zs, 0, 0.2, circleSec(0.012, 5), woodD);
  alongX(b, -0.22, 0.22, 0.185, zs, circleSec(0.01, 5), woodD);
  const n = lod ? 4 : 7;
  for (let i = 0; i < n; i++) {
    const x = -0.17 + (0.34 * i) / (n - 1);
    blob(b, [x, 0.13, zs], [0.014, 0.05, 0.007], (r) => mulc(fish, 0.8 + 0.25 * (1 - r / 3)), { rows: 3, cols: 5 });
  }
}
/** A hooped barrel. */
function barrel(b: Builder, lod: number): void {
  upright(b, 0, zs, 0, 0.12, circleSec(0.05, lod ? 6 : 10), wood, (t) => 0.86 + 0.2 * Math.sin(Math.PI * t));
  if (!lod) for (const y of [0.03, 0.09]) upright(b, 0, zs, y, y + 0.012, circleSec(0.053, 10), iron);
}
/** A three-legged stool. */
function stool(b: Builder, lod: number): void {
  upright(b, 0, zs, 0.07, 0.085, circleSec(0.045, lod ? 6 : 9), wood);
  for (const a of [0.5, 2.6, 4.7]) rod(b, [Math.cos(a) * 0.03, 0.075, zs + Math.sin(a) * 0.03], [Math.cos(a) * 0.045, 0, zs + Math.sin(a) * 0.045], 0.007, woodD);
}
/** A rune stone: a tall rounded grey stone with painted red runes. */
function runestone(b: Builder, lod: number): void {
  blob(b, [0, 0.11, zs], [0.045, 0.12, 0.028], (r) => mulc(stone, 0.8 + 0.25 * (1 - r / 4)), { rows: lod ? 3 : 5, cols: lod ? 6 : 9 });
  if (!lod) for (let i = 0; i < 4; i++) ball(b, [0.004 * (i % 2), 0.07 + i * 0.03, zs + 0.026], [0.007, 0.012, 0.004], red, 1, i);
}
/** A shield rack: a rail on two posts with three round painted shields. */
function shields(b: Builder, lod: number): void {
  for (const sx of [-0.14, 0.14]) upright(b, sx, zs, 0, 0.19, circleSec(0.011, 5), woodD);
  alongX(b, -0.16, 0.16, 0.17, zs, circleSec(0.01, 5), woodD);
  [red, ochre, black].forEach((c, i) => {
    const x = -0.09 + i * 0.09;
    blob(b, [x, 0.115, zs + 0.016], [0.04, 0.04, 0.008], (r) => mulc(c, 0.85 + 0.2 * (1 - r / 3)), { rows: lod ? 2 : 3, cols: lod ? 6 : 9 });
    ball(b, [x, 0.115, zs + 0.024], [0.01, 0.01, 0.006], iron, 1, i);
  });
}

export const decor: DecorKit = {
  ...bay,
  build(b: Builder, kind: DecorKind, variant: number, lod: number): void {
    if (kind === 'bench') bench(b, lod);
    else if (kind === 'planter') woodpile(b, 0.3, lod);
    else if (kind === 'trough') (variant % 2 ? woodpile(b, 0.5, lod) : rack(b, lod));
    else if (kind === 'pot') barrel(b, lod);
    else if (kind === 'chair') stool(b, lod);
    else if (kind === 'mailbox') runestone(b, lod);
    else shields(b, lod);
  },
};

