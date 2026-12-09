// Hearthmoor (R9-HM-01 .. 05, issues #149 #152 #153): a medieval market town on top of the Bay. Phase 1: palette and light, sound, tools and words, trades data, carts and riders, residents' acts.
// Buildings (jetties, thatch, towers, castle; phase 2, kit/) wrap the Bay's cottage kit; terrain features (mill, quays with cranes) are phase 3.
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
import { building } from './kit';
import { tree } from './trees';

const sky: SkyKit = { kind: 'dome', keys: palette.skyKeys };

export const hearthmoorTheme: Theme = {
  ...bayTheme,
  id: 'hearthmoor',
  palette, sky, sound, mobility, residents, text, tools, keeps, ambience,
  trades: tradeKit,
  kit: { ...bayTheme.kit, building },
  build: {
    ...bayTheme.build,
    // Thatch families roof in thatch (style 3), the shingle families in wood shake (2), stone slate in slate (1); a tower of 4 or more storeys is stone with a slate cone, a cluster of 4 or more cells of 3 storeys a keep.
    roofStyle: (roof) => (roof <= 2 ? 3 : roof <= 4 ? 2 : 1),
    tall: { towerFloors: 4, keepFloors: 3, keepCells: 4, roof: 5 },
  },
  props: { ...bayTheme.props, coats: coatsRGB, tree },
};
