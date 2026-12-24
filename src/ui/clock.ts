import type { Clock } from '../sim/clock';
import { theme } from '../theme';
import { showNote } from './finds';

const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
const SPEEDS = [{ label: '❚❚', speed: 0, title: 'Pause' }, { label: '1×', speed: 1, title: 'Normal speed' }, { label: '4×', speed: 4, title: 'Fast' }];

/** Small clock readout with pause / 1x / 4x, in the top-right row beside the Reset map pill. Returns a per-frame refresh. */
export function createClockPanel(parent: HTMLElement, clock: Clock): () => void {
  const el = document.createElement('div');
  el.id = 'clock';
  el.style.setProperty('--ink', hex(theme().palette.ui));
  el.style.setProperty('--paper', hex(theme().palette.uiBg));
  el.style.setProperty('--ember', hex(theme().palette.hover));
  const time = document.createElement('span');
  el.appendChild(time);
  const buttons = SPEEDS.map(({ label, speed, title }) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.title = title;
    b.setAttribute('aria-label', title);
    b.addEventListener('click', (e) => { clock.speed = speed; if ((e as PointerEvent).pointerType === 'touch') showNote(title); });
    el.appendChild(b);
    return { b, speed };
  });
  parent.appendChild(el);
  let last = '', lit = NaN;
  return () => {
    if (clock.text === last && clock.speed === lit) return;
    last = time.textContent = clock.text;
    lit = clock.speed;
    for (const { b, speed } of buttons) b.setAttribute('aria-pressed', String(speed === clock.speed));
  };
}
