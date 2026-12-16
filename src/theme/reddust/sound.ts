// Red Dust sound (R12 #133): an air-handler hum (the town's one steady tone, louder near the street), a thin wind that rises in a dust storm, radio beeps, airlock hisses and the whine of a rover motor as town events.
// No birds, no sea, no crickets and no music track (registry). The engine has no traffic reading, so the whine rides on the `town` rate (people near the street), like the Bay's door and bell.
import type { SoundKit } from '../kits';

export const sound: SoundKit = {
  layers: [
    // thin wind: a faint high band (the air is thin), swelling with the dust storm
    { id: 'wind', gain: (r) => 0.07 + 0.2 * r.far + 0.45 * r.wet,
      voices: [
        { noise: { offset: 0.9 }, stages: [{ filter: 'bandpass', hz: 700, q: 0.6 }, { filter: 'lowpass', hz: 1500 }, { wobble: [0.6, 0.06, 0.4] }] },
        { noise: { offset: 3.3, rate: 0.9 }, stages: [{ filter: 'highpass', hz: 2600 }, { filter: 'lowpass', hz: 4800 }, { wobble: [0.4, 0.09, 0.6] }, { gain: 0.3 }] },
      ] },
    // the air handlers: two close low tones and a soft fan band, only near the street
    { id: 'hum', gain: (r) => 0.16 * r.near * (0.7 + 0.3 * r.night),
      voices: [
        { osc: 96, stages: [{ filter: 'lowpass', hz: 300 }, { wobble: [0.7, 0.2, 0.15] }, { gain: 0.5 }] },
        { osc: 144.6, stages: [{ filter: 'lowpass', hz: 360 }, { gain: 0.25 }] },
        { noise: { offset: 1.4 }, stages: [{ filter: 'bandpass', hz: 420, q: 1.1 }, { gain: 0.35 }] },
      ] },
  ],
  rates: [
    { id: 'radio', rate: (r) => 0.1 * r.town * (0.4 + 0.6 * r.day) },
    { id: 'lock', rate: (r) => 0.05 * r.town },
    { id: 'rover', rate: (r) => 0.06 * r.town * (1 - 0.7 * r.wet) },
  ],
  events: [
    // a radio beep: two short square-ish blips, a click of static before
    { id: 'beep', rate: 'radio', synth: { tones: { type: 'square', attack: 0.004, lowpass: 2600, pitch: [820, 1040], notes: [{ at: 0, ratio: 1, dur: 0.07, vol: 0.018 }, { at: 0.12, ratio: 1.25, dur: 0.07, vol: 0.018 }, { at: 0.34, ratio: 1, dur: 0.14, vol: 0.014 }] } } },
    // an airlock: a long soft hiss of air as the cycle ends
    { id: 'hiss', rate: 'lock', synth: { burst: { lowpass: 5200, peak: 0.07, attack: 0.08, end: 1.6, length: 2.0 } } },
    // a rover motor: a rising electric whine and a fall
    { id: 'whine', rate: 'rover', synth: { tones: { type: 'sawtooth', attack: 0.3, lowpass: 900, pitch: [180, 240], notes: [{ at: 0, ratio: 1, glide: 1.7, dur: 1.2, vol: 0.016 }, { at: 1.1, ratio: 1.7, glide: 1.2, dur: 1.0, vol: 0.012 }] } } },
  ],
};
