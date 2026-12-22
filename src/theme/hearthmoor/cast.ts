// Hearthmoor's cast (R14, #206): a medieval market town. Blacksmith, page, guard, miller, alewife, shepherd, noble lady, minstrel.
import { col, mulc, type V } from '../geo';
import type { Character, PersonCtx } from '../people';
import { add, buttons, held, hoop, rod, strap, surf } from '../castkit';
import * as hair from '../hairkit';

const LEATHER = col(0x4a3426), HIDE = col(0x7a5234), LINEN = col(0xe6dcc2), IRON = col(0x8c939c), IROND = col(0x565c66), WOOD = col(0x7a5638), GOLD = col(0xeac04a), FLOUR = col(0xfaf7ee);
const MADDER = col(0xa83a2e), BLUE = col(0x35508a), GREEN = col(0x4f6e42), RUSSET = col(0xa85a32), PLUM = col(0x70366a), SACK = col(0xc4a870), CLAY = col(0xb8704a);

/** A pole through the left hand, down to near the ground and up to `up`. */
const pole = (c: PersonCtx, h: V, down: number, up: number, colour = WOOD): void => rod(c, add(h, 0, -down, 0.006), add(h, -0.008, up, 0.006), 0.0044, colour);

const smith: Character = {
  name: 'blacksmith', kind: 'adult',
  build: { width: 1.26, shoulders: 1.2, torso: 1.06, leg: 0.93 }, face: { beard: 'full', beardColour: col(0x2a2024), brows: 'thick', ears: true }, hairColour: col(0x2a2024),
  top: () => col(0x8a6a4c), sleeve: (c) => c.skin(0.98), pants: () => col(0x3a3230), shoes: () => LEATHER, shoeLen: 1.15, hem: () => 0.076,
  armBands: () => [[1.45, 1.92, LEATHER]],
  trims: () => [[0.096, 0.11, LEATHER, 0.0036], [0.156, 0.167, col(0x8a6a4c), 0.002]],
  dress: (c) => {
    c.apron(0.038, 0.146, LEATHER);
    for (const s of [-1, 1]) strap(c, [[s * 0.02, 0.144], [s * 0.026, 0.165]], LEATHER, 0.005);
    buttons(c, [0.138], IRON, 0.018); buttons(c, [0.138], IRON, -0.018);
    held(c, -1, (h) => { // a smith's hammer
      rod(c, add(h, 0, 0.018, 0), add(h, 0, -0.038, 0.006), 0.0045, WOOD);
      c.ell(add(h, 0, -0.044, 0.007), [0.012, 0.014, 0.027], IROND, 0.8, 0.4);
    });
  },
};
const page: Character = {
  name: 'page', kind: 'kid', face: { freckles: true },
  build: { leg: 1.04 },
  top: () => BLUE, sleeve: () => GOLD, pants: () => MADDER, shoes: () => LEATHER, hem: () => 0.074, flare: 1.4,
  legBands: () => [[1.6, 2, LEATHER]],
  trims: () => [[0.074, 0.088, GOLD, 0.003], [0.097, 0.107, LEATHER, 0.0026], [0.155, 0.17, GOLD, 0.0034]],
  hair: (c) => c.shell(1.15, { front: 0.4, side: -0.45, back: -0.72, flare: 0.04 }, c.hair(), true), // a bowl cut
  dress: (c) => held(c, -1, (h) => { // a pennant on a short staff
    pole(c, h, 0.045, 0.155);
    const top = add(h, -0.008, 0.15, 0.006);
    c.ell(top, [0.007, 0.007, 0.007], GOLD, 0.5);
    c.slab([add(top, 0, -0.008, 0), add(top, -0.082, -0.032, 0), add(top, 0, -0.056, 0)], add(top, -0.026, -0.032, 0.005), add(top, -0.026, -0.032, -0.005), (j) => (j === 1 ? GOLD : MADDER));
  }),
};
const guard: Character = {
  name: 'guard', kind: 'adult', tall: 0.04,
  build: { leg: 1.1, torso: 1.03, width: 1.04, shoulders: 1.1 }, face: { beard: 'stubble', brows: 'thick' },
  top: () => IRON, sleeve: () => IRON, pants: () => col(0x3a3a48), shoes: () => LEATHER, hands: () => LEATHER, hem: () => 0.066,
  armBands: () => [[0.55, 0.66, IROND], [1.25, 1.36, IROND], [1.7, 2, LEATHER]],
  legBands: () => [[1.3, 2, IROND]],
  trims: () => [[0.096, 0.108, LEATHER, 0.0048]],
  dress: (c) => {
    const hr = c.hr, hy = c.headY, y = hy + hr * 0.6;
    c.apron(0.048, 0.162, MADDER); // the tabard, front and back
    c.cape(0.052, MADDER, 1.15);
    c.on('body', () => c.slab([[0, 0.15], [0.016, 0.13], [0, 0.11], [-0.016, 0.13]].map(([x, yy]) => surf(c, yy!, x!, 0.0062)), surf(c, 0.13, 0, 0.0085), surf(c, 0.13, 0, 0.003), GOLD));
    c.shell(1.15, { front: 0.62, side: -0.85, back: -0.95, flare: -0.2 }, IROND); // the mail coif
    // a kettle helmet: a round dome with a broad brim
    c.loft([[y, hr * 1.22, hr * 1.2, IROND], [y - hr * 0.12, hr * 1.95, hr * 1.92, IRON], [y + hr * 0.04, hr * 1.98, hr * 1.95, IRON], [y + hr * 0.18, hr * 1.24, hr * 1.22, IRON], [y + hr * 0.66, hr * 1.04, hr * 1.02, IRON], [y + hr * 0.98, hr * 0.62, hr * 0.62, IRON], [y + hr * 1.12, 0, 0, IRON]]);
    held(c, -1, (h) => { // a spear
      pole(c, h, 0.07, 0.215);
      const t = add(h, -0.008, 0.215, 0.006);
      c.slab([t, add(t, 0.013, 0.02, 0), add(t, 0, 0.058, 0), add(t, -0.013, 0.02, 0)], add(t, 0, 0.022, 0.006), add(t, 0, 0.022, -0.006), IRON);
    });
  },
};
const miller: Character = {
  name: 'miller', kind: 'adult', jobs: ['strip-field'], tall: 0.02,
  build: { width: 1.1, belly: 0.02, leg: 0.94 }, face: { beard: 'goatee', beardColour: col(0xe8e2d2), brows: 'thick', ears: true },
  top: () => LINEN, pants: () => col(0x9a8a70), shoes: () => HIDE, hem: () => 0.064, flare: 1.3, short: () => true,
  legBands: () => [[1.45, 2, HIDE]],
  armBands: () => [[0.8, 1.05, FLOUR]],
  trims: () => [[0.064, 0.082, FLOUR, 0.0014], [0.097, 0.108, HIDE, 0.0032]],
  hair: hair.under,
  dress: (c) => {
    const hr = c.hr, y = c.headY + hr * 0.6;
    c.apron(0.046, 0.104, FLOUR);
    // a floppy floured cap
    c.loft([[y - hr * 0.06, hr * 1.06, hr * 1.04, mulc(FLOUR, 0.8)], [y + hr * 0.16, hr * 1.1, hr * 1.08, FLOUR], [y + hr * 0.42, hr * 1.42, hr * 1.36, FLOUR, -hr * 0.08], [y + hr * 0.74, hr * 1.12, hr * 1.08, FLOUR, -hr * 0.22], [y + hr * 0.92, 0, 0, FLOUR, -hr * 0.28]]);
    if (c.lod === 0) { c.patch(0.55, -0.25, 0.14, 0.07, FLOUR, 1.04); c.patch(-0.3, 0.3, 0.08, 0.05, FLOUR, 1.04); }
    strap(c, [[0.026, 0.164], [-0.012, 0.12]], HIDE, 0.0046);
    if (!c.placed) c.on('body', () => { // a sack of flour on the shoulder
      c.ell([0.05, 0.176, -0.024], [0.03, 0.038, 0.032], SACK, 1, 0.7);
      c.ell([0.05, 0.218, -0.024], [0.011, 0.01, 0.011], SACK, 0.6);
      c.ell([0.05, 0.209, -0.024], [0.0085, 0.0045, 0.0085], HIDE, 0.5);
    });
  },
};
const alewife: Character = {
  name: 'alewife', kind: 'dress', jobs: ['bake-oven', 'well'],
  build: { hips: 1.18, width: 1.08, belly: 0.008, leg: 0.95 }, face: {},
  lower: 'robe', top: () => RUSSET, shoes: () => LEATHER, hem: () => 0.014, flare: 1.55,
  armBands: () => [[1.05, 1.3, LINEN]],
  short: () => true,
  trims: () => [[0.014, 0.03, mulc(RUSSET, 0.7), 0.0016], [0.104, 0.116, LEATHER, 0.003], [0.152, 0.17, LINEN, 0.004]],
  dress: (c) => {
    const hr = c.hr, hy = c.headY;
    c.apron(0.03, 0.108, LINEN);
    // a wimple and veil, close round the face, draped over the shoulders
    c.shell(1.15, { front: 0.6, side: -0.8, back: -1.0, flare: -0.24, lift: 0.04 }, FLOUR);
    c.on('head', () => hoop(c, [0, hy - hr * 0.12, hr * 0.62], hr * 0.98, hr * 1.02, 2, hr * 0.17, FLOUR, 14));
    c.loft([[0.137, 0.058, 0.044, mulc(FLOUR, 0.86)], [0.15, 0.052, 0.04, FLOUR], [0.165, 0.034, 0.033, FLOUR], [0.178, 0.033, 0.039, FLOUR]], 1, Math.PI * 0.4, Math.PI * 1.6);
    held(c, -1, (h) => { // a jug of ale
      const at = add(h, -0.012, -0.016, 0.014);
      c.ell(at, [0.024, 0.027, 0.024], CLAY);
      c.ell(add(at, 0, 0.032, 0), [0.014, 0.012, 0.014], CLAY, 0.7, 0.5);
      c.ell(add(at, 0, 0.044, 0), [0.012, 0.004, 0.012], col(0xf6e8b8), 0.6);
      c.tube([add(at, 0.012, 0.038, 0), h, add(at, 0.02, -0.004, 0)], [0.004, 0.0045, 0.004], CLAY);
    });
  },
};
const shepherd: Character = {
  name: 'shepherd', kind: 'adult', jobs: ['fold'], tall: 0.02,
  build: { width: 0.94, leg: 1.04, stoop: 0.012 }, face: { beard: 'stubble', ears: true },
  top: () => col(0x8a7a5a), pants: () => col(0x5a4a3a), shoes: () => HIDE, hem: () => 0.056, flare: 1.34,
  legBands: () => [[1.1, 1.22, LINEN], [1.34, 1.46, LINEN], [1.58, 1.7, LINEN], [1.82, 2, LEATHER]],
  trims: () => [[0.097, 0.108, LEATHER, 0.003]],
  dress: (c) => {
    const hr = c.hr, hy = c.headY;
    // a deep hood with a long tail, over a short shoulder cape with a dagged edge
    c.shell(1.21, { front: 0.6, side: -0.9, back: -1.0, flare: -0.18, lift: 0.12 }, GREEN);
    c.on('head', () => c.tube([[0, hy + hr * 0.55, -hr * 1.05], [0, hy, -hr * 1.9], [0, hy - hr * 1.2, -hr * 1.9], [0, hy - hr * 2.3, -hr * 1.55]], [hr * 0.36, hr * 0.26, hr * 0.14, hr * 0.07], GREEN));
    c.loft([[0.126, 0.066, 0.048, mulc(GREEN, 0.8)], [0.134, 0.064, 0.047, GREEN], [0.155, 0.047, 0.036, GREEN], [0.168, 0.024, 0.023, GREEN]]);
    if (c.lod < 2) for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.4; c.on('body', () => c.ell([Math.sin(a) * 0.062, 0.124, Math.cos(a) * 0.045], [0.009, 0.011, 0.009], mulc(GREEN, 0.86), 0.4)); }
    strap(c, [[-0.03, 0.128], [0.026, 0.1]], HIDE, 0.0042);
    c.on('body', () => c.ell([0.047, 0.088, 0.008], [0.014, 0.022, 0.026], HIDE, 0.8, 0.6)); // a scrip
    held(c, -1, (h) => { // a crook
      pole(c, h, 0.07, 0.19);
      c.tube([0, 0.5, 1, 1.5, 2, 2.5].map((i): V => add(h, -0.008 - 0.022 + Math.cos((i / 2.5) * Math.PI * 1.15) * 0.022, 0.19 + Math.sin((i / 2.5) * Math.PI * 1.15) * 0.026, 0.006)), Array<number>(6).fill(0.0048), WOOD);
    });
  },
};
const lady: Character = {
  name: 'noble lady', kind: 'dress',
  build: { leg: 1.12, torso: 0.98, width: 0.88 }, face: { brows: 'thin' },
  lower: 'robe', top: () => PLUM, shoes: () => PLUM, hem: () => 0.008, flare: 2.0, cuffWidth: 2.8,
  armBands: () => [[1.72, 2, GOLD]],
  trims: () => [[0.008, 0.026, GOLD, 0.0016], [0.108, 0.117, GOLD, 0.0034], [0.155, 0.17, GOLD, 0.002]],
  hair: hair.long,
  dress: (c) => {
    const hr = c.hr, hy = c.headY;
    c.on('body', () => c.tube([surf(c, 0.11, 0, 0.005), surf(c, 0.07, 0, 0.006), surf(c, 0.028, 0, 0.007)], [0.0036, 0.0032, 0.0032], GOLD)); // the girdle's fall
    c.roll(hy + hr * 0.6, hr * 0.08, hr * 0.08, GOLD, hr * 1.08, hr * 1.04); // a circlet
    for (const az of [0, 0.55, -0.55]) c.knot(c.headPt(az, 0.78, 1.17), [hr * 0.13, hr * 0.24, hr * 0.13], GOLD, 0.5);
    c.on('head', () => c.slab([[-hr * 0.7, hy + hr * 0.8, -hr * 0.8], [hr * 0.7, hy + hr * 0.8, -hr * 0.8], [hr * 1.5, hy - hr * 1.6, -hr * 1.55], [0, hy - hr * 2.3, -hr * 1.75], [-hr * 1.5, hy - hr * 1.6, -hr * 1.55]], [0, hy - hr * 0.5, -hr * 1.62], [0, hy - hr * 0.5, -hr * 1.2], col(0xeae2f2))); // a veil down the back
  },
};
const minstrel: Character = {
  name: 'minstrel', kind: 'adult', tall: 0.04,
  build: { leg: 1.1, width: 0.9 }, face: { beard: 'moustache', brows: 'thin', ears: true },
  top: () => MADDER, sleeve: () => GOLD, pants: () => GREEN, shoes: () => MADDER, shoeLen: 1.5, hem: () => 0.07, flare: 1.34, cuffWidth: 1.7,
  armBands: () => [[0.6, 0.85, MADDER], [1.2, 1.45, MADDER]],
  trims: () => [[0.07, 0.082, GOLD, 0.0024], [0.098, 0.108, LEATHER, 0.0026]],
  hair: hair.underLong,
  dress: (c) => {
    const hr = c.hr, y = c.headY + hr * 0.56;
    // a soft cap tipped to one side with a long feather
    c.loft([[y - hr * 0.06, hr * 1.08, hr * 1.06, mulc(BLUE, 0.8)], [y + hr * 0.1, hr * 1.5, hr * 1.44, BLUE], [y + hr * 0.48, hr * 1.1, hr * 1.06, BLUE], [y + hr * 0.62, 0, 0, BLUE]]);
    c.on('head', () => c.tube([[hr * 1.1, y + hr * 0.16, hr * 0.3], [hr * 1.55, y + hr * 0.9, -hr * 0.1], [hr * 1.62, y + hr * 1.55, -hr * 0.8], [hr * 1.4, y + hr * 1.75, -hr * 1.7]], [hr * 0.09, hr * 0.22, hr * 0.18, hr * 0.04], FLOUR));
    strap(c, [[-0.028, 0.162], [0.022, 0.112]], LEATHER, 0.004);
    // a lute across the front
    c.on('body', () => {
      const z = c.girthAt(0.11)[1] + 0.02, at: V = [0.016, 0.1, z];
      c.ell(at, [0.031, 0.034, 0.018], col(0xc88a44), 1);
      c.ell(add(at, 0, 0, 0.017), [0.009, 0.009, 0.004], LEATHER, 0.6);
      c.tube([add(at, -0.018, 0.02, 0.004), [-0.06, 0.158, z - 0.004]], [0.0068, 0.0052], WOOD);
      c.ell([-0.064, 0.165, z - 0.008], [0.009, 0.012, 0.007], LEATHER, 0.6);
      if (c.lod === 0) c.tube([add(at, 0.012, -0.018, 0.022), [-0.056, 0.156, z + 0.003]], [0.0009, 0.0009], FLOUR);
    });
  },
};

export const hearthCast: readonly Character[] = [smith, page, guard, miller, alewife, shepherd, lady, minstrel];
