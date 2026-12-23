// Cloudrest (R12, issues #164 #167 #168 first pass): sky islands in the airship age (about 1890-1930), on top of the Bay (everything not overridden here is the Bay's).
// Phase 1: palette and light, the cloud-sea surround with a rocky underside, sound, tools and words, trades data, airships and cargo gondolas, residents' acts, work sites, stone-flag walks, gas lamps, pines.
// Phase 2 (buildings #165 and terrain #166): chalet forms, cliff stilts, the balloon mooring, windmill, waterfalls off the edge, rope bridges.
import type { Theme } from '../types';
import type { OpenSeaKit, SkyKit, SurroundKit } from '../kits';
import { bayTheme } from '../bay';
import { rules } from '../bay/rules';
import { palette } from './palette';
import { sound } from './sound';
import { tools } from './tools';
import { text, keeps } from './text';
import { ambience } from './ambience';
import { tradeKit } from './trades';
import { mobility, skyShip } from './mobility';
import { residents } from './residents';
import { props } from './props';
import { sites } from './sites';
import { building, ground } from './kit';
import { mooring, windmill, fogNet } from './landmarks';
import { cloudStories } from './stories';

const sky: SkyKit = { kind: 'dome', keys: palette.skyKeys };
const surround: SurroundKit = { ...bayTheme.surround, kind: 'cloudSea', skyShip, landmarks: { mooring, mill: windmill, net: fogNet }, water: palette.sea, shore: { sand: palette.sand, wet: palette.wet, bed: palette.bed } };
const openSea: OpenSeaKit = { islets: false, cottages: false, lighthouse: false, boats: false, seaLife: false, wildlife: false, ferry: false };

/** Storeys: mostly one or two (chalets), a few three. */
function floorsAt(n: number, r: number): number { return n < 0.06 ? 3 : n < 0.34 - 0.1 * r ? 2 : 1; }

export const cloudTheme: Theme = {
  ...bayTheme,
  id: 'cloudrest',
  islands: true,
  surfaces: { roof: ['scallop', 'scallop', 'scallop', 'scallop'], wall: 'plaster', stone: 'ashlar', plank: 'planks', walk: 'planks', road: 'earth', ground: 'grass' },
  palette, sky, surround, openSea, sound, tools, text, keeps, ambience, mobility, residents, props, sites,
  stories: cloudStories,
  trades: tradeKit,
  kit: { ...bayTheme.kit, building, ground },
  // billowed scallop roofs with thick pale eaves on lean-to tiers instead of flat terraces; stone-flag walks
  build: { ...rules, roofRise: rules.roofRise * 1.25, terraces: false, tiers: true, spires: false, floorsAt, roofStyle: () => 0, shellRoof: { airy: true, eave: 1.45, capR: 0.085, capTone: 1.16, lift: 0.04 }, lane: { unpaved: true }, plots: { max: 3, rare: 0.4 } },
  piers: { plain: true, brackets: true },
};
