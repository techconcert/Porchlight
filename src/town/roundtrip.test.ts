import { afterAll, describe, expect, it } from 'vitest';
import { MAX_FLOORS } from '../config';
import { vertexNeighbors, type Grid } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { makeRng } from '../grid/rng';
import { levelsFor, makeWorldGrid } from '../grid/worldgrid';
import { setTheme, theme, type Theme } from '../theme';
import { bayTheme } from '../theme/bay';
import { cloudTheme } from '../theme/cloud';
import { frostfjordTheme } from '../theme/frostfjord';
import { hearthmoorTheme } from '../theme/hearthmoor';
import { kelpTheme } from '../theme/kelp';
import { lanternTheme } from '../theme/lantern';
import { oasisTheme } from '../theme/oasis';
import { reddustTheme } from '../theme/reddust';
import { wildwoodTheme } from '../theme/wildwood';
import { activeWorld, setActiveWorld, type WorldId } from '../theme/registry';
import { canBridge, gapOf, islandsOf, tieBridge } from './bridges';
import { clearGenerated, generateTown } from './generate';
import { applyIsland, applyLand, encodeIsland, unpack, type IslandState } from './islandcode';
import { breakIsland, landOf, raiseIsland } from './islands';
import { cleanName, pruneEntries } from './names';
import { StoryShow } from './stories';

const TOWNS = 24; // (per world)
const WORLDS: [WorldId, Theme][] = [['bay', bayTheme], ['reddust', reddustTheme], ['kelp', kelpTheme], ['lantern', lanternTheme], ['hearthmoor', hearthmoorTheme], ['oasis', oasisTheme], ['frostfjord', frostfjordTheme], ['cloudrest', cloudTheme], ['wildwood', wildwoodTheme]];
const was = activeWorld().id;
afterAll(() => { setTheme(bayTheme); setActiveWorld(was); });

const fresh = (seed: number, grid: Grid): IslandState => ({ seed, gen: -1, treeSeed: seed, grid, occ: new Occupancy(grid, MAX_FLOORS, levelsFor(grid, seed)), planted: new Map(), fields: new Set(), names: new Map(), signs: new Map(), stories: new Map() });
const sorted = (m: Iterable<unknown>) => [...m].map((x) => JSON.stringify(x)).sort();
const dump = (s: IslandState) => {
  const cells = Array.from({ length: s.grid.vertexCount }, (_, v) => JSON.stringify([s.occ.raw(v), Array.from({ length: MAX_FLOORS }, (_, l) => s.occ.paint(v, l)), s.occ.tubeMask(v)]));
  return { cells, maps: [sorted(s.planted), sorted(s.fields!), sorted(s.names), sorted(s.signs), sorted(s.stories!)], bridges: s.occ.bridges, land: s.grid.islands ? landOf(s.grid) : null, seeds: [s.seed, s.treeSeed, s.gen] };
};

/** What the game does after every edit and every load: props that cannot stand go (and a two-cell prop finds its second cell), names and signs of what is gone too. */
const settle = (s: IslandState, show: StoryShow) => { show.sync(); pruneEntries(s.occ, s.names); pruneEntries(s.occ, s.signs); };
const showOf = (s: IslandState) => new StoryShow(s.stories!, theme().stories!.props, { grid: s.grid, occ: s.occ, nbrs: vertexNeighbors(s.grid), planted: s.planted });
const cellsOf = (show: StoryShow) => sorted([...show.standing.values()].map((p) => [p.v, p.spot.cells, p.spot.x, p.spot.z, p.spot.yaw]));

