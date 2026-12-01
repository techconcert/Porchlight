import { LAND, type Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { hash, makeRng } from '../grid/rng';
import { isFreeMeadow, type Planted } from './props';

/**
 * World generator (issue #31): a seeded random town around what the player built. Everything it places is marked as generated in the occupancy (`Occupancy.isGenerated`),
 * and any edit by the player takes the mark off, so a re-roll (`clearGenerated`, then `generateTown` with a new seed) replaces only the generator's own cells.
 * Deterministic per seed and player layout. It only ever writes to empty vertices (and lays roads across its own water as bridges), so player cells stay as they are.
 *
 *  1. Water, half the time: a winding river across the island or a lake blob.
 *  2. Roads: a few hubs (plus a hub beside every player building that has no street) joined by cheapest paths to the network so far, which starts as the player's roads, so the
 *     generated streets connect to theirs; paths reuse roads and cross generated water on bridges.
 *  3. Blocks: houses and shops on the vertices beside a land road (taller and more shops towards the middle), a second row behind them, so every building has a wall on a sidewalk
 *     for its door; windows, doors and garages follow from the usual rules.
 *  4. Street trees on free meadow beside the streets (gardens come with the homes).
 */
export function generateTown(grid: Grid, occ: Occupancy, nbrs: number[][], planted: Planted, trees: Set<number>, seed: number): void {
  const rng = makeRng(seed), P = grid.positions, V = grid.vertexCount;
  const noise = (v: number, salt: number) => hash(v, seed + salt) / 4294967296;
  occ.generating = true;
  const inland = (v: number) => nbrs[v]!.every((n) => grid.terrain[n] === LAND); // not beside the shore
  const free = (v: number) => occ.buildable(v) && occ.ground(v) === 0;
  let R = 0;
  for (let v = 0; v < V; v++) if (occ.buildable(v)) R = Math.max(R, Math.hypot(P[v * 2]!, P[v * 2 + 1]!));
  const radius = (v: number) => Math.hypot(P[v * 2]!, P[v * 2 + 1]!) / R;
  const nearest = (x: number, y: number, ok: (v: number) => boolean) => {
    let best = -1, bd = Infinity;
    for (let v = 0; v < V; v++) if (ok(v)) { const d = Math.hypot(P[v * 2]! - x, P[v * 2 + 1]! - y); if (d < bd) { bd = d; best = v; } }
    return best;
  };

  // 1. Water.
  const water = new Set<number>();
  if (rng() < 0.5) {
    if (rng() < 0.5) {
      const a = rng() * Math.PI * 2, tilt = (rng() - 0.5) * 1.2;
      const from = nearest(Math.cos(a) * R * 0.9, Math.sin(a) * R * 0.9, free), to = nearest(Math.cos(a + Math.PI + tilt) * R * 0.9, Math.sin(a + Math.PI + tilt) * R * 0.9, free);
      if (from >= 0 && to >= 0) for (const v of path(nbrs, from, (u) => u === to, (u) => (free(u) ? 1 + 1.6 * noise(u, 1) : Infinity))) { occ.addRiver(v); water.add(v); }
    } else {
      const a = rng() * Math.PI * 2, c = nearest(Math.cos(a) * R * (0.3 + 0.3 * rng()), Math.sin(a) * R * (0.3 + 0.3 * rng()), free);
      if (c >= 0) {
        const blob = [c], size = 6 + Math.floor(rng() * 5);
        while (blob.length < size) {
          const edge = blob.flatMap((u) => nbrs[u]!).filter((u) => free(u) && !blob.includes(u) && inland(u));
          if (!edge.length) break;
          blob.push(edge[Math.floor(rng() * edge.length)]!);
        }
        for (const v of blob) { occ.addRiver(v); water.add(v); }
      }
    }
  }

  // 2. Roads.
  const isRoad = (v: number) => occ.hasRoad(v);
  const roadCost = (u: number) => (isRoad(u) ? 0.15 : water.has(u) ? 9 : free(u) ? 1 + 0.7 * noise(u, 2) + 0.9 * Math.max(0, nbrs[u]!.filter(isRoad).length - 1) : Infinity); // beside two roads already: a fat blob, not a street
  const hubs: number[] = [];
  const hasNet = () => { for (let v = 0; v < V; v++) if (isRoad(v)) return true; return false; };
  // A street end beside every player building that has none.
  const lonely: number[] = [];
  for (let v = 0; v < V; v++) if (occ.floors(v) > 0 && !occ.isGenerated(v) && !nbrs[v]!.some(isRoad)) lonely.push(v);
  lonely.sort((a, b) => hash(a, seed) - hash(b, seed));
  for (const v of lonely.slice(0, 3)) { const n = nbrs[v]!.filter((u) => free(u) && !water.has(u)); if (n.length) hubs.push(n[Math.floor(rng() * n.length)]!); }
  const count = 4 + Math.floor(rng() * 3);
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2, r = (i === 0 ? 0.1 : 0.2 + 0.4 * rng()) * R;
    const h = nearest(Math.cos(a) * r, Math.sin(a) * r, (v) => free(v) && !water.has(v) && inland(v));
    if (h >= 0 && !hubs.includes(h)) hubs.push(h);
  }
  const lay = (route: number[]) => { for (const v of route) if (!isRoad(v) && (free(v) || water.has(v))) occ.addRoad(v); };
  hubs.forEach((h) => {
    if (!hasNet()) { occ.addRoad(h); return; }
    if (isRoad(h)) return;
    lay(path(nbrs, h, isRoad, roadCost));
  });

  // 3. Blocks: beside the streets, then a row behind.
  const shops = new Set<number>(), placed: number[] = [];
  const landRoadNext = (v: number) => nbrs[v]!.some((n) => occ.isLandRoad(n));
  const fits = (v: number) => free(v) && !water.has(v);
  const order = Array.from({ length: V }, (_, v) => v).sort((a, b) => hash(a, seed + 3) - hash(b, seed + 3));
  const build = (v: number) => {
    const r = radius(v), shop = landRoadNext(v) && r < 0.5 && noise(v, 4) < 0.32;
    const floors = 1 + Math.floor(noise(v, 5) * 2.4) + (r < 0.3 ? 1 : 0);
    for (let i = 0; i < floors; i++) occ.addHouse(v, shop && i === 0);
    if (shop) shops.add(v);
    placed.push(v);
  };
  for (const v of order) if (fits(v) && landRoadNext(v) && noise(v, 6) < 0.9 - 0.55 * radius(v)) build(v);
  for (const v of order) if (fits(v) && !landRoadNext(v) && nbrs[v]!.some((n) => placed.includes(n)) && noise(v, 7) < 0.55 - 0.4 * radius(v)) build(v);
  if (!shops.size) { // a town with no shop has no jobs: turn the ground floor of a street building near the middle into one
    const v = placed.filter(landRoadNext).sort((a, b) => radius(a) - radius(b))[0];
    if (v !== undefined) { const f = occ.floors(v); while (occ.removeTop(v)); for (let i = 0; i < f; i++) occ.addHouse(v, i === 0); }
  }

  // 4. Street trees.
  for (const v of order) if (isFreeMeadow(grid, occ, nbrs, v) && !water.has(v) && !planted.has(v) && nbrs[v]!.some((n) => occ.hasRoad(n)) && noise(v, 8) < 0.22) { planted.set(v, (hash(v, 9) % 3) as 0 | 1 | 2); trees.add(v); }
  occ.generating = false;
}

