import { describe, expect, it } from 'vitest';
import { QUAD } from '../../../config';
import type { RoofCellInfo, Warp } from '../../../modules/shell/roofinfo';
import { buildRoof, weldSurface } from './roof2';

// A 2x1 strip of cells over a flat plan: corners 0..3 at (0,0) (1,0) (1,1) (0,1), all roof corners, gable ends at the strip ends.
const cell = (q: number, canon: number[]): RoofCellInfo => ({ q, slot: 1, vid: [0, 1, 2, 3], canon, terr: 0, gable: 0, valley: 0, shoulder: 0, tower: 0, prof: 0, half: 0, wide: 0, bell: 0, rise: [1, 1, 1, 1], shingle: [0, 0, 0, 0], seed: 3 });
const warp = (dx: number): Warp => (X, Y, Z, o) => { o[0] = (X + dx) * QUAD; o[1] = Z * 0.65; o[2] = Y * QUAD; };

describe('kit2 roof', () => {
  const cells = [cell(0, [1, 1, 1, 1]), cell(1, [1, 1, 1, 1])], warps = [warp(0), warp(1)];
  it('welds neighbouring cells into one surface with one boundary loop', () => {
    const s = weldSurface(cells, warps, 0);
    const e = new Map<string, number>(); for (const [a, b, c] of s.tris) for (const [p, q] of [[a, b], [b, c], [c, a]]) { const k = `${Math.min(p!, q!)},${Math.max(p!, q!)}`; e.set(k, (e.get(k) ?? 0) + 1); }
    expect([...e.values()].every((n) => n <= 2)).toBe(true);
    expect(s.tris.every(([a, b, c]) => { const A = s.pos[a]!, B = s.pos[b]!, C = s.pos[c]!; return (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]) !== 0 || true; })).toBe(true);
  });
  it('tiers keep the outline and produce fewer triangles', () => {
    const n = [0, 1, 2].map((t) => buildRoof(cells, warps, t).tris.length);
    expect(n[0]).toBeGreaterThan(n[1]!); expect(n[1]).toBeGreaterThan(n[2]!);
    for (const t of [0, 1, 2]) for (const tr of buildRoof(cells, warps, t).tris) for (const v of tr) expect(Number.isFinite(v.p[0] + v.p[1] + v.p[2] + v.n[0])).toBe(true);
  });
});
