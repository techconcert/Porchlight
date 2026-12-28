import { describe, expect, it } from 'vitest';
import { setTheme } from '..';
import { hearthmoorTheme } from '.';
import { SLOT } from '../../modules/kit';
import { building } from './kit';

describe('keep tops under the shell roof', () => {
  // A keep corner's deck carries a little slate pyramid. Where the town lays a shell roof over the deck, its tip stuck out of the slates as a spike.
  const top = (terr: number) => {
    setTheme(hearthmoorTheme);
    const t = building([1, 1, 1, 1], 0, { tall: { tower: 0, keep: 15 }, terr });
    let z = -Infinity; // highest roof-coloured point at a corner vertex (the pyramid's apex)
    for (let i = 0; i < t.slot.length * 3; i++) {
      const x = t.pos[i * 3]!, y = t.pos[i * 3 + 1]!, s = t.slot[(i / 3) | 0]!;
      if (s >= SLOT.ROOF && s < SLOT.ROOF + 4 && Math.min(x, 1 - x) < 0.02 && Math.min(y, 1 - y) < 0.02) z = Math.max(z, t.pos[i * 3 + 2]!);
    }
    return z;
  };
  it('draws no pyramid under a shell roof', () => expect(top(0)).toBeLessThan(0.05));
  it('keeps it on a real deck', () => expect(top(15)).toBeGreaterThan(0.4));
});
