// Palm Oasis props (#154 phase 1): no street lamps, fences of palm fronds, camel rails and a water trough in place of parking bays, mud benches and clay jars as wall-side decor, a well (a round clay-and-stone curb with a
// windlass-free shaduf frame is phase 2), date palms as trees. Same builder contract as the Bay's (src/theme/bay/props.ts); local units about 1 per metre of the scale bible (a person is 0.26 tall).
import { Builder, V, col, mulc, rnd, roundRect, circleSec, sweep, blob } from '../geo';
import type { DecorKind, DecorKit, EventKit, PropKit } from '../types';
import { events as bayEvents } from '../bay/events';
import { decor as bayDecor, alongX, upright, rod, rr } from '../bay/decor';
import { bayTheme } from '../bay';
import { coatsRGB } from './palette';
import { tree, YARDS } from './trees';
import { YARD } from '../yard';

const bayProps = bayTheme.props;
const mud = col(0xc89a6a), mudD = col(0xa87c52), palm = col(0xb98a4e), palmD = col(0x8a5a3c), frondG = col(0x6f7b4a), clay = col(0xc0714a), clayD = col(0x9a553a), straw = col(0xd8c08c), stoneC = col(0xcdb48a);
const jarCol = [clay, clayD, col(0xd6a548)];

/** An oil lamp on a post (about 0.45 high): a leaning palm post with a mud cap, a small clay oil lamp in a niche of the cap and its flame in the glow builder. Returns the halo position. */
function lampPost(b: Builder, g: Builder, x: number, z: number): V {
  sweep(b, [[x, -0.01, z], [x, 0.22, z], [x, 0.38, z]], circleSec(0.022, 7), (t) => mulc(palmD, 1 - 0.2 * t), { up: [1, 0, 0], round: 0.3, scale: (t) => 1 - 0.25 * t });
  blob(b, [x, 0.0, z], [0.045, 0.025, 0.045], () => mudD, { rows: 2, cols: 8 });
  sweep(b, [[x, 0.375, z], [x, 0.4, z]], circleSec(0.044, 8), () => mud, { up: [1, 0, 0], round: 0.5, scale: (t) => 1 - 0.2 * t }); // the mud shelf
  blob(b, [x, 0.41, z], [0.03, 0.013, 0.03], () => clayD, { rows: 2, cols: 8 }); // the clay lamp
  blob(g, [x, 0.435, z], [0.014, 0.02, 0.014], () => col(0xffb04a), { rows: 2, cols: 6 });
  blob(g, [x, 0.462, z], [0.007, 0.016, 0.007], () => col(0xffd27a), { rows: 2, cols: 5 });
  return [x, 0.45, z];
}

/** A palm-frond fence along x from x0 to x1 at depth z with a gap [g0, g1]: leaning bundles of dried fronds tied with two palm-fibre cords (about 0.2 high). */
function frondFence(b: Builder, x0: number, x1: number, z: number, g0: number, g1: number, lod = 0): void {
  for (const [a, c] of [[x0, g0], [g1, x1]] as [number, number][]) {
    if (c - a < 0.14) continue;
    const n = Math.max(2, Math.round((c - a) / 0.1)), step = lod ? 2 : 1;
    for (let k = 0; k <= n; k += step) {
      const px = a + ((c - a) * k) / n, j = rnd(k, Math.round(a * 10), 4), lean = (j - 0.5) * 0.04;
      sweep(b, [[px, -0.005, z], [px + lean * 0.5, 0.11, z + lean], [px + lean, 0.2 + 0.03 * j, z + lean * 1.6]], roundRect(0.035, 0.012, 0.005, 1), (t) => mulc(mulc(frondG, 0.8 + 0.4 * j), 1.1 - 0.25 * t), { up: [0, 0, 1], round: 0.3, scale: (t) => 1 - 0.55 * t });
    }
    if (lod < 2) for (const y of [0.06, 0.15]) sweep(b, [[a, y, z + 0.012], [c, y, z + 0.012]], circleSec(0.007, 4), () => palmD, { up: [0, 1, 0], round: 0.3 });
  }
}

