// Hearthmoor props (reworked to docs/specs/r10-references.md): a medieval village has torches and braziers, not street lamps; wattle hurdles, log benches, a stone well, woodpiles, haystacks, hitching rails
// and troughs. Same builder contract as the Bay's (src/theme/bay/props.ts); local units about 1 per metre of the scale bible (a person is 0.26 tall).
import { Builder, V, col, mulc, mixc, rnd, roundRect, circleSec, sweep, blob, dome } from '../geo';
import type { DecorKind, DecorKit, EventKit, PropKit } from '../types';
import { events as bayEvents } from '../bay/events';
import { decor as bayDecor, alongX, upright, rod, rr, shade } from '../bay/decor';
import { bayTheme } from '../bay';

const bayProps = bayTheme.props;

const oak = col(0x7a5234), oakD = col(0x5a3e2b), hazel = col(0xa88650), hazelD = col(0x86683c), iron = col(0x35323a), straw = col(0xd2b25e), strawD = col(0xb08c44), stone = col(0xa8a090), stoneD = col(0x857e70);
const jug = col(0xb5603f), leafG = [col(0x6f9a52), col(0x8fb060), col(0x5d8a47)];
const lump = (b: Builder, c: V, r: V, base: [number, number, number], lod: number, k = 0): void => blob(b, c, r, (i) => mulc(base, 0.78 + 0.28 * (1 - i / (lod ? 2 : 3)) + 0.04 * rnd(k, 3)), { rows: lod ? 2 : 3, cols: lod ? 5 : 8 });

/** A torch on a post (about 0.5 high): a rough oak post, an iron cresset and the flame in the glow builder. Every fifth is an iron brazier on a tripod. Returns the halo position. */
function torch(b: Builder, g: Builder, x: number, z: number): V {
  const brazier = rnd(Math.round(x * 90), Math.round(z * 90), 7) < 0.25;
  if (brazier) {
    for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 + 0.4; sweep(b, [[x + Math.cos(a) * 0.05, 0.0, z + Math.sin(a) * 0.05], [x + Math.cos(a) * 0.012, 0.3, z + Math.sin(a) * 0.012]], circleSec(0.009, 5), () => iron, { up: [1, 0, 0], round: 0.3 }); }
    blob(b, [x, 0.31, z], [0.062, 0.03, 0.062], () => iron, { rows: 3, cols: 9 });
    blob(g, [x, 0.335, z], [0.046, 0.026, 0.046], () => col(0xffa040), { rows: 2, cols: 8 });
    blob(g, [x, 0.375, z], [0.026, 0.04, 0.026], () => col(0xffd27a), { rows: 2, cols: 6 });
    return [x, 0.37, z];
  }
  sweep(b, [[x, -0.01, z], [x, 0.26, z], [x, 0.5, z]], circleSec(0.021, 7), (t) => mulc(oak, 1 - 0.18 * t), { up: [1, 0, 0], round: 0.3, scale: (t) => 1 - 0.25 * t });
  blob(b, [x, 0.0, z], [0.04, 0.025, 0.04], () => stoneD, { rows: 2, cols: 8 });
  sweep(b, [[x, 0.46, z], [x, 0.53, z]], circleSec(0.036, 8), () => iron, { up: [1, 0, 0], round: 0.4, scale: (t) => 0.7 + 0.45 * t }); // the cresset
  blob(g, [x, 0.545, z], [0.03, 0.03, 0.03], () => col(0xffa040), { rows: 2, cols: 7 });
  blob(g, [x, 0.585, z], [0.016, 0.034, 0.016], () => col(0xffd27a), { rows: 2, cols: 6 });
  return [x, 0.56, z];
}

