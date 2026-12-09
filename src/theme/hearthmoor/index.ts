// Hearthmoor (R9-HM-01 .. 05, issues #149 #152 #153): a medieval market town on top of the Bay. Phase 1: palette and light, sound, tools and words, trades data, carts and riders, residents' acts.
// Buildings (jetties, thatch, towers, castle) and terrain features (mill, quays with cranes, orchards) are phases 2 and 3; until then the Bay's kit and props stand in, recoloured by the palette.
import type { SkyKit } from '../kits';
import type { Theme } from '../types';
import { bayTheme } from '../bay';
import { palette, coatsRGB } from './palette';
import { sound } from './sound';
import { mobility } from './mobility';
import { residents } from './residents';
import { text } from './text';
import { tools } from './tools';
import { keeps } from './keeps';
import { ambience } from './ambience';
import { tradeKit } from './trades';

const sky: SkyKit = { kind: 'dome', keys: palette.skyKeys };

export const hearthmoorTheme: Theme = {
  ...bayTheme,
  id: 'hearthmoor',
  palette, sky, sound, mobility, residents, text, tools, keeps, ambience,
  trades: tradeKit,
  props: { ...bayTheme.props, coats: coatsRGB },
};
