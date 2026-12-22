import { Box3, BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, CircleGeometry, Color, CylinderGeometry, DynamicDrawUsage, Float32BufferAttribute, Frustum, Int16BufferAttribute, Int8BufferAttribute, LatheGeometry, Uint16BufferAttribute, Uint32BufferAttribute, Uint8BufferAttribute, Vector2, type Camera, FrontSide, DoubleSide, Group, Matrix4, Mesh, MeshLambertMaterial, ShaderMaterial, SphereGeometry, UniformsLib, UniformsUtils, Vector3, type Scene } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { FLOOR_HEIGHT } from '../config';
import { theme } from '../theme';
import { uw } from './underwater';
import { solveVault, vaultHeight } from './vault';

/**
 * Glass vault habitats (R14; Kelp Hollow): every habitat is one smooth pressure hull capped by clear acrylic. Hulls of the same height that touch share ONE hull and ONE vault over the whole roof region. The vault's shape is
 * the solution of a membrane equation over the footprint (render/vault.ts): a circle gives a dome, a strip an elliptical barrel, any outline a smooth vault with no creases, with a vertical tangent at the rim. The same
 * outline, as smooth closed loops, carries the hull wall (skirt, plate courses, rim band, portholes; the kit only adds the hatches). Under the glass: rooms with their own floors and rugs, furniture, plants, lamps and residents,
 * some pacing about (animated in the vertex shader). Solid and glass are one mesh each, holding three levels of detail side by side; the index buffer is rewritten with the level each unit (a hull, or a square of one hull's interior) needs for its distance, and only the units in view.
 */
const GLASS_VERT = `attribute float aRib; varying float vRib; varying vec3 vW; varying vec3 vNW; varying vec3 vN; varying vec3 vV;
#include <fog_pars_vertex>
void main() { vRib = aRib; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vNW = normal; vW = position; vV = -mvPosition.xyz; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`;
/** Clear acrylic: almost invisible face on, a bright fresnel edge, a sharp and a broad glint, thin ribs on a world lattice (width kept constant on the curved skin), a warm glow from inside at night. */
const GLASS_FRAG = `uniform vec3 uColor; uniform vec3 uSteel; uniform float uLight; uniform float uNight; varying vec3 vW; varying vec3 vNW; varying vec3 vN; varying vec3 vV; varying float vRib;
#include <fog_pars_fragment>
void main() {
  vec3 v = normalize(vV), n = normalize(vN);
  float f = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 3.0);
  vec3 L = normalize(vec3(-0.35, 0.8, 0.5)); float rd = max(dot(reflect(-L, n), v), 0.0), spec = pow(rd, 70.0) * 0.8 + pow(rd, 12.0) * 0.1;
  vec3 c = mix(uColor, vec3(1.0), min(1.0, f * 1.2)) * (0.35 + 0.65 * uLight);
  c = mix(c, vec3(1.0, 0.74, 0.4), uNight * 0.35);
  float a = 0.08 + 0.5 * f + uNight * 0.03;
  c = mix(c, vec3(1.0), min(1.0, spec) * uLight); a = min(0.9, a + spec * uLight);
  vec3 nw = normalize(vNW); vec2 q = abs(fract(vW.xz / 0.72 + 0.5) - 0.5) * 0.72;
  vec2 fw = fwidth(vW.xz) + 1e-5; vec2 w = 0.0065 * max(vec2(0.25), sqrt(max(vec2(0.0), 1.0 - nw.xz * nw.xz)));
  vec2 r = 1.0 - smoothstep(w, w + fw, q); float rib = max(r.x, r.y) * vRib;
  c = mix(c, uSteel * (0.45 + 0.55 * uLight), rib); a = mix(a, 0.6, rib);
  gl_FragColor = vec4(c, a);
#include <fog_fragment>
}`;
/** Furniture, floor and residents share one material: pacing residents move in the vertex shader (aAnchor, aPace = walk vector, phase, limb swing), and at night every surface glows its own colour, more near a lamp (aGlow). */
const SOLID_PARS = `attribute vec3 aAnchor; attribute vec4 aPace; attribute float aGlow; uniform float uT; varying float vGlow;
float paceTurn() { float l = length(aPace.xy) * 8.0, t = uT * 0.11 / l + aPace.z * 8.0; return atan(aPace.x, aPace.y) + (1.0 - clamp(cos(t) * 6.0, -1.0, 1.0)) * 1.5707963; }`;
const SOLID_NORMAL = `vGlow = aGlow * 2.0;
if (dot(aPace.xy, aPace.xy) > 0.0) { float a = paceTurn(); objectNormal.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * objectNormal.xz; }`;
const SOLID_VERT = `if (dot(aPace.xy, aPace.xy) > 0.0) { vec4 pc = aPace * 8.0; float a = paceTurn(), t = uT * 0.11 / length(pc.xy) + pc.z, step = uT * 9.0 + pc.z;
  transformed.z += pc.w * sin(step) * 0.035 * clamp(1.0 - transformed.y / 0.16, 0.0, 1.0);
  transformed.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * transformed.xz;
  transformed += aAnchor * 64.0 + vec3(pc.x * sin(t), abs(sin(step)) * 0.007, pc.y * sin(t)); }`;

const hash = (a: number, b: number) => { let x = (Math.imul(a + 1, 374761393) + Math.imul(b + 7, 668265263)) | 0; x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const COUCH = [0xe0705a, 0x3f9aa0, 0xd9a24a, 0x8d7bc4], LEAF = [0x2f8a68, 0x4aa56a, 0x3b7f5a], SKIN = [0xe8b690, 0xc98a62, 0x8f5d3e, 0xf0c8a0], SHIRT = [0xe0705a, 0x3f9aa0, 0xd9a24a, 0x8d7bc4, 0xf0e6c8, 0x5a7fc4];

/** The vault's plan: the rim sits INSET inside an open wall line and on the line itself against a taller neighbour; SP is the sample lattice; BANDS are extra contour cuts near the rim, where the glass is steep. */
const BLUR = 6, SP = 0.06, INSET = 0.045, DMAX = 0.6, BK = 0.9, FLOOR_UP = 0.05, SEG_EPS = 1e-9, CHUNK = 5, NEAR = 10, MID = 40;
const RUG = [0xc96a58, 0x3d8890, 0xd3a24c, 0x8676ac, 0x689a66, 0xcf8794, 0x4f6f9e];
/** Floor materials, one per room: warm planks, pale deck boards, slate tile, cork, sea-green lino. */
const FLOOR = [{ hex: 0xc4946a, planks: true }, { hex: 0xd9bf94, planks: true }, { hex: 0x8fa3a8, planks: false }, { hex: 0xb98d6c, planks: false }, { hex: 0x93b3a2, planks: false }];
/** Pressure-hull paint, muted and weathered: oyster, sea teal, slate blue, faded coral, ochre, heather, sage. */
const PAINT = [0xd3ccb8, 0x5d8a88, 0x6d829b, 0xb67b6d, 0xbd9f68, 0x8a829e, 0x86a08a];
const BULGE = 0.036, PORT_R = 0.072;
/** Per level of detail: the glass lattice and its rim cuts; the hull's longest straight step and the most a normal turns between two of its points. */
const GLASS_LOD = [{ sp: 0.13, bands: [0.015, 0.06] }, { sp: 0.23, bands: [0.02, 0.07] }, { sp: 0.42, bands: [0.04] }];
const HULL_LOD = [{ len: 0.3, turn: 0.15 }, { len: 0.6, turn: 0.26 }, { len: 1.8, turn: 0.55 }];
/** Pot profiles [radius, height] in units of the pot's size: flared with a rim, a round bowl, an amphora, a banded drum, a goblet. */
const POTS: [number, number][][] = [
  [[0, 0], [0.66, 0], [0.9, 0.7], [1.08, 0.74], [1.08, 0.88], [0.92, 0.9], [0.84, 0.8], [0, 0.8]],
  [[0, 0], [0.6, 0], [1, 0.18], [1.14, 0.44], [1.04, 0.7], [0.86, 0.8], [0.78, 0.7], [0, 0.7]],
  [[0, 0], [0.5, 0], [0.92, 0.35], [1, 0.62], [0.72, 0.94], [0.62, 1.06], [0.8, 1.18], [0.66, 1.2], [0, 1.05]],
  [[0, 0], [0.86, 0], [0.96, 0.08], [0.86, 0.16], [0.86, 0.66], [0.98, 0.72], [0.98, 0.84], [0.82, 0.86], [0, 0.76]],
  [[0, 0], [0.7, 0], [0.7, 0.07], [0.3, 0.2], [0.34, 0.34], [0.9, 0.62], [1, 0.98], [0.84, 0.98], [0, 0.86]],
];
const POT_HEX = [0xc4704a, 0xf4ead0, 0x3f8890, 0x9a8574, 0xd39a48, 0x8d7bc4];
/** A rounded box of half size one: a sphere squared off (`p` small = squarer), with its true smooth normals. */
function padGeo(w: number, h: number, p: number): BufferGeometry {
  const g = new SphereGeometry(1, w, h), P = g.getAttribute('position'), N = g.getAttribute('normal');
  const pw = (v: number, e: number) => (Math.abs(v) < 1e-6 ? 0 : Math.sign(v) * Math.abs(v) ** e);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), n = [pw(x, 2 - p), pw(y, 2 - p), pw(z, 2 - p)], l = Math.hypot(...n) || 1;
    P.setXYZ(i, pw(x, p), pw(y, p), pw(z, p)); N.setXYZ(i, n[0]! / l, n[1]! / l, n[2]! / l);
  }
  return g;
}

