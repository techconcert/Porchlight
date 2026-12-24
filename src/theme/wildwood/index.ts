// Wildwood (R13, #169 #170 first pass of #172): a temperate forest where animals build the town, on top of the Bay (everything not overridden here is the Bay's).
// Phase 1: palette and light (dawn mist, dappled day, moonlight and fireflies, no window pools), strong seasons, sound, tools and words, the animal figure kit and residents on their own rhythms, deer herds on the trails,
// feeding spots, earth-mound dens with nothing human, game trails. Real homes (#171: sett, drey, lodge) and terrain features (#173) are next.
import type { Theme } from '../types';
import type { OpenSeaKit, SkyKit, SurroundKit } from '../kits';
import { bayTheme } from '../bay';
import { palette } from './palette';
import { sound } from './sound';
import { tools } from './tools';
import { text, keeps } from './text';
import { ambience } from './ambience';
import { tradeKit } from './trades';
import { mobility } from './mobility';
import { residents } from './residents';
import { props } from './props';
import { wildwoodStories } from './stories';
import { building, ground, stilt } from './kit';

const sky: SkyKit = { kind: 'dome', keys: palette.skyKeys };
const surround: SurroundKit = { ...bayTheme.surround, water: palette.sea, shore: { sand: palette.sand, wet: palette.wet, bed: palette.bed } };
/** Sea and beach stay; no human craft: no cottages, lighthouse, boats or ferry. */
const openSea: OpenSeaKit = { islets: true, cottages: false, lighthouse: false, boats: false, seaLife: true, wildlife: true, ferry: false };

/** Dens are low: mostly one level, a few two. */
function floorsAt(n: number): number { return n < 0.12 ? 2 : 1; }

export const wildwoodTheme: Theme = {
  ...bayTheme,
  id: 'wildwood',
  surfaces: { roof: ['turf', 'turf', 'turf', 'thatch'], wall: 'earth', stone: 'rubble', plank: 'earth', walk: 'earth', road: 'earth', ground: 'grass' },
  sites: undefined, // (the Bay's pots, nets, smokehouse and allotments are human work: no sites until the animals' own jobs)
  palette, sky, surround, openSea, sound, tools, text, keeps, ambience, mobility, residents, props,
  trades: tradeKit,
  stories: wildwoodStories,
  kit: { ...bayTheme.kit, building, ground, stilt },
  build: { ...bayTheme.build, roofRise: bayTheme.build.roofRise * 0.6, spires: false, chimney: { gable: 0, hip: 0 }, floorsAt, plots: { max: 2, rare: 0.3 }, lane: { unpaved: true }, terraces: false, tiers: true },
  piers: { plain: true, dam: true },
};
