import { describe, expect, it } from 'vitest';
import { createAuto, guess, LADDER } from './quality';

const run = (a: ReturnType<typeof createAuto>, ms: number, seconds: number, busy = false) => { for (let t = 0; t < seconds * 1000; t += ms) a.sample(ms, busy); };

describe('auto quality', () => {
  it('starts high on a desktop and lower on a phone', () => {
    expect(guess({ coarse: false, small: 1080 })).toBe(0);
    expect(guess({ coarse: true, small: 390 })).toBeGreaterThan(0);
  });
  it('steps down when slow, not during a gesture, and does not climb back past where it failed', () => {
    const a = createAuto(0, 16.7);
    run(a, 40, 6, true);
    expect(a.step).toBe(0);
    run(a, 40, 6);
    expect(a.step).toBeGreaterThan(0);
    const low = a.step;
    run(a, 16.7, 120);
    expect(a.step).toBe(low);
  });
  it('climbs from a low guess while frames stay fast', () => {
    const a = createAuto(3, 33.3);
    run(a, 33.3, 40);
    expect(a.step).toBe(2);
    expect(LADDER[a.step]!.ratio).toBeLessThanOrEqual(2);
  });
});
