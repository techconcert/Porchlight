import type { Builder, RGB } from './geo';
import type { ActDef } from './kits';
import type { Season } from '../town/season';

/**
 * Work sites (R9-TS-18, #176): open-land places where some residents work in the open instead of in a shop (a strip field, a well, a fish rack, a boat slip). Engine-owned: placement on free land that touches the
 * walk network (town/sites.ts), the trodden path, the job slots (town/jobs.ts), walking there, the crew standing at the spots and the follow card. Theme-owned: this data.
 * A world without `Theme.sites` has no work sites and nothing changes (the Bay).
 */

/** Where a kind may stand. Every kind needs free land (no building, road, river or pier; not planted) with a sidewalk node within `reach` and a clear line to it. */
export interface SiteRule {
  /** 'town': anywhere with a sidewalk near; 'road': at least one grid neighbour is a road; 'water': at least one neighbour is sea or river (a shore site: it may stand on the beach edge). */
  near: 'town' | 'road' | 'water' | 'pier';
  /** 'flat' (default): the ground under the cells is level; 'any': hills are fine (the prop is seated at the mean height of its cells; builders should keep their footing low). */
  ground?: 'flat' | 'any';
  /** 'water' kinds: the back (-z) of the site faces the nearest water instead of the sidewalk, so a fisher looks out over it. 'pier' kinds (the end of a pier, standing on the deck) always look away from the pier. */
  seaward?: boolean;
  /** At most one site of this kind per this many homes, and never more than `max`. The first one appears once `per` homes stand. */
  per: number;
  max: number;
  /** Minimum distance (world units; a grid cell is about 1.9) between two sites of this kind. */
  gap: number;
  /** Largest distance from the site to the sidewalk node it links to (default 2.6). */
  reach?: number;
  /** Red Dust reactor: no home may stand within this distance (world units) of the site; pair with a larger `reach` so a track still links to it. */
  farFromHomes?: number;
}



/** A place a worker stands, in the site's local frame (x along the long side, z toward the front, the side that faces the sidewalk), and the way they face (a direction in the same frame). */
export interface SiteSpot { x: number; z: number; fx: number; fz: number }

/** An act done at a site: the ActDef contract (hours, mood, follow-card sentence, pose, hand prop in the person's frame) plus when in the year, and how far the worker paces along their facing (a plough or a scythe goes up and down the strip). */
export interface SiteAct extends ActDef {
  /** Seasons in which it happens (default all). Hours are game-hour windows (default: the whole working day). */
  seasons?: readonly Season[];
  /** Only the workers at these spot indices do it (default all): one ploughs while the others sow. */
  spots?: readonly number[];
  /** Pace to and fro along the facing, this far each way (world units, default 0: stands still). */
  pace?: number;
}

/** What a builder gets: the level of detail (0 near, 1 mid, 2 far: few triangles, flat colour), the season (crops, snow), and which variant of the kind (0 .. variants - 1). */
export interface SiteBuild { lod: 0 | 1 | 2; season: Season; variant: number }

/**
 * One kind of site. The local frame of `build` and `spots`: origin at the middle of the footprint on the ground (y up), x along the long side, z toward the front. World units; one grid cell is about 1.9 across
 * (a 1-cell site fills at most about 1.6 x 1.6, a 2-cell site about 3.4 x 1.6), a person is 0.3 tall. Everything is instanced: geometry is built once per (kind, season, lod, variant), never per site.
 */
export interface SiteKind {
  id: string;
  /** Footprint in grid cells (vertices): 1 centres on one free vertex; 2 on the midpoint of two neighbouring free vertices, with x along the pair. */
  cells: 1 | 2;
  rule: SiteRule;
  /** Where the workers stand: one entry per job. */
  spots: readonly SiteSpot[];
  /** The acts done here; at an hour and season the first one whose windows fit is done, and with none that fit the crew is out of sight (inside, at the shop-side of the job). */
  acts: readonly SiteAct[];
  /** The follow card sentence: "Works at {place}"-style words in the world's voice, e.g. 'Works the strip fields'. */
  job: string;
  variants?: number;
  build(b: Builder, o: SiteBuild): void;
  /** A boat that rows out from the site over the water behind it, fishes and returns within these game hours (needs open water behind the site; none: no boat). The boat is drawn by `build`, bow toward +x, origin on the waterline, rower included. Deterministic in the hour. */
  row?: { hours: readonly [number, number]; build(b: Builder, o: { lod: 0 | 1 | 2 }): void };
}

/** A theme's work sites. */
export interface WorkSiteKit {
  kinds: readonly SiteKind[];
  /** Share of residents (0..1) who prefer a site job when one is free; the rest, and those who find none, work in shops. */
  share: number;
  /** Sites appear once this many homes stand. */
  minHomes: number;
  /** Id of a kind the player may lay out with the Field tool (absent: no such tool; the world also needs `tools.tools.field`). */
  buildable?: string;
  /** Colour (hex) of the trodden path from the sidewalk to the site. */
  path: number;
}

/** A patch of worn ground under a site (local frame, half sizes). Not part of the site's geometry: the renderer draws all of them in one see-through layer with a soft ragged rim, fading out under snow. */
export interface GroundPatch { rx: number; rz: number; c: RGB }
const patches = new WeakMap<Builder, GroundPatch[]>();
export function groundPatch(b: Builder, rx: number, rz: number, c: RGB): void { patches.set(b, [...patchesOf(b), { rx, rz, c }]); }
export const patchesOf = (b: Builder): readonly GroundPatch[] => patches.get(b) ?? [];
