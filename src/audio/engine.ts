import type { Tool } from '../theme/types';
import { LAYERS } from './mix';
import { activeWorld } from '../theme/registry';

type Layer = (typeof LAYERS)[number];
export type Event = 'bird' | 'gull' | 'door' | 'bell';

/** Master volume when on: gentle. */
export const VOLUME = 0.3;
/** Music gain at the default slider (R8 #101): set so the track and the soundscape read equally loud (measured with ebur128, see the commit). */
export const MUSIC_GAIN = 0.9;
/** The active world's music track from the registry (its loop, as webm/opus where the browser plays it, else m4a/aac), or null when it has none. */
export const musicUrl = (): string | null => { const m = activeWorld().music; return m ? `${import.meta.env.BASE_URL}${m.file}.${new Audio().canPlayType('audio/webm; codecs="opus"') ? 'webm' : 'm4a'}` : null; };
/** Chime pitch per tool (Hz): C major pentatonic, so any order of builds sounds pleasant. */
export const CHIME: Record<Tool, number> = { house: 523.25, shop: 659.25, road: 392, pier: 440, river: 587.33, tree: 783.99, raise: 880, lower: 329.63, paint: 1046.5, demolish: 0 };

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** A looping noise buffer (pink-ish, 4 s) with its seam crossfaded, so a loop never clicks. */
function noiseBuffer(ctx: AudioContext): AudioBuffer {
  const n = Math.floor(ctx.sampleRate * 4), m = Math.floor(ctx.sampleRate * 0.15), raw = new Float32Array(n + m);
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < raw.length; i++) { const w = Math.random() * 2 - 1; b0 = 0.997 * b0 + w * 0.0555; b1 = 0.985 * b1 + w * 0.0751; b2 = 0.95 * b2 + w * 0.1538; raw[i] = (b0 + b1 + b2 + w * 0.1848) * 0.9; }
  const buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = i < m ? raw[i]! * (i / m) + raw[n + i]! * (1 - i / m) : raw[i]!;
  return buf;
}

/**
 * The WebAudio graph of the ambient soundscape (R6 #83), all synthesized: one shared noise buffer behind seven always-running layers (each ends in a gain the mixer sets), a master chain
 * (compressor, 5 kHz lowpass, volume) and one-shot events built from two or three nodes that free themselves. Slow LFOs (oscillator into a gain or frequency) give the swell, burble and chirp.
 */
