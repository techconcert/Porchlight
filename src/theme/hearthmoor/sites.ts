// Hearthmoor work sites (R11 #176): the open-field village's shared work. Strip fields of ridge and furrow (the manor's common field: ploughed with a shared ox team in spring, sown, hayed with scythe and rake, reaped with sickles,
// gleaned as stubble, mucked in winter), the village well, the communal bake oven (the lord's oven that every household must use) and a wattle-hurdle fold for sheep or pigs.
// Everything in a local frame: x along the long side, z toward the front (the sidewalk), origin on the ground, y up; one unit = 5 m, a person is 0.34 tall. No glass, no iron beyond tools, no paving.
import { Builder, V, col, mulc, mixc, rnd, circleSec, roundRect, sweep, blob, beam } from '../geo';
import type { SiteAct, SiteKind, SiteBuild, WorkSiteKit } from '../sites';

const ridgeC = col(0x6b4e38), grass = col(0x6f8a45), grassD = col(0x587238), gold = col(0xd3b157), green = col(0x8fa84c), stubble = col(0xc2a460), snow = col(0xeef3f6);
const stoneA = col(0x8a8478), stoneB = col(0x9a9488), stoneC = col(0x7d786c), oak = col(0x7a5234), oakD = col(0x5a3e2b), wattle = col(0x9a7a52), thatch = col(0xb08a3c), clay = col(0xb8795a), steel = col(0x9a9aa2);
const ox = col(0x6e4a32), oxPale = col(0xb89a74), wool = col(0xe9e2d0), woolD = col(0x3a3230), pig = col(0xd9a090), straw = col(0xcfae62), linen = col(0xe0d4b8), basket = col(0x9a7040), water = col(0x2c3a40);
const WORK: readonly (readonly [number, number])[] = [[9, 17]];

const post = (b: Builder, x: number, z: number, y0: number, y1: number, r: number, c = oak) => sweep(b, [[x, y0, z], [x, y1, z]], circleSec(r, 6), (t) => mulc(c, 0.85 + 0.25 * t), { up: [1, 0, 0], round: 0.6 });
const rock = (b: Builder, x: number, y: number, z: number, r: number, k: number) => blob(b, [x, y, z], [r, r * 0.7, r * 0.9], () => mulc([stoneA, stoneB, stoneC][Math.abs(k) % 3]!, 0.9 + 0.2 * rnd(k, 3)), { rows: 3, cols: 6, rot: rnd(k, 1) * 3 });
const slab = (b: Builder, x0: number, x1: number, z: number, w: number, y: number, h: number, c: ReturnType<typeof col>) => beam(b, [x0, y, z], [x1, y, z], w, h, Math.min(w, h) * 0.45, () => c, { up: [0, 1, 0] });

