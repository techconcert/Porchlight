// The browser / Android back action for everything that closes with Escape: while anything is open there is one extra history entry, and going back closes the topmost layer.
interface HistoryLike { pushState(state: unknown, title: string): void; back(): void; readonly state: unknown }

const ours = (s: unknown) => !!s && typeof s === 'object' && 'plLayer' in s;

/** `later` defers the history update, so closing one layer and opening another in the same tap leaves the entry alone. */
export function createBackStack(h: () => HistoryLike, later: (f: () => void) => void) {
  const layers: { id: string; close: () => void }[] = [];
  let guard = false, leaving = false, queued = false, then: (() => void) | null = null;
  const sync = () => {
    queued = false;
    if (leaving) return;
    if (layers.length && !guard) { h().pushState({ plLayer: true }, ''); guard = true; }
    else if (!layers.length && guard) { guard = false; if (ours(h().state)) { leaving = true; h().back(); } }
  };
  const schedule = () => { if (!queued) { queued = true; later(sync); } };
  const drop = (id: string) => { const i = layers.findIndex((l) => l.id === id); if (i >= 0) layers.splice(i, 1); return i >= 0; };
  return {
    /** Layer `id` is now open; `close` closes it (and should report it with `closed`). */
    open(id: string, close: () => void): void { drop(id); layers.push({ id, close }); schedule(); },
    closed(id: string): void { if (drop(id)) schedule(); },
    /**
     * Leave the page: `go` (a navigation) runs once our history entry is gone. A `back()` made after `location.assign` aborts it, so whatever closes a layer on the way out
     * must not be left to go back later.
     */
    leave(go: () => void): void {
      layers.length = 0;
      if (!leaving && guard && ours(h().state)) { leaving = true; h().back(); }
      guard = false;
      if (leaving) then = go; else go();
    },
    /** From the `popstate` listener. */
    popped(): void {
      if (leaving) {
        leaving = false;
        const go = then;
        then = null;
        return go ? go() : sync();
      }
      if (!guard || ours(h().state)) return; // (another sheet's own entry above ours went away)
      guard = false;
      layers.pop()?.close();
      sync();
    },
  };
}

let stack: ReturnType<typeof createBackStack> | null = null;
export function backStack() {
  if (!stack) {
    const s = (stack = createBackStack(() => history, (f) => window.setTimeout(f, 0)));
    window.addEventListener('popstate', () => s.popped());
  }
  return stack;
}
