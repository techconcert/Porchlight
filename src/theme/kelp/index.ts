// Kelp Hollow (R13, issues #138 #139 #142 #143, first pass; the multi-level walk network and Tube tool #140 #141 follow): a shallow reef habitat village on top of the Bay (everything not overridden here is the Bay's).
// Phase 1: the water-surface sky (a rippling surface overhead, the sun as a soft patch, blue-green fog, caustics on the sand), the sea-floor surround (sand flats falling into a dark trench, plankton, jellyfish, fish, rays, a turtle,
// vent bubbles), palette and light, plankton blooms and storm surges, sound, tools and words, trades data, the pressure-hull `hull` look, subs and scooters, divers and their acts, kelp and coral for trees, vents for rivers.
// Nothing of the Bay's town shows: no chimneys, timber, shingles, awnings, street lamps, kerbs, asphalt, grass, flowers, fences, birds, ducks, boats, surf or music.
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
import { atHome, residents } from './residents';
import { props, events } from './props';
import { building, ground } from './kit';
import { sites } from './sites';
import { kelpStories } from './stories';

const sky: SkyKit = { kind: 'waterSurface', keys: palette.skyKeys };
/** Sand flats round the village falling into a dark trench; no waterline, no sea. */
const surround: SurroundKit = { ...bayTheme.surround, kind: 'seaFloor', water: palette.sea, shore: { sand: palette.sand, wet: palette.wet, bed: palette.bed } };
const openSea: OpenSeaKit = { islets: false, cottages: false, lighthouse: false, boats: false, seaLife: false, wildlife: false, ferry: false };

/** Storeys: one or two decks, a few stacked three (a ladder inside). */
function floorsAt(n: number): number { return n < 0.1 ? 3 : n < 0.55 ? 2 : 1; }

export const kelpTheme: Theme = {
  ...bayTheme,
  id: 'kelp',
  surfaces: { roof: ['metal', 'metal', 'metal', 'metal'], wall: 'metal', stone: 'rubble', plank: 'planks', walk: 'paving', road: 'earth', ground: 'sand' },
  palette, sky, surround, openSea, sound, tools, text, keeps, ambience, mobility, residents, events,
  sites,
  trades: tradeKit,
  kit: { ...bayTheme.kit, building, ground },
  // rounded hull caps (no gables, spires or chimneys), sand streets with no paint
  build: { ...bayTheme.build, spires: false, chimney: { gable: 0, hip: 0 }, floorsAt, plots: { max: 2, rare: 0.3 }, lane: { unpaved: true }, tall: { towerFloors: 3, keepFloors: 99, keepCells: 99, roof: 2 }, tubes: { maxLevel: 3, acrylic: 0xa8eef0, steel: 0xe8e4d4, plate: 0xc98a4e, bold: true, levelLabel: 'Deck' }, domes: { glass: 0xbfeaf6, steel: 0xd4e6e8, lamp: 0xffc468, resident: atHome } },
  piers: { plain: true, pad: true, moon: true },
  stories: kelpStories,
  props,
};
