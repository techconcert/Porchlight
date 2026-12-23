// The world picker (R9-WP-02, 03, 05, 07): nine cards from the registry (desktop grid; phone one large card with swipe and dots), the detail sheet of a coming soon world, a short music preview.
// It runs before the game scene is built (main.ts awaits `runIntro`), so choosing a world only stores it and lets the boot go on; the Worlds menu entry reloads into it. Plain DOM and CSS.
import { MUSIC_GAIN, trackUrl } from '../audio/engine';
import { parseVolume, sliderGain } from '../audio/mix';
import { saveWorld, savedWorld } from '../theme/boot';
import { worldAccess } from '../theme/access';
import { PICKER_WORLDS, WORLDS, type World, type WorldId } from '../theme/registry';
import { LAMP, showSplash } from './splash';
import { addCss, el } from './sheet';
import { SheetHistory, art2x, isReturning, lastWorld } from './worlds-flow';

const BASE = import.meta.env.BASE_URL;
const ls = (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } };

const css = `
.pw { --ink: #6b5b73; --paper: #fff7ea; --ember: #ffb86b; --danger: #c4543f; font: 600 13px/1.35 system-ui, sans-serif; color: var(--ink); -webkit-tap-highlight-color: transparent; }
#worlds { position: fixed; inset: 0; z-index: 30; display: flex; flex-direction: column; background: radial-gradient(120% 90% at 50% 0%, #fbeedb 0%, #f3e6d3 60%, #ecdcc4 100%); transition: opacity .35s ease-out; user-select: none; -webkit-user-select: none; }
#worlds.gone { opacity: 0; pointer-events: none; }
#worlds header { flex: none; display: flex; align-items: center; justify-content: center; gap: 14px; padding: 30px 16px 6px; }
#worlds header .txt { display: flex; flex-direction: column; gap: 2px; text-align: left; }
#worlds header .mark { position: relative; display: block; width: 30px; height: 42px; }
#worlds header .mark svg { display: block; width: 100%; height: 100%; overflow: visible; }
#worlds header .mark::before { content: ""; position: absolute; left: 50%; top: 40%; width: 84px; height: 84px; margin: -42px 0 0 -42px; border-radius: 50%; background: radial-gradient(closest-side, rgb(255 184 107 / 45%), rgb(255 184 107 / 0%)); }
#worlds header .mark svg { position: relative; }
#worlds h1 { margin: 0; font: 700 26px/1.1 ui-rounded, 'SF Pro Rounded', system-ui, sans-serif; letter-spacing: .01em; }
#worlds header p { margin: 0; font-weight: 500; font-size: 13px; opacity: .75; }
#worlds main { flex: 1; min-height: 0; display: flex; flex-direction: column; overflow-y: auto; overscroll-behavior: contain; padding: 4px 0 6px; scrollbar-width: thin; }
#worlds ul { list-style: none; margin: auto; padding: 8px 28px 12px; max-width: 1120px; width: 100%; box-sizing: border-box; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; }
#worlds li { display: flex; min-width: 0; }
#worlds .card { display: flex; flex-direction: column; width: 100%; padding: 0; border: 0; border-radius: 26px; overflow: hidden; background: var(--paper); box-shadow: 0 2px 10px rgb(60 40 20 / 18%); color: var(--ink); font: inherit; text-align: left; cursor: pointer; touch-action: manipulation; transition: transform .18s ease-out, box-shadow .18s ease-out; }
#worlds .card:hover { transform: translateY(-2px); box-shadow: 0 6px 18px rgb(60 40 20 / 22%); }
#worlds .card[aria-current="true"] { box-shadow: 0 0 0 3px var(--ember), 0 8px 22px rgb(60 40 20 / 24%); transform: translateY(-3px); }
#worlds .card:focus-visible { outline: 2px solid var(--ink); outline-offset: 5px; }
.pw .art { position: relative; display: block; height: clamp(88px, calc((100vh - 490px) / 3), 200px); background: color-mix(in srgb, var(--ink) 12%, var(--paper)); }
.pw .art img { display: block; width: 100%; height: 100%; object-fit: cover; }
.pw .body { display: flex; flex-direction: column; gap: 3px; padding: 9px 16px 13px; flex: 1; }
.pw .row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.pw .name { font-size: 17px; font-weight: 700; line-height: 1.2; }
.pw .veh { flex: none; display: flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 50%; background: color-mix(in srgb, var(--ink) 9%, transparent); }
.pw .veh svg { display: block; width: 18px; height: 18px; }
.pw .pitch { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: 12.5px; font-weight: 500; opacity: .82; }
.ribbon { position: absolute; left: 12px; top: 12px; padding: 5px 12px; border-radius: 999px; font: 700 12px/1 system-ui, sans-serif; letter-spacing: .02em; box-shadow: 0 1px 6px rgb(60 40 20 / 22%); }
.ribbon.free { background: var(--ember); color: #5a4630; }
.ribbon.soon { background: color-mix(in srgb, var(--paper) 92%, transparent); color: var(--ink); backdrop-filter: blur(4px); }
#worlds footer { flex: none; display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 8px 16px max(16px, env(safe-area-inset-bottom)); }
#worlds .dots { display: none; justify-content: center; }
#worlds .dots { flex: none; gap: 10px; padding: 0 0 10px; }
#worlds .dots i { display: block; width: 8px; height: 8px; border-radius: 50%; background: color-mix(in srgb, var(--ink) 30%, transparent); transition: transform .15s, background .15s; }
#worlds .dots i[aria-current="true"] { background: var(--ink); transform: scale(1.4); }
.pw .go { min-width: 200px; min-height: 48px; padding: 0 36px; border: 0; border-radius: 999px; background: var(--ink); color: var(--paper); font: 700 16px/1 system-ui, sans-serif; cursor: pointer; touch-action: manipulation; box-shadow: 0 2px 10px rgb(60 40 20 / 28%); transition: transform .12s; }
.pw .go:hover { transform: translateY(-1px); }
.pw .go.quiet { background: color-mix(in srgb, var(--ink) 12%, var(--paper)); color: var(--ink); box-shadow: none; }
.pw .go:focus-visible { outline: 2px solid var(--ink); outline-offset: 3px; }
#wclose:focus-visible { outline: 0; box-shadow: 0 0 0 3px rgb(255 184 107 / 55%), 0 2px 10px rgb(60 40 20 / 20%); }
#worlds.busy .go { opacity: .6; pointer-events: none; }
#wdetail { position: fixed; inset: 0; z-index: 50; display: flex; align-items: center; justify-content: center; padding: 12px; box-sizing: border-box; background: rgb(60 40 20 / 38%); backdrop-filter: blur(3px); animation: wd-in .18s ease-out; }
#wdetail .sheet { position: relative; width: min(460px, 100%); max-height: 100%; overflow-y: auto; border-radius: 26px; background: var(--paper); box-shadow: 0 6px 28px rgb(60 40 20 / 30%); }
#wdetail .art { height: auto; aspect-ratio: 16 / 9; }
#wdetail .body { padding: 16px 22px 22px; gap: 10px; }
#wdetail .name { font-size: 22px; }

#wdetail ul { display: flex; flex-direction: column; gap: 8px; margin: 4px 0 0; padding: 0; list-style: none; }
#wdetail li { position: relative; padding-left: 20px; font-weight: 600; }
#wdetail li::before { content: ""; position: absolute; left: 2px; top: .45em; width: 9px; height: 9px; border-radius: 50%; background: var(--ember); }
#wdetail .soonlabel { align-self: flex-start; padding: 6px 14px; border-radius: 999px; background: color-mix(in srgb, var(--ink) 11%, transparent); font: 700 12px/1 system-ui, sans-serif; letter-spacing: .02em; }
#wdetail .foot { display: flex; justify-content: flex-end; padding-top: 6px; }
#wdetail .foot .go { min-width: 120px; min-height: 46px; padding: 0 28px; font-size: 15px; }
#wdetail .pitch.full { display: block; overflow: visible; -webkit-line-clamp: unset; }
@keyframes wd-in { from { opacity: 0; } }
@media (hover: none) { .pw .pitch { -webkit-line-clamp: 5; } }
@media (max-width: 960px) { #worlds ul { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 700px) {
  #worlds header { padding: 24px 16px 4px; gap: 12px; }
  #worlds header .mark { width: 26px; height: 37px; }
  #worlds header .mark::before { width: 70px; height: 70px; margin: -35px 0 0 -35px; }
  #worlds h1 { font-size: 24px; }
  #worlds main { justify-content: center; padding: 0; }
  #worlds ul { display: flex; flex: none; gap: 14px; margin: 0; max-width: none; padding: 14px 0 30px; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; padding-inline: calc((100vw - min(88vw, 420px)) / 2); scroll-padding-inline: calc((100vw - min(88vw, 420px)) / 2); }
  #worlds ul::-webkit-scrollbar { display: none; }
  #worlds li { flex: 0 0 min(88vw, 420px); scroll-snap-align: center; scroll-snap-stop: always; }
  .pw .art { height: auto; aspect-ratio: 11 / 10; }
  .pw .body { padding: 14px 18px 18px; gap: 6px; }
  .pw .name { font-size: 20px; }
  .pw .pitch { font-size: 14.5px; -webkit-line-clamp: 5; }
  #worlds .card[aria-current="true"] { transform: none; }
  #worlds .dots { display: flex; margin-top: -18px; padding: 0 0 6px; }
  .pw .go { width: min(88vw, 420px); min-height: 52px; }
}
@media (max-height: 640px) and (max-width: 700px) { .pw .art { aspect-ratio: 16 / 9; } #worlds header p { display: none; } }
@media (prefers-reduced-motion: reduce) { #worlds, #worlds .card, #worlds .dots i, #wdetail { transition: none; animation: none; } #worlds .card:hover, #worlds .card[aria-current="true"] { transform: none; } }
`;

