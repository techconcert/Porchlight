// Kelp Hollow divers (R13 #142 first pass): everyone outdoors is a diver: a wetsuit (the resident's body colour), a round mask with a dark lens and a snorkel loop, a twin-hose tank on the back with a brass valve, fins and a
// wrist gauge; never a bare face. The Bay's figure frame (facing +z, feet at y = 0, 0.26 tall before the scale). Spot acts near the habitats with hand props: scrub a viewport (a long brush), carry a mesh bag of mussels,
// hold a survey slate. Stroll and chat stay from the Bay.
import { Builder, col, mulc, blob, beam, sweep, circleSec, roundRect } from '../geo';
import type { ActDef, FigureBuilder, ResidentsKit } from '../kits';
import { bayTheme } from '../bay';
import { buildPerson, type Outfit } from '../people';

const LENS = col(0x15485a), GLINT = col(0x9fd8e8), TANK = col(0xc9d6da), BRASS = col(0x7fbfb2), FIN = col(0x1c2630), SUITD = col(0x1c2630);
const TRIMS = [col(0xf0709a), col(0xf0a070), col(0x9fd8e8), col(0xe8f4f6)];
const bag = col(0x9ac8c0), mussel = col(0x2a2e3a), brushHaft = col(0x8aa4a8), bristle = col(0xe8f0a8), slateC = col(0x2e7d7a), chalk = col(0xe8f4f6);

/** A diver: the wetsuit is the resident's body colour; a hood, a round mask with a dark lens, a twin tank on the back, flippers and a wrist gauge; trims on the shoulders. */
const diver: Outfit = {
  lower: 'trousers', faceless: true, hairMode: () => 'none', pants: () => SUITD, shoes: () => FIN, sleeve: (c) => c.coat(0.97),
  dress: (c) => {
    const hr = c.hr, hy = c.headY, trim = TRIMS[c.seed % TRIMS.length]!;
    c.ell([0, hy, 0], [hr * 1.03, hr * 1.04, hr * 1.03], () => mulc(c.coat(), 0.8), 1.3); // the hood
    c.ell([0, hy - 0.002, hr * 0.5], [hr * 0.8, hr * 0.55, hr * 0.5], () => LENS, 1); // the mask lens
    if (c.lod === 2) { c.ell([0, 0.11, -0.055], [0.035, 0.07, 0.03], () => TANK, 0.4); return; }
    c.ell([hr * 0.2, hy + hr * 0.1, hr * 0.9], [hr * 0.18, hr * 0.12, hr * 0.1], () => GLINT, 0.4);
    c.ell([0, 0.12, -0.058], [0.036, 0.07, 0.03], (i) => mulc(TANK, 0.9 + 0.1 * (1 - i / 6)), 0.8); // the tank
    c.ell([0, 0.152, 0.036], [0.05, 0.008, 0.012], () => trim, 0.7); // a chest trim
    if (c.lod === 0) {
      c.ell([0, 0.19, -0.06], [0.014, 0.014, 0.014], () => BRASS, 0.5); // the valve
      sweep(c.b, [[-hr * 0.8, hy, hr * 0.2], [0, hy + 0.001, hr * 0.95], [hr * 0.8, hy, hr * 0.2]], circleSec(0.006, 4), () => BRASS, { up: [0, 1, 0], round: 0.3 }); // mask frame
      for (const sg of [-1, 1]) c.ell([sg * 0.063, 0.074, 0.012], [0.0165, 0.017, 0.0165], () => SUITD, 0.6); // gloves
    }
  },
};
const figure: FigureBuilder = (b, kind, x, z, yaw, lod, seed = 1, coatCol) => buildPerson(b, kind, x, z, yaw, lod, seed, coatCol ?? col(0x2e7d7a), diver);

const act = (id: string, doing: string, hours: ActDef['hours'], mood: ActDef['mood'], at: ActDef['at'], squash: number, prop?: ActDef['prop'], extra: Partial<ActDef> = {}): ActDef => ({ id, hours, doing, squash, at, prop, mood, ...extra });
const DAY = [[8, 16]] as const;
export const props = {
  /** A long-handled scrub brush. */
  brush: (b: Builder): void => { beam(b, [0.078, 0.06, 0.056], [0.092, 0.18, 0.1], 0.008, 0.008, 0.003, () => brushHaft, { up: [0, 1, 0] }); blob(b, [0.094, 0.19, 0.104], [0.024, 0.012, 0.014], () => bristle, { rows: 2, cols: 6 }); },
  /** A mesh bag of mussels. */
  mesh: (b: Builder): void => { blob(b, [0.07, 0.05, 0.05], [0.026, 0.034, 0.024], () => bag, { rows: 3, cols: 7 }); for (let i = 0; i < 4; i++) blob(b, [0.062 + 0.01 * (i % 3), 0.04 + 0.012 * i, 0.05], [0.012, 0.008, 0.01], () => mussel, { rows: 2, cols: 5 }); },
  /** A survey slate held up, with a chalk line. */
  slate: (b: Builder): void => { sweep(b, [[0.06, 0.1, 0.07], [0.06, 0.1, 0.071]], roundRect(0.05, 0.036, 0.008, 1), () => slateC, { up: [0, 1, 0], round: 0.3 }); blob(b, [0.06, 0.1, 0.075], [0.02, 0.003, 0.003], () => chalk, { rows: 2, cols: 6 }); },
};
const acts: ActDef[] = [
  act('scrub', 'Scrubbing a viewport', DAY, () => 'note', { garden: (r) => r % 3 === 0, terrace: (r) => r % 4 === 0 }, 0.9, props.brush, { first: [[6.5, 9]] }),
  act('bag', 'Carrying a mesh bag of mussels', DAY, () => 'drop', { garden: (r) => r % 3 === 1, box: () => true }, 1, props.mesh),
  act('slate', 'Writing up the reef survey', [[6.5, 9], [16, 18]], () => 'note', { terrace: (r) => r % 4 === 2, garden: (r) => r % 3 === 2, box: () => true }, 1, props.slate),
  ...bayTheme.residents.acts.filter((a) => a.id === 'stroll' || a.id === 'chat'),
];

export const residents: ResidentsKit = {
  figure, acts,
  words: { home: 'habitat', work: 'workshop' },
  day: { leaveHome: [7, 9], leaveWork: [16.5, 18.5] },
};
