// Hearthmoor weather and seasons: mist over the fields instead of sea fog, a harvest autumn, muted linen-and-oak looks.
import type { AmbienceKit } from '../ambience';
import { bayTheme } from '../bay';
import { palette } from './palette';

const bay = bayTheme.ambience;
export const ambience: AmbienceKit = {
  ...bay,
  weather: { ...bay.weather, fog: 0xe0dccd, dress: { precip: 'streaks', fog: 'haze' }, umbrellas: [0x8a6240, 0x7a5a3c, 0x5f7a45, 0xa8322d, 0xc9b48a, 0x4f6f94] },
  seasons: {
    ...bay.seasons,
    spring: { ...bay.seasons.spring, grass: 0x8dba52 },
    summer: { ...bay.seasons.summer, grass: palette.ground.grass },
    autumn: { ...bay.seasons.autumn, grass: 0xb09a48, leaves: [0xd9892c, 0xb85a30, 0xe0b23a], coats: [0xb5563c, 0x8a6240, 0xc98a34, 0x6d7a4c, 0xa8322d, 0xc9b48a] },
    winter: { ...bay.seasons.winter, coats: [0xa8322d, 0x5a4a3e, 0x4f6a52, 0xc9b48a, 0x6b5b4a, 0xb5603f] },
  },
  text: {
    ...bay.text,
    weathers: { auto: 'Auto', clear: 'Clear', rain: 'Rain / Snow', fog: 'Morning Mist' },
    seasons: { auto: 'Auto', spring: 'Spring', summer: 'Summer', autumn: 'Harvest', winter: 'Winter' },
  },
};
