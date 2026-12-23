// Palm Oasis buildings, phase 1 (#155 comes next): the Bay's cottage kit as a mudbrick house. Every roof is a flat trodden-earth terrace with a low rounded mud parapet in the wall colour (extras `mud`: no coping, no iron rail, no
// potted bushes or deck furniture), walls are plastered earth on a low footing with no glass (dark openings with plank shutters, as Hearthmoor's rustic look), no chimneys, no dormers, no porch.
// Phase 2 brings the real ksar forms: tapering crenellated corner towers, covered lanes, palm-trunk beams, carved screens, the agadir.
import { Kit as _K } from '../../../modules/kit';
import type { Template } from '../../../modules/kit';
import type { BuildingOpts, BuildLook, PierOpts } from '../../../modules/layout';
import type { States } from '../../../modules/select';
import { buildingTemplate, groundTemplate } from '../../bay/kit/build';
import { withExtras } from '../../bay/kit/extras';

void _K;
/** Template of an oasis building cell: render/shells.ts draws the house (../shells.ts); the cell keeps only its footings and stairs. */
export function building(c: States, variant: number, o: BuildingOpts = {}): Template {
  const look: BuildLook = { rustic: true, frame: 0 };
  const roofs = [0, 1, 2, 3].reduce((m, k) => m | (c[k] === 1 ? 1 << k : 0), 0);
  return withExtras({ rustic: true, mud: true, shell: true }, () => buildingTemplate(c, variant, { ...o, look, porch: false, dormerP: 0, terr: (o.terr ?? 0) | roofs }));
}

/** Ground cell of a packed-earth lane: soft verge edge, wheel ruts, no paint, no kerbs. */
export const ground = (states: States, lines = 0, apron = 0, pier?: PierOpts, head = 0, fall = 0): Template => groundTemplate(states, lines, apron, pier, head, fall, { unpaved: true, narrow: true });
