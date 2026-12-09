// The intro splash (R9-WP-01): the Porchlight wordmark under a porch lamp that warms up, on the UI's cream paper. About 2 s; a tap, click or any key skips it. The first tap also counts as the user
// gesture the browser wants before any sound may play (the track preview in the picker and the soundscape in the game start after it). Reduced motion shows the finished picture with no flicker.
import { addCss, el } from './sheet';

export const SPLASH_MS = 2000;

const css = `
#splash { position: fixed; inset: 0; z-index: 40; background: #fff7ea; color: #6b5b73; cursor: pointer; touch-action: manipulation; }
#splash.out { opacity: 0; }
#splash .stage { position: absolute; left: 50%; top: 50%; width: 260px; height: 300px; margin: -150px 0 0 -130px; }
@media (min-width: 700px) { #splash .stage { transform: scale(1.35); } }
#splash .glow { position: absolute; left: 50%; top: 64px; width: 340px; height: 340px; margin: -170px 0 0 -170px; border-radius: 50%; background: radial-gradient(closest-side, rgb(255 184 107 / 62%), rgb(255 184 107 / 24%) 55%, rgb(255 184 107 / 0%)); }
#splash svg { position: absolute; left: 50%; top: 0; width: 120px; height: 170px; margin-left: -60px; overflow: visible; }
#splash .glass { fill: #ffd27a; }
#splash .flame { fill: #fff4cc; }
#splash .word { position: absolute; left: 0; right: 0; top: 188px; text-align: center; font: 700 42px/1.1 ui-rounded, 'SF Pro Rounded', system-ui, sans-serif; letter-spacing: .01em; }
#splash .tag { position: absolute; left: 0; right: 0; top: 242px; text-align: center; font: 600 14px/1.2 system-ui, sans-serif; opacity: .7; }
@media (prefers-reduced-motion: no-preference) {
  #splash { transition: opacity .3s ease-out; }
  #splash .glass { animation: sp-glass 1.1s ease-out both; }
  #splash .glow { animation: sp-glow 1.4s ease-out both; }
  #splash .flame { animation: sp-flame 1s ease-out both, sp-flick .5s steps(1) 1.1s infinite; }
  #splash .word { animation: sp-rise .8s ease-out .55s both; }
  #splash .tag { animation: sp-rise .8s ease-out .9s both; }
}
@keyframes sp-glass { from { fill: #e9dfcf; } }
@keyframes sp-glow { from { opacity: 0; transform: scale(.45); } }
@keyframes sp-flame { from { opacity: 0; transform: scale(.6); } }
@keyframes sp-flick { 0% { opacity: 1; } 50% { opacity: .9; } }
@keyframes sp-rise { from { opacity: 0; transform: translateY(8px); } }
`;

/** The lantern: a hanging porch lamp (frame in ink, glass and flame warm up in CSS). Also the small mark of the picker header. */
export const LAMP = `<svg viewBox="0 0 120 170" aria-hidden="true"><g stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M60 0v24"/><circle cx="60" cy="28" r="4.5"/></g><path d="M32 50Q36 30 60 28Q84 30 88 50Z" fill="currentColor" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/><rect class="glass" x="38" y="52" width="44" height="60" rx="14" fill="#ffd27a"/><path class="flame" d="M60 68C51 80 53 97 60 99C67 97 69 80 60 68Z" style="transform-origin:60px 99px"/><path d="M50 54v56M70 54v56" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" opacity=".5"/><rect x="33" y="110" width="54" height="12" rx="6" fill="currentColor"/><path d="M45 124Q60 138 75 124Z" fill="currentColor" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/></svg>`;

/** Show the splash over the page and resolve when it is gone (after its 2 s, or at once on a tap or key). */
export function showSplash(): Promise<void> {
  addCss(css);
  const root = el('div', { id: 'splash' });
  root.setAttribute('role', 'img');
  root.setAttribute('aria-label', 'Porchlight');
  root.innerHTML = `<div class="stage"><div class="glow"></div>${LAMP}<div class="word">Porchlight</div><div class="tag">a small town to build</div></div>`;
  document.body.appendChild(root);
  return new Promise((resolve) => {
    let timer = 0;
    const end = () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', end, true);
      root.removeEventListener('pointerdown', end);
      root.classList.add('out');
      resolve();
      window.setTimeout(() => root.remove(), 320); // (it keeps swallowing pointer events until then, so the tap that skipped it does not click the card underneath)
    };
    window.addEventListener('keydown', end, true);
    root.addEventListener('pointerdown', end);
    timer = window.setTimeout(end, SPLASH_MS);
  });
}
