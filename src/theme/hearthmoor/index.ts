// Hearthmoor (R9-HM-01 .. 05, issues #149 #152 #153): a medieval market town on top of the Bay. Phase 1: palette and light, sound, tools and words, trades data, carts and riders, residents' acts.
// Buildings (jetties, thatch, towers, castle; phase 2, kit/) wrap the Bay's cottage kit; terrain features (mill, quays with cranes) are phase 3.
import type { SkyKit, SurroundKit } from '../kits';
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
import { tree, YARDS } from './trees';
import { stories } from './stories';
import { village } from './village';
import { sites } from './sites';
import { seaParts, seaSkyKeys } from './sea';

/** Generated storeys: thatched cottages (one storey), a lone two-storey tower house now and then, and a few regions (about one in nine of a 4-unit grid) of stacked stone: castle keeps and halls. */
function floorsAt(n: number, _r: number, x: number, y: number): number {
  const h = (Math.imul(Math.floor(x / 4) * 73856093 ^ Math.floor(y / 4) * 19349663, 2654435761) >>> 0) / 4294967296;
  if (h < 0.11) return n < 0.45 ? 3 : n < 0.85 ? 2 : 4;
  return n < 0.035 ? 2 : 1;
}

const sea = seaParts(bayTheme);
/** The sea agent's North Sea water (and its shallows tint) with this palette's shingle shore. */
const surround: SurroundKit = { ...sea.surround, shore: { sand: palette.sand, wet: palette.wet, bed: palette.bed } };
const sky: SkyKit = { kind: 'dome', keys: seaSkyKeys }; // (the sky keys with a grey-green sea tint)

export const hearthmoorTheme: Theme = {
  ...bayTheme,
  ...sea,
  id: 'hearthmoor',
  surfaces: { roof: ['thatch', 'slate', 'thatch', 'thatch'], wall: 'plaster', stone: 'rubble', plank: 'planks', walk: 'earth', road: 'earth', ground: 'grass' },
  palette, sky, surround, sound, mobility, residents, text, tools, keeps, ambience,
  trades: tradeKit,
  village,
  sites,
  stories,
  kit: { ...bayTheme.kit, building, ground },
  events,
  build: {
    ...bayTheme.build,
    // Thatch families roof in thatch (style 3), stone slate in slate (1). Every vertex of 2 or more storeys is stone (tower house, hall); a lone one of 4 or more has the cone roof, a cluster of 4 or more cells of 3 storeys is a keep.
    roofStyle: (roof) => (roof <= 4 ? 3 : 1),
    tall: { towerFloors: 2, coneFloors: 4, keepFloors: 3, keepCells: 4, roof: 5 },
    floorsAt: floorsAt,
    plots: { max: 2, rare: 0.3 },
    terraces: false,
    spires: false,
    roofRise: bayTheme.build.roofRise * 1.22,
    chimney: { gable: 0.85, hip: 0.5 },
    lane: { unpaved: true },
  },
  props: { ...props, coats: coatsRGB, tree, yard: YARDS },
};
