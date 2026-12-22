// Kelp Hollow props (R13 #138 #143 first pass): nothing of the Bay's gardens survives. Glow lamps (a glass-free pod lamp on a steel stalk) in place of street lamps, a fringe of sea grass and pebbles in place of fences, floats and
// cargo boxes, sea-grass and rock patches in place of garden beds, anemone clusters in place of flowers, a steel seat, a sealed tank for the pond and fountain, a marked sub bay, and kelp stalks, sea fans and coral heads that
// stand in for trees. Same builder contract as the Bay's (src/theme/bay/props.ts); a person is 0.26 tall.
import { Builder, V, col, mulc, mixc, rnd, roundRect, circleSec, sweep, blob, beam } from '../geo';
import type { DecorKind, DecorKit, EventKit, PropKit, TreeKind } from '../types';
import { events as bayEvents } from '../bay/events';
import { decor as bayDecor, alongX, upright, rod, rr } from '../bay/decor';
import { bayTheme } from '../bay';
import { coatsRGB } from './palette';
import { reefStyle } from './reef';

const bayProps = bayTheme.props;
const reg = col(0x7a8a86), regD = col(0x5e6e6c), printedD = col(0x8a9a94), alu = col(0xe8f4f6), aluD = col(0x5f6b73), white = col(0xe8f4f6), orange = col(0xff7aa8), panel = col(0x2e7d7a), rockC = col(0x7e8c86), lampC = col(0xffd9a0);

/** A glow lamp on a short steel stalk (about 0.4 high): a ballast stone, a thin stalk, a rounded translucent pod; the glow is warm (the only warm light in the water). Returns the halo position. */
function padLight(b: Builder, g: Builder, x: number, z: number): V {
  blob(b, [x, 0.0, z], [0.05, 0.025, 0.05], () => printedD, { rows: 2, cols: 8 });
  sweep(b, [[x, 0, z], [x + 0.01, 0.2, z], [x, 0.32, z]], circleSec(0.012, 7), () => aluD, { up: [1, 0, 0], round: 0.4 });
  sweep(b, [[x - 0.03, 0.335, z], [x + 0.03, 0.335, z]], circleSec(0.012, 5), () => col(0xb5893a), { up: [0, 1, 0], round: 0.4 });
  blob(g, [x, 0.375, z], [0.04, 0.05, 0.04], () => lampC, { rows: 3, cols: 8 });
  return [x, 0.375, z];
}
/** In place of a fence: a few tufts of sea grass and pebbles along the line, none across the gap. Never a rail: straight grey bars on the sand read as debris. */
function fringe(b: Builder, x0: number, x1: number, z: number, g0: number, g1: number, lod = 0): void {
  if (lod >= 2) return;
  for (let x = x0 + 0.05, k = 0; x < x1; x += 0.17, k++) {
    if (x > g0 && x < g1) continue;
    const seed = Math.round((x + z) * 100) + k, px = x + (rnd(seed, 1) - 0.5) * 0.08, pz = z + (rnd(seed, 2) - 0.5) * 0.08;
    if (rnd(seed, 3) < 0.3) { blob(b, [px, 0.012, pz], [0.035, 0.026, 0.03], () => mulc(rockC, 0.9 + 0.3 * rnd(seed, 4)), { rows: 2, cols: 5 }); continue; }
    for (let i = 0; i < (lod ? 2 : 4); i++) { const a = i * 2.2 + seed, h = 0.07 + 0.06 * rnd(seed, i); sweep(b, [[px, 0, pz], [px + Math.cos(a) * 0.015, h * 0.6, pz + Math.sin(a) * 0.015], [px + Math.cos(a) * 0.05, h, pz + Math.sin(a) * 0.05]], roundRect(0.018, 0.005, 0.002, 0), (t) => mulc(i % 2 ? kelpA : kelpB, 0.9 + 0.4 * t), { up: [Math.cos(a), 0, Math.sin(a)], round: 0.3, scale: (t) => 1 - 0.7 * t * t }); }
  }
}
/** A barrel sponge in place of the barrel (a fat vase with a dark mouth). */
function drum(b: Builder, x: number, z: number, lod = 0): void {
  sweep(b, [[x, 0, z], [x, 0.08, z], [x, 0.15, z]], circleSec(0.065, lod ? 6 : 9), (t) => mulc(spongeB, 0.85 + 0.2 * t), { up: [1, 0, 0], round: 0.8, full: true, scale: (t) => 0.8 + 0.3 * Math.sin(t * 3) });
  blob(b, [x, 0.15, z], [0.045, 0.012, 0.045], () => mulc(spongeA, 0.5), { rows: 2, cols: lod ? 5 : 8 });
}
/** A cargo crate stack seed: a rounded box. */
function crate(b: Builder, x: number, y: number, z: number, s: number): void { beam(b, [x - s / 2, y + s / 2, z], [x + s / 2, y + s / 2, z], s, s, s * 0.2, (_t, m) => (m % 4 === 0 ? aluD : alu), { up: [0, 1, 0] }); }

