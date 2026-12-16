// Kelp Hollow sound (R13 #138): a muffled hull hum (the one steady tone, louder near the street), a deep far water rumble, regulator bubbles, far whale song and the clunk of a hatch as town events.
// No gulls, surf, wind or music (registry). The engine has no traffic reading, so the hatch rides on the `town` rate (people near the street).
import type { SoundKit } from '../kits';

export const sound: SoundKit = {
  layers: [
    // the water itself: a very low muffled rumble that thickens in a storm surge
    { id: 'deep', gain: (r) => 0.1 + 0.12 * r.far + 0.3 * r.wet,
      voices: [
        { noise: { offset: 0.6 }, stages: [{ filter: 'lowpass', hz: 260 }, { wobble: [0.12, 0.2, 0.5] }] },
        { noise: { offset: 2.1, rate: 0.8 }, stages: [{ filter: 'bandpass', hz: 160, q: 0.8 }, { gain: 0.5 }] },
      ] },
    // the hull hum: two close low tones and a soft pump band
    { id: 'hum', gain: (r) => 0.15 * r.near * (0.7 + 0.3 * r.night),
      voices: [
        { osc: 62, stages: [{ filter: 'lowpass', hz: 220 }, { wobble: [0.5, 0.2, 0.15] }, { gain: 0.5 }] },
        { osc: 93.4, stages: [{ filter: 'lowpass', hz: 260 }, { gain: 0.22 }] },
        { noise: { offset: 1.4 }, stages: [{ filter: 'bandpass', hz: 300, q: 1.1 }, { gain: 0.3 }] },
      ] },
  ],
  rates: [
    { id: 'reg', rate: (r) => 0.28 * (0.3 + 0.7 * r.town) },
    { id: 'whale', rate: (r) => 0.012 * (0.5 + 0.5 * r.far) },
    { id: 'hatch', rate: (r) => 0.07 * r.town },
  ],
  events: [
    // a regulator breath: a burst of bubbles (a soft filtered noise puff)
    { id: 'bubbles', rate: 'reg', synth: { burst: { lowpass: 2600, peak: 0.035, attack: 0.05, end: 0.5, length: 0.9 } } },
    // far whale song: a slow rising and falling hoot, low and muffled
    { id: 'song', rate: 'whale', synth: { tones: { type: 'sine', attack: 0.9, lowpass: 600, pitch: [160, 240], notes: [{ at: 0, ratio: 1, glide: 2.2, dur: 3.0, vol: 0.02 }, { at: 3.2, ratio: 1.5, glide: 1.6, dur: 2.6, vol: 0.016 }, { at: 6, ratio: 0.8, glide: 3, dur: 3.4, vol: 0.014 }] } } },
    // a hatch clunk: a dull metal knock and a short ring
    { id: 'clunk', rate: 'hatch', synth: { tones: { type: 'triangle', attack: 0.004, lowpass: 700, pitch: [90, 120], notes: [{ at: 0, ratio: 1, dur: 0.16, vol: 0.05 }, { at: 0.2, ratio: 1.5, dur: 0.3, vol: 0.02 }] } } },
  ],
};
