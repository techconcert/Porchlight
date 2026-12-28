import { LAND, type Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { hash, makeRng } from '../grid/rng';
import { makeGroundAt } from '../grid/terrain';
import { CURB_H, WATER_Y } from '../config';
import { theme } from '../theme';
import type { Building } from './buildings';
import { dressCourtyard, findCourtyards } from './courtyards';
import { findPlazas } from './plaza';
import { placeDecor, type PlacedDecor, type PlacedString } from './decor';
import { placeTrades, type PlacedTrade } from './trades';

/** Share of the remaining free vertices beside a home that get a garden. */
export const GARDEN_CHANCE = 0.55;
/** Lamps: at least this far apart along a street (world units, about two quads) and this far from any door or garage. */
export const LAMP_GAP = 3.4, LAMP_DOOR_GAP = 0.6;
/** Distance of a lamp from the wall it stands against (inside the sidewalk strip). */
const LAMP_WALL = 0.075;

export interface PlacedTree { /** Vertex it stands on. */ v: number; x: number; y: number; /** 0 round, 1 conifer, 2 blossom. */ kind: 0 | 1 | 2; /** 0 small, 1 medium, 2 large (theme().props.treeSizes). */ size: 0 | 1 | 2; seed: number; /** Extra scale (bushes in courtyards). */ scale?: number; /** Ground height under it (set by placeProps). */ z?: number }
/** A garden plot on a free vertex: (dx, dy) is the unit direction towards the home it belongs to (grid space), `kind` 0 vegetable bed, 1 flowers and bench, 2 yard (crates and barrel). */
export interface PlacedGarden { /** Building id of the home it belongs to. */ home: number; v: number; x: number; y: number; dx: number; dy: number; kind: 0 | 1 | 2; seed: number; z?: number; /** Which moored boat. */ model?: number }
export interface PlacedLamp { x: number; y: number; z?: number }
/** A small thing on the lawn (theme/yard.ts `YARD` kind). */
export interface PlacedYard { v: number; x: number; y: number; kind: number; yaw: number; s: number; variant: number; z?: number }
/** A stone path segment between two courtyard vertices (centre x, y, length, yaw), or with len 0 a round of flagstones at x, y. */
export interface PlacedPath { x: number; y: number; len: number; yaw: number; z?: number }
/** A pond or fountain at courtyard vertex v. */
export interface PlacedFeature { v: number; x: number; y: number; kind: 'pond' | 'fountain' | 'shaft' | 'gate' | 'moored'; seed: number; z?: number; /** Which moored boat. */ model?: number }
/** `courtyards`: the enclosed areas (vertex lists) dressed as gardens (issue #23); their trees and gardens are in `trees` and `gardens` too. */
/** `decor` and `strings`: wall props and strings across streets (town/decor.ts, issue #73). `trades`: the signs and stands of the shops' trades (town/trades.ts, issue #70). */
/** A cluster of vent chimneys (theme `props.vents`). */
export interface PlacedVent { x: number; y: number; yaw: number; s: number; variant: number; z?: number }
/** A stretch of the vent path, from a vertex to the middle of an edge. */
export interface PlacedSeam { x: number; y: number; bx: number; by: number; z?: number; bz?: number }
export interface PropSet { vents: PlacedVent[]; seams: PlacedSeam[]; trees: PlacedTree[]; gardens: PlacedGarden[]; lamps: PlacedLamp[]; paths: PlacedPath[]; features: PlacedFeature[]; courtyards: number[][]; /** Squares ringed by roads (town/plaza.ts, #71): paved (render/events.ts), no gardens or grove trees. */ plazas: number[][]; decor: PlacedDecor[]; strings: PlacedString[]; trades: PlacedTrade[]; yard: PlacedYard[] }
export type { PlacedDecor, PlacedString, PlacedTrade };

const unit = (v: number, salt: number) => hash(v, salt) / 4294967296;

/** Canopy radius of a tree at scale 1 and size multiplier 1 (the round crown's lumps reach about 0.5 to 0.6). */
const CANOPY = 0.5;
export interface ClumpTree { x: number; y: number; kind: 0 | 1 | 2; size: 0 | 1 | 2; scale: number; seed: number }
/** Canopy radius of a clump tree in world units. */
export const canopyRadius = (t: { size: number; scale?: number }) => CANOPY * theme().props.treeSizes[t.size]! * (t.scale ?? 1);

/** Canopies of a clump may overlap by this share of the smaller radius, so a clump reads as one full group. */
export const CANOPY_OVERLAP = 0.25;
/** Smallest distance between two canopy centres of radii a and b. */
export const canopyGap = (a: number, b: number) => a + b - CANOPY_OVERLAP * Math.min(a, b);

/** Is the point (x, y) inside the dual cell of vertex v: the union, over the quads at v, of the quarter (v, mid of the next edge, quad centre, mid of the previous edge)? */
export function inCell(grid: Grid, v: number, x: number, y: number): boolean {
  // (no arrays: the generator asks this for every dart of every clump)
  const P = grid.positions, Q = grid.quads, vx = P[v * 2]!, vy = P[v * 2 + 1]!;
  for (const q of grid.vertexQuads[v]!) {
    const o = q * 4, i = Q[o] === v ? 0 : Q[o + 1] === v ? 1 : Q[o + 2] === v ? 2 : 3, nx = Q[o + ((i + 1) & 3)]!, pv = Q[o + ((i + 3) & 3)]!;
    const x1 = (vx + P[nx * 2]!) / 2, y1 = (vy + P[nx * 2 + 1]!) / 2, x3 = (vx + P[pv * 2]!) / 2, y3 = (vy + P[pv * 2 + 1]!) / 2;
    const x2 = (P[Q[o]! * 2]! + P[Q[o + 1]! * 2]! + P[Q[o + 2]! * 2]! + P[Q[o + 3]! * 2]!) / 4, y2 = (P[Q[o]! * 2 + 1]! + P[Q[o + 1]! * 2 + 1]! + P[Q[o + 2]! * 2 + 1]! + P[Q[o + 3]! * 2 + 1]!) / 4;
    let inside = false;
    if ((vy > y) !== (y3 > y) && x < ((x3 - vx) * (y - vy)) / (y3 - vy) + vx) inside = !inside;
    if ((y1 > y) !== (vy > y) && x < ((vx - x1) * (y - y1)) / (vy - y1) + x1) inside = !inside;
    if ((y2 > y) !== (y1 > y) && x < ((x1 - x2) * (y - y2)) / (y1 - y2) + x2) inside = !inside;
    if ((y3 > y) !== (y2 > y) && x < ((x2 - x3) * (y - y3)) / (y2 - y3) + x3) inside = !inside;
    if (inside) return true;
  }
  return false;
}

/** A clump with nothing around it depends on the grid, the world's tree sizes and its arguments only, and the generator's coverage asks for the same ones over and over (Wildwood: ten seconds of darts). */
const clumpCache = new WeakMap<Grid, { sizes: object; of: Map<string, ClumpTree[]> }>();
function loneClump(grid: Grid, nbrs: number[][], v: number, salt: number, main: 0 | 1 | 2, n: number, bias: number): ClumpTree[] {
  const sizes = theme().props.treeSizes;
  let c = clumpCache.get(grid);
  if (!c || c.sizes !== sizes) clumpCache.set(grid, (c = { sizes, of: new Map() }));
  const key = `${v},${salt},${main},${n},${bias}`;
  let hit = c.of.get(key);
  if (!hit) c.of.set(key, (hit = clump(grid, nbrs, v, salt, main, n, bias)));
  return hit;
}

/**
 * A clump of `n` small trees grouped inside the dual cell of vertex v, around its centre (not one tree dead centre). Seeded by (v, salt) only: the same vertex always gives the same clump.
 * Each tree has a random kind (`main` most of the time), size (biased by `bias` 0..1, big in the middle of a grove) and a small scale; positions come from dart throwing inside the disc of radius
 * 0.47 of the shortest edge at v (which lies inside the cell) with every canopy inside that disc and no two canopies (nor any in `taken`) overlapping by more than CANOPY_OVERLAP. If the darts fail the whole clump shrinks a step.
 */
export function clump(grid: Grid, nbrs: number[][], v: number, salt: number, main: 0 | 1 | 2, n: number, bias: number, taken: { x: number; y: number; r: number }[] = []): ClumpTree[] {
  const P = grid.positions, vx = P[v * 2]!, vy = P[v * 2 + 1]!;
  const R = 0.47 * Math.min(...nbrs[v]!.map((u) => Math.hypot(P[u * 2]! - vx, P[u * 2 + 1]! - vy)));
  let best: ClumpTree[] = [];
  for (const f of [1, 0.88, 0.78, 0.68, 0.58, 0.48, 0.4]) {
    const rng = makeRng(hash(v, salt)), out: ClumpTree[] = [];
    const draws = Array.from({ length: n }, () => ({ k: rng(), z: rng(), s: rng(), e: rng() }));
    draws.sort((a, b) => b.z - a.z);
    for (const d of draws) {
      const x0 = d.z + (bias - 0.5) * 0.8, size = (x0 < 0.33 ? 0 : x0 < 0.7 ? 1 : 2) as 0 | 1 | 2, scale = (0.65 + 0.2 * d.s) * f;
      const t: ClumpTree = { x: 0, y: 0, kind: d.k < 0.65 ? main : (Math.floor(d.k * 20) % 3) as 0 | 1 | 2, size, scale, seed: 1 + Math.floor(d.e * 1000) }, r = canopyRadius(t);
      for (let dart = 0; dart < 60; dart++) {
        const a = rng() * Math.PI * 2, dist = Math.sqrt(rng()) * Math.max(0, R - r), x = vx + Math.cos(a) * dist, y = vy + Math.sin(a) * dist;
        if (!inCell(grid, v, x, y) || out.some((o) => Math.hypot(o.x - x, o.y - y) < canopyGap(canopyRadius(o), r)) || taken.some((o) => Math.hypot(o.x - x, o.y - y) < canopyGap(o.r, r))) continue;
        t.x = x; t.y = y; out.push(t); break;
      }
    }
    if (out.length > best.length) best = out;
    if (out.length === n) return out;
  }
  return best;
}

/**
 * Tree clusters (issue #41). One cluster centre per CLUSTER_CELL square of the map (seeded, most cells have one); each has its own radius, spacing and main species.
 * Inside a cluster the candidate vertices are thinned by seeded Poisson-disc sampling (dart throwing in hash order, no two trees closer than the cluster's spacing, across
 * clusters too), the rim is ragged, and size falls from large in the middle to small at the edge. The spots depend only on the grid and the seed, never on what is built,
 * so building or demolishing nearby only switches the spots it touches (placeProps filters them by the clearance rule below).
 */
export const CLUSTER_CELL = 10;
const CLUSTER_CHANCE = 0.62, CLUSTER_RADIUS = [3.2, 6], CLUSTER_SPACING = [1.5, 2];
/** A grove spot: a clump of 3 to 4 small trees inside one vertex's dual cell. */
export type TreeSpot = ClumpTree[];
const spotCache = new WeakMap<Grid, { seed: number; terrain: Uint8Array; spots: Map<number, TreeSpot> }>(); // (`terrain`: an archipelago's land is edited in place, #203)

export function clusterSpots(grid: Grid, nbrs: number[][], seed: number): Map<number, TreeSpot> {
  const hit = spotCache.get(grid);
  if (hit && hit.seed === seed && hit.terrain === grid.terrain) return hit.spots;
  const P = grid.positions, spots = new Map<number, TreeSpot>(), taken: { x: number; y: number; r: number }[] = [], ok = (v: number) => !grid.boundary[v] && grid.terrain[v] === LAND && nbrs[v]!.every((n) => grid.terrain[n] === LAND);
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
        const d = Math.hypot(x - cx, y - cy) / radius, group = clump(grid, nbrs, v, seed + 31, main, 3 + (unit(v, seed + 34) < 0.5 ? 1 : 0), 1 - d, taken);
        if (group.length < 3) continue;
        spots.set(v, group);
        for (const t of group) taken.push({ x: t.x, y: t.y, r: canopyRadius(t) });
      }
    }
  }
  spotCache.set(grid, { seed, terrain: grid.terrain, spots });
  return spots;
}

