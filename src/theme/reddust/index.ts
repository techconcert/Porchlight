// Red Dust Outpost (R12, issues #133 #137, first pass of #136; habitats #134 and terrain features #135 follow): a research outpost on Mars on top of the Bay (everything not overridden here is the Bay's).
// Phase 1: the Mars sky (small sun, blue sunset glow, stars, Phobos and Deimos), a cratered regolith plain to the haze, palette and light, dust storms and CO2 frost seasons, sound, tools and words, trades data, rovers,
// suited crew and their acts, work sites (solar arrays, ice pit, print yard, weather mast, crater rim), pad lights, berm rails, pods and arrays for trees and the water pipeline for rivers. Nothing of the Bay's town shows:
// no asphalt, kerbs, paint, crossings, street lamps, chimneys, glass windows, grass, trees, water or wildlife.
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
import { reddustStories } from './stories';
import { setRoundR } from '../bay/kit/round';

setRoundR(0.9); // rounder module plans (capsules, not octagons)

const sky: SkyKit = { kind: 'space', keys: palette.skyKeys };
/** A cratered rusty plain: the land's own ground running into gentle swells with craters, fading into the dusty haze. No water of any kind. */
const surround: SurroundKit = { ...bayTheme.surround, kind: 'plain', plain: 0x9c6b4e, dunes: { crest: 0xa8765a, trough: 0x8e6046, haze: 0xc9a27e, craters: { count: 16 } }, water: palette.sea, shore: { sand: palette.sand, wet: palette.wet, bed: palette.bed } };
const openSea: OpenSeaKit = { islets: false, cottages: false, lighthouse: false, boats: false, seaLife: false, wildlife: false, ferry: false };

/** Storeys: low and bunkered: one deck, or a two-deck cylinder (capped at 2); Generate builds separate pods of 1 to 3 cells. */
function floorsAt(n: number): number { return n < 0.78 ? 1 : 2; }

export const reddustTheme: Theme = {
  ...bayTheme,
  id: 'reddust',
  surfaces: { roof: ['metal', 'metal', 'metal', 'metal'], wall: 'metal', stone: 'rubble', plank: 'metal', walk: 'metal', road: 'none', ground: 'sand' },
  palette, sky, surround, openSea, sound, tools, text, keeps, ambience, mobility, residents, events, sites,
  trades: tradeKit,
  kit: { ...bayTheme.kit, building, ground },
  // flat shielded roofs, no chimneys, no spires, sintered tracks with berm-edged rover bays in place of painted ones
  build: { ...bayTheme.build, spires: false, chimney: { gable: 0, hip: 0 }, floorsAt, plots: { max: 2, rare: 0.3 }, lane: { unpaved: true }, shells },
  piers: { plain: true, pad: true },
  props,
  stories: reddustStories,
};
