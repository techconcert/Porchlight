import { describe, expect, it } from 'vitest';
import { SheetHistory, art2x, introFor, isReturning, lastWorld, pickerUrl } from './worlds-flow';

const playable = (id: string) => id === 'bay';
const intro = (search: string, o: { hash?: string; webdriver?: boolean } = {}) => introFor({ search, hash: o.hash ?? '', webdriver: o.webdriver ?? false, playable });

describe('introFor', () => {
  it('a cold load shows the splash and the picker', () => expect(intro('')).toBe('full'));
  it('a playable ?world= skips everything', () => expect(intro('?world=bay')).toBe('none'));
  it('an unknown or coming soon ?world= lands on the picker', () => { expect(intro('?world=kelp')).toBe('picker'); expect(intro('?world=nope')).toBe('picker'); expect(intro('?world=kelp', { webdriver: true })).toBe('picker'); });
  it('automated browsers and island links skip, unless ?intro=1 forces it', () => {
    expect(intro('', { webdriver: true })).toBe('none');
    expect(intro('', { hash: '#i=ABCDEF' })).toBe('none');
    expect(intro('?intro=1', { webdriver: true })).toBe('full');
  });
  it('the Worlds menu entry (?picker=1) shows the picker without the splash', () => expect(intro('?picker=1')).toBe('picker'));
});

describe('returning player', () => {
  const store = (keys: string[]) => ({ length: keys.length, key: (i: number) => keys[i] ?? null, getItem: () => null });
  it('a remembered world or any autosaved town counts', () => {
    expect(isReturning(store([]), null)).toBe(false);
    expect(isReturning(store(['porchlight.sound']), null)).toBe(false);
    expect(isReturning(store([]), 'bay')).toBe(true);
    expect(isReturning(store(['porchlight.bay.town']), null)).toBe(true);
    expect(isReturning(store(['porchlight.town']), null)).toBe(true); // (Release 8 save)
    expect(isReturning(null, null)).toBe(false);
  });
  it('the highlighted world is the last playable one, else the Bay', () => {
    expect(lastWorld('kelp', playable)).toBe('bay');
    expect(lastWorld(null, playable)).toBe('bay');
    expect(lastWorld('oasis', (id) => id === 'oasis')).toBe('oasis');
    expect(lastWorld('bogus', () => true)).toBe('bay');
  });
});

describe('pickerUrl', () => it('keeps only the picker flag and the developer flag', () => {
  expect(pickerUrl('http://x/play/?world=bay&foo=1#i=ABC')).toBe('http://x/play/?picker=1');
  expect(pickerUrl('http://x/?worlds=all&world=bay')).toBe('http://x/?picker=1&worlds=all');
}));

describe('art2x', () => it('names the 2x file beside the 1x one', () => expect(art2x('art/worlds/bay.webp')).toBe('art/worlds/bay@2x.webp')));

describe('SheetHistory (back gesture)', () => {
  const make = () => {
    const stack: unknown[] = [null], log: string[] = [];
    const h = { pushState: (s: unknown) => { stack.push(s); }, back: () => { log.push('back'); stack.pop(); queueMicrotask(() => hist.popped()); }, get state() { return stack[stack.length - 1]; } };
    const hist: SheetHistory = new SheetHistory(h, () => log.push('closed'));
    return { hist, stack, log };
  };
  it('opening pushes an entry; the back gesture closes the sheet', () => {
    const { hist, stack, log } = make();
    hist.show('kelp');
    expect(stack).toHaveLength(2); expect(hist.isOpen).toBe(true);
    stack.pop(); hist.popped(); // (the browser's own back)
    expect(log).toEqual(['closed']); expect(hist.isOpen).toBe(false);
  });
  it('closing by button goes back once, and the popstate closes (a second close in between does nothing)', async () => {
    const { hist, stack, log } = make();
    hist.show('kelp');
    hist.close(); hist.close();
    await Promise.resolve();
    expect(log).toEqual(['back', 'closed']); expect(stack).toHaveLength(1);
    hist.popped(); expect(log).toEqual(['back', 'closed']); // (a later popstate does nothing)
  });
  it('closes directly when the history entry is not ours', () => {
    const { hist, stack, log } = make();
    hist.show('kelp'); stack[stack.length - 1] = null;
    hist.close();
    expect(log).toEqual(['closed']);
  });
});
