// Red Dust crew (R12 #136): everyone outdoors is in a suit: a white (or orange) pressure suit with a rounded helmet and a dark visor, a life-support backpack, boots and gloves, an orange stripe; never a bare face. The Bay's
// figure frame (facing +z, feet at y = 0, 0.26 tall before the scale). Spot acts near the habitats with hand props: dust the panels with a blower, a geology sample with a rock hammer and a bag, carry an ice block, read a
// tablet at the weather mast. The acts at the work sites (src/theme/reddust/sites.ts) bring their own props. Stroll and chat stay from the Bay.
import { Builder, col, blob, beam, sweep, circleSec, roundRect } from '../geo';
import type { ActDef, FigureBuilder, ResidentsKit } from '../kits';
import { bayTheme } from '../bay';
import { buildPerson, type Outfit } from '../people';

const VISOR = col(0x24486e), GLINT = col(0xcfe8ff), PACK = col(0xb9c0c8), BOOT = col(0x454a52), SHELL = col(0xf4f2ec), JOINT = col(0x8a9098);
const STRIPES = [col(0xe0622e), col(0xf0ac30), col(0x3a86b8), col(0xc83c3c)];
const ice = col(0xcfe6f0), iceD = col(0x9cc4d8), rock = col(0x7a5a46), rockD = col(0x5a4234), bag = col(0xd8c8a8), steel = col(0x9aa0a8), haft = col(0x4a4e54), tablet = col(0x1c2630), screen = col(0x7ac0e0), blower = col(0xc0583a), dust = col(0xb8845a);

/** A suited crew member: the suit is the resident's body colour; a white helmet with a big round visor, a life-support pack, thick boots and gloves, a coloured stripe on the arms, legs and chest. */
const suitOutfit: Outfit = {
  hair: () => 'none', noFace: true, girth: 1.18, pants: (c) => c.coat(0.93), shoes: () => BOOT, hands: () => JOINT, cuffWidth: 1.3,
  hem: () => 0.08,
  trims: (c) => [[0.094, 0.104, JOINT, 0.003], [0.13, 0.14, STRIPES[c.seed % 4]!, 0.0016]],
  armBands: (c) => [[0.4, 0.62, STRIPES[c.seed % 4]!], [1.7, 1.86, JOINT]],
  legBands: (c) => [[0.45, 0.66, STRIPES[c.seed % 4]!], [1.35, 2, BOOT]],
  dress: (c) => {
    const hr = c.hr, hy = c.headY, stripe = STRIPES[c.seed % STRIPES.length]!, R = 1.36;
    c.ell([0, hy + hr * 0.05, -hr * 0.04], [hr * R, hr * R, hr * R], SHELL); // the helmet
    c.disc(0, -0.02, 0.82, 0.66, JOINT, R + 0.02); // the visor's ring
    c.disc(0, -0.02, 0.72, 0.56, VISOR, R + 0.07);
    if (c.lod < 2) {
      c.disc(-0.26, 0.2, 0.2, 0.11, GLINT, R + 0.14);
      for (const sg of [-1, 1]) c.ell([sg * hr * 1.36, hy, -hr * 0.05], [hr * 0.16, hr * 0.38, hr * 0.38], stripe, 0.7); // ear pods
      c.ell([0, 0.128, c.girthAt(0.128)[1] + 0.004], [0.017, 0.013, 0.007], PACK, 0.8, 0.5); // the chest box
      c.ell([0.006, 0.13, c.girthAt(0.13)[1] + 0.011], [0.004, 0.004, 0.003], stripe, 0.5);
    }
    c.roll(0.166, 0.008, 0.006, stripe, 0.032, 0.03); // the neck ring
    c.ell([0, 0.128, -0.052], [0.036, 0.046, 0.024], PACK, 1, 0.55); // life support
  },
};
const figure: FigureBuilder = (b, kind, x, z, yaw, lod, seed = 1, coatCol, sit) => buildPerson(b, kind, x, z, yaw, lod, seed, coatCol ?? col(0xedebe6), suitOutfit, sit);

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
