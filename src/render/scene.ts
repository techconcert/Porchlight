import {
  AmbientLight, BackSide, BufferGeometry, Color, DirectionalLight, DoubleSide, Fog, Float32BufferAttribute, HemisphereLight,
  LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, MeshLambertMaterial, PCFShadowMap, PerspectiveCamera,
  PlaneGeometry, Scene, SphereGeometry, Vector3, WebGLRenderer, MOUSE, TOUCH,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { Grid } from '../grid/grid';
import { GRID_RADIUS, LATTICE_EDGE, PALETTE } from '../config';
import { meadowColor } from './meadow';
import { daylight, newDaylight } from './daylight';

const WATER_Y = -0.3;

/** Grid space (x, y) maps to world (x, height, -y), so ccw quads stay ccw seen from above. */
export function createScene(canvasParent: HTMLElement, initial: Grid) {
  let grid = initial;
  const extent = GRID_RADIUS * LATTICE_EDGE;
  const renderer = new WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  canvasParent.appendChild(renderer.domElement);

  const scene = new Scene();
  scene.background = new Color(PALETTE.sky);
  scene.fog = new Fog(PALETTE.sky, extent * 2.2, extent * 5.5);

  const hemi = new HemisphereLight(PALETTE.skyLight, PALETTE.groundLight, 1.3);
  scene.add(hemi);
  scene.add(new AmbientLight(0xffffff, 0.15));
  const sun = new DirectionalLight(PALETTE.sun, 1.9);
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

  // Sky dome: Dawn Sky at the horizon fading to a clearer blue overhead. It follows the camera.
  const R = extent * 9;
  const domeGeo = new SphereGeometry(R, 24, 16);
  const dp = domeGeo.getAttribute('position')!;
  const c = new Color();
  const domeCol = new Float32BufferAttribute(new Float32Array(dp.count * 3), 3);
  domeGeo.setAttribute('color', domeCol);
  const dome = new Mesh(domeGeo, new MeshBasicMaterial({ vertexColors: true, side: BackSide, fog: false, depthWrite: false }));
  dome.renderOrder = -1;
  dome.frustumCulled = false;
  scene.add(dome);

  // Calm water, fogged out to the horizon colour.
  const waterMat = new MeshBasicMaterial({ color: PALETTE.water });
  const water = new Mesh(new PlaneGeometry(extent * 40, extent * 40).rotateX(-Math.PI / 2), waterMat);
  water.position.y = WATER_Y;
  scene.add(water);

  // Plinth and grid lines depend on the grid: built by buildGround, replaced (and disposed) on reset.
  let ground!: Mesh, gridLines!: LineSegments;
  // Cut-outs for water cells: the plinth triangles and grid line segments under a river cell collapse to a point.
  let plinthBase = new Float32Array(0), lineBase = new Float32Array(0), holes = new Uint8Array(0), segHoles = new Uint8Array(0);
  let segOf = new Map<number, number>();
  const P = (v: number) => [grid.positions[v * 2]!, -grid.positions[v * 2 + 1]!] as const;
  const gridBase = new Color(PALETTE.gridLine);
  const gridMat = new LineBasicMaterial({ color: PALETTE.gridLine, transparent: true, opacity: 0.6 });
  const groundMat = new MeshLambertMaterial({ vertexColors: true });
  function buildGround() {
    for (const o of [ground, gridLines]) if (o) { scene.remove(o); o.geometry.dispose(); }
    const pos: number[] = [], col: number[] = [];
    const sand = new Color(PALETTE.sand), wet = new Color(PALETTE.sand).multiplyScalar(0.8);
    const meadowAt = (v: number) => meadowColor(P(v)[0], P(v)[1]);
    const rim = new Map<number, Color>();
    const next = new Map<number, number>();
    for (let q = 0; q < grid.quadCount; q++) {
      for (let e = 0; e < 4; e++) {
        if (grid.neighbors[q * 4 + e] === -1) next.set(grid.quads[q * 4 + e]!, grid.quads[q * 4 + (e + 1) % 4]!);
      }
    }
    for (const v of next.keys()) rim.set(v, meadowAt(v).lerp(sand, 0.6));
    const tri = (a: number[], ca: Color, b: number[], cb: Color, d: number[], cd: Color) => {
      // Wind every plinth triangle so it faces up.
      const order = (b[2]! - a[2]!) * (d[0]! - a[0]!) - (b[0]! - a[0]!) * (d[2]! - a[2]!) >= 0 ? [[a, ca], [b, cb], [d, cd]] : [[a, ca], [d, cd], [b, cb]];
      for (const [p, cc] of order as [number[], Color][]) { pos.push(...p); col.push(cc.r, cc.g, cc.b); }
    };
    for (let q = 0; q < grid.quadCount; q++) {
      const v = [0, 1, 2, 3].map((k) => grid.quads[q * 4 + k]!);
      const pt = v.map((i) => [P(i)[0], 0, P(i)[1]]);
      const cc = v.map((i) => rim.get(i) ?? meadowAt(i));
      tri(pt[0]!, cc[0]!, pt[1]!, cc[1]!, pt[2]!, cc[2]!);
      tri(pt[0]!, cc[0]!, pt[2]!, cc[2]!, pt[3]!, cc[3]!);
    }
    const ring = (offset: number, y: number) => {
      const m = new Map<number, number[]>();
      for (const v of next.keys()) {
        const [x, z] = P(v), r = Math.hypot(x, z) || 1;
        m.set(v, [x + (x / r) * offset, y, z + (z / r) * offset]);
      }
      return m;
    };
    const r1 = ring(0.5, -0.08), r2 = ring(1.7, -0.55);
    for (const [a, b] of next) {
      const A = [P(a)[0], 0, P(a)[1]], B = [P(b)[0], 0, P(b)[1]];
      const a1 = r1.get(a)!, b1 = r1.get(b)!, a2 = r2.get(a)!, b2 = r2.get(b)!;
      tri(A, rim.get(a)!, B, rim.get(b)!, a1, sand);
      tri(B, rim.get(b)!, b1, sand, a1, sand);
      tri(a1, sand, b1, sand, a2, wet);
      tri(b1, sand, b2, wet, a2, wet);
    }
    plinthBase = Float32Array.from(pos);
    holes = new Uint8Array(grid.quadCount);
    const plinthGeo = new BufferGeometry();
    plinthGeo.setAttribute('position', new Float32BufferAttribute(pos, 3));
    plinthGeo.setAttribute('color', new Float32BufferAttribute(col, 3));
    plinthGeo.computeVertexNormals();
    ground = new Mesh(plinthGeo, groundMat);
    ground.receiveShadow = true;
    scene.add(ground);

    const lines: number[] = [];
    segOf = new Map();
    const ekey = (a: number, b: number) => (a < b ? a * 0x100000 + b : b * 0x100000 + a);
    for (let q = 0; q < grid.quadCount; q++) {
      for (let e = 0; e < 4; e++) {
        const n = grid.neighbors[q * 4 + e]!;
        if (n !== -1 && n < q) continue; // draw shared edges once
        const a = grid.quads[q * 4 + e]!, b = grid.quads[q * 4 + (e + 1) % 4]!;
        segOf.set(ekey(a, b), lines.length / 6);
        lines.push(grid.positions[a * 2]!, 0.01, -grid.positions[a * 2 + 1]!, grid.positions[b * 2]!, 0.01, -grid.positions[b * 2 + 1]!);
      }
    }
    lineBase = Float32Array.from(lines);
    segHoles = new Uint8Array(lines.length / 6);
    const lineGeo = new BufferGeometry();
    lineGeo.setAttribute('position', new Float32BufferAttribute(lines, 3));
    gridLines = new LineSegments(lineGeo, gridMat);
    scene.add(gridLines);
  }
  buildGround();

  // Hover highlight: the dual cell of a vertex (its share of each quad around it), up to 8 quads.
  const hoverGeo = new BufferGeometry();
  const hoverPos = new Float32BufferAttribute(new Float32Array(8 * 6 * 3), 3);
  hoverGeo.setAttribute('position', hoverPos);
  hoverGeo.setDrawRange(0, 0);
  const hoverMat = new MeshBasicMaterial({ color: PALETTE.hover, transparent: true, opacity: 0.5, side: DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false });
  const hover = new Mesh(hoverGeo, hoverMat);
  hover.frustumCulled = false;
  hover.renderOrder = 10;
  scene.add(hover);

  const camera = new PerspectiveCamera(46, 1, 0.1, extent * 12);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.mouseButtons = { LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.PAN };
  controls.touches = { ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN };
  controls.minPolarAngle = 0.3;
  controls.maxPolarAngle = Math.PI / 2 - 0.14;
  controls.minDistance = 5;
  controls.maxDistance = extent * 3;
  controls.screenSpacePanning = false;
  camera.position.copy(new Vector3().setFromSphericalCoords(extent * 1.9, Math.PI / 2 - 0.4, 0.62));
  controls.update();
  controls.addEventListener('change', () => {
    const t = controls.target;
    t.y = 0;
    const r = Math.hypot(t.x, t.z);
    if (r > extent) t.multiplyScalar(extent / r);
  });

  // Island radius, for framing.
  let islandR = 0;
  const measure = () => { islandR = 0; for (let v = 0; v < grid.vertexCount; v++) islandR = Math.max(islandR, Math.hypot(grid.positions[v * 2]!, grid.positions[v * 2 + 1]!)); };
  measure();

  /**
   * Portrait screens: look down more steeply (the default grazing view wastes the screen on sky) and dolly so the
   * island's central half spans the width. Runs on load and when the orientation flips, so it never fights the user's own orbit.
   */
  let portrait: boolean | null = null;
  function frame() {
    const halfW = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect);
    const dist = Math.min((islandR * 0.5) / Math.sin(halfW), controls.maxDistance);
    const az = Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z);
    camera.position.copy(controls.target).add(new Vector3().setFromSphericalCoords(dist, Math.PI / 2 - 0.85, az));
    controls.update();
  }

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const narrow = camera.aspect < 1;
    if (narrow && portrait !== true) frame();
    portrait = narrow;
  }
  window.addEventListener('resize', resize);
  resize();

  /** Highlight the dual cell of vertex v at height y; v < 0 hides it. */
  function setHover(v: number, y: number) {
    if (v < 0) {
      hoverGeo.setDrawRange(0, 0);
      return;
    }
    let n = 0;
    const put = (x: number, z: number) => hoverPos.setXYZ(n++, x, y + 0.09, z);
    for (const q of grid.vertexQuads[v]!) {
      const k = [0, 1, 2, 3].find((i) => grid.quads[q * 4 + i] === v)!;
      const at = (i: number) => P(grid.quads[q * 4 + (i + 4) % 4]!);
      const A = at(k), B = at(k + 1), D = at(k - 1);
      const mx = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], mz = [(A[0] + D[0]) / 2, (A[1] + D[1]) / 2];
      const cx = (A[0] + B[0] + D[0] + at(k + 2)[0]) / 4, cz = (A[1] + B[1] + D[1] + at(k + 2)[1]) / 4;
      for (const [x, z] of [[A[0], A[1]], mx, [cx, cz], [A[0], A[1]], [cx, cz], mz] as [number, number][]) put(x, z);
    }
    hoverPos.needsUpdate = true;
    hoverGeo.setDrawRange(0, n);
  }

  const light = newDaylight();
  /** Set the time of day (hour 0..24): sun or moon, hemisphere, sky dome, fog and water. Returns the window light levels. */
  function setTime(hour: number) {
    daylight(hour, light);
    sun.position.set(light.dir[0] * extent * 1.6, light.dir[1] * extent * 1.6, light.dir[2] * extent * 1.6);
    sun.color.copy(light.sun);
    sun.intensity = light.sunI;
    hemi.color.copy(light.hemiSky);
    hemi.groundColor.copy(light.hemiGround);
    hemi.intensity = light.hemiI;
    for (let i = 0; i < dp.count; i++) {
      c.copy(light.horizon).lerp(light.top, Math.pow(Math.max(0, dp.getY(i) / R), 0.7));
      domeCol.setXYZ(i, c.r, c.g, c.b);
    }
    domeCol.needsUpdate = true;
    (scene.background as Color).copy(light.horizon);
    scene.fog!.color.copy(light.horizon);
    waterMat.color.copy(light.water);
    // Grid lines are unlit, so tint them like the lit meadow: the line-to-ground contrast stays constant (subtle) all day.
    const k = (a: number, b: number, i: 'r' | 'g' | 'b') => Math.min(1, a * 0.5 * light.hemiI * light.hemiSky[i] + b * 0.28 * light.sunI * light.sun[i]);
    gridMat.color.setRGB(k(1, 1, 'r'), k(1, 1, 'g'), k(1, 1, 'b')).multiply(gridBase);
    return light;
  }
  setTime(0);

  /** Cut the plinth and grid lines out under quad q (a river cell draws its own ground), or put them back. */
  function setHole(q: number, on: boolean) {
    if (holes[q] === +on) return;
    holes[q] = +on;
    const pa = ground.geometry.getAttribute('position')!, la = gridLines.geometry.getAttribute('position')!;
    const set = (attr: typeof pa, base: Float32Array, i: number, n: number, hide: boolean) => {
      for (let j = 0; j < n; j++) for (let c = 0; c < 3; c++) attr.array[(i + j) * 3 + c] = hide ? base[i * 3 + c]! : base[(i + j) * 3 + c]!;
      attr.needsUpdate = true;
    };
    set(pa, plinthBase, q * 6, 6, on);
    for (let e = 0; e < 4; e++) {
      const a = grid.quads[q * 4 + e]!, b = grid.quads[q * 4 + (e + 1) % 4]!;
      const seg = segOf.get(a < b ? a * 0x100000 + b : b * 0x100000 + a)!;
      segHoles[seg] = Math.max(0, segHoles[seg]! + (on ? 1 : -1));
      set(la, lineBase, seg * 2, 2, segHoles[seg]! > 0);
    }
  }

  /** Swap in a new grid (reset): rebuild the plinth and grid lines, free the old ones. */
  function setGrid(g: Grid) {
    grid = g;
    measure();
    buildGround();
    hoverGeo.setDrawRange(0, 0);
  }

  /** Hover colour: Ember normally, Terracotta while demolishing. */
  const setHoverColor = (demolish: boolean) => hoverMat.color.set(demolish ? PALETTE.danger : PALETTE.hover);

  return { renderer, scene, camera, controls, get ground() { return ground; }, setGrid, setHole, setHoverColor, setHover, setTime, followCamera: () => dome.position.copy(camera.position) };
}
