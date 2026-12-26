import { describe, expect, it } from 'vitest';
import { Scene, type BufferGeometry, type Mesh } from 'three';
import { buildGrid, type Grid } from '../grid/grid';
import { GRID_RADIUS, LATTICE_EDGE, RELAX_ITERATIONS, SEA_Y } from '../config';
import { OPENSEA_CALL_BUDGET, OPENSEA_QUALITY, DEEP_DEPTH, DEEP_LIMIT, boatPose, coastR, createOpenSea, planOpenSea } from './opensea';

const MAX_DISTANCE = 133; // the camera's farthest orbit distance for this island (scene.ts: 3 x extent, measured 132.9)
const grids = new Map<number, Grid>();
const gridOf = (seed: number) => { let g = grids.get(seed); if (!g) { g = buildGrid({ radius: GRID_RADIUS, seed, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS }); grids.set(seed, g); } return g; };
const SEEDS = [1, 2, 3];
/** Positions of a geometry, summed with position weights (a cheap fingerprint). */
const fingerprint = (g: BufferGeometry) => { const a = g.getAttribute('position')!.array; let s = 0; for (let i = 0; i < a.length; i++) s += a[i]! * ((i % 7) + 1); return Math.round(s * 1e3) / 1e3; };

describe('open sea (v3 #39)', () => {
  it('is deterministic per seed and different between seeds', () => {
    const a = JSON.stringify(planOpenSea(1, gridOf(1), MAX_DISTANCE)), b = JSON.stringify(planOpenSea(1, gridOf(1), MAX_DISTANCE));
    expect(a).toBe(b);
    expect(JSON.stringify(planOpenSea(2, gridOf(2), MAX_DISTANCE))).not.toBe(a);
    const prints = [1, 1, 2].map((seed) => { const os = createOpenSea(new Scene()); os.set(seed, gridOf(seed), MAX_DISTANCE); const p = os.group.children.map((m) => fingerprint((m as Mesh).geometry)); os.dispose(); return p; });
    expect(prints[0]).toEqual(prints[1]);
    expect(prints[0]).not.toEqual(prints[2]);
  }, 300_000);

  it('puts every islet outside the deep limit and the camera play area, clear of the others, and the lighthouse on the first', () => {
    for (const seed of SEEDS) {
      const g = gridOf(seed), plan = planOpenSea(seed, g, MAX_DISTANCE);
      expect(plan.islets.length, `seed ${seed}`).toBe(OPENSEA_QUALITY.desktop.islets);
      for (const [k, i] of plan.islets.entries()) {
        for (let n = 0; n < 72; n++) for (const rho of [0, 0.5, 1, 1.45]) {
          const t = (n / 72) * Math.PI * 2, x = i.x + Math.cos(t) * rho * coastR(i, t), z = i.z + Math.sin(t) * rho * coastR(i, t);
          expect(g.seabed.dist(x, -z), `seed ${seed} islet ${k}`).toBeGreaterThan(DEEP_LIMIT);
          expect(Math.hypot(x, z), `seed ${seed} islet ${k} play area`).toBeGreaterThan(plan.playRadius);
        }
        for (const o of plan.islets.slice(k + 1)) expect(Math.hypot(i.x - o.x, i.z - o.z)).toBeGreaterThan(i.cap + o.cap);
      }
      expect(plan.lamp).not.toBeNull();
    }
  }, 300_000);

  it('keeps every boat on its loop in deep water, clear of the islets, for a long time', () => {
    for (const seed of SEEDS) {
      const g = gridOf(seed), plan = planOpenSea(seed, g, MAX_DISTANCE);
      expect(plan.boats.length, `seed ${seed}`).toBe(OPENSEA_QUALITY.desktop.boats);
      for (const [k, b] of plan.boats.entries()) for (let t = 0; t < 3000; t += 5) {
        const p = boatPose(b, t);
        expect(SEA_Y - g.seabed.height(p.x, -p.z), `seed ${seed} boat ${k} t ${t}`).toBeGreaterThanOrEqual(DEEP_DEPTH);
        for (const i of plan.islets) expect(Math.hypot(p.x - i.x, p.z - i.z)).toBeGreaterThan(i.cap);
      }
    }
  }, 300_000);

  it('stays within the draw-call budget, adds a modest number of triangles, and gives mobile fewer islets and boats', () => {
    const os = createOpenSea(new Scene());
    os.set(1, gridOf(1), MAX_DISTANCE);
    const s = os.stats();
    expect(s.calls).toBeLessThanOrEqual(OPENSEA_CALL_BUDGET);
    expect(s.triangles).toBeLessThan(16000);
    os.update(12.5); os.setLight({ night: 1 });
    const mobile = planOpenSea(1, gridOf(1), MAX_DISTANCE, OPENSEA_QUALITY.mobile);
    expect(mobile.islets.length).toBeLessThan(OPENSEA_QUALITY.desktop.islets);
    expect(mobile.boats.length).toBeLessThan(OPENSEA_QUALITY.desktop.boats);
    os.dispose();
  }, 300_000);

  it('disposes every geometry when the map is reset and when it is torn down', () => {
    const scene = new Scene(), os = createOpenSea(scene);
    os.set(1, gridOf(1), MAX_DISTANCE);
    const geos = os.group.children.map((m) => (m as Mesh).geometry), disposed = new Set<BufferGeometry>();
    for (const g of geos) g.addEventListener('dispose', () => disposed.add(g));
    os.set(2, gridOf(2), MAX_DISTANCE); // Reset map
    expect(disposed.size).toBe(geos.length);
    expect(scene.children.length).toBe(1);
    const second = os.group.children.map((m) => (m as Mesh).geometry);
    for (const g of second) g.addEventListener('dispose', () => disposed.add(g));
    os.dispose();
    expect(disposed.size).toBe(geos.length + second.length);
    expect(scene.children.length).toBe(0);
  }, 300_000);
});
