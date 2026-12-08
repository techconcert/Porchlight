import { describe, expect, it } from 'vitest';
import { GRID_RADIUS, LATTICE_EDGE, MAX_FLOORS, RELAX_ITERATIONS } from '../config';
import { buildGrid, vertexNeighbors, type Grid } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { makeRng } from '../grid/rng';
import { makeTerrain } from '../grid/terrain';
import { generateTown } from './generate';
import { MAX_BYTES, MAX_CODE, SEED_BITS, GEN_BITS, applyIsland, encodeIsland, extractCode, newSeed, unpack, type IslandState } from './islandcode';

const grids = new Map<number, Grid>();
const gridOf = (seed: number) => grids.get(seed) ?? grids.set(seed, buildGrid({ radius: GRID_RADIUS, seed, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS })).get(seed)!;
const fresh = (seed: number, grid: Grid = gridOf(seed)): IslandState => ({ seed, gen: -1, treeSeed: seed, grid, occ: new Occupancy(grid, MAX_FLOORS, makeTerrain(grid, seed)), planted: new Map(), names: new Map(), signs: new Map() });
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
  s.gen = seed + 5;
  s.planted.set(10, 1).set(900, 2);
  s.names.set(33, 'Honeysuckle Cottage').set(44, 'Ünïcode 🏡');
  s.signs.set(55, 3);
  return s;
}