/** The ridge-and-furrow strip field: long ridges (the ploughed lands) across the width with the headland balks of grass at the ends and mere stones at the corners; the crop follows the year. */
function field(b: Builder, { lod, season }: SiteBuild): void {
  const L = 3.5, W = 1.8, R = 10, step = W / R;
  slab(b, -L / 2 - 0.06, L / 2 + 0.06, 0, W + 0.18, 0.012, 0.03, season === 'winter' ? mixc(grass, snow, 0.55) : grass);
  slab(b, -L / 2, L / 2, 0, W, 0.025, 0.03, season === 'winter' ? mixc(col(0x4a3828), snow, 0.5) : col(0x4a3828)); // the furrows between the ridges
  if (lod === 2) { slab(b, -L / 2, L / 2, 0, W, 0.04, 0.03, season === 'summer' ? gold : season === 'spring' ? ridgeC : season === 'autumn' ? stubble : mixc(ridgeC, snow, 0.6)); return; }
  for (let i = 0; i < R; i++) {
    const z = -W / 2 + (i + 0.5) * step, w = step * 0.9, k = 0.9 + 0.2 * rnd(i, 4);
    let c = ridgeC, h = 0.06;
    if (season === 'summer') { c = mixc(green, gold, 0.55 + 0.4 * rnd(i, 2)); h = 0.12; }
    else if (season === 'autumn') { c = stubble; h = 0.05; }
    else if (season === 'winter') c = mixc(ridgeC, snow, 0.65);
    beam(b, [-L / 2, h / 2 + 0.02, z], [L / 2, h / 2 + 0.02, z], w, h, w * 0.4, (t, m) => mulc(mixc(c, grassD, m % 4 === 3 ? 0.15 : 0), k * (0.94 + 0.12 * rnd(Math.round(t * 20), i))), { up: [0, 1, 0] });
    if (lod === 0 && season === 'summer') for (let x = -L / 2 + 0.12; x < L / 2 - 0.05; x += 0.2) blob(b, [x + 0.05 * rnd(i, Math.round(x * 10)), 0.15, z], [0.055, 0.05, 0.04], () => mulc(gold, 0.9 + 0.2 * rnd(i, Math.round(x * 7))), { rows: 2, cols: 5 });
    if (lod === 0 && season === 'spring' && i % 2 === 0) for (let x = -L / 2 + 0.2; x < L / 2 - 0.1; x += 0.3) blob(b, [x, 0.095, z], [0.025, 0.03, 0.02], () => green, { rows: 2, cols: 5 });
  }
  if (season === 'autumn') for (let k = 0; k < (lod ? 3 : 6); k++) { // stooks: sheaves stood in a row to dry
    const x = -L / 2 + 0.4 + k * (L - 0.8) / (lod ? 2 : 5), z = (k % 2 ? 0.2 : -0.25);
    blob(b, [x, 0.13, z], [0.06, 0.14, 0.06], (i) => mulc(gold, 0.85 + 0.05 * i), { rows: 3, cols: 7 });
    blob(b, [x, 0.1, z], [0.068, 0.012, 0.068], () => oakD, { rows: 2, cols: 7 });
  }
  for (const [x, z] of [[-L / 2 - 0.05, -W / 2 - 0.06], [L / 2 + 0.05, W / 2 + 0.06], [-L / 2 - 0.05, W / 2 + 0.06], [L / 2 + 0.05, -W / 2 - 0.06]] as const) rock(b, x, 0.04, z, 0.075, Math.round(x * 3 + z * 5));
}

/** The village well: a dry-stone ring, two oak posts with a windlass and a rope and bucket, a little thatched cap, a stone trough and a cobbled apron. */
function well(b: Builder, { lod }: SiteBuild): void {
  blob(b, [0, 0.01, 0], [0.62, 0.025, 0.62], () => mulc(stoneB, 0.9), { rows: 2, cols: lod ? 10 : 24 });
  const seg = lod ? 12 : 20, ring: V[] = Array.from({ length: seg + 1 }, (_, i) => { const a = (i / seg) * Math.PI * 2; return [Math.cos(a) * 0.26, 0.1, Math.sin(a) * 0.26] as V; });
  sweep(b, ring, roundRect(0.12, 0.2, 0.04), (t, m) => mulc([stoneA, stoneB, stoneC][Math.floor(t * 9) % 3]!, 0.9 + 0.2 * rnd(Math.floor(t * 18), m)), { up: [0, 1, 0], round: 0.5 });
  blob(b, [0, 0.17, 0], [0.19, 0.012, 0.19], () => water, { rows: 2, cols: 10 });
  if (lod === 2) return;
  for (const sx of [-1, 1]) post(b, sx * 0.3, 0, 0.0, 0.5, 0.025);
  beam(b, [-0.34, 0.4, 0], [0.34, 0.4, 0], 0.04, 0.04, 0.015, () => oakD, { up: [0, 1, 0] }); // windlass
  beam(b, [0.34, 0.4, 0], [0.4, 0.34, 0.05], 0.015, 0.015, 0.006, () => oakD, { up: [0, 1, 0] }); // crank
  beam(b, [0, 0.4, 0], [0, 0.22, 0], 0.006, 0.006, 0.002, () => linen, { up: [1, 0, 0] }); // rope
  blob(b, [0, 0.19, 0], [0.035, 0.03, 0.035], () => oak, { rows: 3, cols: 7 });
  for (const sg of [-1, 1]) beam(b, [0, 0.6, 0], [0, 0.46, sg * 0.2], 0.78, 0.045, 0.018, (t) => mulc(thatch, 0.85 + 0.2 * t), { up: [0, 0, 1] }); // the cap
  beam(b, [-0.4, 0.6, 0], [0.4, 0.6, 0], 0.05, 0.05, 0.02, () => mulc(thatch, 0.75), { up: [0, 1, 0] });
  slab(b, -0.78, -0.38, 0.3, 0.14, 0.06, 0.12, stoneC); // trough
  blob(b, [-0.58, 0.1, 0.3], [0.17, 0.01, 0.045], () => water, { rows: 2, cols: 8 });
  if (!lod) for (let k = 0; k < 7; k++) rock(b, Math.cos(k * 0.9) * 0.5, 0.03, Math.sin(k * 0.9) * 0.5 + 0.05, 0.05, k + 5);
}

