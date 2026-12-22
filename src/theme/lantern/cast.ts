// Lantern Valley's cast (R14, #206): 18th century Japan and China. Tea seller with a carrying pole, silk merchant in hanfu, lady in kimono and clogs with a paper parasol, rice farmer in a straw cape, carpenter,
// scholar with a scroll, lantern maker, child with a kite.
import { col, mulc, type V } from '../geo';
import type { Character, PersonCtx } from '../people';
import { add, held, hoop, oval, rod, strap, surf } from '../castkit';
import * as hair from '../hairkit';

const INDIGO = col(0x2f4a6e), PLUM = col(0x6e2f56), RED = col(0xc8402a), GOLD = col(0xe0b050), CREAM = col(0xeee6d2), STRAW = col(0xd8c07a), STRAWD = col(0xb0904e), BLACK = col(0x26222a), WOOD = col(0x6a4a30), BAMBOO = col(0xb8a458), SAGE = col(0x7a9a80), PINK = col(0xe58a9a);

/** The crossed collar of a robe, left over right. */
function collar(c: PersonCtx, colour: ReturnType<typeof col>): void {
  if (c.lod > 1) return;
  c.on('body', () => {
    c.tube([surf(c, 0.166, -0.019), surf(c, 0.147, -0.007), surf(c, 0.126, 0.01)], [0.004, 0.004, 0.0034], colour);
    c.tube([surf(c, 0.166, 0.019), surf(c, 0.151, 0.01), surf(c, 0.14, 0.001)], [0.004, 0.004, 0.0034], colour);
  });
}

