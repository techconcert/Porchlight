// Wildwood tool map: Den (House), Feeding spot (Shop), Trail (Road), Dam (Pier), Stream (River), Tree.
import type { ToolsKit } from '../kits';
import { tools as bay } from '../bay/tools';

const svg = (d: string) => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const t = bay.tools;
export const tools: ToolsKit = {
  hidden: [],
  tools: {
    ...t,
    house: { label: 'Den', places: 'A burrow, sett or rock den for a family of animals', icon: svg('<path d="M3 19a9 9 0 0 1 18 0z"/><path d="M9.5 19a2.5 2.5 0 0 1 5 0"/>') },
    shop: { label: 'Feeding spot', places: 'A berry thicket, nut stumps, a fishing pond, a bee oak, clover or a salt lick', icon: svg('<circle cx="9" cy="14" r="3"/><circle cx="15" cy="14" r="3"/><circle cx="12" cy="9" r="3"/><path d="M12 6V3"/>') },
    road: { label: 'Trail', places: 'A narrow game trail trodden into the earth', icon: svg('<path d="M5 20c0-6 5-5 5-10S8 6 11 3"/><path d="M13 21c0-4 4-4 4-8"/>') },
    pier: { label: 'Dam', places: 'A beaver dam of sticks and mud across the shallows', icon: svg('<path d="M3 12h18"/><path d="M5 12l1-4M9 12l1-5M13 12l1-4M17 12l1-5"/><path d="M3 17c3-2 6 2 9 0s6-2 9 0"/>') },
    river: { label: 'Stream', places: 'A running stream', icon: t.river.icon },
    tree: { label: 'Tree', places: 'An oak, birch or spruce', icon: t.tree.icon },
  },
};
