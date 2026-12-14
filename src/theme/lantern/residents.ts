// Lantern Valley residents (R9-LV-04, #147 first pass): the Bay's figure scale with village dress (a wrap jacket or a long robe with a sash, indigo, undyed hemp, brown with lacquer red accents; a wide conical
// straw hat or a hair knot; the coats palette carries the cloth) and six outdoor acts with hand props: sweep the courtyard at dawn, hang lanterns at dusk, carry a load on a shoulder pole, wash cloth at the stream
// steps, pick tea (basket), feed silkworms (leaf tray). Read, stroll and chat stay from the Bay. Real job sites (#176) come later; for now the acts use the existing spots.
import { Builder, RGB, col, mulc, blob, beam, sweep, circleSec, dome } from '../geo';
import type { ActDef, FigureBuilder, ResidentsKit } from '../kits';
import type { PersonKind } from '../types';
import { bayTheme } from '../bay';

const bamboo = col(0xb8a458), bambooD = col(0x8a7a40), straw = col(0xd8c07a), strawD = col(0xb89c5c), woodD = col(0x5a3e2b), rope = col(0xcdbf98), red = col(0xc84a2e), cloth = col(0xe8e0cc), leaf = col(0x78a05e);
const SKIN = [col(0xf2c9a0), col(0xe0a878), col(0xc88a60), col(0xf6d6b4)];
const HAIR = [col(0x1f1c22), col(0x2b2530), col(0x3a2a22), col(0x4a3426)];
const PANTS = [col(0x2b3a52), col(0x4a3f36), col(0x3a4a5a), col(0x6a6a5a)];
const SASH = [col(0xc84a2e), col(0x7a2420), col(0xd6a24a), col(0x35557a)];

/**
 * A villager: a wrap jacket (or a long robe with a sash for the 'dress' kind) as one closed rounded tube, trousers and cloth shoes, round shoulders, a conical straw hat (about half the men and some women) or
 * a hair knot with a pin. Same local frame as the Bay's figure (facing +z, feet at y = 0, 0.26 tall before the 1.3 scale).
 */
