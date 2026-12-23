// The world picker (R15 #218): one painted map of all nine worlds with their names on it, a panel with the chosen one's sentence and Play, and a short music preview.
// It runs before the game scene is built (main.ts awaits `runIntro`), so choosing a world only stores it and lets the boot go on; the Worlds menu entry reloads into it. Plain DOM, SVG and CSS.
import { MUSIC_GAIN, trackUrl } from '../audio/engine';
import { parseVolume, sliderGain } from '../audio/mix';
import { saveWorld, savedWorld } from '../theme/boot';
import { worldAccess } from '../theme/access';
import { WORLDS, world, type World, type WorldId } from '../theme/registry';
import { LAMP, showSplash } from './splash';
import { addCss, el, openSheet } from './sheet';
import { isReturning, lastWorld } from './worlds-flow';
import { GRID, MAP, PLACES, areaPath, centre, fitMap, step, type Fit } from './worldmap';

const css = `
#worlds { --ink: #3f2f49; --paper: #fff6e3; --edge: #c59a68; --ember: #ffc66b; position: fixed; inset: 0; z-index: 30; overflow: hidden; background: #6f9aa6; color: var(--ink); font: 600 .875rem/1.35 ui-rounded, 'SF Pro Rounded', system-ui, sans-serif; -webkit-tap-highlight-color: transparent; user-select: none; -webkit-user-select: none; transition: opacity .4s ease-out; }
#worlds.gone { opacity: 0; pointer-events: none; }
#worlds .back { position: absolute; inset: -32px; background-size: 100% 100%; filter: blur(14px) brightness(.9); }
#worlds .view { position: absolute; left: 0; top: 0; width: 100%; overflow: hidden; scrollbar-width: none; overscroll-behavior: contain; }
#worlds .view::-webkit-scrollbar { display: none; }
#worlds.swipe .view { overflow-x: auto; scroll-snap-type: x proximity; }
#worlds .stage { position: absolute; background-size: 100% 100%; transition: transform 1.1s cubic-bezier(.5, 0, .7, .4), opacity .5s; }
#worlds .stage > img, #worlds .stage > svg { position: absolute; inset: 0; width: 100%; height: 100%; }
#worlds .stage > img { transition: opacity .4s; }
#worlds .stage > img.loading { opacity: 0; }
#worlds svg .land { fill: transparent; cursor: pointer; }
#worlds svg .fx { pointer-events: none; }
#worlds svg .dim { fill: rgb(30 18 52 / 24%); fill-rule: evenodd; filter: url(#soft); }
#worlds svg .lift { fill: rgb(255 236 180 / 34%); mix-blend-mode: soft-light; }
#worlds svg .glow { fill: none; stroke: #ffc15e; stroke-width: 18; opacity: .85; filter: url(#soft); }
#worlds svg .line { fill: none; stroke: #fff3cf; stroke-width: 3; opacity: .9; }
#worlds svg .mist { fill: rgb(240 244 248 / 62%); filter: url(#soft); }
#worlds .lbl { position: absolute; transform: translate(-50%, -50%); display: flex; align-items: center; justify-content: center; min-width: 44px; min-height: 44px; margin: 0; padding: 0 9px; border: 0; background: none; color: inherit; font-family: inherit; font-size: .875rem; font-weight: 700; line-height: 1.2; white-space: nowrap; cursor: pointer; touch-action: manipulation; scroll-snap-align: none center; transition: opacity .3s; }
#worlds .lbl span { position: relative; display: block; padding: .28em .7em .32em; border-radius: .5em; background: var(--paper); box-shadow: inset 0 0 0 1.5px var(--edge), 0 2px 6px rgb(45 25 40 / 38%); transition: transform .15s, background .15s; }
#worlds .lbl span::before, #worlds .lbl span::after { content: ""; position: absolute; top: 22%; bottom: -12%; width: 11px; z-index: -1; background: #e2c08e; }
#worlds .lbl span::before { right: calc(100% - 4px); clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%, 45% 50%); }
#worlds .lbl span::after { left: calc(100% - 4px); clip-path: polygon(0 0, 100% 0, 55% 50%, 100% 100%, 0 100%); }
#worlds .lbl { z-index: 1; }
#worlds .lbl[aria-pressed="true"] { z-index: 2; }
#worlds .lbl[aria-pressed="true"] span { background: var(--ember); box-shadow: inset 0 0 0 1.5px #9a6530, 0 3px 10px rgb(45 25 40 / 45%); transform: scale(1.1); }
#worlds .lbl[aria-pressed="true"] span::before, #worlds .lbl[aria-pressed="true"] span::after { background: #e69b45; }
#worlds .lbl:focus-visible { outline: 0; }
#worlds .lbl:focus-visible span { outline: 3px solid #fff; outline-offset: 3px; box-shadow: 0 0 0 6px var(--ink); }
#worlds header { position: absolute; left: max(12px, env(safe-area-inset-left)); top: max(12px, env(safe-area-inset-top)); display: flex; align-items: center; gap: 10px; padding: 7px 16px 7px 12px; border-radius: 16px; background: var(--paper); box-shadow: inset 0 0 0 1.5px var(--edge), 0 3px 10px rgb(45 25 40 / 30%); pointer-events: none; }
#worlds header svg { display: block; width: 24px; height: 34px; overflow: visible; }
#worlds h1 { margin: 0; font-size: 1.25rem; line-height: 1.1; }
#worlds header p { margin: 0; font-size: .75rem; font-weight: 600; }
#worlds .panel { position: absolute; left: 50%; bottom: max(12px, env(safe-area-inset-bottom)); transform: translateX(-50%); box-sizing: border-box; display: flex; align-items: center; gap: 20px; width: min(600px, calc(100% - 24px)); padding: 12px 14px 12px 22px; border-radius: 24px; background: var(--paper); box-shadow: inset 0 0 0 1.5px var(--edge), inset 0 0 0 5px var(--paper), inset 0 0 0 6px rgb(197 154 104 / 45%), 0 8px 26px rgb(40 22 40 / 36%); }
#worlds .panel .txt { flex: 1; min-width: 0; }
#worlds h2 { margin: 0; font-size: 1.3125rem; line-height: 1.2; }
#worlds .stage.sides > img, #worlds .stage.sides > svg { mask-image: linear-gradient(90deg, transparent, #000 28px, #000 calc(100% - 28px), transparent); }
#worlds .stage.ends > img, #worlds .stage.ends > svg { mask-image: linear-gradient(transparent, #000 28px, #000 calc(100% - 28px), transparent); }
#worlds .panel p { margin: 2px 0 0; font-size: .9375rem; font-weight: 500; text-wrap: balance; }
#worlds .go { flex: none; min-width: 132px; min-height: 48px; padding: 0 26px; border: 0; border-radius: 999px; background: var(--ink); color: var(--paper); font-family: inherit; font-size: 1.0625rem; font-weight: 700; box-shadow: 0 3px 8px rgb(40 22 40 / 30%); cursor: pointer; touch-action: manipulation; }
#worlds .go:hover { background: #5a4468; }
#worlds .go:focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; }
#worlds .go:disabled { background: #d9cdbb; box-shadow: none; cursor: default; }
#worlds .more { position: absolute; display: none; align-items: center; justify-content: center; width: 30px; height: 46px; border-radius: 999px; background: rgb(255 246 227 / 88%); box-shadow: 0 2px 8px rgb(45 25 40 / 30%); font: 700 26px/1 system-ui, sans-serif; pointer-events: none; }
#worlds.swipe .more.on { display: flex; animation: nudge 1.6s ease-in-out infinite alternate; }
#worlds .more.l { left: 6px; } #worlds .more.r { right: 6px; }
@keyframes nudge { to { translate: 4px 0; } }
#worlds.busy { pointer-events: none; }
#worlds.busy .lbl { opacity: 0; }
@media (max-width: 560px) {
  #worlds .panel { flex-direction: column; align-items: stretch; gap: 8px; padding: 12px 16px 14px; text-align: center; }
  #worlds .panel p { display: flex; align-items: center; justify-content: center; min-height: 2.7em; }
}
@media (orientation: landscape) and (max-height: 500px) {
  #worlds header { padding: 4px 12px 4px 9px; gap: 7px; border-radius: 13px; }
  #worlds header svg { width: 18px; height: 26px; }
  #worlds h1 { font-size: 1rem; }
  #worlds header p { font-size: .6875rem; }
  #worlds .panel { bottom: max(6px, env(safe-area-inset-bottom)); width: min(540px, calc(100% - 24px)); padding: 7px 8px 7px 18px; gap: 12px; border-radius: 20px; }
  #worlds h2 { font-size: 1.0625rem; }
  #worlds .panel p { font-size: .8125rem; margin: 0; }
  #worlds .go { min-height: 44px; min-width: 112px; }
}
@media (prefers-reduced-motion: reduce) { #worlds, #worlds .stage, #worlds .lbl, #worlds .lbl span { transition: opacity .3s; } #worlds.swipe .more.on { animation: none; } }
`;

