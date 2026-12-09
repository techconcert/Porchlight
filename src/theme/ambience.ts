import type { Builder } from './geo';
import type { Season, SeasonPick } from '../town/season';

/** What residents put on: a straw hat, nothing, a scarf, or a woolly hat and scarf. */
export type Wear = 'sunhat' | 'scarf' | 'woolly';

/** One season's look: how far the meadow and the leaves turn to its colours, the share of trees in blossom, the snow, and what people wear (`coats` null: the everyday ones). */
export interface SeasonLook {
  grass: number; grassK: number;
  leaves: readonly [number, number, number]; leafK: number;
  blossom: number;
  snow: number;
  coats: readonly number[] | null;
  wear: Wear | null;
  /** Colours of the thing worn, one per resident. */
  wearColours: readonly number[];
}

/** Weather and seasons (R7 #85 #84): the colours, the small wearable things and the words. */
export interface AmbienceKit {
  weather: {
    /** Rain streaks, the overcast the sky turns towards (horizon, zenith), morning sea fog and the water under it. */
    rain: number; overcast: number; overcastTop: number; fog: number; water: number;
    /**
     * How the engine's rain and fog are drawn (R9-TS-12). Timing, wetness, visibility and the overcast stay engine behaviour. `precip`: `streaks` falls as rain lines (and as snow flakes in a snowy season),
     * `flakes` always falls as drifting flakes in the `snow` colour and wets nothing (snow, dust). `fog`: `banks` lies as soft banks on the sea round the island, `haze` is the closing-in fog alone.
     */
    dress: { precip: 'streaks' | 'flakes'; fog: 'banks' | 'haze' };
    /** Canopy colours of the residents' umbrellas. */
    umbrellas: readonly number[];
    /** An umbrella held in the right hand of a person (person frame: feet at the origin, facing +z, 0.33 tall); the canopy white (it takes an umbrella colour). */
    umbrella(b: Builder): void;
  };
  snow: number;
  petal: number;
  /** The seasons of the `auto` year in order, one per `SEASON_DAYS` game days, repeating (absent: summer, autumn, winter, spring). A snowy world lists its winters more often. */
  year?: readonly Season[];
  seasons: Record<Season, SeasonLook>;
  /** Each worn thing in the person frame (see `weather.umbrella`), white where it takes the resident's colour. */
  wear: Record<Wear, (b: Builder) => void>;
  text: {
    /** Tooltip of the top-right pill. */
    button: string;
    weather: string;
    weathers: Record<'auto' | 'clear' | 'rain' | 'fog', string>;
    season: string;
    seasons: Record<SeasonPick, string>;
  };
}
