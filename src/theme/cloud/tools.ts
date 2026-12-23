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
    raise: { label: 'Island', places: 'New ground raised out of the clouds; it joins an island it touches', icon: svg('<path d="M4 9h16l-3 5-3 2-2 4-2-4-3-2z"/><path d="M12 2.5v4M10 4.5h4"/>') },
    lower: { label: 'Break', places: 'Break ground away; a cut island floats on as two', icon: svg('<path d="M3 9h8l-1.5 3 2 2-2.5 5-2-5-3-2z"/><path d="M14 9h7l-2.5 5-2.5 2-1-4z"/>') },
    bridge: { label: 'Bridge', places: 'A rope sky bridge: tap the edge of one island, then another', icon: svg('<path d="M3 8c3 7 15 7 18 0"/><path d="M3 5v8M21 5v8M8 12.500v-4M12 13.500v-4M16 12.500v-4"/>') },
    tree: { label: 'Pine', places: 'A wind-bent mountain pine', icon: t.tree.icon },
  },
};
