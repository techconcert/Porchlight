// Frostfjord residents (R10 #162): the Bay's figure in winter clothes (the palette's knit coats: reds, navy, cream, mustard) and the acts of a fishing village: ice-fish, hang fish to dry, shovel snow, stack firewood,
// sauna then a roll in the snow, tend reindeer. The Bay's read, chat and stroll stay. Spot kinds are terrace, garden and window box for now (a quay, shore and ice spot come with the frozen band).
import { beam, blob, col, mixc, type Builder } from '../geo';
import type { ActDef, FigureBuilder, ResidentsKit } from '../kits';
import { buildPerson, type Outfit } from '../people';
import { bayTheme } from '../bay';

const bay = bayTheme.residents;
const DAY: readonly (readonly [number, number])[] = [[9, 15.5]];
const WOOD = col(0x8a6040), LINE = col(0xe8eef4), STEEL = col(0xaeb8c0), LOG = col(0x9a6a40), LOGEND = col(0xe0c08a), TOWEL = col(0xf6f1e6), TOWEL2 = col(0xb8403a), FISH = col(0xa9bccb), BUCKET = col(0x35607a), HAY = col(0xd8c070);

/** A fishing rod held out over the hole: a thin cane with a line and a bobber. */
const rod = (b: Builder): void => {
  beam(b, [0.078, 0.07, 0.06], [0.092, 0.17, 0.19], 0.007, 0.007, 0.002, () => WOOD, { up: [1, 0, 0] });
  beam(b, [0.092, 0.17, 0.19], [0.094, 0.02, 0.205], 0.0022, 0.0022, 0.001, () => LINE, { up: [1, 0, 0] });
  blob(b, [0.094, 0.02, 0.205], [0.007, 0.007, 0.007], () => TOWEL2, { rows: 2, cols: 5 });
};
/** A snow shovel: a shaft and a broad blade at the foot. */
const shovel = (b: Builder): void => {
  beam(b, [0.078, 0.2, 0.05], [0.09, 0.04, 0.09], 0.007, 0.007, 0.002, () => WOOD, { up: [1, 0, 0] });
  blob(b, [0.092, 0.024, 0.1], [0.03, 0.006, 0.034], () => STEEL, { rows: 2, cols: 7 });
  beam(b, [0.066, 0.2, 0.05], [0.09, 0.2, 0.05], 0.008, 0.008, 0.003, () => WOOD, { up: [0, 1, 0] });
};
/** A short log in the crook of the arm. */
const log = (b: Builder): void => {
  blob(b, [0.078, 0.085, 0.07], [0.016, 0.016, 0.044], () => LOG, { rows: 3, cols: 7 });
  blob(b, [0.078, 0.085, 0.112], [0.012, 0.012, 0.004], () => LOGEND, { rows: 2, cols: 6 });
  blob(b, [0.072, 0.108, 0.06], [0.012, 0.012, 0.03], () => mixc(LOG, LOGEND, 0.2), { rows: 2, cols: 6 });
};
/** A towel over the arm. */
const towel = (b: Builder): void => {
  blob(b, [0.078, 0.09, 0.05], [0.02, 0.034, 0.012], (i) => (i % 2 ? TOWEL : mixc(TOWEL, TOWEL2, 0.2)), { rows: 3, cols: 6 });
};
/** A fish held up by the tail. */
const fish = (b: Builder): void => {
  blob(b, [0.078, 0.08, 0.07], [0.012, 0.03, 0.01], () => FISH, { rows: 3, cols: 6 });
  blob(b, [0.078, 0.112, 0.07], [0.014, 0.01, 0.003], () => mixc(FISH, TOWEL2, 0.3), { rows: 2, cols: 5 });
};
/** A feed bucket for the reindeer: a bucket with lichen on top. */
const bucket = (b: Builder): void => {
  blob(b, [0.078, 0.07, 0.05], [0.022, 0.02, 0.022], () => BUCKET, { rows: 3, cols: 7 });
  blob(b, [0.078, 0.086, 0.05], [0.018, 0.007, 0.018], () => HAY, { rows: 2, cols: 6 });
};

