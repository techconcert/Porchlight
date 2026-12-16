// Red Dust crew (R12 #136): everyone outdoors is in a suit: a white (or orange) pressure suit with a rounded helmet and a dark visor, a life-support backpack, boots and gloves, an orange stripe; never a bare face. The Bay's
// figure frame (facing +z, feet at y = 0, 0.26 tall before the scale). Spot acts near the habitats with hand props: dust the panels with a blower, a geology sample with a rock hammer and a bag, carry an ice block, read a
// tablet at the weather mast. The acts at the work sites (src/theme/reddust/sites.ts) bring their own props. Stroll and chat stay from the Bay.
import { Builder, RGB, col, mulc, blob, beam, sweep, circleSec, roundRect } from '../geo';
import type { ActDef, FigureBuilder, ResidentsKit } from '../kits';
import type { PersonKind } from '../types';
import { bayTheme } from '../bay';

const VISOR = col(0x2a4f78), GLINT = col(0xe8d8a0), PACK = col(0xc9ced3), BOOT = col(0x4a4e54);
const STRIPES = [col(0xc0583a), col(0xd8a050), col(0x5a8aa8), col(0xc0583a)];
const ice = col(0xcfe6f0), iceD = col(0x9cc4d8), rock = col(0x7a5a46), rockD = col(0x5a4234), bag = col(0xd8c8a8), steel = col(0x9aa0a8), haft = col(0x4a4e54), tablet = col(0x1c2630), screen = col(0x7ac0e0), blower = col(0xc0583a), dust = col(0xb8845a);

/** A suited crew member: the colour of the suit is the resident's body colour (white, orange, aluminium...). Rounded forms only. */
const figure: FigureBuilder = (b: Builder, kind: PersonKind, x: number, z: number, yaw: number, lod: number, seed = 1, coatCol?: RGB) => {
  const xf = b.xf, cs = Math.cos(yaw), sn = Math.sin(yaw), k = (kind === 'kid' ? 0.74 : 1) * 1.3;
  b.xf = (p) => xf([(p[0] * cs + p[2] * sn) * k + x, p[1] * k, (-p[0] * sn + p[2] * cs) * k + z]);
  const suit = coatCol ?? col(0xedebe6), stripe = STRIPES[seed % STRIPES.length]!;
  const headY = kind === 'kid' ? 0.205 : 0.198, hr = kind === 'kid' ? 0.054 : 0.05, sides = lod ? 6 : 9;
  try {
    if (lod === 2) {
      blob(b, [0, 0.085, 0], [0.05, 0.095, 0.045], () => suit, { rows: 2, cols: 5 });
      blob(b, [0, headY, 0], [hr, hr, hr], () => mulc(suit, 1.05), { rows: 2, cols: 5 });
      blob(b, [0, 0.1, -0.05], [0.04, 0.06, 0.025], () => PACK, { rows: 2, cols: 4 });
      return;
    }
    // legs and boots (the walk cycle moves the lower body), torso, backpack
    for (const sg of [-1, 1]) {
      sweep(b, [[sg * 0.02, 0.012, 0], [sg * 0.021, 0.05, 0], [sg * 0.022, 0.09, 0]], circleSec(0.021, sides), (t) => mulc(suit, 0.88 + 0.1 * t), { up: [0, 0, 1], round: 0.7, full: true });
      blob(b, [sg * 0.02, 0.01, 0.012], [0.022, 0.012, 0.03], () => BOOT, { rows: 2, cols: lod ? 5 : 7 });
    }
    sweep(b, [[0, 0.08, 0], [0, 0.125, 0], [0, 0.165, 0]], circleSec(0.05, sides), (t) => mulc(suit, 0.92 + 0.1 * t), { up: [1, 0, 0], round: 0.9, full: true, scale: (t) => 1 + 0.1 * Math.sin(t * 3) - 0.1 * t });
    blob(b, [0, 0.1, 0.041], [0.05, 0.007, 0.012], () => stripe, { rows: 2, cols: lod ? 5 : 8 }); // the chest stripe
    blob(b, [0, 0.125, -0.052], [0.045, 0.06, 0.03], (i) => mulc(PACK, 0.9 + 0.1 * (1 - i / 3)), { rows: 3, cols: lod ? 5 : 8 }); // life support
    if (lod === 1) { blob(b, [0, headY, 0], [hr, hr, hr], (i, j) => (j > 1 && i > 0 ? VISOR : mulc(suit, 1.05)), { rows: 4, cols: 7 }); return; }
    for (const sg of [-1, 1]) { // arms and gloves
      sweep(b, [[sg * 0.056, 0.15, 0], [sg * 0.066, 0.115, 0.004], [sg * 0.068, 0.078, 0.01]], circleSec(0.017, 6), () => suit, { up: [0, 0, 1], round: 0.7, full: true });
      blob(b, [sg * 0.068, 0.068, 0.012], [0.015, 0.015, 0.015], () => mulc(suit, 0.8), { rows: 2, cols: 6 });
    }
    blob(b, [0, 0.168, 0], [0.03, 0.012, 0.03], () => mulc(suit, 0.8), { rows: 2, cols: 8 }); // the neck ring
    blob(b, [0, headY, 0], [hr, hr * 1.02, hr], () => mulc(suit, 1.06), { rows: 5, cols: 10 }); // the helmet
    blob(b, [0, headY - 0.002, hr * 0.5], [hr * 0.84, hr * 0.64, hr * 0.62], () => VISOR, { rows: 5, cols: 10 }); // the visor: a gold-blue reflective shield
    blob(b, [hr * 0.22, headY + hr * 0.2, hr * 0.8], [hr * 0.2, hr * 0.12, hr * 0.1], () => GLINT, { rows: 2, cols: 5 }); // its glint
  } finally { b.xf = xf; }
};

