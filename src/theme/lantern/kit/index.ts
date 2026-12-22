// Lantern Valley buildings, phase 1 (R9-LV-02, #145 comes next): the Bay's cottage kit through the unglazed `rustic` look (no glass, a louvre on the ridge instead of chimneys, dark-framed plaster walls, no porch,
// no dormers), no terraces. The Huizhou and Edo forms (upturned eaves, horse-head fire walls, paper lattice, noren, gassho) are phase 2; the ground is an unpaved lane here, tinted as stone flags by the palette.
import { P, type Template } from '../../../modules/kit';
import type { BuildingOpts, BuildLook, PierOpts } from '../../../modules/layout';
import type { States } from '../../../modules/select';
import { buildingTemplate, groundTemplate } from '../../bay/kit/build';
import { withExtras } from '../../bay/kit/extras';

/** Template of a Lantern Valley building cell. */
export function building(c: States, variant: number, o: BuildingOpts = {}): Template {
  const look: BuildLook = { frame: 0, rustic: true };
  const t = withExtras({ rustic: true, eastern: true }, () => buildingTemplate(c, variant, { ...o, look, porch: false, dormerP: 0, finial: o.shrink && c[o.shrink[0]] === 1 ? o.shrink[0] : o.finial }));
  if (o.shrink) { const [px, py] = P[o.shrink[0]]!, k = o.shrink[1], q = t.pos; for (let i = 0; i < q.length; i += 3) { q[i] = px + (q[i]! - px) * k; q[i + 1] = py + (q[i + 1]! - py) * k; } } // a pagoda narrows storey by storey
  return t;
}

/** Ground cell of an unpaved stone-flag lane: soft verge edges, no paint, no kerbs (the Bay's ground template with `unpaved`). */
export const ground = (states: States, lines = 0, apron = 0, pier?: PierOpts, head = 0, fall = 0): Template => groundTemplate(states, lines, apron, pier, head, fall, { unpaved: true, flags: true });
