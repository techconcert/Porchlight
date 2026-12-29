import { LAND, type Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { hash } from '../grid/rng';
import { makeGroundAt } from '../grid/terrain';
import { SEA_Y } from '../config';
import { theme } from '../theme';
import type { ActDef } from '../theme/kits';
import type { SiteAct, SiteKind, WorkSiteKit } from '../theme/sites';
import type { Season } from './season';
import { addNode, link } from './graph';
import type { Building } from './buildings';
import type { WalkGraph } from './walks';

/**
 * Work sites (R9-TS-18): a pure function of the town, the map seed and the theme's `sites` kit. Open land beside the sidewalks gets fields, wells, racks and slips; a site is a derived feature like the trees, never saved
 * (island codes reproduce it from the town), and it disappears as soon as the land it stands on is built, paved, flooded or planted. A job at a site is a slot (`slotId`); slots live in the same id space as workplaces (above every building id).
 */

/** Job ids at or above this are site slots: SITE_ID + anchor vertex * SLOTS + spot index. Building ids stay below (a vertex id times the floor count). */
export const SITE_ID = 1 << 24;
const SLOTS = 8;
export const slotId = (anchor: number, slot: number): number => SITE_ID + anchor * SLOTS + slot;
/** Is job id `id` a slot at a site? */
export const isSiteJob = (id: number): boolean => id >= SITE_ID;
/** The anchor vertex (the site's id) of a slot id. */
export const siteOfJob = (id: number): number => Math.floor((id - SITE_ID) / SLOTS);
/** Which of its site's spots a slot id is (0 is the lead's). */
export const spotOfJob = (id: number): number => (id - SITE_ID) % SLOTS;

/** A worker's standing place, in grid space; (dx, dy) is the unit facing. */
export interface PlacedSpot { slot: number; id: number; x: number; y: number; z: number; dx: number; dy: number }
export interface Site {
  /** The anchor vertex: stable while the site stands. */
  id: number;
  /** Index into `theme().sites.kinds`. */
  kind: number;
  variant: number;
  /** Centre on the ground, grid space. */
  x: number; y: number; z: number;
  /** Heading: the local +x axis points along (cos a, sin a) in grid space, local +z (the front) along (sin a, -cos a); the render yaw is `a` about +y (grid (x, y) -> world (x, -y)). */
  a: number;
  /** Vertices claimed (no tree, garden or planting there). */
  cells: number[];
  /** The sidewalk node the trodden path leaves, and its position. */
  approach: number; ax: number; ay: number;
  spots: PlacedSpot[];
  /** The vertex the player clicked to lay this site out (a Field tool site); undefined for sites placed by the town. */
  mark?: number;
  /** Walk graph node per spot (set by `attachSites`). */
  nodes: number[];
  /** Kinds with a `row` boat: water (seabed 0.2 under the sea) runs straight out behind the site from this distance (world units) to `wend`; wend is 0 when there is none. */
  water?: number; wend?: number;
}

/** Index of the kind the player may lay out (`WorkSiteKit.buildable`), or -1. */
export const fieldKindIndex = (kit: WorkSiteKit | undefined = siteKit()): number => (kit?.buildable ? kit.kinds.findIndex((k) => k.id === kit.buildable) : -1);
/** The marks (clicked vertices) of the player's fields that cover vertex `v`. */
export const fieldMarksAt = (sites: readonly Site[], v: number): number[] => sites.filter((s) => s.mark !== undefined && s.cells.includes(v)).map((s) => s.mark!);

/** Sites in the theme, or none. */
export const siteKit = (): WorkSiteKit | undefined => theme().sites;

const cache = new WeakMap<object, readonly ActDef[]>();
/** Every act a resident may be seen doing: the outdoor acts and the acts of the work sites (same ids resolve the prop, the mood and the card sentence). */
export function allActs(): readonly ActDef[] {
  const t = theme(), hit = cache.get(t);
  if (hit) return hit;
  const list = [...t.residents.acts, ...(t.sites?.kinds.flatMap((k) => k.acts) ?? [])];
  cache.set(t, list);
  return list;
}

const REACH = 2.6, MIN_GAP = 2.0;

/** Place the sites of the current town. `avoid`: vertices that must stay clear (planted trees). Deterministic: candidates are taken in hash order of (cells, seed). */
export function placeSites(grid: Grid, occ: Occupancy, nbrs: number[][], walks: WalkGraph, buildings: Building[], seed: number, avoid?: ReadonlySet<number>, fields?: ReadonlySet<number>): Site[] {
  const kit = siteKit();
  if (!kit) return [];
  const homes = buildings.filter((b) => b.kind === 'home').length;
  if (homes < kit.minHomes && !fields?.size) return [];
  const P = grid.positions, G = makeGroundAt(grid, occ), taken = new Set<number>(), out: Site[] = [];
  const wet = (n: number) => grid.terrain[n] !== LAND || occ.hasRiver(n);
  const homeAt = kit.kinds.some((k) => k.rule.farFromHomes) ? buildings.filter((b) => b.kind === 'home').map((b) => { let x = 0, y = 0; for (const v of b.vertices) { x += P[v * 2]! / b.vertices.length; y += P[v * 2 + 1]! / b.vertices.length; } return [x, y] as const; }) : [];
  const roadNear = new Uint8Array(grid.vertexCount);
  for (let v = 0; v < grid.vertexCount; v++) if (occ.hasRoad(v)) for (const n of nbrs[v]!) roadNear[n] = 1;
  const sideNodes = Array.from({ length: walks.sidewalk }, (_, i) => i).filter((i) => walks.adj[i]!.length > 0);
  const open = (v: number, k: SiteKind): boolean => {
    if (k.rule.near === 'pier') return occ.hasPier(v) && occ.floors(v) === 0 && !taken.has(v) && !avoid?.has(v) && !grid.boundary[v] && nbrs[v]!.filter((n) => occ.hasPier(n)).length <= 1 && nbrs[v]!.some((n) => grid.terrain[n] !== LAND && !occ.hasPier(n)); // (the end of a pier, open sea beyond)
    if (grid.boundary[v] || grid.terrain[v] !== LAND || occ.ground(v) !== 0 || occ.floors(v) !== 0 || taken.has(v) || avoid?.has(v)) return false;
    if (nbrs[v]!.filter((n) => occ.floors(n) > 0).length >= 3) return false; // (a courtyard)
    const coast = nbrs[v]!.some(wet);
    return k.rule.near === 'water' ? coast : !coast;
  };
  /** Is the straight path to (x1, y1) open? Sampled every 0.05 units: each sample must be nearer to an open vertex of `near` than to a built, river or water one; the first 15 percent is the sidewalk's own edge. */
  const openWay = (x0: number, y0: number, x1: number, y1: number, near: ReadonlySet<number>): boolean => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.05) || 1;
    for (let i = Math.ceil(n * 0.15); i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n;
      let open = Infinity, shut = Infinity;
      for (const m of near) {
        const d = Math.hypot(P[m * 2]! - x, P[m * 2 + 1]! - y);
        if (occ.floors(m) > 0 || occ.hasRiver(m) || (grid.terrain[m] !== LAND && !occ.hasPier(m))) shut = Math.min(shut, d);
        else open = Math.min(open, d);
      }
      if (shut < open + 0.02) return false; // (a little to spare: no path along the very edge of a shut cell)
    }
    return true;
  };
  /** Try one candidate footprint; `forced` (a field the player laid out) skips the per-kind gap. */
  const tryPlace = (k: SiteKind, ki: number, c: { cells: number[]; mark?: number }, forced: boolean): boolean => {
      const reach = k.rule.reach ?? REACH;
      if (c.cells.some((v) => taken.has(v))) return false;
      let cx = 0, cy = 0;
      for (const v of c.cells) { cx += P[v * 2]! / c.cells.length; cy += P[v * 2 + 1]! / c.cells.length; }
      if (k.rule.farFromHomes && homeAt.some(([hx, hy]) => Math.hypot(hx - cx, hy - cy) < k.rule.farFromHomes!)) return false;
      if (out.some((s) => Math.hypot(s.x - cx, s.y - cy) < (s.kind === ki && !forced ? Math.max(k.rule.gap, MIN_GAP) : MIN_GAP))) return false;
      if ((k.rule.ground ?? 'flat') === 'flat' && c.cells.some((v) => nbrs[v]!.some((n2) => grid.terrain[n2] === LAND && Math.abs(occ.groundY(n2) - occ.groundY(v)) > 1e-6) || Math.abs(occ.groundY(v) - occ.groundY(c.cells[0]!)) > 1e-6)) return false;
      let an = -1, ad = reach;
      for (const i of sideNodes) { const d = Math.hypot(walks.x[i]! - cx, walks.y[i]! - cy); if (d < ad) { ad = d; an = i; } }
      if (an < 0) return false;
      // The trodden path must run over open land: every sample point is nearest to a vertex that is not a building or a river.
      const local = new Set<number>(c.cells);
      for (const v of [...c.cells]) for (const m of nbrs[v]!) { local.add(m); for (const m2 of nbrs[m]!) local.add(m2); }
      let blocked = false;
      for (let t = 0.15; t < 0.95 && !blocked; t += 0.2) {
        const sx = cx + (walks.x[an]! - cx) * t, sy = cy + (walks.y[an]! - cy) * t;
        let best = -1, bd = Infinity;
        for (const m of local) { const d = (P[m * 2]! - sx) ** 2 + (P[m * 2 + 1]! - sy) ** 2; if (d < bd) { bd = d; best = m; } }
        blocked = best < 0 || occ.floors(best) > 0 || occ.hasRiver(best);
      }
      if (blocked) return false;
      // Orientation: the front faces the sidewalk node; a 2-cell site runs its long side along the pair.
      let fx = walks.x[an]! - cx, fy = walks.y[an]! - cy;
      if (c.cells.length === 2) {
        const ex = P[c.cells[1]! * 2]! - P[c.cells[0]! * 2]!, ey = P[c.cells[1]! * 2 + 1]! - P[c.cells[0]! * 2 + 1]!, el = Math.hypot(ex, ey) || 1;
        let px = -ey / el, py = ex / el;
        if (px * fx + py * fy < 0) { px = -px; py = -py; }
        fx = px; fy = py;
      }
      if (k.rule.seaward && k.rule.near === 'water') { // the back faces the nearest water
        let mx = 0, my = 0, m = 0;
        for (const v of c.cells) for (const n of nbrs[v]!) if (!c.cells.includes(n) && wet(n)) { mx += P[n * 2]!; my += P[n * 2 + 1]!; m++; }
        if (m) {
          const ax = cx - mx / m, ay = cy - my / m;
          if (c.cells.length === 2) { if (fx * ax + fy * ay < 0) { fx = -fx; fy = -fy; } } else { fx = ax; fy = ay; }
        }
      }
      const fl = Math.hypot(fx, fy) || 1;
      fx /= fl; fy /= fl;
      const a = Math.atan2(fx, -fy), X: [number, number] = [Math.cos(a), Math.sin(a)], Z: [number, number] = [Math.sin(a), -Math.cos(a)];
      const spots: PlacedSpot[] = k.spots.slice(0, SLOTS).map((s, slot) => {
        const x = cx + X[0] * s.x + Z[0] * s.z, y = cy + X[1] * s.x + Z[1] * s.z, dx = X[0] * s.fx + Z[0] * s.fz, dy = X[1] * s.fx + Z[1] * s.fz, l = Math.hypot(dx, dy) || 1;
        return { slot, id: slotId(c.cells[0]!, slot), x, y, z: G(x, y) - 0.06, dx: dx / l, dy: dy / l }; // (the figure renderer lifts people 0.07; feet meet the ground)
      });
      // A resident walks straight from the sidewalk node out to each spot (`attachSites`), and a spot may lie well outside the footprint: every one of those paths runs over open ground too, never through a building or a river, nor out on the water.
      for (const m of [...local]) for (const m2 of nbrs[m]!) local.add(m2);
      if (spots.some((p) => !openWay(walks.x[an]!, walks.y[an]!, p.x, p.y, local))) return false;
      const variants = k.variants ?? 1;
      let water: number | undefined, wend: number | undefined;
      if (k.row) {
        water = 0; wend = 0;
        for (let d = 0.6; d <= 7; d += 0.3) { const deep = SEA_Y - grid.seabed.height(cx - Z[0] * d, cy - Z[1] * d) >= 0.2; if (deep) { if (!wend) water = d; wend = d; } else if (wend) break; }
      }
      out.push({ water, wend,  id: c.cells[0]!, kind: ki, variant: hash(c.cells[0]!, seed + 77) % variants, x: cx, y: cy, z: G(cx, cy), a, cells: c.cells, approach: an, ax: walks.x[an]!, ay: walks.y[an]!, spots, nodes: [], mark: c.mark });
      for (const v of c.cells) taken.add(v);
      return true;
  };
  // The player's fields first (each mark takes the first free neighbour in hash order); a mark that cannot stand is simply not placed.
  const fk = fieldKindIndex(kit);
  if (fields?.size && fk >= 0) {
    const k = kit.kinds[fk]!;
    for (const m of [...fields].sort((a, b) => a - b)) {
      if (!open(m, k)) continue;
      const opts = nbrs[m]!.filter((u) => open(u, k)).map((u) => ({ u, h: hash(Math.min(m, u) * 65536 + Math.max(m, u), seed + 1000 + fk * 131) })).sort((a, b) => a.h - b.h || a.u - b.u);
      for (const { u } of opts) if (tryPlace(k, fk, { cells: [Math.min(m, u), Math.max(m, u)], mark: m }, true)) break;
    }
  }
  if (homes < kit.minHomes) return out;
  kit.kinds.forEach((k, ki) => {
    const quota = Math.min(k.rule.max, Math.floor(homes / k.rule.per));
    if (quota <= 0) return;
    const cands: { cells: number[]; h: number }[] = [];
    for (let v = 0; v < grid.vertexCount; v++) {
      if (!open(v, k)) continue;
      if (k.cells === 1) { if (k.rule.near === 'pier' || roadNear[v] || nbrs[v]!.some((n) => roadNear[n])) cands.push({ cells: [v], h: hash(v, seed + 1000 + ki * 131) }); }
      else for (const u of nbrs[v]!) if (u > v && open(u, k) && (roadNear[v] || roadNear[u])) cands.push({ cells: [v, u], h: hash(v * 65536 + u, seed + 1000 + ki * 131) });
    }
    cands.sort((a, b) => a.h - b.h || a.cells[0]! - b.cells[0]!);
    let n = 0;
    for (const c of cands) {
      if (n >= quota) break;
      if (tryPlace(k, ki, c, false)) n++;
    }
  });
  return out;
}

