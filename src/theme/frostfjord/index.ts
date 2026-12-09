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
import { frostBuilding, PITCH } from './kit/building';

const sky: SkyKit = { kind: 'dome', keys: palette.skyKeys };
const surround: SurroundKit = { ...bayTheme.surround, water: palette.sea, shore: { sand: palette.sand, wet: palette.wet, bed: palette.bed } };

export const frostfjordTheme: Theme = {
  ...bayTheme,
  id: 'frostfjord',
  kit: { ...bayTheme.kit, building: frostBuilding },
  // steeper roofs, no spires, more and bigger chimneys, sod and plank districts (style 0 sod, 1 planks, 2 shakes)
  build: { ...rules, roofRise: rules.roofRise * PITCH, spires: false, chimney: { gable: 0.85, hip: 0.55 }, shingle: { weights: [42, 38, 20], cols: [1, 0.8, 0.75] } },
  palette, sky, surround, ambience, sound, tools, trades: tradeKit, text, keeps, mobility, residents, props,
};
