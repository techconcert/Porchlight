// Red Dust props (R12 #133 #135 first pass): nothing of the Bay's gardens survives. Pad lights in place of street lamps, a low berm rail in place of fences, drums and cargo boxes, regolith rock patches in place of garden beds and
// flowers, a seat module, a sealed water tank for the pond and fountain, a vent stack and a valve in place of foggara shaft and gate, a marked rover bay (berm-edged, a charging post) in place of the parking bay, and the
// greenhouse pods and solar arrays that stand in for trees. Same builder contract as the Bay's (src/theme/bay/props.ts); a person is 0.26 tall.
import { Builder, V, col, mulc, mixc, rnd, roundRect, circleSec, sweep, blob, beam } from '../geo';
import type { DecorKind, DecorKit, EventKit, PropKit, TreeKind } from '../types';
import { events as bayEvents } from '../bay/events';
import { decor as bayDecor, alongX, upright, rod, rr } from '../bay/decor';
import { bayTheme } from '../bay';
import { coatsRGB } from './palette';
import { YARDS } from './yard';

const bayProps = bayTheme.props;
const leafG = col(0x5f9a5a), growL = col(0xd070c0), reg = col(0x9c6b4e), regD = col(0x7e5238), printedD = col(0xa08c72), alu = col(0xc9ced3), aluD = col(0x9aa0a8), white = col(0xedebe6), orange = col(0xc0583a), panel = col(0x2b3a55), glow = col(0xd8e8e0), rockC = col(0x7a5a46), dark = col(0x1c2630), lampC = col(0xffc27a);

