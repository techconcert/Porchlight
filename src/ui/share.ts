// Island codes in the UI (R7 #80): the share panel, the load panel, and links (`#i=<code>`) opened at start or pasted into the address bar.
import { readStore, writeStore } from '../storage';
import { MAX_FLOORS } from '../config';
import type { Grid } from '../grid/grid';
import { levelsFor, makeWorldGrid } from '../grid/worldgrid';
import { Occupancy } from '../grid/occupancy';
import { slot } from '../saves';
import { theme } from '../theme';
import { applyIsland, applyLand, encodeIsland, encodeIslandNow, extractCode, readable, unpack, type IslandState, type Unpacked } from '../town/islandcode';
import { keepUnread, rescueUnread } from '../unread';
import { openCodeInWorld } from '../theme/boot';
import { activeWorld } from '../theme/registry';
import type { World } from '../world';
import { button, closeSheet, el, openSheet } from './sheet';

/** The parts of the live world a code holds. */
const stateOf = (w: World): IslandState => ({ seed: w.seed, gen: w.genSeed, treeSeed: w.treeSeed, grid: w.grid, occ: w.occ, planted: w.planted, fields: w.fields, names: w.names, signs: w.town.signs, stories: w.stories });

interface Options {
  world: () => World;
  /** Start an empty map of `seed` (the same as Reset map), on this grid. */
  reset: (seed: number, grid?: Grid) => void;
  /** Redraw everything after the world's contents were written. */
  loaded: () => void;
  /** A code the player brought in (a link, the load panel, a save of another world) was loaded, or failed to. True: the failure has been told. */
  taken?: (code: string, ok: boolean) => boolean;
}

