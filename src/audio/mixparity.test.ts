// R9-TS-09 (#112) and R9-PB-03 (#130): the Bay's soundscape mix equals Release 8's. `r8Mix` is audio/mix.ts `mix` copied verbatim from commit 2b27ddd (git show 2b27ddd:src/audio/mix.ts).
import { afterEach, describe, expect, it } from 'vitest';
import { theme } from '../theme';
import { activeWorld, setActiveWorld } from '../theme/registry';
import { hasMusic } from './engine';
import { crowd, daylight, mix, nearness, type MixInput } from './mix';

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function r8Mix(i: MixInput) {
  const out: Record<string, number> = {};
  const near = nearness(i.dist), far = 1 - near, day = daylight(i.hour), night = 1 - day;
  const coast = clamp01(i.coast), river = clamp01(i.river), fall = clamp01(i.fall), town = crowd(i.walkers) * smooth(0.45, 0.8, near);
  out.wind = 0.1 + 0.4 * far;
  out.sea = 0.5 * far + 0.12 * coast;
  out.surf = 0.55 * coast * (0.3 + 0.7 * near);
  out.burble = 0.4 * river * (0.35 + 0.65 * near) * (1 - 0.5 * fall);
  out.fall = 0.6 * fall * (0.45 + 0.55 * near);
  out.murmur = 0.3 * town;
  out.crickets = 0.22 * night * (0.2 + 0.8 * near);
  out.birdRate = day * (0.05 + 0.45 * near) * (1 - 0.5 * coast);
  out.gullRate = day * far * (0.04 + 0.12 * coast);
  out.townRate = 0.12 * town * (0.3 + 0.7 * day);
  const wet = clamp01(i.rain ?? 0);
  out.rain = 0.32 * wet * (0.55 + 0.45 * near);
  out.crickets *= 1 - wet;
  out.birdRate *= 1 - wet;
  return out;
}

afterEach(() => setActiveWorld('bay'));

describe('the Bay soundscape equals Release 8', () => {
  it('layer gains and event rates match for a grid of readings (exactly)', () => {
    const kit = theme().sound, got = { layers: {}, rates: {} };
    let n = 0;
    for (const dist of [3, 8, 12, 20, 33, 45, 60, 170]) for (const hour of [0, 4.5, 5.5, 6.5, 8, 12, 18.5, 19.5, 20.5, 23.9]) for (const coast of [0, 0.3, 1, 1.4]) for (const river of [0, 0.6, 1]) for (const fall of [0, 1]) for (const walkers of [0, 3, 8, 200]) for (const rain of [undefined, 0, 0.5, 1]) {
      const input: MixInput = { dist, hour, coast, river, fall, walkers, rain }, want = r8Mix(input), m = mix(input, kit, got) as { layers: Record<string, number>; rates: Record<string, number> };
      const flat = { ...m.layers, birdRate: m.rates.bird, gullRate: m.rates.gull, townRate: m.rates.town };
      expect(flat).toEqual(want);
      n++;
    }
    expect(n).toBeGreaterThan(5000);
  });
  it('declares the Release 8 layers, rates and events', () => {
    const kit = theme().sound;
    expect(kit.layers.map((l) => l.id)).toEqual(['wind', 'sea', 'surf', 'burble', 'fall', 'murmur', 'crickets', 'rain']);
    expect(kit.rates.map((r) => r.id)).toEqual(['bird', 'gull', 'town']);
    expect(kit.events.map((e) => [e.id, e.rate])).toEqual([['bird', 'bird'], ['gull', 'gull'], ['door', 'town'], ['bell', 'town']]);
  });
  it('a world without a music track has no music (the menu hides the row); the Bay has one', () => {
    expect(hasMusic()).toBe(true);
    setActiveWorld('kelp');
    expect(activeWorld().music).toBeUndefined();
    expect(hasMusic()).toBe(false);
  });
});
