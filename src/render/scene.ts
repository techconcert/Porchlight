import {
  AdditiveBlending, AmbientLight, BackSide, BufferGeometry, Color, DirectionalLight, DoubleSide, Fog, Float32BufferAttribute, HemisphereLight,
  LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, MeshLambertMaterial, NeutralToneMapping, PCFShadowMap,
  PerspectiveCamera, Scene, SphereGeometry, Vector3, WebGLRenderer, MOUSE, TOUCH,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { Grid } from '../grid/grid';
import { GRID_RADIUS, GROUND, LATTICE_EDGE, PALETTE } from '../config';
import { meadowColor, rimTone } from './meadow';
import { daylight, newDaylight } from './daylight';
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const WATER_Y = GROUND.oceanY;
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const UP = new Vector3(0, 1, 0);

/** Grid space (x, y) maps to world (x, height, -y), so ccw quads stay ccw seen from above. */
export function createScene(canvasParent: HTMLElement, initial: Grid) {
  let grid = initial;
  const extent = GRID_RADIUS * LATTICE_EDGE;
  const renderer = new WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = NeutralToneMapping;
  canvasParent.appendChild(renderer.domElement);

  const scene = new Scene();
  scene.background = new Color(PALETTE.sky);
  scene.fog = new Fog(PALETTE.sky, extent * 2.2, extent * 5.5);

  const hemi = new HemisphereLight(PALETTE.skyLight, PALETTE.groundLight, 1.3);
  scene.add(hemi);
  scene.add(new AmbientLight(0xffffff, 0.15));
  const sun = new DirectionalLight(PALETTE.sun, 1.9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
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

  // Calm water, fogged out to the horizon colour.
  const waterMat = new MeshBasicMaterial({ color: PALETTE.water, vertexColors: true, side: DoubleSide });
  let water!: Mesh;
  /** Sea: shaped rings around the island, light shallows with a foam line at the rim fading to deep blue offshore (vertex colours tint the daylight water colour). */
  function buildWater(next: Map<number, number>) {
    if (water) { scene.remove(water); water.geometry.dispose(); }
    const loop: number[] = [];
    for (let v = next.keys().next().value as number, n = 0; n < next.size; n++, v = next.get(v)!) loop.push(v);
    const offs = [0.35, 0.7, 1.4, 2.4, 4.5, 8, 14, 26, 50, 400, extent * 40];
    const tints: [number, number, number][] = [[1.22, 1.2, 1.08], [1.2, 1.18, 1.08], [1.14, 1.13, 1.06], [1.09, 1.08, 1.04], [1.04, 1.04, 1.02], [1, 1, 1], [0.92, 0.94, 0.98], [0.84, 0.88, 0.95], [0.78, 0.83, 0.92], [0.74, 0.8, 0.9], [0.74, 0.8, 0.9]];
    const pos: number[] = [], col: number[] = [];
    const rings = offs.map((o) => loop.map((v) => { const [x, z] = P(v), r = Math.hypot(x, z) || 1; return [x + (x / r) * o, z + (z / r) * o]; }));
    const put = (x: number, z: number, t: number[]) => { pos.push(x, 0, z); col.push(t[0]!, t[1]!, t[2]!); };
    const n = loop.length;
    for (let i = 0; i < n; i++) put(0, 0, tints[0]!), put(...(rings[0]![i + 1 === n ? 0 : i + 1] as [number, number]), tints[0]!), put(...(rings[0]![i] as [number, number]), tints[0]!);
    for (let k = 0; k + 1 < offs.length; k++) for (let i = 0; i < n; i++) {
      const j = i + 1 === n ? 0 : i + 1, a = rings[k]![i]!, b = rings[k]![j]!, c = rings[k + 1]![i]!, d = rings[k + 1]![j]!, ta = tints[k]!, tb = tints[k + 1]!;
      put(a[0]!, a[1]!, ta); put(b[0]!, b[1]!, ta); put(c[0]!, c[1]!, tb);
      put(b[0]!, b[1]!, ta); put(d[0]!, d[1]!, tb); put(c[0]!, c[1]!, tb);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new Float32BufferAttribute(col, 3));
    water = new Mesh(g, waterMat);
    water.position.y = WATER_Y;
    scene.add(water);
  }

  // Plinth and grid lines depend on the grid: built by buildGround, replaced (and disposed) on reset.
  let ground!: Mesh, gridLines!: LineSegments;
  // Cut-outs for water cells: the plinth triangles and grid line segments under a river cell collapse to a point.
  let plinthBase = new Float32Array(0), lineBase = new Float32Array(0), holes = new Uint8Array(0), segHoles = new Uint8Array(0);
  let segOf = new Map<number, number>();
  const P = (v: number) => [grid.positions[v * 2]!, -grid.positions[v * 2 + 1]!] as const;
  const gridBase = new Color(GROUND.gridLine);
  const gridMat = new LineBasicMaterial({ color: GROUND.gridLine, transparent: true, opacity: 0.4 });
  const groundMat = new MeshLambertMaterial({ vertexColors: true });
  const nightTint = new Color(0.78, 0.6, 1.2);
  function buildGround() {
    for (const o of [ground, gridLines]) if (o) { scene.remove(o); o.geometry.dispose(); }
    const pos: number[] = [], col: number[] = [];
    const meadowAt = (v: number) => meadowColor(P(v)[0], P(v)[1]);
    const rim = new Map<number, Color>();
    const next = new Map<number, number>();
    for (let q = 0; q < grid.quadCount; q++) {
      for (let e = 0; e < 4; e++) {
        if (grid.neighbors[q * 4 + e] === -1) next.set(grid.quads[q * 4 + e]!, grid.quads[q * 4 + (e + 1) % 4]!);
      }
    }
    for (const v of next.keys()) rim.set(v, rimTone(meadowAt(v)));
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
    // Island edge: grass lip, then a soil face that tapers in toward the bottom (the icon's floating chunk), darker with depth and a little uneven.
    const edge = new Color(GROUND.edge), soil = GROUND.soil.map((h) => new Color(h));
    const prof: [number, number][] = [[0, 0], [0.1, -0.06], [0.22, -0.22], [0.3, -0.5], [0.22, -0.85], [0.05, -1.25]];
    const rings = prof.map(([o, y]) => ring(o, y));
    const tone = (k: number, v: number) => (k === 0 ? rim.get(v)! : k === 1 ? edge : soil[k - 2]!).clone().multiplyScalar(k > 1 ? 0.88 + 0.24 * ((Math.sin(P(v)[0] * 2.7) * Math.sin(P(v)[1] * 3.1) + 1) / 2) : 1);
    const flatNext: [number, number][] = [...next];
    for (let k = 0; k + 1 < prof.length; k++) for (const [a, b] of flatNext) {
      const q = [[rings[k]!.get(a)!, tone(k, a)], [rings[k]!.get(b)!, tone(k, b)], [rings[k + 1]!.get(b)!, tone(k + 1, b)], [rings[k + 1]!.get(a)!, tone(k + 1, a)]] as [number[], Color][];
      const mx = (q[0]![0]![0]! + q[1]![0]![0]!) / 2, mz = (q[0]![0]![2]! + q[1]![0]![2]!) / 2, rr = Math.hypot(mx, mz) || 1;
      const out = (t: [number[], Color][]) => { const u = [t[1]![0]![0]! - t[0]![0]![0]!, t[1]![0]![1]! - t[0]![0]![1]!, t[1]![0]![2]! - t[0]![0]![2]!], w = [t[2]![0]![0]! - t[0]![0]![0]!, t[2]![0]![1]! - t[0]![0]![1]!, t[2]![0]![2]! - t[0]![0]![2]!]; return (u[1]! * w[2]! - u[2]! * w[1]!) * (mx / rr) + (u[0]! * w[1]! - u[1]! * w[0]!) * (mz / rr); };
      for (const t of [[q[0]!, q[1]!, q[2]!], [q[0]!, q[2]!, q[3]!]] as [number[], Color][][]) {
        const o = out(t) >= 0 ? t : [t[0]!, t[2]!, t[1]!];
        for (const [p, c] of o as [number[], Color][]) { pos.push(...p); col.push(c.r, c.g, c.b); }
      }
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
    buildWater(next);
  }
  buildGround();

  // Hover glow: a soft volume over the dual cell of a vertex (its share of each quad around it, up to 8 quads) for the floor, road or tile an edit
  // changes: a bright rim on the outer edges fading towards the middle and the base, additive and depth tested (one extra draw, no extra pass).
  const HOVER_GROW = 1.1;
  const HOVER_LIFT = 0.02; // the glow's top sits clear of what it covers: a terrace deck or flat roof lies exactly at y1 (flags pillow up to 0.006), and a cap in the same plane z-fights with it
  const hoverGeo = new BufferGeometry();
  const hoverPos = new Float32BufferAttribute(new Float32Array(8 * 18 * 3), 3);
  const hoverCol = new Float32BufferAttribute(new Float32Array(8 * 18 * 4), 4);
  hoverGeo.setAttribute('position', hoverPos);
  hoverGeo.setAttribute('color', hoverCol);
  hoverGeo.setDrawRange(0, 0);
  const hoverMat = new MeshBasicMaterial({ color: PALETTE.hover, vertexColors: true, transparent: true, blending: AdditiveBlending, side: DoubleSide, depthWrite: false, fog: false });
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

  /** Glow over the dual cell of vertex v between heights y0 and y1; v < 0 hides it. */
  function setHover(v: number, y0 = 0, top = 0) {
    const y1 = top + HOVER_LIFT;
    if (v < 0) {
      hoverGeo.setDrawRange(0, 0);
      return;
    }
    let n = 0;
    const put = (x: number, y: number, z: number, a: number) => { hoverPos.setXYZ(n, x, y, z); hoverCol.setXYZW(n++, 1, 1, 1, a); };
    const tri = (p: readonly (readonly number[])[], ys: number[], as: number[]) => p.forEach((q, i) => put(q[0]!, ys[i]!, q[1]!, as[i]!));
    for (const q of grid.vertexQuads[v]!) {
      const k = [0, 1, 2, 3].find((i) => grid.quads[q * 4 + i] === v)!;
      const at = (i: number) => P(grid.quads[q * 4 + (i + 4) % 4]!);
      const A = at(k), B = at(k + 1), D = at(k - 1), C = at(k + 2);
      const out = (x: number, z: number) => [A[0] + (x - A[0]) * HOVER_GROW, A[1] + (z - A[1]) * HOVER_GROW]; // a little wider than the cell so the glow clears the swollen walls
      const mx = out((A[0] + B[0]) / 2, (A[1] + B[1]) / 2), mz = out((A[0] + D[0]) / 2, (A[1] + D[1]) / 2), c = out((A[0] + B[0] + C[0] + D[0]) / 4, (A[1] + B[1] + C[1] + D[1]) / 4);
      tri([A, mx, c, A, c, mz], Array(6).fill(y1), [0.15, 0.4, 0.4, 0.15, 0.4, 0.4]); // top: rim brighter than the middle
      for (const [e0, e1] of [[mx, c], [c, mz]] as const) tri([e0, e1, e1, e0, e1, e0], [y0, y0, y1, y0, y1, y1], [0.1, 0.1, 0.4, 0.1, 0.4, 0.4]); // sides: glow rises to the top edge
    }
    hoverPos.needsUpdate = true;
    hoverCol.needsUpdate = true;
    hoverGeo.setDrawRange(0, n);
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
      sh.normalBias = (2 * half) / sh.mapSize.x * 1.5;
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

  const light = newDaylight(), skyMid = new Color();
  /** Set the time of day (hour 0..24): sun or moon, hemisphere, sky dome, fog and water. Returns the window light levels. */
  function setTime(hour: number) {
    daylight(hour, light);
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
    (scene.background as Color).copy(light.horizon);
    scene.fog!.color.copy(light.horizon);
    waterMat.color.copy(light.water);
    // Moonlit grass turns blue-grey instead of staying a saturated green.
    groundMat.color.setRGB(1, 1, 1).lerp(nightTint, 1 - sstep(1.1, 2.2, light.sunI));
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

  /** Hover colour: warm while building, red while demolishing. */
  const setHoverColor = (demolish: boolean) => hoverMat.color.set(demolish ? PALETTE.dangerGlow : PALETTE.hover);

  return { renderer, scene, camera, controls, get ground() { return ground; }, setGrid, setHole, setHoverColor, setHover, setTime, shadow, follow, followCamera: () => { followSurface(); dome.position.copy(camera.position); fitShadow(); skyHaze(); } };
}
