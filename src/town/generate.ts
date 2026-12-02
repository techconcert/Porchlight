import { LAND, SHALLOW, type Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { hash, makeRng } from '../grid/rng';
import { deriveBuildings } from './buildings';
import { placeProps } from './props';
import { stairLands } from './stairs';

/** Coverage target band (issue #44): the generator tops up until `coverage` is at least COVER_MIN and trims if it is over COVER_MAX; COVER_AIM is the middle it steers to. Park radius (world units) and the number of piers. */
export const COVER_MIN = 0.85, COVER_MAX = 0.9, COVER_AIM = 0.875;
const PARK_R = 4.2, PIER_CHAINS = [3, 5];

/** Land vertices the coverage is measured over: land, not the outer boundary. */
const landCount = (grid: Grid) => { let n = 0; for (let v = 0; v < grid.vertexCount; v++) if (grid.terrain[v] === LAND && !grid.boundary[v]) n++; return n; };

/**
 * Share of the land vertices that hold something: a house, road, river or pier tile, or a tree or a garden (the props `placeProps` makes from this town and tree seed). The rest is open meadow.
 * The shallows are not counted (a small seeded share of stilt houses and piers goes there).
 */
export function coverage(grid: Grid, occ: Occupancy, nbrs: number[][], seed: number): number {
  const { buildings } = deriveBuildings(grid, occ, nbrs), props = placeProps(grid, occ, nbrs, buildings, new Map(), seed), used = new Set<number>();
  for (let v = 0; v < grid.vertexCount; v++) if (grid.terrain[v] === LAND && !grid.boundary[v] && (occ.floors(v) > 0 || occ.ground(v) !== 0)) used.add(v);
  for (const t of props.trees) used.add(t.v);
  for (const g of props.gardens) used.add(g.v);
  for (const c of props.courtyards) for (const v of c) used.add(v);
  return used.size / landCount(grid);
}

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
 *  4. Top-up to a measured coverage of 0.85 to 0.90 (issue #44), parks left open.
 *  5. A few piers from land streets into the shallows with stilt houses (stairs on the deck).
 *  Trees are not placed here: clusters come from `placeProps`, seeded by the same seed (gardens come with the homes).
 */
export function generateTown(grid: Grid, occ: Occupancy, nbrs: number[][], seed: number): void {
  const rng = makeRng(seed), P = grid.positions, V = grid.vertexCount;
  const noise = (v: number, salt: number) => hash(v, seed + salt) / 4294967296;
  occ.generating = true;
  const inland = (v: number) => nbrs[v]!.every((n) => grid.terrain[n] === LAND); // not beside the shore
  const free = (v: number) => occ.buildable(v) && occ.ground(v) === 0 && occ.floors(v) === 0; // never on a player's house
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

  // Parks: a few open meadows that roads and houses leave alone (cosy, not a solid slab).
  const reserved = new Set<number>();
  for (let i = 0; i < 3; i++) {
    const a = rng() * Math.PI * 2, r = (0.15 + 0.5 * rng()) * R, c = nearest(Math.cos(a) * r, Math.sin(a) * r, (v) => free(v) && !water.has(v) && inland(v));
    if (c >= 0) for (let v = 0; v < V; v++) if (Math.hypot(P[v * 2]! - P[c * 2]!, P[v * 2 + 1]! - P[c * 2 + 1]!) < PARK_R && !occ.hasRoad(v) && !water.has(v)) reserved.add(v);
  }

  // 2. Roads.
  const isRoad = (v: number) => occ.hasRoad(v);
  const roadCost = (u: number) => (isRoad(u) ? 0.15 : reserved.has(u) ? Infinity : water.has(u) ? 9 : free(u) ? 1 + 0.7 * noise(u, 2) + 0.9 * Math.max(0, nbrs[u]!.filter(isRoad).length - 1) : Infinity); // beside two roads already: a fat blob, not a street
  const hubs: number[] = [];
  const hasNet = () => { for (let v = 0; v < V; v++) if (isRoad(v)) return true; return false; };
  // A street end beside every player building that has none.
  const lonely: number[] = [];
  for (let v = 0; v < V; v++) if (occ.floors(v) > 0 && !occ.isGenerated(v) && !nbrs[v]!.some(isRoad)) lonely.push(v);
  lonely.sort((a, b) => hash(a, seed) - hash(b, seed));
  for (const v of lonely.slice(0, 3)) { const n = nbrs[v]!.filter((u) => free(u) && !water.has(u)); if (n.length) hubs.push(n[Math.floor(rng() * n.length)]!); }
  const count = 8 + Math.floor(rng() * 5);
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2, r = (i === 0 ? 0.1 : 0.2 + 0.4 * rng()) * R;
    const h = nearest(Math.cos(a) * r, Math.sin(a) * r, (v) => free(v) && !water.has(v) && !reserved.has(v) && inland(v));
    if (h >= 0 && !hubs.includes(h)) hubs.push(h);
  }
  const lay = (route: number[]) => { for (const v of route) if (!isRoad(v) && (free(v) || water.has(v))) occ.addRoad(v); };
  hubs.forEach((h) => {
    if (!hasNet()) { occ.addRoad(h); return; }
    if (isRoad(h)) return;
    lay(path(nbrs, h, isRoad, roadCost));
  });

  // Streets down to the shore: a few coastal vertices joined to the network, where the piers start.
  const coastal = Array.from({ length: V }, (_, v) => v).filter((v) => free(v) && !water.has(v) && !reserved.has(v) && nbrs[v]!.some((n) => grid.terrain[n] === SHALLOW)).sort((a, b) => hash(a, seed + 44) - hash(b, seed + 44));
  for (const c of coastal.slice(0, 4)) if (!isRoad(c)) lay(path(nbrs, c, isRoad, roadCost));

  // Street network: add streets until every land vertex has one within three hops (cheapest path from the vertex farthest from any street, over open meadow).
  for (let k = 0; k < 80; k++) {
    const dist = new Int32Array(V).fill(-1), queue: number[] = [];
    for (let v = 0; v < V; v++) if (isRoad(v) && grid.terrain[v] === LAND) { dist[v] = 0; queue.push(v); }
    for (let i = 0; i < queue.length; i++) for (const n of nbrs[queue[i]!]!) if (dist[n]! < 0 && grid.terrain[n] === LAND && !grid.boundary[n]) { dist[n] = dist[queue[i]!]! + 1; queue.push(n); }
    const far = queue.filter((v) => dist[v]! > 3 && free(v) && !water.has(v) && !reserved.has(v) && inland(v)).sort((a, b) => dist[b]! - dist[a]! || hash(a, seed) - hash(b, seed));
    const route = far.length ? path(nbrs, far[0]!, isRoad, roadCost) : [];
    if (!route.length) break;
    lay(route);
  }

  // 3. Blocks: beside the streets, then a row behind.
  const shops = new Set<number>(), placed: number[] = [];
  const landRoadNext = (v: number) => nbrs[v]!.some((n) => occ.isLandRoad(n));
  const fits = (v: number) => free(v) && !water.has(v) && !reserved.has(v);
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


  // 4. Top-up: add houses beside the streets (and road spurs to the emptiest corners) until coverage reaches the target band; then trim if it overshot.
  const N = landCount(grid);
  const cover = () => coverage(grid, occ, nbrs, seed);
  for (let it = 0; it < 40 && cover() < COVER_MIN; it++) {
    const need = Math.max(3, Math.ceil((COVER_AIM - cover()) * N * 0.4));
    const spots = order.filter(fits).sort((a, b) => Number(landRoadNext(b)) - Number(landRoadNext(a)));
    for (const v of spots.slice(0, need)) build(v);
    if (!spots.length) break;
  }
  for (let it = 0; it < 8 && cover() > COVER_MAX; it++) {
    const drop = Math.max(1, Math.ceil((cover() - COVER_AIM) * N * 0.5));
    for (const v of placed.slice().reverse().filter((u) => occ.isGenerated(u) && occ.floors(u) > 0).slice(0, drop)) while (occ.removeTop(v));
  }

  // 5. The shallows: a few short piers from a land street, each with a stilt house or two whose stair lands on the deck.
  const stairOk = (s: number) => grid.vertexQuads[s]!.some((q) => {
    const k = [0, 1, 2, 3].find((i) => grid.quads[q * 4 + i] === s)!;
    return [(k + 1) % 4, (k + 3) % 4].some((kn) => occ.hasPier(grid.quads[q * 4 + kn]!) && stairLands(grid, occ, q, k, kn));
  });
  const joints = Array.from({ length: V }, (_, v) => v).filter((v) => grid.terrain[v] === SHALLOW && nbrs[v]!.some((n) => occ.isLandRoad(n)) && occ.canAdd(v, 'pier')).sort((a, b) => hash(a, seed + 40) - hash(b, seed + 40));
  const chains = PIER_CHAINS[0]! + Math.floor(rng() * (PIER_CHAINS[1]! - PIER_CHAINS[0]! + 1));
  let made = 0;
  for (const j of joints) {
    if (made >= chains) break;
    if (nbrs[j]!.some((n) => occ.hasPier(n)) || !occ.addPier(j)) continue;
    made++;
    const pier = [j], len = 1 + Math.floor(rng() * 3);
    while (pier.length <= len) {
      const next = nbrs[pier[pier.length - 1]!]!.filter((n) => grid.terrain[n] === SHALLOW && occ.canAdd(n, 'pier')).sort((a, b) => grid.bed[a]! - grid.bed[b]! + (noise(a, 41) - noise(b, 41)) * 0.3)[0];
      if (next === undefined || !occ.addPier(next)) break;
      pier.push(next);
    }
    let houses = 0;
    for (const p of pier) for (const n of nbrs[p]!) {
      if (houses >= 3 || grid.terrain[n] !== SHALLOW || !occ.canAdd(n, 'house') || occ.floors(n) > 0 || !stairOk(n)) continue;
      occ.addHouse(n, noise(n, 42) < 0.2);
      if (noise(n, 43) < 0.5) occ.addHouse(n);
      houses++;
    }
  }
  occ.generating = false;
}

/** Remove everything the generator placed (stacks, roads, water) and leave the player's cells alone. */
export function clearGenerated(grid: Grid, occ: Occupancy): void {
  occ.generating = false;
  for (let v = 0; v < grid.vertexCount; v++) if (occ.isGenerated(v)) while (occ.removeTop(v));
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
