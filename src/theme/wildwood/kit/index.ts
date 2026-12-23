// Wildwood dens (R13): earth and grass mounds with the home's parts at ground level (mound.ts), not houses. The ground is a trodden earth game trail (no kerbs, paint or crossings) and the stream bed.
import { Kit, Tris, SLOT, P, type NV, type Template, type V3 } from '../../../modules/kit';
import { QUAD } from '../../../config';
import type { BuildingOpts, PierOpts, StiltOpts } from '../../../modules/layout';
import type { States } from '../../../modules/select';
import { groundTemplate } from '../../bay/kit/build';
import { mound } from './mound';

export function building(c: States, _variant: number, o: BuildingOpts = {}): Template { return mound(c, o); }
export const ground = (states: States, lines = 0, apron = 0, pier?: PierOpts, head = 0, fall = 0): Template => groundTemplate(states, lines, apron, pier, head, fall, { unpaved: true, earth: true, trail: true });

/**
 * What a den in the shallows stands on: a round earth bank up to the waterline (no timber; the engine's stilt frame would be construction). One quarter disc round each vertex that reaches the seabed, wide
 * enough to lie under the whole quadrant, grassy in the middle and bare earth down its flank.
 */
export function stilt(_open: number, _above: number, _up: States, _low: States, o: StiltOpts): Template {
  const T = new Tris(), K = new Kit(T), n = o.lod ? 3 : o.mid ? 5 : 8, R = 0.72 * QUAD;
  const rings: [number, number, number][] = [[0, -0.008, 1], [R, -0.012, 1.06], [R + 0.1, -0.09, 1.75], [R + 0.18, -0.35, 1.75]]; // (radius, height, one plus the share of earth)
  for (let k = 0; k < 4; k++) {
    if (!(((o.sink ?? 0) >> k) & 1)) continue;
    const c = P[k]!, a = P[(k + 1) % 4]!, b = P[(k + 3) % 4]!;
    const at = (i: number, j: number): V3 => { const t = (j / n) * (Math.PI / 2), r = rings[i]![0]; return [c[0] * QUAD + ((a[0] - c[0]) * Math.cos(t) + (b[0] - c[0]) * Math.sin(t)) * r, c[1] * QUAD + ((a[1] - c[1]) * Math.cos(t) + (b[1] - c[1]) * Math.sin(t)) * r, rings[i]![1]]; };
    for (let j = 0; j < n; j++) for (let i = 0; i + 1 < rings.length; i++) {
      const p = at(i, j), q = at(i + 1, j), r = at(i + 1, j + 1), s = at(i, j + 1), out: V3 = [(q[0] + r[0]) / 2 - c[0] * QUAD, (q[1] + r[1]) / 2 - c[1] * QUAD, 0.3 * QUAD];
      const sh = [rings[i]![2], rings[i + 1]![2]] as const, up = [0, 0, 1] as unknown as NV, ns: [NV, NV, NV, NV] | undefined = i === 0 ? [up, up, up, up] : undefined;
      if (i === 0) K.tri(p, q, r, SLOT.MEADOW, [0, 0, 1], sh[0], sh[1], sh[1], [up, up, up]);
      else K.quad(p, q, r, s, SLOT.MEADOW, out, [sh[0], sh[1], sh[1], sh[0]], ns);
    }
  }
  const t = T.done();
  t.posts = []; // (no posts: nothing for foam rings)
  return t;
}
