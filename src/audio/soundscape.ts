import { Vector3, type Camera } from 'three';
import type { StorySound } from '../theme/stories';
import type { Tool } from '../theme/types';
import { theme } from '../theme';
import { MUSIC_GAIN, VOLUME, createEngine, hasMusic, type Engine } from './engine';
import { audible, fires, mix, parseVolume, slew, sliderGain, type Mix, type MixInput } from './mix';
import { sense, type Sense, type Sensed } from './sense';

const KEY = 'porchlight.sound', MUSIC_KEY = 'porchlight.music', VOL_KEY = 'porchlight.vol.sound', MUSIC_VOL_KEY = 'porchlight.vol.music';
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const save = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* (private mode: not saved) */ } };
const TICK_MS = 250, TAU = 1.5;
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/**
 * The ambient soundscape (R6 #83): a speaker toggle (state in localStorage, on by default), the audio graph built under the map (`prime`) and started on the first user gesture (autoplay rules), and a 4 Hz tick (`update`, call it
 * every frame) that reads the camera and the world around the view centre, mixes (mix.ts) and sets the layer gains. `chime` and `pop` voice the build actions.
 */
export function createSoundscape(opts: { camera: Camera; target: Vector3; world: () => Sensed; hour: () => number; rain?: () => number }) {
  let on = read(KEY) !== 'off', musicOn = hasMusic() && read(MUSIC_KEY) !== 'off'; // (R8 #101) music is on by default too; a world without a track has none (R9-TS-09)
  let vol = parseVolume(read(VOL_KEY)), musicVol = parseVolume(read(MUSIC_VOL_KEY));
  let engine: Engine | null = null, woken = false;
  const kit = theme().sound, cur: Mix = { layers: {}, rates: {} }, target: Mix = { layers: {}, rates: {} }, reading: Sense = { coast: 0, river: 0, fall: 0, walkers: 0 };
  const input: MixInput = { dist: 0, coast: 0, river: 0, fall: 0, walkers: 0, hour: 0 };
  for (const l of kit.layers) cur.layers[l.id] = 0;
  for (const r of kit.rates) cur.rates[r.id] = 0;

  /** Bring the audio in line with the settings and the tab: gains, the track playing or paused, the context running or suspended. */
  const sync = () => {
    if (!engine) return;
    const vis = document.visibilityState, s = audible(on, vis), m = audible(musicOn, vis);
    engine.setLevels(s ? VOLUME * sliderGain(vol) : 0, m ? MUSIC_GAIN * sliderGain(musicVol) : 0);
    engine.run(s || m);
    if (s || m || engine.track) engine.playMusic(m);
  };
  /** Build the graph (the context stays suspended until a gesture resumes it). */
  const prime = () => {
    if (!on && !musicOn) return;
    try { engine ??= createEngine(kit); } catch { on = musicOn = false; } // (no WebAudio: stay silent)
  };
  /** Start (or resume) the audio from inside a user gesture. */
  const wake = () => {
    prime();
    if (!engine || (!on && !musicOn)) return;
    woken = true;
    sync();
  };
  // (R8 #97) silent in a background tab; the saved setting is untouched
  document.addEventListener('visibilitychange', sync);
  for (const e of ['pointerup', 'keydown', 'touchend']) window.addEventListener(e, () => { if (!woken || engine!.ctx.state === 'suspended' || (musicOn && engine!.track?.paused && audible(musicOn, document.visibilityState))) wake(); }, { capture: true, passive: true });
  let last = 0;
  const at = new Vector3();
  return {
    /** Under the map: the context and its graph, so that the first touch only has to resume them (a phone stalls on the set-up). */
    prime,
    /** The speaker row of the island menu (R8 #98): flip the saved setting. */
    toggle() { on = !on; save(KEY, on ? 'on' : 'off'); on ? wake() : sync(); },
    get on() { return on; },
    /** Does this world have music at all (R9-TS-09)? If not, the menu hides the Music row. */
    get hasMusic() { return hasMusic(); },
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
      mix(input, kit, target);
      for (const l of kit.layers) engine.setLayer(l.id, (cur.layers[l.id] = slew(cur.layers[l.id]!, target.layers[l.id]!, dt, TAU)));
      for (const r of kit.rates) {
        cur.rates[r.id] = target.rates[r.id]!;
        if (fires(target.rates[r.id]!, dt, Math.random())) { const e = kit.events.filter((x) => x.rate === r.id); if (e.length) engine.fire(e[Math.floor(Math.random() * e.length)]!.id); }
      }
    },
    /** A story scene's sound at a place in the world: quieter with distance, panned to its side of the screen. */
    story(name: StorySound, x: number, y: number, z: number) {
      if (!on || !engine) return;
      const d = opts.camera.position.distanceTo(at.set(x, y, z)), side = at.project(opts.camera).x;
      engine.voice(name, clamp(1 - (d - 8) / 52, 0, 1), clamp(side, -0.8, 0.8));
    },
    /** A build or edit with `tool` just happened: its chime (a soft pop for demolish). */
    chime(tool: Tool) { if (on) engine?.chime(tool); },
    /** Debug view for the browser check (dev handle). */
    debug() { return engine && { state: engine.ctx.state, master: engine.master.gain.value, music: engine.music.value, track: engine.track && { paused: engine.track.paused, t: engine.track.currentTime, src: engine.track.currentSrc }, vol, musicVol, musicOn, layers: Object.fromEntries(kit.layers.map((l) => [l.id, engine!.layers[l.id]!.gain.value])), on }; },
    get engine() { return engine; },
  };
}