/** A wattle hurdle along x from x0 to x1 at depth z with a gap [g0, g1]: stakes and woven hazel bands (about 0.2 high). */
function hurdle(b: Builder, x0: number, x1: number, z: number, g0: number, g1: number, lod = 0): void {
  for (const [a, c] of [[x0, g0], [g1, x1]] as [number, number][]) {
    if (c - a < 0.16) continue;
    const n = Math.max(2, Math.round((c - a) / 0.2));
    if (lod < 2) for (let k = 0; k <= n; k++) { const px = a + ((c - a) * k) / n; sweep(b, [[px, -0.005, z], [px, 0.23 + 0.015 * rnd(k, Math.round(a * 10)), z]], circleSec(0.013, 5), () => hazelD, { up: [1, 0, 0], round: 0.3 }); }
    // Woven hazel: rows touching one another, each row passing in front of one stake and behind the next, the next row the other way round (HM-D18)
    const sp = (c - a) / n, bands = lod >= 2 ? [0.07, 0.15] : lod ? [0.045, 0.1, 0.155] : [0.034, 0.068, 0.102, 0.136, 0.17, 0.204];
    bands.forEach((y, j) => {
      const m = lod >= 2 ? Math.max(2, n) : Math.max(lod ? 8 : 12, n * (lod ? 3 : 5)), r = lod ? 0.024 : 0.0175, pts: V[] = Array.from({ length: m + 1 }, (_, i) => [a + ((c - a) * i) / m, y, z + 0.012 * Math.cos((Math.PI * ((c - a) * i) / m) / sp + j * Math.PI)] as V);
      sweep(b, pts, circleSec(r, lod ? 4 : 6), (t) => mixc(hazel, hazelD, 0.35 * rnd(j, Math.round(t * 20))), { up: [0, 1, 0], round: 0.3 });
    });
  }
}

/** A log bench along x: a split log seat on two stumps (about 0.4 long). */
function logBench(b: Builder, x: number, z: number, lod = 0): void {
  sweep(b, [[x - 0.2, 0.095, z], [x + 0.2, 0.095, z]], roundRect(0.075, 0.04, 0.018, 1), (_t, m) => mulc(oak, m % 4 === 3 ? 0.82 : 1.05), { up: [0, 1, 0], round: 0.4 });
  if (lod >= 2) return;
  for (const sx of [-0.14, 0.14]) sweep(b, [[x + sx, 0, z], [x + sx, 0.085, z]], circleSec(0.026, lod ? 5 : 7), () => oakD, { up: [1, 0, 0], round: 0.3 });
}

/** A woodpile: split logs stacked in a pyramid (`s` about the size of the pile, base at y). */
function woodpile(b: Builder, x: number, y: number, z: number, s: number): void {
  const r = s * 0.2, len = s * 1.2;
  for (let k = -1; k <= 1; k++) sweep(b, [[x - len / 2, y + r, z + k * 2.05 * r], [x + len / 2, y + r, z + k * 2.05 * r]], circleSec(r, 7), (t) => mulc(mixc(oak, oakD, rnd(k + 5, 1) * 0.5), t < 0.06 || t > 0.94 ? 1.35 : 1), { up: [0, 1, 0], round: 0.25 });
  for (const k of [-0.5, 0.5]) sweep(b, [[x - len / 2, y + r * 2.75, z + k * 2.05 * r], [x + len / 2, y + r * 2.75, z + k * 2.05 * r]], circleSec(r, 7), (t) => mulc(oak, t < 0.06 || t > 0.94 ? 1.3 : 1.05), { up: [0, 1, 0], round: 0.25 });
}

/** A conical haystack (a rick). */
function haystack(b: Builder, x: number, z: number, lod: number, s = 1): void {
  sweep(b, [[x, -0.005, z], [x, 0.07 * s, z], [x, 0.17 * s, z]], circleSec(0.12 * s, lod ? 6 : 9), (t) => mulc(mixc(strawD, straw, t), 0.92 + 0.12 * t), { up: [1, 0, 0], round: 0.6, full: true, scale: (t) => (t < 0.45 ? 1 - 0.05 * t : Math.max(0.05, 1.12 - 1.1 * t)) });
}
const haybarrel = (b: Builder, x: number, z: number, lod = 0): void => {
  if (rnd(Math.round(x * 50), Math.round(z * 50), 3) < 0.45) { haystack(b, x, z, lod); return; }
  bayProps.barrel(b, x, z, lod);
};

/** A bed of cabbages and leeks in soil rows. */
function vegBed(b: Builder, x: number, z: number, w: number, d: number, lod = 0): void {
  sweep(b, [[x - w / 2, 0.015, z], [x + w / 2, 0.015, z]], roundRect(d, 0.04, 0.015, 1), (_t, m) => mulc(col(0x8a6444), m % 4 ? 1 : 0.82), { up: [0, 1, 0], round: 0.2 });
  const rows = Math.max(2, Math.round(d / (lod >= 2 ? 0.3 : lod ? 0.2 : 0.12))), cols = Math.round(w / (lod >= 2 ? 0.3 : lod ? 0.2 : 0.13));
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const px = x - w / 2 + 0.07 + c * ((w - 0.14) / Math.max(1, cols - 1)), pz = z - d / 2 + 0.07 + r * ((d - 0.14) / Math.max(1, rows - 1));
    lump(b, [px, 0.065, pz], [0.07, 0.058, 0.07], leafG[(r + c) % 3]!, lod, r * 7 + c);
  }
}

