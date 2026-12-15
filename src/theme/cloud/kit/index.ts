// Cloudrest buildings, phase 1 (#165 comes next): the Bay's cottage kit as an Alpine chalet for now: timber framing, shuttered small-paned windows (glass is right for this era), steep roofs, lean-tos instead of flat terraces.
// The ground is a stone-flag walk (no asphalt, kerbs or paint). Phase 2 brings chalet forms, cliff stilts, the mooring mast and the weather tower.
import type { Template } from '../../../modules/kit';
import type { BuildingOpts, BuildLook, PierOpts } from '../../../modules/layout';
import type { States } from '../../../modules/select';
import { buildingTemplate, groundTemplate } from '../../bay/kit/build';

export function building(c: States, variant: number, o: BuildingOpts = {}): Template {
  const look: BuildLook = { frame: variant % 2 ? 2 : 3 };
  return buildingTemplate(c, variant, { ...o, look });
}
export const ground = (states: States, lines = 0, apron = 0, pier?: PierOpts, head = 0, fall = 0): Template => groundTemplate(states, lines, apron, pier, head, fall, { unpaved: true, flags: true });
