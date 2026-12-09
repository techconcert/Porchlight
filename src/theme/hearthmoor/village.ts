// Hearthmoor village dressing (R10 #151, HM-D06): an undershot waterwheel for the mills (a house beside a river) and the stones of cobbled lane junctions.
// Local frame of the wheel: the axle runs along x, the wheel turns in the y-z plane, +z points into the river; the origin is the axle centre (the render module seats it).
import { Builder, V, col, mulc, mixc, rnd, circleSec, roundRect, sweep, blob, beam } from '../geo';
import type { VillageKit } from '../kits';

const oak = col(0x7a5234), oakD = col(0x5a3e2b), oakL = col(0x93663f), iron = col(0x4a423a), plank = col(0x8d6a45), weather = col(0x6b5a48);
const stones = [col(0x8a8478), col(0x9a9488), col(0x7d786c), col(0xa39786)], foam = col(0xeef3f0), thatch = col(0xb08a3c);
// World units, one scale. Local frame: the wall faces +z (into the river), the origin is on the wall surface at axle height, y up, x along the wall.
// The wheel stands beside the wall with its axle running into it (turns in the x-y plane about the z axis).
const R = 0.4, W = 0.075, ZW = 0.2, GROUND = -0.12, WATER = GROUND - 0.14;

/** The turning part: two rims, eight spokes a side, paddle boards between the rims, the hub and the axle. */
function wheel(b: Builder, lod: number): void {
  const n = lod ? 5 : 8, seg = lod ? 14 : 24;
  for (const sz of [ZW - W, ZW + W]) {
    const ring: V[] = Array.from({ length: seg + 1 }, (_, i) => { const a = (i / seg) * Math.PI * 2; return [Math.cos(a) * R, Math.sin(a) * R, sz] as V; });
    sweep(b, ring, circleSec(0.017, lod ? 4 : 6), (t) => mulc(oak, 0.92 + 0.12 * rnd(Math.round(t * seg), 4)), { up: [0, 0, 1], round: 0.5 });
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + 0.2; beam(b, [0, 0, sz], [Math.cos(a) * R, Math.sin(a) * R, sz], 0.02, 0.016, 0.006, () => oakD, { up: [0, 0, 1] }); }
  }
  const pads = lod ? 12 : 20;
  for (let k = 0; k < pads; k++) {
    const a = (k / pads) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    // a paddle board: radial, as wide as the wheel, standing out past the rims; up = tangent so the board is wide along z
    beam(b, [c * (R - 0.07), s * (R - 0.07), ZW], [c * (R + 0.03), s * (R + 0.03), ZW], W * 2 + 0.02, 0.016, 0.005, (_t, m) => mulc(mixc(oakL, oak, 0.4 + 0.3 * rnd(k, 5)), m % 4 === 3 ? 0.8 : 1), { up: [-s, c, 0] });
  }
  blob(b, [0, 0, ZW], [0.05, 0.05, W + 0.03], () => iron, { rows: 3, cols: 8 });
  beam(b, [0, 0, -0.01], [0, 0, ZW + 0.17], 0.04, 0.04, 0.014, () => oakD, { up: [0, 1, 0] }); // the axle, into the wall and out to the pier
}

const stone = (b: Builder, c: V, r: V, k: number) => blob(b, c, r, () => mulc(stones[Math.floor(rnd(k, 3) * stones.length)]!, 0.9 + 0.2 * rnd(k, 8)), { rows: 3, cols: 7, rot: rnd(k, 1) * 3 });

