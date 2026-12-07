import { describe, expect, it } from 'vitest';
import { Scene } from 'three';
import { locateVertex, vertexNeighbors } from '../grid/grid';
import { createWorld } from '../world';
import { createOpenSea, planOpenSea } from '../render/opensea';
import { generateTown } from './generate';
import { CROSS_TIME, DOCK_TIME, ferryAt, planFerry, routeClear, timetable } from './ferry';

describe('ferry (#82)', { timeout: 60_000 }, () => {
  it('no pier, no ferry; a Generate town with piers gets a clear route to an islet that is not the lighthouse', () => {
    let runs = 0;
    for (const seed of [1, 2, 3, 4]) {
      const w = createWorld(new Scene(), seed, 10), plan = planOpenSea(w.seed, w.grid, 150);
      expect(planFerry(w.grid, w.occ, plan)).toBeNull();
      generateTown(w.grid, w.occ, vertexNeighbors(w.grid), seed + 10);
      const r = planFerry(w.grid, w.occ, plan);
      if (!r) continue;
      runs++;
      expect(w.occ.hasPier(r.pier)).toBe(true);
      expect(plan.islets[r.islet]!.rock).toBe(false);
      expect(routeClear(w.grid, w.occ, plan, r)).toBe(true);
      // The whole hull (both ends and both sides) is clear of everything built, also while it waits at the pier.
      for (let s = 0; s <= r.cum[r.cum.length - 1]!; s += 0.5) {
        const p = ferryAt(r, s);
        for (const a of [-1.8, -0.9, 0, 0.9, 1.8]) for (const c of [-0.65, 0, 0.65]) {
          const v = locateVertex(w.grid, p.x + p.dx * a - p.dz * c, -(p.z + p.dz * a + p.dx * c));
          if (v >= 0 && v !== r.pier) expect(w.occ.floors(v) === 0 && !w.occ.hasPier(v) && !w.occ.hasRoad(v), `seed ${seed} at ${s}`).toBe(true);
        }
      }
      // The boat's own length stays off the land all the way.
      for (let s = 0; s <= r.cum[r.cum.length - 1]!; s += 2) { const p = ferryAt(r, s); expect(w.grid.seabed.dist(p.x, -p.z)).toBeGreaterThan(0.4); expect(Math.hypot(p.dx, p.dz)).toBeCloseTo(1, 5); }
    }
    expect(runs).toBe(4);
  });

  it('a single pier tile is enough, and demolishing it stops the ferry', () => {
    const w = createWorld(new Scene(), 1, 10), plan = planOpenSea(w.seed, w.grid, 150);
    let pier = -1;
    for (let v = 0; v < w.grid.vertexCount && pier < 0; v++) if (w.occ.wet(v) && w.occ.addPier(v)) { if (planFerry(w.grid, w.occ, plan)) pier = v; else w.occ.removeTop(v); }
    expect(pier).toBeGreaterThanOrEqual(0);
    const r = planFerry(w.grid, w.occ, plan)!;
    w.occ.removeTop(pier);
    expect(routeClear(w.grid, w.occ, plan, r)).toBe(false);
    expect(planFerry(w.grid, w.occ, plan)).toBeNull();
  });

  it('waits at each end and eases across', () => {
    expect(timetable(1, 100)).toEqual({ s: 0, way: 0 });
    expect(timetable(DOCK_TIME + CROSS_TIME / 2, 100).s).toBeCloseTo(50, 5);
    expect(timetable(DOCK_TIME + CROSS_TIME + 1, 100)).toEqual({ s: 100, way: 0 });
    expect(timetable(2 * DOCK_TIME + CROSS_TIME * 1.5, 100)).toEqual({ s: 50, way: -1 });
  });

  it('the served islet grows a jetty and cottages without new draw calls', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const w = createWorld(new Scene(), seed, 10), sea = createOpenSea(new Scene());
      const plan = sea.set(w.seed, w.grid, 150), before = sea.stats();
      for (const k of [1, 2, 3, 4]) {
        expect(sea.serve(k), `seed ${seed} islet ${k}`).toBe(3);
        expect(sea.stats().calls).toBe(before.calls);
        expect(sea.stats().triangles - before.triangles).toBeGreaterThan(1500);
        expect(sea.stats().triangles - before.triangles).toBeLessThan(9000);
      }
      expect(plan.islets.length).toBe(5);
      sea.serve(null);
      expect(sea.stats().triangles).toBe(before.triangles);
      sea.dispose();
    }
  });
});
