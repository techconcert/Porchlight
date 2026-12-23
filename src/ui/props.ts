import { theme } from '../theme';
import { uiVars } from './sheet';


/** Story prop tray (R15 #220): the world's five props as icon and word, above the toolbar while the Props tool is chosen (the look of ui/levels.ts). No element in a world without stories. */
export function createPropTray(parent: HTMLElement, onChange: () => void = () => {}) {
  const props = theme().stories?.props;
  let current = 0;
  if (!props) return { show(_: boolean) {}, get index() { return 0; }, select(_: number) {} };
  const bar = document.createElement('div');
  bar.id = 'proptray';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Props');
  bar.style.display = 'none';
  uiVars(bar);
  const buttons: HTMLButtonElement[] = [];
  const apply = (i: number) => {
    current = Math.min(Math.max(i, 0), props.length - 1);
    buttons.forEach((b, k) => { b.setAttribute('aria-pressed', String(k === current)); });
  };
  const select = (i: number) => { apply(i); onChange(); };
  props.forEach((p, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.prop = p.id;
    b.innerHTML = `${p.icon.replace('<svg', '<svg width="24" height="24"')}<span>${p.label}</span>`;
    b.addEventListener('click', () => select(i));
    buttons.push(b);
    bar.appendChild(b);
  });
  parent.appendChild(bar);
  apply(0);
  return { show(on: boolean) { bar.style.display = on ? 'flex' : 'none'; }, get index() { return current; }, select };
}
