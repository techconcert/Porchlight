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
  { id: 'raise', key: '7' },
  { id: 'lower', key: '8' },
  { id: 'paint', key: '9', divider: true },
  { id: 'demolish', key: 'X', alt: ['Backspace', 'Delete'] },
];

const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');

/** Small bottom-centre tool switch with icons (House, Shop | Road, Pier | River, Tree, Raise, Lower | Paint, Demolish); number keys follow toolbar order, X demolishes. */
export function createToolbar(parent: HTMLElement, onChange: (t: Tool) => void) {
  const bar = document.createElement('div');
  bar.id = 'tools';
  bar.style.setProperty('--ink', hex(theme().palette.ui));
  bar.style.setProperty('--paper', hex(theme().palette.uiBg));
  bar.style.setProperty('--ember', hex(theme().palette.hover));
  bar.style.setProperty('--danger', hex(theme().palette.danger));
  const buttons = new Map<Tool, HTMLButtonElement>();
  let current: Tool = 'house';

  const apply = (t: Tool) => {
    current = t;
    for (const [id, b] of buttons) b.setAttribute('aria-pressed', String(id === t));
  };
  const select = (t: Tool) => { apply(t); onChange(t); };
  let group!: HTMLElement; // (one flex box per toolbar group, so a narrow bar wraps by group)
  const newGroup = () => { group = document.createElement('div'); group.setAttribute('role', 'group'); bar.appendChild(group); };
  newGroup();
  for (const { id, key, divider } of TOOLS) {
    const { label, icon } = theme().text.tools[id];
    if (divider) { const d = document.createElement('i'); d.setAttribute('role', 'separator'); bar.appendChild(d); newGroup(); }
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.tool = id;
    b.setAttribute('aria-keyshortcuts', key);
    b.innerHTML = `${icon}<span>${label}</span>`;
    b.addEventListener('click', () => select(id));
    buttons.set(id, b);
    group.appendChild(b);
  }
  window.addEventListener('keydown', (e) => {
    const t = TOOLS.find((x) => x.key.toLowerCase() === e.key.toLowerCase() || x.alt?.includes(e.key));
    if (t && !e.metaKey && !e.ctrlKey && !e.altKey) select(t.id);
  });
  parent.appendChild(bar);
  apply(current);
  return { get tool() { return current; }, select };
}
