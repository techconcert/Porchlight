// Frostfjord props (R10 #159): the Bay's props with every tree a fir (a tree is a fir whatever the engine asks for; birches come with the terrain features) and the knit coats.
import type { PropKit } from '../types';
import { col, sweep, circleSec, blob, roundRect, mulc, rnd, type V, type Builder } from '../geo';
import { bayTheme } from '../bay';
import { palette } from './palette';
import { decor } from './decor';
import { tree, YARDS } from './trees';

const bay = bayTheme.props;

/** A dark oak cask with two iron hoops (the Bay's are honey-orange and read as pumpkins on the snow). */
function cask(b: Builder, x: number, z: number, lod = 0): void {
  const oak = col(0x5c4632), iron = col(0x2e2d32);
  sweep(b, [[x, 0, z], [x, 0.075, z], [x, 0.15, z]], circleSec(0.058, lod >= 2 ? 5 : lod ? 6 : 9), () => oak, { up: [1, 0, 0], round: 0.25, full: true, scale: (t) => 0.84 + 0.24 * Math.sin(Math.PI * t) });
  if (!lod) for (const y of [0.03, 0.108]) sweep(b, [[x, y, z], [x, y + 0.012, z]], circleSec(0.065, 9), () => iron, { up: [1, 0, 0], round: 0.2 });
}
const chest = (b: Builder, x: number, y: number, z: number, s: number): void => { sweep(b, [[x, y, z], [x, y + s * 0.75, z]], roundRect(s, s * 0.8, s * 0.16, 1), (_t, m) => col(m % 4 === 3 ? 0x4a3828 : 0x6a5238), { up: [1, 0, 0], round: 0.2 }); };

/** A torch on a leaning wooden post with an iron cup and a flame (Viking: no street lamps). Returns the halo position. */
function torch(b: Builder, g: Builder, x: number, z: number): V {
  const wood = col(0x3b2e24), iron = col(0x34333a);
  sweep(b, [[x, -0.01, z], [x, 0.22, z], [x, 0.46, z]], circleSec(0.02, 7), () => wood, { up: [1, 0, 0], round: 0.3, scale: (t) => 1 - 0.25 * t });
  blob(b, [x, 0.47, z], [0.045, 0.03, 0.045], () => iron, { rows: 2, cols: 8 });
  sweep(g, [[x, 0.48, z], [x, 0.58, z]], roundRect(0.05, 0.05, 0.02, 1), () => col(0xffa84a), { up: [0, 0, 1], round: 0.5, scale: (t) => 1 - 0.7 * t });
  return [x, 0.54, z];
}

/** A sled rack in place of a parking bay (the bay frame of render/overlays.ts): two A-frames of crossed poles with a ridge pole, a coil of rope and a spare pair of runners leaning on it. */
function hitch(b: Builder, seed: number): void {
  const oak = col(0x5a4632), oakD = col(0x3b2e24), rope = col(0xb8a37c), zs = -0.1;
  for (const sx of [-0.3, -0.03]) for (const lean of [-1, 1]) {
    sweep(b, [[sx - lean * 0.045, -0.01, zs + lean * 0.03], [sx, 0.17, zs], [sx + lean * 0.03, 0.27, zs - lean * 0.01]], circleSec(0.017, 6), (t) => mulc(oak, 1 - 0.2 * t), { up: [1, 0, 0], round: 0.4 });
  }
  sweep(b, [[-0.34, 0.25, zs], [0.01, 0.25, zs]], circleSec(0.014, 6), () => oakD, { up: [0, 1, 0], round: 0.3 });
  const flip = rnd(seed, 2) < 0.5 ? 1 : -1, cx = 0.22 * flip;
  // a coil of rope on the ground and two spare runners leaning on the rack
  sweep(b, [[cx - 0.05, 0.012, zs + 0.01], [cx + 0.05, 0.012, zs + 0.01]], roundRect(0.05, 0.02, 0.01, 1), () => rope, { up: [0, 1, 0], round: 0.5 });
  for (const dz of [0, 0.03]) sweep(b, [[-0.2, 0.0, zs + 0.05 + dz], [-0.16, 0.12, zs + 0.04 + dz], [-0.1, 0.24, zs + 0.03 + dz]], roundRect(0.008, 0.012, 0.004, 1), () => oak, { up: [0, 0, 1], round: 0.4 });
}

export const props: PropKit = {
  ...bay,
  coats: palette.coats.map(col),
  lamp: torch,
  barrel: cask,
  crate: chest,
  hitch,
  decor,
  tree,
  yard: YARDS,
};
