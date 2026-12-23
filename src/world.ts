import type { Scene } from 'three';
import type { Grid } from './grid/grid';
import { Occupancy } from './grid/occupancy';
import { makeGroundAt } from './grid/terrain';
import { levelsFor, makeWorldGrid } from './grid/worldgrid';
import { Town } from './render/town';
import { TownData } from './town/data';
import { Pedestrians } from './town/walkers';
import { Traffic } from './town/traffic';
import type { Planted } from './town/props';
import { Wildlife } from './town/wildlife';
import { MAX_FLOORS } from './config';

/** `flat` skips the terrain (all level 1; for tests of things that are not about relief). Everything that depends on the grid: grid, occupancy, renderer town, data graphs, cars, walkers, the trees the player planted, the seed of the tree clusters (the map seed, or the last Generate seed), the last Generate seed (-1: none; island codes, R8 #99) and the wildlife. One per map. */
export function createWorld(scene: Scene, seed: number, hour: number, first?: Grid, setHole?: (q: number, on: boolean) => void, flat = false) {
  const grid = first ?? makeWorldGrid(seed);
  const occ = new Occupancy(grid, MAX_FLOORS, flat ? undefined : levelsFor(grid, seed));
  const town = new Town(grid, occ, scene);
  town.tradeSeed = seed;
  town.onHole = setHole ?? null;
  const sea = scene.userData.sea as { setMouth(q: number, mask: number, edges: [number, number][]): void } | undefined; // (the scene's sea, see render/scene.ts: river mouths open channels in it)
  if (sea) town.onMouth = (q, mask, edges) => sea.setMouth(q, mask, edges);
  const planted: Planted = new Map();
  const ref: { treeSeed: number } = { treeSeed: seed };
  const fields = new Set<number>();
  const data = new TownData(grid, occ, town, () => ref.treeSeed, () => planted, () => fields);
  const traffic = new Traffic(data);
  const peds = new Pedestrians(data, grid.vertexCount * MAX_FLOORS, traffic);
  peds.rebuild(hour);
  town.setGarages(peds.garageHomes);
  const wildlife = new Wildlife(seed);
  /** House names the player gave, by vertex (#74); shop signs are `town.signs`. */
  const names = new Map<number, string>();
  /** Story props by vertex: the index into `Theme.stories.props` (R15). */
  const stories = new Map<number, number>();
  const world = { stories, names, seed, grid, occ, groundAt: makeGroundAt(grid, occ), town, data, traffic, peds, planted, fields, treeSeed: seed, genSeed: -1 as number, wildlife, dispose: () => town.dispose() };
  Object.defineProperty(ref, 'treeSeed', { get: () => world.treeSeed });
  return world;
}
export type World = ReturnType<typeof createWorld>;
