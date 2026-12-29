import { afterAll, describe, expect, it } from 'vitest';
import { Raycaster, Scene, Vector3 } from 'three';
import { buildGrid } from '../grid/grid';
import { centreVertex } from '../grid/testing';
import { Occupancy } from '../grid/occupancy';
import { FLOOR_HEIGHT, GRID_RADIUS, GRID_SEED, LATTICE_EDGE, MAX_FLOORS, RELAX_ITERATIONS } from '../config';
import { setTheme } from '../theme';
import { bayTheme } from '../theme/bay';
import { oasisTheme } from '../theme/oasis';
import { reddustTheme } from '../theme/reddust';
import { createShellView } from './shells';

describe.each([['oasis', oasisTheme], ['reddust', reddustTheme]] as const)('shell buildings and the pointer (%s, #258)', (_world, world) => {
  afterAll(() => setTheme(bayTheme));
  it('a ray from above hits the house through the shadow proxy, which stays out of the picture', () => {
    setTheme(world);
    const grid = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS }), occ = new Occupancy(grid, MAX_FLOORS), v = centreVertex(grid);
    occ.addHouse(v);
    const view = createShellView(new Scene(), () => ({ wallColour: () => [0.8, 0.6, 0.4], doorSpots: () => [], version: 1 }));
    view.sync(grid, occ);
    const x = grid.positions[v * 2]!, z = -grid.positions[v * 2 + 1]!, y = occ.groundY(v);
    const hit = new Raycaster(new Vector3(x, y + 5, z), new Vector3(0, -1, 0)).intersectObject(view.pickMesh)[0];
    expect(hit?.point.y).toBeGreaterThan(y + FLOOR_HEIGHT / 2);
    expect(view.pickMesh.geometry.drawRange.count).toBe(0);
  });
});
