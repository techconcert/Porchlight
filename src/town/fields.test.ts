import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildGrid, vertexNeighbors } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { makeTerrain } from '../grid/terrain';
import { GRID_RADIUS, GRID_SEED, LATTICE_EDGE, MAX_FLOORS, RELAX_ITERATIONS } from '../config';
import { setTheme } from '../theme';
import { bayTheme } from '../theme/bay';
import { hearthmoorTheme } from '../theme/hearthmoor';
import { setActiveWorld } from '../theme/registry';
import { visibleTools } from '../ui/tools';
import { deriveBuildings } from './buildings';
import { generateTown } from './generate';
import { applyIsland, encodeIsland, unpack, type IslandState } from './islandcode';
import { fieldKindIndex, fieldMarksAt, placeSites, type Site } from './sites';
import { buildWalkGraph } from './walks';

const grid = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const nbrs = vertexNeighbors(grid);

function sitesOf(occ: Occupancy, fields: ReadonlySet<number>, seed = 7): Site[] {
  const buildings = deriveBuildings(grid, occ, nbrs).buildings;
  return placeSites(grid, occ, nbrs, buildWalkGraph(grid, occ, nbrs, buildings), buildings, seed, undefined, fields);
}
const state = (occ: Occupancy, fields: Set<number>): IslandState => ({ seed: GRID_SEED, gen: -1, treeSeed: GRID_SEED, grid, occ, planted: new Map(), fields, names: new Map(), signs: new Map() });

describe('player fields (#182)', () => {
  beforeAll(() => { setTheme(hearthmoorTheme); setActiveWorld('hearthmoor'); });
  afterAll(() => { setTheme(bayTheme); setActiveWorld('bay'); });

  const town = () => { const occ = new Occupancy(grid, MAX_FLOORS, makeTerrain(grid, GRID_SEED)); generateTown(grid, occ, nbrs, 7); return occ; };
  /** A vertex where a field can be laid out (found by trying marks one by one). */
  const spot = (occ: Occupancy, not: ReadonlySet<number> = new Set()) => { for (let v = 0; v < grid.vertexCount; v++) if (!not.has(v) && sitesOf(occ, new Set([...not, v])).some((s) => s.mark === v)) return v; return -1; };

  it('the Field tool exists in Hearthmoor only', () => {
    expect(fieldKindIndex()).toBeGreaterThanOrEqual(0);
    expect(visibleTools([]).some((t) => t.id === 'field')).toBe(true);
    setTheme(bayTheme);
    expect(fieldKindIndex()).toBe(-1);
    expect(visibleTools([]).some((t) => t.id === 'field')).toBe(false);
    setTheme(hearthmoorTheme);
  });

  it('a mark becomes a strip field on free land, claiming its cells; the same marks always give the same fields', () => {
    const occ = town(), v = spot(occ);
    expect(v).toBeGreaterThanOrEqual(0);
    const a = sitesOf(occ, new Set([v])), b = sitesOf(occ, new Set([v]));
    const f = a.find((s) => s.mark === v)!;
    expect(f.kind).toBe(fieldKindIndex());
    expect(f.cells).toContain(v);
    for (const c of f.cells) { expect(occ.floors(c)).toBe(0); expect(a.filter((s) => s.cells.includes(c)).length).toBe(1); }
    expect(fieldMarksAt(a, v)).toEqual([v]);
    expect(a.map((s) => [s.id, s.mark])).toEqual(b.map((s) => [s.id, s.mark]));
  });

  it('removing the mark removes the field; building over it forgets it', () => {
    const occ = town(), v = spot(occ);
    expect(sitesOf(occ, new Set()).some((s) => s.mark === v)).toBe(false);
    const f = sitesOf(occ, new Set([v])).find((s) => s.mark === v)!;
    const c = f.cells.find((x) => occ.canAdd(x, 'house'))!;
    expect(occ.addHouse(c)).toBe(true);
    expect(sitesOf(occ, new Set([v])).some((s) => s.mark === v)).toBe(false);
  });

  it('a field laid out on a hill or in the sea is refused', () => {
    const occ = town(), sea = Array.from({ length: grid.vertexCount }, (_, v) => v).find((v) => grid.terrain[v] !== 0)!;
    expect(sitesOf(occ, new Set([sea])).some((s) => s.mark === sea)).toBe(false);
  });

  it('fields survive an island code round trip; a code without fields is the same as before', async () => {
    const occ = town(), v1 = spot(occ), v2 = spot(occ, new Set([v1])), fields = new Set([v1, v2].filter((v) => v >= 0));
    const plain = await encodeIsland(state(occ, new Set()));
    expect(await encodeIsland({ ...state(occ, new Set()), fields: undefined })).toBe(plain);
    const code = await encodeIsland(state(occ, fields));
    expect(code).not.toBe(plain);
    const u = await unpack(code);
    const back = state(new Occupancy(grid, MAX_FLOORS, makeTerrain(grid, GRID_SEED)), new Set());
    // (the baseline of an edit-free island is an empty occupancy of the seed; apply onto the same)
    applyIsland(u, back);
    expect([...back.fields!].sort((a, b) => a - b)).toEqual([...fields].sort((a, b) => a - b));
    const old = await unpack(plain), none = state(new Occupancy(grid, MAX_FLOORS, makeTerrain(grid, GRID_SEED)), new Set());
    applyIsland(old, none);
    expect(none.fields!.size).toBe(0);
  });
});
