// Hearthmoor village dressing (R10 #151, HM-D06): an undershot waterwheel for the mills (a house beside a river) and the stones of cobbled lane junctions.
// Local frame of the wheel: the axle runs along x, the wheel turns in the y-z plane, +z points into the river; the origin is the axle centre (the render module seats it).
import { Builder, V, col, mulc, mixc, rnd, circleSec, sweep, blob, beam } from '../geo';
import type { VillageKit } from '../kits';

const oak = col(0x7a5234), oakD = col(0x5a3e2b), oakL = col(0x93663f), iron = col(0x4a423a);
const R = 0.34, W = 0.085;

/** The turning part: two rims, eight spokes a side, paddle boards between the rims, the hub and axle. */
function wheel(b: Builder, lod: number): void {
  const n = lod ? 5 : 8;
  for (const sx of [-W, W]) {
    const ring: V[] = Array.from({ length: (lod ? 12 : 20) + 1 }, (_, i) => { const a = (i / (lod ? 12 : 20)) * Math.PI * 2; return [sx, Math.cos(a) * R, Math.sin(a) * R] as V; });
    sweep(b, ring, circleSec(0.017, lod ? 4 : 6), (t) => mulc(oak, 0.92 + 0.12 * rnd(Math.round(t * 20), 4)), { up: [1, 0, 0], round: 0.5 });
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + 0.2; beam(b, [sx, 0, 0], [sx, Math.cos(a) * R, Math.sin(a) * R], 0.02, 0.016, 0.006, () => oakD, { up: [1, 0, 0] }); }
  }
  const pads = lod ? 10 : 14;
  for (let k = 0; k < pads; k++) {
    const a = (k / pads) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    // a board: radial, standing out a little past the rims' outer edge
    beam(b, [0, c * (R - 0.06), s * (R - 0.06)], [0, c * (R + 0.035), s * (R + 0.035)], W * 2 + 0.02, 0.016, 0.005, (_t, m) => mulc(mixc(oakL, oak, 0.4 + 0.3 * rnd(k, 5)), m % 4 === 3 ? 0.8 : 1), { up: [0, c, -s] });
  }
  blob(b, [0, 0, 0], [W + 0.03, 0.05, 0.05], () => iron, { rows: 3, cols: 8, rot: 0 });
  beam(b, [-0.2, 0, 0], [0.2, 0, 0], 0.03, 0.03, 0.01, () => oakD, { up: [0, 1, 0] });
}

/** The standing part: two bearing posts in the river bed with iron caps, a cross beam, a short pawl board. The water is at y about -0.14 below the ground, the axle about 0.12 above. */
function frame(b: Builder, lod: number): void {
  for (const sx of [-0.2, 0.2]) {
    beam(b, [sx, -0.3, 0], [sx, 0.1, 0], 0.045, 0.045, 0.014, (t) => mulc(oakD, 0.85 + 0.3 * t), { up: [0, 0, 1] });
    blob(b, [sx, 0.12, 0], [0.03, 0.03, 0.03], () => iron, { rows: 2, cols: lod ? 5 : 7 });
    beam(b, [sx, 0.1, -0.3], [sx, 0.1, 0], 0.04, 0.035, 0.012, () => oak, { up: [1, 0, 0] }); // the beam that ties the post back to the wall
  }
  if (!lod) beam(b, [-0.22, 0.17, 0.2], [0.22, 0.17, 0.2], 0.03, 0.02, 0.008, () => oakL, { up: [0, 1, 0] }); // a plank over the race
}

export const village: VillageKit = {
  wheel, frame, wheelR: R, axleY: 0.2,
  cobble: [col(0x9a9488), col(0x8a8478), col(0xa8a090), col(0x7d786c), col(0xa39786)],
  cobbleRadius: 1.0,
};
