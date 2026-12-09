import { describe, expect, it } from 'vitest';
import { groundTemplate } from './build';
import { P } from '../../../modules/kit';

/** Highest up-facing surface of a ground template at the points along cell edge i (corner i to i + 1), or null where nothing covers the point. */
function edgeProfile(pos: Float32Array, i: number, steps = 24): (number | null)[] {
  const A = P[i]!, B = P[(i + 1) % 4]!, out: (number | null)[] = [];
  for (let s = 0; s <= steps; s++) {
    const x = A[0] + ((B[0] - A[0]) * s) / steps, y = A[1] + ((B[1] - A[1]) * s) / steps;
    let best: number | null = null;
    for (let t = 0; t < pos.length; t += 9) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = [pos[t]!, pos[t + 1]!, pos[t + 2]!, pos[t + 3]!, pos[t + 4]!, pos[t + 5]!, pos[t + 6]!, pos[t + 7]!, pos[t + 8]!];
      const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      if (area <= 1e-9) continue; // down-facing or degenerate (templates wind up-facing counter-clockwise from above)
      const w0 = ((bx - x) * (cy - y) - (by - y) * (cx - x)) / area, w1 = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) / area, w2 = 1 - w0 - w1, e = -1e-7;
      if (w0 < e || w1 < e || w2 < e) continue;
      const z = w0 * az + w1 * bz + w2 * cz;
      if (best === null || z > best) best = z;
    }
    out.push(best);
  }
  return out;
}

describe('ground cells meet at their edges', () => {
  it('the top surface along a cell edge depends only on that edge\'s two corner states (no height cracks between neighbouring cells)', () => {
    const seen = new Map<string, { s: number[]; prof: (number | null)[] }>(), bad: string[] = [];
    for (let code = 0; code < 7 ** 4; code++) {
      const s = [code % 7, Math.floor(code / 7) % 7, Math.floor(code / 49) % 7, Math.floor(code / 343) % 7];
      if ((s.includes(5) || s.includes(6)) && (s.includes(3) || s.includes(4))) continue; // a river never touches the sea until river mouths (v3 #38)
      const tpl = groundTemplate(s as [number, number, number, number], 0, 0);
      for (let i = 0; i < 4; i++) {
        const prof = edgeProfile(tpl.pos, i), key = `${s[i]}${s[(i + 1) % 4]}`, was = seen.get(key);
        if (!was) { seen.set(key, { s, prof }); continue; }
        const d = prof.findIndex((z, k) => Math.abs((z ?? 0) - (was.prof[k] ?? 0)) > 2e-3);
        if (d >= 0) bad.push(`edge states ${key}: cell ${s.join('')} edge ${i} differs from cell ${was.s.join('')} at step ${d}: ${prof[d]} vs ${was.prof[d]}`);
      }
    }
    expect(bad.slice(0, 12)).toEqual([]);
  });

  it('a bridge corner beside land, a house or water is closed at the edge midpoint by its parapet (no raw deck edge)', () => {
    for (const other of [0, 1, 3]) {
      const tpl = groundTemplate([4, other, 0, 0] as [number, number, number, number], 0, 0), prof = edgeProfile(tpl.pos, 0);
      const deck = prof[0]!, peak = Math.max(...prof.map((z) => z ?? -1));
      expect(peak, `bridge next to state ${other}`).toBeGreaterThan(deck + 0.05); // the parapet cap stands above the deck where the deck ends
      expect(prof.every((z) => z !== null)).toBe(true); // nothing uncovered along the edge
    }
  });
});
