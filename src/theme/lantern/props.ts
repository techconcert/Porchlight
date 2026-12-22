// Lantern Valley props (R9-LV-01, #144; the Hearthmoor lesson applied): no street lamps, no fountains, no painted bays. Paper lanterns hang from wooden posts, fences are bamboo, ponds are stone-rimmed
// with a lily leaf or two, a stone garden lantern stands where the Bay has a fountain, bays are bamboo rests where a palanquin sets down. Same builder contract as the Bay's (src/theme/bay/props.ts); a person is 0.26 tall.
import { Builder, V, col, mulc, mixc, rnd, roundRect, circleSec, sweep, blob, dome } from '../geo';
import type { DecorKind, DecorKit, EventKit, PropKit } from '../types';
import { events as bayEvents } from '../bay/events';
import { decor as bayDecor, alongX, upright, rod, rr, shade } from '../bay/decor';
import { bayTheme } from '../bay';
import { tree, YARDS } from './trees';

const bayProps = bayTheme.props;
const wood = col(0x6b4a2e), woodD = col(0x4a3322), bamboo = col(0x9aa860), bambooD = col(0x7a8a48), cord = col(0xa88a58), stone = col(0xa6a79c), stoneD = col(0x7c7e76), clay = col(0x9a5a3a), clayD = col(0x7a4a30);
const red = col(0xc84a2e), paper = col(0xf2e6c8), leafG = [col(0x5a8a54), col(0x78a05e), col(0x4a7a4c)];
const lump = (b: Builder, c: V, r: V, base: [number, number, number], lod: number, k = 0): void => blob(b, c, r, (i) => mulc(base, 0.78 + 0.28 * (1 - i / (lod ? 2 : 3)) + 0.04 * rnd(k, 3)), { rows: lod ? 2 : 3, cols: lod ? 5 : 9 });

/** A paper lantern on a post (about 0.5 high): a dark wood post with an arm, a red paper lantern (the glow builder) with black caps. Every third is white paper. Returns the halo position. */
function lamp(b: Builder, g: Builder, x: number, z: number): V {
  const white = rnd(Math.round(x * 90), Math.round(z * 90), 7) < 0.33;
  sweep(b, [[x, -0.01, z], [x, 0.26, z], [x, 0.5, z]], circleSec(0.017, 7), (t) => mulc(woodD, 1 - 0.18 * t), { up: [1, 0, 0], round: 0.3, scale: (t) => 1 - 0.22 * t });
  blob(b, [x, 0.0, z], [0.04, 0.025, 0.04], () => stoneD, { rows: 2, cols: 8 });
  sweep(b, [[x, 0.5, z], [x + 0.045, 0.52, z]], circleSec(0.008, 5), () => woodD, { up: [0, 0, 1], round: 0.3 });
  const px = x + 0.06;
  sweep(b, [[px, 0.512, z], [px, 0.5, z]], circleSec(0.012, 7), () => woodD, { up: [1, 0, 0], round: 0.4 });
  blob(g, [px, 0.455, z], [0.034, 0.042, 0.034], (i) => (white ? mulc(paper, 1 - 0.1 * i / 3) : mulc(red, 1 - 0.1 * i / 3)), { rows: 3, cols: 9 });
  sweep(b, [[px, 0.41, z], [px, 0.4, z]], circleSec(0.016, 7), () => woodD, { up: [1, 0, 0], round: 0.4 });
  return [px, 0.455, z];
}

/** A bamboo fence along x from x0 to x1 at depth z with a gap [g0, g1]: upright canes, two horizontal rails (about 0.22 high). */
function fence(b: Builder, x0: number, x1: number, z: number, g0: number, g1: number, lod = 0): void {
  for (const [a, c] of [[x0, g0], [g1, x1]] as [number, number][]) {
    if (c - a < 0.16) continue;
    const n = Math.max(2, Math.round((c - a) / 0.07));
    if (lod < 2) for (let k = 0; k <= n; k++) { const px = a + ((c - a) * k) / n; sweep(b, [[px, -0.005, z], [px, 0.2 + 0.03 * rnd(k, Math.round(a * 10)), z]], circleSec(0.012, lod ? 4 : 5), () => mixc(bamboo, bambooD, rnd(k, 5)), { up: [1, 0, 0], round: 0.5 }); }
    for (const y of lod >= 2 ? [0.12] : [0.07, 0.15]) sweep(b, [[a, y, z + 0.014], [c, y, z + 0.014]], circleSec(lod ? 0.014 : 0.01, lod ? 4 : 5), () => bambooD, { up: [0, 1, 0], round: 0.4 });
  }
}

