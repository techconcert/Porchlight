// Palm Oasis weather and seasons: a sandstorm is the fog dress (ochre haze), rain is rare and falls as soft streaks; the seasons are named for the date year (pollination in spring, harvest in autumn, a mild winter).
import type { AmbienceKit } from '../ambience';
import { bayTheme } from '../bay';
import { palette } from './palette';

const bay = bayTheme.ambience;
export const ambience: AmbienceKit = {
  ...bay,
  weather: { ...bay.weather, rain: 0xa8a090, overcast: 0xd8b98a, overcastTop: 0xb8a078, fog: 0xd9b27a, water: 0x8a9a88, dress: { precip: 'streaks', fog: 'haze' }, umbrellas: [0xe6dcc4, 0x2f4a5a, 0xb7573a, 0xc89a6a] },
  seasons: {
    ...bay.seasons,
    spring: { ...bay.seasons.spring, grass: 0xd8c488, grassK: 0.2, blossom: 0.05, snow: 0 },
    summer: { ...bay.seasons.summer, grass: palette.ground.grass, snow: 0 },
    autumn: { ...bay.seasons.autumn, grass: 0xd9b878, leaves: [0xb89a48, 0xa8824a, 0x8a8a4a], coats: [0xf2ebdd, 0x2f4a6a, 0xb7573a, 0xc89a6a, 0xd8c08c, 0x5f6f4a], snow: 0 },
    winter: { ...bay.seasons.winter, grass: 0xd2b880, snow: 0, coats: [0xe6dcc4, 0x3a5a78, 0x8a5a3c, 0x6a5a48, 0xb7573a, 0x4a4a68], wear: null },
  },
  text: {
    ...bay.text,
    weathers: { auto: 'Auto', clear: 'Clear', rain: 'Rare Rain', fog: 'Sandstorm' },
    seasons: { auto: 'Auto', spring: 'Pollination', summer: 'Long Heat', autumn: 'Date Harvest', winter: 'Mild Winter' },
  },
};
