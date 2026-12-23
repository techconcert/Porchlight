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
import { CAST_SIZE, PART } from './people';
import { atHome } from './kelp/residents';

const worlds = { bay: bayTheme, hearth, frost, lantern, oasis, cloud, red, kelp } as const;
describe('people (R14)', () => {
  const figures = { ...Object.fromEntries(Object.entries(worlds).map(([n, t]) => [n, t.residents])), kelpHome: { ...kelp.residents, figure: atHome } };
  for (const [name, t] of Object.entries(figures)) {
    it(`${name}: every variant at every level is finite, rigged, marked and inside the triangle budget`, () => {
      const caps = [4600, 2000, 1150];
      for (let lod = 0; lod < 3; lod++) for (let v = 1; v <= CAST_SIZE; v++) {
        const kind = t.cast![v - 1]!.kind;
        const b = new Builder(); t.figure(b, kind, 0, 0, 0, lod, v, col(0xff00ff));
        expect(b.pos.every(Number.isFinite) && b.nor.every(Number.isFinite)).toBe(true);
        expect(b.triangles).toBeGreaterThan(10); expect(b.triangles).toBeLessThanOrEqual(caps[lod]!);
        const g = b.geometry(); expect(g.getAttribute('aRig')?.count).toBe(g.getAttribute('position').count);
      }
    });
  }
  it('every world has its own eight: a child among them, and no character shared', () => {
    const casts = Object.values(worlds).map((t) => t.residents.cast!);
    for (const cast of casts) { expect(cast.length).toBe(CAST_SIZE); expect(cast.filter((m) => m.kind === 'kid').length).toBe(1); expect(cast[0]!.kind).not.toBe('kid'); }
    expect(new Set(casts.flat()).size).toBe(casts.length * CAST_SIZE);
  });
  it('a cast job names a work site of its world', () => {
    for (const t of Object.values(worlds)) for (const m of t.residents.cast!) for (const job of m.jobs ?? []) expect(t.sites?.kinds.map((k) => k.id), m.name).toContain(job);
  });
  it('the legs and arms of both sides are rigged apart, the head turns by itself and the lower segments bend', () => {
    const b = new Builder(); bayTheme.residents.figure(b, 'adult', 0, 0, 0, 0, 1, col(0xff00ff));
    const rig = b.geometry().getAttribute('aRig'), seen = new Set<string>();
    for (let i = 0; i < rig.count; i++) seen.add(`${rig.getX(i)}:${rig.getY(i)}:${Math.round(rig.getZ(i))}`);
    for (const id of [PART.LEG, PART.ARM]) for (const side of [-1, 1]) for (const low of [0, 1]) expect(seen.has(`${id}:${side}:${low}`)).toBe(true);
    expect(seen.has(`${PART.HEAD}:0:0`) && seen.has(`${PART.BODY}:0:0`)).toBe(true);
  });
});
