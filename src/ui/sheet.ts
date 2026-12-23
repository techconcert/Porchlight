// The one small panel of the keepsake features (names, island codes, memory book): a rounded card in the toolbar's look, one open at a time.
import { theme } from '../theme';
import { backStack } from './back';

const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');

/** The look of the pills as CSS variables (--ink, --paper, --ember, --danger). */
export function uiVars(el: HTMLElement): void {
  const p = theme().palette;
  el.style.setProperty('--ink', hex(p.ui));
  el.style.setProperty('--paper', hex(p.uiBg));
  el.style.setProperty('--ember', hex(p.hover));
  el.style.setProperty('--danger', hex(p.danger));
}

export function addCss(css: string): void {
  const s = document.createElement('style');
  s.textContent = css;
  document.head.appendChild(s);
}

/** An element with text (always set as text, never HTML) and children. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
}
export const button = (label: string, onClick: () => void, props: Partial<HTMLButtonElement> = {}) => el('button', { type: 'button', textContent: label, onclick: onClick, ...props });

const css = `
#sheet { position: fixed; z-index: 3; left: 50%; top: calc(50% - var(--kb, 0px) / 2); transform: translate(-50%, -50%); box-sizing: border-box; width: min(360px, calc(100vw - 24px)); max-height: calc(100dvh - 32px - var(--kb, 0px)); overflow: auto; overscroll-behavior: contain; padding: 12px 16px 16px; border-radius: 26px; background: color-mix(in srgb, var(--paper) 94%, transparent); backdrop-filter: blur(8px); box-shadow: 0 6px 28px rgb(60 40 20 / 28%); color: var(--ink); font: 600 13px/1.35 system-ui, sans-serif; }
#sheet header { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; font-size: 15px; }
#sheet header button { width: 40px; height: 40px; padding: 0; background: transparent; font: 400 24px/1 system-ui, sans-serif; }
#sheet button { min-height: 40px; padding: 0 14px; border: 0; border-radius: 999px; background: color-mix(in srgb, var(--ink) 9%, transparent); color: var(--ink); font: inherit; cursor: pointer; touch-action: manipulation; }
#sheet button[aria-pressed="true"] { background: var(--ember); }
#sheet button.go { background: var(--ink); color: var(--paper); }
#sheet button.go[aria-pressed="true"] { background: var(--danger); }
#sheet button:disabled { opacity: 0.4; cursor: default; }
#sheet button:focus-visible, #sheet input:focus-visible, #sheet textarea:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
#sheet input, #sheet textarea { box-sizing: border-box; width: 100%; min-height: 40px; padding: 0 14px; border: 1px solid color-mix(in srgb, var(--ink) 25%, transparent); border-radius: 20px; background: color-mix(in srgb, var(--paper) 60%, white); color: var(--ink); font: 14px/1.3 system-ui, sans-serif; }
#sheet textarea { padding: 10px 14px; resize: none; word-break: break-all; font-size: 11px; }
#sheet .row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 8px; }
#sheet h4 { margin: 10px 0 0; font-size: 12px; opacity: 0.75; }
#sheet p { margin: 8px 0 0; font-weight: 500; }
body.photo #sheet { display: none; }
`;

let open: HTMLElement | null = null, onShut: (() => void) | null = null, styled = false;

export function closeSheet(): void {
  open?.remove();
  open = null;
  const f = onShut;
  onShut = null;
  backStack().closed('sheet');
  f?.();
}

/** Show a panel with `title` over the town and return its body. Replaces any open one. */
export function openSheet(title: string, closeLabel: string, shut?: () => void): HTMLElement {
  if (!styled) {
    styled = true;
    addCss(css);
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });
  }
  closeSheet();
  const body = el('div'), root = el('div', { id: 'sheet' }, el('header', {}, title, button('×', closeSheet, { title: closeLabel, ariaLabel: closeLabel })), body);
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', title);
  uiVars(root);
  root.addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); }); // (typing never reaches the tool keys)
  document.body.appendChild(root);
  open = root;
  backStack().open('sheet', closeSheet);
  onShut = shut ?? null;
  return body;
}
