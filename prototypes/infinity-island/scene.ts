import {
  AmbientLight, BackSide, BufferGeometry, Color, DirectionalLight, Fog, Float32BufferAttribute, HemisphereLight, LineBasicMaterial, LineSegments, Mesh,
  MeshBasicMaterial, MeshLambertMaterial, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, Scene, SphereGeometry, Vector3, WebGLRenderer, MOUSE, TOUCH,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { Grid } from '../../src/grid/grid';
import { GROUND, PALETTE } from '../../src/config';
import { meadowColor } from '../../src/render/meadow';
import { daylight, newDaylight } from '../../src/render/daylight';
import { sstep } from './shape';

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const UP = new Vector3(0, 1, 0);
export const FOG = { near: 90, far: 640 };

/** Prototype scene: the game's lighting, tone mapping, sky dome and shadow window, with a lawn plinth only (the sea, beach and islands are added by the caller). Grid (x, y) maps to world (x, h, -y). */
export function createScene(parent: HTMLElement, grid: Grid, islandR: number) {
  const renderer = new WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = NeutralToneMapping;
  parent.appendChild(renderer.domElement);

  const scene = new Scene();
  scene.background = new Color(PALETTE.sky);
  scene.fog = new Fog(PALETTE.sky, FOG.near, FOG.far);

  const hemi = new HemisphereLight(PALETTE.skyLight, PALETTE.groundLight, 1.3);
  scene.add(hemi, new AmbientLight(0xffffff, 0.15));
  const sun = new DirectionalLight(PALETTE.sun, 1.9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.bias = -0.0004;
  scene.add(sun, sun.target);
  const sunDir = new Vector3(0, 1, 0), snapC = new Vector3(), right = new Vector3(), up2 = new Vector3();
  let lastHalf = 0;

  // Sky dome (follows the camera), same grading as the game.
  const R = 1200;
  const domeGeo = new SphereGeometry(R, 48, 32);
  const dp = domeGeo.getAttribute('position')!;
  const c = new Color();
  const domeCol = new Float32BufferAttribute(new Float32Array(dp.count * 3), 3);
  domeGeo.setAttribute('color', domeCol);
  const dome = new Mesh(domeGeo, new MeshBasicMaterial({ vertexColors: true, side: BackSide, fog: false, depthWrite: false, toneMapped: false }));
  dome.renderOrder = -1;
  dome.frustumCulled = false;
  scene.add(dome);

  // Lawn (grid quads at y = 0) and faint grid lines, as in the game.
  const P = (v: number) => [grid.positions[v * 2]!, -grid.positions[v * 2 + 1]!] as const;
  const pos: number[] = [], col: number[] = [], lines: number[] = [];
  for (let q = 0; q < grid.quadCount; q++) {
    const v = [0, 1, 2, 3].map((k) => grid.quads[q * 4 + k]!);
    const cc = v.map((i) => meadowColor(P(i)[0], P(i)[1]));
    for (const [a, b, d] of [[0, 1, 2], [0, 2, 3]] as const) for (const k of [a, b, d]) { pos.push(P(v[k]!)[0], 0, P(v[k]!)[1]); col.push(cc[k]!.r, cc[k]!.g, cc[k]!.b); }
    for (let e = 0; e < 4; e++) {
      const n = grid.neighbors[q * 4 + e]!;
      if (n !== -1 && n < q) continue;
      const a = v[e]!, b = v[(e + 1) % 4]!;
      lines.push(P(a)[0], 0.01, P(a)[1], P(b)[0], 0.01, P(b)[1]);
    }
  }
  const lawnGeo = new BufferGeometry();
  lawnGeo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  lawnGeo.setAttribute('color', new Float32BufferAttribute(col, 3));
  lawnGeo.computeVertexNormals();
  const groundMat = new MeshLambertMaterial({ vertexColors: true });
  const lawn = new Mesh(lawnGeo, groundMat);
  lawn.receiveShadow = true;
  scene.add(lawn);
  const lineGeo = new BufferGeometry();
  lineGeo.setAttribute('position', new Float32BufferAttribute(lines, 3));
  const gridMat = new LineBasicMaterial({ color: GROUND.gridLine, transparent: true, opacity: 0.4 });
  const gridBase = new Color(GROUND.gridLine);
  scene.add(new LineSegments(lineGeo, gridMat));

  const camera = new PerspectiveCamera(46, 1, 0.2, 1600);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.mouseButtons = { LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.PAN };
  controls.touches = { ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN };
  controls.minPolarAngle = 0.3;
  controls.maxPolarAngle = Math.PI / 2 - 0.02;
  controls.minDistance = 3;
  controls.maxDistance = 150;
  controls.screenSpacePanning = false;
  controls.addEventListener('change', () => { const t = controls.target; t.y = Math.max(0, t.y); const r = Math.hypot(t.x, t.z); if (r > islandR) t.multiplyScalar(islandR / r); });
  // The game's default three-quarter view: distance 1.9 x extent (29.4 units), 0.4 rad above the horizon.
  camera.position.copy(new Vector3().setFromSphericalCoords(55, Math.PI / 2 - 0.4, 0.62));
  controls.update();

  function resize() {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  function fitShadow() {
    const sh = sun.shadow, cam = sh.camera;
    const half = clamp(camera.position.distanceTo(controls.target) * 0.9, 9, islandR * 1.2);
    if (half !== lastHalf) {
      lastHalf = half;
      cam.left = cam.bottom = -half; cam.right = cam.top = half; cam.near = 5; cam.far = 130;
      cam.updateProjectionMatrix();
      sh.normalBias = ((2 * half) / sh.mapSize.x) * 1.5;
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

  const light = newDaylight(), skyMid = new Color(), nightTint = new Color(0.78, 0.6, 1.2);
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
      const e = Math.asin(Math.min(1, Math.max(0, dp.getY(i) / R)));
      c.copy(light.horizon).lerp(skyMid, sstep(0, 0.12, e)).lerp(light.top, sstep(0.1, 0.5, e));
      domeCol.setXYZ(i, c.r, c.g, c.b);
    }
    domeCol.needsUpdate = true;
    groundMat.color.setRGB(1, 1, 1).lerp(nightTint, 1 - sstep(1.1, 2.2, light.sunI));
    const k = (a: number, b: number, i: 'r' | 'g' | 'b') => Math.min(1, a * 0.5 * light.hemiI * light.hemiSky[i] + b * 0.28 * light.sunI * light.sun[i]);
    gridMat.color.setRGB(k(1, 1, 'r'), k(1, 1, 'g'), k(1, 1, 'b')).multiply(gridBase);
    return light;
  }
  /** Fog and clear colour follow the horizon colour; seen from high up they turn towards sky blue (as in the game). */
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

  return { renderer, scene, camera, controls, lawn, setTime, followCamera() { dome.position.copy(camera.position); fitShadow(); skyHaze(); } };
}
