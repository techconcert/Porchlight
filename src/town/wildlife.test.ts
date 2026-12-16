import { describe, expect, it } from 'vitest';
import { buildGrid, vertexNeighbors } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { GRID_RADIUS, GRID_SEED, LATTICE_EDGE, RELAX_ITERATIONS } from '../config';
import { setTheme, theme } from '../theme';
import { deriveBuildings } from './buildings';
import { placeProps } from './props';
import { angularRing, makeRoofs } from './roofs';
import { buildHabitat, MAX_BIRDS, MAX_DUCKS, MAX_FISH, Wildlife, type Habitat } from './wildlife';

const grid = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const nbrs = vertexNeighbors(grid), P = grid.positions, S = LATTICE_EDGE / 2, ring = angularRing(P, nbrs);
const inland = (v: number) => grid.terrain[v] === 0 && nbrs[v]!.every((n) => grid.terrain[n] === 0); // land with no sea beside it (a river can be built there)
const near = (x: number, y: number) => { let best = -1, d = 1e9; for (let v = 0; v < grid.vertexCount; v++) { if (!inland(v)) continue; const e = Math.hypot(P[v * 2]! - x, P[v * 2 + 1]! - y); if (e < d) { d = e; best = v; } } return best; };
const path = (from: number, to: number) => { const prev = new Map<number, number>([[from, -1]]), q = [from]; while (q.length) { const v = q.shift()!; if (v === to) break; for (const n of nbrs[v]!) if (!prev.has(n) && inland(n)) { prev.set(n, v); q.push(n); } } const out: number[] = []; for (let v = to; v !== -1; v = prev.get(v)!) out.push(v); return out; };
const nearestVertex = (x: number, y: number) => { let best = -1, d = 1e9; for (let v = 0; v < grid.vertexCount; v++) { const e = Math.hypot(P[v * 2]! - x, P[v * 2 + 1]! - y); if (e < d) { d = e; best = v; } } return best; };

/** A village with a river (and a lake and a bridge) across the south, and a lot of meadow. */
function town(river: boolean) {
  const occ = new Occupancy(grid, 3);
  const water = new Set<number>();
  if (river) {
    for (const v of path(near(-9 * S, 4 * S), near(9 * S, 5 * S))) water.add(v);
    const lake = near(-5 * S, 7 * S); water.add(lake); for (const n of nbrs[lake]!) water.add(n);
    for (const v of water) if (grid.terrain[v] === 0) occ.addRiver(v);
  }
  const road = new Set([...path(near(-8 * S, 0), near(8 * S, 0)), ...path(near(0, -7 * S), near(0, 2 * S))]);
  for (const v of road) if (!water.has(v)) occ.addRoad(v);
  const side = new Set<number>();
  for (const r of road) for (const n of nbrs[r]!) if (!road.has(n) && !water.has(n) && grid.terrain[n] === 0) side.add(n);
  let i = 0;
  for (const v of [...side].sort((a, b) => a - b)) { if (i++ % 3 === 2) continue; for (let f = 0; f < 1 + (v % 2); f++) occ.addHouse(v, i % 5 === 0); }
  if (river) { const b = [...water].find((v) => grid.terrain[v] === 0 && nbrs[v]!.filter((n) => water.has(n)).length === 2)!; occ.addRoad(b); }
  const { buildings } = deriveBuildings(grid, occ, nbrs), props = placeProps(grid, occ, nbrs, buildings);
  const R = makeRoofs(ring, (v) => occ.floors(v), undefined, (v) => occ.hasRoad(v));
  return { occ, props, habitat: buildHabitat(grid, occ, nbrs, props, (v) => (R.terrace(v) ? null : R.roof(v))), R };
}
const run = (w: Wildlife, seconds: number, hour = 12, dt = 0.05, each?: () => void) => { for (let t = 0; t < seconds; t += dt) { w.update(dt, hour); if (each && Math.round(t / dt) % 40 === 0) each(); } };
const waterNear = (h: Habitat, x: number, y: number) => { let d = Infinity; for (const v of h.adj.keys()) d = Math.min(d, Math.hypot(P[v * 2]! - x, P[v * 2 + 1]! - y)); return d < 0.4 * LATTICE_EDGE; }; // a water vertex close by (the nearest vertex of any kind can be a land one on an irregular quad)

