// Palm Oasis tool map: House = House, Shop = Stall, Road = Lane, River = Foggara, Tree = Palm. Pier (a well with a shaduf in a later phase) and Well are hidden or re-purposed: with a plain surround there is no water to build piers over.
// Phase 1 keeps the engine's tool ids (the Well has no engine tool of its own yet); the Pier is hidden.
import type { ToolsKit } from '../kits';
import { tools as bay } from '../bay/tools';

const svg = (d: string) => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const t = bay.tools;
export const tools: ToolsKit = {
  hidden: ['pier'],
  tools: {
    ...t,
    house: { label: 'House', places: 'A mudbrick house with a flat roof terrace', icon: svg('<path d="M4 20V9.5h16V20"/><path d="M4 9.5h3V7.5h4v2M14 9.5V7.5h6"/><path d="M10.5 20v-5a1.5 1.5 0 0 1 3 0v5"/>') },
    shop: { label: 'Stall', places: 'A stall in the souk: spices, pottery, weaving, lamps, dates', icon: svg('<path d="M3.5 10 5.5 5h13l2 5"/><path d="M3.5 10c0 2 2.2 2 2.8 0 .6 2 2.8 2 3.4 0 .6 2 2.8 2 3.4 0 .6 2 2.8 2 2.8 0"/><path d="M5.5 12.5V20M18.5 12.5V20"/>') },
    road: { label: 'Lane', places: 'A packed-earth lane', icon: t.road.icon },
    river: { label: 'Foggara', places: 'A foggara channel bringing water from under the dunes', icon: svg('<path d="M3 8c3 0 3-2 6-2s3 2 6 2 3-2 6-2"/><path d="M3 14c3 0 3-2 6-2s3 2 6 2 3-2 6-2"/><circle cx="6" cy="19" r="1.4"/><circle cx="12" cy="19" r="1.4"/><circle cx="18" cy="19" r="1.4"/>') },
    tree: { label: 'Palm', places: 'A date palm', icon: svg('<path d="M12 21V11"/><path d="M12 11c-1-3-4-4-7-3 2 0 4 1 5.5 3M12 11c1-3 4-4 7-3-2 0-4 1-5.5 3M12 11c-.5-3-2-5-4.5-6 2 .5 3.5 2 4.5 4M12 11c.5-3 2-5 4.5-6-2 .5-3.5 2-4.5 4"/>') },
  },
};
