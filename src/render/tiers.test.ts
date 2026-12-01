import { describe, expect, it } from 'vitest';
import { assignTiers } from './tiers';

const cfg = { r0: 10, r1: 28, hyst: 0.1, cap0: 8, cap1: 20 };
const ones = (n: number) => new Array(n).fill(2);

describe('assignTiers', () => {
  it('puts columns in rings by distance, empty columns always far', () => {
    const t = assignTiers([5, 15, 40, 5], [2, 2, 2, 0], new Array(4).fill(2), cfg);
    expect([...t]).toEqual([0, 1, 2, 2]);
  });

  it('keeps a tier until the distance passes the ring radius by the hysteresis', () => {
    // 10.5 is outside r0 (10) but inside 10 * 1.1 for a column that holds tier 0; a column that holds tier 1 needs under 9
    expect(assignTiers([10.5], [1], [0], cfg)[0]).toBe(0);
    expect(assignTiers([10.5], [1], [1], cfg)[0]).toBe(1);
    expect(assignTiers([9.5], [1], [1], cfg)[0]).toBe(1);
    expect(assignTiers([8.9], [1], [1], cfg)[0]).toBe(0);
    expect(assignTiers([11.5], [1], [0], cfg)[0]).toBe(1);
    expect(assignTiers([29], [1], [1], cfg)[0]).toBe(1);
    expect(assignTiers([29], [1], [2], cfg)[0]).toBe(2);
    expect(assignTiers([31], [1], [1], cfg)[0]).toBe(2);
  });

  it('does not flicker while a column hovers around a ring edge', () => {
    let prev = 2; const seen: number[] = [];
    for (const d of [9.2, 9.8, 10.2, 9.9, 10.6, 10.1, 9.7, 10.4]) { prev = assignTiers([d], [1], [prev], cfg)[0]!; seen.push(prev); }
    expect(new Set(seen.slice(1)).size).toBe(1);
  });

  it('caps the cells per tier, nearest first, the rest drops a tier', () => {
    const dist = [1, 2, 3, 4, 5], cells = [3, 3, 3, 3, 3];
    const t = assignTiers(dist, cells, ones(5), cfg); // cap0 8 -> two columns at tier 0
    expect([...t]).toEqual([0, 0, 1, 1, 1]);
    const t2 = assignTiers(dist, cells, [...t], { ...cfg, cap1: 6 });
    expect([...t2]).toEqual([0, 0, 1, 1, 2]);
  });
});