/** One town played with every tool the world has. `land`: also raise and break island land (the grid is then this town's own). */
function play(s: IslandState, rng: () => number, edits: number, land: boolean, gen: boolean): StoryShow {
  const pick = (n: number) => Math.floor(rng() * n), t = theme(), grid = s.grid, nbrs = vertexNeighbors(grid);
  if (gen) { s.gen = s.treeSeed = 1 + pick(1 << 19); generateTown(grid, s.occ, nbrs, s.gen); }
  // Land edits come first, as in the game each one carries the town over to the new land and drops what cannot stand there.
  if (land) for (let i = 0; i < 6; i++) (rng() < 0.5 ? raiseIsland : breakIsland)(grid, pick(grid.vertexCount));
  if (land) { const next = new Occupancy(grid, MAX_FLOORS); next.copyFrom(s.occ); s.occ = next; s.occ.prune(); const isle = islandsOf(grid); s.occ.removeBridges((b) => isle[b.a] === -1 || isle[b.b] === -1 || isle[b.a] === isle[b.b] || !gapOf(grid, b.a, b.b) || !s.occ.hasRoad(b.a) || !s.occ.hasRoad(b.b)); }
  const occ = s.occ, tubes = t.build.tubes, spot: number[] = [];
  // Edits gather in a few neighbourhoods, so stacks, gaps, rows and tubes meet each other.
  for (let i = 0; i < 6; i++) spot.push(pick(grid.vertexCount));
  const show = showOf(s);
  settle(s, show);
  if (gen) show.scatter(s.gen);
  const kinds = t.stories!.props.length;
  const near = () => { if (rng() < 0.2) return pick(grid.vertexCount); let v = spot[pick(spot.length)]!; for (let i = pick(4); i > 0; i--) v = nbrs[v]![pick(nbrs[v]!.length)]!; return v; };
  const family = () => pick(t.palette.wallFamilies.length + 1) - 1;
  const house = (v: number, shop: boolean) => {
    const gap = [0, 1, 2].find((l) => occ.isGap(v, l));
    if (gap !== undefined && rng() < 0.5) { if (occ.fillGap(v, gap, shop)) occ.setPaint(v, gap, family()); } else if (occ.addHouse(v, shop)) occ.setPaint(v, occ.floors(v) - 1, family());
  };
  const tools = [
    (v: number) => house(v, false), (v: number) => house(v, false), (v: number) => house(v, false), (v: number) => house(v, true),
    (v: number) => occ.addRoad(v), (v: number) => occ.addRoad(v), (v: number) => occ.addRiver(v), (v: number) => occ.addPier(v),
    (v: number) => occ.removeTop(v), (v: number) => occ.removeAt(v, pick(MAX_FLOORS)), (v: number) => (rng() < 0.6 ? occ.raise(v) : occ.lower(v)),
    (v: number) => { if (occ.floors(v)) occ.setPaint(v, pick(occ.floors(v)), family()); },
    (v: number) => { if (tubes) { if (rng() < 0.8) occ.addTube(v, pick(tubes.maxLevel), tubes.maxLevel); else occ.removeTube(v); } },
    (v: number) => { if (t.sites?.buildable && rng() < 0.3) s.fields!.add(v); },
    (v: number) => { if (rng() < 0.3) s.planted.set(v, pick(3) as 0 | 1 | 2); },
    (v: number) => { if (rng() < 0.3) { const n = cleanName(['Honeysuckle Cottage', 'Ünïcode 🏡', 'a', 'x'.repeat(40), ' "<b>" '][pick(5)]!); if (n) s.names.set(v, n); } },
    (v: number) => { if (rng() < 0.3 && t.trades.trades.length) s.signs.set(v, pick(t.trades.trades.length)); },
    (v: number) => { if (rng() < 0.3) show.add(v, pick(kinds)); },
    (v: number) => { show.remove(v); },
  ];
  for (let i = 0; i < edits; i++) {
    tools[pick(tools.length)]!(near());
    settle(s, show);
    if (gen && rng() < 0.01) { // Generate again over the town as it is
      s.gen = s.treeSeed = 1 + pick(1 << 19);
      clearGenerated(grid, occ, s.stories);
      show.sync();
      generateTown(grid, occ, nbrs, s.gen, show.reserved());
      settle(s, show);
      show.scatter(s.gen);
    }
  }
  // Props crowded against each other, so that two-cell ones and their neighbours want the same ground.
  for (let i = 0; i < 300; i++) {
    const up = [...show.standing.values()];
    let v = up.length && rng() < 0.85 ? up[pick(up.length)]!.v : near();
    for (let h = 1 + pick(2); h > 0; h--) v = nbrs[v]![pick(nbrs[v]!.length)]!;
    if (rng() < 0.05) show.remove(v); else show.add(v, pick(kinds));
  }
  settle(s, show);
  if (grid.islands) {
    const isle = islandsOf(grid), ends = Array.from({ length: grid.vertexCount }, (_, v) => v).filter((v) => isle[v]! >= 0);
    for (let i = 0, made = 0; i < 4000 && made < 3; i++) { const a = ends[pick(ends.length)]!, b = ends[pick(ends.length)]!; if (canBridge(grid, occ, isle, a, b) && tieBridge(occ, nbrs, a, b)) made++; }
    settle(s, show);
  }
  return show;
}

