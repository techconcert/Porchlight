import { afterAll, describe, expect, it } from 'vitest';
import { makeWorldGrid, levelsFor } from '../grid/worldgrid';
import { Occupancy } from '../grid/occupancy';
import { GRID_SEED, MAX_FLOORS } from '../config';
import { setTheme, theme } from '../theme';
import { proofStories } from '../theme/proof/stories';
import { hearthmoorTheme } from '../theme/hearthmoor';
import { kelpTheme } from '../theme/kelp';
import { applyIsland, encodeIsland, unpack, type IslandState } from './islandcode';

const was = theme();
afterAll(() => setTheme(was));
const town = (): IslandState => { const grid = makeWorldGrid(GRID_SEED); return { world: 'bay', seed: GRID_SEED, gen: -1, treeSeed: GRID_SEED, grid, occ: new Occupancy(grid, MAX_FLOORS, levelsFor(grid, GRID_SEED)), planted: new Map(), fields: new Set(), names: new Map(), signs: new Map(), stories: new Map() }; };
const trip = async (s: IslandState) => { const t = town(); applyIsland(await unpack(await encodeIsland(s)), t); return t; };

describe('story props in island codes', () => {
  for (const [name, base] of [['bay', was], ['a world with fields', hearthmoorTheme], ['a world with tubes', kelpTheme]] as const) {
    it(`come back in ${name}, and leave a town without them as it was`, async () => {
      setTheme({ ...base, stories: proofStories });
      const s = town(), plain = await encodeIsland(s);
      setTheme(base);
      expect(await encodeIsland(town())).toBe(plain);
      setTheme({ ...base, stories: { props: Array(5).fill(proofStories.props[0]) } });
      s.stories!.set(40, 0).set(300, 12); // (12: the fifth prop, placed by Generate)
      expect([...(await trip(s)).stories!]).toEqual([[40, 0], [300, 12]]);
    });
  }
});
