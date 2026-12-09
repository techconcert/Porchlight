// Hearthmoor residents (R9-HM-04, #152): the Bay's figure with medieval dress (belted tunic, cap, kerchief; the coats palette carries tunic browns, greens, madder red, undyed wool) and six outdoor acts
// with hand props: draw water, bake bread, herd geese, chop wood, hoe the strips, ring the curfew bell. Read, stroll and chat stay from the Bay.
import { Builder, RGB, col, mulc, blob, beam, sweep, circleSec } from '../geo';
import type { ActDef, FigureBuilder, ResidentsKit } from '../kits';
import type { PersonKind } from '../types';
import { bayTheme } from '../bay';

const leather = col(0x4a3426), linen = col(0xe0d4b8), bucketW = col(0x8a6240), hoop = col(0x35323a), crust = col(0xcf8a3e), haft = col(0x7a5234), steel = col(0x9a9aa2), brass = col(0xd9a441);
const CAPS = [col(0x6b4a30), col(0xa8322d), col(0xc9b48a), col(0x4f6a52)];

const SKIN = [col(0xf2c9a0), col(0xe0a878), col(0xc88a60), col(0xf6d6b4)];
const HAIR = [col(0x4a3426), col(0xc9a050), col(0x2b2b33), col(0xa8532e)];
const HOSE = [col(0x4a3f33), col(0x5a4a3e), col(0x4b5d4a), col(0x6b5b4a)];

/**
 * A villager in medieval dress, all round forms with closed rounded hems: a belted tunic (a tube that flares a little at the hem), hose and shoes, round shoulders, a cap or hood or a coif (men, boys), a linen kerchief over a long skirt (women).
 * Same local frame as the Bay's figure (facing +z, feet at y = 0, 0.26 tall before the 1.3 scale).
 */
const figure: FigureBuilder = (b: Builder, kind: PersonKind, x: number, z: number, yaw: number, lod: number, seed = 1, coatCol?: RGB) => {
  const xf = b.xf, cs = Math.cos(yaw), sn = Math.sin(yaw), k = (kind === 'kid' ? 0.74 : 1) * 1.3;
  b.xf = (p) => xf([(p[0] * cs + p[2] * sn) * k + x, p[1] * k, (-p[0] * sn + p[2] * cs) * k + z]);
  const coat = coatCol ?? col(0x8a6240), skin = SKIN[seed % SKIN.length]!, hose = HOSE[seed % HOSE.length]!, hair = HAIR[seed % HAIR.length]!, cap = CAPS[seed % CAPS.length]!;
  const headY = kind === 'kid' ? 0.215 : 0.205, hr = kind === 'kid' ? 0.05 : 0.044, dress = kind === 'dress', sides = lod ? 6 : 10;
  try {
    if (lod === 2) {
      blob(b, [0, 0.09, 0], [0.05, 0.1, 0.04], () => coat, { rows: 2, cols: 5 });
      blob(b, [0, headY, 0], [hr, hr, hr], () => skin, { rows: 2, cols: 5 });
      return;
    }
    // body: tunic or skirt as one closed tube, widest at the hem, narrowing to the chest
    const hem = dress ? 0.016 : 0.05, chest = 0.145;
    sweep(b, [[0, hem, 0], [0, (hem + chest) / 2, 0], [0, chest, 0]], circleSec(dress ? 0.052 : 0.046, sides), (t) => mulc(coat, 0.8 + 0.25 * t), { up: [1, 0, 0], round: 0.9, full: true, scale: (t) => (dress ? 1.25 - 0.8 * t : 1.12 - 0.3 * t) });
    if (!dress) for (const sg of [-1, 1]) sweep(b, [[sg * 0.021, 0.012, 0], [sg * 0.021, 0.06, 0]], circleSec(0.016, lod ? 5 : 6), () => hose, { up: [1, 0, 0], round: 0.5 });
    for (const sg of [-1, 1]) blob(b, [sg * 0.021, 0.011, 0.008], [0.02, 0.014, 0.03], () => leather, { rows: 2, cols: lod ? 5 : 6 });
    blob(b, [0, chest - 0.01, 0], [0.05, 0.03, 0.04], (i) => mulc(coat, 0.9 + 0.1 * (1 - i / 3)), { rows: 3, cols: lod ? 6 : 8 }); // rounded shoulders
    if (lod === 1) { blob(b, [0, headY, 0], [hr, hr, hr], (i) => (i < 2 ? (dress ? skin : cap) : skin), { rows: 4, cols: 7 }); return; }
    blob(b, [0, 0.082, 0], [0.05, 0.011, 0.042], () => (dress ? mulc(coat, 0.7) : leather), { rows: 2, cols: 9 }); // belt
    for (const sg of [-1, 1]) {
      sweep(b, [[sg * 0.052, 0.13, 0], [sg * 0.058, 0.108, 0.002], [sg * 0.058, 0.074, 0.006]], circleSec(0.014, 6), () => coat, { up: [0, 0, 1], round: 0.7, full: true, scale: (t) => 1 - 0.2 * t });
      blob(b, [sg * 0.058, 0.066, 0.008], [0.013, 0.013, 0.013], () => skin, { rows: 2, cols: 6 });
    }
    blob(b, [0, headY, 0], [hr, hr * 1.02, hr], (i) => (i < 1 ? mulc(skin, 0.95) : skin), { rows: 5, cols: 9 });
    blob(b, [0, headY - 0.004, hr * 0.98], [0.008, 0.008, 0.008], () => mulc(skin, 0.85), { rows: 2, cols: 5 });
    for (const sg of [-1, 1]) blob(b, [sg * hr * 0.38, headY + 0.006, hr * 0.9], [0.006, 0.008, 0.005], () => col(0x2b2530), { rows: 2, cols: 5 });
    if (dress) {
      // linen kerchief: a smooth round cover over the hair, tied at the back
      blob(b, [0, headY + hr * 0.34, -0.006], [hr * 1.12, hr * 0.78, hr * 1.1], () => linen, { rows: 4, cols: 9 });
      blob(b, [0, headY + hr * 0.1, -hr * 1.05], [hr * 0.3, hr * 0.34, hr * 0.28], () => mulc(linen, 0.9), { rows: 2, cols: 6 });
    } else if (seed % 3 === 0) {
      // hood: a round cowl that falls onto the shoulders
      blob(b, [0, headY + hr * 0.3, -0.008], [hr * 1.18, hr * 0.84, hr * 1.14], () => mulc(coat, 0.85), { rows: 4, cols: 9 });
      blob(b, [0, headY - hr * 0.8, -hr * 0.4], [hr * 1.15, hr * 0.5, hr * 0.7], () => mulc(coat, 0.8), { rows: 3, cols: 8 });
    } else {
      blob(b, [0, headY + hr * 0.45, -0.004], [hr * 1.06, hr * 0.62, hr * 1.04], () => hair, { rows: 3, cols: 8 });
      blob(b, [0, headY + hr * 0.62, -0.002], [hr * 1.12, hr * 0.5, hr * 1.1], () => cap, { rows: 3, cols: 8 }); // a soft round cap
    }
  } finally { b.xf = xf; }
};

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
