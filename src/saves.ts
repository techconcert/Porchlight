// Saves per world (R9-TS-13): each world has its own autosave slot, memory book, beach finds and ideas state, under `porchlight.<world>.<name>` in localStorage.
// Release 8 kept them under `porchlight.<name>`; `migrateLegacy` moves those into the Bay's slot once. What is global stays global: sound, music, volume, weather and season picks, the chosen world.
import { activeWorld } from './theme/registry';

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>;

/** The localStorage key of `name` ('town', 'book', 'ideas', `finds.<seed>`) in a world (default: the active one). */
export const slot = (name: string, world: string = activeWorld().id): string => `porchlight.${world}.${name}`;

const LEGACY = /^porchlight\.(town|book|ideas|finds\.\d+)$/;

/**
 * Move the Release 8 keys (`porchlight.town`, `.book`, `.ideas`, `.finds.<seed>`) into the Bay's slot. Safe to run on every start: a key is copied, read back, and only then removed; if the Bay
 * already holds a different value the old key stays untouched (nothing is ever overwritten or lost); storage that is full or blocked changes nothing.
 */
export function migrateLegacy(store: Store | null = (() => { try { return localStorage; } catch { return null; } })()): void {
  if (!store) return;
  try {
    const old: string[] = [];
    for (let i = 0; i < store.length; i++) { const k = store.key(i); if (k && LEGACY.test(k)) old.push(k); }
    for (const k of old) {
      const v = store.getItem(k), to = slot(k.slice('porchlight.'.length), 'bay');
      if (v === null) continue;
      if (store.getItem(to) === null) store.setItem(to, v);
      if (store.getItem(to) === v) store.removeItem(k);
    }
  } catch { /* (blocked or full: the old keys stay where they are) */ }
}
