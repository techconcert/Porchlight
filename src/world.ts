import type { Scene } from 'three';
import { buildGrid, type Grid } from './grid/grid';
import { Occupancy } from './grid/occupancy';
import { Town } from './render/town';
import { TownData } from './town/data';
import { Pedestrians } from './town/walkers';
import { Traffic } from './town/traffic';
import type { Planted } from './town/props';
import { Wildlife } from './town/wildlife';
import { GRID_RADIUS, LATTICE_EDGE, MAX_FLOORS, RELAX_ITERATIONS } from './config';

/** Everything that depends on the grid: grid, occupancy, renderer town, data graphs, cars, walkers, the trees the player planted and the wildlife. One per map. */
export function createWorld(scene: Scene, seed: number, hour: number, first?: Grid, setHole?: (q: number, on: boolean) => void) {
  const grid = first ?? buildGrid({ radius: GRID_RADIUS, seed, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
  const occ = new Occupancy(grid, MAX_FLOORS);
  const town = new Town(grid, occ, scene);
  town.onHole = setHole ?? null;
  const data = new TownData(grid, occ, town);
  const traffic = new Traffic(data);
  const peds = new Pedestrians(data, grid.vertexCount * MAX_FLOORS, traffic);
  peds.rebuild(hour);
  town.setGarages(peds.garageHomes);
  const planted: Planted = new Map();
  /** The planted trees that the generator placed (a subset of `planted`'s keys); a re-roll takes them away again. */
  const genTrees = new Set<number>();
  const wildlife = new Wildlife(seed);
  return { seed, grid, occ, town, data, traffic, peds, planted, genTrees, wildlife, dispose: () => town.dispose() };
}
export type World = ReturnType<typeof createWorld>;
