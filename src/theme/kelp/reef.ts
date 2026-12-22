// Kelp Hollow's living reef (R14 #214): the open sand between the habitats is planted in groups (kelp stands, coral gardens, seagrass meadows) with clean sand between them. The yard kinds (theme/yard.ts `YARD`)
// carry reef models here, and `reef` lays them out: a pure function of the land and what is built on it.
import { Builder, V, col, mulc, mixc, rnd, circleSec, roundRect, sweep, blob } from '../geo';
import { YARD, type YardStyle } from '../yard';
import type { Grid } from '../../grid/grid';
import type { Occupancy } from '../../grid/occupancy';
import type { PlacedYard } from '../../town/props';

/** The models of props.ts that the reef reuses. */
export interface ReefParts {
  sponge(b: Builder, x: number, z: number, s: number, lod: number, seed?: number): void;
  anemone(b: Builder, x: number, z: number, s: number, lod: number, seed?: number): void;
  clam(b: Builder, x: number, y: number, z: number, s: number, lod?: number, seed?: number): void;
}

const kelpDeep = col(0x2b6e4c), kelpMid = col(0x4c9456), kelpTip = col(0x93bc5c), grassD = col(0x2f8a70), grassL = col(0x82c890);
// (one coral family: rose, blush and cream; the greens of the weed are the other)
const pink = col(0xd9707a), peach = col(0xeeb4a0), lilac = col(0xe79492), stone = col(0x7c8c88), moss = col(0x5c8470), shellC = col(0xf4e4cc), star = col(0xee8a5c);

