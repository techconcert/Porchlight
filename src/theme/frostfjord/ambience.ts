// Weather and seasons of Frostfjord (R10 #159). The year (`year`) is mostly snow: Deep winter twice, then the Thaw, a short Midnight sun when the snow melts, and First snow.
// Snow amounts are data of each season look (the engine's winter shader takes `snow` as any 0..1). Rain falls as flakes and the fog is sea fog.
import type { AmbienceKit, SeasonLook } from '../ambience';
import { bayTheme } from '../bay';

const bay = bayTheme.ambience;
const KNIT = [0xb8403a, 0x2d4272, 0xece0c8, 0xd9a33f, 0x9b3042, 0x3a5f7a, 0xc9573a, 0x5d7a62];
const KNIT_WEAR = [0xece0c8, 0xb8403a, 0xd9a33f, 0x2d4272, 0x5d7a62];
const FIR = [0x2e5240, 0x2a4a3a, 0x365c48] as const;

const season = (o: Partial<SeasonLook>): SeasonLook => ({ grass: 0x9ab494, grassK: 0, leaves: FIR, leafK: 0, blossom: 0, snow: 1, coats: KNIT, wear: 'woolly', wearColours: KNIT_WEAR, ...o });

export const ambience: AmbienceKit = {
  ...bay,
  weather: {
    ...bay.weather,
    rain: 0xeef3fa, overcast: 0xa4b0c0, overcastTop: 0x7684a0, fog: 0xcfdbe6, water: 0x6a84a0,
    dress: { precip: 'flakes', fog: 'banks' },
    umbrellas: [0xb8403a, 0x2d4272, 0xd9a33f, 0x2e5240],
  },
  snow: 0xf2f7ff,
  petal: 0xf4f7fa,
  year: ['winter', 'winter', 'spring', 'summer', 'autumn'],
  seasons: {
    // Thaw: patchy snow, the ground greening through it
    spring: season({ grass: 0x93a67e, grassK: 0.7, snow: 0.55, wear: 'woolly' }),
    // Midnight sun: the snow is gone, a short green summer (a scarf, no hat)
    summer: season({ grass: 0x7f9566, grassK: 0.95, leaves: [0x4f7a46, 0x45703f, 0x5c8650], leafK: 0.5, snow: 0, wear: 'scarf', wearColours: [0xece0c8, 0xd9a33f, 0xb8403a] }),
    // First snow
    autumn: season({ grass: 0x9a9670, grassK: 0.8, snow: 0.35, wear: 'woolly' }),
    // Deep winter
    winter: season({}),
  },
  text: {
    ...bay.text,
    weathers: { auto: 'Auto', clear: 'Clear', rain: 'Snow', fog: 'Sea fog' },
    seasons: { auto: 'Auto', spring: 'Thaw', summer: 'Midnight sun', autumn: 'First snow', winter: 'Deep winter' },
  },
};
