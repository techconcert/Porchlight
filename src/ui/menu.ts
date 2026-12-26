// The island menu (R8 #98): a hamburger button in the top-right row that drops a menu down under it, one row per feature (icon and label). Replaces the separate pills; keepsake rows still open their own sheet or panel.
import { theme } from '../theme';
import { addCss, el, uiVars } from './sheet';
import { backStack } from './back';
import { dismissals } from '../input/gesture';

const css = `
#morebtn { display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; padding: 0; border: 0; border-radius: 999px; background: color-mix(in srgb, var(--paper) 82%, transparent); backdrop-filter: blur(6px); box-shadow: 0 2px 10px rgb(60 40 20 / 18%); color: var(--ink); cursor: pointer; touch-action: manipulation; }
#morebtn[aria-expanded="true"] { background: var(--ember); }
#morebtn svg { display: block; width: 20px; height: 20px; }
#menu { position: fixed; z-index: 6; display: flex; flex-direction: column; gap: 2px; box-sizing: border-box; min-width: 220px; max-width: calc(100vw - 24px); padding: 6px; border-radius: 22px; background: color-mix(in srgb, var(--paper) 92%, transparent); backdrop-filter: blur(6px); box-shadow: 0 2px 10px rgb(60 40 20 / 18%); color: var(--ink); font: 600 13px/1.2 system-ui, sans-serif; user-select: none; -webkit-user-select: none; max-height: calc(100dvh - 64px); overflow-y: auto; overscroll-behavior: contain; transform-origin: top right; opacity: 0; transform: scale(0.9); visibility: hidden; pointer-events: none; transition: opacity .15s ease-out, transform .15s ease-out, visibility 0s .15s; }
#menu.open { opacity: 1; transform: none; visibility: visible; pointer-events: auto; transition-delay: 0s; }
#menu button { display: flex; align-items: center; gap: 12px; min-height: 44px; padding: 0 14px 0 12px; border: 0; border-radius: 16px; background: transparent; color: var(--ink); font: inherit; text-align: left; cursor: pointer; touch-action: manipulation; }
#menu button svg { flex: none; display: block; width: 22px; height: 22px; }
#menu button:hover { background: color-mix(in srgb, var(--ink) 9%, transparent); }
#menu button[aria-pressed="true"] { background: var(--danger); color: var(--paper); }
#morebtn:focus-visible, #menu button:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
#menu .vol { display: flex; align-items: center; height: 30px; margin: -10px 14px 0 46px; }
#menu .vol.off { opacity: .45; }
#menu .vol input { flex: 1; min-width: 0; height: 44px; margin: -7px 0; background: transparent; cursor: pointer; touch-action: manipulation; -webkit-appearance: none; appearance: none; accent-color: var(--ember); }
#menu .vol input::-webkit-slider-runnable-track { height: 8px; border-radius: 999px; background: color-mix(in srgb, var(--ink) 18%, transparent); }
#menu .vol input::-moz-range-track { height: 8px; border-radius: 999px; background: color-mix(in srgb, var(--ink) 18%, transparent); }
#menu .vol input::-webkit-slider-thumb { -webkit-appearance: none; width: 22px; height: 22px; margin-top: -7px; border: 2px solid var(--paper); border-radius: 50%; background: var(--ember); box-shadow: 0 1px 4px rgb(60 40 20 / 35%); }
#menu .vol input::-moz-range-thumb { width: 18px; height: 18px; border: 2px solid var(--paper); border-radius: 50%; background: var(--ember); box-shadow: 0 1px 4px rgb(60 40 20 / 35%); }
#menu .vol input:focus-visible { outline: 2px solid var(--ink); outline-offset: -2px; border-radius: 12px; }
body.photo #menu { display: none; }
@media (prefers-reduced-motion: reduce) { #menu { transition: none; transform: none; } }
`;

const CONFIRM_MS = 3000;

export interface MenuItem {
  id: string;
  label: () => string;
  /** Inline svg (the theme's own); a function for rows whose picture follows a state. */
  icon: string | (() => string);
  run: () => void;
  /** Stay open after the tap (the row repaints), e.g. the sound toggle. */
  keepOpen?: boolean;
  /** An inline volume slider under the row (R8 #101): 0..1, dimmed while `enabled` is false; moving it never closes the menu. */
  slider?: { label: () => string; get: () => number; set: (v: number) => void; enabled: () => boolean };
  /** Two-step: the first tap arms the row ("Sure? Tap again"), a second within 3 s runs it. */
  confirm?: boolean;
}

