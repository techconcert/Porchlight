import { theme } from '../theme';
import { WEATHER_PICKS, type WeatherPick } from '../town/weather';
import { SEASON_PICKS, type SeasonPick } from '../town/season';

const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
const ICON = '<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 17.5h9a3.7 3.7 0 0 0 .3-7.4A5.4 5.4 0 0 0 7 9.8 3.9 3.9 0 0 0 8 17.5z"/><path d="M9 20l-.6 1.5M13 20l-.6 1.5M17 20l-.6 1.5"/></svg>';
const CSS = `#sky { display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; padding: 0; border: 0; border-radius: 999px; background: color-mix(in srgb, var(--paper) 82%, transparent); backdrop-filter: blur(6px); box-shadow: 0 2px 10px rgb(60 40 20 / 18%); color: var(--ink); cursor: pointer; touch-action: manipulation; }
#sky[aria-expanded="true"] { background: var(--ember); }
#skypanel { position: fixed; right: 12px; display: grid; gap: 6px; max-width: calc(100vw - 24px); padding: 10px; border-radius: 22px; background: color-mix(in srgb, var(--paper) 92%, transparent); backdrop-filter: blur(6px); box-shadow: 0 2px 10px rgb(60 40 20 / 18%); color: var(--ink); font: 600 13px/1 system-ui, sans-serif; user-select: none; -webkit-user-select: none; z-index: 5; }
#skypanel[hidden] { display: none; }
#skypanel div { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 2px; }
#skypanel b { margin: 0 auto 0 6px; padding-right: 10px; }
#skypanel button { min-height: 40px; padding: 0 12px; border: 0; border-radius: 999px; background: transparent; color: var(--ink); font: inherit; cursor: pointer; touch-action: manipulation; }
#skypanel button[aria-pressed="true"] { background: var(--ember); }
#sky:focus-visible, #skypanel button:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }`;

const KEY = 'porchlight.weather', SEASON_KEY = 'porchlight.season';
const stored = <T extends string>(key: string, ids: readonly T[]): T => { const s = localStorage.getItem(key) as T | null; return s && ids.includes(s) ? s : ids[0]!; };

/** One small pill in the top-right row that opens the weather and season choices, kept in localStorage (default Auto: mostly clear, starting in summer). */
export function createSkyPanel(parent: HTMLElement) {
  const a = theme().ambience.text;
  const picks = { weather: stored<WeatherPick>(KEY, WEATHER_PICKS), season: stored<SeasonPick>(SEASON_KEY, SEASON_PICKS) };
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const button = document.createElement('button'), panel = document.createElement('div');
  button.id = 'sky'; button.type = 'button'; button.innerHTML = ICON; button.title = a.button; button.setAttribute('aria-label', a.button);
  panel.id = 'skypanel'; panel.hidden = true;
  for (const el of [button, panel]) { el.style.setProperty('--ink', hex(theme().palette.ui)); el.style.setProperty('--paper', hex(theme().palette.uiBg)); el.style.setProperty('--ember', hex(theme().palette.hover)); }
  const row = <T extends string>(label: string, ids: readonly T[], names: Record<T, string>, get: () => T, set: (v: T) => void) => {
    const r = document.createElement('div'), b = document.createElement('b');
    b.textContent = label; r.appendChild(b);
    const buttons = ids.map((id) => {
      const c = document.createElement('button');
      c.type = 'button'; c.textContent = names[id]; c.dataset.pick = id;
      c.addEventListener('click', () => { set(id); paint(); });
      r.appendChild(c);
      return c;
    });
    const paint = () => buttons.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.pick === get())));
    paint();
    panel.appendChild(r);
  };
  row(a.weather, WEATHER_PICKS, a.weathers, () => picks.weather, (v) => { picks.weather = v; localStorage.setItem(KEY, v); });
  row(a.season, SEASON_PICKS, a.seasons, () => picks.season, (v) => { picks.season = v; localStorage.setItem(SEASON_KEY, v); });
  const open = (on: boolean) => {
    panel.hidden = !on; button.setAttribute('aria-expanded', String(on));
    if (on) panel.style.top = `${parent.getBoundingClientRect().bottom + 8}px`;
  };
  open(false);
  button.addEventListener('click', () => open(!!panel.hidden));
  window.addEventListener('pointerdown', (e) => { if (!panel.hidden && !panel.contains(e.target as Node) && !button.contains(e.target as Node)) open(false); }, { capture: true });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') open(false); });
  parent.appendChild(button);
  document.body.appendChild(panel);
  return { picks };
}
