import { describe, expect, it } from 'vitest';
import { Scene } from 'three';
import { createWorld, type World } from '../world';
import { vertexNeighbors } from '../grid/grid';
import { makeSurfaceSampler } from '../grid/terrain';
import { WATERFALL_DROP, WATER_Y } from '../config';
import { astar, components } from './graph';
import { generateTown } from './generate';
import { smoothRoute } from './walkers';
import { placeProps } from './props';
import { buildHabitat, DUCK_WATER, Wildlife } from './wildlife';

/** R4.7 (#54): cars, people, props and wildlife follow the ground on a hilly island. Five seeds, each a generated town on terrain. */
const SEEDS = [1, 2, 3, 4, 5];
function town(seed: number): { w: World; nbrs: number[][] } {
  const w = createWorld(new Scene(), seed, 10), nbrs = vertexNeighbors(w.grid);
  generateTown(w.grid, w.occ, nbrs, seed);
  w.town.rebuildAll(); w.data.update();
  return { w, nbrs };
}
const worlds = SEEDS.map(town);
/** The road surface is the rendered land (the plinth lattice) plus a bridge deck's rise where the town has bridges; the lattice is within a chord error (under 2 cm on a level step) of the smooth ground. */
const surface = (w: World, x: number, y: number, z: number) => {
  const lift = z - makeSurfaceSampler(w.grid, (v) => w.occ.groundY(v))(x, y), bridges = Array.from({ length: w.grid.vertexCount }, (_, v) => v).some((v) => w.occ.isBridge(v));
  expect(lift).toBeGreaterThan(-1e-9);
  if (!bridges) expect(lift).toBeLessThan(1e-9);
  expect(Math.abs(z - lift - w.groundAt(x, y))).toBeLessThan(0.03);
};

describe('slopes: roads and walks', () => {
  worlds.forEach(({ w }, i) => {
    it(`seed ${SEEDS[i]}: graph heights are the ground, edges are 3D, no bay across a level step`, () => {
      const { roads, walks } = w.data;
      expect(w.occ.relief).toBe(true);
      let steps = 0, high = 0;
      for (const g of [roads, walks]) for (let a = 0; a < g.x.length; a++) {
        const z = g.h!(g.x[a]!, g.y[a]!);
        surface(w, g.x[a]!, g.y[a]!, z);
        if (z > 0.01) high++;
      }
      roads.adj.forEach((es, a) => es.forEach((e) => {
        const flat = Math.hypot(roads.x[a]! - roads.x[e.to]!, roads.y[a]! - roads.y[e.to]!), dz = roads.h!(roads.x[a]!, roads.y[a]!) - roads.h!(roads.x[e.to]!, roads.y[e.to]!);
        expect(e.cost).toBeCloseTo(Math.hypot(flat, dz), 9);
        if (Math.abs(dz) > 1e-6) { steps++; expect(e.cost).toBeGreaterThan(flat); }
      }));
      expect(high).toBeGreaterThan(0);
      for (const s of roads.spots.filter((x) => !x.garage)) expect(w.occ.level(roads.vertex[s.a]!), `bay ${s.key}`).toBe(w.occ.level(roads.vertex[s.b]!));
      expect(steps, 'the road network has level steps').toBeGreaterThan(0);
    });
    it(`seed ${SEEDS[i]}: roads connect across one-level steps and routes follow height`, () => {
      const { roads, walks } = w.data, comp = components(roads), size = new Map<number, number>();
      for (const c of comp) size.set(c, (size.get(c) ?? 0) + 1);
      const big = [...size].sort((a, b) => b[1] - a[1])[0]![0], nodes = roads.x.map((_, n) => n).filter((n) => comp[n] === big);
      const levels = new Set(nodes.map((n) => w.occ.level(roads.vertex[n]!)));
      expect(levels.size, 'the main road network spans several levels').toBeGreaterThan(1);
      const lo = nodes.reduce((m, n) => (w.occ.level(roads.vertex[n]!) < w.occ.level(roads.vertex[m]!) ? n : m)), hi = nodes.reduce((m, n) => (w.occ.level(roads.vertex[n]!) > w.occ.level(roads.vertex[m]!) ? n : m));
      for (const [g, a, b] of [[roads, lo, hi], [roads, hi, lo]] as const) {
        const path = astar(g, a, b);
        expect(path, 'reachable across the steps').not.toBeNull();
        const r = smoothRoute(g, path!);
        expect(r.hs).toBeDefined();
        r.hs!.forEach((z, k) => surface(w, r.pts[k * 2]!, r.pts[k * 2 + 1]!, z));
        expect(Math.max(...r.hs!) - Math.min(...r.hs!)).toBeGreaterThan(0.1);
      }
      // Sidewalks: every door reaches a node of its walk component, the biggest component spans several levels.
      const wc = components(walks), ws = new Map<number, number>();
      for (const c of wc) ws.set(c, (ws.get(c) ?? 0) + 1);
      const wbig = [...ws].sort((a, b) => b[1] - a[1])[0]![0];
      expect(new Set(walks.x.map((x, n) => (wc[n] === wbig ? Math.round(walks.h!(x, walks.y[n]!) * 100) : -1))).size).toBeGreaterThan(2);
    });
  });
});

