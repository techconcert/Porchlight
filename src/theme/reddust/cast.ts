// Red Dust's cast (R14, #206): a crew on Mars, in metallic suits. Commander, young cadet, botanist, miner, medic, rover driver, cook (indoors gear, no helmet) and a small round helper robot.
import { col, mulc, type V } from '../geo';
import type { Character, PersonCtx } from '../people';
import { add, buttons, held, hoop, rod, strap, surf } from '../castkit';
import * as hair from '../hairkit';

const SHELL = col(0xf6f8fc), SILVER = col(0xc4ced8), STEEL = col(0x8c96a4), DARK = col(0x3a404a), GOLD = col(0xf0b83c), VISOR = col(0x24486e), GLINT = col(0xe4f4ff), CYAN = col(0x58dce8);
const ORANGE = col(0xec7a28), GREEN = col(0x5a9a54), LEAF = col(0x7ec850), RED = col(0xd8432e), TEAL = col(0x1f9c94), SAND = col(0xc8a878), BLUE = col(0x3a78c8), COPPER = col(0xc0683a), CREAM = col(0xf6efdc);

/** An open helmet with a clear front: a shell round the back and sides, a rim round the face and a glint on the glass. */
function clearHelmet(c: PersonCtx, shell: ReturnType<typeof col>, rim: ReturnType<typeof col>, s = 1.36): void {
  const hr = c.hr, hy = c.headY;
  c.shell(s, { front: 0.74, side: -0.92, back: -1.0, flare: -0.12 }, shell);
  c.on('head', () => hoop(c, [0, hy - hr * 0.08, hr * 0.64], hr * (s - 0.22), hr * (s - 0.26), 2, hr * 0.12, rim, 16));
  if (c.lod < 2) c.disc(-0.62, 0.34, 0.09, 0.2, GLINT, s);
  c.roll(0.167, 0.008, 0.006, rim, 0.034, 0.032);
}
const lifePack = (c: PersonCtx, colour: ReturnType<typeof col>, r: V = [0.034, 0.044, 0.023]): void => { c.on('body', () => c.ell([0, 0.128, -0.05], r, colour, 1, 0.55)); };

