// Lantern Valley tool map: House, Stall, Lane, Jetty, Canal, Pine; the rest as in the Bay.
import type { ToolsKit } from '../kits';
import { tools as bay } from '../bay/tools';

const svg = (d: string) => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const t = bay.tools;
export const tools: ToolsKit = {
  hidden: [],
  tools: {
    ...t,
    house: { label: 'House', places: 'A courtyard house with a tiled or thatched roof', icon: svg('<path d="M2.5 11c4-.5 7-2.5 9.5-6 2.5 3.5 5.5 5.5 9.5 6"/><path d="M5.5 11v8.5h13V11"/><path d="M10 19.5v-4.5h4v4.5"/>') },
    shop: { label: 'Stall', places: 'A stall or shop: teahouse, noodles, silk, paper...', icon: svg('<path d="M4 9.5c2-1 4-1 8 0s6 1 8 0"/><path d="M6 10v9M18 10v9M6 19h12"/><path d="M9 12.5v3M15 12.5v3"/>') },
    road: { label: 'Lane', places: 'A stone-flag lane', icon: svg('<path d="M8 20 10 4M16 20 14 4"/><path d="M9.2 15h5.6M9.6 10h4.8"/>') },
    pier: { label: 'Jetty', places: 'A wooden jetty over the shallows', icon: svg('<path d="M3 9h18M3 13h18"/><path d="M6 13v7M12 13v7M18 13v7"/><path d="M12 3.5v3.5"/>') },
    river: { label: 'Canal', places: 'A narrow stone-banked canal', icon: t.river.icon },
    tree: { label: 'Pine', places: 'A pine', icon: svg('<path d="M12 3 7.5 10h9z"/><path d="M12 8 6.5 15.5h11z"/><path d="M12 13 5.5 21h13z"/>') },
  },
};
