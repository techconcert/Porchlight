import { describe, expect, it } from 'vitest';
import { Scene } from 'three';
import { createWorld } from '../world';
import { vertexNeighbors } from '../grid/grid';
import { generateTown } from '../town/generate';
import { placeProps } from '../town/props';
import { paintPools, poolSources } from './pools';
import { OCC_WIDTH } from './town/shader';

describe('night light pools (R7 #92)', () => {
  it('paints a disc on its own channel with the ground height, fading to nothing at the rim', () => {
    const data = new Uint8Array(64 * 64 * 4);
    paintPools([{ x: 0, y: 0, z: 1, r: 2, k: 1, ch: 1 }], data, 64, -8, -8, 16);
    const at = (x: number, y: number) => { const i = Math.floor((x + 8) * 4), j = Math.floor((-y + 8) * 4); return [...data.subarray((j * 64 + i) * 4, (j * 64 + i) * 4 + 4)]; };
    expect(at(0, 0)[1]).toBeGreaterThan(220);
    expect(at(0, 0)[0]! + at(0, 0)[2]!).toBe(0);
    expect((at(0, 0)[3]! / 255) * 8 - 2).toBeCloseTo(1, 1);
    expect(at(3, 0)[1]).toBe(0);
  });

  it('a dark home throws no window light; lamps always do; the occupancy texture fits the GPU limit', () => {
    const w = createWorld(new Scene(), 1, 10), nbrs = vertexNeighbors(w.grid);
    generateTown(w.grid, w.occ, nbrs, 11);
    w.town.rebuildAll();
    const props = placeProps(w.grid, w.occ, nbrs, w.town.buildings, w.planted, w.treeSeed);
    const size = w.grid.vertexCount * w.occ.maxFloors;
    const lit = poolSources(w.grid, w.occ, nbrs, w.town.buildings, props, new Uint8Array(size).fill(1)), dark = poolSources(w.grid, w.occ, nbrs, w.town.buildings, props, new Uint8Array(size));
    expect(lit.filter((s) => s.ch === 1).length).toBeGreaterThan(0);
    expect(dark.filter((s) => s.ch === 1).length).toBe(0);
    expect(dark.filter((s) => s.ch === 0).length).toBeGreaterThan(0);
    expect(Math.max(OCC_WIDTH, Math.ceil(size / OCC_WIDTH))).toBeLessThanOrEqual(4096);
  });
});
