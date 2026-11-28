import {
  AmbientLight, BufferGeometry, Color, DirectionalLight, DoubleSide, Fog, Float32BufferAttribute, HemisphereLight,
  LineBasicMaterial, LineSegments, Mesh, MeshLambertMaterial, MeshBasicMaterial, PCFShadowMap, PerspectiveCamera,
  PlaneGeometry, Scene, WebGLRenderer, MOUSE, TOUCH,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { Grid } from '../grid/grid';
import { FLOOR_HEIGHT, LATTICE_EDGE, GRID_RADIUS, PALETTE } from '../config';

/** Grid space (x, y) maps to world (x, height, -y), so ccw quads stay ccw seen from above. */
export function createScene(canvasParent: HTMLElement, grid: Grid) {
  const extent = GRID_RADIUS * LATTICE_EDGE;
  const renderer = new WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  canvasParent.appendChild(renderer.domElement);

  const scene = new Scene();
  scene.background = new Color(PALETTE.sky);
  scene.fog = new Fog(PALETTE.sky, extent * 2.6, extent * 6);

  scene.add(new HemisphereLight(PALETTE.skyLight, PALETTE.groundLight, 1.3));
  scene.add(new AmbientLight(0xffffff, 0.15));
  const sun = new DirectionalLight(PALETTE.sun, 1.9);
  sun.position.set(extent * 0.8, extent * 1.4, extent * 0.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const s = sun.shadow.camera;
  s.left = s.bottom = -extent * 1.2;
  s.right = s.top = extent * 1.2;
  s.near = 1;
  s.far = extent * 4;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);

  // Ground plane + subtle grid lines.
  const ground = new Mesh(
    new PlaneGeometry(extent * 8, extent * 8).rotateX(-Math.PI / 2),
    new MeshLambertMaterial({ color: PALETTE.ground }),
  );
  ground.receiveShadow = true;
  scene.add(ground);

  const lines: number[] = [];
  for (let q = 0; q < grid.quadCount; q++) {
    for (let e = 0; e < 4; e++) {
      const n = grid.neighbors[q * 4 + e]!;
      if (n !== -1 && n < q) continue; // draw shared edges once
      const a = grid.quads[q * 4 + e]!, b = grid.quads[q * 4 + (e + 1) % 4]!;
      lines.push(grid.positions[a * 2]!, 0.01, -grid.positions[a * 2 + 1]!, grid.positions[b * 2]!, 0.01, -grid.positions[b * 2 + 1]!);
    }
  }
  const lineGeo = new BufferGeometry();
  lineGeo.setAttribute('position', new Float32BufferAttribute(lines, 3));
  scene.add(new LineSegments(lineGeo, new LineBasicMaterial({ color: PALETTE.gridLine })));

  // Hover highlight: one reusable quad.
  const hoverGeo = new BufferGeometry();
  hoverGeo.setAttribute('position', new Float32BufferAttribute(new Float32Array(12), 3));
  hoverGeo.setIndex([0, 1, 2, 0, 2, 3]);
  const hover = new Mesh(
    hoverGeo,
    new MeshBasicMaterial({ color: PALETTE.hover, transparent: true, opacity: 0.55, side: DoubleSide, depthWrite: false }),
  );
  hover.visible = false;
  hover.renderOrder = 1;
  scene.add(hover);

  const camera = new PerspectiveCamera(35, 1, 0.5, extent * 10);
  camera.position.set(extent * 0.9, extent * 0.9, extent * 1.1);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.mouseButtons = { LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.PAN };
  controls.touches = { ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN };
  controls.minPolarAngle = 0.25;
  controls.maxPolarAngle = Math.PI / 2 - 0.12;
  controls.minDistance = 6;
  controls.maxDistance = extent * 3.2;
  controls.screenSpacePanning = false;
  controls.addEventListener('change', () => {
    const t = controls.target;
    t.y = 0;
    const r = Math.hypot(t.x, t.z);
    if (r > extent) t.multiplyScalar(extent / r);
  });

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  function setHover(quad: number, height: number) {
    if (quad < 0) {
      hover.visible = false;
      return;
    }
    const attr = hoverGeo.getAttribute('position')!;
    const y = height * FLOOR_HEIGHT + 0.03;
    for (let i = 0; i < 4; i++) {
      const v = grid.quads[quad * 4 + i]!;
      attr.setXYZ(i, grid.positions[v * 2]!, y, -grid.positions[v * 2 + 1]!);
    }
    attr.needsUpdate = true;
    hoverGeo.computeBoundingSphere();
    hover.visible = true;
  }

  return { renderer, scene, camera, controls, ground, setHover };
}
