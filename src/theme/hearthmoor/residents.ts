// Hearthmoor residents (R9-HM-04, #152): the Bay's figure with medieval dress (belted tunic, cap, kerchief; the coats palette carries tunic browns, greens, madder red, undyed wool) and six outdoor acts
// with hand props: draw water, bake bread, herd geese, chop wood, hoe the strips, ring the curfew bell. Read, stroll and chat stay from the Bay.
import { col, mulc, blob, beam } from '../geo';
import type { ActDef, FigureBuilder, ResidentsKit } from '../kits';
import { bayTheme } from '../bay';
import { buildPerson, type Outfit } from '../people';

const leather = col(0x4a3426), linen = col(0xe0d4b8), bucketW = col(0x8a6240), hoop = col(0x35323a), crust = col(0xcf8a3e), haft = col(0x7a5234), steel = col(0x9a9aa2), brass = col(0xd9a441);
const CAPS = [col(0x6b4a30), col(0xa8322d), col(0xc9b48a), col(0x4f6a52)];

const HOSE = [col(0x4a3f33), col(0x5a4a3e), col(0x4b5d4a), col(0x6b5b4a)];

/** A villager in medieval dress: a belted tunic over hose and leather shoes (men, boys), a long gown with a linen kerchief (women); hoods, soft caps and coifs. */
const hearth: Outfit = {
  pants: (s) => HOSE[s % HOSE.length]!, shoes: () => leather,
  hairMode: (c) => (c.woman || c.seed % 3 === 0 ? 'none' : 'cap'),
  dress: (c) => {
    const hr = c.hr, hy = c.headY;
    if (c.lod === 2) { if (c.woman) c.ell([0, hy + hr * 0.3, -0.006], [hr * 1.12, hr * 0.8, hr * 1.1], () => linen, 0.4); return; }
    if (c.woman) {
      c.ell([0, hy + hr * 0.34, -0.006], [hr * 1.12, hr * 0.8, hr * 1.1], () => linen, 1); // kerchief
      c.ell([0, hy + hr * 0.1, -hr * 1.05], [hr * 0.3, hr * 0.34, hr * 0.28], () => mulc(linen, 0.92), 0.5);
      c.ell([0, 0.085, 0], [0.05, 0.011, 0.042], () => mulc(c.coat(0.7), 1), 0.8); // girdle
      return;
    }
    c.tube([[0, 0.05, 0], [0, 0.08, 0], [0, 0.11, 0]], 0.055, (t) => c.coat(0.8 + 0.2 * t), (t) => 1.15 - 0.3 * t, { ring: c.lod ? 8 : 14 }); // tunic skirt
    c.ell([0, 0.092, 0], [0.052, 0.011, 0.043], () => leather, 0.8); // belt
    if (c.seed % 3 === 0) { // hood
      c.ell([0, hy + hr * 0.3, -0.008], [hr * 1.16, hr * 0.84, hr * 1.12], () => mulc(c.coat(), 0.85), 1);
      c.ell([0, hy - hr * 0.8, -hr * 0.4], [hr * 1.15, hr * 0.5, hr * 0.7], () => mulc(c.coat(), 0.8), 0.7);
      for (const sg of [-1, 1]) if (c.lod === 0) c.ell([sg * hr * 0.38, hy + hr * 0.02, hr * 0.88], [hr * 0.115, hr * 0.15, hr * 0.07], () => leather, 0.4);
    } else c.ell([0, hy + hr * 0.62, -0.002], [hr * 1.1, hr * 0.48, hr * 1.08], () => CAPS[c.seed % CAPS.length]!, 0.9); // a soft cap
  },
};
const figure: FigureBuilder = (b, kind, x, z, yaw, lod, seed = 1, coatCol) => buildPerson(b, kind, x, z, yaw, lod, seed, coatCol ?? col(0x8a6240), { ...hearth, lower: kind === 'dress' ? 'robe' : 'trousers', hem: 0.02 });

