// Kelp Hollow's cast (R14, #206): a diver village. Brass-helmet diver, child in a bubble helmet, freediver with a monofin, marine biologist, kelp farmer, mechanic, captain, reef gardener.
// Each has two looks: `out` with breathing gear (everywhere outside the habitats) and `home`, the same person inside a habitat without it (render/domes.ts).
import { col, mulc, type V } from '../geo';
import type { Character, PersonCtx } from '../people';
import { add, buttons, held, hoop, rod, strap, surf } from '../castkit';
import * as hair from '../hairkit';

const BRASS = col(0xd99c34), BRASSL = col(0xf6d27a), LENS = col(0x1c6074), GLINT = col(0xe2fbff), CANVAS = col(0xc9b488), BOOT = col(0x4a4038), DARK = col(0x1c2a36), WHITE = col(0xf2f6f4);
const ORANGE = col(0xf08a3c), YELLOW = col(0xf0d050), CORAL = col(0xf0709a), TEAL = col(0x2e7d7a), NAVY = col(0x24365e), KELP = col(0x5c9a3a), NET = col(0xb89a64), STEEL = col(0x8fa0a8), SILVER = col(0xc8d4da), RUBBER = col(0x2a3038);

/** A member's two looks: the gear (`out`) goes on over the person (`base`), whose clothes `home` may change. */
interface Diver { base: Character; out: Partial<Character>; home: Partial<Character> }
const both = (base: Character, out: Partial<Character>, home: Partial<Character>): Diver => ({ base, out, home });

/** An eye mask across the face: frame, glass and a glint. */
function mask(c: PersonCtx, frame: ReturnType<typeof col>, el = -0.02): void {
  c.disc(0, el, 0.66, 0.34, frame, 1.1);
  c.disc(0, el, 0.55, 0.24, LENS, 1.15);
  if (c.lod < 2) c.disc(-0.22, el + 0.08, 0.13, 0.055, GLINT, 1.22);
}
/** A mouthpiece with its hose over the shoulder to the back. */
function mouthpiece(c: PersonCtx, colour: ReturnType<typeof col>): void {
  const hr = c.hr, hy = c.headY;
  c.knot(c.headPt(0, -0.48, 1.12), [hr * 0.22, hr * 0.16, hr * 0.16], colour, 0.55);
  if (c.lod < 2) c.on('head', () => c.tube([c.headPt(0.1, -0.52, 1.14), c.headPt(1.0, -0.66, 1.22), [hr * 0.95, hy - hr * 1.05, -hr * 0.3], [hr * 0.4, 0.15, -0.042]], [0.0042, 0.0042, 0.0042, 0.0042], colour));
}
const tank = (c: PersonCtx, x: number, colour: ReturnType<typeof col>, r = 0.02, h = 0.046): void => {
  c.on('body', () => { c.ell([x, 0.126, -0.03 - r], [r, h, r], colour, 1, 0.7); if (c.lod === 0) c.ell([x, 0.126 + h, -0.03 - r], [0.008, 0.008, 0.008], BRASS, 0.6); });
};
/** Long swimming fins on the feet. */
const FINS = (colour: ReturnType<typeof col>): Partial<Character> => ({ shoes: () => colour, shoeLen: 1.75 });

