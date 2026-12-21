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

const FUR = col(0xe6dccb), LEATHER = col(0x4a3426), IRON = col(0x8a8f94), CAPS = [col(0xb8403a), col(0x2d4272), col(0xd9ccb0), col(0x5f7448)];
/** A Norse villager: a knee-length wool tunic with a fur collar and a belt with a buckle, wrapped leggings and leather boots; men bearded with a knit cap or bare headed, women in an apron dress with oval brooches, a headband and long hair. */
const norse: Outfit = {
  pants: (s) => [col(0x5a4a3e), col(0x6b6a60), col(0x4a4036)][s % 3]!, shoes: () => LEATHER,
  hairMode: (c) => (!c.woman && !c.child && c.seed % 2 === 0 ? 'cap' : 'show'),
  dress: (c) => {
    const hr = c.hr, hy = c.headY, knit = CAPS[c.seed % CAPS.length]!;
    c.lathe([[0.142, 0.052, 0.045], [0.153, 0.056, 0.05], [0.168, 0.036, 0.035], [0.174, 0.022, 0.022]], FUR); // a thick fur collar
    if (c.lod < 2) {
      if (!c.woman) c.skirt(0.06, 1.24, c.coat(0.82));
      c.band(0.102, 0.0065, LEATHER);
      if (c.lod === 0) {
        if (c.woman) for (const sg of [-1, 1]) c.ell([sg * 0.022, 0.134, c.girthAt(0.134)[1] + 0.001], [0.008, 0.008, 0.004], IRON, 0.6); // brooches
        else c.ell([0, 0.102, c.girthAt(0.102)[1] + 0.004], [0.01, 0.009, 0.004], IRON, 0.6); // buckle
      }
    }
    if (!c.woman && !c.child && c.seed % 2 === 0) { // a knit cap with a fur brim and a bobble
      c.shell(1.19, { front: 0.54, side: 0.2, back: -0.2 }, knit);
      c.ell([0, hy + hr * 0.56, -hr * 0.02], [hr * 1.2, hr * 0.18, hr * 1.18], FUR);
      c.ell([0, hy + hr * 1.3, -hr * 0.05], [hr * 0.3, hr * 0.28, hr * 0.3], FUR, 0.7);
    }
    if (c.woman) c.ell([0, hy + hr * 0.66, 0], [hr * 1.14, hr * 0.13, hr * 1.12], knit); // a headband
  },
};
const figure: FigureBuilder = (b, kind, x, z, yaw, lod, seed = 1, coatCol) => buildPerson(b, kind, x, z, yaw, lod, seed, coatCol ?? col(0xa5442f), { ...norse, lower: kind === 'dress' ? 'robe' : 'trousers', hem: 0.025 });
export const residents: ResidentsKit = { ...bay, acts, figure, ownHats: true };
