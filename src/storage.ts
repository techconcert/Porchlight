// The browser's storage may be blocked (every access throws, even naming `localStorage`) or full (every write throws). The game plays on either way: what is not saved lasts as long as the page.
type Kind = 'local' | 'session';

/** The page's store, or null where the browser refuses it. */
export function storage(kind: Kind = 'local'): Storage | null {
  try { return kind === 'local' ? localStorage : sessionStorage; } catch { return null; }
}

export function readStore(key: string, kind?: Kind): string | null {
  try { return storage(kind)?.getItem(key) ?? null; } catch { return null; }
}

/** `null` removes the key. False when it could not be written: what was there stays. */
export function writeStore(key: string, value: string | null, kind?: Kind): boolean {
  try {
    const s = storage(kind);
    if (!s) return false;
    if (value === null) s.removeItem(key); else s.setItem(key, value);
    return true;
  } catch { return false; }
}
