// Wildwood residents (R13 #172 first pass): each household is a species (fox, rabbit, badger, hedgehog, squirrel, beaver, deer, otter, owl, mole, boar, bear), each on its own rhythm: badgers, foxes and beavers out from dusk, squirrels by day,
// hedgehogs at night, rabbits at dawn and dusk, deer all day. A resident's job is a feeding spot. Outdoor acts by species: a beaver drags a branch, a squirrel buries a nut, a badger drags in bedding, a deer
// grazes, a hedgehog forages. Stroll and chat stay from the Bay.
import { Builder, col, mulc, blob, beam } from '../geo';
import type { ActDef, AroundKit, ResidentsKit, SpeciesKit } from '../kits';
import { bayTheme } from '../bay';
import { figure, SPECIES } from './animals';

const stick = col(0x6a4a2c), leafG = col(0x5e8a3c), nut = col(0x8a5a2a), dirt = col(0x5a4630), hay = col(0xc8b070), grass = col(0x6a9a40), beetle = col(0x3a3028), water = col(0x6a9a90), silver = col(0xc8d4d4), pelletC = col(0x8a8478), mud = col(0x4a3828), berry = col(0xb8405a);
const P = {
  branch: (b: Builder): void => { beam(b, [-0.09, 0.05, 0.14], [0.09, 0.056, 0.17], 0.01, 0.01, 0.004, () => stick, { up: [0, 1, 0] }); blob(b, [0.08, 0.06, 0.17], [0.018, 0.008, 0.012], () => leafG, { rows: 2, cols: 6 }); },
  nut: (b: Builder): void => { blob(b, [0, 0.005, 0.1], [0.03, 0.01, 0.026], () => dirt, { rows: 2, cols: 7 }); blob(b, [0, 0.03, 0.082], [0.008, 0.008, 0.008], () => nut, { rows: 2, cols: 5 }); },
  bedding: (b: Builder): void => { blob(b, [0, 0.06, 0.17], [0.034, 0.022, 0.03], (i) => mulc(hay, 0.9 + 0.1 * i), { rows: 3, cols: 7 }); },
  graze: (b: Builder): void => { for (const dx of [-0.02, 0.02, 0]) blob(b, [dx, 0.012, 0.24 + Math.abs(dx)], [0.014, 0.018, 0.014], () => grass, { rows: 2, cols: 5 }); },
  fish: (b: Builder): void => { blob(b, [0, 0.004, 0.1], [0.03, 0.004, 0.022], () => water, { rows: 2, cols: 7 }); blob(b, [0, 0.014, 0.1], [0.02, 0.007, 0.006], () => silver, { rows: 2, cols: 6, rot: 0.4 }); },
  pellet: (b: Builder): void => { blob(b, [0.01, 0.006, 0.07], [0.008, 0.006, 0.012], () => pelletC, { rows: 2, cols: 5 }); blob(b, [-0.012, 0.005, 0.085], [0.006, 0.005, 0.009], () => pelletC, { rows: 2, cols: 5 }); },
  molehill: (b: Builder): void => { blob(b, [0, 0.0, 0.1], [0.032, 0.026, 0.03], (i) => mulc(dirt, 0.85 + 0.12 * i), { rows: 3, cols: 8 }); },
  wallow: (b: Builder): void => { blob(b, [0, 0.003, 0.15], [0.07, 0.004, 0.055], () => mud, { rows: 2, cols: 9 }); blob(b, [0.02, 0.008, 0.15], [0.02, 0.004, 0.016], () => mulc(mud, 1.3), { rows: 2, cols: 6 }); },
  scratch: (b: Builder): void => { beam(b, [0.04, 0.0, 0.1], [0.05, 0.13, 0.1], 0.014, 0.014, 0.006, () => stick, { up: [0, 0, 1] }); },
  forage: (b: Builder): void => { blob(b, [0.01, 0.008, 0.09], [0.008, 0.005, 0.012], () => beetle, { rows: 2, cols: 5 }); blob(b, [-0.016, 0.008, 0.08], [0.007, 0.006, 0.007], () => berry, { rows: 2, cols: 5 }); },
};
const act = (id: string, doing: string, hours: ActDef['hours'], species: number, prop: ActDef['prop'], mood: ActDef['mood'] = () => 'note'): ActDef =>
  ({ id, hours, doing, squash: 1, species, at: { garden: () => true, terrace: () => true, box: () => true }, prop, mood });
/** A sentence for an animal out in the open (town/around.ts picks it); never a spot act. */
const out = (id: string, doing: string, mood: ActDef['mood'] = () => 'note'): ActDef => ({ id, hours: [], doing, squash: 1, mood });
const sp = (name: (typeof SPECIES)[number]) => SPECIES.indexOf(name);
const acts: ActDef[] = [
  act('branch', 'Dragging a branch to the dam', [[5, 22]], sp('beaver'), P.branch),
  act('nut', 'Burying a nut for the winter', [[7, 18]], sp('squirrel'), P.nut, () => 'flower'),
  act('bedding', 'Dragging dry bedding home', [[5, 22]], sp('badger'), P.bedding, () => 'drop'),
  act('graze', 'Grazing', [[5, 21]], sp('deer'), P.graze),
  act('forage', 'Foraging for beetles', [[5, 22]], sp('hedgehog'), P.forage),
  act('fish', 'Catching a fish in the stream', [[5, 9], [17, 22]], sp('otter'), P.fish, () => 'drop'),
  act('pellet', 'Coughing up a pellet', [[7, 17]], sp('owl'), P.pellet),
  act('molehill', 'Pushing up a molehill', [[12, 23]], sp('mole'), P.molehill, () => 'flower'),
  act('wallow', 'Rolling in the mud', [[9, 17]], sp('boar'), P.wallow),
  act('scratch', 'Scratching its back on a trunk', [[16, 23], [5, 9]], sp('bear'), P.scratch),
  ...bayTheme.residents.acts.filter((a) => a.id === 'stroll' || a.id === 'chat'),
  out('glade', 'Out in a glade with the family', () => 'flower'),
  out('nibble', 'Nibbling in the grass', () => 'flower'),
  out('drink', 'Drinking at the water', () => 'drop'),
  out('nuts', 'Hunting for nuts under the trees'),
  out('gnaw', 'Gnawing branches at the dam'),
  out('prowl', 'Out in the night', () => null),
];