/** Herb tufts and a few wild flowers in muted colours. */
function herbs(b: Builder, x: number, z: number, n: number, seed: number, spread = 0.35, far = false): void {
  const cols = [col(0xe0c35a), col(0xf0ead0), col(0xa592c2), col(0x8fb060), col(0xd8a05a)];
  for (let k = 0; k < n; k++) {
    const a = rnd(seed, k) * Math.PI * 2, r = Math.sqrt(rnd(seed, k, 1)) * spread;
    dome(b, [x + Math.cos(a) * r, 0, z + Math.sin(a) * r], [0, 1, 0], [1, 0, 0], 0.035, 0.035, 0.022 + 0.02 * rnd(seed, k, 2), (i) => mulc(cols[k % cols.length]!, i === 0 ? 1.08 : 0.88), far ? 1 : 2, far ? 4 : 6);
  }
}

/** A stone ring with water: the Bay's basin in grey fieldstone. */
function ring(b: Builder, w: Builder, r: number, h: number, c = stone): void {
  const n = 14, pts: V[] = [];
  for (let i = 0; i <= n + 1; i++) { const a = (i / n) * Math.PI * 2; pts.push([Math.cos(a) * r, h * 0.5, Math.sin(a) * r]); }
  sweep(b, pts, roundRect(0.075, h, 0.028, 1), (t, m) => mulc(c, (m % 4 === 3 ? 0.84 : 1) * (0.86 + 0.2 * rnd(Math.round(t * 28), 5))), { up: [0, 1, 0], round: 0.4 });
  blob(w, [0, h * 0.7, 0], [r - 0.012, 0.012, r - 0.012], () => [0.5, 0.46, 0.46], { rows: 2, cols: 12 });
}
const pond = (b: Builder, w: Builder): void => ring(b, w, 0.34, 0.06, stoneD);
/** A well: a dry-stone ring, two posts with a windlass and a small pitched roof of planks, a bucket. */
function well(b: Builder, w: Builder): void {
  ring(b, w, 0.2, 0.13);
  for (const sx of [-0.19, 0.19]) sweep(b, [[sx, 0.1, 0], [sx, 0.3, 0], [sx, 0.4, 0]], circleSec(0.017, 6), () => oak, { up: [1, 0, 0], round: 0.3 });
  sweep(b, [[-0.21, 0.31, 0], [0.21, 0.31, 0]], circleSec(0.016, 7), () => oakD, { up: [0, 1, 0], round: 0.3 }); // the windlass
  for (const sz of [-1, 1]) sweep(b, [[-0.25, 0.37, sz * 0.015], [0.0, 0.46, sz * 0.095], [0.25, 0.37, sz * 0.015]], roundRect(0.02, 0.012, 0.005, 0), () => oak, { up: [0, 0, 1], round: 0.2 }); // roof planks
  rod(b, [0.04, 0.3, 0], [0.04, 0.2, 0], 0.003, oakD);
  sweep(b, [[0.04, 0.17, 0], [0.04, 0.2, 0]], circleSec(0.026, 7), () => oak, { up: [1, 0, 0], round: 0.3 });
}

