// Cloudrest weather and seasons: fog is cloud banks rolling through town; rain is a cold mountain shower.
import type { AmbienceKit } from '../ambience';
import { bayTheme } from '../bay';
import { palette } from './palette';

const bay = bayTheme.ambience;
export const ambience: AmbienceKit = {
  ...bay,
  weather: { ...bay.weather, rain: 0x8a98a8, overcast: 0xc4ccd6, overcastTop: 0x9aa6b6, fog: 0xe8eef4, water: 0xc8d4e2, dress: { precip: 'streaks', fog: 'haze' }, umbrellas: [0x4e5a63, 0xc9a66b, 0x8a4a3c, 0x4a6a58] },
  seasons: {
    ...bay.seasons,
    summer: { ...bay.seasons.summer, grass: palette.ground.grass },
    autumn: { ...bay.seasons.autumn, coats: [0x7a6a52, 0x4e5a63, 0x8a4a3c, 0xc9a66b, 0x5a6a52, 0x3a4a6a] },
  },
  text: { ...bay.text, weathers: { auto: 'Auto', clear: 'Clear', rain: 'Shower', fog: 'Cloud bank' } },
};
