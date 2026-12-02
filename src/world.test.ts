import { describe, expect, it } from 'vitest';
import { Scene } from 'three';
import { createWorld } from './world';
import { quadArea } from './grid/grid';

/** Fill a world with a road, houses and walkers so a reset has something to clear. */
function populate(w: ReturnType<typeof createWorld>) {
  const { grid, occ, town, peds } = w;
  const inner = Array.from({ length: grid.vertexCount }, (_, v) => v).filter((v) => occ.buildable(v)).sort((a, b) => Math.hypot(grid.positions[a * 2]!, grid.positions[a * 2 + 1]!) - Math.hypot(grid.positions[b * 2]!, grid.positions[b * 2 + 1]!)).slice(0, 60);
  inner.forEach((v, i) => { if (i % 3 === 0) occ.addRoad(v); else occ.addHouse(v, i % 7 === 0); });
  town.rebuildAll();
  town.update(0);
  w.data.update();
  peds.rebuild(10);
}

describe('reset map', () => {
  it('leaves no agents or occupancy, frees the old meshes, and the new grid is valid', () => {
    const scene = new Scene();
    const a = createWorld(scene, 1, 10);
    populate(a);
    expect(a.peds.walkers.size).toBeGreaterThan(0);
    a.planted.set(5, 1);
    let freed = 0, meshes = 0;
    a.town.group.traverse((o) => { const g = (o as { geometry?: { addEventListener(t: string, f: () => void): void } }).geometry; if (g) { meshes++; g.addEventListener('dispose', () => freed++); } });
    expect(meshes).toBeGreaterThan(0);

    a.dispose();
    expect(freed).toBe(meshes);
    expect(scene.children).not.toContain(a.town.group);

    const b = createWorld(scene, 2, 10);
    b.town.update(0);
    expect(scene.children.filter((c) => c === b.town.group)).toHaveLength(1);
    expect(b.peds.walkers.size).toBe(0);
    expect(b.traffic.cars.size).toBe(0);
    expect(b.data.buildings).toHaveLength(0);
    expect(b.planted.size).toBe(0);
    expect(b.wildlife.counts).toEqual({ birds: 0, ducks: 0, fish: 0 });
    for (let v = 0; v < b.grid.vertexCount; v++) expect(b.occ.ground(v)).toBe(b.grid.terrain[v] === 0 ? 0 : 5);
    // New grid: differs from the old one, same sanity checks as grid.test.ts.
    expect(Array.from(b.grid.quads)).not.toEqual(Array.from(a.grid.quads));
    expect(b.grid.quadCount).toBeGreaterThan(900);
    expect(b.grid.quadCount).toBeLessThan(2000);
    for (let q = 0; q < b.grid.quadCount; q++) expect(quadArea(b.grid, q)).toBeGreaterThan(0);
    for (let q = 0; q < b.grid.quadCount; q++) for (let e = 0; e < 4; e++) {
      const n = b.grid.neighbors[q * 4 + e]!;
      if (n !== -1) expect(Array.from(b.grid.neighbors.slice(n * 4, n * 4 + 4))).toContain(q);
    }
    b.dispose();
  });
});
