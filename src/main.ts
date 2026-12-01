import { Raycaster, Vector2, Vector3 } from 'three';
import { buildGrid, vertexNeighbors } from './grid/grid';
import { createWorld } from './world';
import { vertexOfHit } from './grid/pick';
import { createScene } from './render/scene';
import { attachPointer } from './input/pointer';
import { createResetButton, createToolbar } from './ui/tools';
import { createClockPanel } from './ui/clock';
import { Clock } from './sim/clock';
import { createPeds } from './render/peds';
import { createCars } from './render/cars';
import { createCars2, createPeds2 } from './render/figures2';
import { createProps } from './render/props';
import { placeProps } from './town/props';
import { createBays, createCrossings, createDebug } from './render/overlays';
import * as config from './config';
import { FLOOR_HEIGHT, GRID_RADIUS, GRID_SEED, LATTICE_EDGE, RELAX_ITERATIONS, ROOF_RISE, START_HOUR, STYLE_V2 } from './config';

const firstGrid = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const view = createScene(document.body, firstGrid);
let w = createWorld(view.scene, GRID_SEED, START_HOUR, firstGrid, (q, on) => view.setHole(q, on));
const clock = new Clock();
const figures = STYLE_V2 ? createPeds2(view.scene, view.camera) : createPeds(view.scene);
const carMeshes = STYLE_V2 ? createCars2(view.scene, view.camera) : createCars(view.scene);
const props = STYLE_V2 ? createProps(view.scene) : null;
/** STYLE_V2: trees, gardens and lamps from the current town (after any edit or reset). */
const refreshProps = () => props?.set(placeProps(w.grid, w.occ, vertexNeighbors(w.grid), w.data.buildings));
refreshProps();
const refreshClock = createClockPanel(document.body, clock);
const drawBays = createBays(view.scene);
const drawCrossings = createCrossings(view.scene);
const debug = createDebug(view.scene, document.body);
window.addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() === 'g' && !e.metaKey && !e.ctrlKey && !e.altKey) debug.toggle(w.data);
});
let hovered = -1;
const toolbar = createToolbar(document.body, () => refreshHover());

/** Clear the whole town: dispose the old world, build a fresh grid with a new seed, reset the clock and overlays. */
function resetMap() {
  w.dispose();
  w = createWorld(view.scene, 1 + Math.floor(Math.random() * 0x7fffffff), START_HOUR, undefined, (q, on) => view.setHole(q, on));
  view.setGrid(w.grid);
  clock.hour = START_HOUR;
  clock.speed = 1;
  hovered = -1;
  refreshHover();
  drawBays(w.data);
  drawCrossings(w.data);
  debug.update(w.data);
  refreshProps();
}
createResetButton(document.body, resetMap);

const ray = new Raycaster();
const ndc = new Vector2();
const nudge = new Vector3();

/** Vertex under a screen point: raycast the ground and town. Building hits map to the stack that owns the face; ground hits to the dual cell. */
function pick(clientX: number, clientY: number): number {
  const r = view.renderer.domElement.getBoundingClientRect();
  ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, view.camera);
  const { grid, occ } = w;
  const hit = ray.intersectObjects([view.ground, w.town.group], true)[0];
  if (!hit) return -1;
  const building = hit.object !== view.ground && !!hit.face && (hit.face.normal.y < 0.9 || hit.point.y > 0.3);
  const p = building ? nudge.copy(hit.face!.normal).multiplyScalar(-0.05).add(hit.point) : hit.point;
  const v = vertexOfHit(grid, occ, p.x, -p.z, hit.point.y, building);
  return v >= 0 && occ.buildable(v) ? v : -1;
}