// ---------------------------------------------------------------------------------------------- reef props (in place of drums and crates)
const spongeA = col(0xc4606e), spongeB = col(0xeeaaa0), spongeC = col(0xf0ceb4), clamShell = col(0x7a9a98), clamMantle = col(0x3a6ac8), clamMantle2 = col(0x2fc0b0), tentacle = [col(0x5fd8c8), col(0xe8847e), col(0xf2c0ac)];
/** A tube sponge cluster: three to five rounded open-topped tubes of different heights in magenta, pink or lilac (about 0.2 high at scale 1). */
function sponge(b: Builder, x: number, z: number, s: number, lod: number, seed = 0): void {
  const c = [spongeA, spongeB, spongeC][seed % 3]!, n = lod >= 2 ? 2 : lod ? 3 : 4;
  for (let k = 0; k < n; k++) {
    const a = k * 2.4 + seed, d = k ? 0.05 * s : 0, h = (0.2 - 0.03 * k) * s, r = (0.032 - 0.003 * k) * s, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
    sweep(b, [[px, 0, pz], [px, h * 0.5, pz], [px, h, pz]], circleSec(r, lod ? 5 : 6), (t) => mulc(c, 0.85 + 0.25 * t), { up: [1, 0, 0], round: 0.7, full: true, scale: (t) => 0.8 + 0.35 * t });
    if (lod < 2) blob(b, [px, h, pz], [r * 0.8, r * 0.25, r * 0.8], () => mulc(c, 0.4), { rows: 2, cols: lod ? 5 : 7 }); // the dark mouth
  }
}
/** A sea anemone: a fat foot with a crown of swaying tentacles, each with a bead tip (about 0.14 high at scale 1). */
function anemone(b: Builder, x: number, z: number, s: number, lod: number, seed = 0): void {
  const c = tentacle[seed % 3]!, foot = mulc(spongeC, 0.9);
  blob(b, [x, 0.035 * s, z], [0.06 * s, 0.04 * s, 0.06 * s], () => foot, { rows: 2, cols: lod ? 6 : 9 });
  const n = lod >= 2 ? 3 : lod ? 5 : 7;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + seed, r1 = 0.035 * s, r2 = (0.07 + 0.015 * rnd(seed, k)) * s, h = (0.12 + 0.03 * rnd(seed, k, 1)) * s;
    sweep(b, [[x + Math.cos(a) * r1, 0.06 * s, z + Math.sin(a) * r1], [x + Math.cos(a) * r2, 0.1 * s, z + Math.sin(a) * r2], [x + Math.cos(a) * r2 * 1.1, h + 0.04 * s, z + Math.sin(a) * r2 * 1.1]], circleSec(0.008 * s, lod ? 3 : 5), (t) => mulc(c, 0.85 + 0.3 * t), { up: [0, 1, 0], round: 0.5, scale: (t) => 1 - 0.5 * t });
    if (lod === 0) blob(b, [x + Math.cos(a) * r2 * 1.1, h + 0.045 * s, z + Math.sin(a) * r2 * 1.1], [0.01 * s, 0.01 * s, 0.01 * s], () => mulc(c, 1.25), { rows: 2, cols: 5 });
  }
}
/** A giant clam: a wavy-edged grey shell half open, a bright blue or teal mantle between the valves (about 0.1 high at scale 1). `y` lifts it onto a surface. */
function clam(b: Builder, x: number, y: number, z: number, s: number, lod = 0, seed = 0): void {
  const m = seed % 2 ? clamMantle : clamMantle2, rot = rnd(seed, 3) * Math.PI;
  const xf = b.xf, cs = Math.cos(rot), sn = Math.sin(rot);
  b.xf = (p) => xf([(p[0] * cs + p[2] * sn) * s + x, p[1] * s + y, (-p[0] * sn + p[2] * cs) * s + z]);
  try {
    blob(b, [0, 0.035, 0], [0.11, 0.04, 0.085], (i) => mulc(clamShell, 0.85 + 0.15 * (1 - i / 2)), { rows: lod ? 2 : 3, cols: lod ? 7 : 12 }); // the lower valve
    if (lod >= 2) return;
    blob(b, [0, 0.062, 0], [0.095, 0.014, 0.07], () => m, { rows: 2, cols: lod ? 7 : 12 }); // the mantle
    blob(b, [-0.012, 0.09, -0.03], [0.1, 0.03, 0.07], (i) => mulc(clamShell, 0.95 + 0.1 * i), { rows: lod ? 2 : 3, cols: lod ? 7 : 12, rot: 0.1 }); // the upper valve, tipped open
    if (lod === 0) for (let k = -2; k <= 2; k++) beam(b, [k * 0.035, 0.07, -0.04], [k * 0.04, 0.112, -0.05], 0.012, 0.01, 0.004, () => mulc(clamShell, 1.1), { up: [0, 1, 0] }); // the ridges
  } finally { b.xf = xf; }
}
/** A rock patch in place of a garden bed: a handful of rocks half sunk in a dust-darkened patch of regolith. */
const wetSand = col(0xc4b07e); // (a darker patch of the seabed itself, not a grey slab)
function rocks(b: Builder, x: number, z: number, w: number, d: number, lod = 0): void {
  blob(b, [x, 0.008, z], [w / 2, 0.012, d / 2], () => wetSand, { rows: 2, cols: lod ? 6 : 10 });
  const n = lod >= 2 ? 2 : Math.min(lod ? 4 : 6, Math.max(3, Math.round((w * d) / 0.02)));
  for (let k = 0; k < n; k++) { const r = 0.025 + 0.04 * rnd(k, 3); blob(b, [x + (rnd(k, 1) - 0.5) * w * 0.8, r * 0.3, z + (rnd(k, 2) - 0.5) * d * 0.8], [r, r * 0.7, r * 0.85], () => mulc(rockC, 0.9 + 0.4 * rnd(k, 5)), { rows: 2, cols: lod ? 5 : 6, rot: rnd(k, 4) * 3 }); }
}
/** Pebbles in place of flowers. */
function pebbles(b: Builder, x: number, z: number, n: number, seed: number, spread = 0.35, far = false): void {
  for (let k = 0; k < n; k++) { const a = rnd(seed, k) * Math.PI * 2, r = Math.sqrt(rnd(seed, k, 1)) * spread, s = 0.014 + 0.016 * rnd(seed, k, 2); blob(b, [x + Math.cos(a) * r, s * 0.4, z + Math.sin(a) * r], [s, s * 0.7, s], () => mulc(rockC, 0.75 + 0.4 * rnd(seed, k, 3)), { rows: far ? 1 : 2, cols: far ? 4 : 4 }); }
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
/** A rover bay in place of the parking bay (bay frame: x along the bay, z towards the road, y up; the verge side is -z): a berm at the back and a charging post with a cable, and an orange marker at each end. */
function bay(b: Builder, seed: number): void {
  const zs = -0.1, flip = rnd(seed, 2) < 0.5 ? 1 : -1;
  sweep(b, [[-0.32, 0.0, zs], [0, 0.035, zs], [0.32, 0.0, zs]], roundRect(0.1, 0.06, 0.025, 1), (t) => mulc(reg, 0.9 + 0.15 * rnd(Math.round(t * 10), 7)), { up: [0, 1, 0], round: 0.7, scale: (t) => 0.7 + 0.5 * Math.sin(Math.PI * t) });
  const cx = 0.2 * flip;
  sweep(b, [[cx, 0, zs + 0.08], [cx, 0.1, zs + 0.08], [cx, 0.18, zs + 0.08]], roundRect(0.04, 0.04, 0.015, 1), () => white, { up: [1, 0, 0], round: 0.5 });
  blob(b, [cx, 0.19, zs + 0.1], [0.012, 0.012, 0.012], () => orange, { rows: 2, cols: 5 });
  for (const sx of [-0.33, 0.33]) sweep(b, [[sx, 0.0, zs + 0.12], [sx, 0.07, zs + 0.12]], circleSec(0.01, 5), () => orange, { up: [1, 0, 0], round: 0.4 });
}

// ---------------------------------------------------------------------------------------------- trees: kelp, sea fans and coral heads
const kelpA = col(0x2f8a68), kelpB = col(0x3fae80), fanA = col(0xe4747c), fanB = col(0xc4606e), coralA = col(0xe8767a), coralB = col(0xf2b4a2), coralC = col(0xd96c74), coralTip = col(0xfbe6d4);
/** The engine's tree kinds: conifer is a kelp stalk (a tall tapering stipe with long wavy blades; the engine sways it), round is a coral head (a bouquet of branches in the coral family), blossom is a sea fan (a flat lace fan on a short stalk). */
function tree(b: Builder, kind: TreeKind, x: number, z: number, s: number, lod: number, seed = 1): void {
  const xf = b.xf;
  b.xf = (p) => xf([p[0] * s + x, p[1] * s, p[2] * s + z]);
  try {
    if (kind === 'conifer') {
      const blades = lod === 2 ? 2 : lod ? 3 : 4;
      blob(b, [0, 0.02, 0], [0.06, 0.03, 0.06], () => regD, { rows: 2, cols: lod ? 5 : 7 }); // the holdfast
      sweep(b, [[0, 0.02, 0], [0.02, 0.4, 0.01], [0, 0.8, 0]], circleSec(0.014, lod ? 4 : 6), (t) => mulc(kelpA, 0.85 + 0.2 * t), { up: [1, 0, 0], round: 0.4, scale: (t) => 1 - 0.55 * t });
      for (let k = 0; k < blades; k++) { // long wavy blades along the stipe, with a bladder float at the base of each
        const a = rnd(seed, k) * Math.PI * 2, y0 = 0.25 + 0.14 * k, len = 0.3 + 0.14 * rnd(seed, k, 1), nz = lod ? 3 : 5;
        sweep(b, Array.from({ length: nz }, (_, i) => { const t = i / (nz - 1); return [Math.cos(a) * (0.02 + 0.12 * t) + 0.02 * Math.sin(t * 6 + k), y0 + len * t, Math.sin(a) * (0.02 + 0.12 * t)] as V; }), roundRect(0.05, 0.006, 0.002, 0), (t) => mulc(kelpB, 0.8 + 0.3 * t), { up: [Math.cos(a), 0, Math.sin(a)], round: 0.3, scale: (t) => 1 - 0.7 * t * t });
        if (lod === 0) blob(b, [Math.cos(a) * 0.02, y0, Math.sin(a) * 0.02], [0.011, 0.014, 0.011], () => mulc(kelpB, 1.2), { rows: 2, cols: 5 });
      }
      return;
    }
    if (kind === 'blossom') { // a sea fan
      sweep(b, [[0, 0, 0], [0, 0.07, 0], [0, 0.11, 0]], circleSec(0.012, lod ? 4 : 6), () => regD, { up: [1, 0, 0], round: 0.4 });
      const rot = rnd(seed, 3) * Math.PI, ca = Math.cos(rot), sa = Math.sin(rot), col2 = rnd(seed, 4) < 0.5 ? fanA : fanB;
      blob(b, [0, 0.27, 0], [0.19 * ca + 0.02, 0.17, 0.19 * sa + 0.02], (i) => mulc(col2, 0.85 + 0.2 * (1 - i / 3)), { rows: lod ? 2 : 3, cols: lod ? 7 : 12 });
      if (lod === 0) for (let k = -2; k <= 2; k++) sweep(b, [[0, 0.1, 0], [k * 0.07 * ca, 0.28, k * 0.07 * sa], [k * 0.1 * ca, 0.4, k * 0.1 * sa]], circleSec(0.004, 4), () => mulc(col2, 1.15), { up: [0, 1, 0], round: 0.3 });
      return;
    }
    const cc = [coralA, coralB, coralC][seed % 3]!, n = lod === 2 ? 3 : lod ? 5 : 8; // a coral head: a bouquet of slender branches curving up from one foot, pale at the tips
    blob(b, [0, 0.02, 0], [0.16, 0.05, 0.16], () => regD, { rows: 2, cols: lod ? 6 : 10 });
    for (let k = 0; k < n; k++) {
      const a = k * 2.39996 + rnd(seed, k), d = k ? 0.14 + 0.14 * rnd(seed, k, 2) : 0.03, h = (k ? 0.3 : 0.46) + 0.12 * rnd(seed, k, 3), ca = Math.cos(a), sa = Math.sin(a);
      sweep(b, [[ca * d * 0.15, 0.02, sa * d * 0.15], [ca * d * 0.9, h * 0.45, sa * d * 0.9], [ca * d, h, sa * d]], circleSec(0.045, lod ? 3 : 6), (t) => mixc(mulc(cc, 0.78 + 0.3 * t), coralTip, t * t * 0.7), { up: [1, 0, 0], round: 0.9, scale: (t) => 1 - 0.5 * t });
      if (lod === 0 && k % 2 === 0) sweep(b, [[ca * d * 0.8, h * 0.45, sa * d * 0.8], [Math.cos(a + 0.8) * (d + 0.09), h * 0.8, Math.sin(a + 0.8) * (d + 0.09)]], circleSec(0.026, 5), (t) => mixc(cc, coralTip, t * 0.7), { up: [1, 0, 0], round: 0.9, scale: (t) => 1 - 0.4 * t });
    }
  } finally { b.xf = xf; }
}

/** The kelp and coral glow faintly at night (bioluminescence): a slightly larger additive shell on the coral heads. */
function treeGlow(b: Builder, kind: TreeKind, lod: number): boolean {
  if (kind !== 'round' || lod === 2) return false;
  const tint = col(0x2fa890);
  blob(b, [0, 0.19, 0], [0.22, 0.17, 0.22], (i) => mulc(tint, 0.4 + 0.5 * (1 - i / 3)), { rows: lod ? 2 : 3, cols: lod ? 8 : 12 });
  return true;
}
// ---------------------------------------------------------------------------------------------- street decor: wall frame (wall surface z = 0, +z out)
const ZS = 0.045;
const stack = (b: Builder, v: number, lod: number): void => { anemone(b, -0.08, ZS + 0.02, 1.1, lod, v); anemone(b, 0.08, ZS + 0.02, 0.8, lod, v + 1); };
const gas = (b: Builder, v: number, lod: number): void => sponge(b, 0, ZS + 0.03, 1, lod, v);
const stool = (b: Builder, _v: number, lod: number): void => { alongX(b, -0.035, 0.035, 0.08, ZS, rr(0.07, 0.016, 0.007), alu); for (const [sx, sz] of [[-0.025, ZS - 0.02], [0.025, ZS - 0.02], [0, ZS + 0.03]] as const) upright(b, sx, sz, 0, 0.078, circleSec(0.008, lod ? 4 : 5), aluD); };
const sampleBox = (b: Builder, v: number, lod: number): void => clam(b, 0, 0, ZS + 0.05, 1, lod, v);
const toolCart = (b: Builder, v: number, lod: number): void => { clam(b, -0.07, 0, ZS + 0.05, 0.8, lod, v + 1); anemone(b, 0.08, ZS + 0.03, 0.9, lod, v + 2); };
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
  yard: reefStyle({ sponge, anemone, clam }), treeVariants: 1,
  sway: true, tree, treeGlow, lamp: padLight, fence: fringe, barrel: drum, crate: (b: Builder, x: number, y: number, z: number, sz: number) => clam(b, x, y, z, sz * 9, 0, Math.round((x + z) * 100)), vegBed: rocks, flowers: pebbles, bench: seat, pond, fountain, hitch: bay, decor,
};
