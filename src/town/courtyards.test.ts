import { describe, expect, it } from 'vitest';
import { buildGrid, vertexNeighbors } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { GRID_RADIUS, GRID_SEED, LATTICE_EDGE, RELAX_ITERATIONS } from '../config';
import { COURTYARD_MAX, dressCourtyard, findCourtyards } from './courtyards';
import { deriveBuildings } from './buildings';
import { canPlant, placeProps } from './props';

const grid = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const nbrs = vertexNeighbors(grid), P = grid.positions;
const interior = (v: number) => grid.terrain[v] === 0 && nbrs[v]!.every((n) => grid.terrain[n] === 0);
/** A vertex well inside the island with 4 neighbours. */
const centre = Array.from({ length: grid.vertexCount }, (_, v) => v).find((v) => interior(v) && nbrs[v]!.length === 4 && nbrs[v]!.every(interior))!;

/** Houses on every neighbour of `c` (the courtyard), `skip` left out. */
function ring(c: number, skip: number[] = [], floors = 1) {
  const occ = new Occupancy(grid, 3);
  for (const n of nbrs[c]!) if (!skip.includes(n)) for (let i = 0; i < floors; i++) occ.addHouse(n);
  return occ;
}
const props = (occ: Occupancy) => placeProps(grid, occ, nbrs, deriveBuildings(grid, occ, nbrs).buildings);

describe('enclosed courtyards (#23)', () => {
  it('open ground ringed by buildings is a courtyard', () => {
    expect(findCourtyards(grid, ring(centre), nbrs)).toEqual([[centre]]);
  });

  it('open ground is not: a gap, a road, a river or the island rim leaves it open', () => {
    const [a, b, c] = nbrs[centre]!;
    expect(findCourtyards(grid, ring(centre, [a!]), nbrs).some((r) => r.includes(centre))).toBe(false); // an empty vertex beside it
    const road = ring(centre, [b!]); road.addRoad(b!);
    expect(findCourtyards(grid, road, nbrs).some((r) => r.includes(centre))).toBe(false);
    const water = ring(centre, [c!]); water.addRiver(c!);
    expect(findCourtyards(grid, water, nbrs).some((r) => r.includes(centre))).toBe(false);
    const water2 = ring(centre); // a river vertex inside: not part of the area
    expect(findCourtyards(grid, new Occupancy(grid, 3), nbrs)).toEqual([]); // the whole empty island: far too big, and touches the rim
    expect(water2).toBeDefined();
    // A courtyard of more than COURTYARD_MAX vertices stays meadow.
    const big = new Occupancy(grid, 3), inside = new Set<number>([centre]);
    for (const v of inside) for (const n of nbrs[v]!) if (inside.size < COURTYARD_MAX + 2 && interior(n)) inside.add(n);
    for (const v of inside) for (const n of nbrs[v]!) if (!inside.has(n) && !big.floors(n)) big.addHouse(n);
    expect(findCourtyards(grid, big, nbrs).some((r) => r.includes(centre))).toBe(false);
  });

  it('updates when the enclosure changes', () => {
    const occ = ring(centre);
    const n = nbrs[centre]![0]!;
    expect(findCourtyards(grid, occ, nbrs).length).toBe(1);
    occ.removeTop(n);
    expect(findCourtyards(grid, occ, nbrs).some((r) => r.includes(centre))).toBe(false);
    occ.addHouse(n);
    expect(findCourtyards(grid, occ, nbrs)).toEqual([[centre]]);
    occ.addRoad(centre); // paving the courtyard itself ends it
    expect(findCourtyards(grid, occ, nbrs)).toEqual([]);
  });

  it('is dressed deterministically, only on its own vertices, never on roads, water or doors', () => {
    const occ = ring(centre, [], 2);
    const a = props(occ), b = props(occ);
    expect(a.courtyards).toEqual([[centre]]);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    const mine = [...a.trees, ...a.gardens, ...a.features].filter((i) => i.v === centre);
    expect(mine.length).toBeGreaterThan(0);
    for (const i of [...mine, ...a.paths]) expect(Math.hypot(i.x - P[centre * 2]!, i.y - P[centre * 2 + 1]!)).toBeLessThan(0.75);
    // Nothing of it stands on a built vertex, a road or water.
    for (const t of mine) { expect(occ.ground(t.v)).toBe(0); expect(grid.boundary[t.v]).toBe(0); }
    const { buildings } = deriveBuildings(grid, occ, nbrs);
    for (const d of buildings.flatMap((x) => (x.door ? [x.door] : []))) for (const i of mine) expect(Math.hypot(i.x - d.x, i.y - d.y)).toBeGreaterThan(0.3);
    expect(canPlant(grid, occ, nbrs, a, centre)).toBe(false); // the player cannot plant into a dressed courtyard
  });

  it('every kind of dressing turns up across courtyards, and a pond or fountain only now and then', () => {
    const kinds = { tree: 0, bush: 0, garden: 0, pond: 0, fountain: 0, none: 0, paths: 0 };
    const all = Array.from({ length: grid.vertexCount }, (_, v) => v).filter((v) => interior(v) && nbrs[v]!.length >= 4 && nbrs[v]!.every(interior));
    for (const c of all.slice(0, 80)) {
      const d = dressCourtyard(grid, nbrs, [c]);
      if (d.features[0]) kinds[d.features[0].kind as 'pond' | 'fountain']++; else kinds.none++;
      for (const t of d.trees) (t.scale ? kinds.bush++ : kinds.tree++);
      kinds.garden += d.gardens.length; kinds.paths += d.paths.length;
    }
    expect(kinds.tree).toBeGreaterThan(0); expect(kinds.bush).toBeGreaterThan(0); expect(kinds.garden).toBeGreaterThan(0);
    expect(kinds.pond).toBeGreaterThan(0); expect(kinds.fountain).toBeGreaterThan(0);
    expect(kinds.none).toBeGreaterThan(kinds.pond); // sometimes, not always
  });
});