/** The communal bake oven: a clay dome on a stone base with an arched mouth, under a thatched lean-to on four posts, with a woodstack alongside. */
function oven(b: Builder, { lod }: SiteBuild): void {
  blob(b, [0, 0.01, 0], [0.75, 0.025, 0.7], () => mulc(stoneB, 0.88), { rows: 2, cols: lod ? 8 : 12 });
  blob(b, [0, 0.1, 0], [0.4, 0.12, 0.34], (i, j) => mulc([stoneA, stoneB, stoneC][(i + j) % 3]!, 0.9), { rows: 3, cols: 10 });
  blob(b, [0, 0.3, 0], [0.34, 0.26, 0.3], (i) => mulc(clay, 0.92 + 0.05 * (3 - i)), { rows: lod ? 3 : 5, cols: lod ? 8 : 12 });
  blob(b, [0, 0.27, 0.27], [0.1, 0.085, 0.05], () => col(0x24201c), { rows: 3, cols: 8 }); // the mouth
  blob(b, [0, 0.26, 0.255], [0.125, 0.105, 0.04], () => mulc(stoneA, 0.95), { rows: 3, cols: 8 });
  blob(b, [-0.12, 0.56, -0.08], [0.05, 0.06, 0.05], () => mulc(clay, 0.85), { rows: 3, cols: 7 }); // the smoke hole
  if (lod === 2) return;
  for (const [x, z] of [[-0.5, -0.4], [0.5, -0.4], [-0.5, 0.42], [0.5, 0.42]] as const) post(b, x, z, 0, 0.92, 0.028);
  for (const sg of [-1, 1]) beam(b, [0, 1.12, -0.0], [0, 0.9, sg * 0.5], 1.25, 0.05, 0.02, (t) => mulc(thatch, 0.85 + 0.2 * t + 0.05 * sg), { up: [0, 0, 1] });
  beam(b, [-0.62, 1.12, 0], [0.62, 1.12, 0], 0.06, 0.06, 0.024, () => mulc(thatch, 0.72), { up: [0, 1, 0] });
  for (let r = 0; r < 4; r++) for (let k = 0; k < 5 - r; k++) { // woodstack
    const x = 0.66 + 0.1 + (k + r * 0.5) * 0.065, y = 0.04 + r * 0.058;
    beam(b, [x, y, -0.2], [x, y, 0.12], 0.055, 0.055, 0.024, () => mulc(oak, 0.85 + 0.2 * rnd(r, k)), { up: [1, 0, 0] });
  }
}

