// Frostfjord's cast (R14, #206): Norse villagers in wool, fur and leather. Jarl, bundled child, shield-bearer, shipwright, weaver, hunter, fish drier, seer. No horned helmets.
import { col, mulc, type V } from '../geo';
import type { Character, PersonCtx } from '../people';
import { add, buttons, held, hoop, oval, rod, strap, surf } from '../castkit';
import * as hair from '../hairkit';

const FUR = col(0xf2ece0), FURB = col(0x8a6a4c), FURD = col(0x5e4a3a), LEATHER = col(0x4a3426), HIDE = col(0x8a5e38), BRONZE = col(0xd9a441), GOLD = col(0xf0c250), IRON = col(0x8a929a), IROND = col(0x5a626c);
const LINEN = col(0xe8dfc8), MADDER = col(0xa8362c), WOAD = col(0x2e4a78), MOSS = col(0x55703e), WELD = col(0xcf9a2e), WOOD = col(0x8a6040), WOODD = col(0x5e3e28), COD = col(0xc8c4b0), CODD = col(0x9a9480);

/** A ragged fur roll round the shoulders: a ring with tufts. */
function mantle(c: PersonCtx, y: number, rx: number, rz: number, h: number, colour: ReturnType<typeof col>): void {
  c.roll(y, h, 0.008, colour, rx, rz);
  if (c.lod > 1) return;
  const k = c.lod ? 8 : 14;
  c.on('body', () => { for (let i = 0; i < k; i++) { const a = (i / k) * Math.PI * 2; c.ell([Math.sin(a) * (rx + 0.007), y - h * 0.5 - (i % 2) * 0.004, Math.cos(a) * (rz + 0.007)], [0.009, 0.008, 0.009], mulc(colour, i % 2 ? 0.9 : 1.05), 0.4); } });
}
/** A long axe or tool haft through the left hand. */
const haft = (c: PersonCtx, h: V, down: number, up: number, colour = WOOD): void => rod(c, add(h, 0, -down, 0.006), add(h, -0.008, up, 0.006), 0.0046, colour);

