// The Bay's tool map (R9-TS-10): the labels and line icons of Release 8 (moved from text.ts), and what each tool places. All ten tools are shown.
import type { Tool } from '../types';
import type { ToolsKit } from '../kits';

const svg = (d: string) => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
/** Simple line icons (24 px grid, drawn in the button's ink colour). */
const icons: Record<Exclude<Tool, 'field' | 'bridge' | 'props'>, string> = {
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

const labels: Record<Exclude<Tool, 'field' | 'bridge' | 'props'>, string> = { house: 'House', shop: 'Shop', road: 'Road', pier: 'Pier', river: 'River', tree: 'Tree', raise: 'Raise', lower: 'Lower', paint: 'Paint', demolish: 'Demolish' };


const places: Record<Exclude<Tool, 'field' | 'bridge' | 'props'>, string> = { house: 'A house', shop: 'A shop', road: 'A road', pier: 'A pier over the shallows', river: 'A river', tree: 'A tree', raise: 'Land one level higher', lower: 'Land one level lower', paint: 'Colour of a building', demolish: 'Takes a build away' };

export const tools: ToolsKit = {
  hidden: [],
  tools: Object.fromEntries((Object.keys(icons) as Exclude<Tool, 'field' | 'bridge' | 'props'>[]).map((t) => [t, { label: labels[t], icon: icons[t], places: places[t] }])) as ToolsKit['tools'],
};
