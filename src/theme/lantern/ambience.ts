// Lantern Valley weather and seasons: river mist instead of sea fog, rain on tile, spring blossom, summer rice green, autumn maples, winter snow on the roofs (the engine's winter shader). Oil-paper umbrellas and straw hats.
import type { AmbienceKit } from '../ambience';
import { bayTheme } from '../bay';
import { beam, col, dome } from '../geo';
import { palette } from './palette';

const bay = bayTheme.ambience;
const white = col(0xffffff), rib = col(0x6a4a2e);
export const ambience: AmbienceKit = {
  ...bay,
  weather: {
    ...bay.weather, fog: 0xdfe4df, water: 0x7a9298, dress: { precip: 'streaks', fog: 'haze' }, umbrellas: [0xc84a2e, 0xd6a24a, 0x35557a, 0x7a2420, 0xb9a66e, 0x4f7a58],
    // an oil-paper umbrella: a bamboo handle, a shallow domed paper canopy and a dark rim
    umbrella(b) {
      beam(b, [0.05, 0.1, 0.03], [0.012, 0.37, 0.005], 0.006, 0.006, 0.002, () => rib);
      dome(b, [0.01, 0.34, 0], [0, 1, 0], [1, 0, 0], 0.16, 0.16, 0.05, (i) => (i === 0 ? white : col(0xe8e2d0)), 3, 10);
      dome(b, [0.01, 0.395, 0], [0, 1, 0], [1, 0, 0], 0.014, 0.014, 0.022, () => rib, 2, 5);
    },
  },
  petal: 0xf4c3cf,
  seasons: {
    spring: { ...bay.seasons.spring, grass: 0x9cc660, blossom: 0.6, leaves: [0x9ccb62, 0x88c058, 0xb4d46c], coats: [0xf4c3cf, 0x3b5a82, 0xc9bb98, 0x8fb28a, 0xc84a2e, 0xe8dcc0] },
    summer: { ...bay.seasons.summer, grass: palette.ground.grass, leaves: [0x4f8a4c, 0x5e9a52, 0x447a46], wear: null, wearColours: [] },
    autumn: { ...bay.seasons.autumn, grass: 0xb4a548, leaves: [0xd6502e, 0xe08a2c, 0xc23a2a], coats: [0x8a3a2c, 0x5a4636, 0x3b5a82, 0xc9a050, 0x6a7a68, 0xc84a2e], wear: 'scarf', wearColours: [0xc84a2e, 0x35557a, 0xc9a050] },
    winter: { ...bay.seasons.winter, coats: [0x2f4a6e, 0x5a4636, 0xc84a2e, 0x8a8f96, 0x7a2420, 0x3b5a82], wear: 'scarf', wearColours: [0x2f4a6e, 0x5a4636, 0x7a2420] },
  },
  text: {
    ...bay.text,
    weathers: { auto: 'Auto', clear: 'Clear', rain: 'Rain / Snow', fog: 'River Mist' },
    seasons: { auto: 'Auto', spring: 'Blossom', summer: 'Rice green', autumn: 'Maples', winter: 'Snow' },
  },
};