const figure: FigureBuilder = (b: Builder, kind: PersonKind, x: number, z: number, yaw: number, lod: number, seed = 1, coatCol?: RGB) => {
  const xf = b.xf, cs = Math.cos(yaw), sn = Math.sin(yaw), k = (kind === 'kid' ? 0.74 : 1) * 1.3;
  b.xf = (p) => xf([(p[0] * cs + p[2] * sn) * k + x, p[1] * k, (-p[0] * sn + p[2] * cs) * k + z]);
  const coat = coatCol ?? col(0x2f4a6e), skin = SKIN[seed % SKIN.length]!, pants = PANTS[seed % PANTS.length]!, hair = HAIR[seed % HAIR.length]!, sash = SASH[seed % SASH.length]!;
  const headY = kind === 'kid' ? 0.215 : 0.205, hr = kind === 'kid' ? 0.05 : 0.044, dress = kind === 'dress', sides = lod ? 6 : 10, hat = seed % 2 === 0 || kind === 'kid';
  try {
    if (lod === 2) {
      blob(b, [0, 0.09, 0], [0.05, 0.1, 0.04], () => coat, { rows: 2, cols: 5 });
      blob(b, [0, headY, 0], [hr, hr, hr], () => skin, { rows: 2, cols: 5 });
      if (hat) blob(b, [0, headY + 0.02, 0], [hr * 1.7, hr * 0.5, hr * 1.7], () => straw, { rows: 2, cols: 6 });
      return;
    }
    const hem = dress ? 0.016 : 0.05, chest = 0.145;
    sweep(b, [[0, hem, 0], [0, (hem + chest) / 2, 0], [0, chest, 0]], circleSec(dress ? 0.05 : 0.046, sides), (t) => mulc(coat, 0.8 + 0.25 * t), { up: [1, 0, 0], round: 0.9, full: true, scale: (t) => (dress ? 1.2 - 0.75 * t : 1.1 - 0.3 * t) });
    if (!dress) for (const sg of [-1, 1]) sweep(b, [[sg * 0.021, 0.012, 0], [sg * 0.021, 0.06, 0]], circleSec(0.016, lod ? 5 : 6), () => pants, { up: [1, 0, 0], round: 0.5 });
    for (const sg of [-1, 1]) blob(b, [sg * 0.021, 0.011, 0.008], [0.02, 0.014, 0.03], () => col(0x2a2a30), { rows: 2, cols: lod ? 5 : 6 });
    blob(b, [0, chest - 0.01, 0], [0.05, 0.03, 0.04], (i) => mulc(coat, 0.9 + 0.1 * (1 - i / 3)), { rows: 3, cols: lod ? 6 : 8 });
    if (lod === 1) { blob(b, [0, headY, 0], [hr, hr, hr], (i) => (i < 2 && !hat ? hair : skin), { rows: 4, cols: 7 }); if (hat) dome(b, [0, headY + 0.014, 0], [0, 1, 0], [1, 0, 0], hr * 1.8, hr * 1.8, hr * 0.8, (i) => (i === 0 ? straw : strawD), 2, 7); return; }
    // the sash (wide obi for a robe, a plain belt for a jacket)
    blob(b, [0, dress ? 0.092 : 0.082, 0], [0.051, dress ? 0.018 : 0.011, 0.043], () => (dress ? sash : mulc(coat, 0.6)), { rows: 2, cols: 9 });
    for (const sg of [-1, 1]) {
      sweep(b, [[sg * 0.052, 0.13, 0], [sg * 0.058, 0.108, 0.002], [sg * 0.058, 0.074, 0.006]], circleSec(0.014, 6), () => coat, { up: [0, 0, 1], round: 0.7, full: true, scale: (t) => (dress ? 1 + 0.5 * t : 1 - 0.2 * t) });
      blob(b, [sg * 0.058, 0.066, 0.008], [0.013, 0.013, 0.013], () => skin, { rows: 2, cols: 6 });
    }
    blob(b, [0, headY, 0], [hr, hr * 1.02, hr], (i) => (i < 1 ? mulc(skin, 0.95) : skin), { rows: 5, cols: 9 });
    for (const sg of [-1, 1]) blob(b, [sg * hr * 0.38, headY + 0.006, hr * 0.9], [0.006, 0.008, 0.005], () => col(0x2b2530), { rows: 2, cols: 5 });
    blob(b, [0, headY + hr * 0.42, -0.004], [hr * 1.06, hr * 0.66, hr * 1.04], () => hair, { rows: 3, cols: 8 });
    if (hat) {
      // a wide, shallow conical straw hat, tied under the chin
      dome(b, [0, headY + hr * 0.62, 0], [0, 1, 0], [1, 0, 0], hr * 2.05, hr * 2.05, hr * 0.95, (i) => (i === 0 ? straw : strawD), 3, 10);
    } else {
      blob(b, [0, headY + hr * 1.05, -hr * 0.45], [hr * 0.42, hr * 0.42, hr * 0.42], () => hair, { rows: 3, cols: 7 }); // the hair knot
      if (dress) beam(b, [hr * 0.15, headY + hr * 1.0, -hr * 0.55], [hr * 0.15, headY + hr * 1.5, -hr * 0.4], 0.004, 0.004, 0.002, () => red); // a pin
    }
  } finally { b.xf = xf; }
};

const DAWN: readonly (readonly [number, number])[] = [[6.2, 8.2]];
const DAYTIME: readonly (readonly [number, number])[] = [[9.5, 16], [18.3, 19.3]];
const act = (id: string, doing: string, mood: ActDef['mood'], at: ActDef['at'], squash: number, prop?: ActDef['prop'], extra: Partial<ActDef> = {}): ActDef => ({ id, hours: DAYTIME, mood, doing, squash, at, prop, ...extra });

