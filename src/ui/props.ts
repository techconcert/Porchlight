import { theme } from '../theme';

const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');

/** Story prop tray (R15 #220): the world's five props as icon and word, above the toolbar while the Props tool is chosen (the look of ui/levels.ts). No element in a world without stories. */
export function createPropTray(parent: HTMLElement, onChange: () => void = () => {}) {
  const props = theme().stories?.props;
  let current = 0;
  if (!props) return { show(_: boolean) {}, get index() { return 0; }, select(_: number) {} };
  const bar = document.createElement('div');
  bar.id = 'proptray';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Props');
  bar.style.cssText = `position:fixed;left:50%;bottom:calc(max(16px, env(safe-area-inset-bottom)) + 70px);transform:translateX(-50%);display:none;gap:2px;padding:4px 6px;border-radius:22px;max-width:calc(100vw - 16px);overflow-x:auto;background:color-mix(in srgb, ${hex(theme().palette.uiBg)} 82%, transparent);backdrop-filter:blur(6px);box-shadow:0 2px 10px rgb(60 40 20 / 18%);font:600 12px/1 system-ui,sans-serif;color:${hex(theme().palette.ui)};user-select:none`;
  const buttons: HTMLButtonElement[] = [];
  const apply = (i: number) => {
    current = Math.min(Math.max(i, 0), props.length - 1);
    buttons.forEach((b, k) => { b.setAttribute('aria-pressed', String(k === current)); b.style.background = k === current ? hex(theme().palette.hover) : 'transparent'; });
  };
  const select = (i: number) => { apply(i); onChange(); };
  props.forEach((p, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.prop = p.id;
    b.innerHTML = `${p.icon.replace('<svg', '<svg width="24" height="24"')}<span>${p.label}</span>`;
    b.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:3px;min-width:56px;padding:5px 8px;border:0;border-radius:16px;color:inherit;font:inherit;cursor:pointer;touch-action:manipulation';
    b.addEventListener('click', () => select(i));
    buttons.push(b);
    bar.appendChild(b);
  });
  parent.appendChild(bar);
  apply(0);
  return { show(on: boolean) { bar.style.display = on ? 'flex' : 'none'; }, get index() { return current; }, select };
}