/** A wattle-hurdle fold: a ring of woven hurdles on stakes with a gap for the gate, straw underfoot and the flock inside (variant 0 sheep, 1 pigs). */
function fold(b: Builder, { lod, variant }: SiteBuild): void {
  const Rr = 0.62, n = 10;
  blob(b, [0, 0.012, 0], [Rr + 0.08, 0.03, Rr + 0.08], () => mulc(straw, 0.8), { rows: 2, cols: lod ? 10 : 24 });
  for (let i = 0; i < n; i++) {
    const a0 = Math.PI / 2 + ((i + 0.25) / n) * Math.PI * 2, a1 = Math.PI / 2 + ((i + 0.85) / n) * Math.PI * 2;
    if (i === 0) continue; // the gate gap faces the front (+z)
    const p0: V = [Math.cos(a0) * Rr, 0, Math.sin(a0) * Rr], p1: V = [Math.cos(a1) * Rr, 0, Math.sin(a1) * Rr];
    if (lod === 2) { beam(b, [p0[0], 0.12, p0[2]], [p1[0], 0.12, p1[2]], 0.04, 0.2, 0.02, () => wattle, { up: [0, 1, 0] }); continue; }
    for (const p of [p0, p1]) post(b, p[0], p[2], 0, 0.28, 0.016, oakD);
    for (let r = 0; r < (lod ? 2 : 4); r++) { const y = 0.06 + r * (lod ? 0.12 : 0.06), o = (r % 2 ? 0.014 : -0.014); beam(b, [p0[0], y, p0[2]], [p1[0], y, p1[2]], 0.026, 0.045, 0.018, (t) => mulc(wattle, 0.85 + 0.2 * rnd(i * 4 + r, Math.round(t * 5))), { up: [0, 1, 0], mid: [(p0[0] + p1[0]) / 2 + o, y, (p0[2] + p1[2]) / 2] }); }
  }
  const spots: [number, number, number][] = [[-0.2, -0.1, 0.5], [0.22, 0.08, 2.4], [-0.05, 0.3, 4.1], [0.2, -0.3, 1.2], [-0.3, 0.2, 5.5]];
  for (const [x, z, rot] of spots.slice(0, variant ? 4 : 5)) {
    const body = variant ? pig : wool, rx = variant ? 0.075 : 0.085, ry = variant ? 0.06 : 0.07, rz = variant ? 0.13 : 0.11, cs = Math.cos(rot), sn = Math.sin(rot), at = (px: number, pz: number): V => [x + px * cs + pz * sn, 0, z - px * sn + pz * cs];
    const put = (px: number, py: number, pz: number, r: V, c: ReturnType<typeof col>, rows = 3) => { const p = at(px, pz); blob(b, [p[0], py, p[2]], r, () => c, { rows, cols: lod ? 5 : 7, rot }); };
    put(0, 0.1, 0, [rx, ry, rz], body); // body
    put(0, 0.115, rz * 0.95, [rx * 0.5, rx * 0.55, rx * 0.6], variant ? mulc(pig, 0.92) : woolD); // head
    if (lod < 2) for (const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) put(px * rx * 0.55, 0.035, pz * rz * 0.55, [0.014, 0.035, 0.014], variant ? mulc(pig, 0.85) : woolD, 2);
  }
  if (!lod) beam(b, [-0.12, 0.2, Rr], [0.1, 0.2, Rr + 0.12], 0.02, 0.18, 0.008, () => wattle, { up: [0, 1, 0] }); // the gate leaned open
}