/** Link every spot of every site into the walk graph (a node per spot, a short trodden edge to the sidewalk node) and register its slot as a door, so A* reaches it like a building's door. Appended after the door nodes. */
export function attachSites(walks: WalkGraph, sites: readonly Site[]): void {
  for (const s of sites) {
    s.nodes = s.spots.map((p) => {
      const nd = addNode(walks, p.x, p.y);
      link(walks, nd, s.approach); link(walks, s.approach, nd);
      walks.doors.set(p.id, nd);
      return nd;
    });
  }
}

/** The site and spot of a slot id, or undefined (the site is gone). */
export function slotOf(sites: readonly Site[], id: number): { site: Site; spot: PlacedSpot } | undefined {
  const a = siteOfJob(id), site = sites.find((s) => s.id === a);
  const spot = site?.spots[id - slotId(a, 0)];
  return site && spot ? { site, spot } : undefined;
}

/** The follow card words of a job slot ('' when its site is gone). */
export function jobWords(sites: readonly Site[], id: number): string {
  const s = slotOf(sites, id);
  return s ? siteKit()!.kinds[s.site.kind]!.job : '';
}

/** The act a crew does at a kind at an hour and in a season: the first whose windows and seasons fit (a work window of the day is the theme's `hours`; none listed: all day). Undefined: nothing to do in the open now. */
export function pickAct(k: SiteKind, hour: number, season: Season, slot = 0): SiteAct | undefined {
  return k.acts.find((a) => (!a.spots || a.spots.includes(slot)) && (!a.seasons || a.seasons.includes(season)) && (a.hours.length === 0 || a.hours.some(([h0, h1]) => hour >= h0 && hour <= h1)));
}

