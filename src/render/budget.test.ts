import { describe, expect, it } from 'vitest';
import { chooseRing, createPeak } from './budget';

describe('triangle budget', () => {
  const costs = [900, 700, 500, 300];
  const cost = (k: number) => costs[k]!;
  it('keeps full detail under budget', () => {
    expect(chooseRing(0, 4, cost, 1000)).toBe(0);
    expect(chooseRing(0, 4, cost, 900)).toBe(0);
  });
  it('pulls in just far enough, and as far as it can when nothing fits', () => {
    expect(chooseRing(0, 4, cost, 750)).toBe(1);
    expect(chooseRing(0, 4, cost, 500)).toBe(2);
    expect(chooseRing(0, 4, cost, -100)).toBe(3);
  });
  it('goes back only with room to spare', () => {
    expect(chooseRing(1, 4, cost, 950)).toBe(1); // (900 fits, but not with a tenth to spare)
    expect(chooseRing(1, 4, cost, 1001)).toBe(0);
    for (let k = 0, r = 1; k < 10; k++) { r = chooseRing(r, 4, cost, 880 + (k % 2) * 40); expect(r).toBe(1); }
    expect(chooseRing(3, 4, cost, 2000)).toBe(0);
  });
  it('holds a peak over the frames that skip the shadow pass, then lets it go', () => {
    const peak = createPeak();
    for (let i = 0; i < 200; i++) expect(peak(i % 30 === 0 ? 800 : 500)).toBe(800);
    let last = 0;
    for (let i = 0; i < 100; i++) last = peak(500);
    expect(last).toBe(500);
  });
});
