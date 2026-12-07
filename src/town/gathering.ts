import { hash } from '../grid/rng';
import { WALK_SPEED } from '../config';
import { along, type Companion, type StrollRoute } from './strolls';
import type { Actor, Mood } from './life';
import type { GuestSpot } from './plaza';

/** Most guests at once (all gatherings together), seconds between arrivals, the shoppers' share of the free places, the stay at one spot, and the walking pace. */
export const MAX_GUESTS = 40, ARRIVE_EVERY = 0.5, GUEST_SHARE = 0.7, GUEST_STAY = [5, 14] as const, GUEST_PACE = 0.9;
const GROW = 0.3, BUBBLE_ODDS = 0.25;

/** A townsperson at a market or festival, shaped like what the figure renderer reads. Keys are negative (never a resident's). */
export interface Guest {
  key: number; spot: number; mode: 'in' | 'stay' | 'move' | 'out';
  state: 'walk'; look: [number, number, number]; companion?: Companion;
  x: number; y: number; z: number; dx: number; dy: number; sc: number; phase: number;
  route: StrollRoute | null; s: number; wait: number; n: number;
}

/** Route (flat grid points, cumulative lengths, heights) through `pts` = [x, y, z, ...]. */
export function routeOf(pts: number[]): StrollRoute {
  const xy: number[] = [], hs: number[] = [], cum = [0];
  for (let i = 0; i < pts.length; i += 3) { xy.push(pts[i]!, pts[i + 1]!); hs.push(pts[i + 2]!); }
  for (let i = 2; i < xy.length; i += 2) cum.push(cum[cum.length - 1]! + Math.hypot(xy[i]! - xy[i - 2]!, xy[i + 1]! - xy[i - 1]!));
  return { pts: xy, cum, hs };
}
const reversed = (r: StrollRoute): StrollRoute => {
  const p: number[] = [];
  for (let i = r.cum.length - 1; i >= 0; i--) p.push(r.pts[i * 2]!, r.pts[i * 2 + 1]!, r.hs?.[i] ?? 0);
  return routeOf(p);
};

/**
 * A crowd: guests walk in to standing places, stay, move to another place at the same or a neighbouring vertex, and walk out again when it ends.
 * Purely visual, like outings and strolls: nothing in the town depends on it.
 */
export class Gathering {
  readonly guests: Guest[] = [];
  readonly events: { key: number; icon: Mood; dur: number }[] = [];
  /** `base`: keys run down from -1 - base, so two crowds never share one. */
  constructor(private readonly base = 0) {}
  /** Guests carry lanterns (the lantern festival). */
  lanterns = false;
  private spots: GuestSpot[] = [];
  private target = 0;
  private timer = 0;
  private seq = 0;
  private near: (a: number, b: number) => boolean = () => false;
  /** The way in to spot i (ending at it), or null: the guest just appears there. */
  private router: (i: number) => StrollRoute | null = () => null;
  private routes = new Map<number, StrollRoute | null>();

  /** New standing places (the town or the event changed): everybody goes. `near(u, v)`: may a guest stroll from a spot at vertex u to one at v. */
  set(spots: GuestSpot[], router: (i: number) => StrollRoute | null, near: (a: number, b: number) => boolean): void {
    this.clear();
    this.spots = spots; this.router = router; this.near = near;
    const stay = spots.filter((s) => s.stay).length;
    this.target = Math.min(MAX_GUESTS, stay + Math.round((spots.length - stay) * GUEST_SHARE));
  }

  clear(): void { this.guests.length = 0; this.events.length = 0; this.routes.clear(); this.timer = 0; }

  private way(i: number): StrollRoute | null {
    let r = this.routes.get(i);
    if (r === undefined) this.routes.set(i, (r = this.router(i)));
    return r;
  }

  /** The next free spot to fill: stallholders first, then by hash. */
  private free(): number {
    const taken = new Set(this.guests.map((g) => g.spot));
    let best = -1, bh = Infinity;
    this.spots.forEach((s, i) => {
      const h = (s.stay ? 0 : 1e10) + hash(i, 141);
      if (!taken.has(i) && h < bh) { bh = h; best = i; }
    });
    return best;
  }

