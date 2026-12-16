import { afterEach, describe, expect, it } from 'vitest';
import { setActiveWorld } from './theme/registry';
import { routeCode, worldDetail } from './theme/boot';
import { slot, migrateLegacy } from './saves';
import { loadCollection, saveCollection } from './town/finds';
import { parsePages } from './town/book';

/** A localStorage stand-in that can be told to refuse writes. */
class Mem {
  m = new Map<string, string>();
  full = false;
  get length() { return this.m.size; }
  key(i: number) { return [...this.m.keys()][i] ?? null; }
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { if (this.full) throw new Error('quota'); this.m.set(k, v); }
  removeItem(k: string) { this.m.delete(k); }
}
afterEach(() => setActiveWorld('bay'));

/** An Island code the Release 8 autosave wrote (generated, seed 1: see town/islandcode.world.test.ts). */
const R8_SAVE = 'JAAAABAADD';
const R8_BOOK = JSON.stringify([{ week: 1, island: 'Marigold Isle', image: '', movedIn: ['Odette Marlow'], more: 0, named: [], built: [['homes', 3]] }]);

function r8Storage(): Mem {
  const s = new Mem();
  s.setItem('porchlight.town', R8_SAVE);
  s.setItem('porchlight.book', R8_BOOK);
  s.setItem('porchlight.ideas', 'off');
  s.setItem('porchlight.finds.77', JSON.stringify({ shell: 2, heron: 1 }));
  s.setItem('porchlight.sound', 'off');
  s.setItem('porchlight.weather', 'rain');
  s.setItem('porchlight.world', 'bay');
  return s;
}

describe('saves per world (R9-TS-13)', () => {
  it('keys are per world', () => {
    expect(slot('town')).toBe('porchlight.bay.town');
    expect(slot('book', 'kelp')).toBe('porchlight.kelp.book');
    setActiveWorld('kelp');
    expect(slot('finds.5')).toBe('porchlight.kelp.finds.5');
  });
  it('the Release 8 save, book, ideas and finds appear in the Bay after migration; global settings stay put', () => {
    const s = r8Storage();
    migrateLegacy(s);
    expect(s.getItem(slot('town', 'bay'))).toBe(R8_SAVE);
    expect(parsePages(s.getItem(slot('book', 'bay'))).length).toBe(1);
    expect(s.getItem(slot('ideas', 'bay'))).toBe('off');
    expect(loadCollection(77, s)).toMatchObject({ shell: 2, heron: 1 }); // (read the way the game reads it)
    for (const k of ['porchlight.town', 'porchlight.book', 'porchlight.ideas', 'porchlight.finds.77']) expect(s.getItem(k)).toBeNull();
    expect(['porchlight.sound', 'porchlight.weather', 'porchlight.world'].map((k) => s.getItem(k))).toEqual(['off', 'rain', 'bay']);
  });
  it('other worlds start empty and write their own slots', () => {
    const s = r8Storage();
    migrateLegacy(s);
    setActiveWorld('kelp');
    expect(loadCollection(77, s)).toMatchObject({ shell: 0 });
    saveCollection(77, { ...loadCollection(77, s), shell: 4 }, s);
    expect(s.getItem('porchlight.kelp.finds.77')).toContain('4');
    expect(loadCollection(77, s)).toMatchObject({ shell: 4 });
    setActiveWorld('bay');
    expect(loadCollection(77, s)).toMatchObject({ shell: 2 });
    expect(s.getItem(slot('town', 'kelp'))).toBeNull();
  });
  it('is idempotent and never overwrites or loses anything', () => {
    const s = r8Storage();
    migrateLegacy(s);
    const after = JSON.stringify([...s.m]);
    migrateLegacy(s);
    expect(JSON.stringify([...s.m])).toBe(after);
    // The Bay already holds a different save (a newer one): the old key is kept untouched.
    const t = r8Storage();
    t.setItem(slot('town', 'bay'), 'NEWER');
    migrateLegacy(t);
    expect(t.getItem(slot('town', 'bay'))).toBe('NEWER');
    expect(t.getItem('porchlight.town')).toBe(R8_SAVE);
    expect(t.getItem(slot('book', 'bay'))).toBe(R8_BOOK);
  });
  it('full or blocked storage changes nothing', () => {
    const s = r8Storage();
    s.full = true;
    migrateLegacy(s);
    expect(s.getItem('porchlight.town')).toBe(R8_SAVE);
    expect(s.getItem(slot('town', 'bay'))).toBeNull();
    migrateLegacy(null);
  });
  it('a code of another world: a playable one reloads into it, anything else opens its detail sheet', () => {
    expect(routeCode('proof', '')).toBe('detail'); // (a developer world is not playable without ?worlds=all)
    expect(routeCode('kelp', '')).toBe('switch'); // (released in Release 13)
    expect(routeCode('bay', '')).toBe('switch');
    expect(routeCode('bay', '?world=bay')).toBe('detail'); // (this page is on that world already: never loop)
    const shown: string[] = [];
    const was = worldDetail.show;
    worldDetail.show = (id) => shown.push(id);
    worldDetail.show('kelp');
    worldDetail.show = was;
    expect(shown).toEqual(['kelp']);
  });
});