export function createShare({ world, reset, loaded, taken }: Options) {
  const t = () => theme().keeps.share, close = () => theme().keeps.menu.close;

  const gridFor = (u: Unpacked) => { const g = makeWorldGrid(u.seed, !u.arch); applyLand(u, g); return g; };
  /** Read a code of this world on spare states: how to read it, and a grid with its land. Throws when it cannot be read. */
  function check(u: Unpacked): { u: Unpacked; grid: Grid } {
    let grid!: Grid;
    const read = readable(u, () => { grid = gridFor(u); return { seed: u.seed, gen: -1, treeSeed: u.seed, grid, occ: new Occupancy(grid, MAX_FLOORS, levelsFor(grid, u.seed)), planted: new Map(), fields: new Set(), names: new Map(), signs: new Map(), stories: new Map() }; });
    return { u: read, grid };
  }

  /** Load a code or link. The whole code is checked on a spare occupancy first, so a bad one leaves the town untouched. `read` is told how it was read. */
  async function load(text: string, read?: (u: Unpacked) => void): Promise<boolean> {
    try {
      const head = await unpack(text);
      if (head.world !== activeWorld().id) { await flush(); openCodeInWorld(head.world, extractCode(text)!); return true; } // (R9-TS-13) a code of another world: open that world, or its detail sheet
      const { u, grid } = check(head);
      reset(u.seed, grid);
      const w = world(), s = stateOf(w);
      applyIsland(u, s);
      w.treeSeed = s.treeSeed;
      w.genSeed = s.gen;
      w.data.invalidate(); // (the fields of the code)
      loaded();
      read?.(u);
      return true;
    } catch {
      return false;
    }
  }

  /** Can the autosave `code` of this world be read in full? */
  const readsWell = async (code: string) => {
    try { const u = await unpack(code); return u.world === activeWorld().id && check(u).u.old !== 'salvage'; } catch { return false; }
  };

  const code = () => encodeIsland(stateOf(world()));
  const linkOf = (c: string) => `${location.origin}${location.pathname}#i=${c}`;

  function openShare(): void {
    const body = openSheet(t().item, close());
    const box = el('textarea', { rows: 4, readOnly: true, value: t().making });
    box.setAttribute('aria-label', t().item);
    let made = '';
    const app = import.meta.env.MODE === 'native'; // (the iPhone and Android app has no web address: the code is what is shared)
    const shown = () => (app ? made : linkOf(made));
    const copy = (label: string, text: () => string) => {
      const b = button(label, () => {
        const done = () => { b.textContent = t().copied; setTimeout(() => (b.textContent = label), 1500); };
        navigator.clipboard?.writeText(text()).then(done, () => { box.value = text(); box.select(); });
      }, { disabled: true });
      return b;
    };
    const link = app ? null : copy(t().copyLink, shown), bare = copy(t().copyCode, () => made);
    const send = typeof navigator.share === 'function' ? button('Share', () => void navigator.share(app ? { text: made } : { url: linkOf(made) }).catch(() => {}), { disabled: true, className: 'go' }) : null; // (the phone's own share sheet)
    body.append(el('p', { textContent: app ? t().hint.replace('this link', 'this code') : t().hint }), box, el('div', { className: 'row' }, ...(send ? [send] : []), ...(link ? [link] : []), bare));
    void code().then((c) => { made = c; box.value = shown(); bare.disabled = false; if (link) link.disabled = false; if (send) send.disabled = false; });
  }

  function openLoad(text = ''): void {
    const body = openSheet(t().loadItem, close());
    const words = import.meta.env.MODE === 'native' ? t().paste.replace('a link or code', 'a code') : t().paste; // (the app has no links)
    const box = el('textarea', { rows: 4, value: text, placeholder: words, spellcheck: false });
    box.setAttribute('aria-label', words);
    const note = el('p', { textContent: t().loadHint });
    let armed = 0;
    const go = button(t().load, async () => {
      if (!armed) {
        go.textContent = theme().text.confirm;
        go.setAttribute('aria-pressed', 'true');
        armed = window.setTimeout(() => { armed = 0; go.textContent = t().load; go.setAttribute('aria-pressed', 'false'); }, 3000);
        return;
      }
      window.clearTimeout(armed);
      armed = 0;
      go.textContent = t().load;
      go.setAttribute('aria-pressed', 'false');
      const text = box.value;
      if (await load(text)) { taken?.(text, true); closeSheet(); }
      else note.textContent = t().bad;
    }, { className: 'go' });
    const paste = navigator.clipboard?.readText ? button('Paste', () => void navigator.clipboard.readText().then((s) => { box.value = s; }, () => box.focus())) : null; // (refused: the field takes a long-press paste)
    body.append(box, note, el('div', { className: 'row' }, ...(paste ? [paste] : []), go));
  }

  // Autosave (R8 #96): the full code in localStorage, written 1.5 s after the last edit (and no later than 6 s after the first unsaved one) and when the page is hidden or left. Off until the start-up restore is done, so the fresh map never overwrites the save.
  let ready = false, timer = 0, since = 0;
  const read = () => readStore(slot('town')) ?? '';
  const write = (c: string) => { writeStore(slot('town'), c); };
  // (nothing here waits: a closing page gets no further turn, #252)
  const save = (): void => {
    window.clearTimeout(timer);
    timer = 0;
    try { write(encodeIslandNow(stateOf(world()))); } catch { /* (never break the game) */ }
  };
  /** Save now (the Worlds menu entry leaves the page after it). Does nothing before the start-up restore is done. */
  const flush = async (): Promise<void> => { if (ready) save(); };
  /** Something the code holds changed: save soon. */
  const changed = () => {
    if (!ready) return;
    if (timer) window.clearTimeout(timer); else since = performance.now();
    timer = window.setTimeout(save, Math.max(0, Math.min(1500, since + 6000 - performance.now())));
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && timer) save(); });
  window.addEventListener('pagehide', () => { if (timer) save(); });

  const fromHash = () => (location.hash.startsWith('#i=') ? location.hash : '');
  const clearHash = () => history.replaceState(null, '', location.pathname + location.search);
  // A link opened at start loads at once (there is no town to lose); one pasted into a running game asks first.
  const first = fromHash(), saved = read();
  const start = async () => {
    await rescueUnread(activeWorld().id, async (c) => { try { const u = await unpack(c); if (u.world !== activeWorld().id) return false; check(u); return true; } catch { return false; } });
    const linked = !!first && (await load(first)); // (a link wins over the saved town; a bad one leaves the saved town)
    // A save that does not load in full is about to be written over: it is kept first, and if it cannot be kept, nothing is autosaved over it.
    let whole = true;
    if (saved && !linked) whole = (await load(saved, (u) => { whole = u.old !== 'salvage'; })) && whole;
    else if (saved) whole = await readsWell(saved);
    const safe = whole || keepUnread(activeWorld().id, saved);
    if (first) { if (!taken?.(first, linked) && !linked) openLoad(first); clearHash(); }
    ready = safe;
    changed();
  };
  void start();
  window.addEventListener('hashchange', () => { const h = fromHash(); if (h) { openLoad(h); clearHash(); } });

  return { openShare, openLoad, load, code, changed, flush };
}