/** Remove everything the generator placed (stacks, roads, water, its trees) and leave the player's cells alone. */
export function clearGenerated(grid: Grid, occ: Occupancy, planted: Planted, trees: Set<number>): void {
  occ.generating = false;
  for (let v = 0; v < grid.vertexCount; v++) if (occ.isGenerated(v)) while (occ.removeTop(v));
  for (const v of trees) planted.delete(v);
  trees.clear();
}

/** Cheapest path (vertex list, from `from` to the first vertex that satisfies `goal`) with a per-vertex entry cost (Infinity blocks). Array-scan Dijkstra: the grid is small. */
function path(nbrs: number[][], from: number, goal: (v: number) => boolean, cost: (v: number) => number): number[] {
  const dist = new Map<number, number>([[from, 0]]), prev = new Map<number, number>(), done = new Set<number>();
  for (;;) {
    let u = -1, best = Infinity;
    for (const [v, d] of dist) if (!done.has(v) && d < best) { best = d; u = v; }
    if (u < 0) return [];
    if (u !== from && goal(u)) { const out = [u]; while (out[out.length - 1] !== from) out.push(prev.get(out[out.length - 1]!)!); return out; }
    done.add(u);
    for (const n of nbrs[u]!) {
      const c = cost(n);
      if (done.has(n) || !(c < Infinity)) continue;
      if (best + c < (dist.get(n) ?? Infinity)) { dist.set(n, best + c); prev.set(n, u); }
    }
  }
}
