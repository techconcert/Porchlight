// Default theme street decor (R6 #73): wall props (bench, planter, trough, pot, chair, post box, bicycle) and strings (bunting, lights). See DecorKit in ../types.ts for the frames.
// Wall props are built with the wall surface at z = 0 and +z out into the street; nothing reaches further than about 0.09 (the sidewalk's walking line is about 0.12 from the wall).
import { Builder, V, RGB, col, mulc, mixc, rnd, roundRect, circleSec, sweep, blob } from '../geo';
import type { DecorKind, DecorKit } from '../types';
import { COATS } from './props';

const wood = col(0xc58a4c), woodD = col(0x8a5a30), iron = col(0x3c3a48), clay = col(0xc8693f), cord = col(0x4a4650), bulb = col(0xffe0a0);
const paint = [col(0xb87a45), col(0x5b83c7), col(0x6fae92)];
const leaf = [col(0x62b049), col(0x7cc45a), col(0x93d466)];
const blooms: RGB[][] = [[col(0xf48fb1), col(0xfce4ec)], [col(0xffd54f), col(0xfff3e0)], [col(0xff8a65), col(0xb39ddb), col(0xfff3e0)]];

export const rr = (w: number, h: number, r: number) => roundRect(w, h, r, 1);
export const shade = (c: RGB) => (_t: number, m: number): RGB => (m % 4 === 3 ? mulc(c, 0.85) : c);
/** A rounded bar along x at height y and depth z. */
export const alongX = (b: Builder, x0: number, x1: number, y: number, z: number, sec: [number, number][], c: RGB) => sweep(b, [[x0, y, z], [x1, y, z]], sec, shade(c), { up: [0, 1, 0], round: 0.3 });
/** A rounded upright from y0 to y1 at (x, z); the section's first axis runs along z, the second along x. */
export const upright = (b: Builder, x: number, z: number, y0: number, y1: number, sec: [number, number][], c: RGB, scale?: (t: number) => number) => sweep(b, [[x, y0, z], [x, y1, z]], sec, shade(c), { up: [1, 0, 0], round: 0.3, scale });
export const rod = (b: Builder, A: V, B: V, r: number, c: RGB) => sweep(b, [A, B], circleSec(r, 5), shade(c), { up: [0, 0, 1], round: 0.3 });
export const ball = (b: Builder, c: V, r: V, col_: RGB, lod: number, k = 0) => blob(b, c, r, (i) => mulc(col_, 0.78 + 0.28 * (1 - i / (lod ? 2 : 3)) + 0.04 * rnd(k, 5)), { rows: lod ? 2 : 3, cols: lod ? 5 : 7 });

function bench(b: Builder, v: number, lod: number): void {
  const frame = [iron, paint[1]!, paint[2]!][v]!, zs = 0.045;
  alongX(b, -0.19, 0.19, 0.09, zs, rr(0.075, 0.022, 0.009), wood);
  alongX(b, -0.19, 0.19, 0.15, 0.014, rr(0.014, 0.07, 0.006), mulc(wood, 0.95));
  if (lod === 0) {
    for (const sx of [-0.16, 0.16]) {
      for (const sz of [zs - 0.025, zs + 0.025]) upright(b, sx, sz, 0, 0.085, rr(0.018, 0.018, 0.006), frame);
      upright(b, sx, 0.014, 0.09, 0.18, circleSec(0.008, 6), frame);
    }
  } else for (const sx of [-0.16, 0.16]) upright(b, sx, zs, 0, 0.085, rr(0.075, 0.02, 0.008), frame);
}

/** A knee-high painted box on the ground, w wide, with soft foliage mounds on top and blooms spilling over the rim. */
function planter(b: Builder, w: number, v: number, lod: number): void {
  const box = [col(0xe8d9bd), paint[1]!, paint[2]!][v]!, set = blooms[v]!, z = 0.045, H = 0.11;
  alongX(b, -w / 2 + 0.04, w / 2 - 0.04, H / 2, z, rr(0.075, H, 0.03), box);
  alongX(b, -w / 2 + 0.03, w / 2 - 0.03, H - 0.006, z, rr(0.085, 0.016, 0.007), mulc(box, 1.08)); // rim
  const n = Math.max(2, Math.round(w / 0.14));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 0.07 + ((w - 0.14) * i) / (n - 1), k = v * 31 + i, s = 0.052 + 0.01 * rnd(k, 2);
    blob(b, [x, H + 0.012, z], [s, s * 0.72, s * 0.8], (r) => mulc(leaf[(i + (r > 2 ? 1 : 0)) % 3]!, 0.8 + 0.25 * (1 - r / 4)), { rows: lod ? 3 : 5, cols: lod ? 6 : 10 });
    if (lod) continue;
    for (let j = 0; j < 3; j++) { // blooms on the mound and one over the front rim
      const a = rnd(k, j + 5) * 6.28, d = 0.6 * s * rnd(k, j + 9), front = j === 2;
      ball(b, [x + Math.cos(a) * d, H + 0.012 + s * 0.6 - (front ? 0.02 : 0), z + (front ? 0.035 : Math.sin(a) * d)], [0.017, 0.015, 0.017], set[(i + j) % set.length]!, 0, k + j);
    }
  }
}