const jar = (b: Builder, x: number, z: number, lod = 0): void => {
  if (rnd(Math.round(x * 50), Math.round(z * 50), 3) < 0.3) { bundle(b, x, z, lod); return; }
  upright(b, x, z, 0, 0.17, circleSec(0.075, lod ? 6 : 10), clay, (t) => 0.62 + 0.55 * Math.sin(Math.PI * Math.min(1, t * 1.1)) * 0.6 + 0.12);
  upright(b, x, z, 0.16, 0.185, circleSec(0.05, lod ? 6 : 8), clayD, () => 0.9);
};
/** A bundle of bamboo or straw stood on end. */
function bundle(b: Builder, x: number, z: number, lod: number): void {
  sweep(b, [[x, -0.005, z], [x, 0.1, z], [x, 0.24, z]], circleSec(0.06, lod ? 6 : 9), (t) => mulc(mixc(col(0xd2b868), col(0xb89a50), t), 0.92 + 0.1 * t), { up: [1, 0, 0], round: 0.5, full: true, scale: (t) => 1 - 0.3 * t });
  sweep(b, [[x, 0.13, z], [x, 0.14, z]], circleSec(0.062, lod ? 6 : 9), () => cord, { up: [1, 0, 0], round: 0.4 });
}
/** A stack of baskets and bamboo poles. */
function crate(b: Builder, x: number, y: number, z: number, s: number): void {
  const r = s * 0.14;
  for (let k = -1; k <= 1; k++) sweep(b, [[x - s * 0.55, y + r, z + k * 2.1 * r], [x + s * 0.55, y + r, z + k * 2.1 * r]], circleSec(r, 6), (t) => mulc(mixc(bamboo, bambooD, rnd(k + 5, 1) * 0.6), t < 0.06 || t > 0.94 ? 1.2 : 1), { up: [0, 1, 0], round: 0.4 });
  sweep(b, [[x - s * 0.55, y + r * 2.9, z], [x + s * 0.55, y + r * 2.9, z + 0.0]], circleSec(r, 6), () => bamboo, { up: [0, 1, 0], round: 0.4 });
}

/** A bed of greens (bok choy and leeks) in soil rows. */
function vegBed(b: Builder, x: number, z: number, w: number, d: number, lod = 0): void {
  sweep(b, [[x - w / 2, 0.015, z], [x + w / 2, 0.015, z]], roundRect(d, 0.04, 0.015, 1), (_t, m) => mulc(col(0x8a6444), m % 4 ? 1 : 0.82), { up: [0, 1, 0], round: 0.2 });
  const rows = Math.max(2, Math.round(d / (lod >= 2 ? 0.3 : lod ? 0.2 : 0.12))), cols = Math.round(w / (lod >= 2 ? 0.3 : lod ? 0.2 : 0.13));
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const px = x - w / 2 + 0.07 + c * ((w - 0.14) / Math.max(1, cols - 1)), pz = z - d / 2 + 0.07 + r * ((d - 0.14) / Math.max(1, rows - 1));
    lump(b, [px, 0.07, pz], [0.064, 0.066, 0.064], leafG[(r + c) % 3]!, lod, r * 7 + c);
  }
}

/** Wild flowers in soft colours (plum, blossom pink, cream, yellow). */
function flowers(b: Builder, x: number, z: number, n: number, seed: number, spread = 0.35, far = false): void {
  const cols = [col(0xf4c3cf), col(0xf0ead0), col(0xe8d070), col(0xc9a0c4), col(0xe8a090)];
  for (let k = 0; k < n; k++) {
    const a = rnd(seed, k) * Math.PI * 2, r = Math.sqrt(rnd(seed, k, 1)) * spread;
    dome(b, [x + Math.cos(a) * r, 0, z + Math.sin(a) * r], [0, 1, 0], [1, 0, 0], 0.035, 0.035, 0.022 + 0.02 * rnd(seed, k, 2), (i) => mulc(cols[k % cols.length]!, i === 0 ? 1.08 : 0.88), far ? 1 : 2, far ? 4 : 6);
  }
}

