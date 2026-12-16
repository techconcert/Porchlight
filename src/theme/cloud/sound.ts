// Cloudrest sound (#164): high wind, flapping canvas, creaking ropes, swifts, a distant airship engine drone and mast winch clanks; no surf, gulls or music (no registry track).
import type { SoundKit, SoundLayer } from '../kits';
import { bayTheme } from '../bay';

const bay = bayTheme.sound;
const layers: SoundLayer[] = [
    // high, thin wind with gusts
    { id: 'wind', gain: (r) => 0.16 + 0.5 * r.far + 0.1 * r.near,
      voices: [
        { noise: { offset: 0.4 }, stages: [{ filter: 'bandpass', hz: 800, q: 0.5, sweep: [[0.05, 300]] }, { filter: 'lowpass', hz: 2600 }, { wobble: [0.7, 0.06, 0.4] }] },
        { noise: { offset: 2.1, rate: 0.85 }, stages: [{ filter: 'bandpass', hz: 1700, q: 0.8, sweep: [[0.07, 600]] }, { filter: 'lowpass', hz: 3400 }, { wobble: [0.6, 0.1, 0.45] }, { gain: 0.5 }] },
      ] },
    // canvas flapping: a fast ragged flutter in the gusts
    { id: 'canvas', gain: (r) => 0.1 * r.near * (0.4 + 0.6 * r.day), voices: [{ noise: { offset: 1.3 }, stages: [{ filter: 'bandpass', hz: 280, q: 1.2 }, { wobble: [0.5, 5.3, 0.9] }, { wobble: [0.6, 0.17, 0.5] }, { filter: 'lowpass', hz: 900 }] }] },
    // creaking rope and timber: a slow squeal that wanders
    { id: 'creak', gain: (r) => 0.07 * (0.3 + 0.7 * r.near), voices: [{ osc: 310, stages: [{ wobble: [0.5, 0.21, 0.9] }, { filter: 'bandpass', hz: 320, q: 4, sweep: [[0.11, 60]] }, { gain: 0.5 }] }] },
    // distant airship engine drone: two low tones a little apart, beating
    { id: 'drone', gain: (r) => 0.07 * (0.3 + 0.7 * r.far), voices: [{ osc: 62, stages: [{ wobble: [0.6, 0.3, 0.2] }, { gain: 0.7 }] }, { osc: 64.5, stages: [{ wobble: [0.6, 0.23, 0.2] }, { gain: 0.7 }] }] },
    ...bay.layers.filter((l) => l.id === 'murmur' || l.id === 'rain'),
];
export const sound: SoundKit = {
  layers,
  rates: [
    { id: 'swift', rate: (r) => r.day * (0.05 + 0.4 * r.near) * (1 - r.wet) },
    { id: 'town', rate: (r) => 0.12 * r.town * (0.3 + 0.7 * r.day) },
    { id: 'winch', rate: (r) => 0.04 * r.near * r.day },
  ],
  events: [
    // swifts: high, fast, screaming chirps
    { id: 'swift', rate: 'swift', synth: { chirps: { count: [3, 6], pitch: [4200, 5600], spread: [0.9, 1.1], glide: [0.8, 1.2], gap: [0.06, 0.1], dur: 0.07, vol: 0.035, attack: 0.008 } } },
    // winch clanks: a ratchet of dull iron clicks
    { id: 'clank', rate: 'winch', synth: { tones: { type: 'triangle', notes: [0, 0.14, 0.28, 0.42, 0.56].map((at) => ({ at, hz: 420 + at * 60, dur: 0.09, vol: 0.03 })) } } },
    ...bay.events.filter((e) => e.id === 'door' || e.id === 'bell'),
  ],
};
