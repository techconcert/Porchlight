import { describe, expect, it } from 'vitest';
import { Around } from './around';
import type { SpeciesKit } from '../theme/kits';

const species: SpeciesKit = { count: 1, of: () => 0, day: [{ leaveHome: [7, 9], leaveWork: [16, 18] }], around: { share: 1, graze: ['nibble'], habits: [{ hours: [20, 6], likes: ['glade'], acts: { glade: 'nibble' } }] } };
const walkers = new Map([0, 1, 2].map((key) => [key, { key, home: 0, work: -1, state: 'rest' as const, place: 'home' as const, look: [0, 0, 0] as [number, number, number] }]));

describe('animals out and about (#216)', () => {
  it('are seen only in their species\' hours, which may wrap past midnight', () => {
    const a = new Around();
    Object.assign(a, { places: [{ x: 1, y: 1, dx: 0, dy: 0, kind: 'glade' }], anchors: new Map([[0, [0, 0]]]) });
    a.update(12, 0, walkers, species, () => false);
    expect(a.list).toHaveLength(0);
    a.update(23, 0, walkers, species, () => false);
    expect(a.list.map((e) => [e.act, e.young, e.sc])).toEqual([['nibble', false, 1], ['nibble', false, 1], ['nibble', true, 1]]);
    a.update(12, 0, walkers, species, () => false);
    expect(a.list).toHaveLength(0);
  });
  it('keep off a story prop\'s round: they go in while it has their spot and come back after', () => {
    const a = new Around();
    Object.assign(a, { places: [{ x: 1, y: 1, dx: 0, dy: 0, kind: 'glade' }], anchors: new Map([[0, [0, 0]]]) });
    a.update(23, 0, walkers, species, () => false);
    expect(a.list).toHaveLength(3);
    a.keep = [{ x: 1, y: 1, r: 2.4 }];
    a.update(23, 0, walkers, species, () => false);
    expect(a.list).toHaveLength(0);
    a.keep = [];
    a.update(23, 0, walkers, species, () => false);
    expect(a.list).toHaveLength(3);
  });
});