/** A mud bench along x: a long rounded mud seat on two stub walls (about 0.4 long). */
function mudBench(b: Builder, x: number, z: number, lod = 0): void {
  sweep(b, [[x - 0.2, 0.08, z], [x + 0.2, 0.08, z]], roundRect(0.09, 0.05, 0.022, 1), (_t, m) => mulc(mud, m % 4 === 3 ? 0.82 : 1.05), { up: [0, 1, 0], round: 0.4 });
  if (lod >= 2) return;
  for (const sx of [-0.14, 0.14]) sweep(b, [[x + sx, 0, z], [x + sx, 0.06, z]], roundRect(0.07, 0.07, 0.025, 1), () => mudD, { up: [1, 0, 0], round: 0.4 });
}
/** A clay jar (the Bay's barrel's place): a big round-bellied water jar with a lip. */
function jar(b: Builder, x: number, z: number, lod = 0): void {
  const c = jarCol[Math.floor(rnd(Math.round(x * 50), Math.round(z * 50), 3) * 3)]!;
  sweep(b, [[x, -0.005, z], [x, 0.07, z], [x, 0.15, z], [x, 0.185, z]], circleSec(0.075, lod ? 6 : 10), (t) => mulc(c, 0.85 + 0.2 * t), { up: [1, 0, 0], round: 0.5, full: true, scale: (t) => (t < 0.45 ? 0.62 + 1.2 * t : 1.16 - 1.35 * (t - 0.45) * 0.8) });
}
/** Palm logs: round palm trunk sections stacked in a pyramid (`s` about the size of the pile, base at y). */
function palmLogs(b: Builder, x: number, y: number, z: number, s: number): void {
  const r = s * 0.2, len = s * 1.2;
  for (let k = -1; k <= 1; k++) sweep(b, [[x - len / 2, y + r, z + k * 2.05 * r], [x + len / 2, y + r, z + k * 2.05 * r]], circleSec(r, 7), (t) => mulc(palm, t < 0.06 || t > 0.94 ? 1.3 : 0.95), { up: [0, 1, 0], round: 0.25 });
  for (const k of [-0.5, 0.5]) sweep(b, [[x - len / 2, y + r * 2.75, z + k * 2.05 * r], [x + len / 2, y + r * 2.75, z + k * 2.05 * r]], circleSec(r, 7), (t) => mulc(palmD, t < 0.06 || t > 0.94 ? 1.3 : 1), { up: [0, 1, 0], round: 0.25 });
}
/** A garden bed: a sunken mud-edged plot with rows of onions, fava and herbs under it. */
function bed(b: Builder, x: number, z: number, w: number, d: number, lod = 0): void {
  sweep(b, [[x - w / 2, 0.015, z], [x + w / 2, 0.015, z]], roundRect(d, 0.04, 0.015, 1), (_t, m) => mulc(col(0x8a6a44), m % 4 ? 1 : 0.8), { up: [0, 1, 0], round: 0.2 });
  const rows = Math.max(2, Math.round(d / (lod >= 2 ? 0.3 : lod ? 0.2 : 0.12))), cols = Math.round(w / (lod >= 2 ? 0.3 : lod ? 0.2 : 0.13)), greens = [col(0x7a9a52), col(0x5f8a47), col(0x9aaa5a)];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const px = x - w / 2 + 0.07 + c * ((w - 0.14) / Math.max(1, cols - 1)), pz = z - d / 2 + 0.07 + r * ((d - 0.14) / Math.max(1, rows - 1));
    blob(b, [px, 0.06, pz], [0.066, 0.055, 0.066], (i) => mulc(greens[(r + c) % 3]!, 0.8 + 0.28 * (1 - i / 3)), { rows: lod ? 2 : 3, cols: lod ? 5 : 8 });
  }
}
/** Dry tufts and the odd wild flower in desert colours (retama, yellow bloom, pale grass). */
function tufts(b: Builder, x: number, z: number, n: number, seed: number, spread = 0.35, far = false): void {
  const cols = [col(0xc8b878), col(0xd8c47a), col(0x9aa064), col(0xe0b84a), col(0xb8a068)];
  for (let k = 0; k < n; k++) {
    const a = rnd(seed, k) * Math.PI * 2, r = Math.sqrt(rnd(seed, k, 1)) * spread;
    blob(b, [x + Math.cos(a) * r, 0.015, z + Math.sin(a) * r], [0.035, 0.03 + 0.02 * rnd(seed, k, 2), 0.035], (i) => mulc(cols[k % cols.length]!, i === 0 ? 1.08 : 0.88), { rows: far ? 1 : 2, cols: far ? 4 : 6 });
  }
}
/** A round plastered basin (a cistern top): a low mud rim with a dark water disc. */
function basin(b: Builder, w: Builder, r: number, h: number, c = stoneC): void {
  const n = 14, pts: V[] = [];
  for (let i = 0; i <= n + 1; i++) { const a = (i / n) * Math.PI * 2; pts.push([Math.cos(a) * r, h * 0.5, Math.sin(a) * r]); }
  sweep(b, pts, roundRect(0.08, h, 0.03, 1), (t, m) => mulc(c, (m % 4 === 3 ? 0.84 : 1) * (0.9 + 0.12 * rnd(Math.round(t * 28), 5))), { up: [0, 1, 0], round: 0.4 });
  blob(w, [0, h * 0.7, 0], [r - 0.012, 0.012, r - 0.012], () => [0.28, 0.36, 0.34], { rows: 2, cols: 12 });
}
/** A garden pool in the plot (the yard's hedge slot: no hedges in the desert): a rounded mud rim, green water, a few reeds. */
function gardenPool(b: Builder, v: number, lod: number): void {
  const n = lod ? 8 : 16, rx = 0.3, rz = 0.2;
  sweep(b, Array.from({ length: n + 2 }, (_, i) => { const a = (i / n) * Math.PI * 2; return [Math.cos(a) * rx, 0.025, Math.sin(a) * rz] as V; }), roundRect(0.07, 0.06, 0.028, 1), () => mud, { up: [0, 1, 0], round: 0.5 });
  blob(b, [0, 0.028, 0], [rx - 0.02, 0.012, rz - 0.02], (i) => col(i ? 0x3f7f78 : 0x67a89c), { rows: 2, cols: n });
  if (lod) return;
  for (let k = 0; k < 7; k++) { const x = (v ? 1 : -1) * (0.2 + 0.04 * rnd(v, k)), z = -0.1 + 0.035 * k; rod(b, [x, 0.02, z], [x + 0.02 * rnd(k, 2), 0.13 + 0.05 * rnd(k, 3), z], 0.006, col(0x6a9444)); }
}
const pond = (b: Builder, w: Builder): void => basin(b, w, 0.34, 0.06, mud);
/** A sluice gate across a channel: unit width along x, flow along z; two mud pillars, a palm-wood beam, a lowered board and a lifting pole. */
function gate(b: Builder): void {
  for (const sx of [-0.5, 0.5]) sweep(b, [[sx, -0.14, 0], [sx, 0.14, 0], [sx, 0.3, 0]], roundRect(0.09, 0.09, 0.03, 1), (_t, m) => mulc(mud, m % 4 === 3 ? 0.85 : 1), { up: [1, 0, 0], round: 0.4 });
  sweep(b, [[-0.56, 0.3, 0], [0.56, 0.3, 0]], circleSec(0.03, 7), () => palmD, { up: [0, 1, 0], round: 0.4 });
  sweep(b, [[-0.42, 0.04, 0], [0.42, 0.04, 0]], roundRect(0.03, 0.2, 0.008, 1), (_t, m) => mulc(palm, m % 4 === 3 ? 0.85 : 1), { up: [0, 1, 0], round: 0.2 });
  sweep(b, [[0, 0.1, 0], [0, 0.4, 0]], circleSec(0.018, 6), () => palm, { up: [0, 0, 1], round: 0.3 });
}
/** A foggara shaft: a low ring of spoil with a dark hole (a few chunks of earth round the lip). */
function shaft(b: Builder): void {
  const n = 12, pts: V[] = [];
  for (let i = 0; i <= n + 1; i++) { const a = (i / n) * Math.PI * 2; pts.push([Math.cos(a) * 0.17, 0.04, Math.sin(a) * 0.17]); }
  sweep(b, pts, roundRect(0.11, 0.07, 0.035, 1), (t, m) => mulc(mudD, (m % 4 === 3 ? 0.85 : 1) * (0.92 + 0.14 * rnd(Math.round(t * 20), 9))), { up: [0, 1, 0], round: 0.6 });
  blob(b, [0, 0.062, 0], [0.085, 0.01, 0.085], () => col(0x1c1410), { rows: 2, cols: 10 });
}
/** A well: a round mud-and-stone curb with a palm-wood tripod and a rope, a leather bucket (the shaduf is phase 2). */
function well(b: Builder, w: Builder): void {
  basin(b, w, 0.2, 0.12);
  for (const sx of [-1, 1]) sweep(b, [[sx * 0.17, 0.1, 0], [sx * 0.06, 0.34, 0], [0, 0.42, 0]], circleSec(0.017, 6), () => palmD, { up: [0, 0, 1], round: 0.3 });
  sweep(b, [[-0.04, 0.4, 0], [0.04, 0.4, 0]], circleSec(0.014, 6), () => palm, { up: [0, 1, 0], round: 0.3 });
  // a shaduf beside the curb: two mud pillars, a long counterweighted pole with a hanging bucket on a rope
  for (const sz of [-0.03, 0.03]) sweep(b, [[0.3, 0, sz], [0.3, 0.2, sz], [0.3, 0.3, sz]], roundRect(0.03, 0.03, 0.012, 1), () => mud, { up: [1, 0, 0], round: 0.4 });
  sweep(b, [[0.5, 0.2, 0], [0.3, 0.31, 0], [0.04, 0.4, 0], [-0.1, 0.44, 0]], circleSec(0.011, 6), () => palmD, { up: [0, 0, 1], round: 0.3, scale: (t) => 1.3 - 0.6 * t });
  blob(b, [0.5, 0.18, 0], [0.04, 0.035, 0.04], () => stoneC, { rows: 2, cols: 7 });
  rod(b, [-0.1, 0.44, 0], [-0.1, 0.3, 0], 0.003, col(0x8a7a5a));
  blob(b, [-0.1, 0.285, 0], [0.022, 0.02, 0.022], () => col(0x6a4a2c), { rows: 2, cols: 6 });
  rod(b, [0, 0.4, 0], [0, 0.22, 0], 0.003, col(0x8a7a5a));
  blob(b, [0, 0.2, 0], [0.026, 0.024, 0.026], () => col(0x6a4a2c), { rows: 2, cols: 7 });
}

