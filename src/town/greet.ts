import { hash } from '../grid/rng';

/** Residents closer than this (grid units) when they pass may greet. */
export const GREET_DIST = 0.22;
/** Game seconds between checks, between two greetings of one resident, and the odds: a close pair greets (GREET_CHANCE), then waves (WAVE_SHARE) or stops to chat. */
export const GREET_EVERY = 0.3, GREET_COOL = 45, GREET_CHANCE = 0.35, WAVE_SHARE = 0.6;
/** Bubble seconds for a wave, and the range of a chat's standing time. */
export const WAVE_SECONDS = 2.2, CHAT_SECONDS = [2.5, 4] as const;

/** What the greeting needs of a walker (a `Walker` fits). */
export interface Greeter {
  key: number; state: string; sc: number; x: number; y: number; dx: number; dy: number;
  /** Seconds left standing in a chat; the walker does not move while above 0. */
  pause: number;
  route: { cross?: boolean[] };
  seg: number;
}
export interface GreetEvent { key: number; icon: 'wave' | 'chat'; dur: number }

/** One bubble per greeting (over the lower key): two bubbles a hand apart would overlap. */
/** Two residents who meet on a sidewalk sometimes wave or stop to chat. It only sets `pause` and turns the two to face each other: routes are never touched. */
export class Greetings {
  readonly events: GreetEvent[] = [];
  private timer = 0;
  private seq = 0;
  private now = 0;
  private last = new Map<number, number>();

  clear(): void { this.events.length = 0; this.last.clear(); this.timer = 0; }

  private ready(w: Greeter): boolean {
    return w.state === 'walk' && w.sc >= 1 && w.pause <= 0 && !w.route.cross?.[w.seg] && this.now - (this.last.get(w.key) ?? -Infinity) >= GREET_COOL;
  }

  update(dt: number, walkers: Iterable<Greeter>): void {
    this.now += dt;
    if ((this.timer -= dt) > 0) return;
    this.timer = GREET_EVERY;
    const cells = new Map<string, Greeter[]>(), cell = (v: number) => Math.floor(v / GREET_DIST);
    for (const w of walkers) {
      if (!this.ready(w)) continue;
      const k = `${cell(w.x)},${cell(w.y)}`;
      (cells.get(k) ?? cells.set(k, []).get(k)!).push(w);
    }
    const busy = new Set<number>();
    for (const w of [...cells.values()].flat().sort((a, b) => a.key - b.key)) {
      if (busy.has(w.key)) continue;
      const cx = cell(w.x), cy = cell(w.y);
      let mate: Greeter | undefined;
      for (let i = -1; i <= 1 && !mate; i++) for (let j = -1; j <= 1 && !mate; j++) {
        for (const o of cells.get(`${cx + i},${cy + j}`) ?? []) if (o.key > w.key && !busy.has(o.key) && Math.hypot(o.x - w.x, o.y - w.y) < GREET_DIST) { mate = o; break; }
      }
      if (!mate) continue;
      const n = this.seq++, r = hash(w.key ^ (mate.key * 31), n);
      if (r % 100 >= GREET_CHANCE * 100) continue; // (a passing pair that does not greet may try again after the next check; the roll differs each time)
      busy.add(w.key); busy.add(mate.key);
      this.last.set(w.key, this.now); this.last.set(mate.key, this.now);
      if (((r >>> 8) % 100) < WAVE_SHARE * 100) {
        this.events.push({ key: w.key, icon: 'wave', dur: WAVE_SECONDS });
      } else {
        const dur = CHAT_SECONDS[0] + ((r >>> 16) % 1000) / 1000 * (CHAT_SECONDS[1] - CHAT_SECONDS[0]), l = Math.hypot(mate.x - w.x, mate.y - w.y) || 1;
        w.pause = mate.pause = dur;
        w.dx = (mate.x - w.x) / l; w.dy = (mate.y - w.y) / l; mate.dx = -w.dx; mate.dy = -w.dy;
        this.events.push({ key: w.key, icon: 'chat', dur });
      }
    }
  }
}
