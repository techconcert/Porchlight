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
// (corals: coral orange antlers, violet fans, ochre brains; the greens of the weed are the other family)
const orange = col(0xe4714c), violet = col(0x9a62a8), rose = col(0xc4527a), brainC = col(0xb3a272), floatC = col(0xd8c45a), stone = col(0x7c8c88), moss = col(0x5c8470), shellC = col(0xf4e4cc), star = col(0xee8a5c);

/** A broad ribbon leaf: it leaves the stipe at `o`, rises steeply and only tips outward, its outline one smooth curve from a narrow stalk to a point, rippling a little along its length (never lying
 *  flat). A flat strip, drawn from both sides. */
function ribbon(b: Builder, o: V, a: number, len: number, wide: number, lod: number, tone: number): void {
  const ca = Math.cos(a), sa = Math.sin(a), m = lod === 0 ? 8 : lod === 1 ? 7 : 2;
  const rows = Array.from({ length: m + 1 }, (_, i): V[] => {
    const u = i / m, out = len * (0.42 * u * u + 0.14 * u), w = lod ? 0 : 0.016 * Math.sin(u * 7 + a * 3) * u, half = 0.5 * wide * Math.pow(Math.sin(Math.PI * (0.1 + 0.9 * u)), 0.7) * 1.1 + 0.002;
    const x = o[0] + ca * out - sa * w, y = o[1] + len * (0.93 * u - 0.12 * u * u), z = o[2] + sa * out + ca * w;
    return [[x + sa * half, y, z - ca * half], [x - sa * half, y, z + ca * half]];
  });
  for (const side of [1, -1]) b.add(rows, (i) => { const u = i / m; return mulc(mixc(mixc(kelpDeep, kelpMid, 0.35 + u), kelpTip, u * u * 0.75), side > 0 ? tone : tone * 1.06); }, { out: [ca * side, -0.45 * side, sa * side] });
}
/** One kelp: an upright stipe `h` tall with broad ribbon leaves all the way up and a small float at the foot of each; the engine's sway moves it. `lod` 0 near, 1 mid, 2 far. */
export function kelp(b: Builder, x: number, z: number, h: number, seed: number, lod: number): void {
  const lean = rnd(seed, 1) * 6.28, lx = Math.cos(lean) * 0.07, lz = Math.sin(lean) * 0.07;
  const at = (t: number): V => [x + lx * t + 0.035 * Math.sin(t * 6 + seed) * t, h * t, z + lz * t + 0.035 * Math.cos(t * 5 + seed) * t];
  // (far off the stipe is a flat strip)
  if (lod === 2) { const rows = [0, 1].map((t): V[] => { const [px, py, pz] = at(t); return [[px - 0.016, py, pz], [px + 0.016, py, pz]]; }); for (const side of [1, -1]) b.add(rows, (i) => (i ? kelpMid : kelpDeep), { out: [0, 0, side] }); }
  else sweep(b, (lod === 0 ? [0, 0.2, 0.4, 0.6, 0.8, 1] : [0, 0.5, 1]).map(at), circleSec(0.018, lod ? 3 : 5), (t) => mixc(kelpDeep, kelpMid, t), { up: [1, 0, 0], round: 0.4, scale: (t) => 1 - 0.5 * t });
  const n = lod === 0 ? Math.round(h * 7) : lod === 1 ? Math.round(h * 4.5) : 4;
  for (let k = 0; k < n; k++) {
    const t = 0.1 + 0.8 * (k / n), o = at(t), a = seed + k * 2.39996, len = Math.min(h * (1 - t) + 0.12, 0.34 + 0.12 * rnd(seed, k));
    ribbon(b, o, a, len, lod === 0 ? 0.11 : lod === 1 ? 0.15 : 0.23, lod, 0.9 + 0.22 * rnd(seed, k, 2));
    if (lod === 0) blob(b, [o[0] + Math.cos(a) * 0.022, o[1] + 0.02, o[2] + Math.sin(a) * 0.022], [0.02, 0.027, 0.02], () => floatC, { rows: 2, cols: 6 });
  }
  ribbon(b, at(0.97), seed, 0.2, lod === 2 ? 0.12 : 0.08, lod, 1.1); // the crown leaf
}
/** A stand of three kelps of different heights, `h` the tallest. */
export function kelpStand(b: Builder, h: number, seed: number, lod: number): void {
  for (let k = 0; k < 3; k++) { const a = k * 2.3 + seed, d = k ? 0.14 : 0; kelp(b, Math.cos(a) * d, Math.sin(a) * d, h * (1 - 0.2 * k), seed * 3 + k * 7, lod); }
}
/** A branching coral: a few stout antlers that rise from one foot and fork twice, pale at the tips. */
export function staghorn(b: Builder, x: number, z: number, s: number, c: ReturnType<typeof col>, seed: number, lod: number): void {
  const sec = circleSec(0.032 * s, lod === 0 ? 6 : 3);
  const limb = (from: V, to: V, r: number, pale: number) => sweep(b, [from, [from[0] + (to[0] - from[0]) * 0.65, from[1] + (to[1] - from[1]) * 0.45, from[2] + (to[2] - from[2]) * 0.65], to], sec, (t) => mixc(mulc(c, 0.75 + 0.3 * t), shellC, pale * t * t), { up: [1, 0, 0], round: 0.9, scale: (t) => r * (1 - 0.35 * t) });
  for (let k = 0; k < 3; k++) {
    const a = k * 2.1 + seed, ca = Math.cos(a), sa = Math.sin(a), mid: V = [x + ca * 0.09 * s, 0.17 * s, z + sa * 0.09 * s], tall = 1 - 0.14 * k;
    limb([x, 0, z], mid, 1.15, 0);
    for (const side of lod === 2 ? [0] : [-1, 1]) limb(mid, [x + Math.cos(a + side * 0.75) * 0.2 * s, (0.34 + 0.07 * side) * s * tall, z + Math.sin(a + side * 0.75) * 0.2 * s], 0.8, 0.8);
  }
}
/** A sea fan: a flat upright lace of forking twigs on a short trunk, with a rounded outline. */
export function seaFan(b: Builder, x: number, z: number, s: number, c: ReturnType<typeof col>, seed: number, lod: number): void {
  const rot = seed * 1.7, ca = Math.cos(rot), sa = Math.sin(rot);
  const at = (a: number, r: number): V => [x + Math.cos(a) * r * s * ca, 0.08 * s + Math.sin(a) * r * s * 1.2, z + Math.cos(a) * r * s * sa];
  const twig = (from: V, to: V, r: number, k: number) => sweep(b, [from, to], circleSec(r * s, 3), () => mulc(c, k), { up: [-sa, 0, ca], round: 0.6 });
  twig([x, 0, z], at(Math.PI / 2, 0.02), 0.024, 0.6);
  const n = lod === 0 ? 7 : lod === 1 ? 5 : 3, spread = 2.5, root = at(Math.PI / 2, 0);
  for (let k = 0; k < n; k++) {
    const a = (Math.PI - spread) / 2 + (spread * k) / (n - 1), mid = at(a, 0.14);
    twig(root, mid, lod === 2 ? 0.02 : 0.012, 0.85);
    for (const side of [-1, 1]) {
      const b2 = a + side * 0.2, tip = at(b2, 0.28 - 0.03 * Math.abs(Math.cos(a)));
      twig(mid, tip, lod === 2 ? 0.014 : 0.008, 1.15);
      if (lod === 0) twig(at(a, 0.09), at(a + side * 0.3, 0.19), 0.006, 1);
    }
  }
}
/** A brain coral: one low dome with winding grooves. */
function brain(b: Builder, seed: number, lod: number): void {
  blob(b, [0, 0.02, 0], [0.23, 0.13, 0.2], (i, j) => mulc(brainC, ((i + (j >> 1)) % 2 ? 0.68 : 1.05) * (1.08 - 0.07 * i)), { rows: lod ? 3 : 7, cols: lod ? 10 : 20, rot: seed });
}
/** Seagrass: a tuft of slim blades standing upright, only the tips leaning with the current. */
function seagrass(b: Builder, seed: number, lod: number): void {
  const n = lod ? 9 : 16;
  for (let k = 0; k < n; k++) {
    const a = k * 2.39996 + seed, r = 0.17 * Math.sqrt((k + 0.5) / n), x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.22 + 0.2 * rnd(seed, k), lx = Math.cos(a) * 0.025 + 0.025, lz = Math.sin(a) * 0.025;
    const path: V[] = [[x, 0, z], [x + lx * 0.25, h * 0.6, z + lz * 0.25], [x + lx, h, z + lz]], tint = (t: number) => mixc(grassD, grassL, t * (0.6 + 0.4 * rnd(seed, k, 2)));
    if (lod) {
      // (far off a blade is a flat strip, drawn from both sides)
      const rows = path.map(([px, py, pz], i): V[] => { const w = [0.019, 0.015, 0.003][i]!; return [[px - Math.sin(a) * w, py, pz + Math.cos(a) * w], [px + Math.sin(a) * w, py, pz - Math.cos(a) * w]]; });
      for (const side of [1, -1]) b.add(rows, (i) => tint(i / 2), { out: [Math.cos(a) * side, 0.2 * side, Math.sin(a) * side] });
    } else sweep(b, path, roundRect(0.024, 0.007, 0.002, 0), tint, { up: [Math.cos(a), 0, Math.sin(a)], round: 0.3, scale: (t) => 1 - 0.7 * t * t });
  }
}
function boulder(b: Builder, seed: number, lod: number): void {
  blob(b, [0, 0.05, 0], [0.17, 0.11, 0.14], (i) => (i < 1 ? moss : mulc(stone, 1.08 - 0.1 * i)), { rows: lod ? 3 : 5, cols: lod ? 6 : 11, rot: seed });
  blob(b, [0.15, 0.025, 0.07], [0.08, 0.055, 0.07], (i) => mulc(stone, 1.05 - 0.1 * i), { rows: lod ? 2 : 3, cols: lod ? 5 : 8 });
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
      [YARD.bush]: (b, v, lod) => { if (v) brain(b, 3, lod); else staghorn(b, 0, 0, 1.15, orange, 2, lod); },
      [YARD.hedge]: (b, _v, lod) => kelpStand(b, 1.4, 11, lod ? 2 : 1),
      [YARD.tuft]: (b, _v, lod) => seagrass(b, 4, lod),
      [YARD.flowers]: (b, v, lod) => seaFan(b, 0, 0, 1.15, v ? rose : violet, v + 1, lod * 2),
      [YARD.store]: (b, v, lod) => parts.sponge(b, 0, 0, 1.35, lod * 2, v),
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
/** What a patch is made of: [kind, how far from the middle (0..1), size, look]. */
const PATCHES: readonly (readonly (readonly [number, number, number, number?])[])[] = [
  [[YARD.hedge, 0.1, 1.5], [YARD.hedge, 0.85, 1.2], [YARD.hedge, 0.8, 1], [YARD.tuft, 0.9, 1.1], [YARD.rock, 0.55, 1]], // a kelp stand
  [[YARD.bush, 0.15, 1.7, 0], [YARD.flowers, 0.8, 1.4], [YARD.bush, 0.8, 1.2, 1], [YARD.tuft, 0.95, 0.9], [YARD.rock, 0.7, 1]], // a coral garden: an antler coral, a fan, a brain
  [[YARD.tuft, 0.1, 1.2], [YARD.tuft, 0.6, 1.1], [YARD.tuft, 0.75, 1], [YARD.tuft, 1, 0.85], [YARD.bed, 0.75, 1]], // a seagrass meadow
];
/** A kelp forest on one vertex: [distance from the middle (0..1), size]. Tall ones in the middle, young ones round them. */
const FOREST: readonly (readonly [number, number])[] = [[0, 1.6], [0.35, 1.2], [0.5, 1.4], [0.45, 0.85], [0.7, 1], [0.75, 0.65], [0.65, 0.75]];

/** How many cells each vertex lies from the nearest habitat, lane, tube or dock (capped at 4). */
function openness(grid: Grid, occ: Occupancy, nbrs: number[][]): Uint8Array {
  const out = new Uint8Array(grid.vertexCount).fill(4);
  let ring: number[] = [];
  for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) > 0 || occ.hasRoad(v) || occ.hasPier(v) || occ.tubeMask(v)) { out[v] = 0; ring.push(v); }
  for (let d = 1; d < 4; d++) {
    const next: number[] = [];
    for (const v of ring) for (const n of nbrs[v]!) if (out[n]! > d) { out[n] = d; next.push(n); }
    ring = next;
  }
  return out;
}
/** Radius (world units) a patch spreads round its vertex: inside the vertex's own cell. */
const SPREAD = 0.62;