/**
 * Old codes only (before d2f7d87): a land edit left the spots of the land as it was before in the cache, and the code was written against a town generated with them.
 * `primeSpots` puts the spots of `terrain` there for the land as it is now; `forgetSpots` must follow, so nothing later is drawn or written with them.
 */
export function primeSpots(grid: Grid, nbrs: number[][], seed: number, terrain: Uint8Array): void {
  const now = grid.terrain;
  grid.terrain = terrain;
  spotCache.delete(grid);
  try { clusterSpots(grid, nbrs, seed); } finally { grid.terrain = now; }
  spotCache.get(grid)!.terrain = now;
}
export const forgetSpots = (grid: Grid) => { spotCache.delete(grid); };

/** Clearance rule for a procedural or cluster tree: its vertex is free meadow (so every neighbour is land too, one vertex from the shore) and no neighbour is built on or paved (one vertex from every building, road, sidewalk, river and bridge). */
export const treeClear = (grid: Grid, occ: Occupancy, nbrs: number[][], v: number) =>
  isFreeMeadow(grid, occ, nbrs, v) && nbrs[v]!.every((n) => occ.floors(n) === 0 && occ.ground(n) === 0);


const NONE: ReadonlySet<number> = new Set();

/** Tree kinds the player plants (0 round, 1 conifer, 2 blossom), by vertex. */
export type Planted = Map<number, 0 | 1 | 2>;

