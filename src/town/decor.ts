import { LAND, type Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { hash } from '../grid/rng';
import { QUAD } from '../config';
import { theme } from '../theme';
import type { DecorKind } from '../theme/types';
import type { Building } from './buildings';

/** Where a wall's surface stands out from its arm line (plinth and plaster swell), and where wall props start. */
export const WALL_SURFACE = 0.06;
/** Props on one stretch of wall are at least this far apart (world units): about one per two slots at most. */
export const DECOR_GAP = 1.6;
/** A door prop stands this far from the door's centre, on the quad-centre side (the lantern and the porch posts are on the other). */
export const DOOR_SIDE = 0.3;
/** No props on a narrow sidewalk: the road edge must be at least this long (the strip is a fixed share of the edge, and the walking line runs down its middle). */
export const DECOR_MIN_EDGE = 0.8 * QUAD;
/** Benches only where the sidewalk strip is wide: the road edge is at least this long (the strip is a fixed share of the edge). */
export const BENCH_MIN_EDGE = 0.95 * QUAD;
/** Strings: widest street (wall to wall), height of the anchors above the ground, clearance from a lamp, spacing between strings, share of the eligible streets. */
export const STRING_MAX = 2.4, ANCHOR_H = 0.6, ANCHOR_LAMP_GAP = 0.4, STRING_GAP = 2.6, STRING_SHARE = 0.6;

/** A wall prop: (x, y) on the wall surface, (nx, ny) the unit direction out into the street (grid space). */
export interface PlacedDecor { kind: DecorKind; variant: number; x: number; y: number; nx: number; ny: number; seed: number; z?: number }
/** A string across a street from anchor a to anchor b (grid space), z the ground height at its middle. */
export interface PlacedString { ax: number; ay: number; bx: number; by: number; kind: 'bunting' | 'lights'; variant: number; seed: number; z?: number }

/** One arm of a straight ground-floor wall facing a street: quad q, building vertex v, road vertex n. (sx, sy) is the slot centre on the arm line, the same spot a door takes. */
export interface Slot { q: number; v: number; n: number; sx: number; sy: number; /** Unit, from the quad centre towards the edge midpoint. */ tx: number; ty: number; /** Unit, out into the street. */ nx: number; ny: number; edge: number; shop: boolean }

const unit = (h: number, salt: number) => hash(h, salt) / 4294967296;
export const key = (q: number, v: number, n: number) => `${q}:${v}:${n}`;

/** Every straight road-facing wall slot on level ground (`corners`: also walls that end at a street corner, for the signs and stands of a shop's door). */
export function wallSlots(grid: Grid, occ: Occupancy, corners = false): Map<string, Slot> {
  const P = grid.positions, out = new Map<string, Slot>();
  const road = (x: number) => grid.terrain[x] === LAND && occ.isLandRoad(x), built = (x: number) => grid.terrain[x] === LAND && occ.solid(x, 0);
  for (let v = 0; v < grid.vertexCount; v++) {
    if (!built(v)) continue;
    for (const q of grid.vertexQuads[v]!) {
      const ids = [0, 1, 2, 3].map((k) => grid.quads[q * 4 + k]!), i = ids.indexOf(v), m = ids[(i + 2) % 4]!;
      for (const [n, p] of [[ids[(i + 1) % 4]!, ids[(i + 3) % 4]!], [ids[(i + 3) % 4]!, ids[(i + 1) % 4]!]] as const) {
        // A straight wall: v and p built, n and the corner opposite v are streets; all four on one terrain level (no foundations, no stoops).
        // (`corners`: a door wall may also end at a street corner, where the building turns away; never at an inside corner, where a wall across the quad centre juts out and would swallow a sign)
        if (!road(n) || occ.level(n) !== occ.level(v) || (corners ? built(m) : !road(m) || !built(p) || [m, p].some((x) => occ.level(x) !== occ.level(v)))) continue;
        const cx = ids.reduce((a, u) => a + P[u * 2]!, 0) / 4, cy = ids.reduce((a, u) => a + P[u * 2 + 1]!, 0) / 4;
        const mx = (P[v * 2]! + P[n * 2]!) / 2, my = (P[v * 2 + 1]! + P[n * 2 + 1]!) / 2;
        const tl = Math.hypot(mx - cx, my - cy) || 1, tx = (mx - cx) / tl, ty = (my - cy) / tl;
        const dx = P[n * 2]! - P[v * 2]!, dy = P[n * 2 + 1]! - P[v * 2 + 1]!, along = dx * tx + dy * ty;
        const px = dx - along * tx, py = dy - along * ty, pl = Math.hypot(px, py) || 1;
        out.set(key(q, v, n), { q, v, n, sx: (cx + mx) / 2, sy: (cy + my) / 2, tx, ty, nx: px / pl, ny: py / pl, edge: Math.hypot(dx, dy), shop: occ.isShopCell(v, 0) });
      }
    }
  }
  return out;
}

/**
 * Street decor, a pure function of the town and the map seed: every choice is a hash of the slot (quad, vertex, vertex) and the seed, so a rebuild changes nothing and an edit only changes the slots it touches.
 * Wall props stand on the sidewalk strip against straight ground-floor walls facing a road (never on asphalt, never toward another building, never on a slope, never at a garage); a door's own slot gets a
 * pot, chair or post box beside the door. Strings (bunting or lights) cross a few short straight streets with a shop on a side. See docs/engine-notes.md.
 */
export function placeDecor(grid: Grid, occ: Occupancy, nbrs: number[][], buildings: Building[], lamps: { x: number; y: number }[], seed = 0): { decor: PlacedDecor[]; strings: PlacedString[] } {
  const kit = theme().props.decor, slots = wallSlots(grid, occ);
  const doors = new Set<string>(), garages = new Set<string>();
  for (const b of buildings) { if (b.door) doors.add(key(b.door.q, b.door.v, b.door.n)); if (b.garage) garages.add(key(b.garage.q, b.garage.v, b.garage.n)); }
  const cands: { s: Slot; kind: DecorKind; variant: number; x: number; y: number; rank: number; h: number }[] = [];
  for (const [k, s] of slots) {
    if (garages.has(k) || s.edge < DECOR_MIN_EDGE) continue;
    const h = hash(hash(s.q, s.v), s.n) ^ hash(seed, 73), r = unit(h, 1), door = doors.has(k);
    let kind: DecorKind | null = null;
    if (door) kind = r < 0.22 ? 'pot' : r < 0.32 ? 'chair' : r < 0.38 ? 'mailbox' : null;
    else if (s.shop) kind = r < 0.14 && s.edge >= BENCH_MIN_EDGE ? 'bench' : r < 0.4 ? 'trough' : null;
    else kind = r < 0.2 ? 'planter' : r < 0.24 ? 'bike' : null;
    if (!kind) continue;
    const off = door ? -DOOR_SIDE : 0;
    cands.push({ s, kind, variant: Math.floor(unit(h, 3) * kit.variants[kind]), x: s.sx + s.tx * off + s.nx * WALL_SURFACE, y: s.sy + s.ty * off + s.ny * WALL_SURFACE, rank: unit(h, 2), h });
  }
  cands.sort((a, b) => a.rank - b.rank);
  const decor: PlacedDecor[] = [];
  for (const c of cands) {
    if (decor.some((d) => Math.hypot(d.x - c.x, d.y - c.y) < DECOR_GAP)) continue;
    decor.push({ kind: c.kind, variant: c.variant, x: c.x, y: c.y, nx: c.s.nx, ny: c.s.ny, seed: 1 + Math.floor(unit(c.h, 4) * 1000) });
  }

  return { decor, strings: streetStrings(grid, occ, nbrs, slots, lamps, seed) };
}

/** Strings across short straight streets: the everyday ones (a share of the shop streets), or a festival's (#86: any street, closer together, around the ones already up). */
export function streetStrings(grid: Grid, occ: Occupancy, nbrs: number[][], slots: Map<string, Slot>, lamps: { x: number; y: number }[], seed: number, share = STRING_SHARE, shops = true, gap = STRING_GAP, taken: PlacedString[] = []): PlacedString[] {
  const P = grid.positions;
  // Strings: street vertex r with exactly two street neighbours in a line and a built wall on each side, in a line across.
  const road = (x: number) => grid.terrain[x] === LAND && occ.isLandRoad(x), built = (x: number) => grid.terrain[x] === LAND && occ.solid(x, 0);
  // An anchor needs wall on at least one side of the edge midpoint (a wall that ends there, a short gap, is fine: the string hangs from the end of the wall).
  const straight = (a: number, r: number) => grid.vertexQuads[a]!.some((q) => grid.vertexQuads[r]!.includes(q) && slots.has(key(q, a, r)));
  const dir = (a: number, b: number): [number, number] => { const dx = P[b * 2]! - P[a * 2]!, dy = P[b * 2 + 1]! - P[a * 2 + 1]!, l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
  const opposite = (list: number[], r: number): [number, number] | null => {
    let best: [number, number] | null = null, bc = -0.8;
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const A = dir(r, list[i]!), B = dir(r, list[j]!), c = A[0] * B[0] + A[1] * B[1];
      if (c < bc) { bc = c; best = [list[i]!, list[j]!]; }
    }
    return best;
  };
  const tried: { r: number; a: number; b: number; h: number }[] = [];
  for (let r = 0; r < grid.vertexCount; r++) {
    if (!road(r)) continue;
    const roads = nbrs[r]!.filter(road);
    if (roads.length !== 2 || !opposite(roads, r)) continue;
    const walls = nbrs[r]!.filter(built), ab = opposite(walls, r);
    if (!ab || ab.some((x) => occ.level(x) !== occ.level(r)) || !ab.every((x) => straight(x, r))) continue;
    const h = hash(r, seed + 91);
    if (unit(h, 1) >= share || (shops && !(occ.isShopCell(ab[0], 0) || occ.isShopCell(ab[1], 0)))) continue;
    tried.push({ r, a: ab[0], b: ab[1], h });
  }
  tried.sort((x, y) => x.h - y.h);
  const strings: PlacedString[] = [], mids = taken.map((t) => ({ x: (t.ax + t.bx) / 2, y: (t.ay + t.by) / 2 }));
  const anchor = (a: number, r: number): [number, number] => { const d = dir(a, r); return [(P[a * 2]! + P[r * 2]!) / 2 + d[0] * WALL_SURFACE, (P[a * 2 + 1]! + P[r * 2 + 1]!) / 2 + d[1] * WALL_SURFACE]; };
  for (const t of tried) {
    const A = anchor(t.a, t.r), B = anchor(t.b, t.r), mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
    if (Math.hypot(A[0] - B[0], A[1] - B[1]) > STRING_MAX || mids.some((m) => Math.hypot(m.x - mx, m.y - my) < gap)) continue;
    if (lamps.some((l) => Math.hypot(l.x - A[0], l.y - A[1]) < ANCHOR_LAMP_GAP || Math.hypot(l.x - B[0], l.y - B[1]) < ANCHOR_LAMP_GAP)) continue;
    mids.push({ x: mx, y: my });
    strings.push({ ax: A[0], ay: A[1], bx: B[0], by: B[1], kind: unit(t.h, 2) < 0.5 ? 'lights' : 'bunting', variant: Math.floor(unit(t.h, 3) * 3), seed: 1 + Math.floor(unit(t.h, 4) * 1000) });
  }
  return strings;
}
