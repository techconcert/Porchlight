import { describe, expect, it } from 'vitest';
import { upRuns } from './shadowlod';

describe('upRuns', () => {
  // two level faces looking up, a wall between them, a face looking down, a steep roof
  const up = [0, 0, 0, 0, 0, 1, 1, 0, 0], wall = [0, 0, 0, 1, 0, 0, 0, 1, 0], down = [0, 0, 0, 1, 0, 0, 0, 0, 1], roof = [0, 0, 0, 0, 0.5, 1, 1, 0, 0];
  const pos = [...up, ...wall, ...up, ...up, ...down, ...roof];
  it('parts the level faces looking up from all others, in order', () => {
    expect(upRuns(pos, 0, 18)).toEqual({ up: [[0, 3], [6, 12]], rest: [[3, 6], [12, 18]] });
  });
  it('keeps to the stretch it is given', () => {
    expect(upRuns(pos, 3, 9)).toEqual({ up: [[6, 9]], rest: [[3, 6]] });
  });
});
