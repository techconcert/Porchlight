import { describe, expect, it } from 'vitest';
import { Days, weatherAt } from './weather';

describe('weather (R7 #85)', () => {
  it('a forced pick holds at every hour; the first day is clear', () => {
    expect(weatherAt('rain', 1, 3, 2)).toEqual({ rain: 1, fog: 0 });
    expect(weatherAt('clear', 1, 3, 7)).toEqual({ rain: 0, fog: 0 });
    for (let h = 0; h < 24; h += 0.5) expect(weatherAt('auto', 5, 0, h)).toEqual({ rain: 0, fog: 0 });
  });
  it('auto is calm: rain and fog are occasional, fog only in the morning', () => {
    let rainy = 0, foggy = 0;
    for (let d = 1; d <= 400; d++) {
      let r = 0, f = 0;
      for (let h = 0; h < 24; h += 0.25) {
        const w = weatherAt('auto', 5, d, h);
        r = Math.max(r, w.rain); f = Math.max(f, w.fog);
        if (w.fog > 0) expect(h).toBeLessThan(9);
      }
      rainy += +(r > 0); foggy += +(f > 0);
    }
    expect(rainy / 400).toBeGreaterThan(0.2);
    expect(rainy / 400).toBeLessThan(0.4);
    expect(foggy / 400).toBeLessThan(0.45);
  });
  it('counts a day each time the clock passes midnight', () => {
    const d = new Days();
    for (const h of [10, 23.9, 0.1, 12, 23, 1]) d.tick(h);
    expect(d.day).toBe(2);
  });
});
