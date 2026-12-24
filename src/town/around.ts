import { LAND, locateQuad, type Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { hash } from '../grid/rng';
import { makeGroundAt } from '../grid/terrain';
import { BUILDING_CAPACITY_CAP } from '../config';
import { theme } from '../theme';
import type { SpeciesKit } from '../theme/kits';
import type { Building } from './buildings';
import { canopyRadius, type PlacedGarden, type PlacedTree, type PlacedYard } from './props';
import { YARD } from '../theme/yard';
import type { Walker } from './walkers';

/**
 * Animals out and about (Wildwood, #216): a share of the residents who would be out of sight inside (at home or at the feeding spot) are seen in the open near there, in families, during their species' hours
 * (`SpeciesKit.around`): in glades, on the banks, by trees and at dams. Purely a view of the sim: it reads the walkers and never changes them. Nothing runs in a world without `around`.
 */

/** Where an animal likes to be out. */
export type Haunt = 'glade' | 'water' | 'tree' | 'dam';
/** A place for one family: (dx, dy) the way it faces (towards the water or the trunk; zero: any way). */
export interface Place { x: number; y: number; dx: number; dy: number; kind: Haunt; /** Crowns overhead: an animal there is hidden from the play view. */ cover?: number }
/** Room needed from the middle of a trunk, per unit of the tree's scale: by a person, and by an animal in the wild, clear also of the roots that run out from the foot. */
export const TRUNK = 0.2;
const ROOTS = 0.38;
/** Yard kinds an animal cannot stand in: bush, hedge, fence (a fallen log in the wild), store, bed, rock. */
const SOLID: readonly number[] = [YARD.bush, YARD.hedge, YARD.fence, YARD.store, YARD.bed, YARD.rock];
/** Family members out together: the first two grown, the third young. */
const FAMILY = 3;
/** Game seconds to appear or go, walking pace of an amble, and how far from its own patch one strays. */
const FADE = 0.8, PACE = 0.22, ROAM = 0.14, APART = 0.3;

/** Whether an animal may stand at (x, y): dry level land (no den, water, deck or step in the ground), clear of every trunk. */
export function standable(grid: Grid, occ: Occupancy, trees: readonly PlacedTree[], yard: readonly PlacedYard[] = [], gardens: readonly PlacedGarden[] = []): (x: number, y: number) => boolean {
  const P = grid.positions, cell = treeCells(trees), solid = yard.filter((o) => SOLID.includes(o.kind));
  return (x, y) => {
    const q = locateQuad(grid, x, y);
    if (q < 0) return false;
    let v = 0, d = Infinity;
    for (let i = 0; i < 4; i++) { const u = grid.quads[q * 4 + i]!, e = Math.hypot(P[u * 2]! - x, P[u * 2 + 1]! - y); if (e < d) { d = e; v = u; } }
    if (grid.terrain[v] !== LAND || occ.floors(v) > 0 || occ.hasRiver(v) || occ.hasPier(v)) return false;
    const heights = [0, 1, 2, 3].map((i) => occ.groundY(grid.quads[q * 4 + i]!));
    if (Math.max(...heights) - Math.min(...heights) > 0.1) return false;
    if (gardens.some((o) => Math.hypot(o.x - x, o.y - y) < 0.36)) return false;
    return !solid.some((o) => Math.abs(o.x - x) < 0.5 && Math.abs(o.y - y) < 0.5 && Math.hypot(o.x - x, o.y - y) < (o.kind === YARD.fence || o.kind === YARD.store ? 0.3 : 0.16) * o.s) /* (ferns, and a mushroom group with its fern, spread wider) */ && !near(cell, x, y).some((t) => Math.hypot(t.x - x, t.y - y) < ROOTS * (t.scale ?? 1));
  };
}

const treeCells = (trees: readonly PlacedTree[]) => {
  const cell = new Map<string, PlacedTree[]>();
  for (const t of trees) { const k = `${Math.floor(t.x)},${Math.floor(t.y)}`; (cell.get(k) ?? cell.set(k, []).get(k)!).push(t); }
  return cell;
};
/** The trees within two units round (x, y). */
const near = (cell: Map<string, PlacedTree[]>, x: number, y: number): PlacedTree[] => {
  const out: PlacedTree[] = [];
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) out.push(...(cell.get(`${Math.floor(x) + i},${Math.floor(y) + j}`) ?? []));
  return out;
};

