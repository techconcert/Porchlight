// Temporary timing (not committed). On in a dev or native build with localStorage['porchlight.trace'] = '1'.
import type { WebGLRenderer } from 'three';
import { Town } from './render/town';
import { TownData } from './town/data';

export const tracing = (import.meta.env.DEV || import.meta.env.MODE === 'native') && localStorage.getItem('porchlight.trace') === '1';
export const log = (what: string, ms: number) => { if (tracing) console.log(`[trace] ${what}: ${ms.toFixed(1)} ms`); };
let chose = 0, left = 0, up = 0, draw = 0, worst = 0, link = 0, last = 0;
export const chooseWorld = () => { chose = performance.now(); };
export const firstFrame = () => { if (tracing) requestAnimationFrame(() => log(chose ? 'choose world to first frame' : 'page start to first frame', performance.now() - chose)); };

/** Edit logic, town rebuild, and each of the 10 frames after an edit, with the time inside the GL calls of each. */
export function traceRenderer(renderer: WebGLRenderer): void {
  if (!tracing) return;
  const gl = renderer.getContext() as unknown as Record<string, (...a: unknown[]) => unknown>;
  const wrap = (name: string, add: (ms: number) => void) => { const o = gl[name]!.bind(gl); gl[name] = (...a) => { const t = performance.now(), r = o(...a); add(performance.now() - t); return r; }; };
  for (const n of ['bufferData', 'bufferSubData', 'texImage2D', 'texSubImage2D']) wrap(n, (ms) => { up += ms; });
  for (const n of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) wrap(n, (ms) => { draw += ms; worst = Math.max(worst, ms); });
  for (const n of ['linkProgram', 'getProgramParameter', 'getUniformLocation']) wrap(n, (ms) => { link += ms; });
  const render = renderer.render.bind(renderer);
  renderer.render = (scene, camera) => {
    if (!left) return render(scene, camera);
    up = draw = worst = link = 0;
    const t = performance.now();
    render(scene, camera);
    const now = performance.now(), i = 11 - left--;
    log(`frame ${i} renderer.render`, now - t);
    log(`frame ${i} geometry and texture upload`, up);
    log(`frame ${i} draw calls (slowest ${worst.toFixed(1)})`, draw);
    log(`frame ${i} program link and lookups`, link);
    if (i > 1) log(`frame ${i} since the frame before`, now - last);
    last = now;
  };
  const edit = Town.prototype.edit;
  Town.prototype.edit = function (this: Town, ...a: Parameters<typeof edit>) {
    const t = performance.now(), done = edit.apply(this, a);
    if (done) { log('edit logic', performance.now() - t); left = 10; }
    return done;
  };
  const rebuild = Town.prototype.update;
  Town.prototype.update = function (this: Town, now: number) {
    const t = performance.now();
    rebuild.call(this, now);
    if (left) log(`frame ${11 - left} town rebuild`, performance.now() - t);
  };
  const graphs = TownData.prototype.update;
  TownData.prototype.update = function (this: TownData) {
    const t = performance.now(), changed = graphs.call(this);
    if (changed && left) log(`frame ${11 - left} town graphs`, performance.now() - t);
    return changed;
  };
}
