// Kelp Hollow buildings and ground (R13 #139 first pass): the `hull` look of the cottage kit: pressure hulls of painted steel plate with weld seams and rivet rows, small round viewports in thick brass rings, a wet-porch hatch
// (the airlock surround of the door), rounded hull caps for roofs, a ballast pad at the foot and reef growth on the pad and the cap. No chimneys, timber, shingles, awnings or glass domes. The ground kit draws sand with
// nothing for a vent line (no water surface; render/vents.ts).
import type { Template } from '../../../modules/kit';
import type { BuildingOpts, BuildLook, PierOpts } from '../../../modules/layout';
import type { States } from '../../../modules/select';
import { buildingTemplate, groundTemplate } from '../../bay/kit/build';
import { withExtras } from '../../bay/kit/extras';

/** Template of a hull cell: every roof-level corner becomes a rounded hull cap (a terrace flag the hull roof replaces). */
export function building(c: States, variant: number, o: BuildingOpts = {}): Template {
  const look: BuildLook = { frame: 0 };
  const roofs = [0, 1, 2, 3].reduce((m, k) => m | (c[k] === 1 ? 1 << k : 0), 0);
  return withExtras({ hull: true, mast: o.tall?.tower ?? 0 }, () => buildingTemplate(c, variant, { ...o, look, porch: false, dormerP: 0, terr: (o.terr ?? 0) | roofs }));
}

/** Ground cell: a sand street with no kerb paint; a river cell draws nothing: the vent line lies on the plain sand. */
export const ground = (states: States, lines = 0, apron = 0, pier?: PierOpts, head = 0, fall = 0): Template => groundTemplate(states, lines, apron, pier, head, fall, { unpaved: true, vent: true });
