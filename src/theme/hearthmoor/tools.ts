// Hearthmoor tool map: House = Cottage, Shop = Workshop, Road = Lane, Pier = Quay, River = Mill race, Tree = Oak; the rest as in the Bay.
import type { ToolsKit } from '../kits';
import { tools as bay } from '../bay/tools';

const svg = (d: string) => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const t = bay.tools;
export const tools: ToolsKit = {
  hidden: [],
  tools: {
    ...t,
    house: { label: 'Cottage', places: 'A half-timbered cottage', icon: svg('<path d="M3.5 12 12 4.5 20.5 12"/><path d="M5.5 11v8.5h13V11"/><path d="M5.5 15h13M10 19.5v-4h4v4"/>') },
    shop: { label: 'Workshop', places: 'A workshop: smithy, tavern, baker...', icon: svg('<path d="M4 9h13c0 2.5-2 3.5-5 3.5v2.5h3.5V18H8.5v-3H10v-2.5C7 12 5 11 4 9z"/><path d="M17 9h3"/>') },
    road: { label: 'Lane', places: 'A packed-earth lane', icon: t.road.icon },
    pier: { label: 'Quay', places: 'A timber quay over the shallows', icon: svg('<path d="M3 20h18M7 20V8h8"/><path d="M15 8v4M13 12h4"/><path d="M7 11l4-3"/>') },
    river: { label: 'Mill race', places: 'A mill race', icon: t.river.icon },
    field: { label: 'Field', places: 'A strip field of the common field', icon: svg('<path d="M3 8c5-2 13-2 18 0M3 12.5c5-2 13-2 18 0M3 17c5-2 13-2 18 0"/><path d="M4 6v13M20 6v13" opacity=".45"/>') },
    tree: { label: 'Oak', places: 'An oak', icon: svg('<circle cx="9" cy="9.5" r="4.2"/><circle cx="15" cy="9.5" r="4.2"/><circle cx="12" cy="6.5" r="3.6"/><path d="M12 12.5v8"/>') },
  },
};
