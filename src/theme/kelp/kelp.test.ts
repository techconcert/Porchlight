import { describe, expect, it } from 'vitest';
import { kelpTheme as t } from './index';
import { Builder } from '../geo';

describe('Kelp Hollow theme data (R13 phase 1)', () => {
  it('is under water: water-surface sky, sea-floor surround, no wildlife or sea features, the six tools', () => {
    expect(t.id).toBe('kelp');
    expect(t.sky.kind).toBe('waterSurface');
    expect(t.surround.kind).toBe('seaFloor');
    expect(t.openSea).toMatchObject({ islets: false, boats: false, seaLife: false, wildlife: false, ferry: false, lighthouse: false });
    expect(['house', 'shop', 'road', 'pier', 'river', 'tree'].map((k) => t.tools.tools[k as 'house'].label)).toEqual(['Habitat', 'Workshop', 'Tube', 'Moon pool', 'Vent', 'Kelp']);
    expect(t.trades.trades.map((x) => x.name)).toEqual(['Kelp kitchen', 'Pearl and mussel shed', 'Dive locker', 'Coral nursery lab', 'Map maker', 'Lamp shop']);
    expect(t.sites?.kinds.map((k) => k.id)).toEqual(['kelp-longline', 'mussel-ropes', 'coral-nursery', 'dive-locker']);
    expect(t.build.tubes?.maxLevel).toBe(3);
  });
  it('has no gulls, surf, wind or music in its sound; hum, rumble, bubbles, whale song and hatch clunks', () => {
    expect(t.sound.layers.map((l) => l.id)).toEqual(['deep', 'hum']);
    expect(t.sound.events.map((e) => e.id)).toEqual(['bubbles', 'song', 'clunk']);
    expect(t.sound.events.every((e) => t.sound.rates.some((r) => r.id === e.rate))).toBe(true);
  });
  it('palette keys cover the day, the reds fade (no warm sky) and night is dark blue', () => {
    const keys = t.palette.skyKeys;
    expect(keys[0]!.h).toBe(0); expect(keys[keys.length - 1]!.h).toBe(24);
    for (const k of keys) { const r = (k.horizon >> 16) & 255, b = k.horizon & 255; expect(b).toBeGreaterThanOrEqual(r); }
    expect(t.palette.baked.wall).toHaveLength(t.palette.wallFamilies.length);
    expect(t.palette.baked.roof).toHaveLength(t.palette.roofColours.length);
  });
  it('subs glide above the road: a submersible, a diver scooter, a cargo sub and a manta glider, three levels of detail each', () => {
    const v = t.mobility.vehicles;
    expect(v.map((x) => x.id)).toEqual(['sub', 'divescooter', 'cargosub', 'manta']);
    expect(v.reduce((s, x) => s + x.share, 0)).toBe(100);
    expect(v.every((x) => x.travelHeight > 0)).toBe(true);
    for (const k of v) { const tri = [0, 1, 2].map((lod) => { const b = new Builder(), g = new Builder(); k.build(b, g, 0, 0, 0, lod, 0); return b.triangles; }); expect(tri[0]!).toBeGreaterThan(tri[1]!); expect(tri[1]!).toBeGreaterThan(tri[2]!); }
  });
  it('divers: a figure at every level of detail and the acts cover scrub, bag, slate', () => {
    for (const lod of [0, 1, 2]) { const b = new Builder(); t.residents.figure(b, 'adult', 0, 0, 0, lod, 1); expect(b.triangles).toBeGreaterThan(10); }
    expect(t.residents.acts.map((a) => a.id)).toEqual(expect.arrayContaining(['scrub', 'bag', 'slate']));
  });
  it('trees are kelp, fans and coral heads and sway; rivers are vents (a ground template without water)', () => {
    expect(t.props.sway).toBe(true);
    for (const kind of ['round', 'conifer', 'blossom'] as const) for (const lod of [0, 1, 2]) { const b = new Builder(); t.props.tree(b, kind, 0, 0, 1, lod, 1); expect(b.triangles).toBeGreaterThan(5); }
  });
});
