import { describe, expect, it } from 'vitest';
import { Mesh, Scene } from 'three';
import { vertexNeighbors } from '../grid/grid';
import { createWorld } from '../world';
import { generateTown } from '../town/generate';
import { TIERS } from '../config';

/** #46: triangle budget of the far copies (ground and tier 2 buildings, the part of the scene that grows with the island) on a Generate-filled town, no GPU needed. */
describe('generated town triangle budget', () => {
  const w = createWorld(new Scene(), 1, 10);
  generateTown(w.grid, w.occ, vertexNeighbors(w.grid), 11);
  w.town.rebuildAll();
  w.town.update(0); w.town.flush();
  const meshes = w.town.group.children.filter((o): o is Mesh => (o as Mesh).isMesh && (o as Mesh).geometry.userData.core !== undefined);
  const tris = (m: Mesh) => m.geometry.getAttribute('position').count / 3;

  it('far copies stay under the budget; a distant chunk leaves out its small parts', () => {
    const total = meshes.reduce((s, m) => s + tris(m), 0);
    expect(meshes.length).toBeLessThan(80); // chunks (calls, twice with the shadow pass)
    expect(total).toBeLessThan(360_000); // budget for a dense hilly Generate town; frame time is not set by it
    const core = meshes.reduce((s, m) => s + (m.geometry.userData.core as number) / 3, 0);
    expect(core).toBeLessThan(total * 0.94); // (most of the far copy is building cores, not detail)
    expect(core).toBeGreaterThan(total * 0.5);
  });

  it('the detail distance is a config value', () => { expect(TIERS.detail).toBeGreaterThan(TIERS.r1); });
});