/** A pad light on a short mast (about 0.4 high): a white cylinder base, an aluminium stem, a flat round lamp head; the glow is warm. Returns the halo position. */
function padLight(b: Builder, g: Builder, x: number, z: number): V {
  blob(b, [x, 0.0, z], [0.05, 0.025, 0.05], () => printedD, { rows: 1, cols: 6 });
  sweep(b, [[x, 0, z], [x, 0.34, z]], circleSec(0.014, 5), () => alu, { up: [1, 0, 0], round: 0.4 });
  blob(b, [x, 0.36, z], [0.05, 0.016, 0.05], () => white, { rows: 2, cols: 6 });
  blob(g, [x, 0.348, z], [0.034, 0.008, 0.034], () => lampC, { rows: 1, cols: 6 });
  return [x, 0.34, z];
}
/** A low marker rail along x from x0 to x1 at depth z with a gap: steel bollards on a round foot, a thin aluminium tube between them, and a safety-orange beacon cap on each post (about 0.12 high). */
function bermRail(b: Builder, x0: number, x1: number, z: number, g0: number, g1: number, lod = 0): void {
  for (const [a, c] of [[x0, g0], [g1, x1]] as [number, number][]) {
    if (c - a < 0.1) continue;
    const n = Math.max(1, Math.round((c - a) / 0.4)), xs = Array.from({ length: n + 1 }, (_, i) => a + 0.03 + ((c - a - 0.06) * i) / n);
    if (lod < 1) sweep(b, [[xs[0]!, 0.085, z], [xs[n]!, 0.085, z]], circleSec(0.005, 3), () => aluD, { up: [0, 1, 0], round: 0.3 });
    for (const px of xs) {
      sweep(b, [[px, 0, z], [px, 0.11, z]], circleSec(0.012, lod ? 3 : 5), (t) => mulc(alu, 0.9 + 0.12 * t), { up: [1, 0, 0], round: 0.4, full: true });
      if (lod < 1) blob(b, [px, 0.118, z], [0.014, 0.012, 0.014], () => orange, { rows: 2, cols: 4 });
    }
  }
}
/** A fuel drum: a rounded alu cylinder with two bands. */
function drum(b: Builder, x: number, z: number, lod = 0): void {
  sweep(b, [[x, 0, z], [x, 0.08, z], [x, 0.16, z]], circleSec(0.06, lod ? 6 : 9), (t) => mulc(t > 0.45 && t < 0.55 ? aluD : white, 1), { up: [1, 0, 0], round: 0.5, full: true });
}
/** A cargo crate stack seed: a rounded box. */
function crate(b: Builder, x: number, y: number, z: number, s: number): void { beam(b, [x - s / 2, y + s / 2, z], [x + s / 2, y + s / 2, z], s, s, s * 0.2, (_t, m) => (m % 4 === 0 ? aluD : alu), { up: [0, 1, 0] }); }
/** A rock patch in place of a garden bed: a handful of rocks half sunk in a dust-darkened patch of regolith. */
function rocks(b: Builder, x: number, z: number, w: number, d: number, lod = 0): void {
  blob(b, [x, 0.008, z], [w / 2, 0.012, d / 2], () => regD, { rows: 2, cols: lod ? 6 : 10 });
  const n = lod >= 2 ? 3 : Math.max(4, Math.round((w * d) / 0.02));
  for (let k = 0; k < n; k++) { const r = 0.025 + 0.04 * rnd(k, 3); blob(b, [x + (rnd(k, 1) - 0.5) * w * 0.8, r * 0.3, z + (rnd(k, 2) - 0.5) * d * 0.8], [r, r * 0.7, r * 0.85], () => mulc(rockC, 0.8 + 0.35 * rnd(k, 5)), { rows: lod ? 2 : 3, cols: lod ? 5 : 7, rot: rnd(k, 4) * 3 }); }
}
/** Pebbles in place of flowers. */
function pebbles(b: Builder, x: number, z: number, n: number, seed: number, spread = 0.35, far = false): void {
  for (let k = 0; k < n; k++) { const a = rnd(seed, k) * Math.PI * 2, r = Math.sqrt(rnd(seed, k, 1)) * spread, s = 0.014 + 0.016 * rnd(seed, k, 2); blob(b, [x + Math.cos(a) * r, s * 0.4, z + Math.sin(a) * r], [s, s * 0.7, s], () => mulc(rockC, 0.75 + 0.4 * rnd(seed, k, 3)), { rows: far ? 1 : 2, cols: far ? 4 : 5 }); }
}
function seat(b: Builder, x: number, z: number, lod = 0): void {
  sweep(b, [[x - 0.17, 0.08, z], [x + 0.17, 0.08, z]], roundRect(0.08, 0.04, 0.018, 1), () => alu, { up: [0, 1, 0], round: 0.4 });
  if (lod < 2) for (const sx of [-0.12, 0.12]) sweep(b, [[x + sx, 0, z], [x + sx, 0.07, z]], roundRect(0.05, 0.05, 0.02, 1), () => aluD, { up: [1, 0, 0], round: 0.4 });
}
/** A sealed water tank (the pond's and fountain's place): a white rounded cylinder with a ladder stub and a gauge; no water surface. */
function tank(b: Builder, _w: Builder, r: number, h: number): void {
  sweep(b, [[0, 0, 0], [0, h * 0.5, 0], [0, h, 0]], circleSec(r, 14), (t) => mulc(white, 0.92 + 0.1 * t), { up: [1, 0, 0], round: 0.6, full: true, scale: (t) => (t > 0.9 ? 1 - 0.7 * (t - 0.9) * 8 / 4 * 0.5 + 0 : 1) });
  blob(b, [0, h * 0.99, 0], [r * 0.9, h * 0.1, r * 0.9], () => alu, { rows: 2, cols: 12 });
  for (const sg of [-1, 1]) sweep(b, [[sg * r * 0.7, 0.02, r * 0.8], [sg * r * 0.7, h * 0.9, r * 0.8]], circleSec(0.006, 4), () => aluD, { up: [1, 0, 0], round: 0.3 });
  blob(b, [r * 0.9, h * 0.5, 0], [0.012, 0.03, 0.012], () => orange, { rows: 2, cols: 5 });
}
const pond = (b: Builder, w: Builder): void => tank(b, w, 0.34, 0.14);
const fountain = (b: Builder, w: Builder): void => tank(b, w, 0.2, 0.2);
/** A vent stack (the shaft's place): a stubby aluminium chimney on a printed ring, a rounded cap. */
function vent(b: Builder): void {
  blob(b, [0, 0.02, 0], [0.17, 0.03, 0.17], () => printedD, { rows: 2, cols: 10 });
  sweep(b, [[0, 0.03, 0], [0, 0.1, 0], [0, 0.17, 0]], circleSec(0.06, 8), () => alu, { up: [1, 0, 0], round: 0.5, full: true });
  blob(b, [0, 0.18, 0], [0.075, 0.025, 0.075], () => aluD, { rows: 2, cols: 8 });
}
/** A pipeline valve (the gate's place): unit width along x: a hand-wheel on a boxed body. */
function valve(b: Builder): void {
  blob(b, [0, 0.12, 0], [0.12, 0.09, 0.09], () => orange, { rows: 3, cols: 8 });
  sweep(b, [[0, 0.2, 0], [0, 0.3, 0]], circleSec(0.012, 6), () => aluD, { up: [1, 0, 0], round: 0.3 });
  sweep(b, Array.from({ length: 11 }, (_, i) => [Math.cos((i / 10) * Math.PI * 2) * 0.07, 0.32, Math.sin((i / 10) * Math.PI * 2) * 0.07] as V), circleSec(0.008, 5), () => orange, { up: [0, 1, 0], round: 0.4 });
}
/** A rover bay in place of the parking bay (bay frame: x along the bay, z towards the road, y up; the verge side is -z): a berm at the back and a charging post with a cable, and an orange marker at each end. */
function bay(b: Builder, seed: number): void {
  const zs = -0.1, flip = rnd(seed, 2) < 0.5 ? 1 : -1;
  sweep(b, [[-0.32, 0.0, zs], [0, 0.035, zs], [0.32, 0.0, zs]], roundRect(0.1, 0.06, 0.025, 1), (t) => mulc(reg, 0.9 + 0.15 * rnd(Math.round(t * 10), 7)), { up: [0, 1, 0], round: 0.7, scale: (t) => 0.7 + 0.5 * Math.sin(Math.PI * t) });
  const cx = 0.2 * flip;
  sweep(b, [[cx, 0, zs + 0.08], [cx, 0.1, zs + 0.08], [cx, 0.18, zs + 0.08]], roundRect(0.04, 0.04, 0.015, 1), () => white, { up: [1, 0, 0], round: 0.5 });
  blob(b, [cx, 0.19, zs + 0.1], [0.012, 0.012, 0.012], () => orange, { rows: 2, cols: 5 });
  for (const sx of [-0.33, 0.33]) sweep(b, [[sx, 0.0, zs + 0.12], [sx, 0.07, zs + 0.12]], circleSec(0.01, 5), () => orange, { up: [1, 0, 0], round: 0.4 });
}

