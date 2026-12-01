import { PALETTE } from '../config';

export type Tool = 'house' | 'road' | 'shop' | 'river' | 'demolish' | 'tree' | 'paint';
const BUILD_TOOLS: { id: Tool; label: string }[] = [
  { id: 'house', label: 'House' },
  { id: 'road', label: 'Road' },
  { id: 'shop', label: 'Shop' },
  { id: 'river', label: 'River' },
  { id: 'tree', label: 'Tree' },
  { id: 'paint', label: 'Paint' },
];
/** Build tools take number keys in toolbar order; Demolish is always last and keeps a fixed key (X, or Backspace / Delete) that never moves when tools are added. */
const TOOLS: { id: Tool; label: string; key: string; alt?: string[] }[] = [
  ...BUILD_TOOLS.map((t, i) => ({ ...t, key: String(i + 1) })),
  { id: 'demolish', label: '✕ Demolish', key: 'X', alt: ['Backspace', 'Delete'] },
];

const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');

/** Small bottom-centre tool switch (House / Road / Shop / River / Tree / Paint / Demolish); number keys follow toolbar order, X demolishes. */
export function createToolbar(parent: HTMLElement, onChange: (t: Tool) => void) {
  const bar = document.createElement('div');
  bar.id = 'tools';
  bar.style.setProperty('--ink', hex(PALETTE.ui));
  bar.style.setProperty('--paper', hex(PALETTE.uiBg));
  bar.style.setProperty('--ember', hex(PALETTE.hover));
  bar.style.setProperty('--danger', hex(PALETTE.danger));
  const buttons = new Map<Tool, HTMLButtonElement>();
  let current: Tool = 'house';

  const apply = (t: Tool) => {
    current = t;
    for (const [id, b] of buttons) b.setAttribute('aria-pressed', String(id === t));
  };
  const select = (t: Tool) => { apply(t); onChange(t); };
  for (const { id, label, key } of TOOLS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.tool = id;
    b.innerHTML = `${label}<kbd>${key}</kbd>`;
    b.addEventListener('click', () => select(id));
    buttons.set(id, b);
    bar.appendChild(b);
  }
  window.addEventListener('keydown', (e) => {
    const t = TOOLS.find((x) => x.key.toLowerCase() === e.key.toLowerCase() || x.alt?.includes(e.key));
    if (t && !e.metaKey && !e.ctrlKey && !e.altKey) select(t.id);
  });
  parent.appendChild(bar);
  apply(current);
  return { get tool() { return current; }, select };
}

/** Small top-right Reset button: the first tap arms it ("Sure?"), a second tap within CONFIRM_MS resets. Works on touch. */
const CONFIRM_MS = 3000;
export function createResetButton(parent: HTMLElement, onReset: () => void) {
  const b = document.createElement('button');
  b.id = 'reset';
  b.type = 'button';
  b.title = 'Clear the town and start a new map';
  b.style.setProperty('--ink', hex(PALETTE.ui));
  b.style.setProperty('--paper', hex(PALETTE.uiBg));
  b.style.setProperty('--danger', hex(PALETTE.danger));
  let timer = 0;
  const disarm = () => { window.clearTimeout(timer); b.textContent = 'Reset map'; b.setAttribute('aria-pressed', 'false'); };
  b.addEventListener('click', () => {
    if (b.getAttribute('aria-pressed') === 'true') { disarm(); onReset(); return; }
    b.textContent = 'Sure? Tap again';
    b.setAttribute('aria-pressed', 'true');
    timer = window.setTimeout(disarm, CONFIRM_MS);
  });
  disarm();
  parent.appendChild(b);
  return b;
}
