// Lantern Valley (R11, issues #144 #148 and the first pass of #147): a rural China and Japan blend, about 1600-1850, on top of the Bay (everything not overridden here is the Bay's).
// Phase 1: palette and light, sky, sound, tools and words, trades data, palanquins and porters, residents' acts, the open sea, unpaved stone-flag lanes, no terraces, chimneys, glass or street lamps.
// Phase 2 (buildings #145 and terrain #146): upturned eaves, horse-head walls, paper lattice, noren, gassho farmhouses, canals, stone arch bridges, rice terraces.
import type { SkyKit, SurroundKit } from '../kits';
import type { Theme } from '../types';
import { bayTheme } from '../bay';
import { palette, coatsRGB } from './palette';
import { sound } from './sound';
import { mobility } from './mobility';
import { residents } from './residents';
import { text } from './text';
import { keeps } from './keeps';
import { tools } from './tools';
import { ambience } from './ambience';
import { tradeKit } from './trades';
import { building, ground } from './kit';
import { setRoundR } from '../bay/kit/round';
import { setBridgeHump } from '../../modules/layout';
import { props, events } from './props';
import { sites } from './sites';
import { lanternStories } from './stories';
import { seaParts, seaSkyKeys } from './sea';

/** Generated storeys: mostly one or two (about 28% two, a rare three), as courtyard houses and farmhouses; a few more in the middle of a district. */
function floorsAt(n: number, r: number): number { return n < 0.004 ? 5 : n < 0.022 ? 3 : n < 0.3 - 0.12 * r ? 2 : 1; }

const sea = seaParts(bayTheme);
const surround: SurroundKit = { ...sea.surround, shore: { sand: palette.sand, wet: palette.wet, bed: palette.bed } };
const sky: SkyKit = { kind: 'dome', keys: seaSkyKeys };

// stone arch bridges: the ramps onto a bridge swell into a hump (#146); the Bay leaves this at 0
setBridgeHump(0.16);
// squarer house corners: no drum-shaped towers (the Bay's 0.6 m corner arc reads as a round tower)
setRoundR(0.3);

export const lanternTheme: Theme = {
  ...bayTheme,
  ...sea,
  id: 'lantern',
  surfaces: { roof: ['pan', 'pan', 'pan', 'thatch'], wall: 'plaster', stone: 'ashlar', plank: 'planks', walk: 'paving', road: 'paving', ground: 'grass' },
  palette, sky, surround, sound, mobility, residents, text, tools, keeps, ambience,
  trades: tradeKit,
  kit: { ...bayTheme.kit, building, ground },
  events,
  build: {
    ...bayTheme.build,
    // tile families (black, grey, blue-grey) roof in tile (style 1), thatch and cedar in thatch (style 3)
    roofStyle: (roof) => (roof <= 2 || roof >= 6 ? 1 : 3),
    floorsAt,
    plots: { max: 2, rare: 0.3 },
    terraces: false,
    // every storey of a stack gets a curved pent roof, and a lone vertex of three or more storeys is a pagoda: tiered, with a curled hip roof and a finial (R13)
    tiers: true,
    tall: { towerFloors: 3, keepFloors: 99, keepCells: 99, roof: 6 }, // (a pagoda is roofed in green glaze)
    spires: false,
    taper: 0.13,
    // one-piece roofs (kit/roof2.ts): swept, with heavy ridges, curled ends and rafters
    shellRoof: { eastern: true, capR: 0.072, capTone: 0.72, ornaments: true, rafters: true, lift: 0.045 },
    // gassho farmhouses: a thatch roof stands much steeper; a pagoda roof is a low hip, not the tall spire the engine plans
    riseOf: (rise, shingle, tower) => rise * (shingle === 3 ? 1.5 : tower ? 0.62 : 1),
    chimney: { gable: 0, hip: 0 },
    lane: { unpaved: true },
  },
  props: { ...props, coats: coatsRGB },
  sites,
  stories: lanternStories,
};