// ---------------------------------------------------------------------------------------------- trees: pods and arrays
/** The engine's tree kinds: round and blossom are sealed greenhouse pods (a white ring base, a translucent pale-glow dome with aluminium ribs, an airlock door, a pipe); conifer is a solar array (a mast with a tilted pair of panels). */
function tree(b: Builder, kind: TreeKind, x: number, z: number, s: number, lod: number, seed = 1): void {
  const xf = b.xf;
  b.xf = (p) => xf([p[0] * s + x, p[1] * s, p[2] * s + z]);
  try {
    if (kind === 'conifer') {
      const lean = (rnd(seed, 1) - 0.5) * 0.3;
      blob(b, [0, 0.015, 0], [0.12, 0.03, 0.12], () => printedD, { rows: 2, cols: lod ? 6 : 8 });
      sweep(b, [[0, 0.02, 0], [0, 0.4, 0], [0, 0.62, 0]], circleSec(0.03, lod ? 5 : 7), () => alu, { up: [1, 0, 0], round: 0.4, scale: (t) => 1 - 0.3 * t });
      for (const sx of [-0.25, 0.25]) beam(b, [sx - 0.22, 0.8, 0.03], [sx + 0.22, 0.8, 0.03], 0.5, 0.03, 0.014, (_t, m) => (m % 4 === 0 ? aluD : mixc(panel, reg, 0.1 + 0.2 * rnd(seed, 2))), { up: [Math.sin(lean) * 0.2, 0.9, 0.55] });
      if (lod < 2) beam(b, [-0.3, 0.7, 0], [0.3, 0.7, 0], 0.03, 0.03, 0.012, () => aluD, { up: [0, 1, 0] });
      return;
    }
    const big = kind === 'round', r = big ? 0.5 : 0.34, seg = lod ? 10 : 16;
    sweep(b, [[0, 0, 0], [0, 0.05, 0], [0, 0.1, 0]], circleSec(r * 1.06, seg), () => white, { up: [1, 0, 0], round: 0.1, full: true }); // the ring base
    if (lod >= 1) { blob(b, [0, 0.1, 0], [r, r * 0.95, r], (i) => mulc(glow, 0.9 + 0.12 * (1 - i / 4)), { rows: 3, cols: 10 }); if (lod === 1) for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI; sweep(b, Array.from({ length: 5 }, (_, i) => { const t = (i / 4) * Math.PI; return [Math.cos(a) * Math.cos(t) * r * 1.01, 0.1 + Math.sin(t) * r * 0.96, Math.sin(a) * Math.cos(t) * r * 1.01] as V; }), circleSec(0.009, 3), () => alu, { up: [0, 1, 0], round: 0.3 }); } return; }
    // a see-through glass dome: a frame of ribs and rings round the beds and the grow lights (plants, soil and magenta light bars are visible inside)
    blob(b, [0, 0.1, 0], [r * 0.93, 0.03, r * 0.93], () => regD, { rows: 2, cols: lod ? 8 : 12 });
    for (let k = 0; k < 4; k++) { const a = rnd(seed, k, 11) * Math.PI * 2, d = r * 0.5 * Math.sqrt(rnd(seed, k, 12)), h = 0.05 + 0.07 * rnd(seed, k, 13); blob(b, [Math.cos(a) * d, 0.11 + h * 0.5, Math.sin(a) * d], [0.07 + 0.03 * rnd(seed, k, 14), h, 0.07 + 0.03 * rnd(seed, k, 14)], () => mulc(leafG, 0.8 + 0.3 * rnd(seed, k, 15)), { rows: 2, cols: 6 }); }
    for (const sg of [-1, 1]) beam(b, [-r * 0.6, 0.1 + r * 0.62, sg * r * 0.28], [r * 0.6, 0.1 + r * 0.62, sg * r * 0.28], 0.025, 0.012, 0.005, () => growL, { up: [0, 1, 0] }); // grow lights
    for (const lat of [0.3, 0.65]) sweep(b, Array.from({ length: lod ? 9 : 13 }, (_, i) => { const t = (i / (lod ? 8 : 12)) * Math.PI * 2, rr2 = r * Math.cos(lat * Math.PI / 2) * 1.01; return [Math.cos(t) * rr2, 0.1 + r * 0.96 * Math.sin(lat * Math.PI / 2), Math.sin(t) * rr2] as V; }), circleSec(0.007, 4), () => alu, { up: [0, 1, 0], round: 0.3 });
    for (let k = 0; k < 5; k++) { // ribs
      const a = (k / 5) * Math.PI;
      sweep(b, Array.from({ length: 9 }, (_, i) => { const t = (i / 8) * Math.PI; return [Math.cos(a) * Math.cos(t) * r * 1.01, 0.1 + Math.sin(t) * r * 0.96, Math.sin(a) * Math.cos(t) * r * 1.01] as V; }), circleSec(0.009, 4), () => alu, { up: [0, 1, 0], round: 0.3 });
    }
    blob(b, [r * 0.6, 0.18, r * 0.5], [r * 0.3, r * 0.22, r * 0.2], () => white, { rows: 3, cols: lod ? 6 : 8 }); // the airlock
    blob(b, [r * 0.66, 0.18, r * 0.62], [r * 0.14, r * 0.14, 0.012], () => dark, { rows: 2, cols: 6 });
    sweep(b, [[-r * 0.9, 0.02, -r * 0.2], [-r * 1.3, 0.03, -r * 0.3]], circleSec(0.02, 5), () => white, { up: [0, 1, 0], round: 0.4 }); // a pipe out
  } finally { b.xf = xf; }
}

