// Frostfjord (R10): a winter fishing village on a fjord, on top of the Bay (everything not overridden here is the Bay's). Phase 1: palette, light, sky, weather and seasons, sound, tools, words, trades, sleds, residents.
// Buildings, the frozen sea band, boathouses, birches and the aurora come in later phases.
import type { Theme } from '../types';
import type { SkyKit, SurroundKit } from '../kits';
import { bayTheme } from '../bay';
import { palette } from './palette';
import { ambience } from './ambience';
import { sound } from './sound';
import { tools } from './tools';
import { tradeKit } from './trades';
import { keeps, text } from './text';
import { mobility } from './mobility';
import { residents } from './residents';
import { props } from './props';
import { rules } from '../bay/rules';
import { frostBuilding, frostGround, hallRise, PITCH } from './kit/building';
import { seaParts } from './sea';
import { sites } from './sites';
import { frostStories } from './stories';

const sky: SkyKit = { kind: 'dome', keys: palette.skyKeys, aurora: true };
const surround: SurroundKit = { ...bayTheme.surround, ice: true, water: palette.sea, shore: { sand: palette.sand, wet: palette.wet, bed: palette.bed } };

/** Storeys: about 93% one storey (longhouses); a few stave halls of 2 or 3 storeys stand alone as landmarks. */
function floorsAt(n: number): number { return n < 0.045 ? 2 : n < 0.065 ? 3 : 1; }

export const frostfjordTheme: Theme = {
  ...bayTheme,
  id: 'frostfjord',
  surfaces: { roof: ['turf', 'shake', 'shake', 'thatch'], wall: 'planks', stone: 'rubble', plank: 'planks', walk: 'snow', road: 'earth', ground: 'snow' },
  kit: { ...bayTheme.kit, building: frostBuilding, ground: frostGround },
  // steeper roofs, no spires, more and bigger chimneys, sod and plank districts (style 0 sod, 1 planks, 2 shakes)
  // no terraces (lean-to roofs), no spires, tiers roofed per floor; a smoke hole (the chimney slot) on most ridges; the roof style follows the roof colour (turf, shingles, thatch)
  build: { ...rules, roofRise: rules.roofRise * PITCH, spires: false, terraces: false, tiers: true, bowed: true, chimney: { gable: 0.8, hip: 0.6 }, shingle: { weights: [40, 40, 20], cols: [1, 0.8, 0.75] }, roofStyle: (roof) => (roof <= 1 ? 0 : roof <= 3 ? 1 : 3), lane: { unpaved: true }, steads: { minRow: 2, maxRow: 4 }, floorsAt, riseOf: hallRise },
  // no window boxes (there are no windows to hang them under): the one look draws nothing
  events: { ...bayTheme.events, boxes: 1, windowBox: () => undefined },
  palette, sky, surround, ambience, sound, tools, trades: tradeKit, text, keeps, mobility, residents, props, sites,
  stories: frostStories,
  ...seaParts(bayTheme),
};
