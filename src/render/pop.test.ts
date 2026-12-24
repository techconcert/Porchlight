import { describe, expect, it } from 'vitest';
import { Scene, type BufferGeometry, type Material, type Mesh, type Vector4 } from 'three';
import { createWorld } from '../world';
import { ROOF_LIT } from './town/shader';

/** Issue #19: an animating cell is left out of the static geometry, so the ground and cells that already existed must never animate (the meadow plane would show through the hole while the pop grows). */
describe('placement pop', () => {
  const inner = (w: ReturnType<typeof createWorld>) => Array.from({ length: w.grid.vertexCount }, (_, v) => v).filter((v) => w.grid.terrain[v] === 0);
  const priv = (w: ReturnType<typeof createWorld>) => w.town as unknown as { anims: { cells: number[] }[]; excluded: Set<number>; slots: number };

  it('a road changes the ground at once, with no animation', () => {
    const w = createWorld(new Scene(), 3, 10);
    const v = inner(w)[100]!;
    w.town.update(0);
    expect(w.town.edit(v, 'add', () => w.occ.addRoad(v), 0)).toBe(true);
    expect(priv(w).anims).toHaveLength(0);
    expect(priv(w).excluded.size).toBe(0);
  });

  it('a house pops only its floors and roof; never the ground, never a cell a neighbour already had', () => {
    const w = createWorld(new Scene(), 3, 10);
    const [a, b] = [inner(w)[100]!, inner(w)[101]!];
    w.town.update(0);
    w.town.edit(a, 'add', () => w.occ.addHouse(a, false), 0);
    w.town.update(1000);
    expect(priv(w).anims).toHaveLength(0);
    const nbr = w.grid.vertexQuads[a]!.flatMap((q) => Array.from({ length: 4 }, (_, k) => w.grid.quads[q * 4 + k]!)).find((u) => u !== a && w.grid.terrain[u] === 0)!;
    for (const v of [nbr, b]) {
      w.town.edit(v, 'add', () => w.occ.addHouse(v, false), 2000);
      const { anims, excluded, slots } = priv(w);
      expect(anims.length).toBeGreaterThan(0);
      for (const k of excluded) expect(k % slots).toBeGreaterThan(0);
      w.town.update(4000);
    }
  });

  it('a popping house is whole from its first frame: its roof is on it, and no tint paints it', () => {
    const w = createWorld(new Scene(), 3, 10);
    const v = inner(w)[100]!;
    const popping = () => (w.town as unknown as { anims: { mesh: Mesh<BufferGeometry, Material> }[] }).anims[0]!.mesh;
    const roofed = () => Array.from(popping().geometry.getAttribute('lit').array).includes(ROOF_LIT);
    w.town.update(0);
    w.town.edit(v, 'add', () => w.occ.addHouse(v, false), 0);
    expect(roofed()).toBe(true);
    const shader = { uniforms: {} as Record<string, { value: Vector4 }>, vertexShader: '', fragmentShader: '' };
    popping().material.onBeforeCompile(shader as never, null as never);
    expect(shader.uniforms.uTint!.value.w).toBe(0);
    w.town.update(1000);
    w.town.edit(v, 'remove', () => w.occ.removeAt(v, 0), 2000);
    expect(roofed()).toBe(true);
  });
});