/** The pods' night glow: a slightly larger translucent shell over the dome (grow lights within), drawn additively by the engine, faded in at night. */
function treeGlow(b: Builder, kind: TreeKind, lod: number): boolean {
  if (kind === 'conifer' || lod === 2) return false;
  const r = (kind === 'round' ? 0.5 : 0.34) * 1.02, tint = col(0xc070b0);
  blob(b, [0, 0.1, 0], [r, r * 0.97, r], (i) => mulc(tint, 0.55 + 0.45 * (1 - i / 4)), { rows: lod ? 2 : 4, cols: lod ? 8 : 14 });
  return true;
}
// ---------------------------------------------------------------------------------------------- street decor: wall frame (wall surface z = 0, +z out)
const ZS = 0.045;
const stack = (b: Builder, _w: number, lod: number): void => { crate(b, -0.05, 0, ZS, 0.1); crate(b, 0.07, 0, ZS, 0.08); if (!lod) crate(b, 0.0, 0.1, ZS, 0.08); };
const gas = (b: Builder, v: number, lod: number): void => { upright(b, 0, ZS, 0, 0.14, circleSec(0.032, lod ? 6 : 9), v % 2 ? orange : white, (t) => 0.9 + 0.1 * Math.sin(Math.PI * t)); };
const stool = (b: Builder, _v: number, lod: number): void => { alongX(b, -0.035, 0.035, 0.08, ZS, rr(0.07, 0.016, 0.007), alu); for (const [sx, sz] of [[-0.025, ZS - 0.02], [0.025, ZS - 0.02], [0, ZS + 0.03]] as const) upright(b, sx, sz, 0, 0.078, circleSec(0.008, lod ? 4 : 5), aluD); };
const sampleBox = (b: Builder, _v: number, lod: number): void => { alongX(b, -0.05, 0.05, 0.04, ZS, rr(0.08, 0.08, 0.02), orange); void lod; };
const toolCart = (b: Builder, _v: number, lod: number): void => { alongX(b, -0.09, 0.09, 0.06, ZS, rr(0.07, 0.025, 0.01), aluD); for (const sx of [-0.07, 0.07]) upright(b, sx, ZS, 0, 0.04, circleSec(0.022, lod ? 5 : 7), col(0x2e3034)); };
const trough = (b: Builder): void => { alongX(b, -0.2, 0.2, 0.06, ZS, rr(0.08, 0.12, 0.03), white); alongX(b, -0.18, 0.18, 0.126, ZS, rr(0.055, 0.008, 0.003), aluD); };
const benchD = (b: Builder, v: number, lod: number): void => { alongX(b, -0.19, 0.19, 0.09, ZS, rr(0.08, 0.04, 0.018), v % 2 ? alu : aluD); for (const sx of [-0.13, 0.13]) upright(b, sx, ZS, 0, 0.085, roundRect(0.06, 0.06, 0.02, 1), printedD); void lod; };
/** Mission pennants (orange, white, alu, panel blue) on a cord. */
const FLAGS = [orange, white, alu, panel];
function bunting(b: Builder, v: number, lod: number): void {
  const SPAN = bayDecor.stringSpan, SAG = 0.1, sag = (f: number): V => { const x = (f - 0.5) * SPAN; return [x, -SAG * (1 - (2 * x / SPAN) ** 2), 0]; };
  const cn = lod ? 5 : 9;
  sweep(b, Array.from({ length: cn }, (_, i) => sag(i / (cn - 1))), circleSec(0.004, lod ? 3 : 4), () => aluD, { up: [0, 0, 1], round: 0.3 });
  const nf = lod ? 6 : 9;
  for (let i = 0; i < nf; i++) { const p = sag((i + 0.5) / nf), c = FLAGS[(i + v * 2) % FLAGS.length]!; sweep(b, [[p[0], p[1] - 0.004, 0], [p[0] + 0.004, p[1] - 0.07, 0]], roundRect(0.032, 0.005, 0.002, 0), (t) => mulc(c, 0.92 + 0.12 * t), { up: [0, 0, 1], round: 0.1, scale: (t) => Math.max(0.04, 1 - 0.96 * t) }); }
}
function pole(b: Builder, h: number): void {
  blob(b, [0, 0, 0], [0.05, 0.025, 0.05], () => printedD, { rows: 2, cols: 8 });
  sweep(b, [[0, 0, 0], [0, h * 0.5, 0], [0, h + 0.02, 0]], circleSec(0.013, 7), (t) => mulc(alu, 1 - 0.1 * t), { up: [1, 0, 0], round: 0.3, scale: (t) => 1 - 0.2 * t });
}
export const decor: DecorKit = {
  variants: { bench: 2, planter: 1, trough: 1, pot: 2, chair: 1, mailbox: 1, bike: 1 },
  stringSpan: bayDecor.stringSpan,
  build(b: Builder, kind: DecorKind, variant: number, lod: number): void {
    if (kind === 'bench') benchD(b, variant, lod);
    else if (kind === 'planter') stack(b, variant, lod);
    else if (kind === 'trough') trough(b);
    else if (kind === 'pot') gas(b, variant, lod);
    else if (kind === 'chair') stool(b, variant, lod);
    else if (kind === 'mailbox') sampleBox(b, variant, lod);
    else toolCart(b, variant, lod);
  },
  bunting,
  lights: () => [],
};

