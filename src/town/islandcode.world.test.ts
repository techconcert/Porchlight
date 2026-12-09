import { afterEach, describe, expect, it } from 'vitest';
import { GRID_RADIUS, LATTICE_EDGE, MAX_FLOORS, RELAX_ITERATIONS } from '../config';
import { buildGrid, vertexNeighbors, type Grid } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { makeTerrain } from '../grid/terrain';
import { generateTown } from './generate';
import { applyIsland, encodeIsland, extractCode, unpack, type IslandState } from './islandcode';
import { setActiveWorld } from '../theme/registry';

const grids = new Map<number, Grid>();
const gridOf = (seed: number) => grids.get(seed) ?? grids.set(seed, buildGrid({ radius: GRID_RADIUS, seed, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS })).get(seed)!;
const fresh = (seed: number, grid: Grid = gridOf(seed)): IslandState => ({ seed, gen: -1, treeSeed: seed, grid, occ: new Occupancy(grid, MAX_FLOORS, makeTerrain(grid, seed)), planted: new Map(), names: new Map(), signs: new Map() });
const dump = (s: IslandState) => Array.from({ length: s.grid.vertexCount }, (_, v) => JSON.stringify([s.occ.raw(v), Array.from({ length: s.occ.floors(v) }, (_, l) => s.occ.paint(v, l))])).join();


/** FNV-1a of the island's contents: seed, Generate seed, tree seed, every cell and its paint, trees, names and signs. */
const fnv = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); };
const digest = (s: IslandState, gen = true) => fnv(JSON.stringify([s.seed, gen ? s.gen : -1, s.treeSeed, dump(s), [...s.planted], [...s.names], [...s.signs]]));
const generated = (seed: number, gen: number): IslandState => { const s = fresh(seed); generateTown(s.grid, s.occ, vertexNeighbors(s.grid), gen); s.gen = s.treeSeed = gen; return s; };

/**
 * Real codes written by the Release 8 code path (commit 2b27ddd: src/town/islandcode.ts, and the PL1 writer of its test), each with the digest of the island they were made from.
 * Island codes now carry the world (R9-TS-13): a Bay code has no tag, so these are also what the Bay writes today.
 */
const R8_BASE32 = [
 {
  "code": "AAAAAB",
  "digest": "7a533731"
 },
 {
  "code": "JAAAABAADD",
  "digest": "e67da10f"
 },
 {
  "code": "KAAA-AFAA-AMAE-1HBV-EACD-KAZA-TTGJ-7ABV-MGT3-JBXH-DJQB-XCBR-ATQB-35DJ-QBU7-QBXG-T7QB-UPRA-B35D-HV43-BDEV-DJPM-DTAC-TRAB-T7BA-WJEB-BXAT-JEAX-G7TK-4ECT-3FJG-JTAM-WTCD-KJCM-TCAE-GXB2-BBZA-NJQB-WUXH-DJRG-T7QB-35DJ-T4A5-RAJV-GT4A-5DUX-2DDJ-PVRT-JAJ3-HAJF-TQUA-BAAZ-GT7Q-B35D-UXGM-HAPE-J5DE-D3E7-QB35-DEDT-AE3C-43BB-EHAM-GTJQ-EEB5-DAEU-5DAE-CXTP-AT5U-TPAU-PTFU-A7HA-PFPW-DJPE-A7AC-UXHD-JRGT-7QB3-5DHD-TG37-B37A-TWED-5T7G-TJCM-APDT-JGA4-CABB-GHTK-ZGT3-KBXG-BBMA-UB3B-BGTH-4CU3-APQB-35DB-5DPJ-AJAE-NDJQ-UXGG-U3AG-DJRG-T6DT-CB9D-TGET-XCBT-RAAS-UXGN-EBBD-TETP-UAAV-UXGT-5DUX-HDJQ-U3BC-A5BD-VBAH-APHA-JPUT-7ABZ-JEXA-SBXG-MGT7-QB35-DGBB-MCB3-DATY-BEQB-35DU-XGCA-GJTA-JPB7-BPCC-CDGA-KT5D-UXGT-7BXH-TB35-DCT5-DEDJ-RGT6-DJRH-AEEP-AKAT-5T4Q-ATPN-JQUQ-AB2Y-GBCB-GVDS-Q4V2-V76Y-PQYZ-34KA-JQ22-J8DB-P8VU-PR3R-RG8T-8SPQ-2ZJ4-KA9C-S31J-MA7A-3",
  "digest": "45b7f24b"
 }
] as const;
const R8_PL1 = [
 {
  "code": "PL1-1Vg7kiNFEM1PD5FZEjhcYPHxOQAO1yCWCQyIHYPFwMffC2wEwQk4xF4IH6OJ_NSnpZZWPdsxM1vGSF2V-fLly8ySRnj3HwAIAHwJi6VS8gDgqCBaROoRqJKqat0wMztWbY_gOypaXWxbBCQPzdQei6g4sIIeQFSl2IYGFImWImoBNbGKGrVDifixp-7uIRSSp1H2WBElUorgIoYRbwNVfCu4iqdVzLamYzbFyUE1ESiVJKiK8YzTo7800wluWdKwRSR1FqfueUlX-pJ7NeDM2P6YaqCsB9ACUkCNt1YnrKUJZZO1NizfOB7PI9dKqOhRoCFqqipNNRBAgYAcWkGmNO9719IzG7UEBFIar10rRbSGVHCRo6gcG9N2prUDWjAtblESoZh1TaV1iEa7lNLqo14t7w7PtqpadXGi4OMTaTpv9J73RjMailZxjYIP2h4iX2ADI-sqKGANXJxGNKGnbyS1Tk-JZlGtYFpHTCIBCVZuemhUg-FSf5XomxxQLdkc0fUxa37qhpLzUzpGmxvVHDCVhCruhiBw7NZuqGoK5eWiPgUx9bbFnmTB0rlq8BYdVY-8-zS4Vq6dj9Ax65fKTSnjkL1ms5XaB-WQJJvNNAy31hsgVnGJvDlrUb3Zc4YHUz0RPO-emFnwzvGCZ7p5V9WXuNkEWJuCEn1Zrw_JNtFUpLaFH0bTjMRPl1eC6hMBEJ6a8HAKSKOxI3D392eyDRqegQCBcXRkAOIWiQcOPTy21wUlmoCAoXqT14mYiNIOkyibJzYEROrcgR3EeLVw1Tu3CI36GJtpaTdwXChwaZkn5TtMnZGYWiZ8zduExkaemC1fHFzuUkkEWqWDjafrgkNOq_y7wASL4pn2LXFXncKEsQNxNZ_a3hiE-4Z5YSs2EVuhGIC5uVSSnMSskrSIhSM6jnUdQ3MrL9XNGhmrNH7KkXIIiaEBpW98zpOxwJ4aDR3O3vM1vbBucRohbNgNBD3pnBCECsJQ3V2YTro6IsYeMg6lWjQvwemYtpNQkqYMjaksBQBBvRSiIE3KWFNlnq59aqHLAYtRb4GZF7dNJhe3w5AC9fuB2wzQAtSq4VXLDjGqXDsjuCy1WMiXKIS0ODq7CZs9sg2eze7Ckk4GD8dYXL8fjkYM05QkU2SKexG9m6iPETqE1YqQeLLIOJm23O-gVDOmCbuej1mXkt93zdus5xWX-WzrzGo-C7MWdxuXZ1ozzPN5xp_VmtsfK8xpbebzYj0Gf_-1J2xibUr1dtuPju5NUCtG2yXYVszPuKvXEp1X3u0cdSec9Y656Uvtk6xtH0ZP89F1OfQzxj9dj6ayQw43QVw3uu0ntXU4hJNvfU-5rod9AQ0yfE3fRaU1BLx0heyR_wvQ8GRtnv2rthuA1kzvtnlciLYlm0_9tLjGeJD2BkrnTHZqli_2gdlt9bSGi3Kh454X4Iu_0z6y_J_htS57PuoEBflP-9Xhm69_eHhz_8dvv7_-5df7V98_vH3748_38O1XH96_-fDP64ef7l_9-9e7vwHhO_4f",
  "digest": "778be216"
 }
] as const;

