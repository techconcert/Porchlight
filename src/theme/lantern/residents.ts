// Lantern Valley residents (R9-LV-04, #147 first pass): the Bay's figure scale with village dress (a wrap jacket or a long robe with a sash, indigo, undyed hemp, brown with lacquer red accents; a wide conical
// straw hat or a hair knot; the coats palette carries the cloth) and six outdoor acts with hand props: sweep the courtyard at dawn, hang lanterns at dusk, carry a load on a shoulder pole, wash cloth at the stream
// steps, pick tea (basket), feed silkworms (leaf tray). Read, stroll and chat stay from the Bay. Real job sites (#176) come later; for now the acts use the existing spots.
import { col, mulc, blob, beam } from '../geo';
import type { ActDef, FigureBuilder, ResidentsKit } from '../kits';
import { bayTheme } from '../bay';
import { buildPerson, type Outfit } from '../people';

const bamboo = col(0xb8a458), bambooD = col(0x8a7a40), straw = col(0xd8c07a), strawD = col(0xb89c5c), woodD = col(0x5a3e2b), rope = col(0xcdbf98), red = col(0xc84a2e), cloth = col(0xe8e0cc), leaf = col(0x78a05e);
const PANTS = [col(0x26344a), col(0xc9bb98), col(0x3a2f2a), col(0x55564c)];
const SASH = [col(0xc84a2e), col(0x7a2420), col(0xd6a24a), col(0x2f4a6e)];

/**
 * 18th century dress: a kimono or hanfu robe with a crossed collar, wide sleeves and a broad sash knotted behind (women, elders), a short wrap jacket over trousers with a sash (men, boys),
 * cloth shoes, and a wide conical straw hat on half of the men.
 */
const lanternOutfit: Outfit = {
  pants: (c) => PANTS[c.seed % PANTS.length]!, shoes: () => col(0x2c2830),
  hem: (c) => (c.woman || c.elder ? 0.016 : 0.066),
  flare: 1.24,
  cuffWidth: 1.9,
  hair: (c) => (!c.woman && (c.seed % 2 === 0 || c.child) ? 'under' : 'show'),
  armBands: () => [[1.74, 2, cloth]],
  legBands: () => [[1.45, 2, cloth]],
  trims: (c) => [[c.hem, c.hem + 0.011, c.coat(0.62), 0.0016], c.woman ? [0.094, 0.126, SASH[c.seed % 4]!, 0.0042] : [0.098, 0.112, SASH[c.seed % 4]!, 0.0034]],
  dress: (c) => {
    const hat = !c.woman && (c.seed % 2 === 0 || c.child), hr = c.hr, hy = c.headY, sash = SASH[c.seed % SASH.length]!;
    // the crossed collar, left over right
    const at = (x: number, y: number): [number, number, number] => { const [rx, rz] = c.girthAt(y); return [x, y, rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)) + 0.0025]; };
    if (c.lod < 2) {
      c.tube([at(-0.018, 0.167), at(-0.007, 0.148), at(0.007, 0.128)], [0.0034, 0.0034, 0.003], [cloth, cloth, cloth]);
      c.tube([at(0.018, 0.167), at(0.009, 0.152), at(0, 0.141)], [0.0034, 0.0034, 0.003], [cloth, cloth, cloth]);
    }
    if (c.woman) c.ell([0, 0.11, -c.girthAt(0.11)[1] - 0.012], [0.026, 0.02, 0.012], sash, 0.8, 0.6); // the obi knot
    if (hat) {
      c.loft([[hy + hr * 0.68, hr * 1.08, hr * 1.08, strawD], [hy + hr * 0.36, hr * 2.2, hr * 2.2, strawD], [hy + hr * 0.45, hr * 2.28, hr * 2.28, woodD], [hy + hr * 0.55, hr * 2.14, hr * 2.14, straw],
        [hy + hr * 1.08, hr * 1.2, hr * 1.2, straw], [hy + hr * 1.12, hr * 1.16, hr * 1.16, strawD], [hy + hr * 1.58, hr * 0.2, hr * 0.2, straw], [hy + hr * 1.62, 0, 0, strawD]], 1.2);
    } else if (!c.woman || c.elder) { // a tied top knot
      c.ell([0, hy + hr * 1.2, -hr * 0.24], [hr * 0.4, hr * 0.34, hr * 0.4], c.hair(0.95));
      if (c.lod < 2) c.tube([[-hr * 0.62, hy + hr * 1.18, -hr * 0.24], [hr * 0.62, hy + hr * 1.32, -hr * 0.24]], [0.0028, 0.0028], [red, red]);
    } else if (c.lod < 2) c.ell([hr * 0.72, hy + hr * 0.86, hr * 0.3], [hr * 0.2, hr * 0.2, hr * 0.2], red, 0.6); // a flower in the hair
  },
};
const figure: FigureBuilder = (b, kind, x, z, yaw, lod, seed = 1, coatCol, sit) => buildPerson(b, kind, x, z, yaw, lod, seed, coatCol ?? col(0x2f4a6e), { ...lanternOutfit, lower: kind === 'dress' || seed % 8 === 6 ? 'robe' : 'trousers' }, sit);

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

export const residents: ResidentsKit = {
  figure, acts, hairs: [0x1f1c22, 0x2b2530, 0x3a2a22, 0x4a3426],
  words: { home: 'house', work: 'shop' },
  street: 24, day: { leaveHome: [6.5, 8.5], leaveWork: [16.5, 18] },
};