const jarl: Character = {
  name: 'jarl', kind: 'adult', tall: 0.01,
  build: { width: 1.3, shoulders: 1.18, torso: 1.12, leg: 1.04, belly: 0.01 }, face: { beard: 'long', beardColour: col(0xb4602c), brows: 'thick' }, hairColour: col(0xb4602c),
  top: () => MADDER, pants: () => col(0x3a3a48), shoes: () => LEATHER, shoeLen: 1.2, hem: () => 0.05, flare: 1.3,
  legBands: () => [[1.0, 1.25, FUR], [1.25, 2, LEATHER]],
  armBands: () => [[0.95, 1.1, GOLD], [1.5, 1.95, LEATHER]],
  trims: () => [[0.05, 0.066, GOLD, 0.0022], [0.096, 0.112, LEATHER, 0.0034]],
  hair: hair.long,
  dress: (c) => {
    const hr = c.hr, hy = c.headY;
    c.cape(0.03, WOAD, 1.75);
    mantle(c, 0.156, 0.047, 0.038, 0.015, FURB);
    c.on('body', () => c.ell(surf(c, 0.105, 0, 0.006), [0.014, 0.012, 0.005], GOLD, 0.6, 0.6)); // the buckle
    c.roll(hy + hr * 0.55, hr * 0.09, hr * 0.08, GOLD, hr * 1.09, hr * 1.05); // a gold headband
    if (c.lod < 2) c.disc(0, 0.6, 0.12, 0.11, col(0x2f9a8a), 1.24);
    for (let i = 0; i < 2; i++) c.on('head', () => hoop(c, [0, hy - hr * (1.45 + i * 0.4), hr * (0.95 - i * 0.05)], hr * (0.34 - i * 0.1), hr * (0.34 - i * 0.1), 1, hr * 0.08, GOLD, 8)); // rings in the beard
  },
};
const child: Character = {
  name: 'child', kind: 'kid', face: { freckles: true }, hairColour: col(0xf0d084), tall: 0.05,
  build: { width: 1.24, belly: 0.014, leg: 0.88, head: 1.04 },
  top: (c) => c.coat(), pants: () => FURD, shoes: () => FURB, shoeLen: 1.25, hands: () => MADDER, hem: () => 0.066, flare: 1.34, cuffWidth: 1.3,
  legBands: () => [[1.2, 1.45, FUR], [1.45, 2, FURB]],
  armBands: () => [[1.76, 2, FUR]],
  trims: () => [[0.066, 0.082, FUR, 0.004], [0.096, 0.107, LEATHER, 0.003]],
  hair: hair.under,
  dress: (c) => {
    const hr = c.hr, hy = c.headY, y = hy + hr * 0.48;
    c.roll(0.166, 0.012, 0.009, WELD, 0.031, 0.029); // a thick scarf
    if (c.lod < 2) c.tube([[0.018, 0.162, 0.034], [0.022, 0.135, 0.044], [0.024, 0.112, 0.046]], [0.0085, 0.008, 0.007], WELD);
    // a tall pointed knitted cap with a turned band and a pompom
    c.loft([[y - hr * 0.1, hr * 1.1, hr * 1.08, mulc(MADDER, 0.85)], [y + hr * 0.24, hr * 1.14, hr * 1.12, FUR], [y + hr * 0.3, hr * 1.0, hr * 0.98, MADDER], [y + hr * 0.85, hr * 0.68, hr * 0.66, MADDER], [y + hr * 1.5, hr * 0.26, hr * 0.26, MADDER], [y + hr * 1.6, 0, 0, MADDER]]);
    c.knot([0, y + hr * 1.7, 0], [hr * 0.3, hr * 0.3, hr * 0.3], FUR, 0.8);
  },
};
const shieldBearer: Character = {
  name: 'shield-bearer', kind: 'dress', jobs: ['jetty-line'], tall: 0.02,
  build: { shoulders: 1.1, leg: 1.07, width: 0.98 }, face: { brows: 'thick' },
  top: () => MOSS, pants: () => col(0x4a3f38), shoes: () => LEATHER, hem: () => 0.058, flare: 1.2,
  legBands: () => [[1.1, 1.3, LINEN], [1.3, 2, LEATHER]],
  armBands: () => [[1.55, 2, HIDE]],
  trims: () => [[0.058, 0.07, WELD, 0.002], [0.097, 0.11, LEATHER, 0.0032]],
  hair: hair.braid,
  dress: (c) => {
    const hr = c.hr, hy = c.headY, y = hy + hr * 0.34;
    // a rounded iron cap with a brow band and a nose guard
    c.loft([[y, hr * 1.12, hr * 1.1, IROND], [y + hr * 0.2, hr * 1.14, hr * 1.12, IROND], [y + hr * 0.24, hr * 1.06, hr * 1.04, IRON], [y + hr * 0.62, hr * 0.84, hr * 0.82, IRON], [y + hr * 0.94, hr * 0.46, hr * 0.46, IRON], [y + hr * 1.1, 0, 0, IRON]]);
    c.on('head', () => c.tube([c.headPt(0, 0.45, 1.16), c.headPt(0, 0.05, 1.14), c.headPt(0, -0.14, 1.12)], [hr * 0.1, hr * 0.085, hr * 0.06], IROND));
    for (const s of [-1, 1]) strap(c, [[s * 0.026, 0.163], [-s * 0.02, 0.11]], LEATHER, 0.004);
    // the round painted shield on the back
    if (!c.seated) c.on('body', () => {
      const at: V = [0, 0.128, -0.049], R = 0.066;
      c.slab(oval(c, at, R, R, 2, 16), add(at, 0, 0, -0.022), add(at, 0, 0, 0.006), (j) => (j % 4 < 2 ? MADDER : LINEN));
      hoop(c, at, R, R, 2, 0.0046, IROND, 16);
      c.ell(add(at, 0, 0, -0.022), [0.013, 0.013, 0.008], IRON, 0.7);
    });
  },
};
const shipwright: Character = {
  name: 'shipwright', kind: 'adult', jobs: ['boat-slip'],
  build: { width: 1.12, shoulders: 1.12, leg: 0.95 }, face: { beard: 'full', beardColour: col(0x4a3022), brows: 'thick', ears: true }, hairColour: col(0x4a3022),
  top: () => col(0xb8a074), pants: () => col(0x4a3a30), shoes: () => LEATHER, hem: () => 0.068, flare: 1.2, short: () => true,
  legBands: () => [[1.3, 2, LEATHER]],
  armBands: () => [[0.82, 1.0, LINEN], [1.5, 1.8, LEATHER]],
  trims: () => [[0.097, 0.11, LEATHER, 0.003]],
  hair: hair.under,
  dress: (c) => {
    const hr = c.hr;
    c.apron(0.04, 0.14, HIDE);
    for (const s of [-1, 1]) strap(c, [[s * 0.022, 0.138], [s * 0.022, 0.164]], HIDE, 0.0046);
    c.shell(1.2, { front: 0.6, side: 0.02, back: -0.35 }, LEATHER); // a stitched leather cap
    c.on('head', () => c.tube([0.62, 1.0, 1.4].map((e) => c.headPt(0, e, 1.24)).concat([1.2, 0.7, 0.2].map((e) => c.headPt(Math.PI, e, 1.24))), Array<number>(6).fill(hr * 0.07), HIDE));
    held(c, -1, (h) => { // a broad axe
      haft(c, h, 0.04, 0.045);
      c.slab([add(h, -0.01, 0.05, 0.008), add(h, -0.01, 0.028, 0.008), add(h, -0.012, 0.008, 0.042), add(h, -0.012, 0.064, 0.046)], add(h, -0.004, 0.036, 0.022), add(h, -0.018, 0.036, 0.022), IRON);
    });
  },
};
const weaver: Character = {
  name: 'weaver', kind: 'dress', jobs: ['faering'],
  build: { hips: 1.08, leg: 0.99, width: 0.94 }, face: {}, hairColour: col(0xe2b654),
  lower: 'robe', top: () => LINEN, shoes: () => LEATHER, hem: () => 0.016, flare: 1.4, cuffWidth: 1.2,
  armBands: () => [[1.76, 2, WOAD]],
  trims: (c) => [[0.016, 0.028, WELD, 0.0016], [0.098, 0.106, BRONZE, 0.0028], [c.hem + 0.012, c.hem + 0.017, WOAD, 0.0012]],
  hair: hair.twinBraids(1.3),
  dress: (c) => {
    const hr = c.hr, hy = c.headY;
    c.apron(0.028, 0.14, c.coat()); // the apron dress
    for (const s of [-1, 1]) strap(c, [[s * 0.02, 0.138], [s * 0.022, 0.165]], c.coat(), 0.0044);
    c.on('body', () => {
      for (const s of [-1, 1]) c.ell(surf(c, 0.14, s * 0.021, 0.006), [0.0105, 0.0105, 0.005], BRONZE, 0.7); // the two oval brooches
      if (c.lod < 2) for (const [x, y] of [[-0.012, 0.129], [-0.004, 0.123], [0.004, 0.123], [0.012, 0.129]]) c.ell(surf(c, y!, x!, 0.006), [0.0042, 0.0042, 0.0032], x! < 0 ? MADDER : WELD, 0.4); // beads between them
    });
    c.roll(hy + hr * 0.56, hr * 0.1, hr * 0.07, MADDER, hr * 1.07, hr * 1.03); // a woven headband
    held(c, -1, (h) => { // a drop spindle
      rod(c, add(h, -0.004, 0.012, 0.012), add(h, -0.004, -0.04, 0.012), 0.0022, WOOD);
      c.ell(add(h, -0.004, -0.028, 0.012), [0.016, 0.006, 0.016], WOODD, 0.6);
      c.ell(add(h, -0.004, -0.015, 0.012), [0.009, 0.012, 0.009], LINEN, 0.6);
    });
  },
};
const hunter: Character = {
  name: 'hunter', kind: 'adult', jobs: ['bank-line', 'woodpile'], tall: 0.02,
  build: { leg: 1.05, width: 0.97 }, face: { beard: 'stubble' },
  top: () => col(0x6a5a44), pants: () => col(0x44483a), shoes: () => FURD, shoeLen: 1.2, hands: () => LEATHER, hem: () => 0.06, flare: 1.34,
  legBands: () => [[1.05, 1.3, FUR], [1.3, 2, FURD]],
  armBands: () => [[1.6, 1.8, FUR], [1.8, 2, LEATHER]],
  trims: () => [[0.06, 0.075, FUR, 0.0034], [0.097, 0.11, LEATHER, 0.003]],
  dress: (c) => {
    const hr = c.hr, hy = c.headY;
    // a white fur hood with a thick ruff round the face, over a short cape
    c.shell(1.26, { front: 0.62, side: -0.92, back: -1.05, flare: -0.18, lift: 0.08 }, FUR);
    c.on('head', () => hoop(c, [0, hy - hr * 0.1, hr * 0.78], hr * 1.02, hr * 0.98, 2, hr * 0.22, col(0xfdfaf4), 16));
    c.loft([[0.128, 0.064, 0.047, mulc(FUR, 0.86)], [0.14, 0.062, 0.046, FUR], [0.158, 0.046, 0.037, FUR], [0.17, 0.026, 0.024, FUR]]);
    strap(c, [[-0.028, 0.16], [0.022, 0.1]], LEATHER, 0.0044);
    c.on('body', () => { // a quiver with arrows
      c.tube([[0.034, 0.09, -0.05], [-0.012, 0.152, -0.056]], [0.013, 0.015], HIDE);
      if (c.lod < 2) for (const [dx, dz] of [[-0.012, 0], [0.002, -0.008], [0.008, 0.006]]) { c.tube([[-0.012 + dx!, 0.152, -0.056 + dz!], [-0.04 + dx! * 1.6, 0.19, -0.058 + dz!]], [0.0018, 0.0018], WOOD); c.ell([-0.04 + dx! * 1.6, 0.19, -0.058 + dz!], [0.006, 0.009, 0.003], MADDER, 0.5); }
    });
    held(c, -1, (h) => { // a hunting bow
      const pts: V[] = [-1, -0.66, -0.33, 0, 0.33, 0.66, 1].map((t) => add(h, -0.008, t * 0.084 + 0.016, 0.03 * (1 - t * t) - 0.018));
      c.tube(pts.slice(0, 4).concat(pts.slice(4)), [0.003, 0.0042, 0.005, 0.0058, 0.005, 0.0042, 0.003], WOODD);
      c.tube([pts[0]!, pts[6]!], [0.001, 0.001], LINEN);
      rod(c, h, pts[3]!, 0.0046, LEATHER);
    });
  },
};
const fishDrier: Character = {
  name: 'fish drier', kind: 'adult', jobs: ['fish-rack'],
  build: { width: 1.08, belly: 0.016, leg: 0.9, torso: 0.98 }, face: { beard: 'moustache', beardColour: col(0xc87a3a), brows: 'thick', ears: true }, hairColour: col(0xc87a3a),
  top: (c) => c.coat(), pants: () => col(0x5a5048), shoes: () => HIDE, hem: () => 0.062, flare: 1.24,
  legBands: () => [[1.35, 2, HIDE]],
  trims: () => [[0.062, 0.072, LINEN, 0.0018], [0.096, 0.108, LEATHER, 0.0028]],
  hair: hair.under,
  dress: (c) => {
    const hr = c.hr, y = c.headY + hr * 0.5;
    // a soft wool cap with a thick rolled edge, slumped to one side
    c.loft([[y - hr * 0.04, hr * 1.14, hr * 1.12, mulc(WOAD, 0.8)], [y + hr * 0.14, hr * 1.24, hr * 1.22, WOAD], [y + hr * 0.3, hr * 1.06, hr * 1.04, WOAD], [y + hr * 0.62, hr * 0.98, hr * 0.96, col(0x44649a), -hr * 0.06], [y + hr * 0.86, hr * 0.62, hr * 0.62, col(0x44649a), -hr * 0.2], [y + hr * 0.92, 0, 0, col(0x44649a), -hr * 0.26]]);
    c.roll(0.162, 0.008, 0.005, LINEN, 0.03, 0.028);
    // stockfish on a cord over one shoulder, hanging front and back
    strap(c, [[0.028, 0.166], [0.034, 0.15]], LINEN, 0.0026);
    for (const back of [false, true]) for (const [x, k] of [[0.022, 0], [0.042, 1]]) {
      const top = surf(c, 0.15, x!, 0.009, back), dz = back ? -0.004 : 0.004;
      c.on('body', () => {
        rod(c, surf(c, 0.163, 0.03, 0.002, back), top, 0.0016, LINEN);
        c.ell(add(top, 0, -0.024, dz), [0.009, 0.027, 0.0055], k ? COD : CODD, 0.7);
        if (c.lod < 2) c.ell(add(top, 0, -0.052, dz), [0.011, 0.006, 0.0032], CODD, 0.5);
      });
    }
  },
};
const seer: Character = {
  name: 'seer', kind: 'dress', elder: true, tall: 0.05,
  build: { torso: 0.97, leg: 0.97, width: 0.96, stoop: 0.024 }, face: { brows: 'thin', wrinkles: true }, hairColour: col(0xdcd8d2),
  lower: 'robe', top: () => col(0x34406a), shoes: () => FURD, hem: () => 0.014, flare: 1.6, cuffWidth: 1.6,
  armBands: () => [[1.74, 2, FUR]],
  trims: () => [[0.014, 0.03, col(0x6a88b0), 0.0016], [0.1, 0.11, HIDE, 0.0034]],
  hair: hair.long,
  dress: (c) => {
    const hr = c.hr, hy = c.headY, lamb = col(0x26222a);
    // a black lambskin hood with a white lining edge, and a long dark cloak
    c.shell(1.24, { front: 0.68, side: -0.6, back: -0.95, lift: 0.14 }, lamb);
    c.on('head', () => c.tube([-1, -0.62, -0.2, 0.2, 0.62, 1].map((t): V => [Math.sin(t * 2.0) * hr * 1.24, hy + Math.cos(t * 2.0) * hr * 1.06, hr * (0.5 + 0.3 * (1 - t * t))]), Array<number>(6).fill(hr * 0.13), FUR));
    c.cape(0.022, col(0x222c4a), 1.8);
    buttons(c, [0.14, 0.126, 0.112], col(0x9fd4ec), 0, 0.005); // glass beads
    for (const [x, y] of [[0.028, 0.085], [-0.03, 0.062], [0.008, 0.044]]) buttons(c, [y!], FUR, x!, 0.0035);
    held(c, -1, (h) => { // a tall staff with a bronze knob
      haft(c, h, 0.07, 0.175, WOODD);
      const top = add(h, -0.008, 0.18, 0.006);
      c.ell(top, [0.012, 0.016, 0.012], BRONZE, 0.8);
      hoop(c, add(top, 0, 0.022, 0), 0.012, 0.012, 2, 0.003, BRONZE, 10);
    });
  },
};

export const frostCast: readonly Character[] = [jarl, child, shieldBearer, shipwright, weaver, hunter, fishDrier, seer];
