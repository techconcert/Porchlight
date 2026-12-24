import { describe, expect, it, vi } from 'vitest';
import { createLifecycle } from './lifecycle';
import { mirrorStorage, type NativeStore } from './mirror';

class Fake {
  m = new Map<string, string>();
  get length() { return this.m.size; }
  key(i: number) { return [...this.m.keys()][i] ?? null; }
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { this.m.set(k, v); }
  removeItem(k: string) { this.m.delete(k); }
  clear() { this.m.clear(); }
}
const native = (init: Record<string, string> = {}) => {
  const m = new Map(Object.entries(init));
  const s: NativeStore = { keys: async () => ({ keys: [...m.keys()] }), get: async ({ key }) => ({ value: m.get(key) ?? null }), set: async ({ key, value }) => void m.set(key, value), remove: async ({ key }) => void m.delete(key) };
  return { m, s };
};
/** A store and its own prototype, like localStorage and Storage.prototype. */
const web = () => { class S extends Fake {} S.prototype.setItem = Fake.prototype.setItem; S.prototype.removeItem = Fake.prototype.removeItem; return { proto: S.prototype, store: new S() as unknown as Storage, other: new S() }; };

describe('save mirror', () => {
  it('restores a town the phone cleared, and native wins over a stale copy', async () => {
    const { proto, store } = web(), n = native({ 'porchlight.bay.town': 'new', 'porchlight.sound': 'off' });
    store.setItem('porchlight.bay.town', 'old');
    await mirrorStorage(proto, store, n.s);
    expect(store.getItem('porchlight.bay.town')).toBe('new');
    expect(store.getItem('porchlight.sound')).toBe('off');
  });
  it('copies up what only the page has, and mirrors writes and removes', async () => {
    const { proto, store, other } = web(), n = native();
    store.setItem('porchlight.bay.book', 'b');
    store.setItem('elsewhere', 'x');
    await mirrorStorage(proto, store, n.s);
    expect([...n.m]).toEqual([['porchlight.bay.book', 'b']]);
    store.setItem('porchlight.bay.town', 't');
    store.removeItem('porchlight.bay.book');
    other.setItem('porchlight.session', 's'); // (another store sharing the prototype, like sessionStorage)
    expect([...n.m]).toEqual([['porchlight.bay.town', 't']]);
    expect(store.getItem('porchlight.bay.town')).toBe('t');
  });
  it('a broken native store never stops the game', async () => {
    const { proto, store } = web(), n = native(), no = () => Promise.reject(new Error('no'));
    await mirrorStorage(proto, store, { ...n.s, keys: no, set: no });
    store.setItem('porchlight.bay.town', 't');
    expect(store.getItem('porchlight.bay.town')).toBe('t');
  });
});

describe('lifecycle', () => {
  it('pauses and resumes once each', () => {
    const life = createLifecycle(), pause = vi.fn(), resume = vi.fn();
    life.attach({ pause, resume });
    life.active(true);
    life.active(false); life.active(false);
    expect(life.held).toBe(true);
    life.active(true);
    expect([pause.mock.calls.length, resume.mock.calls.length, life.held]).toEqual([1, 1, false]);
  });
  it('a game that starts in the background starts paused', () => {
    const life = createLifecycle(), pause = vi.fn();
    life.active(false);
    life.attach({ pause, resume: () => {} });
    expect(pause).toHaveBeenCalledOnce();
  });
});
