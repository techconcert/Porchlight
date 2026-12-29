import { Box3, BoxGeometry, BufferGeometry, CircleGeometry, Color, CylinderGeometry, Float32BufferAttribute, Frustum, Int16BufferAttribute, Int8BufferAttribute, LatheGeometry, Uint16BufferAttribute, Uint8BufferAttribute, Vector2, type Camera, FrontSide, DoubleSide, Group, Matrix4, MeshLambertMaterial, ShaderMaterial, SphereGeometry, UniformsLib, UniformsUtils, Vector3, type Scene } from 'three';
import { quantise } from './quant';
import type { Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { FLOOR_HEIGHT } from '../config';
import { theme } from '../theme';
import { uw } from './underwater';
import { GLASS_FRAG, GLASS_VERT } from './glass';
import { vaultHeight } from './vault';
import { standIn } from './standins';
import { onWall, type Ring } from './shellparts';
import { planSteps, roofRegions, SEG_EPS, SP, type Loop, type LoopPoint, type Plan, type PV, type Region } from './region';
import { createChunks, Pool, windowOf, type Piece, type Win } from './chunks';
import { squaresOf } from './squares';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PART, SEAT_H } from '../theme/people';
import { Builder, col } from '../theme/geo';
/** What a window of a region is made of: hulls and rooms, the pacing residents (the only ones with a walk to carry), the glass. */
export interface Built { solid: BufferGeometry[]; walk: BufferGeometry[]; glass: BufferGeometry[] }
/** A region planned: its vault field, its outline, the hull's points and the lamps, found once for all its windows. */
export interface Planned { reg: Region; plan: Plan; loops: Loop[]; squares: Map<string, number>; lamps: [number, number][] | null; rings: Map<string, Ring[]> }

/**
 * Glass vault habitats (R14; Kelp Hollow): every habitat is one smooth pressure hull capped by clear acrylic. Hulls of the same height that touch share ONE hull and ONE vault over the whole roof region. The vault's shape is
 * the solution of a membrane equation over the footprint (render/vault.ts): a circle gives a dome, a strip an elliptical barrel, any outline a smooth vault with no creases, with a vertical tangent at the rim. The same
 * outline, as smooth closed loops, carries the hull wall (skirt, plate courses, rim band, portholes; the kit only adds the hatches). Under the glass: rooms with their own floors and rugs, furniture, plants, lamps and residents,
 * some pacing about (animated in the vertex shader). Hulls and rooms, the pacing residents and the glass are one mesh each (render/chunks.ts): a region is built square by square and level by level, and each square shows the level its distance asks for.
 */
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
const COUCH = [0xe0705a, 0x3f9aa0, 0xd9a24a, 0x8d7bc4], LEAF = [0x2f8a68, 0x4aa56a, 0x3b7f5a], SHIRT = [0xe0705a, 0x3f9aa0, 0xd9a24a, 0x8d7bc4, 0xf0e6c8, 0x5a7fc4];

/** The vault's plan: the rim sits INSET inside an open wall line and on the line itself against a taller neighbour; SP is the sample lattice; BANDS are extra contour cuts near the rim, where the glass is steep. */
const INSET = 0.045, FLOOR_UP = 0.05, NEAR = 10, MID = 40;
/** A town over the triangle budget pulls in the middle ring only, so what is close stays as it is and only the back of the town takes the far level sooner; the last step, for towns far past any ordinary one, pulls the near ring too (#247). */
const RINGS: [near: number, mid: number][] = [[1, 1], [1, 0.75], [1, 0.62], [1, 0.5], [0.7, 0.45], [0, 0.35]];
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

/** The attributes of the solid material in small types: the town holds millions of vertices (anchor / 64, pace / 8, glow / 2, all normalised). */
function pack(g: BufferGeometry, nrm: ArrayLike<number>, col: ArrayLike<number>, an: ArrayLike<number> | null, pc: ArrayLike<number> | null, gl: ArrayLike<number>): void {
  g.setAttribute('normal', new Int8BufferAttribute(quantise(Int8Array, nrm, 127), 3, true));
  g.setAttribute('color', new Uint16BufferAttribute(quantise(Uint16Array, col, 65535, 0, 1), 3, true));
  if (an) g.setAttribute('aAnchor', new Int16BufferAttribute(quantise(Int16Array, an, 32767 / 64), 3, true));
  if (pc) g.setAttribute('aPace', new Int16BufferAttribute(quantise(Int16Array, pc, 32767 / 8), 4, true));
  g.setAttribute('aGlow', new Uint8BufferAttribute(quantise(Uint8Array, gl, 127.5, -Infinity, 2), 1, true));
}

