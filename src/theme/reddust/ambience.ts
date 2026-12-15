// Red Dust weather and seasons (R12 #133): a dust storm is the fog dress (orange haze, dim light) and the rain slot is a grit squall (streaks of blown dust, nothing gets wet); the year is Martian: dust season, clear season and a
// frost season in which a thin CO2 frost lies on the plain and the roofs (the engine's snow, tinted pale pink-white). Everyone outdoors is in a suit, so there are no hats, scarves or umbrellas.
import type { AmbienceKit, SeasonLook } from '../ambience';
import { bayTheme } from '../bay';

const bay = bayTheme.ambience;
const none = (): void => {};
const REG = [0x9c6b4e, 0x946448, 0xa5745a] as const;
const season = (o: Partial<SeasonLook>): SeasonLook => ({ grass: 0x9c6b4e, grassK: 0, leaves: REG, leafK: 0, blossom: 0, snow: 0, coats: null, wear: null, wearColours: [0xedebe6], ...o });

export const ambience: AmbienceKit = {
  ...bay,
  weather: { ...bay.weather, rain: 0xb8845a, overcast: 0xb08258, overcastTop: 0x8a5c3c, fog: 0xc0703c, water: 0x8a6a52, dress: { precip: 'streaks', fog: 'haze' }, umbrellas: [0xedebe6], umbrella: none },
  snow: 0xece4de,
  petal: 0xc9a27e,
  year: ['summer', 'autumn', 'winter', 'spring'],
  seasons: {
    spring: season({ grass: 0xa07050, grassK: 0.2 }),
    summer: season({ grass: 0xa8704e, grassK: 0.25 }),
    autumn: season({ grass: 0x94603f, grassK: 0.25 }),
    winter: season({ grass: 0xa48a7a, grassK: 0.35, snow: 0.4 }),
  },
  wear: { sunhat: none, scarf: none, woolly: none },
  text: {
    ...bay.text,
    weathers: { auto: 'Auto', clear: 'Clear', rain: 'Grit squall', fog: 'Dust storm' },
    seasons: { auto: 'Auto', spring: 'Southern spring', summer: 'Dust season', autumn: 'Clear season', winter: 'Frost season' },
  },
};
