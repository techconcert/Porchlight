import { describe, expect, it } from 'vitest';
import { buckets } from './domes';
import { quantise } from './quant';

describe('packed town geometry (#252)', () => {
  it('finds every lamp within reach, as a search of all of them does', () => {
    const lamps: [number, number][] = [];
    const near = buckets(lamps, 0.6);
    for (let i = 0; i < 300; i++) lamps.push([((i * 37) % 101) / 5 - 10, ((i * 53) % 97) / 5 - 10]);
    for (let i = 0; i < 2000; i++) {
      const x = ((i * 29) % 211) / 10 - 10.5, z = ((i * 31) % 199) / 10 - 10;
      const within = (l: readonly [number, number][]) => l.filter(([a, b]) => Math.hypot(x - a, z - b) < 0.6).map(String).sort();
      expect(within(near(x, z))).toEqual(within(lamps));
    }
  });

  it('packs as the per-value formulas did', () => {
    const v = [-3, -1, -0.5, 0, 0.3, 0.999, 1, 2, 7];
    expect(quantise(Uint16Array, v, 65535, 0, 1)).toEqual(Uint16Array.from(v, (x) => Math.round(Math.min(1, Math.max(0, x)) * 65535)));
    expect(quantise(Int16Array, v, 32767, -1, 1)).toEqual(Int16Array.from(v, (x) => Math.round(Math.max(-1, Math.min(1, x)) * 32767)));
    expect(quantise(Uint8Array, v, 127.5, -Infinity, 2).slice(3)).toEqual(Uint8Array.from(v, (x) => Math.round(Math.min(1, x / 2) * 255)).slice(3));
  });
});