/** A clay pot against the wall with a plant: leafy (0), pink flowers (1) or a round topiary (2). */
function pot(b: Builder, v: number, lod: number): void {
  const z = 0.045;
  upright(b, 0, z, 0, 0.078, circleSec(0.04, lod ? 6 : 9), clay, (t) => 0.78 + 0.3 * t);
  if (v === 2) {
    upright(b, 0, z, 0.07, 0.13, circleSec(0.006, 5), woodD);
    ball(b, [0, 0.155, z], [0.04, 0.038, 0.04], leaf[0]!, lod, 3);
    return;
  }
  ball(b, [0, 0.092, z], [0.05, 0.036, 0.05], leaf[1]!, lod, 1);
  ball(b, [-0.02, 0.112, z + 0.006], [0.032, 0.028, 0.032], leaf[2]!, lod, 2);
  if (v === 1) for (let i = 0; i < (lod ? 2 : 5); i++) { const a = i * 1.9 + 0.4; ball(b, [Math.cos(a) * 0.028, 0.125 + 0.012 * (i % 2), z + Math.sin(a) * 0.028], [0.015, 0.014, 0.015], blooms[0]![i % 2]!, lod, 20 + i); }
}

/** A small timber chair facing the street. */
function chair(b: Builder, v: number, lod: number): void {
  const c = [wood, paint[1]!, col(0xd9694f)][v]!, zs = 0.046, xf = b.xf;
  b.xf = (p) => xf([p[0] * 1.15, p[1] * 1.15, p[2] * 1.15]); // (a touch larger: at 1 it hides behind the stoop)
  try { chairParts(b, c, zs, lod); } finally { b.xf = xf; }
}
function chairParts(b: Builder, c: RGB, zs: number, lod: number): void {
  alongX(b, -0.045, 0.045, 0.085, zs, rr(0.075, 0.014, 0.006), c);
  if (lod === 0) {
    for (const sx of [-0.038, 0.038]) {
      upright(b, sx, 0.014, 0.085, 0.2, circleSec(0.008, 6), c);
      upright(b, sx, zs - 0.027, 0, 0.085, circleSec(0.007, 5), c);
      upright(b, sx, zs + 0.027, 0, 0.085, circleSec(0.007, 5), c);
    }
    alongX(b, -0.038, 0.038, 0.185, 0.014, rr(0.014, 0.028, 0.006), c);
    alongX(b, -0.038, 0.038, 0.135, 0.014, rr(0.01, 0.014, 0.004), c);
  } else {
    alongX(b, -0.04, 0.04, 0.15, 0.014, rr(0.014, 0.1, 0.006), c);
    for (const sx of [-0.038, 0.038]) upright(b, sx, zs, 0, 0.085, rr(0.075, 0.012, 0.005), c);
  }
}

/** A post box on a post: red, blue or green. */
function mailbox(b: Builder, v: number, lod: number): void {
  const c = [col(0xd24b3c), paint[1]!, paint[2]!][v]!, z = 0.04;
  upright(b, 0, z, 0, 0.215, circleSec(0.011, lod ? 5 : 7), woodD);
  alongX(b, -0.045, 0.045, 0.245, z, rr(0.06, 0.062, 0.022), c);
  if (!lod) upright(b, 0.056, z, 0.23, 0.285, rr(0.008, 0.01, 0.003), col(0xf2c24a));
}

