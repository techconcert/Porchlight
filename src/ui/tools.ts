import { theme } from '../theme';

export type Tool = 'house' | 'road' | 'pier' | 'shop' | 'river' | 'demolish' | 'tree' | 'paint' | 'raise' | 'lower';
const svg = (d: string) => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
/** Simple line icons (24 px grid, drawn in the button's ink colour). */
const ICONS: Record<Tool, string> = {
  house: svg('<path d="M4 11.5 12 5l8 6.5V19H4z"/><path d="M10 19v-5h4v5"/>'),
  shop: svg('<path d="M4 10 5.5 5h13L20 10c0 1.2-1 2-2 2s-2-.8-2-2c0 1.2-1 2-2 2s-2-.8-2-2c0 1.2-1 2-2 2s-2-.8-2-2c0 1.2-1 2-2 2s-2-.8-2-2z"/><path d="M5.5 12v7h13v-7"/><path d="M10 19v-4h4v4"/>'),
  road: svg('<path d="M8 20 10 4M16 20 14 4"/><path d="M12 18v-2M12 13v-2M12 8V6"/>'),
  pier: svg('<path d="M3 9h18M3 13h18"/><path d="M6 13v7M12 13v7M18 13v7"/><path d="M4 17.5c1.2-1 2.4 1 3.6 0"/>'),
  river: svg('<path d="M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0"/>'),
  tree: svg('<circle cx="12" cy="10" r="6"/><path d="M12 16v5"/>'),
  raise: svg('<path d="M4 19h16M12 15V5M8 9l4-4 4 4"/>'),
  lower: svg('<path d="M4 19h16M12 5v10M8 11l4 4 4-4"/>'),
  paint: svg('<path d="M12 3c3.5 4.5 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 2.5-6.5 6-11z"/>'),
  demolish: svg('<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v5M14 11v5"/>'),
};
/** Number keys follow toolbar order; Demolish keeps a fixed key (X, or Backspace / Delete). Dividers sit before Road, River and Paint. Key hints are not shown. */
export const TOOLS: { id: Tool; label: string; key: string; alt?: string[]; divider?: boolean }[] = [
  { id: 'house', label: 'House', key: '1' },
  { id: 'shop', label: 'Shop', key: '2' },
  { id: 'road', label: 'Road', key: '3', divider: true },
  { id: 'pier', label: 'Pier', key: '4' },
  { id: 'river', label: 'River', key: '5', divider: true },
  { id: 'tree', label: 'Tree', key: '6' },
  { id: 'raise', label: 'Raise', key: '7' },
  { id: 'lower', label: 'Lower', key: '8' },
  { id: 'paint', label: 'Paint', key: '9', divider: true },
  { id: 'demolish', label: 'Demolish', key: 'X', alt: ['Backspace', 'Delete'] },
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
  for (const { id, label, key, divider } of TOOLS) {
    if (divider) { const d = document.createElement('i'); d.setAttribute('role', 'separator'); bar.appendChild(d); newGroup(); }
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.tool = id;
    b.setAttribute('aria-keyshortcuts', key);
    b.innerHTML = `${ICONS[id]}<span>${label}</span>`;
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

/** Small top-right pill button with a two-step confirm: the first tap arms it ("Sure? Tap again"), a second tap within CONFIRM_MS runs `onConfirm`. Works on touch. */
const CONFIRM_MS = 3000;
function createConfirmButton(parent: HTMLElement, id: string, label: string, title: string, onConfirm: () => void) {
  const b = document.createElement('button');
  b.id = id;
  b.type = 'button';
  b.title = title;
  b.style.setProperty('--ink', hex(theme().palette.ui));
  b.style.setProperty('--paper', hex(theme().palette.uiBg));
  b.style.setProperty('--danger', hex(theme().palette.danger));
  let timer = 0;
  const disarm = () => { window.clearTimeout(timer); b.textContent = label; b.setAttribute('aria-pressed', 'false'); };
  b.addEventListener('click', () => {
    if (b.getAttribute('aria-pressed') === 'true') { disarm(); onConfirm(); return; }
    b.textContent = 'Sure? Tap again';
    b.setAttribute('aria-pressed', 'true');
    timer = window.setTimeout(disarm, CONFIRM_MS);
  });
  disarm();
  parent.appendChild(b);
  return b;
}

/** Top-right Reset map: clears the town and starts a new map. */
export const createResetButton = (parent: HTMLElement, onReset: () => void) => createConfirmButton(parent, 'reset', 'Reset map', 'Clear the town and start a new map', onReset);
/** Top-right Generate: fills the empty island with a random town around the player's builds; pressing it again rolls a new one (only the generated part is replaced). */
export const createGenerateButton = (parent: HTMLElement, onGenerate: () => void) => createConfirmButton(parent, 'generate', 'Generate', "Fill the island with a random town around your builds; again for a new one (your builds stay)", onGenerate);