export function createMenu(parent: HTMLElement, items: MenuItem[]): void {
  addCss(css);
  const m = theme().keeps.menu;
  const b = el('button', { id: 'morebtn', type: 'button', title: m.label, ariaLabel: m.label });
  b.innerHTML = m.icon; // (the theme's own svg)
  b.setAttribute('aria-haspopup', 'menu');
  b.setAttribute('aria-expanded', 'false');
  b.setAttribute('aria-controls', 'menu');
  const menu = el('div', { id: 'menu' });
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', m.label);
  uiVars(b); uiVars(menu);
  let isOpen = false, armed: { row: HTMLButtonElement; timer: number } | null = null;

  const rows = items.map((it) => {
    const row = el('button', { type: 'button', id: `menu-${it.id}` });
    row.setAttribute('role', 'menuitem');
    row.dataset.item = it.id;
    return { it, row };
  });
  const paint = () => {
    for (const { it, row } of rows) {
      if (armed?.row === row) continue;
      row.innerHTML = typeof it.icon === 'function' ? it.icon() : it.icon;
      row.append(el('span', { textContent: it.label() }));
    }
    for (const { sl, wrap, input } of sliders) { input.value = String(Math.round(sl.get() * 100)); input.setAttribute('aria-label', sl.label()); wrap.classList.toggle('off', !sl.enabled()); }
  };
  const sliders = rows.flatMap(({ it }) => {
    if (!it.slider) return [];
    const sl = it.slider, wrap = el('div', { className: 'vol' }), input = el('input', { type: 'range', id: `menu-${it.id}-vol`, min: '0', max: '100', step: '1' });
    input.addEventListener('input', () => sl.set(Number(input.value) / 100));
    wrap.append(input);
    return [{ sl, wrap, input }];
  });
  const disarm = () => {
    if (!armed) return;
    window.clearTimeout(armed.timer);
    armed.row.setAttribute('aria-pressed', 'false');
    armed = null;
    paint();
  };
  const set = (on: boolean, focusBack = false) => {
    isOpen = on;
    b.setAttribute('aria-expanded', String(on));
    menu.classList.toggle('open', on);
    if (on) backStack().open('menu', () => set(false));
    else backStack().closed('menu');
    if (on) {
      disarm();
      paint();
      const r = b.getBoundingClientRect();
      menu.style.top = `${r.bottom + 8}px`;
      menu.style.maxHeight = `calc(100dvh - ${r.bottom + 8}px - 16px)`;
      menu.style.right = `${Math.max(12, innerWidth - r.right)}px`;
      rows[0]?.row.focus();
    } else {
      disarm();
      if (focusBack) b.focus();
    }
  };
  for (const { it, row } of rows) {
    row.addEventListener('click', () => {
      if (it.confirm) {
        if (armed?.row !== row) {
          disarm();
          row.lastElementChild!.textContent = theme().text.confirm;
          row.setAttribute('aria-pressed', 'true');
          armed = { row, timer: window.setTimeout(disarm, CONFIRM_MS) };
          return;
        }
        disarm();
      }
      if (it.keepOpen) { it.run(); paint(); return; }
      set(false);
      it.run();
    });
  }
  menu.append(...rows.flatMap((r) => [r.row, ...sliders.filter((s) => s.sl === r.it.slider).map((s) => s.wrap)]));
  b.addEventListener('click', () => set(!isOpen));
  window.addEventListener('pointerdown', (e) => { if (isOpen && !menu.contains(e.target as Node) && !b.contains(e.target as Node)) { dismissals.add(e); set(false); } }, { capture: true });
  window.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.key === 'Escape') return set(false, true);
    if (document.activeElement instanceof HTMLInputElement) return; // (a slider keeps its arrow keys)
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const list = rows.map((r) => r.row), at = list.indexOf(document.activeElement as HTMLButtonElement);
    list[(at + (e.key === 'ArrowDown' ? 1 : list.length - 1)) % list.length]!.focus();
  });
  parent.appendChild(b);
  document.body.appendChild(menu);
}
