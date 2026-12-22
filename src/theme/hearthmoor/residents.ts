// Hearthmoor residents (R9-HM-04, #152): the Bay's figure with medieval dress (belted tunic, cap, kerchief; the coats palette carries tunic browns, greens, madder red, undyed wool) and six outdoor acts
// with hand props: draw water, bake bread, herd geese, chop wood, hoe the strips, ring the curfew bell. Read, stroll and chat stay from the Bay.
import { col, mulc, blob, beam } from '../geo';
import type { ActDef, FigureBuilder, ResidentsKit } from '../kits';
import { bayTheme } from '../bay';
import { buildPerson, type Outfit } from '../people';

const leather = col(0x4a3426), linen = col(0xe0d4b8), bucketW = col(0x8a6240), hoop = col(0x35323a), crust = col(0xcf8a3e), haft = col(0x7a5234), steel = col(0x9a9aa2), brass = col(0xd9a441);
const CAPS = [col(0x6b4a30), col(0xa8322d), col(0xc9b48a), col(0x4f6a52)];
const HOSE = [col(0x3a3028), col(0xc9b48a), col(0x3f5040), col(0x7a3a2a)];

/** A villager in medieval dress: a belted tunic over hose and boots with a hood or a soft brimmed cap (men, boys), a long gown with a linen apron and a wimple or kerchief (women). */
const hearth: Outfit = {
  pants: (c) => HOSE[c.seed % HOSE.length]!, shoes: () => leather,
  hem: (c) => (c.woman ? 0.016 : 0.062),
  flare: 1.34,
  cuffWidth: 1.25,
  hair: (c) => (c.woman ? (c.seed % 8 === 4 ? 'show' : 'none') : c.seed % 3 === 0 ? 'none' : c.seed % 3 === 1 ? 'under' : 'show'),
  legBands: () => [[1.2, 2, leather]],
  armBands: (c) => [[1.75, 2, c.woman ? linen : c.coat(0.68)]],
  trims: (c) => (c.woman
    ? [[0.016, 0.028, c.coat(0.66), 0.0016], [0.104, 0.112, leather, 0.0022], [0.158, 0.168, linen, 0.0026]]
    : [[0.062, 0.072, c.coat(0.66), 0.0018], [0.099, 0.11, leather, 0.003], [0.159, 0.168, linen, 0.002]]),
  dress: (c) => {
    const hr = c.hr, hy = c.headY, capC = CAPS[c.seed % CAPS.length]!;
    if (c.woman) {
      c.apron(0.03, 0.106, linen);
      if (c.seed % 8 === 4) { c.shell(1.16, { front: 0.62, side: 0.2, back: -0.3, lift: 0.06 }, capC); return; } // a kerchief over the braid
      c.shell(1.15, { front: 0.6, side: -0.8, back: -1.0, flare: -0.24, lift: 0.04 }, linen); // a wimple and veil, close round the head and in at the nape
      // its drape: in to the nape, out over the shoulders, open in front
      c.loft([[0.137, 0.054, 0.041, mulc(linen, 0.86)], [0.15, 0.049, 0.037, linen], [0.163, 0.034, 0.032, linen], [0.178, 0.033, 0.039, linen]], 1, Math.PI * 0.42, Math.PI * 1.58);
      if (c.lod < 2) c.roll(0.164, 0.008, 0.004, linen, 0.026, 0.026);
      return;
    }
    if (c.lod < 2) c.ell([0.026, 0.1, c.girthAt(0.1)[1] + 0.002], [0.011, 0.013, 0.008], leather, 0.6); // a belt pouch
    if (c.seed % 3 === 0) { // a hood with its shoulder cape
      const hood = CAPS[(c.seed >> 1) % 2 ? 1 : 3]!;
      c.shell(1.19, { front: 0.6, side: -0.9, back: -1.0, flare: -0.18, lift: 0.08 }, hood);
      c.loft([[0.13, 0.062, 0.045, mulc(hood, 0.8)], [0.137, 0.061, 0.045, hood], [0.155, 0.047, 0.036, hood], [0.168, 0.024, 0.023, hood]]);
      c.tube([[0, hy + hr * 0.2, -hr * 1.18], [0, hy - hr * 0.5, -hr * 1.42], [0, hy - hr * 1.15, -hr * 1.3]], [hr * 0.3, hr * 0.18, hr * 0.05], [hood, hood, hood]);
    } else if (c.seed % 3 === 1) c.hat(1.14, 0.6, 1.56, 0.5, capC, leather);
  },
};
const figure: FigureBuilder = (b, kind, x, z, yaw, lod, seed = 1, coatCol, sit) => buildPerson(b, kind, x, z, yaw, lod, seed, coatCol ?? col(0x8a6240), { ...hearth, lower: kind === 'dress' ? 'robe' : 'trousers' }, sit);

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
  figure, acts,
  words: { home: 'cottage', work: 'workshop' },
  day: { leaveHome: [6.5, 8.5], leaveWork: [16.5, 18] },
};
