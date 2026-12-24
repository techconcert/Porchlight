import { theme } from '../theme';

import type { Tool } from '../theme/types';

export type { Tool };
/** Number keys follow toolbar order; Demolish keeps a fixed key (X, or Backspace / Delete). Dividers sit before Road, River and Paint. Key hints are not shown. */
export const TOOLS: { id: Tool; key: string; alt?: string[]; divider?: boolean }[] = [
  { id: 'house', key: '1' },
  { id: 'shop', key: '2' },
  { id: 'road', key: '3', divider: true },
  { id: 'pier', key: '4' },
  { id: 'river', key: '5', divider: true },
  { id: 'tree', key: '6' },
  { id: 'props', key: 'O' }, // (P is photo mode, ui/photo.ts)
  { id: 'field', key: '0' },
  { id: 'bridge', key: '0' },
  { id: 'raise', key: '7' },
  { id: 'lower', key: '8' },
  { id: 'paint', key: '9', divider: true },
  { id: 'demolish', key: 'X', alt: ['Backspace', 'Delete'] },
];

/** The tools a theme shows (R9-TS-10): `hidden` ones removed. A divider that sat before a hidden tool moves to the next visible one; none leads the bar. */
export function visibleTools(hidden: readonly Tool[], hasField = !!theme().tools.tools.field, hasBridge = !!theme().tools.tools.bridge, hasProps = !!theme().stories): typeof TOOLS {
  const out: typeof TOOLS = [];
  let pending = false;
  for (const t of TOOLS) {
    if (hidden.includes(t.id) || (t.id === 'field' && !hasField) || (t.id === 'bridge' && !hasBridge) || (t.id === 'props' && !hasProps)) { pending ||= !!t.divider; continue; }
    const lead = out.length === 0, split = !lead && (t.divider || pending);
    out.push(split ? { ...t, divider: true } : t.divider ? { id: t.id, key: t.key, alt: t.alt } : t);
    pending = false;
  }
  return out;
}

/** The Props button (R15) reads the same in every world. */
const PROPS_BUTTON = { label: 'Props', icon: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6-4.4-4.2 6-.8z"/></svg>' };

const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');

/** Small bottom-centre tool switch (a theme may hide some tools: no button, and their keys do nothing) with icons (House, Shop | Road, Pier | River, Tree, Props, Raise, Lower | Paint, Demolish); number keys follow toolbar order, X demolishes. */
export function createToolbar(parent: HTMLElement, onChange: (t: Tool) => void) {
  const bar = document.createElement('div');
  bar.id = 'tools';
  bar.style.setProperty('--ink', hex(theme().palette.ui));
  bar.style.setProperty('--paper', hex(theme().palette.uiBg));
  bar.style.setProperty('--ember', hex(theme().palette.hover));
  bar.style.setProperty('--danger', hex(theme().palette.danger));
  const shown = visibleTools(theme().tools.hidden), buttons = new Map<Tool, HTMLButtonElement>();
  let current: Tool = shown[0]?.id ?? 'house';

  const apply = (t: Tool) => {
    current = t;
    for (const [id, b] of buttons) b.setAttribute('aria-pressed', String(id === t));
  };
  const select = (t: Tool) => { apply(t); onChange(t); };
  let group!: HTMLElement; // (one flex box per toolbar group, so a narrow bar wraps by group)
  const newGroup = () => { group = document.createElement('div'); group.setAttribute('role', 'group'); bar.appendChild(group); };
  newGroup();
  for (const { id, key, divider } of shown) {
    const { label, icon } = id === 'props' ? PROPS_BUTTON : theme().tools.tools[id]!;
    if (divider && group.childElementCount) { const d = document.createElement('i'); d.setAttribute('role', 'separator'); bar.appendChild(d); newGroup(); }
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.tool = id;
    b.setAttribute('aria-keyshortcuts', key);
    b.innerHTML = `${icon}<span>${label}</span>`;
    b.setAttribute('aria-label', label); // (phones show the word on the chosen tool only)
    b.addEventListener('click', () => select(id));
    buttons.set(id, b);
    group.appendChild(b);
  }
  window.addEventListener('keydown', (e) => {
    const t = shown.find((x) => x.key.toLowerCase() === e.key.toLowerCase() || x.alt?.includes(e.key));
    if (t && !e.metaKey && !e.ctrlKey && !e.altKey) select(t.id);
  });
  parent.appendChild(bar);
  apply(current);
  return { get tool() { return current; }, select };
}
