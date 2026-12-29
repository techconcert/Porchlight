import { afterEach, describe, expect, it } from 'vitest';
import { MAX_FLOORS } from '../config';
import { vertexNeighbors } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { makeRng } from '../grid/rng';
import { levelsFor, makeWorldGrid } from '../grid/worldgrid';
import { setTheme } from '../theme';
import { bayTheme } from '../theme/bay';
import { cloudTheme } from '../theme/cloud';
import { kelpTheme } from '../theme/kelp';
import { oasisTheme } from '../theme/oasis';
import { reddustTheme } from '../theme/reddust';
import { deriveBuildings, type Building } from './buildings';
import { TownData } from './data';
import { generateTown } from './generate';
import { Traffic, type Car } from './traffic';
import { Pedestrians } from './walkers';

afterEach(() => setTheme(bayTheme));

describe('edits while traffic and residents run', () => {
  it.each([['bay', bayTheme], ['kelp', kelpTheme], ['oasis', oasisTheme], ['reddust', reddustTheme], ['cloudrest', cloudTheme]] as const)('never throw (%s)', (_, theme) => {
    setTheme(theme);
    let trips = 0;
    for (const seed of [5]) {
      const grid = makeWorldGrid(seed), occ = new Occupancy(grid, MAX_FLOORS, levelsFor(grid, seed)), nbrs = vertexNeighbors(grid), rng = makeRng(seed * 31);
      const source = { buildings: [] as Building[], version: 0 };
      const touch = () => { source.buildings = deriveBuildings(grid, occ, nbrs).buildings; source.version++; };
      generateTown(grid, occ, nbrs, seed);
      touch();
      const data = new TownData(grid, occ, source, () => seed), traffic = new Traffic(data), peds = new Pedestrians(data, grid.vertexCount * MAX_FLOORS, traffic);
      let hour = 6.5;
      peds.rebuild(hour);
      const pick = (n: number) => Math.floor(rng() * n);
      const vertexAt = (x: number, y: number) => { let best = 0, bd = Infinity; for (let v = 0; v < grid.vertexCount; v++) { const d = (grid.positions[v * 2]! - x) ** 2 + (grid.positions[v * 2 + 1]! - y) ** 2; if (d < bd) { bd = d; best = v; } } return best; };
      const clear = (v: number) => { while (occ.removeTop(v)); };
      for (let step = 0; step < 250; step++) {
        // Run on for a few seconds, but stop at once when a car is pulling into its bay (too late to re-route).
        let driving: Car[] = [], parking: Car | undefined;
        for (let i = 0; i < 20 && !parking; i++) {
          hour = (hour + 0.002) % 24;
          // (more trips than the residents' day asks for: any parked car may set off to any building)
          for (const c of traffic.cars.values()) if (c.state === 'parked' && rng() < 0.1 && data.buildings.length && traffic.plan(c.id, data.buildings[pick(data.buildings.length)]!.id)) traffic.depart(c.id);
          peds.update(hour, 0.15);
          traffic.update(0.15);
          driving = [...traffic.cars.values()].filter((c) => c.state === 'drive');
          trips += driving.length;
          parking = driving.find((c) => c.s > (c.zones[c.zones.length - 1]?.s0 ?? Infinity));
        }
        // Half the edits hit what a car is using: the bay it heads for, the road under it, the one it left.
        const car = parking ?? driving[pick(driving.length)], spot = car?.pending && data.roads.spots.find((s) => s.key === car.pending!.dest);
        if (car && (car === parking || rng() < 0.5)) {
          const v = spot && (car === parking || rng() < 0.5) ? data.roads.vertex[rng() < 0.5 ? spot.a : spot.b]! : vertexAt(car.x, car.y);
          if (rng() < 0.3) for (const n of nbrs[v]!) if (occ.floors(n)) clear(n);
          clear(v);
        } else {
          const v = pick(grid.vertexCount);
          [() => occ.addHouse(v, rng() < 0.3), () => occ.addHouse(v), () => occ.addRoad(v), () => occ.addRoad(v), () => occ.addRiver(v), () => clear(v), () => occ.removeAt(v, pick(MAX_FLOORS))][pick(7)]!();
        }
        touch();
        data.update();
        peds.rebuild(hour);
        if (rng() < 0.01) peds.reset(hour);
      }
    }
    expect(trips).toBeGreaterThan(0);
  });
});