function refreshHover() {
  const { occ } = w;
  view.setHoverColor(toolbar.tool === 'demolish');
  if (hovered < 0) return view.setHover(-1, 0);
  const f = occ.floors(hovered);
  // Road tool only applies to unbuilt ground; Demolish shows exactly what will go (top floor, or the road / river tile).
  if ((toolbar.tool === 'road' || toolbar.tool === 'river') && f > 0) return view.setHover(-1, 0);
  if (toolbar.tool === 'demolish' && f === 0 && occ.ground(hovered) === 0) return view.setHover(-1, 0);
  // The floor (with its roof) that will change: the one a build adds, the top one a demolish removes; a flat tile for roads, rivers and ground.
  const flat = toolbar.tool === 'road' || toolbar.tool === 'river' || (toolbar.tool === 'demolish' && f === 0);
  const top = toolbar.tool === 'demolish' ? f : f + 1;
  if (flat) view.setHover(hovered, 0, 0.12);
  else view.setHover(hovered, (top - 1) * FLOOR_HEIGHT, (top + (toolbar.tool === 'demolish' ? ROOF_RISE : 0)) * FLOOR_HEIGHT);
}

const remove = (v: number) => {
  w.town.edit(v, 'remove', () => w.occ.removeTop(v), performance.now());
  refreshHover();
};

attachPointer({
  dom: view.renderer.domElement,
  pick,
  onHover(v) {
    hovered = v;
    refreshHover();
  },
  onAdd(v) {
    if (toolbar.tool === 'demolish') return remove(v);
    const { occ } = w;
    const tool = toolbar.tool;
    w.town.edit(v, 'add', () => (tool === 'road' ? occ.addRoad(v) : tool === 'river' ? occ.addRiver(v) : occ.addHouse(v, tool === 'shop')), performance.now());
    refreshHover();
  },
  onRemove: remove,
});

let lastNow = 0;
view.renderer.setAnimationLoop((now) => {
  const dtMs = Math.min(now - lastNow, 100);
  clock.update(dtMs);
  lastNow = now;
  const light = view.setTime(clock.hour);
  w.town.setNight(light.home, light.shop);
  w.town.setWater(light.water);
  refreshClock();
  view.controls.update();
  view.followCamera();
  w.town.setCamera(view.camera.position.x, view.camera.position.y, view.camera.position.z);
  w.town.update(now);
  // Graphs rebuild once per frame at most, after any edits.
  if (w.data.update()) {
    drawBays(w.data);
    drawCrossings(w.data);
    debug.update(w.data);
    w.peds.rebuild(clock.hour);
    w.town.setGarages(w.peds.garageHomes);
    refreshProps();
  }
  w.peds.update(clock.hour, (dtMs / 1000) * clock.speed);
  w.traffic.update((dtMs / 1000) * clock.speed);
  figures.draw(w.peds.walkers.values());
  carMeshes.draw(w.traffic.cars.values());
  carMeshes.setNight(light.home);
  if (props) { props.update(view.camera.position.x, view.camera.position.y, view.camera.position.z); props.setNight(light.home); }
  if (w.peds.occupiedChanged) { w.peds.occupiedChanged = false; w.town.setHomeOccupied(w.peds.occupied); }
  debug.frame(w.peds, w.traffic);
  view.renderer.render(view.scene, view.camera);
});

/** Screen position (CSS px) of a vertex at height y; used by the browser verification script. */
const project = (v: number, y = 0): [number, number] => {
  const p = new Vector3(w.grid.positions[v * 2]!, y, -w.grid.positions[v * 2 + 1]!).project(view.camera);
  const r = view.renderer.domElement.getBoundingClientRect();
  return [((p.x + 1) / 2) * r.width + r.left, ((1 - p.y) / 2) * r.height + r.top];
};

if (import.meta.env.DEV) {
  const handle = { config, figures, carMeshes, props, debug, view, toolbar, renderer: view.renderer, project, pick, resetMap, edit: (v: number, mode: 'add' | 'remove', fn: () => boolean) => w.town.edit(v, mode, fn, performance.now()), clock };
  for (const k of ['grid', 'occ', 'town', 'data', 'peds', 'traffic'] as const) Object.defineProperty(handle, k, { get: () => w[k], enumerable: true });
  Object.assign(window, { porchlight: handle });
}
