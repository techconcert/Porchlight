import { describe, expect, it } from 'vitest';
import { cottage, hall, townhouse } from './houses';

// Hero prototype guards: finite geometry and the triangle budget per level of detail (docs/specs/art-direction.md section 4.4).
describe('hero houses', () => {
  for (const [name, make] of [['cottage', cottage], ['townhouse', townhouse], ['hall', hall]] as const) {
    for (const lod of [0, 1, 2]) {
      it(`${name} lod ${lod} is finite`, () => {
        const h = make([0, 0, 0], undefined, lod);
        for (const b of [h.main, h.glow]) {
          expect(b.pos.every(Number.isFinite), 'positions').toBe(true);
          expect(b.nor.every(Number.isFinite), 'normals').toBe(true);
          expect(b.colr.every(Number.isFinite), 'colours').toBe(true);
        }
      });
    }
  }
});

import { Builder } from './geo';
import { car, person, tree } from './props';

describe('hero props', () => {
  const finite = (b: Builder) => b.pos.every(Number.isFinite) && b.nor.every(Number.isFinite) && b.colr.every(Number.isFinite);
  it('trees, people and cars are finite and inside their triangle budgets at every level', () => {
    const caps = { tree: [2000, 850, 200], person: [400, 100, 30], car: [700, 260, 50] };
    for (let lod = 0; lod < 3; lod++) {
      for (const k of ['round', 'conifer', 'blossom'] as const) { const b = new Builder(); tree(b, k, 0, 0, 1, lod); expect(finite(b)).toBe(true); expect(b.triangles).toBeLessThanOrEqual(caps.tree[lod]!); }
      for (const k of ['adult', 'kid', 'dress'] as const) { const b = new Builder(); person(b, k, 0, 0, 0, lod); expect(finite(b)).toBe(true); expect(b.triangles).toBeLessThanOrEqual(caps.person[lod]!); }
      for (const k of ['hatch', 'van'] as const) { const b = new Builder(), g = new Builder(); car(b, g, k, 0, 0, 0, lod); expect(finite(b) && finite(g)).toBe(true); expect(b.triangles + g.triangles).toBeLessThanOrEqual(caps.car[lod]!); }
    }
  });
  it('house levels of detail stay inside their budgets', () => {
    const caps = [24000, 3000, 650];
    for (let lod = 0; lod < 3; lod++) for (const make of [cottage, townhouse, hall]) { const h = make([0, 0, 0], undefined, lod); expect(h.main.triangles + h.glow.triangles).toBeLessThanOrEqual(caps[lod]!); }
  });
});