interface LoopPoint { x: number; z: number; nx: number; nz: number }
interface Loop { len: number; at: (s: number) => LoopPoint }
/** A closed outline as a smooth curve by arc length, with outward normals that turn continuously. */
function makeLoop(ring: [number, number][], outward: (x: number, z: number) => [number, number]): Loop {
  const n = ring.length;
  let p = ring;
  for (let pass = 0; pass < 3; pass++) p = p.map((q, i): [number, number] => [(p[(i + n - 1) % n]![0] + 2 * q[0] + p[(i + 1) % n]![0]) / 4, (p[(i + n - 1) % n]![1] + 2 * q[1] + p[(i + 1) % n]![1]) / 4]);
  // (normals: the chord across two points each side, turned to point out of the footprint)
  let flips = 0;
  const nr = p.map((q, i): [number, number] => { const a = p[(i + n - 2) % n]!, b = p[(i + 2) % n]!, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, o = outward(q[0], q[1]); flips += (dz / l) * o[0] - (dx / l) * o[1]; return [dz / l, -dx / l]; });
  const sign = flips < 0 ? -1 : 1, cum = [0];
  for (let i = 0; i < n; i++) cum.push(cum[i]! + Math.hypot(p[(i + 1) % n]![0] - p[i]![0], p[(i + 1) % n]![1] - p[i]![1]));
  const len = cum[n]!;
  return {
    len,
    at(s: number): LoopPoint {
      s = ((s % len) + len) % len;
      let lo = 0, hi = n;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m]! <= s) lo = m; else hi = m; }
      const j = (lo + 1) % n, t = (s - cum[lo]!) / (cum[lo + 1]! - cum[lo]! || 1), nx = (nr[lo]![0] * (1 - t) + nr[j]![0] * t) * sign, nz = (nr[lo]![1] * (1 - t) + nr[j]![1] * t) * sign, l = Math.hypot(nx, nz) || 1;
      return { x: p[lo]![0] + (p[j]![0] - p[lo]![0]) * t, z: p[lo]![1] + (p[j]![1] - p[lo]![1]) * t, nx: nx / l, nz: nz / l };
    },
  };
}

/** The attributes of the solid material in small types: the town holds millions of vertices (anchor / 64, pace / 8, glow / 2, all normalised). */
function pack(g: BufferGeometry, nrm: ArrayLike<number>, col: ArrayLike<number>, an: ArrayLike<number>, pc: ArrayLike<number>, gl: ArrayLike<number>): void {
  g.setAttribute('normal', new Int8BufferAttribute(Int8Array.from(nrm, (x) => Math.round(x * 127)), 3, true));
  g.setAttribute('color', new Uint16BufferAttribute(Uint16Array.from(col, (x) => Math.round(Math.min(1, Math.max(0, x)) * 65535)), 3, true));
  g.setAttribute('aAnchor', new Int16BufferAttribute(Int16Array.from(an, (x) => Math.round((x / 64) * 32767)), 3, true));
  g.setAttribute('aPace', new Int16BufferAttribute(Int16Array.from(pc, (x) => Math.round((x / 8) * 32767)), 4, true));
  g.setAttribute('aGlow', new Uint8BufferAttribute(Uint8Array.from(gl, (x) => Math.round(Math.min(1, x / 2) * 255)), 1, true));
}

interface SV { p: number[]; n: number[]; c: number[]; g: number; key?: number; i?: number }
/** Hand-built triangles for the solid material; each is wound to agree with its normals (the material is double sided and flips the normal of a back face). */
class Sink {
  private p: number[] = []; private n: number[] = []; private c: number[] = []; private g: number[] = []; private ix: number[] = []; private gen = 1;
  constructor(private push: (g: BufferGeometry) => void) {}
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, col: Color, lit = 0.34): SV {
    const l = Math.hypot(nx, ny, nz) || 1;
    return { p: [x, y, z], n: [nx / l, ny / l, nz / l], c: [col.r, col.g, col.b], g: lit };
  }
  tri(a: SV, b: SV, c: SV): void {
    const u = [0, 1, 2].map((i) => b.p[i]! - a.p[i]!), w = [0, 1, 2].map((i) => c.p[i]! - a.p[i]!);
    const d = [u[1]! * w[2]! - u[2]! * w[1]!, u[2]! * w[0]! - u[0]! * w[2]!, u[0]! * w[1]! - u[1]! * w[0]!].reduce((s, x, i) => s + x * (a.n[i]! + b.n[i]! + c.n[i]!), 0);
    for (const q of d < 0 ? [a, c, b] : [a, b, c]) {
      if (q.key !== this.gen) { q.key = this.gen; q.i = this.g.length; this.p.push(...q.p); this.n.push(...q.n); this.c.push(...q.c); this.g.push(q.g); }
      this.ix.push(q.i!);
    }
  }
  quad(a: SV, b: SV, c: SV, d: SV): void { this.tri(a, b, c); this.tri(a, c, d); }
  flush(): void {
    const n = this.g.length;
    if (!n) return;
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.p, 3));
    pack(g, this.n, this.c, new Float32Array(n * 3), new Float32Array(n * 4), this.g);
    g.setIndex(this.ix);
    this.push(g);
    this.p = []; this.n = []; this.c = []; this.g = []; this.ix = []; this.gen++;
  }
}

interface Region { cells: number[]; f: number; base: number; tall: Set<number> }
/** Everything is built three times (full, mid, far) and kept by unit: a region's hull and glass as one, its interior in squares of the plan. */
type Levels = [BufferGeometry[], BufferGeometry[], BufferGeometry[]];
interface Built { solid: Map<string, Levels>; glass: Levels }
/** A unit of the merged mesh: its index range at each level, its bounds and the level shown (-1 out of view). */
interface Unit { start: number[]; count: number[]; box: Box3; tier: number; show: number }
interface Sel { mesh: Mesh; units: Unit[]; all: Uint32Array }

/** One mesh over all units: the vertices of every level, and an index rewritten with the levels in use. */
function selectable(units: Levels[], mat: ShaderMaterial | MeshLambertMaterial, order: number): Sel {
  const parts: BufferGeometry[] = [], out: Unit[] = [];
  let at = 0, max = 0;
  for (const l of units) {
    const u: Unit = { start: [], count: [], box: new Box3(), tier: 1, show: -2 }, v = new Vector3();
    for (const lv of l) {
      u.start.push(at);
      for (const g of lv) {
        parts.push(g); at += g.index!.count;
        const p = g.getAttribute('position'), a = g.getAttribute('aAnchor') as BufferAttribute | undefined;
        for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p as BufferAttribute, i); if (a) { v.x += a.getX(i) * 64; v.y += a.getY(i) * 64; v.z += a.getZ(i) * 64; } u.box.expandByPoint(v); }
      }
      u.count.push(at - u.start[u.start.length - 1]!);
    }
    u.box.expandByScalar(0.4);
    max += Math.max(...u.count);
    out.push(u);
  }
  const g = mergeGeometries(parts, false);
  // The cached parts now read their vertices out of the merged buffers, so the town is held once, not twice.
  let base = 0;
  for (const part of parts) {
    const n = part.getAttribute('position').count;
    for (const [name, a] of Object.entries(part.attributes) as [string, BufferAttribute][]) a.array = (g.getAttribute(name).array as Float32Array).subarray(base * a.itemSize, (base + n) * a.itemSize);
    base += n;
  }
  const all = Uint32Array.from(g.index!.array), ix = new Uint32BufferAttribute(new Uint32Array(max), 1);
  ix.setUsage(DynamicDrawUsage);
  g.setIndex(ix);
  g.computeBoundingSphere();
  g.boundingSphere!.radius += 1; // (walking residents are stored round their own anchor)
  const m = new Mesh(g, mat);
  m.renderOrder = order; m.frustumCulled = false; m.raycast = () => {};
  g.setDrawRange(0, 0);
  return { mesh: m, units: out, all };
}

/** Pick each unit's level from the camera distance (with a little hysteresis) and the view, and rewrite the index when a choice changed. */
function select(s: Sel, eye: Vector3, frustum: Frustum): void {
  let changed = false;
  for (const u of s.units) {
    const d = u.box.distanceToPoint(eye), h = (t: number) => (u.tier <= t ? 1.05 : 0.95);
    u.tier = d < NEAR * h(0) ? 0 : d < MID * h(1) ? 1 : 2;
    const show = frustum.intersectsBox(u.box) ? u.tier : -1;
    if (show !== u.show) { u.show = show; changed = true; }
  }
  if (!changed) return;
  const ix = s.mesh.geometry.index!, arr = ix.array as Uint32Array;
  let n = 0;
  for (const u of s.units) if (u.show >= 0) { arr.set(s.all.subarray(u.start[u.show]!, u.start[u.show]! + u.count[u.show]!), n); n += u.count[u.show]!; }
  s.mesh.geometry.setDrawRange(0, n);
  ix.clearUpdateRanges(); ix.addUpdateRange(0, n); ix.needsUpdate = true;
}

