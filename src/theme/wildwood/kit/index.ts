// Wildwood dens (R13): earth and grass mounds with the home's parts at ground level (mound.ts), not houses. The ground is a trodden earth game trail (no kerbs, paint or crossings) and the stream bed.
import type { Template } from '../../../modules/kit';
import type { BuildingOpts, PierOpts } from '../../../modules/layout';
import type { States } from '../../../modules/select';
import { groundTemplate } from '../../bay/kit/build';
import { mound } from './mound';

export function building(c: States, _variant: number, o: BuildingOpts = {}): Template { return mound(c, o); }
export const ground = (states: States, lines = 0, apron = 0, pier?: PierOpts, head = 0, fall = 0): Template => groundTemplate(states, lines, apron, pier, head, fall, { unpaved: true, earth: true, trail: true });