const svg = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
/** The small vehicle icon of each world's card (what drives there). */
type PickerId = Exclude<WorldId, 'proof'>;
const VEHICLE: Record<PickerId, string> = {
  bay: svg('<path d="M3 16v-3.2c0-.7.4-1.2 1-1.4L6.2 7.5h8.3l3.2 3.9 2.4.8c.6.2.9.7.9 1.3V16z"/><circle cx="7.5" cy="16.5" r="2"/><circle cx="16.5" cy="16.5" r="2"/>'),
  reddust: svg('<rect x="5" y="8" width="11" height="5" rx="2"/><path d="M16 9.5l3-3.5"/><path d="M18.5 4.5a2.2 2.2 0 0 1 2.5 2.5"/><circle cx="6.5" cy="16.5" r="2"/><circle cx="11" cy="16.5" r="2"/><circle cx="15.5" cy="16.5" r="2"/>'),
  kelp: svg('<ellipse cx="11.5" cy="14" rx="8" ry="4.5"/><path d="M10 9.6V6h3.5"/><circle cx="9" cy="14" r="1.3"/><path d="M19.5 12l2-1.5M19.5 16l2 1.5"/>'),
  lantern: svg('<circle cx="7" cy="16" r="3.8"/><path d="M10 13.5h8M9 12a5 5 0 0 1 8.5-2.5L18 13.5"/><path d="M18 14l3 3"/>'),
  hearthmoor: svg('<path d="M4 8.5h12v6.5H4z"/><path d="M16 12h5"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="13.5" cy="17.5" r="2.5"/>'),
  oasis: svg('<path d="M4.5 16.5V12.5a2 2 0 0 1 2-2h1a2.5 2.5 0 0 1 4.8 0h1.200a2 2 0 0 1 2 2"/><path d="M15.5 11.500l2-4.200c.3-.6.9-.8 1.5-.6l1.8.6c.4.1.6.5.5.9l-.2.6c-.1.4-.5.6-.9.600h-1.4"/><path d="M7 16.500V20.500M10 16.500V20.500M13 16.500V20.500M15.5 13.500V20.5"/>'),
  frostfjord: svg('<path d="M3 17.500h15a3 3 0 0 0 3-3"/><path d="M6 17.500V12h10l1.5 5.5"/><path d="M8.5 12V9.500h5.500V12"/>'),
  cloudrest: svg('<ellipse cx="12" cy="9" rx="9" ry="4.8"/><path d="M5 12.500l-2.2 2.500M5 6L2.8 4"/><rect x="9" y="15" width="6" height="3.2" rx="1.4"/><path d="M10.5 13.600V15M13.5 13.600V15"/>'),
  wildwood: svg('<ellipse cx="12" cy="15.5" rx="4.2" ry="3.6"/><circle cx="6.5" cy="10.5" r="1.7"/><circle cx="10" cy="6.8" r="1.7"/><circle cx="14" cy="6.8" r="1.7"/><circle cx="17.5" cy="10.5" r="1.7"/>'),
};

