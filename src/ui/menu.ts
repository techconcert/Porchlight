// The island menu (R7): one top-right button for the keepsake features, so the row does not grow with each of them.
import { theme } from '../theme';
import { addCss, button, el, openSheet, uiVars } from './sheet';

const css = `
#morebtn { display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; padding: 0; border: 0; border-radius: 999px; background: color-mix(in srgb, var(--paper) 82%, transparent); backdrop-filter: blur(6px); box-shadow: 0 2px 10px rgb(60 40 20 / 18%); color: var(--ink); cursor: pointer; touch-action: manipulation; }
#morebtn svg { display: block; width: 20px; height: 20px; }
#morebtn:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
#sheet .menu { display: flex; flex-direction: column; gap: 6px; }
#sheet .menu button { min-height: 44px; text-align: left; }
`;

export interface MenuItem { label: () => string; run: () => void }

export function createMenu(parent: HTMLElement, items: MenuItem[]): void {
  addCss(css);
  const m = theme().keeps.menu;
  const b = el('button', { id: 'morebtn', type: 'button', title: m.label, ariaLabel: m.label });
  b.innerHTML = m.icon; // (the theme's own svg)
  uiVars(b);
  b.addEventListener('click', () => {
    openSheet(m.label, m.close).append(el('div', { className: 'menu' }, ...items.map((i) => button(i.label(), i.run))));
  });
  parent.appendChild(b);
}
