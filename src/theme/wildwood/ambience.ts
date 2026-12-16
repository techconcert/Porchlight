// Wildwood weather and seasons (R13 #169): strong seasons: fresh green spring, deep summer, red and gold autumn, snow in winter. No hats, scarves or umbrellas (animals).
import type { AmbienceKit, SeasonLook } from '../ambience';
import { bayTheme } from '../bay';
import { palette } from './palette';

const bay = bayTheme.ambience;
const none = (): void => {};
const season = (o: Partial<SeasonLook>): SeasonLook => ({ grass: palette.ground.grass, grassK: 0, leaves: [0x4e8a3c, 0x558f40, 0x468034], leafK: 0, blossom: 0, snow: 0, coats: null, wear: null, wearColours: [0xffffff], ...o });
export const ambience: AmbienceKit = {
  ...bay,
  weather: { ...bay.weather, rain: 0x8aa0a8, overcast: 0xa8b4a8, overcastTop: 0x8a9a94, fog: 0xdce6dc, water: 0x6a8a88, dress: { precip: 'streaks', fog: 'haze' }, umbrellas: [0xffffff], umbrella: none },
  seasons: {
    spring: season({ grass: 0x8ccf50, grassK: 0.85, leaves: [0x9ed35a, 0x86c94f, 0xb6dc6a], leafK: 0.8 }),
    summer: season({}),
    autumn: season({ grass: 0xa89a48, grassK: 0.85, leaves: [0xc8321e, 0xe0701c, 0xd8a028], leafK: 1 }),
    winter: season({ grass: 0xc4d0c0, grassK: 0.95, leaves: [0x8d9c86, 0x7f9082, 0x9aa592], leafK: 0.9, snow: 1 }),
  },
  wear: { sunhat: none, scarf: none, woolly: none },
  text: { ...bay.text, weathers: { auto: 'Auto', clear: 'Clear', rain: 'Rain', fog: 'Morning mist' } },
};
