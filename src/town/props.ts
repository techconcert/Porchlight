import { LAND, type Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { hash } from '../grid/rng';
import type { Building } from './buildings';
import { dressCourtyard, findCourtyards } from './courtyards';

/** Share of the remaining free vertices beside a home that get a garden. */
export const GARDEN_CHANCE = 0.55;
/** Lamps: at least this far apart along a street (world units, about two quads) and this far from any door or garage. */
export const LAMP_GAP = 3.4, LAMP_DOOR_GAP = 0.6;
/** Distance of a lamp from the wall it stands against (inside the sidewalk strip). */
const LAMP_WALL = 0.075;

export interface PlacedTree { /** Vertex it stands on. */ v: number; x: number; y: number; /** 0 round, 1 conifer, 2 blossom. */ kind: 0 | 1 | 2; /** 0 small, 1 medium, 2 large (TREE_SIZES). */ size: 0 | 1 | 2; seed: number; /** Extra scale (bushes in courtyards). */ scale?: number }
/** A garden plot on a free vertex: (dx, dy) is the unit direction towards the home it belongs to (grid space), `kind` 0 vegetable bed, 1 flowers and bench, 2 yard (crates and barrel). */
export interface PlacedGarden { /** Building id of the home it belongs to. */ home: number; v: number; x: number; y: number; dx: number; dy: number; kind: 0 | 1 | 2; seed: number }
export interface PlacedLamp { x: number; y: number }
/** A stone path segment between two courtyard vertices (centre x, y, length, yaw), or with len 0 a round of flagstones at x, y. */
export interface PlacedPath { x: number; y: number; len: number; yaw: number }
/** A pond or fountain at courtyard vertex v. */
export interface PlacedFeature { v: number; x: number; y: number; kind: 'pond' | 'fountain'; seed: number }
/** `courtyards`: the enclosed areas (vertex lists) dressed as gardens (issue #23); their trees and gardens are in `trees` and `gardens` too. */
export interface PropSet { trees: PlacedTree[]; gardens: PlacedGarden[]; lamps: PlacedLamp[]; paths: PlacedPath[]; features: PlacedFeature[]; courtyards: number[][] }

const unit = (v: number, salt: number) => hash(v, salt) / 4294967296;

/**
 * Tree clusters (issue #41). One cluster centre per CLUSTER_CELL square of the map (seeded, most cells have one); each has its own radius, spacing and main species.
 * Inside a cluster the candidate vertices are thinned by seeded Poisson-disc sampling (dart throwing in hash order, no two trees closer than the cluster's spacing, across
 * clusters too), the rim is ragged, and size falls from large in the middle to small at the edge. The spots depend only on the grid and the seed, never on what is built,
 * so building or demolishing nearby only switches the spots it touches (placeProps filters them by the clearance rule below).
 */
export const CLUSTER_CELL = 10;
const CLUSTER_CHANCE = 0.9, CLUSTER_RADIUS = [3, 8.5], CLUSTER_SPACING = [1.4, 2];
export interface TreeSpot { kind: 0 | 1 | 2; size: 0 | 1 | 2; seed: number }
const spotCache = new WeakMap<Grid, { seed: number; spots: Map<number, TreeSpot> }>();

export function clusterSpots(grid: Grid, nbrs: number[][], seed: number): Map<number, TreeSpot> {
  const hit = spotCache.get(grid);
  if (hit && hit.seed === seed) return hit.spots;
  const P = grid.positions, spots = new Map<number, TreeSpot>(), ok = (v: number) => !grid.boundary[v] && grid.terrain[v] === LAND && nbrs[v]!.every((n) => grid.terrain[n] === LAND);
  const land: number[] = [];
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let v = 0; v < grid.vertexCount; v++) if (ok(v)) { land.push(v); x0 = Math.min(x0, P[v * 2]!); x1 = Math.max(x1, P[v * 2]!); y0 = Math.min(y0, P[v * 2 + 1]!); y1 = Math.max(y1, P[v * 2 + 1]!); }
  const lerp = (r: number[], t: number) => r[0]! + (r[1]! - r[0]!) * t;
  for (let i = Math.floor(x0 / CLUSTER_CELL); i <= Math.floor(x1 / CLUSTER_CELL); i++) {
    for (let j = Math.floor(y0 / CLUSTER_CELL); j <= Math.floor(y1 / CLUSTER_CELL); j++) {
      const h = hash(hash(i + 4096, j + 4096), seed), u = (salt: number) => hash(h, salt) / 4294967296;
      if (u(1) >= CLUSTER_CHANCE) continue;
      const cx = (i + 0.15 + 0.7 * u(2)) * CLUSTER_CELL, cy = (j + 0.15 + 0.7 * u(3)) * CLUSTER_CELL;
      const radius = lerp(CLUSTER_RADIUS, Math.pow(u(4), 1.5)), spacing = lerp(CLUSTER_SPACING, u(5)), main = Math.floor(u(6) * 3) as 0 | 1 | 2;
      const inside = land.filter((v) => Math.hypot(P[v * 2]! - cx, P[v * 2 + 1]! - cy) < radius && !spots.has(v) && hash(v, h) / 4294967296 < 1 - Math.pow(Math.hypot(P[v * 2]! - cx, P[v * 2 + 1]! - cy) / radius, 6));
      inside.sort((a, b) => hash(a, h + 7) - hash(b, h + 7));
      for (const v of inside) {
        const x = P[v * 2]!, y = P[v * 2 + 1]!;
        let clear = true;
        for (const [o] of spots) if (Math.hypot(P[o * 2]! - x, P[o * 2 + 1]! - y) < spacing) { clear = false; break; }
        if (!clear) continue;
        const d = Math.hypot(x - cx, y - cy) / radius, r = unit(v, seed + 31), r2 = unit(v, seed + 32);
        const size = Math.min(2, Math.floor(r2 * 1.2 + (1 - d) * 1.8)) as 0 | 1 | 2;
        spots.set(v, { kind: r < 0.7 ? main : (Math.floor(r * 10) % 3) as 0 | 1 | 2, size, seed: 1 + Math.floor(unit(v, seed + 33) * 1000) });
      }
    }
  }
  spotCache.set(grid, { seed, spots });
  return spots;
}

