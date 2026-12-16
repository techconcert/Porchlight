import { describe, expect, it } from 'vitest';
import { Scene } from 'three';
import { vertexNeighbors } from '../grid/grid';
import { makeRng } from '../grid/rng';
import { createWorld } from '../world';
import { generateTown } from '../town/generate';
import { SLOT } from '../modules/kit';
import { cellSpec } from './town/specs';

/**
 * #95: a car's garage is always drawn. `render/town.ts` keeps one garage per quad, which is enough: a garage wall needs the quad's diagonal corner to be a road, so the only other
 * corner that can hold a house touches the first one, which makes it the same home (one garage per home), or a shop (no garage). This pins both halves.
 */
describe('drawn garages', () => {
  for (const kind of ['generated', 'random'] as const) {
    it(`${kind} layouts: at most one garage per quad, and every one is drawn at every detail tier`, () => {
      let total = 0;
      for (const seed of [11, 12, 13, 14, 15, 16]) {
        const w = createWorld(new Scene(), seed, 10), nbrs = vertexNeighbors(w.grid);
        if (kind === 'generated') generateTown(w.grid, w.occ, nbrs, seed);
        else {
          const rng = makeRng(seed);
          for (let v = 0; v < w.grid.vertexCount; v++) { const r = rng(); if (r < 0.4) w.occ.addRoad(v); else if (r < 0.75) w.occ.addHouse(v, rng() < 0.2); }
        }
        w.town.rebuildAll();
        const homes = w.town.buildings.filter((b) => b.garage);
        w.town.setGarages(new Set(homes.map((b) => b.id)));
        expect(new Set(homes.map((b) => b.garage!.q)).size, `seed ${seed}`).toBe(homes.length);
        for (const b of homes) for (const tier of [0, 1, 2]) {
          expect(cellSpec(w.town.ctx, b.garage!.q, 1, tier)!.make().slot.includes(SLOT.GARAGE), `seed ${seed} home ${b.id} tier ${tier}`).toBe(true);
        }
        total += homes.length;
        w.dispose();
      }
      expect(total).toBeGreaterThan(40);
    }, 300_000);
  }
});
