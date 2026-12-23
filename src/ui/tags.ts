// Names and shop signs (R7 #74): a tag button beside the paint swatches, a card for the tapped building, and the name and story on hover.
import { theme } from '../theme';
import type { Building } from '../town/buildings';
import { NAME_MAX, cleanName, entryOf, setEntry, storyOf } from '../town/names';
import type { World } from '../world';
import { showNote } from './finds';
import { addCss, button, closeSheet, el, openSheet, uiVars } from './sheet';

/** Where there is no hover (touch), the name stays this long after the finger lifts. */
const LINGER_MS = 2600;

const css = `
#tagtip { position: fixed; z-index: 2; left: 0; top: 0; max-width: min(260px, 70vw); padding: 8px 14px; border-radius: 18px; background: color-mix(in srgb, var(--paper) 92%, transparent); backdrop-filter: blur(6px); box-shadow: 0 2px 10px rgb(60 40 20 / 18%); color: var(--ink); font: 500 12px/1.35 system-ui, sans-serif; pointer-events: none; user-select: none; }
#tagtip b { display: block; font-size: 14px; }
#tagtip[hidden], body.photo #tagtip { display: none; }
#colours button#tagbtn { display: flex; align-items: center; justify-content: center; margin-left: 4px; }
#colours button#tagbtn::before { content: none; }
#colours button#tagbtn[aria-pressed="true"] { background: var(--ember); }
#colours button#tagbtn[aria-pressed="true"]::after { content: none; }
#colours button#tagbtn[hidden] { display: none; }
`;

interface Options { colours: HTMLElement; world: () => World; hour: () => number; changed: () => void }

export function createTags({ colours, world, hour, changed }: Options) {
  addCss(css);
  const t = theme().keeps.tags;
  const tip = el('div', { id: 'tagtip', hidden: true }), name = el('b'), story = el('span');
  tip.append(name, story);
  uiVars(tip);
  document.body.appendChild(tip);

  let on = false, px = 0, py = 0, timer = 0;
  const toggle = button('', () => { set(!on); if (on && window.matchMedia('(hover: none)').matches) showNote(t.button.hint); }, { id: 'tagbtn', title: t.button.hint, ariaLabel: t.button.hint, hidden: true });
  toggle.innerHTML = t.button.icon; // (the theme's own svg)
  toggle.setAttribute('aria-pressed', 'false');
  colours.appendChild(toggle);
  // The swatch bar (and so this button) and the level bar stay above the toolbar however many rows it wraps to on a phone.
  const tools = document.getElementById('tools');
  if (tools) new ResizeObserver(() => { for (const bar of [colours, document.getElementById('levels')]) if (bar) bar.style.bottom = `${window.innerHeight - tools.getBoundingClientRect().top + 8}px`; }).observe(tools); // (the tube level bar too: it lay under the toolbar on a phone)
  const set = (v: boolean) => { if (on && !v) closeSheet(); on = v; toggle.setAttribute('aria-pressed', String(v)); };
  colours.addEventListener('click', (e) => { if (!toggle.contains(e.target as Node)) set(false); }); // (picking a colour goes back to painting)
  for (const type of ['pointermove', 'pointerdown'] as const) window.addEventListener(type, (e) => { px = e.clientX; py = e.clientY; }, true);

  const at = (v: number, kind: Building['kind']) => (v < 0 ? [] : world().data.buildings.filter((b) => b.kind === kind && b.vertices.includes(v)));
  const nameOf = (b: Building) => world().names.get(entryOf(b, world().names)) ?? '';

  const hide = () => { window.clearTimeout(timer); tip.hidden = true; };
  /** The pointer is over vertex v: show the name of a named house and a line about someone who lives there. */
  function hover(v: number): void {
    const home = at(v, 'home').find((b) => nameOf(b));
    if (!home) {
      if (!window.matchMedia('(hover: none)').matches) hide();
      else if (v < 0 && !tip.hidden) { window.clearTimeout(timer); timer = window.setTimeout(hide, LINGER_MS); }
      else hide();
      return;
    }
    window.clearTimeout(timer);
    name.textContent = nameOf(home);
    story.textContent = storyOf(world().peds, home, hour());
    tip.hidden = false;
    const r = tip.getBoundingClientRect(), x = Math.min(px + 16, window.innerWidth - r.width - 8), y = py - r.height - 14;
    tip.style.transform = `translate(${Math.max(8, x)}px, ${y > 8 ? y : py + 20}px)`;
  }

  /** The card for the building(s) at vertex v: a sign list for a shop, a name field for a home. */
  function edit(v: number): void {
    const shop = at(v, 'workplace')[0], home = at(v, 'home')[0];
    if (!shop && !home) return;
    hide();
    const body = openSheet(t.title, theme().keeps.menu.close);
    if (shop) {
      const row = el('div', { className: 'row' });
      const chosen = () => world().town.signs.get(entryOf(shop, world().town.signs)) ?? -1;
      const choose = (i: number) => { setEntry(shop, world().town.signs, i < 0 ? undefined : i); world().town.resign(); changed(); sync(); };
      const chips = [button(t.auto, () => choose(-1)), ...theme().trades.trades.map((d, i) => button(d.name, () => choose(i)))];
      const sync = () => chips.forEach((c, i) => c.setAttribute('aria-pressed', String(i - 1 === chosen())));
      row.append(...chips);
      sync();
      body.append(el('h4', { textContent: t.sign }), row);
    }
    if (home) {
      const input = el('input', { type: 'text', maxLength: NAME_MAX, placeholder: t.placeholder, value: nameOf(home), autocomplete: 'off' });
      input.setAttribute('aria-label', t.name);
      const save = () => { setEntry(home, world().names, cleanName(input.value) || undefined); changed(); closeSheet(); };
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
      body.append(el('h4', { textContent: t.name }), input, el('p', { textContent: storyOf(world().peds, home, hour()) }), el('div', { className: 'row' }, button(t.save, save, { className: 'go' })));
    }
  }

  return {
    /** The tag button belongs to the Paint tool. */
    tool(paint: boolean) { toggle.hidden = !paint; if (!paint) set(false); },
    get active() { return on; },
    set, hover, edit,
    reset() { set(false); hide(); closeSheet(); },
  };
}
