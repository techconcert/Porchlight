// Frostfjord buildings (R10 #160): the Bay's cottage kit with its options turned on, not a fork. Walls are lap boards (white corner boards and frames come from the timber slot), roofs are
// steeper, covered in sod, planks or shakes and carry a thick snow cap, chimneys are stout, there are no spires (`build.spires` false: a tall house is a steep gabled wharf house) and a gable end without a window may carry a hoist beam.
import type { States } from '../../../modules/select';
import type { BuildingOpts } from '../../../modules/layout';
import type { Template } from '../../../modules/kit';
import { buildingTemplate } from '../../bay/kit/build';
import { withExtras, type Extras } from '../../bay/kit/extras';

/** How much steeper than the Bay the roofs are (times the Bay's rise per vertex). */
export const PITCH = 1.55;
/** The engine's plan rises up to 1.55 on a steep gable: after the pitch factor no roof is taller than this many floors of the Bay's rise. */
const RISE_MAX = 1.35;

const extras: Extras = {
  clad: true,
  // shingle style of the district: 0 sod, 1 planks, 2 the Bay's rough shakes
  cover: (style) => (style === 0 ? 'sod' : style === 1 ? 'plank' : null),
  snow: true,
  hoist: true,
  stout: { render: true },
};

export function frostBuilding(c: States, variant: number, o: BuildingOpts = {}): Template {
  const rise = (o.rise ?? [1, 1, 1, 1]).map((r) => Math.min(r, RISE_MAX) * PITCH);
  const plain: BuildingOpts = { ...o, rise, tower: 0, finial: -1, bands: 0, towerWalls: 0, bell: 0, cupola: -1 };
  return withExtras(extras, () => buildingTemplate(c, variant, plain));
}