afterEach(() => setActiveWorld('bay'));

describe('Release 8 codes still open in the Bay (R9-PB-04)', () => {
  it('base32 codes decode to the island they were made from, and the Bay writes the same text again', async () => {
    for (const c of R8_BASE32) {
      const u = await unpack(c.code);
      expect(u.world).toBe('bay');
      const s = fresh(u.seed);
      applyIsland(u, s);
      expect(digest(s)).toBe(c.digest);
      expect(s.occ.sound()).toBe(true);
      expect(await encodeIsland(s)).toBe(c.code);
    }
  }, 120_000);
  it('PL1 codes decode to the island they were made from', async () => {
    for (const c of R8_PL1) {
      expect(c.code.startsWith('PL1-')).toBe(true);
      const u = await unpack(c.code);
      expect(u.world).toBe('bay');
      const s = fresh(u.seed);
      applyIsland(u, s);
      expect(digest(s, false)).toBe(c.digest);
    }
  }, 120_000);
});

describe('island codes carry the world (R9-TS-13)', () => {
  it('a code for another world round-trips with its world, and the same island is a different code', async () => {
    const a = generated(3, 41), bayCode = await encodeIsland(a);
    a.occ.addRoad(a.grid.vertexCount - 1); // (an edit, so the code holds a diff)
    setActiveWorld('kelp');
    const kelpCode = await encodeIsland(a), u = await unpack(kelpCode);
    expect(u.world).toBe('kelp');
    expect(kelpCode).not.toBe(await encodeIsland({ ...a, world: 'bay' }));
    const b = fresh(u.seed);
    applyIsland(u, b);
    expect(digest(b)).toBe(digest(a));
    expect((await unpack(bayCode)).world).toBe('bay');
    expect((await unpack(await encodeIsland({ ...a, world: 'wildwood' }))).world).toBe('wildwood');
  }, 120_000);
  it('every world index round-trips, an unknown index is refused, and an untagged code is the Bay', async () => {
    const empty = fresh(1);
    for (const w of ['bay', 'reddust', 'kelp', 'lantern', 'hearthmoor', 'oasis', 'frostfjord', 'cloudrest', 'wildwood'] as const) expect((await unpack(await encodeIsland({ ...empty, world: w }))).world).toBe(w);
    expect(await encodeIsland({ ...empty, world: 'bay' })).toBe('AAAAAB');
    await expect(unpack('4' + 'P' + 'AAAAAB')).rejects.toThrow(); // (tag 00100, index 15: no such world)
    expect(extractCode('https://example.org/#i=' + (await encodeIsland({ ...empty, world: 'kelp' })))).not.toBeNull();
  });
});
