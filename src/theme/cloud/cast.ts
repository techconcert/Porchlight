// Cloudrest's cast (R14, #206): a sky town in Edwardian working clothes. Balloon pilot, child with a pinwheel, kite maker, wind singer, mail glider, cloud shepherd, bridge keeper, stargazer.
import { col, mulc, type V } from '../geo';
import type { Character } from '../people';
import { add, buttons, held, hoop, rod, strap, surf } from '../castkit';
import * as hair from '../hairkit';

const LEATHER = col(0x5a3e2b), TAN = col(0xb07c46), GOGGLE = col(0x9fd4ec), BRASS = col(0xd9a441), WHITE = col(0xf8f4e8), CANVAS = col(0xe9dcc0), WOOD = col(0x8a6038);
const RED = col(0xd8452e), SUN = col(0xf0b030), TEAL = col(0x2e8a82), SKY = col(0x9fd4e4), PLUM = col(0x5a4a82), NAVY = col(0x23305a), SAGE = col(0x8aa070), ROPE = col(0xd0ac6c), FELT = col(0x8a7a64);

const pilot: Character = {
  name: 'balloon pilot', kind: 'dress', jobs: ['weather-post'],
  build: { leg: 1.08, width: 0.98, shoulders: 1.08 }, face: { brows: 'thick' },
  top: () => TAN, pants: () => col(0x4a4238), shoes: () => LEATHER, shoeLen: 1.12, hands: () => LEATHER, hem: () => 0.042, flare: 1.34,
  legBands: () => [[1.12, 2, LEATHER]],
  armBands: () => [[1.68, 2, LEATHER]],
  trims: () => [[0.042, 0.052, LEATHER, 0.0018], [0.096, 0.108, LEATHER, 0.0032]],
  hair: hair.under,
  dress: (c) => {
    const hr = c.hr, hy = c.headY;
    buttons(c, [0.122, 0.14], BRASS, 0.014, 0.0045); buttons(c, [0.122, 0.14], BRASS, -0.014, 0.0045);
    // a leather flying cap with ear flaps, goggles pushed up
    c.shell(1.18, { front: 0.58, side: -0.35, back: -0.5, lift: 0.04 }, LEATHER);
    for (const s of [-1, 1]) c.on('head', () => c.tube([[s * hr * 1.12, hy - hr * 0.2, hr * 0.1], [s * hr * 1.14, hy - hr * 0.72, hr * 0.16], [s * hr * 0.98, hy - hr * 1.12, hr * 0.24]], [hr * 0.24, hr * 0.19, hr * 0.08], LEATHER));
    c.roll(hy + hr * 0.55, hr * 0.09, hr * 0.06, col(0x2a201a), hr * 1.09, hr * 1.05);
    for (const s of [-1, 1]) { c.disc(s * 0.34, 0.72, 0.3, 0.23, BRASS, 1.2); c.disc(s * 0.34, 0.72, 0.21, 0.15, GOGGLE, 1.25); }
    c.roll(0.163, 0.011, 0.008, WHITE, 0.029, 0.027); // a long white scarf streaming behind
    if (!c.placed) c.on('body', () => c.tube([[0.012, 0.163, -0.03], [0.03, 0.166, -0.066], [0.052, 0.152, -0.096], [0.078, 0.158, -0.122]], [0.0095, 0.0085, 0.0075, 0.0045], WHITE));
  },
};
const child: Character = {
  name: 'child', kind: 'kid', face: { freckles: true, ears: true },
  build: { leg: 1.05, width: 0.94 },
  top: () => SUN, pants: () => col(0x4a5a70), shoes: () => LEATHER, hem: () => 0.084, short: () => true,
  legBands: (c) => [[1.1, 1.62, c.skin(0.97)], [1.62, 1.85, RED]],
  hair: hair.quiff,
  dress: (c) => {
    for (const s of [-1, 1]) { strap(c, [[s * 0.018, 0.096], [s * 0.022, 0.163]], RED, 0.0038); strap(c, [[s * 0.022, 0.163], [-s * 0.012, 0.096]], RED, 0.0038, true); }
    c.roll(0.094, 0.006, 0.0035, col(0x4a5a70));
    held(c, -1, (h) => { // a pinwheel
      const at = add(h, -0.03, 0.1, 0.012);
      rod(c, h, at, 0.003, WOOD);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.3, p = (r: number, t: number): V => add(at, Math.cos(a + t) * r, Math.sin(a + t) * r, 0.006);
        c.slab([at, p(0.046, 0), p(0.034, 0.9)], add(p(0.022, 0.4), 0, 0, 0.006), add(p(0.022, 0.4), 0, 0, -0.004), [RED, TEAL, WHITE, SKY][i]!);
      }
      c.ell(add(at, 0, 0, 0.012), [0.006, 0.006, 0.005], BRASS, 0.5);
    });
  },
};
const kiteMaker: Character = {
  name: 'kite maker', kind: 'dress', jobs: ['rope-walk'], tall: 0.02,
  build: { hips: 1.08, width: 0.94 }, face: { glasses: col(0x8a6a2a) },
  lower: 'skirt', top: () => TEAL, pants: () => TEAL, shoes: () => LEATHER, hem: () => 0.038, flare: 1.55, short: () => true,
  legBands: () => [[1.2, 2, col(0x5a4a48)]],
  trims: () => [[0.038, 0.05, SUN, 0.0016], [0.098, 0.108, LEATHER, 0.003]],
  hair: hair.bun(0.35, 0.5),
  dress: (c) => {
    const hr = c.hr, hy = c.headY;
    c.apron(0.046, 0.108, CANVAS);
    if (c.lod < 2) for (const x of [-0.018, 0.016]) c.on('body', () => c.ell(surf(c, 0.078, x, 0.007), [0.011, 0.01, 0.004], mulc(CANVAS, 0.8), 0.5, 0.5));
    c.shell(1.15, { front: 0.62, side: 0.12, back: -0.3 }, RED); // a kerchief with its knot on top
    for (const s of [-1, 1]) c.knot([s * hr * 0.32, hy + hr * 1.22, hr * 0.2], [hr * 0.36, hr * 0.17, hr * 0.17], RED, 0.6);
    c.knot([0, hy + hr * 1.18, hr * 0.22], [hr * 0.17, hr * 0.16, hr * 0.16], mulc(RED, 0.85), 0.5);
    if (c.placed) return;
    for (const s of [-1, 1]) strap(c, [[s * 0.024, 0.163], [s * 0.024, 0.12]], LEATHER, 0.0035);
    c.on('body', () => { // a great kite slung on the back
      const z = -0.052, pts: V[] = [[0, 0.3, z - 0.02], [-0.072, 0.204, z - 0.01], [0, 0.064, z], [0.072, 0.204, z - 0.01]], mid: V = [0, 0.19, z - 0.018];
      c.slab(pts, [mid[0], mid[1], mid[2] - 0.01], [mid[0], mid[1], mid[2] + 0.008], (j) => [RED, SUN, TEAL, SKY][j % 4]!);
      rod(c, [0, 0.29, z - 0.028], [0, 0.072, z - 0.01], 0.0028, WOOD);
      rod(c, [-0.068, 0.204, z - 0.018], [0.068, 0.204, z - 0.018], 0.0028, WOOD);
      rod(c, [0, 0.13, -0.03], [0, 0.135, z - 0.008], 0.006, LEATHER);
      c.tube([[0, 0.066, z], [0.02, 0.046, z - 0.012], [0.008, 0.026, z - 0.004]], [0.0022, 0.0022, 0.0022], WHITE);
    });
  },
};
const singer: Character = {
  name: 'wind singer', kind: 'dress', tall: 0.01,
  build: { leg: 1.08, torso: 1.02, width: 0.9 }, face: { brows: 'thin' },
  lower: 'robe', top: () => SKY, shoes: () => WHITE, hem: () => 0.012, flare: 1.75, cuffWidth: 3.4,
  armBands: () => [[1.66, 1.8, WHITE], [1.9, 2, PLUM]],
  trims: () => [[0.012, 0.03, WHITE, 0.0016], [0.046, 0.054, PLUM, 0.001], [0.108, 0.118, PLUM, 0.003]],
  hair: hair.long,
  dress: (c) => {
    const hr = c.hr, hy = c.headY;
    c.roll(hy + hr * 0.62, hr * 0.09, hr * 0.08, PLUM, hr * 1.08, hr * 1.04); // a ribbon circlet
    c.on('head', () => { // hair and ribbons caught by the wind
      c.tube([[-hr * 0.2, hy - hr * 0.3, -hr * 0.9], [-hr * 0.9, hy - hr * 0.75, -hr * 1.45], [-hr * 1.7, hy - hr * 0.8, -hr * 1.65], [-hr * 2.35, hy - hr * 0.45, -hr * 1.7]], [hr * 0.62, hr * 0.56, hr * 0.36, hr * 0.08], c.hair());
      for (const [dy, colr] of [[0.6, PLUM], [0.2, WHITE]] as const) c.tube([[-hr * 0.9, hy + hr * dy, -hr * 0.6], [-hr * 1.6, hy + hr * (dy + 0.15), -hr * 1.05], [-hr * 2.3, hy + hr * (dy - 0.05), -hr * 1.3], [-hr * 2.8, hy + hr * (dy + 0.12), -hr * 1.4]], [hr * 0.14, hr * 0.17, hr * 0.13, hr * 0.05], colr);
    });
  },
};
const glider: Character = {
  name: 'mail glider', kind: 'adult', tall: 0.02,
  build: { leg: 1.1, width: 0.86, shoulders: 1.06 }, face: { beard: 'stubble', ears: true },
  top: () => RED, pants: () => col(0x3a3f4a), shoes: () => LEATHER, shoeLen: 1.2, hands: () => LEATHER, hem: () => 0.084,
  legBands: () => [[1.3, 2, LEATHER]],
  armBands: () => [[1.7, 2, LEATHER]],
  trims: () => [[0.094, 0.106, LEATHER, 0.003], [0.155, 0.168, WHITE, 0.0024]],
  hair: hair.under,
  dress: (c) => {
    const hr = c.hr, hy = c.headY;
    c.shell(1.17, { front: 0.62, side: 0.1, back: -0.4 }, NAVY); // a close leather helmet with little wings
    for (const s of [-1, 1]) c.on('head', () => c.slab([[s * hr * 1.12, hy + hr * 0.1, hr * 0.2], [s * hr * 1.75, hy + hr * 1.05, -hr * 0.55], [s * hr * 1.5, hy + hr * 0.4, -hr * 0.45], [s * hr * 1.7, hy + hr * 0.25, -hr * 0.8], [s * hr * 1.12, hy - hr * 0.15, -hr * 0.4]], [s * hr * 1.45, hy + hr * 0.35, -hr * 0.2], [s * hr * 1.0, hy + hr * 0.25, -hr * 0.2], WHITE));
    for (const s of [-1, 1]) strap(c, [[s * 0.022, 0.1], [s * 0.028, 0.14], [s * 0.022, 0.163]], LEATHER, 0.0042);
    if (c.placed) return;
    c.on('body', () => { // the folded wings on the back
      for (const s of [-1, 1]) {
        c.slab([[s * 0.008, 0.158, -0.038], [s * 0.05, 0.3, -0.052], [s * 0.07, 0.236, -0.056], [s * 0.066, 0.14, -0.052], [s * 0.052, 0.07, -0.05], [s * 0.012, 0.09, -0.04]], [s * 0.038, 0.17, -0.064], [s * 0.038, 0.17, -0.036], (j) => (j === 2 || j === 3 ? RED : CANVAS));
        rod(c, [s * 0.006, 0.12, -0.038], [s * 0.05, 0.296, -0.056], 0.0042, WOOD);
      }
      c.ell([0, 0.12, -0.046], [0.024, 0.036, 0.018], LEATHER, 0.8, 0.6); // the mail bag
    });
  },
};
const shepherd: Character = {
  name: 'cloud shepherd', kind: 'adult', jobs: ['terrace-plot', 'beehives'], tall: 0.04,
  build: { width: 1.14, belly: 0.012, leg: 0.95 }, face: { beard: 'goatee', brows: 'thick' },
  top: () => SAGE, pants: () => col(0x5a5448), shoes: () => LEATHER, hem: () => 0.056, flare: 1.36, cuffWidth: 1.4,
  legBands: () => [[1.3, 2, col(0x7a5a3a)]],
  armBands: () => [[1.72, 2, WHITE]],
  trims: () => [[0.056, 0.072, WHITE, 0.003], [0.096, 0.106, LEATHER, 0.003]],
  hair: hair.crop,
  dress: (c) => {
    const hr = c.hr, hy = c.headY, y = hy + hr * 0.6;
    // a great fleecy collar, soft as a small cloud
    const k = c.lod === 2 ? 6 : 10;
    c.on('body', () => { for (let i = 0; i < k; i++) { const a = (i / k) * Math.PI * 2; c.ell([Math.sin(a) * 0.042, 0.158 + (i % 2) * 0.004, Math.cos(a) * 0.034], [0.02, 0.017, 0.02], mulc(WHITE, i % 2 ? 0.95 : 1), 0.6); } });
    // a wide felt hat with a round crown
    c.loft([[y, hr * 1.04, hr * 1.04, mulc(FELT, 0.7)], [y - hr * 0.12, hr * 1.9, hr * 1.9, mulc(FELT, 0.84)], [y + hr * 0.06, hr * 1.96, hr * 1.96, FELT], [y + hr * 0.16, hr * 1.12, hr * 1.12, SAGE], [y + hr * 0.34, hr * 1.1, hr * 1.1, FELT], [y + hr * 0.72, hr * 0.94, hr * 0.94, FELT], [y + hr * 0.98, hr * 0.56, hr * 0.56, FELT], [y + hr * 1.08, 0, 0, FELT]]);
    held(c, -1, (h) => { // a long whisk with a tuft, for herding mist
      rod(c, add(h, 0, -0.06, 0.008), add(h, -0.01, 0.12, 0.006), 0.0038, WOOD);
      for (const [dx, dy, r] of [[0, 0.132, 0.022], [-0.018, 0.122, 0.015], [0.014, 0.146, 0.015], [-0.008, 0.156, 0.013]]) c.ell(add(h, dx! - 0.01, dy!, 0.006), [r!, r! * 0.85, r!], WHITE, 0.6);
    });
  },
};
const keeper: Character = {
  name: 'bridge keeper', kind: 'adult', jobs: ['fog-nets'], tall: 0.03,
  build: { width: 1.1, shoulders: 1.1, torso: 1.06 }, face: { beard: 'moustache', beardColour: col(0x6a4a34), brows: 'thick', ears: true },
  top: () => NAVY, pants: () => col(0x3a3a44), shoes: () => col(0x2a2228), shoeLen: 1.14, hem: () => 0.064, flare: 1.18,
  trims: () => [[0.064, 0.074, col(0x182446), 0.0018], [0.156, 0.169, WHITE, 0.0028]],
  armBands: () => [[1.8, 1.9, BRASS]],
  hair: hair.under,
  dress: (c) => {
    const hr = c.hr, y = c.headY + hr * 0.56, felt = col(0x2a242c);
    buttons(c, [0.078, 0.096, 0.116, 0.136], BRASS, 0, 0.0048);
    // a bowler hat
    c.loft([[y, hr * 1.04, hr * 1.02, felt], [y - hr * 0.08, hr * 1.46, hr * 1.42, felt], [y + hr * 0.1, hr * 1.5, hr * 1.46, felt], [y + hr * 0.14, hr * 1.1, hr * 1.08, TEAL], [y + hr * 0.34, hr * 1.1, hr * 1.08, felt], [y + hr * 0.78, hr * 0.98, hr * 0.96, felt], [y + hr * 1.02, hr * 0.6, hr * 0.6, felt], [y + hr * 1.1, 0, 0, felt]]);
    // a coil of rope over one shoulder, across the body
    c.on('body', () => {
      for (let k = 0; k < (c.lod === 2 ? 1 : 3); k++) {
        const n2 = c.lod === 2 ? 8 : 14, g = k * 0.003;
        c.tube(Array.from({ length: n2 + 1 }, (_, i): V => { const a = (i / n2) * Math.PI * 2, u = Math.cos(a); return [u * (0.044 + g), 0.124 + u * 0.038 + (k - 1) * 0.008, Math.sin(a) * (0.042 + g)]; }), Array<number>(n2 + 1).fill(0.006), mulc(ROPE, k === 1 ? 1 : 0.86));
      }
    });
    held(c, -1, (h) => { // a hand lamp
      rod(c, h, add(h, -0.006, -0.018, 0.008), 0.0025, felt);
      c.ell(add(h, -0.006, -0.036, 0.008), [0.014, 0.018, 0.014], col(0xffd873), 0.8);
      for (const dy of [-0.018, -0.056]) c.ell(add(h, -0.006, dy, 0.008), [0.015, 0.005, 0.015], BRASS, 0.5);
    });
  },
};
const stargazer: Character = {
  name: 'stargazer', kind: 'adult', elder: true, tall: 0.1,
  build: { leg: 0.98, torso: 0.96, width: 0.94, stoop: 0.02 }, face: { beard: 'full', beardColour: col(0xf2f0ec), glasses: col(0xd9a441), wrinkles: true }, hairColour: col(0xe6e4de),
  lower: 'robe', top: () => PLUM, shoes: () => col(0x3a2a48), shoeLen: 1.3, hem: () => 0.018, flare: 1.55, cuffWidth: 2.0,
  armBands: () => [[1.74, 2, SUN]],
  trims: () => [[0.018, 0.032, SUN, 0.0016], [0.102, 0.11, BRASS, 0.0028]],
  hair: hair.fringe,
  dress: (c) => {
    const hr = c.hr, y = c.headY + hr * 0.56, h = c.seated ? 0.6 : 1;
    // a tall pointed cap, its tip nodding
    c.loft([[y, hr * 1.16, hr * 1.14, SUN], [y + hr * 0.16, hr * 1.14, hr * 1.12, NAVY], [y + hr * 0.85 * h, hr * 0.78, hr * 0.76, NAVY, -hr * 0.1], [y + hr * 1.6 * h, hr * 0.44, hr * 0.42, NAVY, -hr * 0.3], [y + hr * 2.25 * h, hr * 0.16, hr * 0.16, NAVY, -hr * 0.62], [y + hr * 2.36 * h, 0, 0, NAVY, -hr * 0.72]]);
    for (const [az, el] of [[0.5, 1.02], [-0.7, 0.9]]) c.knot(c.headPt(az!, el!, 1.34), [hr * 0.11, hr * 0.11, hr * 0.11], SUN, 0.5);
    for (const [x, yy] of [[0.022, 0.082], [-0.026, 0.058], [0.004, 0.04], [-0.014, 0.134]]) buttons(c, [yy!], SUN, x!, 0.004); // stars on the gown
    held(c, -1, (h0) => { // a brass telescope
      const a = add(h0, 0.006, -0.02, 0.012), m = add(h0, -0.01, 0.022, 0.012), z = add(h0, -0.028, 0.07, 0.012);
      rod(c, a, m, 0.0062, BRASS); rod(c, m, z, 0.0095, col(0x8a5a2c));
      c.ell(z, [0.0115, 0.006, 0.0115], BRASS, 0.5); c.ell(a, [0.008, 0.005, 0.008], BRASS, 0.5);
      hoop(c, m, 0.0095, 0.0095, 1, 0.0026, BRASS, 8);
    });
  },
};

export const cloudCast: readonly Character[] = [pilot, child, kiteMaker, singer, glider, shepherd, keeper, stargazer];
