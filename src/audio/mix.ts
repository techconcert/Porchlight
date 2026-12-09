/** Pure mixing rules of the ambient soundscape (R6 #83): world readings in, layer gains and event rates out. No audio here. The gain and rate functions are the theme's (R9-TS-09, `Theme.sound`). */
import type { Readings, SoundKit } from '../theme/kits';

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

/** Layer gains (0..1, before the master) and one-shot event rates (per second), by the ids the theme's sound kit declares. */
export interface Mix { layers: Record<string, number>; rates: Record<string, number> }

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

/** The readings the theme's gain and rate functions work from (R9-TS-09). */
export function readings(i: MixInput, out: Readings = {} as Readings): Readings {
  const near = nearness(i.dist), day = daylight(i.hour);
  out.near = near; out.far = 1 - near; out.day = day; out.night = 1 - day;
  out.coast = clamp01(i.coast); out.river = clamp01(i.river); out.fall = clamp01(i.fall);
  out.town = crowd(i.walkers) * smooth(0.45, 0.8, near);
  out.wet = clamp01(i.rain ?? 0);
  return out;
}

const scratch = {} as Readings;
/** Fills `out` with the target mix of the theme's `sound` kit for the given readings (no allocation after the first call). */
export function mix(i: MixInput, kit: SoundKit, out: Mix): Mix {
  const r = readings(i, scratch);
  out.layers ??= {}; out.rates ??= {};
  for (const l of kit.layers) out.layers[l.id] = l.gain(r);
  for (const e of kit.rates) out.rates[e.id] = e.rate(r);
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