/** A camel rail and trough in place of a parking bay (bay frame: x along the bay, z towards the road, y up; the verge side is -z): two palm posts with a cross pole, and a clay-lined trough. */
function hitch(b: Builder, seed: number): void {
  const zs = -0.1, flip = rnd(seed, 2) < 0.5 ? 1 : -1;
  for (const sx of [-0.3, -0.04]) sweep(b, [[sx, -0.01, zs], [sx, 0.18, zs], [sx, 0.26, zs]], circleSec(0.023, 6), (t) => mulc(palm, 1 - 0.15 * t), { up: [1, 0, 0], round: 0.4, scale: (t) => 1 - 0.1 * t });
  sweep(b, [[-0.32, 0.22, zs], [-0.02, 0.22, zs]], circleSec(0.015, 6), () => palmD, { up: [0, 1, 0], round: 0.3 });
  const cx = 0.2 * flip;
  sweep(b, [[cx - 0.14, 0.04, zs], [cx + 0.14, 0.04, zs]], roundRect(0.09, 0.075, 0.03, 1), (_t, m) => mulc(mud, m % 4 === 3 ? 0.8 : 1), { up: [0, 1, 0], round: 0.4 });
  sweep(b, [[cx - 0.12, 0.078, zs], [cx + 0.12, 0.078, zs]], roundRect(0.055, 0.006, 0.002, 0), () => [0.28, 0.36, 0.34], { up: [0, 1, 0], round: 0.1 });
}

