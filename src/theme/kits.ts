import type { Character, Seat } from './people';
// Sub-kit contracts of a world theme (R9-TS-03). Sky, surround, open sea, mobility, residents, sound, tools and the building rules are defined here so a world can fill them now;
// the render, sim and audio code that should read them moves over in phase B (the TODO(R9-TS-xx) markers name the issue). Until then the engine still reads the older fields they mirror.
import type { ShellKit } from '../render/shells';
import type { PersonKind, Tool, SkyKey } from './types';
import type { Builder, RGB } from './geo';
import type { BufferGeometry } from 'three';
import type { Mood } from '../town/life';
import type { Haunt } from '../town/around';

/**
 * Sky (R9-TS-05). Engine-owned: the dome, fog, sun and moon objects, the light rig, the hour-to-keyframe blend (render/daylight.ts) and weather tinting.
 * Theme-owned: which kind of sky it is and its keyframes by hour (horizon, zenith, sun, hemisphere light, water tint, exposure).
 * (R9-TS-05 done: render/daylight.ts and render/scene.ts read `sky.keys`; `render/scene.ts` `assertSky` throws on a kind that is not built yet.)
 * Kinds: `dome` is today's. Stubs, not built: `space` (black-violet dome with stars and a planet, no horizon haze, fog near black, the "sun" a hard white key light and no moon) and
 * `waterSurface` (a rippling surface seen from below: caustic light on the ground, fog the water tint, the dome replaced by a bright surface plane).
 */
export interface SkyKit {
  kind: 'dome' | 'space' | 'waterSurface';
  /** (R12) `space` is built as the Mars variant (render/marssky.ts): a small sun with a blue sunset glow, stars and two moons over the dome (no planet); a thin sky, so the keys are butterscotch by day and near black at night. */
  keys: readonly SkyKey[];
  /** Soft aurora curtains in the night sky of the dome (Frostfjord). Absent: none are built. */
  aurora?: boolean;
}

/**
 * Surround (R9-TS-04): what lies beyond the buildable land. Engine-owned: the coastline mask (grid/shore.ts), the shore distance field, the shallows band, the mesh and shaders of render/sea.ts.
 * Theme-owned: the kind and its colours. `sea` (today) and `plain` are implemented; `cloudSea` and `seaFloor` are typed stubs (render/surround.ts throws on them).
 * `plain`: no water, surf, foam or seabed, one flat colour (`plain`) at ground level round the land; river mouths, foam rings and the shore plane cut-outs are no-ops, and the open sea, sea life,
 * ferry and beach finds are not built (`hasWater`, src/theme/surround.ts, is what the sound side reads to drop sea sounds).
 * Stubs: `cloudSea` (sky islands: a soft cloud layer under the land, edges fade into mist, no waterline; the coast field becomes the cloud edge) and `seaFloor` (underwater trench:
 * the sea is the sky, the surround is a sandy floor falling to a dark trench, shallows become a lit shelf).
 * The Bay's colours still also sit in `palette.sea`, `sand`, `wet` and `bed` (the baked vertex colours read them); the engine reads these here.
 */
