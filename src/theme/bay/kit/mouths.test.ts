import { describe, expect, it } from 'vitest';
import { WATER_Y } from '../../../config';
import { groundTemplate } from './build';
import { LEDGE_Z, waterLayer } from './ground';
import { SLOT, Tris } from '../../../modules/kit';
import type { States } from '../../../modules/select';

const hash = (T: Tris) => { let h = 2166136261; for (const a of [T.pos, T.slot, T.shade]) for (const x of a) { h ^= Math.round(x * 1e6) | 0; h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
const WALL_BOT = WATER_Y - 0.03;

const SUMS = [1225712669, 3146943884, 2354945449, 1871716317];
/** #94: the beach (render/sea.ts) owns the sand at a river mouth. The river tiles keep their stone banks all the way to the mouth cell, where the kerb tapers into the ground. */
describe('river mouths: the template has no sand of its own (#94)', () => {
  it('inland banks are unchanged (checksum of positions, slots and shades of a river cell with no mouth near it)', () => {
    const sts: [number[], number, number][] = [[[3, 3, 0, 0], 0, 0], [[3, 3, 0, 0], 5, 0], [[3, 0, 0, 0], 0, 0], [[3, 3, 3, 0], 0, 0]];
    const sums = sts.map(([st, fall]) => { const T = new Tris(); waterLayer(T, st as unknown as States, fall); return hash(T); });
    expect(sums).toEqual(SUMS);
  });

  it('no cell with river water, beside the sea or not, draws bank-mix, wet-bank or sand slots; the banks are stone', () => {
    let cells = 0;
    for (let code = 0; code < 6 ** 4; code++) {
      const st = [code % 6, Math.floor(code / 6) % 6, Math.floor(code / 36) % 6, Math.floor(code / 216) % 6].map((x) => (x === 2 ? 3 : x === 4 ? 0 : x));
      if (!st.some((x) => x === 3)) continue;
      const t = groundTemplate(st as unknown as States);
      cells++;
      for (const sl of t.slot) { expect(sl, st.join()).not.toBe(SLOT.BANKMIX); expect(sl, st.join()).not.toBe(SLOT.BANKWET); }
    }
    expect(cells).toBeGreaterThan(100);
  });

  it('a mouth cell\'s bank is the river tile\'s stone profile at the cut-off line and collapses to a flat, rounded tip', () => {
    for (const st of [[3, 5, 0, 0], [3, 0, 0, 5]]) {
      const T = new Tris();
      waterLayer(T, st as unknown as States, 0);
      const v: number[][] = [];
      for (let i = 0; i < T.slot.length; i++) { expect(T.slot[i], st.join()).toBe(SLOT.STONE); for (let j = 0; j < 3; j++) v.push([T.pos[(i * 3 + j) * 3]!, T.pos[(i * 3 + j) * 3 + 1]!, T.pos[(i * 3 + j) * 3 + 2]!]); }
      expect(v.length).toBeGreaterThan(0);
      const zs = v.map((p) => p[2]!);
      expect(Math.max(...zs), 'crest at the ground').toBeCloseTo(0, 6);
      expect(zs.some((z) => Math.abs(z - LEDGE_Z) < 1e-6), 'the ledge of the stone profile').toBe(true);
      expect(zs.some((z) => Math.abs(z - WALL_BOT) < 1e-6), 'the foot of the stone profile').toBe(true);
      const ax = st[1] === 5 ? 0 : 1, far = Math.max(...v.map((p) => p[ax]!)); // (the cut runs along x, or along y when the sea is the other neighbour)
      for (const p of v) if (p[ax]! > far - 0.0005) expect(Math.abs(p[2]!), `${st.join()} tip`).toBeLessThan(0.012);
    }
  });
});
