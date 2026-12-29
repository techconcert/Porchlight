import { describe, expect, it } from 'vitest';
import { createBackStack } from './back';

function setup() {
  const entries: unknown[] = [null], queue: (() => void)[] = [];
  let pendingBack = false;
  const h = { pushState: (s: unknown) => void entries.push(s), back: () => { pendingBack = true; }, get state() { return entries[entries.length - 1]; } };
  const stack = createBackStack(() => h, (f) => queue.push(f));
  const run = () => { while (queue.length) queue.shift()!(); if (pendingBack) { pendingBack = false; entries.pop(); stack.popped(); } };
  const userBack = () => { entries.pop(); stack.popped(); run(); };
  const open = (id: string, log: string[]) => stack.open(id, () => { log.push(id); stack.closed(id); });
  return { entries, stack, run, userBack, open };
}

describe('back stack', () => {
  it('back closes the topmost layer only, and leaves no entry behind', () => {
    const s = setup(), log: string[] = [];
    s.open('sheet', log); s.run();
    s.open('follow', log); s.run();
    expect(s.entries.length).toBe(2);
    s.userBack();
    expect(log).toEqual(['follow']);
    expect(s.entries.length).toBe(2);
    s.userBack();
    expect(log).toEqual(['follow', 'sheet']);
    expect(s.entries.length).toBe(1);
  });
  it('closing by a button removes the entry', () => {
    const s = setup();
    s.open('menu', []); s.run();
    s.stack.closed('menu'); s.run();
    expect(s.entries.length).toBe(1);
  });
  it('swapping one layer for another in the same tap keeps one entry', () => {
    const s = setup(), log: string[] = [];
    s.open('menu', log); s.run();
    s.stack.closed('menu'); s.open('sheet', log); s.run();
    expect(s.entries.length).toBe(2);
    s.userBack();
    expect(log).toEqual(['sheet']);
  });
  it('leaving the page goes only after our entry is gone, and no later back() follows to abort it', () => {
    const s = setup(), went: number[] = [];
    s.open('sheet', []); s.run();
    s.stack.leave(() => went.push(s.entries.length));
    s.stack.closed('sheet'); // (the sheet closes right after, as after a load)
    expect(went).toEqual([]);
    s.run();
    expect(went).toEqual([1]);
    expect(s.entries.length).toBe(1);
  });
  it('leaving with nothing open goes at once', () => {
    const s = setup(), went: number[] = [];
    s.stack.leave(() => went.push(1));
    expect(went).toEqual([1]);
  });
});
