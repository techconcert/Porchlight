import { LAND, type Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { hash } from '../grid/rng';
import type { Building } from './buildings';
import { dressCourtyard, findCourtyards } from './courtyards';

/** Share of the remaining free vertices beside a home that get a garden. */
export const GARDEN_CHANCE = 0.55;
/** Tree chance on a free vertex: clumps and clearings from a smooth low-frequency field (about a third of free vertices overall). */
const treeChance = (x: number, y: number) => 0.1 + 0.62 * Math.pow(0.5 + 0.5 * Math.sin(x * 0.42 + 1.3) * Math.sin(y * 0.37 + 0.7), 1.4);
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
 * Trees, home gardens and street lamps, a pure function of the town and the player's planted trees (deterministic: every choice is a hash of the vertex ids, so edits elsewhere never move anything).
 * A tree or garden stands only on a free meadow vertex (no building, road or river) that is not on or beside the island rim; its dual cell holds it clear of every
 * road, sidewalk (the strip lies on the road side of the cell edge), door (doors face sidewalks) and garage apron. Building or paving the vertex removes it.
 * Lamps stand against house walls that face a sidewalk, away from doors and garages.
 */
export function placeProps(grid: Grid, occ: Occupancy, nbrs: number[][], buildings: Building[], planted: Planted = new Map()): PropSet {
  const P = grid.positions, out: PropSet = { trees: [], gardens: [], lamps: [], paths: [], features: [], courtyards: findCourtyards(grid, occ, nbrs) };
  const court = new Set(out.courtyards.flat());
  for (const region of out.courtyards) { const d = dressCourtyard(grid, nbrs, region, planted); out.trees.push(...d.trees); out.gardens.push(...d.gardens); out.paths.push(...d.paths); out.features.push(...d.features); }
  const free = (v: number) => isFreeMeadow(grid, occ, nbrs, v) && !court.has(v);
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
    if (plant !== undefined || unit(v, 11) < treeChance(x, y)) {
      const r = unit(v, 12), r2 = unit(v, 13), r3 = unit(v, 14), r4 = unit(v, 15);
      const kind = plant ?? (r < 0.5 ? 0 : r < 0.84 ? 1 : 2);
      let size = r2 < 0.35 ? 0 : r2 < 0.78 ? 1 : 2;
      if (crowd >= 3) size = 0; else if (crowd >= 2) size = Math.min(size, 1);
      const a = r3 * Math.PI * 2, j = 0.1;
      out.trees.push({ v, x: x + Math.cos(a) * j - px * 0.1, y: y + Math.sin(a) * j - py * 0.1, kind, size: size as 0 | 1 | 2, seed: 1 + Math.floor(r4 * 1000) });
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