export interface SurroundKit {
  kind: 'sea' | 'plain' | 'cloudSea' | 'seaFloor';
  /** Shallow, mid and deep water and the day tone (hex); a `plain` surround ignores them. */
  water: { shallow: number; mid: number; deep: number; day: number };
  /** Dry beach, wet sand at the water and the seabed (hex). */
  shore: { sand: number; wet: number; bed: number };
  /** Colour of the flat ground of a `plain` surround (hex); ignored by the other kinds. */
  plain?: number;
  /** A `plain` surround of rolling dunes (Palm Oasis): the plain is a displaced mesh instead of a flat disc: a pale salt-flat band round the land (`salt`), dunes rising beyond it (shaded `trough` to `crest`) and fading into the heat `haze` colour with distance. Absent: the flat disc. */
  dunes?: { crest: number; trough: number; salt: number; haze: number; /** Red Dust (R12): the plain is cratered regolith instead of dune ridges: this many craters (bowl and raised rim) on gentle swells; `salt` is then the pale printed-regolith band round the land. */ craters?: { count: number } };
  /** `cloudSea` (Cloudrest): a drifting airship far out in the cloud sea, built once at the origin heading +x (about 1 unit long at scale 1; the surround scales and flies it). Absent: none. */
  skyShip?: (b: Builder, lod: number) => void;
  /** Cloudrest landmarks, built in a local frame (foot at the origin, +y up, front +z) and set on the island's rim by render/cloudsea.ts. */
  landmarks?: { mooring: (b: Builder, lod: number) => void; mill: (b: Builder, lod: number) => void; /** A fog net on two posts with a trough (a prop on high rim ridges). */ net?: (b: Builder, lod: number) => void };
  /** The shallows freeze over with the season's snow (render/sea.ts `setIce`, Frostfjord). Absent: open water all year. */
  ice?: boolean;
}

/**
 * Open sea and wildlife (R9-TS-06): lighthouse, islets and their cottages, boats, the ferry route, birds, ducks, fish, whales and the other sea life. Each can be absent.
 * Engine-owned: placement from the map seed, the paths and the animation (render/opensea.ts, wildlife.ts, sealife.ts, the ferry route). Theme-owned: whether each exists, and the builders and words.
 * (R9-TS-06 done: the renderers read these flags; a surround without water builds none of them. The builders still live in render/ and the ferry in `Theme.ferry`.)
 */
export interface OpenSeaKit {
  islets: boolean;
  /** Cottages standing on the islets (the ferry's village is `ferry`). */
  cottages: boolean;
  lighthouse: boolean;
  boats: boolean;
  /** Dolphins, whales, fish and gulls over the open sea. */
  seaLife: boolean;
  /** Ducks, birds and the other animals of the town's habitat (town/wildlife.ts). */
  wildlife: boolean;
  /** Is there a ferry to the islets (needs islets)? */
  ferry: boolean;
  /** Optional builders (R10 sea): absent means the Bay's lighthouse, boats and cottage. Local frames and units as render/opensea.ts documents them. */
  beacon?: BeaconKit;
  /** One boat of the plan (kind 0 mid-size, 1 sailing, 2 rowing; colours from the palette), +x bow, waterline y = 0, merged, vertex colours. */
  boat?(b: SeaBoat): BufferGeometry;
  /** One islet cottage standing at (x, y, z), long walls along z, w x d footprint and h walls; `glass` takes the lit windows. */
  cottage?(parts: BufferGeometry[], glass: BufferGeometry[], x: number, y: number, z: number, yaw: number, w: number, d: number, h: number, wall: number, roof: number): void;
  /** Colour (0..1 rgb) of the shallows' halo round an islet (the Bay's is tropical turquoise). */
  halo?: [number, number, number];
  /** Leaf colours (hex) of the trees and bushes on the islets. */
  leaves?: number[];
}
export interface SeaBoat { kind: 0 | 1 | 2; hull: number; trim: number; coat: number }
/** A beacon in place of the lighthouse: built on the plan's rock islet; `lampY` is the flame's height above the foot. A `fire` replaces the glass lantern and the sweeping beam by a flickering flame and a warm glow. */
export interface BeaconKit {
  lampY: number;
  build(parts: BufferGeometry[], glass: BufferGeometry[], x: number, y: number, z: number): void;
  fire?: { size: number };
}

/**
 * One kind of vehicle (R9-TS-07). Engine-owned: the road graph, A*, give-way rules, parking bays, the car cap. Theme-owned: the list, looks, shares and behaviour numbers.
 * Done (R9-TS-07): town/traffic.ts picks a kind per car by share, scales the cruise speed, and hides a car that does not park while it sits in its bay (like one in a garage); render/figures.ts draws `build` at `travelHeight`.
 */