/** A bench along x: a slatted seat on two stone blocks (about 0.4 long). */
function bench(b: Builder, x: number, z: number, lod = 0): void {
  sweep(b, [[x - 0.2, 0.095, z], [x + 0.2, 0.095, z]], roundRect(0.075, 0.03, 0.012, 1), (_t, m) => mulc(wood, m % 4 === 3 ? 0.82 : 1.05), { up: [0, 1, 0], round: 0.4 });
  if (lod >= 2) return;
  for (const sx of [-0.14, 0.14]) sweep(b, [[x + sx, 0, z], [x + sx, 0.085, z]], roundRect(0.07, 0.05, 0.02, 1), () => stone, { up: [1, 0, 0], round: 0.3 });
}

/** A stone ring with water and a lily pad or two: a garden pond. */
function ring(b: Builder, w: Builder, r: number, h: number, c = stone): void {
  const n = 14, pts: V[] = [];
  for (let i = 0; i <= n + 1; i++) { const a = (i / n) * Math.PI * 2; pts.push([Math.cos(a) * r, h * 0.5, Math.sin(a) * r]); }
  sweep(b, pts, roundRect(0.075, h, 0.028, 1), (t, m) => mulc(c, (m % 4 === 3 ? 0.84 : 1) * (0.86 + 0.2 * rnd(Math.round(t * 28), 5))), { up: [0, 1, 0], round: 0.4 });
  blob(w, [0, h * 0.7, 0], [r - 0.012, 0.012, r - 0.012], () => [0.4, 0.5, 0.5], { rows: 2, cols: 12 });
  blob(b, [r * 0.3, h * 0.78, r * 0.2], [r * 0.2, 0.006, r * 0.17], () => leafG[0]!, { rows: 2, cols: 8 });
  blob(b, [-r * 0.35, h * 0.78, -r * 0.25], [r * 0.15, 0.006, r * 0.13], () => leafG[1]!, { rows: 2, cols: 8 });
}
const pond = (b: Builder, w: Builder): void => ring(b, w, 0.34, 0.06, stoneD);
/** A stone garden lantern (tōrō): a square plinth, a post, a rounded firebox with a lit window and a soft cap with a bead; stacked rounded stones. */
function gardenLantern(b: Builder, w: Builder): void {
  ring(b, w, 0.22, 0.05, stoneD);
  const seg = [[0.09, 0.0, 0.05], [0.04, 0.05, 0.19], [0.085, 0.19, 0.25], [0.06, 0.25, 0.3]] as const;
  for (const [r, y0, y1] of seg) sweep(b, [[0, y0 + 0.04, 0], [0, y1 + 0.04, 0]], circleSec(r, 8), (t) => mulc(stone, 0.86 + 0.2 * t), { up: [1, 0, 0], round: 0.7, full: true });
  blob(w, [0, 0.3, 0], [0.04, 0.04, 0.04], () => col(0xffb868), { rows: 2, cols: 7 });
  sweep(b, [[0, 0.34, 0], [0, 0.4, 0]], circleSec(0.12, 8), (t) => mulc(stoneD, 1 + 0.2 * t), { up: [1, 0, 0], round: 0.7, full: true, scale: (t) => 1 - 0.85 * t });
  blob(b, [0, 0.415, 0], [0.018, 0.016, 0.018], () => stone, { rows: 2, cols: 6 });
}

/** A rest for a parking bay (built in the bay frame by render/overlays.ts): two bamboo posts joined by a cross pole at knee height where bearers set a palanquin down, a stone step on the verge side. */
function hitch(b: Builder, seed: number): void {
  const zs = -0.1, flip = rnd(seed, 2) < 0.5 ? 1 : -1;
  for (const sx of [-0.3, -0.04]) sweep(b, [[sx, -0.01, zs], [sx, 0.16, zs], [sx, 0.22, zs]], circleSec(0.017, 6), (t) => mulc(bamboo, 1 - 0.15 * t), { up: [1, 0, 0], round: 0.4, scale: (t) => 1 - 0.1 * t });
  sweep(b, [[-0.32, 0.17, zs], [-0.02, 0.17, zs]], circleSec(0.012, 6), () => bambooD, { up: [0, 1, 0], round: 0.3 });
  const cx = 0.2 * flip;
  sweep(b, [[cx - 0.1, 0.02, zs], [cx + 0.1, 0.02, zs]], roundRect(0.08, 0.05, 0.02, 1), (_t, m) => mulc(stone, m % 4 === 3 ? 0.8 : 1), { up: [0, 1, 0], round: 0.4 });
}

