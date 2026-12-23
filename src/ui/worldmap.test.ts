import { describe, expect, it } from 'vitest';
import { PICKER_WORLDS } from '../theme/registry';
import { GRID, MAP, PLACES, fitMap, step } from './worldmap';

describe('world map (#218)', () => {
  it('every world in the picker has a sentence of at most 60 characters and a place on the map', () => {
    expect([...GRID].sort()).toEqual(PICKER_WORLDS.map((w) => w.id).sort());
    for (const w of PICKER_WORLDS) {
      expect(w.pitch.length, w.id).toBeLessThanOrEqual(60);
      const p = PLACES[w.id as keyof typeof PLACES];
      expect(p, w.id).toBeDefined();
      const pts = 'ellipse' in p.area ? [[p.area.ellipse[0], p.area.ellipse[1]] as const] : p.area;
      for (const [x, y] of [p.label, ...pts]) { expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(MAP.w); expect(y).toBeGreaterThanOrEqual(0); expect(y).toBeLessThanOrEqual(MAP.h); }
    }
  });
  // (label boxes: about 8.5 px a letter plus padding, 44 px tall)
  const sizes = [[1400, 880, 110], [1024, 768, 110], [844, 390, 68], [390, 844, 170], [360, 640, 170]] as const;
  it.each(sizes)('at %i x %i every name is on screen or a swipe away, and no two targets overlap', (vw, vh, panel) => {
    const f = fitMap(vw, vh, panel);
    const boxes = PICKER_WORLDS.map((w) => { const [x, y] = PLACES[w.id as keyof typeof PLACES].label; return { id: w.id, x: f.x + x * f.s, y: f.y + y * f.s, w: w.name.length * 8.5 + 26 }; });
    for (const a of boxes) {
      expect(a.y - 22, a.id).toBeGreaterThanOrEqual(0);
      expect(a.y + 22, a.id).toBeLessThanOrEqual(vh - panel);
      expect(a.x - a.w / 2, a.id).toBeGreaterThanOrEqual(0);
      expect(a.x + a.w / 2, a.id).toBeLessThanOrEqual(f.swipe ? MAP.w * f.s : vw);
      for (const b of boxes) if (a.id < b.id) expect(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= 44, `${a.id} ${b.id}`).toBe(true);
    }
  });
  it('arrows move across the three rows of three and stop at the edges', () => {
    expect(step(0, 'ArrowRight')).toBe(1);
    expect(step(1, 'ArrowDown')).toBe(4);
    expect(step(0, 'ArrowUp')).toBe(0);
    expect(step(8, 'ArrowRight')).toBe(8);
    expect(step(5, 'Home')).toBe(0);
    expect(step(5, 'End')).toBe(8);
  });
});
