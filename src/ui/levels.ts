import { theme } from '../theme';
import { uiVars } from './sheet';


/**
 * Tube level picker (R13): a segmented control above the toolbar with one button per level (1 to `Theme.build.tubes.maxLevel`), shown only while the Road tool is chosen in a world with tubes.
 * Keys `[` and `]` step down and up. `level` is 1-based (storey = level - 1). No element at all in a world without tubes.
 */
export function createLevelPicker(parent: HTMLElement, onChange: (level: number) => void = () => {}) {
  const rules = theme().build.tubes;
  let current = 1;
  if (!rules) return { show(_: boolean) {}, get level() { return 1; }, select(_: number) {}, get max() { return 0; } };
  const bar = document.createElement('div');
  bar.id = 'levels';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', rules.levelLabel ?? 'Level');
  bar.style.display = 'none';
  uiVars(bar);
  const label = document.createElement('span');
  label.textContent = rules.levelLabel ?? 'Level';
  bar.appendChild(label);
  const buttons: HTMLButtonElement[] = [];
  const apply = (l: number) => { current = l; buttons.forEach((b, i) => { b.setAttribute('aria-pressed', String(i + 1 === l)); }); };
  const select = (l: number) => { l = Math.min(Math.max(l, 1), rules.maxLevel); apply(l); onChange(l); };
  for (let l = 1; l <= rules.maxLevel; l++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.level = String(l);
    b.textContent = String(l);
    b.title = `${rules.levelLabel ?? 'Level'} ${l}`;
    b.addEventListener('click', () => select(l));
    buttons.push(b);
    bar.appendChild(b);
  }
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || bar.style.display === 'none') return;
    if (e.key === '[') select(current - 1); else if (e.key === ']') select(current + 1);
  });
  parent.appendChild(bar);
  apply(1);
  return { show(on: boolean) { bar.style.display = on ? 'flex' : 'none'; }, get level() { return current; }, select, get max() { return rules.maxLevel; } };
}
