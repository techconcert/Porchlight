// Kelp Hollow residents: everyone outdoors is in breathing gear, each their own (cast.ts). The Bay's figure frame (facing +z, feet at y = 0, 0.26 tall before the scale). Spot acts near the habitats with hand props: scrub a viewport (a long brush), carry a mesh bag of mussels,
// hold a survey slate. Stroll and chat stay from the Bay.
import { Builder, col, blob, beam, sweep, roundRect } from '../geo';
import type { ActDef, FigureBuilder, ResidentsKit } from '../kits';
import { bayTheme } from '../bay';
import { castFigure } from '../people';
import { kelpAtHome, kelpCast } from './cast';

const bag = col(0x9ac8c0), mussel = col(0x2a2e3a), brushHaft = col(0x8aa4a8), bristle = col(0xe8f0a8), slateC = col(0x2e7d7a), chalk = col(0xe8f4f6);

// (the wetsuit and gear are the cast's own; a baked diver with no colour passed gets the sea-green coat)
const figure: FigureBuilder = castFigure(kelpCast, col(0x2e7d7a));
/** The same people at home, inside a habitat (render/domes.ts), without their gear. */
const homely = castFigure(kelpAtHome, col(0x2e7d7a));
export const atHome: FigureBuilder = (b, _kind, x, z, yaw, lod, seed = 1, coat, sit) => homely(b, kelpAtHome[Math.abs(seed - 1) % kelpAtHome.length]!.kind, x, z, yaw, lod, seed, coat, sit);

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
  figure, cast: kelpCast, acts,
  words: { home: 'habitat', work: 'workshop' },
  street: 26, day: { leaveHome: [7, 9], leaveWork: [16.5, 18.5] },
};
