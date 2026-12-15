import { describe, expect, it } from 'vitest';
import { reddustTheme as t } from './index';
import { pickKind } from '../../town/traffic';
import { pickAct } from '../../town/sites';
import { Builder } from '../geo';
import { SLOT } from '../../modules/kit';
import { groundTemplate } from '../bay/kit/build';
import type { States } from '../../modules/select';

describe('Red Dust theme data (R12 phase 1)', () => {
  it('is Mars: space sky, cratered plain, no water, no wildlife, landing pad tool, mission words', () => {
    expect(t.id).toBe('reddust');
    expect(t.sky.kind).toBe('space');
    expect(t.surround.kind).toBe('plain');
    expect(t.surround.dunes?.craters?.count).toBeGreaterThan(5);
    expect(t.openSea).toMatchObject({ islets: false, boats: false, seaLife: false, wildlife: false, ferry: false, lighthouse: false });
    expect(t.tools.hidden).not.toContain('pier');
    expect(['house', 'shop', 'road', 'river', 'tree'].map((k) => t.tools.tools[k as 'house'].label)).toEqual(['Habitat', 'Lab', 'Track', 'Pipeline', 'Greenhouse']);
    expect(t.trades.trades.map((x) => x.name)).toEqual(['Lab', 'Canteen', 'Greenhouse', 'Oxygen plant', 'Rover garage', 'Clinic']);
    expect(t.palette.baked.wall).toHaveLength(t.palette.wallFamilies.length);
    expect(t.palette.baked.roof).toHaveLength(t.palette.roofColours.length);
    expect(t.build.lane).toEqual({ unpaved: true });
    expect(t.build.chimney).toEqual({ gable: 0, hip: 0 });
  });
  it('has no birds, music or sea in its sound; hum, wind, beeps, hisses and rover whine', () => {
    expect(t.sound.layers.map((l) => l.id)).toEqual(['wind', 'hum']);
    expect(t.sound.events.map((e) => e.id)).toEqual(['beep', 'hiss', 'whine']);
    expect(t.sound.events.every((e) => t.sound.rates.some((r) => r.id === e.rate))).toBe(true);
  });
  it('has dust storms and a frost season; a blue sky never shows by day', () => {
    expect(t.ambience.weather.dress.fog).toBe('haze');
    expect(t.ambience.seasons.winter.snow).toBeGreaterThan(0);
    expect(t.ambience.seasons.summer.snow).toBe(0);
    for (const k of t.sky.keys.filter((x) => x.h >= 8 && x.h <= 16)) { const top = k.top, r = (top >> 16) & 255, bl = top & 255; expect(r).toBeGreaterThan(bl); }
    const night = t.sky.keys[0]!;
    expect(((night.top >> 16) & 255) + ((night.top >> 8) & 255) + (night.top & 255)).toBeLessThan(60);
  });
  it('has common unpressurised rovers and a rare pressurised crew rover, three levels of detail, car sized', () => {
    const v = t.mobility.vehicles;
    expect(v.map((k) => k.id)).toEqual(['rover4', 'rover6', 'crew']);
    expect(v.reduce((a, k) => a + k.share, 0)).toBe(100);
    expect(Array.from({ length: 100 }, (_, h) => pickKind(v, h)).filter((k) => k === 2).length).toBe(15);
    for (const k of v) {
      const tris: number[] = [];
      for (const lod of [0, 1, 2]) {
        const b = new Builder(), g = new Builder();
        k.build(b, g, 0, 0, 0, lod, 0, [1, 0, 1]);
        const geo = b.geometry(); geo.computeBoundingBox();
        expect(geo.index!.count).toBeGreaterThan(0);
        expect(geo.boundingBox!.max.x - geo.boundingBox!.min.x).toBeLessThan(0.8);
        expect(geo.boundingBox!.max.z - geo.boundingBox!.min.z).toBeLessThan(0.4);
        tris.push(geo.index!.count / 3);
      }
      expect(tris[0]).toBeGreaterThan(tris[1]!); expect(tris[1]).toBeGreaterThan(tris[2]!);
    }
  });
  it('dresses every resident in a suit at every level of detail, with acts that have props and sentences', () => {
    const tri = (lod: number) => { const b = new Builder(); t.residents.figure(b, 'adult', 0, 0, 0, lod, 3); return b.triangles; };
    expect(tri(0)).toBeGreaterThan(tri(1)); expect(tri(1)).toBeGreaterThan(tri(2));
    const ids = t.residents.acts.map((a) => a.id);
    expect(ids).toEqual(expect.arrayContaining(['dust', 'geo', 'ice', 'tablet', 'stroll', 'chat']));
    for (const a of t.residents.acts.filter((x) => x.prop)) { const b = new Builder(); a.prop!(b); expect(b.triangles).toBeGreaterThan(0); }
  });
  it('has seven work sites covering the working day in every season, within triangle budgets', () => {
    const kit = t.sites!;
    expect(kit.kinds.map((k) => k.id)).toEqual(['solar', 'ice-pit', 'print-yard', 'weather-mast', 'crater-rim', 'landing-pad', 'reactor']);
    for (const k of kit.kinds) {
      for (const season of ['spring', 'summer', 'autumn', 'winter'] as const) {
        expect(k.spots.some((_, i) => pickAct(k, 11, season, i))).toBe(true);
        const tris: number[] = [];
        for (const lod of [0, 1, 2] as const) { const b = new Builder(); k.build(b, { lod, season, variant: 0 }); tris.push(b.triangles); expect(b.triangles).toBeLessThan([8000, 3500, 600][lod]!); }
        expect(tris[2]).toBeLessThanOrEqual(tris[0]!);
      }
      expect(k.spots.length).toBeLessThanOrEqual(8);
    }
  });
  it('lays a river cell as a dry trench with a pipe: no water in the template, a pipe where the river runs', () => {
    const states = [3, 3, 0, 0] as unknown as States, lone = [3, 0, 0, 0] as unknown as States;
    for (const s of [states, lone]) {
      const g = t.kit.ground(s, 0, 0);
      const slots = new Set(g.slot);
      expect(slots.has(SLOT.WATER)).toBe(false);
      expect(slots.has(SLOT.PLANK)).toBe(true);
      expect(slots.has(SLOT.MEADOW)).toBe(true);
    }
    expect(new Set(groundTemplate([3, 3, 0, 0] as unknown as States).slot).has(SLOT.WATER)).toBe(true); // (the Bay's rivers are unchanged)
  });
});
