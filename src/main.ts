import { buildGrid } from './grid/grid';
import { Heights } from './grid/heights';
import { createScene } from './render/scene';
import { Blocks } from './render/blocks';
import { attachPointer } from './input/pointer';
import { GRID_RADIUS, GRID_SEED, LATTICE_EDGE, MAX_FLOORS, RELAX_ITERATIONS } from './config';

const grid = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const heights = new Heights(grid, MAX_FLOORS);
const view = createScene(document.body, grid);
const blocks = new Blocks(grid, view.scene);

let hovered = -1;
const refreshHover = () => view.setHover(hovered, hovered >= 0 ? heights.height(hovered) : 0);

attachPointer({
  dom: view.renderer.domElement,
  camera: view.camera,
  grid,
  ground: view.ground,
  blocks: blocks.group,
  onHover(q) {
    hovered = q;
    refreshHover();
  },
  onAdd(q) {
    const level = heights.add(q);
    if (level >= 0) blocks.add(q, level, performance.now());
    refreshHover();
  },
  onRemove(q) {
    const level = heights.removeTop(q);
    if (level >= 0) blocks.remove(q, level);
    refreshHover();
  },
});

view.renderer.setAnimationLoop((now) => {
  view.controls.update();
  blocks.update(now);
  view.renderer.render(view.scene, view.camera);
});
