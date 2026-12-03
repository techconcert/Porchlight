import { describe, expect, it } from 'vitest';
import { cells } from './bankcases';
import { crestZ, waterLayer } from './ground';
import { sandMix, SLOT, Tris } from './kit';
import type { States } from './select';

/**
 * #94: a sand bank stays in the footprint of the stone bank. It never reaches out over the water in a slab: from its crest (on the path where the stone wall's top was) the slope runs out at most a ledge and a 45 degree
 * run, in cell units, and a mouth's tongue ends flat on the ground, not in a square cut.
 */
const MAX_OUT = 0.05 + 0.0625 + 0.005; // (LEDGE_W, the run of the deepest crest drop, a hair)
const isBank = (s: number) => s === SLOT.BANKMIX || s === SLOT.BANKWET;
const segDist = (px: number, py: number, a: number[], b: number[]) => {
  const dx = b[0]! - a[0]!, dy = b[1]! - a[1]!, t = Math.min(1, Math.max(0, ((px - a[0]!) * dx + (py - a[1]!) * dy) / (dx * dx + dy * dy || 1e-12)));
  return Math.hypot(px - a[0]! - t * dx, py - a[1]! - t * dy);
};
describe('sand banks stay in the bank footprint (#94)', () => {
  it('no bank vertex lies farther than a ledge and its run from the crest line, in every river cell with any blend', () => {
    const bad: string[] = [];
    for (const { st, blend } of cells()) {
      const T = new Tris();
      waterLayer(T, st as unknown as States, 0, blend);
      const crest: number[][][] = [];
      for (let i = 0; i < T.slot.length; i++) {
        if (T.slot[i] !== SLOT.BANKMIX) continue;
        const top = [0, 1, 2].filter((j) => Math.abs(T.pos[(i * 3 + j) * 3 + 2]! - crestZ(sandMix(T.shade[i * 3 + j]!))) < 1e-7).map((j) => [T.pos[(i * 3 + j) * 3]!, T.pos[(i * 3 + j) * 3 + 1]!]);
        if (top.length === 2) crest.push([top[0]!, top[1]!]);
      }
      for (let i = 0; i < T.slot.length; i++) {
        if (!isBank(T.slot[i]!)) continue;
        for (let j = 0; j < 3; j++) {
          const x = T.pos[(i * 3 + j) * 3]!, y = T.pos[(i * 3 + j) * 3 + 1]!, d = Math.min(...crest.map(([a, b]) => segDist(x, y, a!, b!)));
          if (crest.length && d > MAX_OUT) bad.push(`${st.join('')} blend ${blend}: vertex ${d.toFixed(3)} from the crest`);
        }
      }
    }
    expect(bad.slice(0, 6)).toEqual([]);
  });

  it('a mouth\'s tongue ends flat on the ground: its tip has no height', () => {
    for (const st of [[3, 5, 0, 0], [3, 0, 0, 5]]) {
      const T = new Tris();
      waterLayer(T, st as unknown as States, 0, 1);
      const bank: number[][] = [];
      for (let i = 0; i < T.slot.length; i++) if (isBank(T.slot[i]!)) for (let j = 0; j < 3; j++) bank.push([T.pos[(i * 3 + j) * 3]!, T.pos[(i * 3 + j) * 3 + 1]!, T.pos[(i * 3 + j) * 3 + 2]!]);
      expect(bank.length, st.join()).toBeGreaterThan(0);
      const far = Math.max(...bank.map((b) => Math.max(b[0]!, b[1]!)));
      for (const b of bank) if (Math.max(b[0]!, b[1]!) > far - 0.0005) expect(Math.abs(b[2]!), `${st.join()} end`).toBeLessThan(0.012);
    }
  });
});
