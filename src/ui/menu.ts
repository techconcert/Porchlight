// The island menu (R8 #98): a hamburger button in the top-right row that drops a menu down under it, one row per feature (icon and label). Replaces the separate pills; keepsake rows still open their own sheet or panel.
import { theme } from '../theme';
import { addCss, el, uiVars } from './sheet';

const css = `
#morebtn { display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; padding: 0; border: 0; border-radius: 999px; background: color-mix(in srgb, var(--paper) 82%, transparent); backdrop-filter: blur(6px); box-shadow: 0 2px 10px rgb(60 40 20 / 18%); color: var(--ink); cursor: pointer; touch-action: manipulation; }
#morebtn[aria-expanded="true"] { background: var(--ember); }
#morebtn svg { display: block; width: 20px; height: 20px; }
#menu { position: fixed; z-index: 6; display: flex; flex-direction: column; gap: 2px; box-sizing: border-box; min-width: 200px; max-width: calc(100vw - 24px); padding: 6px; border-radius: 22px; background: color-mix(in srgb, var(--paper) 92%, transparent); backdrop-filter: blur(6px); box-shadow: 0 2px 10px rgb(60 40 20 / 18%); color: var(--ink); font: 600 13px/1.2 system-ui, sans-serif; user-select: none; -webkit-user-select: none; transform-origin: top right; opacity: 0; transform: scale(0.9); visibility: hidden; pointer-events: none; transition: opacity .15s ease-out, transform .15s ease-out, visibility 0s .15s; }
#menu.open { opacity: 1; transform: none; visibility: visible; pointer-events: auto; transition-delay: 0s; }
#menu button { display: flex; align-items: center; gap: 12px; min-height: 44px; padding: 0 14px 0 12px; border: 0; border-radius: 16px; background: transparent; color: var(--ink); font: inherit; text-align: left; cursor: pointer; touch-action: manipulation; }
#menu button svg { flex: none; display: block; width: 22px; height: 22px; }
#menu button:hover { background: color-mix(in srgb, var(--ink) 9%, transparent); }
#menu button[aria-pressed="true"] { background: var(--danger); color: var(--paper); }
#morebtn:focus-visible, #menu button:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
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
  };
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
    if (on) {
      disarm();
      paint();
      const r = b.getBoundingClientRect();
      menu.style.top = `${r.bottom + 8}px`;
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
  menu.append(...rows.map((r) => r.row));
  b.addEventListener('click', () => set(!isOpen));
  window.addEventListener('pointerdown', (e) => { if (isOpen && !menu.contains(e.target as Node) && !b.contains(e.target as Node)) set(false); }, { capture: true });
  window.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.key === 'Escape') return set(false, true);
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const list = rows.map((r) => r.row), at = list.indexOf(document.activeElement as HTMLButtonElement);
    list[(at + (e.key === 'ArrowDown' ? 1 : list.length - 1)) % list.length]!.focus();
  });
  parent.appendChild(b);
  document.body.appendChild(menu);
}