/** A resident at work in the open: shaped like an outing so the figure renderer draws it (a walker standing at, or pacing along, the spot) with the act's hand prop. */
export interface SiteWorker {
  key: number; home: number; kind: string;
  state: 'walk'; look: [number, number, number];
  x: number; y: number; z: number; dx: number; dy: number; sc: number; phase: number; squash: number;
  t: number;
}
interface WalkerLike { key: number; home: number; work: number; state: string; place: string; look: [number, number, number] }

const PACE_HZ = 0.35;
/**
 * The residents who work at a site, standing at their spot (or pacing along it) while their schedule says "at work" and the kind has an act for the hour and the season. Purely a view of the sim: it reads the walkers and
 * never changes them. Frame cost is one pass over the residents, and nothing at all in a theme without sites.
 */
export class SiteCrew {
  readonly workers: SiteWorker[] = [];
  private byKey = new Map<number, SiteWorker>();
  private slots = new Map<number, { spot: PlacedSpot; kind: number }>();
  private picks: (SiteAct | undefined)[] = [];

  get active(): boolean { return this.slots.size > 0; }

  setSites(sites: readonly Site[]): void {
    this.slots.clear();
    for (const s of sites) for (const p of s.spots) this.slots.set(p.id, { spot: p, kind: s.kind });
    for (const [k, w] of this.byKey) if (!this.slots.has(slotOfKey.get(w) ?? -1)) this.byKey.delete(k);
  }

