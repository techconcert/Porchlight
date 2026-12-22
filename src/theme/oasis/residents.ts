// Palm Oasis residents (#157 first pass): the Bay's figure turned into a robed oasis dweller: a long closed robe (white, indigo and earth tones from the coats palette) with a hood or a turban for men and boys, a
// headscarf for women; and six acts with hand props: carry a water jar, haggle at the souk, weave palm fronds, dry dates on a mat, open a channel gate with a hoe, nap in the shade at noon.
// Real job sites (#176) come later; these are spot acts like the Bay's. Stroll and chat stay from the Bay.
import { Builder, col, mulc, blob, beam, sweep, circleSec } from '../geo';
import type { ActDef, FigureBuilder, ResidentsKit } from '../kits';
import { bayTheme } from '../bay';
import { buildPerson, type Outfit } from '../people';

const WRAPS = [col(0xf7f1e2), col(0x2f4a7a), col(0xefe2c0), col(0xb7573a)];
const SCARVES = [col(0x2f4a7a), col(0xc4533a), col(0xf7f1e2), col(0xe2aa3c)];
const SASHES = [col(0xc4533a), col(0x2f4a7a), col(0x2e8a82), col(0xe2aa3c)];
const clay = col(0xc0714a), clayD = col(0x9a553a), palm = col(0xb98a4e), palmD = col(0x8a5a3c), frond = col(0x6f7b4a), date = col(0x5a3422), mat = col(0xd8c08c), haft = col(0x7a5234), iron = col(0x6a6a70), coin = col(0xd6a548);

/** A robed oasis dweller: a long robe to the ankle with a woven sash and hem, wide sleeves, sandals; a turban or hood (men, boys) or a long headscarf (women); some carry a striped mantle. */
const oasis: Outfit = {
  shoes: () => col(0x8a5a34), girth: 1.03, pants: () => col(0xefe2c0),
  hem: () => 0.015,
  flare: 1.3,
  cuffWidth: 1.75,
  hair: (c) => (c.woman ? (c.seed % 8 === 4 ? 'under' : 'none') : 'none'),
  armBands: (c) => [[1.74, 2, SASHES[c.seed % 4]!]],
  trims: (c) => [[0.015, 0.027, SASHES[c.seed % 4]!, 0.0016], [0.098, 0.114, SASHES[c.seed % 4]!, 0.003], [0.158, 0.168, SCARVES[(c.seed + 1) % 4]!, 0.0026]],
  dress: (c) => {
    const hr = c.hr, hy = c.headY, scarf = SCARVES[c.seed % SCARVES.length]!, wrap = WRAPS[(c.seed + 1) % WRAPS.length]!;
    if (c.seed % 3 === 1) c.cape(0.04, SCARVES[(c.seed + 2) % 4]!, 1.45);
    if (c.woman) { // a headscarf: close round the head, then draped out over the shoulders, open in front
      c.shell(1.16, { front: 0.55, side: -0.85, back: -1.0, flare: -0.22 }, scarf);
      c.loft([[0.13, 0.056, 0.043, mulc(scarf, 0.86)], [0.147, 0.051, 0.039, scarf], [0.163, 0.035, 0.033, scarf], [0.178, 0.033, 0.04, scarf]], 1, Math.PI * 0.4, Math.PI * 1.6);
    }
    else if (c.seed % 3 === 0) c.shell(1.2, { front: 0.6, side: -0.9, back: -1.0, flare: -0.15, lift: 0.05 }, c.coat(0.82)); // a hood
    else { // a turban: a wound cap, two rolls and a tail
      c.shell(1.15, { front: 0.58, side: 0.12, back: -0.3 }, wrap);
      c.loft([[hy + hr * 0.46, hr * 1.1, hr * 1.08, mulc(wrap, 0.86)], [hy + hr * 0.64, hr * 1.34, hr * 1.3, wrap], [hy + hr * 0.84, hr * 1.18, hr * 1.16, mulc(wrap, 0.86)], [hy + hr * 1.04, hr * 1.2, hr * 1.18, wrap], [hy + hr * 1.3, hr * 0.96, hr * 0.94, wrap], [hy + hr * 1.52, hr * 0.56, hr * 0.56, mulc(wrap, 0.92)], [hy + hr * 1.62, 0, 0, wrap]]);
      c.tube([[hr * 0.55, hy + hr * 0.6, -hr * 1.0], [hr * 0.62, hy - hr * 0.2, -hr * 1.24], [hr * 0.64, hy - hr * 1.05, -hr * 1.12]], [hr * 0.22, hr * 0.24, hr * 0.14], [wrap, wrap, wrap]);
    }
    if (c.lod === 0) c.ell([0.02, 0.1, c.girthAt(0.1)[1] + 0.003], [0.008, 0.018, 0.005], SASHES[c.seed % 4]!, 0.6);
  },
};
const figure: FigureBuilder = (b, kind, x, z, yaw, lod, seed = 1, coatCol, sit) => buildPerson(b, kind, x, z, yaw, lod, seed, coatCol ?? col(0xf2ebdd), { ...oasis, lower: 'robe' }, sit);

