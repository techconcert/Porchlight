import type { Camera, Vector3 } from 'three';
import type { Tool } from '../theme/types';
import { theme } from '../theme';
import { createEngine, type Engine, type Event } from './engine';
import { EVENTS, LAYERS, audible, fires, mix, slew, type Mix, type MixInput } from './mix';
import { sense, type Sense, type Sensed } from './sense';

const KEY = 'porchlight.sound';
const TICK_MS = 250, TAU = 1.5;
const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
const ICON = (on: boolean) => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4h-3z"/>${on ? '<path d="M15.5 9.5a4 4 0 0 1 0 5M18 7a7.5 7.5 0 0 1 0 10"/>' : '<path d="M16 9.5l5 5M21 9.5l-5 5"/>'}</svg>`;
const RATE_EVENT: Record<(typeof EVENTS)[number], Event[]> = { birdRate: ['bird'], gullRate: ['gull'], townRate: ['door', 'bell'] };
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/**
 * The ambient soundscape (R6 #83): a speaker toggle in `parent` (state in localStorage, on by default), the audio graph started on the first user gesture (autoplay rules), and a 4 Hz tick (`update`, call it
 * every frame) that reads the camera and the world around the view centre, mixes (mix.ts) and sets the layer gains. `chime` and `pop` voice the build actions.
 */
export function createSoundscape(opts: { parent: HTMLElement; camera: Camera; target: Vector3; world: () => Sensed; hour: () => number; rain?: () => number }) {
  let on = localStorage.getItem(KEY) !== 'off';
  let engine: Engine | null = null;
  const cur = {} as Mix, target = {} as Mix, reading: Sense = { coast: 0, river: 0, fall: 0, walkers: 0 };
  const input: MixInput = { dist: 0, coast: 0, river: 0, fall: 0, walkers: 0, hour: 0 };
  for (const k of [...LAYERS, ...EVENTS]) cur[k] = 0;

  const b = document.createElement('button');
  b.id = 'sound';
  b.type = 'button';
  b.style.setProperty('--ink', hex(theme().palette.ui));
  b.style.setProperty('--paper', hex(theme().palette.uiBg));
  const paint = () => {
    b.innerHTML = ICON(on);
    b.title = theme().text.sound[on ? 'on' : 'off'];
    b.setAttribute('aria-label', b.title);
    b.setAttribute('aria-pressed', String(on));
  };
  paint();
  opts.parent.appendChild(b);

  /** Start (or resume) the audio from inside a user gesture. */
  const wake = () => {
    if (!on) return;
    try { engine ??= createEngine(); } catch { on = false; return paint(); } // (no WebAudio: stay silent)
    if (audible(on, document.visibilityState)) engine.setOn(true);
  };
  // (R8 #97) silent in a background tab; the saved setting is untouched
  document.addEventListener('visibilitychange', () => { if (!engine) return; if (audible(on, document.visibilityState)) wake(); else engine.setOn(false); });
  for (const e of ['pointerup', 'keydown', 'touchend']) window.addEventListener(e, () => { if (!engine || engine.ctx.state === 'suspended') wake(); }, { capture: true, passive: true });
  b.addEventListener('click', () => {
    on = !on;
    localStorage.setItem(KEY, on ? 'on' : 'off');
    paint();
    if (on) wake(); else engine?.setOn(false);
  });

  let last = 0;
  return {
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
    debug() { return engine && { state: engine.ctx.state, master: engine.master.gain.value, layers: Object.fromEntries(LAYERS.map((k) => [k, engine!.layers[k].gain.value])), on }; },
    get engine() { return engine; },
  };
}
