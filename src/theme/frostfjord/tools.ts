// Frostfjord tool map (R10 #159): House, Shop, Lane, Jetty, Stream, Fir. The Bay's line icons, with new ones for the jetty and the fir.
import type { ToolsKit } from '../kits';
import type { Tool } from '../types';
import { bayTheme } from '../bay';

const svg = (d: string) => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const bay = bayTheme.tools.tools;

const own: Partial<Record<Tool, { label: string; icon: string; places: string }>> = {
  road: { label: 'Lane', icon: bay.road.icon, places: 'A snow-packed lane for sleds' },
  pier: { label: 'Jetty', icon: svg('<path d="M2 12h20"/><path d="M6 12v8M12 12v8M18 12v8"/><path d="M2 20h20" opacity=".4"/>'), places: 'A timber jetty out over the shallows' },
  river: { label: 'Stream', icon: bay.river.icon, places: 'A stream' },
  tree: { label: 'Fir', icon: svg('<path d="M12 3l-4.5 6h2.5L6 14.5h3.5L5 20h14l-4.5-5.5H18L14 9h2.5z"/><path d="M12 20v2"/>'), places: 'A fir tree' },
};

export const tools: ToolsKit = {
  hidden: [],
  tools: { ...bay, ...own } as ToolsKit['tools'],
};
