import { describe, expect, it } from 'vitest';
import { theme } from '../theme';
import { CLOSE, DEFAULT_VOLUME, parseVolume, sliderGain, FAR, audible, crowd, daylight, fires, mix, nearness, slew, type Mix, type MixInput } from './mix';

const base: MixInput = { dist: 100, coast: 0, river: 0, fall: 0, walkers: 0, hour: 12 };
const LAYERS = ['wind', 'sea', 'surf', 'burble', 'fall', 'murmur', 'crickets', 'rain'] as const;
const EVENTS = ['birdRate', 'gullRate', 'townRate'] as const;
/** The Bay's mix under the Release 8 names (layers by id, `bird`, `gull` and `town` rates as `birdRate`, ...). */
const m = (o: Partial<MixInput>): Record<(typeof LAYERS)[number] | (typeof EVENTS)[number], number> => {
  const x: Mix = mix({ ...base, ...o }, theme().sound, { layers: {}, rates: {} });
  return { ...x.layers, birdRate: x.rates.bird, gullRate: x.rates.gull, townRate: x.rates.town } as never;
};

describe('soundscape mix', () => {
  it('nearness and daylight ramp smoothly', () => {
    expect(nearness(CLOSE)).toBe(1);
    expect(nearness(FAR)).toBe(0);
    expect(nearness((CLOSE + FAR) / 2)).toBeCloseTo(0.5, 5);
    expect(daylight(3)).toBe(0);
    expect(daylight(12)).toBe(1);
    expect(daylight(23)).toBe(0);
    expect(daylight(6)).toBeGreaterThan(0);
    expect(daylight(6)).toBeLessThan(1);
  });
  it('far view: sea and wind lead, no town sound, gulls by day only', () => {
    const f = m({});
    expect(f.sea).toBeGreaterThan(f.murmur);
    expect(f.wind).toBeGreaterThan(0.3);
    expect(f.murmur).toBe(0);
    expect(f.gullRate).toBeGreaterThan(0);
    expect(m({ hour: 2 }).gullRate).toBe(0);
  });
  it('street view quietens sea and wind, murmur follows the walkers', () => {
    const s = m({ dist: 5, walkers: 0 }), far = m({});
    expect(s.sea).toBeLessThan(far.sea);
    expect(s.wind).toBeLessThan(far.wind);
    expect(s.murmur).toBe(0);
    expect(m({ dist: 5, walkers: 3 }).murmur).toBeGreaterThan(0);
    expect(m({ dist: 5, walkers: 30 }).murmur).toBeGreaterThan(m({ dist: 5, walkers: 3 }).murmur);
    expect(m({ dist: 100, walkers: 30 }).murmur).toBe(0); // too far to hear them
  });
  it('surf needs a coast, burble a river, the fall is louder than the burble', () => {
    expect(m({ dist: 6 }).surf).toBe(0);
    expect(m({ dist: 6, coast: 1 }).surf).toBeGreaterThan(0.1);
    expect(m({ dist: 6 }).burble).toBe(0);
    const r = m({ dist: 6, river: 1 }), f = m({ dist: 6, river: 1, fall: 1 });
    expect(r.burble).toBeGreaterThan(0.1);
    expect(f.fall).toBeGreaterThan(r.burble);
  });
  it('birds by day, crickets at night', () => {
    const d = m({ dist: 6, hour: 12 }), n = m({ dist: 6, hour: 23 });
    expect(d.birdRate).toBeGreaterThan(0);
    expect(d.crickets).toBe(0);
    expect(n.birdRate).toBe(0);
    expect(n.crickets).toBeGreaterThan(0.05);
  });
  it('every gain and rate is finite, non-negative and gentle', () => {
    for (const dist of [5, 20, 60, 170]) for (const hour of [0, 6, 12, 20, 23.9]) for (const coast of [0, 1]) for (const river of [0, 1]) for (const fall of [0, 1]) for (const walkers of [0, 8, 200]) {
      const o = m({ dist, hour, coast, river, fall, walkers });
      for (const k of LAYERS) { expect(o[k]).toBeGreaterThanOrEqual(0); expect(o[k]).toBeLessThanOrEqual(0.65); }
      for (const k of EVENTS) { expect(o[k]).toBeGreaterThanOrEqual(0); expect(o[k]).toBeLessThanOrEqual(0.65); }
      expect(LAYERS.reduce((s, k) => s + o[k], 0)).toBeLessThanOrEqual(2.2);
    }
  });
  it('crowd saturates, slew converges without overshoot, fires is a rate', () => {
    expect(crowd(0)).toBe(0);
    expect(crowd(1000)).toBeCloseTo(1, 5);
    let g = 0;
    for (let i = 0; i < 100; i++) { const n = slew(g, 1, 0.25, 2); expect(n).toBeGreaterThanOrEqual(g); expect(n).toBeLessThanOrEqual(1); g = n; }
    expect(g).toBeGreaterThan(0.99);
    expect(slew(0.5, 0.5, 0.25, 2)).toBe(0.5);
    expect(fires(0, 0.25, 0)).toBe(false);
    expect(fires(1, 0.25, 0.1)).toBe(true);
    expect(fires(1, 0.25, 0.9)).toBe(false);
  });
});

describe('background tab (R8 #97)', () => {
  it('is silent when hidden or switched off', () => {
    expect(audible(true, 'visible')).toBe(true);
    expect(audible(true, 'hidden')).toBe(false);
    expect(audible(false, 'visible')).toBe(false);
  });
});

describe('volume sliders (R8 #101)', () => {
  it('maps the default position to unity and is monotonic, silent at 0', () => {
    expect(sliderGain(DEFAULT_VOLUME)).toBeCloseTo(1);
    expect(sliderGain(0)).toBe(0);
    expect(sliderGain(0.35)).toBeCloseTo(0.25);
    expect(sliderGain(1)).toBeCloseTo(1.45);
    expect(sliderGain(0.85)).toBeCloseTo(1.225);
    expect(sliderGain(1)).toBeGreaterThan(sliderGain(0.8));
    expect(sliderGain(2)).toBe(sliderGain(1));
  });
  it('reads saved values safely', () => {
    expect(parseVolume(null)).toBe(DEFAULT_VOLUME);
    expect(parseVolume('')).toBe(DEFAULT_VOLUME);
    expect(parseVolume('abc')).toBe(DEFAULT_VOLUME);
    expect(parseVolume('0.4')).toBe(0.4);
    expect(parseVolume('5')).toBe(1);
    expect(parseVolume('-1')).toBe(0);
  });
});
