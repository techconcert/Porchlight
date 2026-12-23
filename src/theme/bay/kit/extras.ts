/**
 * Optional looks a world can ask of the cottage kit (R10 Frostfjord). The Bay asks for none, so every default here is today's geometry, byte for byte.
 * A world wraps `kit.building` in `withExtras` (the build is synchronous, so a module-level slot is safe); walls, roofs and chimneys read `extras()`.
 */
export interface Extras {
  /** Walls clad in horizontal lap boards (soft ridges) instead of pillowed plaster; no knee braces. */
  clad?: boolean;
  /** Roof covering per shingle style of the corner: `sod` (lumpy turf), `plank` (standing seams), or `null` for the Bay's tiles. */
  cover?: (style: number) => 'sod' | 'plank' | null;
  /** A thick soft snow cap (slot SNOWCAP) over every roof, overhanging the eaves; the season shader hides it when there is no snow. */
  snow?: boolean;
  /** A hoist beam with a pulley at the apex of every gable end (wharf houses). */
  hoist?: boolean;
  /** Viking Age look (Frostfjord): vertical stave walls bowed outward, slanting buttress posts, tiny shuttered openings under the eave, a carved door frame, torch not lantern, no shop awnings or flower boxes, tier skirt roofs on stacked floors, smoke holes not chimneys, crossed bargeboards ending in dragon heads. */
  viking?: boolean;
  /** Medieval peasant and castle look (Hearthmoor): gable ends carry a dark vent slit, never a glazed window; keep tops are pitched slate roofs under the parapet. */
  rustic?: boolean;
  /** Palm Oasis (R11): flat mud roofs: every terrace deck is a plain trodden-earth floor with a low rounded mud parapet in the wall colour (no coping, iron rail, bushes, barrels or benches). */
  mud?: boolean;
  /** Lantern Valley (R11): East Asian look: curved tile roofs with upturned eaves, wide overhang and raised ridge ends, stepped horse-head firewalls on tall gables, paper-lattice windows, noren over shop doors. */
  eastern?: boolean;
  /** Cloudrest (R12): Alpine chalets: a whitewashed ground storey on the rubble plinth, dark horizontal-board upper storeys, shuttered windows, some carved balconies, deep eaves with rafter ends, plain stone stacks, no round towers or domes. */
  alpine?: boolean;
  /** Cloudrest sky village: billowed roofs, and a round glass lookout in place of the cupola. */
  airy?: boolean;
  /** Red Dust Outpost (R12): 3D-printed regolith habitats: layered print lines on the walls, shallow domes over every roof cell (no deck, no parapet), a regolith berm heaped on the lower walls, round viewports with a metal ring, a deep airlock surround round every door. */
  hab?: boolean;
  /** Wildwood (R13): an animal den, not a house: earth and rock walls with no window, door frame, step, timber or beam ends; every opening is a blind wall except the door, which is a plain dark den mouth. */
  wild?: boolean;
  /** Kelp Hollow (R13): pressure-hull habitats: painted steel plate walls with weld seams and rivet rows, small round viewports with thick brass rings, rounded hull caps for roofs (no decks), a ballast pad at the base, a wet-porch hatch, and reef growth (coral heads, sponges, kelp tufts) on the pad and the roof. Implies the `hab` wall paths. */
  hull?: boolean;
  /** Kelp Hollow: corner mask (canonical corners) of the tall hulls (three storeys or more): each carries a surface buoy mast on its cap. */
  mast?: number;
  /** Shell worlds (R14; Red Dust, Palm Oasis): render/shells.ts draws walls, openings, doors and roofs; the kit cell draws none of them. */
  shell?: boolean;
  /** Stout chimneys; with `render` some are white-rendered instead of stone. */
  stout?: { render: boolean };
}
const NONE: Extras = {};
let cur: Extras = NONE;
export const extras = (): Extras => cur;
export function withExtras<T>(e: Extras, f: () => T): T {
  const prev = cur;
  cur = e;
  try { return f(); } finally { cur = prev; }
}