// ---------------------------------------------------------------------------------------------- street decor: wall frame (wall surface z = 0, +z out)
const ZS = 0.045;
const bench = (b: Builder, v: number, lod: number): void => {
  alongX(b, -0.19, 0.19, 0.09, ZS, rr(0.08, 0.04, 0.018), v % 2 ? mud : mulc(mud, 1.08));
  for (const sx of [-0.13, 0.13]) upright(b, sx, ZS, 0, 0.085, roundRect(0.06, 0.06, 0.02, 1), mudD);
  void lod;
};
const palmStack = (b: Builder, _w: number, lod: number): void => {
  const r = 0.024, rows = lod ? 2 : 3;
  for (let j = 0; j < rows; j++) for (let k = 0; k < rows - j; k++) {
    const x = (k - (rows - j - 1) / 2) * r * 2.1, y = r + j * r * 1.8;
    sweep(b, [[x, y, 0.005], [x, y, 0.085]], circleSec(r, lod ? 5 : 7), (t) => mulc(rnd(j, k) < 0.5 ? palm : palmD, t > 0.9 ? 1.3 : 1), { up: [1, 0, 0], round: 0.2 });
  }
};
const trough = (b: Builder): void => {
  alongX(b, -0.2, 0.2, 0.05, ZS, rr(0.08, 0.1, 0.03), mud);
  alongX(b, -0.18, 0.18, 0.096, ZS, rr(0.055, 0.008, 0.003), col(0x4a6a6a));
};
const potJar = (b: Builder, v: number, lod: number): void => {
  upright(b, 0, ZS, 0, 0.11, circleSec(0.04, lod ? 6 : 9), jarCol[v % 3]!, (t) => 0.7 + 0.8 * Math.sin(Math.PI * Math.min(1, t * 1.15)) * 0.35 + 0.1);
  upright(b, 0, ZS, 0.1, 0.12, circleSec(0.02, 6), mulc(jarCol[v % 3]!, 0.9));
};
const stool = (b: Builder, _v: number, lod: number): void => {
  alongX(b, -0.035, 0.035, 0.08, ZS, rr(0.07, 0.016, 0.007), palm);
  for (const [sx, sz] of [[-0.025, ZS - 0.02], [0.025, ZS - 0.02], [0, ZS + 0.03]] as const) upright(b, sx, sz, 0, 0.078, circleSec(0.008, lod ? 4 : 5), palmD);
};
/** A date basket woven of palm (in the mailbox's place). */
const basket = (b: Builder, _v: number, lod: number): void => {
  upright(b, 0, ZS, 0, 0.07, circleSec(0.044, lod ? 6 : 9), palm, (t) => 0.8 + 0.3 * t);
  blob(b, [0, 0.075, ZS], [0.04, 0.02, 0.04], () => col(0x5a3422), { rows: 2, cols: lod ? 5 : 7 });
};
/** A rolled sleeping mat leaning on the wall (in the bicycle's place). */
const matRoll = (b: Builder, _v: number, lod: number): void => {
  upright(b, 0, ZS - 0.01, 0, 0.17, circleSec(0.03, lod ? 5 : 8), straw);
  upright(b, 0, ZS - 0.01, 0.05, 0.062, circleSec(0.033, 6), mulc(palmD, 0.9));
};
/** Festival pennants in the oasis dyes (indigo, madder, saffron, undyed) on a palm-fibre cord. */
const DYES = [col(0x2f4a6a), col(0xb7573a), col(0xd6a548), col(0xf2ebdd), col(0x5f7a4a)];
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
function pole(b: Builder, h: number): void {
  blob(b, [0, 0, 0], [0.05, 0.025, 0.05], () => mudD, { rows: 2, cols: 8 });
  sweep(b, [[0, 0, 0], [0, h * 0.5, 0], [0, h + 0.02, 0]], circleSec(0.015, 7), (t) => mulc(palm, 1 - 0.2 * t), { up: [1, 0, 0], round: 0.3, scale: (t) => 1 - 0.2 * t });
}
export const decor: DecorKit = {
  variants: { bench: 2, planter: 2, trough: 1, pot: 3, chair: 1, mailbox: 1, bike: 1 },
  stringSpan: bayDecor.stringSpan,
  build(b: Builder, kind: DecorKind, variant: number, lod: number): void {
    if (kind === 'bench') bench(b, variant, lod);
    else if (kind === 'planter') palmStack(b, variant, lod);
    else if (kind === 'trough') trough(b);
    else if (kind === 'pot') potJar(b, variant, lod);
    else if (kind === 'chair') stool(b, variant, lod);
    else if (kind === 'mailbox') basket(b, variant, lod);
    else matRoll(b, variant, lod);
  },
  bunting,
  lights: () => [], // no strings of bulbs (the slots stay empty)
};