  clear(): void { this.workers.length = 0; this.byKey.clear(); }
  get(key: number): SiteWorker | undefined { return this.byKey.get(key); }

  update(hour: number, dt: number, season: Season, walkers: ReadonlyMap<number, WalkerLike>): void {
    this.workers.length = 0;
    if (!this.slots.size) return;
    const kinds = siteKit()!.kinds;
    for (let i = 0; i < kinds.length; i++) for (let s = 0; s < SLOTS; s++) this.picks[i * SLOTS + s] = pickAct(kinds[i]!, hour, season, s);
    const step = Math.min(dt, 0.1);
    for (const w of walkers.values()) {
      if (w.state !== 'rest' || w.place !== 'work' || !isSiteJob(w.work)) { if (this.byKey.size && this.byKey.has(w.key)) this.byKey.delete(w.key); continue; }
      const slot = this.slots.get(w.work), act = slot && this.picks[slot.kind * SLOTS + slot.spot.slot];
      if (!slot || !act) { this.byKey.delete(w.key); continue; }
      let e = this.byKey.get(w.key);
      if (!e) {
        e = { key: w.key, home: w.home, kind: act.id, state: 'walk', look: w.look, x: slot.spot.x, y: slot.spot.y, z: slot.spot.z, dx: slot.spot.dx, dy: slot.spot.dy, sc: 1, phase: 0, squash: act.squash, t: (w.key % 97) * 0.37 };
        this.byKey.set(w.key, e); slotOfKey.set(e, w.work);
      }
      e.kind = act.id; e.squash = act.squash; e.look = w.look;
      const sp = slot.spot, pace = act.pace ?? 0;
      if (pace > 0) {
        e.t += step;
        const u = Math.sin(e.t * Math.PI * 2 * PACE_HZ * 0.5), v = Math.cos(e.t * Math.PI * 2 * PACE_HZ * 0.5), dir = v >= 0 ? 1 : -1;
        e.x = sp.x + sp.dx * u * pace; e.y = sp.y + sp.dy * u * pace;
        e.dx = sp.dx * dir; e.dy = sp.dy * dir;
        e.phase += Math.abs(v) * pace * PACE_HZ * Math.PI * step * 14;
      } else { e.x = sp.x; e.y = sp.y; e.dx = sp.dx; e.dy = sp.dy; e.phase = 0; }
      e.z = sp.z;
      this.workers.push(e);
    }
  }

