// Windows and doors must stand in front of the wall at every level of detail: a ray from in front of each pane must meet the pane first. A level draws a curved wall in straight steps, and an
// opening placed on the true curve ends up behind them (Red Dust, Palm Oasis, Kelp Hollow in a packed town).
import { afterAll, describe, expect, it } from 'vitest';
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, Raycaster, Scene, Vector3 } from 'three';
import { buildGrid } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { GRID_RADIUS, GRID_SEED, LATTICE_EDGE, MAX_FLOORS, RELAX_ITERATIONS, FLOOR_HEIGHT, QUAD } from '../config';
import { SLOT } from '../modules/kit';
import { setTheme } from '../theme';
import { bayTheme } from '../theme/bay';
import { cloudTheme } from '../theme/cloud';
import { frostfjordTheme } from '../theme/frostfjord';
import { hearthmoorTheme } from '../theme/hearthmoor';
import { kelpTheme } from '../theme/kelp';
import { lanternTheme } from '../theme/lantern';
import { oasisTheme } from '../theme/oasis';
import { reddustTheme } from '../theme/reddust';
import { wildwoodTheme } from '../theme/wildwood';
import { buildingTemplate } from '../theme/testing';
import { roofRegions, planSteps } from './region';
import { Sink, SMAT, type ShellCtx } from './shells';
import { createDomeView, planRegionOf } from './domes';
import { windowOf, type Win } from './chunks';

const ALL: Win = { ...windowOf(0, 0, 1e6), has: () => true };
const run = <T>(g: Generator<void, T>): T => { for (;;) { const n = g.next(); if (n.done) return n.value; } };

/** A packed town with courtyards and bays cut into it (walls that turn inwards), one and two storeys, and a door on every open side. */
function town() {
  const grid = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS }), occ = new Occupancy(grid, MAX_FLOORS), P = grid.positions;
  for (let v = 0; v < grid.vertexCount; v++) {
    const x = P[v * 2]!, y = P[v * 2 + 1]!;
    if (grid.boundary[v] || Math.hypot(x, y) > 6 || [[0, 0], [3, 2], [-3, -1], [1, -4], [-2, 3.5], [5, -2]].some(([a, b]) => Math.hypot(x - a!, y - b!) < 1.3)) continue;
    occ.addHouse(v);
    if (x > 1) occ.addHouse(v);
  }
  return { grid, occ };
}

function mesh(pos: ArrayLike<number>, ix?: ArrayLike<number>): Mesh {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(Array.from(pos), 3));
  if (ix) g.setIndex(Array.from(ix));
  return new Mesh(g, new MeshBasicMaterial({ side: DoubleSide }));
}
const ray = new Raycaster();
/** Is something of `m` in front of the point, seen along `n` from at most 0.3 away? */
function behind(m: Mesh, at: Vector3, n: Vector3): boolean {
  ray.set(at.clone().addScaledVector(n, 0.3), n.clone().negate());
  ray.far = 0.3 - 0.002;
  return ray.intersectObject(m).length > 0;
}
/** Of the triangles picked by `glass`, how many have something in front of their middle. */
function buried(pos: ArrayLike<number>, ix: ArrayLike<number>, glass: (i: number) => boolean, wall: Mesh) {
  let total = 0, hidden = 0;
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  for (let t = 0; t < ix.length; t += 3) {
    if (!glass(t)) continue;
    a.fromArray(pos as number[], ix[t]! * 3); b.fromArray(pos as number[], ix[t + 1]! * 3); c.fromArray(pos as number[], ix[t + 2]! * 3);
    const at = a.clone().add(b).add(c).divideScalar(3), n = b.sub(a).cross(c.sub(a)).normalize();
    if (Math.abs(n.y) > 0.35) continue; // (lamps and panes that face up or down are not in a wall)
    total++;
    if (behind(wall, at, n)) hidden++;
  }
  return { total, hidden };
}

afterAll(() => setTheme(bayTheme));