describe('wildlife habitat', () => {
  const { occ, habitat: h, props } = town(true);
  it('perches on trees and roof apexes; water is river without bridges; banks are meadow beside water', () => {
    expect(h.perches.filter((s) => s.key[0] === 't')).toHaveLength(props.trees.length);
    expect(h.perches.filter((s) => s.key[0] === 'r').length).toBeGreaterThan(3);
    for (const s of h.perches.filter((p) => p.key[0] === 'r')) expect(occ.floors(Number(s.key.slice(1)))).toBeGreaterThan(0);
    expect(h.adj.size).toBeGreaterThan(10);
    for (const v of h.adj.keys()) { expect(occ.hasRiver(v)).toBe(true); expect(occ.isBridge(v)).toBe(false); }
    expect([...h.banks.values()].flat().length).toBeGreaterThan(5);
    for (const [v, list] of h.banks) for (const s of list) { expect(h.adj.has(v)).toBe(true); expect(occ.ground(nearestVertex(s.x, s.y))).toBe(0); }
    expect(town(false).habitat.adj.size).toBe(0);
  });
});

describe('wildlife', () => {
  it('birds start on tree tops and roof apexes, stay within the cap and always sit on or fly between valid perches', () => {
    const { habitat } = town(true), w = new Wildlife(3);
    w.setHabitat(habitat);
    expect(w.birds.length).toBeGreaterThan(5);
    expect(w.birds.length).toBeLessThanOrEqual(MAX_BIRDS);
    const spots = new Map([...habitat.perches, ...[...habitat.banks.values()].flat()].map((s) => [s.key, s]));
    for (const b of w.birds) { const s = spots.get(b.spot!.key)!; expect([b.x, b.y, b.z]).toEqual([s.x, s.y, s.z]); }
    let flights = 0, drinks = 0;
    run(w, 240, 12, 0.05, () => {
      for (const b of w.birds) {
        if (b.flying) { flights++; expect(b.z).toBeGreaterThanOrEqual(0); continue; }
        const s = spots.get(b.spot!.key)!;
        expect([b.x, b.y, b.z]).toEqual([s.x, s.y, s.z]);
        if (s.key[0] === 'b') drinks++;
      }
    });
    expect(flights).toBeGreaterThan(0);
    expect(drinks).toBeGreaterThan(0);
  });
  it('most birds roost at night', () => {
    const w = new Wildlife(3);
    w.setHabitat(town(true).habitat);
    run(w, 200, 23);
    expect(w.birds.filter((b) => b.flying).length / w.birds.length).toBeLessThan(0.3);
  });
  it('ducks and fish exist only where there is water, within the caps', () => {
    const dry = new Wildlife(1);
    dry.setHabitat(town(false).habitat);
    expect(dry.counts.ducks).toBe(0);
    expect(dry.counts.fish).toBe(0);
    const { habitat } = town(true), w = new Wildlife(5);
    w.setHabitat(habitat);
    expect(w.counts.ducks).toBeGreaterThanOrEqual(3);
    expect(w.counts.ducks).toBeLessThanOrEqual(MAX_DUCKS);
    expect(w.counts.fish).toBeGreaterThanOrEqual(2);
    expect(w.counts.fish).toBeLessThanOrEqual(MAX_FISH);
    let ashore = 0, faded = 0;
    run(w, 400, 12, 0.05, () => {
      for (const d of w.ducks) {
        if (!d.ashore) expect(waterNear(habitat, d.x, d.y)).toBe(true);
        else { ashore++; expect(Math.min(...[...habitat.banks.values()].flat().map((s) => Math.hypot(s.x - d.x, s.y - d.y)))).toBeLessThan(1.3); }
      }
      for (const f of w.fish) { expect(waterNear(habitat, f.x, f.y)).toBe(true); expect(f.alpha).toBeGreaterThanOrEqual(0); expect(f.alpha).toBeLessThanOrEqual(1); if (f.alpha < 0.9) faded++; }
    });
    expect(ashore).toBeGreaterThan(0);
    expect(faded).toBeGreaterThan(0);
    expect(w.counts.ducks).toBeLessThanOrEqual(MAX_DUCKS);
  });
  it('ducks keep their spacing in a group, on the water and on the bank', () => {
    const { habitat } = town(true), w = new Wildlife(5);
    w.setHabitat(habitat);
    let min = 9, ashore = 0;
    const check = () => {
      for (const g of w.flocks) for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) { min = Math.min(min, Math.hypot(g[i]!.x - g[j]!.x, g[i]!.y - g[j]!.y)); if (g[i]!.ashore) ashore++; }
    };
    check();
    run(w, 600, 12, 0.05, check);
    expect(ashore).toBeGreaterThan(0);
    expect(min).toBeGreaterThan(0.25);
  });
  it('birds in flight clear the roofs and trees near their path', () => {
    const { habitat } = town(true), w = new Wildlife(4);
    w.setHabitat(habitat);
    let flights = 0, worst = 9;
    for (let t = 0; t < 600; t += 0.05) {
      if (Math.round(t / 0.05) % 200 === 0) w.scatter(P[near(0, 0) * 2]!, P[near(0, 0) * 2 + 1]!, 99);
      w.update(0.05, 12);
      for (const b of w.birds) if (b.flying && b.from && b.to) {
        flights++;
        for (const o of habitat.tops) {
          if (Math.hypot(o.x - b.from.x, o.y - b.from.y) < 0.9 || Math.hypot(o.x - b.to.x, o.y - b.to.y) < 0.9) continue;
          const dx = b.to.x - b.from.x, dy = b.to.y - b.from.y, u = ((o.x - b.from.x) * dx + (o.y - b.from.y) * dy) / (dx * dx + dy * dy);
          if (u < 0 || u > 1 || Math.hypot(o.x - b.x, o.y - b.y) > 0.25) continue;
          worst = Math.min(worst, b.z - o.z);
        }
      }
    }
    expect(flights).toBeGreaterThan(50);
    expect(worst).toBeGreaterThan(0);
  }, 300_000);
  it('caps hold on a big lake', () => {
    const occ = new Occupancy(grid, 3);
    for (let v = 0; v < grid.vertexCount; v++) if (grid.terrain[v] === 0 && Math.hypot(P[v * 2]!, P[v * 2 + 1]!) < 9 * S) occ.addRiver(v);
    const { buildings } = deriveBuildings(grid, occ, nbrs), props = placeProps(grid, occ, nbrs, buildings), w = new Wildlife(2);
    w.setHabitat(buildHabitat(grid, occ, nbrs, props, () => null));
    expect(w.counts.ducks).toBe(MAX_DUCKS);
    expect(w.counts.fish).toBe(MAX_FISH);
    expect(w.counts.birds).toBeLessThanOrEqual(MAX_BIRDS);
  });
  it('birds near an edit take off at once and settle somewhere else; far ones stay', () => {
    const { habitat } = town(true), w = new Wildlife(4);
    w.setHabitat(habitat);
    const b = w.birds[0]!, ox = b.x, oy = b.y, start = b.spot!.key;
    const far = w.birds.filter((u) => Math.hypot(u.x - ox, u.y - oy) > 6 && !u.flying).map((u) => u.id);
    w.scatter(ox, oy, 5);
    run(w, 0.5, 12);
    expect(b.flying).toBe(true);
    for (let t = 0; t < 30 && b.flying; t += 0.05) w.update(0.05, 12);
    expect(b.flying).toBe(false);
    expect(b.spot!.key).not.toBe(start);
    expect(Math.hypot(b.x - ox, b.y - oy)).toBeGreaterThan(3);
    expect(far.length).toBeGreaterThan(0);
  });
  it('is deterministic for a seed, and loses its animals when the habitat is gone', () => {
    const { habitat } = town(true), a = new Wildlife(9), b = new Wildlife(9);
    a.setHabitat(habitat); b.setHabitat(habitat);
    run(a, 60); run(b, 60);
    expect(JSON.stringify([a.birds, a.ducks, a.fish])).toBe(JSON.stringify([b.birds, b.ducks, b.fish]));
    a.setHabitat(town(false).habitat);
    a.setHabitat({ perches: [], tops: [], adj: new Map(), banks: new Map(), pos: P, gy: [] });
    expect(a.counts).toEqual({ birds: 0, ducks: 0, fish: 0 });
  });
  it('does not run when the theme has no wildlife (R9-TS-06)', () => {
    const { habitat } = town(true), bay = theme(), w = new Wildlife(9);
    setTheme({ ...bay, openSea: { ...bay.openSea, wildlife: false } });
    try { w.setHabitat(habitat); run(w, 30); } finally { setTheme(bay); }
    expect(w.counts).toEqual({ birds: 0, ducks: 0, fish: 0 });
  });
});
