import { PALETTE } from '../config';

export type Tool = 'house' | 'road' | 'shop' | 'river' | 'demolish' | 'tree';
const TOOLS: { id: Tool; label: string; key: string }[] = [
  { id: 'house', label: 'House', key: '1' },
  { id: 'road', label: 'Road', key: '2' },
  { id: 'shop', label: 'Shop', key: '3' },
  { id: 'river', label: 'River', key: '4' },
  { id: 'tree', label: 'Tree', key: '6' },
  // Demolish stays last, whatever tools are added before it. Keys keep their numbers (Demolish 5, Tree 6) so shortcuts never move.
  { id: 'demolish', label: '✕ Demolish', key: '5' },
];

const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');

/** Small bottom-centre tool switch (House / Road / Shop / River / Tree / Demolish); keys 1 to 6. */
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
    const t = TOOLS.find((x) => x.key === e.key);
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