describe.each([['reddust', reddustTheme], ['oasis', oasisTheme]] as const)('openings of the shell walls (%s)', (name, world) => {
  it.each([0, 1, 2] as const)('stand in front of the wall at level %i', (lod) => {
    setTheme(world);
    const kit = world.build.shells!, { grid, occ } = town(), P = grid.positions;
    let total = 0, hidden = 0;
    for (const r of roofRegions(grid, occ, true)) {
      const plan = run(planSteps(grid, r, kit.inset, kit.blur));
      run(plan.prepare());
      const loops = plan.loops(), height = r.f * FLOOR_HEIGHT, doors: ShellCtx['doors'] = [];
      loops.forEach((L, loop) => { for (let s = 0.4; s < L.len; s += 1.7) doors.push({ loop, s, garage: doors.length % 4 === 3, level: 0 }); });
      const sink = new Sink();
      // every wall counts as open, but not inside another house
      const open: ShellCtx['open'] = (x, z) => !r.cells.some((v) => Math.hypot(P[v * 2]! - x, -P[v * 2 + 1]! - z) < 0.42);
      kit.paint({ grid, reg: r, plan, loops, id: r.cells[0]!, ground: r.base - height, deck: r.base, height, colour: [0.8, 0.6, 0.4], doors, open, lod, sink, glass: () => {} });
      // the wall itself: what does not glow; in the oasis only the mud (window lattices and loggia rails belong in front of their panes)
      const solid: number[] = [], mud = (i: number) => Math.round(sink.s[i * 4 + 3]! * 1024) % 8 === SMAT.mud;
      for (let t = 0; t < sink.ix.length; t += 3) if (!sink.g[sink.ix[t]!] && (name !== 'oasis' || mud(sink.ix[t]!))) solid.push(sink.ix[t]!, sink.ix[t + 1]!, sink.ix[t + 2]!);
      // window glass glows between 0.7 and 1.55 (lamps and roof lights glow brighter), below the deck
      const n = buried(sink.p, sink.ix, (t) => { const i = sink.ix[t]!, g = sink.g[i]!; return g > 0.7 && g < 1.55 && sink.p[i * 3 + 1]! < r.base - 0.05; }, mesh(sink.p, solid));
      total += n.total; hidden += n.hidden;
    }
    console.log(`${name} level ${lod}: ${hidden} of ${total} pane triangles behind`);
    expect(total).toBeGreaterThan(200);
    expect(hidden / total).toBeLessThan(0.02);
  });
});

describe('openings of the hull walls (kelp)', () => {
  it.each([0, 1, 2] as const)('portholes stand in front of the hull at level %i', (lod) => {
    setTheme(kelpTheme);
    const { grid, occ } = town(), view = createDomeView(new Scene());
    let total = 0, hidden = 0;
    for (const r of roofRegions(grid, occ)) {
      const at = run(planRegionOf(grid, r));
      if (!at) continue;
      for (const g of view.buildRegion(grid, at, lod, ALL).solid) {
        const pos = g.getAttribute('position').array, glow = g.getAttribute('aGlow'), ix = g.index!.array;
        // only the hull: within reach of the outline (rooms and lamps are inside it)
        const out = (i: number) => at.plan.sdB(pos[i * 3]!, pos[i * 3 + 2]!) < 0.1;
        const solid: number[] = [];
        for (let t = 0; t < ix.length; t += 3) if (!glow.getX(ix[t]!)) solid.push(ix[t]!, ix[t + 1]!, ix[t + 2]!);
        const n = buried(pos, ix, (t) => glow.getX(ix[t]!) > 0.8 && out(ix[t]!), mesh(pos, solid));
        total += n.total; hidden += n.hidden;
      }
    }
    console.log(`kelp level ${lod}: ${hidden} of ${total} pane triangles behind`);
    expect(total).toBeGreaterThan(100);
    expect(hidden / total).toBeLessThan(0.02);
  });
});

/** The worlds whose kit draws the walls with their openings: a level draws the same wall function with fewer steps. */
describe.each([['bay', bayTheme], ['hearthmoor', hearthmoorTheme], ['frostfjord', frostfjordTheme], ['lantern', lanternTheme], ['cloudrest', cloudTheme], ['wildwood', wildwoodTheme]] as const)('openings of the kit walls (%s)', (name, world) => {
  it.each([[0, {}], [1, { mid: true }], [2, { lod: true }]] as const)('panes stand in front of the wall at level %i', (tier, opts) => {
    setTheme(world);
    let total = 0, hidden = 0;
    for (const s of [[2, 0, 0, 0], [2, 2, 0, 0], [2, 2, 2, 0]] as const) for (let variant = 0; variant < 3; variant++) for (let seed = 0; seed < 6; seed++) {
      const t = buildingTemplate([...s], variant, { seed, ground: true, doorArm: 0, ...opts }), pos = Array.from(t.pos, (v, i) => v * [QUAD, FLOOR_HEIGHT, QUAD][i % 3 === 2 ? 1 : 0]!);
      // (template axes: x, y along the quad, z up; here y is up)
      const P: number[] = [];
      for (let i = 0; i < pos.length; i += 3) P.push(pos[i]!, pos[i + 2]!, -pos[i + 1]!);
      const ix = Array.from({ length: P.length / 3 }, (_, i) => i), wall: number[] = [];
      t.slot.forEach((slot, k) => { if (slot < SLOT.ROOF) wall.push(k * 3, k * 3 + 1, k * 3 + 2); });
      const n = buried(P, ix, (k) => t.slot[k / 3] === SLOT.GLASS || t.slot[k / 3] === SLOT.DOOR, mesh(P, wall));
      total += n.total; hidden += n.hidden;
    }
    console.log(`${name} level ${tier}: ${hidden} of ${total} pane triangles behind`);
    expect(hidden / Math.max(1, total)).toBeLessThan(0.02);
  });
});