const BASE = import.meta.env.BASE_URL;
const ls = (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } };
const playable = (id: string) => worldAccess(id) === 'playable';
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Music preview (R9-WP-07): a few seconds of the world's registry track at low volume, only while the Music toggle is on and scaled by the Music slider; stops when the world loses the selection. */
class Preview {
  private audio: HTMLAudioElement | null = null;
  private wait = 0;
  private fade = 0;
  private stopAt = 0;
  /** After a short pause (so tabbing past a world or a click that starts the game stays silent) play `w`'s track. */
  queue(w: World): void {
    this.stop();
    if (!w.music || ls('porchlight.music') === 'off') return;
    this.wait = window.setTimeout(() => this.play(w), 350);
  }
  private play(w: World): void {
    const gain = Math.min(1, 0.45 * MUSIC_GAIN * sliderGain(parseVolume(ls('porchlight.vol.music'))));
    if (gain <= 0.001) return;
    const a = (this.audio = new Audio(trackUrl(w.music!.file)));
    a.volume = 0;
    a.play().catch(() => {}); // (no user gesture yet: silent)
    const t0 = performance.now();
    this.fade = window.setInterval(() => {
      const t = (performance.now() - t0) / 1000;
      a.volume = Math.max(0, Math.min(gain, gain * Math.min(t / 0.6, 1), gain * (7.5 - t) / 1.2));
      if (t > 7.5) this.stop(true);
    }, 50);
  }
  stop(now = false): void {
    window.clearTimeout(this.wait);
    window.clearTimeout(this.stopAt);
    window.clearInterval(this.fade);
    const a = this.audio;
    this.audio = null;
    if (!a) return;
    if (now) { a.pause(); return; }
    let v = a.volume;
    const id = window.setInterval(() => { v -= 0.05; a.volume = Math.max(0, v); if (v <= 0) { window.clearInterval(id); a.pause(); } }, 30);
  }
}

