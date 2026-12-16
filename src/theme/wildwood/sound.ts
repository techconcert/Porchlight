// Wildwood sound (R13 #169): wind in leaves, a running stream, woodpeckers and songbirds by day, owls and crickets at night, a beaver's tail slap, a stag's roar. No bells, doors or voices, no music track (registry).
// The engine has no season reading, so the stag roars on far views at dawn and dusk all year (a rare call).
import type { SoundKit } from '../kits';

export const sound: SoundKit = {
  layers: [
    // wind in leaves: two swishing bands that drift
    { id: 'leaves', gain: (r) => 0.14 + 0.35 * r.far + 0.1 * r.near,
      voices: [
        { noise: { offset: 0.5 }, stages: [{ filter: 'bandpass', hz: 1400, q: 0.5, sweep: [[0.07, 400]] }, { filter: 'lowpass', hz: 3200 }, { wobble: [0.65, 0.11, 0.35] }] },
        { noise: { offset: 2.4, rate: 0.85 }, stages: [{ filter: 'bandpass', hz: 700, q: 0.6 }, { filter: 'lowpass', hz: 1500 }, { wobble: [0.7, 0.08, 0.3] }] },
      ] },
    { id: 'sea', gain: (r) => 0.3 * r.far + 0.1 * r.coast, voices: [{ noise: { offset: 1.2, rate: 0.9 }, stages: [{ filter: 'lowpass', hz: 380 }, { wobble: [0.6, 0.11, 0.4] }] }] },
    // a running stream
    { id: 'stream', gain: (r) => 0.5 * r.river * (0.4 + 0.6 * r.near),
      voices: [{ noise: { offset: 1.7 }, stages: [{ filter: 'bandpass', hz: 900, q: 3, sweep: [[2.3, 250], [3.7, 320]] }, { filter: 'lowpass', hz: 2400 }, { wobble: [0.7, 5.1, 0.3] }] }] },
    { id: 'fall', gain: (r) => 0.6 * r.fall * (0.45 + 0.55 * r.near), voices: [{ noise: { offset: 2.6, rate: 1.1 }, stages: [{ filter: 'highpass', hz: 250 }, { filter: 'lowpass', hz: 2200 }] }] },
    // night: crickets
    { id: 'crickets', gain: (r) => 0.26 * r.night * (0.25 + 0.75 * r.near) * (1 - r.wet),
      voices: [
        { osc: 3300, stages: [{ wobble: [0.5, 14, 0.5] }, { wobble: [0.5, 0.8, 0.5] }, { gain: 0.6 }] },
        { osc: 2900, stages: [{ wobble: [0.5, 12, 0.5] }, { wobble: [0.5, 0.6, 0.5] }, { gain: 0.6 }] },
      ] },
    { id: 'rain', gain: (r) => 0.32 * r.wet * (0.55 + 0.45 * r.near),
      voices: [{ noise: { offset: 3.3, rate: 1.3 }, stages: [{ filter: 'highpass', hz: 1200 }, { filter: 'lowpass', hz: 4200 }, { wobble: [0.7, 7.3, 0.2] }] }, { noise: { offset: 1.9, rate: 0.7 }, stages: [{ filter: 'bandpass', hz: 700, q: 0.5 }, { gain: 0.5 }] }] },
  ],
  rates: [
    { id: 'song', rate: (r) => r.day * (0.1 + 0.5 * r.near) * (1 - r.wet) },
    { id: 'pecker', rate: (r) => r.day * (0.02 + 0.1 * r.near) * (1 - r.wet) },
    { id: 'owl', rate: (r) => r.night * (0.03 + 0.1 * r.near) * (1 - r.wet) },
    { id: 'slap', rate: (r) => 0.02 * (r.river + r.coast) * (0.3 + 0.7 * r.near) },
    { id: 'stag', rate: (r) => 0.012 * r.far * (1 - r.wet) },
  ],
  events: [
    { id: 'song', rate: 'song', synth: { chirps: { count: [3, 6], pitch: [2400, 3800], spread: [0.8, 1.2], glide: [0.7, 1.4], gap: [0.09, 0.16], dur: 0.09, vol: 0.05, attack: 0.012 } } },
    // a woodpecker drums: a quick run of dry taps
    { id: 'pecker', rate: 'pecker', synth: { tones: { type: 'square', attack: 0.002, lowpass: 1800, pitch: [900, 1100], notes: Array.from({ length: 9 }, (_, i) => ({ at: i * 0.055, ratio: 1, dur: 0.02, vol: 0.03 })) } } },
    // an owl: a low two-part hoot
    { id: 'owl', rate: 'owl', synth: { tones: { type: 'sine', attack: 0.06, lowpass: 700, pitch: [360, 420], notes: [{ at: 0, ratio: 1, glide: 0.92, dur: 0.45, vol: 0.05 }, { at: 0.7, ratio: 0.9, glide: 0.8, dur: 0.8, vol: 0.05 }] } } },
    // a beaver's tail slap on the water: a short flat crack
    { id: 'slap', rate: 'slap', synth: { burst: { lowpass: 1400, peak: 0.22, attack: 0.003, end: 0.3, length: 0.35 } } },
    // a stag's roar: a low rough groan that falls
    { id: 'stag', rate: 'stag', synth: { tones: { type: 'sawtooth', attack: 0.15, lowpass: 600, pitch: [110, 140], notes: [{ at: 0, ratio: 1, glide: 0.7, dur: 1.4, vol: 0.05 }, { at: 1.6, ratio: 1.1, glide: 0.6, dur: 1.2, vol: 0.04 }] } } },
  ],
};