/** Stalls: a flat shade cloth of palm fronds and striped cloth on palm poles over a mud counter (the Bay's stall builder is a gabled canopy). */
const CLOTH = [col(0xb7573a), col(0x2f4a6a), col(0xd6a548), col(0xe6dcc4)];
function stall(b: Builder, v: number, lod: number): void {
  const c = CLOTH[v % CLOTH.length]!;
  alongX(b, -0.2, 0.2, 0.06, 0.05, rr(0.11, 0.1, 0.03), mud);
  alongX(b, -0.17, 0.17, 0.075, 0.108, rr(0.012, 0.07, 0.005), mulc(c, 0.95));
  for (const x of [-0.215, 0.215]) { upright(b, x, -0.09, 0, 0.42, circleSec(0.011, lod ? 4 : 6), palmD); upright(b, x, 0.115, 0, 0.34, circleSec(0.011, lod ? 4 : 6), palmD); }
  sweep(b, [[-0.26, 0.425, -0.1], [0.26, 0.425, -0.1]], roundRect(0.23, 0.014, 0.006, 1), () => mulc(c, 1.0), { up: [0, 1, 0], round: 0.3 });
  if (lod < 1) for (let i = 0; i < 6; i++) { const x = -0.2 + i * 0.08; sweep(b, [[x, 0.43, -0.095], [x + 0.01, 0.34, 0.12]], roundRect(0.05, 0.008, 0.003, 1), () => (i % 2 ? c : mulc(c, 0.8)), { up: [0, 0, 1], round: 0.2 }); }
  for (let i = 0; i < 4; i++) blob(b, [-0.12 + i * 0.08, 0.138, 0.07], [0.026, 0.018, 0.026], () => [straw, clay, col(0x5a3422), col(0xd6a548)][(i + v) % 4]!, { rows: 2, cols: 6 });
}
/** No windows to hang boxes under: a string of dried red chillies and onions under the sill instead. */
function strings(b: Builder, stage: number, variant: number, lod: number): void {
  const z = 0.035;
  rod(b, [-0.04, 0.0, z], [0.04, 0.0, z], 0.005, palmD);
  for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.03; sweep(b, [[x, -0.005, z], [x * 1.1, -0.065, z + 0.008]], circleSec(0.009, lod ? 4 : 5), () => mulc([col(0xc8402a), col(0xe0a030), col(0xd8c08c)][(i + variant) % 3]!, 0.7 + 0.1 * stage), { up: [0, 0, 1], round: 0.5, scale: (t) => 1 + 0.9 * t }); }
}
export const events: EventKit = { ...bayEvents, stalls: 4, stall, boxes: 1, windowBox: strings, pole };

