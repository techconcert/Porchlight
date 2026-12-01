import type { Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { hash } from '../grid/rng';
import { FLOOR_HEIGHT } from '../config';
import type { Building } from './buildings';
import type { PlacedGarden } from './props';
import type { Walker } from './walkers';

/**
 * Residents who step outside (issue #24): now and then somebody at home steps onto the home's terrace to water the pots or read, or tends the home garden,
 * then goes back in. Purely visual: it never touches occupancy, graphs or routes, so it can never block building.
 * Daytime only and clear of the commute peaks (leave home 07:00 to 09:00, return 16:30 to 18:00), only for homes that have a terrace or a garden, at most MAX_OUT at once.
 */
export const OUT_WINDOWS: readonly (readonly [number, number])[] = [[9.5, 16], [18.3, 19.3]];
export const MAX_OUT = 4;
/** Game seconds an outing lasts (min, max), to grow out of / shrink into the wall, and between two attempts to send somebody out. */
export const OUT_SECONDS = [18, 40] as const, OUT_FADE = 0.6, OUT_EVERY = 6;
/** The figure renderer lifts people by 0.07 (sidewalk height); spots sit that much lower so feet meet the deck or the grass. */
const FEET = 0.06;
export const outHour = (h: number) => OUT_WINDOWS.some(([a, b]) => h >= a && h <= b);

export type OutKind = 'water' | 'read' | 'tend';
/** Where a resident of building `home` may stand: on a terrace deck (z above ground) or beside a garden bed. (dx, dy): unit facing, grid space. */
export interface OutSpot { home: number; kind: 'terrace' | 'garden'; x: number; y: number; z: number; dx: number; dy: number }
/** A resident outdoors, with the fields the figure renderer reads (a walker standing still). `squash`: 1 upright, below 1 kneeling or sitting. */
export interface Outing {
  key: number; home: number; kind: OutKind;
  state: 'walk'; look: [number, number, number];
  x: number; y: number; z: number; dx: number; dy: number; sc: number; phase: number; squash: number;
  t: number; dur: number;
}

/** Terrace decks (a roof vertex that is flat) and garden plots of every home. Pure function of the town. */
export function buildSpots(grid: Grid, occ: Occupancy, buildings: Building[], gardens: PlacedGarden[], terrace: (v: number) => boolean): OutSpot[] {
  const P = grid.positions, out: OutSpot[] = [];
  const homes = new Set(buildings.filter((b) => b.kind === 'home').map((b) => b.id));
  for (const b of buildings) {
    if (b.kind !== 'home') continue;
    for (const v of b.vertices) {
      if (occ.floors(v) === 0 || !terrace(v)) continue;
      // Face away from the taller wall the deck leans against.
      let fx = 0, fy = 0;
      for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) if (grid.quads[q * 4 + k] === v) for (const n of [grid.quads[q * 4 + (k + 1) % 4]!, grid.quads[q * 4 + (k + 3) % 4]!]) if (occ.floors(n) > occ.floors(v)) { fx += P[v * 2]! - P[n * 2]!; fy += P[v * 2 + 1]! - P[n * 2 + 1]!; }
      const l = Math.hypot(fx, fy);
      out.push({ home: b.id, kind: 'terrace', x: P[v * 2]!, y: P[v * 2 + 1]!, z: occ.floors(v) * FLOOR_HEIGHT - FEET, dx: l > 1e-6 ? fx / l : 0, dy: l > 1e-6 ? fy / l : 1 });
    }
  }
  for (const g of gardens) if (homes.has(g.home)) out.push({ home: g.home, kind: 'garden', x: g.x + g.dx * 0.3, y: g.y + g.dy * 0.3, z: -FEET, dx: -g.dx, dy: -g.dy });
  return out;
}

type Resident = Pick<Walker, 'key' | 'home' | 'state' | 'place' | 'look'>;

export class Outdoors {
  readonly outings: Outing[] = [];
  private spots = new Map<number, OutSpot[]>();
  private timer = 0;
  private seq = 0;

  setSpots(list: OutSpot[]): void {
    this.spots.clear();
    for (const s of list) (this.spots.get(s.home) ?? this.spots.set(s.home, []).get(s.home)!).push(s);
    // A spot that is gone (edited away) sends its resident indoors at once.
    for (let i = this.outings.length - 1; i >= 0; i--) {
      const o = this.outings[i]!;
      if (!this.spots.get(o.home)?.some((s) => Math.hypot(s.x - o.x, s.y - o.y) < 0.35)) this.outings.splice(i, 1);
    }
  }

  clear(): void { this.outings.length = 0; this.timer = 0; }

  /** May this resident go out now? At home and indoors, in a daytime window, from a home with a spot, with nobody from that home out already. */
  eligible(w: Resident, hour: number): boolean {
    return outHour(hour) && w.state === 'rest' && w.place === 'home' && (this.spots.get(w.home)?.length ?? 0) > 0 && !this.outings.some((o) => o.home === w.home || o.key === w.key);
  }

  /** Advance by `dt` game seconds at `hour`. */
  update(hour: number, dt: number, walkers: Map<number, Resident>): void {
    const day = outHour(hour);
    for (let i = this.outings.length - 1; i >= 0; i--) {
      const o = this.outings[i]!, w = walkers.get(o.key);
      if (!w || w.home !== o.home || w.state !== 'rest' || w.place !== 'home') { this.outings.splice(i, 1); continue; }
      if (!day) o.t = Math.max(o.t, o.dur - OUT_FADE); // the window closed: go in
      o.t += dt;
      if (o.t >= o.dur) { this.outings.splice(i, 1); continue; }
      o.sc = Math.min(1, o.t / OUT_FADE, (o.dur - o.t) / OUT_FADE);
    }
    if ((this.timer -= dt) > 0 || !day) return;
    this.timer = OUT_EVERY;
    if (this.outings.length >= MAX_OUT) return;
    const cands = [...walkers.values()].filter((w) => this.eligible(w, hour)).sort((a, b) => a.key - b.key);
    if (!cands.length) return;
    const n = this.seq++, w = cands[hash(n, 77) % cands.length]!, list = this.spots.get(w.home)!, s = list[hash(w.key, n + 3) % list.length]!;
    const r = hash(w.key, n + 9), kind: OutKind = s.kind === 'terrace' ? (r % 2 ? 'water' : 'read') : r % 2 ? 'tend' : 'water';
    this.outings.push({
      key: w.key, home: w.home, kind, state: 'walk', look: w.look, x: s.x, y: s.y, z: s.z, dx: s.dx, dy: s.dy, sc: 0, phase: 0, squash: kind === 'water' ? 1 : kind === 'tend' ? 0.7 : 1,
      t: 0, dur: OUT_SECONDS[0] + ((r >>> 4) % 1000) / 1000 * (OUT_SECONDS[1] - OUT_SECONDS[0]),
    });
  }
}
