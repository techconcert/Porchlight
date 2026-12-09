// Frostfjord tool map (R10 #159): House, Shop, Lane, Boathouse, Stream, Fir. The Bay's line icons, with new ones for the boathouse and the fir.
import type { ToolsKit } from '../kits';
import type { Tool } from '../types';
import { bayTheme } from '../bay';

const svg = (d: string) => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const bay = bayTheme.tools.tools;

const own: Partial<Record<Tool, { label: string; icon: string; places: string }>> = {
  road: { label: 'Lane', icon: bay.road.icon, places: 'A snow-packed lane for sleds' },
  pier: { label: 'Boathouse', icon: svg('<path d="M3 20h18"/><path d="M5 20v-6M19 20v-6"/><path d="M4 14l8-8 8 8z"/><path d="M10 20v-4h4v4"/>'), places: 'A boathouse on stilts over the shallows' },
  river: { label: 'Stream', icon: bay.river.icon, places: 'A stream' },
  tree: { label: 'Fir', icon: svg('<path d="M12 3l-4.5 6h2.5L6 14.5h3.5L5 20h14l-4.5-5.5H18L14 9h2.5z"/><path d="M12 20v2"/>'), places: 'A fir tree' },
};

export const tools: ToolsKit = {
  hidden: [],
  tools: { ...bay, ...own } as ToolsKit['tools'],
};
