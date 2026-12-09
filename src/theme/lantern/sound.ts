// Lantern Valley sound (R9-LV-01, #144): the Bay's wind, sea, surf, river, murmur and rain; cicadas by day and frogs at night instead of crickets; wind chimes, a gate-tower drum and the watchman's wooden
// clappers (they keep the hours: no bells), wooden door clacks; a heron's croak instead of gulls. No music track (registry). The engine has no clock reading, so the drum and clappers ride on the `town` readings like the Bay's door.
import type { SoundKit } from '../kits';
import { bayTheme } from '../bay';

const bay = bayTheme.sound;
const knock = (at: number, hz: number, vol: number) => ({ at, hz, dur: 0.07, vol });
export const sound: SoundKit = {
  layers: [
    ...bay.layers.filter((l) => l.id !== 'crickets'),
    // cicadas: a bright buzzing band that swells and ebbs in the warm day
    { id: 'cicadas', gain: (r) => 0.12 * r.day * (0.1 + 0.9 * r.near) * (1 - r.wet), voices: [{ noise: { offset: 2.2 }, stages: [{ filter: 'bandpass', hz: 5200, q: 6, sweep: [[0.07, 400]] }, { wobble: [0.5, 36, 0.5] }, { wobble: [0.6, 0.18, 0.4] }, { gain: 0.5 }] }] },
    // frogs at night (rice paddies and canals): two low croaks pulsing at their own rhythm; rain does not hush them
    {
      id: 'frogs', gain: (r) => 0.2 * r.night * (0.2 + 0.8 * r.near) * (0.6 + 0.4 * r.wet),
      voices: [
        { osc: 310, stages: [{ wobble: [0.5, 9, 0.5] }, { wobble: [0.5, 0.55, 0.5] }, { gain: 0.5 }] },
        { osc: 250, stages: [{ wobble: [0.5, 7, 0.5] }, { wobble: [0.5, 0.4, 0.5] }, { gain: 0.5 }] },
      ],
    },
  ],
  rates: [
    ...bay.rates.filter((r) => r.id !== 'gull'),
    { id: 'heron', rate: (r) => r.far * r.day * 0.02 },
    { id: 'chimes', rate: (r) => r.day * (0.03 + 0.12 * r.near) },
    { id: 'drum', rate: (r) => 0.012 * (0.4 + 0.6 * r.town) },
    { id: 'clappers', rate: (r) => r.night * 0.03 * (0.3 + 0.7 * r.near) },
  ],
  events: [
    ...bay.events.filter((e) => e.id === 'bird'),
    { id: 'heron', rate: 'heron', synth: { tones: { type: 'sawtooth', attack: 0.04, lowpass: 900, pitch: [210, 260], notes: [{ at: 0, ratio: 1, glide: 0.7, dur: 0.5, vol: 0.04 }] } } },
    // wind chimes: three or four thin clear tones of a pentatonic set, ringing out
    { id: 'chimes', rate: 'chimes', synth: { tones: { type: 'sine', pitch: [1, 1], notes: [{ at: 0, hz: 1568, dur: 1.4, vol: 0.012 }, { at: 0.22, hz: 1175, dur: 1.6, vol: 0.012 }, { at: 0.5, hz: 1760, dur: 1.2, vol: 0.01 }, { at: 0.95, hz: 1319, dur: 1.6, vol: 0.01 }] } } },
    // the gate-tower drum: a low skin thud, a slow count of beats
    { id: 'drum', rate: 'drum', synth: { tones: { type: 'sine', notes: [0, 0.9, 1.8, 2.4, 3.0].map((at, i) => ({ at, hz: 92 - (i % 2) * 6, glide: 0.7, dur: 0.5, vol: 0.09 })) } } },
    // the watchman's wooden clappers (hyoshigi): two dry knocks, a pause, a quick run of knocks
    { id: 'clappers', rate: 'clappers', synth: { tones: { type: 'triangle', lowpass: 3200, notes: [knock(0, 1250, 0.05), knock(0.8, 1200, 0.05), knock(1.5, 1280, 0.05), knock(1.7, 1230, 0.045), knock(1.88, 1260, 0.045), knock(2.02, 1220, 0.04), knock(2.14, 1240, 0.04)] } } },
    // a wooden door: a dry clack rather than the Bay's dull thud
    { id: 'door', rate: 'town', synth: { burst: { lowpass: 1900, peak: 0.12, attack: 0.002, end: 0.06, length: 0.1 } } },
  ],
};
