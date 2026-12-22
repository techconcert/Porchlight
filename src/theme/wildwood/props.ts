// Wildwood props (R13 #169 #173 first pass): nothing human. The forest floor takes the place of gardens: ferns, mossy logs, stumps and rocks; a trodden earth patch for the paths; a rock pool for the pond and fountain;
// fireflies (a night glow shell over every tree) instead of lamps. The engine places no lamps, wall decor, strings, stalls or boxes (`wild`). Trees are the Bay's oak, birch and spruce.
import { Builder, col, rnd, sweep, mulc, blob } from '../geo';
import type { PropKit } from '../types';
import { tones } from '../foliage';
import { bayTheme } from '../bay';
import { coatsRGB } from './palette';

const bayProps = bayTheme.props;
const rock = col(0x9a9488), earth = col(0x7a5c3c);

import { forest } from './forest';
import { tree, treeGlow, TREE_VARIANTS } from './trees';
import { fern, tuft, blossoms, bush, boulder, log, stump, floorBit, mushrooms } from './flora';
import { YARD } from '../yard';
const ferns = (b: Builder, x: number, z: number, n: number, seed: number, spread = 0.35, far = false): void => { for (let k = 0; k < (n <= 4 ? 1 : 2); k++) floorBit(b, x + (rnd(seed, k, 3) - 0.5) * spread * 2, z + (rnd(seed, k, 4) - 0.5) * spread * 2, seed + k * 7 + 1, far ? 2 : 0); };
const forestFloor = (b: Builder, x: number, z: number, w: number, d: number, lod = 0): void => { bush(b, x - w * 0.2, z, 0.17, 3, lod, 1); if (!lod) bush(b, x + w * 0.28, z + d * 0.2, 0.12, 5, lod, 2); fern(b, x + w * 0.05, z - d * 0.3, 1, 5, lod); if (!lod) mushrooms(b, x, z - d * 0.2, 3, 7); };
const none = (): void => {};
const rockPool = (b: Builder, w: Builder): void => { blob(b, [0, 0.012, 0], [0.34, 0.02, 0.3], () => rock, { rows: 2, cols: 12 }); blob(w, [0, 0.026, 0], [0.26, 0.004, 0.22], () => col(0x6a9a90), { rows: 2, cols: 12 }); boulder(b, 0.3, 0.1, 0.07, 0, 3); boulder(b, -0.26, -0.16, 0.06, 0, 5); };
const pathStrip = (b: Builder): void => { sweep(b, [[-0.5, 0.004, 0], [0.5, 0.004, 0]], [[-0.07, 0], [-0.05, 0.01], [0.05, 0.01], [0.07, 0]], (t) => mulc(earth, 0.9 + 0.12 * Math.sin(t * 31)), { up: [0, 1, 0], round: 0.2 }); };
const pathRound = (b: Builder): void => { blob(b, [0, 0.003, 0], [0.22, 0.01, 0.22], (i) => mulc(earth, 0.9 + 0.1 * (i % 2)), { rows: 2, cols: 10 }); };

export const props: PropKit = {
  ...bayProps,
  wild: true,
  dress: forest,
  //                       bush flowers tuft hedge fence store bed stones rock
  yard: {
    greens: [tones(0x1f3f2a, 0x44702f, 0x86a846), tones(0x2c3c24, 0x5c6e30, 0x9ca84a)], blooms: [0xc03a52, 0xf4eaf0, 0x9c88dc], rock: 0x8e8a7e, groves: 0,
    //     bush flowers tuft log ferns mushrooms glade stones boulder branch
    home: [16, 7, 14, 4, 26, 8, 8, 0, 8, 0], open: [16, 7, 14, 4, 26, 8, 8, 0, 8, 0],
    // the forest floor in place of the yard's hedges, fences and crates
    own: {
      [YARD.tuft]: (b, v, lod) => { tuft(b, 0, 0, 1.5, v + 3, lod * 2); tuft(b, 0.11, 0.06, 1.1, v + 5, lod * 2); if (!lod) tuft(b, -0.09, 0.09, 0.9, v + 8, 1); },
      [YARD.hedge]: (b, v, lod) => { log(b, 0, 0, 0.62, lod * 2, v + 2); fern(b, -0.2, 0.13, 0.9, v + 4, lod * 2); if (!lod) mushrooms(b, 0.18, 0.11, 3, v + 6); },
      [YARD.fence]: (b, v, lod) => { fern(b, 0, 0, 1.5, v + 1, lod * 2); fern(b, 0.24, 0.08, 1.0, v + 7, lod * 2); if (!lod) fern(b, -0.2, 0.1, 0.8, v + 9, 1); },
      [YARD.store]: (b, v, lod) => { mushrooms(b, 0, 0, lod ? 3 : 6, v + 2, lod); mushrooms(b, 0.13, 0.09, lod ? 2 : 3, v + 5, lod); if (!lod) fern(b, -0.16, -0.05, 0.8, v + 3, 1); },
      [YARD.bed]: (b, v, lod) => { blossoms(b, 0, 0, 1.5, v + 1, lod * 2); blossoms(b, 0.2, 0.09, 1.2, v + 4, lod * 2); blossoms(b, -0.17, 0.12, 1.3, v + 2, lod * 2); if (!lod) blossoms(b, 0.05, -0.18, 1.1, v + 6, 1); },
      [YARD.rock]: (b, v, lod) => { boulder(b, 0, 0, 0.13, lod * 2, v * 3 + 2); if (!lod) fern(b, 0.18, -0.06, 0.8, v + 3, 1); },
    },
  },
  groundShade: 0x14240c,
  coats: coatsRGB,
  tree, treeGlow, treeVariants: TREE_VARIANTS, lamp: (_b, _g, x, z) => [x, 0, z], fence: none, barrel: (b, x, z, lod = 0) => stump(b, x, z, lod, Math.abs(Math.round(x * 50))), crate: (b, x, _y, z, s) => boulder(b, x, z, s * 0.4, 0, Math.abs(Math.round(x * 30))), vegBed: forestFloor, flowers: ferns,
  bench: (b, x, z, lod = 0) => log(b, x, z, 0.4, lod, 2), pathStrip, pathRound, pond: rockPool, fountain: rockPool, hitch: none,
};
