import {
  AlwaysStencilFunc, AmbientLight, BackSide, BufferGeometry, Color, DirectionalLight, DoubleSide, Fog, Float32BufferAttribute, FrontSide, Group, HemisphereLight, DecrementWrapStencilOp, IncrementWrapStencilOp, NotEqualStencilFunc, ZeroStencilOp,
  LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, MeshLambertMaterial, NeutralToneMapping, PCFShadowMap,
  PerspectiveCamera, RingGeometry, Scene, SphereGeometry, Spherical, Vector3, WebGLRenderer, MOUSE, TOUCH, type Side, type StencilOp, SRGBColorSpace } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { LAND, type Grid } from '../grid/grid';
import { makeSampler } from '../grid/terrain';
import { theme } from '../theme';
import { Plinth } from './plinth';
import { lite } from './lite';
import { createAurora } from './aurora';
import { createMarsSky } from './marssky';
import { createWaterSky, uw, withCaustics } from './underwater';
import { createSurround, patchGround } from './surround';
import type { Daylight } from './daylight';
import { daylight, newDaylight } from './daylight';
import { sstep } from '../util';

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const UP = new Vector3(0, 1, 0);

/** Grid space (x, y) maps to world (x, height, -y), so ccw quads stay ccw seen from above. */
export function createScene(canvasParent: HTMLElement, initial: Grid) {
  let grid = initial;
  /** Island extent: a little beyond the farthest land vertex (it sizes the fog, the dome, the shadow window and the camera limits). Follows the coastline of each grid. */
  const extentOf = (g: Grid) => { let r = 0; for (let v = 0; v < g.vertexCount; v++) if (g.terrain[v] === LAND) r = Math.max(r, Math.hypot(g.positions[v * 2]!, g.positions[v * 2 + 1]!)); return r * 1.14; };
  let extent = extentOf(grid);
  const renderer = new WebGLRenderer({ antialias: true, stencil: true }); // (stencil: the hover tint)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = NeutralToneMapping;
  canvasParent.appendChild(renderer.domElement);

  const sky = theme().sky.kind;
  if (sky !== 'dome' && sky !== 'space' && sky !== 'waterSurface') throw new Error(`sky kind '${sky}' is not built yet (R9-TS-05: stubs)`);
  const scene = new Scene();
  scene.background = new Color(theme().palette.sky);
  const under = sky === 'waterSurface'; // (Kelp Hollow: the whole world is under water: strong blue-green distance fog)
  const fogK = under ? [0.4, 2.3] as const : [2.2, 5.5] as const;
  scene.fog = new Fog(theme().palette.sky, extent * fogK[0], extent * fogK[1]);

  const hemi = new HemisphereLight(theme().palette.skyLight, theme().palette.groundLight, 1.3);
  scene.add(hemi);
  scene.add(new AmbientLight(0xffffff, 0.15));
  const sun = new DirectionalLight(theme().palette.sun, 1.9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.intensity = 0.78; // (soft blue-grey shade, never navy)
  sun.shadow.radius = 5; // PCFShadowMap blurs by radius: hides the texel stair-steps of grazing golden-hour shadows
  const s = sun.shadow.camera;
  s.left = s.bottom = -extent * 1.2;
  s.right = s.top = extent * 1.2;
  s.near = 1;
  s.far = extent * 4;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  const sunDir = new Vector3(0, 1, 0), snapC = new Vector3(), right = new Vector3(), up2 = new Vector3();
  /** Runtime tuning for measurement (scripts): `half` overrides the shadow window half size, 0 = whole island (the old fixed frustum). */
  const shadow = { half: -1, last: 0 };
  /** Quality (render/quality.ts): pixel ratio, shadow map size, and frames per shadow update. */
  let shadowEvery = 1, frameNo = 0;
  function setQuality(ratio: number, size: number, every: number, liteOn = false) {
    lite.value = liteOn ? 1 : 0; // (cheaper shading, render/lite.ts: a uniform, nothing recompiles)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, ratio)); // (also redraws at the new size)
    if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); sun.shadow.map?.dispose(); sun.shadow.map = null; shadow.last = 0; }
    shadowEvery = every;
    renderer.shadowMap.autoUpdate = every === 1;
    renderer.shadowMap.needsUpdate = true;
  }

  /**
   * With `shadowEvery` > 1 the map and its matrix are redrawn together (three updates neither in between), so shadows never swim; only movers lag a
   * frame or two. `resting` (paused and untouched, main.ts): nothing moves and the camera is still, so it is left alone, but for one redraw in 30 frames for anything late.
   */
  function redrawShadow(resting: boolean) {
    const every = resting ? 30 : shadowEvery;
    renderer.shadowMap.autoUpdate = every === 1;
    if (every > 1 && frameNo++ % every === 0) renderer.shadowMap.needsUpdate = true;
  }

  // Sky dome: Dawn Sky at the horizon fading to a clearer blue overhead. It follows the camera.
  const R = extent * 9;
  const domeGeo = new SphereGeometry(R, 48, 32);
  const dp = domeGeo.getAttribute('position')!;
  const c = new Color();
  const domeCol = new Float32BufferAttribute(new Float32Array(dp.count * 3), 3);
  domeGeo.setAttribute('color', domeCol);
  const dome = new Mesh(domeGeo, new MeshBasicMaterial({ vertexColors: true, side: BackSide, fog: false, depthWrite: false, toneMapped: false }));
  // (fog colour is applied after tone mapping, so the dome must skip it to meet the fogged sea at the horizon exactly)
  dome.renderOrder = -1;
  dome.frustumCulled = false;
  scene.add(dome);
  const aurora = theme().sky.aurora ? createAurora(R) : null;
  if (aurora) scene.add(aurora.object);
  const mars = sky === 'space' ? createMarsSky(R) : null; // (Red Dust: sun disc with its blue sunset glow, stars and the two moons)
  if (mars) scene.add(mars.object);
  const wsky = under ? createWaterSky(R, extent * 1.3) : null; // (the rippling surface overhead and the sun as a bright patch)
  if (wsky) scene.add(wsky.object);

  // The surround: the endless sea, the beach and the seabed (render/sea.ts), or a plain (render/surround.ts); the disc is far wider than the fog so its rim is never seen.
  const groundMat = new MeshLambertMaterial({ vertexColors: true }); if (under) withCaustics(groundMat); // shared by the plinth and the terrain (which is the meadow near the shore): one material, so they can never differ
  scene.userData.groundColor = groundMat.color; // (the Town's meadow tops share it, so their night tint cannot differ from the plinth's and the shore plane's)
  const sea = createSurround(scene, grid, extent * 40, groundMat);
  patchGround(groundMat); // (after createSea, which clones it for the shore plane and patches the clone itself)
  scene.userData.sea = sea; // (the world wires river mouths into it, world.ts)

  // Plinth and grid lines depend on the grid: built by Plinth (render/plinth.ts), replaced (and disposed) on reset.
  const P = (v: number) => [grid.positions[v * 2]!, -grid.positions[v * 2 + 1]!] as const;
  let plinth!: Plinth, ground!: Mesh, gridLines!: LineSegments;
  /** Height of the ground at a vertex (occupancy's level), bound by `setTerrain`; flat (0) until then. */
  let groundY: (v: number) => number = () => 0;
  const gridBase = new Color(theme().palette.ground.gridLine);
  const gridMat = new LineBasicMaterial({ color: theme().palette.ground.gridLine, transparent: true, opacity: 0.4 });
  const nightTint = new Color(0.88, 0.95, 1.15);
  function buildGround() {
    for (const o of [ground, gridLines]) if (o) { scene.remove(o); o.geometry.dispose(); }
    plinth = new Plinth(grid, groundY);
    ground = new Mesh(plinth.plinth, groundMat);
    ground.receiveShadow = true;
    gridLines = new LineSegments(plinth.lines, gridMat);
    scene.add(ground); // (the grid lines are built but not drawn: R5 #90, on open meadow they read as hairline seams; add `gridLines` here to bring the lattice back)
  }
  buildGround();
  /** Rewrite the plinth and grid lines of `quads` (default: all) after terrain levels changed; `groundOf` (first call, or to rebind) gives the ground height of a vertex. Cut-outs stay as they are. */
  function setTerrain(quads?: Iterable<number>, groundOf?: (v: number) => number) {
    if (groundOf) { groundY = groundOf; plinth.groundY = groundOf; }
    plinth.setTerrain(quads);
  }

  // Hover: a gentle warm tint on whatever lies inside the dual cell of a vertex (its share of each quad around it, up to 8 quads) between two heights, that is
  // the building, roof or ground an edit changes, plus a soft line round the cell on the ground (which also marks empty spots). The volume itself is never
  // drawn: it only marks pixels in the stencil (depth-fail, so it works with the camera inside), so no face shows in the air. Blended, not additive: never white.
  const HOVER_GROW = 1.1;
  const HOVER_LIFT = 0.02; // the volume's top sits clear of what it covers: a terrace deck or flat roof lies exactly at y1 (flags pillow up to 0.006)
  const HOVER_DROP = 0.12; // and its bottom below it, so the surface under it is inside (deeper for flat tiles: river water and roads lie under the ground field)
  const CREAM = new Color(0xfff4d8);
  const hsl = { h: 0, s: 0, l: 0 };
  const hoverGeo = new BufferGeometry();
  const hoverPos = new Float32BufferAttribute(new Float32Array(8 * 36 * 3), 3);
  hoverGeo.setAttribute('position', hoverPos);
  hoverGeo.setDrawRange(0, 0);
  const mark = (side: Side, zFail: StencilOp) => new MeshBasicMaterial({ side, transparent: true, colorWrite: false, depthWrite: false, stencilWrite: true, stencilFunc: AlwaysStencilFunc, stencilZFail: zFail });
  const hoverMat = new MeshBasicMaterial({ side: BackSide, transparent: true, opacity: 0.45, depthTest: false, depthWrite: false, fog: false, toneMapped: false, stencilWrite: true, stencilFunc: NotEqualStencilFunc, stencilZPass: ZeroStencilOp });
  const rimGeo = new BufferGeometry();
  const rimPos = new Float32BufferAttribute(new Float32Array(8 * 36 * 3), 3);
  const rimCol = new Float32BufferAttribute(new Float32Array(8 * 36 * 4), 4);
  rimGeo.setAttribute('position', rimPos);
  rimGeo.setAttribute('color', rimCol);
  const rimMat = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, forceSinglePass: true, transparent: true, depthWrite: false, fog: false, toneMapped: false });
  
  const hover = new Group();
  [mark(BackSide, IncrementWrapStencilOp), mark(FrontSide, DecrementWrapStencilOp), hoverMat].forEach((m, i) => { const mesh = new Mesh(hoverGeo, m); mesh.frustumCulled = false; mesh.renderOrder = 10 + i * 0.1; hover.add(mesh); });
  const rim = new Mesh(rimGeo, rimMat);
  rim.frustumCulled = false;
  rim.renderOrder = 10.4;
  hover.add(rim);
  hover.visible = false; // (hidden, it costs no draw calls)
  scene.add(hover);

  // A fingertip covers a whole cell at the phone's zoom: under a finger a thin halo of fixed screen size rings the glowing cell (drawn over everything).
  const haloMat = new MeshBasicMaterial({ transparent: true, opacity: 0.85, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
  const halo = new Mesh(new RingGeometry(0.84, 1, 48).rotateX(-Math.PI / 2), haloMat);
  halo.visible = false;
  halo.renderOrder = 11;
  scene.add(halo);
  const HALO_PX = 38;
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
  // Fingers zoom towards where they are; the mouse wheel zooms as before. (Captured, so it is set before the controls read it.)
  for (const type of ['pointerdown', 'pointermove', 'wheel'] as const) renderer.domElement.addEventListener(type, (e) => { controls.zoomToCursor = 'pointerType' in e && e.pointerType === 'touch'; }, { capture: true, passive: true });
  /** What OrbitControls lacks for touch (input/pointer.ts): holding still under a tap, and the two-finger twist. */
  const gestures = {
    orbit: (on: boolean) => { controls.enableRotate = on; },
    twist: (radians: number) => { camera.position.sub(controls.target).applyAxisAngle(UP, radians).add(controls.target); controls.update(); },
  };
  // Pan limit follows the shore: the target stays within the farthest buildable vertex (land or shallows) at its bearing, smoothed, never the old round hex.
  const BINS = 72;
  let reachBins = new Float32Array(BINS);
  const measureReach = () => {
    const raw = new Float32Array(BINS);
    for (let v = 0; v < grid.vertexCount; v++) if (grid.terrain[v] !== 2) {
      const x = grid.positions[v * 2]!, y = grid.positions[v * 2 + 1]!, b = Math.floor((((Math.atan2(y, x) / (Math.PI * 2)) % 1) + 1) % 1 * BINS);
      raw[b] = Math.max(raw[b]!, Math.hypot(x, y));
    }
    reachBins = raw;
    for (let pass = 0; pass < 3; pass++) { const nx = new Float32Array(BINS); for (let i = 0; i < BINS; i++) nx[i] = Math.max(raw[i]! * 0.97, (reachBins[(i + BINS - 1) % BINS]! + reachBins[i]! * 2 + reachBins[(i + 1) % BINS]!) / 4); reachBins = nx; }
  };
  const reachAt = (angle: number) => reachBins[Math.floor((((angle / (Math.PI * 2)) % 1) + 1) % 1 * BINS)]!;
  measureReach();
  controls.addEventListener('change', () => {
    const t = controls.target, r = Math.hypot(t.x, t.z), lim = reachAt(Math.atan2(-t.z, t.x));
    if (r > lim) t.multiplyScalar(lim / r);
  });

  // Island radius, for framing.
  let islandR = 0;
  const measure = () => { islandR = 0; for (let v = 0; v < grid.vertexCount; v++) if (grid.terrain[v] === LAND) islandR = Math.max(islandR, Math.hypot(grid.positions[v * 2]!, grid.positions[v * 2 + 1]!)); };
  measure();

  /**
   * Portrait screens: look down more steeply (the default grazing view wastes the screen on sky) and dolly so the
   * island's central half spans the width. Runs on load and when the orientation flips, so it never fights the user's own orbit.
   */
  let portrait: boolean | null = null;
  const touchDevice = window.matchMedia('(pointer: coarse)');
  /** A phone starts close enough that a cell is this many px wide (and, looking down this steeply, over 32 px deep). */
  const PHONE_CELL_PX = 42, PHONE_PITCH = 0.95;
  function framePhone(h: number) {
    let sum = 0, n = 0; // (mean distance between neighbouring vertices: one cell)
    for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++, n++) {
      const a = grid.quads[q * 4 + k]!, b = grid.quads[q * 4 + ((k + 1) % 4)]!;
      sum += Math.hypot(grid.positions[a * 2]! - grid.positions[b * 2]!, grid.positions[a * 2 + 1]! - grid.positions[b * 2 + 1]!);
    }
    place(((sum / n) * h) / (2 * Math.tan((camera.fov * Math.PI) / 360) * PHONE_CELL_PX), PHONE_PITCH);
  }
  /** Put the camera `dist` from its target, keeping the bearing; `pitch` is the angle below level (default: keep it). */
  function place(dist: number, pitch?: number) {
    const s = new Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    camera.position.copy(controls.target).add(new Vector3().setFromSphericalCoords(dist, pitch === undefined ? s.phi : Math.PI / 2 - pitch, s.theta));
    controls.update();
  }
  // Turning a touch device scales the distance with the screen height, so things keep their size in px. `turned` remembers where it started, so turning back and forth never drifts.
  let height = 0, turned: { d: number; h: number; set: number } | null = null;
  function turn(h: number) {
    const d = camera.position.distanceTo(controls.target);
    if (!turned || Math.abs(d - turned.set) > 1e-3) turned = { d, h: height, set: 0 }; // (the player zoomed since the last turn)
    place((turned.d * h) / turned.h);
    turned.set = camera.position.distanceTo(controls.target);
  }
  function frame() {
    const halfW = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect);
    // (under water the fog ends at fogK[1] extents: so stay where the town is only half into it)
    place(Math.min((islandR * 0.5) / Math.sin(halfW), under ? extent * 1.3 : controls.maxDistance), 0.85);
  }

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const narrow = camera.aspect < 1;
    if (!touchDevice.matches) { if (narrow && portrait !== true) { if (Math.min(w, h) <= 500) framePhone(h); else frame(); } } // (a phone-sized window opens as a phone does, mouse or finger)
    else if (portrait === null) { if (Math.min(w, h) <= 500) framePhone(h); else if (narrow) frame(); }
    else if (narrow !== portrait) turn(h);
    portrait = narrow;
    height = h;
  }
  window.addEventListener('resize', resize);
  resize();

  /** Mark the dual cell of vertex v between heights y0 and top; v < 0 hides it. `follow`: heights are above the ground surface (a flat tile that follows the slope); otherwise absolute (a stack standing on its level). */
  function setHover(v: number, y0 = 0, top = 0, follow = false) {
    const y1 = top + HOVER_LIFT, low = y0 - (follow && y0 === 0 ? 0.45 : HOVER_DROP);
    halo.visible = v >= 0 && controls.zoomToCursor; // (set by a touch pointer, above)
    if (halo.visible) {
      halo.position.set(grid.positions[v * 2]!, y1 + (follow ? groundY(v) : 0), -grid.positions[v * 2 + 1]!);
      halo.scale.setScalar(camera.position.distanceTo(halo.position) * Math.tan((camera.fov * Math.PI) / 360) * 2 * HALO_PX / window.innerHeight);
      haloMat.color.copy(hoverMat.color);
    }
    hover.visible = v >= 0;
    if (v < 0) {
      hoverGeo.setDrawRange(0, 0);
      return;
    }
    let n = 0, r = 0;
    const ground = makeSampler(grid, (u) => groundY(u));
    const put = (p: readonly number[], y: number) => hoverPos.setXYZ(n++, p[0]!, y + (follow ? ground(p[0]!, -p[1]!) : 0), p[1]!);
    const line = (p: readonly number[], a: number) => { rimPos.setXYZ(r, p[0]!, ground(p[0]!, -p[1]!) + 0.07, p[1]!); rimCol.setXYZW(r++, 1, 1, 1, a); };
    for (const q of grid.vertexQuads[v]!) {
      const k = [0, 1, 2, 3].find((i) => grid.quads[q * 4 + i] === v)!;
      const at = (i: number) => P(grid.quads[q * 4 + (i + 4) % 4]!);
      const A = at(k), B = at(k + 1), D = at(k - 1), C = at(k + 2);
      const toward = (p: readonly number[], s: number) => [A[0] + (p[0]! - A[0]) * s, A[1] + (p[1]! - A[1]) * s];
      const out = (x: number, z: number) => toward([x, z], HOVER_GROW); // a little wider than the cell, so the swollen walls are inside
      const mx = out((A[0] + B[0]) / 2, (A[1] + B[1]) / 2), mz = out((A[0] + D[0]) / 2, (A[1] + D[1]) / 2), c = out((A[0] + B[0] + C[0] + D[0]) / 4, (A[1] + B[1] + C[1] + D[1]) / 4);
      // A closed prism over this share, every face wound the same way round (whichever way the quad itself runs).
      const flip = (mx[0]! - A[0]) * (c[1]! - A[1]) - (mx[1]! - A[1]) * (c[0]! - A[0]) < 0;
      const ring = flip ? [A, mz, c, mx] : [A, mx, c, mz];
      for (const i of [0, 1, 2, 0, 2, 3]) put(ring[i]!, y1);
      for (const i of [0, 2, 1, 0, 3, 2]) put(ring[i]!, low);
      for (let i = 0; i < 4; i++) { const a = ring[i]!, b = ring[(i + 1) % 4]!; put(b, y1); put(a, y1); put(a, low); put(b, y1); put(a, low); put(b, low); }
      // The line: along the two outer edges, a solid core with a short fade outside and a longer glow inside.
      for (const [e0, e1] of [[mx, c], [c, mz]] as const) {
        for (const [s0, a0, s1, a1] of [[1.01, 0, 0.97, 1], [0.97, 1, 0.89, 1], [0.89, 0.55, 0.7, 0]] as const) {
          line(toward(e0, s0), a0); line(toward(e1, s0), a0); line(toward(e1, s1), a1);
          line(toward(e0, s0), a0); line(toward(e1, s1), a1); line(toward(e0, s1), a1);
        }
      }
    }
    for (const [geo, count, attrs] of [[hoverGeo, n, [hoverPos]], [rimGeo, r, [rimPos, rimCol]]] as const) { for (const a of attrs) a.needsUpdate = true; geo.setDrawRange(0, count); }
  }

  /**
   * The sun's shadow window follows the camera target (half size from the camera distance, island-sized when zoomed out), snapped to
   * whole shadow texels in light space so shadows do not shimmer while orbiting. Street level gets about 1 cm texels, the overview about 3 cm.
   */
  function fitShadow() {
    const sh = sun.shadow, cam = sh.camera;
    const half = shadow.half > 0 ? shadow.half : shadow.half === 0 ? extent * 1.25 : clamp(camera.position.distanceTo(controls.target) * 0.9, 9, (islandR || extent) * 1.15);
    if (half !== shadow.last) {
      shadow.last = half;
      cam.left = cam.bottom = -half; cam.right = cam.top = half; cam.near = 5; cam.far = 130;
      cam.updateProjectionMatrix();
      sh.normalBias = (2 * half) / sh.mapSize.x * (under ? 3.2 : 1.5); // (Kelp's flat steel decks show a faint star-shaped terminator under grazing sun: a wider normal offset clears it)
      sh.bias = under ? -0.0009 : -0.0004;
      // The PCF blur is a noisy (dithered) disc: keep it as small as the texel size allows. Street-level texels (about 4 mm) need none, the overview (3 cm) needs the full blur.
      sh.radius = clamp(((2 * half) / sh.mapSize.x) * 160, 1, 5);
    }
    const texel = (2 * half) / sh.mapSize.x;
    right.crossVectors(UP, sunDir).normalize();
    up2.crossVectors(sunDir, right);
    snapC.copy(controls.target);
    const x = Math.round(snapC.dot(right) / texel) * texel, y = Math.round(snapC.dot(up2) / texel) * texel, z = snapC.dot(sunDir);
    snapC.set(0, 0, 0).addScaledVector(right, x).addScaledVector(up2, y).addScaledVector(sunDir, z);
    sun.target.position.copy(snapC);
    sun.target.updateMatrixWorld();
    sun.position.copy(snapC).addScaledVector(sunDir, 60);
  }

  /** The weather's say on the light (R7 #85, render/weather.ts), and the fog range of a clear day. */
  const weather = { grade: null as ((l: Daylight) => void) | null, get fog() {
    // Air (docs/visual-guide.md 4): the fade starts at what the camera looks at, so the far side of the island is lighter and calmer at every zoom. Under water the thick fog stays as it is.
    const d = camera.position.distanceTo(controls.target);
    // Under water the thick fog stays up close; from further out it opens behind the town, so a wide window's opening view still shows it (#254).
    if (under) return { near: Math.max(extent * fogK[0], d - extent * 0.8), far: Math.max(extent * fogK[1], d + extent * 1.5) };
    return { near: d * 0.9, far: d + extent * 2.4 };
  } };
  const light = newDaylight(), skyMid = new Color();
  /** Set the time of day (hour 0..24): sun or moon, hemisphere, sky dome, fog and water. Returns the window light levels. */
  function setTime(hour: number) {
    daylight(hour, light);
    weather.grade?.(light);
    sunDir.set(light.dir[0], light.dir[1], light.dir[2]);
    fitShadow();
    renderer.toneMappingExposure = light.exposure;
    sun.color.copy(light.sun);
    sun.intensity = light.sunI;
    hemi.color.copy(light.hemiSky);
    hemi.groundColor.copy(light.hemiGround);
    hemi.intensity = light.hemiI;
    skyMid.copy(light.top).lerp(light.horizon, 0.3);
    for (let i = 0; i < dp.count; i++) {
      // By elevation angle (the camera never looks far above the horizon): warm horizon, light blue by about 8 degrees, zenith blue by about 28.
      const e = Math.asin(Math.min(1, Math.max(0, dp.getY(i) / R)));
      c.copy(light.horizon).lerp(skyMid, sstep(0, 0.12, e)).lerp(light.top, sstep(0.1, 0.5, e));
      domeCol.setXYZ(i, c.r, c.g, c.b);
    }
    domeCol.needsUpdate = true;
    aurora?.setNight(light.night);
    mars?.update(hour, light.night);
    if (wsky) { uw.uNight.value = light.night; uw.uCaK.value = 1.6 * (1 - uw.uNight.value) * (1 - 0.7 * uw.uStorm.value); wsky.update(hour, light.sunI, light.horizon, light.top, camera.position); }
    (scene.background as Color).copy(light.horizon);
    scene.fog!.color.copy(light.horizon);
    // Moonlit grass turns blue-grey instead of staying a saturated green.
    groundMat.color.setRGB(1, 1, 1).lerp(nightTint, light.night);
    sea.shoreMaterial.color.copy(groundMat.color); // the shore plane is meadow too: same night tint
    // Grid lines are unlit, so tint them like the lit meadow: the line-to-ground contrast stays constant (subtle) all day.
    const k = (a: number, b: number, i: 'r' | 'g' | 'b') => Math.min(1, a * 0.5 * light.hemiI * light.hemiSky[i] + b * 0.28 * light.sunI * light.sun[i]);
    gridMat.color.setRGB(k(1, 1, 'r'), k(1, 1, 'g'), k(1, 1, 'b')).multiply(gridBase);
    return light;
  }
  /**
   * From a high camera the horizon sits at the very top of the screen and the far sea is fogged out below it, so no sky shows. Then the fog (and the dome's
   * lower half, and the clear colour) turns from the warm horizon cream to a soft sky blue, so the screen top grades from teal sea into blue; at eye level it stays the warm horizon.
   */
  const hz = new Color(), ratio = new Color(), white = new Color(1, 1, 1);
  function skyHaze() {
    const u = sstep(3, 12, camera.position.y);
    hz.copy(light.horizon).lerp(skyMid, u * 0.9);
    scene.fog!.color.copy(hz);
    (scene.background as Color).copy(hz);
    ratio.setRGB(hz.r / (light.horizon.r || 1), hz.g / (light.horizon.g || 1), hz.b / (light.horizon.b || 1));
    (dome.material as MeshBasicMaterial).color.copy(white).lerp(ratio, 1);
  }
  setTime(0);

  /** Cut the plinth and grid lines out under quad q (a river cell draws its own ground), or put them back. */
  function setHole(q: number, on: boolean) {
    if (plinth.setHole(q, on) && [0, 1, 2, 3].every((k) => grid.terrain[grid.quads[q * 4 + k]!] === LAND)) sea.setRiverQuad(q, on); // a hole under all-land quad is a river cell: the shore plane must not cover its water
  }

  /** Swap in a new grid (reset): rebuild the plinth and grid lines, free the old ones. */
  function setGrid(g: Grid) {
    grid = g;
    extent = extentOf(g);
    const fog = scene.fog as Fog; fog.near = extent * fogK[0]; fog.far = extent * fogK[1];
    camera.far = extent * 12; camera.updateProjectionMatrix();
    controls.maxDistance = extent * 3;
    measure();
    measureReach();
    buildGround();
    sea.setGrid(g);
    hoverGeo.setDrawRange(0, 0);
    hover.visible = halo.visible = false;
  }

  /**
   * Terraces and courtyards sit well above the ground, so a target locked to it makes them hard to frame. When zoomed in (closer than SURFACE_NEAR to the target, fading out by SURFACE_FAR)
   * the orbit target eases to the height of the surface under it (`surface(x, z)`, set by the game), and the camera moves with it, so the view only slides up or down and never tilts.
   */
  const follow = { surface: null as ((x: number, z: number) => number) | null, on: true };
  const SURFACE_NEAR = 14, SURFACE_FAR = 34, SURFACE_EASE = 0.06;
  function followSurface(): void {
    const t = controls.target, d = camera.position.distanceTo(t);
    const k = follow.on && follow.surface ? clamp((SURFACE_FAR - d) / (SURFACE_FAR - SURFACE_NEAR), 0, 1) : 0;
    const want = k * (follow.surface?.(t.x, t.z) ?? 0), dy = (want - t.y) * SURFACE_EASE;
    if (Math.abs(dy) < 1e-4) return;
    t.y += dy; camera.position.y += dy;
  }

  /** Hover colour: lamplight amber leaning to the world's accent (red while demolishing), see-through so tiles and windows read under it. */
  const setHoverColor = (demolish: boolean) => {
    hoverMat.color.set(demolish ? theme().palette.dangerGlow : theme().palette.hover).getHSL(hsl, SRGBColorSpace);
    // Accents are held between honey and amber: yellow read as lemon paint, orange vanished on tiles.
    hoverMat.color.setHSL(demolish ? hsl.h : Math.min(0.105, Math.max(0.09, hsl.h)), 1, demolish ? 0.48 : 0.6, SRGBColorSpace);
    rimMat.color.copy(hoverMat.color).lerp(CREAM, demolish ? 0.25 : 0.55); // (the ground line, a shade lighter)
  };
  setHoverColor(false);

  return { setQuality, renderer, scene, camera, controls, gestures, sea, get ground() { return ground; }, setGrid, setHole, setTerrain, setHoverColor, setHover, setTime, weather, shadow, follow, followCamera: (resting = false) => { redrawShadow(resting); followSurface(); dome.position.copy(camera.position); aurora?.object.position.copy(camera.position); mars?.object.position.copy(camera.position); wsky?.object.position.set(camera.position.x, 0, camera.position.z); fitShadow(); skyHaze(); } };
}