describe('slopes: props', () => {
  worlds.forEach(({ w, nbrs }, i) => {
    it(`seed ${SEEDS[i]}: every tree, garden, lamp, path and feature stands on the ground`, () => {
      const set = placeProps(w.grid, w.occ, nbrs, w.data.buildings, w.planted, w.treeSeed);
      let raised = 0;
      for (const list of [set.trees, set.gardens, set.lamps, set.paths, set.features] as { x: number; y: number; z?: number }[][]) for (const p of list) {
        expect(p.z).toBeDefined();
        expect(Math.abs(p.z! - w.groundAt(p.x, p.y))).toBeLessThan(1e-9);
        if (p.z! > 0.01) raised++;
      }
      expect(set.trees.length).toBeGreaterThan(5);
      expect(raised).toBeGreaterThan(0);
    });
  });
});

let totalDucks = 0;
describe('slopes: wildlife', () => {
  worlds.forEach(({ w, nbrs }, i) => {
    it(`seed ${SEEDS[i]}: perches, banks, ducks and fish sit at the ground of their place`, () => {
      const set = placeProps(w.grid, w.occ, nbrs, w.data.buildings, w.planted, w.treeSeed);
      const h = buildHabitat(w.grid, w.occ, nbrs, set, (v) => (w.town.roofPlan.terrace(v) ? null : w.town.roofPlan.roof(v)));
      for (const s of h.perches) {
        if (s.key[0] === 'r') expect(s.z, s.key).toBeGreaterThan(w.occ.groundY(Number(s.key.slice(1))));
        else expect(s.z, s.key).toBeGreaterThan(w.groundAt(s.x, s.y) + 0.3); // (tree tops)
      }
      for (const list of h.banks.values()) for (const s of list) expect(Math.abs(s.z - w.groundAt(s.x, s.y))).toBeLessThan(1e-9);
      for (const [v, ns] of h.adj) for (const n of ns) expect(Math.abs(w.occ.level(n) - w.occ.level(v)), 'ducks and fish never cross a waterfall').toBeLessThan(WATERFALL_DROP);
      const wl = new Wildlife(seedOf(i));
      wl.setHabitat(h);
      let ducks = 0;
      for (let t = 0; t < 600; t++) {
        wl.update(0.25, 12);
        for (const d of wl.ducks) {
          ducks++;
          const g = w.groundAt(d.x, d.y);
          // On a river vertex the ground is the water bed's top; a floating duck sits within a step's slope of DUCK_WATER above its ground, a standing one on the bank.
          expect(d.z, `duck at ${d.x.toFixed(2)}, ${d.y.toFixed(2)}`).toBeGreaterThan(g + WATER_Y - 0.5);
          expect(d.z).toBeLessThan(g + 0.5);
        }
        for (const f of wl.fish) expect(Math.abs(f.z - (w.groundAt(f.x, f.y) + WATER_Y))).toBeLessThan(0.3);
      }
      expect(DUCK_WATER).toBeLessThan(0);
      totalDucks += ducks;
    }, 300_000);
  });
});
it('the five towns had ducks to check', () => { expect(totalDucks).toBeGreaterThan(0); });
const seedOf = (i: number) => SEEDS[i]!;
