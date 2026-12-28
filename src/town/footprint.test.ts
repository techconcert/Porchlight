import { afterAll, describe, expect, it } from 'vitest';
import { MAX_FLOORS } from '../config';
import { LAND, vertexNeighbors } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { levelsFor, makeWorldGrid } from '../grid/worldgrid';
import { setTheme, type Theme } from '../theme';
import { bayTheme } from '../theme/bay';
import { cloudTheme } from '../theme/cloud';
import { frostfjordTheme } from '../theme/frostfjord';
import { sledging } from '../theme/frostfjord/storysnow';
import { hearthmoorTheme } from '../theme/hearthmoor';
import { kelpTheme } from '../theme/kelp';
import { lanternTheme } from '../theme/lantern';
import { oasisTheme } from '../theme/oasis';
import { reddustTheme } from '../theme/reddust';
import { activeWorld, setActiveWorld, type WorldId } from '../theme/registry';
import { wildwoodTheme } from '../theme/wildwood';
import { fouls } from './footprint';
import { generateTown } from './generate';
import { StoryShow, spotAt } from './stories';

const WORLDS: [WorldId, Theme][] = [['bay', bayTheme], ['reddust', reddustTheme], ['kelp', kelpTheme], ['lantern', lanternTheme], ['hearthmoor', hearthmoorTheme], ['oasis', oasisTheme], ['frostfjord', frostfjordTheme], ['cloudrest', cloudTheme], ['wildwood', wildwoodTheme]];
const was = activeWorld().id;
afterAll(() => { setTheme(bayTheme); setActiveWorld(was); });

const town = (seed: number) => {
  const grid = makeWorldGrid(seed * 13 + 1), occ = new Occupancy(grid, MAX_FLOORS, levelsFor(grid, seed * 13 + 1)), nbrs = vertexNeighbors(grid);
  generateTown(grid, occ, nbrs, seed);
  return { grid, occ, nbrs, planted: new Set<number>() };
};

describe('story props keep off rivers, roads, shores and buildings', () => {
  it.each(WORLDS)('%s: what Generate and the player put up', (id, t) => {
    setTheme(t); setActiveWorld(id);
    for (const seed of [3, 77, 901]) {
      const land = town(seed), show = new StoryShow(new Map(), t.stories!.props, land);
      show.scatter(seed);
      // then every kind of prop, wherever the player is let put it (a sample of the vertices)
      for (let v = 0; v < land.grid.vertexCount; v += 7) t.stories!.props.forEach((_, i) => { if (show.canAdd(v, i)) show.add(v, i); });
      expect(show.standing.size).toBeGreaterThan(0);
      for (const s of show.standing.values()) expect(fouls(land, s.spot, s.prop), `${id} town ${seed}: ${s.prop.id} at ${s.v}`).toBeNull();
    }
  });
  it('the sledging hill is judged by all of it, and one already standing across water still stands', () => {
    setTheme(frostfjordTheme); setActiveWorld('frostfjord');
    const land = town(3), props = frostfjordTheme.stories!.props, i = props.indexOf(sledging);
    const across = Array.from({ length: land.grid.vertexCount }, (_, v) => v).find((v) => { const s = spotAt(land, v, sledging); return !!s && land.grid.terrain[v] === LAND && fouls(land, s, sledging) === 'river'; })!;
    expect(across).toBeDefined();
    const show = new StoryShow(new Map(), props, land);
    expect(show.canAdd(across, i)).toBeNull();
    const old = new StoryShow(new Map([[across, i]]), props, land); // (from an older code)
    old.sync();
    expect([...old.list.keys()]).toEqual([across]);
  });
});
