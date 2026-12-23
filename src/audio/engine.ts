import type { Tool } from '../theme/types';
import type { SoundKit } from '../theme/kits';
import { activeWorld } from '../theme/registry';


/** Master volume when on: gentle. */
export const VOLUME = 0.3;
/** Music gain at the default slider (R8 #101): set so the track and the soundscape read equally loud (measured with ebur128, see the commit). */
export const MUSIC_GAIN = 0.9;
/** The active world's music track from the registry (its loop, as webm/opus where the browser plays it, else m4a/aac), or null when it has none. */
export const musicUrl = (): string | null => { const m = activeWorld().music; return m ? trackUrl(m.file) : null; };
/** URL of a track file without extension (webm/opus where the browser plays it, else m4a/aac); the picker's preview (R9-WP-07) uses it for any world. */
export const trackUrl = (file: string): string => `${import.meta.env.BASE_URL}${file}.${new Audio().canPlayType('audio/webm; codecs="opus"') ? 'webm' : 'm4a'}`;
/** Chime pitch per tool (Hz): C major pentatonic, so any order of builds sounds pleasant. */
export const CHIME: Record<Tool, number> = { house: 523.25, shop: 659.25, road: 392, pier: 440, river: 587.33, tree: 783.99, raise: 880, lower: 329.63, paint: 1046.5, demolish: 0, field: 493.88, bridge: 392, props: 698.46 };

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
 * The WebAudio graph of the ambient soundscape (R6 #83), all synthesized: one shared noise buffer behind the always-running layers of the theme's sound kit (R9-TS-09: voices, each a source and a chain of filters, wobbles and gains) (each ends in a gain the mixer sets), a master chain
 * (compressor, 5 kHz lowpass, volume) and one-shot events built from two or three nodes that free themselves. Slow LFOs (oscillator into a gain or frequency) give the swell, burble and chirp.
 */
export function createEngine(kit: SoundKit) {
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

  const layers: Record<string, GainNode> = {};
  for (const l of kit.layers) {
    const out = (layers[l.id] = gain(0, bus));
    // Each voice: source, then its stages in order, ending in the layer's gain.
    for (const v of l.voices) {
      const nodes: AudioNode[] = [];
      for (const st of v.stages) {
        if ('filter' in st) { const f = filter(st.filter, st.hz, st.q); for (const [hz, depth] of st.sweep ?? []) lfo(hz, depth, f.frequency); nodes.push(f); }
        else if ('wobble' in st) { const g = gain(st.wobble[0]); lfo(st.wobble[1], st.wobble[2], g.gain); nodes.push(g); }
        else nodes.push(gain(st.gain));
      }
      const first = chain(...nodes, out);
      if (v.noise) noise(v.noise.offset, first, v.noise.rate);
      else { const o = ctx.createOscillator(); o.frequency.value = v.osc!; o.connect(first); o.start(); }
    }
  }

  /** One enveloped tone: attack, then an exponential fall. Frees itself when it stops. */
  const tone = (hz: number, at: number, dur: number, vol: number, type: OscillatorType, to: AudioNode, glide = hz, attack = 0.008) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(hz, at);
    if (glide !== hz) o.frequency.exponentialRampToValueAtTime(glide, at + dur);
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g); g.connect(to); o.start(at); o.stop(at + dur + 0.05);
  };
  const now = () => ctx.currentTime + 0.02;
  /** The theme's one-shot events, by id (R9-TS-09). */
  const events: Record<string, () => void> = {};
  for (const e of kit.events) {
    const y = e.synth;
    if ('chirps' in y) {
      const c = y.chirps;
      events[e.id] = () => {
        let t = now();
        for (let i = 0, n = c.count[0] + Math.floor(Math.random() * (c.count[1] - c.count[0] + 1)), f = rnd(c.pitch[0], c.pitch[1]); i < n; i++, t += rnd(c.gap[0], c.gap[1])) tone(f * rnd(c.spread[0], c.spread[1]), t, c.dur, c.vol, 'sine', bus, f * rnd(c.glide[0], c.glide[1]), c.attack);
      };
    } else if ('tones' in y) {
      const o = y.tones;
      events[e.id] = () => {
        let to: AudioNode = bus;
        if (o.lowpass) { const lpf = filter('lowpass', o.lowpass); lpf.connect(bus); to = lpf; }
        const t = now(), base = o.pitch ? rnd(o.pitch[0], o.pitch[1]) : 1;
        for (const n of o.notes) { const hz = n.hz ?? base * n.ratio!; tone(hz, t + n.at, n.dur, n.vol, o.type, to, n.glide === undefined ? hz : n.hz ? n.glide : base * n.glide, o.attack); }
      };
    } else {
      const o = y.burst;
      events[e.id] = () => {
        const s = ctx.createBufferSource(), g = ctx.createGain(), t = now();
        s.buffer = buf; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.peak, t + o.attack); g.gain.exponentialRampToValueAtTime(0.0001, t + o.end);
        s.connect(filter('lowpass', o.lowpass)).connect(g); g.connect(bus); s.start(t, Math.random() * 3, o.length);
      };
    }
  }

  let lastChime = -1;
  return {
    ctx,
    layers,
    master,
    /** Set a layer's gain (smoothed again in the audio thread, so a step in `v` never clicks). */
    setLayer(k: string, v: number) { layers[k]?.gain.setTargetAtTime(v, ctx.currentTime, 0.25); },
    fire(e: string) { events[e]?.(); },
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
/** Is there a music track for the active world? Without one the Music row and slider are hidden and nothing plays. */
export const hasMusic = (): boolean => !!activeWorld().music;
export type Engine = ReturnType<typeof createEngine>;
