// Cloudrest landmarks (#165): a riveted steel-girder mooring mast (Cardington style: a tapering four-legged lattice with a platform and a brass mooring cup at the top) with a slate-roofed winch house at its foot,
// and a timber weather windmill. Local frame: origin at the foot, +y up, the house and the sails face +z. About 3 units tall for the mast (a cottage floor is 0.45).
import { Builder, V, beam, blob, circleSec, col, mulc, sweep } from '../geo';

const steel = col(0x4e5a63), steelL = col(0x7a8690), brass = col(0xb5893a), timber = col(0x7a5230), plank = col(0xb89868), slate = col(0x4a5561), cream = col(0xf4eedc), stone = col(0xa8a69e), door = col(0x4a7a58), canvas = col(0xe9dcc0), rope = col(0xc9a66b), red = col(0xb8402e);
const H = 3.1, R0 = 0.3, R1 = 0.085;
const rad = (z: number) => R0 + (R1 - R0) * z;

/** Build at k times the size (the landmarks tower over the village). */
function scaled(b: Builder, k: number, fn: () => void): void {
  const old = b.xf;
  b.xf = (p) => old([p[0] * k, p[1] * k, p[2] * k]);
  try { fn(); } finally { b.xf = old; }
}
/** Mooring mast with its winch house; `lod` 1 drops the braces and rivets. */
export const mast = (b: Builder, lod = 0): void => scaled(b, 2, () => mastAt(b, lod));
export const windmill = (b: Builder, lod = 0): void => scaled(b, 1.8, () => millAt(b, lod));
function mastAt(b: Builder, lod: number): void {
  const leg = (k: number, z: number): V => { const a = Math.PI / 4 + (k * Math.PI) / 2, r = rad(z); return [Math.cos(a) * r, z * H, Math.sin(a) * r]; };
  // stone footing and four legs
  blob(b, [0, 0.02, 0], [0.5, 0.1, 0.5], () => mulc(stone, 0.95), { rows: 3, cols: 12 });
  for (let k = 0; k < 4; k++) beam(b, leg(k, 0), leg(k, 1), 0.04, 0.04, 0.012, (t) => mulc(steel, 0.9 + 0.2 * t), { up: [0, 1, 0] });
  const levels = lod ? [] : [0.14, 0.3, 0.46, 0.62, 0.78];
  for (const z of levels) for (let k = 0; k < 4; k++) beam(b, leg(k, z), leg((k + 1) % 4, z), 0.02, 0.02, 0.006, () => steelL); // girth rings
  for (let i = 0; i + 1 <= levels.length; i++) {
    const z0 = i === 0 ? 0 : levels[i - 1]!, z1 = levels[i]!;
    for (let k = 0; k < 4; k++) { beam(b, leg(k, z0), leg((k + 1) % 4, z1), 0.014, 0.014, 0.004, () => steelL); beam(b, leg((k + 1) % 4, z0), leg(k, z1), 0.014, 0.014, 0.004, () => steelL); }
  }
  // platform: a deck ring with a rail, and the brass cup on a short stem that the airship's nose locks into
  blob(b, [0, H, 0], [0.19, 0.02, 0.19], () => mulc(plank, 0.95), { rows: 2, cols: 10 });
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; beam(b, [Math.cos(a) * 0.17, H, Math.sin(a) * 0.17], [Math.cos(a) * 0.17, H + 0.1, Math.sin(a) * 0.17], 0.012, 0.012, 0.004, () => steelL); }
  sweep(b, Array.from({ length: 9 }, (_, i) => V3(Math.cos((i / 8) * Math.PI * 2) * 0.17, H + 0.1, Math.sin((i / 8) * Math.PI * 2) * 0.17)), circleSec(0.008, 4), () => steelL, { full: true });
  sweep(b, [[0, H + 0.02, 0], [0, H + 0.2, 0]], circleSec(0.035, 8), () => steel, { up: [1, 0, 0], round: 0.4 });
  sweep(b, [[0, H + 0.2, 0], [0, H + 0.32, 0]], circleSec(0.1, 12), (t) => mulc(brass, 0.85 + 0.3 * t), { up: [1, 0, 0], round: 0.6, scale: (t) => 0.55 + 0.45 * t });
  sweep(b, [[0, H + 0.32, 0], [0, H + 0.6, 0]], circleSec(0.012, 5), () => steel, { up: [1, 0, 0] });
  blob(b, [0, H + 0.62, 0], [0.04, 0.025, 0.04], () => red, { rows: 3, cols: 6 });
  // winch house at the foot: whitewashed box, steep slate roof, green door, a coil of rope
  const hx = 0.62, hz = 0.1;
  beam(b, [hx - 0.2, 0.15, hz], [hx + 0.2, 0.15, hz], 0.3, 0.3, 0.04, (_t, m) => mulc(cream, 0.94 + 0.05 * (m % 2)), { up: [0, 0, 1] });
  beam(b, [hx - 0.25, 0.34, hz], [hx + 0.25, 0.34, hz], 0.4, 0.04, 0.015, () => mulc(slate, 0.95));
  for (const s of [-1, 1]) beam(b, [hx - 0.26, 0.355, hz + s * 0.02], [hx + 0.26, 0.54, hz + s * 0.0], 0.04, 0.02, 0.008, () => slate, { up: [0, 0, 1] });
  beam(b, [hx - 0.25, 0.34, hz], [hx + 0.25, 0.34, hz], 0.36, 0.02, 0.01, () => slate);
  beam(b, [hx - 0.25, 0.4, hz - 0.17], [hx + 0.25, 0.4, hz - 0.17], 0.02, 0.1, 0.008, () => slate);
  // door and winch drum
  beam(b, [hx - 0.04, 0.1, hz + 0.152], [hx - 0.04, 0.2, hz + 0.152], 0.08, 0.02, 0.008, () => door, { up: [0, 0, 1] });
  sweep(b, [[hx + 0.12, 0.1, hz + 0.18], [hx + 0.12, 0.1, hz + 0.26]], circleSec(0.045, 8), () => timber, { up: [0, 1, 0], round: 0.5 });
  sweep(b, [[hx + 0.12, 0.1, hz + 0.27], [0.08, 0.05, 0.3], [0.0, 0.03, 0.1]], circleSec(0.008, 4), () => rope, { up: [0, 1, 0] });
}
const V3 = (x: number, y: number, z: number): V => [x, y, z];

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
