// Palm Oasis sound (#158 phase 1): a dry wind with a hiss of blown sand (no sea, no surf, no gulls), water trickling in the channels, doves by day, camel grumbles and bells, a far market crowd, crickets
// at night. No music track (registry). The engine has no traffic reading, so grumbles and bells ride on the `town` rate (people near the street) like the Bay's door and bell.
import type { SoundKit } from '../kits';
import { bayTheme } from '../bay';

const bay = bayTheme.sound;
export const sound: SoundKit = {
  layers: [
    // dry wind (a slow band) with a high hiss of sand that swells in the gusts
    { id: 'wind', gain: (r) => 0.1 + 0.42 * r.far,
      voices: [
        { noise: { offset: 0.4 }, stages: [{ filter: 'bandpass', hz: 420, q: 0.5 }, { filter: 'lowpass', hz: 1000 }, { wobble: [0.7, 0.07, 0.3] }] },
        { noise: { offset: 2.1, rate: 0.8 }, stages: [{ filter: 'highpass', hz: 2400 }, { filter: 'lowpass', hz: 5200 }, { wobble: [0.5, 0.11, 0.5] }, { gain: 0.35 }] },
      ] },
    // water trickling in a channel: the River tool's channels (a narrow wandering band, softer than a river)
    { id: 'burble', gain: (r) => 0.36 * r.river * (0.35 + 0.65 * r.near), voices: [{ noise: { offset: 1.7 }, stages: [{ filter: 'bandpass', hz: 900, q: 5, sweep: [[2.3, 200], [3.7, 260]] }, { filter: 'lowpass', hz: 2200 }, { wobble: [0.7, 6.1, 0.3] }, { gain: 0.8 }] }] },
    // a far market crowd: two soft vowel bands, busier at midday
    { id: 'murmur', gain: (r) => 0.3 * r.town * (0.6 + 0.4 * r.day),
      voices: [
        { noise: { offset: 0.2 }, stages: [{ filter: 'bandpass', hz: 500, q: 1.2 }, { wobble: [0.6, 3.4, 0.4] }, { filter: 'lowpass', hz: 1700 }] },
        { noise: { offset: 2.8, rate: 1.2 }, stages: [{ filter: 'bandpass', hz: 1000, q: 1.5 }, { wobble: [0.6, 4.7, 0.4] }, { filter: 'lowpass', hz: 1700 }] },
      ] },
    // night: crickets, a little slower than the Bay's
    ...bay.layers.filter((l) => l.id === 'crickets'),
    // rare rain: a soft patter on mud
    ...bay.layers.filter((l) => l.id === 'rain'),
  ],
  rates: [
    { id: 'dove', rate: (r) => r.day * (0.03 + 0.2 * r.near) * (1 - r.wet) },
    { id: 'town', rate: (r) => 0.12 * r.town * (0.3 + 0.7 * r.day) },
    { id: 'camel', rate: (r) => 0.05 * r.town * r.day },
  ],
  events: [
    // a dove: a soft, low, rolling coo-coo-coo
    { id: 'dove', rate: 'dove', synth: { tones: { type: 'sine', attack: 0.04, lowpass: 900, pitch: [400, 470], notes: [{ at: 0, ratio: 1, glide: 0.92, dur: 0.22, vol: 0.05 }, { at: 0.3, ratio: 1.12, glide: 0.95, dur: 0.16, vol: 0.04 }, { at: 0.5, ratio: 1.12, glide: 0.9, dur: 0.16, vol: 0.04 }, { at: 0.7, ratio: 1.0, glide: 0.8, dur: 0.3, vol: 0.035 }] } } },
    // a camel's grumble: a low groan with a rough, wobbling edge
    { id: 'grumble', rate: 'camel', synth: { tones: { type: 'sawtooth', attack: 0.08, lowpass: 520, pitch: [95, 130], notes: [{ at: 0, ratio: 1, glide: 0.7, dur: 0.7, vol: 0.06 }, { at: 0.2, ratio: 1.5, glide: 1.0, dur: 0.45, vol: 0.02 }] } } },
    // a camel bell: two dull, close clanks of a hollow wooden bell
    { id: 'camelbell', rate: 'town', synth: { tones: { type: 'triangle', notes: [{ at: 0, hz: 620, dur: 0.35, vol: 0.03 }, { at: 0, hz: 931, dur: 0.2, vol: 0.012 }, { at: 0.34, hz: 588, dur: 0.4, vol: 0.026 }, { at: 0.34, hz: 880, dur: 0.2, vol: 0.01 }] } } },
    // a heavy door of palm wood
    ...bay.events.filter((e) => e.id === 'door'),
  ],
};
