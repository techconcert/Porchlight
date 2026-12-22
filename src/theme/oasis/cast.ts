// Palm Oasis's cast (R14, #206): a desert oasis town. Date harvester, child, caravan guide, potter, frame-drum player, spice trader, weaver, water carrier.
import { col, mulc, type V } from '../geo';
import type { Character, PersonCtx } from '../people';
import { add, held, hoop, oval, rod, strap, surf } from '../castkit';
import * as hair from '../hairkit';

const WHITE = col(0xf7f1e2), SAND = col(0xe2c896), INDIGO = col(0x27407a), INDIGOD = col(0x1a2c58), RED = col(0xc4533a), SAFFRON = col(0xe2a232), TEAL = col(0x2e8a82), OLIVE = col(0x6f7b4a);
const LEATHER = col(0x8a5a34), WOOD = col(0x7a5234), STRAW = col(0xc89c58), DATE = col(0x7a3c1c), DATEG = col(0xd8862a), CLAY = col(0xc0714a), CLAYD = col(0x9a553a), GOLD = col(0xe8b84a), HIDE = col(0x8a6448);

/** A flat-wound cloth about the head: rolls stacked from the brow up to `top` head radii, `wide` at the fattest. */
function wound(c: PersonCtx, colour: ReturnType<typeof col>, wide: number, top: number): void {
  const hr = c.hr, y = c.headY + hr * 0.46, h = (top - 0.46) * hr;
  c.loft([[y, hr * 1.1, hr * 1.08, mulc(colour, 0.86)], [y + h * 0.18, hr * wide, hr * wide * 0.97, colour], [y + h * 0.4, hr * wide * 0.9, hr * wide * 0.87, mulc(colour, 0.84)], [y + h * 0.6, hr * wide * 0.97, hr * wide * 0.94, colour], [y + h * 0.86, hr * wide * 0.66, hr * wide * 0.64, mulc(colour, 0.92)], [y + h, 0, 0, colour]]);
}

