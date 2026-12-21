// Cloudrest residents (#167 first pass): the Bay's figure in Edwardian working clothes (the palette's tweed, canvas, flight-jacket and scarf coats) and six acts: empty a fog-net trough (a bucket), haul a mooring line,
// read the wind (a notebook), tend bees (a smoker), sew canvas, carry a rope coil. Stroll and chat stay from the Bay.
import { Builder, col, beam, blob, mulc } from '../geo';
import type { ActDef, FigureBuilder, ResidentsKit } from '../kits';
import { buildPerson, type Outfit } from '../people';
import { bayTheme } from '../bay';

const bay = bayTheme.residents;
const steel = col(0x4e5a63), rope = col(0xc9a66b), wood = col(0x7a5230), paper = col(0xf0e6c8), canvas = col(0xe9dcc0), brass = col(0xb5893a), smoke = col(0xd8d8d8);
const bucket = (b: Builder): void => { blob(b, [0.078, 0.04, 0.07], [0.022, 0.026, 0.022], () => steel, { rows: 3, cols: 8 }); beam(b, [0.056, 0.07, 0.07], [0.1, 0.07, 0.07], 0.003, 0.003, 0.0015, () => rope, { up: [0, 1, 0] }); };
const line = (b: Builder): void => { beam(b, [0.078, 0.07, 0.05], [0.09, 0.03, 0.16], 0.007, 0.007, 0.003, () => rope); beam(b, [0.09, 0.03, 0.16], [0.1, 0.02, 0.24], 0.007, 0.007, 0.003, () => mulc(rope, 0.85)); };
const notebook = (b: Builder): void => { blob(b, [0.078, 0.085, 0.075], [0.022, 0.003, 0.028], () => paper, { rows: 2, cols: 6, tilt: [0.5, 0, 0] }); beam(b, [0.09, 0.09, 0.09], [0.11, 0.1, 0.11], 0.003, 0.003, 0.0015, () => steel); };
const smokerP = (b: Builder): void => { blob(b, [0.078, 0.07, 0.07], [0.016, 0.026, 0.016], () => steel, { rows: 3, cols: 7 }); blob(b, [0.078, 0.108, 0.07], [0.01, 0.014, 0.01], () => brass, { rows: 2, cols: 6 }); blob(b, [0.078, 0.14, 0.07], [0.02, 0.016, 0.02], () => smoke, { rows: 2, cols: 6 }); };
const needle = (b: Builder): void => { blob(b, [0.078, 0.05, 0.075], [0.04, 0.012, 0.03], () => canvas, { rows: 2, cols: 8 }); beam(b, [0.1, 0.07, 0.08], [0.13, 0.09, 0.1], 0.003, 0.003, 0.0015, () => steel); };
const coil = (b: Builder): void => { for (let i = 0; i < 3; i++) blob(b, [0.078, 0.065 + i * 0.012, 0.07], [0.03 - i * 0.004, 0.008, 0.03 - i * 0.004], () => rope, { rows: 2, cols: 9 }); };
void wood;
const act = (id: string, doing: string, hours: ActDef['hours'], at: ActDef['at'], squash: number, prop: ActDef['prop'], mood: ActDef['mood'] = () => 'note', extra: Partial<ActDef> = {}): ActDef => ({ id, hours, doing, squash, at, prop, mood, ...extra });
const DAY = [[9, 16]] as const;
const acts: ActDef[] = [
  act('fognet', 'Emptying a fog-net trough', [[5.5, 9]], { garden: (r) => r % 3 === 0, box: () => true }, 1, bucket, () => 'drop', { first: [[5.5, 9]] }),
  act('mooring', 'Hauling a mooring line', [[8, 17]], { terrace: (r) => r % 3 === 0 }, 0.95, line, () => 'cup'),
  act('wind', 'Reading the wind', DAY, { terrace: (r) => r % 3 === 1 }, 1, notebook),
  act('bees', 'Tending the bees', [[10, 16]], { garden: (r) => r % 3 === 1 }, 0.85, smokerP, () => 'flower', { first: [[10, 14]] }),
  act('canvas', 'Sewing canvas', [[9, 17]], { terrace: (r) => r % 3 === 2, box: (r) => r % 2 === 0 }, 0.7, needle),
  act('coil', 'Carrying a rope coil', [[8, 12]], { garden: (r) => r % 3 === 2 }, 1, coil, () => 'heart'),
  ...bay.acts.filter((a) => a.id === 'stroll' || a.id === 'chat'),
];
const LEATHER = col(0x5a3e2b), GOGGLE = col(0x9fc8d8), TWEED = [col(0x7a6a52), col(0x4e5a63), col(0x8a4a3c)];
/** A sky-town worker in Edwardian flying kit: a jacket with a fleece collar, a scarf with a tail, a flat tweed cap or a leather flying cap with goggles pushed up; women in long skirts. */
const sky: Outfit = {
  pants: (s) => TWEED[s % TWEED.length]!, shoes: () => LEATHER,
  hairMode: (c) => (c.woman ? 'show' : 'cap'),
  dress: (c) => {
    const hr = c.hr, hy = c.headY, scarf = col(0xe8b04a);
    if (!c.woman) {
      const cap = c.seed % 2 === 0 ? TWEED[c.seed % 3]! : LEATHER;
      if (c.seed % 2 === 0) { // a flat cap with a peak
        c.shell(1.18, { front: 0.54, side: 0.25, back: -0.1 }, cap);
        c.ell([0, hy + hr * 0.6, hr * 1.02], [hr * 0.62, hr * 0.1, hr * 0.42], mulc(cap, 0.82));
      } else { // a flying helmet with goggles pushed up
        c.shell(1.18, { front: 0.55, side: -0.6, back: -0.4 }, cap);
        for (const sg of [-1, 1]) { c.patch(sg * 0.36, 0.78, 0.26, 0.2, col(0xb5893a), 1.2); if (c.lod === 0) c.patch(sg * 0.36, 0.78, 0.18, 0.13, GOGGLE, 1.23); }
      }
    }
    if (c.lod === 2) return;
    c.band(0.161, 0.01, scarf, 0.01); // a scarf
    c.band(0.098, 0.005, LEATHER);
    if (c.lod === 0) c.ell([0.018, 0.138, c.girthAt(0.138)[1] + 0.003], [0.01, 0.026, 0.005], mulc(scarf, 0.9), 0.6);
  },
};
const figure: FigureBuilder = (b, kind, x, z, yaw, lod, seed = 1, coatCol) => buildPerson(b, kind, x, z, yaw, lod, seed, coatCol ?? col(0x7a6a52), { ...sky, lower: kind === 'dress' ? 'skirt' : 'trousers' });
export const residents: ResidentsKit = { ...bay, figure, acts, ownHats: true, words: { home: 'chalet', work: 'workshop' }, day: { leaveHome: [6.5, 8.5], leaveWork: [16, 18] } };
