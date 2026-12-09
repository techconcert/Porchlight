// Hearthmoor sound (R9-HM-01, #149): the Bay's wind, sea, surf, river, murmur, crickets and rain; geese and roosters instead of gulls; a church bell, the blacksmith's hammer, hooves and a creaking
// cart as town events. No music track (registry). The engine has no traffic reading, so hooves and creaks ride on the `town` rate (people near the street) like the Bay's door and bell.
import type { SoundKit } from '../kits';
import { bayTheme } from '../bay';

const bay = bayTheme.sound;
export const sound: SoundKit = {
  layers: bay.layers,
  rates: [
    ...bay.rates.filter((r) => r.id !== 'gull'),
    { id: 'goose', rate: (r) => r.day * (0.02 + 0.1 * r.near) * (1 - r.wet) },
    { id: 'rooster', rate: (r) => r.day * r.near * 0.03 * (1 - r.wet) },
    { id: 'hammer', rate: (r) => 0.06 * r.town * r.day },
  ],
  events: [
    ...bay.events.filter((e) => e.id === 'bird' || e.id === 'door'),
    { id: 'goose', rate: 'goose', synth: { tones: { type: 'sawtooth', attack: 0.03, lowpass: 1100, pitch: [380, 470], notes: [{ at: 0, ratio: 1, glide: 1.25, dur: 0.22, vol: 0.05 }, { at: 0.3, ratio: 0.95, glide: 1.2, dur: 0.24, vol: 0.045 }, { at: 0.62, ratio: 1.05, glide: 1.3, dur: 0.2, vol: 0.04 }] } } },
    { id: 'rooster', rate: 'rooster', synth: { tones: { type: 'sawtooth', attack: 0.04, lowpass: 2400, pitch: [520, 600], notes: [{ at: 0, ratio: 1, glide: 1.5, dur: 0.28, vol: 0.04 }, { at: 0.32, ratio: 1.3, glide: 1.0, dur: 0.14, vol: 0.035 }, { at: 0.5, ratio: 1.45, glide: 1.1, dur: 0.5, vol: 0.04 }] } } },
    // church bell: a low strike with inharmonic overtones and a long tail
    { id: 'church', rate: 'town', synth: { tones: { type: 'sine', notes: [{ at: 0, hz: 330, dur: 2.2, vol: 0.04 }, { at: 0, hz: 523, dur: 1.5, vol: 0.02 }, { at: 0, hz: 885, dur: 0.9, vol: 0.01 }, { at: 1.1, hz: 330, dur: 2.0, vol: 0.03 }, { at: 1.1, hz: 523, dur: 1.3, vol: 0.014 }] } } },
    // the blacksmith's hammer: a ringing ping and a dull thud, three blows
    { id: 'hammer', rate: 'hammer', synth: { tones: { type: 'triangle', notes: [0, 0.42, 0.78].flatMap((at, i) => [{ at, hz: 1760 - i * 90, dur: 0.22, vol: 0.03 }, { at, hz: 2640 - i * 120, dur: 0.1, vol: 0.012 }]) } } },
    // hooves on packed earth: four soft clops
    { id: 'hooves', rate: 'town', synth: { tones: { type: 'sine', pitch: [150, 190], notes: [0, 0.2, 0.4, 0.6].map((at, i) => ({ at, ratio: i % 2 ? 0.85 : 1, glide: 0.6, dur: 0.07, vol: 0.05 })) } } },
    { id: 'creak', rate: 'town', synth: { burst: { lowpass: 900, peak: 0.05, attack: 0.15, end: 0.5, length: 0.6 } } },
  ],
};
