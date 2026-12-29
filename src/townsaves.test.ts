import { describe, expect, it } from 'vitest';
import { migrateLegacy } from './saves';
import { createTownSaves, MAX_SAVE_NAME } from './townsaves';
import { isReturning } from './ui/worlds-flow';

const fake = () => {
  const m = new Map<string, string>(), s = {
    full: false,
    get length() { return m.size; },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => { if (s.full) throw new Error('QuotaExceededError'); m.set(k, v); },
    removeItem: (k: string) => void m.delete(k),
  };
  return { m, s };
};
const town = (time: number, code = 'ABC', world: 'bay' | 'kelp' = 'bay') => ({ world, code, time, thumb: 'data:image/jpeg;base64,x' });

describe('town saves', () => {
  it('saves under one key each and lists all worlds newest first', () => {
    const { m, s } = fake(), t = createTownSaves(s);
    const a = t.add(town(1000))!, b = t.add(town(3000, 'B', 'kelp'))!, c = t.add(town(2000))!;
    expect([...m.keys()]).toEqual([a, b, c].map((id) => `porchlight.save.${id}`));
    expect(JSON.parse(m.get(`porchlight.save.${a}`)!)).toMatchObject({ v: 1, world: 'bay', code: 'ABC', time: 1000, name: '' });
    expect(t.list().map((e) => e.id)).toEqual([b, c, a]);
  });
  it('updates, renames and deletes', () => {
    const t = createTownSaves(fake().s), id = t.add(town(1))!;
    expect(t.rename(id, `  ${'n'.repeat(60)} `)).toBe(true);
    expect(t.get(id)!.name).toHaveLength(MAX_SAVE_NAME);
    expect(t.update(id, { code: 'NEW', time: 5, thumb: '' })).toBe(true);
    expect(t.get(id)).toMatchObject({ code: 'NEW', time: 5, name: 'n'.repeat(MAX_SAVE_NAME) });
    expect(t.rename(id, '')).toBe(true);
    expect(t.get(id)!.name).toBe('');
    t.remove(id);
    expect(t.list()).toEqual([]);
    expect(t.update(id, { code: 'x', time: 1, thumb: '' })).toBe(false); // (a deleted save does not come back)
  });
  it('lists a damaged entry last, without hiding the others', () => {
    const { m, s } = fake(), t = createTownSaves(s), id = t.add(town(1))!;
    m.set('porchlight.save.junk', '{not json');
    m.set('porchlight.save.future', JSON.stringify({ v: 2, ...town(9), name: '' }));
    m.set('porchlight.save.nowhere', JSON.stringify({ v: 1, ...town(9), world: 'atlantis', name: '' }));
    const list = t.list();
    expect(list[0]!.id).toBe(id);
    expect(list.slice(1).every((e) => 'broken' in e)).toBe(true);
    expect(list).toHaveLength(4);
    t.remove('junk');
    expect(t.list()).toHaveLength(3);
  });
  it('full storage fails cleanly and keeps what was there', () => {
    const { s } = fake(), t = createTownSaves(s), id = t.add(town(1))!;
    s.full = true;
    expect(t.add(town(2))).toBeNull();
    expect(t.update(id, { code: 'NEW', time: 2, thumb: '' })).toBe(false);
    expect(t.rename(id, 'x')).toBe(false);
    expect(t.list()).toEqual([{ id, name: '', ...town(1) }]);
    expect(createTownSaves(null).add(town(1))).toBeNull();
    expect(createTownSaves(null).list()).toEqual([]);
  });
  it('remembers per world which save the town came from, while that save exists', () => {
    const t = createTownSaves(fake().s), bay = t.add(town(1))!, kelp = t.add(town(2, 'K', 'kelp'))!;
    t.link('bay', bay); t.link('kelp', kelp);
    expect([t.linked('bay')?.id, t.linked('kelp')?.id]).toEqual([bay, kelp]);
    t.link('bay', null);
    expect(t.linked('bay')).toBeNull();
    t.remove(kelp);
    expect(t.linked('kelp')).toBeNull();
  });
  it('its keys confuse neither the Release 8 migration nor the returning-player check', () => {
    const { m, s } = fake(), t = createTownSaves(s);
    t.add(town(1));
    const before = [...m.keys()];
    migrateLegacy(s);
    expect([...m.keys()]).toEqual(before);
    expect(isReturning(s, null)).toBe(false);
  });
});