/** Supply tables for market day: a white canopy on aluminium poles over a cargo table. */
function stall(b: Builder, v: number, lod: number): void {
  const c = [orange, white, alu, panel][v % 4]!;
  alongX(b, -0.2, 0.2, 0.06, 0.05, rr(0.11, 0.1, 0.03), white);
  for (const x of [-0.215, 0.215]) { upright(b, x, -0.09, 0, 0.4, circleSec(0.01, lod ? 4 : 6), aluD); upright(b, x, 0.115, 0, 0.34, circleSec(0.01, lod ? 4 : 6), aluD); }
  sweep(b, [[-0.26, 0.425, -0.1], [0.26, 0.425, -0.1]], roundRect(0.23, 0.014, 0.006, 1), () => c, { up: [0, 1, 0], round: 0.3 });
  for (let i = 0; i < 3; i++) crate(b, -0.12 + i * 0.12, 0.11, 0.07, 0.07);
}
/** No windows to hang boxes under: a small cable and status-light bundle under a viewport sill instead. */
function cables(b: Builder, stage: number, variant: number, lod: number): void {
  const z = 0.03;
  rod(b, [-0.04, 0.0, z], [0.04, 0.0, z], 0.005, aluD);
  for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.03; sweep(b, [[x, -0.005, z], [x * 1.1, -0.06, z + 0.006]], circleSec(0.006, lod ? 4 : 5), () => [orange, panel, white][(i + variant) % 3]!, { up: [0, 0, 1], round: 0.5 }); }
  void stage;
}
export const events: EventKit = { ...bayEvents, stalls: 4, stall, boxes: 1, windowBox: cables, pole };

export const props: PropKit = {
  ...bayProps,
  coats: coatsRGB,
  yard: YARDS, treeVariants: 1,
  shaft: vent, gate: valve, tree, treeGlow, lamp: padLight, fence: bermRail, barrel: drum, crate, vegBed: rocks, flowers: pebbles, bench: seat, pond, fountain, hitch: bay, decor,
};
