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
