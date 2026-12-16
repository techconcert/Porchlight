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
    pitch: 'A metallic research outpost on a red planet: panelled aluminium habitat modules, greenhouses and rovers under a butterscotch sky with two tiny moons, tended by astronauts in suits.',
    highlights: ['Brushed-metal habitat modules with round windows, half-buried in regolith', 'Dust storms, blue sunsets and two tiny moons', 'Astronauts in suits and six-wheeled rovers on regolith tracks'],
    load: () => import('./reddust').then((m) => m.reddustTheme),
  },
  {
    id: 'kelp', name: 'Kelp Hollow', status: 'playable', art: 'art/worlds/kelp.webp', accent: 0xf08a6c,
    pitch: 'A reef village under the sea: glass-bubble habitats grown over with coral, joined by multi-level walk-through tubes, with moon pools, kelp forests and bubble vents.',
    highlights: ['Glass-bubble habitats and multi-level walk-through tubes', 'Moon pools, pod subs and divers, with reef work sites for kelp, nets and coral', 'Rippling surface light, glowing plankton at night, jellyfish, rays and turtles'],
    load: () => import('./kelp').then((m) => m.kelpTheme),
  },
  {
    id: 'lantern', name: 'Lantern Valley', status: 'playable', art: 'art/worlds/lantern.webp', accent: 0xc2412d,
    pitch: 'An Edo and Qing era valley village of timber houses under curved tile roofs, with pagodas, stone lanes and floating lanterns.',
    highlights: ['Curved tile roofs with upturned eaves on timber frames, and pagodas', 'Blossom, maples and snow on the roofs', 'Palanquins, porters, ox carts and sampans'],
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
    id: 'wildwood', name: 'Wildwood', status: 'playable', art: 'art/worlds/wildwood.webp', accent: 0x6f8f4e,
    pitch: 'A forest with no humans: twelve animal species live their days, each with its own kind of den, along game trails and streams.',
    highlights: ['Twelve species with their own dens, burrows, lodges and nests', 'Game trails, streams, beaver dams and feeding spots', 'Strong seasons, fireflies at night and a giant hollow tree'],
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
