import { afterAll, describe, expect, it } from 'vitest';
import { MAX_FLOORS } from '../config';
import { LAND, vertexNeighbors } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { levelsFor, makeWorldGrid } from '../grid/worldgrid';
import { setTheme } from '../theme';
import { bayTheme } from '../theme/bay';
import { StoryShow } from './stories';

afterAll(() => setTheme(bayTheme));

describe('putting a story prop up', () => {
  const town = () => {
    setTheme(bayTheme);
    const grid = makeWorldGrid(14), occ = new Occupancy(grid, MAX_FLOORS, levelsFor(grid, 14)), nbrs = vertexNeighbors(grid);
    const show = new StoryShow(new Map(), bayTheme.stories!.props, { grid, occ, nbrs, planted: new Set<number>() });
    const centre = Array.from({ length: grid.vertexCount }, (_, v) => v).filter((v) => !grid.boundary[v] && grid.terrain[v] === LAND)
      .sort((a, b) => Math.hypot(grid.positions[a * 2]!, grid.positions[a * 2 + 1]!) - Math.hypot(grid.positions[b * 2]!, grid.positions[b * 2 + 1]!));
    const index = (id: string) => bayTheme.stories!.props.findIndex((p) => p.id === id);
    return { grid, occ, nbrs, show, centre, index };
  };
  it('takes the plot under the tap, or one close by when that one is built on', () => {
    const { occ, nbrs, show, centre, index } = town(), i = index('picnic');
    const v = centre.find((u) => show.canAdd(u, i))!;
    expect(show.near(v, i)).toBe(v);
    occ.addHouse(v, false);
    const u = show.near(v, i);
    expect(u).not.toBe(v);
    expect(show.canAdd(u, i)).not.toBeNull();
    expect(nbrs[v]!.some((a) => a === u || nbrs[a]!.includes(u))).toBe(true);
  });
  it('says why where nothing close by will do', () => {
    const { show, centre, index } = town(), i = index('icecream'), why: string[] = [];
    expect(show.near(centre[0]!, i)).toBe(-1);
    show.canAdd(centre[0]!, i, (r) => why.push(r));
    expect(why).toEqual(['Needs a road close by']);
  });
});