/** Clearance rule for a procedural or cluster tree: its vertex is free meadow (so every neighbour is land too, one vertex from the shore) and no neighbour is built on or paved (one vertex from every building, road, sidewalk, river and bridge). */
export const treeClear = (grid: Grid, occ: Occupancy, nbrs: number[][], v: number) =>
  isFreeMeadow(grid, occ, nbrs, v) && nbrs[v]!.every((n) => occ.floors(n) === 0 && occ.ground(n) === 0);

/**
 * The Tree tool's cluster: a click at `v` plants a tree there and a seeded Poisson-disc handful around it (radius 2.2 to 4.4, spacing 1.5 to 2.6, up to 7 trees), only on vertices that
 * satisfy `treeClear` and are free of other trees and gardens. Returns the extra vertices (not `v`).
 */
export function plantCluster(grid: Grid, occ: Occupancy, nbrs: number[][], props: PropSet, v: number): number[] {
  const P = grid.positions, x = P[v * 2]!, y = P[v * 2 + 1]!, u = (salt: number) => unit(v, 70 + salt);
  const radius = 2.2 + 2.2 * u(1), spacing = 1.5 + 1.1 * u(2), count = 2 + Math.floor(u(3) * 6);
  const taken = [{ x, y }, ...props.trees, ...props.gardens.map((g) => ({ x: g.x, y: g.y }))];
  const out: number[] = [];
  const cands: number[] = [];
  for (let c = 0; c < grid.vertexCount; c++) if (c !== v && Math.hypot(P[c * 2]! - x, P[c * 2 + 1]! - y) < radius && treeClear(grid, occ, nbrs, c) && canPlant(grid, occ, nbrs, props, c)) cands.push(c);
  cands.sort((a, b) => hash(a, v) - hash(b, v));
  for (const c of cands) {
    if (out.length >= count) break;
    const cx = P[c * 2]!, cy = P[c * 2 + 1]!;
    if (taken.some((t) => Math.hypot(t.x - cx, t.y - cy) < spacing)) continue;
    out.push(c); taken.push({ x: cx, y: cy });
  }
  return out;
}

/** Tree kinds the player plants (0 round, 1 conifer, 2 blossom), by vertex. */
export type Planted = Map<number, 0 | 1 | 2>;

/** A free meadow vertex: no building, road or river, and not on or beside the shore (every neighbour is land too). Only these hold trees and gardens. */
export const isFreeMeadow = (grid: Grid, occ: Occupancy, nbrs: number[][], v: number) => grid.terrain[v] === LAND && occ.ground(v) === 0 && nbrs[v]!.every((n) => grid.terrain[n] === LAND);

/** May a tree be planted at v? Open meadow with no tree or garden on it already (planted or procedural, per the current prop set). */
export const canPlant = (grid: Grid, occ: Occupancy, nbrs: number[][], props: PropSet, v: number) =>
  isFreeMeadow(grid, occ, nbrs, v) && !props.trees.some((t) => t.v === v) && !props.gardens.some((g) => g.v === v) && !props.courtyards.some((c) => c.includes(v));

/** Forget planted trees that no longer stand (their vertex was built on, paved or flooded): they do not come back when it is cleared. */
export function prunePlanted(planted: Planted, props: PropSet): void {
  const live = new Set(props.trees.map((t) => t.v));
  for (const v of planted.keys()) if (!live.has(v)) planted.delete(v);
}

/**
 * Trees, home gardens and street lamps, a pure function of the town, the player's planted trees and the map seed (deterministic: every choice is a hash of the vertex ids and the seed, so edits elsewhere never move anything).
 * Procedural trees come in clusters (`clusterSpots`) and stand only where `treeClear` holds.
 * A tree or garden stands only on a free meadow vertex (no building, road or river) that is not on or beside the island rim; its dual cell holds it clear of every
 * road, sidewalk (the strip lies on the road side of the cell edge), door (doors face sidewalks) and garage apron. Building or paving the vertex removes it.
 * Lamps stand against house walls that face a sidewalk, away from doors and garages.
 */