// ---------------------------------------------------------------------------------------------- street decor: wall frame (wall surface z = 0, +z out)
const ZS = 0.045;
const benchD = (b: Builder, _v: number, lod: number): void => {
  alongX(b, -0.19, 0.19, 0.09, ZS, rr(0.07, 0.028, 0.012), wood);
  for (const sx of [-0.13, 0.13]) upright(b, sx, ZS, 0, 0.085, circleSec(lod ? 0.022 : 0.026, lod ? 5 : 7), stoneD);
};
/** A wooden tub with a small pine (bonsai) under the window. */
const planter = (b: Builder, v: number, lod: number): void => {
  alongX(b, -0.09, 0.09, 0.04, ZS, rr(0.075, 0.075, 0.02), wood);
  lump(b, [0, 0.1, ZS], [0.05 + 0.01 * v, 0.04, 0.04], leafG[v % 3]!, lod);
  lump(b, [-0.03, 0.09, ZS], [0.03, 0.025, 0.03], leafG[(v + 1) % 3]!, lod);
};
const trough = (b: Builder): void => {
  alongX(b, -0.2, 0.2, 0.05, ZS, rr(0.075, 0.1, 0.03), stoneD);
  alongX(b, -0.18, 0.18, 0.096, ZS, rr(0.05, 0.008, 0.003), col(0x5a7a80));
};
const pot = (b: Builder, v: number, lod: number): void => {
  upright(b, 0, ZS, 0, 0.1, circleSec(0.04, lod ? 6 : 9), clay, (t) => 0.7 + 0.8 * Math.sin(Math.PI * Math.min(1, t * 1.15)) * 0.35 + 0.1);
  if (v === 1) lump(b, [0, 0.115, ZS], [0.04, 0.03, 0.04], leafG[1]!, lod);
  else lump(b, [0, 0.105, ZS], [0.042, 0.014, 0.042], col(0x2f2a26), lod);
};
const stool = (b: Builder, _v: number, lod: number): void => {
  alongX(b, -0.035, 0.035, 0.085, ZS, rr(0.07, 0.016, 0.007), wood);
  for (const [sx, sz] of [[-0.025, ZS - 0.02], [0.025, ZS - 0.02], [0, ZS + 0.03]] as const) upright(b, sx, sz, 0, 0.082, circleSec(0.008, lod ? 4 : 5), woodD);
};
/** A string of drying persimmons hung on a pole (a post-box stand-in). */
const persimmons = (b: Builder, _v: number, lod: number): void => {
  alongX(b, -0.07, 0.07, 0.17, ZS, circleSec(0.008, 5) as unknown as [number, number][], wood);
  for (let i = 0; i < 4; i++) { const x = -0.05 + i * 0.033; rod(b, [x, 0.17, ZS], [x, 0.13, ZS], 0.003, cord); lump(b, [x, 0.115, ZS], [0.015, 0.018, 0.015], col(0xe0782c), lod); }
};
/** A pair of water pails hanging on a shoulder pole leaned against the wall (stands in for the Bay's bicycle). */
const pails = (b: Builder, _v: number, lod: number): void => {
  rod(b, [-0.09, 0.2, ZS - 0.02], [0.09, 0.19, ZS - 0.02], 0.006, bambooD);
  for (const sx of [-0.07, 0.07]) { rod(b, [sx, 0.2, ZS - 0.02], [sx, 0.12, ZS - 0.02], 0.002, cord); upright(b, sx, ZS - 0.02, 0.05, 0.12, circleSec(0.03, lod ? 6 : 8), wood, (t) => 1 + 0.1 * t); }
};

