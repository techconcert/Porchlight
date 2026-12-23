import { describe, expect, it } from 'vitest';
import { TWIST_DEAD, createTwist, moved, slop } from './gesture';

const at = (angle: number) => [{ x: -100 * Math.cos(angle), y: -100 * Math.sin(angle) }, { x: 100 * Math.cos(angle), y: 100 * Math.sin(angle) }] as const;

describe('tap slop', () => {
  it('is 6 px for the mouse and 12 px for a finger', () => {
    expect(slop('mouse')).toBe(6);
    expect(slop('touch')).toBe(12);
    expect(moved({ x: 0, y: 0 }, { x: 10, y: 0 }, 'mouse')).toBe(true);
    expect(moved({ x: 0, y: 0 }, { x: 10, y: 0 }, 'touch')).toBe(false);
    expect(moved({ x: 0, y: 0 }, { x: 10, y: 9 }, 'touch')).toBe(true);
  });
});

describe('twist', () => {
  it('ignores a small wobble, then follows the fingers', () => {
    const t = createTwist();
    expect(t.move(...at(0))).toBe(0);
    expect(t.move(...at(TWIST_DEAD / 2))).toBe(0);
    expect(t.move(...at(TWIST_DEAD * 1.5))).toBe(0); // (engages here without a jump)
    expect(t.move(...at(TWIST_DEAD * 1.5 + 0.2))).toBeCloseTo(0.2);
    expect(t.move(...at(TWIST_DEAD * 1.5 + 0.1))).toBeCloseTo(-0.1);
  });
  it('takes the short way round across the half turn', () => {
    const t = createTwist();
    t.move(...at(2.9));
    t.move(...at(3.1));
    expect(t.move(...at(-3.1))).toBeCloseTo(2 * Math.PI - 6.2);
  });
  it('starts again after reset', () => {
    const t = createTwist();
    t.move(...at(0));
    t.move(...at(1));
    t.reset();
    expect(t.move(...at(2))).toBe(0);
  });
});