/** The places of the town, from the land, what stands on it and the trees (pure). */
export function hauntPlaces(grid: Grid, occ: Occupancy, nbrs: number[][], trees: readonly PlacedTree[], yard: readonly PlacedYard[] = [], gardens: readonly PlacedGarden[] = []): Place[] {
  const P = grid.positions, out: Place[] = [], cell = treeCells(trees), ok = standable(grid, occ, trees, yard, gardens);
  const cover = (x: number, y: number) => near(cell, x, y).filter((t) => Math.hypot(t.x - x, t.y - y) < 0.85 * canopyRadius(t)).length;
  const add = (p: Place) => { if (ok(p.x, p.y)) out.push({ ...p, cover: cover(p.x, p.y) }); };
  const nearestTree = (x: number, y: number) => {
    let best: PlacedTree | undefined, d = 3;
    for (const t of near(cell, x, y)) { const e = Math.hypot(t.x - x, t.y - y); if (e < d) { d = e; best = t; } }
    return { t: best, d };
  };
  const dry = (v: number) => !grid.boundary[v] && grid.terrain[v] === LAND && occ.floors(v) === 0 && !occ.hasRoad(v) && !occ.hasRiver(v) && !occ.hasPier(v);
  for (let v = 0; v < grid.vertexCount; v++) {
    if (!dry(v)) continue;
    const x = P[v * 2]!, y = P[v * 2 + 1]!, wet = nbrs[v]!.find((n) => occ.hasRiver(n) || grid.terrain[n] !== LAND);
    if (wet !== undefined) {
      const px = x + (P[wet * 2]! - x) * 0.22, py = y + (P[wet * 2 + 1]! - y) * 0.22, l = Math.hypot(P[wet * 2]! - x, P[wet * 2 + 1]! - y) || 1;
      if (nearestTree(px, py).d < 0.5) continue;
      const dam = nbrs[v]!.some((n) => occ.hasPier(n) || nbrs[n]!.some((m) => occ.hasPier(m)));
      add({ x: px, y: py, dx: (P[wet * 2]! - x) / l, dy: (P[wet * 2 + 1]! - y) / l, kind: dam ? 'dam' : 'water' });
      continue;
    }
    if (nbrs[v]!.some((n) => occ.floors(n) > 0)) continue;
    const { t, d } = nearestTree(x, y);
    if (d >= 0.95) add({ x, y, dx: 0, dy: 0, kind: 'glade' });
    else if (d >= 0.55 && t) add({ x, y, dx: (t.x - x) / d, dy: (t.y - y) / d, kind: 'tree' });
  }
  return out;
}

/** An animal in the open, shaped like a walker for the figure renderer. `rig`: the pose while standing (grazing, or company); `young`: drawn small. */
export interface Roamer {
  key: number; home: number; state: 'walk'; look: [number, number, number];
  x: number; y: number; z: number; dx: number; dy: number; sc: number; phase: number; squash: number;
  act: string; rig?: 'graze' | 'chat'; young: boolean;
  /** Its own patch, where it is going, and the seconds it still stands. */
  px: number; py: number; tx: number; ty: number; wait: number; face: [number, number]; going: boolean; n: number;
}

type Resident = Pick<Walker, 'key' | 'home' | 'work' | 'state' | 'place' | 'look'>;
const inHours = ([a, b]: readonly [number, number], h: number) => (a <= b ? h >= a && h < b : h >= a || h < b);

