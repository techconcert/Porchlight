import { describe, expect, it } from 'vitest';
import { createTownSaves } from './townsaves';
import { keepUnread, rescueUnread } from './unread';

const memory = (full = false) => {
  const m = new Map<string, string>();
  return { m, store: { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { if (full) throw new Error('full'); m.set(k, v); }, removeItem: (k: string) => { m.delete(k); }, key: (i: number) => [...m.keys()][i] ?? null, get length() { return m.size; } } };
};

describe('autosaves that could not be read', () => {
  it('keeps every copy, never one over another', () => {
    const { m, store } = memory();
    expect(keepUnread('cloudrest', 'AAA', store)).toBe(true);
    expect(keepUnread('cloudrest', 'BBB', store)).toBe(true);
    expect(keepUnread('cloudrest', 'AAA', store)).toBe(true);
    expect([...m]).toEqual([['porchlight.cloudrest.town.unread', 'AAA'], ['porchlight.cloudrest.town.unread2', 'BBB']]);
  });
  it('says so when no copy can be made', () => {
    expect(keepUnread('bay', 'AAA', memory(true).store)).toBe(false);
    expect(keepUnread('bay', 'AAA', null)).toBe(false);
  });
  it('moves what can be read now into My towns, and leaves the rest', async () => {
    const { m, store } = memory();
    keepUnread('bay', 'GOOD', store);
    keepUnread('bay', 'BAD', store);
    await rescueUnread('bay', async (c) => c === 'GOOD', store);
    expect(createTownSaves(store).list().map((e) => ('code' in e ? e.code : ''))).toEqual(['GOOD']);
    expect(m.has('porchlight.bay.town.unread')).toBe(false);
    expect(m.get('porchlight.bay.town.unread2')).toBe('BAD');
  });
});
