// Red Dust tool map: House = Habitat, Shop = Lab, Road = Track, Pier = Landing pad, River = Pipeline, Tree = Greenhouse (the engine's tool ids and keys stay; the Pier is hidden this round (no water to build over); the landing pad is next round).
import type { ToolsKit } from '../kits';
import { tools as bay } from '../bay/tools';

const svg = (d: string) => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const t = bay.tools;
export const tools: ToolsKit = {
  hidden: ['pier'],
  tools: {
    ...t,
    house: { label: 'Habitat', places: 'A regolith habitat module with round viewports', icon: svg('<path d="M3.5 19v-6a8.5 8.5 0 0 1 17 0v6z"/><circle cx="12" cy="13" r="2"/><path d="M9 19v-3h6v3"/>') },
    shop: { label: 'Lab', places: 'A lab, canteen, plant, garage or clinic', icon: svg('<path d="M9 3h6M10 3v6l-5 9.5A1.5 1.5 0 0 0 6.3 21h11.4a1.5 1.5 0 0 0 1.3-2.5L14 9V3"/><path d="M7.5 15h9"/>') },
    road: { label: 'Track', places: 'A sintered regolith track edged with low berms', icon: svg('<path d="M4 20 9 4M20 20 15 4"/><path d="M12 6v2.5M12 11v2.5M12 16v2.5"/>') },
    pier: { label: 'Landing pad', places: 'A sintered landing pad with a blast berm (next round)', icon: svg('<circle cx="12" cy="12" r="8"/><path d="M9 15V9h3a2 2 0 0 1 0 4H9"/>') },
    river: { label: 'Pipeline', places: 'An insulated water pipeline on low trestles', icon: svg('<path d="M3 9h18M3 14h18"/><path d="M6 14v5M12 14v5M18 14v5"/><path d="M3 9v5M21 9v5"/>') },
    tree: { label: 'Greenhouse', places: 'A sealed greenhouse pod or a solar array', icon: svg('<path d="M4 18a8 8 0 0 1 16 0z"/><path d="M12 10v8M8.5 12.5 12 14.5l3.5-2"/>') },
  },
};
