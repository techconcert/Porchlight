import { describe, expect, it } from 'vitest';
import { Scene } from 'three';
import { vertexNeighbors } from '../grid/grid';
import { createWorld } from '../world';
import { generateTown } from '../town/generate';
import { SLOT } from '../modules/kit';
import { armOf, armsOf, cellSpec } from './town/specs';

/** R6 #70: every building's walker door is a drawn door (before, a cell kept one door per quad and storey, so a second building's door in the quad was drawn as a window). */
describe('drawn doors', () => {
  for (const seed of [11, 12, 13]) {
    it(`generated town ${seed}: the door of every building is a door in the template of its cell`, () => {
      const w = createWorld(new Scene(), seed, 10);
      generateTown(w.grid, w.occ, vertexNeighbors(w.grid), seed);
      w.town.rebuildAll();
      const { ctx } = w.town, V = w.grid.vertexCount, buildings = w.town.buildings.filter((b) => b.door);
      expect(buildings.length).toBeGreaterThan(20);
      let shared = 0;
      for (const b of buildings) {
        const d = b.door!, cell = d.q * ctx.slots + 1 + (d.level ?? 0), edges = ctx.doors.get(cell) ?? [];
        expect(edges, `building ${b.id}`).toContain(d.v * V + d.n);
        if (edges.length > 1) shared++;
        const spec = cellSpec(ctx, d.q, 1 + (d.level ?? 0))!, { mask } = armsOf(ctx, edges, spec.vid), arm = armOf(ctx, d.v * V + d.n, spec.vid);
        expect(arm).toBeGreaterThanOrEqual(0);
        expect((mask >> arm) & 1).toBe(1);
        const tpl = spec.make(), doorTris = tpl.slot.filter((s) => s === SLOT.DOOR).length;
        expect(doorTris).toBeGreaterThan(0);
        // As many door panels as doors in the cell (every door has the same triangle count).
        const one = tpl.slot.filter((s) => s === SLOT.DOOR).length / Math.max(1, edges.length);
        expect(Number.isInteger(one)).toBe(true);
      }
      expect(shared).toBeGreaterThan(5); // (the case that used to lose a door)
    });
  }
});
