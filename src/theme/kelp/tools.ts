// Kelp Hollow tool map: House = Habitat, Shop = Workshop, Road = Tube, Pier = Moon pool, River = Vent, Tree = Kelp (the engine's tool ids and keys stay). The Tube is a plain road for now (multi-level tubes are #140 #141).
import type { ToolsKit } from '../kits';
import { tools as bay } from '../bay/tools';

const svg = (d: string) => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const t = bay.tools;
export const tools: ToolsKit = {
  hidden: [],
  tools: {
    ...t,
    house: { label: 'Habitat', places: 'A pressure-hull habitat with round viewports and reef growing on it', icon: svg('<rect x="4" y="7" width="16" height="11" rx="5.5"/><circle cx="9" cy="12.5" r="1.6"/><circle cx="15" cy="12.5" r="1.6"/><path d="M8 18v2.5M16 18v2.5"/>') },
    shop: { label: 'Workshop', places: 'A kelp kitchen, pearl shed, dive locker, coral lab, map maker or lamp shop', icon: svg('<path d="M4 18a8 8 0 0 1 16 0z"/><path d="M12 10V6M10 6h4"/><circle cx="12" cy="14.5" r="1.4"/>') },
    road: { label: 'Tube', places: 'A walkable tube corridor between habitats', icon: svg('<path d="M3 9h18M3 15h18"/><path d="M7 9v6M12 9v6M17 9v6"/>') },
    pier: { label: 'Moon pool', places: 'A moon pool dock with a longline buoy', icon: svg('<ellipse cx="12" cy="14" rx="7.5" ry="4"/><path d="M12 10V4"/><path d="M12 4l4 1.5L12 7"/>') },
    river: { label: 'Vent', places: 'A cracked vent line with streams of rising bubbles', icon: svg('<path d="M4 20c4-1 12-1 16 0"/><circle cx="9" cy="14" r="1.3"/><circle cx="13" cy="9.5" r="1.8"/><circle cx="12" cy="4.5" r="1"/>') },
    tree: { label: 'Kelp', places: 'Kelp stalks, sea fans and coral heads', icon: svg('<path d="M9 21c-3-4 2-6-1-10 3 1 1-4 2-7"/><path d="M15 21c3-5-2-6 1-10"/>') },
  },
};