export function createEngine() {
  const ctx = new AudioContext();
  const buf = noiseBuffer(ctx);
  const master = ctx.createGain();
  master.gain.value = 0;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5000;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -20; comp.knee.value = 24; comp.ratio.value = 3; comp.attack.value = 0.05; comp.release.value = 0.4;
  const bus = ctx.createGain();
  const musicBus = ctx.createGain(); // the track's own gain, straight to the output (R8 #101)
  musicBus.gain.value = 0; musicBus.connect(ctx.destination);
  let track: HTMLAudioElement | null = null;
  bus.connect(comp); comp.connect(lp); lp.connect(master); master.connect(ctx.destination);

  const gain = (v: number, to?: AudioNode) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const filter = (type: BiquadFilterType, f: number, q = 0.7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const chain = (...nodes: AudioNode[]) => { for (let i = 0; i + 1 < nodes.length; i++) nodes[i]!.connect(nodes[i + 1]!); return nodes[0]!; };
  /** An oscillator at `hz` swinging `param` by +-depth. */
  const lfo = (hz: number, depth: number, param: AudioParam) => { const o = ctx.createOscillator(); o.frequency.value = hz; const g = gain(depth); o.connect(g); g.connect(param); o.start(); };
  /** A noise source (own start offset) into `to`. */
  const noise = (offset: number, to: AudioNode, rate = 1) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(0, offset); };
  /** A gain with a slow wobble around `base`: swell, burble, syllables. */
  const wobble = (base: number, hz: number, depth: number, to: AudioNode) => { const g = gain(base, to); lfo(hz, depth, g.gain); return g; };

  const layers = {} as Record<Layer, GainNode>;
  for (const k of LAYERS) layers[k] = gain(0, bus);
  // far: wind (a drifting band) and the open sea (a low swell under a lighter wash)
  noise(0.4, chain(filter('bandpass', 350, 0.6), filter('lowpass', 900), wobble(0.75, 0.09, 0.25, layers.wind)));
  { const f = filter('bandpass', 350, 0.6); lfo(0.05, 140, f.frequency); noise(2.1, chain(f, filter('lowpass', 900), wobble(0.7, 0.13, 0.3, layers.wind)), 0.8); }
  noise(1.2, chain(filter('lowpass', 420), wobble(0.6, 0.11, 0.4, layers.sea)), 0.9);
  noise(3.0, chain(filter('bandpass', 900, 0.5), filter('lowpass', 1500), wobble(0.5, 0.09, 0.45, layers.sea)));
  // near the coast: surf breaking and washing back
  noise(0.9, chain(filter('bandpass', 1400, 0.5), filter('lowpass', 2600), wobble(0.55, 0.13, 0.45, layers.surf)));
  // rivers: a narrow band whose pitch wanders, and a waterfall: broad steady rush
  { const f = filter('bandpass', 600, 4); lfo(2.3, 150, f.frequency); lfo(3.7, 220, f.frequency); noise(1.7, chain(f, filter('lowpass', 1800), wobble(0.7, 5.1, 0.3, layers.burble))); }
  noise(2.6, chain(filter('highpass', 250), filter('lowpass', 2200), layers.fall), 1.1);
  // town: two soft vowel bands, each with its own syllable rhythm
  { const out = filter('lowpass', 1800); out.connect(layers.murmur); noise(0.2, chain(filter('bandpass', 450, 1.2), wobble(0.6, 3.1, 0.4, out))); noise(2.8, chain(filter('bandpass', 1100, 1.5), wobble(0.6, 4.3, 0.4, out)), 1.2); }
  // night: two crickets, a pure tone chirping (fast pulse) in phrases (slow pulse)
  for (const [hz, pulse, phrase] of [[3100, 13, 0.9], [2800, 11, 0.7]] as const) {
    const o = ctx.createOscillator(); o.frequency.value = hz; o.start();
    chain(o, wobble(0.5, pulse, 0.5, wobble(0.5, phrase, 0.5, gain(0.6, layers.crickets))));
  }

  // rain (R7 #85): a soft high patter over a quieter wash
  noise(3.3, chain(filter('highpass', 1200), filter('lowpass', 4200), wobble(0.7, 7.3, 0.2, layers.rain)), 1.3);
  noise(1.9, chain(filter('bandpass', 700, 0.5), gain(0.5, layers.rain)), 0.7);

  /** One enveloped tone: attack, then an exponential fall. Frees itself when it stops. */
  const tone = (hz: number, at: number, dur: number, vol: number, type: OscillatorType, to: AudioNode, glide = hz, attack = 0.008) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(hz, at);
    if (glide !== hz) o.frequency.exponentialRampToValueAtTime(glide, at + dur);
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g); g.connect(to); o.start(at); o.stop(at + dur + 0.05);
  };
  const now = () => ctx.currentTime + 0.02;
  const events: Record<Event, () => void> = {
    bird() {
      let t = now();
      for (let i = 0, n = 2 + Math.floor(Math.random() * 3), f = rnd(2200, 3400); i < n; i++, t += rnd(0.11, 0.18)) tone(f * rnd(0.85, 1.15), t, 0.1, 0.05, 'sine', bus, f * rnd(0.75, 1.3), 0.012);
    },
    gull() {
      const lpf = filter('lowpass', 1500); lpf.connect(bus);
      const t = now(), f = rnd(850, 1000);
      tone(f, t, 0.4, 0.05, 'sawtooth', lpf, f * 0.68, 0.05);
      tone(f * 0.9, t + 0.5, 0.45, 0.04, 'sawtooth', lpf, f * 0.55, 0.05);
    },
    door() {
      const s = ctx.createBufferSource(), g = ctx.createGain(), t = now();
      s.buffer = buf; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.18, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      s.connect(filter('lowpass', 280)).connect(g); g.connect(bus); s.start(t, Math.random() * 3, 0.2);
    },
    bell() {
      const t = now();
      tone(784, t, 1.3, 0.035, 'sine', bus); tone(1176, t, 0.9, 0.018, 'sine', bus); tone(1568, t, 0.5, 0.008, 'sine', bus);
    },
  };

  let lastChime = -1;
  return {
    ctx,
    layers,
    master,
    /** Set a layer's gain (smoothed again in the audio thread, so a step in `v` never clicks). */
    setLayer(k: Layer, v: number) { layers[k].gain.setTargetAtTime(v, ctx.currentTime, 0.25); },
    fire(e: Event) { events[e](); },
    /** Soft chime for a placement (pitch per tool), a soft pop for Demolish. */
    chime(tool: Tool) {
      const t = now();
      if (ctx.state !== 'running' || t - lastChime < 0.05) return;
      lastChime = t;
      if (tool === 'demolish') return tone(rnd(300, 340), t, 0.13, 0.2, 'sine', bus, 100, 0.004);
      const f = CHIME[tool];
      tone(f, t, 0.6, 0.13, 'sine', bus); tone(f * 2, t, 0.35, 0.03, 'triangle', bus);
    },
    /** Fade the soundscape and the music to the given gains (0 = silent). */
    setLevels(sound: number, music: number) {
      const t = ctx.currentTime;
      for (const [g, v] of [[master.gain, sound], [musicBus.gain, music]] as const) { g.cancelScheduledValues(t); g.setTargetAtTime(v, t, v > 0 ? 0.4 : 0.12); }
    },
    /** Start or pause the loop (the file is fetched only the first time it plays). */
    playMusic(play: boolean) {
      const url = musicUrl();
      if (play && !track && url) {
        track = new Audio(url); track.loop = true; track.preload = 'none';
        ctx.createMediaElementSource(track).connect(musicBus);
      }
      if (!track) return;
      if (play) { if (track.paused) track.play().catch(() => {}); } else track.pause();
    },
    get track() { return track; },
    get music() { return musicBus.gain; },
    /** Resume the context, or suspend it once everything has faded out. */
    run(on: boolean) {
      if (on) void ctx.resume(); else window.setTimeout(() => { if (master.gain.value < 0.001 && musicBus.gain.value < 0.001) void ctx.suspend(); }, 700);
    },
  };
}
export type Engine = ReturnType<typeof createEngine>;