export interface VehicleKind {
  id: string;
  /** Adds the vehicle to `b` (`glow` receives the lights, emissive at night), heading along +x, at level of detail `lod` (0 detail, 1 mid, 2 far). */
  build(b: Builder, glow: Builder, x: number, z: number, yaw: number, lod: number, seed?: number, bodyCol?: RGB): void;
  /** Share of cars of this kind, in percent (shares sum to 100). */
  share: number;
  /** Multiplier on the engine's driving speed. */
  speed: number;
  /** Height of the vehicle above the road surface in world units (0 on the ground; airships and subs more). */
  travelHeight: number;
  /** Does it park in marked bays? One that does not is out of sight while it waits at its bay (a hangar), and still drives, queues and yields like any car. */
  parks: boolean;
}
export interface MobilityKit { vehicles: readonly VehicleKind[] }

/** Where a resident can stand outdoors: on a terrace deck, beside a garden bed, or at a window box. */
export type SpotKind = 'terrace' | 'garden' | 'box';
type Windows = readonly (readonly [number, number])[];
/**
 * An outdoor act (R9-TS-08): something a resident does near home or on the street. Engine-owned: scheduling, the spots, the walk to them, strolls and chats as mechanisms, and the follow card.
 * Theme-owned: the list and what each looks and reads like. A theme may add an act with its own prop and sentence.
 */
export interface ActDef {
  id: string;
  /** Game-hour windows (inclusive) in which it may start; none for an act the engine starts by other means (a chat while walking). */
  hours: Windows;
  /** Thought bubble at an hour, or none. */
  mood: (hour: number) => Mood | null;
  /** Follow-card sentence. */
  doing: string;
  /** Pose: 1 upright, below 1 kneeling or sitting. */
  squash: number;
  /** A spot act: at each spot kind it may happen, a test of the pick hash; the first act of the list whose test passes wins. Absent: not done at a spot (a stroll is a walk, a chat a pause). */
  at?: Partial<Record<SpotKind, (r: number) => boolean>>;
  /** Wildwood: only residents of this species (an index into the species kit) do it; absent: anyone. */
  species?: number;
  /** Spot acts at plants (garden beds, window boxes) go first, and twice as often, in these windows. */
  first?: Windows;
  /** Hand prop, built in the person's local frame (right hand about x 0.078, y 0.07, z 0.06; one instanced mesh per act); none if absent. */
  prop?: (b: Builder) => void;
}
/** Day shape: when a resident leaves home for work and leaves work for home, as hour windows; each resident's time in it is a hash of their key. */
export interface DayShape { leaveHome: readonly [number, number]; leaveWork: readonly [number, number] }
/** Builds a resident (a figure of kind adult, kid or dress today; later possibly not human) at level of detail `lod`; `coatCol` is the body-colour marker. */
export type FigureBuilder = (b: Builder, kind: PersonKind, x: number, z: number, yaw: number, lod: number, seed?: number, coatCol?: RGB, sit?: Seat) => void;
/**
 * Residents (R9-TS-08). Engine-owned: households, daily routine timing, A* on the sidewalk graph, bubbles and greetings. Theme-owned: the figure, the outdoor acts, the day shape, the words for home and work.
 * Names and the engine acts' sentences (walking, driving, at home) stay in `ThemeText.life`.
 */
export interface ResidentsKit {
  figure: FigureBuilder;
  /** The eight characters `figure` draws (theme/people.ts); absent with `species`. */
  cast?: readonly Character[];
  acts: readonly ActDef[];
  /** Words for where a resident sleeps and where they work (the follow card: "Lives in a 2-storey house"). */
  words: { home: string; work: string };
  day: DayShape;
  /** People to be seen outside from 8 to 21.30 h: when fewer are about, some at home go for a walk (town/strolls.ts). Absent: none are sent. */
  street?: number;
  /** Hair colours (hex) of the residents; default: black to blond and grey (src/theme/people.ts). */
  hairs?: readonly number[];
  /** Animals (Wildwood, R13): residents are creatures, one species per household. Absent: people (the Bay). */
  species?: SpeciesKit;
}
/**
 * Species of a world of animal residents. Engine-owned: households, schedules, A* on the walk graph, the instanced meshes (one per species and level of detail). Theme-owned: how many species there are, which one a home
 * keeps (`of`, a function of the home's building id) and the day shape of each; the figure builder draws species `seed - 1` (0 .. count - 1) with the rig of theme/creatures.ts, which moves its legs, head and tail.
 */
