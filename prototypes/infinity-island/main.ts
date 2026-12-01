// Infinity island prototype: a noise-shaped island with buildable shallows, deepening to a natural limit, an endless hazed sea and unbuildable distant islands.
// Everything lives in this folder; the game's modules (town, modules, sim, hero kit) are imported read-only.
import { Group, MathUtils } from 'three';
import { vertexNeighbors } from '../../src/grid/grid';
import { createWorld } from '../../src/world';
import { Clock } from '../../src/sim/clock';
import { createCars, createPeds } from '../../src/render/figures';
import { createProps } from '../../src/render/props';
import { createWildlife } from '../../src/render/wildlife';
import { buildHabitat } from '../../src/town/wildlife';
import { placeProps, prunePlanted } from '../../src/town/props';
import { buildSpots } from '../../src/town/outdoors';
import * as config from '../../src/config';
import { buildGrid } from './grid';
import { depthOf, groundY, inside, makeShore, shoreRadius } from './shape';
import { createScene } from './scene';
import { createRocks, createTerrain, createWater, pointAt } from './sea';
import { pier, setWindowNight, stiltHouse } from './props';
import { createBoat, createIslet, createLighthouse, setBoatNight, type IsletSpec } from './far';
import { populate } from './town';

const { GRID_SEED, LATTICE_EDGE, RELAX_ITERATIONS, START_HOUR } = config;
const grid = buildGrid({ radius: 9, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS, inside });
let islandR = 0;
for (let v = 0; v < grid.vertexCount; v++) islandR = Math.max(islandR, Math.hypot(grid.positions[v * 2]!, grid.positions[v * 2 + 1]!));
const view = createScene(document.body, grid, islandR);
const { scene } = view;
const w = createWorld(scene, GRID_SEED, START_HOUR, grid);
const nbrs = vertexNeighbors(grid);
const clock = new Clock();
const figures = createPeds(scene, view.camera);
const carMeshes = createCars(scene, view.camera);
const props = createProps(scene);
const wild = createWildlife(scene, view.camera);

// Town on the island.
populate(grid, w.occ, nbrs);
w.town.rebuildAll();

// Sea, seabed, beach, rocks.
const shore = makeShore(grid);
const terrain = createTerrain(shore);
const water = createWater(shore);
scene.add(terrain.mesh, water.mesh, createRocks(shore));

// Buildable shallows: a boardwalk from the beach of the cove with stilt houses beside it, and a lone stilt cabin on the other bay.
const bed = (x: number, z: number) => groundY(shore.s(x, z));
function stilts(phi: number, sFrom: number, sTo: number, houses: { s: number; side: number; w: number; wall: number; roof: number; floors?: number }[]) {
  const g = new Group(), dir = [Math.cos(phi), Math.sin(phi)] as const, tan = [-dir[1], dir[0]] as const;
  const a = pointAt(shore, phi, sFrom), b = pointAt(shore, phi, sTo);
  g.add(pier([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b], bed));
  for (const h of houses) {
    const p = pointAt(shore, phi, h.s), x = p[0] + tan[0] * h.side * 2.7, z = p[1] + tan[1] * h.side * 2.7;
    const sh = stiltHouse({ w: h.w, d: 1.7, h: 0.9 * (h.floors ?? 1), floors: h.floors ?? 1, wall: h.wall, roof: h.roof, bed: bed(x, z) });
    sh.position.set(x, 0, z);
    sh.rotation.y = Math.atan2(-dir[0], -dir[1]) + (h.side > 0 ? 0.0 : Math.PI) * 0 + (h.side > 0 ? -Math.PI / 2 : Math.PI / 2) * 0;
    g.add(sh);
    // short walkway from the pier to the house deck
    const wlk = pier([[p[0], p[1]], [x - tan[0] * h.side * 1.0, z - tan[1] * h.side * 1.0]], bed, 0.6, 0.2);
    g.add(wlk);
  }
  scene.add(g);
}
stilts(1.55, 0.2, 6.6, [
  { s: 3.4, side: 1, w: 2.2, wall: 0xf6a872, roof: 0x6c82ba, floors: 2 },
  { s: 5.0, side: -1, w: 2.0, wall: 0xfbe2ae, roof: 0xb5573f },
  { s: 6.4, side: 1, w: 1.8, wall: 0x8ec8e0, roof: 0x6d8a58 },
  { s: 2.0, side: -1, w: 1.7, wall: 0xf8d152, roof: 0x856442 },
]);
stilts(3.95, 0.2, 6.0, [
  { s: 3.2, side: 1, w: 2.0, wall: 0xfbe2ae, roof: 0xb5573f },
  { s: 4.4, side: -1, w: 2.2, wall: 0x8ec8e0, roof: 0x6c82ba, floors: 2 },
  { s: 5.6, side: 1, w: 1.8, wall: 0xf6a872, roof: 0x6d8a58 },
]);
stilts(0.98, 0.2, 5.4, [
  { s: 3.6, side: 1, w: 2.0, wall: 0xee8f86, roof: 0x5e8199 },
  { s: 5.0, side: -1, w: 1.8, wall: 0xf6f6f2, roof: 0xb5573f },
]);

