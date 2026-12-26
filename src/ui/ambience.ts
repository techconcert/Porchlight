import { theme } from '../theme';
import { backStack } from './back';
import { dismissals } from '../input/gesture';
import { readStore, writeStore } from '../storage';
import { WEATHER_PICKS, type WeatherPick } from '../town/weather';
import { SEASON_PICKS, type SeasonPick } from '../town/season';

const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
const CSS = `#skypanel { position: fixed; right: 12px; display: grid; gap: 6px; max-width: calc(100vw - 24px); padding: 10px; border-radius: 22px; background: color-mix(in srgb, var(--paper) 92%, transparent); backdrop-filter: blur(6px); box-shadow: 0 2px 10px rgb(60 40 20 / 18%); color: var(--ink); font: 600 13px/1 system-ui, sans-serif; user-select: none; -webkit-user-select: none; z-index: 5; }
#skypanel[hidden] { display: none; }
#skypanel div { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 2px; }
#skypanel button.x { justify-self: end; min-width: 44px; min-height: 44px; margin: -4px; font-size: 24px; font-weight: 400; }
#skypanel b { margin: 0 auto 0 6px; padding-right: 10px; }
#skypanel button { min-height: 40px; padding: 0 12px; border: 0; border-radius: 999px; background: transparent; color: var(--ink); font: inherit; cursor: pointer; touch-action: manipulation; }
#skypanel button[aria-pressed="true"] { background: var(--ember); }
#skypanel button:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }`;

const KEY = 'porchlight.weather', SEASON_KEY = 'porchlight.season';
const stored = <T extends string>(key: string, ids: readonly T[]): T => { const s = readStore(key) as T | null; return s && ids.includes(s) ? s : ids[0]!; };

/** The weather and season panel (opened from the island menu, R8 #98) with the weather and season choices, kept in localStorage (default Auto: mostly clear, starting in summer). */
export function createSkyPanel(parent: HTMLElement) {
  const a = theme().ambience.text;
  const anchor = parent;
  const picks = { weather: stored<WeatherPick>(KEY, WEATHER_PICKS), season: stored<SeasonPick>(SEASON_KEY, SEASON_PICKS) };
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const panel = document.createElement('div');
  panel.setAttribute('aria-label', a.button);
  panel.id = 'skypanel'; panel.hidden = true;
  for (const el of [panel]) { el.style.setProperty('--ink', hex(theme().palette.ui)); el.style.setProperty('--paper', hex(theme().palette.uiBg)); el.style.setProperty('--ember', hex(theme().palette.hover)); }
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
  row(a.weather, WEATHER_PICKS, a.weathers, () => picks.weather, (v) => { picks.weather = v; writeStore(KEY, v); });
  row(a.season, SEASON_PICKS, a.seasons, () => picks.season, (v) => { picks.season = v; writeStore(SEASON_KEY, v); });
  const open = (on: boolean) => {
    panel.hidden = !on;
    if (on) backStack().open('sky', () => open(false));
    else backStack().closed('sky');
    if (on) panel.style.top = `${anchor.getBoundingClientRect().bottom + 8}px`;
  };
  const close = document.createElement('button');
  close.type = 'button'; close.textContent = '×'; close.className = 'x';
  close.setAttribute('aria-label', theme().keeps.menu.close);
  close.addEventListener('click', () => open(false));
  panel.prepend(close);
  panel.hidden = true;
  window.addEventListener('pointerdown', (e) => { if (!panel.hidden && !panel.contains(e.target as Node)) { dismissals.add(e); open(false); } }, { capture: true });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') open(false); });
  document.body.appendChild(panel);
  return { picks, toggle: () => open(!!panel.hidden), label: a.button };
}
