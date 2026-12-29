// Beach finds UI (R7 #81): the collection panel and a short note when something is found.
import { theme } from '../theme';
import { KEEP_KINDS, FIND_KINDS, type KeepKind } from '../theme/finds';
import type { Collection } from '../town/finds';
import { floating } from './layout';
import { addCss, el, openSheet, uiVars } from './sheet';

const NOTE_MS = 3200;
const css = `
#note { position: fixed; z-index: 2; left: 50%; top: 68px; transform: translateX(-50%); width: max-content; max-width: calc(100vw - 32px); box-sizing: border-box; padding: 10px 18px; border-radius: 999px; background: color-mix(in srgb, var(--paper) 92%, transparent); box-shadow: 0 2px 10px rgb(60 40 20 / 18%); color: var(--ink); font: 600 13px/1.3 system-ui, sans-serif; text-align: center; pointer-events: none; opacity: 0; transition: opacity .4s; }
#sheet dl.finds { display: grid; grid-template-columns: 1fr auto; gap: 2px 12px; margin: 0; }
#sheet dl.finds dt, #sheet dl.finds dd { margin: 0; padding: 7px 0; border-bottom: 1px solid color-mix(in srgb, var(--ink) 12%, transparent); }
#sheet dl.finds dd { text-align: right; font-variant-numeric: tabular-nums; }
#sheet dl.finds .none { opacity: 0.45; font-weight: 500; }
body.photo #note { display: none; }
`;

/** A calm note near the top of the screen that fades by itself (shared by the finds and the ferry). */
let noteEl: HTMLElement | null = null, noteTimer = 0, place: (fresh: boolean) => void;
export function showNote(text: string): void {
  if (!noteEl) {
    addCss(css);
    noteEl = el('div', { id: 'note' });
    noteEl.setAttribute('role', 'status');
    uiVars(noteEl);
    document.body.appendChild(noteEl);
    const n = noteEl, s = n.style;
    place = floating({
      el: n,
      up: () => s.opacity === '1',
      // Where the style sheet puts it, unless a panel is there (a phone held sideways has its bars at the sides and top).
      home: () => { s.left = s.top = s.bottom = s.transform = ''; const r = n.getBoundingClientRect(); return [r.left, r.top]; },
      move: (x, y) => { const r = n.getBoundingClientRect(); if (Math.abs(x - r.left) > 1 || Math.abs(y - r.top) > 1) { s.left = `${x}px`; s.top = `${y}px`; s.bottom = 'auto'; s.transform = 'none'; } },
    });
  }
  noteEl.textContent = text;
  noteEl.style.opacity = '1';
  place(true);
  window.clearTimeout(noteTimer);
  noteTimer = window.setTimeout(() => { noteEl!.style.opacity = '0'; }, NOTE_MS);
}

/** Take a note down early, if it is still the one showing. */
export function hideNote(text: string): void {
  if (text && noteEl?.textContent === text) noteEl.style.opacity = '0';
}

/** The beach finds panel (opened from the island menu, R8 #98). */
export function openFinds(c: Collection): void {
  const t = theme().finds.text;
  addCss(css);
  const list = el('dl', { className: 'finds' });
  for (const k of KEEP_KINDS) {
    const n = c[k], value = !n ? t.notYet : (FIND_KINDS as readonly KeepKind[]).includes(k) ? String(n) : t.seen;
    list.append(el('dt', { className: n ? '' : 'none', textContent: t.names[k] }), el('dd', { className: n ? '' : 'none', textContent: value }));
  }
  openSheet(t.title, t.close).append(list, el('p', { textContent: t.hint }));
}