export class Around {
  readonly list: Roamer[] = [];
  private byKey = new Map<number, Roamer>();
  private places: Place[] = [];
  private anchors = new Map<number, [number, number]>();
  /** family -> place index, and the places taken. */
  private held = new Map<number, number>();
  private used = new Set<number>();
  private G: (x: number, y: number) => number = () => 0;
  private ok: (x: number, y: number) => boolean = () => true;

  /** Rounds (grid x, y) no animal stands in: the standing story props, and the whole stage while a scene plays (`StoryShow.keepOut`). */
  keep: readonly { x: number; y: number; r: number }[] = [];
  private kept(x: number, y: number, margin = 0): boolean { return this.keep.some((k) => Math.hypot(k.x - x, k.y - y) < k.r + margin); }

  get(key: number): Roamer | undefined { return this.byKey.get(key); }
  clear(): void { this.list.length = 0; this.byKey.clear(); this.held.clear(); this.used.clear(); }

  /** After an edit: the places of the new town. Everybody out is placed again. */
  setTown(grid: Grid, occ: Occupancy, nbrs: number[][], buildings: readonly Building[], trees: readonly PlacedTree[], yard: readonly PlacedYard[] = [], gardens: readonly PlacedGarden[] = []): void {
    this.clear();
    if (!theme().residents.species?.around) return;
    const P = grid.positions;
    this.places = hauntPlaces(grid, occ, nbrs, trees, yard, gardens);
    this.G = makeGroundAt(grid, occ);
    this.ok = standable(grid, occ, trees, yard, gardens);
    this.anchors = new Map(buildings.map((b) => [b.id, [b.vertices.reduce((s, v) => s + P[v * 2]!, 0) / b.vertices.length, b.vertices.reduce((s, v) => s + P[v * 2 + 1]!, 0) / b.vertices.length]]));
  }

  private claim(fam: number, at: [number, number], likes: readonly Haunt[]): Place | undefined {
    let i = this.held.get(fam);
    if (i === undefined) {
      // the nearest free place of the first liking; a much nearer place of a later liking wins
      let best = Infinity;
      this.places.forEach((p, n) => {
        const rank = likes.indexOf(p.kind);
        if (rank < 0 || this.used.has(n) || this.kept(p.x, p.y, APART)) return;
        // (a place in the open wins over a nearer one under the crowns, so the animals are seen)
        const d = Math.hypot(p.x - at[0], p.y - at[1]) + rank * 2.5 + (p.cover ?? 0) * 3;
        if (d < best) { best = d; i = n; }
      });
      if (i === undefined) return undefined;
      this.held.set(fam, i); this.used.add(i);
    }
    return this.places[i];
  }

  private release(fam: number): void {
    const i = this.held.get(fam);
    if (i !== undefined) { this.used.delete(i); this.held.delete(fam); }
  }

