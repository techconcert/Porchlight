import { describe, expect, it } from 'vitest';
import { MAX_PAGES, MOVED_SHOWN, pageOf, parsePages, type Moment, type Page } from './book';
import type { Tally } from './tally';

const zero: Tally = { homes: 0, shops: 0, roads: 0, rivers: 0, piers: 0, trees: 0, hills: 0, bridges: 0, painted: 0 };
const at = (t: Partial<Tally>, residents: number[] = [], names: string[] = []): Moment => ({ tally: { ...zero, ...t }, residents, names });

describe('memory book (#78)', () => {
  it('a page lists what was added, who moved in and what was named', () => {
    const p = pageOf(at({ homes: 2, roads: 9 }, [1, 2], ['Old']), at({ homes: 7, roads: 4, trees: 1 }, [1, 2, 3, 4, 5, 6, 7, 8], ['Old', 'New']), 3, 'Honey Cove', (k) => `r${k}`);
    expect(p.built).toEqual([['homes', 5], ['trees', 1]]);
    expect(p.movedIn).toEqual(['r3', 'r4', 'r5', 'r6']);
    expect(p.more).toBe(6 - MOVED_SHOWN);
    expect(p.named).toEqual(['New']);
  });

  it('residents who only got new ids are not new neighbours', () => {
    expect(pageOf(at({}, [1, 2]), at({}, [31, 32]), 1, 'x', String).movedIn).toEqual([]);
  });

  it('reads back stored pages and drops anything else', () => {
    const good: Page = { week: 1, island: 'Honey Cove', image: 'data:image/jpeg;base64,AAAA', movedIn: ['a'], more: 0, named: [], built: [['homes', 1]] };
    expect(parsePages(JSON.stringify([good]))).toEqual([good]);
    const bad = [{ ...good, image: 'https://example.org/x.jpg' }, { ...good, image: 'data:text/html,<x>' }, { ...good, built: [['gold', 1]] }, { ...good, week: -1 }, null, 5];
    expect(parsePages(JSON.stringify(bad))).toEqual([]);
    expect(parsePages('{')).toEqual([]);
    expect(parsePages(null)).toEqual([]);
    expect(parsePages(JSON.stringify(Array.from({ length: 40 }, () => good)))).toHaveLength(MAX_PAGES);
  });
});