const act = (id: string, doing: string, hours: ActDef['hours'], mood: ActDef['mood'], at: ActDef['at'], squash: number, prop?: ActDef['prop'], extra: Partial<ActDef> = {}): ActDef => ({ id, hours, doing, squash, at, prop, mood, ...extra });
const MORNING = [[7.5, 11.5]] as const, DAY = [[9.5, 16], [18.3, 19.3]] as const, EVENING = [[16, 19]] as const;
/** A water jar on the hip: a round clay belly with a neck and lip. */
const jarProp = (b: Builder): void => {
  sweep(b, [[0.078, 0.02, 0.06], [0.078, 0.062, 0.06], [0.078, 0.092, 0.06]], circleSec(0.026, 8), (t) => mulc(clay, 0.85 + 0.2 * t), { up: [1, 0, 0], round: 0.5, full: true, scale: (t) => (t < 0.5 ? 0.8 + 0.8 * t : 1.2 - 1.2 * (t - 0.5)) });
  blob(b, [0.078, 0.094, 0.06], [0.014, 0.005, 0.014], () => clayD, { rows: 2, cols: 6 });
};
const acts: ActDef[] = [
  // a nap in the shade at noon wins a spot in its window: eyes closed, on the roof terrace or under a wall
  { id: 'nap', hours: [[12, 15]], mood: () => 'zzz', doing: 'Napping in the shade', squash: 0.45, at: { terrace: (r) => r % 2 === 0, garden: (r) => r % 3 === 0, box: () => false } },
  act('jar', 'Carrying a water jar', MORNING, () => 'drop', { box: () => true, garden: (r) => r % 3 === 1 }, 1, jarProp, { first: [[7.5, 9]] }),
  act('haggle', 'Haggling at the souk', DAY, () => 'chat', { box: () => true, terrace: (r) => r % 5 === 1 }, 1,
    (b) => { blob(b, [0.078, 0.075, 0.062], [0.012, 0.012, 0.004], () => coin, { rows: 2, cols: 6 }); beam(b, [0.078, 0.09, 0.06], [0.078, 0.11, 0.07], 0.006, 0.006, 0.002, () => palmD); }),
  act('weave', 'Weaving palm fronds', EVENING, () => 'note', { terrace: (r) => r % 4 === 0, garden: (r) => r % 4 === 0 }, 0.8,
    (b) => { blob(b, [0, 0.06, 0.07], [0.04, 0.02, 0.034], () => palm, { rows: 3, cols: 9 }); blob(b, [0, 0.082, 0.07], [0.034, 0.008, 0.028], () => frond, { rows: 2, cols: 8 }); }),
  act('dates', 'Drying dates on a mat', DAY, () => 'flower', { terrace: (r) => r % 3 === 1, garden: (r) => r % 3 === 2 }, 0.6,
    (b) => { blob(b, [0, 0.01, 0.1], [0.07, 0.008, 0.05], () => mat, { rows: 2, cols: 8 }); for (let i = 0; i < 5; i++) blob(b, [-0.04 + i * 0.02, 0.022, 0.1 + 0.012 * (i % 2 ? 1 : -1)], [0.008, 0.006, 0.006], () => date, { rows: 2, cols: 5 }); }),
  act('gate', 'Opening a channel gate', DAY, () => 'drop', { garden: (r) => r % 3 === 0 }, 0.85,
    (b) => { beam(b, [0.078, 0.07, 0.056], [0.09, 0.2, 0.1], 0.008, 0.008, 0.003, () => haft); blob(b, [0.092, 0.205, 0.106], [0.022, 0.012, 0.012], () => iron, { rows: 2, cols: 6 }); }, { first: [[9.5, 11], [17.5, 19]] }),
  ...bayTheme.residents.acts.filter((a) => a.id === 'stroll' || a.id === 'chat'),
];

export const residents: ResidentsKit = {
  figure, acts, hairs: [0x1f1c22, 0x2b2530, 0x3a2a22, 0x4a3426],
  words: { home: 'house', work: 'stall' },
  day: { leaveHome: [6.5, 8.5], leaveWork: [16, 18] },
};