// Day shapes: [leave home for the feeding spot], [leave the feeding spot for home] (game hours; the Bay's are 7-9 and 16.5-18); night animals leave at dusk and are home by dawn (the schedule wraps).
const DAWN_DUSK = { leaveHome: [5, 7], leaveWork: [9, 11] } as const;
const DAY_SHAPES: SpeciesKit['day'] = [
  { leaveHome: [17, 19], leaveWork: [4.5, 6] },   // fox: dusk and night
  DAWN_DUSK,                                      // rabbit
  { leaveHome: [18, 20], leaveWork: [3.5, 5.5] }, // badger
  { leaveHome: [19, 21], leaveWork: [3, 5] },     // hedgehog
  { leaveHome: [6.5, 8], leaveWork: [16, 18] },   // squirrel: day
  { leaveHome: [17.5, 19.5], leaveWork: [4, 6] }, // beaver: dusk
  { leaveHome: [6, 8], leaveWork: [17, 19] },     // deer
  { leaveHome: [9, 11], leaveWork: [15, 17] },    // otter: the middle of the day
  { leaveHome: [19.5, 21.5], leaveWork: [4, 5.5] }, // owl: the night shift
  { leaveHome: [4, 6], leaveWork: [11, 13] },     // mole: the small hours
  { leaveHome: [16, 18], leaveWork: [6.5, 8.5] }, // boar: dusk to dawn
  { leaveHome: [8, 10], leaveWork: [13.5, 15.5] }, // bear: a long late morning
];
// Who lives in a household: a hash of the building, weighted (the water dwellers and the bear are the rarest). Den type of each species (the mound features in kit/mound.ts): the home type matches who lives there.
const WEIGHT = [2, 3, 2, 2, 3, 1, 2, 1, 2, 3, 2, 1]; // fox rabbit badger hedgehog squirrel beaver deer otter owl mole boar bear
const BAG = WEIGHT.flatMap((w, i) => Array<number>(w).fill(i));
export const DEN = [6, 1, 0, 10, 2, 3, 11, 7, 4, 8, 9, 5] as const; // fox: earth under roots, rabbit: warren, badger: sett, hedgehog: leaf nest, squirrel: drey, beaver: lodge, deer: bed in a thicket, otter: holt, owl: hollow tree, mole: molehills, boar: wallow and nest, bear: cave
// Who is out in the open, and when (#216): day animals from early morning to dusk, night animals from dusk to dawn.
const DAY: readonly [number, number] = [6, 20.5], NIGHT: readonly [number, number] = [19.5, 5.5];
type Habit = AroundKit['habits'][number];
const habit = (hours: readonly [number, number], likes: Habit['likes'], acts: Habit['acts']): Habit => ({ hours, likes, acts });
const grazer = habit(DAY, ['glade', 'water', 'tree'], { glade: 'nibble', water: 'drink', tree: 'nibble' });
const around: AroundKit = {
  share: 0.66,
  graze: ['nibble', 'drink', 'nuts', 'gnaw'],
  habits: [
    habit(NIGHT, ['glade', 'tree'], { glade: 'prowl', tree: 'prowl' }),           // fox
    grazer,                                                                       // rabbit
    habit(NIGHT, ['glade', 'tree'], { glade: 'prowl', tree: 'prowl' }),           // badger
    habit(NIGHT, ['glade', 'tree'], { glade: 'nibble', tree: 'nibble' }),         // hedgehog
    habit(DAY, ['tree', 'glade'], { tree: 'nuts', glade: 'nuts' }),               // squirrel
    habit([6, 22], ['dam', 'water'], { dam: 'gnaw', water: 'gnaw', glade: 'glade' }), // beaver
    grazer,                                                                       // deer
    habit(DAY, ['water', 'dam', 'glade'], { water: 'drink', dam: 'drink', glade: 'glade' }), // otter
    habit(NIGHT, ['tree', 'glade'], { tree: 'prowl', glade: 'prowl' }),           // owl
    habit(DAY, ['glade', 'tree'], { glade: 'nibble', tree: 'nibble' }),           // mole
    habit(NIGHT, ['water', 'glade'], { water: 'drink', glade: 'nibble' }),        // boar
    habit(DAY, ['water', 'glade', 'tree'], { water: 'drink', glade: 'glade', tree: 'glade' }), // bear
  ],
};
export const species: SpeciesKit = { around, count: SPECIES.length, of: (home) => BAG[(Math.imul(home + 7, 2654435761) >>> 0) % BAG.length]!, day: DAY_SHAPES, den: DEN };
export const residents: ResidentsKit = { figure, acts, words: { home: 'den', work: 'feeding spot' }, day: { leaveHome: [7, 9], leaveWork: [16.5, 18.5] }, species };
