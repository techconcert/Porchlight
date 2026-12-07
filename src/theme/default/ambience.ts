import type { AmbienceKit } from '../ambience';
import { beam, col, dome } from '../geo';

const white = col(0xffffff), pole = col(0x3c3a48);

export const ambience: AmbienceKit = {
  weather: {
    rain: 0xdbe8f6, overcast: 0xa9b4c0, overcastTop: 0x7d8a9e, fog: 0xdde5e6, water: 0x7b93a4,
    umbrellas: [0xd9694f, 0x5b83c7, 0xf0c24a, 0x6fae92, 0xf08aa8, 0x9a6bc0],
    umbrella(b) {
      beam(b, [0.05, 0.1, 0.03], [0.012, 0.37, 0.005], 0.006, 0.006, 0.002, () => pole);
      dome(b, [0.01, 0.34, 0], [0, 1, 0], [1, 0, 0], 0.15, 0.15, 0.065, (i) => (i === 0 ? white : col(0xe4e4e4)), 3, 8);
      dome(b, [0.01, 0.405, 0], [0, 1, 0], [1, 0, 0], 0.014, 0.014, 0.025, () => pole, 2, 5);
    },
  },
  text: {
    button: 'Weather',
    weather: 'Weather',
    weathers: { auto: 'Auto', clear: 'Clear', rain: 'Rain', fog: 'Sea fog' },
  },
};
