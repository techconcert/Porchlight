import { Raycaster, Vector2, Vector3 } from 'three';
import { buildGrid, locateVertex } from './grid/grid';
import { Occupancy } from './grid/occupancy';
import { createScene } from './render/scene';
import { Town } from './render/town';
import { attachPointer } from './input/pointer';
import { createToolbar } from './ui/tools';
import { FLOOR_HEIGHT, GRID_RADIUS, GRID_SEED, LATTICE_EDGE, MAX_FLOORS, RELAX_ITERATIONS, ROOF_RISE } from './config';

const grid = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const occ = new Occupancy(grid, MAX_FLOORS);
const view = createScene(document.body, grid);
const town = new Town(grid, occ, view.scene);
let hovered = -1;
const toolbar = createToolbar(document.body, () => refreshHover());

const ray = new Raycaster();
const ndc = new Vector2();
const nudge = new Vector3();

/** Vertex under a screen point: raycast the town and ground, step slightly into the surface, find the dual cell. */
function pick(clientX: number, clientY: number): number {
  const r = view.renderer.domElement.getBoundingClientRect();
  ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, view.camera);
  const hit = ray.intersectObjects([view.ground, town.group], true)[0];
  if (!hit) return -1;
  const p = hit.face ? nudge.copy(hit.face.normal).multiplyScalar(-0.05).add(hit.point) : hit.point;
  const v = locateVertex(grid, p.x, -p.z);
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
    town.edit(v, 'add', () => (toolbar.tool === 'house' ? occ.addHouse(v) : occ.addRoad(v)), performance.now());
    refreshHover();
  },
  onRemove(v) {
    town.edit(v, 'remove', () => occ.removeTop(v), performance.now());
    refreshHover();
  },
});

view.renderer.setAnimationLoop((now) => {
  view.controls.update();
  view.followCamera();
  town.update(now);
  view.renderer.render(view.scene, view.camera);
});

/** Screen position (CSS px) of a vertex at height y; used by the browser verification script. */
const project = (v: number, y = 0): [number, number] => {
  const p = new Vector3(grid.positions[v * 2]!, y, -grid.positions[v * 2 + 1]!).project(view.camera);
  const r = view.renderer.domElement.getBoundingClientRect();
  return [((p.x + 1) / 2) * r.width + r.left, ((1 - p.y) / 2) * r.height + r.top];
};

if (import.meta.env.DEV) Object.assign(window, { porchlight: { grid, occ, town, view, toolbar, renderer: view.renderer, project, pick, edit: (v: number, mode: 'add' | 'remove', fn: () => boolean) => town.edit(v, mode, fn, performance.now()) } });
