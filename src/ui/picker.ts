// The world picker (R15 #218): one painted map of all nine worlds with their names on it, a panel with the chosen one's sentence and Play, and a short music preview.
// It runs before the game scene is built (entry.ts awaits `runIntro`, and meanwhile fetches the game), so choosing a world only stores it and lets the boot go on; the Worlds menu entry reloads into it. Plain DOM, SVG and CSS.
import { MUSIC_GAIN, trackUrl } from '../audio/engine';
import { parseVolume, sliderGain } from '../audio/mix';
import { saveWorld, savedWorld } from '../theme/boot';
import { worldAccess } from '../theme/access';
import { WORLDS, world, type World, type WorldId } from '../theme/registry';
import { LAMP, showSplash } from './splash';
import { addCss, el, openSheet } from './sheet';
import { isReturning, lastWorld } from './worlds-flow';
import { ARRIVE, moveEasing, zoomFor } from './arrival';
import { GRID, areaPath, centre, fitMap, pickPicture, step, type Fit, type Picture } from './worldmap';

const css = `
#worlds { --ink: #3f2f49; --paper: #fff6e3; --edge: #c59a68; --ember: #ffc66b; position: fixed; inset: 0; z-index: 30; overflow: hidden; background: #6f9aa6; color: var(--ink); font: 600 .875rem/1.35 ui-rounded, 'SF Pro Rounded', system-ui, sans-serif; -webkit-tap-highlight-color: transparent; user-select: none; -webkit-user-select: none; transition: opacity ${ARRIVE.fadeMs}ms ease-out; }
#worlds.gone { opacity: 0; pointer-events: none; }
#worlds .view { position: absolute; inset: 0; }
#worlds .stage { position: absolute; transition: opacity .5s; }
#worlds .stage > img, #worlds .stage > svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
#worlds .stage > img { inset: auto; max-width: none; }
#worlds .stage > img { transition: opacity .4s; }
#worlds .stage > img.loading { opacity: 0; }
#worlds svg .land { fill: transparent; cursor: pointer; }
#worlds svg .fx { pointer-events: none; }
#worlds svg .dim { fill: rgb(30 18 52 / 8%); fill-rule: evenodd; filter: url(#soft); opacity: 0; transition: opacity .4s; }
#worlds.picking svg .dim { opacity: 1; }
#worlds svg .lift { fill: rgb(255 236 180 / 34%); mix-blend-mode: soft-light; }
#worlds svg .glow { fill: none; stroke: #ffc15e; stroke-width: 26; opacity: .8; filter: url(#halo); }
#worlds svg .line { fill: none; stroke: #fff3cf; stroke-width: 3; stroke-linejoin: round; opacity: .7; }
#worlds svg .mist { fill: rgb(240 244 248 / 62%); filter: url(#soft); }
#worlds .lbl { position: absolute; transform: translate(-50%, -50%); display: flex; align-items: center; justify-content: center; min-width: 44px; min-height: 44px; margin: 0; padding: 0 9px; border: 0; background: none; color: inherit; font-family: inherit; font-size: .875rem; font-weight: 700; line-height: 1.2; white-space: nowrap; cursor: pointer; touch-action: manipulation; transition: opacity .3s; }
#worlds .lbl span { position: relative; display: block; padding: .28em .7em .32em; border-radius: .5em; background: var(--paper); box-shadow: inset 0 0 0 1.5px var(--edge), 0 2px 6px rgb(45 25 40 / 38%); transition: transform .15s, background .15s; }
#worlds .lbl span::before, #worlds .lbl span::after { content: ""; position: absolute; top: 22%; bottom: -12%; width: 11px; z-index: -1; background: #e2c08e; }
#worlds .lbl span::before { right: calc(100% - 4px); clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%, 45% 50%); }
#worlds .lbl span::after { left: calc(100% - 4px); clip-path: polygon(0 0, 100% 0, 55% 50%, 100% 100%, 0 100%); }
#worlds .lbl { z-index: 1; }
#worlds .lbl[aria-pressed="true"] { z-index: 2; }
#worlds .lbl[aria-pressed="true"] span { background: var(--ember); box-shadow: inset 0 0 0 1.5px #9a6530, 0 3px 10px rgb(45 25 40 / 45%); transform: scale(1.1); }
#worlds .lbl[aria-pressed="true"] span::before, #worlds .lbl[aria-pressed="true"] span::after { background: #e69b45; }
#worlds .lbl:focus-visible { outline: 0; }
#worlds.tall .lbl { padding: 0 2px; font-size: .75rem; }
#worlds.tall .lbl span { padding: .25em .5em .3em; }
#worlds.tall .lbl span::before, #worlds.tall .lbl span::after { display: none; }
#worlds .lbl:focus-visible span { outline: 3px solid #fff; outline-offset: 3px; box-shadow: 0 0 0 6px var(--ink); }
#worlds header { position: absolute; left: max(12px, env(safe-area-inset-left)); top: max(12px, env(safe-area-inset-top)); display: flex; align-items: center; gap: 10px; padding: 7px 16px 7px 12px; border-radius: 16px; background: var(--paper); box-shadow: inset 0 0 0 1.5px var(--edge), 0 3px 10px rgb(45 25 40 / 30%); pointer-events: none; }
#worlds header svg { display: block; width: 24px; height: 34px; overflow: visible; }
#worlds h1 { margin: 0; font-size: 1.25rem; line-height: 1.1; }
#worlds header p { margin: 0; font-size: .75rem; font-weight: 600; }
#worlds .panel { position: absolute; left: 50%; bottom: max(12px, env(safe-area-inset-bottom)); transform: translateX(-50%); box-sizing: border-box; display: flex; align-items: center; gap: 20px; width: min(600px, calc(100% - 24px)); padding: 12px 14px 12px 22px; border-radius: 24px; background: var(--paper); box-shadow: inset 0 0 0 1.5px var(--edge), inset 0 0 0 5px var(--paper), inset 0 0 0 6px rgb(197 154 104 / 45%), 0 8px 26px rgb(40 22 40 / 36%); }
#worlds .panel .txt { flex: 1; min-width: 0; }
#worlds h2 { margin: 0; font-size: 1.3125rem; line-height: 1.2; }
#worlds .panel p { margin: 2px 0 0; font-size: .9375rem; font-weight: 500; text-wrap: balance; }
#worlds .go { flex: none; min-width: 132px; min-height: 48px; padding: 0 26px; border: 0; border-radius: 999px; background: var(--ink); color: var(--paper); font-family: inherit; font-size: 1.0625rem; font-weight: 700; box-shadow: 0 3px 8px rgb(40 22 40 / 30%); cursor: pointer; touch-action: manipulation; }
#worlds .go:hover { background: #5a4468; }
#worlds .go:focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; }
#worlds .go:disabled { background: #d9cdbb; box-shadow: none; cursor: default; }
#worlds.busy { pointer-events: none; }
#worlds.busy .lbl { opacity: 0; }
@media (max-width: 560px) {
  #worlds .panel { flex-direction: column; align-items: stretch; gap: 8px; padding: 12px 16px 14px; text-align: center; }
  #worlds .panel p { display: flex; align-items: center; justify-content: center; min-height: 2.7em; }
}
#worlds.tall header { gap: 7px; padding: 5px 12px 5px 9px; border-radius: 13px; }
#worlds.tall header svg { width: 18px; height: 26px; }
#worlds.tall h1 { font-size: 1rem; }
#worlds.tall header p { font-size: .75rem; }
@media (orientation: portrait) and (max-width: 560px) {
  #worlds .panel { gap: 6px; padding: 9px 14px 10px; }
  #worlds h2 { font-size: 1.125rem; }
  #worlds .panel p { margin: 0; font-size: .875rem; }
  #worlds .go { min-height: 44px; }
}
@media (orientation: landscape) and (max-height: 479px) {
  #worlds header { padding: 4px 12px 4px 9px; gap: 7px; border-radius: 13px; }
  #worlds header svg { width: 18px; height: 26px; }
  #worlds h1 { font-size: 1rem; }
  #worlds header p { font-size: .6875rem; }
  #worlds .panel { bottom: max(2px, env(safe-area-inset-bottom)); width: max-content; max-width: calc(100% - 12px); height: 48px; padding: 2px 2px 2px 18px; gap: 14px; border-radius: 999px; box-shadow: inset 0 0 0 1.5px var(--edge), 0 3px 10px rgb(40 22 40 / 36%); }
  #worlds .panel .txt { display: flex; align-items: center; gap: 10px; }
  #worlds h2 { flex: none; font-size: 1rem; }
  #worlds .panel p { min-width: 0; margin: 0; font-size: .75rem; line-height: 1.2; }
  #worlds .go { min-height: 44px; min-width: 96px; padding: 0 20px; }
}
@media (prefers-reduced-motion: reduce) { #worlds, #worlds .stage, #worlds .lbl, #worlds .lbl span { transition: opacity .3s; } }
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
  /** The map zooms in (not with reduced motion): the game camera then settles in too. */
  zoom: boolean;
  /** The town is on screen: fade the picker away, once its zoom is over. `lifting` is called as it starts to fade. */
  done: (lifting?: () => void) => void;
  /** A stage of the start is over: the fallback that lifts a stuck map counts from here again. */
  progress: () => void;
}

const svgEl = (tag: string, attrs: Record<string, string>) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };

/**
 * The start of a page (R9-WP-05): the map (under the splash when `full`), resolved with the chosen playable world once the player plays or continues. The map comes down on that land and stays up,
 * showing the busy button, until `done()` is called once the town's first frame is drawn (or the start fails).
 */
export async function runIntro(mode: 'picker' | 'full', painted?: () => void): Promise<IntroResult> {
  style();
  const returning = isReturning((() => { try { return localStorage; } catch { return null; } })(), savedWorld());
  const last = lastWorld(savedWorld(), playable);
  const preview = new Preview();
  const worlds = GRID.map((id) => world(id));

  const img = el('img', { alt: '', draggable: false, decoding: 'async' });
  img.onload = () => {
    img.classList.remove('loading');
    if (painted) { const f = painted; painted = undefined; requestAnimationFrame(() => window.setTimeout(f)); } // (after the frame that shows it)
  };
  const svg = svgEl('svg', { preserveAspectRatio: 'none', 'aria-hidden': 'true' });
  const blur = (id: string, by: string) => { const f = svgEl('filter', { id, x: '-20%', y: '-20%', width: '140%', height: '140%' }); f.append(svgEl('feGaussianBlur', { stdDeviation: by })); return f; };
  const fx = (cls: string) => svgEl('path', { class: `fx ${cls}` });
  const dim = fx('dim'), lift = fx('lift'), glow = fx('glow'), line = fx('line');
  const mist = worlds.map((w) => (playable(w.id) ? null : svgEl('path', { class: 'fx mist' })));
  const lands = GRID.map((id) => svgEl('path', { class: 'land', 'data-world': id }));
  svg.append(blur('soft', '9'), blur('halo', '15'), ...mist.filter((m) => !!m), dim, lift, glow, line, ...lands);
  const labels = worlds.map((w) => {
    const b = el('button', { type: 'button', className: 'lbl' }, el('span', { textContent: w.name }));
    b.dataset['world'] = w.id;
    return b;
  });
  const stage = el('div', { className: 'stage' }, img, svg, ...labels);
  const mark = el('span');
  mark.innerHTML = LAMP;
  const name = el('h2'), sentence = el('p'), go = el('button', { type: 'button', className: 'go' });
  const txt = el('div', { className: 'txt' }, name, sentence);
  txt.setAttribute('aria-live', 'polite');
  const panel = el('div', { className: 'panel' }, txt, go);
  const title = el('header', {}, mark, el('div', {}, el('h1', { textContent: 'Porchlight' }), el('p', { textContent: 'Choose a world' })));
  const view = el('div', { className: 'view' }, stage);
  const root = el('div', { id: 'worlds' }, view, title, panel);
  root.setAttribute('role', 'region');
  root.setAttribute('aria-label', 'Choose a world');
  document.body.appendChild(root);

  let at = Math.max(0, GRID.indexOf(last as (typeof GRID)[number])), fit: Fit, pic: Picture | undefined;
  /** Puts the picture that suits the window's shape, and everything that sits on it, on the stage; only that one is loaded. */
  const show = (p: Picture) => {
    pic = p;
    root.classList.toggle('tall', p.h > p.w);
    img.classList.add('loading');
    img.src = BASE + p.src;
    Object.assign(img.style, { left: `${(-p.off[0] / p.w) * 100}%`, top: `${(-p.off[1] / p.h) * 100}%`, width: `${(p.full[0] / p.w) * 100}%`, height: `${(p.full[1] / p.h) * 100}%` });
    svg.setAttribute('viewBox', `0 0 ${p.w} ${p.h}`);
    GRID.forEach((id, i) => {
      const { label: [x, y], area } = p.places[id], d = areaPath(area);
      lands[i]!.setAttribute('d', d);
      mist[i]?.setAttribute('d', d);
      labels[i]!.style.left = `${(x / p.w) * 100}%`;
      labels[i]!.style.top = `${(y / p.h) * 100}%`;
    });
    select(at);
  };
  const layout = () => {
    const vw = root.clientWidth, vh = root.clientHeight, next = pickPicture(vw, vh);
    if (next !== pic) show(next);
    const p = pic!, half = labels.map((b) => (b.firstElementChild as HTMLElement).offsetWidth * 0.55); // (the chosen one is a tenth larger)
    fit = fitMap(p, vw, vh, panel.offsetHeight + parseFloat(getComputedStyle(panel).bottom) + 6, half, [title.offsetLeft + title.offsetWidth, title.offsetTop + title.offsetHeight]);
    Object.assign(stage.style, { left: `${fit.x}px`, top: `${fit.y}px`, width: `${p.w * fit.s}px`, height: `${p.h * fit.s}px` });
    if (moving) { const t = moving.currentTime; moving.cancel(); moving = move(); moving.currentTime = t; } // (the window turned on the way down)
  };
  /**
   * The way down on the chosen land (#239), then a slow creep on. Transform only, so the compositor carries it on while the town's build blocks the page.
   * No `will-change`: the browser then paints the layer for the size it ends at, not the size it starts at.
   */
  let moving: Animation | undefined;
  function move(): Animation {
    const vw = root.clientWidth, vh = root.clientHeight, z = zoomFor(pic!, fit, centre(pic!.places[GRID[at]!].area), vw, vh);
    stage.style.transformOrigin = `${z.origin[0]}px ${z.origin[1]}px`;
    view.style.transformOrigin = `${fit.x + z.origin[0] + z.dx}px ${fit.y + z.origin[1] + z.dy}px`;
    const to = (k: number) => `translate(${z.dx}px, ${z.dy}px) scale(${z.scale * k})`;
    const total = ARRIVE.moveMs + ARRIVE.driftMs;
    return stage.animate([
      { transform: 'translate(0px, 0px) scale(1)', easing: moveEasing(z.scale) },
      { transform: to(1), offset: ARRIVE.moveMs / total },
      { transform: to(1 + ARRIVE.drift) },
    ], { duration: total, fill: 'forwards' });
  }
  function select(i: number, o: { focus?: boolean; preview?: boolean } = {}): void {
    const changed = i !== at, w = worlds[i]!, d = areaPath(pic!.places[GRID[i]!].area);
    at = i;
    if (changed) root.classList.add('picking'); // (at the start the whole painting keeps its light)
    labels.forEach((b, k) => { b.tabIndex = k === i ? 0 : -1; b.setAttribute('aria-pressed', String(k === i)); });
    dim.setAttribute('d', `M${-pic!.off[0] - 99} ${-pic!.off[1] - 99}h${pic!.full[0] + 198}v${pic!.full[1] + 198}h${-pic!.full[0] - 198}Z${d}`);
    for (const p of [lift, glow, line]) p.setAttribute('d', d);
    name.textContent = w.name;
    sentence.textContent = w.pitch;
    go.textContent = !playable(w.id) ? 'Coming soon' : returning && w.id === last ? 'Continue' : 'Play';
    go.disabled = !playable(w.id);
    if (o.focus) labels[i]!.focus({ preventScroll: true });
    if (changed && o.preview !== false) preview.queue(w);
  }
  layout();
  new ResizeObserver(layout).observe(root);
  new ResizeObserver(layout).observe(panel);

  return new Promise<IntroResult>((resolve) => {
    const finish = (w: World) => {
      preview.stop(true);
      saveWorld(w.id);
      const u = new URL(location.href);
      for (const k of ['world', 'picker', 'intro']) u.searchParams.delete(k);
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
      root.classList.add('busy');
      go.textContent = 'Opening…';
      const still = reduced(), start = performance.now();
      if (still) stage.style.opacity = '.35';
      else {
        moving = move();
        for (const e of [svg, title, ...labels]) (e as HTMLElement).animate([{ opacity: getComputedStyle(e).opacity }, { opacity: 0 }], { duration: ARRIVE.clearMs, fill: 'forwards' });
      }
      // the zoom is under way (the compositor carries it on) before the game's long build blocks the page
      window.setTimeout(() => resolve({ id: w.id, zoom: !still, ...cover(still ? 0 : start + ARRIVE.moveMs) }), still ? 120 : ARRIVE.loadMs);
    };
    /**
     * Lifts the map off the game, not before `arrived` (the end of the zoom); also by itself and at once if the start fails, the page goes to the background
     * or no frame ever comes, so it cannot stay up.
     */
    const cover = (arrived: number) => {
      const gone = new AbortController(), { signal } = gone;
      let late = 0, wait = 0, then: (() => void) | undefined;
      const lift = () => {
        if (signal.aborted) return;
        gone.abort();
        window.clearTimeout(late);
        window.clearTimeout(wait);
        root.classList.add('gone');
        if (arrived) view.animate([{ transform: 'scale(1)' }, { transform: `scale(${1 + ARRIVE.liftGrow})` }], { duration: ARRIVE.fadeMs, easing: 'ease-in', fill: 'forwards' });
        then?.();
        window.setTimeout(() => root.remove(), ARRIVE.fadeMs + 50);
      };
      const done = (lifting?: () => void) => {
        if (signal.aborted) return lifting?.();
        then = lifting;
        window.clearTimeout(late); // (the town is up: only the zoom is left to wait for)
        window.clearTimeout(wait);
        wait = window.setTimeout(lift, Math.max(0, arrived - performance.now()));
      };
      // Only a hang counts: the time starts over after each stage (a slow phone takes longer than this to build a town).
      const progress = () => { window.clearTimeout(late); if (!signal.aborted) late = window.setTimeout(lift, 15_000); };
      progress();
      window.addEventListener('error', (e) => { if (e.error) lift(); }, { signal }); // (not the browser's ResizeObserver notice)
      window.addEventListener('unhandledrejection', lift, { signal });
      document.addEventListener('visibilitychange', () => { if (document.hidden) lift(); }, { signal });
      if (document.hidden) lift();
      return { done, progress };
    };
    let busy = false, hover = 0;
    const activate = () => { const w = worlds[at]!; if (!busy && playable(w.id)) { busy = true; finish(w); } };
    worlds.forEach((_, i) => {
      // A first click or tap selects, the next one plays; the keyboard (detail 0) has selected by focus already.
      let was = false;
      for (const t of [labels[i]!, lands[i]!] as Element[]) {
        t.addEventListener('pointerdown', () => { window.clearTimeout(hover); was = i === at; });
        t.addEventListener('click', (e) => { if ((e as MouseEvent).detail === 0 || was) { select(i, { preview: false }); activate(); } else select(i); was = false; });
        t.addEventListener('pointerenter', (e) => { if ((e as PointerEvent).pointerType === 'mouse') hover = window.setTimeout(() => { if (!busy) select(i); }, 220); }); // (a short rest, so passing over on the way to Play changes nothing)
        t.addEventListener('pointerleave', () => window.clearTimeout(hover));
      }
      labels[i]!.addEventListener('focus', () => { if (labels[i]!.matches(':focus-visible')) select(i); });
    });
    go.addEventListener('click', activate);
    root.addEventListener('keydown', (e) => {
      const to = step(at, e.key);
      if (!/^(Arrow|Home|End)/.test(e.key)) return;
      e.preventDefault();
      select(to, { focus: true });
    });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') preview.stop(true); });
    const focus = () => labels[at]!.focus({ preventScroll: true });
    if (mode === 'full') void showSplash().then(focus);
    else focus();
  });
}
