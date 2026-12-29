import { afterEach, describe, expect, it, vi } from 'vitest';
import { readStore, storage, writeStore } from './storage';
import { createQuality } from './render/quality';

const refuse = () => { throw new DOMException('no', 'SecurityError'); };

afterEach(() => {
  delete (globalThis as { localStorage?: unknown }).localStorage;
  vi.unstubAllGlobals();
});

describe('storage that refuses', () => {
  it('blocked: naming the store throws, and nothing else does', () => {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: refuse });
    expect(storage()).toBeNull();
    expect(readStore('a')).toBeNull();
    expect(writeStore('a', 'b')).toBe(false);
    expect(writeStore('a', null)).toBe(false);
  });
  it('full: reads work, a write says it failed', () => {
    vi.stubGlobal('localStorage', { getItem: () => 'kept', setItem: refuse, removeItem: () => {} });
    expect(readStore('a')).toBe('kept');
    expect(writeStore('a', 'b')).toBe(false);
  });
  it('a picked quality still applies for the session', () => {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: refuse });
    vi.stubGlobal('navigator', { webdriver: false });
    vi.stubGlobal('screen', { width: 1200, height: 800 });
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const applied: number[] = [];
    const q = createQuality((l) => applied.push(l.shadow), 16, '');
    expect(q.choice).toBe('auto');
    q.cycle(); q.cycle(); q.cycle();
    expect(q.choice).toBe('low');
    expect(applied.at(-1)).toBe(1024);
  });
});
