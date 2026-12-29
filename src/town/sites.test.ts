import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildGrid, vertexNeighbors } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { GRID_RADIUS, GRID_SEED, LATTICE_EDGE, MAX_FLOORS, RELAX_ITERATIONS } from '../config';
import { setTheme, theme } from '../theme';
import { bayTheme } from '../theme/bay';
import { hearthmoorTheme } from '../theme/hearthmoor';
import { frostfjordTheme } from '../theme/frostfjord';
import { lanternTheme } from '../theme/lantern';
import { oasisTheme } from '../theme/oasis';
import { reddustTheme } from '../theme/reddust';
import { deriveBuildings } from './buildings';
import { generateTown } from './generate';
import { components } from './graph';
import { assignJobs } from './jobs';
import { attachSites, isSiteJob, placeSites, pickAct, rowPose, type Site } from './sites';
import { buildWalkGraph } from './walks';
import { Pedestrians } from './walkers';
import { Builder } from '../theme/geo';

const grid = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const nbrs = vertexNeighbors(grid);

function town(seed = 7) {
  const occ = new Occupancy(grid, MAX_FLOORS);
  generateTown(grid, occ, nbrs, seed);
  const t = { occ, buildings: [] as ReturnType<typeof deriveBuildings>['buildings'], walks: buildWalkGraph(grid, occ, nbrs, []), sites: [] as Site[] };
  const refresh = (mapSeed = seed) => {
    t.buildings = deriveBuildings(grid, occ, nbrs).buildings;
    t.walks = buildWalkGraph(grid, occ, nbrs, t.buildings);
    t.sites = placeSites(grid, occ, nbrs, t.walks, t.buildings, mapSeed);
    attachSites(t.walks, t.sites);
  };
  refresh();
  return Object.assign(t, { refresh });
}

describe.each([['hearthmoor', hearthmoorTheme], ['frostfjord', frostfjordTheme], ['lantern', lanternTheme], ['oasis', oasisTheme]] as const)('work sites in %s', (_name, th) => {
  beforeAll(() => setTheme(th));
  afterAll(() => setTheme(bayTheme));

  it('places sites on free land, deterministically, from the seed and the town', () => {
    const a = town(), b = town();
    expect(a.sites.length).toBeGreaterThan(0);
    expect(a.sites.map((s) => [s.id, s.kind, s.variant, s.x, s.y])).toEqual(b.sites.map((s) => [s.id, s.kind, s.variant, s.x, s.y]));
    for (const s of a.sites) for (const v of s.cells) { expect(a.occ.floors(v)).toBe(0); expect(a.occ.ground(v)).toBe(a.occ.hasPier(v) ? 7 : 0); }
    const claimed = a.sites.flatMap((s) => s.cells);
    expect(new Set(claimed).size).toBe(claimed.length);
    const other = placeSites(grid, a.occ, nbrs, buildWalkGraph(grid, a.occ, nbrs, a.buildings), a.buildings, 999);
    expect(other.map((s) => s.id).join()).not.toBe(a.sites.map((s) => s.id).join());
  });

  it('every spot is on the walk network, reachable from the homes', () => {
    const t = town(), comp = components(t.walks), homes = t.buildings.filter((x) => x.kind === 'home');
    for (const s of t.sites) for (const n of s.nodes) expect(homes.some((h) => comp[t.walks.doors.get(h.id)!] === comp[n])).toBe(true);
  });

  it('building over a site removes it; the rest stay', () => {
    const t = town(), n = t.sites.length;
    const s = t.sites.find((x) => t.occ.canAdd(x.cells[0]!, 'house'))!;
    expect(s).toBeDefined();
    expect(t.occ.addHouse(s.cells[0]!)).toBe(true);
    t.refresh();
    expect(t.sites.some((x) => x.id === s.id)).toBe(false);
    expect(t.sites.length).toBeGreaterThanOrEqual(Math.min(n - 1, 1));
  });

  it('a share of the residents get a site job, the rest keep shops; a removed site sends its workers back to a shop', () => {
    const t = town(), res = [...assignJobs(t, new Map()).values()], atSite = res.filter((r) => isSiteJob(r.work));
    expect(atSite.length).toBeGreaterThan(0);
    expect(atSite.length).toBeLessThan(res.length);
    expect(res.some((r) => r.work >= 0 && !isSiteJob(r.work))).toBe(true);
    const prev = new Map(res.map((r) => [r.key, r]));
    const none = { ...t, sites: [] as Site[] }, after = [...assignJobs(none, prev).values()];
    expect(after.some((r) => isSiteJob(r.work))).toBe(false);
    for (const r of atSite) { const b = after.find((x) => x.key === r.key)!; expect(b.work === -1 || !isSiteJob(b.work)).toBe(true); }
  });

  it('the crew stands at its spots at work in daylight, and nobody is out at night', () => {
    const t = town(), peds = new Pedestrians(t, grid.vertexCount * MAX_FLOORS);
    peds.rebuild(12);
    peds.season = 'summer';
    peds.reset(12);
    peds.update(12, 0.05);
    const out = peds.crew.workers;
    expect(out.length).toBeGreaterThan(0);
    for (const w of out) { const a = peds.actor(w.key)!; expect(a.act).toBe(w.kind); expect(a.x).toBe(w.x); }
    peds.reset(2);
    peds.update(2, 0.05);
    expect(peds.crew.workers.length).toBe(0);
  });

  it('every kind builds in every season and level of detail, props too, within a triangle budget', () => {
    for (const k of theme().sites!.kinds) {
      for (const season of ['spring', 'summer', 'autumn', 'winter'] as const) for (let variant = 0; variant < (k.variants ?? 1); variant++) {
        const tris = ([0, 1, 2] as const).map((lod) => { const b = new Builder(); k.build(b, { lod, season, variant }); return b.triangles; });
        expect(tris[2]).toBeLessThan(500);
        expect(tris[1]).toBeLessThanOrEqual(tris[0]!);
        expect(tris[0]).toBeLessThan(8000);
      }
      for (const a of k.acts) if (a.prop) { const b = new Builder(); a.prop(b); expect(b.triangles).toBeGreaterThan(0); expect(b.triangles).toBeLessThan(1500); }
    }
  });

  it('the acts of every kind cover the working day in every season (some act each hour, or the crew is indoors on purpose)', () => {
    for (const k of theme().sites!.kinds) {
      for (const season of ['spring', 'summer', 'autumn', 'winter'] as const) expect(k.spots.some((_, i) => pickAct(k, 11, season, i))).toBe(true);
      expect(k.spots.length).toBeLessThanOrEqual(8);
    }
  });
});

