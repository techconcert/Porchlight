import { describe, expect, it } from 'vitest';
import { buildGrid, locateQuad, locateVertex, quadArea } from './grid';
import { GRID_RADIUS, GRID_SEED, LATTICE_EDGE, RELAX_ITERATIONS } from '../config';

const opts = { radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS };

describe('grid', () => {
  const g = buildGrid(opts);

  it('has a sensible quad count', () => {
    expect(g.quadCount).toBeGreaterThan(900);
    expect(g.quadCount).toBeLessThan(1500);
    expect(g.quads.length).toBe(g.quadCount * 4);
  });

  it('adjacency is symmetric and valid', () => {
    for (let q = 0; q < g.quadCount; q++) {
      for (let e = 0; e < 4; e++) {
        const n = g.neighbors[q * 4 + e]!;
        if (n === -1) continue;
        expect(n).not.toBe(q);
        const back = Array.from({ length: 4 }, (_, i) => g.neighbors[n * 4 + i]);
        expect(back).toContain(q);
      }
    }
    for (let v = 0; v < g.vertexCount; v++) {
      expect(g.vertexQuads[v]!.length).toBeGreaterThan(0);
      for (const q of g.vertexQuads[v]!) expect(Array.from(g.quads.slice(q * 4, q * 4 + 4))).toContain(v);
    }
  });

  it('is deterministic per seed and differs across seeds', () => {
    const a = buildGrid(opts);
    expect(Array.from(a.quads)).toEqual(Array.from(g.quads));
    expect(Array.from(a.positions)).toEqual(Array.from(g.positions));
    expect(Array.from(buildGrid({ ...opts, seed: 2 }).quads)).not.toEqual(Array.from(g.quads));
  });

  it('has no inverted quads and near-square shapes after relaxation', () => {
    for (let q = 0; q < g.quadCount; q++) expect(quadArea(g, q)).toBeGreaterThan(0);
    const unrelaxed = buildGrid({ ...opts, relaxIterations: 0 });
    // Mean |cos(corner angle)|: 0 for perfect squares.
    const skew = (gr: typeof g) => {
      let sum = 0;
      for (let q = 0; q < gr.quadCount; q++) {
        for (let i = 0; i < 4; i++) {
          const at = (k: number) => gr.quads[q * 4 + ((i + k) % 4)]!;
          const px = (v: number) => gr.positions[v * 2]!;
          const py = (v: number) => gr.positions[v * 2 + 1]!;
          const ax = px(at(1)) - px(at(0)), ay = py(at(1)) - py(at(0));
          const bx = px(at(3)) - px(at(0)), by = py(at(3)) - py(at(0));
          sum += Math.abs((ax * bx + ay * by) / (Math.hypot(ax, ay) * Math.hypot(bx, by)));
        }
      }
      return sum / (gr.quadCount * 4);
    };
    expect(skew(g)).toBeLessThan(skew(unrelaxed));
    expect(skew(g)).toBeLessThan(0.2);
  });

  it('keeps boundary fixed and locates quads', () => {
    const raw = buildGrid({ ...opts, relaxIterations: 0 });
    for (let v = 0; v < g.vertexCount; v++) {
      if (g.boundary[v]) {
        expect(g.positions[v * 2]).toBe(raw.positions[v * 2]);
        expect(g.positions[v * 2 + 1]).toBe(raw.positions[v * 2 + 1]);
      }
    }
    expect(locateQuad(g, 0, 0)).toBeGreaterThanOrEqual(0);
    expect(locateQuad(g, 1000, 0)).toBe(-1);
  });
});

describe('vertex lookup', () => {
  const g = buildGrid(opts);
  it('returns the corner whose share of the quad contains the point', () => {
    for (const q of [3, 100, 250]) {
      for (let k = 0; k < 4; k++) {
        const v = g.quads[q * 4 + k]!;
        // Point 15% of the way from the corner toward the quad centre lies in that corner's share.
        let cx = 0, cy = 0;
        for (let i = 0; i < 4; i++) { cx += g.positions[g.quads[q * 4 + i]! * 2]! / 4; cy += g.positions[g.quads[q * 4 + i]! * 2 + 1]! / 4; }
        const x = g.positions[v * 2]! + (cx - g.positions[v * 2]!) * 0.15, y = g.positions[v * 2 + 1]! + (cy - g.positions[v * 2 + 1]!) * 0.15;
        expect(locateVertex(g, x, y)).toBe(v);
      }
    }
    expect(locateVertex(g, 1000, 0)).toBe(-1);
  });
});