const acts: ActDef[] = [
  // lanterns at dusk come first so they win a spot in their window
  { id: 'lantern', hours: [[18.6, 20.2]], mood: () => 'note', doing: 'Hanging the lanterns', squash: 1, at: { terrace: () => true, garden: (r) => r % 2 === 0, box: () => true },
    prop: (b) => { beam(b, [0.078, 0.07, 0.056], [0.09, 0.2, 0.09], 0.006, 0.006, 0.002, () => bambooD); blob(b, [0.09, 0.185, 0.09], [0.02, 0.026, 0.02], () => red, { rows: 3, cols: 8 }); } },
  // sweep the courtyard at dawn
  { id: 'sweep', hours: DAWN, mood: () => 'flower', doing: 'Sweeping the courtyard', squash: 1, at: { terrace: (r) => r % 2 === 0, garden: () => true, box: (r) => r % 3 === 0 }, first: DAWN,
    prop: (b) => { beam(b, [0.078, 0.02, 0.06], [0.092, 0.2, 0.1], 0.008, 0.008, 0.003, () => bambooD); blob(b, [0.078, 0.022, 0.056], [0.03, 0.02, 0.026], () => strawD, { rows: 2, cols: 7 }); } },
  act('pole', 'Carrying a load on a shoulder pole', () => null, { terrace: (r) => r % 4 === 3, garden: (r) => r % 4 === 2 }, 1,
    (b) => { beam(b, [-0.09, 0.158, 0.04], [0.19, 0.17, 0.04], 0.011, 0.011, 0.004, () => bamboo); for (const dz of [-0.09, 0.14]) { beam(b, [dz + 0.04, 0.16, 0.04], [dz + 0.04, 0.09, 0.04], 0.003, 0.003, 0.001, () => rope); blob(b, [dz + 0.04, 0.075, 0.04], [0.032, 0.026, 0.032], () => straw, { rows: 3, cols: 8 }); } }),
  act('wash', 'Washing cloth at the stream steps', () => 'drop', { box: () => true, terrace: (r) => r % 4 === 1 }, 0.72,
    (b) => { blob(b, [0.078, 0.04, 0.06], [0.036, 0.012, 0.03], () => cloth, { rows: 2, cols: 8, rot: 0.3 }); blob(b, [0.078, 0.052, 0.058], [0.026, 0.008, 0.02], () => mulc(red, 0.9), { rows: 2, cols: 7 }); }),
  act('tea', 'Picking tea', () => 'flower', { garden: (r) => r % 3 === 0 }, 0.82,
    (b) => { blob(b, [0.082, 0.07, 0.056], [0.028, 0.024, 0.028], () => straw, { rows: 3, cols: 8 }); blob(b, [0.082, 0.088, 0.056], [0.026, 0.008, 0.026], () => leaf, { rows: 2, cols: 7 }); }, { first: [[9, 11.5]] }),
  act('silk', 'Feeding the silkworms', () => 'bread', { terrace: (r) => r % 4 === 0, garden: (r) => r % 5 === 1, box: (r) => r % 3 === 2 }, 1,
    (b) => { blob(b, [0.078, 0.07, 0.058], [0.036, 0.008, 0.028], () => bamboo, { rows: 2, cols: 8 }); blob(b, [0.078, 0.078, 0.058], [0.03, 0.008, 0.022], () => leaf, { rows: 2, cols: 7 }); }, { hours: [[12.5, 16]] }),
  act('read', 'Reading outside', () => 'book', { terrace: () => true }, 1, (b) => { blob(b, [0, 0.12, 0.072], [0.034, 0.006, 0.025], () => mulc(cloth, 1), { rows: 2, cols: 6 }); }),
  ...bayTheme.residents.acts.filter((a) => a.id === 'stroll' || a.id === 'chat'),
];
void woodD;

export const residents: ResidentsKit = {
  figure, acts, softSwing: true,
  words: { home: 'house', work: 'shop' },
  day: { leaveHome: [6.5, 8.5], leaveWork: [16.5, 18] },
};
