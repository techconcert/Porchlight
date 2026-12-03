import { describe, expect, it } from 'vitest';
import { palette } from '../theme/default/palette';
import { text } from '../theme/default/text';
import { fitText, gradeParams, islandName, postcardLayout } from './photo-logic';

const measure = (t: string, size: number) => t.length * size * 0.5;

describe('grades', () => {
  it('none is the identity grade', () => {
    const g = gradeParams(palette.grades.none);
    expect(g.tint).toEqual([1, 1, 1]);
    expect([g.sat, g.contrast, g.lift, g.vignette]).toEqual([1, 1, 0, 0]);
  });
  it('golden is warm, soft is flatter, dusk is darker at the edges', () => {
    const golden = gradeParams(palette.grades.golden), soft = gradeParams(palette.grades.soft), dusk = gradeParams(palette.grades.dusk);
    expect(golden.tint[0]).toBeGreaterThan(golden.tint[2]);
    expect(soft.contrast).toBeLessThan(1);
    expect(soft.sat).toBeLessThan(1);
    expect(dusk.vignette).toBeGreaterThan(golden.vignette);
    for (const g of Object.values(palette.grades)) { expect(g.vignette).toBeGreaterThanOrEqual(0); expect(g.vignette).toBeLessThan(0.5); }
  });
});

describe('island name', () => {
  it('is deterministic, uses theme words and varies with the seed', () => {
    const n = text.photo.islandNames;
    expect(islandName(42, n)).toBe(islandName(42, n));
    const names = new Set(Array.from({ length: 60 }, (_, i) => islandName(1000 + i * 7919, n)));
    expect(names.size).toBeGreaterThan(20);
    const [a, b] = islandName(42, n).split(' ');
    expect(n.first).toContain(a);
    expect(n.last).toContain(b);
  });
});

describe('postcard layout', () => {
  const W = 2800, H = 1760;
  it('keeps the photo, the caption and the island name inside the card', () => {
    const p = postcardLayout(W, H, 'Home', 'Marigold Isle', measure);
    expect(p.photo.x + p.photo.w).toBeLessThan(p.width);
    expect(p.photo.y + p.photo.h).toBeLessThan(p.height - p.island.size * 2);
    expect(p.caption!.y).toBeGreaterThan(p.photo.y + p.photo.h);
    expect(p.island.y).toBeGreaterThan(p.caption!.y);
    expect(p.island.y).toBeLessThan(p.height);
    expect(p.caption!.text).toBe('Home');
  });
  it('shrinks then cuts a long caption to one line that fits', () => {
    const long = 'A very long caption '.repeat(12);
    const p = postcardLayout(W, H, long, 'Marigold Isle', measure);
    expect(measure(p.caption!.text, p.caption!.size)).toBeLessThanOrEqual(p.width - 4 * p.photo.x);
    expect(p.caption!.text.endsWith('…')).toBe(true);
    expect(p.caption!.size).toBeGreaterThan(0);
  });
  it('without a caption the island name stands alone, larger', () => {
    const a = postcardLayout(W, H, '   ', 'Marigold Isle', measure), b = postcardLayout(W, H, 'Hi', 'Marigold Isle', measure);
    expect(a.caption).toBeNull();
    expect(a.island.size).toBeGreaterThan(b.island.size);
  });
  it('fitText leaves short text alone', () => { expect(fitText('abc', 10, 100, measure)).toBe('abc'); });
});