/** Hand props in the person's frame (+z forward; the right hand at x 0.078, y 0.07, z 0.06). */
const haft = (b: Builder, to: V, w = 0.01) => beam(b, [0.078, 0.07, 0.06], to, w, w, 0.004, (t) => mulc(oak, 0.85 + 0.2 * t));
const oxen = (b: Builder, x: number, z: number): void => {
  blob(b, [x, 0.2, z], [0.075, 0.075, 0.17], () => ox, { rows: 4, cols: 8 });
  blob(b, [x, 0.26, z - 0.06], [0.07, 0.055, 0.07], () => mulc(ox, 0.9), { rows: 3, cols: 7 });
  blob(b, [x, 0.215, z + 0.2], [0.05, 0.055, 0.065], () => oxPale, { rows: 3, cols: 7 });
  for (const sg of [-1, 1]) {
    beam(b, [x + sg * 0.04, 0.25, z + 0.2], [x + sg * 0.09, 0.3, z + 0.19], 0.014, 0.014, 0.005, () => oxPale);
    for (const dz of [-0.11, 0.11]) beam(b, [x + sg * 0.045, 0.14, z + dz], [x + sg * 0.045, 0.0, z + dz], 0.032, 0.032, 0.012, () => mulc(ox, 0.8));
  }
  beam(b, [x, 0.22, z - 0.17], [x, 0.12, z - 0.24], 0.012, 0.012, 0.004, () => ox);
};
const plough: SiteAct['prop'] = (b) => {
  oxen(b, -0.085, 0.58); oxen(b, 0.085, 0.58);
  beam(b, [-0.14, 0.29, 0.74], [0.14, 0.29, 0.74], 0.03, 0.03, 0.012, () => oakD, { up: [0, 1, 0] }); // the yoke
  beam(b, [0, 0.2, 0.74], [0, 0.09, 0.18], 0.025, 0.025, 0.01, () => oak); // the beam
  beam(b, [0, 0.09, 0.2], [0, 0.0, 0.1], 0.03, 0.03, 0.01, () => oakD); // the share
  beam(b, [0, 0.0, 0.16], [0, 0.0, 0.06], 0.014, 0.01, 0.004, () => steel);
  for (const sg of [-1, 1]) beam(b, [sg * 0.014, 0.09, 0.14], [sg * 0.078, 0.07, 0.06], 0.012, 0.012, 0.005, () => oak);
};
const sow: SiteAct['prop'] = (b) => {
  blob(b, [-0.07, 0.08, 0.03], [0.035, 0.045, 0.028], () => linen, { rows: 3, cols: 7 });
  beam(b, [-0.07, 0.11, 0.03], [0.0, 0.14, 0.0], 0.008, 0.008, 0.003, () => linen);
  for (let k = 0; k < 5; k++) blob(b, [0.08 + 0.01 * k, 0.06 - 0.008 * k, 0.12 + 0.045 * k], [0.007, 0.007, 0.007], () => gold, { rows: 2, cols: 4 });
};
const scythe: SiteAct['prop'] = (b) => {
  beam(b, [0.06, 0.27, -0.04], [0.09, 0.03, 0.17], 0.012, 0.012, 0.005, (t) => mulc(oak, 0.9 + 0.1 * t));
  beam(b, [0.09, 0.03, 0.17], [0.01, 0.012, 0.36], 0.036, 0.006, 0.002, () => steel, { up: [0, 1, 0] });
  beam(b, [0.07, 0.15, 0.05], [0.12, 0.15, 0.06], 0.01, 0.01, 0.004, () => oakD);
};
const rake: SiteAct['prop'] = (b) => {
  haft(b, [0.1, 0.0, 0.3]);
  beam(b, [0.04, 0.012, 0.3], [0.16, 0.012, 0.3], 0.02, 0.012, 0.005, () => oakD, { up: [0, 1, 0] });
  for (let k = 0; k < 5; k++) beam(b, [0.05 + k * 0.026, 0.012, 0.3], [0.05 + k * 0.026, 0.0, 0.34], 0.006, 0.006, 0.002, () => oak);
};
const reap: SiteAct['prop'] = (b) => {
  beam(b, [0.078, 0.06, 0.06], [0.078, 0.05, 0.1], 0.012, 0.012, 0.005, () => oakD);
  for (let k = 0; k < 4; k++) { const a = k * 0.38; beam(b, [0.078 + Math.sin(a) * 0.01, 0.05 + 0.002 * k, 0.1 + Math.sin(a) * 0.05], [0.078, 0.05, 0.1 + Math.sin(a + 0.4) * 0.05 + 0.02], 0.01, 0.004, 0.002, () => steel, { up: [0, 1, 0] }); }
  blob(b, [-0.07, 0.09, 0.07], [0.022, 0.075, 0.022], () => gold, { rows: 3, cols: 7, tilt: [0.3, 0, 0] }); // a sheaf in the other hand
};
const glean: SiteAct['prop'] = (b) => {
  blob(b, [-0.075, 0.065, 0.05], [0.035, 0.022, 0.032], () => basket, { rows: 3, cols: 8 });
  for (let k = 0; k < 4; k++) beam(b, [-0.075 + 0.014 * (k - 1.5), 0.075, 0.05], [-0.075 + 0.02 * (k - 1.5), 0.115, 0.05], 0.005, 0.005, 0.002, () => gold);
};
const muck: SiteAct['prop'] = (b) => {
  haft(b, [0.1, 0.0, 0.3]);
  for (let k = -1; k <= 1; k++) beam(b, [0.1 + k * 0.016, 0.01, 0.3], [0.1 + k * 0.016, 0.0, 0.36], 0.007, 0.007, 0.002, () => steel);
  beam(b, [0.084, 0.012, 0.3], [0.116, 0.012, 0.3], 0.012, 0.01, 0.004, () => oakD, { up: [0, 1, 0] });
};
const draw: SiteAct['prop'] = (b) => {
  blob(b, [0.078, 0.05, 0.05], [0.022, 0.02, 0.022], () => oak, { rows: 3, cols: 8 });
  blob(b, [0.078, 0.072, 0.05], [0.022, 0.004, 0.022], () => col(0x35323a), { rows: 2, cols: 8 });
  beam(b, [0.078, 0.07, 0.05], [0.078, 0.12, 0.06], 0.005, 0.005, 0.002, () => linen);
};
const peel: SiteAct['prop'] = (b) => {
  haft(b, [0.09, 0.06, 0.45], 0.012);
  blob(b, [0.09, 0.06, 0.48], [0.032, 0.005, 0.05], () => oakD, { rows: 2, cols: 7 });
  blob(b, [0.09, 0.075, 0.48], [0.026, 0.014, 0.036], () => col(0xcf8a3e), { rows: 3, cols: 8 });
};
const crook: SiteAct['prop'] = (b) => {
  beam(b, [0.078, 0.0, 0.06], [0.082, 0.3, 0.06], 0.01, 0.01, 0.004, () => oak);
  sweep(b, [[0.082, 0.3, 0.06], [0.07, 0.335, 0.06], [0.04, 0.34, 0.06], [0.03, 0.31, 0.06]], circleSec(0.005, 5), () => oak, { up: [0, 0, 1], round: 0.5 });
};

