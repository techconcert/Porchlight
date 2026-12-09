// Palm Oasis residents (#157 first pass): the Bay's figure turned into a robed oasis dweller: a long closed robe (white, indigo and earth tones from the coats palette) with a hood or a turban for men and boys, a
// headscarf for women; and six acts with hand props: carry a water jar, haggle at the souk, weave palm fronds, dry dates on a mat, open a channel gate with a hoe, nap in the shade at noon.
// Real job sites (#176) come later; these are spot acts like the Bay's. Stroll and chat stay from the Bay.
import { Builder, RGB, col, mulc, blob, beam, sweep, circleSec } from '../geo';
import type { ActDef, FigureBuilder, ResidentsKit } from '../kits';
import type { PersonKind } from '../types';
import { bayTheme } from '../bay';

const SKIN = [col(0xc88a60), col(0xb87a52), col(0xdfaa84), col(0x9c6644)];
const WRAPS = [col(0xf2ebdd), col(0x2f4a6a), col(0xe6dcc4), col(0xb7573a)];
const SCARVES = [col(0x2f4a6a), col(0xb7573a), col(0xf2ebdd), col(0xd6a548)];
const clay = col(0xc0714a), clayD = col(0x9a553a), palm = col(0xb98a4e), palmD = col(0x8a5a3c), frond = col(0x6f7b4a), date = col(0x5a3422), mat = col(0xd8c08c), haft = col(0x7a5234), iron = col(0x6a6a70), coin = col(0xd6a548);

/** A robed figure, all round forms: a long closed robe flaring to the ankle, round shoulders, wide sleeves, a turban or hood (men, boys) or a headscarf (women). Same local frame as the Bay's figure (+z facing, feet at y = 0, 0.26 tall). */
const figure: FigureBuilder = (b: Builder, kind: PersonKind, x: number, z: number, yaw: number, lod: number, seed = 1, coatCol?: RGB) => {
  const xf = b.xf, cs = Math.cos(yaw), sn = Math.sin(yaw), k = (kind === 'kid' ? 0.74 : 1) * 1.3;
  b.xf = (p) => xf([(p[0] * cs + p[2] * sn) * k + x, p[1] * k, (-p[0] * sn + p[2] * cs) * k + z]);
  const coat = coatCol ?? col(0xf2ebdd), skin = SKIN[seed % SKIN.length]!, wrap = WRAPS[seed % WRAPS.length]!, scarf = SCARVES[seed % SCARVES.length]!;
  const headY = kind === 'kid' ? 0.215 : 0.205, hr = kind === 'kid' ? 0.05 : 0.044, woman = kind === 'dress', sides = lod ? 6 : 10;
  try {
    if (lod === 2) {
      blob(b, [0, 0.09, 0], [0.05, 0.1, 0.04], () => coat, { rows: 2, cols: 5 });
      blob(b, [0, headY, 0], [hr, hr, hr], () => skin, { rows: 2, cols: 5 });
      return;
    }
    const chest = 0.145;
    sweep(b, [[0, 0.006, 0], [0, 0.07, 0], [0, chest, 0]], circleSec(0.044, sides), (t) => mulc(coat, 0.8 + 0.25 * t), { up: [1, 0, 0], round: 0.9, full: true, scale: (t) => 1.3 - 0.85 * t });
    for (const sg of [-1, 1]) blob(b, [sg * 0.02, 0.008, 0.016], [0.018, 0.01, 0.026], () => col(0x6a4a2c), { rows: 2, cols: lod ? 5 : 6 }); // sandals peeping out
    blob(b, [0, chest - 0.01, 0], [0.052, 0.03, 0.04], (i) => mulc(coat, 0.9 + 0.1 * (1 - i / 3)), { rows: 3, cols: lod ? 6 : 8 });
    if (lod === 1) { blob(b, [0, headY, 0], [hr, hr, hr], (i) => (i < 2 ? (woman ? scarf : wrap) : skin), { rows: 4, cols: 7 }); return; }
    blob(b, [0, 0.085, 0], [0.047, 0.01, 0.04], () => (woman ? mulc(scarf, 0.9) : mulc(coat, 0.7)), { rows: 2, cols: 9 }); // a sash
    for (const sg of [-1, 1]) {
      sweep(b, [[sg * 0.052, 0.13, 0], [sg * 0.062, 0.108, 0.002], [sg * 0.064, 0.072, 0.006]], circleSec(0.016, 6), () => coat, { up: [0, 0, 1], round: 0.7, full: true, scale: (t) => 1 + 0.15 * t }); // wide sleeves
      blob(b, [sg * 0.062, 0.064, 0.008], [0.013, 0.013, 0.013], () => skin, { rows: 2, cols: 6 });
    }
    blob(b, [0, headY, 0], [hr, hr * 1.02, hr], () => skin, { rows: 5, cols: 9 });
    blob(b, [0, headY - 0.004, hr * 0.98], [0.008, 0.008, 0.008], () => mulc(skin, 0.85), { rows: 2, cols: 5 });
    for (const sg of [-1, 1]) blob(b, [sg * hr * 0.38, headY + 0.006, hr * 0.9], [0.006, 0.008, 0.005], () => col(0x2b2530), { rows: 2, cols: 5 });
    if (woman) {
      // a headscarf: a round cover over the hair, falling onto the shoulders at the back
      blob(b, [0, headY + hr * 0.3, -0.008], [hr * 1.16, hr * 0.84, hr * 1.12], () => scarf, { rows: 4, cols: 9 });
      blob(b, [0, headY - hr * 0.7, -hr * 0.5], [hr * 1.1, hr * 0.7, hr * 0.7], () => mulc(scarf, 0.85), { rows: 3, cols: 8 });
    } else if (seed % 3 === 0) {
      // a hood (the djellaba's)
      blob(b, [0, headY + hr * 0.3, -0.008], [hr * 1.18, hr * 0.84, hr * 1.14], () => mulc(coat, 0.9), { rows: 4, cols: 9 });
      blob(b, [0, headY - hr * 0.8, -hr * 0.4], [hr * 1.15, hr * 0.5, hr * 0.7], () => mulc(coat, 0.82), { rows: 3, cols: 8 });
    } else {
      // a wound turban: two soft rings and a crown, a tail hanging behind
      blob(b, [0, headY + hr * 0.42, 0], [hr * 1.14, hr * 0.5, hr * 1.12], () => wrap, { rows: 3, cols: 9 });
      blob(b, [0, headY + hr * 0.82, -0.002], [hr * 0.86, hr * 0.42, hr * 0.84], () => mulc(wrap, 0.94), { rows: 3, cols: 8 });
      blob(b, [0, headY - hr * 0.1, -hr * 1.0], [hr * 0.3, hr * 0.7, hr * 0.2], () => mulc(wrap, 0.88), { rows: 2, cols: 6 });
    }
  } finally { b.xf = xf; }
};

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
  figure, acts, softSwing: true,
  words: { home: 'house', work: 'stall' },
  day: { leaveHome: [6.5, 8.5], leaveWork: [16, 18] },
};
