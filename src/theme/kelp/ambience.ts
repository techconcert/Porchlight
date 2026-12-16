// Kelp Hollow weather and seasons (R13 #138): a plankton bloom is the fog dress (a thick green haze closing in), a storm surge is the rain slot (the surface turns darker and rougher overhead; streaks of silt
// and bubbles fall, nothing gets wet); the year is the migrations: kelp growth in spring, bloom in summer, the whale run in autumn and a clear cold winter. Divers need no hats, scarves or umbrellas.
import type { AmbienceKit, SeasonLook } from '../ambience';
import { bayTheme } from '../bay';

const bay = bayTheme.ambience;
const none = (): void => {};
const SAND = [0xbcd8d0, 0xb4d0c8, 0xc4e0d8] as const;
const season = (o: Partial<SeasonLook>): SeasonLook => ({ grass: 0xbcd8d0, grassK: 0, leaves: SAND, leafK: 0, blossom: 0, snow: 0, coats: null, wear: null, wearColours: [0xe8f4f6], ...o });

export const ambience: AmbienceKit = {
  ...bay,
  weather: { ...bay.weather, rain: 0x9ab8b8, overcast: 0x1a4a58, overcastTop: 0x0e2e40, fog: 0x3a9a90, water: 0x1c5a68, dress: { precip: 'flakes', fog: 'haze' }, umbrellas: [0xe8f4f6], umbrella: none },
  snow: 0xcfe0dc,
  petal: 0xe8837a,
  year: ['spring', 'summer', 'autumn', 'winter'],
  seasons: {
    spring: season({ grass: 0xb8d8cc, grassK: 0.1 }),
    summer: season({ grass: 0xb0d4c4, grassK: 0.2 }),
    autumn: season({ grass: 0xb4d0c8, grassK: 0.15 }),
    winter: season({ grass: 0xc4dcd8, grassK: 0.1 }),
  },
  wear: { sunhat: none, scarf: none, woolly: none },
  text: {
    ...bay.text,
    weathers: { auto: 'Auto', clear: 'Clear water', rain: 'Storm surge', fog: 'Plankton bloom' },
    seasons: { auto: 'Auto', spring: 'Kelp growth', summer: 'Bloom season', autumn: 'Whale run', winter: 'Clear season' },
  },
};