/** A triangle in one point, packed like the real hulls and rooms (or, `walk`, like the pacing residents). */
function onePoint(walk: boolean): BufferGeometry {
  const g = new BufferGeometry(), z = new Float32Array(9);
  g.setAttribute('position', new Float32BufferAttribute(z, 3));
  pack(g, z, z, walk ? z : null, walk ? new Float32Array(12) : null, new Float32Array(3));
  g.setIndex([0, 1, 2]);
  return g;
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
    // (no arrays made here: this runs for every triangle of a packed town)
    const ux = b.p[0]! - a.p[0]!, uy = b.p[1]! - a.p[1]!, uz = b.p[2]! - a.p[2]!, wx = c.p[0]! - a.p[0]!, wy = c.p[1]! - a.p[1]!, wz = c.p[2]! - a.p[2]!;
    const d = (uy * wz - uz * wy) * (a.n[0]! + b.n[0]! + c.n[0]!) + (uz * wx - ux * wz) * (a.n[1]! + b.n[1]! + c.n[1]!) + (ux * wy - uy * wx) * (a.n[2]! + b.n[2]! + c.n[2]!);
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
    pack(g, this.n, this.c, null, null, this.g);
    g.setIndex(this.ix);
    this.push(g);
    this.p = []; this.n = []; this.c = []; this.g = []; this.ix = []; this.gen++;
  }
}

/** How far a lamp's pool of light reaches on the furniture round it. */
const POOL = 0.6;

/**
 * The points that may lie within `r` of (x, z): those of the 3x3 cells of side `r` round it. A packed town is one
 * region with hundreds of lamps, and testing every vertex against every lamp froze the game for seconds (#252).
 * The index is made at the first question, so the list is filled first.
 */
export function buckets(points: readonly [number, number][], r: number): (x: number, z: number) => readonly [number, number][] {
  const near = new Map<number, [number, number][]>(), at = (i: number, j: number) => i * 100_003 + j, none: [number, number][] = [];
  let made = false;
  return (x, z) => {
    if (!made) {
      made = true;
      for (const p of points) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const k = at(Math.floor(p[0] / r) + i, Math.floor(p[1] / r) + j), l = near.get(k);
        if (l) l.push(p); else near.set(k, [p]);
      }
    }
    return near.get(at(Math.floor(x / r), Math.floor(z / r))) ?? none;
  };
}

/**
 * A region planned and cut into squares: each square with a hash of what its geometry comes from (the outline points and vault field there, the cells in and round it, the taller walls), so a square that an edit did
 * not reach is not built again.
 */
export function* planRegionOf(grid: Grid, r: Region): Generator<void, Planned | null> {
  const plan = yield* planSteps(grid, r, INSET);
  if (plan.uMax <= 0.004) return null;
  yield* plan.prepare();
  const squares = yield* squaresOf(grid, r, plan, plan.loops());
  return { reg: r, plan, loops: plan.loops(), squares, lamps: null, rings: new Map() };
}