  /** Advance by `dt` game seconds at `hour`. `busy`: residents already seen elsewhere (an outing, a stroll). */
  update(hour: number, dt: number, walkers: ReadonlyMap<number, Resident>, species: SpeciesKit, busy: (key: number) => boolean): void {
    const kit = species.around!, seen = new Set<number>(), alive = new Set<number>(), step = Math.min(dt, 0.5);
    for (const w of walkers.values()) {
      const sp = w.look[1] % species.count, habit = kit.habits[sp]!;
      const member = w.key % BUILDING_CAPACITY_CAP, fam = w.home * 8 + Math.floor(member / FAMILY), h = hash(fam, 211);
      // (each family comes out and goes in up to 40 game minutes later than the species' hours)
      const late = ((h >>> 8) % 100) / 150;
      if (w.state !== 'rest' || w.home < 0 || h % 100 >= kit.share * 100 || !inHours(habit.hours, (hour - late + 24) % 24) || busy(w.key)) continue;
      const at = this.anchors.get(w.place === 'work' ? w.work : w.home);
      if (!at) continue;
      let e = this.byKey.get(w.key);
      const fk = fam * 2 + (w.place === 'work' ? 1 : 0);
      const p = this.claim(fk, at, habit.likes);
      if (!p) continue;
      alive.add(fk);
      // (a story prop or its scene has the spot: they slip indoors, and come back to the same place after)
      if (this.kept(p.x, p.y) || (e && this.kept(e.x, e.y))) continue;
      if (!e || Math.hypot(e.px - p.x, e.py - p.y) > 1) {
        const i = member % FAMILY, a = ((h >>> 4) % 628) / 100;
        // at the water the family lines the bank; elsewhere they stand round about
        const side = i === 0 ? 0 : i === 1 ? 1 : -1;
        const ox = p.kind === 'water' || p.kind === 'dam' ? -p.dy * side * APART : i ? Math.cos(a + i * 2.1) * APART : 0;
        const oy = p.kind === 'water' || p.kind === 'dam' ? p.dx * side * APART : i ? Math.sin(a + i * 2.1) * APART : 0;
        // (no room there: closer in)
        const k = [1, 0.6, 0.3].find((f) => this.ok(p.x + ox * f, p.y + oy * f)) ?? 0;
        const x = p.x + ox * k, y = p.y + oy * k;
        if (this.kept(x, y)) continue;
        const face: [number, number] = p.dx || p.dy ? [p.dx, p.dy] : [Math.cos(a + i * 1.7), Math.sin(a + i * 1.7)];
        e = { key: w.key, home: w.home, state: 'walk', look: w.look, x, y, z: this.G(x, y), dx: face[0], dy: face[1], sc: 0, phase: 0, squash: 1, act: '', young: i === 2, px: x, py: y, tx: x, ty: y, wait: ((w.key * 7) % 50) / 10, face, going: false, n: w.key };
        this.byKey.set(w.key, e);
      }
      const doing = habit.acts[p.kind] ?? habit.acts.glade!;
      e.act = doing; e.rig = kit.graze.includes(doing) ? 'graze' : 'chat';
      seen.add(w.key);
    }
    this.list.length = 0;
    for (const [key, e] of this.byKey) {
      e.sc = Math.max(0, Math.min(1, e.sc + (seen.has(key) ? 1 : -1) * (dt > 0 ? step / FADE : 1)));
      if (!seen.has(key) && (e.sc <= 0 || walkers.get(key)?.state !== 'rest')) { this.byKey.delete(key); continue; } // (one who set off is drawn walking)
      this.amble(e, step);
      this.list.push(e);
    }
    for (const fk of this.held.keys()) if (!alive.has(fk)) this.release(fk);
  }

  /** Stand a while, then a few steps to another spot of the patch. */
  private amble(e: Roamer, dt: number): void {
    if (!e.going) {
      e.phase = 0;
      if ((e.wait -= dt) > 0) return;
      const h = hash(e.key, ++e.n), a = (h % 628) / 100, r = ((h >>> 10) % 100) / 100 * ROAM;
      const tx = e.px + Math.cos(a) * r, ty = e.py + Math.sin(a) * r;
      if (!this.ok(tx, ty) || !this.ok((e.x + tx) / 2, (e.y + ty) / 2) || this.kept(tx, ty)) { e.wait = 1; return; }
      e.tx = tx; e.ty = ty; e.going = true;
      return;
    }
    const dx = e.tx - e.x, dy = e.ty - e.y, d = Math.hypot(dx, dy), s = PACE * dt;
    if (d <= s) {
      e.x = e.tx; e.y = e.ty; e.going = false; e.phase = 0; e.wait = 3 + (hash(e.key, e.n + 1) % 60) / 10;
      e.dx = e.face[0]; e.dy = e.face[1];
    } else { e.x += (dx / d) * s; e.y += (dy / d) * s; e.dx = dx / d; e.dy = dy / d; e.phase += s * 24; }
    e.z = this.G(e.x, e.y);
  }
}
