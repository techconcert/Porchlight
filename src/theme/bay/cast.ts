// The Bay's cast (R14, #206): a harbour town of today. Baker, child with a balloon, postal worker, fisher in oilskins, gardener, student, café waiter, grandfather.
import { col, mulc, type V } from '../geo';
import type { Character } from '../people';
import { add, buttons, held, rod, strap, surf } from '../castkit';
import * as hair from '../hairkit';

const WHITE = col(0xfbf7ee), CHECK = col(0x71707c), NAVY = col(0x2f3f68), DENIM = col(0x3b5e8c), YELLOW = col(0xf4c326), BOOTG = col(0x2f5446);
const RED = col(0xd8453a), LEATHER = col(0x7a4526), STRAW = col(0xf0d488), BLACK = col(0x2a262c), MOSS = col(0x7d8a52), CREAM = col(0xf4ead2), WOOD = col(0x8a5a34), BRASS = col(0xd9a441);

const baker: Character = {
  name: 'baker', kind: 'adult', jobs: ['smokehouse'], tall: 0.07,
  build: { width: 1.14, belly: 0.022, leg: 0.95 }, face: { beard: 'moustache', brows: 'thick', ears: true },
  top: () => WHITE, pants: () => CHECK, shoes: () => BLACK, hem: () => 0.078,
  trims: (c) => [[0.099, 0.107, c.coat(0.8), 0.0024], [0.157, 0.169, RED, 0.0034]],
  hair: hair.under,
  dress: (c) => {
    const hr = c.hr, y = c.headY + hr * 0.6;
    c.apron(0.046, 0.107, col(0xc9d6e4));
    buttons(c, [0.122, 0.137, 0.15], NAVY, 0.012);
    if (c.seated) return; // (no tall hats at the wheel)
    // the tall pleated toque: a band and a full puffed crown
    c.loft([[y - hr * 0.08, hr * 0.98, hr * 0.96, mulc(WHITE, 0.82)], [y, hr * 1.04, hr * 1.02, WHITE], [y + hr * 0.62, hr * 0.94, hr * 0.92, WHITE], [y + hr * 0.95, hr * 1.3, hr * 1.28, WHITE], [y + hr * 1.5, hr * 1.34, hr * 1.32, WHITE], [y + hr * 1.85, hr * 0.95, hr * 0.92, mulc(WHITE, 0.96)], [y + hr * 1.98, 0, 0, WHITE]]);
  },
};
const child: Character = {
  name: 'child', kind: 'kid', face: { freckles: true },
  hair: hair.curls,
  top: (c) => c.coat(), sleeve: (c) => c.coat(), short: () => true, pants: () => NAVY, shoes: () => WHITE, shoeLen: 1.1, hem: () => 0.08,
  legBands: (c) => [[0.95, 1.8, c.skin(0.97)], [1.8, 2, RED]],
  trims: () => [[0.105, 0.116, WHITE, 0.0012], [0.128, 0.139, WHITE, 0.0012]],
  dress: (c) => held(c, -1, (h) => { // a balloon on a string
    const top: V = [h[0] - 0.045, 0.305, -0.01];
    c.tube([h, [h[0] - 0.028, 0.19, 0], top], [0.0017, 0.0017, 0.0017], WHITE);
    c.ell(add(top, -0.004, 0.038, 0), [0.033, 0.042, 0.033], RED);
    c.ell(add(top, 0, -0.002, 0), [0.007, 0.007, 0.007], mulc(RED, 0.8), 0.5);
  }),
};
const postal: Character = {
  name: 'postal worker', kind: 'dress', face: { ears: true },
  build: { leg: 1.07, width: 0.96 },
  top: () => col(0x8ab4dc), pants: () => NAVY, shoes: () => BLACK, hem: () => 0.074, short: () => true,
  trims: () => [[0.096, 0.106, BLACK, 0.0026], [0.158, 0.168, NAVY, 0.0028]],
  armBands: () => [[0.55, 0.72, RED]],
  hair: hair.ponytail,
  dress: (c) => {
    const hr = c.hr, hy = c.headY;
    // the peaked post cap: a flat round top over a red band
    if (!c.seated) c.loft([[hy + hr * 0.58, hr * 1.1, hr * 1.08, RED], [hy + hr * 0.78, hr * 1.13, hr * 1.11, RED], [hy + hr * 0.84, hr * 1.36, hr * 1.34, NAVY], [hy + hr * 1.06, hr * 1.3, hr * 1.28, NAVY], [hy + hr * 1.16, 0, 0, NAVY]]);
    if (!c.seated) { c.ell([0, hy + hr * 0.58, hr * 1.04], [hr * 0.72, hr * 0.09, hr * 0.46], BLACK, 0.8); c.disc(0, 0.62, 0.1, 0.08, BRASS, 1.2); }
    // the satchel on its strap, letters peeping out
    strap(c, [[0.03, 0.158], [0.008, 0.132], [-0.028, 0.1]], LEATHER);
    strap(c, [[0.03, 0.158], [0.008, 0.132], [-0.028, 0.1]], LEATHER, 0.0042, true);
    c.on('body', () => {
      c.ell([-0.05, 0.088, 0.004], [0.017, 0.028, 0.034], LEATHER, 1, 0.55);
      if (c.lod < 2) { c.ell([-0.05, 0.116, 0.012], [0.008, 0.012, 0.018], WHITE, 0.6, 0.4); c.ell([-0.067, 0.096, 0.004], [0.004, 0.012, 0.03], mulc(LEATHER, 0.75), 0.6, 0.6); }
    });
  },
};
const fisher: Character = {
  name: 'fisher', kind: 'adult', jobs: ['pot-line', 'net-quay'],
  build: { width: 1.08, shoulders: 1.08 }, face: { beard: 'full', beardColour: col(0x9a5a34), brows: 'thick' },
  top: () => YELLOW, sleeve: () => YELLOW, pants: () => BOOTG, shoes: () => BOOTG, shoeLen: 1.15,
  hem: () => 0.05, flare: 1.28, cuffWidth: 1.3,
  legBands: () => [[1.05, 1.18, col(0xd9ccb0)], [1.18, 2, BOOTG]],
  trims: () => [[0.05, 0.06, mulc(YELLOW, 0.82), 0.0016]],
  hair: hair.under,
  dress: (c) => {
    const hr = c.hr, y = c.headY + hr * 0.5;
    buttons(c, [0.078, 0.1, 0.122, 0.144], BLACK, 0.006, 0.0048);
    c.roll(0.163, 0.008, 0.005, mulc(YELLOW, 0.9), 0.027, 0.025);
    // the sou'wester: a round crown, the brim long over the neck
    c.loft([[y, hr * 1.05, hr * 1.03, YELLOW], [y - hr * 0.3, hr * 1.5, hr * 1.82, mulc(YELLOW, 0.86), -hr * 0.34], [y - hr * 0.14, hr * 1.54, hr * 1.86, YELLOW, -hr * 0.34], [y + hr * 0.12, hr * 1.1, hr * 1.1, YELLOW], [y + hr * 0.55, hr * 0.92, hr * 0.92, YELLOW], [y + hr * 0.78, hr * 0.45, hr * 0.45, mulc(YELLOW, 0.95)], [y + hr * 0.84, 0, 0, YELLOW]]);
  },
};
const gardener: Character = {
  name: 'gardener', kind: 'dress', jobs: ['allotment'], tall: 0.03,
  build: { hips: 1.14, leg: 0.97 }, face: { freckles: true },
  top: (c) => c.coat(), pants: () => DENIM, shoes: () => LEATHER, hands: () => col(0x6fae5a), hem: () => 0.082, short: () => true,
  legBands: () => [[1.55, 1.75, mulc(DENIM, 1.25)], [1.75, 2, LEATHER]],
  trims: () => [[0.082, 0.112, DENIM, 0.0022]],
  hair: hair.bob,
  dress: (c) => {
    const hr = c.hr, hy = c.headY;
    c.apron(0.094, 0.142, DENIM); // the bib of the dungarees
    for (const s of [-1, 1]) { strap(c, [[s * 0.018, 0.14], [s * 0.023, 0.163]], DENIM); strap(c, [[s * 0.023, 0.163], [-s * 0.012, 0.11]], DENIM, 0.0042, true); }
    buttons(c, [0.136], BRASS, -0.018); buttons(c, [0.136], BRASS, 0.018);
    if (c.seated) return;
    c.hat(1.1, 0.62, 2.35, 0.55, STRAW, col(0x6a8a4a)); // a wide straw sun hat
    if (c.lod < 2) c.ell([hr * 0.9, hy + hr * 0.92, hr * 0.62], [hr * 0.22, hr * 0.2, hr * 0.22], col(0xf08aa8), 0.6);
    held(c, -1, (h) => { rod(c, add(h, 0, 0.012, 0), add(h, -0.006, -0.02, 0.006), 0.0045, WOOD); c.slab([add(h, -0.016, -0.02, 0.006), add(h, 0.004, -0.02, 0.006), add(h, -0.006, -0.055, 0.008)], add(h, -0.006, -0.03, 0.012), add(h, -0.006, -0.03, 0.001), col(0xaeb4bc)); });
  },
};
const student: Character = {
  name: 'student', kind: 'adult',
  build: { leg: 1.06, width: 0.92, head: 1.04 }, face: { brows: 'thin' },
  pants: () => col(0x5578a8), shoes: () => WHITE, shoeLen: 1.18, hem: () => 0.07, flare: 1.2, cuffWidth: 1.2,
  legBands: () => [[1.8, 2, CREAM]],
  trims: (c) => [[0.07, 0.082, c.coat(0.75), 0.002]],
  hair: hair.quiff,
  dress: (c) => {
    const hr = c.hr, hy = c.headY, cup = col(0x2e8a82);
    c.roll(0.163, 0.012, 0.007, c.coat(0.85), 0.03, 0.027); // the hood, down
    if (c.lod < 2) for (const s of [-1, 1]) c.tube([surf(c, 0.158, s * 0.01), surf(c, 0.118, s * 0.012)], [0.0022, 0.0028], CREAM); // drawstrings
    // headphones over the ears
    c.on('head', () => {
      c.tube([0, 0.55, 1.1, 1.57, 2.04, 2.6, Math.PI].map((a): V => [Math.cos(a) * hr * 1.17, hy + Math.sin(a) * hr * 1.15, -hr * 0.05]), Array<number>(7).fill(hr * 0.1), cup);
      for (const s of [-1, 1]) { c.ell([s * hr * 1.12, hy - hr * 0.06, 0], [hr * 0.24, hr * 0.42, hr * 0.38], cup, 0.8); c.ell([s * hr * 1.34, hy - hr * 0.06, 0], [hr * 0.08, hr * 0.24, hr * 0.22], col(0xf4a640), 0.5); }
    });
    // a big backpack
    for (const s of [-1, 1]) strap(c, [[s * 0.022, 0.105], [s * 0.026, 0.14], [s * 0.022, 0.163]], col(0xc9762c));
    if (!c.placed) c.on('body', () => { c.ell([0, 0.122, -0.053], [0.038, 0.047, 0.026], col(0xf08a30), 1, 0.6); c.ell([0, 0.11, -0.078], [0.026, 0.022, 0.01], col(0xc9762c), 0.6, 0.6); });
  },
};
const waiter: Character = {
  name: 'waiter', kind: 'adult', jobs: ['laundry'],
  build: { leg: 1.08, torso: 0.97, width: 0.93 }, face: { beard: 'goatee', brows: 'thin', ears: true },
  top: () => BLACK, sleeve: () => WHITE, pants: () => col(0x3a3640), shoes: () => BLACK, hem: () => 0.084,
  trims: () => [[0.156, 0.169, WHITE, 0.0032]],
  hair: hair.bun(0.55, 0.52),
  dress: (c) => {
    c.apron(0.022, 0.108, col(0x33303a));
    c.roll(0.106, 0.005, 0.003, col(0x55505c));
    c.on('body', () => { for (const s of [-1, 1]) c.ell(surf(c, 0.158, s * 0.008, 0.006), [0.0085, 0.0065, 0.004], RED, 0.6); });
    buttons(c, [0.122, 0.137], BRASS, 0, 0.0034);
    held(c, -1, (h) => c.ell(add(h, -0.002, 0.012, 0.012), [0.016, 0.026, 0.009], WHITE, 1, 0.5)); // the folded cloth
  },
};
const grandfather: Character = {
  name: 'grandfather', kind: 'adult', elder: true,
  build: { leg: 0.92, torso: 0.97, width: 1.05, belly: 0.008, stoop: 0.02 }, face: { beard: 'moustache', beardColour: col(0xe8e4de), brows: 'thick', glasses: col(0x3a2c24), wrinkles: true, ears: true },
  top: () => MOSS, sleeve: () => MOSS, pants: () => col(0x8a7458), shoes: () => LEATHER, hem: () => 0.072, flare: 1.18,
  trims: () => [[0.072, 0.084, mulc(MOSS, 0.8), 0.002]],
  armBands: () => [[1.8, 2, mulc(MOSS, 0.8)]],
  hair: hair.fringe,
  dress: (c) => {
    const hr = c.hr, hy = c.headY, tweed = col(0x7a5a44);
    // the cardigan open over a shirt
    c.on('body', () => c.tube([0.082, 0.108, 0.13, 0.15, 0.164].map((y) => surf(c, y, 0, -0.001)), [0.006, 0.007, 0.008, 0.01, 0.011], CREAM));
    buttons(c, [0.096, 0.116, 0.136], WOOD, 0.014, 0.0038);
    // a flat cap
    if (c.seated) return;
    c.loft([[hy + hr * 0.6, hr * 1.02, hr * 1.04, mulc(tweed, 0.8)], [hy + hr * 0.82, hr * 1.2, hr * 1.3, tweed, hr * 0.08], [hy + hr * 1.08, hr * 0.92, hr * 1.02, tweed, hr * 0.06], [hy + hr * 1.18, 0, 0, tweed]]);
    c.ell([0, hy + hr * 0.66, hr * 1.14], [hr * 0.62, hr * 0.09, hr * 0.34], mulc(tweed, 0.75), 0.8);
    held(c, -1, (h) => { c.tube([add(h, 0.004, 0.012, -0.014), add(h, 0, 0.016, 0), add(h, -0.006, 0, 0.012), add(h, -0.012, -0.07, 0.02)], [0.0042, 0.0045, 0.0045, 0.004], WOOD); }); // a walking stick
  },
};

export const bayCast: readonly Character[] = [baker, child, postal, fisher, gardener, student, waiter, grandfather];