/** A hitching rail and trough for a parking bay (built in the bay frame by render/overlays.ts): two posts with a cross rail, and a hollow-log trough with water, on the verge side. */
function hitch(b: Builder, seed: number): void {
  const zs = -0.1, flip = rnd(seed, 2) < 0.5 ? 1 : -1;
  for (const sx of [-0.3, -0.04]) sweep(b, [[sx, -0.01, zs], [sx, 0.16, zs], [sx, 0.24, zs]], circleSec(0.021, 6), (t) => mulc(oak, 1 - 0.15 * t), { up: [1, 0, 0], round: 0.4, scale: (t) => 1 - 0.1 * t });
  sweep(b, [[-0.32, 0.2, zs], [-0.02, 0.2, zs]], circleSec(0.014, 6), () => oakD, { up: [0, 1, 0], round: 0.3 });
  const cx = 0.2 * flip;
  sweep(b, [[cx - 0.14, 0.04, zs], [cx + 0.14, 0.04, zs]], roundRect(0.08, 0.075, 0.025, 1), (_t, m) => mulc(oak, m % 4 === 3 ? 0.8 : 1), { up: [0, 1, 0], round: 0.4 });
  sweep(b, [[cx - 0.12, 0.078, zs], [cx + 0.12, 0.078, zs]], roundRect(0.05, 0.006, 0.002, 0), () => [0.5, 0.46, 0.46], { up: [0, 1, 0], round: 0.1 });
}

// ---------------------------------------------------------------------------------------------- street decor: wall frame (wall surface z = 0, +z out)

const ZS = 0.045;
const bench = (b: Builder, v: number, lod: number): void => {
  const seat = [oak, oakD][v % 2]!;
  alongX(b, -0.19, 0.19, 0.09, ZS, rr(0.075, 0.03, 0.013), seat);
  for (const sx of [-0.13, 0.13]) upright(b, sx, ZS, 0, 0.085, circleSec(lod ? 0.022 : 0.026, lod ? 5 : 7), oakD);
};
const woodstack = (b: Builder, _w: number, lod: number): void => {
  const r = 0.024, rows = lod ? 2 : 3;
  for (let j = 0; j < rows; j++) for (let k = 0; k < rows - j; k++) {
    const x = (k - (rows - j - 1) / 2) * r * 2.1, y = r + j * r * 1.8;
    sweep(b, [[x, y, 0.005], [x, y, 0.085]], circleSec(r, lod ? 5 : 7), (t) => mulc(mixc(oak, oakD, rnd(j, k) * 0.6), t > 0.9 ? 1.35 : 1), { up: [1, 0, 0], round: 0.2 });
  }
};
const trough = (b: Builder): void => {
  alongX(b, -0.2, 0.2, 0.05, ZS, rr(0.075, 0.1, 0.03), oak);
  alongX(b, -0.18, 0.18, 0.096, ZS, rr(0.05, 0.008, 0.003), col(0x6a7a82));
};
const pot = (b: Builder, v: number, lod: number): void => {
  upright(b, 0, ZS, 0, 0.1, circleSec(0.04, lod ? 6 : 9), jug, (t) => 0.7 + 0.8 * Math.sin(Math.PI * Math.min(1, t * 1.15)) * 0.35 + 0.1);
  if (v === 1) upright(b, 0, ZS, 0.095, 0.125, circleSec(0.018, 6), mulc(jug, 0.9));
  else lump(b, [0, 0.105, ZS], [0.042, 0.014, 0.042], col(0x2f2a26), lod);
};
const stool = (b: Builder, _v: number, lod: number): void => {
  alongX(b, -0.035, 0.035, 0.085, ZS, rr(0.07, 0.016, 0.007), oak);
  for (const [sx, sz] of [[-0.025, ZS - 0.02], [0.025, ZS - 0.02], [0, ZS + 0.03]] as const) upright(b, sx, sz, 0, 0.082, circleSec(0.008, lod ? 4 : 5), oakD);
};
/** A bee skep on a bench of planks. */
const skep = (b: Builder, _v: number, lod: number): void => {
  alongX(b, -0.05, 0.05, 0.07, ZS, rr(0.06, 0.01, 0.004), oakD);
  for (const sx of [-0.04, 0.04]) upright(b, sx, ZS, 0, 0.068, circleSec(0.01, 5), oakD);
  upright(b, 0, ZS, 0.078, 0.17, circleSec(0.052, lod ? 6 : 9), straw, (t) => 1 - 0.8 * t * t);
};
/** A cart wheel leaning on the wall. */
const wheel = (b: Builder, _v: number, lod: number): void => {
  const R = 0.085, z0 = 0.05, xf = b.xf;
  b.xf = (p) => xf([p[0], p[1], p[2] - 0.1 * p[1]]);
  try {
    const rim: V[] = Array.from({ length: lod ? 9 : 15 }, (_, i) => [Math.cos((i / (lod ? 8 : 14)) * Math.PI * 2) * R, R + Math.sin((i / (lod ? 8 : 14)) * Math.PI * 2) * R, z0] as V);
    sweep(b, rim, circleSec(0.012, 5), shade(oakD), { up: [0, 0, 1], round: 0.3 });
    if (!lod) for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI; rod(b, [Math.cos(a) * R, R + Math.sin(a) * R, z0], [-Math.cos(a) * R, R - Math.sin(a) * R, z0], 0.006, oak); }
    lump(b, [0, R, z0], [0.02, 0.02, 0.02], oakD, lod);
  } finally { b.xf = xf; }
};