/** A bicycle in the plane of the wall, leaning on it. */
function bike(b: Builder, v: number, lod: number): void {
  const fr = [paint[0]!, paint[1]!, col(0xf2c24a)][v]!, tyre = col(0x2b2a33), z0 = 0.05, R = 0.07, xo = 0.11;
  const xf = b.xf;
  b.xf = (p) => xf([p[0], p[1], p[2] - 0.12 * p[1]]);
  try {
    for (const sx of [-xo, xo]) {
      if (lod) { blob(b, [sx, R, z0], [R, R, 0.012], () => tyre, { rows: 2, cols: 8 }); continue; }
      const ring: V[] = Array.from({ length: 15 }, (_, i) => [sx + Math.cos((i / 14) * Math.PI * 2) * R, R + Math.sin((i / 14) * Math.PI * 2) * R, z0] as V);
      sweep(b, ring, circleSec(0.008, 5), shade(tyre), { up: [0, 0, 1], round: 0.3 });
      ball(b, [sx, R, z0], [0.013, 0.013, 0.013], mulc(fr, 0.8), 0, 4);
    }
    const BB: V = [-0.015, 0.055, z0], S: V = [-0.055, 0.15, z0], H: V = [0.07, 0.15, z0], Rh: V = [-xo, R, z0], Fh: V = [xo, R, z0];
    rod(b, BB, S, 0.005, fr); rod(b, S, H, 0.005, fr); rod(b, BB, H, 0.005, fr);
    if (!lod) { rod(b, Rh, BB, 0.004, fr); rod(b, Rh, S, 0.004, fr); rod(b, Fh, H, 0.004, fr); rod(b, [0.07, 0.15, z0], [0.085, 0.185, z0], 0.004, iron); rod(b, [0.085, 0.185, z0 - 0.03], [0.085, 0.185, z0 + 0.03], 0.004, iron); }
    else rod(b, Fh, H, 0.004, fr);
    ball(b, [-0.06, 0.162, z0], [0.032, 0.011, 0.014], iron, lod, 6);
  } finally { b.xf = xf; }
}

const SPAN = 1.9, SAG = 0.11;
/** Points of the cord at fractions f of the span (x from -SPAN/2, y below the anchors). */
const sagAt = (f: number): V => { const x = (f - 0.5) * SPAN; return [x, -SAG * (1 - (2 * x / SPAN) ** 2), 0]; };
const cordOn = (b: Builder, lod: number) => sweep(b, Array.from({ length: lod ? 5 : 9 }, (_, i) => sagAt(i / ((lod ? 5 : 9) - 1))), circleSec(0.004, lod ? 3 : 4), shade(cord), { up: [0, 0, 1], round: 0.3 });

function bunting(b: Builder, v: number, lod: number): void {
  cordOn(b, lod);
  const nf = lod ? 6 : 9;
  for (let i = 0; i < nf; i++) {
    const p = sagAt((i + 0.5) / nf), c = COATS[(i + v * 2) % COATS.length]!;
    blob(b, [p[0], p[1] - 0.042, 0], [0.028, 0.04, 0.005], (r) => mulc(c, 0.85 + 0.2 * (1 - r / 3)), { rows: lod ? 2 : 3, cols: lod ? 4 : 6, rot: (rnd(i, v) - 0.5) * 0.3 });
  }
}

function lights(b: Builder, g: Builder, lod: number): V[] {
  cordOn(b, lod);
  const nb = lod ? 6 : 11, out: V[] = [];
  for (let i = 0; i < nb; i++) {
    const p = sagAt((i + 0.5) / nb), c: V = [p[0], p[1] - 0.014, 0];
    blob(g, c, [0.012, 0.015, 0.012], (r) => mixc(bulb, col(0xffffff), r === 0 ? 0.4 : 0), { rows: lod ? 2 : 3, cols: lod ? 4 : 6 });
    out.push(c);
  }
  return out;
}

export const decor: DecorKit = {
  variants: { bench: 3, planter: 3, trough: 3, pot: 3, chair: 3, mailbox: 3, bike: 3 },
  stringSpan: SPAN,
  build(b: Builder, kind: DecorKind, variant: number, lod: number): void {
    if (kind === 'bench') bench(b, variant, lod);
    else if (kind === 'planter') planter(b, 0.3, variant, lod);
    else if (kind === 'trough') planter(b, 0.5, variant, lod);
    else if (kind === 'pot') pot(b, variant, lod);
    else if (kind === 'chair') chair(b, variant, lod);
    else if (kind === 'mailbox') mailbox(b, variant, lod);
    else bike(b, variant, lod);
  },
  bunting,
  lights,
};
