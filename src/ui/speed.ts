// The speed line (#233), for testing on a phone where there is no URL to set: frames a second, the worst frame, the target, the quality step, the
// canvas size and the minutes played. Off unless switched on in the menu; remembered; never takes a tap.
import { addCss, el } from './sheet';

const KEY = 'porchlight.speed';
const css = `#speed { position: fixed; z-index: 7; top: calc(env(safe-area-inset-top, 0px) + 2px); left: calc(env(safe-area-inset-left, 0px) + 4px); padding: 1px 5px; border-radius: 6px; background: rgb(0 0 0 / 45%); color: #fff; font: 10px/1.4 ui-monospace, monospace; white-space: pre-wrap; pointer-events: none; user-select: none; -webkit-user-select: none; }
body.photo #speed { display: none; }
/* Phone held upright: under the clock bar, above the sheets; the cards on the left move down to make room. */
@media (max-width: 600px) {
  #speed { top: calc(max(12px, var(--sat)) + 54px); left: auto; right: max(12px, var(--sar)); max-width: calc(100vw - 24px - var(--sal) - var(--sar)); box-sizing: border-box; }
  body:has(#speed) #follow, body:has(#speed) #idea { top: calc(max(12px, var(--sat)) + 86px) !important; }
}
/* Phone on its side: along the bottom, between the tool column and a sheet or the menu. */
@media (pointer: coarse) and (orientation: landscape) and (max-height: 500px) {
  #speed { top: auto; bottom: max(2px, var(--sab)); right: auto; left: calc(max(8px, var(--sal)) + 134px); max-width: calc(100vw - max(8px, var(--sal)) - 138px - min(340px, 50vw)); }
}`;

export function createSpeed(info: () => { fps: number; step: number; width: number; height: number }) {
  let line: HTMLElement | null = null, last = 0, since = 0, frames = 0, worst = 0;
  const worsts: number[] = []; // (the worst frame of each of the last five seconds)
  const show = (on: boolean) => {
    line?.remove();
    line = null;
    if (!on) return;
    addCss(css);
    line = document.body.appendChild(el('div', { id: 'speed', textContent: '...' }));
    last = frames = worst = worsts.length = 0;
  };
  let on = false;
  try { on = localStorage.getItem(KEY) === 'on'; } catch { /* (storage blocked) */ }
  show(on);
  return {
    get on() { return on; },
    toggle() {
      on = !on;
      try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* (storage blocked) */ }
      show(on);
    },
    /** Call for every drawn frame. */
    frame(now: number) {
      if (!line) return;
      const gap = now - last;
      last = now;
      if (gap > 1000) { since = now; frames = worst = 0; return; } // (the first frame, or back from the background)
      frames++;
      worst = Math.max(worst, gap);
      if (now - since < 1000) return;
      worsts.push(worst);
      if (worsts.length > 5) worsts.shift();
      const i = info();
      line.textContent = `${Math.round((frames * 1000) / (now - since))} fps  worst ${Math.round(Math.max(...worsts))} ms  target ${i.fps}  step ${i.step}  ${i.width}x${i.height}  ${Math.floor(now / 60_000)} min`;
      since = now;
      frames = worst = 0;
    },
  };
}