/** Festival pennants (plain cloth triangles in muted dyes, madder, woad, weld, undyed linen and green) on a hemp cord that sags between two anchors (the Bay's span). */
const DYES = [col(0xa4463a), col(0x4f6f8f), col(0xcfae55), col(0xe6dcc0), col(0x6f8a52)];
function bunting(b: Builder, v: number, lod: number): void {
  const SPAN = bayDecor.stringSpan, SAG = 0.11, sag = (f: number): V => { const x = (f - 0.5) * SPAN; return [x, -SAG * (1 - (2 * x / SPAN) ** 2), 0]; };
  const cn = lod ? 5 : 9;
  sweep(b, Array.from({ length: cn }, (_, i) => sag(i / (cn - 1))), circleSec(0.004, lod ? 3 : 4), () => col(0x8a7a5a), { up: [0, 0, 1], round: 0.3 });
  const nf = lod ? 6 : 9;
  for (let i = 0; i < nf; i++) {
    const p = sag((i + 0.5) / nf), c = DYES[(i + v * 2) % DYES.length]!;
    sweep(b, [[p[0], p[1] - 0.004, 0], [p[0] + 0.004, p[1] - 0.075, 0]], roundRect(0.034, 0.005, 0.002, 0), (t) => mulc(c, 0.92 + 0.12 * t), { up: [0, 0, 1], round: 0.1, scale: (t) => Math.max(0.04, 1 - 0.96 * t) });
  }
}
/** A festival pole: a plain oak pole on a small stone foot, no knob. */
function pole(b: Builder, h: number): void {
  blob(b, [0, 0, 0], [0.05, 0.025, 0.05], () => stoneD, { rows: 2, cols: 8 });
  sweep(b, [[0, 0, 0], [0, h * 0.5, 0], [0, h + 0.02, 0]], circleSec(0.015, 7), (t) => mulc(oak, 1 - 0.2 * t), { up: [1, 0, 0], round: 0.3, scale: (t) => 1 - 0.2 * t });
}

export const decor: DecorKit = {
  variants: { bench: 2, planter: 2, trough: 1, pot: 2, chair: 1, mailbox: 1, bike: 1 },
  stringSpan: bayDecor.stringSpan,
  build(b: Builder, kind: DecorKind, variant: number, lod: number): void {
    if (kind === 'bench') bench(b, variant, lod);
    else if (kind === 'planter') woodstack(b, variant, lod);
    else if (kind === 'trough') trough(b);
    else if (kind === 'pot') pot(b, variant, lod);
    else if (kind === 'chair') stool(b, variant, lod);
    else if (kind === 'mailbox') skep(b, variant, lod);
    else wheel(b, variant, lod);
  },
  bunting,
  lights: () => [], // no strings of bulbs in the Middle Ages (the slots stay empty)
};

/** A bundle of drying herbs hung on a nail under a sill, in place of a flower box. */
function herbBundle(b: Builder, stage: number, variant: number, lod: number): void {
  const z = 0.035;
  rod(b, [-0.04, 0.0, z], [0.04, 0.0, z], 0.006, oakD);
  for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.03; sweep(b, [[x, -0.005, z], [x * 1.2, -0.06, z + 0.01]], circleSec(0.011, lod ? 4 : 5), () => mulc(leafG[(i + variant) % 3]!, 0.6 + 0.12 * stage), { up: [0, 0, 1], round: 0.5, scale: (t) => 1 + 0.9 * t }); }
}
export const events: EventKit = { ...bayEvents, boxes: 1, windowBox: herbBundle, pole };

export const props: PropKit = {
  ...bayProps,
  lamp: torch, fence: hurdle, barrel: haybarrel, crate: woodpile, vegBed, flowers: herbs, bench: logBench, pond, fountain: well, hitch, decor,
};
void iron;