const helmetDiver = both({
  name: 'helmet diver', kind: 'adult', jobs: ['dive-locker'], tall: 0.03,
  build: { width: 1.12, shoulders: 1.1, leg: 0.95 }, face: { beard: 'stubble', brows: 'thick', ears: true },
  top: () => CANVAS, pants: () => CANVAS, shoes: () => BOOT, hem: () => 0.082, cuffWidth: 1.35,
  trims: () => [[0.096, 0.108, BOOT, 0.003]],
  armBands: () => [[1.76, 2, BRASS]], legBands: () => [[1.6, 2, BOOT]],
  hair: hair.crop,
}, {
  noFace: true, hair: undefined, shoeLen: 1.25, shoes: () => BRASS, hands: () => BOOT,
  dress: (c) => {
    const hr = c.hr, hy = c.headY, R = hr * 1.34;
    c.roll(0.158, 0.012, 0.006, BRASS, 0.05, 0.038); // the breastplate
    c.roll(0.17, 0.006, 0.005, BRASSL, 0.036, 0.034);
    c.ell([0, hy + hr * 0.1, 0], [R, R, R], BRASS); // the helmet
    c.disc(0, -0.02, 0.62, 0.52, BRASSL, 1.36); c.disc(0, -0.02, 0.48, 0.4, LENS, 1.41);
    if (c.lod < 2) c.disc(-0.17, 0.13, 0.13, 0.09, GLINT, 1.47);
    for (const s of [-1, 1]) { c.disc(s * 1.45, 0.02, 0.3, 0.28, BRASSL, 1.36); c.disc(s * 1.45, 0.02, 0.2, 0.19, LENS, 1.41); }
    c.knot([0, hy + hr * 1.46, 0], [hr * 0.24, hr * 0.2, hr * 0.24], BRASSL, 0.6);
    if (c.lod < 2) c.on('body', () => c.tube([[0, hy + hr * 0.6, -R * 0.96], [hr * 0.9, hy - hr * 0.6, -R * 1.25], [0.03, 0.13, -0.075], [0.012, 0.1, -0.062]], [0.0058, 0.0058, 0.0058, 0.0058], RUBBER)); // the air hose
    tank(c, 0, STEEL, 0.026, 0.038);
    buttons(c, [0.122, 0.14], BRASS, 0.016, 0.0048); buttons(c, [0.122, 0.14], BRASS, -0.016, 0.0048);
  },
}, { short: () => false });

const child = both({
  name: 'child', kind: 'kid', face: { freckles: true },
  build: { head: 1.04 },
  top: () => ORANGE, pants: () => ORANGE, shoes: () => TEAL, hem: () => 0.08,
  trims: () => [[0.096, 0.108, WHITE, 0.0024], [0.13, 0.14, TEAL, 0.0012]],
  legBands: () => [[1.6, 1.8, WHITE]],
  hair: hair.puff,
}, {
  ...FINS(TEAL), hands: () => TEAL,
  hair: hair.under,
  dress: (c) => {
    const hr = c.hr, hy = c.headY, R = hr * 1.36;
    // a bubble helmet: a clear dome, seen as its brass rim, its back half and a glint
    c.on('head', () => c.loft([0.04, 0.2, 0.5, 0.8, 1.05, 1.3, 1.56].map((t) => [hy + Math.sin(t - 0.6) * R, Math.cos(t - 0.6) * R, Math.cos(t - 0.6) * R, col(0xbfe8ee)] as [number, number, number, ReturnType<typeof col>]), 1, Math.PI * 0.56, Math.PI * 1.44));
    c.on('head', () => hoop(c, [0, hy + hr * 0.02, hr * 0.12], R * 0.98, R * 1.0, 2, hr * 0.11, BRASSL, 16));
    c.roll(0.166, 0.009, 0.007, BRASS, 0.04, 0.036);
    if (c.lod < 2) c.disc(-0.7, 0.55, 0.11, 0.2, GLINT, 1.3);
    tank(c, 0, YELLOW, 0.018, 0.032);
  },
}, { short: () => true, shoes: () => WHITE });

const freediver = both({
  name: 'freediver', kind: 'adult',
  build: { leg: 1.12, torso: 1.02, width: 0.86, shoulders: 1.08 }, face: { brows: 'thin' },
  top: () => NAVY, pants: () => NAVY, shoes: () => DARK, hem: () => 0.082, cuffWidth: 0.8,
  trims: () => [[0.118, 0.128, CORAL, 0.001]],
  armBands: () => [[0.3, 0.9, CORAL]], legBands: () => [[0.2, 0.9, CORAL]],
  hair: hair.bun(0.4, 0.4),
}, {
  ...FINS(NAVY), shoeLen: 1.2, hands: () => DARK,
  dress: (c) => {
    mask(c, DARK);
    mouthpiece(c, col(0xe86890));
    strap(c, [[-0.02, 0.152], [0.02, 0.11]], DARK, 0.004, true);
    // the monofin slung on the back: a broad crescent above the shoulders
    if (!c.seated) c.on('body', () => {
      c.slab([[0, 0.12, -0.04], [-0.02, 0.17, -0.046], [-0.072, 0.236, -0.05], [-0.03, 0.222, -0.052], [0, 0.208, -0.052], [0.03, 0.222, -0.052], [0.072, 0.236, -0.05], [0.02, 0.17, -0.046]], [0, 0.18, -0.062], [0, 0.18, -0.038], (j) => (j % 4 === 2 ? CORAL : col(0x2f9ab0)));
      rod(c, [0, 0.085, -0.04], [0, 0.135, -0.042], 0.007, DARK);
    });
  },
}, { short: () => true, shoes: () => CORAL, top: () => col(0x3f6aa0) });

