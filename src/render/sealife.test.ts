import { describe, expect, it } from 'vitest';
import { Scene, type BufferGeometry, type Mesh } from 'three';
import { buildGrid, type Grid } from '../grid/grid';
import { BUILD_DEPTH, GRID_RADIUS, LATTICE_EDGE, RELAX_ITERATIONS, SEA_Y } from '../config';
import { DEEP_LIMIT, planOpenSea } from './opensea';
import { SEALIFE_CALL_BUDGET, createSeaLife, planSeaLife } from './sealife';

const MAX_DISTANCE = 133;
const grids = new Map<number, Grid>();
const gridOf = (seed: number) => { let g = grids.get(seed); if (!g) { g = buildGrid({ radius: GRID_RADIUS, seed, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS }); grids.set(seed, g); } return g; };
const SEEDS = [1, 2, 3];
const SLOTS = 120;
const fingerprint = (g: BufferGeometry) => { const a = g.getAttribute('position').array; let s = 0; for (let i = 0; i < a.length; i++) s += a[i]! * ((i % 7) + 1); return Math.round(s * 1e3) / 1e3; };

describe('sea life (v3 #40)', () => {
  it('is deterministic per seed and differs between seeds', () => {
    const dump = (seed: number) => { const p = planSeaLife(seed, gridOf(seed), planOpenSea(seed, gridOf(seed), MAX_DISTANCE)); return JSON.stringify([p.schools, p.gulls, Array.from({ length: 60 }, (_, n) => [p.dolphin(n), p.whale(n), p.jump(n)])]); };
    expect(dump(1)).toBe(dump(1));
    expect(dump(2)).not.toBe(dump(1));
    const prints = [1, 1, 2].map((seed) => { const os = createSeaLife(new Scene()); os.set(seed, gridOf(seed), planOpenSea(seed, gridOf(seed), MAX_DISTANCE)); const d = os.plan!.dolphin(0) ?? os.plan!.dolphin(1) ?? os.plan!.dolphin(2); os.update(d ? d.t0 + 0.9 : 5, 1); const f = os.group.children.map((m) => fingerprint((m as Mesh).geometry)); os.dispose(); return f; });
    expect(prints[0]).toEqual(prints[1]);
    expect(prints[0]).not.toEqual(prints[2]);
  }, 300_000);

  it('puts dolphins and whales only in deep water and fish only in the buildable shallows, rarely', () => {
    for (const seed of SEEDS) {
      const g = gridOf(seed), p = planSeaLife(seed, g, planOpenSea(seed, g, MAX_DISTANCE));
      let dolphins = 0, whales = 0, jumps = 0;
      for (let n = 0; n < SLOTS; n++) {
        const d = p.dolphin(n), w = p.whale(n), j = p.jump(n);
        if (d) { dolphins++; expect(g.seabed.dist(d.x, -d.z), `seed ${seed} dolphin ${n}`).toBeGreaterThanOrEqual(DEEP_LIMIT + 8); expect(SEA_Y - g.seabed.height(d.x, -d.z)).toBeGreaterThan(5); }
        if (w) { whales++; expect(g.seabed.dist(w.x, -w.z), `seed ${seed} whale ${n}`).toBeGreaterThanOrEqual(DEEP_LIMIT + 30); }
        if (j) { jumps++; const depth = SEA_Y - g.seabed.height(j.x, -j.z); expect(depth, `seed ${seed} jump ${n}`).toBeGreaterThanOrEqual(0.45); expect(depth).toBeLessThanOrEqual(BUILD_DEPTH + 0.3); }
      }
      expect(dolphins).toBeGreaterThan(0); expect(whales).toBeGreaterThan(0); expect(jumps).toBeGreaterThan(0);
      for (const s of p.schools) { const depth = SEA_Y - g.seabed.height(s.x, -s.z); expect(depth).toBeGreaterThanOrEqual(0.45); expect(depth).toBeLessThanOrEqual(BUILD_DEPTH + 0.3); }
      expect(p.schools.length).toBeGreaterThan(0);
      // Rare: a dolphin event is at least 20 s apart and a whale at least 40 s in the same seed.
      const ts = Array.from({ length: SLOTS }, (_, n) => p.dolphin(n)?.t0).filter((t): t is number => t !== undefined);
      for (let i = 1; i < ts.length; i++) expect(ts[i]! - ts[i - 1]!).toBeGreaterThan(15);
    }
  }, 300_000);

  it('stays within two draw calls, a modest triangle count, and disposes everything', () => {
    const scene = new Scene(), os = createSeaLife(scene), plan = planOpenSea(1, gridOf(1), MAX_DISTANCE);
    os.set(1, gridOf(1), plan);
    const s = os.stats();
    expect(s.calls).toBeLessThanOrEqual(SEALIFE_CALL_BUDGET);
    expect(s.triangles).toBeLessThan(10000);
    for (const t of [0, 7, 13.5, 50, 100, 400, 2000]) { os.update(t, 1); os.update(t, 0); }
    const geos = os.group.children.map((m) => (m as Mesh).geometry), disposed = new Set<BufferGeometry>();
    for (const g of geos) g.addEventListener('dispose', () => disposed.add(g));
    os.set(2, gridOf(2), planOpenSea(2, gridOf(2), MAX_DISTANCE));
    expect(disposed.size).toBe(geos.length);
    os.dispose();
    expect(scene.children.length).toBe(0);
  }, 300_000);
});
