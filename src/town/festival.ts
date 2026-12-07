import { LAND, type Grid } from '../grid/grid';
import { SEA, type Occupancy } from '../grid/occupancy';
import { hash } from '../grid/rng';
import { SEA_Y, WATER_Y } from '../config';
import type { Building } from './buildings';
import { ANCHOR_H, streetStrings, wallSlots, type PlacedString } from './decor';
import { findPlazas, type GuestSpot } from './plaza';
import type { WalkGraph } from './walks';

/** Evenings: day FESTIVAL_FIRST and every FESTIVAL_EVERY after, from..to; guests stop arriving at FESTIVAL_LAST. A town needs FESTIVAL_HOME_CELLS floors of homes (vertex x storey). */
export const FESTIVAL_FIRST = 2, FESTIVAL_EVERY = 4, FESTIVAL_HOURS = [18, 22] as const, FESTIVAL_LAST = 21, FESTIVAL_HOME_CELLS = 24;
export const festivalDay = (day: number) => day >= FESTIVAL_FIRST && (day - FESTIVAL_FIRST) % FESTIVAL_EVERY === 0;
export const festivalHour = (h: number) => h >= FESTIVAL_HOURS[0] && h < FESTIVAL_HOURS[1];
export type FestivalKind = 'lantern' | 'bunting';

/** Lantern festival: places and lanterns within these distances of its middle, and the fewest of each that make one. */
const PLACE_R = 5, FLOAT_R = 7, MIN_PLACES = 6, MIN_FLOATS = 6, MAX_PLACES = 40, MAX_FLOATS = 40;
/** A sidewalk or grass point is "beside the water" within this distance of a water vertex, and "in town" within TOWN_R of a door. */
const BESIDE = 2.1, TOWN_R = 9;
/** Bunting festival: strings and places within this distance of its middle; shops that make a shop street. */
const BUNTING_R = 8, MIN_SHOPS = 3, MAX_STRINGS = 40;

/** A floating lantern: grid position, water surface height, look. */
export interface Float { x: number; y: number; z: number; variant: number; phase: number }
export interface Festival { kind: FestivalKind; x: number; y: number; spots: GuestSpot[]; floats: Float[]; strings: PlacedString[]; poles: { x: number; y: number; z: number }[] }
export interface FestivalTown { grid: Grid; occ: Occupancy; nbrs: number[][]; buildings: Building[]; walks: WalkGraph; lamps?: { x: number; y: number }[]; strings?: PlacedString[]; seed?: number }

const FEET = 0.06;

/** Open water: unbuilt sea one vertex off the shore, or a flat stretch of river (no bridge, no rapids). */
function openWater(t: FestivalTown, v: number): boolean {
  const { grid, occ, nbrs } = t;
  if (grid.boundary[v]) return false;
  if (grid.terrain[v] !== LAND) return occ.ground(v) === SEA && nbrs[v]!.every((n) => grid.terrain[n] !== LAND);
  return occ.hasRiver(v) && !occ.isBridge(v) && nbrs[v]!.every((n) => occ.level(n) === occ.level(v));
}

