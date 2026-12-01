import { describe, expect, it } from 'vitest';
import { BUILD_DEPTH, GRID_RADIUS, LATTICE_EDGE, LEGACY_RIM, QUAD, RELAX_ITERATIONS, SEA_Y, SHALLOW_QUADS } from '../config';
import { buildGrid, DEEP, LAND, locateQuad, quadArea, SHALLOW, vertexNeighbors, type Grid } from './grid';
import { Occupancy } from './occupancy';
import { depthAt, SHALLOW_REACH } from './seabed';
import { makeShore } from './shore';
import { makeRng } from './rng';

const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1);
const build = (seed: number) => buildGrid({ radius: GRID_RADIUS, seed, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const grids = new Map<number, Grid>();
const grid = (seed: number) => grids.get(seed) ?? (grids.set(seed, build(seed)), grids.get(seed)!);

/** The v2 island: the number of buildable vertices the old hex-based grid had (recorded from the v2 `buildGrid` for seed 1: 591 buildable vertices, 632 quads, outer buildable radius 25.0). */
const V2_BUILDABLE = 591;

describe('coastline field (v3 #34)', () => {
  it('is land (negative) everywhere inside the v2 disc for every seed: noise only adds land', () => {
    for (const seed of SEEDS) {
      const f = makeShore(seed);
      for (let a = 0; a < 720; a++) for (const r of [0, 8, 16, 24, LEGACY_RIM - 0.01]) expect(f(Math.cos(a / 114.6) * r, Math.sin(a / 114.6) * r), `seed ${seed}`).toBeLessThan(0);
    }
  });
  it('is deterministic per seed and the coast differs between seeds', () => {
    const at = (seed: number) => Array.from({ length: 60 }, (_, i) => makeShore(seed)(Math.cos(i / 9.5) * 33, Math.sin(i / 9.5) * 33));
    expect(at(3)).toEqual(at(3));
    expect(at(3)).not.toEqual(at(4));
  });
});

describe('grid from the coastline mask (v3 #34)', () => {
  it('keeps every triangle of the v2 disc: the grid covers the whole disc, for 20 seeds', () => {
    for (const seed of SEEDS) {
      const g = grid(seed), rng = makeRng(seed);
      for (let i = 0; i < 400; i++) {
        const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * (LEGACY_RIM - 0.5);
        expect(locateQuad(g, Math.cos(a) * r, Math.sin(a) * r), `seed ${seed}`).toBeGreaterThanOrEqual(0);
      }
    }
  });
  it('has at least as many buildable vertices as the v2 island, and all of the v2 radius is land, for 20 seeds', () => {
    for (const seed of SEEDS) {
      const g = grid(seed), o = new Occupancy(g, 3);
      let n = 0;
      for (let v = 0; v < g.vertexCount; v++) {
        if (o.buildable(v)) n++;
        if (Math.hypot(g.positions[v * 2]!, g.positions[v * 2 + 1]!) < LEGACY_RIM - 1) expect(g.terrain[v], `seed ${seed} vertex ${v}`).toBe(LAND);
      }
      expect(n, `seed ${seed}`).toBeGreaterThanOrEqual(V2_BUILDABLE);
    }
  });
  it('is one simple island: the boundary is a single cycle, quads are counter-clockwise and not degenerate', () => {
    for (const seed of SEEDS) {
      const g = grid(seed), next = new Map<number, number>();
      for (let q = 0; q < g.quadCount; q++) {
        expect(quadArea(g, q), `seed ${seed} quad ${q}`).toBeGreaterThan(0.2);
        for (let e = 0; e < 4; e++) if (g.neighbors[q * 4 + e] === -1) next.set(g.quads[q * 4 + e]!, g.quads[q * 4 + (e + 1) % 4]!);
      }
      const start = next.keys().next().value as number;
      let n = 0, v = start;
      do { v = next.get(v)!; n++; } while (v !== start && n <= next.size);
      expect(n, `seed ${seed}`).toBe(next.size);
    }
  });
  it('is deterministic per seed, differs between seeds, and stays within a sane size', () => {
    expect(Array.from(build(5).positions)).toEqual(Array.from(grid(5).positions));
    expect(Array.from(grid(5).quads)).not.toEqual(Array.from(grid(6).quads));
    for (const seed of SEEDS) { expect(grid(seed).quadCount).toBeGreaterThan(900); expect(grid(seed).quadCount).toBeLessThan(1600); }
  });
});

describe('terrain classes and seabed (v3 #34)', () => {
  it('depth grows with distance from the shore and equals BUILD_DEPTH exactly at the limit of the shallows', () => {
    let last = -1;
    for (let s = 0; s <= SHALLOW_REACH + 14; s += 0.25) { const d = depthAt(s); expect(d).toBeGreaterThanOrEqual(last - 1e-9); last = d; }
    expect(depthAt(SHALLOW_REACH)).toBeCloseTo(BUILD_DEPTH, 6);
    expect(depthAt(0)).toBeLessThan(0); // dry land at the shore line
    expect(SHALLOW_REACH).toBeCloseTo(SHALLOW_QUADS * QUAD, 9);
  });
  it('classes: land is dry, shallows are within BUILD_DEPTH, deep is beyond; the outer boundary is never land or shallow-buildable', () => {
    for (const seed of [1, 2, 3]) {
      const g = grid(seed), o = new Occupancy(g, 3);
      let shallow = 0;
      for (let v = 0; v < g.vertexCount; v++) {
        const depth = SEA_Y - g.bed[v]!, t = g.terrain[v];
        if (t === LAND) expect(g.boundary[v]).toBe(0);
        else if (t === SHALLOW) { expect(depth).toBeLessThanOrEqual(BUILD_DEPTH + 1e-6); shallow++; } else expect(t).toBe(DEEP);
        if (t === DEEP || g.boundary[v]) expect(o.buildable(v)).toBe(false);
      }
      expect(shallow, `seed ${seed}`).toBeGreaterThan(200); // a real buildable band all round
    }
  });
  it('every shallow vertex lies within SHALLOW_QUADS quads (true distance) of the land outline, and every deep vertex beyond', () => {
    for (const seed of [1, 2, 3]) {
      const g = grid(seed);
      for (let v = 0; v < g.vertexCount; v++) {
        const s = g.seabed.dist(g.positions[v * 2]!, g.positions[v * 2 + 1]!);
        if (g.terrain[v] === SHALLOW) { expect(s).toBeGreaterThan(0); expect(s).toBeLessThanOrEqual(SHALLOW_REACH + 1e-6); }
        if (g.terrain[v] === DEEP) expect(s).toBeGreaterThan(SHALLOW_REACH - 1e-6);
      }
    }
  });
  it('bed height is the land bed on land and falls away seaward; a sea vertex is SEA ground, never EMPTY', () => {
    const g = grid(2), o = new Occupancy(g, 3);
    for (let v = 0; v < g.vertexCount; v++) {
      if (g.terrain[v] === LAND) expect(g.bed[v]).toBeCloseTo(-0.02, 6);
      else { expect(g.bed[v]).toBeLessThan(-0.02); expect(o.ground(v)).toBe(5); }
    }
  });
});

describe('occupancy rules on the coast (v3 #34)', () => {
  it('nothing is buildable on water, on the boundary or on a spit tip; canAdd agrees with the adds; no river beside the sea', () => {
    for (const seed of [1, 2, 3]) {
      const g = grid(seed), nbrs = vertexNeighbors(g), o = new Occupancy(g, 3);
      for (let v = 0; v < g.vertexCount; v++) {
        for (const kind of ['house', 'road', 'river'] as const) {
          const predicted = o.canAdd(v, kind), did = kind === 'house' ? o.addHouse(v) : kind === 'road' ? o.addRoad(v) : o.addRiver(v);
          expect(predicted, `seed ${seed} v${v} ${kind}`).toBe(did);
          if (g.terrain[v] !== LAND) expect(did).toBe(false);
          if (kind === 'river' && did) expect(nbrs[v]!.every((n) => g.terrain[n] === LAND)).toBe(true);
          if (did) o.removeTop(v);
        }
      }
    }
  });
});

describe('locate index', () => {
  it('finds the same quad as a brute-force scan, on edges too', () => {
    const g = grid(4), rng = makeRng(9);
    const brute = (x: number, y: number) => {
      for (let q = 0; q < g.quadCount; q++) {
        let inside = true;
        for (let i = 0; i < 4 && inside; i++) {
          const u = g.quads[q * 4 + i]!, v = g.quads[q * 4 + (i + 1) % 4]!, ux = g.positions[u * 2]!, uy = g.positions[u * 2 + 1]!;
          if ((g.positions[v * 2]! - ux) * (y - uy) - (g.positions[v * 2 + 1]! - uy) * (x - ux) < 0) inside = false;
        }
        if (inside) return q;
      }
      return -1;
    };
    for (let i = 0; i < 1500; i++) { const x = (rng() - 0.5) * 120, y = (rng() - 0.5) * 120; expect(locateQuad(g, x, y)).toBe(brute(x, y)); }
    for (let v = 0; v < g.vertexCount; v += 7) { const x = g.positions[v * 2]!, y = g.positions[v * 2 + 1]!; expect(locateQuad(g, x, y)).toBe(brute(x, y)); }
  });
});
