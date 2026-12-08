/** Pure mixing rules of the ambient soundscape (R6 #83): world readings in, layer gains and event rates out. No audio here. */

export interface MixInput {
  /** Camera distance to its target (world units). */
  dist: number;
  /** 0..1: how much water (sea) is around the view centre. */
  coast: number;
  /** 0..1: how much river is around the view centre. */
  river: number;
  /** 0..1: a waterfall is around the view centre. */
  fall: number;
  /** Walkers near the view centre. */
  walkers: number;
  /** Game clock hour, 0..24. */
  hour: number;
  /** Rain strength 0..1 (R7 #85). */
  rain?: number;
}

/** Steady layer gains (0..1, before the master) and one-shot event rates (per second). */
export interface Mix {
  wind: number; sea: number; surf: number; burble: number; fall: number; murmur: number; crickets: number; rain: number;
  birdRate: number; gullRate: number; townRate: number;
}

export const LAYERS = ['wind', 'sea', 'surf', 'burble', 'fall', 'murmur', 'crickets', 'rain'] as const;
export const EVENTS = ['birdRate', 'gullRate', 'townRate'] as const;

/** Camera distances: at or under CLOSE the view is street level (1), at or over FAR it is the whole island (0). */
export const CLOSE = 8, FAR = 45;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** 0 far .. 1 street, from the camera distance. */
export const nearness = (dist: number) => 1 - smooth(CLOSE, FAR, dist);
/** 0 at night, 1 by day: ramps over 5 to 7 in the morning and 19 to 21 in the evening. */
export const daylight = (hour: number) => smooth(5, 7, hour) * (1 - smooth(19, 21, hour));
/** Walkers to presence: saturates, so a busy street is not much louder than a few people. */
export const crowd = (walkers: number) => 1 - Math.exp(-walkers / 5);

/** Fills `out` (no allocation) with the target mix for the given readings. */
export function mix(i: MixInput, out: Mix): Mix {
  const near = nearness(i.dist), far = 1 - near, day = daylight(i.hour), night = 1 - day;
  const coast = clamp01(i.coast), river = clamp01(i.river), fall = clamp01(i.fall), town = crowd(i.walkers) * smooth(0.45, 0.8, near);
  out.wind = 0.1 + 0.4 * far;
  out.sea = 0.5 * far + 0.12 * coast;
  out.surf = 0.55 * coast * (0.3 + 0.7 * near);
  out.burble = 0.4 * river * (0.35 + 0.65 * near) * (1 - 0.5 * fall);
  out.fall = 0.6 * fall * (0.45 + 0.55 * near);
  out.murmur = 0.3 * town;
  out.crickets = 0.22 * night * (0.2 + 0.8 * near);
  out.birdRate = day * (0.05 + 0.45 * near) * (1 - 0.5 * coast);
  out.gullRate = day * far * (0.04 + 0.12 * coast);
  out.townRate = 0.12 * town * (0.3 + 0.7 * day);
  const wet = clamp01(i.rain ?? 0);
  out.rain = 0.32 * wet * (0.55 + 0.45 * near);
  out.crickets *= 1 - wet;
  out.birdRate *= 1 - wet;
  return out;
}

/** One smoothing step of a gain toward its target: exponential, time constant `tau` seconds, stable for any dt. */
export const slew = (cur: number, target: number, dt: number, tau: number) => cur + (target - cur) * (1 - Math.exp(-dt / tau));

/** Does a one-shot event with `rate` per second fire in a tick of `dt` seconds? `r` is a uniform random number in [0, 1). */
export const fires = (rate: number, dt: number, r: number) => r < 1 - Math.exp(-rate * dt);

/** Sound plays only when the player wants it and the tab is visible (R8 #97). */
export const audible = (on: boolean, visibility: string) => on && visibility !== 'hidden';

/** Default slider position of both volume sliders (R8 #101). */
export const DEFAULT_VOLUME = 0.7;
/** Slider position (0..1) to a gain multiplier: a perceptual curve (v squared) up to the default position, exactly 1 (the mix as tuned), then a gentle linear boost to 1.45 at the top so the music (peak -4.5 dBFS) never clips. */
export const sliderGain = (v: number) => { const x = clamp01(v); return x <= DEFAULT_VOLUME ? (x / DEFAULT_VOLUME) ** 2 : 1 + 0.45 * ((x - DEFAULT_VOLUME) / (1 - DEFAULT_VOLUME)); };
/** What a saved slider value reads as: a number in 0..1, else the default. */
export const parseVolume = (s: string | null) => { const n = s === null || s.trim() === '' ? NaN : Number(s); return Number.isFinite(n) ? clamp01(n) : DEFAULT_VOLUME; };