/** A stipe with its blades: leans and ripples along its height; the engine's sway moves it. */
function stipe(b: Builder, x: number, z: number, h: number, seed: number, lod: number): void {
  const lean = rnd(seed, 1) * 6.28, lx = Math.cos(lean) * 0.08, lz = Math.sin(lean) * 0.08;
  const at = (t: number): V => [x + lx * t + 0.03 * Math.sin(t * 7 + seed) * t, h * t, z + lz * t + 0.03 * Math.cos(t * 6 + seed) * t];
  sweep(b, (lod ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1]).map(at), circleSec(0.012, lod ? 3 : 5), (t) => mixc(kelpDeep, kelpMid, t), { up: [1, 0, 0], round: 0.4, scale: (t) => 1 - 0.5 * t });
  const n = lod ? 3 : 7;
  for (let k = 0; k < n; k++) { // broad wavy blades, rising and drooping at the tip
    const t0 = 0.18 + 0.82 * (k / n), o = at(t0), a = seed + k * 2.4, len = (0.2 + 0.1 * rnd(seed, k)) * (lod ? 1.3 : 1), ca = Math.cos(a), sa = Math.sin(a), m = lod ? 3 : 5;
    sweep(b, Array.from({ length: m }, (_, i) => { const u = i / (m - 1); return [o[0] + ca * len * 0.55 * u, o[1] + len * (0.9 * u - 0.25 * u * u), o[2] + sa * len * 0.55 * u] as V; }), roundRect(lod ? 0.09 : 0.072, 0.01, 0.004, 0),
      (u) => mixc(mixc(kelpDeep, kelpMid, t0 + 0.2), kelpTip, u * t0), { up: [ca, -0.4, sa], round: 0.4, scale: (u) => 0.35 + 1.3 * u * (1 - u) + 0.1 });
  }
}
/** A branching coral: slender fingers that curve up and out and fork near the top. */
function staghorn(b: Builder, x: number, z: number, s: number, c: ReturnType<typeof col>, seed: number, lod: number): void {
  const n = lod ? 4 : 7, sec = circleSec(0.024 * s, lod ? 3 : 6);
  const finger = (from: V, to: V, r: number) => sweep(b, [from, [(from[0] + to[0]) / 2 + (to[0] - from[0]) * 0.12, (from[1] + to[1]) / 2 - 0.02 * s, (from[2] + to[2]) / 2 + (to[2] - from[2]) * 0.12], to], sec, (t) => mixc(mulc(c, 0.72), mixc(c, shellC, 0.35), t), { up: [1, 0, 0], round: 0.9, scale: (t) => r * (1 - 0.4 * t) });
  for (let k = 0; k < n; k++) {
    const a = k * 2.4 + seed, d = (k ? 0.12 + 0.08 * rnd(seed, k) : 0) * s, h = (0.26 - 0.12 * (d / (0.2 * s)) * 0.5 + 0.06 * rnd(seed, k, 1)) * s;
    const tip: V = [x + Math.cos(a) * d * 1.25, h * 1.25, z + Math.sin(a) * d * 1.25];
    finger([x + Math.cos(a) * d * 0.2, 0, z + Math.sin(a) * d * 0.2], tip, 1);
    if (!lod) finger([x + Math.cos(a) * d * 0.6, h * 0.55, z + Math.sin(a) * d * 0.6], [x + Math.cos(a + 0.9) * (d + 0.07 * s), h * 0.9, z + Math.sin(a + 0.9) * (d + 0.07 * s)], 0.7);
  }
}
/** A boulder coral with a ridged crown, and a flat table coral on a stem beside it. */
function brain(b: Builder, seed: number, lod: number): void {
  blob(b, [0, 0.06, 0], [0.15, 0.11, 0.14], (i, j) => mulc(mixc(peach, shellC, 0.25), (j % 2 ? 0.86 : 1.04) * (1.05 - 0.09 * i)), { rows: lod ? 2 : 5, cols: lod ? 7 : 16, rot: seed });
  sweep(b, [[0.22, 0, 0.1], [0.24, 0.14, 0.1]], circleSec(0.035, lod ? 4 : 7), () => mulc(lilac, 0.75), { up: [1, 0, 0], round: 0.5 });
  blob(b, [0.24, 0.16, 0.1], [0.15, 0.035, 0.13], (i) => mulc(lilac, 1.2 - 0.18 * i), { rows: lod ? 2 : 3, cols: lod ? 7 : 14 });
  if (!lod) for (let k = 0; k < 3; k++) blob(b, [-0.17 + k * 0.06, 0.025, 0.17 - k * 0.02], [0.045, 0.04, 0.045], () => mulc(pink, 0.95 + 0.08 * k), { rows: 3, cols: 7 });
}
function seagrass(b: Builder, seed: number, lod: number): void {
  const n = lod ? 7 : 18;
  for (let k = 0; k < n; k++) {
    const a = k * 2.39996 + seed, r = 0.19 * Math.sqrt((k + 0.5) / n), x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.13 + 0.14 * rnd(seed, k), lx = Math.cos(a) * 0.05 + 0.03, lz = Math.sin(a) * 0.05;
    sweep(b, [[x, 0, z], [x + lx * 0.3, h * 0.6, z + lz * 0.3], [x + lx, h, z + lz]], roundRect(lod ? 0.03 : 0.022, 0.006, 0.002, 0), (t) => mixc(grassD, grassL, t * (0.6 + 0.4 * rnd(seed, k, 2))), { up: [Math.cos(a), 0, Math.sin(a)], round: 0.3, scale: (t) => 1 - 0.75 * t * t });
  }
}
function boulder(b: Builder, seed: number, lod: number): void {
  blob(b, [0, 0.05, 0], [0.17, 0.11, 0.14], (i) => (i < 1 ? moss : mulc(stone, 1.08 - 0.1 * i)), { rows: lod ? 3 : 5, cols: lod ? 6 : 11, rot: seed });
  blob(b, [0.15, 0.025, 0.07], [0.08, 0.055, 0.07], (i) => mulc(stone, 1.05 - 0.1 * i), { rows: lod ? 2 : 3, cols: lod ? 5 : 8 });
  if (lod) return;
  for (let k = 0; k < 5; k++) blob(b, [-0.06 + 0.035 * k, 0.14 - 0.008 * Math.abs(k - 2), -0.03 + 0.02 * (k % 2)], [0.022, 0.03, 0.022], () => (k % 2 ? pink : peach), { rows: 2, cols: 5 });
}
/** Shells and a starfish lying on the sand. */
function shells(b: Builder, seed: number, lod: number): void {
  for (let a = 0; a < 5; a++) { const an = (a / 5) * 6.283 + seed; sweep(b, [[0, 0.014, 0], [Math.cos(an) * 0.055, 0.012, Math.sin(an) * 0.055], [Math.cos(an) * 0.1, 0.006, Math.sin(an) * 0.1]], circleSec(0.022, lod ? 3 : 5), () => star, { up: [0, 1, 0], round: 0.9, scale: (t) => 1 - 0.75 * t }); }
  for (let k = 0; k < (lod ? 1 : 3); k++) blob(b, [0.17 - 0.16 * k, 0.012, 0.11 - 0.02 * k * k], [0.04, 0.022, 0.034], (i, j) => mulc(shellC, (j % 2 ? 0.88 : 1.05) - 0.05 * i), { rows: 2, cols: lod ? 5 : 9, rot: k * 2 });
}

