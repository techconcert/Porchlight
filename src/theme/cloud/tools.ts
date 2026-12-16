// Cloudrest tool map: House, Shop, Walk (plank and flag walks), Dock (airship docks over the edge), Stream, Pine.
import type { ToolsKit } from '../kits';
import { tools as bay } from '../bay/tools';

const svg = (d: string) => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const t = bay.tools;
export const tools: ToolsKit = {
  hidden: [],
  tools: {
    ...t,
    house: { label: 'House', places: 'A timber chalet on a stone base with a steep roof', icon: svg('<path d="M3.5 12 12 5l8.5 7"/><path d="M6 11v9h12v-9"/><path d="M10.5 20v-5h3v5"/>') },
    shop: { label: 'Shop', places: 'A workshop or trade house with a canvas awning', icon: t.shop.icon },
    road: { label: 'Walk', places: 'A plank or flag walk on brackets', icon: svg('<path d="M3 17h18"/><path d="M5 17v3M12 17v3M19 17v3"/><path d="M5 13h14M7 9h10"/>') },
    pier: { label: 'Dock', places: 'A timber airship dock out over the edge', icon: svg('<path d="M3 11h13"/><path d="M5 11v8M10 11v8M15 11v8"/><path d="M16 11l4-3M20 8v6"/>') },
    river: { label: 'Stream', places: 'A stream that spills over the island edge', icon: t.river.icon },
    tree: { label: 'Pine', places: 'A wind-bent mountain pine', icon: t.tree.icon },
  },
};