export interface SpeciesKit {
  count: number;
  of(home: number): number;
  /** Day shape per species (hours to leave home for the feeding spot and to leave it for home); night animals leave in the evening and come back by dawn (the windows may wrap past 24). */
  day: readonly DayShape[];
  /** Home type (a den feature of the theme's building kit) of each species: a household's den matches who lives in it. */
  den?: readonly number[];
  /** Animals seen out in the open near home or the feeding spot (town/around.ts). Absent: only walking ones are seen. */
  around?: AroundKit;
}
/** `share` of the families who are resting are out, during their species' `hours` (from, to; may wrap past midnight). `likes`: the places, the best first; `acts`: the act id (card sentence) at each. Acts in `graze` lower the head. */
export interface AroundKit {
  share: number;
  graze: readonly string[];
  habits: readonly { hours: readonly [number, number]; likes: readonly Haunt[]; acts: { glade: string; water?: string; tree?: string; dam?: string } }[];
}

/**
 * What the soundscape senses (R9-TS-09), all 0..1, computed by the engine (audio/mix.ts) from the camera distance, the game hour, the weather and what lies around the view centre.
 * `near` street level (1) to the whole island (0); `far` is 1 - near; `day` and `night` (1 - day); `coast`, `river`, `fall` water, river and waterfall around the view; `town` people nearby, only near the street; `wet` rain.
 */
export interface Readings { near: number; far: number; day: number; night: number; coast: number; river: number; fall: number; town: number; wet: number }

/** One step of a voice's chain: a filter (with slow sweeps of its frequency), a slow wobble of the level around `base`, or a plain gain. */
export type VoiceStage =
  | { filter: BiquadFilterType; hz: number; q?: number; sweep?: readonly (readonly [number, number])[] }
  | { wobble: [base: number, hz: number, depth: number] }
  | { gain: number };
/** A looping source through a chain into the layer: a noise buffer from `offset` seconds (at playback `rate`), or an oscillator at `hz`. */
export interface Voice { noise?: { offset: number; rate?: number }; osc?: number; stages: readonly VoiceStage[] }
/** A steady layer: its gain (0..1, before the master) from the readings, and the voices that make its sound. */
export interface SoundLayer { id: string; gain(r: Readings): number; voices: readonly Voice[] }
/** How often events of a group happen (per second) from the readings; one event of the group is picked at random each time. */
export interface SoundRate { id: string; rate(r: Readings): number }
/** One enveloped tone starting `at` seconds in: `hz` absolute, or `ratio` times the event's random base pitch; `glide` is the end pitch in the same terms (default: none). */
export interface EventNote { at: number; dur: number; vol: number; hz?: number; ratio?: number; glide?: number }
/** A one-shot event: a run of short rising or falling chirps, a few tones, or a burst of filtered noise. */
export type EventSynth =
  | { chirps: { count: readonly [number, number]; pitch: readonly [number, number]; spread: readonly [number, number]; glide: readonly [number, number]; gap: readonly [number, number]; dur: number; vol: number; attack: number } }
  | { tones: { type: OscillatorType; attack?: number; lowpass?: number; pitch?: readonly [number, number]; notes: readonly EventNote[] } }
  | { burst: { lowpass: number; peak: number; attack: number; /** Seconds from the start until it has faded out. */ end: number; length: number } };
