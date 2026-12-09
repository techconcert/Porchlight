// Frostfjord buildings (R10 #160, reworked as a Viking Age settlement): the Bay's cottage kit with the `viking` option on, not a fork. Walls are vertical staves bowed out like a hull on a stone footing with slanting
// buttress posts, tiny shuttered openings under the eaves, a carved door and a torch (no glass, trims, chimneys or terraces); roofs are huge and steep, covered in turf, wooden shingles or thatch under a thick snow cap,
// with a smoke hole on the ridge and crossed bargeboards ending in dragon heads at the gables. A floor with another above it is roofed in a shingled tier skirt (stave halls), so a stack reads as stacked roof tiers.
import type { States } from '../../../modules/select';
import type { BuildingOpts } from '../../../modules/layout';
import type { Template } from '../../../modules/kit';
import type { PierOpts } from '../../../modules/layout';
import { buildingTemplate, groundTemplate } from '../../bay/kit/build';
import { withExtras, type Extras } from '../../bay/kit/extras';

/** How much steeper than the Bay the roofs are (times the Bay's rise per vertex). */
export const PITCH = 1.85;
/** The engine's plan rises up to 1.55 on a steep gable: after the pitch factor no roof is taller than this many floors of the Bay's rise. */
const RISE_MAX = 1.35;

const extras: Extras = {
  viking: true,
  // roof style (BuildRules.roofStyle ties it to the roof colour): 0 turf, 1 wooden shingles, 3 thatch (no cover)
  cover: (style) => (style === 0 ? 'sod' : style === 1 ? 'plank' : null),
  snow: true,
};

export function frostBuilding(c: States, variant: number, o: BuildingOpts = {}): Template {
  const rise = (o.rise ?? [1, 1, 1, 1]).map((r) => Math.min(r, RISE_MAX) * PITCH);
  const plain: BuildingOpts = { ...o, rise, tower: 0, finial: -1, bands: 0, towerWalls: 0, bell: 0, cupola: -1, dormerP: 0, gw: 0, porch: false };
  return withExtras(extras, () => buildingTemplate(c, variant, plain));
}

/** Ground cell of a trodden snow lane: no kerb, paint or crossings, soft ruts, boardwalks with a log edge beside the houses. */
export const frostGround = (states: States, lines = 0, apron = 0, pier?: PierOpts, head = 0, fall = 0): Template => groundTemplate(states, lines, apron, pier, head, fall, { unpaved: true, boards: true });