/** A reed raft: three fat bundles bound with rope, their prows curled up, a jar, a basket and a punting pole aboard. */
function reedRaft(b: Builder): void {
  const reed = col(0xd2b060), bind = col(0x7a5a34);
  for (const [z, k] of [[-0.052, 0.9], [0, 1], [0.052, 0.9]] as const) sweep(b, [[-0.25 * k, 0.04, z], [-0.17, 0.008, z], [0.14, 0.008, z], [0.24 * k, 0.04, z], [0.28 * k, 0.1, z * 0.3]], circleSec(0.032, 8), (t) => mulc(reed, 0.85 + 0.25 * t), { up: [0, 1, 0], round: 0.8, scale: (t) => 0.55 + 0.45 * Math.sin(Math.PI * (0.12 + 0.76 * t)) });
  for (const x of [-0.15, 0.02, 0.17]) sweep(b, [[x - 0.01, 0.014, 0], [x + 0.01, 0.014, 0]], roundRect(0.17, 0.068, 0.03, 2), () => bind, { up: [0, 1, 0], round: 0.3 });
  blob(b, [-0.09, 0.075, 0.012], [0.034, 0.045, 0.034], () => col(0xb8653a), { rows: 5, cols: 9 });
  blob(b, [0.075, 0.062, -0.012], [0.04, 0.028, 0.04], () => col(0xcfa964), { rows: 4, cols: 9 });
  sweep(b, [[-0.22, 0.07, -0.05], [0.2, 0.07, 0.03]], circleSec(0.006, 5), () => bind, { up: [0, 1, 0] });
}
/** A little felucca lying at its mooring: a slim painted hull and a lateen sail on a long slanting yard. */
function felucca(b: Builder): void {
  const hull = col(0x2f6a8a), trim = col(0xefe4c8), wood = col(0x8a6238), sailC = col(0xf4ecd8);
  const shape = (t: number) => 0.14 + 0.86 * Math.pow(Math.sin(Math.PI * (0.04 + 0.9 * t)), 0.7);
  const run = (y: number, w: number, h: number, c: ReturnType<typeof col>) => sweep(b, [[-0.27, y + 0.025, 0], [-0.16, y, 0], [0, y, 0], [0.16, y, 0], [0.29, y + 0.045, 0]], roundRect(w, h, h * 0.45, 2), () => c, { up: [0, 1, 0], scale: shape, round: 0.3 });
  run(0.005, 0.14, 0.05, hull); run(0.04, 0.165, 0.028, trim); run(0.05, 0.12, 0.022, wood);
  sweep(b, [[0.04, 0.05, 0], [0.06, 0.44, 0]], circleSec(0.011, 6), () => wood, { up: [1, 0, 0] });
  sweep(b, [[0.24, 0.17, 0.012], [-0.2, 0.62, 0.012]], circleSec(0.007, 5), () => wood, { up: [0, 1, 0] });
  // the sail: a triangle that bellies, seen from both sides
  const N = 5, row = (t: number): V[] => Array.from({ length: N + 1 }, (_, i): V => { const u = i / N, x = 0.22 - 0.4 * u, y = 0.185 + 0.41 * u; return [x + (-0.17 - x) * t, y + (0.15 - y) * t, 0.012 + 0.05 * Math.sin(Math.PI * Math.min(1, t)) * Math.sin(Math.PI * u)]; });
  const rows = [0, 0.33, 0.66, 1].map(row);
  b.add(rows, (i) => mulc(sailC, 1 - 0.05 * i), { inside: [0, 0.3, -1] });
  b.add(rows.map((r) => r.map(([x, y, z]): V => [x, y, z - 0.004])), (i) => mulc(sailC, 0.92 - 0.04 * i), { inside: [0, 0.3, 1] });
}

export const props: PropKit = {
  ...bayProps,
  coats: coatsRGB, waterTrees: 3, banks: true,
  shaft, gate, moored: [reedRaft, felucca], tree, leanTrees: true, yard: { ...YARDS, own: { [YARD.hedge]: gardenPool } }, lamp: lampPost, fence: frondFence, barrel: jar, crate: palmLogs, vegBed: bed, flowers: tufts, bench: mudBench, pond, fountain: well, hitch, decor,
};