const DAYTIME: readonly (readonly [number, number])[] = [[9.5, 16], [18.3, 19.3]];
const act = (id: string, doing: string, mood: ActDef['mood'], at: ActDef['at'], squash: number, prop?: ActDef['prop'], extra: Partial<ActDef> = {}): ActDef => ({ id, hours: DAYTIME, mood, doing, squash, at, prop, ...extra });

const acts: ActDef[] = [
  // the curfew bell at dusk comes first so it wins a spot in its window
  { id: 'bell', hours: [[20, 20.6]], mood: () => 'note', doing: 'Ringing the curfew bell', squash: 1, at: { terrace: () => true, garden: (r) => r % 2 === 0, box: () => true },
    prop: (b) => { blob(b, [0.078, 0.092, 0.06], [0.02, 0.022, 0.02], () => brass, { rows: 3, cols: 8 }); beam(b, [0.078, 0.108, 0.06], [0.078, 0.13, 0.06], 0.008, 0.008, 0.003, () => haft); } },
  act('draw', 'Drawing water at the well', () => 'drop', { box: () => true, terrace: (r) => r % 4 === 3 }, 1,
    (b) => { blob(b, [0.078, 0.05, 0.05], [0.022, 0.02, 0.022], () => bucketW, { rows: 3, cols: 8 }); blob(b, [0.078, 0.072, 0.05], [0.022, 0.004, 0.022], () => hoop, { rows: 2, cols: 8 }); beam(b, [0.078, 0.07, 0.05], [0.078, 0.092, 0.06], 0.006, 0.006, 0.002, () => hoop); }),
  act('bake', 'Baking bread', () => 'bread', { terrace: (r) => r % 4 === 0, garden: (r) => r % 5 === 0 }, 1,
    (b) => { blob(b, [0.078, 0.07, 0.056], [0.03, 0.014, 0.018], () => crust, { rows: 3, cols: 8, rot: 0.4 }); blob(b, [0.078, 0.062, 0.056], [0.036, 0.008, 0.022], () => haft, { rows: 2, cols: 8, rot: 0.4 }); }),
  act('herd', 'Herding the geese', () => 'note', { garden: (r) => r % 3 === 2 }, 1,
    (b) => { beam(b, [0.078, 0.02, 0.05], [0.09, 0.2, 0.09], 0.008, 0.008, 0.003, () => haft); }),
  act('chop', 'Chopping wood', () => null, { garden: (r) => r % 3 === 1 }, 1,
    (b) => { beam(b, [0.078, 0.07, 0.06], [0.098, 0.2, 0.094], 0.01, 0.01, 0.004, () => haft); blob(b, [0.1, 0.2, 0.096], [0.026, 0.018, 0.008], () => steel, { rows: 2, cols: 7, rot: 0.3 }); }),
  act('hoe', 'Hoeing the strip fields', () => 'flower', { garden: (r) => r % 3 === 0 }, 0.7,
    (b) => { beam(b, [0.078, 0.07, 0.056], [0.09, 0.2, 0.1], 0.008, 0.008, 0.003, () => haft); blob(b, [0.092, 0.205, 0.106], [0.02, 0.012, 0.012], () => steel, { rows: 2, cols: 6 }); }, { first: [[9.5, 11], [18.3, 19.3]] }),
  act('read', 'Reading outside', () => 'book', { terrace: () => true }, 1, (b) => { blob(b, [0, 0.12, 0.072], [0.034, 0.006, 0.025], () => mulc(col(0xa8322d), 1), { rows: 2, cols: 6 }); }),
  ...bayTheme.residents.acts.filter((a) => a.id === 'stroll' || a.id === 'chat'),
];

export const residents: ResidentsKit = {
  figure, acts, softSwing: true,
  words: { home: 'cottage', work: 'workshop' },
  day: { leaveHome: [6.5, 8.5], leaveWork: [16.5, 18] },
};