const harvester: Character = {
  name: 'date harvester', kind: 'adult', jobs: ['palm-garden'], tall: 0.07,
  build: { leg: 1.06, width: 0.98, shoulders: 1.06 }, face: { beard: 'goatee', brows: 'thick', ears: true },
  top: () => SAND, pants: () => WHITE, shoes: () => LEATHER, hem: () => 0.05, flare: 1.34, short: () => true,
  legBands: (c) => [[1.35, 2, c.skin(0.97)]],
  armBands: () => [[0.8, 1.0, RED]],
  trims: () => [[0.05, 0.064, OLIVE, 0.0018], [0.097, 0.113, RED, 0.0038]],
  hair: hair.under,
  dress: (c) => {
    const hr = c.hr, y = c.headY + hr * 0.9;
    c.shell(1.13, { front: 0.6, side: 0.15, back: -0.35 }, RED);
    strap(c, [[-0.026, 0.162], [0.028, 0.102]], LEATHER, 0.0042);
    if (c.seated) return;
    // a ring of cloth and a broad basket of dates carried on the head
    c.on('head', () => {
      hoop(c, [0, y + hr * 0.26, 0], hr * 0.7, hr * 0.7, 1, hr * 0.2, WHITE, 10);
      c.loft([[y + hr * 0.3, hr * 0.8, hr * 0.8, mulc(STRAW, 0.75)], [y + hr * 0.46, hr * 1.25, hr * 1.25, STRAW], [y + hr * 0.92, hr * 1.6, hr * 1.6, STRAW], [y + hr * 1.02, hr * 1.66, hr * 1.66, mulc(STRAW, 0.7)], [y + hr * 0.94, 0, 0, mulc(STRAW, 0.6)]]);
      const n2 = c.lod === 2 ? 4 : 11;
      for (let i = 0; i < n2; i++) { const a = i * 2.4, r = hr * (i ? 0.45 + 0.75 * ((i * 7) % 5) / 5 : 0); c.ell([Math.sin(a) * r, y + hr * (1.12 + (i ? 0 : 0.3)), Math.cos(a) * r], [hr * 0.36, hr * 0.3, hr * 0.36], i % 3 ? DATE : DATEG, 0.45); }
    });
  },
};
const child: Character = {
  name: 'child', kind: 'kid', face: { brows: 'thin', ears: true },
  lower: 'robe', top: () => TEAL, shoes: () => LEATHER, hem: () => 0.04, flare: 1.34, cuffWidth: 1.3,
  armBands: () => [[1.74, 2, SAFFRON]],
  trims: () => [[0.04, 0.054, SAFFRON, 0.0016], [0.156, 0.17, SAFFRON, 0.0026]],
  hair: hair.under,
  dress: (c) => {
    const hr = c.hr, y = c.headY + hr * 0.5;
    c.loft([[y, hr * 1.12, hr * 1.1, WHITE], [y + hr * 0.14, hr * 1.14, hr * 1.12, RED], [y + hr * 0.26, hr * 1.1, hr * 1.08, WHITE], [y + hr * 0.6, hr * 0.78, hr * 0.77, WHITE], [y + hr * 0.76, 0, 0, WHITE]]); // a skullcap
    if (c.lod < 2) c.on('body', () => c.tube([surf(c, 0.165, 0, 0.002), surf(c, 0.13, 0, 0.003)], [0.0034, 0.0034], SAFFRON));
    held(c, -1, (h) => { // a toy camel of clay on a stick
      const at = add(h, -0.02, -0.004, 0.022);
      rod(c, h, at, 0.0028, WOOD);
      c.ell(at, [0.012, 0.012, 0.022], SAND, 0.7);
      c.ell(add(at, 0, 0.013, -0.002), [0.007, 0.01, 0.009], SAND, 0.5);
      c.tube([add(at, 0, 0.004, 0.018), add(at, 0, 0.026, 0.03)], [0.0048, 0.0048], SAND);
      c.ell(add(at, 0, 0.03, 0.034), [0.0065, 0.0065, 0.01], SAND, 0.5);
    });
  },
};
const guide: Character = {
  name: 'caravan guide', kind: 'adult', tall: 0.04,
  build: { leg: 1.14, torso: 1.04, width: 0.94 }, face: { brows: 'thick' },
  lower: 'robe', top: () => INDIGO, shoes: () => LEATHER, hem: () => 0.022, flare: 1.44, cuffWidth: 2.2,
  armBands: () => [[1.76, 2, SAND]],
  trims: () => [[0.022, 0.034, INDIGOD, 0.0016], [0.098, 0.11, LEATHER, 0.003]],
  dress: (c) => {
    const hr = c.hr, hy = c.headY;
    // the tagelmust: a tall wound turban and a veil across nose and mouth, only the eyes showing
    c.shell(1.15, { front: 0.55, side: -0.85, back: -0.95 }, INDIGOD);
    wound(c, INDIGOD, 1.42, 1.82);
    c.loft([[hy - hr * 1.12, hr * 0.62, hr * 0.62, mulc(INDIGOD, 0.84)], [hy - hr * 0.9, hr * 0.98, hr * 1.0, INDIGOD], [hy - hr * 0.55, hr * 1.1, hr * 1.14, INDIGOD], [hy - hr * 0.3, hr * 1.06, hr * 1.12, mulc(INDIGOD, 1.2)]], 1, -Math.PI * 0.56, Math.PI * 0.56);
    c.on('head', () => c.tube([[-hr * 0.7, hy + hr * 0.4, -hr * 1.05], [-hr * 0.9, hy - hr * 0.9, -hr * 1.3], [-hr * 0.8, hy - hr * 2.0, -hr * 1.15]], [hr * 0.22, hr * 0.24, hr * 0.14], INDIGOD));
    for (const s of [-1, 1]) strap(c, [[s * 0.026, 0.163], [-s * 0.024, 0.11]], LEATHER, 0.004);
    c.on('body', () => c.ell(surf(c, 0.137, 0, 0.009), [0.0105, 0.012, 0.004], GOLD, 0.5, 0.6)); // an amulet where the straps cross
    held(c, -1, (h) => { rod(c, add(h, 0, -0.07, 0.008), add(h, -0.006, 0.075, 0.006), 0.0038, WOOD); c.ell(add(h, -0.006, 0.078, 0.006), [0.007, 0.007, 0.007], LEATHER, 0.5); }); // a camel stick
  },
};
const potter: Character = {
  name: 'potter', kind: 'dress', jobs: ['pottery-yard'],
  build: { hips: 1.14, width: 1.04, leg: 0.94 }, face: {},
  lower: 'robe', top: () => RED, shoes: () => LEATHER, hem: () => 0.024, flare: 1.34, short: () => true,
  armBands: () => [[0.8, 1.02, SAND]],
  trims: () => [[0.024, 0.036, SAFFRON, 0.0016], [0.1, 0.11, WOOD, 0.003]],
  hair: hair.bun(-0.3, 0.55),
  dress: (c) => {
    const hr = c.hr, hy = c.headY;
    c.shell(1.17, { front: 0.6, side: 0.05, back: -0.3 }, SAFFRON); // a kerchief knotted behind
    for (const s of [-1, 1]) c.on('head', () => c.tube([[0, hy - hr * 0.1, -hr * 1.18], [s * hr * 0.55, hy - hr * 0.85, -hr * 1.34]], [hr * 0.2, hr * 0.08], SAFFRON));
    c.apron(0.036, 0.108, col(0xb89a78));
    if (c.lod === 0) for (const [x, y] of [[0.012, 0.08], [-0.016, 0.062]]) c.on('body', () => c.ell(surf(c, y!, x!, 0.006), [0.007, 0.006, 0.002], CLAYD, 0.5));
    if (c.seated) return;
    c.on('body', () => { // a big jar on the hip
      const at: V = [-0.066, 0.112, 0.004];
      c.ell(at, [0.028, 0.033, 0.028], CLAY);
      c.ell(add(at, 0, 0.036, 0), [0.013, 0.012, 0.013], CLAY, 0.7, 0.5);
      c.ell(add(at, 0, 0.048, 0), [0.018, 0.005, 0.018], CLAYD, 0.6);
      hoop(c, add(at, 0, 0.008, 0), 0.028, 0.028, 1, 0.0026, SAND, 10);
    });
  },
};
const drummer: Character = {
  name: 'drummer', kind: 'adult',
  build: { width: 1.02, leg: 1.0, shoulders: 1.04 }, face: { beard: 'full', beardColour: col(0x2a2024), brows: 'thick', ears: true }, hairColour: col(0x2a2024),
  lower: 'robe', top: () => WHITE, shoes: () => SAFFRON, shoeLen: 1.25, hem: () => 0.046, flare: 1.26, cuffWidth: 1.6,
  trims: () => [[0.046, 0.058, TEAL, 0.0016], [0.098, 0.118, SAFFRON, 0.0036]],
  hair: hair.crop,
  dress: (c) => {
    c.shell(1.16, { front: 0.62, side: 0.3, back: -0.1 }, TEAL);
    c.roll(c.headY + c.hr * 0.55, c.hr * 0.17, c.hr * 0.12, WHITE, c.hr * 1.08, c.hr * 1.04); // a low wound cap
    for (const s of [-1, 1]) strap(c, [[s * 0.024, 0.163], [s * 0.028, 0.118]], TEAL, 0.009); // an open waistcoat
    for (const s of [-1, 1]) strap(c, [[s * 0.024, 0.163], [s * 0.02, 0.118]], TEAL, 0.009, true);
    held(c, -1, (h) => { // a frame drum held up beside him
      const at = add(h, -0.03, 0.036, 0.012), R = 0.052;
      c.slab(oval(c, at, R, R, 2, 14), add(at, 0, 0, 0.011), add(at, 0, 0, -0.011), (_j, side) => (side === 0 ? col(0xf4e4bc) : col(0xd8bc8a)));
      hoop(c, at, R, R, 2, 0.0065, WOOD, 14);
      if (c.lod === 0) for (let i = 0; i < 6; i++) c.ell(add(at, Math.cos(i * 1.05) * R * 1.1, Math.sin(i * 1.05) * R * 1.1, 0), [0.0048, 0.0048, 0.0048], GOLD, 0.4);
    });
  },
};
const trader: Character = {
  name: 'spice trader', kind: 'adult', jobs: ['date-mats'], tall: 0.04,
  build: { width: 1.22, belly: 0.032, leg: 0.95, torso: 1.03 }, face: { beard: 'moustache', beardColour: col(0x4a2c20), brows: 'thick', ears: true },
  lower: 'robe', top: () => SAFFRON, shoes: () => RED, shoeLen: 1.3, hem: () => 0.028, flare: 1.3, cuffWidth: 2.0,
  armBands: () => [[0.45, 0.65, RED], [1.1, 1.3, RED], [1.74, 2, WHITE]],
  trims: () => [[0.028, 0.044, RED, 0.0016], [0.056, 0.07, TEAL, 0.0012], [0.082, 0.092, RED, 0.0014], [0.098, 0.116, TEAL, 0.0042], [0.128, 0.137, RED, 0.0014], [0.147, 0.155, TEAL, 0.0012]],
  dress: (c) => {
    const hr = c.hr, hy = c.headY;
    c.shell(1.13, { front: 0.6, side: 0.1, back: -0.45 }, RED);
    wound(c, RED, 1.56, 1.6);
    c.knot([0, hy + hr * 0.94, hr * 1.48], [hr * 0.2, hr * 0.24, hr * 0.14], GOLD, 0.5); // a jewel on the turban
    for (const [x, colr] of [[-0.028, HIDE], [0.03, LEATHER]] as const) c.on('body', () => { c.ell(surf(c, 0.085, x, 0.012), [0.013, 0.017, 0.011], colr, 0.8); c.ell(surf(c, 0.103, x, 0.01), [0.006, 0.004, 0.006], GOLD, 0.4); });
  },
};
const weaver: Character = {
  name: 'weaver', kind: 'dress', jobs: ['shaduf-well'],
  build: { leg: 1.02, width: 0.94 }, face: { brows: 'thin' }, hairColour: col(0x241c20),
  lower: 'robe', top: () => col(0x7a2e52), shoes: () => LEATHER, hem: () => 0.014, flare: 1.4, cuffWidth: 1.5,
  armBands: () => [[1.56, 1.68, GOLD], [1.82, 2, TEAL]],
  trims: () => [[0.014, 0.028, TEAL, 0.0016], [0.034, 0.04, SAFFRON, 0.001], [0.1, 0.11, GOLD, 0.0026]],
  hair: hair.long,
  dress: (c) => {
    const hr = c.hr;
    // a patterned shawl: a fringed point down the back, its ends over the shoulders
    c.loft([[0.114, 0.066, 0.048, TEAL], [0.12, 0.066, 0.048, WHITE], [0.132, 0.06, 0.044, WHITE], [0.138, 0.058, 0.042, SAFFRON], [0.152, 0.05, 0.038, TEAL], [0.166, 0.03, 0.029, TEAL]], 1, Math.PI * 0.3, Math.PI * 1.7);
    c.on('body', () => c.slab([[-0.056, 0.116, -0.036], [0, 0.128, -0.05], [0.056, 0.116, -0.036], [0, 0.056, -0.052]], [0, 0.108, -0.058], [0, 0.108, -0.034], (j) => (j === 3 ? RED : TEAL)));
    // the coin headband
    c.on('head', () => c.tube([-1.4, -0.7, 0, 0.7, 1.4].map((a) => c.headPt(a, 0.66, 1.18)), Array<number>(5).fill(hr * 0.06), RED));
    for (const az of c.lod === 2 ? [-0.5, 0, 0.5] : [-1.1, -0.74, -0.37, 0, 0.37, 0.74, 1.1]) c.knot(c.headPt(az, 0.5, 1.2), [hr * 0.13, hr * 0.15, hr * 0.07], GOLD, 0.45);
  },
};
const carrier: Character = {
  name: 'water carrier', kind: 'adult', elder: true, jobs: ['seguia-gate'],
  build: { leg: 0.96, width: 0.98, stoop: 0.026 }, face: { beard: 'full', beardColour: col(0xf2efe8), brows: 'thick', wrinkles: true }, hairColour: col(0xe6e2da),
  lower: 'robe', top: () => col(0xb89068), shoes: () => LEATHER, hem: () => 0.038, flare: 1.34, cuffWidth: 1.5,
  trims: () => [[0.038, 0.05, WOOD, 0.0016], [0.096, 0.106, OLIVE, 0.0032]],
  dress: (c) => {
    const hr = c.hr, hy = c.headY;
    // a loose white head cloth held by a dark cord
    c.shell(1.18, { front: 0.55, side: -0.95, back: -1.25, flare: 0.16 }, WHITE);
    c.roll(hy + hr * 0.6, hr * 0.1, hr * 0.09, col(0x2a2428), hr * 1.14, hr * 1.1);
    strap(c, [[0.03, 0.164], [-0.024, 0.11]], HIDE, 0.005);
    strap(c, [[0.03, 0.164], [-0.024, 0.11]], HIDE, 0.005, true);
    c.on('body', () => { // the goatskin water bag at his side, with a brass cup
      c.ell([-0.056, 0.092, -0.012], [0.026, 0.032, 0.042], HIDE, 1);
      c.tube([[-0.058, 0.108, 0.022], [-0.062, 0.12, 0.04]], [0.008, 0.0055], HIDE);
      c.ell([-0.052, 0.096, 0.038], [0.008, 0.009, 0.008], GOLD, 0.5);
    });
  },
};

export const oasisCast: readonly Character[] = [harvester, child, guide, potter, drummer, trader, weaver, carrier];