export function placeProps(grid: Grid, occ: Occupancy, nbrs: number[][], buildings: Building[], planted: Planted = new Map(), seed = 0): PropSet {
  const P = grid.positions, out: PropSet = { trees: [], gardens: [], lamps: [], paths: [], features: [], courtyards: findCourtyards(grid, occ, nbrs) };
  const court = new Set(out.courtyards.flat());
  for (const region of out.courtyards) { const d = dressCourtyard(grid, nbrs, region, planted); out.trees.push(...d.trees); out.gardens.push(...d.gardens); out.paths.push(...d.paths); out.features.push(...d.features); }
  const free = (v: number) => isFreeMeadow(grid, occ, nbrs, v) && !court.has(v);
  const spots = clusterSpots(grid, nbrs, seed);
  // Homes by ground vertex (a garden belongs to a home).
  const homeAt = new Map<number, Building>();
  for (const b of buildings) if (b.kind === 'home') for (const v of b.vertices) if (occ.floors(v) > 0) homeAt.set(v, b);
  for (let v = 0; v < grid.vertexCount; v++) {
    if (!free(v)) continue;
    const x = P[v * 2]!, y = P[v * 2 + 1]!;
    // Pressure from built or paved neighbours: crowding shrinks the tree and pushes it away from them.
    let px = 0, py = 0, crowd = 0;
    for (const n of nbrs[v]!) {
      if (occ.floors(n) === 0 && occ.ground(n) === 0) continue;
      const dx = P[n * 2]! - x, dy = P[n * 2 + 1]! - y, l = Math.hypot(dx, dy) || 1;
      px += dx / l; py += dy / l; crowd++;
    }
    const plant = planted.get(v);
    const spot = plant === undefined && spots.has(v) && treeClear(grid, occ, nbrs, v) ? spots.get(v) : undefined;
    if (plant !== undefined || spot) {
      const r2 = unit(v, 13), r3 = unit(v, 14), r4 = unit(v, 15);
      let size: number = spot ? spot.size : r2 < 0.35 ? 0 : r2 < 0.78 ? 1 : 2;
      if (crowd >= 3) size = 0; else if (crowd >= 2) size = Math.min(size, 1);
      const a = r3 * Math.PI * 2, j = 0.1;
      out.trees.push({ v, x: x + Math.cos(a) * j - px * 0.1, y: y + Math.sin(a) * j - py * 0.1, kind: plant ?? spot!.kind, size: size as 0 | 1 | 2, seed: spot ? spot.seed : 1 + Math.floor(r4 * 1000) });
      continue;
    }
    if (unit(v, 21) >= GARDEN_CHANCE) continue;
    // The home this plot belongs to: the neighbour with the lowest hash (stable while that neighbour stands).
    let best = -1, bh = Infinity;
    for (const n of nbrs[v]!) if (homeAt.has(n)) { const h = hash(n, v + 5); if (h < bh) { bh = h; best = n; } }
    if (best < 0) continue;
    const dx = P[best * 2]! - x, dy = P[best * 2 + 1]! - y, l = Math.hypot(dx, dy) || 1, k = unit(v, 22);
    out.gardens.push({ home: homeAt.get(best)!.id, v, x, y, dx: dx / l, dy: dy / l, kind: k < 0.4 ? 0 : k < 0.75 ? 1 : 2, seed: 1 + Math.floor(unit(v, 23) * 1000) });
  }
  // Lamps: candidates on every road edge whose far end is a house (that wall has a sidewalk), in order of a stable hash, kept while far enough from lamps taken and from doors.
  const doors: { x: number; y: number }[] = [];
  for (const b of buildings) { if (b.door) doors.push(b.door); if (b.garage) doors.push(b.garage); }
  const cands: { x: number; y: number; h: number }[] = [];
  for (let r = 0; r < grid.vertexCount; r++) {
    if (!occ.isLandRoad(r)) continue;
    for (const n of nbrs[r]!) {
      if (occ.floors(n) === 0) continue;
      const dx = P[n * 2]! - P[r * 2]!, dy = P[n * 2 + 1]! - P[r * 2 + 1]!, l = Math.hypot(dx, dy), t = 0.5 - LAMP_WALL / l;
      cands.push({ x: P[r * 2]! + dx * t, y: P[r * 2 + 1]! + dy * t, h: hash(Math.min(r, n), Math.max(r, n)) });
    }
  }
  cands.sort((a, b) => a.h - b.h);
  for (const c of cands) {
    if (doors.some((d) => Math.hypot(d.x - c.x, d.y - c.y) < LAMP_DOOR_GAP)) continue;
    if (out.lamps.some((l) => Math.hypot(l.x - c.x, l.y - c.y) < LAMP_GAP)) continue;
    out.lamps.push({ x: c.x, y: c.y });
  }
  return out;
}