/** The standing part: bearing block on the wall, outer post on a stone pier, a plank lean-to over the wheel, a mill-stone course along the wall, a plank sack hatch and the foam where the paddles dip. */
function frame(b: Builder, lod: number): void {
  // bearing block: a timber block on the wall the axle runs through, with an iron strap
  beam(b, [0, 0, -0.02], [0, 0, 0.07], 0.17, 0.14, 0.035, () => oakD, { up: [0, 1, 0] });
  blob(b, [0, 0, 0.075], [0.045, 0.045, 0.02], () => iron, { rows: 2, cols: 6 });
  // the outer bearing: a stone pier in the river bed carrying a timber post and a capped cradle for the axle
  const pz = ZW + W + 0.1;
  for (let k = 0; k < 4; k++) {
    const y = WATER - 0.08 + k * 0.075, w = 0.17 - k * 0.012;
    for (const [dx, dw] of [[-0.5, 0.55], [0.5, 0.45]] as const) beam(b, [dx * w * 0.5 - dw * w * 0.5 + 0.004, y, pz + (k & 1 ? 0.01 : -0.008)], [dx * w * 0.5 + dw * w * 0.5 - 0.004, y, pz + (k & 1 ? 0.01 : -0.008)], 0.14 - k * 0.01, 0.07, 0.024, () => mulc(stones[(k + (dx > 0 ? 1 : 0)) % stones.length]!, 0.9 + 0.2 * rnd(k, dx > 0 ? 1 : 2)), { up: [0, 1, 0] });
  }
  beam(b, [0, -0.09, pz], [0, 0.04, pz], 0.08, 0.065, 0.024, (t) => mulc(oakD, 0.85 + 0.3 * t), { up: [0, 0, 1] }); // the cradle block the axle ends in
  blob(b, [0, 0.04, pz], [0.05, 0.016, 0.04], () => iron, { rows: 2, cols: 6 });
  // lean-to over the wheel: a shallow plank roof out from under the eave, two posts, a thatch-coloured lip
  const ry = 0.55, rz = ZW + W + 0.14, ye = 0.46, px = R + 0.08;
  beam(b, [0, ry, -0.02], [0, ye, rz], px * 2 + 0.1, 0.042, 0.016, (t, m) => mulc(mixc(plank, thatch, 0.55), 0.85 + 0.2 * t + 0.05 * (m % 3)), { up: [0, 0, 1] });
  beam(b, [-px - 0.04, ye - 0.015, rz + 0.01], [px + 0.04, ye - 0.015, rz + 0.01], 0.04, 0.05, 0.018, () => mulc(thatch, 0.78), { up: [0, 1, 0] });
  for (const sx of [-px, px]) {
    beam(b, [sx, WATER - 0.14, rz - 0.03], [sx, ye - 0.02, rz - 0.03], 0.05, 0.05, 0.018, (t) => mulc(oakD, 0.85 + 0.3 * t), { up: [0, 0, 1] });
    for (let k = 0; k < 2; k++) stone(b, [sx, WATER - 0.07 + k * 0.05, rz - 0.03], [0.062 - k * 0.012, 0.045, 0.062 - k * 0.012], 40 + k + (sx > 0 ? 5 : 0));
    beam(b, [sx, ye - 0.1, rz - 0.03], [sx, ye - 0.02, 0.02], 0.03, 0.03, 0.012, () => oak, { up: [1, 0, 0] }); // a brace back to the wall
  }
  // stone course along the foot of the wall: two rows of rough dressed stones in running bond, taller than the cottage footing and standing down to the bank ledge
  const hl = 0.66;
  for (let row = 0; row < 2; row++) {
    let x = -hl - 0.05 * row;
    for (let k = 0; x < hl + 0.05 * (1 - row) - 0.06 && k < 12; k++) {
      const len = Math.min(0.2 + 0.1 * rnd(k, row + 2), hl + 0.1 - x), y = GROUND - 0.045 + row * 0.115 + 0.055, tone = mulc(stones[Math.floor(rnd(k, row + 11) * stones.length)]!, 0.88 + 0.22 * rnd(k, row + 5));
      beam(b, [x + 0.012, y, 0.025], [x + len - 0.012, y, 0.025], 0.065, 0.108 - row * 0.012, 0.024, () => tone, { up: [0, 1, 0] });
      x += len;
    }
  }
  // sack hatch: board-clad panel with a plank lintel and a brace, to the right of the wheel
  const hx = px + 0.19;
  beam(b, [hx, GROUND + 0.2, 0.012], [hx, GROUND + 0.58, 0.012], 0.27, 0.03, 0.012, (t, m) => mulc(plank, 0.8 + 0.25 * rnd(m, 2) + 0.1 * t), { up: [0, 0, 1] });
  for (const dx of [-0.045, 0.045]) beam(b, [hx + dx, GROUND + 0.2, 0.03], [hx + dx, GROUND + 0.58, 0.03], 0.012, 0.012, 0.005, () => weather, { up: [0, 0, 1] });
  beam(b, [hx - 0.15, GROUND + 0.6, 0.02], [hx + 0.15, GROUND + 0.6, 0.02], 0.045, 0.045, 0.016, () => oakD, { up: [0, 1, 0] });
  if (!lod) beam(b, [hx - 0.1, GROUND + 0.23, 0.035], [hx + 0.1, GROUND + 0.55, 0.035], 0.028, 0.012, 0.005, () => oakD, { up: [0, 0, 1] });
  // foam and a ripple ring where the paddles dip
  const fy = WATER + 0.008, half = Math.sqrt(R * R - (WATER ** 2)) , fring = (rx: number, rz: number, cz: number, w: number, k: number) => {
    const path: V[] = Array.from({ length: 21 }, (_, i) => { const a = (i / 20) * Math.PI * 2, j = 1 + 0.08 * Math.sin(a * 5 + k); return [Math.cos(a) * rx * j, fy, cz + Math.sin(a) * rz * j] as V; });
    sweep(b, path, roundRect(w, 0.008, 0.003, 0), (t) => mulc(foam, 0.92 + 0.08 * Math.sin(t * 40)), { up: [0, 1, 0], round: 0.2 });
  };
  fring(half + 0.07, W + 0.1, ZW, 0.035, 1);
  if (!lod) fring(half + 0.17, W + 0.2, ZW + 0.02, 0.022, 3);
}

export const village: VillageKit = {
  wheel, frame, wheelR: R, axleY: -GROUND,
  cobble: [col(0x9a9488), col(0x8a8478), col(0xa8a090), col(0x7d786c), col(0xa39786)],
  cobbleRadius: 1.0,
  smoke: { color: 0xc2b8a8, base: 0.85 },
};
