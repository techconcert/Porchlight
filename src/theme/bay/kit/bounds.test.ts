import { describe, expect, it } from 'vitest';
import { buildingTemplate } from './build';
import { canonicalKinds, statesOf, type States } from '../../../modules/select';

/** No part of a building cell may stray far outside its cell: a bad endpoint draws a long thin sliver across the street (found in S3b). */
describe('building cell bounds', () => {
  it('every vertex of every canonical cell stays within a small margin of the cell (and finite)', () => {
    const M = 0.2, bad: string[] = [];
    for (const k of canonicalKinds()) {
      const s = statesOf(k) as States;
      for (let variant = 0; variant < 3; variant++) for (const seed of [0, 5, 11]) for (const o of [{}, { doorArm: 0, ground: true, work: 15, chimney: 0 }, { doorArm: 1, ground: true, work: 15, garageArm: 2 }, { ground: true, work: 15, doorArm: 2, gable: 0x11 }]) {
        const t = buildingTemplate(s, variant, { seed, ...o });
        for (let i = 0; i < t.pos.length; i += 3) {
          const x = t.pos[i]!, y = t.pos[i + 1]!, z = t.pos[i + 2]!;
          if (!(x > -M && x < 1 + M && y > -M && y < 1 + M && z > -0.3 && z < 6)) { bad.push(`${k} v${variant} s${seed} ${JSON.stringify(o)} tri ${Math.floor(i / 9)} slot ${t.slot[Math.floor(i / 9)]} (${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)})`); break; }
        }
      }
    }
    expect(bad.slice(0, 10)).toEqual([]);
  }, 300_000);
});
