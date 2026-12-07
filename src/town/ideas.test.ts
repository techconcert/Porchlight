import { describe, expect, it } from 'vitest';
import { theme } from '../theme';
import { makeRng } from '../grid/rng';
import { IDEAS, PER_SESSION, pickIdeas, type Now } from './ideas';

const tally = { homes: 0, shops: 0, roads: 0, rivers: 0, piers: 0, trees: 0, hills: 0, bridges: 0, painted: 0 };
const quiet: Now = { tally, named: 0, hour: 12, atPier: false, following: false, photo: false };

describe('ideas (#77)', () => {
  it('a session gets three different ones, each with words', () => {
    for (let s = 1; s < 50; s++) {
      const ids = pickIdeas(makeRng(s));
      expect(new Set(ids).size).toBe(PER_SESSION);
      for (const id of ids) expect(theme().keeps.ideas.text[id]).toBeTruthy();
    }
  });

  it('none is done before the player does anything; each is done by doing it', () => {
    for (const done of Object.values(IDEAS)) expect(done(quiet, quiet)).toBe(false);
    const after = (c: Partial<Now>, t: Partial<Now['tally']> = {}): Now => ({ ...quiet, ...c, tally: { ...tally, ...t } });
    expect(IDEAS.grove(quiet, after({}, { trees: 5 }))).toBe(true);
    expect(IDEAS.bridge(quiet, after({}, { bridges: 1 }))).toBe(true);
    expect(IDEAS.pier(quiet, after({}, { piers: 3 }))).toBe(true);
    expect(IDEAS.paint(quiet, after({}, { painted: 1 }))).toBe(true);
    expect(IDEAS.hill(quiet, after({}, { hills: 3 }))).toBe(true);
    expect(IDEAS.name(quiet, after({ named: 1 }))).toBe(true);
    expect(IDEAS.follow(quiet, after({ following: true }))).toBe(true);
    expect(IDEAS.photo(quiet, after({ photo: true }))).toBe(true);
    expect(IDEAS.sunset(quiet, after({ atPier: true, hour: 18.5 }))).toBe(true);
    expect(IDEAS.sunset(quiet, after({ atPier: true, hour: 12 }))).toBe(false);
  });
});
