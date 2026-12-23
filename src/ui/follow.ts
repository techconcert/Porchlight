import type { PerspectiveCamera } from 'three';
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { theme } from '../theme';
import { backStack } from './back';

const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
/** The camera is pulled in once, in the first FOLLOW_PULL seconds, when it is farther than FOLLOW_MAX from the resident; the player's angle and zoom are kept otherwise. */
export const FOLLOW_MAX = 10, FOLLOW_PULL = 1.5, FOLLOW_RATE = 4;

/** Ease factor for a frame of `dt` seconds. */
export const ease = (dt: number) => 1 - Math.exp(-FOLLOW_RATE * dt);

/** Move the orbit target toward the ground point (gx, gz) and the camera by the same step, so the player's angle and zoom stay. `t`: seconds since following began. */
export function followStep(controls: Pick<OrbitControls, 'target'>, camera: Pick<PerspectiveCamera, 'position'>, gx: number, gz: number, dt: number, t: number): void {
  const k = ease(dt), tg = controls.target, c = camera.position, dx = (gx - tg.x) * k, dz = (gz - tg.z) * k;
  tg.x += dx; tg.z += dz; c.x += dx; c.z += dz;
  const ox = c.x - tg.x, oy = c.y - tg.y, oz = c.z - tg.z, len = Math.hypot(ox, oy, oz);
  if (t < FOLLOW_PULL && len > FOLLOW_MAX) {
    const f = 1 - (1 - FOLLOW_MAX / len) * k;
    c.set(tg.x + ox * f, tg.y + oy * f, tg.z + oz * f);
  }
}

/** The follow card, top left in the clock's look: name, where they live and work, what they are doing, and a close button (40 px). */
export function createFollowCard(parent: HTMLElement, onStop: () => void) {
  const el = document.createElement('div');
  el.id = 'follow';
  el.hidden = true;
  el.style.setProperty('--ink', hex(theme().palette.ui));
  el.style.setProperty('--paper', hex(theme().palette.uiBg));
  const name = document.createElement('b'), doing = document.createElement('span'), more = document.createElement('div'), close = document.createElement('button');
  close.type = 'button';
  close.textContent = '×';
  close.title = close.ariaLabel = theme().text.life.stop;
  close.addEventListener('click', onStop);
  const text = document.createElement('div');
  text.append(name, doing, more);
  el.append(text, close);
  parent.appendChild(el);
  let last = '';
  return {
    /** Show the card for a resident: `lines` are the home and work sentences. */
    show(who: string, lines: string[]) { name.textContent = who; more.replaceChildren(...lines.map((l) => Object.assign(document.createElement('small'), { textContent: l }))); doing.textContent = ''; last = ''; el.hidden = false; backStack().open('follow', onStop); },
    setDoing(s: string) { if (s !== last) { last = doing.textContent = s; } },
    hide() { el.hidden = true; backStack().closed('follow'); },
    get visible() { return !el.hidden; },
  };
}
