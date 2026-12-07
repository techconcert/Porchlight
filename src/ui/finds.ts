// Beach finds UI (R7 #81): a round button top right, the collection panel and a short note when something is found.
import { theme } from '../theme';
import { KEEP_KINDS, FIND_KINDS, type KeepKind } from '../theme/finds';
import type { Collection } from '../town/finds';
import { addCss, el, openSheet, uiVars } from './sheet';

const NOTE_MS = 3200;
const css = `
#findsbtn { display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; padding: 0; border: 0; border-radius: 999px; background: color-mix(in srgb, var(--paper) 82%, transparent); backdrop-filter: blur(6px); box-shadow: 0 2px 10px rgb(60 40 20 / 18%); color: var(--ink); cursor: pointer; touch-action: manipulation; }
#findsbtn:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
#note { position: fixed; z-index: 2; left: 50%; top: 68px; transform: translateX(-50%); width: max-content; max-width: calc(100vw - 32px); box-sizing: border-box; padding: 10px 18px; border-radius: 999px; background: color-mix(in srgb, var(--paper) 92%, transparent); box-shadow: 0 2px 10px rgb(60 40 20 / 18%); color: var(--ink); font: 600 13px/1.3 system-ui, sans-serif; text-align: center; pointer-events: none; opacity: 0; transition: opacity .4s; }
#sheet dl.finds { display: grid; grid-template-columns: 1fr auto; gap: 2px 12px; margin: 0; }
#sheet dl.finds dt, #sheet dl.finds dd { margin: 0; padding: 7px 0; border-bottom: 1px solid color-mix(in srgb, var(--ink) 12%, transparent); }
#sheet dl.finds dd { text-align: right; font-variant-numeric: tabular-nums; }
#sheet dl.finds .none { opacity: 0.45; font-weight: 500; }
body.photo #note { display: none; }
`;

/** A calm note near the top of the screen that fades by itself (shared by the finds and the ferry). */
let noteEl: HTMLElement | null = null, noteTimer = 0;
export function showNote(text: string): void {
  if (!noteEl) {
    addCss(css);
    noteEl = el('div', { id: 'note' });
    noteEl.setAttribute('role', 'status');
    uiVars(noteEl);
    document.body.appendChild(noteEl);
  }
  noteEl.textContent = text;
  noteEl.style.opacity = '1';
  window.clearTimeout(noteTimer);
  noteTimer = window.setTimeout(() => { noteEl!.style.opacity = '0'; }, NOTE_MS);
}

export function createFindsButton(parent: HTMLElement, collection: () => Collection): HTMLButtonElement {
  const t = theme().finds.text;
  addCss(css);
  const b = el('button', { id: 'findsbtn', type: 'button', title: t.button.hint, ariaLabel: t.button.hint });
  b.innerHTML = t.button.icon;
  uiVars(b);
  b.addEventListener('click', () => {
    const c = collection(), list = el('dl', { className: 'finds' });
    for (const k of KEEP_KINDS) {
      const n = c[k], value = !n ? t.notYet : (FIND_KINDS as readonly KeepKind[]).includes(k) ? String(n) : t.seen;
      list.append(el('dt', { className: n ? '' : 'none', textContent: t.names[k] }), el('dd', { className: n ? '' : 'none', textContent: value }));
    }
    openSheet(t.title, t.close).append(list, el('p', { textContent: t.hint }));
  });
  parent.appendChild(b);
  return b;
}
