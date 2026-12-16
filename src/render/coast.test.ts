import { describe, expect, it } from 'vitest';
import { Scene } from 'three';
import { LAND } from '../grid/grid';
import { createWorld } from '../world';

/**
 * The first build of a fresh map (Reset map, first load) must equal a full rebuild (the user saw a jagged coast after Reset that Generate, which rebuilds, made smooth): the town reports the
 * plinth cut-outs of every coast quad from its first build, with no edit needed, and the same set after a forced rebuild.
 */
describe('coast quads after a reset (v3 #34)', () => {
  it('the plinth is cut out under exactly the quads with a water vertex right after createWorld, and the same after a forced rebuild, for three seeds', () => {
    for (const seed of [1, 2, 3]) {
      const holes = new Set<number>(), setHole = (q: number, on: boolean) => { if (on) holes.add(q); else holes.delete(q); };
      const w = createWorld(new Scene(), seed, 10, undefined, setHole);
      w.town.update(0); w.town.flush();
      const first = [...holes].sort((a, b) => a - b);
      const want: number[] = [];
      for (let q = 0; q < w.grid.quadCount; q++) if ([0, 1, 2, 3].some((k) => w.grid.terrain[w.grid.quads[q * 4 + k]!] !== LAND)) want.push(q);
      expect(first.length, `seed ${seed}`).toBeGreaterThan(300);
      expect(first).toEqual(want);
      w.town.rebuildAll();
      w.town.update(0); w.town.flush();
      expect([...holes].sort((a, b) => a - b)).toEqual(first);
      w.dispose();
    }
  }, 300_000);
});
