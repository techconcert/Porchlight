import type { Camera, Vector3 } from 'three';
import type { Tool } from '../theme/types';
import { MUSIC_GAIN, VOLUME, createEngine, type Engine, type Event } from './engine';
import { EVENTS, LAYERS, audible, fires, mix, parseVolume, slew, sliderGain, type Mix, type MixInput } from './mix';
import { sense, type Sense, type Sensed } from './sense';

const KEY = 'porchlight.sound', MUSIC_KEY = 'porchlight.music', VOL_KEY = 'porchlight.vol.sound', MUSIC_VOL_KEY = 'porchlight.vol.music';
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const save = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* (private mode: not saved) */ } };
const TICK_MS = 250, TAU = 1.5;
const RATE_EVENT: Record<(typeof EVENTS)[number], Event[]> = { birdRate: ['bird'], gullRate: ['gull'], townRate: ['door', 'bell'] };
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/**
 * The ambient soundscape (R6 #83): a speaker toggle (state in localStorage, on by default), the audio graph started on the first user gesture (autoplay rules), and a 4 Hz tick (`update`, call it
 * every frame) that reads the camera and the world around the view centre, mixes (mix.ts) and sets the layer gains. `chime` and `pop` voice the build actions.
 */
export function createSoundscape(opts: { camera: Camera; target: Vector3; world: () => Sensed; hour: () => number; rain?: () => number }) {
  let on = read(KEY) !== 'off', musicOn = read(MUSIC_KEY) !== 'off'; // (R8 #101) music is on by default too
  let vol = parseVolume(read(VOL_KEY)), musicVol = parseVolume(read(MUSIC_VOL_KEY));
  let engine: Engine | null = null;
  const cur = {} as Mix, target = {} as Mix, reading: Sense = { coast: 0, river: 0, fall: 0, walkers: 0 };
  const input: MixInput = { dist: 0, coast: 0, river: 0, fall: 0, walkers: 0, hour: 0 };
  for (const k of [...LAYERS, ...EVENTS]) cur[k] = 0;

  /** Bring the audio in line with the settings and the tab: gains, the track playing or paused, the context running or suspended. */
  const sync = () => {
    if (!engine) return;
    const vis = document.visibilityState, s = audible(on, vis), m = audible(musicOn, vis);
    engine.setLevels(s ? VOLUME * sliderGain(vol) : 0, m ? MUSIC_GAIN * sliderGain(musicVol) : 0);
    engine.run(s || m);
    if (s || m || engine.track) engine.playMusic(m);
  };
  /** Start (or resume) the audio from inside a user gesture. */
  const wake = () => {
    if (!on && !musicOn) return;
    try { engine ??= createEngine(); } catch { on = musicOn = false; return; } // (no WebAudio: stay silent)
    sync();
  };
  // (R8 #97) silent in a background tab; the saved setting is untouched
  document.addEventListener('visibilitychange', sync);
  for (const e of ['pointerup', 'keydown', 'touchend']) window.addEventListener(e, () => { if (!engine || engine.ctx.state === 'suspended' || (musicOn && engine.track?.paused && audible(musicOn, document.visibilityState))) wake(); }, { capture: true, passive: true });
  let last = 0;
  return {
    /** The speaker row of the island menu (R8 #98): flip the saved setting. */
    toggle() { on = !on; save(KEY, on ? 'on' : 'off'); on ? wake() : sync(); },
    get on() { return on; },
    /** The music row (R8 #101). */
    toggleMusic() { musicOn = !musicOn; save(MUSIC_KEY, musicOn ? 'on' : 'off'); musicOn ? wake() : sync(); },
    get musicOn() { return musicOn; },
    /** The two volume sliders, 0..1 (R8 #101). */
    get volume() { return vol; },
    set volume(v: number) { vol = Math.min(1, Math.max(0, v)); save(VOL_KEY, String(vol)); sync(); },
    get musicVolume() { return musicVol; },
    set musicVolume(v: number) { musicVol = Math.min(1, Math.max(0, v)); save(MUSIC_VOL_KEY, String(musicVol)); sync(); },
    /** Call every frame with the frame time (ms); works four times a second. */
    update(nowMs: number) {
      if (!engine || !audible(on, document.visibilityState) || nowMs - last < TICK_MS) return;
      const dt = Math.min((nowMs - last) / 1000, 1);
      last = nowMs;
      if (engine.ctx.state !== 'running') return;
      const dist = opts.camera.position.distanceTo(opts.target), radius = clamp(dist * 0.4, 6, 28);
      sense(opts.world(), opts.target.x, -opts.target.z, radius, Math.min(radius, 14), reading);
      input.dist = dist; input.coast = reading.coast; input.river = reading.river; input.fall = reading.fall; input.walkers = reading.walkers; input.hour = opts.hour(); input.rain = opts.rain?.() ?? 0;
      mix(input, target);
      for (const k of LAYERS) engine.setLayer(k, (cur[k] = slew(cur[k], target[k], dt, TAU)));
      for (const k of EVENTS) { cur[k] = target[k]; if (fires(target[k], dt, Math.random())) { const e = RATE_EVENT[k]; engine.fire(e[Math.floor(Math.random() * e.length)]!); } }
    },
    /** A build or edit with `tool` just happened: its chime (a soft pop for demolish). */
    chime(tool: Tool) { if (on) engine?.chime(tool); },
    /** Debug view for the browser check (dev handle). */
    debug() { return engine && { state: engine.ctx.state, master: engine.master.gain.value, music: engine.music.value, track: engine.track && { paused: engine.track.paused, t: engine.track.currentTime, src: engine.track.currentSrc }, vol, musicVol, musicOn, layers: Object.fromEntries(LAYERS.map((k) => [k, engine!.layers[k].gain.value])), on }; },
    get engine() { return engine; },
  };
}