const playable = (id: string) => worldAccess(id) === 'playable';
const artUrl = (w: World, big = false) => BASE + (big ? art2x(w.art) : w.art);
const img = (w: World, big = false) => el('img', { src: big ? artUrl(w, true) : artUrl(w), srcset: big ? '' : `${artUrl(w)} 1x, ${artUrl(w, true)} 2x`, alt: '', width: 480, height: 270, decoding: 'async', draggable: false });
const ribbon = (w: World) => el('span', { className: `ribbon ${playable(w.id) ? 'free' : 'soon'}`, textContent: playable(w.id) ? 'Free' : 'Coming soon' });

/** Music preview (R9-WP-07): a few seconds of the world's registry track at low volume, only while the Music toggle is on and scaled by the Music slider; stops when the card loses the selection. */
class Preview {
  private audio: HTMLAudioElement | null = null;
  private wait = 0;
  private fade = 0;
  private stopAt = 0;
  /** After a short pause (so tabbing past a card or a click that starts the game stays silent) play `w`'s track. */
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

let detail: { root: HTMLElement; opener: Element | null } | null = null;
const nav = new SheetHistory(history, () => { detail?.root.remove(); document.getElementById('worlds')?.removeAttribute('inert'); (detail?.opener as HTMLElement | null)?.focus?.(); detail = null; });
window.addEventListener('popstate', () => nav.popped());
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.isOpen) { e.preventDefault(); e.stopPropagation(); nav.close(); } }, true);

