import { describe, expect, it } from 'vitest';
import { GRID_RADIUS, LATTICE_EDGE, MAX_FLOORS, RELAX_ITERATIONS } from '../config';
import { buildGrid, vertexNeighbors, type Grid } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { makeRng } from '../grid/rng';
import { makeTerrain } from '../grid/terrain';
import { generateTown } from './generate';
import { MAX_BYTES, MAX_CODE, applyIsland, encodeIsland, extractCode, unpack, type IslandState } from './islandcode';

const grids = new Map<number, Grid>();
const gridOf = (seed: number) => grids.get(seed) ?? grids.set(seed, buildGrid({ radius: GRID_RADIUS, seed, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS })).get(seed)!;
const fresh = (seed: number, grid: Grid = gridOf(seed)): IslandState => ({ seed, treeSeed: seed, grid, occ: new Occupancy(grid, MAX_FLOORS, makeTerrain(grid, seed)), planted: new Map(), names: new Map(), signs: new Map() });
const dump = (s: IslandState) => Array.from({ length: s.grid.vertexCount }, (_, v) => JSON.stringify([s.occ.raw(v), Array.from({ length: s.occ.floors(v) }, (_, l) => s.occ.paint(v, l))])).join();

/** A generated town, then a few thousand random player edits of every kind. */
function played(seed: number, edits = 4000): IslandState {
  const s = fresh(seed), { grid, occ } = s, rng = makeRng(seed), pick = (n: number) => Math.floor(rng() * n);
  generateTown(grid, occ, vertexNeighbors(grid), seed + 5);
  for (let i = 0; i < edits; i++) {
    const v = pick(grid.vertexCount);
    [() => occ.addHouse(v, rng() < 0.3), () => occ.addRoad(v), () => occ.addRiver(v), () => occ.addPier(v), () => occ.removeTop(v), () => occ.removeAt(v, pick(MAX_FLOORS)), () => occ.raise(v), () => occ.lower(v), () => occ.fillGap(v, pick(MAX_FLOORS), rng() < 0.5), () => { if (occ.floors(v)) occ.setPaint(v, pick(occ.floors(v)), pick(6)); }][pick(10)]!();
  }
  s.treeSeed = seed + 5;
  s.planted.set(10, 1).set(900, 2);
  s.names.set(33, 'Honeysuckle Cottage').set(44, 'Ünïcode 🏡');
  s.signs.set(55, 3);
  return s;
}

const load = async (code: string) => { const u = await unpack(code), s = fresh(u.seed); applyIsland(u, s); return s; };
/** Re-pack tampered bytes the way a hostile code would. */
async function pack(bytes: Uint8Array): Promise<string> {
  const z = new Uint8Array(await new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
  return 'PL1-' + btoa(String.fromCharCode(...z)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

describe('island codes (#80)', () => {
  it('reproduces a generated and heavily edited island exactly, on several maps', async () => {
    for (const seed of [1, 77]) {
      const a = played(seed), code = await encodeIsland(a);
      expect(a.occ.sound()).toBe(true);
      const b = await load(code);
      expect(dump(b)).toBe(dump(a));
      expect([b.seed, b.treeSeed]).toEqual([seed, seed + 5]);
      expect([[...b.planted], [...b.names], [...b.signs]]).toEqual([[...a.planted], [...a.names], [...a.signs]]);
      expect(code.length).toBeLessThan(12_000);
      console.log(`seed ${seed}: ${code.length} characters`);
    }
  }, 240_000);

  it('an empty island is a very short code; a link holds one', async () => {
    const code = await encodeIsland(fresh(1));
    expect(code.length).toBeLessThan(120);
    expect(extractCode(`  https://example.org/play/#i=${code}  `)).toBe(code);
    expect(extractCode(code)).toBe(code);
  });

  it('refuses what is not a code, oversized input, and compression bombs', async () => {
    for (const bad of ['', 'hello', 'PL1-', 'PL1-<script>', 'PL2-abc', 'PL1-' + 'A'.repeat(MAX_CODE)]) expect(extractCode(bad)).toBeNull();
    await expect(unpack('PL1-AAAA')).rejects.toThrow();
    await expect(unpack(await pack(new Uint8Array(MAX_BYTES * 20)))).rejects.toThrow('too large');
  });

  it('refuses tampered contents: cut short, trailing bytes, impossible states', async () => {
    const a = played(1, 500), good = (await unpack(await encodeIsland(a))).bytes, V = a.grid.vertexCount;
    const tryLoad = async (b: Uint8Array) => load(await pack(b));
    await expect(tryLoad(good.slice(0, 200))).rejects.toThrow();
    await expect(tryLoad(Uint8Array.from([...good, 0]))).rejects.toThrow();
    const edge = a.grid.boundary.indexOf(1);
    const poke = (at: number, value: number) => { const b = good.slice(); b[at] = value; return b; };
    await expect(tryLoad(poke(11 + edge, 1))).rejects.toThrow(); // a road on the outer boundary
    await expect(tryLoad(poke(11 + V + edge, 200))).rejects.toThrow(); // 200 storeys
    await expect(tryLoad(poke(11 + 2 * V + edge, 3))).rejects.toThrow(); // a hill on the pinned coast
    await expect(tryLoad(poke(1, 0))).rejects.toThrow('another island shape');
    // Random corruption never gets anything unsound through.
    const rng = makeRng(9);
    for (let i = 0; i < 30; i++) {
      const b = poke(11 + Math.floor(rng() * (good.length - 11)), Math.floor(rng() * 256));
      try { expect((await tryLoad(b)).occ.sound()).toBe(true); } catch (e) { expect((e as Error).message).toMatch(/bad value|cut short|too large/); }
    }
  }, 240_000);
});
