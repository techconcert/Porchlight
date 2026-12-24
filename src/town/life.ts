import { hash } from '../grid/rng';
import { theme } from '../theme';
import { allActs } from './sites';

/** What a resident is doing right now, read off the sim (Pedestrians.act). Moods (#68), the follow card (#67) and greetings (#69) all start from this. */
export type Act = string;
/** The acts of the engine's own routine; every other act (watering, reading, a stroll, a chat, ...) comes from the theme's `residents.acts`. */
export type CoreAct = 'work-walk' | 'home-walk' | 'work-drive' | 'home-drive' | 'at-work' | 'at-home' | 'stroll-home';
/** A resident the camera can see: key, where, and what they do. */
export interface Actor { key: number; x: number; y: number; z: number; act: Act }

/** Bubble icons. `chat` and `wave` are the greeting bubbles (#69). */
export type Mood = 'cup' | 'bread' | 'zzz' | 'drop' | 'book' | 'flower' | 'note' | 'heart' | 'chat' | 'wave' | 'alarm' | 'happy' | 'question' | 'angry';

/** Mood for an activity at an hour, or null when the activity has none. Pure: the same routine always reads the same. */
export function moodOf(act: Act, hour: number): Mood | null {
  switch (act) {
    case 'work-walk': return hour < 9.5 ? 'cup' : null; // coffee on the way to work
    case 'home-walk': return hour >= 16.5 && hour < 20 ? 'bread' : null; // something for supper on the way home
    case 'stroll-home': return hour >= 21 ? 'zzz' : 'note'; // heading home late: sleepy
    default: return allActs().find((a) => a.id === act)?.mood(hour) ?? null;
  }
}

/** At most this many bubbles at once; one is tried every BUBBLE_EVERY game seconds and kept for BUBBLE_SECONDS; only residents within BUBBLE_RANGE (grid units) of the camera qualify. */
export const MAX_BUBBLES = 6, BUBBLE_EVERY = 1.5, BUBBLE_CHANCE = 0.6, BUBBLE_SECONDS = [4, 6] as const, BUBBLE_RANGE = 24;

export interface Bubble { /** A story scene's: larger from far away. */ big?: boolean; key: number; icon: Mood; x: number; y: number; z: number; t: number; dur: number; /** Stretches the fade distances (story scenes are watched from further off). */ range?: number }

/** The bubbles currently shown. They follow their resident by key and end with their time or when the resident is gone. */
export class Bubbles {
  readonly list: Bubble[] = [];
  private timer = 0;
  private seq = 0;

  clear(): void { this.list.length = 0; this.timer = 0; }

  /** Show `icon` over resident `key` now (a greeting): replaces any bubble they have; at the cap the oldest bubble makes room. */
  add(a: Actor, icon: Mood, dur: number): void {
    const old = this.list.findIndex((b) => b.key === a.key);
    if (old >= 0) this.list.splice(old, 1);
    if (this.list.length >= MAX_BUBBLES) this.list.shift();
    this.list.push({ key: a.key, icon, x: a.x, y: a.y, z: a.z, t: 0, dur });
  }

  /**
   * Advance by `dt`. `find` looks a resident up by key; `all` lists the ones to pick from; `focus` is the camera's ground point (grid space).
   */
  update(dt: number, hour: number, find: (key: number) => Actor | undefined, all: () => Iterable<Actor>, focus: readonly [number, number]): void {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const b = this.list[i]!, a = find(b.key);
      b.t += dt;
      if (!a || b.t >= b.dur) { this.list.splice(i, 1); continue; }
      b.x = a.x; b.y = a.y; b.z = a.z;
    }
    if ((this.timer -= dt) > 0) return;
    this.timer = BUBBLE_EVERY;
    const n = this.seq++;
    if (this.list.length >= MAX_BUBBLES || hash(n, 41) % 100 >= BUBBLE_CHANCE * 100) return;
    const cands: [Actor, Mood][] = [];
    for (const a of all()) {
      const m = moodOf(a.act, hour);
      if (m && Math.hypot(a.x - focus[0], a.y - focus[1]) <= BUBBLE_RANGE && !this.list.some((b) => b.key === a.key)) cands.push([a, m]);
    }
    if (!cands.length) return;
    cands.sort((p, q) => p[0].key - q[0].key); // (a stable order, so the hash picks the same resident every run)
    const [a, m] = cands[hash(n, 43) % cands.length]!;
    this.add(a, m, BUBBLE_SECONDS[0] + (hash(n, 45) % 1000) / 1000 * (BUBBLE_SECONDS[1] - BUBBLE_SECONDS[0]));
  }
}

/** A resident's name: a first name by their key and the household's surname by their home, from the theme's lists. */
export function residentName(key: number, home: number): string {
  const { names, families } = theme().text.life;
  return `${names[hash(key, 101) % names.length]} ${families[hash(home, 103) % families.length]}`;
}
/** The card sentence for an activity. */
export const doingText = (act: Act): string => allActs().find((a) => a.id === act)?.doing ?? theme().text.life.doing[act as CoreAct];
