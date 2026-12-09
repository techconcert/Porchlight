// Sub-kit contracts of a world theme (R9-TS-03). Sky, surround, open sea, mobility, residents, sound, tools and the building rules are defined here so a world can fill them now;
// the render, sim and audio code that should read them moves over in phase B (the TODO(R9-TS-xx) markers name the issue). Until then the engine still reads the older fields they mirror.
import type { Tool, SkyKey } from './types';
import type { Mood } from '../town/life';

/**
 * Sky (R9-TS-05). Engine-owned: the dome, fog, sun and moon objects, the light rig, the hour-to-keyframe blend (render/daylight.ts) and weather tinting.
 * Theme-owned: which kind of sky it is and its keyframes by hour (horizon, zenith, sun, hemisphere light, water tint, exposure).
 * TODO(R9-TS-05): render/daylight.ts and render/scene.ts read `sky` instead of `palette.skyKeys`; `space` and `waterSurface` are stubs until their worlds.
 */
export interface SkyKit {
  kind: 'dome' | 'space' | 'waterSurface';
  keys: readonly SkyKey[];
}

/**
 * Surround (R9-TS-04): what lies beyond the buildable land. Engine-owned: the coastline mask (grid/shore.ts), the shore distance field, the shallows band, the mesh and shaders of render/sea.ts.
 * Theme-owned: the kind and its colours. Only `sea` is implemented; `plain` (regolith, dunes), `cloudSea` and `seaFloor` are stubs.
 * TODO(R9-TS-04): render/sea.ts, mouth.ts and the water-aware code (piers, river mouths, ferry, finds) branch on `kind`; the colours then leave `palette.sea`, `palette.sand`, `wet` and `bed`.
 */
export interface SurroundKit {
  kind: 'sea' | 'plain' | 'cloudSea' | 'seaFloor';
  /** Shallow, mid and deep water and the day tone (hex); a `plain` surround ignores them. */
  water: { shallow: number; mid: number; deep: number; day: number };
  /** Dry beach, wet sand at the water and the seabed (hex). */
  shore: { sand: number; wet: number; bed: number };
}

/**
 * Open sea and wildlife (R9-TS-06): lighthouse, islets and their cottages, boats, the ferry route, birds, ducks, fish, whales and the other sea life. Each can be absent.
 * Engine-owned: placement from the map seed, the paths and the animation (render/opensea.ts, wildlife.ts, sealife.ts, the ferry route). Theme-owned: whether each exists, and the builders and words.
 * TODO(R9-TS-06): those renderers read these flags and the builders move here; the ferry (`Theme.ferry`) and wildlife builders move under this kit.
 */
export interface OpenSeaKit {
  islets: boolean;
  lighthouse: boolean;
  boats: boolean;
  /** Dolphins, whales, fish and gulls over the open sea. */
  seaLife: boolean;
  /** Ducks, birds and the other animals of the town's habitat (town/wildlife.ts). */
  wildlife: boolean;
  /** Is there a ferry to the islets (needs islets)? */
  ferry: boolean;
}

/**
 * One kind of vehicle (R9-TS-07). Engine-owned: the road graph, A*, give-way rules, parking bays, the car cap. Theme-owned: the list, looks, shares and behaviour numbers.
 * TODO(R9-TS-07): replaces `CarKind` and the fixed hatch/van pair in town/traffic.ts and render/figures.ts; `build` then lives here instead of `PropKit.car`.
 */
export interface VehicleKind {
  id: string;
  /** Share of cars of this kind, in percent (shares sum to 100). */
  share: number;
  /** Multiplier on the engine's driving speed. */
  speed: number;
  /** Height of the vehicle above the road surface in world units (0 on the ground; airships and subs more). */
  travelHeight: number;
  /** Does it park in marked bays? */
  parks: boolean;
}
export interface MobilityKit { vehicles: readonly VehicleKind[] }

/**
 * An outdoor act (R9-TS-08): something a resident does at a spot near home. Engine-owned: scheduling, the spots, the walk to them and the follow card. Theme-owned: the list and what each looks and reads like.
 * TODO(R9-TS-08): `Act` in town/life.ts, `OutKind` in town/outdoors.ts and `ThemeText.life.doing` become data from this list.
 */
