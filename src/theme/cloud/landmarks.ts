// Cloudrest landmarks (#165): a balloon mooring (a round timber stage on a stone footing, a great striped envelope with its basket held down to brass cleats, a slate-roofed winch house beside it)
// and a timber weather windmill. Local frame: origin at the foot, +y up, the house and the sails face +z. About 4.4 units to the top of the balloon (a cottage floor is 0.45).
import { Builder, V, beam, blob, circleSec, col, mulc, sweep } from '../geo';

const brass = col(0xb5893a), timber = col(0x7a5230), plank = col(0xb89868), slate = col(0x4a5561), cream = col(0xf4eedc), stone = col(0xa8a69e), door = col(0x4a7a58), canvas = col(0xe9dcc0), rope = col(0xc9a66b), coral = col(0xd27a66), dusk = col(0x8ca2b6);

/** Build at k times the size (the landmarks tower over the village). */
function scaled(b: Builder, k: number, fn: () => void): void {
  const old = b.xf;
  b.xf = (p) => old([p[0] * k, p[1] * k, p[2] * k]);
  try { fn(); } finally { b.xf = old; }
}
/** Balloon mooring with its winch house; `lod` 1 drops the rail and the ropes' fittings. */
export const mooring = (b: Builder, lod = 0): void => scaled(b, 2, () => mooringAt(b, lod));
export const windmill = (b: Builder, lod = 0): void => scaled(b, 1.8, () => millAt(b, lod));
function mooringAt(b: Builder, lod: number): void {
  // the stage: a stone footing under a round plank deck with a low rail
  blob(b, [0, 0.04, 0], [0.56, 0.12, 0.56], () => mulc(stone, 0.95), { rows: 3, cols: 14 });
  sweep(b, [[0, 0.1, 0], [0, 0.17, 0]], circleSec(0.48, 16), (_t, m) => mulc(plank, 0.88 + 0.14 * (m % 2)), { up: [1, 0, 0], round: 0.4 });
  if (!lod) for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; beam(b, [Math.cos(a) * 0.45, 0.17, Math.sin(a) * 0.45], [Math.cos(a) * 0.45, 0.28, Math.sin(a) * 0.45], 0.022, 0.022, 0.006, () => timber); }
  // the basket, standing clear of the deck, and the envelope above it in coral and cream gores, gathered to a neck over the burner
  sweep(b, [[0, 0.34, 0], [0, 0.56, 0]], circleSec(0.14, 10), (t, m) => mulc(timber, 0.9 + 0.25 * (m % 2) + 0.15 * t), { up: [1, 0, 0], round: 0.5, scale: (t) => 0.82 + 0.18 * t });
  const y = 1.56, r = 0.64, n = lod ? 10 : 16;
  blob(b, [0, y, 0], [r, r * 1.06, r], (_i, j) => (j % 2 ? canvas : j % 4 ? dusk : coral), { rows: lod ? 6 : 10, cols: n });
  sweep(b, [[0, y - r * 1.18, 0], [0, y - r * 0.9, 0]], circleSec(0.3, n), () => coral, { up: [1, 0, 0], round: 0.2, scale: (t) => 0.36 + 0.7 * t });
  blob(b, [0, y + r * 1.06, 0], [0.09, 0.04, 0.09], () => brass, { rows: 2, cols: 8 });
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + (k * Math.PI) / 2, x = Math.cos(a), z = Math.sin(a);
    sweep(b, [[x * 0.11, 0.55, z * 0.11], [x * 0.14, y - r * 1.05, z * 0.14]], circleSec(0.007, 3), () => rope, { up: [0, 1, 0] });
    // mooring lines from the flank of the envelope down to cleats at the rim of the stage
    sweep(b, [[x * r * 0.86, y - r * 0.52, z * r * 0.86], [x * 0.53, 0.17, z * 0.53]], circleSec(0.009, 3), () => rope, { up: [0, 1, 0] });
    blob(b, [x * 0.53, 0.18, z * 0.53], [0.03, 0.035, 0.03], () => brass, { rows: 2, cols: 6 });
  }
  // winch house at the foot: whitewashed box, steep slate roof, green door, a coil of rope
  const hx = 0.86, hz = 0.1;
  beam(b, [hx - 0.2, 0.15, hz], [hx + 0.2, 0.15, hz], 0.3, 0.3, 0.04, (_t, m) => mulc(cream, 0.94 + 0.05 * (m % 2)), { up: [0, 0, 1] });
  // one smooth rounded gable roof (a prism along the ridge, soft eaves), no crossed slabs
  sweep(b, [[hx - 0.28, 0.33, hz], [hx + 0.28, 0.33, hz]], [[0.25, 0], [0.235, 0.035], [0.17, 0.1], [0.085, 0.16], [0, 0.185], [-0.085, 0.16], [-0.17, 0.1], [-0.235, 0.035], [-0.25, 0]], (_t, m) => mulc(slate, 1.2 + 0.12 * Math.sin(m)), { up: [0, 1, 0], round: 0.5 });
  // door and winch drum
  beam(b, [hx - 0.04, 0.1, hz + 0.152], [hx - 0.04, 0.2, hz + 0.152], 0.08, 0.02, 0.008, () => door, { up: [0, 0, 1] });
  sweep(b, [[hx + 0.12, 0.1, hz + 0.18], [hx + 0.12, 0.1, hz + 0.26]], circleSec(0.045, 8), () => timber, { up: [0, 1, 0], round: 0.5 });
  sweep(b, [[hx + 0.12, 0.1, hz + 0.27], [0.5, 0.05, 0.3], [0.4, 0.17, 0.2]], circleSec(0.008, 4), () => rope, { up: [0, 1, 0] });
}

