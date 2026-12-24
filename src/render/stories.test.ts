import { afterAll, describe, expect, it } from 'vitest';
import { Scene, Vector3 } from 'three';
import { GRID_SEED, MAX_FLOORS } from '../config';
import { Occupancy } from '../grid/occupancy';
import { vertexNeighbors } from '../grid/grid';
import { makeWorldGrid } from '../grid/worldgrid';
import { setTheme, theme } from '../theme';
import { WORLDS } from '../theme/registry';
import type { StoryShow, Standing } from '../town/stories';
import { createStories } from './stories';

const was = theme();
afterAll(() => setTheme(was));

describe('story props drawn at rest', () => {
  const grid = makeWorldGrid(GRID_SEED);
  const land = { grid, occ: new Occupancy(grid, MAX_FLOORS), nbrs: vertexNeighbors(grid), planted: new Set<number>() };
  for (const w of WORLDS.filter((x) => x.load)) {
    it(`draws every ${w.id} prop alone, near to far`, async () => {
      setTheme(await w.load!());
      const view = createStories(new Scene(), () => 0), failed: string[] = [];
      let version = 0;
      for (const prop of theme().stories?.props ?? []) {
        const s: Standing = { v: 0, i: 0, prop, spot: { x: 0, z: 0, yaw: 0, entry: 0, cells: [] }, t: -1, seed: 0, wait: 1, held: false };
        for (const x of [5, 30, 70]) { // lod 0, 1 and 2
          const show = { version: ++version, standing: new Map([[0, s]]), land, running: () => [] } as unknown as StoryShow;
          try { for (let i = 0; i < 4; i++) view.update(show, 'summer', new Vector3(x, 0, 0), 0.3); }
          catch (e) { failed.push(`${prop.id} at ${x}: ${(e as Error).message}`); }
        }
        view.clear();
      }
      expect(failed).toEqual([]);
    }, 60000);
  }
});