export function reefStyle(parts: ReefParts): YardStyle {
  return {
    greens: [[kelpDeep, kelpMid, kelpTip]], blooms: [], rock: 0x7c8c88, home: [], open: [], groves: 0, place: reef,
    own: {
      [YARD.bush]: (b, v, lod) => { if (v) brain(b, 3, lod); else { staghorn(b, 0, 0, 1.1, pink, 2, lod); staghorn(b, 0.2, 0.12, 0.7, peach, 5, lod); } },
      [YARD.hedge]: (b, _v, lod) => { for (let k = 0; k < (lod ? 3 : 4); k++) { const a = k * 2.4; stipe(b, Math.cos(a) * 0.15 * (k ? 1 : 0), Math.sin(a) * 0.15 * (k ? 1 : 0), 1.15 - 0.19 * k, 11 + k * 3, lod); } },
      [YARD.tuft]: (b, _v, lod) => seagrass(b, 4, lod),
      [YARD.flowers]: (b, v, lod) => { parts.anemone(b, 0, 0, 1.2, lod * 2, v); parts.anemone(b, 0.15, 0.07, 0.8, lod * 2, v + 2); },
      [YARD.store]: (b, v, lod) => { parts.sponge(b, 0, 0, 1.35, lod * 2, v); parts.sponge(b, 0.14, 0.1, 0.8, lod * 2, v + 1); },
      [YARD.bed]: (b, _v, lod) => { parts.clam(b, 0, 0, 0, 1.1, lod, 1); parts.clam(b, 0.19, 0, 0.1, 0.7, lod, 2); },
      [YARD.rock]: (b, v, lod) => boulder(b, v + 1, lod),
      [YARD.stones]: (b, v, lod) => shells(b, v + 1, lod),
    },
  };
}

const vnoise = (x: number, y: number, salt: number): number => {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), h = (a: number, c: number) => rnd(a * 92821 + c, salt);
  return (h(ix, iy) * (1 - ux) + h(ix + 1, iy) * ux) * (1 - uy) + (h(ix, iy + 1) * (1 - ux) + h(ix + 1, iy + 1) * ux) * uy;
};
/** What a patch is made of: [kind, how far from the middle (0..1), size]. */
const PATCHES: readonly (readonly (readonly [number, number, number])[])[] = [
  [[YARD.hedge, 0.15, 1.45], [YARD.hedge, 0.8, 1.15], [YARD.hedge, 0.75, 0.9], [YARD.tuft, 0.9, 1.1], [YARD.tuft, 1, 0.9], [YARD.rock, 0.55, 1], [YARD.store, 0.9, 0.9]], // a kelp stand
  [[YARD.bush, 0.1, 1.5], [YARD.bush, 0.75, 1.15], [YARD.store, 0.7, 1.1], [YARD.flowers, 0.85, 1], [YARD.rock, 0.6, 1.2], [YARD.bush, 0.9, 0.8], [YARD.stones, 1.05, 0.9], [YARD.tuft, 1, 0.8]], // a coral garden
  [[YARD.tuft, 0.1, 1.2], [YARD.tuft, 0.6, 1.1], [YARD.tuft, 0.7, 1], [YARD.tuft, 0.85, 0.9], [YARD.tuft, 1, 0.8], [YARD.flowers, 0.8, 0.9], [YARD.bed, 0.75, 1]], // a seagrass meadow
];
/** Radius (world units) a patch spreads round its vertex: inside the vertex's own cell. */
const SPREAD = 0.62;

/** Lay the reef on the free vertices: patches gather where a slow noise is high, so whole neighbourhoods are planted and clean sand runs between them. */
export function reef(grid: Grid, occ: Occupancy, _nbrs: number[][], taken: Set<number>): PlacedYard[] {
  const P = grid.positions, out: PlacedYard[] = [];
  for (let v = 0; v < grid.vertexCount; v++) {
    if (taken.has(v) || grid.boundary[v] || occ.floors(v) > 0 || occ.hasRoad(v) || occ.hasRiver(v) || occ.hasPier(v) || occ.tubeMask(v) || !occ.buildable(v)) continue;
    const x = P[v * 2]!, y = P[v * 2 + 1]!, dense = vnoise(x / 4.5, y / 4.5, 5);
    if (dense < 0.43) { if (rnd(v, 41) < 0.12) out.push({ v, x, y, kind: YARD.stones, yaw: rnd(v, 42) * 6.28, s: 1, variant: v % 2 }); continue; }
    const type = Math.min(2, Math.floor(vnoise(x / 7 + 9, y / 7 + 9, 8) * 3.4 - 0.2 + rnd(v, 43) * 0.3)), list = PATCHES[Math.max(0, type)]!, turn = rnd(v, 44) * 6.28;
    const grow = Math.min(1, 0.75 + (dense - 0.43) * 1.4);
    list.forEach(([kind, far, s], i) => {
      const a = turn + i * 2.39996, d = SPREAD * far * (0.8 + 0.3 * rnd(v, i, 45));
      out.push({ v, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, kind, yaw: rnd(v, i, 46) * 6.28, s: s * grow * (1.15 + 0.4 * rnd(v, i, 47)), variant: (v + i) % 2 });
    });
  }
  return out;
}