const acts: readonly ActDef[] = [
  { id: 'icefish', hours: DAY, mood: () => 'cup', doing: 'Ice-fishing for supper', squash: 0.82, at: { terrace: (r) => r % 4 === 0, garden: (r) => r % 6 === 0 }, prop: rod },
  { id: 'shovel', hours: [[8.5, 12], [13.5, 15.5]], mood: () => 'drop', doing: 'Shovelling snow', squash: 1, at: { terrace: (r) => r % 4 === 1 }, prop: shovel },
  { id: 'sauna', hours: [[15.5, 20]], mood: () => 'zzz', doing: 'Off to the sauna, then a roll in the snow', squash: 1, at: { terrace: (r) => r % 4 === 2, garden: (r) => r % 3 === 0 }, prop: towel },
  { id: 'read', hours: [[9, 15.5]], mood: () => 'book', doing: 'Reading outside in the cold', squash: 1, at: { terrace: () => true }, prop: bay.acts.find((a) => a.id === 'read')!.prop },
  { id: 'dry', hours: DAY, mood: () => 'bread', doing: 'Hanging fish to dry', squash: 1, at: { garden: (r) => r % 3 === 1, box: () => true }, prop: fish },
  { id: 'wood', hours: [[9.5, 15.5]], mood: () => 'heart', doing: 'Stacking firewood', squash: 0.9, at: { garden: (r) => r % 3 === 2 }, prop: log },
  { id: 'reindeer', hours: DAY, mood: () => 'heart', doing: 'Tending the reindeer', squash: 0.9, at: { garden: () => true }, first: [[9.5, 11.5], [13, 15.5]], prop: bucket },
  ...bay.acts.filter((a) => a.id === 'stroll' || a.id === 'chat'),
];

const FUR = col(0xf0e8da), FURD = col(0x8a7058), LEATHER = col(0x4a3426), BRONZE = col(0xd9a441), LINEN = col(0xe8dfc8), CAPS = [col(0xb8403a), col(0x2d4272), col(0xd9ccb0), col(0x5f7448)];
const CLOAKS = [col(0x8f2f2a), col(0x2d4272), col(0x6b5138), col(0x3f5a44)];
/**
 * A Norse villager: a knee-length wool tunic with tablet-woven hem, a thick fur collar, a belt and wrapped boots with fur tops; a cloak pinned with a brooch on many; men with a fur-brimmed cap,
 * women in an apron dress with two oval brooches and a headband.
 */
const norse: Outfit = {
  girth: 1.06,
  pants: (c) => [col(0x3f342c), col(0xb8ab90), col(0x4a4a52)][c.seed % 3]!, shoes: () => LEATHER,
  hem: (c) => (c.woman ? 0.018 : 0.058),
  flare: 1.3,
  hair: (c) => (!c.woman && !c.child && c.seed % 2 === 0 ? 'under' : c.woman && c.seed % 8 === 6 ? 'none' : 'show'),
  legBands: () => [[1.05, 1.2, FUR], [1.2, 2, LEATHER]],
  armBands: () => [[1.7, 1.86, BRONZE], [1.86, 2, FURD]],
  trims: (c) => [[c.hem, c.hem + 0.012, CAPS[(c.seed + 1) % 4]!, 0.0024], [c.hem + 0.012, c.hem + 0.016, BRONZE, 0.0018], [0.098, 0.11, LEATHER, 0.003]],
  dress: (c) => {
    const hr = c.hr, hy = c.headY, knit = CAPS[c.seed % CAPS.length]!;
    if (c.woman) {
      c.apron(0.034, 0.138, LINEN);
      if (c.lod < 2) for (const sg of [-1, 1]) c.ell([sg * 0.019, 0.137, c.girthAt(0.137)[1] + 0.004], [0.0085, 0.0085, 0.004], BRONZE, 0.6);
    } else if (c.lod === 0) c.ell([0, 0.104, c.girthAt(0.104)[1] + 0.004], [0.011, 0.01, 0.004], BRONZE, 0.6);
    if (c.seed % 3 !== 2) {
      c.cape(c.woman ? 0.05 : 0.064, CLOAKS[c.seed % CLOAKS.length]!, 1.55);
      if (c.lod < 2) c.ell([0.03, 0.155, 0.024], [0.0095, 0.0095, 0.006], BRONZE, 0.6);
    }
    c.roll(0.158, 0.012, 0.006, c.seed % 2 ? FUR : FURD, 0.034 * c.girth, 0.03 * c.girth); // the fur collar
    if (!c.woman && !c.child && c.seed % 2 === 0) { // a cap with a fur brim
      c.shell(1.17, { front: 0.55, side: 0.2, back: -0.2, lift: 0.14 }, knit);
      c.loft([[hy + hr * 0.36, hr * 1.14, hr * 1.1, FURD], [hy + hr * 0.52, hr * 1.34, hr * 1.3, FUR], [hy + hr * 0.74, hr * 1.14, hr * 1.1, FUR]]);
    } else if (c.woman) {
      if (c.seed % 8 === 6) c.shell(1.16, { front: 0.55, side: -0.85, back: -1.0, flare: -0.2 }, knit); // a head shawl
      else c.loft([[hy + hr * 0.5, hr * 1.05, hr * 1.03, knit], [hy + hr * 0.62, hr * 1.14, hr * 1.12, knit], [hy + hr * 0.76, hr * 0.98, hr * 0.96, knit]]);
    }
  },
};
const figure: FigureBuilder = (b, kind, x, z, yaw, lod, seed = 1, coatCol, sit) => buildPerson(b, kind, x, z, yaw, lod, seed, coatCol ?? col(0xa5442f), { ...norse, lower: kind === 'dress' ? 'robe' : 'trousers' }, sit);
export const residents: ResidentsKit = { ...bay, acts, figure, street: 34 };
