import { beforeAll, describe, expect, it } from 'vitest';
import { setTheme } from '../theme';
import { cloudTheme } from '../theme/cloud';
import { levelsFor, makeWorldGrid } from '../grid/worldgrid';
import { Occupancy } from '../grid/occupancy';
import type { Grid } from '../grid/grid';
import { MAX_FLOORS } from '../config';
import { canBridge, islandsOf, landingOk } from './bridges';
import { applyIsland, encodeIsland, unpack, type IslandState } from './islandcode';

const fresh = (g: Grid) => new Occupancy(g, MAX_FLOORS, levelsFor(g, 1));

/** A bridge a-b and a dock site under it. */
function crossing(g: Grid): { a: number; b: number; v: number } {
  const occ = fresh(g), isle = islandsOf(g), ends = Array.from({ length: g.vertexCount }, (_, v) => v).filter((v) => landingOk(g, occ, v));
  const sites = Array.from({ length: g.vertexCount }, (_, v) => v).filter((v) => occ.canAdd(v, 'pier'));
  for (const a of ends) for (const b of ends) {
    if (!canBridge(g, occ, isle, a, b)) continue;
    const v = sites.find((s) => occ.dockMeets(s, a, b));
    if (v !== undefined) return { a, b, v };
  }
  throw new Error('no crossing');
}

describe('docks and sky bridges', () => {
  beforeAll(() => setTheme(cloudTheme));

  it('refuses a dock under a bridge', () => {
    const g = makeWorldGrid(7), { a, b, v } = crossing(g), occ = fresh(g);
    occ.addBridge(a, b);
    expect(occ.canAdd(v, 'pier')).toBe(false);
    expect(occ.addPier(v)).toBe(false);
    expect(occ.hasPier(v)).toBe(false);
    occ.removeBridges(() => true);
    expect(occ.addPier(v)).toBe(true);
  });

  it('refuses a bridge over a dock', () => {
    const g = makeWorldGrid(7), { a, b, v } = crossing(g), occ = fresh(g), isle = islandsOf(g);
    expect(occ.addPier(v)).toBe(true);
    expect(canBridge(g, occ, isle, a, b)).toBe(false);
    expect(canBridge(g, occ, isle, b, a)).toBe(false);
  });

  it('loads a town and its island code that already cross, losing nothing', async () => {
    const g = makeWorldGrid(7), { a, b, v } = crossing(g), occ = fresh(g);
    expect(occ.addPier(v)).toBe(true);
    for (const u of [a, b]) expect(occ.addRoad(u)).toBe(true);
    occ.addBridge(a, b); // (as an older build allowed)
    const s: IslandState = { world: 'cloudrest', seed: 7, gen: -1, treeSeed: 7, grid: g, occ, planted: new Map(), names: new Map(), signs: new Map() };
    const code = await encodeIsland(s);
    const g2 = makeWorldGrid(7), occ2 = fresh(g2);
    applyIsland(await unpack(code), { ...s, grid: g2, occ: occ2 });
    expect(occ2.hasPier(v)).toBe(true);
    expect(occ2.bridges).toEqual(occ.bridges);
    expect(occ2.sound()).toBe(true);
    for (let u = 0; u < g.vertexCount; u++) expect(occ2.raw(u)).toEqual(occ.raw(u));
  });
});