/** Timber weather windmill: a tapering eight-sided plank tower on a stone base, a pitched cap, and four sails of canvas on lattice arms. */
function millAt(b: Builder, lod: number): void {
  const Ht = 1.5;
  blob(b, [0, 0.03, 0], [0.34, 0.08, 0.34], () => mulc(stone, 0.95), { rows: 3, cols: 12 });
  sweep(b, [[0, 0.04, 0], [0, 0.4, 0]], circleSec(0.3, 8), (_t, m) => mulc(stone, 0.88 + 0.1 * (m % 2)), { up: [1, 0, 0], round: 0.1, scale: (t) => 1 - 0.1 * t });
  sweep(b, [[0, 0.4, 0], [0, Ht, 0]], circleSec(0.27, 8), (t, m) => mulc(timber, 0.85 + 0.2 * (m % 2) + 0.1 * t), { up: [1, 0, 0], round: 0.1, scale: (t) => 1 - 0.38 * t });
  sweep(b, [[0, Ht - 0.02, 0], [0, Ht + 0.3, 0]], circleSec(0.19, 8), (t) => mulc(slate, 0.9 + 0.15 * t), { up: [1, 0, 0], round: 0.3, scale: (t) => 1.25 - 1.1 * t });
  beam(b, [-0.03, 0.04, 0.27], [0.03, 0.3, 0.27], 0.12, 0.02, 0.008, () => door, { up: [0, 0, 1] });
  // sails: hub on the cap facing +z, four lattice arms with a canvas blade each
  const hy = Ht + 0.08, hz = 0.2, L = 1.0;
  blob(b, [0, hy, hz], [0.045, 0.045, 0.05], () => brass, { rows: 3, cols: 8 });
  if (lod) return;
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + (k * Math.PI) / 2, dx = Math.cos(a), dy = Math.sin(a), px = -dy, py = dx;
    beam(b, [0, hy, hz + 0.03], [dx * L, hy + dy * L, hz + 0.03], 0.022, 0.022, 0.006, () => timber);
    const o: V = [dx * 0.2 + px * 0.0, hy + dy * 0.2, hz + 0.03];
    beam(b, [o[0] + px * 0.0 + dx * 0.0, o[1], o[2]], [dx * L, hy + dy * L, o[2]], 0.01, 0.01, 0.003, () => timber);
    beam(b, [dx * 0.25 + px * 0.13, hy + dy * 0.25 + py * 0.13, hz + 0.045], [dx * (L - 0.05) + px * 0.13, hy + dy * (L - 0.05) + py * 0.13, hz + 0.045], 0.012, 0.012, 0.004, () => timber);
    beam(b, [dx * 0.3 + px * 0.065, hy + dy * 0.3 + py * 0.065, hz + 0.04], [dx * (L - 0.05) + px * 0.065, hy + dy * (L - 0.05) + py * 0.065, hz + 0.04], 0.126, 0.016, 0.004, (t) => mulc(canvas, 0.9 + 0.1 * t), { up: [0, 0, 1] });
  }
}

/** A fog net (the mountain water harvester): two timber posts, a fine mesh panel stretched between them (a frame, vertical and horizontal cords, a sagging hem) and a trough under it with a spout. About 0.9 wide. */
export const fogNet = (b: Builder, _lod = 0): void => {
  const w = 0.9, h = 0.75, y0 = 0.28;
  for (const x of [-w / 2, w / 2]) sweep(b, [[x, 0, 0], [x, y0 + h + 0.12, 0]], circleSec(0.032, 6), () => timber, { up: [0, 0, 1], round: 0.4 });
  beam(b, [-w / 2, y0 + h, 0], [w / 2, y0 + h, 0], 0.025, 0.025, 0.004, () => plank);
  beam(b, [-w / 2, y0, 0], [w / 2, y0 + 0.005, 0], 0.025, 0.025, 0.004, () => plank);
  for (let i = 1; i < 12; i++) beam(b, [-w / 2 + (w * i) / 12, y0 + h, 0.004], [-w / 2 + (w * i) / 12, y0 + 0.02, 0.004], 0.006, 0.006, 0.004, () => cream);
  for (let j = 1; j < 9; j++) { const y = y0 + (h * j) / 9; beam(b, [-w / 2, y, -0.004], [w / 2, y - 0.012, -0.004], 0.006, 0.006, 0.004, () => cream); }
  beam(b, [-w / 2 - 0.02, y0 - 0.07, 0.02], [w / 2 + 0.02, y0 - 0.1, 0.02], 0.1, 0.06, 0.004, () => timber);
  blob(b, [w / 2 + 0.05, y0 - 0.14, 0.02], [0.03, 0.02, 0.03], () => brass, { rows: 2, cols: 6 });
};
