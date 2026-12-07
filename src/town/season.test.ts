import { describe, expect, it } from 'vitest';
import { SEASON_DAYS, seasonAt } from './season';
import { theme } from '../theme';

describe('seasons (R7 #84)', () => {
  it('auto starts in summer and goes round the year; a pick holds', () => {
    expect([0, 1, 2, 3, 4].map((i) => seasonAt('auto', i * SEASON_DAYS))).toEqual(['summer', 'autumn', 'winter', 'spring', 'summer']);
    expect(seasonAt('winter', 0)).toBe('winter');
  });
  it('summer is the everyday look: no recolouring, no snow, the usual coats', () => {
    const s = theme().ambience.seasons.summer;
    expect([s.grassK, s.leafK, s.blossom, s.snow, s.coats]).toEqual([0, 0, 0, 0, null]);
  });
});