const commander: Character = {
  name: 'commander', kind: 'dress', tall: 0.06,
  build: { leg: 1.1, torso: 1.02, shoulders: 1.16, width: 1.04 }, face: { brows: 'thick' },
  top: () => SHELL, pants: () => SHELL, shoes: () => STEEL, shoeLen: 1.2, hands: () => SILVER, hem: () => 0.08, girth: 1.08,
  trims: () => [[0.094, 0.108, GOLD, 0.004], [0.158, 0.169, GOLD, 0.0026]],
  armBands: () => [[0.35, 0.5, GOLD], [0.6, 0.7, GOLD], [1.7, 2, SILVER]],
  legBands: () => [[0.3, 2, SHELL], [1.4, 2, SILVER]],
  hair: hair.under,
  dress: (c) => {
    const hr = c.hr, hy = c.headY;
    clearHelmet(c, SHELL, GOLD);
    for (const s of [-1, 1]) c.on('body', () => c.ell([s * 0.05, 0.158, 0], [0.019, 0.01, 0.022], GOLD, 0.7, 0.6)); // shoulder boards
    c.on('body', () => c.ell(surf(c, 0.138, -0.018, 0.003), [0.01, 0.008, 0.004], BLUE, 0.5, 0.5)); // the mission patch
    c.on('head', () => { c.tube([[hr * 1.25, hy, -hr * 0.4], [hr * 1.62, hy + hr * 1.55, -hr * 0.62]], [hr * 0.07, hr * 0.05], STEEL); });
    c.knot([hr * 1.62, hy + hr * 1.6, -hr * 0.62], [hr * 0.15, hr * 0.15, hr * 0.15], RED, 0.5); // the antenna
    lifePack(c, SILVER);
  },
};
const cadet: Character = {
  name: 'cadet', kind: 'kid', face: { freckles: true },
  build: { head: 1.02 },
  top: () => BLUE, pants: () => BLUE, shoes: () => SHELL, shoeLen: 1.2, hands: () => SHELL, hem: () => 0.08, girth: 1.06,
  trims: () => [[0.096, 0.108, SHELL, 0.003]],
  armBands: () => [[1.6, 2, SHELL]], legBands: () => [[1.4, 2, SHELL]],
  hair: hair.crop,
  dress: (c) => {
    const hr = c.hr, hy = c.headY;
    // a round glass bowl, seen as its bright rim and the back of the collar it sits in
    c.on('head', () => { hoop(c, [0, hy + hr * 0.08, hr * 0.2], hr * 1.55, hr * 1.55, 2, hr * 0.08, CYAN, 18); hoop(c, [0, hy + hr * 0.08, -hr * 0.1], hr * 1.55, hr * 1.55, 0, hr * 0.06, CYAN, 18); });
    if (c.lod < 2) c.disc(-0.75, 0.5, 0.1, 0.18, GLINT, 1.5);
    c.roll(0.165, 0.012, 0.009, SHELL, 0.036, 0.034);
    c.on('body', () => c.ell(surf(c, 0.134, 0, 0.003), [0.012, 0.012, 0.004], ORANGE, 0.5));
    lifePack(c, SHELL, [0.028, 0.034, 0.018]);
  },
};
const botanist: Character = {
  name: 'botanist', kind: 'adult', tall: 0.04,
  build: { leg: 1.02, width: 0.96 }, face: { glasses: col(0x3a2a20), brows: 'thin' },
  top: () => GREEN, pants: () => GREEN, shoes: () => DARK, hands: () => CREAM, hem: () => 0.078, girth: 1.08,
  trims: () => [[0.094, 0.106, CREAM, 0.003]],
  armBands: () => [[1.7, 2, CREAM]], legBands: () => [[1.45, 2, CREAM]],
  hair: hair.under,
  dress: (c) => {
    clearHelmet(c, mulc(GREEN, 0.9), CREAM);
    buttons(c, [0.122, 0.14], CREAM, 0, 0.004);
    // a glass plant dome on the pack, green inside
    lifePack(c, CREAM, [0.032, 0.03, 0.024]);
    if (!c.seated) c.on('body', () => {
      const at: V = [0, 0.175, -0.07];
      for (const [dx, dy, dz, r] of [[0, 0.028, 0, 0.022], [-0.02, 0.012, 0.004, 0.017], [0.02, 0.016, -0.004, 0.017], [0.004, 0.056, 0, 0.013]]) c.ell(add(at, dx!, dy!, dz!), [r!, r!, r!], r! > 0.02 ? GREEN : LEAF, 0.6);
      c.ell(add(at, 0.012, 0.05, 0.012), [0.007, 0.007, 0.007], RED, 0.4);
      hoop(c, at, 0.04, 0.032, 1, 0.005, STEEL, 12);
      hoop(c, add(at, 0, 0.004, 0), 0.042, 0.078, 2, 0.0024, CYAN, 16);
      hoop(c, add(at, 0, 0.004, 0), 0.034, 0.078, 0, 0.0024, CYAN, 16);
    });
  },
};
const miner: Character = {
  name: 'miner', kind: 'adult', jobs: ['ice-pit', 'crater-rim'], tall: 0.05,
  build: { width: 1.34, shoulders: 1.24, leg: 0.9, torso: 1.08 }, face: {},
  noFace: true, top: () => ORANGE, pants: () => ORANGE, shoes: () => DARK, shoeLen: 1.4, hands: () => DARK, hem: () => 0.078, girth: 1.14, cuffWidth: 1.9,
  trims: () => [[0.092, 0.11, DARK, 0.006]],
  armBands: () => [[0.85, 1.15, DARK], [1.55, 2, STEEL]], legBands: () => [[0.85, 1.15, DARK], [1.4, 2, STEEL]],
  dress: (c) => {
    const hr = c.hr, hy = c.headY, R = hr * 1.34;
    // a squared-off work helmet with a slit of a visor and a lamp
    c.ell([0, hy + hr * 0.08, 0], [R, R * 0.96, R], ORANGE, 1, 0.62);
    c.ell([0, hy - hr * 0.02, hr * 1.16], [hr * 0.92, hr * 0.42, hr * 0.22], VISOR, 0.8, 0.5);
    if (c.lod < 2) c.knot([-hr * 0.46, hy + hr * 0.08, hr * 1.36], [hr * 0.18, hr * 0.08, hr * 0.06], GLINT, 0.5);
    c.knot([0, hy + hr * 1.08, hr * 0.98], [hr * 0.32, hr * 0.3, hr * 0.24], STEEL, 0.6);
    c.knot([0, hy + hr * 1.08, hr * 1.18], [hr * 0.22, hr * 0.2, hr * 0.12], col(0xfff2a0), 0.6);
    for (const s of [-1, 1]) c.on('body', () => c.ell([s * 0.06, 0.155, 0], [0.027, 0.022, 0.029], STEEL, 0.9, 0.7)); // shoulder guards
    c.roll(0.166, 0.009, 0.008, DARK, 0.044, 0.038);
    lifePack(c, DARK, [0.044, 0.052, 0.028]);
    held(c, -1, (h) => { // a rock drill
      c.ell(add(h, -0.004, 0, 0.012), [0.017, 0.02, 0.028], GOLD, 0.8, 0.5);
      c.tube([add(h, -0.004, -0.006, 0.034), add(h, -0.004, -0.03, 0.058), add(h, -0.004, -0.052, 0.078)], [0.009, 0.0065, 0.002], STEEL);
    });
  },
};
const medic: Character = {
  name: 'medic', kind: 'adult', tall: 0.02,
  build: { width: 1.0, hips: 1.06, leg: 0.98, belly: 0.008 }, face: { beard: 'stubble', brows: 'thick' },
  top: () => SHELL, pants: () => TEAL, shoes: () => SHELL, hands: () => TEAL, hem: () => 0.062, girth: 1.08,
  trims: () => [[0.062, 0.076, TEAL, 0.003], [0.098, 0.108, TEAL, 0.0028]],
  armBands: () => [[0.55, 0.8, TEAL], [1.75, 2, TEAL]], legBands: () => [[1.45, 2, SHELL]],
  hair: hair.crop,
  dress: (c) => {
    clearHelmet(c, TEAL, SHELL, 1.3);
    c.on('body', () => { for (const [w, h] of [[0.015, 0.005], [0.005, 0.015]]) c.ell(surf(c, 0.13, 0, 0.003), [w!, h!, 0.004], TEAL, 0.5, 0.4); });
    lifePack(c, TEAL);
    held(c, -1, (h) => { // the med case
      const at = add(h, -0.008, -0.034, 0.004);
      c.ell(at, [0.018, 0.024, 0.033], SHELL, 1, 0.45);
      for (const [hh, w] of [[0.011, 0.0035], [0.0035, 0.011]]) c.ell(add(at, -0.017, 0, 0), [0.0035, hh!, w!], RED, 0.5, 0.4);
      rod(c, h, add(at, 0, 0.022, 0), 0.0035, STEEL);
    });
  },
};
const driver: Character = {
  name: 'rover driver', kind: 'adult', jobs: ['landing-pad', 'weather-mast'], tall: 0.02,
  build: { leg: 1.08, width: 0.9, shoulders: 1.06 }, face: { beard: 'goatee', ears: true },
  noFace: true, top: () => SAND, pants: () => col(0x8a6a48), shoes: () => DARK, hands: () => COPPER, hem: () => 0.084, girth: 1.06,
  trims: () => [[0.092, 0.104, DARK, 0.004]],
  armBands: () => [[0.3, 0.6, COPPER]], legBands: () => [[1.3, 2, DARK]],
  dress: (c) => {
    const hr = c.hr, hy = c.headY, R = hr * 1.26;
    // a low helmet with a gold visor and a peaked sun shade
    c.ell([0, hy + hr * 0.02, -hr * 0.02], [R, R, R], SAND);
    c.disc(0, -0.04, 0.82, 0.52, DARK, 1.28); c.disc(0, -0.04, 0.72, 0.42, GOLD, 1.33);
    if (c.lod < 2) c.disc(-0.24, 0.1, 0.18, 0.08, GLINT, 1.39);
    c.on('head', () => c.slab([[-hr * 1.1, hy + hr * 0.6, hr * 0.75], [0, hy + hr * 0.72, hr * 2.05], [hr * 1.1, hy + hr * 0.6, hr * 0.75], [0, hy + hr * 0.6, hr * 0.4]], [0, hy + hr * 0.86, hr * 1.0], [0, hy + hr * 0.58, hr * 1.0], COPPER));
    c.roll(0.166, 0.01, 0.009, COPPER, 0.033, 0.031);
    for (const s of [-1, 1]) strap(c, [[s * 0.026, 0.162], [-s * 0.022, 0.104]], DARK, 0.0046);
    lifePack(c, STEEL, [0.028, 0.038, 0.018]);
  },
};
const cook: Character = {
  name: 'cook', kind: 'adult', jobs: ['reactor', 'print-yard'],
  build: { width: 1.14, belly: 0.024, leg: 0.93 }, face: { beard: 'moustache', beardColour: col(0x2a2024), brows: 'thick', ears: true }, hairColour: col(0x2a2024),
  top: () => CREAM, pants: () => DARK, shoes: () => RED, hem: () => 0.078, short: () => true,
  trims: () => [[0.156, 0.169, RED, 0.003]],
  hair: hair.fringe,
  dress: (c) => {
    const hr = c.hr, y = c.headY + hr * 0.5;
    c.apron(0.046, 0.142, RED);
    for (const s of [-1, 1]) strap(c, [[s * 0.018, 0.14], [s * 0.022, 0.166]], RED, 0.004);
    c.loft([[y, hr * 1.06, hr * 1.04, RED], [y + hr * 0.24, hr * 1.1, hr * 1.08, CREAM], [y + hr * 0.46, hr * 1.0, hr * 0.98, RED], [y + hr * 0.74, hr * 0.74, hr * 0.72, RED], [y + hr * 0.92, 0, 0, RED]]); // a tied cap
    for (const s of [-1, 1]) c.on('head', () => c.tube([[0, y + hr * 0.2, -hr * 1.06], [s * hr * 0.5, y - hr * 0.4, -hr * 1.3]], [hr * 0.17, hr * 0.07], RED));
    held(c, -1, (h) => { // a frying pan
      rod(c, h, add(h, -0.004, 0.004, 0.035), 0.004, DARK);
      const at = add(h, -0.006, 0.006, 0.062);
      c.ell(at, [0.03, 0.007, 0.03], STEEL, 0.9, 0.5);
      c.ell(add(at, 0, 0.007, 0), [0.014, 0.004, 0.012], GOLD, 0.6);
    });
  },
};
const robot: Character = {
  name: 'helper robot', kind: 'adult', tall: 0.09,
  build: { leg: 0.66, torso: 0.92, width: 1.08, head: 1.16 }, face: {},
  noFace: true, top: () => SILVER, sleeve: () => STEEL, pants: () => DARK, shoes: () => ORANGE, shoeLen: 1.3, hands: () => ORANGE, hem: () => 0.084, cuffWidth: 0.8,
  trims: () => [],
  armBands: () => [[0.8, 1.2, DARK], [1.7, 2, ORANGE]], legBands: () => [[0.85, 1.15, STEEL], [1.5, 2, SILVER]],
  dress: (c) => {
    const hr = c.hr, hy = c.headY, R = hr * 1.2;
    c.on('body', () => c.ell([0, 0.124, 0], [0.056, 0.052, 0.048], SILVER)); // a round belly of a body
    c.on('body', () => { c.ell([0, 0.128, 0.047], [0.018, 0.016, 0.006], DARK, 0.7, 0.5); if (c.lod < 2) c.ell([0, 0.129, 0.053], [0.007, 0.007, 0.003], CYAN, 0.5); });
    c.ell([0, hy, 0], [R, R * 0.9, R], SILVER); // the dome of a head with its screen face
    c.disc(0, -0.04, 0.86, 0.5, DARK, 1.22);
    for (const s of [-1, 1]) c.disc(s * 0.32, -0.02, 0.14, 0.17, CYAN, 1.28);
    if (c.lod < 2) c.patch(0, -0.34, 0.16, 0.025, CYAN, 1.3, 0.07);
    for (const s of [-1, 1]) c.knot([s * R, hy, 0], [hr * 0.16, hr * 0.34, hr * 0.34], ORANGE, 0.6);
    c.on('head', () => { c.tube([[0, hy + R * 0.86, 0], [0, hy + R * 0.86 + hr * 0.62, 0]], [hr * 0.08, hr * 0.06], STEEL); });
    c.knot([0, hy + R * 0.86 + hr * 0.72, 0], [hr * 0.22, hr * 0.22, hr * 0.22], ORANGE, 0.6);
  },
};

export const redCast: readonly Character[] = [commander, cadet, botanist, miner, medic, driver, cook, robot];