/** The detail sheet of a world that cannot be entered yet (R9-WP-03): larger art, pitch, three highlights, a Coming soon label and Close; no play button. Closes by Close, Escape, a tap outside and the back gesture. */
export function showDetail(id: WorldId): void {
  const w = WORLDS.find((x) => x.id === id);
  if (!w || nav.isOpen) return;
  style();
  const close = el('button', { id: 'wclose', type: 'button', className: 'go', textContent: 'Close', onclick: () => nav.close() });
  const sheet = el('div', { className: 'sheet' },
    el('span', { className: 'art' }, img(w, true), ribbon(w)),
    el('div', { className: 'body' },
      el('span', { className: 'row' }, el('span', { className: 'name', textContent: w.name }), el('span', { className: 'veh', innerHTML: VEHICLE[w.id as PickerId] })),
      el('span', { className: 'pitch full', textContent: w.pitch }),
      el('ul', {}, ...w.highlights.map((h) => el('li', { textContent: h }))),
      el('span', { className: 'soonlabel', textContent: 'Coming soon' }),
      el('div', { className: 'foot' }, close)));
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  sheet.setAttribute('aria-label', w.name);
  const root = el('div', { id: 'wdetail', className: 'pw' }, sheet);
  root.addEventListener('pointerdown', (e) => { if (e.target === root) nav.close(); });
  root.addEventListener('keydown', (e) => { if (e.key === 'Tab') { e.preventDefault(); close.focus(); } });
  detail = { root, opener: document.activeElement };
  document.getElementById('worlds')?.setAttribute('inert', '');
  document.body.appendChild(root);
  nav.show(id);
  close.focus();
}

export interface IntroResult {
  /** The world the player chose. */
  id: WorldId;
  /** The game is up: fade the picker away. */
  done: () => void;
}

/**
 * The start of a page (R9-WP-05): the picker (under the splash when `full`), resolved with the chosen playable world once the player plays or continues. The picker stays up, showing the busy
 * button, until `done()` is called after the game has built its scene. A coming soon card opens its detail sheet instead.
 */