/** A free meadow vertex: no building, road or river, and not on or beside the shore (every neighbour is land too). Only these hold trees and gardens. */
export const isFreeMeadow = (grid: Grid, occ: Occupancy, nbrs: number[][], v: number) => grid.terrain[v] === LAND && occ.ground(v) === 0 && nbrs[v]!.every((n) => grid.terrain[n] === LAND);

/** May a tree be planted at v? Open meadow with no tree or garden on it already (planted or procedural, per the current prop set). */
export const canPlant = (grid: Grid, occ: Occupancy, nbrs: number[][], props: PropSet, v: number, reserved: ReadonlySet<number> = NONE) =>
  isFreeMeadow(grid, occ, nbrs, v) && !reserved.has(v) && !props.trees.some((t) => t.v === v) && !props.gardens.some((g) => g.v === v) && !props.courtyards.some((c) => c.includes(v));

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
 * `dressed: false` leaves out the yards and the extra groves: the generator counts what `placeProps` puts on the land, and island codes are differences from what it generated, so it must never see them.
 * Lamps stand against house walls that face a sidewalk, away from doors and garages.
 */
export function placeProps(grid: Grid, occ: Occupancy, nbrs: number[][], buildings: Building[], planted: Planted = new Map(), seed = 0, reserved: ReadonlySet<number> = NONE, dressed = true): PropSet {
  const P = grid.positions, out: PropSet = { trees: [], gardens: [], lamps: [], paths: [], features: [], courtyards: findCourtyards(grid, occ, nbrs), plazas: findPlazas(grid, occ), decor: [], strings: [], trades: [], yard: [], vents: [], seams: [] };
  const court = new Set(out.courtyards.flat());
  for (const region of out.courtyards) { const d = dressCourtyard(grid, nbrs, region, planted); out.trees.push(...d.trees); out.gardens.push(...d.gardens); out.paths.push(...d.paths); out.features.push(...d.features); }
  const plaza = new Set(out.plazas.flat());
  const free = (v: number) => isFreeMeadow(grid, occ, nbrs, v) && !court.has(v) && !reserved.has(v);
  const spots = clusterSpots(grid, nbrs, seed);
  // Homes by ground vertex (a garden belongs to a home).
  const homeAt = new Map<number, Building>();
  for (const b of buildings) if (b.kind === 'home') for (const v of b.vertices) if (occ.floors(v) > 0) homeAt.set(v, b);
  for (let v = 0; v < grid.vertexCount; v++) {
    if (!free(v)) continue;
    const x = P[v * 2]!, y = P[v * 2 + 1]!;
    // A planted vertex holds a clump of 3 to 5 trees of the planted kind (mostly), a grove spot its own clump; both stay inside the vertex's dual cell.
    const plant = planted.get(v);
    const group = plant !== undefined ? loneClump(grid, nbrs, v, 91, plant, 3 + Math.floor(unit(v, 16) * 3), 0.5) : spots.has(v) && treeClear(grid, occ, nbrs, v) ? spots.get(v) : undefined;
    if (group && (plant !== undefined || !plaza.has(v))) { for (const t of group) out.trees.push({ v, ...t }); continue; }
    if (plaza.has(v)) continue;
    if (unit(v, 21) >= GARDEN_CHANCE || nbrs[v]!.some((n) => spots.has(n) && treeClear(grid, occ, nbrs, n))) continue; // no garden right beside a grove spot
    // The home this plot belongs to: the neighbour with the lowest hash (stable while that neighbour stands).
    let best = -1, bh = Infinity;
    for (const n of nbrs[v]!) if (homeAt.has(n)) { const h = hash(n, v + 5); if (h < bh) { bh = h; best = n; } }
    if (best < 0) continue;
    const dx = P[best * 2]! - x, dy = P[best * 2 + 1]! - y, l = Math.hypot(dx, dy) || 1, k = unit(v, 22);
    out.gardens.push({ home: homeAt.get(best)!.id, v, x, y, dx: dx / l, dy: dy / l, kind: k < 0.4 ? 0 : k < 0.75 ? 1 : 2, seed: 1 + Math.floor(unit(v, 23) * 1000) });
  }
  // Wildwood: a denser forest, extra clumps of 2 to 4 trees of mixed size on free meadow (never on a plaza or where trees already stand).
  if (theme().props.wild) {
    const have = new Set(out.trees.map((t) => t.v)), gard = new Set(out.gardens.map((g) => g.v));
    for (let v = 0; v < grid.vertexCount; v++) {
      if (have.has(v) || gard.has(v) || !free(v) || plaza.has(v) || !nbrs[v]!.every((n) => occ.floors(n) > 0 || occ.ground(n) === 0) || unit(v, 61) >= 0.85) continue; // (a den is a low mound: trees may stand right beside one, never beside a trail or stream)
      for (const t of loneClump(grid, nbrs, v, 95, Math.floor(unit(v, 67) * 3) as 0 | 1 | 2, 3 + Math.floor(unit(v, 62) * 4), 0.5)) out.trees.push({ v, ...t });
    }
  }
  // A world may re-plant the generated trees for the picture (Wildwood's groves and glades): planted and courtyard trees stay, and the generator (dressed false) never sees it.
  const dress = dressed ? theme().props.dress : undefined;
  if (dress) out.trees = dress(grid, occ, nbrs, out.trees, (v) => planted.has(v) || court.has(v) || plaza.has(v) || reserved.has(v));
  // Oasis: palms only near water, layered groves (tall palm over fruit trees) along the channels (theme().props.waterTrees hops).
  const wt = theme().props.waterTrees, dist = new Int8Array(wt ? grid.vertexCount : 0).fill(-1);
  if (wt) {
    const q: number[] = [];
    for (let v = 0; v < grid.vertexCount; v++) if (occ.hasRiver(v)) { dist[v] = 0; q.push(v); }
    for (let i = 0; i < q.length; i++) { const v = q[i]!; if (dist[v]! >= wt) continue; for (const n of nbrs[v]!) if (dist[n]! < 0) { dist[n] = dist[v]! + 1; q.push(n); } }
    out.trees = out.trees.filter((t) => t.kind === 1 || dist[t.v]! >= 0 || planted.has(t.v)); // (only the generator's palms are filtered: a planted one always stays)
    const have = new Set(out.trees.map((t) => t.v));
    for (let v = 0; v < grid.vertexCount; v++) {
      if (dist[v]! < 1 || dist[v]! > 2 || have.has(v) || !free(v) || plaza.has(v) || !treeClear(grid, occ, nbrs, v) || unit(v, 31) >= 0.4) continue;
      const g = clump(grid, nbrs, v, 93, 0, 3, 0.5);
      g.forEach((t, i) => { t.kind = i === 0 ? 0 : 2; t.size = i === 0 ? 2 : 0; t.scale = i === 0 ? Math.max(t.scale, 0.9) : t.scale; });
      for (const t of g) out.trees.push({ v, ...t });
    }
  }
  // Worlds with yards: extra trees in groves and yards, so no meadow is treeless, and more palm groves along the channels.
  const yard = dressed ? theme().props.yard : undefined;
  if (yard) {
    const have = new Set([...out.trees.map((t) => t.v), ...out.gardens.map((g) => g.v)]);
    for (let v = 0; v < grid.vertexCount; v++) {
      if (have.has(v) || plaza.has(v) || !free(v)) continue; // (a clump stays inside its vertex's own cell, so it may stand right beside a house or a lane)
      if (wt && dist[v]! >= 1 && unit(v, 32) < 0.9) {
        clump(grid, nbrs, v, 93, 0, 3, 0.5).forEach((t, i) => out.trees.push({ v, ...t, kind: i === 2 ? 2 : 0, size: i ? 0 : 2, scale: i ? t.scale : Math.max(t.scale, 0.9) }));
      } else if (unit(v, 71) < yard.groves) {
        const main = wt || yard.snow ? 1 : (Math.floor(unit(v, 72) * 2.4) % 3) as 0 | 1 | 2; // (the desert's far from water are acacias, the north's are firs)
        for (const t of clump(grid, nbrs, v, 97, main, treeClear(grid, occ, nbrs, v) ? 2 + Math.floor(unit(v, 73) * 3) : 1, 0.55)) out.trees.push({ v, ...t, kind: wt ? 1 : t.kind });
      }
    }
  }
  // Oasis: the channel is narrow, so its river cells have broad earth banks: date palms stand on them, with garden plots and pools between (dressed only, as the yards).
  if (yard && theme().props.banks) {
    for (let v = 0; v < grid.vertexCount; v++) {
      if (!occ.hasRiver(v) || grid.boundary[v]) continue;
      const vx = P[v * 2]!, vy = P[v * 2 + 1]!, arms = nbrs[v]!.filter((n) => occ.hasRiver(n));
      /** Distance from (x, y) to the water along the arms. */
      const dry = (x: number, y: number) => arms.every((n) => {
        const ax = P[n * 2]! - vx, ay = P[n * 2 + 1]! - vy, t = Math.max(0, Math.min(1, ((x - vx) * ax + (y - vy) * ay) / (ax * ax + ay * ay)));
        return Math.hypot(x - vx - ax * t, y - vy - ay * t) > 0.34;
      });
      for (const u of nbrs[v]!) {
        if (occ.hasRiver(u) || occ.ground(u) !== 0 || occ.floors(u) > 0 || grid.terrain[u] !== LAND) continue;
        const x = vx + (P[u * 2]! - vx) * 0.45, y = vy + (P[u * 2 + 1]! - vy) * 0.45, h = unit(v * 31 + u, 81);
        if (!dry(x, y)) continue;
        if (h < 0.55) out.trees.push({ v, x, y, kind: 0, size: 2, scale: 0.7 + 0.3 * unit(u, 82), seed: 1 + Math.floor(unit(u, 83) * 1000) });
        const kind = h < 0.2 ? 0 : h < 0.55 ? 1 : h < 0.85 ? 6 : 3; // (bush, flowers, bed, pool)
        out.yard.push({ v, x: x + (h - 0.5) * 0.12, y: y + (0.5 - h) * 0.12, kind, yaw: Math.atan2(P[u * 2 + 1]! - vy, P[u * 2]! - vx) + Math.PI / 2, s: kind === 3 || kind === 6 ? 0.75 : 0.9, variant: h * 100 % 2 < 1 ? 0 : 1 });
      }
    }
  }
  // Oasis foggara: a line of shaft mounds on the land beside the first river cells downstream of each river's source (a river vertex with one river neighbour).
  if (theme().props.shaft) {
    const hop = new Int8Array(grid.vertexCount).fill(-1), q: number[] = [], taken = new Set(out.trees.map((t) => t.v));
    for (let v = 0; v < grid.vertexCount; v++) if (occ.hasRiver(v) && nbrs[v]!.filter((n) => occ.hasRiver(n)).length === 1) { hop[v] = 0; q.push(v); }
    for (let i = 0; i < q.length; i++) { const v = q[i]!; if (hop[v]! >= 6) continue; for (const n of nbrs[v]!) if (occ.hasRiver(n) && hop[n]! < 0) { hop[n] = hop[v]! + 1; q.push(n); } }
    for (const u of q) {
      let best = -1, bh = Infinity;
      for (const n of nbrs[u]!) if (!occ.hasRiver(n) && free(n) && !taken.has(n) && !plaza.has(n)) { const h = hash(n, 77); if (h < bh) { bh = h; best = n; } }
      if (best < 0) continue;
      taken.add(best);
      out.features.push({ v: best, x: P[best * 2]!, y: P[best * 2 + 1]!, kind: 'shaft', seed: best });
    }
  }
  // Oasis sluice gates: a small wooden gate where a channel meets a lane (a river vertex beside a land road) and at junctions where it splits.
  if (theme().props.gate) {
    for (let r = 0; r < grid.vertexCount; r++) {
      if (!occ.hasRiver(r)) continue;
      const rn = nbrs[r]!.filter((n) => occ.hasRiver(n));
      const road = nbrs[r]!.find((n) => occ.isLandRoad(n) && !occ.hasRiver(n));
      const other = road !== undefined ? road : rn.length >= 3 ? rn[0]! : -1;
      if (other < 0 || unit(r, 41) > 0.7) continue;
      const fl = rn.length ? rn[0]! : other, dx = P[fl * 2]! - P[r * 2]!, dy = P[fl * 2 + 1]! - P[r * 2 + 1]!, l = Math.hypot(dx, dy) || 1, k = 0; // (stands on the vertex, in mid-channel, its width across the first arm's flow)
      out.features.push({ v: r, x: P[r * 2]! + dx * k, y: P[r * 2 + 1]! + dy * k, kind: 'gate', seed: Math.atan2(dy / l, dx / l) + Math.PI / 2, z: 0 });
    }
  }
  // Oasis boats: moored in mid-channel on straight reaches, clear of lanes and junctions.
  const moored = theme().props.moored?.length ?? 0;
  if (moored) {
    const taken: number[] = [];
    for (let r = 0; r < grid.vertexCount; r++) {
      if (!occ.hasRiver(r) || grid.boundary[r] || occ.isLandRoad(r) || nbrs[r]!.some((n) => occ.isLandRoad(n) && !occ.hasRiver(n))) continue;
      const rn = nbrs[r]!.filter((n) => occ.hasRiver(n));
      if (rn.length !== 2 || unit(r, 55) > 0.6 || taken.some((t) => nbrs[r]!.includes(t))) continue;
      const [ax, ay] = [P[rn[0]! * 2]! - P[r * 2]!, P[rn[0]! * 2 + 1]! - P[r * 2 + 1]!], [bx, by] = [P[rn[1]! * 2]! - P[r * 2]!, P[rn[1]! * 2 + 1]! - P[r * 2 + 1]!];
      if ((ax * bx + ay * by) / (Math.hypot(ax, ay) * Math.hypot(bx, by) || 1) > -0.8) continue;
      taken.push(r);
      out.features.push({ v: r, x: P[r * 2]!, y: P[r * 2 + 1]!, kind: 'moored', seed: Math.atan2(ay, ax), model: Math.floor(unit(r, 56) * moored) });
    }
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
    if (!theme().props.wild) out.lamps.push({ x: c.x, y: c.y });
  }
  if (!theme().props.wild) Object.assign(out, placeDecor(grid, occ, nbrs, buildings, out.lamps, seed));
  if (!theme().props.wild) out.trades = placeTrades(grid, occ, buildings, seed); // (Wildwood: a feeding spot is drawn as nature on its mound, no signs or stands)
  if (yard) out.yard.push(...(yard.place?.(grid, occ, nbrs, new Set([...reserved, ...court, ...plaza, ...out.trees.map((t) => t.v), ...out.gardens.map((g) => g.v)])) ?? placeYard(grid, occ, nbrs, homeAt, out, seed)));
  const vents = dressed ? theme().props.vents?.layout(grid, occ, nbrs) : undefined;
  if (vents) { out.vents = vents.clusters; out.seams = vents.seams; }
  // Everything stands on the ground (render/props.ts re-seats the instances after every edit).
  const G = makeGroundAt(grid, occ);
  for (const s of out.seams) s.bz = G(s.bx, s.by);
  for (const list of [out.trees, out.gardens, out.lamps, out.paths, out.features, out.decor, out.trades, out.yard, out.vents, out.seams] as { x: number; y: number; z?: number }[][]) for (const p of list) p.z = G(p.x, p.y);
  for (const f of out.features) if (f.kind === 'moored') f.z! += WATER_Y;
  for (const d of [...out.decor, ...out.trades]) d.z! += CURB_H; // (wall props stand on the sidewalk strip, a kerb above the ground)
  for (const t of out.strings) t.z = G((t.ax + t.bx) / 2, (t.ay + t.by) / 2);
  return out;
}

