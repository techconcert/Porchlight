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
import type { PersonKind } from './types';

const worlds = { bay: bayTheme, hearth, frost, lantern, oasis, cloud, red, kelp } as const;
describe('people (R14)', () => {
  for (const [name, t] of Object.entries(worlds)) {
    it(`${name}: every variant at every level is finite, rigged, marked and inside the triangle budget`, () => {
      const caps = [3200, 1100, 520];
      for (let lod = 0; lod < 3; lod++) for (let v = 1; v <= 6; v++) {
        const kind = (['adult', 'kid', 'dress', 'adult', 'dress', 'adult'] as PersonKind[])[v - 1]!;
        const b = new Builder(); t.residents.figure(b, kind, 0, 0, 0, lod, v, col(0xff00ff));
        expect(b.pos.every(Number.isFinite) && b.nor.every(Number.isFinite)).toBe(true);
        expect(b.triangles).toBeGreaterThan(10); expect(b.triangles).toBeLessThanOrEqual(caps[lod]!);
        const g = b.geometry(); expect(g.getAttribute('aRig')?.count).toBe(g.getAttribute('position').count);
      }
    });
  }
  it('the legs swing, the arms swing against them and only the right arm holds', () => {
    const b = new Builder(); bayTheme.residents.figure(b, 'adult', 0, 0, 0, 0, 1, col(0xff00ff));
    const rig = b.geometry().getAttribute('aRig'); const seen = new Set<string>();
    for (let i = 0; i < rig.count; i++) seen.add([rig.getX(i) > 0 ? '+' : rig.getX(i) < 0 ? '-' : '0', rig.getZ(i)].join(''));
    expect(seen.has('+0') && seen.has('-0') && seen.has('-1') && !seen.has('+1')).toBe(true); // (legs and the left arm swing, the right arm holds; arms and legs of one side swing opposite so both signs appear)
  });
});
