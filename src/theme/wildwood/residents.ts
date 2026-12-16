// Wildwood residents (R13 #172 first pass): each household is a species (fox, rabbit, badger, hedgehog, squirrel, beaver, deer), each on its own rhythm: badgers, foxes and beavers out from dusk, squirrels by day,
// hedgehogs at night, rabbits at dawn and dusk, deer all day. A resident's job is a feeding spot. Outdoor acts by species: a beaver drags a branch, a squirrel buries a nut, a badger drags in bedding, a deer
// grazes, a hedgehog forages. Stroll and chat stay from the Bay.
import { Builder, col, mulc, blob, beam } from '../geo';
import type { ActDef, ResidentsKit, SpeciesKit } from '../kits';
import { bayTheme } from '../bay';
import { figure, HIP, SPECIES } from './animals';

const stick = col(0x6a4a2c), leafG = col(0x5e8a3c), nut = col(0x8a5a2a), dirt = col(0x5a4630), hay = col(0xc8b070), grass = col(0x6a9a40), beetle = col(0x3a3028), berry = col(0xb8405a);
const P = {
  branch: (b: Builder): void => { beam(b, [-0.09, 0.05, 0.14], [0.09, 0.056, 0.17], 0.01, 0.01, 0.004, () => stick, { up: [0, 1, 0] }); blob(b, [0.08, 0.06, 0.17], [0.018, 0.008, 0.012], () => leafG, { rows: 2, cols: 6 }); },
  nut: (b: Builder): void => { blob(b, [0, 0.005, 0.1], [0.03, 0.01, 0.026], () => dirt, { rows: 2, cols: 7 }); blob(b, [0, 0.03, 0.082], [0.008, 0.008, 0.008], () => nut, { rows: 2, cols: 5 }); },
  bedding: (b: Builder): void => { blob(b, [0, 0.06, 0.17], [0.034, 0.022, 0.03], (i) => mulc(hay, 0.9 + 0.1 * i), { rows: 3, cols: 7 }); },
  graze: (b: Builder): void => { for (const dx of [-0.02, 0.02, 0]) blob(b, [dx, 0.012, 0.24 + Math.abs(dx)], [0.014, 0.018, 0.014], () => grass, { rows: 2, cols: 5 }); },
  forage: (b: Builder): void => { blob(b, [0.01, 0.008, 0.09], [0.008, 0.005, 0.012], () => beetle, { rows: 2, cols: 5 }); blob(b, [-0.016, 0.008, 0.08], [0.007, 0.006, 0.007], () => berry, { rows: 2, cols: 5 }); },
};
const act = (id: string, doing: string, hours: ActDef['hours'], species: number, prop: ActDef['prop'], mood: ActDef['mood'] = () => 'note'): ActDef =>
  ({ id, hours, doing, squash: 1, species, at: { garden: () => true, terrace: () => true, box: () => true }, prop, mood });
const sp = (name: (typeof SPECIES)[number]) => SPECIES.indexOf(name);
const acts: ActDef[] = [
  act('branch', 'Dragging a branch to the dam', [[5, 22]], sp('beaver'), P.branch),
  act('nut', 'Burying a nut for the winter', [[7, 18]], sp('squirrel'), P.nut, () => 'flower'),
  act('bedding', 'Dragging dry bedding home', [[5, 22]], sp('badger'), P.bedding, () => 'drop'),
  act('graze', 'Grazing', [[5, 21]], sp('deer'), P.graze),
  act('forage', 'Foraging for beetles', [[5, 22]], sp('hedgehog'), P.forage),
  ...bayTheme.residents.acts.filter((a) => a.id === 'stroll' || a.id === 'chat'),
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
];
export const species: SpeciesKit = { count: SPECIES.length, of: (home) => (Math.imul(home + 7, 2654435761) >>> 0) % SPECIES.length, day: DAY_SHAPES, hip: HIP };
export const residents: ResidentsKit = { figure, acts, words: { home: 'den', work: 'feeding spot' }, day: { leaveHome: [7, 9], leaveWork: [16.5, 18.5] }, species };