function lanternFestival(t: FestivalTown, G: (x: number, y: number) => number): Festival | null {
  const { grid, occ, walks } = t, P = grid.positions;
  const water: number[] = [];
  for (let v = 0; v < grid.vertexCount; v++) if (openWater(t, v)) water.push(v);
  if (!water.length) return null;
  const doors = t.buildings.flatMap((b) => (b.door ? [b.door] : []));
  const inTown = (x: number, y: number) => doors.some((d) => Math.hypot(d.x - x, d.y - y) < TOWN_R);
  /** The water vertex a point looks at, or -1 when none is close. A beach needs a little more reach: the open sea starts one vertex out. */
  const facing = (x: number, y: number) => {
    let best = -1, bd = Infinity;
    for (const v of water) { const d = Math.hypot(P[v * 2]! - x, P[v * 2 + 1]! - y) - (grid.terrain[v] === LAND ? 0 : BESIDE * 0.9); if (d < bd) { bd = d; best = v; } }
    return bd < BESIDE ? best : -1;
  };
  const places: GuestSpot[] = [];
  const add = (x: number, y: number, z: number, v: number, node?: number) => {
    const w = facing(x, y);
    if (w < 0 || !inTown(x, y)) return;
    const l = Math.hypot(P[w * 2]! - x, P[w * 2 + 1]! - y) || 1;
    places.push({ x, y, z, v, node, dx: (P[w * 2]! - x) / l, dy: (P[w * 2 + 1]! - y) / l });
  };
  // Sidewalk and pier nodes (not the ends of a crossing).
  for (let i = 0; i < walks.sidewalk; i++) if (!walks.adj[i]!.some((e) => e.cross)) add(walks.x[i]!, walks.y[i]!, walks.h ? walks.h(walks.x[i]!, walks.y[i]!) : 0, -1, i);
  // Free grass beside the water: two places per vertex.
  for (let v = 0; v < grid.vertexCount; v++) {
    if (grid.boundary[v] || grid.terrain[v] !== LAND || occ.ground(v) !== 0 || occ.floors(v) > 0) continue;
    for (const side of [-0.22, 0.22]) {
      const a = (hash(v, 151) % 628) / 100, x = P[v * 2]! + Math.cos(a) * side, y = P[v * 2 + 1]! + Math.sin(a) * side;
      add(x, y, G(x, y) - FEET, v);
    }
  }
  let mid: GuestSpot | null = null, most = 0;
  for (const p of places) {
    const n = places.filter((q) => Math.hypot(q.x - p.x, q.y - p.y) < PLACE_R).length;
    if (n > most) { most = n; mid = p; }
  }
  if (!mid || most < MIN_PLACES) return null;
  const { x, y } = mid, near = (px: number, py: number, r: number) => Math.hypot(px - x, py - y) < r;
  const floats: Float[] = [];
  for (const v of water) {
    if (!near(P[v * 2]!, P[v * 2 + 1]!, FLOAT_R)) continue;
    const sea = grid.terrain[v] !== LAND;
    for (let k = 0; k < 3; k++) {
      const h = hash(v, 153 + k), a = (h % 628) / 100, r = (sea ? 0.55 : 0.28) * (((h >>> 10) % 100) / 100);
      floats.push({ x: P[v * 2]! + Math.cos(a) * r, y: P[v * 2 + 1]! + Math.sin(a) * r, z: sea ? SEA_Y : occ.groundY(v) + WATER_Y, variant: (h >>> 20) % 3, phase: (h >>> 4) % 628 / 100 });
    }
  }
  if (floats.length < MIN_FLOATS) return null;
  floats.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
  // Places near the middle, no two on top of each other.
  const spots: GuestSpot[] = [];
  for (const p of places.filter((q) => near(q.x, q.y, PLACE_R)).sort((a, b) => hash(a.x * 997 | 0, 155) - hash(b.x * 997 | 0, 155))) if (spots.length < MAX_PLACES && !spots.some((s) => Math.hypot(s.x - p.x, s.y - p.y) < 0.28)) spots.push(p);
  return { kind: 'lantern', x, y, spots, floats: floats.slice(0, MAX_FLOATS), strings: [], poles: [] };
}

