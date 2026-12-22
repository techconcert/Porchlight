import { describe, expect, it } from 'vitest';
import { MeshLambertMaterial, Scene } from 'three';
import { createWorld } from '../world';
import { createSkyOcc, withSkyOcc } from './skyocc';

describe('height-map occlusion', () => {
  it('repainting only what an edit changed gives the same map as painting it all', () => {
    const w = createWorld(new Scene(), 1, 3);
    const occ = w.occ, sky = createSkyOcc();
    const trees = [{ x: 1, y: 2, size: 1 }, { x: -6, y: -3, size: 2 }];
    let data: Uint8Array | null = null;
    // (the map's texture is shared: read it through a probe material's uniforms)
    const probe = () => {
      const sh = { uniforms: {} as Record<string, { value: { image: { data: Uint8Array } } }>, vertexShader: '', fragmentShader: '' };
      withSkyOcc(new MeshLambertMaterial()).onBeforeCompile(sh as never, null as never);
      return sh.uniforms.uSky!.value.image.data;
    };
    const land = [...Array(w.grid.vertexCount).keys()].filter((v) => occ.buildable(v));
    for (const v of land.slice(0, 30)) occ.addHouse(v, false);
    sky.set({ grid: w.grid, occ, trees });
    for (const v of land.slice(40, 46)) occ.addHouse(v, false);
    occ.removeTop(land[3]!);
    sky.set({ grid: w.grid, occ, trees: trees.slice(1) });
    data = probe().slice();
    createSkyOcc().set({ grid: w.grid, occ, trees: trees.slice(1) });
    let off = 0;
    for (let i = 0; i < data.length; i++) off = Math.max(off, Math.abs(data[i]! - probe()[i]!));
    expect(off).toBeLessThanOrEqual(1);
    expect(data.some((x, i) => i % 4 === 3 && x > 0)).toBe(true);
  });
});
