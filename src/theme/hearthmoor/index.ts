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
import { building, ground } from './kit';
import { props, events } from './props';
import { tree } from './trees';
import { seaParts, seaSkyKeys } from './sea';

const sky: SkyKit = { kind: 'dome', keys: seaSkyKeys }; // (the sky keys with a grey-green sea tint)

export const hearthmoorTheme: Theme = {
  ...bayTheme,
  id: 'hearthmoor',
  palette, sky, sound, mobility, residents, text, tools, keeps, ambience,
  trades: tradeKit,
  kit: { ...bayTheme.kit, building, ground },
  events,
  build: {
    ...bayTheme.build,
    // Thatch families roof in thatch (style 3), stone slate in slate (1). Every vertex of 2 or more storeys is stone (tower house, hall); a lone one of 4 or more has the cone roof, a cluster of 4 or more cells of 3 storeys is a keep.
    roofStyle: (roof) => (roof <= 4 ? 3 : 1),
    tall: { towerFloors: 2, coneFloors: 4, keepFloors: 3, keepCells: 4, roof: 5 },
    terraces: false,
    spires: false,
    roofRise: bayTheme.build.roofRise * 1.22,
    chimney: { gable: 0.85, hip: 0.5 },
    lane: { unpaved: true },
  },
  props: { ...props, coats: coatsRGB, tree },
  ...seaParts(bayTheme),
};
