import type { AmbienceKit } from '../ambience';
import { beam, blob, col, dome } from '../geo';

const white = col(0xffffff), pole = col(0x3c3a48);

export const ambience: AmbienceKit = {
  weather: {
    rain: 0xdbe8f6, overcast: 0xa9b4c0, overcastTop: 0x7d8a9e, fog: 0xdde5e6, water: 0x7b93a4,
    dress: { precip: 'streaks', fog: 'banks' },
    umbrellas: [0xd9694f, 0x5b83c7, 0xf0c24a, 0x6fae92, 0xf08aa8, 0x9a6bc0],
    umbrella(b) {
      beam(b, [0.05, 0.1, 0.03], [0.012, 0.37, 0.005], 0.006, 0.006, 0.002, () => pole);
      dome(b, [0.01, 0.34, 0], [0, 1, 0], [1, 0, 0], 0.15, 0.15, 0.065, (i) => (i === 0 ? white : col(0xe4e4e4)), 3, 8);
      dome(b, [0.01, 0.405, 0], [0, 1, 0], [1, 0, 0], 0.014, 0.014, 0.025, () => pole, 2, 5);
    },
  },
  snow: 0xcbd7ea,
  petal: 0xf7a8c6,
  seasons: {
    spring: { grass: 0x9bd155, grassK: 0.85, leaves: [0x9ed35a, 0x86c94f, 0xb6dc6a], leafK: 0.8, blossom: 0.45, snow: 0, coats: [0xf2a7a0, 0x8fc4de, 0xf6dc8a, 0xa9d79a, 0xc9a8e0, 0xf6ecd9], wear: null, wearColours: [] },
    summer: { grass: 0x7ac04a, grassK: 0, leaves: [0x62b049, 0x62b049, 0x62b049], leafK: 0, blossom: 0, snow: 0, coats: null, wear: 'sunhat', wearColours: [0xead08a, 0xf0dca0, 0xd9b66c] },
    autumn: { grass: 0xb2a845, grassK: 0.85, leaves: [0xe8892c, 0xcf5230, 0xe8bd3a], leafK: 0.95, blossom: 0, snow: 0, coats: [0xb5563c, 0x8a6c3e, 0xc98a34, 0x6d7a4c, 0x7a4f63, 0x4f6272], wear: 'scarf', wearColours: [0xd9694f, 0xf0c24a, 0x7d9a86, 0x9a6bc0] },
    winter: { grass: 0xa9b8a0, grassK: 0.9, leaves: [0x8d9c86, 0x7f9082, 0x9aa592], leafK: 0.85, blossom: 0, snow: 1, coats: [0xc4433a, 0x3f5f9a, 0x2f7a5c, 0x8a4a8c, 0x4a4a66, 0xd98a2f], wear: 'woolly', wearColours: [0xf6ecd9, 0xd9694f, 0x5b83c7, 0xf0c24a, 0x6fae92] },
  },
  wear: {
    sunhat(b) {
      dome(b, [0, 0.3, 0], [0, 1, 0], [1, 0, 0], 0.11, 0.11, 0.014, () => white, 3, 18);
      dome(b, [0, 0.307, 0], [0, 1, 0], [1, 0, 0], 0.08, 0.08, 0.052, (i) => (i === 0 ? white : col(0xdddddd)), 4, 16);
    },
    scarf(b) {
      blob(b, [0, 0.202, 0], [0.052, 0.018, 0.048], () => white, { rows: 4, cols: 14 });
      beam(b, [0.022, 0.198, 0.046], [0.03, 0.135, 0.056], 0.022, 0.01, 0.004, () => white);
    },
    woolly(b) {
      blob(b, [0, 0.202, 0], [0.052, 0.019, 0.048], () => white, { rows: 4, cols: 14 });
      beam(b, [0.022, 0.198, 0.046], [0.03, 0.135, 0.056], 0.022, 0.01, 0.004, () => white);
      dome(b, [0, 0.296, 0], [0, 1, 0], [1, 0, 0], 0.086, 0.086, 0.066, (i) => (i === 0 ? white : col(0xcccccc)), 4, 16);
      blob(b, [0, 0.374, 0], [0.019, 0.019, 0.019], () => white, { rows: 4, cols: 10 });
    },
  },
  text: {
    button: 'Weather and season',
    weather: 'Weather',
    weathers: { auto: 'Auto', clear: 'Clear', rain: 'Rain / Snow', fog: 'Sea Fog' },
    season: 'Season',
    seasons: { auto: 'Auto', spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter' },
  },
};
