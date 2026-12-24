import { afterEach, describe, expect, it, vi } from 'vitest';
import { Clock } from '../sim/clock';
import { createClockPanel } from './clock';

afterEach(() => vi.unstubAllGlobals());

describe('clock panel', () => {
  it('lights the Pause button although the time stands still', () => {
    const made: { title?: string; attrs: Record<string, string> }[] = [];
    vi.stubGlobal('document', {
      createElement: () => {
        const e = { attrs: {} as Record<string, string>, style: { setProperty() {} }, appendChild() {}, addEventListener() {}, setAttribute(k: string, v: string) { e.attrs[k] = v; } };
        made.push(e);
        return e;
      },
    });
    const clock = new Clock(), refresh = createClockPanel({ appendChild() {} } as unknown as HTMLElement, clock);
    const pressed = () => made.filter((e) => e.title).map((e) => e.attrs['aria-pressed']);
    refresh();
    expect(pressed()).toEqual(['false', 'true', 'false']);
    clock.speed = 0;
    refresh();
    expect(pressed()).toEqual(['true', 'false', 'false']);
  });
});
