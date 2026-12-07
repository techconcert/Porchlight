import type { Builder } from './geo';

/** Weather and seasons (R7 #85 #84): the colours, the small wearable things and the words. */
export interface AmbienceKit {
  weather: {
    /** Rain streaks, the overcast the sky turns towards (horizon, zenith), morning sea fog and the water under it. */
    rain: number; overcast: number; overcastTop: number; fog: number; water: number;
    /** Canopy colours of the residents' umbrellas. */
    umbrellas: readonly number[];
    /** An umbrella held in the right hand of a person (person frame: feet at the origin, facing +z, 0.33 tall); the canopy white (it takes an umbrella colour). */
    umbrella(b: Builder): void;
  };
  text: {
    /** Tooltip of the top-right pill. */
    button: string;
    weather: string;
    weathers: Record<'auto' | 'clear' | 'rain' | 'fog', string>;
  };
}
