import { afterEach, describe, expect, it } from 'vitest';
import { setTheme, theme } from '../theme';
import type { ActDef } from '../theme/kits';
import { doingText, moodOf } from './life';
import { Outdoors, outHour } from './outdoors';

const bay = theme();
afterEach(() => setTheme(bay));
const sketch: ActDef = { id: 'sketch', hours: [[6, 8]], mood: () => 'note', doing: 'Sketching the harbour', squash: 0.5, at: { terrace: () => true }, prop: () => undefined };
const res = new Map([[1, { key: 1, home: 5, state: 'rest' as const, place: 'home' as const, look: [0, 0, 0] as [number, number, number] }]]);

describe('theme acts (R9-TS-08)', () => {
  it('an act added by the theme is picked at its spot in its hours, with its pose, mood and sentence', () => {
    setTheme({ ...bay, residents: { ...bay.residents, acts: [sketch, ...bay.residents.acts] } });
    expect(outHour(7)).toBe(true); // the sketch window opens the day
    const o = new Outdoors();
    o.setSpots([{ home: 5, kind: 'terrace', x: 0, y: 0, z: 1, dx: 0, dy: 1 }]);
    o.update(7, 0.1, res);
    expect(o.outings.map((x) => [x.kind, x.squash])).toEqual([['sketch', 0.5]]);
    expect(doingText('sketch')).toBe('Sketching the harbour');
    expect(moodOf('sketch', 7)).toBe('note');
  });
  it('outside its hours the act is not chosen; the Bay has no such act', () => {
    setTheme({ ...bay, residents: { ...bay.residents, acts: [sketch, ...bay.residents.acts] } });
    const o = new Outdoors();
    o.setSpots([{ home: 5, kind: 'terrace', x: 0, y: 0, z: 1, dx: 0, dy: 1 }]);
    o.update(10, 0.1, res);
    expect(o.outings.map((x) => x.kind)).not.toContain('sketch');
    expect(bay.residents.acts.some((a) => a.id === 'sketch')).toBe(false);
    setTheme(bay);
    expect(outHour(7)).toBe(false);
  });
});
