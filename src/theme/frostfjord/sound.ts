// Frostfjord sound (R10 #159): the Bay's recipe with an airier, stronger wind over snow, a soft night whistle in place of crickets, ravens in place of gulls and songbirds, sled bells and now and then
// a crack of ice. The sea and river layers stay (open water lies beyond the ice). No music.
import type { SoundKit } from '../kits';
import { bayTheme } from '../bay';

const bay = bayTheme.sound;
const gone = new Set(['wind', 'crickets', 'rain', 'bird', 'gull', 'bell']);

export const sound: SoundKit = {
  layers: [
    ...bay.layers.filter((l) => !gone.has(l.id)),
    // wind over snow: broader and higher than the Bay's, with a slow drift
    {
      id: 'wind', gain: (r) => 0.16 + 0.5 * r.far + 0.08 * r.near,
      voices: [
        { noise: { offset: 0.4 }, stages: [{ filter: 'bandpass', hz: 700, q: 0.5, sweep: [[0.04, 260]] }, { filter: 'lowpass', hz: 2400 }, { wobble: [0.7, 0.07, 0.32] }] },
        { noise: { offset: 2.1, rate: 0.85 }, stages: [{ filter: 'bandpass', hz: 1500, q: 0.7, sweep: [[0.06, 500]] }, { filter: 'lowpass', hz: 3200 }, { wobble: [0.6, 0.11, 0.4] }] },
      ],
    },
    // a thin whistle round the eaves at night
    { id: 'whistle', gain: (r) => 0.09 * r.night * (0.25 + 0.75 * r.near) * (1 - 0.6 * r.wet), voices: [{ noise: { offset: 1.1 }, stages: [{ filter: 'bandpass', hz: 1900, q: 11, sweep: [[0.05, 380], [0.09, 220]] }, { wobble: [0.5, 0.13, 0.5] }, { gain: 0.8 }] }] },
    // snowfall: a hush, not a patter
    { id: 'snowfall', gain: (r) => 0.1 * r.wet, voices: [{ noise: { offset: 3.3, rate: 0.7 }, stages: [{ filter: 'highpass', hz: 2500 }, { filter: 'lowpass', hz: 5200 }, { gain: 0.5 }] }] },
  ],
  rates: [
    ...bay.rates.filter((r) => !gone.has(r.id)),
    { id: 'raven', rate: (r) => r.day * (0.04 + 0.12 * r.far + 0.06 * r.near) * (1 - r.wet) },
    { id: 'sled', rate: (r) => 0.16 * r.town * (0.4 + 0.6 * r.day) },
    { id: 'ice', rate: (r) => (0.012 + 0.05 * r.coast * (0.4 + 0.6 * r.near)) * (1 - 0.5 * r.wet) },
  ],
  events: [
    ...bay.events.filter((e) => !gone.has(e.id)),
    // a raven: two or three hoarse, falling caws
    { id: 'raven', rate: 'raven', synth: { tones: { type: 'sawtooth', attack: 0.02, lowpass: 950, pitch: [300, 390], notes: [{ at: 0, ratio: 1, glide: 0.72, dur: 0.24, vol: 0.05 }, { at: 0.34, ratio: 0.96, glide: 0.66, dur: 0.26, vol: 0.045 }, { at: 0.7, ratio: 0.9, glide: 0.62, dur: 0.3, vol: 0.038 }] } } },
    // sled bells: a quick run of small bright tones
    {
      id: 'sled', rate: 'sled', synth: {
        tones: {
          type: 'sine', attack: 0.004, pitch: [0.9, 1.1], notes: [
            { at: 0, hz: 2349, dur: 0.5, vol: 0.022 }, { at: 0.1, hz: 3136, dur: 0.45, vol: 0.018 }, { at: 0.19, hz: 2637, dur: 0.5, vol: 0.02 },
            { at: 0.31, hz: 3520, dur: 0.4, vol: 0.016 }, { at: 0.42, hz: 2349, dur: 0.55, vol: 0.018 }, { at: 0.5, hz: 3136, dur: 0.5, vol: 0.014 },
          ],
        },
      },
    },
    // cracking ice: a fast falling snap and a low groan
    { id: 'ice', rate: 'ice', synth: { tones: { type: 'sawtooth', attack: 0.003, lowpass: 3200, notes: [{ at: 0, hz: 1600, glide: 170, dur: 0.16, vol: 0.05 }, { at: 0.07, hz: 900, glide: 110, dur: 0.2, vol: 0.04 }, { at: 0.15, hz: 130, glide: 52, dur: 0.7, vol: 0.06 }] } } },
  ],
};
