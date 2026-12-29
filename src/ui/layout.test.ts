import { expect, it, vi } from 'vitest';

vi.mock('./layout.css', () => ({}));
import { nearestClear } from './layout';

// A phone held sideways: the tools in a column at the left, the swatches at the right, the clock over them.
const panels = (w: number, h: number) => [{ left: 8, top: 16, right: 132, bottom: h - 16 }, { left: w - 148, top: 68, right: w - 8, bottom: h - 8 }, { left: w - 262, top: 8, right: w - 8, bottom: 60 }];

it('keeps a label between the side panels of a phone held sideways', () => {
  for (const [w, h] of [[568, 320], [640, 360], [667, 375], [844, 390]] as const) for (const x of [0, 80, 300, w - 60]) for (const y of [8, 68, 200, h - 20]) {
    const [u, v] = nearestClear(x, y, 260, 52, panels(w, h), w, h)!;
    for (const b of panels(w, h)) expect(u + 260 <= b.left || u >= b.right || v + 52 <= b.top || v >= b.bottom).toBe(true);
    expect(u >= 0 && v >= 0 && u + 260 <= w && v + 52 <= h).toBe(true);
  }
});

it('leaves a label that is already clear where it is', () => {
  expect(nearestClear(200, 150, 180, 40, panels(667, 375), 667, 375)).toEqual([200, 150]);
});

it('finds the only strip left, and says so when there is none', () => {
  expect(nearestClear(100, 100, 100, 40, [{ left: 0, top: 60, right: 400, bottom: 400 }], 400, 400)).toEqual([100, 12]);
  expect(nearestClear(100, 100, 100, 40, [{ left: 0, top: 0, right: 400, bottom: 400 }], 400, 400)).toBeNull();
});