describe('a town loads from its own code exactly, in every world', () => {
  it.each(WORLDS)('%s', async (id, t) => {
    setTheme(t); setActiveWorld(id);
    const rng = makeRng(id.length * 7919 + id.charCodeAt(0)), grids = new Map<number, Grid>(), seeds = [11, 4321];
    const gridOf = (seed: number) => grids.get(seed) ?? grids.set(seed, makeWorldGrid(seed)).get(seed)!;
    for (let n = 0; n < TOWNS; n++) {
      const seed = seeds[n % 2]!, land = !!t.islands && n % 4 === 0;
      const s = fresh(seed, land ? makeWorldGrid(seed) : gridOf(seed)), show = play(s, rng, n === 0 ? 0 : 20 + Math.floor(rng() * 400), land, n % 12 === 5 || (land && n % 8 === 0)); // (a generated town whose land is edited afterwards, too)
      const code = await encodeIsland(s), u = await unpack(code);
      const grid = u.arch && (u.arch.flip.length || u.arch.step.length) ? makeWorldGrid(u.seed, !u.arch) : gridOf(u.seed);
      applyLand(u, grid);
      const back = fresh(u.seed, grid);
      applyIsland(u, back);
      const shown = showOf(back);
      settle(back, shown);
      expect(u.world).toBe(id);
      expect(cellsOf(shown), `${id} town ${n}: ${code}`).toEqual(cellsOf(show));
      if (u.gen < 0) s.gen = -1; // (the shorter code is written against the bare island: then it has no Generate seed to say)
      const a = dump(s), b = dump(back), bad = a.cells.flatMap((c, v) => (c === b.cells[v] ? [] : [`${v}: ${c} became ${b.cells[v]}`]));
      expect(bad.slice(0, 5), `${id} town ${n}: ${code}`).toEqual([]);
      expect({ ...b, cells: 0 }, `${id} town ${n}: ${code}`).toEqual({ ...a, cells: 0 });
      if (n % 6 === 5) expect(await encodeIsland(back)).toBe(code); // (the same text again)
    }
  });
});

// Found by the swarm (#243, oasis): the camel race took the cell the buried pot stands on once the code was loaded, and the pot was gone.
it('a saved oasis town with a prop beside a two-cell one opens with every prop', async () => {
  setTheme(oasisTheme); setActiveWorld('oasis');
  const code = 'EMVA-BACA-AACA-FTDB-TT77-7TDW-T3BA-D2MC-JMAB-R3AE-PTVA-DUJA-CBPF-ADBB-BMGT-4KAM-Q2HM-47TA-HDUE-EAEY-RA';
  const u = await unpack(code), s = fresh(u.seed, makeWorldGrid(u.seed));
  applyIsland(u, s);
  settle(s, showOf(s));
  expect(s.stories!.size).toBe(3);
  expect(await encodeIsland(s)).toBe(code);
});

// A two-cell prop's second plot is not in a code. Whatever is built on or beside it afterwards, the town and the code of it must agree on where the props stand.
describe('building on or beside the second plot of a prop, then loading', () => {
  const two = WORLDS.filter(([, t]) => t.stories!.props.some((p) => p.cells === 2));
  it.each(two)('%s', async (id, t) => {
    setTheme(t); setActiveWorld(id);
    const grid = makeWorldGrid(11), nbrs = vertexNeighbors(grid), rng = makeRng(243);
    let done = 0, moved = 0, lost = 0;
    for (const [i, prop] of t.stories!.props.entries()) {
      if (prop.cells !== 2) continue;
      for (let at = 0, tries = 0; at < 4 && tries < 3000; tries++) {
        const v = Math.floor(rng() * grid.vertexCount), start = fresh(11, grid), first = showOf(start);
        if (!first.add(v, i)) continue;
        at++;
        const second = first.standing.get(v)!.spot.cells[1]!;
        for (const u of [second, ...nbrs[second]!]) for (const build of ['house', 'road', 'river'] as const) {
          const s = fresh(11, grid), show = showOf(s);
          expect(show.add(v, i)).toBe(true);
          if (at % 2 === 0) for (let k = 0, w = u; k < 40 && s.stories!.size < 3; k++) { w = nbrs[w]![Math.floor(rng() * nbrs[w]!.length)]!; show.add(w, Math.floor(rng() * t.stories!.props.length)); } // (with neighbours that want the same ground)
          if (!(build === 'house' ? s.occ.addHouse(u, false) : build === 'road' ? s.occ.addRoad(u) : s.occ.addRiver(u))) continue;
          settle(s, show);
          done++;
          if (!show.standing.has(v)) lost++; else if (show.standing.get(v)!.spot.cells[1] !== second) moved++;
          const code = await encodeIsland(s), loaded = await unpack(code), back = fresh(loaded.seed, grid);
          applyIsland(loaded, back);
          const shown = showOf(back);
          settle(back, shown);
          const where = `${id} ${prop.id} at ${v}, ${build} on ${u}: ${code}`;
          expect(cellsOf(shown), where).toEqual(cellsOf(show));
          expect(dump(back), where).toEqual(dump(s));
        }
      }
    }
    expect(done).toBeGreaterThan(20);
    expect(moved).toBeGreaterThan(0); // (the edits did reach second plots)
    console.log(id, 'edits', done, 'second plot moved', moved, 'prop gone', lost);
  });
});
