// Every world's vehicles are its own (#207): at least four kinds, no kind in two worlds, light enough from far off (the play view), lit at night.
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