const biologist = both({
  name: 'marine biologist', kind: 'dress', jobs: ['coral-nursery'],
  build: { width: 1.02, hips: 1.08 }, face: { glasses: col(0x2a1a20) },
  top: () => TEAL, pants: () => DARK, shoes: () => DARK, hem: () => 0.08,
  trims: () => [],
  hair: hair.puff,
}, {
  ...FINS(YELLOW), hands: () => WHITE,
  dress: (c) => {
    const hr = c.hr, hy = c.headY;
    c.on('head', () => hoop(c, [0, hy - hr * 0.08, hr * 0.98], hr * 0.86, hr * 0.78, 2, hr * 0.12, YELLOW, 16)); // the full-face mask's frame
    mouthpiece(c, YELLOW);
    labVest(c);
    tank(c, -0.017, SILVER, 0.015); tank(c, 0.017, SILVER, 0.015);
    held(c, -1, (h) => { // a sample jar with something green in it
      c.ell(add(h, -0.002, -0.002, 0.016), [0.016, 0.022, 0.016], col(0xc4ece8), 1, 0.5);
      c.ell(add(h, -0.002, 0.024, 0.016), [0.014, 0.006, 0.014], BRASS, 0.6, 0.5);
      c.ell(add(h, -0.002, -0.006, 0.031), [0.007, 0.012, 0.004], KELP, 0.5);
    });
  },
}, { dress: (c) => labVest(c), shoes: () => WHITE, short: () => true });
function labVest(c: PersonCtx): void {
  c.apron(0.07, 0.15, WHITE);
  c.roll(0.163, 0.006, 0.003, WHITE);
  if (c.lod < 2) c.on('body', () => { c.ell(surf(c, 0.128, -0.019, 0.005), [0.01, 0.012, 0.003], SILVER, 0.5, 0.5); rod(c, surf(c, 0.13, -0.019, 0.008), surf(c, 0.152, -0.019, 0.008), 0.0022, CORAL); });
}

const farmer = both({
  name: 'kelp farmer', kind: 'adult', jobs: ['kelp-longline'], tall: 0.02,
  build: { width: 1.06, shoulders: 1.1, leg: 1.03 }, face: { beard: 'goatee', brows: 'thick' },
  top: () => col(0x4a6a3a), pants: () => col(0x3a4a2e), shoes: () => BOOT, hem: () => 0.078, short: () => true,
  trims: () => [[0.096, 0.108, NET, 0.003]],
  legBands: () => [[1.3, 1.6, NET]],
  hair: hair.locs,
}, {
  ...FINS(KELP), hands: () => BOOT, short: () => false,
  dress: (c) => {
    mask(c, col(0x3a4a2e));
    mouthpiece(c, KELP);
    for (const s of [-1, 1]) strap(c, [[s * 0.024, 0.162], [s * 0.028, 0.13], [s * 0.022, 0.1]], NET);
    netBasket(c);
  },
}, { short: () => true });
/** A woven basket on the back, full of kelp. */
function netBasket(c: PersonCtx): void {
  if (c.seated) return;
  c.on('body', () => {
    const at: V = [0, 0.085, -0.066];
    c.loft([[at[1], 0.022, 0.018, mulc(NET, 0.8), at[2]], [at[1] + 0.012, 0.03, 0.024, NET, at[2]], [at[1] + 0.07, 0.042, 0.033, NET, at[2]], [at[1] + 0.078, 0.046, 0.036, mulc(NET, 0.7), at[2]], [at[1] + 0.068, 0, 0, col(0x3a6a2a), at[2]]]);
    for (const y of [0.105, 0.135]) hoop(c, [0, y, at[2]], 0.04, 0.032, 1, 0.0024, mulc(NET, 0.68), 10);
    for (const [x, h, lean] of [[-0.022, 0.062, -0.022], [0.004, 0.084, 0.01], [0.024, 0.056, 0.026]]) c.tube([[x!, 0.145, at[2]], [x! + lean! * 0.4, 0.145 + h! * 0.6, at[2] - 0.008], [x! + lean!, 0.145 + h!, at[2] + 0.004]], [0.009, 0.007, 0.002], KELP);
  });
}

