// Every world's vehicles and boats are its own (#207): at least four kinds, no kind or model in two worlds, light enough from far off (the play view), lit at night.
import { afterAll, describe, expect, it } from 'vitest';
import { setTheme } from '.';
import { bayTheme } from './bay';
import { cloudTheme } from './cloud';
import { frostfjordTheme } from './frostfjord';
import { hearthmoorTheme } from './hearthmoor';
import { kelpTheme } from './kelp';
import { lanternTheme } from './lantern';
import { oasisTheme } from './oasis';
import { reddustTheme } from './reddust';
import { Builder, col } from './geo';
import { boatGeometry, type Boat } from '../render/opensea';

const worlds = [bayTheme, hearthmoorTheme, frostfjordTheme, lanternTheme, oasisTheme, cloudTheme, reddustTheme, kelpTheme];

describe('vehicles of the worlds', () => {
  afterAll(() => setTheme(bayTheme));
  it('every world has at least four kinds, shares summing to 100, and none in two worlds', () => {
    const ids = worlds.flatMap((t) => t.mobility.vehicles.map((v) => v.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const t of worlds) {
      expect(t.mobility.vehicles.length).toBeGreaterThanOrEqual(4);
      expect(t.mobility.vehicles.reduce((n, v) => n + v.share, 0)).toBe(100);
    }
  });
  it('no vehicle or boat model is in two worlds (boats, ferries and moored craft included)', () => {
    const seen = new Map<string, string>();
    const take = (name: string, p: ArrayLike<number>): void => {
      let h = 2166136261;
      for (let i = 0; i < p.length; i++) h = Math.imul(h ^ Math.round(p[i]! * 1000), 16777619);
      const key = `${p.length}:${h}`;
      expect(seen.get(key), name).toBeUndefined();
      seen.set(key, name);
    };
    const built = (fn: (b: Builder) => void): number[] => { const b = new Builder(); fn(b); return b.pos; };
    for (const t of worlds) {
      setTheme(t);
      for (const v of t.mobility.vehicles) take(`${t.id} ${v.id}`, built((b) => v.build(b, new Builder(), 0, 0, 0, 0, 1, col(0xff00ff))));
      // (positions only, with the same colours and seed for all, so a recoloured copy would be caught)
      if (t.openSea.boats) for (const kind of [0, 1, 2] as const) {
        const spec = { kind, hull: 0x884422, trim: 0xeeeeee, coat: 0x225588 }, g = t.openSea.boat?.(spec) ?? boatGeometry(spec as Boat);
        if (!(t.id === 'frostfjord' && kind === 1)) take(`${t.id} boat ${kind}`, g.getAttribute('position')!.array); // (the Viking kinds 0 and 1 are both longships)
      }
      if (t.openSea.ferry) take(`${t.id} ferry`, built((b) => t.ferry.boat(b)));
      (t.props.moored ?? []).forEach((fn, i) => take(`${t.id} moored ${i}`, built(fn)));
      for (const k of t.sites?.kinds ?? []) if (k.row) take(`${t.id} ${k.id}`, built((b) => k.row!.build(b, { lod: 0 })));
    }
  });
  it('each builds at every level of detail, finite, with a light and a small far model', () => {
    for (const t of worlds) {
      setTheme(t);
      for (const v of t.mobility.vehicles) {
        for (const lod of [0, 1, 2]) {
          const b = new Builder(), g = new Builder();
          v.build(b, g, 0, 0, 0, lod, 1, col(0xff00ff));
          expect(b.pos.every(Number.isFinite) && g.pos.every(Number.isFinite), `${v.id} ${lod}`).toBe(true);
          expect(g.triangles, `${v.id} ${lod} lamps`).toBeGreaterThan(0);
          if (lod === 2) expect(b.triangles + g.triangles, `${v.id} far`).toBeLessThanOrEqual(1000);
        }
      }
    }
  });
});
