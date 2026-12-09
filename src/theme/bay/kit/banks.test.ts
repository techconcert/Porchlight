import { describe, expect, it } from 'vitest';
import { groundTemplate } from './build';
import { LEDGE_Z, waterLayer } from './ground';
import { SLOT, Tris, type Template } from '../../../modules/kit';
import type { States } from '../../../modules/select';

/** #62 river banks: one smooth, consistent bank across the pieces and the cells. */
const CASES: number[][] = [[3, 3, 0, 0], [3, 0, 0, 0], [3, 3, 3, 0], [0, 3, 0, 0], [3, 0, 3, 0], [3, 3, 0, 3]];
/** Not yet continuous (#62, remaining): a house corner in open water (3,3,3,1). Where its arm meets the swelling ring the ledge narrows to half width for a short stretch and the end normals differ by a few degrees. */
const HOUSE_RING = [3, 3, 3, 1];
const tpl = (s: number[], fall = 0) => groundTemplate(s as unknown as States, 0, 0, undefined, 0, fall);
const nrmOf = (t: Template, i: number, j: number) => Array.from(t.nrm!.subarray((i * 3 + j) * 3, (i * 3 + j) * 3 + 3));
const posOf = (t: Template, i: number, j: number) => Array.from(t.pos.subarray((i * 3 + j) * 3, (i * 3 + j) * 3 + 3));
const faceN = (t: Template, i: number) => {
  const a = posOf(t, i, 0), b = posOf(t, i, 1), c = posOf(t, i, 2), u = b.map((x, k) => x - a[k]!), v = c.map((x, k) => x - a[k]!);
  const n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!], l = Math.hypot(...n) || 1;
  return n.map((x) => x / l);
};

describe('river banks are one smooth bank (#62)', () => {
  it('every bank vertex carries a smooth normal (length 3, none left to flat shading)', () => {
    for (const s of [...CASES, HOUSE_RING]) {
      const t = tpl(s);
      expect(t.nrm, s.join()).toBeDefined();
      let n = 0;
      for (let i = 0; i < t.slot.length; i++) {
        if (t.slot[i] !== SLOT.STONE) continue;
        for (let j = 0; j < 3; j++) { n++; expect(Math.hypot(...nrmOf(t, i, j)), `${s.join()} tri ${i}`).toBeCloseTo(3, 4); }
      }
      expect(n, `${s.join()} has bank pieces`).toBeGreaterThan(0);
    }
  });

  it('pieces that meet at a point and face the same way share one normal there (no facets between consecutive pieces)', () => {
    const bad: string[] = [];
    for (const s of CASES) {
      const t = tpl(s), seen = new Map<string, { n: number[]; f: number[] }[]>();
      for (let i = 0; i < t.slot.length; i++) {
        if (t.slot[i] !== SLOT.STONE) continue;
        const f = faceN(t, i);
        for (let j = 0; j < 3; j++) {
          const key = posOf(t, i, j).map((x) => Math.round(x * 1e5)).join(','), n = nrmOf(t, i, j), list = seen.get(key) ?? [];
          for (const o of list) if (o.f[0]! * f[0]! + o.f[1]! * f[1]! + o.f[2]! * f[2]! > 0.85 && Math.hypot(n[0]! - o.n[0]!, n[1]! - o.n[1]!, n[2]! - o.n[2]!) > 0.02) bad.push(`${s.join()} at ${key}`);
          list.push({ n, f }); seen.set(key, list);
        }
      }
    }
    expect(bad.slice(0, 8)).toEqual([]);
  });

  it('the ledge is the same width on every branch (straight arm, bend arc, house ring, pond): 0.025 of a cell, one width in metres on a regular grid', () => {
    let n = 0;
    for (const s of CASES) {
      const t = tpl(s), segs: number[][] = [], outer: number[][] = [];
      for (let i = 0; i < t.slot.length; i++) {
        if (t.slot[i] !== SLOT.STONE) continue;
        const f = faceN(t, i), ps = [0, 1, 2].map((j) => posOf(t, i, j));
        if (Math.abs(f[2]!) < 0.05 && ps.some((p) => Math.abs(p[2]!) < 1e-6)) { const low = ps.filter((p) => Math.abs(p[2]! - LEDGE_Z) < 1e-6); if (low.length === 2) segs.push([low[0]![0]!, low[0]![1]!, low[1]![0]!, low[1]![1]!]); } // a wall piece's foot line (the ledge's inner edge)
        else if (f[2]! > 0.99 && ps.every((p) => Math.abs(p[2]! - LEDGE_Z) < 1e-6)) outer.push(...ps);
      }
      const dist = (p: number[], g: number[]) => { const dx = g[2]! - g[0]!, dy = g[3]! - g[1]!, k = Math.min(1, Math.max(0, ((p[0]! - g[0]!) * dx + (p[1]! - g[1]!) * dy) / (dx * dx + dy * dy || 1e-12))); return Math.hypot(p[0]! - g[0]! - k * dx, p[1]! - g[1]! - k * dy); };
      for (const p of outer) {
        const d = Math.min(...segs.map((g) => dist(p, g)));
        if (d < 1e-6) continue; // an inner point
        n++;
        expect(d, `${s.join()} at ${p.map((x) => x.toFixed(3)).join()}`).toBeGreaterThan(0.0243);
        expect(d, `${s.join()} at ${p.map((x) => x.toFixed(3)).join()}`).toBeLessThan(0.0252);
      }
    }
    expect(n).toBeGreaterThan(50);
  });

  it('the cheek of a waterfall uses the bank stone slot (no warm buff or ochre block beside the wall)', () => {
    const T = new Tris();
    waterLayer(T, [3, 3, 0, 0] as unknown as States, 1); // edge 0 is a fall
    const slots = new Set(T.slot);
    expect(slots.has(SLOT.MORTAR), 'a cheek is built').toBe(true);
    for (const o of [SLOT.STONE1, SLOT.STONE2, SLOT.STONE3, SLOT.STONE4, SLOT.STONE5]) expect(slots.has(o), `slot ${o}`).toBe(false);
  });
});
