import { describe, expect, it } from 'vitest';
import { Scene } from 'three';
import { locateQuad, quadParams } from '../grid/grid';
import { groundField } from '../grid/terrain';
import { createWorld } from '../world';
import { TERRAIN_SEG } from '../config';
import { EDGE_SLOT, PLINTH_SLOT, Plinth } from './plinth';

/** R4.4 terrain rendering: groundAt, the subdivided plinth and its cut-outs (docs/specs/v4-heights.md 2.3, 7). */
describe('groundAt', () => {
  it('equals the vertex ground height at vertices and agrees on both sides of every shared edge (3 seeds)', () => {
    for (const seed of [1, 2, 3]) {
      const w = createWorld(new Scene(), seed, 10), { grid, occ, groundAt } = w;
      expect(occ.relief).toBe(true);
      for (let v = 0; v < grid.vertexCount; v++) {
        if (grid.boundary[v]) continue;
        expect(groundAt(grid.positions[v * 2]!, grid.positions[v * 2 + 1]!), `seed ${seed} vertex ${v}`).toBeCloseTo(occ.groundY(v), 5);
      }
      const corners = (q: number) => [0, 1, 2, 3].map((k) => occ.groundY(grid.quads[q * 4 + k]!)) as [number, number, number, number];
      let edges = 0;
      for (let q = 0; q < grid.quadCount; q++) for (let e = 0; e < 4; e++) {
        const n = grid.neighbors[q * 4 + e]!;
        if (n < 0 || n < q) continue;
        const a = grid.quads[q * 4 + e]!, b = grid.quads[q * 4 + (e + 1) % 4]!;
        for (const t of [0.15, 0.5, 0.85]) {
          const x = grid.positions[a * 2]! + (grid.positions[b * 2]! - grid.positions[a * 2]!) * t, y = grid.positions[a * 2 + 1]! + (grid.positions[b * 2 + 1]! - grid.positions[a * 2 + 1]!) * t;
          const g = (c: number) => { const h = corners(c), [u, v] = quadParams(grid, c, x, y); return groundField(h[0], h[1], h[2], h[3], u, v); };
          expect(Math.abs(g(q) - g(n)), `seed ${seed} edge ${q}|${n}`).toBeLessThan(1e-5);
          expect(Math.abs(groundAt(x, y) - g(q))).toBeLessThan(1e-5);
        }
        edges++;
      }
      expect(edges).toBeGreaterThan(1000);
      w.dispose();
    }
  }, 300_000);

  it('is the constant 0 on a flat town (relief false) and outside the grid', () => {
    const w = createWorld(new Scene(), 1, 10, undefined, undefined, true);
    expect(w.occ.relief).toBe(false);
    expect(w.groundAt(1, 2)).toBe(0);
    const w2 = createWorld(new Scene(), 1, 10);
    expect(w2.groundAt(1e6, 1e6)).toBe(0);
    expect(locateQuad(w2.grid, 1e6, 1e6)).toBe(-1);
    w.dispose(); w2.dispose();
  });
});

describe('Plinth', () => {
  const w = createWorld(new Scene(), 1, 10), { grid, occ } = w, groundY = (v: number) => occ.groundY(v);
  const pl = new Plinth(grid, groundY), pos = pl.plinth.getAttribute('position').array as Float32Array;
  const hill = Array.from({ length: grid.quadCount }, (_, q) => q).filter((q) => !pl.holes[q] && new Set([0, 1, 2, 3].map((k) => occ.level(grid.quads[q * 4 + k]!))).size > 1);

  it('puts every plinth vertex on the ground field, with no cracks between neighbouring quads', () => {
    expect(hill.length).toBeGreaterThan(50);
    const seen = new Map<string, number>();
    for (let q = 0; q < grid.quadCount; q++) {
      if (pl.holes[q]) continue;
      for (let i = 0; i < PLINTH_SLOT; i++) {
        const k = (q * PLINTH_SLOT + i) * 3, x = pos[k]!, y = pos[k + 1]!, z = pos[k + 2]!;
        expect(Math.abs(y - w.groundAt(x, -z)), `quad ${q}`).toBeLessThan(1e-4);
        const key = `${x.toFixed(4)},${z.toFixed(4)}`, prev = seen.get(key);
        if (prev !== undefined) expect(Math.abs(prev - y), `crack at ${key}`).toBeLessThan(1e-4); else seen.set(key, y);
      }
    }
  });

  it('has up-facing smooth normals, equal on both sides of a shared edge', () => {
    const nor = pl.plinth.getAttribute('normal').array as Float32Array, byPos = new Map<string, number[]>();
    for (const q of hill) for (let i = 0; i < PLINTH_SLOT; i++) {
      const k = (q * PLINTH_SLOT + i) * 3;
      expect(nor[k + 1]).toBeGreaterThan(0.5);
      expect(Math.hypot(nor[k]!, nor[k + 1]!, nor[k + 2]!)).toBeCloseTo(1, 5);
      const key = `${pos[k]!.toFixed(4)},${pos[k + 2]!.toFixed(4)}`, n = [nor[k]!, nor[k + 1]!, nor[k + 2]!], prev = byPos.get(key);
      if (prev) expect(Math.hypot(prev[0]! - n[0]!, prev[1]! - n[1]!, prev[2]! - n[2]!), `normal at ${key}`).toBeLessThan(0.08); else byPos.set(key, n);
    }
  });

  it('a hole under a hill quad collapses its slot to a point (grass hidden), survives setTerrain, and restores', () => {
    const q = hill[0]!, o = q * PLINTH_SLOT * 3;
    const spread = () => { let s = 0; for (let i = 1; i < PLINTH_SLOT; i++) for (let c = 0; c < 3; c++) s += Math.abs(pos[o + i * 3 + c]! - pos[o + c]!); return s; };
    expect(spread()).toBeGreaterThan(1);
    expect(pl.setHole(q, true)).toBe(true);
    expect(pl.setHole(q, true)).toBe(false);
    expect(spread()).toBe(0);
    pl.setTerrain([q]);
    expect(spread()).toBe(0);
    pl.setHole(q, false);
    expect(spread()).toBeGreaterThan(1);
    expect(EDGE_SLOT).toBe(2 * TERRAIN_SEG);
  });

  it('setTerrain follows new levels: raising a vertex lifts the plinth and the grid lines around it', () => {
    let lv = 1;
    const p2 = new Plinth(grid, (v) => (v === grid.quads[hill[0]! * 4]! ? lv * 0.325 : groundY(v))), v0 = grid.quads[hill[0]! * 4]!, k = (hill[0]! * PLINTH_SLOT) * 3;
    const before = p2.plinth.getAttribute('position').array[k + 1]!;
    lv = 3;
    p2.setTerrain(grid.vertexQuads[v0]!);
    const after = p2.plinth.getAttribute('position').array[k + 1]!;
    expect(after).toBeGreaterThan(before + 0.3);
    const lp = p2.lines.getAttribute('position').array as Float32Array;
    let max = 0;
    for (let i = 1; i < lp.length; i += 3) max = Math.max(max, lp[i]!);
    expect(max).toBeGreaterThan(0.65);
  });
});