// Distant islands you cannot build on (two with lit villages, one headland with a lighthouse), hazed by the fog.
const specs: IsletSpec[] = [
  { name: 'village', phi: 4.12, dist: 165, rx: 30, rz: 20, height: 7, seed: 3, yaw: 0.4, houses: 6, trees: 26 },
  { name: 'headland', phi: 3.55, dist: 255, rx: 62, rz: 17, height: 9, seed: 7, yaw: -0.5, trees: 24, cliffs: true, lighthouse: true },
  { name: 'rock', phi: 4.7, dist: 118, rx: 11, rz: 8, height: 3.2, seed: 5, trees: 6, cliffs: true },
  { name: 'far', phi: 5.35, dist: 330, rx: 70, rz: 24, height: 6, seed: 11, yaw: 0.3, trees: 20 },
  { name: 'cays', phi: 0.82, dist: 205, rx: 24, rz: 16, height: 5, seed: 13, yaw: 0.8, houses: 4, trees: 18 },
  { name: 'ridge', phi: 1.4, dist: 300, rx: 52, rz: 20, height: 8, seed: 17, yaw: 0.2, trees: 20, cliffs: true },
  { name: 'knoll', phi: 1.05, dist: 125, rx: 12, rz: 9, height: 3.6, seed: 19, trees: 8 },
  { name: 'back', phi: 2.6, dist: 190, rx: 26, rz: 15, height: 5.5, seed: 23, yaw: -0.3, trees: 16 },
];
const lighthouse = createLighthouse(1.7);
for (const sp of specs) {
  const { group, heightAt } = createIslet(sp);
  scene.add(group);
  if (sp.lighthouse) {
    const ox = Math.cos(-0.5) * sp.rx * 0.6, oz = Math.sin(-0.5) * sp.rx * 0.6 * 0.3;
    lighthouse.group.position.set(group.position.x + ox, heightAt(ox, oz) - 0.1, group.position.z + oz);
    scene.add(lighthouse.group);
  }
}

// Boats drifting on slow loops: [centre phi, centre dist, rx, rz, period seconds, phase, kind, hull, trim].
const boatDefs = [
  { phi: 4.28, dist: 82, rx: 14, rz: 7, period: 240, ph: 0.4, kind: 1 as const, hull: 0xd9694f, trim: 0xf6ecd9 },
  { phi: 3.75, dist: 105, rx: 9, rz: 11, period: 210, ph: 2.2, kind: 0 as const, hull: 0x5d6b7a, trim: 0xf0c27b },
  { phi: 5.1, dist: 92, rx: 12, rz: 6, period: 280, ph: 4.0, kind: 2 as const, hull: 0xf0c27b, trim: 0x7d9a86 },
  { phi: 0.9, dist: 78, rx: 10, rz: 6, period: 260, ph: 1.1, kind: 1 as const, hull: 0x6c82ba, trim: 0xf6ecd9 },
].map((d) => ({ ...d, boat: createBoat(d.kind, d.hull, d.trim) }));
for (const b of boatDefs) scene.add(b.boat.group);