export interface ActDef {
  id: string;
  /** Game-hour windows [from, to) in which it may start. */
  hours: readonly (readonly [number, number])[];
  /** Thought bubble at an hour, or none. */
  mood: (hour: number) => Mood | null;
  /** Follow-card sentence. */
  doing: string;
  /** Pose: 1 upright, below 1 kneeling or sitting. */
  squash: number;
}
/**
 * Residents (R9-TS-08). Engine-owned: households, daily routine timing, A* on the sidewalk graph, bubbles and greetings. Theme-owned: the outdoor acts, the words for home and work.
 * (Names and sentences stay in `ThemeText.life` until phase B.)
 */
export interface ResidentsKit {
  acts: readonly ActDef[];
  /** Words for where a resident sleeps and where they work. */
  words: { home: string; work: string };
}

/**
 * Sound recipe (R9-TS-09). Engine-owned: the audio graph, the mix rules (audio/mix.ts), slew, the sliders and mute. Theme-owned: which layers and one-shot events exist and what drives each;
 * the synthesis parameters stay in audio/engine.ts until phase B. Music is not here: it is the registry's optional track for the world.
 * TODO(R9-TS-09): audio/mix.ts and audio/engine.ts read these lists instead of the fixed LAYERS and EVENTS.
 */
export type SoundDriver = 'always' | 'coast' | 'river' | 'fall' | 'walkers' | 'night' | 'rain' | 'day';
export interface SoundKit {
  layers: readonly { id: string; drivenBy: SoundDriver }[];
  events: readonly { id: string; rate: 'bird' | 'gull' | 'town' }[];
}

/**
 * Tool map (R9-TS-10). The ten tool ids, their keys and order stay engine-owned (ui/tools.ts). Theme-owned: what each tool places (words), and which are hidden.
 * Labels and icons are still `ThemeText.tools`. TODO(R9-TS-10): ui/tools.ts skips `hidden` tools and their keys; labels and icons move here.
 */
export interface ToolsKit {
  hidden: readonly Tool[];
  /** What the tool places, for hints and docs. */
  places: Readonly<Record<Tool, string>>;
}

/**
 * Facade rules (R9-TS-11): which wall kinds may face what. Engine-owned: the door, garage and window search (town/buildings.ts, render/town/specs.ts). Theme-owned: the rules, so a world can say burrow mouths face trails.
 * Only `windowsOnOpenWallsOnly` is read today (blindArms). TODO(R9-TS-11, a world that needs it): town/buildings.ts reads `doorsFaceSidewalk` and `garagesFaceStreet` when it picks door and garage walls.
 */
export interface FacadeRules {
  /** Doors face sidewalks only. */
  doorsFaceSidewalk: boolean;
  /** Garage entrances face streets only. */
  garagesFaceStreet: boolean;
  /** Windows only on walls facing open space (none on walls that face or touch another building). */
  windowsOnOpenWallsOnly: boolean;
}

/**
 * Building tunables and rules of a world (R9-TS-11). Engine-owned: scale, grid, terrain, tiers and sim numbers (src/config.ts). Theme-owned: the numbers that shape its own roofs, terraces and
 * chimneys, and the facade rules. The Bay's values are today's.
 */
export interface BuildRules {
  facade: FacadeRules;
  /** Roof rise above the top floor, in floors; shared by every roof piece so neighbours meet. */
  roofRise: number;
  /** Terraces: coping height and overhang, rail height, chance of a prop per quadrant, the highest point of anything on a deck (world units). */
  terrace: { copeH: number; copeOver: number; railH: number; propChance: number; maxH: number };
  /** Window columns on a tower face. */
  towerWindowCols: number;
  /** Shingle style weights per district (percent) and columns per quadrant side. */
  shingle: { weights: readonly number[]; cols: readonly number[] };
  /** Chance that a gable end, and a building with only hips, carries a chimney. */
  chimney: { gable: number; hip: number };
}
