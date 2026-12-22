// Kelp Hollow divers (R13 #142 first pass): everyone outdoors is a diver: a wetsuit (the resident's body colour), a round mask with a dark lens and a snorkel loop, a twin-hose tank on the back with a brass valve, fins and a
// wrist gauge; never a bare face. The Bay's figure frame (facing +z, feet at y = 0, 0.26 tall before the scale). Spot acts near the habitats with hand props: scrub a viewport (a long brush), carry a mesh bag of mussels,
// hold a survey slate. Stroll and chat stay from the Bay.
import { Builder, col, blob, beam, sweep, roundRect } from '../geo';
import type { ActDef, FigureBuilder, ResidentsKit } from '../kits';
import { bayTheme } from '../bay';
import { buildPerson, type Outfit } from '../people';

const LENS = col(0x1c6074), GLINT = col(0xe2fbff), TANK = col(0xf0d050), BRASS = col(0xe2aa3c), FIN = col(0xf08a3c), SUITD = col(0x1c2a36);
const TRIMS = [col(0xf0709a), col(0xf0a070), col(0x9fd8e8), col(0xe8f4f6)];
const bag = col(0x9ac8c0), mussel = col(0x2a2e3a), brushHaft = col(0x8aa4a8), bristle = col(0xe8f0a8), slateC = col(0x2e7d7a), chalk = col(0xe8f4f6);

/** A diver outside: the wetsuit is the resident's body colour with a pale side stripe; a hood, a round brass mask, a yellow tank on the back, long flippers and a weight belt. */
const diver: Outfit = {
  hair: () => 'none', pants: () => SUITD, shoes: () => FIN, shoeLen: 1.75, hands: () => SUITD,
  hem: () => 0.082,
  trims: (c) => [[0.094, 0.104, BRASS, 0.0026], [0.136, 0.146, TRIMS[c.seed % 4]!, 0.0012]],
  armBands: (c) => [[0.5, 0.7, TRIMS[c.seed % 4]!], [1.75, 2, SUITD]],
  legBands: (c) => [[1.6, 1.82, TRIMS[c.seed % 4]!]],
  dress: (c) => {
    const hr = c.hr, hy = c.headY;
    c.shell(1.15, { front: 0.55, side: -0.8, back: -1.0 }, c.coat(0.76)); // the hood
    c.disc(0, -0.02, 0.66, 0.34, BRASS, 1.1); // the mask
    c.disc(0, -0.02, 0.56, 0.25, LENS, 1.15);
    if (c.lod < 2) {
      c.disc(-0.24, 0.07, 0.13, 0.06, GLINT, 1.22);
      c.tube([[hr * 1.05, hy - hr * 0.4, hr * 0.45], [hr * 1.3, hy + hr * 0.1, hr * 0.3], [hr * 1.22, hy + hr * 1.3, 0]], [0.0038, 0.0038, 0.0038], [TRIMS[c.seed % 4]!, TRIMS[c.seed % 4]!, TRIMS[c.seed % 4]!]); // the snorkel
    }
    c.ell([0, 0.126, -0.05], [0.026, 0.048, 0.022], TANK, 1, 0.7); // the tank
    if (c.lod === 0) c.ell([0, 0.178, -0.05], [0.009, 0.009, 0.009], BRASS, 0.6); // the valve
  },
};
const figure: FigureBuilder = (b, kind, x, z, yaw, lod, seed = 1, coatCol, sit) => buildPerson(b, kind, x, z, yaw, lod, seed, coatCol ?? col(0x2e7d7a), diver, sit);

/** A diver at home, inside a habitat (render/domes.ts): short sleeves and a soft suit with the same trims, bare head. */
const offDuty: Outfit = {
  pants: () => col(0x2c4858), shoes: () => col(0xe8f4f6), short: () => true,
  hem: () => 0.076,
  trims: (c) => [[0.076, 0.084, c.coat(0.7), 0.002], [0.134, 0.144, TRIMS[c.seed % 4]!, 0.001], [0.16, 0.169, TRIMS[c.seed % 4]!, 0.002]],
};

export const atHome: FigureBuilder = (b, kind, x, z, yaw, lod, seed = 1, coatCol, sit) => buildPerson(b, kind, x, z, yaw, lod, seed, coatCol, offDuty, sit);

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
  street: 26, day: { leaveHome: [7, 9], leaveWork: [16.5, 18.5] },
};
