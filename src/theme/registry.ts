// The world registry (R9-TS-01): the one list of worlds. Names, pitches, highlights, card art, accent colours and music tracks are data here (renaming a world or adding its track is a one-line change);
// UI, page title and photo or island-code words read the active world from here, never a literal. Each playable world's `load` is a dynamic import, so every world is its own chunk and the first load
// only carries the one that is chosen. Access (playable, coming soon, locked) is decided in access.ts, not here.
import type { Theme } from './types';

export type WorldId = 'bay' | 'reddust' | 'kelp' | 'lantern' | 'hearthmoor' | 'oasis' | 'frostfjord' | 'cloudrest' | 'wildwood' | 'proof';

export interface World {
  id: WorldId;
  /** Working name; final names come from the user later. */
  name: string;
  pitch: string;
  highlights: readonly [string, string, string];
  /** Is the world built? A coming soon world has no `load`. */
  status: 'playable' | 'comingSoon';
  /** Picker card art (R9-WP-06), relative to the site root. */
  art: string;
  /** A characteristic colour of its palette (hex): the card's accent. */
  accent: number;
  /** Optional music track: its title and the file path without extension (public/, `.webm` and `.m4a` beside each other). A world without one plays no music. */
  music?: { title: string; file: string };
  /** Lazy loader of the world's `Theme` (a dynamic import, its own chunk). */
  load?: () => Promise<Theme>;
  /** An implemented world that is not available to the player (R9-WP-04): no world sets it in Release 9. */
  locked?: boolean;
  /** A developer-only world (the proof theme): playable only with `?worlds=all`, and never listed in the picker (`PICKER_WORLDS`). */
  dev?: boolean;
}

export const WORLDS: readonly World[] = [
  {
    id: 'bay', name: 'Porchlight Bay', status: 'playable', art: 'art/worlds/bay.webp', accent: 0xffb86b,
    pitch: 'A cosy island town of cottages, streets and piers, with a sea, rivers and a sunny little life of its own.',
    highlights: ['Cream cottages with shingled roofs and timber frames', 'A coast with beaches, piers, a lighthouse and a ferry', 'Rivers, hills, seasons, weather and festivals'],
    music: { title: 'Noon By The Bay', file: 'audio/noon-by-the-bay' },
    load: () => import('./bay').then((m) => m.bayTheme),
  },
  {
    id: 'reddust', name: 'Red Dust Outpost', status: 'playable', art: 'art/worlds/reddust.webp', accent: 0xc9714a,
    pitch: 'A research outpost on a red planet: bunkered regolith habitats, greenhouses and rovers under a butterscotch sky with two tiny moons.',
    highlights: ['Round-windowed habitat modules under regolith', 'Dust storms, blue sunsets and two tiny moons', 'Suited scientists and six-wheeled rovers on regolith tracks'],
    load: () => import('./reddust').then((m) => m.reddustTheme),
  },
  {
    id: 'kelp', name: 'Kelp Hollow', status: 'playable', art: 'art/worlds/kelp.webp', accent: 0xf08a6c, dev: true,
    pitch: 'A reef habitat village under the sea: pressure-hull homes grown over with coral, joined by walk-through tubes, with kelp forests and bubble vents.',
    highlights: ['Pressure-hull habitats with brass-ringed viewports and reef growing on them', 'Rippling light from the surface, caustics on the sand and glowing plankton at night', 'Pod subs, divers, jellyfish, rays and turtles'],
    load: () => import('./kelp').then((m) => m.kelpTheme),
  },
  {
    id: 'lantern', name: 'Lantern Valley', status: 'playable', art: 'art/worlds/lantern.webp', accent: 0xc2412d,
    pitch: 'A valley village that blends Chinese and Japanese motifs, with curved roofs, stone lanes and floating lanterns.',
    highlights: ['Upturned eaves, horse-head walls and paper lattice', 'Blossom, maples and snow on curved roofs', 'Palanquins, porters, ox carts and sampans'],
    load: () => import('./lantern').then((m) => m.lanternTheme),
  },
  {
    id: 'hearthmoor', name: 'Hearthmoor', status: 'playable', art: 'art/worlds/hearthmoor.webp', accent: 0xa8322d,
    pitch: 'A medieval village of thatched wattle-and-daub cottages on earth lanes, with stone keeps and a castle.',
    highlights: ['Thatched cottages in their own yards, stone for anything taller', 'Castle keeps, waterwheel mills and cobbled squares', 'Horse carts, cogs at sea and torchlit nights'],
    load: () => import('./hearthmoor').then((m) => m.hearthmoorTheme),
  },
  {
    id: 'oasis', name: 'Palm Oasis', status: 'playable', art: 'art/worlds/oasis.webp', accent: 0x2f6e9e,
    pitch: 'A Saharan oasis town of whitewashed mudbrick around foggara channels and date palms, with a busy souk.',
    highlights: ['Flat-roofed mudbrick houses and blue-green doors', 'Date palms, channels and camel strings crossing the dunes', 'Oil-lamp nights under an indigo sky'],
    load: () => import('./oasis').then((m) => m.oasisTheme),
  },
  {
    id: 'frostfjord', name: 'Frostfjord', status: 'playable', art: 'art/worlds/frostfjord.webp', accent: 0x6ee7b7,
    pitch: 'A Viking fjord settlement of stave longhouses under turf and snow, with longships and northern lights.',
    highlights: ['Longhouses with dragon gables and tiered stave halls', 'A frozen sea with fishing huts that melts in summer', 'Dog sleds, longships and aurora nights'],
    load: () => import('./frostfjord').then((m) => m.frostfjordTheme),
  },
  {
    id: 'cloudrest', name: 'Cloudrest', status: 'playable', art: 'art/worlds/cloudrest.webp', accent: 0x9cc9e8,
    pitch: 'A town of sky islands above a sea of clouds, with canvas houses, airships and rope bridges.',
    highlights: ['Canvas-and-timber houses with sail roofs', 'Waterfalls pouring off the island edge', 'Airships, gondolas and kites'],
    load: () => import('./cloud').then((m) => m.cloudTheme),
  },
  {
    id: 'wildwood', name: 'Wildwood', status: 'playable', art: 'art/worlds/wildwood.webp', accent: 0x6f8f4e, dev: true,
    pitch: 'A forest where animals build the town: dens, burrows and game trails instead of houses and roads.',
    highlights: ['Dens, rock outcrops and a giant hollow tree', 'Foxes, deer, bears and bird flocks as residents', 'Beaver dams, feeding spots and strong seasons'],
    load: () => import('./wildwood').then((m) => m.wildwoodTheme),
  },
  {
    id: 'proof', name: 'Proof world', status: 'playable', art: 'art/worlds/bay.webp', accent: 0x8e7cc3, dev: true,
    pitch: 'Developer proof of the theme hooks: lilac and teal, a plain surround, a flying drone and a sketching resident.',
    highlights: ['No water at all', 'Flying drones that never park', 'Sketching residents'],
    load: () => import('./proof').then((m) => m.proofTheme),
  },
];

/** The worlds the picker lists: everything but the developer-only ones. */
export const PICKER_WORLDS: readonly World[] = WORLDS.filter((w) => !w.dev);

export const isWorldId = (id: unknown): id is WorldId => WORLDS.some((w) => w.id === id);
/** The world with this id. */
export const world = (id: WorldId): World => WORLDS.find((w) => w.id === id)!;

/** The world this page runs: fixed at boot (boot.ts), like the theme. */
let active: WorldId = 'bay';
export const activeWorld = (): World => world(active);
export const setActiveWorld = (id: WorldId): void => { active = id; };
