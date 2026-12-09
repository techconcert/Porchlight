import { hash } from '../grid/rng';
import { WALK_SPEED } from '../config';
import { theme } from '../theme';
import type { Walker } from './walkers';

/** Dusk strolls (#75): the start window is the hours of the theme's `stroll` act (the Bay: 19:21 to 20:30); at most MAX_STROLL at once, one attempt every STROLL_EVERY game seconds, pace relative to the commute, ends of the fade at the door. */
export const MAX_STROLL = 4, STROLL_EVERY = 3, STROLL_PACE = 0.8, STROLL_DOOR = 0.3;
/** The start windows of strolls: none if the theme has no `stroll` act. */
export const strollWindows = (): readonly (readonly [number, number])[] => theme().residents.acts.find((a) => a.id === 'stroll')?.hours ?? [];
export const strollHour = (h: number) => strollWindows().some(([a, b]) => h >= a && h <= b);
export type Companion = 'dog' | 'lantern';
/** An out-and-back walk: flat grid points, cumulative lengths, optional surface heights; the turning point is at `half` along it. */
export interface StrollRoute { pts: number[]; cum: number[]; hs?: number[] }
/** A resident out for a stroll, shaped like what the figure renderer reads (a walker). */
export interface Stroller {
  key: number; home: number; companion: Companion; state: 'walk'; look: [number, number, number];
  x: number; y: number; z: number; dx: number; dy: number; sc: number; phase: number;
  route: StrollRoute; s: number;
}

type Resident = Pick<Walker, 'key' | 'home' | 'state' | 'place' | 'look'>;

/** Position and heading at distance s along a route (grid space), with the height. */
export function along(r: StrollRoute, s: number): { x: number; y: number; z: number; dx: number; dy: number } {
  const { pts, cum } = r;
  let i = 1; while (i < cum.length - 1 && cum[i]! < s) i++;
  const len = cum[i]! - cum[i - 1]!, t = len > 1e-9 ? Math.min(1, Math.max(0, (s - cum[i - 1]!) / len)) : 0;
  const ax = pts[(i - 1) * 2]!, ay = pts[(i - 1) * 2 + 1]!, bx = pts[i * 2]!, by = pts[i * 2 + 1]!, l = Math.hypot(bx - ax, by - ay) || 1;
  const hs = r.hs;
  return { x: ax + (bx - ax) * t, y: ay + (by - ay) * t, z: hs ? hs[i - 1]! + (hs[i]! - hs[i - 1]!) * t : 0, dx: (bx - ax) / l, dy: (by - ay) / l };
}

export class Strolls {
  readonly walkers: Stroller[] = [];
  private timer = 0;
  private seq = 0;
  /** Route for a stroll from the door of `home` (see Pedestrians.strollRoute), or null when there is none. */
  router: ((home: number, seq: number) => StrollRoute | null) | null = null;

  clear(): void { this.walkers.length = 0; this.timer = 0; }

  /** Advance by `dt` game seconds at `hour`. `busy(key, home)`: the resident is outdoors already (a terrace outing). */
  update(hour: number, dt: number, residents: Map<number, Resident>, busy: (key: number, home: number) => boolean): void {
    for (let i = this.walkers.length - 1; i >= 0; i--) {
      const o = this.walkers[i]!, w = residents.get(o.key);
      if (!w || w.home !== o.home || w.state !== 'rest' || w.place !== 'home') { this.walkers.splice(i, 1); continue; }
      o.s += WALK_SPEED * STROLL_PACE * dt;
      const total = o.route.cum[o.route.cum.length - 1]!;
      if (o.s >= total) { this.walkers.splice(i, 1); continue; }
      const p = along(o.route, o.s);
      Object.assign(o, p, { sc: Math.min(1, o.s / STROLL_DOOR, (total - o.s) / STROLL_DOOR), phase: o.s * 14 });
    }
    if ((this.timer -= dt) > 0 || !strollHour(hour) || !this.router) return;
    this.timer = STROLL_EVERY;
    if (this.walkers.length >= MAX_STROLL) return;
    const n = this.seq++;
    const cands = [...residents.values()].filter((w) => w.state === 'rest' && w.place === 'home' && !busy(w.key, w.home) && !this.walkers.some((o) => o.home === w.home)).sort((a, b) => a.key - b.key);
    if (!cands.length) return;
    const w = cands[hash(n, 61) % cands.length]!, route = this.router(w.home, n);
    if (!route) return;
    const o: Stroller = { key: w.key, home: w.home, companion: hash(w.key, n + 5) % 2 ? 'dog' : 'lantern', state: 'walk', look: w.look, x: 0, y: 0, z: 0, dx: 0, dy: 1, sc: 0, phase: 0, route, s: 0 };
    Object.assign(o, along(route, 0));
    this.walkers.push(o);
  }

  /** Whether stroller `o` is on the way back (past the turning point). */
  static returning(o: Stroller): boolean { return o.s > o.route.cum[o.route.cum.length - 1]! / 2; }
}