  private arrive(i: number): Guest {
    const n = this.seq++, h = hash(n, 143), s = this.spots[i]!;
    const g: Guest = { key: -1 - this.base - n, spot: i, mode: 'in', state: 'walk', look: [h % 97, (h >>> 8) % 97, (h >>> 16) % 97], companion: this.lanterns && !s.stay && h % 3 !== 0 ? 'lantern' : undefined, x: s.x, y: s.y, z: s.z, dx: s.dx, dy: s.dy, sc: 0, phase: 0, route: s.stay ? null : this.way(i), s: 0, wait: 0, n };
    if (g.route) Object.assign(g, along(g.route, 0));
    else this.stand(g);
    this.guests.push(g);
    return g;
  }

  private stand(g: Guest): void {
    const s = this.spots[g.spot]!;
    g.mode = 'stay'; g.route = null; g.x = s.x; g.y = s.y; g.z = s.z; g.dx = s.dx; g.dy = s.dy; g.phase = 0;
    g.wait = GUEST_STAY[0] + (hash(g.n, this.seq++) % 1000) / 1000 * (GUEST_STAY[1] - GUEST_STAY[0]);
  }

  /** Everybody already in place (a jump in time, a screenshot). */
  settle(): void {
    while (this.guests.length < this.target) {
      const i = this.free();
      if (i < 0) break;
      const g = this.arrive(i);
      this.stand(g);
      g.sc = 1;
    }
    for (const g of this.guests) { if (g.mode !== 'out') this.stand(g); g.sc = 1; }
  }

  update(dt: number, on: boolean): void {
    if (on && this.guests.length < this.target && (this.timer -= dt) <= 0) {
      this.timer = ARRIVE_EVERY;
      const i = this.free();
      if (i >= 0) this.arrive(i);
    }
    for (let i = this.guests.length - 1; i >= 0; i--) {
      const g = this.guests[i]!;
      if (!on && g.mode !== 'out') {
        const way = g.mode === 'in' ? null : this.way(g.spot);
        if (g.mode === 'in' && g.route) { const s = g.route.cum[g.route.cum.length - 1]! - g.s; g.route = reversed(g.route); g.s = s; } else { g.route = way && reversed(way); g.s = 0; }
        g.mode = 'out';
      }
      if (g.mode === 'stay') {
        g.sc = Math.min(1, g.sc + dt / GROW);
        const s = this.spots[g.spot]!;
        if (s.stay || (g.wait -= dt) > 0) continue;
        const taken = new Set(this.guests.map((o) => o.spot));
        const next = this.spots.map((_, j) => j).filter((j) => !taken.has(j) && !this.spots[j]!.stay && this.near(s.v, this.spots[j]!.v));
        if (!next.length) { g.wait = GUEST_STAY[0]; continue; }
        const j = next[hash(g.n, this.seq++) % next.length]!, t = this.spots[j]!;
        g.route = routeOf([g.x, g.y, g.z, t.x, t.y, t.z]); g.s = 0; g.spot = j; g.mode = 'move';
        continue;
      }
      if (!g.route) { // no way in or out: fade where they stand
        if (g.mode !== 'out') this.stand(g);
        else if ((g.sc -= dt / GROW) <= 0) this.guests.splice(i, 1);
        continue;
      }
      g.s += WALK_SPEED * GUEST_PACE * dt;
      const total = g.route.cum[g.route.cum.length - 1]!;
      if (g.s >= total) {
        if (g.mode === 'out') { this.guests.splice(i, 1); continue; }
        this.stand(g);
        g.sc = 1;
        if (hash(g.n, this.seq++) % 100 < BUBBLE_ODDS * 100) this.events.push({ key: g.key, icon: (['bread', 'flower', 'heart', 'cup', 'chat', 'note'] as const)[hash(g.n, this.seq) % 6]!, dur: 4 });
        continue;
      }
      Object.assign(g, along(g.route, g.s), { phase: g.s * 14, sc: Math.min(1, g.mode === 'in' ? g.s / GROW : 1, g.mode === 'out' ? (total - g.s) / GROW : 1) });
    }
  }

  actor(key: number): Actor | undefined {
    const g = this.guests.find((o) => o.key === key);
    return g && { key, x: g.x, y: g.y, z: g.z, act: 'chat' };
  }
}
