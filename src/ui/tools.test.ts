import { afterEach, describe, expect, it, vi } from 'vitest';
import { setTheme, theme } from '../theme';
import { TOOLS, createToolbar, visibleTools, type Tool } from './tools';

const bay = theme();
afterEach(() => { setTheme(bay); vi.unstubAllGlobals(); });

/** A just-enough DOM: elements with children, attributes and listeners, and a window that dispatches keydown. */
function fakeDom() {
  const keys: ((e: unknown) => void)[] = [];
  const el = (tag: string): any => {
    const e: any = { tag, children: [] as any[], attrs: {} as Record<string, string>, dataset: {} as Record<string, string>, style: { setProperty() {} }, listeners: {} as Record<string, () => void>, innerHTML: '' };
    e.appendChild = (c: any) => { e.children.push(c); return c; };
    e.append = (...c: any[]) => e.children.push(...c);
    e.setAttribute = (k: string, v: string) => { e.attrs[k] = v; };
    e.addEventListener = (k: string, f: () => void) => { e.listeners[k] = f; };
    Object.defineProperty(e, 'childElementCount', { get: () => e.children.length });
    return e;
  };
  vi.stubGlobal('document', { createElement: el });
  vi.stubGlobal('window', { addEventListener: (_: string, f: (e: unknown) => void) => keys.push(f) });
  return { press: (key: string) => keys.forEach((f) => f({ key, metaKey: false, ctrlKey: false, altKey: false })) };
}
const buttons = (bar: any): any[] => bar.children.flatMap((c: any) => (c.tag === 'div' ? c.children : []));

describe('tool map (R9-TS-10)', () => {
  it('the Bay shows all eleven tools in order: its ten themed ones and Props', () => {
    expect(visibleTools([])).toEqual(TOOLS.filter((t) => t.id !== 'field' && t.id !== 'bridge'));
    const t = theme().tools;
    expect(t.hidden).toEqual([]);
    expect(Object.keys(t.tools)).toHaveLength(10);
    expect(t.tools.pier.label).toBe('Pier');
    expect(t.tools.house.icon).toContain('<svg');
  });
  it('a hidden tool leaves the list; its divider moves on and none leads the bar', () => {
    expect(visibleTools(['pier', 'river', 'tree']).map((t) => t.id)).toEqual(['house', 'shop', 'road', 'props', 'raise', 'lower', 'paint', 'demolish']);
    expect(visibleTools(['river']).find((t) => t.id === 'tree')!.divider).toBe(true);
    expect(visibleTools(['house', 'shop']).map((t) => [t.id, !!t.divider])[0]).toEqual(['road', false]);
  });
  it('hidden tools have no button and their keys do nothing', () => {
    const d = fakeDom();
    setTheme({ ...bay, tools: { ...bay.tools, hidden: ['pier', 'tree'] as Tool[] } });
    const picked: Tool[] = [], bar = createToolbar({ appendChild() {} } as never, (t) => picked.push(t));
    d.press('4'); d.press('6'); d.press('5'); d.press('x');
    expect(picked).toEqual(['river', 'demolish']);
    expect(bar.tool).toBe('demolish');
  });
  it('the Bay toolbar has eleven buttons, all keys work and each has its label', () => {
    const d = fakeDom();
    let barEl: any;
    const picked: Tool[] = [];
    createToolbar({ appendChild: (c: unknown) => { barEl = c; } } as never, (t) => picked.push(t));
    expect(buttons(barEl).map((b) => b.dataset.tool)).toEqual(TOOLS.filter((t) => t.id !== 'field' && t.id !== 'bridge').map((t) => t.id));
    expect(buttons(barEl).find((b) => b.dataset.tool === 'props').attrs['aria-label']).toBe('Props');
    for (const b of buttons(barEl)) expect(b.innerHTML).toContain(`<span>${b.attrs['aria-label']}</span>`);
    d.press('p'); // (photo mode's key, never a tool's)
    for (const k of ['1', '2', '3', '4', '5', '6', 'o', '7', '8', '9', 'x']) d.press(k);
    expect(picked).toEqual(TOOLS.filter((t) => t.id !== 'field' && t.id !== 'bridge').map((t) => t.id));
  });
  it('a world with a hidden tool builds a toolbar without its button', () => {
    fakeDom();
    setTheme({ ...bay, tools: { ...bay.tools, hidden: ['pier'] as Tool[] } });
    let barEl: any;
    createToolbar({ appendChild: (c: unknown) => { barEl = c; } } as never, () => undefined);
    expect(buttons(barEl).map((b) => b.dataset.tool)).not.toContain('pier');
    expect(buttons(barEl)).toHaveLength(10);
  });
});
