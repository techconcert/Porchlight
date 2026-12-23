// The world registry (R9-TS-01): the one list of worlds. Names, sentences, accent colours and music tracks are data here (renaming a world or adding its track is a one-line change);
// UI, page title and photo or island-code words read the active world from here, never a literal. Each playable world's `load` is a dynamic import, so every world is its own chunk and the first load
// only carries the one that is chosen. Access (playable, coming soon, locked) is decided in access.ts, not here.
import type { Theme } from './types';

export type WorldId = 'bay' | 'reddust' | 'kelp' | 'lantern' | 'hearthmoor' | 'oasis' | 'frostfjord' | 'cloudrest' | 'wildwood' | 'proof';

export interface World {
  id: WorldId;
  /** Working name; final names come from the user later. */
  name: string;
  /** One sentence for the picker's panel, at most 60 characters (R15 #218). */
  pitch: string;
  /** Is the world built? A coming soon world has no `load`. */
  status: 'playable' | 'comingSoon';
  /** A characteristic colour of its palette (hex): its accent. */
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
    id: 'bay', name: 'Porchlight Bay', status: 'playable', accent: 0xffb86b,
    pitch: 'A cosy island town of cottages, streets and piers.',
    music: { title: 'Noon By The Bay', file: 'audio/noon-by-the-bay' },
    load: () => import('./bay').then((m) => m.bayTheme),
  },
  {
    id: 'reddust', name: 'Red Dust Outpost', status: 'playable', accent: 0xc9714a,
    pitch: 'A metal outpost where astronauts live and work on Mars.',
    load: () => import('./reddust').then((m) => m.reddustTheme),
  },
  {
    id: 'kelp', name: 'Kelp Hollow', status: 'playable', accent: 0xf08a6c,
    pitch: 'A village of glass bubbles on a coral reef.',
    load: () => import('./kelp').then((m) => m.kelpTheme),
  },
  {
    id: 'lantern', name: 'Lantern Valley', status: 'playable', accent: 0xc2412d,
    pitch: 'A lantern-lit valley of curved roofs and pagodas.',
    load: () => import('./lantern').then((m) => m.lanternTheme),
  },
  {
    id: 'hearthmoor', name: 'Hearthmoor', status: 'playable', accent: 0xa8322d,
    pitch: 'A medieval village of thatched cottages and stone keeps.',
    load: () => import('./hearthmoor').then((m) => m.hearthmoorTheme),
  },
  {
    id: 'oasis', name: 'Palm Oasis', status: 'playable', accent: 0x2f6e9e,
    pitch: 'A mudbrick desert town around palms and water channels.',
    load: () => import('./oasis').then((m) => m.oasisTheme),
  },
  {
    id: 'frostfjord', name: 'Frostfjord', status: 'playable', accent: 0x6ee7b7,
    pitch: 'A Viking settlement of longhouses under the northern lights.',
    load: () => import('./frostfjord').then((m) => m.frostfjordTheme),
  },
  {
    id: 'cloudrest', name: 'Cloudrest', status: 'playable', accent: 0x9cc9e8,
    pitch: 'Floating islands joined by sky bridges and airships.',
    load: () => import('./cloud').then((m) => m.cloudTheme),
  },
  {
    id: 'wildwood', name: 'Wildwood', status: 'playable', accent: 0x6f8f4e,
    pitch: 'An old forest where only animals live.',
    load: () => import('./wildwood').then((m) => m.wildwoodTheme),
  },
  {
    id: 'proof', name: 'Proof world', status: 'playable', accent: 0x8e7cc3, dev: true,
    pitch: 'Developer proof of the theme hooks.',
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