/** The old PL1 writer, kept here to test that old codes still load. */
async function encodeV1(s: IslandState): Promise<string> {
  const { grid, occ } = s, V = grid.vertexCount, base = new Occupancy(grid, MAX_FLOORS, makeTerrain(grid, s.seed)), out: number[] = [];
  const u8 = (n: number) => out.push(n & 255), u16 = (n: number) => { u8(n >> 8); u8(n); }, u32 = (n: number) => { u16(n >>> 16); u16(n); };
  u8(1); u16(V); u32(s.seed); u32(s.treeSeed);
  const raw = Array.from({ length: V }, (_, v) => occ.raw(v));
  for (const c of raw) u8(+c.road | (+c.river << 1) | (+c.pier << 2) | (+c.generated << 3));
  for (const c of raw) u8(c.floors);
  raw.forEach((c, v) => u8(c.level - base.level(v)));
  raw.forEach((c, v) => {
    if (!c.floors) return;
    u16(c.shop); u16(c.gap);
    for (let l = 0; l < c.floors; l++) u8(occ.paint(v, l) + 1);
  });
  u16(s.planted.size);
  for (const [v, k] of s.planted) { u16(v); u8(k); }
  u16(s.names.size);
  for (const [v, name] of s.names) { const b = new TextEncoder().encode(name); u16(v); u8(b.length); for (const x of b) u8(x); }
  u16(s.signs.size);
  for (const [v, t] of s.signs) { u16(v); u8(t); }
  const z = new Uint8Array(await new Response(new Blob([Uint8Array.from(out) as BlobPart]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
  return 'PL1-' + btoa(String.fromCharCode(...z)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}


const load = async (code: string) => { const u = await unpack(code), s = fresh(u.seed); applyIsland(u, s); return s; };
/** Re-pack tampered bytes the way a hostile old code would. */
async function pack(bytes: Uint8Array): Promise<string> {
  const z = new Uint8Array(await new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
  return 'PL1-' + btoa(String.fromCharCode(...z)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
const same = (a: IslandState, b: IslandState) => {
  expect(dump(b)).toBe(dump(a));
  expect([b.seed, b.treeSeed]).toEqual([a.seed, a.treeSeed]);
  expect([[...b.planted], [...b.names], [...b.signs]]).toEqual([[...a.planted], [...a.names], [...a.signs]]);
  expect(b.occ.sound()).toBe(true);
};
/** `n` edits that took effect (random kinds, random places). */
function edit(s: IslandState, n: number, rng = makeRng(n + 3)): void {
  const { grid, occ } = s, pick = (k: number) => Math.floor(rng() * k);
  for (let done = 0, tries = 0; done < n && tries < 100_000; tries++) {
    const v = pick(grid.vertexCount), ops = [() => occ.addHouse(v, rng() < 0.3), () => occ.addRoad(v), () => occ.addRiver(v), () => occ.addPier(v), () => occ.removeTop(v), () => occ.raise(v), () => occ.lower(v), () => { if (!occ.floors(v)) return false; occ.setPaint(v, pick(occ.floors(v)), pick(6)); return true; }];
    if (ops[pick(ops.length)]!()) done++;
  }
}
const generated = (seed: number, gen: number): IslandState => { const s = fresh(seed); generateTown(s.grid, s.occ, vertexNeighbors(s.grid), gen); s.gen = s.treeSeed = gen; return s; };

describe('island codes (#80, #99)', () => {
  it('reproduces a generated and heavily edited island exactly, on several maps', async () => {
    for (const seed of [1, 77]) {
      const a = played(seed), code = await encodeIsland(a);
      expect(a.occ.sound()).toBe(true);
      same(a, await load(code));
      expect(code.length).toBeLessThan(12_000);
      console.log(`seed ${seed}: ${code.length} characters`);
    }
  }, 240_000);

  it('round-trips random edits, with and without Generate, names, signs, trees, paint and levels', async () => {
    const rng = makeRng(5);
    for (let i = 0; i < 6; i++) {
      const seed = [3, 9, 2 ** 25 + 17, 0x7fffffff, 40, 12][i]!, a = i % 2 ? generated(seed, [7, 2 ** 20 + 3, 0, 55][i % 4]!) : fresh(seed);
      edit(a, 3 + Math.floor(rng() * 60), makeRng(i + 1));
      if (i === 2) a.treeSeed = 123456789; // (not derivable)
      if (i > 0) { a.planted.set(4 + i, (i % 3) as 0 | 1 | 2); a.names.set(30 + i, ['Ünï 🏡', 'Rose', '花の家', 'A'.repeat(24)][i % 4]!); a.signs.set(50 + i, i % 5); }
      same(a, await load(await encodeIsland(a)));
    }
  }, 240_000);

  it('an untouched island is 6 characters, a generated one 10; a link holds one', async () => {
    const empty = await encodeIsland(fresh(1)), gen = await encodeIsland(generated(1, 99));
    expect([empty.length, gen.length]).toEqual([6, 10]);
    same(generated(1, 99), await load(gen));
    expect(extractCode(`  https://example.org/play/#i=${empty}  `)).toBe(empty);
    expect(extractCode(empty.toLowerCase().replace(/(.{3})/, '$1 - '))).toBe(empty);
    expect(newSeed() < 2 ** SEED_BITS && newSeed(GEN_BITS) < 2 ** GEN_BITS).toBe(true);
  }, 120_000);

  it('picks whichever of "with Generate" and "without" is shorter, and stays lossless when building came before Generate', async () => {
    const a = fresh(2);
    edit(a, 15, makeRng(2)); // built first
    generateTown(a.grid, a.occ, vertexNeighbors(a.grid), 31); // then Generate around it
    a.gen = a.treeSeed = 31;
    same(a, await load(await encodeIsland(a)));
    const b = generated(2, 31);
    b.gen = -1; // (a world loaded from an old code knows no Generate seed)
    b.treeSeed = 31;
    same(b, await load(await encodeIsland(b)));
  }, 120_000);

  it('code lengths (printed)', async () => {
    const rows: [string, number][] = [['empty island', (await encodeIsland(fresh(11))).length], ['generated, untouched', (await encodeIsland(generated(11, 4242))).length]];
    for (const n of [5, 20]) { const s = generated(11, 4242); edit(s, n, makeRng(n)); rows.push([`generated + ${n} edits`, (await encodeIsland(s)).length]); }
    const town = fresh(11), rng = makeRng(8), land = Array.from({ length: town.grid.vertexCount }, (_, v) => v).filter((v) => town.occ.buildable(v));
    for (let i = 0; i < 400 && land.length; i++) town.occ.addRoad(land[Math.floor(rng() * land.length)]!);
    let houses = 0;
    for (let t = 0; t < 20_000 && houses < 50; t++) { const v = land[Math.floor(rng() * land.length)]!; if (town.occ.addHouse(v, rng() < 0.15)) houses++; }
    rows.push([`hand-built town, ${houses} houses`, (await encodeIsland(town)).length]);
    same(town, await load(await encodeIsland(town)));
    console.log('island code lengths (characters)\n' + rows.map(([k, n]) => `  ${k.padEnd(28)} ${n}`).join('\n'));
  }, 240_000);

  it('still loads old PL1 codes', async () => {
    const a = played(1, 400);
    a.gen = -1;
    const code = await encodeV1(a);
    expect(code.startsWith('PL1-')).toBe(true);
    expect(extractCode(`http://x/#i=${code}`)).toBe(code);
    same(a, await load(code));
  }, 120_000);

  it('refuses what is not a code, oversized input, and compression bombs', async () => {
    for (const bad of ['', 'hello', 'PL1-', 'PL1-<script>', 'A'.repeat(MAX_CODE + 1), '???', 'http://x/y']) expect(extractCode(bad)).toBeNull();
    await expect(unpack('PL1-AAAA')).rejects.toThrow();
    await expect(unpack('PL2-abc')).rejects.toThrow();
    await expect(unpack(await pack(new Uint8Array(MAX_BYTES * 20)))).rejects.toThrow('too large');
  });

  it('refuses tampered old codes: cut short, trailing bytes, impossible states', async () => {
    const a = played(1, 500), good = (await unpack(await encodeV1(a)));
    if (good.v !== 1) throw new Error('v1 expected');
    const V = a.grid.vertexCount, bytes = good.bytes;
    const tryLoad = async (b: Uint8Array) => load(await pack(b));
    await expect(tryLoad(bytes.slice(0, 200))).rejects.toThrow();
    await expect(tryLoad(Uint8Array.from([...bytes, 0]))).rejects.toThrow();
    const edge = a.grid.boundary.indexOf(1);
    const poke = (at: number, value: number) => { const b = bytes.slice(); b[at] = value; return b; };
    await expect(tryLoad(poke(11 + edge, 1))).rejects.toThrow(); // a road on the outer boundary
    await expect(tryLoad(poke(11 + V + edge, 200))).rejects.toThrow(); // 200 storeys
    await expect(tryLoad(poke(11 + 2 * V + edge, 3))).rejects.toThrow(); // a hill on the pinned coast
    await expect(tryLoad(poke(1, 0))).rejects.toThrow('another island shape');
  }, 240_000);

  it('corrupted or random new codes are refused or load as a sound island, never throw anything else', async () => {
    const a = generated(1, 9);
    edit(a, 25, makeRng(4));
    a.names.set(20, 'Rose');
    const good = (await encodeIsland(a)).replace(/-/g, ''), rng = makeRng(9), chars = '23456789ABCDEFGHJKMNPQRSTUVWXYZ1';
    const attempt = async (code: string) => {
      try { expect((await load(code)).occ.sound()).toBe(true); } catch (e) { expect((e as Error).message).toMatch(/bad value|cut short|trailing|not a code|another/); }
    };
    await attempt(good.slice(0, 20));
    await attempt(good + 'ZZ');
    for (let i = 0; i < 40; i++) { const at = 2 + Math.floor(rng() * (good.length - 2)); await attempt(good.slice(0, at) + chars[Math.floor(rng() * 32)] + good.slice(at + 1)); }
    for (let i = 0; i < 40; i++) await attempt(Array.from({ length: 6 + Math.floor(rng() * 60) }, () => chars[Math.floor(rng() * 32)]).join(''));
  }, 240_000);
});
