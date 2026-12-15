// Red Dust buildings and ground (R12 phase 1; the real habitats are #134, next round): the Oasis cottage-kit variant for now (flat roofs with a low rounded parapet, small dark openings with plank shutters, no chimneys, no glass,
// no porch), in printed regolith, white and aluminium colours from the palette; so nothing of the Bay's gabled cottage shows. The ground kit draws an unpaved sintered track and the pipeline in place of rivers.
import type { Template } from '../../../modules/kit';
import type { BuildingOpts, BuildLook, PierOpts } from '../../../modules/layout';
import type { States } from '../../../modules/select';
import { buildingTemplate, groundTemplate } from '../../bay/kit/build';
import { withExtras } from '../../bay/kit/extras';

/** Template of a habitat cell: every roof-level corner becomes a flat shielded roof (a terrace deck with a rounded parapet). */
export function building(c: States, variant: number, o: BuildingOpts = {}): Template {
  const look: BuildLook = { rustic: true, frame: 0 };
  const roofs = [0, 1, 2, 3].reduce((m, k) => m | (c[k] === 1 ? 1 << k : 0), 0);
  return withExtras({ rustic: true, mud: true }, () => buildingTemplate(c, variant, { ...o, look, porch: false, dormerP: 0, terr: (o.terr ?? 0) | roofs }));
}

/** Ground cell: a sintered track with soft berm edges and no paint; a river cell is the pipeline's dry trench. */
export const ground = (states: States, lines = 0, apron = 0, pier?: PierOpts, head = 0, fall = 0): Template => groundTemplate(states, lines, apron, pier, head, fall, { unpaved: true, pipeline: true });
