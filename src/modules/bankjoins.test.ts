import { describe, expect, it } from 'vitest';
import { waterLayer } from './ground';
import { sandMix, SLOT, Tris } from './kit';
import type { States } from './select';

/** #62: one bank profile along the whole bank. Where two pieces of a bank meet inside a cell (arm and arc, arm and ring) they stand on the same cross-section: the wall goes down to the same level there. */
const isBank = (s: number) => s === SLOT.STONE || s === SLOT.BANKMIX || s === SLOT.BANKWET;
/** Every river cell state with every blend a real river can give (see the filter). */
function* cells(): Generator<{ st: number[]; blend: number }> {
  for (let code = 0; code < 3 ** 4; code++) {
    const st = [code % 3, Math.floor(code / 3) % 3, Math.floor(code / 9) % 3, Math.floor(code / 27) % 3].map((x) => (x === 2 ? 3 : x)); // 0 empty, 1 house, 3 river
    if (!st.includes(3)) continue;
    const rivers = [0, 1, 2, 3].filter((k) => st[k] === 3);
    for (let b = 0; b < 4 ** rivers.length; b++) {
      let blend = 0;
      rivers.forEach((k, i) => { blend += (Math.floor(b / 4 ** i) % 4) * 4 ** k; });
      const g = (k: number) => Math.floor(blend / 4 ** k) % 4 - 1;
      if ([0, 1, 2, 3].some((k) => { const o = (k + 1) % 4; if (st[k] !== 3 || st[o] !== 3) return false; const a = g(k), c = g(o); return a >= 0 && c >= 0 ? Math.abs(a - c) > 1 : (a >= 0 && a < 2) || (c >= 0 && c < 2); })) continue;
      yield { st, blend };
    }
  }
}
describe('bank pieces join on one cross-section (#62)', () => {
  it('the sand mix along a bank has no jump: neighbouring points of a piece differ by little, and a blend piece meets a stone piece at mix 0', () => {
    const bad: string[] = [];
    for (const { st, blend } of cells()) {
      const T = new Tris();
      waterLayer(T, st as unknown as States, 0, blend);
      const mixAt = new Map<string, number>(), stoneAt = new Set<string>();
      for (let i = 0; i < T.slot.length; i++) {
        const sl = T.slot[i]!;
        if (sl !== SLOT.BANKMIX && sl !== SLOT.STONE) continue;
        const top: { key: string; x: number; y: number; f: number }[] = [];
        for (let j = 0; j < 3; j++) {
          if (Math.abs(T.pos[(i * 3 + j) * 3 + 2]!) > 1e-9) continue;
          const x = T.pos[(i * 3 + j) * 3]!, y = T.pos[(i * 3 + j) * 3 + 1]!, key = `${Math.round(x * 1e5)},${Math.round(y * 1e5)}`;
          top.push({ key, x, y, f: sl === SLOT.BANKMIX ? sandMix(T.shade[i * 3 + j]!) : 0 });
          if (sl === SLOT.STONE) stoneAt.add(key); else mixAt.set(key, sandMix(T.shade[i * 3 + j]!));
        }
        for (let a = 0; a < top.length; a++) for (let b = a + 1; b < top.length; b++) {
          const d = Math.hypot(top[a]!.x - top[b]!.x, top[a]!.y - top[b]!.y);
          if (sl === SLOT.BANKMIX && d > 1e-6 && Math.abs(top[a]!.f - top[b]!.f) / d > 2.5) bad.push(`${st.join('')} blend ${blend}: mix ${top[a]!.f.toFixed(2)} to ${top[b]!.f.toFixed(2)} over ${d.toFixed(3)}`);
        }
      }
      for (const key of stoneAt) { const f = mixAt.get(key); if (f !== undefined && f > 0.02) bad.push(`${st.join('')} blend ${blend}: stone piece meets mix ${f.toFixed(2)} at ${key}`); }
    }
    expect(bad.slice(0, 8)).toEqual([]);
  });

  it('every point of a bank where the wall meets the meadow has one wall depth (to 5 mm), for all river cells with any mouth blend', () => {
    const bad: string[] = [];
    let cells = 0;
    for (let code = 0; code < 3 ** 4; code++) {
      const st = [code % 3, Math.floor(code / 3) % 3, Math.floor(code / 9) % 3, Math.floor(code / 27) % 3].map((x) => (x === 2 ? 3 : x)); // 0 empty, 1 house, 3 river
      if (!st.includes(3)) continue;
      const rivers = [0, 1, 2, 3].filter((k) => st[k] === 3);
      for (let b = 0; b < 4 ** rivers.length; b++) {
        let blend = 0;
        rivers.forEach((k, i) => { blend += (Math.floor(b / 4 ** i) % 4) * 4 ** k; });
        // (only blends a real river can give: river neighbours differ by at most one step from the mouth, and a corner with no blend sits beside one at step 2 at most)
        const g = (k: number) => Math.floor(blend / 4 ** k) % 4 - 1;
        if ([0, 1, 2, 3].some((k) => { const o = (k + 1) % 4; if (st[k] !== 3 || st[o] !== 3) return false; const a = g(k), c = g(o); return a >= 0 && c >= 0 ? Math.abs(a - c) > 1 : (a >= 0 && a < 2) || (c >= 0 && c < 2); })) continue;
        const T = new Tris();
        waterLayer(T, st as unknown as States, 0, blend);
        cells++;
        const down = new Map<string, Set<number>>(), tops = new Set<string>();
        for (let i = 0; i < T.slot.length; i++) {
          if (!isBank(T.slot[i]!)) continue;
          for (let j = 0; j < 3; j++) {
            const x = T.pos[(i * 3 + j) * 3]!, y = T.pos[(i * 3 + j) * 3 + 1]!, z = T.pos[(i * 3 + j) * 3 + 2]!, key = `${Math.round(x * 1e5)},${Math.round(y * 1e5)}`;
            if (Math.abs(z) < 1e-9) tops.add(key);
            else { const s = down.get(key) ?? new Set<number>(); s.add(Math.round(z * 1e6)); down.set(key, s); }
          }
        }
        for (const key of tops) { const s = down.get(key); if (s && Math.max(...s) - Math.min(...s) > 5000) bad.push(`${st.join('')} blend ${blend} at ${key}: ${[...s].join(',')}`); }
      }
    }
    expect(cells).toBeGreaterThan(500);
    expect(bad.slice(0, 10)).toEqual([]);
  });
});
