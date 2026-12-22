import { hash } from '../grid/rng';

/** Weather (R7 #85, docs/engine-notes.md): looks and sounds only, no rules change. A pure function of the pick, the map seed, the day and the hour. */
export type WeatherPick = 'auto' | 'clear' | 'rain' | 'fog';
export const WEATHER_PICKS: readonly WeatherPick[] = ['auto', 'clear', 'rain', 'fog'];

export interface Weather { rain: number; fog: number }

const unit = (seed: number, day: number, salt: number) => (hash((seed ^ Math.imul(day + 1, 7919)) >>> 0, salt) >>> 0) / 4294967296;
/** 0 outside from..to, 1 inside, easing over `ramp` hours at both ends. */
const window_ = (h: number, from: number, to: number, ramp: number) => Math.max(0, Math.min(1, (h - from) / ramp, (to - h) / ramp));

/** Share of days with a shower and of mornings with sea fog, in `auto`. The first day is always clear. */
export const RAIN_DAYS = 0.3, FOG_DAYS = 0.35;

export function weatherAt(pick: WeatherPick, seed: number, day: number, hour: number): Weather {
  if (pick !== 'auto') return { rain: pick === 'rain' ? 1 : 0, fog: pick === 'fog' ? 1 : 0 };
  if (day <= 0) return { rain: 0, fog: 0 };
  let rain = 0;
  if (unit(seed, day, 11) < RAIN_DAYS) { const from = 10 + 8 * unit(seed, day, 12); rain = window_(hour, from, from + 2.5 + 2 * unit(seed, day, 13), 0.6); }
  const fog = unit(seed, day, 14) < FOG_DAYS ? window_(hour, 4.5, 9, 1.2) : 0;
  return { rain, fog };
}

/** Counts days from the clock's hour wrapping past midnight. */
export class Days {
  day = 0;
  private last = -1;
  tick(hour: number): number {
    if (this.last >= 0 && hour < this.last - 12) this.day++;
    this.last = hour;
    return this.day;
  }
  clear(): void { this.day = 0; this.last = -1; }
}
