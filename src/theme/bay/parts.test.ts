import { describe, expect, it } from 'vitest';
import { doingText, moodOf } from '../../town/life';
import { theme } from '../index';

describe('the Bay fills the sub-kits with today\'s values', () => {
  it('residents: the acts have the moods, sentences and day of Release 8', () => {
    const t = theme(), acts = t.residents.acts;
    expect(acts.map((a) => a.id)).toEqual(['water', 'read', 'tend', 'stroll', 'chat']);
    expect(['water', 'read', 'tend', 'chat'].map((a) => moodOf(a, 12))).toEqual(['drop', 'book', 'flower', 'chat']);
    expect([19.5, 21.4, 21.6, 22].map((h) => moodOf('stroll', h))).toEqual(['note', 'note', 'heart', 'heart']);
    expect(['water', 'read', 'tend', 'stroll', 'chat'].map(doingText)).toEqual(['Watering the pots', 'Reading outside', 'Tending the garden', 'Out for an evening stroll', 'Stopping to chat with a neighbour']);
    expect(acts.map((a) => a.squash)).toEqual([1, 1, 0.7, 1, 1]);
    expect(t.residents.words).toEqual({ home: 'house', work: 'shop' });
    expect(t.residents.day).toEqual({ leaveHome: [7, 9], leaveWork: [16.5, 18] });
  });
  it('mobility: shares sum to 100 and the vehicles park on the ground', () => {
    const v = theme().mobility.vehicles;
    expect(v.reduce((n, k) => n + k.share, 0)).toBe(100);
    expect(v.every((k) => k.parks && k.travelHeight === 0 && k.speed === 1)).toBe(true);
  });
  it('sky and surround mirror the palette', () => {
    const t = theme();
    expect(t.sky.keys).toBe(t.palette.skyKeys);
    expect(t.surround.water).toBe(t.palette.sea);
  });
});