/**
 * Lay the reef on the free vertices: patches gather where a slow noise is high, so whole neighbourhoods are planted and clean sand runs between them; where the open sand meets a habitat or a lane, tall kelp stands. Beside a vent
 * (a river vertex) kelp and seagrass stand upright on either side of the seam, clear of the chimneys. At the edges of large sand areas, and here and there out on them, dense small kelp forests stand.
 */
export function reef(grid: Grid, occ: Occupancy, nbrs: number[][], taken: Set<number>): PlacedYard[] {
  const P = grid.positions, out: PlacedYard[] = [], open = openness(grid, occ, nbrs);
  for (let v = 0; v < grid.vertexCount; v++) {
    if (grid.boundary[v] || occ.floors(v) > 0 || occ.hasRoad(v) || occ.hasPier(v) || occ.tubeMask(v) || !occ.buildable(v)) continue;
    const x = P[v * 2]!, y = P[v * 2 + 1]!;
    if (occ.hasRiver(v)) {
      // the side of the vertex farthest from every arm of the vent, and the side opposite it when that is free too
      const arms = nbrs[v]!.filter((n) => occ.hasRiver(n)).map((n) => Math.atan2(P[n * 2 + 1]! - y, P[n * 2]! - x));
      const clear = (a: number) => Math.min(Math.PI, ...arms.map((q) => Math.abs(Math.atan2(Math.sin(a - q), Math.cos(a - q)))));
      const sides = Array.from({ length: 16 }, (_, i) => (i / 16) * 6.283).sort((a, c) => clear(c) - clear(a) || rnd(v, a * 100) - rnd(v, c * 100));
      const first = sides[0]!, second = sides.find((a) => Math.cos(a - first) < 0 && clear(a) > 0.9);
      [first, second].forEach((a, i) => {
        if (a === undefined) return;
        const put = (kind: number, da: number, d: number, s: number, k: number) => out.push({ v, x: x + Math.cos(a + da) * d, y: y + Math.sin(a + da) * d, kind, yaw: rnd(v, k, 46) * 6.28, s, variant: (v + k) % 2 });
        if (rnd(v, i, 52) < 0.6) put(YARD.hedge, 0, 0.55, 0.75 + 0.5 * rnd(v, i, 53), i);
        put(YARD.tuft, 0.7, 0.45, 0.9 + 0.3 * rnd(v, i, 54), i + 2);
        if (rnd(v, i, 55) < 0.5) put(YARD.tuft, -0.75, 0.5, 0.8 + 0.3 * rnd(v, i, 56), i + 4);
      });
      continue;
    }
    if (taken.has(v)) continue;
    // the edge of a large sand area: close to what is built, with far open sand a step or two on
    const rim = open[v]! > 0 && open[v]! < 3 && nbrs[v]!.some((n) => nbrs[n]!.some((q) => open[q]! > 2));
    if (vnoise(x / 3.2 + 4, y / 3.2 + 4, 11) > (rim ? 0.52 : 0.76)) {
      const turn = rnd(v, 71) * 6.28;
      FOREST.forEach(([far, s], i) => {
        const a = turn + i * 2.39996, d = SPREAD * far * (0.8 + 0.3 * rnd(v, i, 72));
        out.push({ v, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, kind: YARD.hedge, yaw: rnd(v, i, 73) * 6.28, s: s * (0.85 + 0.3 * rnd(v, i, 74)), variant: 0 });
      });
      out.push({ v, x: x + Math.cos(turn) * SPREAD * 0.6, y: y - Math.sin(turn) * SPREAD * 0.6, kind: YARD.tuft, yaw: turn, s: 1.2, variant: 0 });
      continue;
    }
    const dense = vnoise(x / 4.5, y / 4.5, 5), edge = nbrs[v]!.some((n) => occ.floors(n) > 0 || occ.hasRoad(n));
    if (dense < 0.43) {
      if (edge && rnd(v, 47) < 0.2) out.push({ v, x, y, kind: YARD.hedge, yaw: rnd(v, 48) * 6.28, s: 1 + 0.4 * rnd(v, 49), variant: 0 });
      else if (rnd(v, 41) < 0.12) out.push({ v, x, y, kind: YARD.stones, yaw: rnd(v, 42) * 6.28, s: 1, variant: v % 2 });
      continue;
    }
    // (kelp stands and seagrass meadows are the rule, coral gardens a few among them)
    const n = vnoise(x / 7 + 9, y / 7 + 9, 8) + (rnd(v, 43) - 0.5) * 0.15, list = PATCHES[n < 0.4 ? 0 : n < 0.58 ? 1 : 2]!, turn = rnd(v, 44) * 6.28;
    const grow = Math.min(1, 0.8 + (dense - 0.43) * 1.4);
    list.forEach(([kind, far, s, look], i) => {
      const a = turn + i * 2.39996, d = SPREAD * far * (0.8 + 0.3 * rnd(v, i, 45));
      out.push({ v, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, kind, yaw: rnd(v, i, 46) * 6.28, s: s * grow * (1 + 0.35 * rnd(v, i, 47)), variant: look ?? (v + i) % 2 });
    });
  }
  return out;
}
