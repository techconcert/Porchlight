// Red Dust ground clusters (R14 #213): what stands on the open regolith between the habitats, each a small outpost job rather than scatter: a parked rover at its charging post, a solar row, an antenna farm,
// a cargo stack, a sample rack, a drill rig, drums and dark rocks. Drawn in the yards' slots (theme/yard.ts `own`), each within that slot's radius.
import { Builder, V, col, mulc, rnd, circleSec, sweep, blob, beam, type RGB } from '../geo';
import { YARD, type YardStyle } from '../yard';

const white = col(0xedebe6), alu = col(0xc9ced3), aluD = col(0x8d949c), orange = col(0xe0702c), panel = col(0x2b3a66), dark = col(0x2c3036), rock = col(0x6a4636), spoil = col(0x7e4a34), red = col(0xff5a3a);

const box = (b: Builder, x: number, y: number, z: number, sx: number, sy: number, sz: number, c: RGB) => beam(b, [x - sx / 2, y + sy / 2, z], [x + sx / 2, y + sy / 2, z], sz, sy, Math.min(sy, sz) * 0.18, () => c, { up: [0, 1, 0] });
const rod = (b: Builder, a: V, c: V, r: number, k: RGB) => sweep(b, [a, c], circleSec(r, 4), () => k, { up: Math.abs(c[1] - a[1]) > Math.abs(c[0] - a[0]) + Math.abs(c[2] - a[2]) ? [1, 0, 0] : [0, 1, 0], round: 0.3 });
const ball = (b: Builder, x: number, y: number, z: number, r: number, h: number, c: RGB, lod: number) => blob(b, [x, y, z], [r, h, r], () => c, { rows: 2, cols: lod ? 4 : 6 });
/** A printed pad under a cluster, so it reads as placed. */
const pad = (b: Builder, rx: number, rz: number) => box(b, 0, 0, 0, rx * 2, 0.016, rz * 2, col(0xa89a8c));