function buntingFestival(t: FestivalTown, G: (x: number, y: number) => number): Festival | null {
  const { grid, occ, nbrs, walks } = t, P = grid.positions, plaza = findPlazas(grid, occ)[0];
  const shops = t.buildings.filter((b) => b.kind === 'workplace' && b.door);
  if (!plaza && shops.length < MIN_SHOPS) return null;
  let x: number, y: number;
  const spots: GuestSpot[] = [], strings: PlacedString[] = [], poles: Festival['poles'] = [];
  if (plaza) {
    x = plaza.reduce((a, v) => a + P[v * 2]!, 0) / plaza.length; y = plaza.reduce((a, v) => a + P[v * 2 + 1]!, 0) / plaza.length;
    // A pole on each vertex of the square, strings between neighbours, people in a loose circle round each pole.
    for (const v of plaza) {
      const px = P[v * 2]!, py = P[v * 2 + 1]!;
      poles.push({ x: px, y: py, z: occ.groundY(v) });
      for (const n of nbrs[v]!) if (n > v && plaza.includes(n)) strings.push({ ax: px, ay: py, bx: P[n * 2]!, by: P[n * 2 + 1]!, z: occ.groundY(v), kind: hash(v, n) % 3 ? 'bunting' : 'lights', variant: hash(n, v) % 3, seed: 1 });
      for (let k = 0; k < 4; k++) {
        const a = (hash(v, 157) % 628) / 100 + k * Math.PI / 2, r = 0.28 + (hash(v, 158 + k) % 100) / 600, sx = px + Math.cos(a) * r, sy = py + Math.sin(a) * r;
        spots.push({ x: sx, y: sy, z: occ.groundY(v) - FEET, v, dx: -Math.cos(a), dy: -Math.sin(a) });
      }
    }
  } else {
    // The shop with the most shops around it.
    const around = (b: Building) => shops.filter((o) => Math.hypot(o.door!.x - b.door!.x, o.door!.y - b.door!.y) < BUNTING_R).length;
    const mid = [...shops].sort((a, b) => around(b) - around(a) || a.id - b.id)[0]!;
    x = mid.door!.x; y = mid.door!.y;
    for (let i = 0; i < walks.sidewalk; i++) {
      if (Math.hypot(walks.x[i]! - x, walks.y[i]! - y) >= PLACE_R || walks.adj[i]!.some((e) => e.cross)) continue;
      const l = Math.hypot(x - walks.x[i]!, y - walks.y[i]!) || 1;
      if (!spots.some((s) => Math.hypot(s.x - walks.x[i]!, s.y - walks.y[i]!) < 0.3)) spots.push({ x: walks.x[i]!, y: walks.y[i]!, z: walks.h ? walks.h(walks.x[i]!, walks.y[i]!) : 0, v: -1, node: i, dx: (x - walks.x[i]!) / l, dy: (y - walks.y[i]!) / l });
    }
  }
  const up = t.strings ?? [];
  for (const s of streetStrings(grid, occ, nbrs, wallSlots(grid, occ), t.lamps ?? [], t.seed ?? 0, 1, false, 1.3, up)) {
    if (Math.hypot((s.ax + s.bx) / 2 - x, (s.ay + s.by) / 2 - y) < BUNTING_R) strings.push({ ...s, z: G((s.ax + s.bx) / 2, (s.ay + s.by) / 2) });
  }
  return { kind: 'bunting', x, y, spots: spots.slice(0, MAX_PLACES), floats: [], strings: strings.slice(0, MAX_STRINGS), poles };
}

/** Height of the string anchors (the poles on a square stand this tall). */
export const POLE_H = ANCHOR_H;

/**
 * The festival the town would hold (#86), or null: it must be big enough, and its shape decides which kind. When both fit, `turn` alternates them.
 * `want` forces a kind and skips the size rule (dev handle).
 */
export function planFestival(t: FestivalTown, G: (x: number, y: number) => number, turn: number, want?: FestivalKind): Festival | null {
  if (want) return want === 'lantern' ? lanternFestival(t, G) : buntingFestival(t, G);
  if (t.buildings.reduce((a, b) => a + (b.kind === 'home' ? b.cells : 0), 0) < FESTIVAL_HOME_CELLS) return null;
  const order = turn % 2 ? [buntingFestival, lanternFestival] : [lanternFestival, buntingFestival];
  return order[0]!(t, G) ?? order[1]!(t, G);
}
