import { Raycaster, Vector2, Vector3 } from 'three';
import { buildGrid } from './grid/grid';
import { vertexOfHit } from './grid/pick';
import { Occupancy } from './grid/occupancy';
import { createScene } from './render/scene';
import { Town } from './render/town';
import { attachPointer } from './input/pointer';
import { createToolbar } from './ui/tools';
import { createClockPanel } from './ui/clock';
import { Clock } from './sim/clock';
import { TownData } from './town/data';
import { Pedestrians } from './town/walkers';
import { createPeds } from './render/peds';
import { createCars } from './render/cars';
import { Traffic } from './town/traffic';
import { createBays, createCrossings, createDebug } from './render/overlays';
import * as config from './config';
import { FLOOR_HEIGHT, GRID_RADIUS, GRID_SEED, LATTICE_EDGE, MAX_FLOORS, RELAX_ITERATIONS, ROOF_RISE } from './config';

const grid = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const occ = new Occupancy(grid, MAX_FLOORS);
const view = createScene(document.body, grid);
const town = new Town(grid, occ, view.scene);
const data = new TownData(grid, occ, town);
const clock = new Clock();
const traffic = new Traffic(data);
const peds = new Pedestrians(data, grid.vertexCount, traffic);
peds.rebuild(clock.hour);
town.setGarages(peds.garageHomes);
const figures = createPeds(view.scene);
const carMeshes = createCars(view.scene);
const refreshClock = createClockPanel(document.body, clock);
const drawBays = createBays(view.scene);
const drawCrossings = createCrossings(view.scene);
const debug = createDebug(view.scene, document.body);
window.addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() === 'g' && !e.metaKey && !e.ctrlKey && !e.altKey) debug.toggle(data);
});
let hovered = -1;
const toolbar = createToolbar(document.body, () => refreshHover());

const ray = new Raycaster();
const ndc = new Vector2();
const nudge = new Vector3();

/** Vertex under a screen point: raycast the ground and town. Building hits map to the stack that owns the face; ground hits to the dual cell. */
function pick(clientX: number, clientY: number): number {
  const r = view.renderer.domElement.getBoundingClientRect();
  ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, view.camera);
  const hit = ray.intersectObjects([view.ground, town.group], true)[0];
  if (!hit) return -1;
  const building = hit.object !== view.ground && !!hit.face && (hit.face.normal.y < 0.9 || hit.point.y > 0.15);
  const p = building ? nudge.copy(hit.face!.normal).multiplyScalar(-0.05).add(hit.point) : hit.point;
  const v = vertexOfHit(grid, occ, p.x, -p.z, hit.point.y, building);
  return v >= 0 && occ.buildable(v) ? v : -1;
}

function refreshHover() {
  if (hovered < 0) return view.setHover(-1, 0);
  // Road tool only applies to unbuilt ground.
  if (toolbar.tool === 'road' && occ.floors(hovered) > 0) return view.setHover(-1, 0);
  const y = toolbar.tool === 'road' ? 0 : (occ.floors(hovered) + (occ.floors(hovered) > 0 ? ROOF_RISE : 0)) * FLOOR_HEIGHT;
  view.setHover(hovered, y);
}

attachPointer({
  dom: view.renderer.domElement,
  pick,
  onHover(v) {
    hovered = v;
    refreshHover();
  },
  onAdd(v) {
    town.edit(v, 'add', () => (toolbar.tool === 'road' ? occ.addRoad(v) : occ.addHouse(v, toolbar.tool === 'shop')), performance.now());
    refreshHover();
  },
  onRemove(v) {
    town.edit(v, 'remove', () => occ.removeTop(v), performance.now());
    refreshHover();
  },
});

let lastNow = 0;
view.renderer.setAnimationLoop((now) => {
  const dtMs = Math.min(now - lastNow, 100);
  clock.update(dtMs);
  lastNow = now;
  const light = view.setTime(clock.hour);
  town.setNight(light.home, light.shop);
  refreshClock();
  view.controls.update();
  view.followCamera();
  town.setCamera(view.camera.position.x, view.camera.position.y, view.camera.position.z);
  town.update(now);
  // Graphs rebuild once per frame at most, after any edits.
  if (data.update()) {
    drawBays(data);
    drawCrossings(data);
    debug.update(data);
    peds.rebuild(clock.hour);
    town.setGarages(peds.garageHomes);
  }
  peds.update(clock.hour, (dtMs / 1000) * clock.speed);
  traffic.update((dtMs / 1000) * clock.speed);
  figures.draw(peds.walkers.values());
  carMeshes.draw(traffic.cars.values());
  carMeshes.setNight(light.home);
  if (peds.occupiedChanged) { peds.occupiedChanged = false; town.setHomeOccupied(peds.occupied); }
  debug.frame(peds, traffic);
  view.renderer.render(view.scene, view.camera);
});

/** Screen position (CSS px) of a vertex at height y; used by the browser verification script. */
const project = (v: number, y = 0): [number, number] => {
  const p = new Vector3(grid.positions[v * 2]!, y, -grid.positions[v * 2 + 1]!).project(view.camera);
  const r = view.renderer.domElement.getBoundingClientRect();
  return [((p.x + 1) / 2) * r.width + r.left, ((1 - p.y) / 2) * r.height + r.top];
};

if (import.meta.env.DEV) Object.assign(window, { porchlight: { config, grid, occ, town, data, clock, peds, traffic, figures, carMeshes, debug, view, toolbar, renderer: view.renderer, project, pick, edit: (v: number, mode: 'add' | 'remove', fn: () => boolean) => town.edit(v, mode, fn, performance.now()) } });