let styled = false;
const style = () => { if (!styled) { styled = true; addCss(css); } };

/** A world that cannot be entered yet, asked for by an island code while the game runs: its sentence and a Coming soon line. */
export function showDetail(id: WorldId): void {
  const w = WORLDS.find((x) => x.id === id);
  if (w) openSheet(w.name, 'Close').append(el('p', { textContent: w.pitch }), el('h4', { textContent: 'Coming soon' }));
}

export interface IntroResult {
  /** The world the player chose. */
  id: WorldId;
  /** The game is up: fade the picker away. */
  done: () => void;
}

const svgEl = (tag: string, attrs: Record<string, string>) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };

/**
 * The start of a page (R9-WP-05): the map (under the splash when `full`), resolved with the chosen playable world once the player plays or continues. The map zooms into that land and stays up,
 * showing the busy button, until `done()` is called after the game has built its scene.
 */
export async function runIntro(mode: 'picker' | 'full'): Promise<IntroResult> {
  style();
  const returning = isReturning((() => { try { return localStorage; } catch { return null; } })(), savedWorld());
  const last = lastWorld(savedWorld(), playable);
  const preview = new Preview();
  const worlds = GRID.map((id) => world(id));

  const img = el('img', { alt: '', draggable: false, className: 'loading', decoding: 'async' });
  img.onload = () => { img.classList.remove('loading'); window.setTimeout(() => { stage.style.backgroundImage = ''; }, 500); }; // (the tiny copy goes once the picture has faded in)
  img.src = BASE + MAP.src;
  const svg = svgEl('svg', { viewBox: `0 0 ${MAP.w} ${MAP.h}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' });
  const soft = svgEl('filter', { id: 'soft', x: '-20%', y: '-20%', width: '140%', height: '140%' });
  soft.append(svgEl('feGaussianBlur', { stdDeviation: '9' }));
  const fx = (cls: string) => svgEl('path', { class: `fx ${cls}` });
  const dim = fx('dim'), lift = fx('lift'), glow = fx('glow'), line = fx('line');
  const mist = worlds.filter((w) => !playable(w.id)).map((w) => svgEl('path', { class: 'fx mist', d: areaPath(PLACES[GRID[worlds.indexOf(w)]!].area) }));
  const lands = GRID.map((id) => svgEl('path', { class: 'land', d: areaPath(PLACES[id].area), 'data-world': id }));
  svg.append(soft, ...mist, dim, lift, glow, line, ...lands);
  const labels = worlds.map((w, i) => {
    const [x, y] = PLACES[GRID[i]!].label;
    const b = el('button', { type: 'button', className: 'lbl' }, el('span', { textContent: w.name }));
    b.style.left = `${(x / MAP.w) * 100}%`;
    b.style.top = `${(y / MAP.h) * 100}%`;
    b.dataset['world'] = w.id;
    return b;
  });
  const stage = el('div', { className: 'stage' }, img);
  stage.style.backgroundImage = `url(${MAP.tiny})`;
  stage.append(svg, ...labels);
  const view = el('div', { className: 'view' }, stage);
  const back = el('div', { className: 'back' });
  back.style.backgroundImage = `url(${MAP.tiny})`;
  const mark = el('span');
  mark.innerHTML = LAMP;
  const name = el('h2'), sentence = el('p'), go = el('button', { type: 'button', className: 'go' });
  const txt = el('div', { className: 'txt' }, name, sentence);
  txt.setAttribute('aria-live', 'polite');
  const panel = el('div', { className: 'panel' }, txt, go);
  const less = el('span', { className: 'more l', textContent: '‹', ariaHidden: 'true' }), more = el('span', { className: 'more r', textContent: '›', ariaHidden: 'true' });
  const root = el('div', { id: 'worlds' }, back, view, less, more, el('header', {}, mark, el('div', {}, el('h1', { textContent: 'Porchlight' }), el('p', { textContent: 'Choose a world' }))), panel);
  root.setAttribute('role', 'region');
  root.setAttribute('aria-label', 'Choose a world');
  document.body.appendChild(root);

  let at = Math.max(0, GRID.indexOf(last as (typeof GRID)[number])), fit: Fit;
  const hint = () => {
    less.classList.toggle('on', view.scrollLeft > 8);
    more.classList.toggle('on', view.scrollLeft < view.scrollWidth - view.clientWidth - 8);
  };
  const scrollToAt = (smooth: boolean) => {
    if (fit.swipe) view.scrollTo({ left: PLACES[GRID[at]!].label[0] * fit.s - view.clientWidth / 2, behavior: smooth && !reduced() ? 'smooth' : 'auto' });
  };
  const layout = () => {
    fit = fitMap(root.clientWidth, root.clientHeight, panel.offsetHeight + parseFloat(getComputedStyle(panel).bottom) + 6);
    root.classList.toggle('swipe', fit.swipe);
    view.style.height = `${fit.h}px`;
    stage.classList.toggle('sides', fit.x > 1); // (a picture short of the screen's edge fades into its own blur)
    stage.classList.toggle('ends', fit.y > 1);
    Object.assign(stage.style, { left: `${fit.x}px`, top: `${fit.y}px`, width: `${MAP.w * fit.s}px`, height: `${MAP.h * fit.s}px` });
    less.style.top = more.style.top = `${fit.h * 0.22 - 23}px`;
    scrollToAt(false);
    hint();
  };
  function select(i: number, o: { focus?: boolean; scroll?: boolean; preview?: boolean } = {}): void {
    const changed = i !== at, w = worlds[i]!, d = areaPath(PLACES[GRID[i]!].area);
    at = i;
    labels.forEach((b, k) => { b.tabIndex = k === i ? 0 : -1; b.setAttribute('aria-pressed', String(k === i)); });
    dim.setAttribute('d', `M-99-99H2019V1179H-99Z${d}`);
    for (const p of [lift, glow, line]) p.setAttribute('d', d);
    name.textContent = w.name;
    sentence.textContent = w.pitch;
    go.textContent = !playable(w.id) ? 'Coming soon' : returning && w.id === last ? 'Continue' : 'Play';
    go.disabled = !playable(w.id);
    if (o.focus) labels[i]!.focus({ preventScroll: true });
    if (o.scroll) scrollToAt(true);
    if (changed && o.preview !== false) preview.queue(w);
  }
  select(at);
  layout();
  new ResizeObserver(layout).observe(root);
  new ResizeObserver(layout).observe(panel);
  view.addEventListener('scroll', hint, { passive: true });

  return new Promise<IntroResult>((resolve) => {
    const finish = (w: World) => {
      preview.stop(true);
      saveWorld(w.id);
      const u = new URL(location.href);
      for (const k of ['world', 'picker', 'intro']) u.searchParams.delete(k);
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
      root.classList.add('busy');
      go.textContent = 'Opening…';
      const still = reduced();
      if (still) stage.style.opacity = '.35';
      else {
        const [x, y] = centre(PLACES[GRID[at]!].area);
        stage.style.transformOrigin = `${x * fit.s}px ${y * fit.s}px`;
        stage.style.transform = 'scale(2.4)';
      }
      // the zoom is under way (the compositor carries it on) before the game's long build blocks the page
      window.setTimeout(() => resolve({ id: w.id, done: () => { root.classList.add('gone'); window.setTimeout(() => root.remove(), 450); } }), still ? 120 : 650);
    };
    let busy = false, hover = 0;
    const activate = () => { const w = worlds[at]!; if (!busy && playable(w.id)) { busy = true; finish(w); } };
    worlds.forEach((_, i) => {
      // A first click or tap selects, the next one plays; the keyboard (detail 0) has selected by focus already.
      let was = false;
      for (const t of [labels[i]!, lands[i]!] as Element[]) {
        t.addEventListener('pointerdown', () => { window.clearTimeout(hover); was = i === at; });
        t.addEventListener('click', (e) => { if ((e as MouseEvent).detail === 0 || was) { select(i, { preview: false }); activate(); } else select(i, { scroll: true }); was = false; });
        t.addEventListener('pointerenter', (e) => { if ((e as PointerEvent).pointerType === 'mouse') hover = window.setTimeout(() => { if (!busy) select(i); }, 220); }); // (a short rest, so passing over on the way to Play changes nothing)
        t.addEventListener('pointerleave', () => window.clearTimeout(hover));
      }
      labels[i]!.addEventListener('focus', () => { if (labels[i]!.matches(':focus-visible')) select(i, { scroll: true }); });
    });
    go.addEventListener('click', activate);
    root.addEventListener('keydown', (e) => {
      const to = step(at, e.key);
      if (!/^(Arrow|Home|End)/.test(e.key)) return;
      e.preventDefault();
      select(to, { focus: true, scroll: true });
    });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') preview.stop(true); });
    const focus = () => labels[at]!.focus({ preventScroll: true });
    if (mode === 'full') void showSplash().then(focus);
    else focus();
  });
}
