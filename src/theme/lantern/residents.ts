// Lantern Valley residents (R9-LV-04, #147 first pass): the Bay's figure scale with village dress (a wrap jacket or a long robe with a sash, indigo, undyed hemp, brown with lacquer red accents; a wide conical
// straw hat or a hair knot; the coats palette carries the cloth) and six outdoor acts with hand props: sweep the courtyard at dawn, hang lanterns at dusk, carry a load on a shoulder pole, wash cloth at the stream
// steps, pick tea (basket), feed silkworms (leaf tray). Read, stroll and chat stay from the Bay. Real job sites (#176) come later; for now the acts use the existing spots.
import { col, mulc, blob, beam, dome } from '../geo';
import type { ActDef, FigureBuilder, ResidentsKit } from '../kits';
import { bayTheme } from '../bay';
import { buildPerson, type Outfit } from '../people';

const bamboo = col(0xb8a458), bambooD = col(0x8a7a40), straw = col(0xd8c07a), strawD = col(0xb89c5c), woodD = col(0x5a3e2b), rope = col(0xcdbf98), red = col(0xc84a2e), cloth = col(0xe8e0cc), leaf = col(0x78a05e);
const PANTS = [col(0x2b3a52), col(0x4a3f36), col(0x3a4a5a), col(0x6a6a5a)];
const SASH = [col(0xc84a2e), col(0x7a2420), col(0xd6a24a), col(0x35557a)];

/** A villager: a wrap jacket with a sash and trousers, a long robe with an obi for women, cloth shoes, a conical straw hat (half of them) or a hair knot with a pin. */
const lanternOutfit: Outfit = {
  pants: (s) => PANTS[s % PANTS.length]!, shoes: () => col(0x2a2a30),
  hairMode: (c) => (c.seed % 2 === 0 || c.child ? 'cap' : 'show'),
  dress: (c) => {
    const hat = c.seed % 2 === 0 || c.child, hr = c.hr, hy = c.headY, sash = SASH[c.seed % SASH.length]!;
    if (hat) dome(c.b, [0, hy + hr * 0.5, 0], [0, 1, 0], [1, 0, 0], hr * 2.1, hr * 2.1, hr * 0.95, (i) => (i === 0 ? straw : strawD), c.lod ? 2 : 3, c.lod === 2 ? 8 : 14);
    else if (c.lod === 0) { c.ell([0, hy + hr * 1.05, -hr * 0.25], [hr * 0.34, hr * 0.3, hr * 0.34], () => c.hair(0.95), 0.6); beam(c.b, [-hr * 0.4, hy + hr * 1.1, -hr * 0.25], [hr * 0.4, hy + hr * 1.2, -hr * 0.25], 0.004, 0.004, 0.0015, () => red); }
    if (c.lod === 2) return;
    c.ell([0, c.woman ? 0.098 : 0.088, 0], [0.052, c.woman ? 0.02 : 0.012, 0.043], () => (c.woman ? sash : mulc(c.coat(), 0.6)), 0.9);
    c.ell([0, 0.152, 0.012], [0.034, 0.016, 0.03], () => c.coat(0.72), 0.7); // the crossed collar
  },
};
const figure: FigureBuilder = (b, kind, x, z, yaw, lod, seed = 1, coatCol) => buildPerson(b, kind, x, z, yaw, lod, seed, coatCol ?? col(0x2f4a6e), { ...lanternOutfit, lower: kind === 'dress' ? 'robe' : 'trousers', hem: 0.025 });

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
  figure, acts, softSwing: true, hairs: [0x1f1c22, 0x2b2530, 0x3a2a22, 0x4a3426],
  words: { home: 'house', work: 'shop' },
  day: { leaveHome: [6.5, 8.5], leaveWork: [16.5, 18] },
};
