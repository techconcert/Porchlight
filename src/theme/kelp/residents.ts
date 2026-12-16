// Kelp Hollow divers (R13 #142 first pass): everyone outdoors is a diver: a wetsuit (the resident's body colour), a round mask with a dark lens and a snorkel loop, a twin-hose tank on the back with a brass valve, fins and a
// wrist gauge; never a bare face. The Bay's figure frame (facing +z, feet at y = 0, 0.26 tall before the scale). Spot acts near the habitats with hand props: scrub a viewport (a long brush), carry a mesh bag of mussels,
// hold a survey slate. Stroll and chat stay from the Bay.
import { Builder, RGB, col, mulc, blob, beam, sweep, circleSec, roundRect } from '../geo';
import type { ActDef, FigureBuilder, ResidentsKit } from '../kits';
import type { PersonKind } from '../types';
import { bayTheme } from '../bay';

const LENS = col(0x15485a), GLINT = col(0x9fd8e8), TANK = col(0xc9d6da), BRASS = col(0x7fbfb2), FIN = col(0x1c2630), SUITD = col(0x1c2630);
const TRIMS = [col(0xf0709a), col(0xf0a070), col(0x9fd8e8), col(0xe8f4f6)];
const bag = col(0x9ac8c0), mussel = col(0x2a2e3a), brushHaft = col(0x8aa4a8), bristle = col(0xe8f0a8), slateC = col(0x2e7d7a), chalk = col(0xe8f4f6);

/** A diver: the wetsuit colour is the resident's body colour; trims on the shoulders. Rounded forms only. */
const figure: FigureBuilder = (b: Builder, kind: PersonKind, x: number, z: number, yaw: number, lod: number, seed = 1, coatCol?: RGB) => {
  const xf = b.xf, cs = Math.cos(yaw), sn = Math.sin(yaw), k = (kind === 'kid' ? 0.74 : 1) * 1.3;
  b.xf = (p) => xf([(p[0] * cs + p[2] * sn) * k + x, p[1] * k, (-p[0] * sn + p[2] * cs) * k + z]);
  const suit = coatCol ?? col(0x2e7d7a), trim = TRIMS[seed % TRIMS.length]!;
  const headY = kind === 'kid' ? 0.205 : 0.198, hr = kind === 'kid' ? 0.05 : 0.046, sides = lod ? 6 : 12;
  try {
    if (lod === 2) {
      blob(b, [0, 0.085, 0], [0.045, 0.095, 0.04], () => suit, { rows: 2, cols: 5 });
      blob(b, [0, headY, 0], [hr, hr, hr], () => SUITD, { rows: 2, cols: 5 });
      blob(b, [0, 0.11, -0.05], [0.035, 0.07, 0.03], () => TANK, { rows: 2, cols: 4 });
      return;
    }
    for (const sg of [-1, 1]) { // legs and fins (the walk cycle moves the lower body)
      sweep(b, [[sg * 0.02, 0.012, 0], [sg * 0.021, 0.05, 0], [sg * 0.022, 0.09, 0]], circleSec(0.02, sides), (t) => mulc(suit, 0.88 + 0.1 * t), { up: [0, 0, 1], round: 0.7, full: true });
      blob(b, [sg * 0.02, 0.008, 0.03], [0.026, 0.006, 0.055], () => FIN, { rows: 2, cols: lod ? 5 : 7 });
    }
    sweep(b, [[0, 0.08, 0], [0, 0.125, 0], [0, 0.165, 0]], circleSec(0.046, sides), (t) => mulc(suit, 0.92 + 0.1 * t), { up: [1, 0, 0], round: 0.9, full: true, scale: (t) => 1 + 0.1 * Math.sin(t * 3) - 0.1 * t });
    blob(b, [0, 0.15, 0.04], [0.05, 0.008, 0.012], () => trim, { rows: 2, cols: lod ? 5 : 8 }); // a chest trim
    sweep(b, [[0, 0.07, -0.058], [0, 0.125, -0.062], [0, 0.18, -0.058]], circleSec(0.03, lod ? 5 : 8), (t) => mulc(TANK, 0.9 + 0.12 * t), { up: [1, 0, 0], round: 0.9, full: true }); // the tank
    if (lod === 1) { blob(b, [0, headY, 0], [hr, hr, hr], (i, j) => (j > 1 && i > 0 ? LENS : mulc(suit, 0.9)), { rows: 4, cols: 7 }); return; }
    blob(b, [0, 0.19, -0.06], [0.014, 0.014, 0.014], () => BRASS, { rows: 2, cols: 6 }); // the valve
    for (const sg of [-1, 1]) { // arms and gloves
      sweep(b, [[sg * 0.054, 0.15, 0], [sg * 0.064, 0.115, 0.004], [sg * 0.066, 0.078, 0.01]], circleSec(0.016, 6), () => suit, { up: [0, 0, 1], round: 0.7, full: true });
      blob(b, [sg * 0.066, 0.068, 0.012], [0.015, 0.015, 0.015], () => SUITD, { rows: 2, cols: 6 });
    }
    blob(b, [0.066, 0.092, 0.01], [0.012, 0.008, 0.012], () => GLINT, { rows: 2, cols: 5 }); // the wrist gauge
    blob(b, [0, headY, 0], [hr, hr * 1.02, hr], () => mulc(suit, 0.8), { rows: 7, cols: 16 }); // the hood
    blob(b, [0, headY - 0.002, hr * 0.5], [hr * 0.8, hr * 0.55, hr * 0.5], () => LENS, { rows: 5, cols: 12 }); // the mask lens
    sweep(b, [[-hr * 0.8, headY, hr * 0.2], [0, headY + 0.001, hr * 0.95], [hr * 0.8, headY, hr * 0.2]], circleSec(0.006, 4), () => BRASS, { up: [0, 1, 0], round: 0.3 }); // mask frame
    blob(b, [hr * 0.2, headY + hr * 0.1, hr * 0.9], [hr * 0.18, hr * 0.12, hr * 0.1], () => GLINT, { rows: 2, cols: 5 });
  } finally { b.xf = xf; }
};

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
