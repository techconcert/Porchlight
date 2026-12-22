import { describe, expect, it } from 'vitest';
import { frostfjordTheme as t } from './index';
import { pickKind } from '../../town/traffic';
import { Builder } from '../geo';
import { bayTheme } from '../bay';

describe('Frostfjord theme data (R10 phase 1)', () => {
  it('is the Frostfjord theme on the Bay: wall and roof families match the baked colours', () => {
    expect(t.id).toBe('frostfjord');
    expect(t.palette.baked.wall).toHaveLength(t.palette.wallFamilies.length);
    expect(t.palette.baked.roof).toHaveLength(t.palette.roofColours.length);
    expect(t.palette.wallFamilies[0]!.name).toBe('Tarred timber');
    expect(t.palette.wallFamilies.map((f) => f.name)).not.toContain('Falu red'); // (barn red is 1700s, not Viking)
    expect(t.palette.wallFamilies.length).toBeGreaterThanOrEqual(6); // (the islet cottages index families 0 to 5 and roofs 0 to 4)
    expect(t.palette.roofColours.length).toBeGreaterThanOrEqual(5);
    expect(t.ambience.weather.dress).toEqual({ precip: 'flakes', fog: 'banks' });
    expect(t.sound.layers.map((l) => l.id)).not.toContain('crickets');
    expect(t.sound.events.map((e) => e.id)).toEqual(expect.arrayContaining(['raven', 'sled', 'ice']));
    expect(t.sound.events.map((e) => e.id)).not.toContain('gull');
    expect(t.sound.events.every((e) => t.sound.rates.some((r) => r.id === e.rate))).toBe(true);
  });
  it('names the tools and trades', () => {
    expect(['house', 'shop', 'road', 'pier', 'river', 'tree'].map((k) => t.tools.tools[k as 'house'].label)).toEqual(['House', 'Shop', 'Lane', 'Jetty', 'Stream', 'Fir']);
    expect(t.trades.trades.map((x) => x.name)).toEqual(['Smokehouse', 'Sauna', 'Knitting shop', 'Ski maker', 'Cardamom bakery', 'Net mender']);
  });
  it('goes mostly wintry: the auto year is snow for most of it, the summer has none', () => {
    const snowy = t.ambience.year!.filter((s) => t.ambience.seasons[s].snow > 0);
    expect(snowy.length).toBeGreaterThan(t.ambience.year!.length / 2);
    expect(t.ambience.seasons.summer.snow).toBe(0);
    expect(t.ambience.seasons.winter.snow).toBe(1);
    expect(bayTheme.ambience.year).toBeUndefined(); // (the Bay keeps its own year)
  });
  it('has a common dog sled among four sledges that build at every level of detail', () => {
    const v = t.mobility.vehicles;
    expect(v.map((k) => k.id)).toEqual(['dogsled', 'reindeer', 'logsledge', 'kicksled']);
    expect(v.reduce((a, k) => a + k.share, 0)).toBe(100);
    const kinds = Array.from({ length: 100 }, (_, h) => pickKind(v, h));
    expect(kinds.filter((k) => k === 0).length).toBe(45);
    for (const k of v) {
      const tris: number[] = [];
      for (const lod of [0, 1, 2]) {
        const b = new Builder(), g = new Builder();
        k.build(b, g, 0, 0, 0, lod, 0, [1, 0, 1]);
        const geo = b.geometry();
        expect(geo.index!.count).toBeGreaterThan(0);
        geo.computeBoundingBox();
        const bb = geo.boundingBox!;
        expect(bb.max.x - bb.min.x).toBeLessThan(0.8); // car sized
        expect(bb.max.z - bb.min.z).toBeLessThan(0.3);
        tris.push(geo.index!.count / 3);
      }
      expect(tris[0]).toBeGreaterThan(tris[1]!); expect(tris[1]).toBeGreaterThan(tris[2]!);
    }
  });
  it('gives residents the new acts with hours, a mood, a sentence and a hand prop', () => {
    const ids = t.residents.acts.map((a) => a.id);
    expect(ids).toEqual(expect.arrayContaining(['icefish', 'dry', 'shovel', 'wood', 'sauna', 'reindeer', 'read', 'stroll', 'chat']));
    for (const a of t.residents.acts.filter((x) => ['icefish', 'dry', 'shovel', 'wood', 'sauna', 'reindeer'].includes(x.id))) {
      expect(a.hours.length).toBeGreaterThan(0); expect(a.doing.length).toBeGreaterThan(5); expect(a.mood(12)).not.toBeNull();
      const b = new Builder(); a.prop!(b); expect(b.pos.length).toBeGreaterThan(0);
    }
    for (const a of t.residents.acts) if (a.id !== 'stroll' && a.id !== 'chat') expect(t.keeps.tags.story[a.id] ?? bayTheme.keeps.tags.story[a.id]).toBeDefined();
  });
});
