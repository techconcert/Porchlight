import { describe, expect, it } from 'vitest';
import { theme } from '../theme';
import type { Building } from './buildings';
import type { Pedestrians, Walker } from './walkers';
import { NAME_MAX, cleanName, entryOf, pruneEntries, setEntry, storyOf } from './names';

const b = (vertices: number[], id = vertices[0]!, kind: Building['kind'] = 'home') => ({ id, kind, vertices, floors: 1, cells: 1, capacity: 2, door: null, garage: null }) as Building;

describe('house names (#74)', () => {
  it('cleans a name: control and override characters go, spaces collapse, length is capped, markup stays plain text', () => {
    expect(cleanName('  Rose\u0000\n  Cottage‮ ')).toBe('Rose Cottage');
    expect(cleanName('x'.repeat(100))).toHaveLength(NAME_MAX);
    expect([...cleanName('🏡'.repeat(100))]).toHaveLength(NAME_MAX);
    expect(cleanName('<img src=x>')).toBe('<img src=x>');
    expect(cleanName(' ​\t ')).toBe('');
  });

  it('keeps one entry per building, on its lowest vertex, and forgets it when the floors go', () => {
    const m = new Map<number, string>([[7, 'old'], [4, 'older']]);
    expect(entryOf(b([7, 4, 9]), m)).toBe(4);
    setEntry(b([7, 4, 9]), m, 'new');
    expect([...m]).toEqual([[4, 'new']]);
    pruneEntries({ floors: () => 1 }, m);
    expect(m.size).toBe(1);
    pruneEntries({ floors: () => 0 }, m);
    expect(m.size).toBe(0);
    setEntry(b([2]), m, undefined);
    expect(m.size).toBe(0);
  });

  it('tells one line about a resident from their routine', () => {
    const t = theme().keeps.tags;
    const w = { key: 160, home: 10, work: 20, schedule: [{ hour: 8, place: 'work' }, { hour: 17, place: 'home' }] } as Walker;
    const peds = (act: string) => ({ walkers: new Map([[w.key, w]]), act: () => act }) as unknown as Pedestrians;
    expect(storyOf(peds('at-home'), b([10]), 6)).toMatch(/leaves for work around 8:00$/);
    expect(storyOf(peds('at-home'), b([10]), 21)).toMatch(/home for the evening$/);
    expect(storyOf(peds('at-work'), b([10]), 12)).toMatch(/until about 17:00$/);
    expect(storyOf(peds('water'), b([10]), 12)).toMatch(/watering the pots$/);
    expect(storyOf(peds('at-home'), b([11]), 12)).toBe(t.nobody);
  });
});
