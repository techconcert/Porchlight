// Palm Oasis (R11, issues #154 #158, first pass of #157): a North African Saharan oasis town on top of the Bay (everything not overridden here is the Bay's). Phase 1: the plain dune surround, palette and light, sound, tools and words, trades data,
// camels and donkeys, robed residents with their acts, packed-earth lanes, oil lamps, palm-frond fences, flat mud roofs with low parapets. Buildings with real ksar forms (#155) and the foggara, seguia and gardens (#156) are phase 2 and 3.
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
import { props, events } from './props';
import { sites } from './sites';
import { building, ground } from './kit';
import { shells } from './shells';
import { stories } from './stories';

const sky: SkyKit = { kind: 'dome', keys: palette.skyKeys };
/** Rolling dunes into the heat haze, running out of the land's own ground (`dunes`, render/surround.ts). No water of any kind beyond the island. */
const surround: SurroundKit = { ...bayTheme.surround, kind: 'plain', plain: 0xe3c58a, dunes: { crest: 0xf2dcae, trough: 0xdcba80, haze: 0xf1dfb8 }, water: palette.sea, shore: { sand: palette.sand, wet: palette.wet, bed: palette.bed } };
const openSea: OpenSeaKit = { islets: false, cottages: false, lighthouse: false, boats: false, seaLife: false, wildlife: false, ferry: false };

/** Storeys: a ksar is 2 to 4 storeys, stepped and joined into one block (a few single-storey outbuildings). */
function floorsAt(n: number): number { return n < 0.08 ? 1 : n < 0.38 ? 2 : n < 0.8 ? 3 : 4; }

export const oasisTheme: Theme = {
  ...bayTheme,
  id: 'oasis',
  surfaces: { roof: ['mudbrick', 'mudbrick', 'mudbrick', 'mudbrick'], wall: 'mudbrick', stone: 'mudbrick', plank: 'planks', walk: 'earth', road: 'earth', ground: 'sand' },
  palette, sky, surround, openSea, sound, tools, text, keeps, ambience, mobility, residents, events,
  trades: tradeKit,
  kit: { ...bayTheme.kit, building, ground },
  // flat mud roofs (the kit makes every roof a terrace), no chimneys, no spires, packed-earth lanes with camel rails in place of painted bays
  build: { ...bayTheme.build, spires: false, chimney: { gable: 0, hip: 0 }, floorsAt, lane: { unpaved: true }, shells },
  props,
  sites,
  stories,
};