// Lights and animation.
const night = { n: 0 };
function animate(sec: number) {
  for (const b of boatDefs) {
    const a = (sec / b.period) * Math.PI * 2 + b.ph, cx = Math.cos(b.phi) * b.dist, cz = Math.sin(b.phi) * b.dist;
    const x = cx + Math.cos(a) * b.rx, z = cz + Math.sin(a) * b.rz;
    b.boat.group.position.set(x, -0.2, z);
    b.boat.group.rotation.y = -Math.atan2(Math.cos(a) * b.rz, -Math.sin(a) * b.rx);
    b.boat.body.position.y = Math.sin(sec * 1.1 + b.ph) * 0.05;
    b.boat.body.rotation.x = Math.sin(sec * 0.9 + b.ph * 2) * 0.04;
    b.boat.foam.position.y = 0.012;
  }
  lighthouse.sweep(sec);
}
let nbrsSet = false;
const refreshProps = () => {
  const set = placeProps(w.grid, w.occ, nbrs, w.data.buildings, w.planted);
  prunePlanted(w.planted, set);
  props.set(set);
  w.peds.outdoors.setSpots(buildSpots(w.grid, w.occ, w.data.buildings, set.gardens, (v) => w.town.roofPlan.terrace(v)));
  w.wildlife.setHabitat(buildHabitat(w.grid, w.occ, nbrs, set, (v) => (w.town.roofPlan.terrace(v) ? null : w.town.roofPlan.roof(v))));
};
let lastNow = 0, sec = 0, frozen = false;
function frame(now: number) {
  const dtMs = Math.min(now - lastNow, 100);
  clock.update(dtMs);
  lastNow = now;
  if (!frozen) sec += dtMs / 1000;
  const light = view.setTime(clock.hour);
  night.n = light.home;
  w.town.setNight(light.home, light.shop);
  w.town.setWater(light.water);
  props.setWater(light.water, sec);
  setWindowNight(light.home);
  setBoatNight(light.home);
  lighthouse.setNight(MathUtils.smoothstep(light.home, 0.25, 0.8));
  water.setTime(light.water, sec);
  animate(sec);
  view.controls.update();
  view.followCamera();
  w.town.setCamera(view.camera.position.x, view.camera.position.y, view.camera.position.z);
  w.town.update(now);
  if (w.data.update() || !nbrsSet) {
    nbrsSet = true;
    w.peds.rebuild(clock.hour);
    w.town.setGarages(w.peds.garageHomes);
    refreshProps();
  }
  w.peds.update(clock.hour, (dtMs / 1000) * clock.speed);
  w.traffic.update((dtMs / 1000) * clock.speed);
  figures.draw(w.peds.walkers.values(), w.peds.outdoors.outings);
  carMeshes.draw(w.traffic.cars.values());
  carMeshes.setNight(light.home);
  w.wildlife.update(Math.min(dtMs / 1000, 0.1) * clock.speed, clock.hour);
  wild.draw(w.wildlife);
  props.update(view.camera.position.x, view.camera.position.y, view.camera.position.z);
  props.setNight(light.home);
  if (w.peds.occupiedChanged) { w.peds.occupiedChanged = false; w.town.setHomeOccupied(w.peds.occupied); }
  view.renderer.render(scene, view.camera);
}
view.renderer.setAnimationLoop(frame);

// UI: time of day.
const hourEl = document.getElementById('ii-hour') as HTMLInputElement, playEl = document.getElementById('ii-play') as HTMLInputElement;
clock.speed = 0;
clock.hour = Number(new URLSearchParams(location.search).get('hour') ?? 10);
hourEl.value = String(clock.hour);
hourEl.addEventListener('input', () => { clock.hour = Number(hourEl.value); });
playEl.addEventListener('change', () => { clock.speed = playEl.checked ? 1 : 0; });
for (const b of document.querySelectorAll<HTMLButtonElement>('#ii-ui button')) b.addEventListener('click', () => { clock.hour = Number(b.dataset.h); hourEl.value = String(clock.hour); });

/** Hooks for the shots script. */
Object.assign(window, {
  ii: {
    view, clock, w, config, shore, depthOf, shoreRadius, lighthouse, boatDefs, specs, grid,
    freeze() { frozen = true; clock.speed = 0; },
    setView(pos: [number, number, number], target: [number, number, number], fov = 46) {
      view.controls.minDistance = 0.3; view.camera.fov = fov; view.camera.updateProjectionMatrix();
      view.camera.position.set(...pos); view.controls.target.set(...target); view.controls.update();
    },
    setSec(s: number) { sec = s; },
    /** Run the simulation without rendering (people and cars appear). */
    simulate(seconds: number, hour: number) { w.peds.reset(hour); clock.hour = hour; for (let t = 0; t < seconds; t += 0.1) { w.peds.update(clock.hour, 0.1); w.traffic.update(0.1); w.wildlife.update(0.1, clock.hour); } },
    stats: () => { const i = view.renderer.info; return { calls: i.render.calls, triangles: i.render.triangles }; },
  },
});