  /** The site kind of a slot id, or undefined. */
  kindOf(id: number): string | undefined { const s = this.slots.get(id); return s && siteKit()!.kinds[s.kind]!.id; }

  /** Where a resident working at slot `id` stands (their spot), or undefined. */
  spotOf(id: number): PlacedSpot | undefined { return this.slots.get(id)?.spot; }
}
const slotOfKey = new WeakMap<SiteWorker, number>();

/** Where the rowing boat of a site is at a game hour (grid space, heading vector, 0..1 how far out), or undefined when it is ashore. Out in the first eighth of the window, fishing (drifting slowly along the shore), back in the last eighth. */
export function rowPose(site: Site, row: NonNullable<SiteKind['row']>, hour: number): { x: number; y: number; hx: number; hy: number; out: number } | undefined {
  const w0 = site.water ?? 0, w1 = site.wend ?? 0;
  if (w1 - w0 < 1.2) return undefined;
  const sh = (site.id % 5) * 0.25, h0 = row.hours[0] + sh, h1 = row.hours[1] + sh;
  if (hour < h0 || hour > h1) return undefined;
  const u = (hour - h0) / (h1 - h0), X: [number, number] = [Math.cos(site.a), Math.sin(site.a)], Z: [number, number] = [Math.sin(site.a), -Math.cos(site.a)];
  const D = Math.min(w1 - 0.3, w0 + 3), sm = (t: number) => t * t * (3 - 2 * t);
  const out = u < 0.125 ? sm(u / 0.125) : u > 0.875 ? sm((1 - u) / 0.125) : 1;
  const drift = Math.sin(u * 9) * 0.45 * (u > 0.125 && u < 0.875 ? 1 : 0), lx = -0.95 + drift * out, lz = -(w0 + 0.1 + (D - w0 - 0.1) * out);
  const x = site.x + X[0] * lx + Z[0] * lz, y = site.y + X[1] * lx + Z[1] * lz;
  const fishing = u > 0.125 && u < 0.875, back = u > 0.875;
  // heading: seaward (-Z) going out, shoreward coming back, along the shore (+X) while fishing (bow to the left of the drift)
  const sx = fishing ? X[0] : back ? Z[0] : -Z[0], sy = fishing ? X[1] : back ? Z[1] : -Z[1];
  return { x, y, hx: sx, hy: sy, out };
}
