// The Bay's sound recipe (R9-TS-09): the Release 8 soundscape, moved out of audio/mix.ts (gains and rates) and audio/engine.ts (voices and events). Same numbers, same order of operations.
import type { SoundKit } from '../kits';

export const sound: SoundKit = {
  layers: [
    // far: wind (a drifting band, twice) and the open sea (a low swell under a lighter wash)
    {
      id: 'wind', gain: (r) => 0.1 + 0.4 * r.far,
      voices: [
        { noise: { offset: 0.4 }, stages: [{ filter: 'bandpass', hz: 350, q: 0.6 }, { filter: 'lowpass', hz: 900 }, { wobble: [0.75, 0.09, 0.25] }] },
        { noise: { offset: 2.1, rate: 0.8 }, stages: [{ filter: 'bandpass', hz: 350, q: 0.6, sweep: [[0.05, 140]] }, { filter: 'lowpass', hz: 900 }, { wobble: [0.7, 0.13, 0.3] }] },
      ],
    },
    {
      id: 'sea', gain: (r) => 0.5 * r.far + 0.12 * r.coast,
      voices: [
        { noise: { offset: 1.2, rate: 0.9 }, stages: [{ filter: 'lowpass', hz: 420 }, { wobble: [0.6, 0.11, 0.4] }] },
        { noise: { offset: 3.0 }, stages: [{ filter: 'bandpass', hz: 900, q: 0.5 }, { filter: 'lowpass', hz: 1500 }, { wobble: [0.5, 0.09, 0.45] }] },
      ],
    },
    // near the coast: surf breaking and washing back
    { id: 'surf', gain: (r) => 0.55 * r.coast * (0.3 + 0.7 * r.near), voices: [{ noise: { offset: 0.9 }, stages: [{ filter: 'bandpass', hz: 1400, q: 0.5 }, { filter: 'lowpass', hz: 2600 }, { wobble: [0.55, 0.13, 0.45] }] }] },
    // rivers: a narrow band whose pitch wanders; and a waterfall: broad steady rush
    { id: 'burble', gain: (r) => 0.4 * r.river * (0.35 + 0.65 * r.near) * (1 - 0.5 * r.fall), voices: [{ noise: { offset: 1.7 }, stages: [{ filter: 'bandpass', hz: 600, q: 4, sweep: [[2.3, 150], [3.7, 220]] }, { filter: 'lowpass', hz: 1800 }, { wobble: [0.7, 5.1, 0.3] }] }] },
    { id: 'fall', gain: (r) => 0.6 * r.fall * (0.45 + 0.55 * r.near), voices: [{ noise: { offset: 2.6, rate: 1.1 }, stages: [{ filter: 'highpass', hz: 250 }, { filter: 'lowpass', hz: 2200 }] }] },
    // town: two soft vowel bands, each with its own syllable rhythm, through one soft lowpass
    {
      id: 'murmur', gain: (r) => 0.3 * r.town,
      voices: [
        { noise: { offset: 0.2 }, stages: [{ filter: 'bandpass', hz: 450, q: 1.2 }, { wobble: [0.6, 3.1, 0.4] }, { filter: 'lowpass', hz: 1800 }] },
        { noise: { offset: 2.8, rate: 1.2 }, stages: [{ filter: 'bandpass', hz: 1100, q: 1.5 }, { wobble: [0.6, 4.3, 0.4] }, { filter: 'lowpass', hz: 1800 }] },
      ],
    },
    // night: two crickets, a pure tone chirping (fast pulse) in phrases (slow pulse); rain hushes them
    {
      id: 'crickets', gain: (r) => 0.22 * r.night * (0.2 + 0.8 * r.near) * (1 - r.wet),
      voices: [
        { osc: 3100, stages: [{ wobble: [0.5, 13, 0.5] }, { wobble: [0.5, 0.9, 0.5] }, { gain: 0.6 }] },
        { osc: 2800, stages: [{ wobble: [0.5, 11, 0.5] }, { wobble: [0.5, 0.7, 0.5] }, { gain: 0.6 }] },
      ],
    },
    // rain (R7 #85): a soft high patter over a quieter wash
    {
      id: 'rain', gain: (r) => 0.32 * r.wet * (0.55 + 0.45 * r.near),
      voices: [
        { noise: { offset: 3.3, rate: 1.3 }, stages: [{ filter: 'highpass', hz: 1200 }, { filter: 'lowpass', hz: 4200 }, { wobble: [0.7, 7.3, 0.2] }] },
        { noise: { offset: 1.9, rate: 0.7 }, stages: [{ filter: 'bandpass', hz: 700, q: 0.5 }, { gain: 0.5 }] },
      ],
    },
  ],
  rates: [
    { id: 'bird', rate: (r) => r.day * (0.05 + 0.45 * r.near) * (1 - 0.5 * r.coast) * (1 - r.wet) },
    { id: 'gull', rate: (r) => r.day * r.far * (0.04 + 0.12 * r.coast) },
    { id: 'town', rate: (r) => 0.12 * r.town * (0.3 + 0.7 * r.day) },
  ],
  events: [
    { id: 'bird', rate: 'bird', synth: { chirps: { count: [2, 4], pitch: [2200, 3400], spread: [0.85, 1.15], glide: [0.75, 1.3], gap: [0.11, 0.18], dur: 0.1, vol: 0.05, attack: 0.012 } } },
    { id: 'gull', rate: 'gull', synth: { tones: { type: 'sawtooth', attack: 0.05, lowpass: 1500, pitch: [850, 1000], notes: [{ at: 0, ratio: 1, glide: 0.68, dur: 0.4, vol: 0.05 }, { at: 0.5, ratio: 0.9, glide: 0.55, dur: 0.45, vol: 0.04 }] } } },
    { id: 'door', rate: 'town', synth: { burst: { lowpass: 280, peak: 0.18, attack: 0.006, end: 0.14, length: 0.2 } } },
    { id: 'bell', rate: 'town', synth: { tones: { type: 'sine', notes: [{ at: 0, hz: 784, dur: 1.3, vol: 0.035 }, { at: 0, hz: 1176, dur: 0.9, vol: 0.018 }, { at: 0, hz: 1568, dur: 0.5, vol: 0.008 }] } } },
  ],
};