const mechanic = both({
  name: 'mechanic', kind: 'adult', tall: 0.05,
  build: { width: 1.18, shoulders: 1.14, leg: 0.92, belly: 0.006 }, face: { beard: 'moustache', brows: 'thick', ears: true },
  top: () => ORANGE, pants: () => ORANGE, shoes: () => BOOT, hem: () => 0.078, short: () => true, cuffWidth: 1.2,
  trims: () => [[0.092, 0.106, BOOT, 0.005]],
  legBands: () => [[1.55, 2, BOOT]],
  hair: hair.fringe,
}, {
  ...FINS(RUBBER), shoeLen: 1.3, hands: () => YELLOW, short: () => false,
  dress: (c) => {
    const hr = c.hr, hy = c.headY;
    toolBelt(c);
    mask(c, BOOT, -0.04);
    mouthpiece(c, RUBBER);
    // the welding visor flipped up over the brow
    c.on('head', () => {
      c.slab([[-hr * 0.9, hy + hr * 0.62, hr * 0.92], [hr * 0.9, hy + hr * 0.62, hr * 0.92], [hr * 0.82, hy + hr * 1.62, hr * 0.62], [-hr * 0.82, hy + hr * 1.62, hr * 0.62]], [0, hy + hr * 1.1, hr * 1.12], [0, hy + hr * 1.1, hr * 0.5], STEEL);
      c.ell([0, hy + hr * 1.16, hr * 1.04], [hr * 0.52, hr * 0.2, hr * 0.1], DARK, 0.7, 0.5);
      hoop(c, [0, hy + hr * 0.6, 0], hr * 1.12, hr * 1.08, 1, hr * 0.1, BOOT, 14);
    });
    tank(c, 0, col(0x3a6a80), 0.028, 0.04);
  },
}, { dress: (c) => toolBelt(c), shoes: () => BOOT });
function toolBelt(c: PersonCtx): void {
  if (c.lod > 1) return;
  c.on('body', () => {
    for (const x of [-0.024, 0.026]) c.ell(surf(c, 0.092, x, 0.006), [0.012, 0.014, 0.007], col(0x6a4a30), 0.5, 0.5);
    rod(c, surf(c, 0.102, -0.028, 0.012), surf(c, 0.074, -0.03, 0.014), 0.0035, SILVER);
    c.ell(surf(c, 0.072, -0.03, 0.014), [0.007, 0.006, 0.004], SILVER, 0.5);
    rod(c, surf(c, 0.108, 0.026, 0.012), surf(c, 0.096, 0.028, 0.013), 0.004, CORAL);
  });
}

const captain = both({
  name: 'captain', kind: 'adult', elder: true, tall: 0.03,
  build: { width: 1.12, belly: 0.018, torso: 1.04 }, face: { beard: 'full', beardColour: col(0xf6f4ee), brows: 'thick', wrinkles: true }, hairColour: col(0xeae6de),
  top: () => NAVY, pants: () => NAVY, shoes: () => DARK, hem: () => 0.064, flare: 1.2,
  trims: () => [[0.064, 0.074, col(0x182848), 0.0018]],
  armBands: () => [[1.7, 1.8, BRASSL], [1.86, 1.94, BRASSL]],
  hair: hair.under,
  dress: (c) => captainCoat(c),
}, {
  ...FINS(DARK), shoeLen: 1.4, hands: () => WHITE,
  dress: (c) => {
    captainCoat(c);
    mask(c, BRASS, 0.02);
    tank(c, -0.018, NAVY, 0.017); tank(c, 0.018, NAVY, 0.017);
    if (c.lod < 2) for (const s of [-1, 1]) c.on('head', () => c.tube([c.headPt(s * 0.12, -0.3, 1.16), c.headPt(s * 1.3, -0.3, 1.14), [s * c.hr * 0.6, c.headY - c.hr * 0.8, -c.hr * 1.1], [s * 0.016, 0.168, -0.05]], [0.003, 0.003, 0.003, 0.003], BRASSL)); // air to the nose
  },
}, {});
function captainCoat(c: PersonCtx): void {
  const hr = c.hr, hy = c.headY;
  for (const y of [0.11, 0.128, 0.146]) buttons(c, [y], BRASSL, 0.014, 0.0046);
  for (const y of [0.11, 0.128, 0.146]) buttons(c, [y], BRASSL, -0.014, 0.0046);
  for (const s of [-1, 1]) c.on('body', () => c.ell([s * 0.044, 0.157, 0], [0.014, 0.006, 0.016], BRASSL, 0.6, 0.6)); // epaulettes
  // the peaked cap
  c.loft([[hy + hr * 0.62, hr * 1.1, hr * 1.08, NAVY], [hy + hr * 0.84, hr * 1.12, hr * 1.1, BRASSL], [hy + hr * 0.9, hr * 1.4, hr * 1.36, WHITE], [hy + hr * 1.18, hr * 1.3, hr * 1.26, WHITE], [hy + hr * 1.3, 0, 0, WHITE]]);
  c.ell([0, hy + hr * 0.62, hr * 1.12], [hr * 0.7, hr * 0.09, hr * 0.42], DARK, 0.8);
}