/** The yard without what would stand in a place where somebody stands to work (a site spot, a gardener). */
export const clearYard = (yard: readonly PlacedYard[], places: readonly { x: number; y: number }[]): PlacedYard[] =>
  yard.filter((o) => !places.some((p) => Math.hypot(p.x - o.x, p.y - o.y) < YARD_R[o.kind]! * o.s + 0.13));

const yardCache = new WeakMap<Grid, { seed: number; style: object; at: Map<number, { key: string; items: PlacedYard[] }> }>();
/** How much room each yard kind takes (radius), in YARD order. */
const YARD_R = [0.2, 0.19, 0.08, 0.34, 0.34, 0.19, 0.32, 0.3, 0.17, 0.2];

/** A composed home garden, in the frame of its house: [kind, forward (towards the house), sideways, size, turned along the forward axis], forward and sideways in shares of the cell's reach. */
type Plot = readonly (readonly [kind: number, f: number, s: number, size: number, along?: boolean])[];
const HEDGE: Plot = [[3, -0.8, -0.38, 0.95], [3, -0.8, 0.38, 0.95]], WALK: Plot = [[7, 0.55, 0, 0.9, true]];
const PLOTS: readonly Plot[] = [
  [...HEDGE, ...WALK, [6, -0.1, -0.5, 1], [6, -0.1, 0.5, 1], [2, 0.5, 0.55, 1]], // vegetable beds either side of the path
  [...HEDGE, ...WALK, [9, -0.3, 0.1, 1.1], [0, -0.25, -0.55, 1.25], [1, 0.2, 0.55, 1.1], [1, 0.55, -0.5, 0.9]], // a bench by a big bush, facing the house
  [...WALK, [4, -0.8, -0.4, 0.95], [4, -0.8, 0.4, 0.95], [1, -0.4, -0.45, 1.2], [1, -0.4, 0, 1], [1, -0.4, 0.45, 1.2], [0, 0.45, 0.6, 0.9]], // a picket fence with a flower border
];

