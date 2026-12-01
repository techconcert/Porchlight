import { PALETTE, WALL_FAMILIES } from '../config';

/** Wall families the player can pick: every on-palette family in use (a weight above 0), in palette order. */
export const SWATCHES: { family: number; name: string; rgb: number }[] = WALL_FAMILIES.map((f, family) => ({ family, name: f.name, rgb: f.tones[0] })).filter((s) => WALL_FAMILIES[s.family]!.weight > 0);

const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');

/**
 * Colour picker: an Auto swatch (the default: district palettes) and one swatch per wall family. New floors take the selected family; the Paint tool applies it to a
 * building. `family` is an index into WALL_FAMILIES, or -1 for Auto. Touch-friendly (44 px targets, wraps on a phone).
 */
export function createColourPicker(parent: HTMLElement, onChange: (family: number) => void = () => {}) {
  const bar = document.createElement('div');
  bar.id = 'colours';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Wall colour');
  bar.style.setProperty('--ink', hex(PALETTE.ui));
  bar.style.setProperty('--paper', hex(PALETTE.uiBg));
  bar.style.setProperty('--ember', hex(PALETTE.hover));
  const buttons = new Map<number, HTMLButtonElement>();
  let current = -1;
  const apply = (family: number) => {
    current = family;
    for (const [f, b] of buttons) b.setAttribute('aria-pressed', String(f === family));
  };
  const add = (family: number, label: string, css: string, text = '') => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.family = String(family);
    b.title = label;
    b.setAttribute('aria-label', label);
    b.style.setProperty('--swatch', css);
    b.textContent = text;
    b.addEventListener('click', () => { apply(family); onChange(family); });
    buttons.set(family, b);
    bar.appendChild(b);
  };
  add(-1, 'Auto: district colours', 'conic-gradient(#f8d152, #ee8f86, #8ec8e0, #b4d98a, #f8d152)', 'A');
  for (const s of SWATCHES) add(s.family, s.name, hex(s.rgb));
  parent.appendChild(bar);
  apply(-1);
  return { show(on: boolean) { bar.style.display = on ? '' : 'none'; }, get family() { return current; }, reset() { apply(-1); onChange(-1); }, select(family: number) { apply(family); onChange(family); } };
}
