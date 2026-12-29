import type { Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import type { PlacedSeam, PlacedTree, PlacedVent } from '../town/props';
import type { SurfaceKit } from './surfaces';
import type { YardStyle } from './yard';
import type { Builder, RGB, V } from './geo';
import type { Template } from '../modules/kit';
import type { States } from '../modules/select';
import type { BuildingOpts, PierOpts, StiltOpts } from '../modules/layout';
import type { TradeKit } from './trades';
import type { AmbienceKit } from './ambience';
import type { FindKit } from './finds';
import type { FerryKit } from './ferry';
import type { KeepsText } from './keeps';
import type { CoreAct } from '../town/life';
import type { WorkSiteKit } from './sites';
import type { BuildRules, VillageKit, MobilityKit, OpenSeaKit, ResidentsKit, SkyKit, SoundKit, SurroundKit, ToolsKit } from './kits';

/**
 * A world theme: everything that decides how the town looks and what it is called, on the same engine (grid, module selection, occupancy,
 * terrain, pathfinding, sim). One theme is chosen at boot (`setTheme`, src/theme/index.ts); there is no runtime switching and no plugin loading.
 *
 * Engine-owned, not theme data: the SLOT enum and `Template` contract (src/modules/kit.ts), the scale constants (`QUAD`, `FLOOR_HEIGHT`, `P`, lane
 * and sidewalk widths, `MAX_FLOORS`) and the terrain and sim numbers in src/config.ts. A theme fits them.
 */

/** A wall colour family: three close tones (picked per vertex), a selection weight, and flags for cool and pale (civic only) families. */
export interface WallFamily { name: string; tones: readonly [number, number, number]; weight: number; cool?: boolean; pale?: boolean }
/** A roof colour family: `rgb` is the mid tile tone; `weight` is the share target in percent. */
export interface RoofColour { name: string; rgb: number; weight: number }
/** Time-of-day keyframe (hour 0..24, wrapping): sun and moon colour and intensity, hemisphere light, sky dome horizon and zenith, water tint, exposure. */
export interface SkyKey { exp?: number; h: number; horizon: number; top: number; sun: number; sunI: number; hemiSky: number; hemiGround: number; hemiI: number; water: number }

/** Photo mode colour grade presets, by id. */
export type GradeName = 'none' | 'golden' | 'soft' | 'dusk';
/** A grade: `tint` multiplies (display space), `shadow` is added in the shadows scaled by `lift`; saturation and contrast around mid grey; `mids` is a midtone gamma (above 1 brightens the middle, keeping black and white); vignette 0..1. Colours are hex. */
export interface Grade { tint: number; shadow: number; sat: number; contrast: number; lift: number; vignette: number; mids: number }

/** The named colours of a theme (hex). */
export interface ColourTable {
  sky: number; water: number; hover: number; roofs: readonly number[]; timber: number; beam: number; plank: number; stone: number; mortar: number; stones: readonly number[];
  iron: number; rib: number; trim: number; glass: number; door: number; garage: number; shutter: number; chimney: number; leaf: number; awning: number; bay: number; lamp: number;
  coats: readonly number[]; pants: readonly number[]; skin: readonly number[]; cars: readonly number[]; tail: number;
  road: number; sidewalk: number; curb: number; line: number; sun: number; skyLight: number; groundLight: number;
  /** Warm light the lamps and windows throw on the ground, walls and water at night (R7 #92). */
  pool: number;
  debugRoad: number; debugWalk: number; debugPark: number; danger: number; dangerGlow: number; ui: number; uiBg: number;
}

/** Colours baked into the town's vertices (linear RGB), keyed by the engine's SLOT ids and family indices. */
export interface Baked {
  /** Colour of every slot with a fixed colour (walls, roofs, stone bands, the meadow and the ground-floor skirt have none here). */
  slots: Readonly<Record<number, RGB>>;
  /** What a bank or meadow vertex blends toward as its sand mix rises, by slot. */
  mixTo: Readonly<Record<number, RGB>>;
  /** Stone tones: the base stone and the family tones beside it. */
  stone: readonly RGB[];
  /** Per wall family, its three tones. */
  wall: readonly (readonly RGB[])[];
  /** Per roof family, the tile tone. */
  roof: readonly RGB[];
}

/** Colours plus the colour tables and tunables that choose among them. */
export interface Palette extends ColourTable {
  wallFamilies: readonly WallFamily[];
  roofColours: readonly RoofColour[];
  /** Hard hue pairings that never occur: [roof name, wall name]. */
  colourExclusions: readonly (readonly [string, string])[];
  /** Roof and wall pairs with a luma difference under this are excluded as well. */
  roofWallLuma: number;
  /** Share of buildings that are pale civic (towers always, tall and wide ones more often). */
  paleChance: { readonly tower: number; readonly tall: number; readonly other: number };
  twoToneChance: number;
  /** Share of a district on its first and second wall family, and on its dominant roof. */
  districtWallShare: readonly [number, number];
  districtRoofShare: number;
  skyKeys: readonly SkyKey[];
  ground: { grass: number; warm: number; cool: number; gridLine: number };
  baked: Baked;
  /** Sea colours by depth (shallow, mid, deep) and the day water tone. */
  sea: { shallow: number; mid: number; deep: number; day: number };
  /** Dry beach, wet sand at the water, and seabed. */
  sand: number; wet: number; bed: number;
  /** Photo mode grade presets. */
  grades: Record<GradeName, Grade>;
  /** Buildings are low den mounds, not storeys (Wildwood): the occlusion map (render/skyocc.ts) paints them as such. */
  lowDens?: boolean;
  /** Wildwood: no pools of window or lamp light at night (the engine paints none). */
  noPools?: boolean;
  /** Wildwood: the colour the green ground takes under tree crowns (leaf litter and moss), and how much wider than usual a crown shades the ground. */
  canopyFloor?: number;
  canopySpread?: number;
  /** Kelp Hollow: more night light (a gain on the strength of every pool, default 1) so windows and lamps read from the overview. */
  poolGain?: number;
  /** Scale on the radius of every light pool (default 1; Red Dust: smaller, so neighbouring pools do not merge into blotches). */
  poolScale?: number;
}

/** Geometry factories with the engine's `Template` contract, so WFC, tiers, slope refinement and merging stay engine code. */
export interface Kit {
  /** A building cell: walls where a full corner meets a lesser one, roofs over roof-level corners. */
  building(c: States, variant: number, o?: BuildingOpts): Template;
  /** A ground cell: road, sidewalk, curb, river, banks, bridges, causeways. `lines` and `apron` are edge and arm bit masks, `head` a river-mouth quay head, `fall` the waterfall code of the cell's edges. */
  ground(states: States, lines?: number, apron?: number, pier?: PierOpts, head?: number, fall?: number): Template;
  /** A pier cell (deck junctions over the shallows). */
  pier(s: States, o: PierOpts): Template;
  /** A stilt frame under a raised floor (`open` and `above` corner masks, `up` and `low` state patterns). */
  stilt(open: number, above: number, up: States, low: States, o: StiltOpts): Template;
}

export type TreeKind = 'round' | 'conifer' | 'blossom';
export type PersonKind = 'adult' | 'kid' | 'dress';
/** Wall-side street decor (R6 #73): planter (about 0.3 wide) and trough (about 0.5) under windows, benches, door pots, chairs, post boxes, bicycles. */
export type DecorKind = 'bench' | 'planter' | 'trough' | 'pot' | 'chair' | 'mailbox' | 'bike';

/**
 * Street decor. Wall props are built in the wall frame: the wall surface plane is z = 0, +z points out into the street, x runs along the wall, y is up, and the prop stands at x = 0
 * (nothing may reach further than about 0.09 out). Strings (bunting, lights) are built between two anchors `stringSpan` apart: x from -span/2 to span/2, anchors at y = 0, sagging below;
 * the renderer stretches them along x to the real span.
 */
export interface DecorKit {
  /** How many looks (paint, blooms) each kind has. */
  variants: Record<DecorKind, number>;
  /** Wall props, level of detail 0 (detail) or 1 (mid); beyond that the renderer draws nothing. */
  build(b: Builder, kind: DecorKind, variant: number, lod: number): void;
  stringSpan: number;
  bunting(b: Builder, variant: number, lod: number): void;
  /** `g` receives the bulbs (emissive at night); returns their positions for the halos. */
  lights(b: Builder, g: Builder, lod: number): V[];
}

/** The River tool as a line of rock chimneys (render/vents.ts). */
export interface VentKit {
  /** Where the clusters stand, and the stretches of the path. */
  layout(grid: Grid, occ: Occupancy, nbrs: number[][]): { clusters: PlacedVent[]; seams: PlacedSeam[] };
  /** One cluster at the origin: rock into `b`, glowing mouths into `g`; returns the mouths, where the bubbles rise. */
  cluster(b: Builder, g: Builder, variant: number, lod: number): V[];
}

/**
 * Props, trees, figures and vehicles: builders that add procedural geometry to a `Builder` (src/theme/geo.ts), each with a level of detail
 * (0 detail, 1 mid, 2 far), at local units about 1 per metre of the scale bible. `treeSizes` is placement data, not just look: canopy radius
 * and perch heights derive from it (town/props.ts, town/wildlife.ts).
 */
export interface PropKit {
  /** Scale of a small, medium and large tree. */
  treeSizes: readonly number[];
  /** Oasis (R11): date palms and fruit trees stand only within this many vertex hops of a river, which also gets layered groves (palm over fruit trees) along it; conifer-kind trees (acacia) stand anywhere. Absent: the Bay's placement. */
  waterTrees?: number;
  /** Date palms, plots and pools on the earth banks of the river cells (a narrow channel, Palm Oasis). */
  banks?: boolean;
  /** Coat colours of the figures, as linear RGB. */
  coats: readonly RGB[];
  /** Kelp Hollow (R13): the trees sway with the water (a vertex shader wave along their height; render/underwater.ts `withSway`). Absent: still. */
  sway?: boolean;
  /** The Tree tool always plants this kind (0 round, 1 conifer, 2 blossom; Kelp Hollow: tall kelp). Absent: the three in turn. */
  plantKind?: 0 | 1 | 2;
  /** The River tool is a line of vent chimneys (Kelp Hollow). */
  vents?: VentKit;
  tree(b: Builder, kind: TreeKind, x: number, z: number, s: number, lod: number, seed?: number): void;
  /** Undergrowth and yard things that fill the lawn (theme/yard.ts); absent: none. */
  yard?: YardStyle;
  /** Wildwood: re-plant the generated trees of the dressed prop set (groves, glades, willows by water); `keep` marks vertices whose trees must stay. */
  dress?(grid: Grid, occ: Occupancy, nbrs: number[][], trees: PlacedTree[], keep: (v: number) => boolean): PlacedTree[];
  /** Optional night glow of a tree kind (Red Dust greenhouse pods): a thin shell drawn additively, faded in with the night; absent: no glow, no extra meshes. Returns false when the kind has none. */
  treeGlow?(b: Builder, kind: TreeKind, lod: number): boolean;
  /** Mesh variants per tree species (`tree` is called with seed 1..n); default 1. */
  treeVariants?: number;
  /** `tree` also takes lod 3: a leaner far shape, used only when the picture is over its triangle budget (render/budget.ts). */
  leanTrees?: boolean;
  /** Soft contact shade on the ground under every tree and garden (Wildwood): its ink (hex). */
  groundShade?: number;
  /** Returns the halo position. */
  lamp(b: Builder, g: Builder, x: number, z: number): V;
  fence(b: Builder, x0: number, x1: number, z: number, g0: number, g1: number, lod?: number): void;
  barrel(b: Builder, x: number, z: number, lod?: number): void;
  crate(b: Builder, x: number, y: number, z: number, s: number): void;
  vegBed(b: Builder, x: number, z: number, w: number, d: number, lod?: number): void;
  flowers(b: Builder, x: number, z: number, n: number, seed: number, spread?: number, far?: boolean): void;
  bench(b: Builder, x: number, z: number, lod?: number): void;
  pathStrip(b: Builder): void;
  pathRound(b: Builder): void;
  /** `b` the stone rim, `w` the water. */
  pond(b: Builder, w: Builder): void;
  /** Oasis foggara shaft: a ring of spoil with a dark hole, placed in lines along upstream river cells. Absent: none. */
  shaft?(b: Builder): void;
  /** Oasis sluice gate across a channel (unit width along x, flow along z): two pillars, a beam and a lowered board. */
  gate?(b: Builder): void;
  /** Boats lying moored in the middle of a straight reach of the narrow channel (Palm Oasis): local frame bow +x, waterline y = 0, at most 0.6 long and 0.2 wide; `g` takes the lamps. Absent: none. */
  moored?: readonly ((b: Builder) => void)[];
  fountain(b: Builder, w: Builder): void;
  decor: DecorKit;
  /** Wildwood (R13): no human street dressing at all: the engine places no lamps, wall decor, strings, market stalls or window boxes. */
  wild?: boolean;
  /** A hitching rail and trough in place of a painted parking bay (worlds with `build.lane`): local frame x along the bay (about 0.6 long), z towards the road, y up; the verge side is -z. */
  hitch?(b: Builder, seed: number): void;
}

/** Occasions (R7 #71 #72 #86): things that come and go with the calendar. Stalls are built with +z towards the customers, standing at y = 0. */
export interface EventKit {
  /** How many stall looks. */
  stalls: number;
  stall(b: Builder, variant: number, lod: number): void;
  /** How many window box looks. A box is built in the street decor's wall frame (wall surface z = 0, +z out), under a ground-floor sill; stage 0 (sprouts) to 3 (full bloom). */
  boxes: number;
  windowBox(b: Builder, stage: number, variant: number, lod: number): void;
  /** Festivals (#86): floating lantern looks, built at the water surface (`g` receives the glowing shade), and a pole of height h for the strings on a square. */
  lanterns: number;
  floatLantern(b: Builder, g: Builder, variant: number): void;
  pole(b: Builder, h: number): void;
}

export type Tool = 'house' | 'road' | 'pier' | 'shop' | 'river' | 'demolish' | 'tree' | 'paint' | 'raise' | 'lower' | 'field' | 'bridge' | 'props';

/** Words of the theme (the tool ids and their labels and icons are `Theme.tools`). */
export interface ThemeText {
  reset: { label: string; hint: string };
  generate: { hint: string };
  /** Top-right sound toggle: tooltip when sound is on and when it is off. */
  sound: { on: string; off: string };
  /** Shown on a two-step confirm button once armed. */
  confirm: string;
  photo: {
    /** The top-right camera pill (icon is inline svg like the tools'). */
    button: { label: string; hint: string; icon: string };
    grades: Record<GradeName, string>;
    time: string; orbit: string; frame: string; save: string; done: string;
    captionLabel: string; captionPlaceholder: string;
    /** Island names are `first` + `last` words picked by the map seed. */
    islandNames: { first: readonly string[]; last: readonly string[] };
  };
  /** The follow card (#67): residents' names and the sentences about them. `{n}` is a number of storeys. */
  life: {
    names: readonly string[];
    families: readonly string[];
    /** What a resident is doing, by the engine's acts (town/life.ts `CoreAct`); the outdoor acts bring their own sentence (`ActDef.doing`). */
    doing: Readonly<Record<CoreAct, string>>;
    /** `{n}` storeys, `{place}` the kit's word for home or work (`Theme.residents.words`). */
    home: string; work: string; noWork: string; stop: string;
  };
}

/**
 * A world theme: one object per world, chosen at boot (`setTheme`, src/theme/index.ts, from the registry in src/theme/registry.ts). Each field is a typed sub-kit; its doc comment says what is
 * engine-owned and what the theme owns. Sub-kits marked TODO(R9-TS-xx) are filled by the Bay already but the engine code that should read them moves over in phase B.
 */
/** Period piers and quays (R10 HM-D15, FF-D11): when a theme has one, the pier cells draw no railings; heavy piles with uneven tops, rough planks with butt seams, and the optional extras. */
export interface PierLook {
  /** No rails, heavy round piles, rough planks. */
  plain: true;
  /** Wildwood: no deck at all but a beaver dam, a mud ridge stuck full of logs and sticks (animals walk along its top). */
  dam?: boolean;
  /** Timber jib cranes with a hanging crate at the ends of piers (Hearthmoor). */
  crane?: boolean;
  /** Fish-drying racks along open strips (Frostfjord). */
  racks?: boolean;
  /** Small boats moored beside the deck (Frostfjord). */
  boats?: boolean;
  /** Cloudrest: nothing reaches down. The deck braces back to the island's rock at its land end and hangs from small striped balloons further out; stilt houses over the edge are held the same way. */
  hung?: boolean;
  /** Red Dust: a sintered landing pad on a solid footing, a blast berm round its open edges, pad lights; no planks, rails or piles. */
  pad?: boolean;
  /** Kelp Hollow: a moon pool at the end of a pad pier: a round open pool with a raised steel rim and a lit inner ring, a small sub docked in it (needs `pad`). */
  moon?: boolean;
}
export interface Theme {
  id: string;
  /** Floating islands (#203, Cloudrest): the map is an archipelago, the Raise and Lower tools raise and break land, and the Bridge tool ties islands. */
  islands?: boolean;
  /** Mills with a waterwheel and cobbled junction squares (Hearthmoor); absent in the Bay. */
  village?: VillageKit;
  /** Work sites and the jobs at them (R9-TS-18, R11); absent in the Bay: no sites, shop jobs only. */
  sites?: WorkSiteKit;
  /** Piers and quays of a period world; absent: the Bay's railed boardwalk. */
  piers?: PierLook;
  /** What roofs, walls, stone, planks and streets are made of (render/surface.ts draws them). */
  surfaces: SurfaceKit;
  /** Palette and light: named colours, wall and roof families, baked vertex colours, photo grades. Engine-owned: how colours are picked and blended. */
  palette: Palette;
  /** Sky by hour (R9-TS-05). */
  sky: SkyKit;
  /** What lies beyond the land (R9-TS-04). */
  surround: SurroundKit;
  /** Islets, lighthouse, boats, sea life and wildlife (R9-TS-06). */
  openSea: OpenSeaKit;
  /** Building and ground geometry factories with the engine's `Template` contract (WFC, tiers, slope refinement and merging stay engine code). */
  kit: Kit;
  /** Trees, figures, vehicles, street furniture and decor. */
  props: PropKit;
  /** Building tunables and facade rules (R9-TS-11). */
  build: BuildRules;
  /** Vehicle kinds (R9-TS-07). */
  mobility: MobilityKit;
  /** Outdoor acts and the words for home and work (R9-TS-08). */
  residents: ResidentsKit;
  /** Shop trades (R6 #70): the list, colours and the sign and stand builders. */
  trades: TradeKit;
  /** Weather and seasons dressing (R7; R9-TS-12 moves the menu words and effects under it). */
  ambience: AmbienceKit;
  /** Beach finds and rare sightings (R7 #81). */
  finds: FindKit;
  /** The ferry to the islets (R7 #82); moves under `openSea` in R9-TS-06. */
  ferry: FerryKit;
  /** Market stalls, window boxes and festival things (R7). */
  events: EventKit;
  /** Soundscape layers and events (R9-TS-09). */
  sound: SoundKit;
  /** Toolbar labels, icons and what each tool places, and which tools are hidden (R9-TS-10). */
  tools: ToolsKit;
  /** Words: title, tool labels and icons, photo mode, the follow card. */
  text: ThemeText;
  /** Story props (R15 #220, docs/specs/story-props.md): five things the player places that play short scenes. Absent: no Props tool. */
  stories?: import('./stories').StoryKit;
  /** Words of the keepsake features (R7 names, island codes, memory book, ideas). */
  keeps: KeepsText;
}