const teaSeller: Character = {
  name: 'tea seller', kind: 'adult', jobs: ['tea-rows'],
  build: { leg: 0.98, shoulders: 1.06 }, face: { beard: 'stubble', ears: true },
  top: (c) => c.coat(), pants: () => col(0x3a3440), shoes: () => BLACK, hem: () => 0.066, flare: 1.2, cuffWidth: 1.3,
  legBands: () => [[1.2, 2, CREAM]],
  armBands: () => [[1.6, 2, CREAM]],
  trims: () => [[0.097, 0.11, GOLD, 0.003]],
  hair: hair.under,
  dress: (c) => {
    const hr = c.hr, hy = c.headY;
    collar(c, CREAM);
    // a head cloth knotted at the back
    c.shell(1.17, { front: 0.55, side: 0.2, back: -0.15 }, CREAM);
    for (const s of [-1, 1]) c.knot([s * hr * 0.24, hy, -hr * 1.24], [hr * 0.24, hr * 0.12, hr * 0.14], CREAM, 0.55);
    if (c.seated) return;
    c.on('body', () => { // the carrying pole over the shoulders, a tea chest hanging at each end
      c.tube([[-0.118, 0.158, -0.012], [-0.05, 0.172, -0.022], [0.05, 0.172, -0.022], [0.118, 0.158, -0.012]], [0.0045, 0.0055, 0.0055, 0.0045], BAMBOO);
      for (const s of [-1, 1]) {
        const x = s * 0.114;
        for (const dz of [-0.016, 0.016]) c.tube([[x, 0.16, -0.012], [x, 0.108, -0.012 + dz]], [0.0016, 0.0016], CREAM);
        c.ell([x, 0.086, -0.012], [0.024, 0.026, 0.028], col(0x8a2e22), 1, 0.45);
        c.ell([x, 0.112, -0.012], [0.022, 0.006, 0.026], BLACK, 0.7, 0.5);
      }
    });
  },
};
const child: Character = {
  name: 'child', kind: 'kid', face: { brows: 'thin' },
  hair: hair.twinPuffs(0.36, 0.92), hairColour: col(0x221c22),
  top: () => RED, sleeve: () => RED, pants: () => col(0x2f6a62), shoes: () => BLACK, hem: () => 0.066, flare: 1.35, cuffWidth: 1.5,
  armBands: () => [[1.72, 2, GOLD]],
  trims: () => [[0.066, 0.076, GOLD, 0.0016], [0.158, 0.17, GOLD, 0.0024]],
  dress: (c) => {
    for (const s of [-1, 1]) c.knot(c.headPt(s * 1.3, 0.75, 1.3), [c.hr * 0.16, c.hr * 0.16, c.hr * 0.16], RED, 0.6); // ribbons on the buns
    if (c.lod < 2) for (const y of [0.106, 0.124, 0.142]) c.on('body', () => c.ell(surf(c, y, 0, 0.001), [0.011, 0.0035, 0.003], GOLD, 0.5)); // frog buttons
    held(c, -1, (h) => { // a diamond kite on its stick
      const at: V = [h[0] - 0.05, 0.27, -0.01], out: V[] = [add(at, 0, 0.055, 0), add(at, -0.038, 0.008, 0), add(at, 0, -0.04, 0), add(at, 0.038, 0.008, 0)];
      c.tube([h, add(at, 0, -0.036, 0)], [0.0022, 0.0022], WOOD);
      c.slab(out, add(at, 0, 0.008, 0.012), add(at, 0, 0.008, -0.004), (j) => (j % 2 ? GOLD : RED));
      c.tube([add(at, 0, -0.038, 0), add(at, -0.014, -0.064, 0), add(at, 0.002, -0.09, 0)], [0.0018, 0.0018, 0.0018], CREAM);
      for (const [dx, dy] of [[-0.014, -0.064], [0.002, -0.09]]) c.ell(add(at, dx!, dy!, 0), [0.01, 0.005, 0.004], PINK, 0.5);
    });
  },
};
const merchant: Character = {
  name: 'silk merchant', kind: 'adult', jobs: ['silk-house'], tall: 0.05,
  build: { torso: 1.08, leg: 1.04, width: 1.05, belly: 0.008 }, face: { beard: 'goatee', brows: 'thin', ears: true }, hairColour: col(0x221c22),
  lower: 'robe', top: () => PLUM, shoes: () => BLACK, hem: () => 0.014, flare: 1.55, cuffWidth: 2.4,
  armBands: () => [[1.68, 2, GOLD]],
  trims: () => [[0.014, 0.03, GOLD, 0.0016], [0.098, 0.11, col(0x2f8a7a), 0.0034]],
  hair: hair.under,
  dress: (c) => {
    const hr = c.hr, y = c.headY + hr * 0.62, h = c.seated ? 0.5 : 1;
    collar(c, GOLD);
    c.on('body', () => { c.tube([surf(c, 0.1, 0.012, 0.004), surf(c, 0.06, 0.016, 0.007)], [0.0018, 0.0018], GOLD); c.ell(surf(c, 0.054, 0.016, 0.008), [0.008, 0.011, 0.004], col(0x8fd8b0), 0.6); }); // a jade pendant
    // a tall black gauze cap with two flat wings
    c.loft([[y, hr * 1.06, hr * 1.02, BLACK], [y + hr * 0.5, hr * 1.0, hr * 0.96, BLACK], [y + hr * 0.62 * h, hr * 0.82, hr * 0.62, BLACK], [y + hr * 1.55 * h, hr * 0.76, hr * 0.52, BLACK], [y + hr * 1.7 * h, 0, 0, BLACK]]);
    for (const s of [-1, 1]) c.on('head', () => c.ell([s * hr * 1.55, y + hr * 0.3, -hr * 0.5], [hr * 0.72, hr * 0.14, hr * 0.26], BLACK, 0.8, 0.6));
  },
};
const lady: Character = {
  name: 'lady in kimono', kind: 'dress', tall: 0.1,
  build: { leg: 1.02, width: 0.9, hips: 0.94 }, face: { brows: 'thin' }, hairColour: col(0x1f1a20),
  lower: 'robe', top: (c) => c.coat(), shoes: () => CREAM, clogs: WOOD, hem: () => 0.02, flare: 1.08, cuffWidth: 2.2,
  armBands: () => [[1.62, 1.82, PINK]],
  trims: (c) => [[0.02, 0.042, PINK, 0.0014], [0.096, 0.132, GOLD, 0.0046], [0.11, 0.117, RED, 0.0058], [c.hem + 0.022, c.hem + 0.028, CREAM, 0.0016]],
  hair: hair.bun(1.15, 0.62),
  dress: (c) => {
    const hr = c.hr, hy = c.headY;
    collar(c, CREAM);
    c.on('body', () => c.ell([0, 0.113, -c.girthAt(0.113)[1] - 0.013], [0.034, 0.024, 0.014], GOLD, 0.8, 0.55)); // the obi knot
    c.on('head', () => { c.tube([[-hr * 0.9, hy + hr * 1.62, -hr * 0.5], [hr * 0.9, hy + hr * 1.26, -hr * 0.5]], [hr * 0.07, hr * 0.07], GOLD); }); // the hairpin
    c.knot([hr * 0.7, hy + hr * 0.86, hr * 0.42], [hr * 0.24, hr * 0.22, hr * 0.24], PINK, 0.6); // blossoms
    held(c, -1, (h) => { // a paper parasol held over the shoulder
      const top: V = [h[0] - 0.035, 0.34, -0.035];
      rod(c, add(h, 0, -0.012, 0), add(top, 0, 0.012, 0), 0.003, WOOD);
      const rim = oval(c, add(top, 0, -0.026, 0), 0.085, 0.085, 1, 16);
      c.slab(rim, add(top, 0, 0.01, 0), add(top, 0, -0.012, 0), (j, side) => (side === 0 || j % 2 === 0 ? RED : mulc(RED, 0.82)));
      hoop(c, add(top, 0, -0.026, 0), 0.084, 0.084, 1, 0.0028, CREAM, 16);
    });
  },
};
const farmer: Character = {
  name: 'rice farmer', kind: 'adult', jobs: ['rice-paddy'], tall: 0.03,
  build: { leg: 0.93, torso: 0.98, width: 1.04 }, face: { beard: 'stubble', brows: 'thick' },
  top: () => col(0x8a8468), pants: () => col(0x4a5468), shoes: () => STRAWD, hem: () => 0.072, short: () => true,
  legBands: (c) => [[1.15, 1.85, c.skin(0.97)], [1.85, 2, STRAWD]],
  trims: () => [[0.097, 0.108, STRAWD, 0.0034]],
  dress: (c) => {
    const hr = c.hr, y = c.headY + hr * 0.5;
    // the straw rain cape: two ragged tiers
    for (const [y0, y1, w, k] of [[0.098, 0.16, 1, 1], [0.064, 0.122, 1.18, 0.88]]) c.on('body', () => c.loft([[y0!, 0.062 * w!, 0.05 * w!, mulc(STRAWD, k!)], [y0! + 0.008, 0.064 * w!, 0.051 * w!, mulc(STRAW, k!)], [y1! - 0.012, 0.047, 0.038, mulc(STRAW, k!)], [y1!, 0.032, 0.03, mulc(STRAWD, k!)]], 1, Math.PI * 0.4, Math.PI * 1.6));
    c.roll(0.163, 0.007, 0.005, STRAWD, 0.03, 0.029);
    // a wide conical hat
    c.loft([[y + hr * 0.32, hr * 1.04, hr * 1.04, STRAWD], [y - hr * 0.08, hr * 2.3, hr * 2.3, STRAWD], [y + hr * 0.04, hr * 2.4, hr * 2.4, WOOD], [y + hr * 0.16, hr * 2.22, hr * 2.22, STRAW], [y + hr * 0.78, hr * 1.22, hr * 1.22, STRAW], [y + hr * 0.82, hr * 1.18, hr * 1.18, STRAWD], [y + hr * 1.34, hr * 0.2, hr * 0.2, STRAW], [y + hr * 1.38, 0, 0, STRAWD]], 1.1);
  },
};
const carpenter: Character = {
  name: 'carpenter', kind: 'adult', jobs: ['canal-bank'],
  build: { width: 1.1, shoulders: 1.14, leg: 0.99 }, face: { brows: 'thick', ears: true }, hairColour: col(0x2a2024),
  top: () => INDIGO, pants: () => col(0x2c2a34), shoes: () => BLACK, hem: () => 0.064, flare: 1.24, short: () => true,
  legBands: () => [[1.3, 2, col(0x3a4a5e)]],
  armBands: () => [[0.8, 1.05, CREAM]],
  trims: () => [[0.064, 0.078, CREAM, 0.0018], [0.096, 0.108, BLACK, 0.003]],
  hair: hair.crop,
  dress: (c) => {
    const hr = c.hr, hy = c.headY;
    for (const s of [-1, 1]) strap(c, [[s * 0.019, 0.166], [s * 0.013, 0.108], [s * 0.013, 0.08]], CREAM, 0.0058); // the coat's collar band
    c.roll(hy + hr * 0.55, hr * 0.12, hr * 0.09, CREAM, hr * 1.06, hr * 1.02); // the headband, knotted
    for (const s of [-1, 1]) c.on('head', () => c.tube([[s * hr * 0.1, hy + hr * 0.55, -hr * 1.12], [s * hr * 0.5, hy + hr * 0.05, -hr * 1.38]], [hr * 0.13, hr * 0.06], CREAM));
    held(c, -1, (h) => { // a plank saw
      rod(c, add(h, 0, 0.012, -0.004), add(h, 0, -0.014, 0.004), 0.005, WOOD);
      c.slab([add(h, 0, -0.012, 0.004), add(h, 0, -0.02, 0.05), add(h, 0, -0.05, 0.046), add(h, 0, -0.03, 0)], add(h, 0.004, -0.028, 0.025), add(h, -0.004, -0.028, 0.025), col(0xb8c0c8));
    });
  },
};
const scholar: Character = {
  name: 'scholar', kind: 'adult', elder: true,
  build: { width: 0.94, torso: 1.02, stoop: 0.022 }, face: { beard: 'long', beardColour: col(0xf4f2ee), brows: 'thick', wrinkles: true }, hairColour: col(0xe4e0da),
  lower: 'robe', top: () => SAGE, shoes: () => BLACK, hem: () => 0.016, flare: 1.35, cuffWidth: 2.1,
  armBands: () => [[1.7, 2, BLACK]],
  trims: () => [[0.016, 0.03, BLACK, 0.0016], [0.1, 0.11, BLACK, 0.0028]],
  hair: hair.fringe,
  dress: (c) => {
    const hr = c.hr, y = c.headY + hr * 0.62;
    collar(c, BLACK);
    c.loft([[y, hr * 0.98, hr * 0.96, BLACK], [y + hr * 0.42, hr * 0.9, hr * 0.88, BLACK], [y + hr * 0.5, hr * 1.0, hr * 0.78, BLACK], [y + hr * 0.86, hr * 0.94, hr * 0.7, BLACK], [y + hr * 0.94, 0, 0, BLACK]]); // the soft square cap
    for (const s of [-1, 1]) c.on('head', () => c.tube([[s * hr * 0.6, y + hr * 0.1, -hr * 0.82], [s * hr * 0.76, y - hr * 1.0, -hr * 1.26], [s * hr * 0.8, y - hr * 1.8, -hr * 1.16]], [hr * 0.16, hr * 0.15, hr * 0.1], BLACK));
    held(c, -1, (h) => { // a rolled scroll
      const a = add(h, -0.008, -0.004, 0.038), z = add(h, 0.004, 0.012, -0.03);
      rod(c, a, z, 0.009, col(0xf2e8cc));
      for (const p of [a, z]) c.ell(p, [0.008, 0.008, 0.008], RED, 0.5);
    });
  },
};
const lanternMaker: Character = {
  name: 'lantern maker', kind: 'dress', jobs: ['paper-yard'],
  build: { hips: 1.06, leg: 0.96, width: 0.98 }, face: {},
  top: (c) => c.coat(), pants: () => col(0x3a3a4a), shoes: () => BLACK, hem: () => 0.04, flare: 1.4, cuffWidth: 1.2,
  armBands: () => [[1.05, 1.3, CREAM]],
  trims: () => [[0.04, 0.052, INDIGO, 0.0016]],
  hair: hair.bun(-0.35, 0.58),
  dress: (c) => {
    c.apron(0.046, 0.108, INDIGO);
    collar(c, CREAM);
    c.roll(0.108, 0.006, 0.004, CREAM);
    // tasuki cords holding the sleeves back, crossed behind
    for (const s of [-1, 1]) { strap(c, [[s * 0.03, 0.155], [s * 0.03, 0.135]], RED, 0.0034); strap(c, [[s * 0.028, 0.16], [-s * 0.024, 0.11]], RED, 0.0034, true); }
    c.knot([0, c.headY + c.hr * 0.95, c.hr * 0.3], [c.hr * 0.78, c.hr * 0.3, c.hr * 0.66], CREAM, 0.8); // a cloth over the hair
    held(c, -1, (h) => { // a paper lantern on a short rod
      const tip = add(h, -0.04, 0.012, 0.03), at = add(tip, 0, -0.05, 0);
      rod(c, h, tip, 0.003, WOOD);
      c.tube([tip, add(at, 0, 0.026, 0)], [0.0016, 0.0016], BLACK);
      c.ell(at, [0.024, 0.028, 0.024], col(0xf0682e));
      for (const dy of [0.026, -0.026]) c.ell(add(at, 0, dy, 0), [0.013, 0.005, 0.013], BLACK, 0.6);
    });
  },
};

export const lanternCast: readonly Character[] = [teaSeller, child, merchant, lady, farmer, carpenter, scholar, lanternMaker];