const act = (id: string, doing: string, hours: ActDef['hours'], mood: ActDef['mood'], at: ActDef['at'], squash: number, prop?: ActDef['prop'], extra: Partial<ActDef> = {}): ActDef => ({ id, hours, doing, squash, at, prop, mood, ...extra });
const DAY = [[8, 16]] as const;
export const props = {
  /** A leaf blower: a cylinder with a nozzle, orange. */
  blower: (b: Builder): void => { sweep(b, [[0.07, 0.07, 0.05], [0.082, 0.07, 0.11]], circleSec(0.014, 6), () => blower, { up: [0, 1, 0], round: 0.6, full: true }); blob(b, [0.082, 0.07, 0.116], [0.01, 0.01, 0.014], () => dust, { rows: 2, cols: 5 }); },
  /** A geologist's hammer and a sample bag. */
  hammer: (b: Builder): void => { beam(b, [0.078, 0.06, 0.056], [0.09, 0.15, 0.1], 0.008, 0.008, 0.003, () => haft, { up: [0, 1, 0] }); blob(b, [0.092, 0.155, 0.104], [0.022, 0.012, 0.012], () => steel, { rows: 2, cols: 6 }); blob(b, [0.07, 0.05, 0.05], [0.02, 0.026, 0.02], () => bag, { rows: 2, cols: 6 }); },
  /** A block of ice carried in both hands. */
  ice: (b: Builder): void => { beam(b, [-0.03, 0.085, 0.08], [0.03, 0.085, 0.08], 0.07, 0.05, 0.012, (_t, m) => (m % 3 ? ice : iceD), { up: [0, 1, 0] }); },
  /** A tablet held up. */
  tablet: (b: Builder): void => { sweep(b, [[0.06, 0.1, 0.07], [0.06, 0.1, 0.071]], roundRect(0.05, 0.036, 0.008, 1), () => tablet, { up: [0, 1, 0], round: 0.3 }); blob(b, [0.06, 0.1, 0.075], [0.022, 0.015, 0.003], () => screen, { rows: 2, cols: 6 }); },
  rock, rockD,
};
const acts: ActDef[] = [
  act('dust', 'Blowing the dust off the panels', DAY, () => 'note', { garden: (r) => r % 3 === 0, terrace: (r) => r % 4 === 0 }, 0.9, props.blower, { first: [[6.5, 9]] }),
  act('geo', 'Out on EVA, taking a rock sample', [[8, 12]], () => 'note', { garden: (r) => r % 3 === 1, terrace: (r) => r % 4 === 1 }, 0.7, props.hammer),
  act('ice', 'Carrying a block of ice', DAY, () => 'drop', { garden: (r) => r % 3 === 2, box: () => true }, 1, props.ice),
  act('tablet', 'Reading the weather mast', [[6.5, 9], [16, 18]], () => 'note', { terrace: (r) => r % 4 === 2, garden: (r) => r % 5 === 0, box: () => true }, 1, props.tablet),
  ...bayTheme.residents.acts.filter((a) => a.id === 'stroll' || a.id === 'chat'),
];

export const residents: ResidentsKit = {
  figure, acts,
  words: { home: 'habitat', work: 'lab' },
  day: { leaveHome: [7, 9], leaveWork: [16.5, 18.5] },
};