export function createDomeView(scene: Scene) {
  const group = new Group();
  group.name = 'domes';
  scene.add(group);
  const rules = theme().build.domes!;
  const glass = new ShaderMaterial({
    vertexShader: GLASS_VERT, fragmentShader: GLASS_FRAG, transparent: true, depthWrite: false, side: FrontSide, fog: true,
    uniforms: UniformsUtils.merge([UniformsLib.fog, { uColor: { value: new Color(rules.glass) }, uSteel: { value: new Color(rules.steel) }, uLight: { value: 1 }, uNight: { value: 0 } }]),
  });
  const solid = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  solid.onBeforeCompile = (sh) => {
    sh.uniforms.uT = uw.uCaT;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${SOLID_PARS}`).replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${SOLID_NORMAL}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${SOLID_VERT}`);
    // The night glow takes each surface's own colour, so furniture and residents stay readable against the lit floor.
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb * vGlow;');
  };
  let key = '', meshes: Sel[] = [], lastOcc: Occupancy | null = null, cacheGrid: Grid | null = null;
  /** Built geometry per region signature (cells, floors, base height, taller neighbours): an edit elsewhere in the town rebuilds only the vaults it touched. */
  const cache = new Map<string, Built>();
  const geos = (b: Built) => [...[...b.solid.values()].flat(2), ...b.glass.flat()];
  const dropCache = () => { for (const b of cache.values()) for (const g of geos(b)) g.dispose(); cache.clear(); };
  const dispose = () => { for (const s of meshes) { group.remove(s.mesh); s.mesh.geometry.dispose(); } meshes = []; };
  const frustum = new Frustum(), proj = new Matrix4(), eye = new Vector3();

  /** One roof region: the vault, its flashing, floor, furniture and residents. Plan coordinates are (x, z) with z = -grid y. */
  function buildRegion(grid: Grid, reg: Region, id: number): Built {
    const inReg = new Set(reg.cells), P = grid.positions;
    const built: Built = { solid: new Map(), glass: [[], [], []] };
    let lod = 0; // (0 full, 1 mid, 2 far: the same layout, fewer sides and small parts left out)
    /** Without a place the part belongs to the region's hull. */
    const push = (g: BufferGeometry, x?: number, z?: number) => {
      const k = x === undefined ? 'hull' : `${Math.floor(x / CHUNK)},${Math.floor(z! / CHUNK)}`;
      let l = built.solid.get(k);
      if (!l) built.solid.set(k, (l = [[], [], []]));
      l[lod]!.push(g);
    };
    const lamps: [number, number][] = [];
    let SCL = 1, AX = 0, AZ = 0; // (props are drawn round their own anchor, then scaled up by SCL so they read from above)
    // ---- outline: quadrant polygons (vertex, edge mid, centre, edge mid) of every cell, and the wall segments (mid to centre) where the neighbour is not in the region
    const quads: number[][] = [], segs: number[][] = [];
    let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    for (const v of reg.cells) {
      const vx = P[v * 2]!, vz = -P[v * 2 + 1]!;
      for (const q of grid.vertexQuads[v]!) {
        const c = [0, 1, 2, 3].map((j) => grid.quads[q * 4 + j]!), i = c.indexOf(v), u1 = c[(i + 1) % 4]!, u2 = c[(i + 2) % 4]!, u3 = c[(i + 3) % 4]!;
        const X = (u: number) => P[u * 2]!, Z = (u: number) => -P[u * 2 + 1]!;
        const ax = (vx + X(u1)) / 2, az = (vz + Z(u1)) / 2, bx = (vx + X(u3)) / 2, bz = (vz + Z(u3)) / 2, cx = (vx + X(u1) + X(u2) + X(u3)) / 4, cz = (vz + Z(u1) + Z(u2) + Z(u3)) / 4;
        quads.push([vx, vz, ax, az, cx, cz, bx, bz]);
        if (!inReg.has(u1)) segs.push([ax, az, cx, cz, reg.tall.has(u1) || reg.tall.has(u2) ? 0 : INSET]);
        if (!inReg.has(u3)) segs.push([cx, cz, bx, bz, reg.tall.has(u3) || reg.tall.has(u2) ? 0 : INSET]);
        for (const [x, z] of [[vx, vz], [ax, az], [cx, cz], [bx, bz]] as const) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); }
      }
    }
    // ---- buckets
    const bq = new Map<number, number[]>(), bs = new Map<number, number[]>(), bk = (x: number, z: number) => Math.floor(x / BK) * 8192 + Math.floor(z / BK);
    const put = (m: Map<number, number[]>, i: number, x0: number, z0: number, x1: number, z1: number, pad: number) => {
      for (let bx = Math.floor((x0 - pad) / BK); bx <= Math.floor((x1 + pad) / BK); bx++) for (let bz = Math.floor((z0 - pad) / BK); bz <= Math.floor((z1 + pad) / BK); bz++) { const k = bx * 8192 + bz, a = m.get(k); if (a) a.push(i); else m.set(k, [i]); }
    };
    quads.forEach((q, i) => put(bq, i, Math.min(q[0]!, q[2]!, q[4]!, q[6]!), Math.min(q[1]!, q[3]!, q[5]!, q[7]!), Math.max(q[0]!, q[2]!, q[4]!, q[6]!), Math.max(q[1]!, q[3]!, q[5]!, q[7]!), 0));
    segs.forEach((s, i) => put(bs, i, Math.min(s[0]!, s[2]!), Math.min(s[1]!, s[3]!), Math.max(s[0]!, s[2]!), Math.max(s[1]!, s[3]!), DMAX));
    const inTri = (px: number, pz: number, ax: number, az: number, bx: number, bz: number, cx: number, cz: number) => {
      const d1 = (px - bx) * (az - bz) - (ax - bx) * (pz - bz), d2 = (px - cx) * (bz - cz) - (bx - cx) * (pz - cz), d3 = (px - ax) * (cz - az) - (cx - ax) * (pz - az);
      return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
    };
    /** Signed distance to the rim line (positive inside), capped at DMAX. */
    const sd = (x: number, z: number): number => {
      const k = bk(x, z), ql = bq.get(k), sl = bs.get(k);
      let inside = false;
      if (ql) for (const i of ql) { const q = quads[i]!; if (inTri(x, z, q[0]!, q[1]!, q[2]!, q[3]!, q[4]!, q[5]!) || inTri(x, z, q[0]!, q[1]!, q[4]!, q[5]!, q[6]!, q[7]!)) { inside = true; break; } }
      let d = DMAX;
      if (sl) for (const i of sl) {
        const s = segs[i]!, dx = s[2]! - s[0]!, dz = s[3]! - s[1]!, l2 = dx * dx + dz * dz + SEG_EPS, t = Math.max(0, Math.min(1, ((x - s[0]!) * dx + (z - s[1]!) * dz) / l2));
        const e = Math.hypot(x - s[0]! - dx * t, z - s[1]! - dz * t);
        d = Math.min(d, inside ? e - s[4]! : e + s[4]!);
      }
      return inside ? d : -d;
    };
    // ---- lattice of samples: the signed distance, blurred so that corners round off like the hull's, then the membrane solved over it
    const MARGIN = 6, i0 = Math.floor(minX / SP) - MARGIN, j0 = Math.floor(minZ / SP) - MARGIN, W = (Math.ceil((Math.ceil(maxX / SP) + MARGIN - i0) / 4)) * 4 + 1, Hh = (Math.ceil((Math.ceil(maxZ / SP) + MARGIN - j0) / 4)) * 4 + 1;
    const nodeSd = new Float32Array(W * Hh), tmp = new Float32Array(W * Hh);
    for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) nodeSd[j * W + i] = Math.max(-0.3, sd((i0 + i) * SP, (j0 + j) * SP));
    for (let pass = 0; pass < BLUR; pass++) {
      for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { const k = j * W + i; tmp[k] = (nodeSd[j * W + Math.max(0, i - 1)]! + 2 * nodeSd[k]! + nodeSd[j * W + Math.min(W - 1, i + 1)]!) / 4; }
      for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { const k = j * W + i; nodeSd[k] = (tmp[Math.max(0, j - 1) * W + i]! + 2 * tmp[k]! + tmp[Math.min(Hh - 1, j + 1) * W + i]!) / 4; }
    }
    const nodeU = solveVault(nodeSd, W, Hh, SP);
    const read = (a: Float32Array, x: number, z: number): number => {
      const fx = x / SP - i0, fz = z / SP - j0, i = Math.max(0, Math.min(W - 2, Math.floor(fx))), j = Math.max(0, Math.min(Hh - 2, Math.floor(fz))), tx = Math.max(0, Math.min(1, fx - i)), tz = Math.max(0, Math.min(1, fz - j));
      return (a[j * W + i]! * (1 - tx) + a[j * W + i + 1]! * tx) * (1 - tz) + (a[(j + 1) * W + i]! * (1 - tx) + a[(j + 1) * W + i + 1]! * tx) * tz;
    };
    const sdB = (x: number, z: number) => read(nodeSd, x, z);
    let uMax = 0, mx = 0, mz = 0;
    for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { const u = nodeU[j * W + i]!; if (u > uMax) { uMax = u; mx = (i0 + i) * SP; mz = (j0 + j) * SP; } }
    if (uMax <= 0.004) return built;
    const zMax = Math.sqrt(2 * uMax), y0 = reg.base + 0.012, yf = y0 + FLOOR_UP;
    const hf = (x: number, z: number) => vaultHeight(Math.sqrt(Math.max(0, 2 * read(nodeU, x, z))), zMax)[0];
    const normalAt = (x: number, z: number, rim: boolean): [number, number, number] => {
      const e = SP, ux = (read(nodeU, x + e, z) - read(nodeU, x - e, z)) / (2 * e), uz = (read(nodeU, x, z + e) - read(nodeU, x, z - e)) / (2 * e);
      const q = rim ? 0 : Math.sqrt(Math.max(0, 2 * read(nodeU, x, z))), dh = vaultHeight(q, zMax)[1], nx = -dh * ux, ny = Math.max(q, 0.012), nz = -dh * uz, l = Math.hypot(nx, ny, nz) || 1;
      return [nx / l, ny / l, nz / l];
    };
    const outward = (x: number, z: number): [number, number] => {
      const e = SP, gx = sdB(x + e, z) - sdB(x - e, z), gz = sdB(x, z + e) - sdB(x, z - e), l = Math.hypot(gx, gz) || 1; return [-gx / l, -gz / l];
    };
    /** The part of each lattice triangle with lo <= d <= hi (exact crossings, so the rim and band lines are clean polylines). `edge` receives the segments lying on d = lo. */
    type PV = { x: number; z: number; d: number; on: number };
    const bands = (sp: number, levels: number[], tri: (p: PV, q: PV, r: PV) => void, edge?: (p: PV, q: PV) => void) => {
      const ci0 = Math.floor(minX / sp) - 1, ci1 = Math.ceil(maxX / sp) + 1, cj0 = Math.floor(minZ / sp) - 1, cj1 = Math.ceil(maxZ / sp) + 1, CW = ci1 - ci0 + 1, CH = cj1 - cj0 + 1, nodes: PV[] = [];
      for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const x = (ci0 + i) * sp, z = (cj0 + j) * sp; nodes.push({ x, z, d: sdB(x, z), on: -1 }); }
      const cut = (poly: PV[], lvl: number, sign: number, on: number): PV[] => {
        const out: PV[] = [];
        for (let e = 0; e < poly.length; e++) {
          const a = poly[e]!, b = poly[(e + 1) % poly.length]!, ia = (a.d - lvl) * sign >= 0, ib = (b.d - lvl) * sign >= 0;
          if (ia) out.push(a);
          if (ia !== ib) { const u = (lvl - a.d) / (b.d - a.d); out.push({ x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, d: lvl, on }); }
        }
        return out;
      };
      const stops = [0, ...levels, 99];
      const clip = (t: PV[]) => {
        const lo = Math.min(t[0]!.d, t[1]!.d, t[2]!.d), hi = Math.max(t[0]!.d, t[1]!.d, t[2]!.d);
        for (let b = 0; b < stops.length - 1; b++) {
          if (hi <= stops[b]! || lo >= stops[b + 1]!) continue;
          let poly = lo >= stops[b]! ? t : cut(t, stops[b]!, 1, b);
          if (hi > stops[b + 1]!) poly = cut(poly, stops[b + 1]!, -1, -1);
          for (let q = 1; q < poly.length - 1; q++) tri(poly[0]!, poly[q]!, poly[q + 1]!);
          if (b === 0 && edge) for (let e = 0; e < poly.length; e++) { const p = poly[e]!, q = poly[(e + 1) % poly.length]!; if (p.on === 0 && q.on === 0) edge(p, q); }
        }
      };
      for (let j = 0; j < CH - 1; j++) for (let i = 0; i < CW - 1; i++) {
        const a = nodes[j * CW + i]!, b = nodes[j * CW + i + 1]!, c = nodes[(j + 1) * CW + i + 1]!, d = nodes[(j + 1) * CW + i]!;
        if (a.d <= 0 && b.d <= 0 && c.d <= 0 && d.d <= 0) continue;
        clip([a, c, b]); clip([a, d, c]);
      }
    };
    const geo = (pos: number[], nrm: number[]) => { const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new Float32BufferAttribute(nrm, 3)); return g; };
    /** Vertex colours plus the walk and glow attributes of the solid material (the night glow is strongest in a pool round each lamp). */
    const dress = (g: BufferGeometry, hex: number, anchor?: [number, number, number], pace?: [number, number, number, number], lit?: number) => {
      const c = new Color(hex), p = g.getAttribute('position'), n = p.count, col = new Float32Array(n * 3), an = new Float32Array(n * 3), pc = new Float32Array(n * 4), gl = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
        if (anchor) an.set(anchor, i * 3);
        if (pace) pc.set(pace, i * 4);
        let pool = 0;
        const x = p.getX(i) + (anchor?.[0] ?? 0), z = p.getZ(i) + (anchor?.[2] ?? 0);
        for (const [lx, lz] of lamps) { const d = Math.hypot(x - lx, z - lz); if (d < 0.6) pool = Math.max(pool, (1 - d / 0.6) ** 1.5); }
        gl[i] = lit ?? 0.3 + 0.85 * pool;
      }
      pack(g, g.getAttribute('normal').array, col, an, pc, gl);
      return g;
    };
    /** Everything solid is indexed (shared vertices are stored once). */
    const flat = (g: BufferGeometry) => { g.deleteAttribute('uv'); if (!g.index) g.setIndex([...Array(g.getAttribute('position').count).keys()]); return g; };
    const at = (x: number, y: number, z: number, sx = 1, sy = sx, sz = sx, ry = 0) => new Matrix4().makeRotationY(ry).setPosition(x, y, z).multiply(new Matrix4().makeScale(sx, sy, sz));
    const solidPart = (g: BufferGeometry, hex: number, m?: Matrix4, onHull = false) => {
      const f = flat(g); if (m) f.applyMatrix4(m);
      if (SCL !== 1) { f.translate(-AX, -yf, -AZ); f.scale(SCL, SCL, SCL); f.translate(AX, yf, AZ); }
      const p = f.getAttribute('position');
      if (onHull) push(dress(f, hex)); else push(dress(f, hex), p.getX(0), p.getZ(0));
    };
    const lampPart = (g: BufferGeometry, m: Matrix4) => { const f = flat(g); f.applyMatrix4(m); const p = f.getAttribute('position'); push(dress(f, rules.lamp, undefined, undefined, 1.9), p.getX(0), p.getZ(0)); };
    // ---- the glass skin; its ribs fade out where lobes meet (the membrane is a saddle there, and straight plan ribs would kink)
    {
      const gp: number[] = [], gn: number[] = [], gr: number[] = [];
      const rib = (x: number, z: number) => {
        const e = SP * 3, u = (a: number, b: number) => read(nodeU, x + a * e, z + b * e), c = u(0, 0);
        const xx = (u(1, 0) - 2 * c + u(-1, 0)) / (e * e), zz = (u(0, 1) - 2 * c + u(0, -1)) / (e * e), xz = (u(1, 1) - u(1, -1) - u(-1, 1) + u(-1, -1)) / (4 * e * e);
        const top = (xx + zz) / 2 + Math.hypot((xx - zz) / 2, xz); // the larger curvature: above zero only on a saddle
        return sdB(x, z) < 0.2 ? 1 : Math.max(0, Math.min(1, 1 - (top + 0.02) * 7));
      };
      const ids = new Map<string, number>(), ix: number[] = [];
      const vert = (p: PV) => {
        const k = `${Math.round(p.x * 1e4)},${Math.round(p.z * 1e4)}`;
        let i = ids.get(k);
        if (i === undefined) { const rim = p.d <= 1e-6; ids.set(k, (i = gr.length)); gp.push(p.x, y0 + 0.012 + (rim ? 0 : hf(p.x, p.z)), p.z); gn.push(...normalAt(p.x, p.z, rim)); gr.push(rib(p.x, p.z)); }
        ix.push(i);
      };
      GLASS_LOD.forEach((q, level) => {
        ids.clear(); ix.length = gp.length = gn.length = gr.length = 0;
        bands(q.sp, q.bands, (a, b, c) => { vert(a); vert(b); vert(c); });
        const g = geo(gp, gn);
        g.setAttribute('aRib', new Float32BufferAttribute(gr, 1));
        g.setIndex(ix.slice());
        built.glass[level]!.push(g);
      });
    }
    // ---- the outline as closed smooth loops: the hull wall, its rim and the floor lip are all swept along these
    const loops: Loop[] = [];
    {
      const key = (p: { x: number; z: number }) => `${Math.round(p.x * 1e4)},${Math.round(p.z * 1e4)}`;
      const pt = new Map<string, [number, number]>(), link = new Map<string, string[]>();
      bands(0.11, [], () => {}, (p, q) => {
        const a = key(p), b = key(q);
        if (a === b) return;
        pt.set(a, [p.x, p.z]); pt.set(b, [q.x, q.z]);
        for (const [m, n] of [[a, b], [b, a]] as const) { const l = link.get(m); if (l) l.push(n); else link.set(m, [n]); }
      });
      const seen = new Set<string>();
      for (const start of link.keys()) {
        if (seen.has(start)) continue;
        const ring: [number, number][] = [];
        for (let k: string | undefined = start; k; k = link.get(k)!.find((n) => !seen.has(n))) { seen.add(k); ring.push(pt.get(k)!); }
        if (ring.length >= 6) loops.push(makeLoop(ring, outward));
      }
    }
    const tallSegs = segs.filter((q) => q[4] === 0);
    const nearTall = (x: number, z: number) => tallSegs.some((q) => { const dx = q[2]! - q[0]!, dz = q[3]! - q[1]!, t = Math.max(0, Math.min(1, ((x - q[0]!) * dx + (z - q[1]!) * dz) / (dx * dx + dz * dz + SEG_EPS))); return Math.hypot(x - q[0]! - dx * t, z - q[1]! - dz * t) < 0.09; });
    // ---- furniture: the glass above a point must clear the prop with a hand to spare
    const room = (x: number, z: number, h: number, m: number) => sdB(x, z) >= m && y0 + hf(x, z) >= yf + h + 0.04;
    const placed: [number, number, number][] = [];
    const free = (x: number, z: number, r: number) => placed.every(([px, pz, pr]) => Math.hypot(x - px, z - pz) >= r + pr);
    const pick = <T,>(a: T[], k: number, salt: number): T => a[Math.floor(hash(k, salt) * a.length)]!;
    /** A sphere or ellipsoid: rounder the bigger it is up close; far off, the smallest are left out. */
    const ball = (x: number, y: number, z: number, hex: number, sx: number, sy = sx, sz = sx, ry = 0, onHull = false) => {
      const r = Math.max(sx, sy, sz) * SCL;
      if (lod === 2 && r < 0.045) return;
      const [w, h] = lod === 2 ? [4, 2] : lod ? (r < 0.03 ? [4, 3] : [5, 3]) : r >= 0.09 ? [12, 8] : r >= 0.04 ? [9, 6] : [6, 4];
      solidPart(new SphereGeometry(1, w, h), hex, at(x, y, z, sx, sy, sz, ry), onHull);
    };
    const tube = (x: number, y: number, z: number, hex: number, r0: number, r1: number, h: number, n = 6, open = true) => {
      if (lod === 2 && Math.max(r0, r1) * SCL < 0.03) return;
      solidPart(new CylinderGeometry(r0, r1, h, lod === 2 ? 3 : lod ? Math.min(n, 4) : Math.max(8, n + 4), 1, open), hex, at(x, y + h / 2, z));
    };
    /** A rounded box of half size (sx, sy, sz): cushions, mattresses, feet. */
    const pad = (x: number, y: number, z: number, hex: number, sx: number, sy: number, sz: number, ry: number) => solidPart(lod === 2 ? new BoxGeometry(1.8, 1.8, 1.8) : padGeo(lod ? 6 : 12, lod ? 4 : 8, 0.42), hex, at(x, y, z, sx, sy, sz, ry));
    /** A turned piece from a profile of [radius, height] (pots, table, stools, lamp foot, a coat). */
    const turned = (profile: [number, number][], n: number) => {
      let q = profile;
      if (lod === 2) { let w = 0; profile.forEach((p, i) => { if (p[0] > profile[w]![0]) w = i; }); q = [profile[1] ?? profile[0]!, profile[w]!, profile[profile.length - 1]!]; }
      return new LatheGeometry(q.map(([r, h]) => new Vector2(r, h)), lod === 2 ? 4 : lod ? 5 : n);
    };
    const lathe = (x: number, y: number, z: number, hex: number, profile: [number, number][], n = 14) => solidPart(turned(profile, n), hex, at(x, y, z));
    const pot = (x: number, y: number, z: number, size: number, k: number) => lathe(x, y, z, pick(POT_HEX, k, 31), pick(POTS, k, 32).map(([r, h]): [number, number] => [r * size, h * size]));
    /** A resident's parts round the origin, facing +z; `walk` gives each part its anchor and pace (limbs swing fore and aft). */
    const person = (x: number, z: number, k: number, size: number, sit: number, ry: number, walk?: [number, number, number]) => {
      const shirt = pick(SHIRT, k, 61), skin = pick(SKIN, k, 62), hair = pick([0x4a3426, 0x2a2020, 0xc98a3a, 0x8a4a2a], k, 63);
      const face = at(x, yf + sit, z, size, size, size, ry);
      const add = (g: BufferGeometry, hex: number, px: number, py: number, pz: number, sx: number, sy: number, sz: number, limb: number) => {
        const f = flat(g); f.applyMatrix4(at(px, py, pz, sx, sy, sz));
        if (walk) { f.scale(size, size, size); push(dress(f, hex, [x, yf, z], [walk[0], walk[1], walk[2], limb]), x, z); }
        else { f.applyMatrix4(face); push(dress(f, hex), x, z); }
      };
      const sphere = (w: number, h: number) => new SphereGeometry(1, w, h);
      for (const s of [-1, 1]) {
        if (lod < 2) add(new CylinderGeometry(0.018, 0.015, 0.12, lod ? 3 : 8, 1, true), 0x3d4b63, s * 0.023, 0.06, 0, 1, 1, 1, s);
        if (lod < 2) add(lod ? new CylinderGeometry(0.013, 0.012, 0.11, 3, 1, true) : new CapsuleGeometry(0.013, 0.085, 3, 8), shirt, s * 0.056, 0.172, 0, 1, 1, 1, -s * 0.6);
        if (lod) continue;
        add(sphere(8, 5), 0x2b3040, s * 0.023, 0.012, 0.009, 0.019, 0.013, 0.029, s);
        add(sphere(7, 5), skin, s * 0.056, 0.112, 0, 0.014, 0.016, 0.014, -s * 0.6);
        add(sphere(6, 4), 0x20242c, s * 0.018, 0.285, 0.048, 0.007, 0.009, 0.005, 0);
      }
      if (lod === 2) add(new CylinderGeometry(0.03, 0.045, 0.23, 4, 1, true), shirt, 0, 0.115, 0, 1, 1, 1, 0);
      else add(turned([[0.03, 0.11], [0.046, 0.12], [0.044, 0.165], [0.046, 0.205], [0.036, 0.23], [0.016, 0.242], [0, 0.243]], 12), shirt, 0, 0, 0, 1, 1, 1, 0);
      add(sphere(lod === 2 ? 4 : lod ? 5 : 14, lod === 2 ? 2 : lod ? 3 : 10), skin, 0, 0.284, 0, 0.053, 0.053, 0.051, 0);
      if (lod < 2) add(sphere(lod ? 5 : 14, lod ? 2 : 8), hair, 0, 0.303, -0.011, 0.06, 0.044, 0.058, 0);
    };
    const prop = (x: number, z: number, kind: number, k: number) => {
      const a = hash(k, 3) * 6.283, ca = Math.cos(a), sa = Math.sin(a), c = pick(COUCH, k, 6);
      /** A point `u` along and `w` across the piece. */
      const lx = (u: number, w: number) => x + ca * u + sa * w, lz = (u: number, w: number) => z - sa * u + ca * w;
      if (kind === 0) { // a round table with two stools, a bowl of fruit, a cup and a diner
        lathe(x, yf, z, 0x6f8790, [[0, 0], [0.056, 0], [0.05, 0.01], [0.02, 0.022], [0.015, 0.09], [0.032, 0.11]]);
        lathe(x, yf, z, 0xf4ead0, [[0, 0.106], [0.098, 0.106], [0.114, 0.115], [0.114, 0.122], [0.105, 0.129], [0, 0.129]], 18);
        lathe(lx(0.02, 0.025), yf + 0.129, lz(0.02, 0.025), 0x3f8890, [[0, 0], [0.018, 0], [0.034, 0.018], [0.028, 0.018], [0, 0.008]], 10);
        ball(lx(0.02, 0.025), yf + 0.147, lz(0.02, 0.025), 0xe0604a, 0.017);
        if (lod < 2) lathe(lx(-0.04, -0.03), yf + 0.129, lz(-0.04, -0.03), 0x9fc4c0, [[0, 0], [0.012, 0], [0.015, 0.03], [0.011, 0.03], [0, 0.006]], 9);
        for (const s of [-1, 1]) {
          lathe(lx(0.175 * s, 0), yf, lz(0.175 * s, 0), pick(COUCH, k, 4 + s), [[0, 0], [0.03, 0], [0.026, 0.008], [0.012, 0.018], [0.012, 0.045], [0.038, 0.052], [0.043, 0.064], [0.036, 0.075], [0, 0.078]]);
        }
        if (hash(k, 5) < 0.75) person(lx(0.175, 0), lz(0.175, 0), k, 0.85, 0.02, a - Math.PI / 2);
      } else if (kind === 1) { // a couch with rolled arms, seat and back cushions
        pad(x, yf + 0.04, z, c, 0.155, 0.032, 0.082, a); pad(lx(0, -0.062), yf + 0.09, lz(0, -0.062), c, 0.15, 0.07, 0.03, a);
        const soft = new Color(c).lerp(new Color(0xffffff), 0.12).getHex();
        for (const s of [-1, 1]) {
          pad(lx(0.148 * s, 0), yf + 0.062, lz(0.148 * s, 0), c, 0.03, 0.052, 0.086, a);
          pad(lx(0.06 * s, 0.01), yf + 0.072, lz(0.06 * s, 0.01), soft, 0.058, 0.02, 0.062, a);
          if (lod === 0) for (const w of [-0.06, 0.06]) tube(lx(0.13 * s, w), yf, lz(0.13 * s, w), 0x8a6a4a, 0.012, 0.009, 0.014, 4);
        }
        pad(lx(-0.085, -0.022), yf + 0.115, lz(-0.085, -0.022), 0xf4ead0, 0.038, 0.034, 0.018, a + 0.25);
        if (hash(k, 7) < 0.6) person(lx(0.04, 0.01), lz(0.04, 0.01), k, 0.85, 0, a);
      } else if (kind === 2) { // a bunk bed: rounded frames, mattresses, turned-back blankets and pillows
        for (const lv of [0.042, 0.142]) {
          const cloth = pick(RUG, k, 8 + (lv > 0.1 ? 1 : 0));
          pad(x, yf + lv, z, 0xa98a66, 0.145, 0.012, 0.07, a); pad(x, yf + lv + 0.022, z, 0xf4ead0, 0.134, 0.016, 0.062, a);
          pad(lx(0.028, 0), yf + lv + 0.034, lz(0.028, 0), cloth, 0.102, 0.016, 0.065, a);
          pad(lx(-0.1, 0), yf + lv + 0.045, lz(-0.1, 0), 0xfaf6ea, 0.028, 0.015, 0.045, a);
        }
        for (const u of [-0.142, 0.142]) for (const w of [-0.064, 0.064]) { tube(lx(u, w), yf, lz(u, w), 0x8a6a4a, 0.01, 0.01, 0.215, 5); if (lod === 0) ball(lx(u, w), yf + 0.218, lz(u, w), 0xb4925c, 0.014); }
        if (lod === 0) { for (const u of [0.04, 0.09]) tube(lx(u, 0.074), yf, lz(u, 0.074), 0x8a6a4a, 0.005, 0.005, 0.17, 4); for (const h of [0.05, 0.1]) pad(lx(0.065, 0.074), yf + h, lz(0.065, 0.074), 0x8a6a4a, 0.028, 0.004, 0.006, a); }
      } else if (kind === 3) { // a palm in a pot: arching two-part fronds
        const leaf = pick(LEAF, k, 9);
        pot(x, yf, z, 0.058, k); tube(x, yf + 0.04, z, 0x8a6a4a, 0.01, 0.018, 0.24, 6);
        const n = lod === 2 ? 4 : 7;
        for (let i = 0; i < n; i++) {
          const t = (i / n) * 6.283 + a;
          const frond = (r: number, y: number, len: number, wide: number, droop: number) => solidPart(new SphereGeometry(1, lod === 2 ? 4 : lod ? 5 : 8, lod === 2 ? 2 : lod ? 3 : 5), leaf, at(x + Math.cos(t) * r, yf + y, z - Math.sin(t) * r, 1, 1, 1, t).multiply(new Matrix4().makeRotationZ(-droop)).multiply(new Matrix4().makeScale(len, 0.011, wide)));
          if (lod === 2) frond(0.09, 0.28, 0.1, 0.035, 0.25);
          else { frond(0.055, 0.296, 0.065, 0.03, -0.25); frond(0.14, 0.284, 0.06, 0.024, 0.55); }
        }
        ball(x, yf + 0.292, z, pick(LEAF, k, 10), 0.042, 0.036, 0.042);
      } else { // a planter: a shaped pot with a bush, flowers or tall blades
        pot(x, yf, z, 0.09, k);
        const y = yf + 0.07, style = Math.floor(hash(k, 33) * 3);
        if (style === 2) for (let i = 0; i < 7; i++) { const t = i * 0.9 + a, r = i ? 0.035 : 0; ball(x + Math.cos(t) * r, y + 0.07 + (i % 3) * 0.02, z + Math.sin(t) * r, pick(LEAF, k + i, 11), 0.016, 0.09 + (i % 3) * 0.02, 0.016); }
        else {
          for (let i = 0; i < 4; i++) { const t = i * 1.571 + a; ball(x + Math.cos(t) * 0.045, y + 0.025, z + Math.sin(t) * 0.045, pick(LEAF, k, 11 + i), 0.055, 0.05, 0.055); }
          ball(x, y + 0.055, z, pick(LEAF, k, 16), 0.052);
          for (let i = 0; i < (style ? 6 : 3); i++) { const t = i * 2.4 + a, r = 0.03 + (i % 2) * 0.035; ball(x + Math.cos(t) * r, y + 0.11 - (i % 2) * 0.022, z + Math.sin(t) * r, pick(RUG, k, 15 + (style ? 0 : i)), 0.018); }
        }
      }
    };
    const lamp = (x: number, z: number) => {
      lathe(x, yf, z, 0x6f8790, [[0, 0], [0.042, 0], [0.04, 0.008], [0.015, 0.018], [0.008, 0.04], [0.007, 0.215], [0.02, 0.222]], 10);
      lampPart(new SphereGeometry(1, lod === 2 ? 4 : lod ? 5 : 12, lod === 2 ? 2 : lod ? 3 : 8), at(x, yf + 0.252, z, 0.045, 0.04, 0.045));
      if (lod === 0) lathe(x, yf, z, 0x4f7480, [[0.05, 0.27], [0.036, 0.29], [0.012, 0.3], [0, 0.308]], 12);
      placed.push([x, z, 0.04]);
    };
    const cellSpots = (v: number): [number, number][] => grid.vertexQuads[v]!.map((q) => {
      const c = [0, 1, 2, 3].map((j) => grid.quads[q * 4 + j]!), vx = P[v * 2]!, vz = -P[v * 2 + 1]!;
      return [(vx + c.reduce((s, u) => s + P[u * 2]!, 0) / 4) / 2, (vz - c.reduce((s, u) => s + P[u * 2 + 1]!, 0) / 4) / 2];
    });
    /** The hull: a flared skirt into the seabed, one swollen plate course per deck with a rounded ring between decks, a rim band holding the glass, seams, rivets and ringed portholes. */
    function hull(): void {
      const H = reg.f * FLOOR_HEIGHT, G = reg.base - H, paint = new Color(PAINT[Math.floor(hash(id, 17) * PAINT.length)]!), c = new Color(), moss = new Color(0x53705a);
      const trim = new Color(0xc3c9c2), brass = new Color(0xa29476), gasket = new Color(0x34454c), seam = paint.clone().multiplyScalar(0.72), foot = new Color(0x58696f);
      const sink = new Sink((g) => push(g));
      /** Paint at a height above the sand, a little uneven and greened toward the foot. */
      const tint = (base: Color, x: number, y: number, z: number) => {
        const k = 1 + 0.035 * Math.sin(x * 7.3 + y * 5.1) * Math.sin(z * 6.7 - y * 3.3), wet = Math.max(0, 1 - (y - G) / 0.3);
        return c.copy(base).multiplyScalar(k * (1 - 0.08 * wet)).lerp(moss, 0.35 * wet * (0.6 + 0.4 * Math.sin(x * 11 + z * 9)));
      };
      type Row = [o: number, y: number];
      // profile bands (each with its own colour; normals are smooth within a band)
      const course: { rows: Row[]; col: Color }[] = [];
      course.push({ col: foot, rows: lod === 2 ? [[0.105, -0.05], [0.055, 0.047]] : [[0.105, -0.08], [0.1, 0.012], [0.082, 0.036], [0.055, 0.047]] });
      course.push({ col: paint, rows: lod ? [[0.055, 0.047], [0, 0.15]] : [[0.055, 0.047], [0.026, 0.066], [0.009, 0.1], [0, 0.16]] });
      for (let f = 0; f < reg.f; f++) {
        const z0 = f ? f * FLOOR_HEIGHT + 0.026 : 0.16 - (lod ? 0.01 : 0), z1 = (f + 1) * FLOOR_HEIGHT - (f === reg.f - 1 ? 0.045 : 0.026), n = lod ? 2 : 5;
        course.push({ col: paint, rows: Array.from({ length: n + 1 }, (_, i): Row => [BULGE * Math.sin((Math.PI * i) / n), z0 + ((z1 - z0) * i) / n]) });
        if (f < reg.f - 1) course.push({ col: trim, rows: lod ? [[0, z1], [0.028, z1 + 0.026], [0, z1 + 0.052]] : [[0, z1], [0.02, z1 + 0.008], [0.028, z1 + 0.026], [0.02, z1 + 0.044], [0, z1 + 0.052]] });
      }
      const T = H + 0.012; // the deck
      course.push({ col: trim, rows: lod ? [[0, T - 0.057], [0.034, T - 0.01], [0.012, T + 0.038]] : [[0, T - 0.057], [0.022, T - 0.048], [0.033, T - 0.028], [0.033, T - 0.006]] });
      if (!lod) course.push({ col: brass, rows: [[0.033, T - 0.006], [0.03, T + 0.018], [0.018, T + 0.033], [0, T + 0.04]] });
      course.push({ col: gasket, rows: lod ? [[0.012, T + 0.038], [-0.04, T + 0.03]] : [[0, T + 0.04], [-0.022, T + 0.037], [-0.038, T + 0.022]] });
      // the floor lip, just inside the glass
      course.push({ col: brass, rows: lod ? [[-0.038, T + 0.022], [-0.062, T + 0.08], [-0.086, T + 0.045]] : [[-0.038, T + 0.022], [-0.043, T + 0.07], [-0.062, T + 0.08], [-0.082, T + 0.07], [-0.086, T + 0.045]] });
      /** Points along the outline where it turns, few on the straights. */
      const sample = (L: Loop): LoopPoint[] => {
        const q = HULL_LOD[lod]!, out = [L.at(0)], cos = Math.cos(q.turn);
        for (let s = 0.03, last = 0; s < L.len - 0.02; s += 0.03) {
          const p = L.at(s), o = out[out.length - 1]!;
          if (s - last >= q.len || p.nx * o.nx + p.nz * o.nz < cos) { out.push(p); last = s; }
        }
        return out.length >= 6 ? out : Array.from({ length: 8 }, (_, i) => L.at((i / 8) * L.len));
      };
      for (const L of loops) {
        const ring = sample(L), n = ring.length, ledge = ring.map((p) => nearTall(p.x, p.z));
        for (const band of course) {
          const R = band.rows, nr = R.map((_r, k): [number, number] => { const a = R[Math.max(0, k - 1)]!, b = R[Math.min(R.length - 1, k + 1)]!, dO = b[0] - a[0], dY = b[1] - a[1], l = Math.hypot(dO, dY) || 1; return [dY / l, -dO / l]; });
          const vs = R.map(([o, y], k) => ring.map((p, e) => {
            const oo = o + (ledge[e] && y > T - 0.05 && o > -0.02 ? 0.05 : 0), x = p.x + p.nx * oo, z = p.z + p.nz * oo;
            return sink.v(x, G + y, z, p.nx * nr[k]![0], nr[k]![1], p.nz * nr[k]![0], tint(band.col, x, G + y, z));
          }));
          for (let i = 0; i < n; i++) for (let k = 0, j = (i + 1) % n; k < R.length - 1; k++) sink.quad(vs[k]![i]!, vs[k]![j]!, vs[k + 1]![j]!, vs[k + 1]![i]!);
        }
        // portholes at even spacing, a riveted seam midway between each pair
        const cnt = Math.max(1, Math.floor(L.len / 0.56)), gap = L.len / cnt;
        for (let k = 0; k < cnt; k++) {
          const p = L.at((k + 0.5) * gap), q = L.at((k + 0.5) * gap - 0.09), r = L.at((k + 0.5) * gap + 0.09), flat = q.nx * r.nx + q.nz * r.nz > 0.9 && !nearTall(p.x, p.z);
          if (flat) for (let f = 0; f < reg.f; f++) porthole(sink, p, G + f * FLOOR_HEIGHT + (f ? 0.5 : 0.56) * FLOOR_HEIGHT, f, trim, gasket);
          if (lod) continue;
          const m = L.at(k * gap), rows: Row[] = [];
          for (let f = 0; f < reg.f; f++) {
            const z0 = f ? f * FLOOR_HEIGHT + 0.052 : 0.16, z1 = (f + 1) * FLOOR_HEIGHT - 0.06;
            rows.length = 0;
            for (let i = 0; i <= 5; i++) rows.push([BULGE * Math.sin((Math.PI * i) / 5) + 0.0035, z0 + ((z1 - z0) * i) / 5]);
            const tx = -m.nz, tz = m.nx, sv = (w: number, k2: number) => sink.v(m.x + m.nx * rows[k2]![0] + tx * w, G + rows[k2]![1], m.z + m.nz * rows[k2]![0] + tz * w, m.nx, 0, m.nz, tint(seam, m.x, G + rows[k2]![1], m.z));
            for (let i = 0; i < 5; i++) sink.quad(sv(-0.005, i), sv(0.005, i), sv(0.005, i + 1), sv(-0.005, i + 1));
            for (const side of [-0.019, 0.019]) for (let i = 1; i < 5; i++) {
              const [o, y] = rows[i]!, x = m.x + m.nx * o + tx * side, z = m.z + m.nz * o + tz * side, s = 0.0075;
              const tip = sink.v(x + m.nx * 0.006, G + y, z + m.nz * 0.006, m.nx, 0, m.nz, trim);
              const rim = [[s, 0], [0, s], [-s, 0], [0, -s]].map(([a, b]) => sink.v(x + tx * a!, G + y + b!, z + tz * a!, m.nx + tx * a! * 90, b! * 90, m.nz + tz * a! * 90, trim));
              for (let e = 0; e < 4; e++) sink.tri(tip, rim[e]!, rim[(e + 1) % 4]!);
            }
          }
        }
        // a ladder up a tall hull
        if (!lod && reg.f >= 3 && L === loops[0]) {
          const p = L.at(gap), tx = -p.nz, tz = p.nx, o = BULGE + 0.028;
          for (const w of [-0.045, 0.045]) solidPart(new CylinderGeometry(0.007, 0.007, H, 5, 1, true), 0xa9b4b4, at(p.x + p.nx * o + tx * w, G + H / 2, p.z + p.nz * o + tz * w), true);
          for (let y = 0.12; y < H; y += 0.13) solidPart(new CylinderGeometry(0.005, 0.005, 0.09, 4, 1, true).rotateZ(Math.PI / 2), 0xa9b4b4, at(p.x + p.nx * o, G + y, p.z + p.nz * o, 1, 1, 1, Math.atan2(-tz, tx)), true);
        }
        // reef growth where the skirt meets the sand
        if (!lod) for (let s = 0.4, k = 0; s < L.len; s += 0.9, k++) {
          const p = L.at(s), h = hash(id * 31 + k, 93);
          if (h > 0.55) continue;
          const x = p.x + p.nx * 0.12, z = p.z + p.nz * 0.12, tx = -p.nz, tz = p.nx;
          if (h < 0.2) { for (let i = 0; i < 3; i++) ball(x + tx * (i - 1) * 0.04, G + 0.03 + (i === 1 ? 0.025 : 0), z + tz * (i - 1) * 0.04, 0xc77466, 0.028, 0.042, 0.028, 0, true); }
          else if (h < 0.38) ball(x, G + 0.02, z, 0xc2a262, 0.065, 0.045, 0.055, h * 30, true);
          else for (let i = 0; i < 4; i++) ball(x + tx * (i - 1.5) * 0.028, G + 0.07 + (i % 2) * 0.04, z + tz * (i - 1.5) * 0.028, pick(LEAF, k + i, 94), 0.012, 0.085 + (i % 2) * 0.035, 0.012, 0, true);
        }
      }
      sink.flush();
    }
    /** A porthole standing out of the hull: a thick ring with depth (outer slope, crown, inner throat), a gasket and a domed pane that glows at night. */
    function porthole(sink: Sink, p: LoopPoint, y: number, f: number, trim: Color, gasket: Color): void {
      const nseg = lod === 2 ? 6 : lod ? 7 : 14, tx = -p.nz, tz = p.nx, o0 = BULGE * (f ? 1 : 0.95) - 0.006;
      const v = (rad: number, out: number, i: number, nr: number, no: number, col: Color, lit?: number) => {
        const a = (i / nseg) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), o = o0 + out;
        return sink.v(p.x + p.nx * o + tx * ca * rad, y + sa * rad, p.z + p.nz * o + tz * ca * rad, p.nx * no + tx * ca * nr, sa * nr, p.nz * no + tz * ca * nr, col, lit);
      };
      const R = PORT_R, rings: [number, number, number, number][] = lod === 2 ? [[R * 1.45, 0.01, 0.3, 0.95], [R, 0.022, 0, 1]] : lod ? [[R * 1.45, 0, 0.6, 0.8], [R, 0.028, 0, 1]] : [[R * 1.5, -0.004, 0.9, 0.4], [R * 1.38, 0.024, 0.5, 0.86], [R * 1.12, 0.032, -0.3, 0.95], [R, 0.02, -0.9, 0.4]];
      const loopV = (rad: number, out: number, nr: number, no: number, col: Color) => Array.from({ length: nseg }, (_, i) => v(rad, out, i, nr, no, col));
      const band = (a: SV[], b: SV[]) => { for (let i = 0; i < nseg; i++) sink.quad(a[i]!, a[(i + 1) % nseg]!, b[(i + 1) % nseg]!, b[i]!); };
      const sweep = rings.map(([r0, o1, nr, no]) => loopV(r0, o1, nr, no, trim));
      for (let k = 0; k < rings.length - 1; k++) band(sweep[k]!, sweep[k + 1]!);
      const pane = new Color(0x2c5664), sky = new Color(0x86c4c4), last = rings[rings.length - 1]!, z = last[1];
      if (!lod) band(loopV(R, z, -1, 0.2, gasket), loopV(R * 0.86, z - 0.006, -0.5, 0.8, gasket));
      const pr = lod ? R : R * 0.86, zz = lod ? z : z - 0.006;
      const tip = sink.v(p.x + p.nx * (o0 + zz + 0.012), y, p.z + p.nz * (o0 + zz + 0.012), p.nx, 0, p.nz, pane, 1.7);
      // (the reflected surface light: the pane pales smoothly toward its upper left)
      const glint = (i: number) => pane.clone().lerp(sky, Math.max(0, Math.sin((i / nseg) * Math.PI * 2 - 0.6)) ** 2);
      const rim = Array.from({ length: nseg }, (_, i) => v(pr, zz, i, 0.45, 1, glint(i), 1.7));
      for (let i = 0; i < nseg; i++) sink.tri(tip, rim[i]!, rim[(i + 1) % nseg]!);
    }
    /** Floors: each cell is a room with its own material (plank joints or mosaic tiles), a brass threshold where two materials meet. */
    function floor(): void {
      const sink = new Sink((g) => push(g)), mat = (v: number) => FLOOR[Math.floor(hash(v, id + 55) * FLOOR.length)]!, col = new Color(), line = new Color();
      type F = [number, number];
      const INS = 0.04;
      /** A flat triangle at height y, clipped to the inside of the rim. */
      const flatTri = (a: F, b: F, c: F, y: number, colour: Color, depth: number) => {
        const da = sdB(a[0], a[1]), db = sdB(b[0], b[1]), dc = sdB(c[0], c[1]);
        if (da < INS && db < INS && dc < INS && depth <= 0) return;
        if (depth > 0) {
          const m = (p: F, q: F): F => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], ab = m(a, b), bc = m(b, c), ca = m(c, a);
          for (const t of [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]] as const) flatTri(t[0], t[1], t[2], y, colour, depth - 1);
          return;
        }
        const poly: F[] = [];
        const tri: F[] = [a, b, c], d = [da, db, dc];
        for (let e = 0; e < 3; e++) {
          const j = (e + 1) % 3, p = tri[e]!, q = tri[j]!;
          if (d[e]! >= INS) poly.push(p);
          if ((d[e]! >= INS) !== (d[j]! >= INS)) { const u = (INS - d[e]!) / (d[j]! - d[e]!); poly.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]); }
        }
        const vs = poly.map((p) => sink.v(p[0], y, p[1], 0, 1, 0, colour));
        for (let q = 1; q < vs.length - 1; q++) sink.tri(vs[0]!, vs[q]!, vs[q + 1]!);
      };
      /** A thin strip from a to b, only where it is inside the floor. */
      const strip = (a: F, b: F, w: number, y: number, colour: Color) => {
        const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), n = Math.ceil(l / 0.12);
        if (l < 1e-3) return;
        const ex = (-dz / l) * w, ez = (dx / l) * w;
        for (let i = 0; i < n; i++) {
          const p: F = [a[0] + (dx * i) / n, a[1] + (dz * i) / n], q: F = [a[0] + (dx * (i + 1)) / n, a[1] + (dz * (i + 1)) / n];
          if (sdB(p[0], p[1]) < 0.08 || sdB(q[0], q[1]) < 0.08) continue;
          const v = (e: F, s: number) => sink.v(e[0] + ex * s, y, e[1] + ez * s, 0, 1, 0, colour);
          sink.quad(v(p, -1), v(q, -1), v(q, 1), v(p, 1));
        }
      };
      for (const v of reg.cells) {
        const vx = P[v * 2]!, vz = -P[v * 2 + 1]!, m = mat(v), ang = hash(v, id + 56) * Math.PI, ca = Math.cos(ang), sa = Math.sin(ang);
        col.setHex(m.hex); line.copy(col).multiplyScalar(0.8);
        for (const q of grid.vertexQuads[v]!) {
          const c = [0, 1, 2, 3].map((j) => grid.quads[q * 4 + j]!), i = c.indexOf(v), u1 = c[(i + 1) % 4]!, u2 = c[(i + 2) % 4]!, u3 = c[(i + 3) % 4]!;
          const X = (u: number) => P[u * 2]!, Z = (u: number) => -P[u * 2 + 1]!;
          const a: F = [(vx + X(u1)) / 2, (vz + Z(u1)) / 2], b: F = [(vx + X(u3)) / 2, (vz + Z(u3)) / 2], o: F = [(vx + X(u1) + X(u2) + X(u3)) / 4, (vz + Z(u1) + Z(u2) + Z(u3)) / 4];
          const tone = lod || m.planks ? col : col.clone().multiplyScalar(1.07);
          flatTri([vx, vz], a, o, yf, col, lod === 2 ? 0 : 1); flatTri([vx, vz], o, b, yf, tone, lod === 2 ? 0 : 1);
          if (lod) continue;
          for (const [u, e] of [[u1, a], [u3, b]] as const) if (inReg.has(u) && mat(u) !== m) strip(e, o, 0.011, yf + 0.003, new Color(0xb4925c));
          // joints: planks run one way per room; tiles cross
          const pts: F[] = [[vx, vz], a, o, b];
          for (const [dx, dz] of m.planks ? [[ca, sa]] : [[ca, sa], [-sa, ca]]) {
            const pitch = m.planks ? 0.085 : 0.15, off = pts.map((p) => (p[0] - vx) * -dz! + (p[1] - vz) * dx!);
            for (let k = Math.ceil(Math.min(...off) / pitch); k * pitch < Math.max(...off); k++) {
              const hit: F[] = [];
              for (let e = 0; e < 4; e++) { const d0 = off[e]! - k * pitch, d1 = off[(e + 1) % 4]! - k * pitch, p = pts[e]!, r = pts[(e + 1) % 4]!; if (d0 < 0 !== d1 < 0) { const t = d0 / (d0 - d1); hit.push([p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * t]); } }
              if (hit.length === 2) strip(hit[0]!, hit[1]!, 0.0032, yf + 0.0016, line);
            }
          }
        }
      }
      sink.flush();
      // a planter border along stretches of the lip
      if (!lod) for (const L of loops) for (let s = 0, k = 0; s < L.len; s += 0.2, k++) {
        if (hash(id * 7 + Math.floor(k / 4), 57) > 0.17) continue;
        const p = L.at(s), x = p.x - p.nx * 0.14, z = p.z - p.nz * 0.14;
        if (!room(x, z, 0.12, 0.09) || !free(x, z, 0.03)) continue;
        pot(x, yf, z, 0.048, k + id);
        ball(x, yf + 0.062, z, pick(LEAF, k, 58), 0.05, 0.044, 0.05);
        if (hash(k, 59) < 0.5) ball(x + 0.02, yf + 0.102, z, pick(RUG, k, 60), 0.015);
      }
    }
    // lamps first (their pools are baked into everything built after them)
    for (const v of reg.cells) {
      if (reg.cells.length > 2 && hash(v, id + 71) < 0.5) continue;
      const vx = P[v * 2]!, vz = -P[v * 2 + 1]!;
      if (room(vx, vz, 0.3, 0.1)) lamps.push([vx, vz]);
    }
    for (lod = 0; lod < 3; lod++) {
    placed.length = 0;
    hull();
    for (const [x, z] of lamps) lamp(x, z);
    floor();
    for (const v of reg.cells) {
      const vx = P[v * 2]!, vz = -P[v * 2 + 1]!, k = v * 13 + id;
      if (hash(k, 70) < 0.8 && sdB(vx, vz) > 0.17) {
        const r = Math.min(0.27, sdB(vx, vz) - 0.02), col = pick(RUG, k, 71), lift = yf + 0.004 + (v % 3) * 0.0012;
        const disc = (rad: number, n: number, hex: number, y: number) => solidPart(new CircleGeometry(rad, n).rotateX(-Math.PI / 2), hex, at(vx, y, vz));
        disc(r, lod === 2 ? 5 : lod ? 7 : 20, col, lift); if (lod < 2) { disc(r * 0.62, lod ? 6 : 16, 0xf4ead0, lift + 0.0025); disc(r * 0.45, lod ? 5 : 14, col, lift + 0.005); }
      }
    }
    const heights = [0.2, 0.17, 0.22, 0.33, 0.17], widths = [0.2, 0.17, 0.16, 0.11, 0.11];
    for (const v of reg.cells) {
      const k = v * 7 + id;
      cellSpots(v).forEach(([x, z], n) => {
        if (hash(k, 40 + n) >= 0.75) return;
        const kind = Math.floor(hash(k, 20 + n) * 5);
        for (const s of [1.55, 1.2, 0.9]) {
          const w = widths[kind]! * s;
          if (!free(x, z, w * 0.85) || !room(x, z, heights[kind]! * s, w * 0.7)) continue;
          SCL = s; AX = x; AZ = z; prop(x, z, kind, k * 5 + n); SCL = 1; placed.push([x, z, w * 0.85]);
          break;
        }
      });
    }
    // residents pacing where the floor is clear
    for (const v of reg.cells) {
      const k = v * 11 + id;
      if (hash(k, 80) > 0.65) continue;
      const vx = P[v * 2]!, vz = -P[v * 2 + 1]!;
      for (let t = 0; t < 8; t++) {
        const a = (hash(k, 81) + t / 8) * 6.283, amp = 0.16 + 0.2 * hash(k, 82), off = t % 2 ? 0.12 : 0, x = vx + Math.cos(a * 1.7) * off, z = vz + Math.sin(a * 1.7) * off, dx = Math.sin(a) * amp, dz = Math.cos(a) * amp;
        if (![-1, -0.5, 0, 0.5, 1].every((f) => room(x + dx * f, z + dz * f, 0.34, 0.12) && free(x + dx * f, z + dz * f, 0.05))) continue;
        person(x, z, k, 1, 0, 0, [dx, dz, hash(k, 83) * 6.283]); placed.push([x, z, 0.1]);
        break;
      }
    }
    if (reg.f >= 3) { // buoy mast on the crown
      const my = y0 + hf(mx, mz);
      tube(mx, my - 0.02, mz, 0x6f8790, 0.009, 0.012, 0.42, 6); ball(mx, my + 0.4, mz, 0xe0705a, 0.05); lampPart(new SphereGeometry(1, lod ? 4 : 8, lod ? 2 : 5), at(mx, my + 0.47, mz, 0.022));
    }
    }
    return built;
  }

  function sync(grid: Grid, occ: Occupancy, version: number): void {
    const k = `${version}`;
    if (k === key && occ === lastOcc) return;
    key = k; lastOcc = occ;
    dispose();
    if (cacheGrid !== grid) { dropCache(); cacheGrid = grid; }
    // ---- roof regions: touching cells of the same storey count and deck height
    const base = new Map<number, number>(), reg = new Map<number, number>();
    for (let v = 0; v < grid.vertexCount; v++) {
      const f = occ.floors(v);
      if (f < 1 || grid.boundary[v]) continue;
      let bsum = 0, n = 0;
      for (const q of grid.vertexQuads[v]!) {
        const c = [0, 1, 2, 3].map((j) => grid.quads[q * 4 + j]!), sv = c.find((u) => occ.solid(u, f)), fv = c.find((u) => occ.floors(u) > 0);
        bsum += f * FLOOR_HEIGHT + (occ.relief ? occ.groundY(sv ?? fv ?? c[0]!) : 0); n++;
      }
      if (n) base.set(v, bsum / n);
    }
    const nb = (v: number) => { const out: number[] = []; for (const q of grid.vertexQuads[v]!) { const i = [0, 1, 2, 3].find((j) => grid.quads[q * 4 + j] === v)!; out.push(grid.quads[q * 4 + (i + 1) % 4]!, grid.quads[q * 4 + (i + 3) % 4]!); } return out; };
    const same = (a: number, b: number) => base.has(b) && occ.floors(a) === occ.floors(b) && Math.abs(base.get(a)! - base.get(b)!) < 0.02;
    const regions: Region[] = [];
    for (const v of base.keys()) {
      if (reg.has(v)) continue;
      const cells = [v], id = regions.length; reg.set(v, id);
      for (let i = 0; i < cells.length; i++) for (const u of nb(cells[i]!)) if (!reg.has(u) && same(cells[i]!, u)) { reg.set(u, id); cells.push(u); }
      let b = 0; for (const c of cells) b += base.get(c)!;
      const tall = new Set<number>(), hb = b / cells.length;
      for (const c of cells) for (const u of nb(c)) if (base.has(u) && base.get(u)! > hb + 0.1) tall.add(u);
      regions.push({ cells: cells.sort((a, c) => a - c), f: occ.floors(v), base: hb, tall });
    }
    const units = new Map<string, Levels>(), glassUnits: Levels[] = [], used = new Set<string>();
    for (const r of regions) {
      const sig = `${r.f}|${r.base.toFixed(3)}|${r.cells.join(',')}|${[...r.tall].sort((a, c) => a - c).join(',')}`;
      let b = cache.get(sig);
      if (!b) { b = buildRegion(grid, r, r.cells[0]!); cache.set(sig, b); }
      used.add(sig);
      if (b.glass[0].length) glassUnits.push(b.glass);
      for (const [k, l] of b.solid) units.set(`${r.cells[0]}|${k}`, l);
    }
    if (cache.size > used.size + 400) for (const [s, b] of cache) if (!used.has(s)) { for (const g of geos(b)) g.dispose(); cache.delete(s); }
    if (units.size) meshes.push(selectable([...units.values()], solid, 0));
    if (glassUnits.length) meshes.push(selectable(glassUnits, glass, 6));
    for (const s of meshes) group.add(s.mesh);
  }

  return {
    group, sync, dispose,
    /** Per frame: the glass dims toward dusk and glows warm from inside at night; each unit shows the level of detail its distance asks for, if it is in view. */
    update(camera: Camera) {
      const night = uw.uNight.value; // (the world's own day and night blend, 0 by day)
      glass.uniforms.uLight!.value = 1 - 0.5 * night; glass.uniforms.uNight!.value = night;
      solid.emissive.setRGB(1, 0.66, 0.32).multiplyScalar(night * 0.95);
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(proj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorld.clone().invert()));
      eye.setFromMatrixPosition(camera.matrixWorld);
      for (const s of meshes) select(s, eye, frustum);
    },
    get count() { return meshes.length; },
  };
}
