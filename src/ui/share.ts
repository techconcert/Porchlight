// Island codes in the UI (R7 #80): the share panel, the load panel, and links (`#i=<code>`) opened at start or pasted into the address bar.
import { GRID_RADIUS, LATTICE_EDGE, MAX_FLOORS, RELAX_ITERATIONS } from '../config';
import { buildGrid } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { makeTerrain } from '../grid/terrain';
import { theme } from '../theme';
import { applyIsland, encodeIsland, unpack, type IslandState } from '../town/islandcode';
import type { World } from '../world';
import { button, closeSheet, el, openSheet } from './sheet';

/** The parts of the live world a code holds. */
const stateOf = (w: World): IslandState => ({ seed: w.seed, treeSeed: w.treeSeed, grid: w.grid, occ: w.occ, planted: w.planted, names: w.names, signs: w.town.signs });

interface Options {
  world: () => World;
  /** Start an empty map of `seed` (the same as Reset map). */
  reset: (seed: number) => void;
  /** Redraw everything after the world's contents were written. */
  loaded: () => void;
}

export function createShare({ world, reset, loaded }: Options) {
  const t = () => theme().keeps.share, close = () => theme().keeps.menu.close;

  /** Load a code or link. The whole code is checked on a spare occupancy first, so a bad one leaves the town untouched. */
  async function load(text: string): Promise<boolean> {
    try {
      const u = await unpack(text);
      const grid = buildGrid({ radius: GRID_RADIUS, seed: u.seed, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
      applyIsland(u, { seed: u.seed, treeSeed: u.seed, grid, occ: new Occupancy(grid, MAX_FLOORS, makeTerrain(grid, u.seed)), planted: new Map(), names: new Map(), signs: new Map() });
      reset(u.seed);
      const w = world(), s = stateOf(w);
      applyIsland(u, s);
      w.treeSeed = s.treeSeed;
      loaded();
      return true;
    } catch {
      return false;
    }
  }

  const code = () => encodeIsland(stateOf(world()));
  const linkOf = (c: string) => `${location.origin}${location.pathname}#i=${c}`;

  function openShare(): void {
    const body = openSheet(t().item, close());
    const box = el('textarea', { rows: 4, readOnly: true, value: t().making });
    box.setAttribute('aria-label', t().item);
    let made = '';
    const copy = (label: string, text: () => string) => {
      const b = button(label, () => {
        const done = () => { b.textContent = t().copied; setTimeout(() => (b.textContent = label), 1500); };
        navigator.clipboard?.writeText(text()).then(done, () => { box.value = text(); box.select(); });
      }, { disabled: true });
      return b;
    };
    const link = copy(t().copyLink, () => linkOf(made)), bare = copy(t().copyCode, () => made);
    body.append(el('p', { textContent: t().hint }), box, el('div', { className: 'row' }, link, bare));
    void code().then((c) => { made = c; box.value = linkOf(c); link.disabled = bare.disabled = false; });
  }

  function openLoad(text = ''): void {
    const body = openSheet(t().loadItem, close());
    const box = el('textarea', { rows: 4, value: text, placeholder: t().paste, spellcheck: false });
    box.setAttribute('aria-label', t().paste);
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
      if (await load(box.value)) closeSheet();
      else note.textContent = t().bad;
    }, { className: 'go' });
    body.append(box, note, el('div', { className: 'row' }, go));
  }

  const fromHash = () => (location.hash.startsWith('#i=') ? location.hash : '');
  const clearHash = () => history.replaceState(null, '', location.pathname + location.search);
  // A link opened at start loads at once (there is no town to lose); one pasted into a running game asks first.
  const first = fromHash();
  if (first) void load(first).then((ok) => { if (!ok) openLoad(first); clearHash(); });
  window.addEventListener('hashchange', () => { const h = fromHash(); if (h) { openLoad(h); clearHash(); } });

  return { openShare, openLoad, load, code };
}
