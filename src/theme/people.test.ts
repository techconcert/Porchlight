import { describe, expect, it } from 'vitest';
import { Builder, col } from './geo';
import { bayTheme } from './bay';
import { hearthmoorTheme as hearth } from './hearthmoor';
import { frostfjordTheme as frost } from './frostfjord';
import { lanternTheme as lantern } from './lantern';
import { oasisTheme as oasis } from './oasis';
import { cloudTheme as cloud } from './cloud';
import { reddustTheme as red } from './reddust';
import { kelpTheme as kelp } from './kelp';
import { PART, VARIANTS } from './people';

const worlds = { bay: bayTheme, hearth, frost, lantern, oasis, cloud, red, kelp } as const;
describe('people (R14)', () => {
  for (const [name, t] of Object.entries(worlds)) {
    it(`${name}: every variant at every level is finite, rigged, marked and inside the triangle budget`, () => {
      const caps = [4200, 1900, 1100];
      for (let lod = 0; lod < 3; lod++) for (let v = 1; v <= 8; v++) {
        const kind = VARIANTS[v - 1]!.kind;
        const b = new Builder(); t.residents.figure(b, kind, 0, 0, 0, lod, v, col(0xff00ff));
        expect(b.pos.every(Number.isFinite) && b.nor.every(Number.isFinite)).toBe(true);
        expect(b.triangles).toBeGreaterThan(10); expect(b.triangles).toBeLessThanOrEqual(caps[lod]!);
        const g = b.geometry(); expect(g.getAttribute('aRig')?.count).toBe(g.getAttribute('position').count);
      }
    });
  }
  it('the legs and arms of both sides are rigged apart, the head turns by itself and the lower segments bend', () => {
    const b = new Builder(); bayTheme.residents.figure(b, 'adult', 0, 0, 0, 0, 1, col(0xff00ff));
    const rig = b.geometry().getAttribute('aRig'), seen = new Set<string>();
    for (let i = 0; i < rig.count; i++) seen.add(`${rig.getX(i)}:${rig.getY(i)}:${Math.round(rig.getZ(i))}`);
    for (const id of [PART.LEG, PART.ARM]) for (const side of [-1, 1]) for (const low of [0, 1]) expect(seen.has(`${id}:${side}:${low}`)).toBe(true);
    expect(seen.has(`${PART.HEAD}:0:0`) && seen.has(`${PART.BODY}:0:0`)).toBe(true);
  });
});