function rover(b: Builder, v: number, lod: number): void {
  // (far off one roller per axle reads as the two wheels)
  for (const x of [-0.11, 0, 0.11]) for (const z of lod ? [0] : [-0.085, 0.085]) sweep(b, [[x, 0.04, z - (lod ? 0.1 : 0.022)], [x, 0.04, z + (lod ? 0.1 : 0.022)]], circleSec(0.042, lod ? 5 : 9), () => dark, { up: [0, 1, 0], round: 0.4, full: true });
  box(b, 0, 0.065, 0, 0.3, 0.055, 0.14, white);
  box(b, 0.07, 0.115, 0, 0.11, 0.07, 0.12, v ? orange : alu);
  box(b, 0.128, 0.135, 0, 0.012, 0.035, 0.095, panel);
  box(b, -0.08, 0.118, 0, 0.12, 0.014, 0.17, panel);
  if (lod) return;
  rod(b, [-0.13, 0.12, 0.05], [-0.13, 0.27, 0.05], 0.006, alu);
  ball(b, -0.13, 0.275, 0.05, 0.016, 0.016, red, lod);
}
function solarRow(b: Builder, _v: number, lod: number): void {
  for (const x of [-0.11, 0.09]) {
    rod(b, [x, 0, 0], [x, 0.14, 0], 0.014, alu);
    beam(b, [x - 0.085, 0.18, 0], [x + 0.085, 0.18, 0], 0.15, 0.016, 0.005, () => panel, { up: [0, 0.55, 0.83] });
    if (!lod) beam(b, [x - 0.092, 0.17, -0.006], [x + 0.092, 0.17, -0.006], 0.168, 0.012, 0.003, () => alu, { up: [0, 0.55, 0.83] });
  }
}
function beacon(b: Builder, _v: number, lod: number): void {
  rod(b, [0, 0, 0], [0, 0.13, 0], 0.012, alu);
  ball(b, 0, 0.14, 0, 0.024, 0.022, orange, lod);
}
/** Three masts of different heights, each with a dish or a cross of arms, and their cabinet. */
function antennas(b: Builder, v: number, lod: number): void {
  pad(b, 0.3, 0.2);
  for (const [i, x, z, h] of [[0, -0.2, -0.05, 0.62], [1, 0.02, 0.06, 0.44], [2, 0.21, -0.04, 0.3]] as const) {
    rod(b, [x, 0, z], [x, h, z], 0.014, alu);
    if ((i + v) % 3 === 0) { for (const [f, w] of [[0.7, 0.07], [0.9, 0.045]] as const) rod(b, [x - w, h * f, z], [x + w, h * f, z], 0.007, alu); ball(b, x, h + 0.02, z, 0.022, 0.022, red, lod); }
    else {
      blob(b, [x, h + 0.02, z + 0.02], [0.095, 0.085, 0.028], (j) => mulc(white, j ? 0.86 : 1), { rows: 2, cols: lod ? 6 : 10 });
      rod(b, [x, h + 0.02, z + 0.02], [x, h + 0.05, z + 0.09], 0.006, orange);
    }
  }
  box(b, 0.2, 0.016, 0.12, 0.11, 0.09, 0.07, aluD);
}
function cargo(b: Builder, v: number, lod: number): void {
  pad(b, 0.3, 0.19);
  const cols = [white, orange, alu, aluD];
  for (const [i, x, y, z] of [[0, -0.17, 0, -0.04], [1, 0, 0, -0.05], [2, 0.17, 0, -0.02], [3, -0.09, 0.13, -0.045], [0, -0.08, 0, 0.12]].slice(0, lod ? 3 : 5) as [number, number, number, number][]) {
    const c = cols[(i + v) % 4]!;
    box(b, x, 0.016 + y, z, 0.15, 0.13, 0.13, c);
    if (!lod) box(b, x, 0.016 + y + 0.055, z, 0.154, 0.022, 0.134, dark);
  }
}
/** A rack of sample tubes beside sealed boxes. */
function samples(b: Builder, v: number, lod: number): void {
  pad(b, 0.28, 0.16);
  for (const x of [-0.22, 0.04]) rod(b, [x, 0, 0], [x, 0.15, 0], 0.012, aluD);
  box(b, -0.09, 0.09, 0, 0.3, 0.018, 0.1, alu);
  for (let i = 0; i < (lod ? 3 : 6); i++) { const x = -0.2 + i * (lod ? 0.11 : 0.045); rod(b, [x, 0.1, 0], [x, 0.19, 0], 0.016, [orange, white, col(0x6fc0dc)][(i + v) % 3]!); }
  box(b, 0.17, 0.016, -0.03, 0.12, 0.08, 0.12, white);
  box(b, 0.17, 0.096, -0.03, 0.09, 0.05, 0.09, orange);
}
/** A drill rig: a braced tripod derrick over a bore with its spoil heap and pipe stock. */
function drill(b: Builder, _v: number, lod: number): void {
  blob(b, [0.14, 0.01, 0.06], [0.13, 0.07, 0.12], (i) => mulc(spoil, 1.1 - 0.1 * i), { rows: 3, cols: lod ? 6 : 9 });
  const top: V = [-0.06, 0.52, 0];
  for (const a of [0.5, 2.6, 4.7]) rod(b, [-0.06 + Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17], top, 0.013, orange);
  rod(b, [-0.06, 0.02, 0], [-0.06, 0.5, 0], 0.012, alu);
  box(b, -0.06, 0.24, 0, 0.09, 0.09, 0.09, white);
  ball(b, top[0], top[1] + 0.015, top[2], 0.025, 0.022, red, lod);
  if (!lod) for (let i = 0; i < 3; i++) rod(b, [-0.04, 0.022 + 0.0 * i, -0.19 + i * 0.035], [0.22, 0.022, -0.19 + i * 0.035], 0.012, aluD);
}
function drums(b: Builder, v: number, lod: number): void {
  for (const [i, x, z] of [[0, -0.07, 0], [1, 0.07, -0.02], [2, 0, 0.1]] as const) {
    sweep(b, [[x, 0, z], [x, 0.14, z]], circleSec(0.058, lod ? 6 : 9), () => ((i + v) % 3 ? white : orange), { up: [1, 0, 0], round: 0.5, full: true });
    if (!lod) sweep(b, [[x, 0.06, z], [x, 0.085, z]], circleSec(0.062, 9), () => aluD, { up: [1, 0, 0], round: 0.3 });
  }
}
function rocks(b: Builder, v: number, lod: number): void {
  for (let i = 0; i < 3; i++) { const r = 0.085 - i * 0.022, a = i * 2.3 + v; blob(b, [i ? Math.cos(a) * 0.11 : 0, r * 0.3, i ? Math.sin(a) * 0.09 : 0], [r, r * 0.7, r * 0.9], (j) => mulc(rock, 1.2 - 0.1 * j + 0.1 * rnd(i, v)), { rows: lod ? 2 : 3, cols: lod ? 5 : 7, rot: a }); }
}

const none = [rock, rock, rock] as const;
//                               rover solar beacon antennas cargo drums samples drill rocks
export const YARDS: YardStyle = {
  greens: [none], blooms: [], rock: 0x6a4636, home: [14, 10, 0, 8, 16, 8, 10, 4, 4], open: [10, 14, 0, 18, 12, 4, 6, 10, 4], groves: 0,
  bare: 0.68, clusters: { home: 2, open: 3, scale: 1.3 },
  own: { [YARD.bush]: rover, [YARD.flowers]: solarRow, [YARD.tuft]: beacon, [YARD.hedge]: antennas, [YARD.fence]: cargo, [YARD.store]: drums, [YARD.bed]: samples, [YARD.stones]: drill, [YARD.rock]: rocks },
};
