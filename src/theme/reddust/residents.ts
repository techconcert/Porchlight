// Red Dust crew (R12 #136): everyone outdoors is in a suit: a white (or orange) pressure suit with a rounded helmet and a dark visor, a life-support backpack, boots and gloves, an orange stripe; never a bare face. The Bay's
// figure frame (facing +z, feet at y = 0, 0.26 tall before the scale). Spot acts near the habitats with hand props: dust the panels with a blower, a geology sample with a rock hammer and a bag, carry an ice block, read a
// tablet at the weather mast. The acts at the work sites (src/theme/reddust/sites.ts) bring their own props. Stroll and chat stay from the Bay.
import { Builder, col, blob, beam, sweep, circleSec, roundRect } from '../geo';
import type { ActDef, FigureBuilder, ResidentsKit } from '../kits';
import { bayTheme } from '../bay';
import { buildPerson, type Outfit } from '../people';

const VISOR = col(0x5a8cc4), GLINT = col(0xe8d8a0), PACK = col(0xc9ced3), BOOT = col(0x4a4e54);
const STRIPES = [col(0xc0583a), col(0xd8a050), col(0x5a8aa8), col(0xc0583a)];
const ice = col(0xcfe6f0), iceD = col(0x9cc4d8), rock = col(0x7a5a46), rockD = col(0x5a4234), bag = col(0xd8c8a8), steel = col(0x9aa0a8), haft = col(0x4a4e54), tablet = col(0x1c2630), screen = col(0x7ac0e0), blower = col(0xc0583a), dust = col(0xb8845a);

/** A suited crew member: the suit is the resident's body colour; a round helmet with a reflective visor, a life-support pack, boots and gloves, a coloured stripe. */
const suitOutfit: Outfit = {
  lower: 'trousers', hairMode: () => 'cap', girth: 1.14, pants: () => col(0xdedbd4), shoes: () => BOOT, sleeve: (c) => c.coat(0.95), hands: (c) => c.coat(0.7),
  dress: (c) => {
    const hr = c.hr, hy = c.headY, stripe = STRIPES[c.seed % STRIPES.length]!;
    c.shell(1.3, { front: 0.62, side: -0.55, back: -0.85 }, col(0xeeeae2)); // the helmet, open at the face
    if (c.lod < 2) {
      for (const sg of [-1, 1]) c.ell([sg * hr * 1.32, hy - hr * 0.05, 0], [hr * 0.14, hr * 0.34, hr * 0.34], stripe, 0.7); // ear pods
      c.patch(0, 0.8, 0.5, 0.2, VISOR, 1.31); // the visor pushed up
      if (c.lod === 0) c.patch(0.2, 0.84, 0.12, 0.05, GLINT, 1.34);
    }
    c.ell([0, 0.125, -0.055], [0.044, 0.05, 0.028], PACK); // life support
    if (c.lod === 2) return;
    c.band(0.161, 0.008, stripe, 0.011); // neck ring
    c.band(0.098, 0.006, col(0x6a6e78));
    c.ell([0, 0.128, c.girthAt(0.128)[1] + 0.001], [0.018, 0.013, 0.006], stripe, 0.7); // chest panel
  },
};
const figure: FigureBuilder = (b, kind, x, z, yaw, lod, seed = 1, coatCol) => buildPerson(b, kind, x, z, yaw, lod, seed, coatCol ?? col(0xedebe6), suitOutfit);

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
