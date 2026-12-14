// Frame cost of work sites (R9-TS-18: at most 0.3 ms at 200 residents). Opt in: BENCH=1 npx vitest run --root . scripts/r11-sites-bench.test.ts; prints the numbers to /tmp/ws-bench.json.
import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildGrid, vertexNeighbors } from '../src/grid/grid';
import { Occupancy } from '../src/grid/occupancy';
import { GRID_RADIUS, GRID_SEED, LATTICE_EDGE, MAX_FLOORS, RELAX_ITERATIONS } from '../src/config';
import { setTheme } from '../src/theme';
import { bayTheme } from '../src/theme/bay';
import { hearthmoorTheme } from '../src/theme/hearthmoor';
import { deriveBuildings } from '../src/town/buildings';
import { generateTown } from '../src/town/generate';
import { attachSites, placeSites } from '../src/town/sites';
import { buildWalkGraph } from '../src/town/walks';
import { Pedestrians } from '../src/town/walkers';

describe.skipIf(!process.env.BENCH)('work sites frame cost', () => {
  it('crew update and placement at about 200 residents', () => {
    setTheme(hearthmoorTheme);
    try {
      const grid = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS }), nbrs = vertexNeighbors(grid), occ = new Occupancy(grid, MAX_FLOORS);
      generateTown(grid, occ, nbrs, 7);
      const buildings = deriveBuildings(grid, occ, nbrs).buildings, walks = buildWalkGraph(grid, occ, nbrs, buildings);
      let t0 = performance.now();
      const sites = placeSites(grid, occ, nbrs, walks, buildings, 7);
      attachSites(walks, sites);
      const place = performance.now() - t0, town = { buildings, walks, sites }, peds = new Pedestrians(town, grid.vertexCount * MAX_FLOORS);
      peds.rebuild(12); peds.reset(12);
      // pad to 200 residents by repeating the walkers' map (same code path, more entries)
      const walkers = new Map(peds.walkers);
      for (let k = 1; walkers.size < 200 && peds.walkers.size > 0; k++) for (const [key, w] of peds.walkers) walkers.set(key + k * 1e6, { ...w, key: key + k * 1e6 });
      const n = 4000;
      for (let i = 0; i < 200; i++) peds.crew.update(12, 0.016, 'summer', walkers);
      t0 = performance.now();
      for (let i = 0; i < n; i++) peds.crew.update(12, 0.016, 'summer', walkers);
      const crewMs = (performance.now() - t0) / n;
      const res = { residents: walkers.size, sites: sites.length, crewWorkers: peds.crew.workers.length, placeMs: +place.toFixed(2), crewUpdateMsPerFrame: +crewMs.toFixed(4) };
      writeFileSync('/tmp/ws-bench.json', JSON.stringify(res));
      expect(crewMs).toBeLessThan(0.3);
    } finally { setTheme(bayTheme); }
  });
});