export async function runIntro(mode: 'picker' | 'full'): Promise<IntroResult> {
  style();
  const returning = isReturning((() => { try { return localStorage; } catch { return null; } })(), savedWorld());
  const last = lastWorld(savedWorld(), playable);
  const preview = new Preview();
  const cards = PICKER_WORLDS.map((w) => {
    const b = el('button', { type: 'button', className: 'card' },
      el('span', { className: 'art' }, img(w), ribbon(w)),
      el('span', { className: 'body' },
        el('span', { className: 'row' }, el('span', { className: 'name', textContent: w.name }), el('span', { className: 'veh', innerHTML: VEHICLE[w.id as PickerId], title: '' })),
        el('span', { className: 'pitch', textContent: w.pitch, title: w.pitch })));
    return b;
  });
  const list = el('ul', {}, ...cards.map((c) => el('li', {}, c)));
  list.setAttribute('role', 'list');
  const dots = el('div', { className: 'dots', ariaHidden: 'true' }, ...PICKER_WORLDS.map(() => el('i'))); // (position indicator only: a swipe or the arrow keys move; a dot is no 44 px target)
  const go = el('button', { type: 'button', className: 'go' });
  const mark = el('span', { className: 'mark' });
  mark.innerHTML = LAMP;
  const root = el('div', { id: 'worlds', className: 'pw' },
    el('header', {}, mark, el('span', { className: 'txt' }, el('h1', { textContent: 'Porchlight' }), el('p', { textContent: 'Choose a world' }))),
    el('main', {}, list, dots),
    el('footer', {}, go));
  root.setAttribute('role', 'region');
  root.setAttribute('aria-label', 'Choose a world');
  document.body.appendChild(root);

  let at = Math.max(0, PICKER_WORLDS.findIndex((w) => w.id === last)), settle = 0;
  const label = (i: number) => (playable(PICKER_WORLDS[i]!.id) ? (returning && PICKER_WORLDS[i]!.id === last ? 'Continue' : 'Play') : 'About this world');
  function select(i: number, o: { focus?: boolean; scroll?: boolean; preview?: boolean } = {}): void {
    i = Math.max(0, Math.min(PICKER_WORLDS.length - 1, i));
    const changed = i !== at;
    at = i;
    cards.forEach((c, k) => { c.tabIndex = k === i ? 0 : -1; c.setAttribute('aria-current', String(k === i)); });
    [...dots.children].forEach((d, k) => d.setAttribute('aria-current', String(k === i)));
    go.textContent = label(i);
    go.classList.toggle('quiet', !playable(PICKER_WORLDS[i]!.id));
    if (o.focus) cards[i]!.focus();
    if (o.scroll !== false && (o.focus || changed)) cards[i]!.parentElement!.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    if (changed && o.preview !== false) preview.queue(PICKER_WORLDS[i]!);
  }
  select(at, { preview: false, scroll: false });
  requestAnimationFrame(() => { cards[at]!.parentElement!.scrollIntoView({ inline: 'center', block: 'nearest' }); }); // (phone: the last world starts centred)

  // A swipe on the phone settles on a card: that card is the selection.
  list.addEventListener('scroll', () => {
    if (list.scrollWidth <= list.clientWidth + 1) return;
    window.clearTimeout(settle);
    settle = window.setTimeout(() => {
      const mid = list.getBoundingClientRect().left + list.clientWidth / 2;
      let best = at, bd = 1e9;
      cards.forEach((c, k) => { const r = c.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - mid); if (d < bd) { bd = d; best = k; } });
      if (best !== at) select(best, { scroll: false });
    }, 120);
  }, { passive: true });

  return new Promise<IntroResult>((resolve) => {
    const finish = (id: WorldId) => {
      preview.stop(true);
      saveWorld(id);
      const u = new URL(location.href);
      for (const k of ['world', 'picker', 'intro']) u.searchParams.delete(k);
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
      root.classList.add('busy');
      go.textContent = 'Opening…';
      // two frames, so "Opening…" is painted before the game's long build blocks the page
      requestAnimationFrame(() => requestAnimationFrame(() => resolve({ id, done: () => { root.classList.add('gone'); window.setTimeout(() => root.remove(), 400); } })));
    };
    const activate = (i: number) => { const w = PICKER_WORLDS[i]!; if (playable(w.id)) finish(w.id); else showDetail(w.id); };
    cards.forEach((c, i) => {
      c.addEventListener('focus', () => select(i, { scroll: false }));
      c.addEventListener('click', () => { select(i, { scroll: false, preview: false }); activate(i); });
    });
    go.addEventListener('click', () => activate(at));
    list.addEventListener('keydown', (e) => {
      const cols = getComputedStyle(list).display === 'grid' ? getComputedStyle(list).gridTemplateColumns.split(' ').length : 1;
      const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowDown' && cols > 1 ? cols : e.key === 'ArrowUp' && cols > 1 ? -cols : e.key === 'Home' ? -99 : e.key === 'End' ? 99 : 0;
      if (!step) return;
      e.preventDefault();
      select(Math.abs(step) === 99 ? (step < 0 ? 0 : PICKER_WORLDS.length - 1) : at + step, { focus: true });
    });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') preview.stop(true); });
    if (mode === 'full') void showSplash().then(() => cards[at]!.focus({ preventScroll: true }));
    else cards[at]!.focus({ preventScroll: true });
  });
}
