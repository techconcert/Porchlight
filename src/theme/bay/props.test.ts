import { describe, expect, it } from 'vitest';
import { Builder, col } from '../geo';
import type { PersonKind, TreeKind } from '../types';
import { car, person, tree } from './props';

describe('default props', () => {
  const finite = (b: Builder) => b.pos.every(Number.isFinite) && b.nor.every(Number.isFinite) && b.colr.every(Number.isFinite);
  it('trees, people and cars are finite and inside their triangle budgets at every level', () => {
    // (the far tree is what the play view shows, so it keeps the near tree's shape: four heads and their tufts, R14)
    const caps = { tree: [2000, 850, 400], person: [4400, 1900, 1100], car: [3200, 1200, 100] }; // (R14 #207: turning wheels with hubs and arches, an open cab with a driver)
    for (let lod = 0; lod < 3; lod++) {
      for (const k of ['round', 'conifer', 'blossom'] as const) { const b = new Builder(); tree(b, k, 0, 0, 1, lod); expect(finite(b)).toBe(true); expect(b.triangles).toBeLessThanOrEqual(caps.tree[lod]!); }
      for (const k of ['adult', 'kid', 'dress'] as const) { const b = new Builder(); person(b, k, 0, 0, 0, lod); expect(finite(b)).toBe(true); expect(b.triangles).toBeLessThanOrEqual(caps.person[lod]!); }
      for (const k of ['hatch', 'van'] as const) { const b = new Builder(), g = new Builder(); car(b, g, k, 0, 0, 0, lod); expect(finite(b) && finite(g)).toBe(true); expect(b.triangles + g.triangles).toBeLessThanOrEqual(caps.car[lod]!); }
    }
  });
});

// The renderer swaps a magenta marker for the per-instance coat or body colour (render/figures.ts), so every level of detail must carry it.
describe('default props markers', () => {
  const marked = (b: Builder) => { let n = 0; for (let i = 0; i < b.colr.length; i += 3) if (b.colr[i + 1]! < 0.01 && Math.abs(b.colr[i]! - b.colr[i + 2]!) < 0.01 && b.colr[i]! > 0.15) n++; return n; };
  for (const lod of [0, 1, 2]) {
    for (const k of ['adult', 'kid', 'dress'] as PersonKind[]) it(`person ${k} lod ${lod} carries the coat marker, finite`, () => { const b = new Builder(); person(b, k, 0, 0, 0, lod, 1, col(0xff00ff)); expect(marked(b)).toBeGreaterThan(0); expect(b.pos.every(Number.isFinite)).toBe(true); });
    for (const k of ['hatch', 'van'] as ('hatch' | 'van')[]) it(`car ${k} lod ${lod} carries the body marker and its lamps`, () => { const b = new Builder(), g = new Builder(); car(b, g, k, 0, 0, 0, lod, 0, col(0xff00ff)); expect(marked(b)).toBeGreaterThan(0); expect(g.triangles).toBeGreaterThan(0); });
    for (const k of ['round', 'conifer', 'blossom'] as TreeKind[]) it(`tree ${k} lod ${lod} is finite and stands on the ground`, () => { const b = new Builder(); tree(b, k, 0, 0, 1, lod, 1); expect(b.pos.every(Number.isFinite)).toBe(true); const ys = b.pos.filter((_, i) => i % 3 === 1); expect(Math.min(...ys)).toBeGreaterThan(-0.05); });
  }
});
