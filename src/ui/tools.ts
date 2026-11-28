import { PALETTE } from '../config';

export type Tool = 'house' | 'road' | 'shop';
const TOOLS: { id: Tool; label: string; key: string }[] = [
  { id: 'house', label: 'House', key: '1' },
  { id: 'road', label: 'Road', key: '2' },
  { id: 'shop', label: 'Shop', key: '3' },
];

const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');

/** Small bottom-centre tool switch (House / Road / Shop); keys 1 to 3. */
export function createToolbar(parent: HTMLElement, onChange: (t: Tool) => void) {
  const bar = document.createElement('div');
  bar.id = 'tools';
  bar.style.setProperty('--ink', hex(PALETTE.ui));
  bar.style.setProperty('--paper', hex(PALETTE.uiBg));
  bar.style.setProperty('--ember', hex(PALETTE.hover));
  const buttons = new Map<Tool, HTMLButtonElement>();
  let current: Tool = 'house';

  const select = (t: Tool) => {
    current = t;
    for (const [id, b] of buttons) b.setAttribute('aria-pressed', String(id === t));
    onChange(t);
  };
  for (const { id, label, key } of TOOLS) {
    const b = document.createElement('button');
    b.type = 'button';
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
  select(current);
  return { get tool() { return current; }, select };
}