/**
 * Yards and undergrowth: on every free meadow vertex (so never on a road, walkway, door, site or water) a few small things scattered inside its dual cell, more and tidier ones beside homes. Kept clear of
 * trees' trunks, gardens, courtyard paths and ponds. A pure function of the vertex, the seed and what stands next to it.
 */
function placeYard(grid: Grid, occ: Occupancy, nbrs: number[][], homeAt: ReadonlyMap<number, Building>, set: PropSet, seed: number): PlacedYard[] {
  const P = grid.positions, st = theme().props.yard!, out: PlacedYard[] = [], plaza = new Set(set.plazas.flat());
  const garden = new Set(set.gardens.map((g) => g.v)), trunks = new Map<number, PlacedTree[]>();
  for (const t of set.trees) { const l = trunks.get(t.v); if (l) l.push(t); else trunks.set(t.v, [t]); }
  const nearPath = (x: number, y: number) => set.paths.some((p) => {
    const half = p.len / 2, dx = Math.cos(p.yaw), dy = Math.sin(p.yaw), t = Math.max(-half, Math.min(half, (x - p.x) * dx + (y - p.y) * dy));
    return Math.hypot(x - p.x - dx * t, y - p.y - dy * t) < (p.len ? 0.3 : 0.45);
  }) || set.features.some((f) => Math.hypot(f.x - x, f.y - y) < 0.6);
  const court = new Set(set.courtyards.flat());
  // (kept per vertex while nothing it depends on changed, so an edit only re-scatters where it happened)
  let cache = yardCache.get(grid);
  if (cache?.seed !== seed || cache.style !== st) yardCache.set(grid, (cache = { seed, style: st, at: new Map() }));
  for (let v = 0; v < grid.vertexCount; v++) {
    if (grid.boundary[v] || plaza.has(v) || !isFreeMeadow(grid, occ, nbrs, v)) continue;
    const vx = P[v * 2]!, vy = P[v * 2 + 1]!, rng = makeRng(hash(v, seed + 131));
    const home = nbrs[v]!.find((n) => homeAt.has(n)) ?? nbrs[v]!.find((n) => occ.floors(n) > 0);
    const key = `${home ?? ''}|${garden.has(v)}|${trunks.get(v)?.map((t) => t.seed).join() ?? ''}|${court.has(v)}`, hit = cache.at.get(v);
    if (hit?.key === key && !court.has(v)) { out.push(...hit.items); continue; }
    const weights = home === undefined ? st.open : st.home, sum = weights.reduce((a, b) => a + b, 0);
    const reach = 0.62 * Math.min(...nbrs[v]!.map((u) => Math.hypot(P[u * 2]! - vx, P[u * 2 + 1]! - vy)));
    const facing = home === undefined ? rng() * 6.2832 : Math.atan2(P[home * 2 + 1]! - vy, P[home * 2]! - vx);
    const few = st.clusters;
    let want = st.bare && (few || home === undefined) && unit(v, 74) < st.bare ? 0 : home !== undefined ? few?.home ?? 8 : few?.open ?? 4;
    const mine: PlacedYard[] = [], composed = !!st.composed && !court.has(v);
    if (composed && home !== undefined) {
      const fx = Math.cos(facing), fy = Math.sin(facing), span = reach * 0.95;
      for (const [kind, f, side, s, along] of PLOTS[hash(v, 75) % PLOTS.length]!) {
        const x = vx + (fx * f - fy * side) * span, y = vy + (fy * f + fx * side) * span;
        if (!inCell(grid, v, x, y) || (garden.has(v) && Math.hypot(x - vx, y - vy) < 0.62 + YARD_R[kind]! * 0.5) || trunks.get(v)?.some((t) => Math.hypot(t.x - x, t.y - y) < 0.09 + YARD_R[kind]! * 0.5)) continue;
        mine.push({ v, x, y, kind, yaw: along ? facing : facing + Math.PI / 2, s, variant: hash(v, 76) & 1 });
      }
      want = 0;
    }
    // (open land, composed: everything gathers round one point, a clump with grass between)
    const ca = rng() * 6.2832, cd = composed && home === undefined ? 0.4 * reach : 0, cx = vx + Math.cos(ca) * cd, cy = vy + Math.sin(ca) * cd, spread = composed ? 0.6 * reach : reach;
    for (let i = 0; i < want * 3 && mine.length < want; i++) {
      let pick = rng() * sum, kind = 0;
      while (kind < weights.length - 1 && (pick -= weights[kind]!) > 0) kind++;
      if (st.single?.includes(kind) && mine.some((o) => st.single!.includes(o.kind))) continue;
      const a = rng() * 6.2832, d = Math.sqrt(rng()) * spread, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, s = (0.85 + 0.35 * rng()) * (few?.scale ?? 1), r = YARD_R[kind]! * s, turn = rng(), variant = rng() < 0.5 ? 0 : 1;
      // fences, hedges and beds lie square to the house; the rest turn freely
      const yaw = kind === 3 || kind === 4 || kind === 6 || kind === 7 ? facing + Math.PI / 2 + (turn < 0.3 ? Math.PI / 2 : 0) : turn * 6.2832;
      if (!inCell(grid, v, x, y) || [0, 1.57, 3.14, 4.71].some((q) => !inCell(grid, v, x + Math.cos(q) * r * 0.6, y + Math.sin(q) * r * 0.6))) continue;
      if (garden.has(v) && Math.hypot(x - vx, y - vy) < 0.62 + r * 0.5) continue;
      if (mine.some((o) => Math.hypot(o.x - x, o.y - y) < (YARD_R[o.kind]! * o.s + r) * 0.8)) continue;
      if (trunks.get(v)?.some((t) => Math.hypot(t.x - x, t.y - y) < 0.09 + r * 0.6)) continue;
      if (court.has(v) && nearPath(x, y)) continue;
      mine.push({ v, x, y, kind, yaw, s, variant });
    }
    cache.at.set(v, { key, items: mine });
    out.push(...mine);
  }
  return out;
}
