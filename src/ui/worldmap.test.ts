import { describe, expect, it } from 'vitest';
import { PICKER_WORLDS } from '../theme/registry';
import { GRID, PICTURES, fitMap, pickPicture, step } from './worldmap';

describe('world map (#218)', () => {
  it('every world in the picker has a sentence of at most 60 characters and a place on every picture', () => {
    expect([...GRID].sort()).toEqual(PICKER_WORLDS.map((w) => w.id).sort());
    for (const w of PICKER_WORLDS) expect(w.pitch.length, w.id).toBeLessThanOrEqual(60);
    for (const pic of PICTURES) for (const w of PICKER_WORLDS) {
      const p = pic.places[w.id as keyof typeof pic.places];
      expect(p, w.id).toBeDefined();
      for (const [x, y] of [p.label, ...p.area]) { expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(pic.w); expect(y).toBeGreaterThanOrEqual(0); expect(y).toBeLessThanOrEqual(pic.h); }
    }
  });
  it('the picture follows the window\'s shape', () => {
    for (const [vw, vh] of [[360, 640], [390, 844], [768, 1024]] as const) expect(pickPicture(vw, vh).w).toBe(1080);
    for (const [vw, vh] of [[844, 390], [1024, 768], [1400, 880]] as const) expect(pickPicture(vw, vh).w).toBe(1920);
  });
  // (label boxes: about 8.5 px a letter plus padding, 7 px in portrait, 44 px tall; panel and title heights as measured)
  const sizes = [[2560, 1080, 110], [1400, 880, 110], [1024, 768, 110], [932, 430, 56], [874, 402, 56], [844, 390, 56], [667, 375, 56], [800, 800, 110], [768, 1024, 110], [390, 844, 160], [360, 640, 160]] as const;
  it.each(sizes)('at %i x %i every name is on screen above the panel, and no two targets overlap', (vw, vh, panel) => {
    const pic = pickPicture(vw, vh), tall = pic.h > pic.w;
    const wide = GRID.map((id) => PICKER_WORLDS.find((w) => w.id === id)!.name.length * (tall ? 7 : 8.5) + (tall ? 14 : 26));
    const f = fitMap(pic, vw, vh, panel, wide.map((w) => w / 2), [190, vh < 480 ? 48 : 60]);
    expect(f.x - pic.off[0] * f.s, 'painting at the left').toBeLessThanOrEqual(0.5);
    expect(f.y - pic.off[1] * f.s, 'at the top').toBeLessThanOrEqual(0.5);
    expect(f.x + (pic.full[0] - pic.off[0]) * f.s, 'at the right').toBeGreaterThanOrEqual(vw - 0.5);
    expect(f.y + (pic.full[1] - pic.off[1]) * f.s, 'at the bottom').toBeGreaterThanOrEqual(vh - 0.5);
    if (vw !== vh) expect(f.y + pic.keep[1] * f.s, 'the floating worlds are cut off at the top').toBeGreaterThanOrEqual(-1);
    const boxes = GRID.map((id, i) => { const [x, y] = pic.places[id].label; return { id, x: f.x + x * f.s, y: f.y + y * f.s, w: Math.max(44, wide[i]!) }; });
    for (const a of boxes) {
      expect(a.y - 22, a.id).toBeGreaterThanOrEqual(0);
      expect(a.y + 22, a.id).toBeLessThanOrEqual(vh - panel);
      expect(a.x - a.w / 2, a.id).toBeGreaterThanOrEqual(0);
      expect(a.x + a.w / 2, a.id).toBeLessThanOrEqual(vw);
      expect(a.x - a.w / 2 >= 190 || a.y - 22 >= (vh < 480 ? 48 : 60), `${a.id} under the title`).toBe(true);
      for (const b of boxes) if (a.id < b.id) expect(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= 44, `${a.id} ${b.id}`).toBe(true);
    }
  });
  it.each([[932, 430], [874, 402], [844, 390]] as const)('on a phone held sideways (%i x %i) no land is cut off at the top', (vw, vh) => {
    const pic = pickPicture(vw, vh), f = fitMap(pic, vw, vh, 56, GRID.map(() => 55), [190, 48]);
    for (const id of GRID) for (const [, y] of pic.places[id].area) expect(f.y + y * f.s, id).toBeGreaterThanOrEqual(0);
    expect(f.y + pic.h * f.s).toBeLessThanOrEqual(vh + 0.5);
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
