import { centreVertex } from '../grid/testing';
import { describe, expect, it } from 'vitest';
import { Mesh, Scene } from 'three';
import { createWorld } from '../world';
import { FLOOR_HEIGHT, MAX_FLOORS } from '../config';
import { vertexOfHit } from '../grid/pick';

/** #21: buildings up to MAX_FLOORS (10) storeys. */
describe('tall buildings', () => {
  it('stacks to MAX_FLOORS and stops there', () => {
    const w = createWorld(new Scene(), 1, 10);
    const v = centreVertex(w.grid);
    expect(MAX_FLOORS).toBe(10);
    for (let i = 0; i < MAX_FLOORS; i++) expect(w.occ.addHouse(v, i % 2 === 1)).toBe(true);
    expect(w.occ.addHouse(v)).toBe(false);
    expect(w.occ.canAdd(v, 'house')).toBe(false);
    expect(w.occ.floors(v)).toBe(MAX_FLOORS);
    expect(w.occ.isShopCell(v, 9)).toBe(true);
    w.dispose();
  });

  it('builds finite geometry no higher than the top roof, and picking finds the stack at every storey', () => {
    const w = createWorld(new Scene(), 1, 10);
    const { grid, occ, town } = w;
    const tall: number[] = [];
    for (let v = 0, n = 0; v < grid.vertexCount; v++) {
      if (grid.terrain[v] !== 0 || v % 3 === 0 || n > 24) continue;
      const floors = 1 + ((n++ * 7) % MAX_FLOORS);
      for (let f = 0; f < floors; f++) occ.addHouse(v, f === 0 && v % 2 === 0);
      if (floors === MAX_FLOORS) tall.push(v);
    }
    town.rebuildAll();
    town.pinTier(0);
    town.update(0);
    town.flush();
    let top = 0, count = 0;
    for (const m of town.group.children) {
      if (!(m instanceof Mesh)) continue;
      const pos = m.geometry.getAttribute('position')!;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i) + m.position.y;
        expect(Number.isFinite(y)).toBe(true);
        top = Math.max(top, y); count++;
      }
    }
    expect(count).toBeGreaterThan(0);
    // The highest thing is a tower cone with its finial: at most 3 floor heights above the top storey.
    expect(top).toBeLessThan((MAX_FLOORS + 3) * FLOOR_HEIGHT);
    expect(top).toBeGreaterThan(MAX_FLOORS * FLOOR_HEIGHT);
    expect(tall.length).toBeGreaterThan(0);
    for (const v of tall) {
      const x = grid.positions[v * 2]!, y = grid.positions[v * 2 + 1]!;
      for (const f of [0.5, 4.5, 9.5]) expect(vertexOfHit(grid, occ, x, y, f * FLOOR_HEIGHT, true)).toBe(v);
    }
    w.dispose();
  }, 300_000);
});
