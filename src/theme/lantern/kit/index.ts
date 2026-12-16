// Lantern Valley buildings, phase 1 (R9-LV-02, #145 comes next): the Bay's cottage kit through the unglazed `rustic` look (no glass, a louvre on the ridge instead of chimneys, dark-framed plaster walls, no porch,
// no dormers), no terraces. The Huizhou and Edo forms (upturned eaves, horse-head fire walls, paper lattice, noren, gassho) are phase 2; the ground is an unpaved lane here, tinted as stone flags by the palette.
import type { Template } from '../../../modules/kit';
import type { BuildingOpts, BuildLook, PierOpts } from '../../../modules/layout';
import type { States } from '../../../modules/select';
import { buildingTemplate, groundTemplate } from '../../bay/kit/build';
import { withExtras } from '../../bay/kit/extras';

/** Template of a Lantern Valley building cell. */
export function building(c: States, variant: number, o: BuildingOpts = {}): Template {
  const look: BuildLook = { frame: 0, rustic: true };
  // gassho farmhouse: a thatch roof stands much steeper (a tall thick A-frame); tile roofs keep the shared pitch
  const tw = o.tower ?? 0;
  const rise = o.shingle?.some((s) => s === 3) ? (o.rise ?? [1, 1, 1, 1]).map((r) => r * 1.7) : tw ? (o.rise ?? [1, 1, 1, 1]).map((r, k) => ((tw >> k) & 1 ? r * 0.62 : r)) : o.rise; // a pagoda roof is a hip, not the tall spire the engine plans
  return withExtras({ rustic: true, eastern: true }, () => buildingTemplate(c, variant, { ...o, rise, look, porch: false, dormerP: 0 }));
}

/** Ground cell of an unpaved stone-flag lane: soft verge edges, no paint, no kerbs (the Bay's ground template with `unpaved`). */
export const ground = (states: States, lines = 0, apron = 0, pier?: PierOpts, head = 0, fall = 0): Template => groundTemplate(states, lines, apron, pier, head, fall, { unpaved: true, flags: true });