const reefGardener = both({
  name: 'reef gardener', kind: 'dress', jobs: ['mussel-ropes'],
  build: { leg: 0.96, width: 0.96, hips: 1.16 }, face: {},
  top: (c) => c.coat(), pants: () => col(0x8a4a7a), shoes: () => CORAL, hem: () => 0.06, flare: 1.6,
  trims: () => [[0.06, 0.07, CORAL, 0.0024], [0.098, 0.108, WHITE, 0.0028]],
  armBands: () => [[1.6, 1.8, CORAL]],
  hair: hair.twinBraids(),
}, {
  ...FINS(CORAL), shoeLen: 1.5, hands: () => col(0x8a4a7a),
  hair: undefined,
  dress: (c) => {
    const hr = c.hr, capC = col(0xf4a0b8);
    c.shell(1.15, { front: 0.6, side: -0.45, back: -0.75 }, capC); // a swim cap with a chin strap
    if (c.lod < 2) c.on('head', () => c.tube([c.headPt(1.5, -0.35, 1.1), c.headPt(0.7, -1.05, 1.08), c.headPt(-0.7, -1.05, 1.08), c.headPt(-1.5, -0.35, 1.1)], [0.0025, 0.0025, 0.0025, 0.0025], WHITE));
    for (const [az, el] of [[0.7, 0.85], [0.95, 0.66], [0.55, 0.62]]) c.knot(c.headPt(az!, el!, 1.22), [hr * 0.2, hr * 0.18, hr * 0.2], WHITE, 0.6); // a flower on the cap
    c.knot(c.headPt(0.72, 0.72, 1.32), [hr * 0.1, hr * 0.1, hr * 0.1], YELLOW, 0.5);
    mask(c, CORAL);
    mouthpiece(c, WHITE);
    tank(c, 0, YELLOW, 0.02, 0.034);
    held(c, -1, (h) => { // a sprig of coral to plant out
      rod(c, add(h, 0, -0.01, 0), add(h, -0.004, 0.05, 0.004), 0.0046, CORAL);
      for (const [dx, y0, y1] of [[-0.028, 0.012, 0.045], [0.018, 0.026, 0.066], [-0.014, 0.032, 0.074]]) { rod(c, add(h, -0.002, y0!, 0.002), add(h, dx!, y1!, 0.006), 0.0036, CORAL); c.ell(add(h, dx!, y1!, 0.006), [0.006, 0.006, 0.006], col(0xffa8c0), 0.4); }
    });
  },
}, { short: () => true, shoes: () => WHITE });

const DIVERS: readonly Diver[] = [helmetDiver, child, freediver, biologist, farmer, mechanic, captain, reefGardener];
/** Everyone outside the habitats: in breathing gear. */
export const kelpCast: readonly Character[] = DIVERS.map((d) => ({ ...d.base, ...d.out }));
/** The same eight at home. */
export const kelpAtHome: readonly Character[] = DIVERS.map((d) => ({ ...d.base, ...d.home }));