export interface SoundEvent { id: string; /** The id of the `SoundRate` that fires it. */ rate: string; synth: EventSynth }
/**
 * Sound recipe (R9-TS-09). Engine-owned: the audio graph and master chain, the readings, slew, the sliders and mute (audio/mix.ts, engine.ts, soundscape.ts). Theme-owned: which layers, rates and events exist,
 * what drives each (the gain and rate functions of the readings) and their synthesis. Music is not here: it is the registry's optional track for the world; with none, the Music slider is hidden and nothing plays.
 */
export interface SoundKit {
  layers: readonly SoundLayer[];
  rates: readonly SoundRate[];
  events: readonly SoundEvent[];
}

/**
 * Tool map (R9-TS-10). The ten tool ids, their keys and order stay engine-owned (ui/tools.ts). Theme-owned: per tool its label, its icon (inline svg on a 24 px grid, drawn in the ink colour) and what it places
 * (words for hints and docs), and which tools are hidden (Pier, River or Tree in a world without water or trees). A hidden tool has no toolbar button and its key does nothing.
 */
export interface ToolsKit {
  hidden: readonly Tool[];
  tools: Readonly<Record<Exclude<Tool, 'field' | 'bridge'>, { label: string; icon: string; places: string }>> & { /** The sky bridge tool (#203, a world with `islands`). */ bridge?: { label: string; icon: string; places: string }; /** The Field tool (a world with `sites.buildable`). */ field?: { label: string; icon: string; places: string } };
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

/** What a world changes on its one-piece roofs (theme/bay/kit/roof2.ts). */
export interface ShellRoofStyle {
  /** Cloudrest: convex, billowed slopes (a canvas-and-airship roofline) under a thick pale eave. */
  airy?: boolean;
  /** Size of the eave roll (1: the Bay's). */
  eave?: number;
  /** East Asian sweep: concave slopes, deep eaves, lifted corners. */
  eastern?: boolean;
  /** Radius (metres) and tone of the ridge and hip caps. */
  capR?: number;
  capTone?: number;
  /** Curled tails on the ridge ends and upturned tips on the eave corners. */
  ornaments?: boolean;
  /** Raise the whole roof (metres): a swept eave dips below the wall tops, whose timbers then showed through. */
  lift?: number;
  /** Rafter ends under the eaves (near copy only). */
  rafters?: boolean;
  /** Set per building by its roof covering: a soft straw cushion, or sod with grass tufts over the eaves. */
  thatch?: boolean;
  turf?: boolean;
  /** Frostfjord halls: drifted snow, crossed gable boards, and dragon heads on a great hall. */
  norse?: { great: boolean };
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
  /**
   * Stone towers and keeps (Hearthmoor; absent in the Bay): a vertex of `towerFloors` or more storeys is a stone tower (a lone one gets the cone roof every time), and a connected cluster of at least
   * `keepCells` vertices of `keepFloors` or more storeys is a castle keep. The engine finds them (render/town.ts) and passes the corner masks to the kit as `BuildingOpts.tall`.
   */
  tall?: { /** Storeys from which a lone vertex gets the cone roof (default `towerFloors`). */ coneFloors?: number; towerFloors: number; keepFloors: number; keepCells: number; /** Index into `palette.roofColours` of the roof of towers and keeps (slate). */ roof: number };
  /** Roof style (shingle style 0..3 of the kit) from the roof colour family of the building (an index into `palette.roofColours`) and its district's default; absent: the district's. */
  roofStyle?: (roofIndex: number, district: number) => number;
  /** Does a lone tall vertex ever get a spire (a tower cone)? Default (absent) true; a world without towers sets false and such a vertex gets a plain or gabled roof. */
  spires?: boolean;
  /** Storeys of a generated building from its noise (0..1), radius (0 centre .. 1 edge) and position; absent: the Bay's mix of 1 to 4. Players stack as they like (Hearthmoor: mostly one storey, a few clustered keeps). */
  floorsAt?: (noise: number, radius: number, x: number, y: number) => number;
  /** Generated houses stand on their own plots (Hearthmoor): a house is at most `max` cells (one more with chance `rare`) and a free cell lies between houses; tall keep cells are exempt. Absent: the Bay's blocks. */
  plots?: { max: number; rare: number };
  /** Farmsteads (Frostfjord; absent in the Bay): the generator builds each plot as a row of `minRow` to `maxRow` one-storey cells along a street (or one hall if `floorsAt` gives 2 or more storeys) and keeps the ring around it free as yard; no coverage top-up. */
  steads?: { minRow: number; maxRow: number };
  /** Flat terrace decks (Bay: true). A world with `false` (Hearthmoor, Frostfjord) roofs every lower part beside a taller wall with a low pitched lean-to, and has no courtyard or bell hubs. */
  terraces?: boolean;
  /** The engine tells the kit which wall corners carry another floor above (`BuildingOpts.upper`), so it can roof each tier. */
  tiers?: boolean;
  /** Bowed halls (Frostfjord): plain saddle roofs with a keel-like ridge, and the hall dressing of roof2.ts (snow, turf tufts, crossed gable boards, dragon heads). */
  bowed?: boolean;
  /** Unpaved lanes (Hearthmoor): no painted crossings or bays (render/overlays.ts); the ground kit draws the rest. Absent: the Bay's asphalt. */
  lane?: LaneRules;
  shellRoof?: ShellRoofStyle;
  /** A lone tower (`tall`) narrows by this share per storey, towards its vertex (a pagoda); absent: it stands straight. */
  taper?: number;
  /** Roof rise of one wall corner from the planned one, by its shingle style and whether it is a stone tower or pagoda; absent: unchanged. */
  riseOf?: (rise: number, shingle: number, tower: boolean) => number;
  /** Stacked walkways (R13; Kelp Hollow): the Road tool lays tubes at a chosen level instead of roads. Absent: the Bay's roads. */
  tubes?: TubeRules;
  /** Glass bubble roofs (R13; Kelp Hollow): render/domes.ts draws see-through acrylic domes, pods on legs and bubble clusters over every hull, with a furnished interior. Absent: none. */
  domes?: DomeRules;
  /** Shell buildings (R14; Red Dust, Palm Oasis): render/shells.ts draws one swept shell per block over the kit's cells, which then draw no walls or roofs. Absent: the kit draws the buildings. */
  shells?: ShellKit;
}

/** Colours (hex) of the bubble roofs: acrylic tint, steel ribs and legs, warm lamp; `resident` draws somebody at home under one. */
export interface DomeRules { glass: number; steel: number; lamp: number; resident: FigureBuilder }

/** Level-aware tubes. Levels run 1 (the ground storey) to `maxLevel` (at most MAX_FLOORS; the Bay has none). Colours are hex: acrylic panel, steel ribs and columns. */
export interface TubeRules {
  maxLevel: number;
  acrylic: number;
  steel: number;
  /** Walkway plate colour (default a pale steel grey). */
  plate?: number;
  /** Bolder look that reads from the overview: a bright rim and thicker ribs (default off: the Red Dust and proof look). */
  bold?: boolean;
  /** Label of the level picker ("Level"). */
  levelLabel?: string;
}

/** How the Road tool looks in a world (absent: the Bay's asphalt with kerbs, centre dashes, zebra crossings and painted parking bays). */
export interface LaneRules {
  /** Kerbs, dashes, crossings and painted bays are not drawn; bays become hitching posts (`props.hitch`). */
  unpaved: true;
}

/** Village dressing of a period world (Hearthmoor): the undershot waterwheel of a mill (rotating `wheel` and standing `frame` builders; local frame in theme/hearthmoor/village.ts) and the stone tones and radius of cobbled lane junctions. */
export interface VillageKit {
  wheel: (b: Builder, lod: number) => void;
  frame: (b: Builder, lod: number) => void;
  wheelR: number;
  axleY: number;
  cobble: RGB[];
  cobbleRadius: number;
  /** Smoke wisps from the roof vents (louvres): colour (warm grey) and base strength 0..1. Absent: none. */
  smoke?: { color: number; base: number };
}