describe('the Bay has work sites (#177)', () => {
  it('places real jobs of the Bay kinds on free land; budgets hold', () => {
    const t = town(), ids = new Set(theme().sites!.kinds.map((k) => k.id));
    expect(ids.size).toBe(6);
    for (const s of t.sites) for (const v of s.cells) expect(t.occ.floors(v)).toBe(0);
    for (const k of theme().sites!.kinds) for (const lod of [0, 1, 2] as const) { const b = new Builder(); k.build(b, { lod, season: 'summer', variant: 0 }); expect(b.geometry().getAttribute('position').count / 3).toBeLessThan([9000, 3500, 600][lod]!); }
  });
});

describe('fishing sites in Frostfjord (#183)', () => {
  beforeAll(() => setTheme(frostfjordTheme));
  afterAll(() => setTheme(bayTheme));

  it('jetty fishers stand on the end of a pier; bank fishers and boat landings on the shore', () => {
    const t = town(), kit = theme().sites!;
    const kinds = new Map(kit.kinds.map((k, i) => [k.id, i]));
    const byId = (id: string) => t.sites.filter((s) => s.kind === kinds.get(id));
    const jetty = byId('jetty-line'), bank = byId('bank-line'), boat = byId('faering');
    expect(jetty.length + bank.length + boat.length).toBeGreaterThan(0);
    for (const s of jetty) { expect(t.occ.hasPier(s.cells[0]!)).toBe(true); expect(nbrs[s.cells[0]!]!.filter((n) => t.occ.hasPier(n)).length).toBeLessThanOrEqual(1); expect(s.spots.length).toBe(2); }
    for (const s of [...bank, ...boat]) for (const v of s.cells) expect(t.occ.floors(v)).toBe(0);
  });

  it('a boat rows out in its window and is ashore otherwise; deterministic, always on water, and its builders stay small', () => {
    const k = theme().sites!.kinds.find((x) => x.id === 'faering')!, row = k.row!;
    expect(row).toBeTruthy();
    const fake = { id: 3, a: 0.4, x: 0, y: 0, water: 2.5, wend: 6 } as Site;
    expect(rowPose(fake, row, row.hours[0] - 1)).toBeUndefined();
    expect(rowPose(fake, row, 23)).toBeUndefined();
    const mid = rowPose(fake, row, 12)!;
    expect(mid).toEqual(rowPose(fake, row, 12));
    expect(mid.out).toBe(1);
    expect(Math.hypot(mid.x, mid.y)).toBeGreaterThan(2.5);
    expect(rowPose({ ...fake, wend: 3 } as Site, row, 12)).toBeUndefined();
    for (const lod of [0, 1, 2] as const) { const b = new Builder(); row.build(b, { lod }); expect(b.geometry().getAttribute('position').count / 3).toBeLessThan([6000, 2500, 400][lod]!); }
  });
});

// A resident walks straight from the sidewalk node to their spot, and a spot may lie well outside the site's own plots (a landing pad, a fold): the test swarm found one walking into a house (Red Dust).
describe.each([['reddust', reddustTheme], ['frostfjord', frostfjordTheme]] as const)('the paths out to the work spots in %s', (_name, th) => {
  beforeAll(() => setTheme(th));
  afterAll(() => setTheme(bayTheme));

  it('cross no building and no river, and every spot stands clear of them', () => {
    const P = grid.positions;
    let paths = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const t = town(seed);
      for (const s of t.sites) for (const p of s.spots) {
        paths++;
        for (let k = 6; k <= 40; k++) {
          const x = s.ax + ((p.x - s.ax) * k) / 40, y = s.ay + ((p.y - s.ay) * k) / 40;
          let v = 0;
          for (let u = 1; u < grid.vertexCount; u++) if (Math.hypot(P[u * 2]! - x, P[u * 2 + 1]! - y) < Math.hypot(P[v * 2]! - x, P[v * 2 + 1]! - y)) v = u;
          expect([seed, s.id, p.slot, t.occ.floors(v), t.occ.hasRiver(v)]).toEqual([seed, s.id, p.slot, 0, false]);
        }
      }
    }
    expect(paths).toBeGreaterThan(0);
  });
});