/** The builder of a dome view on its own (tests). */
export const habitats = (scene: Scene) => createDomeView(scene).buildRegion;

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
  /** Somebody at home, built once per variant, pose and detail level: the village's resident figure, with how far each vertex swings as they walk. */
  const folk = new Map<string, { g: BufferGeometry; colours: ArrayLike<number>; limbs: Float32Array }>();
  const resident = (seed: number, lod: number, sit: boolean) => {
    const id = `${seed}:${lod}:${sit}`;
    let f = folk.get(id);
    if (!f) {
      const b = new Builder();
      rules.resident(b, 'adult', 0, 0, 0, lod, seed, col(SHIRT[seed % SHIRT.length]!), sit && 'sit');
      const g = b.geometry(), rig = g.getAttribute('aRig')!, colours = g.getAttribute('color')!.array;
      const limbs = Float32Array.from({ length: rig.count }, (_, i) => (rig.getX(i) === PART.LEG ? rig.getY(i) : rig.getX(i) === PART.ARM ? -0.6 * rig.getY(i) : 0));
      g.deleteAttribute('aRig');
      folk.set(id, (f = { g, colours, limbs }));
    }
    return f;
  };
  const pools = [new Pool(solid, 0), new Pool(solid, 0), new Pool(glass, 6)];
  for (const p of pools) group.add(p.mesh);
  const chunks = createChunks(pools, NEAR, MID, RINGS);
  let key = '', lastOcc: Occupancy | null = null, cacheGrid: Grid | null = null;
  /** Plans by region signature (cells, floors, base height, taller neighbours): an edit elsewhere in the town plans only the regions it touched. */
  const cache = new Map<string, Planned | null>();
  const dispose = () => { chunks.clear(); key = ''; lastOcc = null; };
  const frustum = new Frustum(), proj = new Matrix4(), eye = new Vector3();

  /**
   * One level of detail of what a roof region has inside a window: the vault, its flashing, floor, furniture and residents. Plan coordinates are (x, z) with z = -grid y. A thing belongs to the window of the cell or
   * the point of the outline it stands at, so windows that tile the plane give the whole region once. The layout (what fits where) is worked out for the cells round the window too, so it is the same in every window.
   */
  function buildRegion(grid: Grid, at_: Planned, lod: 0 | 1 | 2, win: Win): Built {
    const { reg, plan } = at_, id = reg.cells[0]!, P = grid.positions;
    const built: Built = { solid: [], walk: [], glass: [] };
    const push = (g: BufferGeometry) => { (g.getAttribute('aPace') ? built.walk : built.solid).push(g); };
    const here = (v: number) => win.has(P[v * 2]!, -P[v * 2 + 1]!);
    /** Cells whose things can matter to the window's (props of neighbouring cells keep clear of each other). */
    const round = reg.cells.filter((v) => P[v * 2]! >= win.x0 - 2 && P[v * 2]! < win.x1 + 2 && -P[v * 2 + 1]! >= win.z0 - 2 && -P[v * 2 + 1]! < win.z1 + 2);
    let inReg: Set<number> | null = null;
    const inRegion = (v: number) => (inReg ??= new Set(reg.cells)).has(v);
    /** Off: the layout goes on, nothing is drawn. */
    let on = true;
    const lamps: [number, number][] = [], lampsNear = buckets(lamps, POOL);
    let SCL = 1, AX = 0, AZ = 0; // (props are drawn round their own anchor, then scaled up by SCL so they read from above)
    const { segs, read, sdB, nodeU, uMax, mx, mz, bands } = plan;
    const zMax = Math.sqrt(2 * uMax), y0 = reg.base + 0.012, yf = y0 + FLOOR_UP;
    const hf = (x: number, z: number) => vaultHeight(Math.sqrt(Math.max(0, 2 * read(nodeU, x, z))), zMax)[0];
    const normalAt = (x: number, z: number, rim: boolean): [number, number, number] => {
      const e = SP, ux = (read(nodeU, x + e, z) - read(nodeU, x - e, z)) / (2 * e), uz = (read(nodeU, x, z + e) - read(nodeU, x, z - e)) / (2 * e);
      const q = rim ? 0 : Math.sqrt(Math.max(0, 2 * read(nodeU, x, z))), dh = vaultHeight(q, zMax)[1], nx = -dh * ux, ny = Math.max(q, 0.012), nz = -dh * uz, l = Math.hypot(nx, ny, nz) || 1;
      return [nx / l, ny / l, nz / l];
    };
    const geo = (pos: number[], nrm: number[]) => { const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new Float32BufferAttribute(nrm, 3)); return g; };
    /** Vertex colours plus the walk and glow attributes of the solid material (the night glow is strongest in a pool round each lamp). */
    const dress = (g: BufferGeometry, hex: number | ArrayLike<number>, anchor?: [number, number, number], pace?: [number, number, number, number], lit?: number, limbs?: Float32Array) => {
      const p = g.getAttribute('position'), n = p.count, col = new Float32Array(n * 3), an = pace ? new Float32Array(n * 3) : null, pc = pace ? new Float32Array(n * 4) : null, gl = new Float32Array(n);
      if (typeof hex === 'number') { const c = new Color(hex); for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3); } else col.set(hex);
      for (let i = 0; i < n; i++) {
        if (anchor) an?.set(anchor, i * 3);
        if (pace) pc!.set(pace, i * 4);
        if (limbs && pc) pc[i * 4 + 3] = limbs[i]!;
        let pool = 0;
        const x = p.getX(i) + (anchor?.[0] ?? 0), z = p.getZ(i) + (anchor?.[2] ?? 0);
        for (const [lx, lz] of lampsNear(x, z)) { const d = Math.hypot(x - lx, z - lz); if (d < POOL) pool = Math.max(pool, (1 - d / POOL) ** 1.5); }
        gl[i] = lit ?? 0.3 + 0.85 * pool;
      }
      pack(g, g.getAttribute('normal').array, col, an, pc, gl);
      return g;
    };
    /** Everything solid is indexed (shared vertices are stored once). */
    const flat = (g: BufferGeometry) => { g.deleteAttribute('uv'); if (!g.index) g.setIndex([...Array(g.getAttribute('position').count).keys()]); return g; };
    const at = (x: number, y: number, z: number, sx = 1, sy = sx, sz = sx, ry = 0) => new Matrix4().makeRotationY(ry).setPosition(x, y, z).multiply(new Matrix4().makeScale(sx, sy, sz));
    const solidPart = (g: BufferGeometry, hex: number, m?: Matrix4) => {
      if (!on) return;
      const f = flat(g); if (m) f.applyMatrix4(m);
      if (SCL !== 1) { f.translate(-AX, -yf, -AZ); f.scale(SCL, SCL, SCL); f.translate(AX, yf, AZ); }
      push(dress(f, hex));
    };
    const lampPart = (g: BufferGeometry, m: Matrix4) => { if (!on) return; const f = flat(g); f.applyMatrix4(m); push(dress(f, rules.lamp, undefined, undefined, 1.9)); };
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
      const q = GLASS_LOD[lod]!;
      bands(q.sp, q.bands, (a, b, c) => { vert(a); vert(b); vert(c); }, undefined, win);
      if (ix.length) {
        const g = geo(gp, gn);
        g.setAttribute('aRib', new Float32BufferAttribute(gr, 1));
        g.setIndex(ix);
        built.glass.push(g);
      }
    }
    const loops = at_.loops;
    const tallSegs = segs.filter((q) => q[4] === 0);
    const nearTall = (x: number, z: number) => tallSegs.some((q) => { const dx = q[2]! - q[0]!, dz = q[3]! - q[1]!, t = Math.max(0, Math.min(1, ((x - q[0]!) * dx + (z - q[1]!) * dz) / (dx * dx + dz * dz + SEG_EPS))); return Math.hypot(x - q[0]! - dx * t, z - q[1]! - dz * t) < 0.09; });
    // ---- furniture: the glass above a point must clear the prop with a hand to spare
    const room = (x: number, z: number, h: number, m: number) => sdB(x, z) >= m && y0 + hf(x, z) >= yf + h + 0.04;
    const placed: [number, number, number][] = [];
    const free = (x: number, z: number, r: number) => placed.every(([px, pz, pr]) => Math.hypot(x - px, z - pz) >= r + pr);
    const pick = <T,>(a: T[], k: number, salt: number): T => a[Math.floor(hash(k, salt) * a.length)]!;
    /** A sphere or ellipsoid: rounder the bigger it is up close; far off, the smallest are left out. */
    const ball = (x: number, y: number, z: number, hex: number, sx: number, sy = sx, sz = sx, ry = 0) => {
      const r = Math.max(sx, sy, sz) * SCL;
      if (!on || (lod === 2 && r < 0.045)) return;
      const [w, h] = lod === 2 ? [4, 2] : lod ? (r < 0.03 ? [4, 3] : [5, 3]) : r >= 0.09 ? [12, 8] : r >= 0.04 ? [9, 6] : [6, 4];
      solidPart(new SphereGeometry(1, w, h), hex, at(x, y, z, sx, sy, sz, ry));
    };
    const tube = (x: number, y: number, z: number, hex: number, r0: number, r1: number, h: number, n = 6, open = true) => {
      if (!on) return; // (never left out, however far: every tube here holds something up)
      solidPart(new CylinderGeometry(r0, r1, h, lod === 2 ? 3 : lod ? Math.min(n, 4) : Math.max(8, n + 4), 1, open), hex, at(x, y + h / 2, z));
    };
    /** A rounded box of half size (sx, sy, sz): cushions, mattresses, feet. */
    const pad = (x: number, y: number, z: number, hex: number, sx: number, sy: number, sz: number, ry: number) => on && solidPart(lod === 2 ? new BoxGeometry(1.8, 1.8, 1.8) : padGeo(lod ? 6 : 12, lod ? 4 : 8, 0.42), hex, at(x, y, z, sx, sy, sz, ry));
    /** A turned piece from a profile of [radius, height] (pots, table, stools, lamp foot, a coat). */
    const turned = (profile: [number, number][], n: number) => {
      let q = profile;
      if (lod === 2) { let w = 0; profile.forEach((p, i) => { if (p[0] > profile[w]![0]) w = i; }); q = [profile[1] ?? profile[0]!, profile[w]!, profile[profile.length - 1]!]; }
      return new LatheGeometry(q.map(([r, h]) => new Vector2(r, h)), lod === 2 ? 4 : lod ? 5 : n);
    };
    const lathe = (x: number, y: number, z: number, hex: number, profile: [number, number][], n = 14) => on && solidPart(turned(profile, n), hex, at(x, y, z));
    const pot = (x: number, y: number, z: number, size: number, k: number) => lathe(x, y, z, pick(POT_HEX, k, 31), pick(POTS, k, 32).map(([r, h]): [number, number] => [r * size, h * size]));
    /** A resident at (x, z) facing `ry`: standing, seated with the seat `seat` above the floor, or pacing (`walk`: the anchor's reach and phase). */
    const person = (x: number, z: number, k: number, size: number, seat: number, ry: number, walk?: [number, number, number]) => {
      if (!on) return;
      const s = size * 0.9, y = seat ? seat - SEAT_H * s : 0, m = walk ? at(0, 0, 0, s) : at(x, yf + y, z, s, s, s, ry);
      const pace = walk && ([walk[0], walk[1], walk[2], 0] as [number, number, number, number]), anchor: [number, number, number] | undefined = walk && [x, yf, z];
      if (lod === 2) { // too small to tell apart: a body and a head
        const stub = (g: BufferGeometry, hex: number, h: number) => { const f = flat(g); f.translate(0, h, 0); f.applyMatrix4(m); push(dress(f, hex, anchor, pace)); };
        stub(new CylinderGeometry(0.035, 0.055, 0.23, 4, 1, true), pick(SHIRT, k, 61), 0.115);
        stub(new SphereGeometry(0.066, 4, 2), 0xc98a62, 0.3);
        return;
      }
      const fig = resident(1 + Math.floor(hash(k, 62) * 8), lod + 1, !!seat), g = fig.g.clone();
      g.applyMatrix4(m);
      push(dress(g, fig.colours, anchor, pace, undefined, walk && fig.limbs));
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
        if (hash(k, 5) < 0.75) person(lx(0.175, 0), lz(0.175, 0), k, 0.85, 0.078, a - Math.PI / 2);
      } else if (kind === 1) { // a couch with rolled arms, seat and back cushions
        pad(x, yf + 0.04, z, c, 0.155, 0.032, 0.082, a); pad(lx(0, -0.062), yf + 0.09, lz(0, -0.062), c, 0.15, 0.07, 0.03, a);
        const soft = new Color(c).lerp(new Color(0xffffff), 0.12).getHex();
        for (const s of [-1, 1]) {
          pad(lx(0.148 * s, 0), yf + 0.062, lz(0.148 * s, 0), c, 0.03, 0.052, 0.086, a);
          pad(lx(0.06 * s, 0.01), yf + 0.072, lz(0.06 * s, 0.01), soft, 0.058, 0.02, 0.062, a);
          if (lod === 0) for (const w of [-0.06, 0.06]) tube(lx(0.13 * s, w), yf, lz(0.13 * s, w), 0x8a6a4a, 0.012, 0.009, 0.014, 4);
        }
        pad(lx(-0.085, -0.022), yf + 0.115, lz(-0.085, -0.022), 0xf4ead0, 0.038, 0.034, 0.018, a + 0.25);
        if (hash(k, 7) < 0.6) person(lx(0.04, 0.01), lz(0.04, 0.01), k, 0.85, 0.072, a);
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
          const frond = (r: number, y: number, len: number, wide: number, droop: number) => on && solidPart(new SphereGeometry(1, lod === 2 ? 4 : lod ? 5 : 8, lod === 2 ? 2 : lod ? 3 : 5), leaf, at(x + Math.cos(t) * r, yf + y, z - Math.sin(t) * r, 1, 1, 1, t).multiply(new Matrix4().makeRotationZ(-droop)).multiply(new Matrix4().makeScale(len, 0.011, wide)));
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
      on = win.has(x, z);
      lathe(x, yf, z, 0x6f8790, [[0, 0], [0.042, 0], [0.04, 0.008], [0.015, 0.018], [0.008, 0.04], [0.007, 0.215], [0.02, 0.222]], 10);
      lampPart(new SphereGeometry(1, lod === 2 ? 4 : lod ? 5 : 12, lod === 2 ? 2 : lod ? 3 : 8), at(x, yf + 0.252, z, 0.045, 0.04, 0.045));
      if (lod === 0) lathe(x, yf, z, 0x4f7480, [[0.05, 0.27], [0.036, 0.29], [0.012, 0.3], [0, 0.308]], 12);
      placed.push([x, z, 0.04]);
      on = true;
    };
    const cellSpots = (v: number): [number, number][] => grid.vertexQuads[v]!.map((q) => {
      const c = [0, 1, 2, 3].map((j) => grid.quads[q * 4 + j]!), vx = P[v * 2]!, vz = -P[v * 2 + 1]!;
      return [(vx + c.reduce((s, u) => s + P[u * 2]!, 0) / 4) / 2, (vz - c.reduce((s, u) => s + P[u * 2 + 1]!, 0) / 4) / 2];
    });
    /** The hull: a flared skirt into the seabed, one swollen plate course per deck with a rounded ring between decks, a rim band holding the glass, seams, rivets and ringed portholes. */
    function hull(): void {
      const H = reg.f * FLOOR_HEIGHT, G = reg.base - H, paint = new Color(PAINT[Math.floor(hash(id, 17) * PAINT.length)]!), c = new Color(), moss = new Color(0x53705a);
      const trim = new Color(0xc3c9c2), brass = new Color(0xa29476), gasket = new Color(0x34454c), seam = paint.clone().multiplyScalar(0.72), foot = new Color(0x58696f);
      const sink = new Sink(push);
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
      const sample = (L: Loop): Ring[] => {
        const q = HULL_LOD[lod]!, out = [{ ...L.at(0), s: 0 }], cos = Math.cos(q.turn);
        for (let s = 0.03, last = 0; s < L.len - 0.02; s += 0.03) {
          const p = L.at(s), o = out[out.length - 1]!;
          if (s - last >= q.len || p.nx * o.nx + p.nz * o.nz < cos) { out.push({ ...p, s }); last = s; }
        }
        return out.length >= 6 ? out : Array.from({ length: 8 }, (_, i) => ({ ...L.at((i / 8) * L.len), s: (i / 8) * L.len }));
      };
      loops.forEach((L, li) => {
        const key = `${li},${lod}`;
        let all = at_.rings.get(key);
        if (!all) at_.rings.set(key, (all = sample(L)));
        // the steps of the ring that start in the window, and the points at their ends
        const steps: number[] = [];
        all.forEach((p, i) => { if (win.has(p.x, p.z)) steps.push(i); });
        const at2 = new Map<number, number>(), ring: LoopPoint[] = [];
        const end = (i: number) => { let k = at2.get(i); if (k === undefined) { at2.set(i, (k = ring.length)); ring.push(all![i]!); } return k; };
        const spans = steps.map((i) => [end(i), end((i + 1) % all!.length)] as const), ledge = ring.map((p) => nearTall(p.x, p.z));
        for (const band of course) {
          if (!spans.length) break;
          const R = band.rows, nr = R.map((_r, k): [number, number] => { const a = R[Math.max(0, k - 1)]!, b = R[Math.min(R.length - 1, k + 1)]!, dO = b[0] - a[0], dY = b[1] - a[1], l = Math.hypot(dO, dY) || 1; return [dY / l, -dO / l]; });
          const vs = R.map(([o, y], k) => ring.map((p, e) => {
            const oo = o + (ledge[e] && y > T - 0.05 && o > -0.02 ? 0.05 : 0), x = p.x + p.nx * oo, z = p.z + p.nz * oo;
            return sink.v(x, G + y, z, p.nx * nr[k]![0], nr[k]![1], p.nz * nr[k]![0], tint(band.col, x, G + y, z));
          }));
          for (const [i, j] of spans) for (let k = 0; k < R.length - 1; k++) sink.quad(vs[k]![i]!, vs[k]![j]!, vs[k + 1]![j]!, vs[k + 1]![i]!);
        }
        // portholes at even spacing, a riveted seam midway between each pair
        const cnt = Math.max(1, Math.floor(L.len / 0.56)), gap = L.len / cnt;
        for (let k = 0; k < cnt; k++) {
          const p = L.at((k + 0.5) * gap), q = L.at((k + 0.5) * gap - 0.09), r = L.at((k + 0.5) * gap + 0.09), flat = q.nx * r.nx + q.nz * r.nz > 0.9 && !nearTall(p.x, p.z);
          if (flat && win.has(p.x, p.z)) for (let f = 0; f < reg.f; f++) porthole(sink, onWall(all!, L, (k + 0.5) * gap, PORT_R * 1.5), G + f * FLOOR_HEIGHT + (f ? 0.5 : 0.56) * FLOOR_HEIGHT, f, trim, gasket);
          if (lod) continue;
          const m = L.at(k * gap), rows: Row[] = [];
          if (!win.has(m.x, m.z)) continue;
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
          on = win.has(p.x, p.z);
          for (const w of [-0.045, 0.045]) solidPart(new CylinderGeometry(0.007, 0.007, H, 5, 1, true), 0xa9b4b4, at(p.x + p.nx * o + tx * w, G + H / 2, p.z + p.nz * o + tz * w));
          for (let y = 0.12; y < H; y += 0.13) solidPart(new CylinderGeometry(0.005, 0.005, 0.09, 4, 1, true).rotateZ(Math.PI / 2), 0xa9b4b4, at(p.x + p.nx * o, G + y, p.z + p.nz * o, 1, 1, 1, Math.atan2(-tz, tx)));
          on = true;
        }
        // reef growth where the skirt meets the sand
        if (!lod) for (let s = 0.4, k = 0; s < L.len; s += 0.9, k++) {
          const p = L.at(s), h = hash(id * 31 + k, 93);
          if (h > 0.55 || !win.has(p.x, p.z)) continue;
          const x = p.x + p.nx * 0.12, z = p.z + p.nz * 0.12, tx = -p.nz, tz = p.nx;
          if (h < 0.2) { for (let i = 0; i < 3; i++) ball(x + tx * (i - 1) * 0.04, G + 0.03 + (i === 1 ? 0.025 : 0), z + tz * (i - 1) * 0.04, 0xc77466, 0.028, 0.042, 0.028, 0); }
          else if (h < 0.38) ball(x, G + 0.02, z, 0xc2a262, 0.065, 0.045, 0.055, h * 30);
          else for (let i = 0; i < 4; i++) ball(x + tx * (i - 1.5) * 0.028, G + 0.07 + (i % 2) * 0.04, z + tz * (i - 1.5) * 0.028, pick(LEAF, k + i, 94), 0.012, 0.085 + (i % 2) * 0.035, 0.012);
        }
      });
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
      const sink = new Sink(push), mat = (v: number) => FLOOR[Math.floor(hash(v, id + 55) * FLOOR.length)]!, col = new Color(), line = new Color();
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
      for (const v of round) {
        if (!here(v)) continue;
        const vx = P[v * 2]!, vz = -P[v * 2 + 1]!, m = mat(v), ang = hash(v, id + 56) * Math.PI, ca = Math.cos(ang), sa = Math.sin(ang);
        col.setHex(m.hex); line.copy(col).multiplyScalar(0.8);
        for (const q of grid.vertexQuads[v]!) {
          const c = [0, 1, 2, 3].map((j) => grid.quads[q * 4 + j]!), i = c.indexOf(v), u1 = c[(i + 1) % 4]!, u2 = c[(i + 2) % 4]!, u3 = c[(i + 3) % 4]!;
          const X = (u: number) => P[u * 2]!, Z = (u: number) => -P[u * 2 + 1]!;
          const a: F = [(vx + X(u1)) / 2, (vz + Z(u1)) / 2], b: F = [(vx + X(u3)) / 2, (vz + Z(u3)) / 2], o: F = [(vx + X(u1) + X(u2) + X(u3)) / 4, (vz + Z(u1) + Z(u2) + Z(u3)) / 4];
          const tone = lod || m.planks ? col : col.clone().multiplyScalar(1.07);
          flatTri([vx, vz], a, o, yf, col, lod === 2 ? 0 : 1); flatTri([vx, vz], o, b, yf, tone, lod === 2 ? 0 : 1);
          if (lod) continue;
          for (const [u, e] of [[u1, a], [u3, b]] as const) if (inRegion(u) && mat(u) !== m) strip(e, o, 0.011, yf + 0.003, new Color(0xb4925c));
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
        if (!win.has(x, z) || !room(x, z, 0.12, 0.09) || !free(x, z, 0.03)) continue;
        pot(x, yf, z, 0.048, k + id);
        ball(x, yf + 0.062, z, pick(LEAF, k, 58), 0.05, 0.044, 0.05);
        if (hash(k, 59) < 0.5) ball(x + 0.02, yf + 0.102, z, pick(RUG, k, 60), 0.015);
      }
    }
    // lamps first (their pools are baked into everything built after them)
    if (!at_.lamps) {
      at_.lamps = [];
      for (const v of reg.cells) {
        if (reg.cells.length > 2 && hash(v, id + 71) < 0.5) continue;
        const vx = P[v * 2]!, vz = -P[v * 2 + 1]!;
        if (room(vx, vz, 0.3, 0.1)) at_.lamps.push([vx, vz]);
      }
    }
    for (const l of at_.lamps) if (l[0] >= win.x0 - 2 && l[0] < win.x1 + 2 && l[1] >= win.z0 - 2 && l[1] < win.z1 + 2) lamps.push(l);
    hull();
    for (const [x, z] of lamps) lamp(x, z);
    floor();
    for (const v of round) {
      if (!here(v)) continue;
      const vx = P[v * 2]!, vz = -P[v * 2 + 1]!, k = v * 13 + id;
      if (hash(k, 70) < 0.8 && sdB(vx, vz) > 0.17) {
        const r = Math.min(0.27, sdB(vx, vz) - 0.02), col = pick(RUG, k, 71), lift = yf + 0.004 + (v % 3) * 0.0012;
        const disc = (rad: number, n: number, hex: number, y: number) => solidPart(new CircleGeometry(rad, n).rotateX(-Math.PI / 2), hex, at(vx, y, vz));
        disc(r, lod === 2 ? 5 : lod ? 7 : 20, col, lift); if (lod < 2) { disc(r * 0.62, lod ? 6 : 16, 0xf4ead0, lift + 0.0025); disc(r * 0.45, lod ? 5 : 14, col, lift + 0.005); }
      }
    }
    const heights = [0.2, 0.17, 0.22, 0.33, 0.17], widths = [0.2, 0.17, 0.16, 0.11, 0.11];
    for (const v of round) {
      const k = v * 7 + id;
      on = here(v);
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
    for (const v of round) {
      on = here(v);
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
    on = win.has(mx, mz);
    if (reg.f >= 3) { // buoy mast on the crown
      const my = y0 + hf(mx, mz);
      tube(mx, my - 0.02, mz, 0x6f8790, 0.009, 0.012, 0.42, 6); ball(mx, my + 0.4, mz, 0xe0705a, 0.05); lampPart(new SphereGeometry(1, lod ? 4 : 8, lod ? 2 : 5), at(mx, my + 0.47, mz, 0.022));
    }
    return built;
  }

  /** The pieces of the town as it stands: each region cut into its squares. */
  function* pieces(grid: Grid, regions: Region[]): Generator<void, Piece[]> {
    const out: Piece[] = [], used = new Set<string>();
    for (const r of regions) {
      const sig = `${r.f}|${r.base.toFixed(3)}|${r.cells.join(',')}|${[...r.tall].sort((a, c) => a - c).join(',')}`;
      let a = cache.get(sig);
      if (a === undefined) {
        a = yield* planRegionOf(grid, r);
        cache.set(sig, a);
        yield;
      }
      used.add(sig);
      if (!a) continue;
      for (const [sq, h] of a.squares) out.push(piece(grid, a, sq, h));
    }
    for (const s of cache.keys()) if (!used.has(s)) cache.delete(s);
    return out;
  }

  function piece(grid: Grid, a: Planned, sq: string, h: number): Piece {
    const [i, j] = sq.split(',').map(Number) as [number, number], win = windowOf(i, j), { reg } = a;
    const box = new Box3(new Vector3(win.x0 - 0.4, reg.base - reg.f * FLOOR_HEIGHT - 0.4, win.z0 - 0.4), new Vector3(win.x1 + 0.4, reg.base + 1.9, win.z1 + 0.4));
    return {
      id: `${reg.cells[0]}|${sq}`,
      sig: `${reg.f}|${reg.base.toFixed(3)}|${h}`,
      box,
      build: (lod) => {
        const b = buildRegion(grid, a, lod, win);
        return [b.solid, b.walk, b.glass].map((l) => (l.length ? mergeGeometries(l, false) : null));
      },
    };
  }

  function sync(grid: Grid, occ: Occupancy, version: number): void {
    const k = `${version}`;
    if (k === key && occ === lastOcc) return;
    key = k; lastOcc = occ;
    if (cacheGrid !== grid) { chunks.clear(); cache.clear(); cacheGrid = grid; }
    chunks.set(pieces(grid, roofRegions(grid, occ)));
  }

  return {
    standIns: () => [standIn(solid, onePoint(false), false, true), standIn(solid, onePoint(true), false, true), standIn(glass, { position: 3, normal: 3, aRib: 1 })],
    group, sync, dispose, buildRegion,
    /** Per frame: the glass dims toward dusk and glows warm from inside at night; what an edit changed is built a little at a time, and each square shows the level of detail its distance asks for, if it is in view. */
    update(camera: Camera, allow: number) {
      const night = uw.uNight.value; // (the world's own day and night blend, 0 by day)
      glass.uniforms.uLight!.value = 1 - 0.5 * night; glass.uniforms.uNight!.value = night;
      solid.emissive.setRGB(1, 0.66, 0.32).multiplyScalar(night * 0.95);
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(proj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorld.clone().invert()));
      eye.setFromMatrixPosition(camera.matrixWorld);
      chunks.update(eye, frustum, allow);
    },
    get triangles() { return chunks.triangles; },
  };
}
