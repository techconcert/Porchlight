import { describe, expect, it } from 'vitest';
import { MeshLambertMaterial, Scene } from 'three';
import { LAND } from '../grid/grid';
import { createSea } from './sea';
import { createWorld } from '../world';

/**
 * Rivers vanished after v3 #34: the shore plane (meadow height over all the land) covered the river cell's water and banks, and the plinth cut-out only exposed that plane.
 * The scene now cuts the plane out under every all-land quad that is a hole (a river cell); wired here as scene.ts wires it.
 */
describe('a river placed on land shows (v3 #34 regression)', () => {
  it('the river vertex has water geometry, its quads are holes, and the shore plane is cut out under them and back after demolishing', () => {
    const scene = new Scene(), holes = new Set<number>();
    let sea: ReturnType<typeof createSea> | undefined;
    const setHole = (q: number, on: boolean) => {
      if (on) holes.add(q); else holes.delete(q);
      if ([0, 1, 2, 3].every((k) => w.grid.terrain[w.grid.quads[q * 4 + k]!] === LAND)) sea!.setRiverQuad(q, on);
    };
    const w = createWorld(scene, 1, 10, undefined, setHole);
    sea = createSea(scene, w.grid, 1000, new MeshLambertMaterial());
    w.town.update(0); w.town.flush();
    const { grid, occ } = w;
    const v = Array.from({ length: grid.vertexCount }, (_, i) => i).filter((i) => occ.canAdd(i, 'river')).sort((a, b) => Math.hypot(grid.positions[a * 2]!, grid.positions[a * 2 + 1]!) - Math.hypot(grid.positions[b * 2]!, grid.positions[b * 2 + 1]!))[0]!;
    const cx = grid.positions[v * 2]!, cz = -grid.positions[v * 2 + 1]!;
    expect(sea.riverAt(cx, cz)).toBe(false);
    expect(w.town.edit(v, 'add', () => occ.addRiver(v), 0)).toBe(true);
    w.town.update(1); w.town.flush();
    expect(occ.hasRiver(v)).toBe(true);
    for (const q of grid.vertexQuads[v]!) expect(holes.has(q), `quad ${q}`).toBe(true);
    expect(sea.riverAt(cx, cz), 'plane cut at the river vertex').toBe(true);
    expect(sea.riverAt(cx + 30, cz + 30), 'plane intact far away').toBe(false);
    occ.removeTop(v);
    w.town.rebuildAll(); w.town.update(2); w.town.flush();
    expect(sea.riverAt(cx, cz), 'plane back after the river is removed').toBe(false);
    sea.dispose(); w.dispose();
  }, 300_000);
});
