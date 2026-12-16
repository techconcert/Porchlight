// Wildwood dens (R13 #169 first pass; real homes #171 next round): the Bay's cottage kit as an earth and rock mound: no windows, door frames, chimneys, porches, dormers or timber; turf-covered roofs with a snow cap; the door
// is a dark den mouth. The ground is a trodden earth game trail (no kerbs, paint or crossings) and the stream bed.
import type { Template } from '../../../modules/kit';
import type { BuildingOpts, BuildLook, PierOpts } from '../../../modules/layout';
import type { States } from '../../../modules/select';
import { buildingTemplate, groundTemplate } from '../../bay/kit/build';
import { withExtras } from '../../bay/kit/extras';

export function building(c: States, variant: number, o: BuildingOpts = {}): Template {
  const look: BuildLook = { frame: 0 };
  return withExtras({ wild: true, home: o.home, cover: () => 'sod', snow: true }, () => buildingTemplate(c, variant, { ...o, look, work: 0, stair: false, porch: false, dormerP: 0, tower: 0, towerWalls: 0, bell: 0, prof: 0, cupola: -1, finial: -1, chimney: -1 }));
}
export const ground = (states: States, lines = 0, apron = 0, pier?: PierOpts, head = 0, fall = 0): Template => groundTemplate(states, lines, apron, pier, head, fall, { unpaved: true, earth: true });