/** Festival streamers (plain cloth strips in red, indigo, ochre, plum and white) on a hemp cord that sags between two anchors (the Bay's span). */
const DYES = [col(0xc84a2e), col(0x35557a), col(0xd6a24a), col(0xe6dcc0), col(0x7a2420)];
function bunting(b: Builder, v: number, lod: number): void {
  const SPAN = bayDecor.stringSpan, SAG = 0.11, sag = (f: number): V => { const x = (f - 0.5) * SPAN; return [x, -SAG * (1 - (2 * x / SPAN) ** 2), 0]; };
  const cn = lod ? 5 : 9;
  sweep(b, Array.from({ length: cn }, (_, i) => sag(i / (cn - 1))), circleSec(0.006, lod ? 3 : 4), () => cord, { up: [0, 0, 1], round: 0.3 });
  const nf = lod ? 6 : 9;
  for (let i = 0; i < nf; i++) {
    const p = sag((i + 0.5) / nf), c = DYES[(i + v * 2) % DYES.length]!;
    sweep(b, [[p[0], p[1] - 0.004, 0], [p[0] + 0.004, p[1] - 0.12, 0]], roundRect(0.046, 0.006, 0.002, 0), (t) => mulc(c, 0.92 + 0.12 * t), { up: [0, 0, 1], round: 0.1, scale: (t) => 1 - 0.3 * t });
  }
}
/** A string of paper lanterns: round red and cream lanterns hanging from a cord (the glow builder takes the lanterns). */
function lights(b: Builder, g: Builder, lod: number): V[] {
  const SPAN = bayDecor.stringSpan, SAG = 0.11, sag = (f: number): V => { const x = (f - 0.5) * SPAN; return [x, -SAG * (1 - (2 * x / SPAN) ** 2), 0]; };
  const cn = lod ? 5 : 9;
  sweep(b, Array.from({ length: cn }, (_, i) => sag(i / (cn - 1))), circleSec(0.006, lod ? 3 : 4), () => cord, { up: [0, 0, 1], round: 0.3 });
  const nb = lod ? 5 : 8, out: V[] = [];
  for (let i = 0; i < nb; i++) {
    const p = sag((i + 0.5) / nb), c: V = [p[0], p[1] - 0.045, 0];
    blob(g, c, [0.034, 0.04, 0.034], (r) => mulc(i % 3 === 1 ? col(0xf2e0b8) : red, r === 0 ? 1.1 : 0.95), { rows: lod ? 2 : 3, cols: lod ? 5 : 7 });
    out.push(c);
  }
  return out;
}
/** A festival pole: a plain bamboo pole on a stone foot. */
function pole(b: Builder, h: number): void {
  blob(b, [0, 0, 0], [0.05, 0.025, 0.05], () => stoneD, { rows: 2, cols: 8 });
  sweep(b, [[0, 0, 0], [0, h * 0.5, 0], [0, h + 0.02, 0]], circleSec(0.013, 7), (t) => mulc(bamboo, 1 - 0.2 * t), { up: [1, 0, 0], round: 0.3, scale: (t) => 1 - 0.2 * t });
}

export const decor: DecorKit = {
  variants: { bench: 1, planter: 2, trough: 1, pot: 2, chair: 1, mailbox: 1, bike: 1 },
  stringSpan: bayDecor.stringSpan,
  build(b: Builder, kind: DecorKind, variant: number, lod: number): void {
    if (kind === 'bench') benchD(b, variant, lod);
    else if (kind === 'planter') planter(b, variant, lod);
    else if (kind === 'trough') trough(b);
    else if (kind === 'pot') pot(b, variant, lod);
    else if (kind === 'chair') stool(b, variant, lod);
    else if (kind === 'mailbox') persimmons(b, variant, lod);
    else pails(b, variant, lod);
  },
  bunting,
  lights,
};

/** A bunch of drying herbs hung on a nail under a sill, in place of a flower box. */
function herbBundle(b: Builder, stage: number, variant: number, lod: number): void {
  const z = 0.035;
  rod(b, [-0.04, 0.0, z], [0.04, 0.0, z], 0.006, woodD);
  for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.03; sweep(b, [[x, -0.005, z], [x * 1.2, -0.06, z + 0.01]], circleSec(0.011, lod ? 4 : 5), () => mulc(leafG[(i + variant) % 3]!, 0.6 + 0.12 * stage), { up: [0, 0, 1], round: 0.5 }); }
}
export const events: EventKit = { ...bayEvents, boxes: 1, windowBox: herbBundle, pole };

export const props: PropKit = {
  ...bayProps,
  yard: YARDS, tree, lamp, fence, barrel: jar, crate, vegBed, flowers, bench, pond, fountain: gardenLantern, hitch, decor,
};
void shade;
