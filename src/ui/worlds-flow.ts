// How the page starts (R9-WP-05): the pure decisions behind the splash and the picker, and the back-gesture handling of the detail sheet. No DOM here, so it is unit tested.
import { WORLDS, isWorldId, type WorldId } from '../theme/registry';

/** What to show before the game: nothing, only the picker, or the splash and then the picker. */
export type Intro = 'none' | 'picker' | 'full';

/**
 * Cold load: splash then picker. Skipped (the game boots at once) when the address names a playable world (`?world=`, which every direct link, `switchWorld` reload and e2e script uses), carries an
 * island link (`#i=`), or the browser is automated (`navigator.webdriver`: the e2e scripts load `/`). `?intro=1` forces the full intro even then (tests of the intro); `?picker=1` is the Worlds menu
 * entry (picker without the splash). A `?world=` that is unknown or not playable lands on the picker.
 */
export function introFor(o: { search: string; hash: string; webdriver: boolean; playable: (id: string) => boolean }): Intro {
  const q = new URLSearchParams(o.search), world = q.get('world');
  if (q.get('intro') === '1') return 'full';
  if (q.has('picker')) return 'picker';
  if (world !== null) return o.playable(world) ? 'none' : 'picker';
  if (o.hash.startsWith('#i=') || o.webdriver) return 'none';
  return 'full';
}

type Store = Pick<Storage, 'getItem' | 'key' | 'length'>;

/** Has this player played before: a remembered world or any autosaved town (Release 8 saves count). */
export function isReturning(store: Store | null, saved: string | null): boolean {
  if (saved) return true;
  try {
    for (let i = 0; store && i < store.length; i++) if (/^porchlight\.(.+\.)?town$/.test(store.key(i) ?? '')) return true;
  } catch { /* (blocked storage: a first-time player) */ }
  return false;
}

/** The card to highlight: the last world when it is a known playable one, else the Bay. */
export const lastWorld = (saved: string | null, playable: (id: WorldId) => boolean): WorldId => (saved && isWorldId(saved) && playable(saved) ? saved : WORLDS[0]!.id);

/** Card art at 2x sits beside the 1x file: `art/worlds/bay.webp` and `art/worlds/bay@2x.webp`. */
export const art2x = (art: string): string => art.replace(/(\.\w+)$/, '@2x$1');

interface HistoryLike { pushState(state: unknown, title: string): void; back(): void; readonly state: unknown }

/**
 * Back-gesture handling of a sheet: opening pushes a history entry, so the browser's back gesture closes the sheet instead of leaving the page; closing by the button, Escape or a tap outside goes
 * back one entry (so the stack stays clean) and the resulting `popstate` does the closing. `popped()` is called from the `popstate` listener.
 */
export class SheetHistory {
  private open = false;
  private closing = false;
  constructor(private h: HistoryLike, private onClose: () => void) {}
  get isOpen(): boolean { return this.open; }
  show(id: string): void { this.open = true; this.closing = false; this.h.pushState({ plSheet: id }, ''); }
  /** The player asked to close. */
  close(): void {
    if (!this.open || this.closing) return;
    const ours = !!this.h.state && typeof this.h.state === 'object' && 'plSheet' in this.h.state;
    if (ours) { this.closing = true; this.h.back(); } else this.finish();
  }
  /** The browser moved in history (back gesture or our own `back()`). */
  popped(): void { if (this.open) this.finish(); }
  private finish(): void { this.open = false; this.closing = false; this.onClose(); }
}

/** Menu icon of the Worlds entry (a globe, drawn like the theme's menu icons). */
export const WORLDS_ICON = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c3.2 3.4 3.2 13.6 0 17M12 3.5c-3.2 3.4-3.2 13.6 0 17"/></svg>';

/** Where the Worlds menu entry goes: this page with only `?picker=1` (and the developer `?worlds=all` flag kept); no island link, no `?world=`. */
export function pickerUrl(href: string): string {
  const u = new URL(href), all = u.searchParams.get('worlds');
  u.search = '?picker=1';
  if (all === 'all') u.searchParams.set('worlds', 'all');
  u.hash = '';
  return u.toString();
}
