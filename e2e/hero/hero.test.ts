import { describe, expect, it } from 'vitest';
import { cottage, hall, townhouse } from './houses';

// Style showcase guards: finite geometry and the triangle budget per level of detail (docs/specs/art-direction.md section 4.4).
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
  it('house levels of detail stay inside their budgets', () => {
    const caps = [24000, 3000, 650];
    for (let lod = 0; lod < 3; lod++) for (const make of [cottage, townhouse, hall]) { const h = make([0, 0, 0], undefined, lod); expect(h.main.triangles + h.glow.triangles).toBeLessThanOrEqual(caps[lod]!); }
  });
});
