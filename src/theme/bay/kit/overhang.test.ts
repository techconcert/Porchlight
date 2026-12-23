import { describe, expect, it } from 'vitest';
import { buildingTemplate, groundTemplate, SLOT } from './build';
import { FLOOR_HEIGHT } from '../../../config';
import type { States } from '../../../modules/select';
import { setShells } from './roof2';

setShells(false); // (these check the per-cell templates the other worlds draw)

type Seg = [number, number, number, number];
const onSeg = (x: number, y: number, [ax, ay, bx, by]: Seg) => {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1e-12, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2));
  return Math.hypot(ax + t * dx - x, ay + t * dy - y) < 1e-4;
};

/**
 * Ground beside water ends at a bank: every free edge of a meadow top (an edge no other meadow triangle shares, off the cell border) lies on the
 * top edge of a stone bank wall. A meadow edge without one is raw ground hanging over the water with nothing to hold it.
 */
describe('ground ends at a stone bank over water', () => {
  it('every free meadow edge is walled, for all ground cells without roads', () => {
    const bad: string[] = [];
    for (let code = 0; code < 625; code++) {
      const s = [code % 5, Math.floor(code / 5) % 5, Math.floor(code / 25) % 5, Math.floor(code / 125) % 5] as [number, number, number, number];
      if (s.some((x) => x === 2 || x === 4) || !s.includes(3)) continue;
      const { pos, slot } = groundTemplate(s, 0, 0);
      const key = (x: number, y: number) => `${Math.round(x * 1e4)},${Math.round(y * 1e4)}`;
      const count = new Map<string, Seg>(), n = new Map<string, number>(), stone: Seg[] = [];
      for (let i = 0; i < slot.length; i++) {
        const p = Array.from(pos.subarray(i * 9, i * 9 + 9));
        if (slot[i] === SLOT.STONE) {
          for (let e = 0; e < 3; e++) { const a = e * 3, b = ((e + 1) % 3) * 3; if (Math.abs(p[a + 2]!) < 1e-6 && Math.abs(p[b + 2]!) < 1e-6) stone.push([p[a]!, p[a + 1]!, p[b]!, p[b + 1]!]); }
        } else if (slot[i] === SLOT.MEADOW) {
          for (let e = 0; e < 3; e++) {
            const a = e * 3, b = ((e + 1) % 3) * 3, k = [key(p[a]!, p[a + 1]!), key(p[b]!, p[b + 1]!)].sort().join('|');
            count.set(k, [p[a]!, p[a + 1]!, p[b]!, p[b + 1]!]); n.set(k, (n.get(k) ?? 0) + 1);
          }
        }
      }
      for (const [k, seg] of count) {
        if (n.get(k) !== 1) continue;
        const [ax, ay, bx, by] = seg, onBorder = (Math.abs(ax - bx) < 1e-6 && (ax < 1e-6 || ax > 1 - 1e-6)) || (Math.abs(ay - by) < 1e-6 && (ay < 1e-6 || ay > 1 - 1e-6));
        if (onBorder) continue;
        const pts = [[ax, ay], [bx, by], [(ax + bx) / 2, (ay + by) / 2]];
        if (!pts.every(([x, y]) => stone.some((w) => onSeg(x!, y!, w)))) { bad.push(s.join('')); break; }
      }
    }
    expect(bad).toEqual([]);
  });
});

describe('building cells do not lay ground over water', () => {
  it('a ground-floor wall facing a water corner has no contact-shade skirt; the same wall facing land keeps it', () => {
    const skirts = (wet: number) => Array.from(buildingTemplate([2, 0, 0, 0], 0, { ground: true, wet }).slot).filter((x) => x === SLOT.SKIRT).length;
    expect(skirts(0)).toBeGreaterThan(0);
    expect(skirts(0b0010)).toBeLessThan(skirts(0)); // corner 1 is water: the arm towards it loses its skirt
    expect(skirts(0b1010)).toBe(0); // both neighbours water
  });
});

describe('terrace deck against a tall wall (bleed fix)', () => {
  it('its mortar bed runs under the wall, so the cut arcs of wall base and deck edge leave no hairline to the meadow', () => {
    const zBed = -0.006 / FLOOR_HEIGHT;
    const xmax = (c: States) => {
      const t = buildingTemplate(c, 0, { terr: 1 });
      let m = 0;
      for (let i = 0; i < t.slot.length; i++) if (t.slot[i] === SLOT.PLANK) for (let j = 0; j < 3; j++) if (Math.abs(t.pos[(i * 3 + j) * 3 + 2]! - zBed) < 1e-6) m = Math.max(m, t.pos[(i * 3 + j) * 3]!);
      return m;
    };
    expect(xmax([1, 2, 0, 0])).toBeGreaterThan(xmax([1, 0, 0, 0]) + 0.01); // wall on the s border: the bed passes the arm (X = 0.5)
  });
});