const act = (id: string, doing: string, mood: SiteAct['mood'], squash: number, prop: SiteAct['prop'], extra: Partial<SiteAct> = {}): SiteAct => ({ id, hours: WORK, mood, doing, squash, prop, ...extra });
const along = (x: number, z: number, f: 1 | -1) => ({ x, z, fx: f, fz: 0 });

const fieldKind: SiteKind = {
  id: 'strip-field', cells: 2, job: 'Works the strip fields', build: field,
  rule: { near: 'town', ground: 'flat', per: 5, max: 3, gap: 3.4 },
  spots: [along(-0.45, -0.4, 1), along(0.4, 0.0, -1), along(-0.1, 0.45, 1)],
  acts: [
    act('hm-plough', 'Ploughing with the ox team', () => 'flower', 1, plough, { seasons: ['spring'], spots: [0], pace: 0.85 }),
    act('hm-sow', 'Sowing the strips', () => 'flower', 1, sow, { seasons: ['spring'], pace: 0.7 }),
    act('hm-scythe', 'Mowing the hay with a scythe', () => null, 1, scythe, { seasons: ['summer'], hours: [[9, 13]], spots: [0], pace: 0.7 }),
    act('hm-rake', 'Raking the hay', () => 'cup', 1, rake, { seasons: ['summer'], hours: [[9, 13]], pace: 0.45 }),
    act('hm-reap', 'Reaping with a sickle', () => 'bread', 0.7, reap, { seasons: ['summer'], hours: [[13, 17]], pace: 0.5 }),
    act('hm-glean', 'Gleaning the stubble', () => 'bread', 0.7, glean, { seasons: ['autumn'], pace: 0.5 }),
    act('hm-muck', 'Spreading dung on the lands', () => null, 1, muck, { seasons: ['winter'], pace: 0.5 }),
  ],
};
const wellKind: SiteKind = {
  id: 'well', cells: 1, job: 'Draws water at the village well', build: well,
  rule: { near: 'road', ground: 'flat', per: 6, max: 2, gap: 5 },
  spots: [{ x: 0, z: 0.58, fx: 0, fz: -1 }],
  acts: [act('hm-well', 'Drawing water at the well', () => 'drop', 1, draw)],
};
const ovenKind: SiteKind = {
  id: 'bake-oven', cells: 1, job: 'Bakes at the village oven', build: oven,
  rule: { near: 'road', ground: 'flat', per: 8, max: 2, gap: 5 },
  spots: [{ x: 0.1, z: 0.62, fx: 0, fz: -1 }],
  acts: [act('hm-oven', 'Baking loaves in the village oven', () => 'bread', 1, peel, { hours: [[9, 15]] })],
};
const foldKind: SiteKind = {
  id: 'fold', cells: 1, job: 'Minds the flock at the fold', build: fold, variants: 2,
  rule: { near: 'town', ground: 'flat', per: 7, max: 2, gap: 4 },
  spots: [{ x: 0.3, z: 0.82, fx: 0, fz: -1 }],
  acts: [act('hm-flock', 'Minding the flock', () => 'note', 1, crook)],
};

export const sites: WorkSiteKit = { kinds: [fieldKind, wellKind, ovenKind, foldKind], share: 0.4, minHomes: 3, buildable: 'strip-field', path: 0x8a6e4e };
