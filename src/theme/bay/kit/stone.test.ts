import { describe, expect, it } from 'vitest';
import { FLOOR_HEIGHT, QUAD } from '../../../config';
import { Kit, SLOT, Tris, type V3 } from '../../../modules/kit';
import { stoneWall, type StoneWall } from './stone';

/** R5 #63: the mortar plane behind painted stones must follow a bent wall as the stones do, or its chord cuts through them (straight-edged notches, dark patches). */
describe('stoneWall on a bent wall', () => {
  /** A 1 m wall (outward +y) bent in plan: every point moves sideways by `bend`, a parabola over the wall. Mortar and stones are warped point by point, as the town does. */
  const wall = (bend: number, lo: number, hi: number, extra: Partial<StoneWall> = {}, mid = false) => {
    const T = new Tris(), L = 1;
    const K = new Kit(T); K.mid = mid;
    stoneWall(K, { at: (s, z, o) => [s, o, z], n: [0, 1, 0], u: [1, 0, 0], s0: 0, s1: L, z0: lo, z1: hi, seed: 7, row: 0.1, slot: SLOT.STONE, ...extra });
    const P = (i: number): V3 => { const x = T.pos[i * 3]! * QUAD, y = T.pos[i * 3 + 1]! * QUAD, z = T.pos[i * 3 + 2]! * FLOOR_HEIGHT; return [x, y + bend * 4 * (x / L) * (1 - x / L), z]; };
    const mortar: V3[][] = [], stones: V3[] = [];
    for (let t = 0; t < T.slot.length; t++) {
      const tri = [P(t * 3), P(t * 3 + 1), P(t * 3 + 2)];
      if (T.slot[t] === SLOT.MORTAR) mortar.push(tri); else stones.push(...tri);
    }
    return { mortar, stones };
  };
  /** Height (y) of the mortar surface over the point (x, z): from the triangle that covers it. */
  const mortarAt = (m: V3[][], x: number, z: number): number | null => {
    for (const [a, b, c] of m as [V3, V3, V3][]) {
      const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
      const l1 = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, l2 = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d, l3 = 1 - l1 - l2;
      if (l1 >= -1e-6 && l2 >= -1e-6 && l3 >= -1e-6) return l1 * a[1] + l2 * b[1] + l3 * c[1];
    }
    return null;
  };
  // Every caller's shape (walls.ts plinth, foundation, lintel band, mid tier; ground.ts waterfall cheek) on a wall bent 4 cm in 1 m (a tight street corner).
  const cases: [string, number, number, Partial<StoneWall>, boolean][] = [
    ['plinth', 0, 0.12, {}, false], ['tall plinth', 0, 0.3, {}, false], ['foundation', -0.6, 0, {}, false], ['lintel band', 0.5, 0.65, { row: 0.1, len: 1.2 }, false],
    ['mid tier plinth', 0, 0.12, {}, true], ['mid tier foundation', -0.6, 0, {}, true], ['cheek', -0.3, 0.2, { row: 0.1, proud: 0.012 }, false],
  ];
  for (const [name, lo, hi, extra, mid] of cases) {
    it(`${name}: no stone vertex sinks behind the mortar plane (bend 4 cm hollow in a 1 m wall)`, () => {
      const { mortar, stones } = wall(-0.04, lo, hi, extra, mid);
      let worst = -Infinity, checked = 0;
      for (const [x, y, z] of stones) {
        const m = mortarAt(mortar, x, z);
        if (m === null) continue;
        checked++; worst = Math.max(worst, m - y);
      }
      expect(checked).toBeGreaterThan(20);
      expect(worst).toBeLessThan(0); // every stone vertex is in front of the mortar
    });
  }
});
