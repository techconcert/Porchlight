import { describe, expect, it } from 'vitest';
import { solveVault, vaultHeight } from './vault';

describe('glass vault shape', () => {
  const H = 0.06, N = 61, sdDisc = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) sdDisc[j * N + i] = 1.5 - Math.hypot((i - 30) * H, (j - 30) * H);
  const u = solveVault(sdDisc, N, N, H);
  it('is a dome over a disc: highest in the middle, falling smoothly to the rim', () => {
    expect(u[30 * N + 30]!).toBeCloseTo(1.5 * 1.5 / 4, 1);
    for (let i = 30; i < 54; i++) expect(u[30 * N + i + 1]!).toBeLessThanOrEqual(u[30 * N + i]! + 1e-6);
    expect(Math.abs(u[30 * N + 55]!)).toBeLessThan(0.03);
  });
  it('caps the crown without flattening it', () => {
    expect(vaultHeight(0.5, 0.5)[0]).toBeCloseTo(0.725);
    expect(vaultHeight(3, 3)[0]).toBeCloseTo(1.35);
    expect(vaultHeight(2, 3)[0]).toBeLessThan(1.3);
    expect(vaultHeight(0, 3)[0]).toBe(0);
  });
});
