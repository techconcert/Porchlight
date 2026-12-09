import { describe, expect, it } from 'vitest';
import { waterLayer } from './ground';
import { mid, P, SLOT, Tris } from '../../../modules/kit';
import type { States } from '../../../modules/select';

/**
 * #62 water sheet: no T-junctions. Where the ground is lifted (hills, slopes) the water follows it vertex by vertex, so an edge of one triangle with a vertex of another in its middle opens a crack
 * (a sliver of the bed shows through at grazing angles). Pond fans and bend fans sample their straight edges at the same stations as the arms beside them.
 */
describe('water sheet of a river cell (#62)', () => {
  it('has no vertex in the middle of another water edge, and every river corner samples its half edges at the arms\' stations', () => {
    const bad: string[] = [];
    let cells = 0;
    for (let code = 0; code < 3 ** 4; code++) {
      const st = [code % 3, Math.floor(code / 3) % 3, Math.floor(code / 9) % 3, Math.floor(code / 27) % 3].map((x) => (x === 2 ? 3 : x)); // 0 empty, 1 house, 3 river
      if (!st.includes(3)) continue;
      for (const fall of [0]) { // (cells with a fall sample the lines through the centre with the flags of their own side: not covered here)
      const T = new Tris();
      waterLayer(T, st as unknown as States, fall);
      cells++;
      const V: [number, number][] = [], E: [number, number, number, number][] = [];
      for (let i = 0; i < T.slot.length; i++) {
        if (T.slot[i] !== SLOT.WATER) continue;
        const q = [0, 1, 2].map((j) => [T.pos[(i * 3 + j) * 3]!, T.pos[(i * 3 + j) * 3 + 1]!] as [number, number]);
        for (let j = 0; j < 3; j++) { V.push(q[j]!); E.push([q[j]![0], q[j]![1], q[(j + 1) % 3]![0], q[(j + 1) % 3]![1]]); }
      }
      for (const [ax, ay, bx, by] of E) {
        const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
        if (l2 < 1e-12) continue;
        for (const [x, y] of V) {
          const t = ((x - ax) * dx + (y - ay) * dy) / l2;
          if (t > 1e-6 && t < 1 - 1e-6 && Math.hypot(x - ax - t * dx, y - ay - t * dy) < 1e-6) { bad.push(`${st.join('')} fall ${fall}: vertex (${x.toFixed(3)},${y.toFixed(3)}) inside edge (${ax.toFixed(3)},${ay.toFixed(3)})-(${bx.toFixed(3)},${by.toFixed(3)})`); break; }
        }
        if (bad.length > 8) break;
      }
      // Half edges from a river corner to the edge midpoint: the water has a vertex at every sixth.
      for (let k = 0; k < 4; k++) {
        if (st[k] !== 3) continue;
        for (const m of [mid(k), mid((k + 3) % 4)]) {
          const a = P[k]!;
          if (!V.some(([x, y]) => Math.hypot(x - m[0], y - m[1]) < 1e-6)) continue; // (water reaches this midpoint)
          for (let j = 1; j < 6; j++) { const x = a[0] + (m[0] - a[0]) * j / 6, y = a[1] + (m[1] - a[1]) * j / 6; if (!V.some(([vx, vy]) => Math.hypot(vx - x, vy - y) < 1e-6)) bad.push(`${st.join('')}: corner ${k} half edge to (${m[0].toFixed(2)},${m[1].toFixed(2)}) has no water vertex at ${j}/6`); }
        }
      }
      }
    }
    expect(cells).toBeGreaterThan(30);
    expect(bad.slice(0, 8)).toEqual([]);
  });
});
