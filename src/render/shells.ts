/**
 * Shell buildings (R14; Red Dust and Palm Oasis), the Kelp Hollow recipe for any material: every block of touching cells of one height is ONE shell, its wall swept along the real outline and its roof built over the same
 * footprint (render/region.ts), so bent and joined buildings have no creases or gaps. The world's `ShellKit` (theme data and geometry) paints each region; this file owns the materials, the three
 * levels of detail (same model, fewer segments) and picking. A region is painted square by square and level by level, into one mesh per material (render/chunks.ts).
 */
import { quantise } from './quant';
import { BackSide, Box3, BufferAttribute, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Frustum, Group, Int16BufferAttribute, Int8BufferAttribute, Matrix3, Matrix4, Mesh, MeshBasicMaterial, MeshDepthMaterial, MeshPhongMaterial, type Material, ShaderMaterial, Uint16BufferAttribute, Uint8BufferAttribute, UniformsLib, UniformsUtils, Vector3, type Camera, type Scene } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Grid } from '../grid/grid';
import { band, deck, ringOf, skin, vaultOf } from './shellparts';
import type { Occupancy } from '../grid/occupancy';
import { FLOOR_HEIGHT } from '../config';
import { theme } from '../theme';
import { standIn } from './standins';
import { planSteps, roofRegions, type Loop, type Plan, type Region } from './region';
import { createChunks, mix, Pool, SHELL_SQ, squareKey, windowOf, type Piece, type Win } from './chunks';
import { squaresOf } from './squares';
import { withPools } from './pools';
import { GLASS_FRAG, GLASS_VERT } from './glass';

/** Surface codes of the shell material (`aS.w`). */
export const SMAT = { plain: 0, metal: 1, mud: 2, solar: 3, cloth: 4, dome: 5 } as const;

export type RGB3 = [number, number, number];
export type Tint = Color | RGB3 | number;

/** Surface coordinates of a vertex: the material, `gores` seams round one turn of `phase` (stored as a point on the unit circle, so it wraps without a jump) and the ring coordinate `q` (whole numbers are seams). */
export interface Surf { mat?: number; gores?: number; phase?: number; q?: number; glow?: number }
const surf = (o: Surf): number[] => { const a = (o.phase ?? 0) * Math.PI * 2; return [Math.cos(a), Math.sin(a), (o.q ?? 0.5) / 64, ((o.mat ?? 0) + 8 * Math.min(120, o.gores ?? 0)) / 1024]; };
export interface SV { p: number[]; n: number[]; c: number[]; s: number[]; g: number; key?: number; i?: number }

const tmp = new Color();
const rgb = (t: Tint): RGB3 => (typeof t === 'number' ? (tmp.setHex(t), [tmp.r, tmp.g, tmp.b]) : Array.isArray(t) ? t : [t.r, t.g, t.b]);

/** Indexed triangles with vertex colour, surface coordinates and night glow; every triangle is wound to agree with its normals. */
export class Sink {
  p: number[] = []; n: number[] = []; c: number[] = []; s: number[] = []; g: number[] = []; ix: number[] = []; private gen = 1;
  /** Only what lies in this window is kept (none: everything): a triangle by its middle, a placed thing (`take`) whole by where it stands. */
  win: Win | null = null;
  /** On while the parts of a thing already taken are drawn. */
  whole = false;
  /** Told where every placed thing stands, kept or not. */
  note: ((x: number, y: number, z: number) => void) | null = null;
  take(x: number, y: number, z: number): boolean { this.note?.(x, y, z); return this.whole || !this.win || this.win.has(x, z); }
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, col: Tint, o: Surf = {}): SV {
    const l = Math.hypot(nx, ny, nz) || 1;
    return { p: [x, y, z], n: [nx / l, ny / l, nz / l], c: rgb(col), s: surf(o), g: o.glow ?? 0 };
  }
  private push(q: SV): number {
    if (q.key !== this.gen) { q.key = this.gen; q.i = this.g.length; this.p.push(...q.p); this.n.push(...q.n); this.c.push(...q.c); this.s.push(...q.s); this.g.push(q.g); }
    return q.i!;
  }
  tri(a: SV, b: SV, c: SV): void {
    if (this.win && !this.whole && !this.win.has((a.p[0]! + b.p[0]! + c.p[0]!) / 3, (a.p[2]! + b.p[2]! + c.p[2]!) / 3)) return;
    const ux = b.p[0]! - a.p[0]!, uy = b.p[1]! - a.p[1]!, uz = b.p[2]! - a.p[2]!, wx = c.p[0]! - a.p[0]!, wy = c.p[1]! - a.p[1]!, wz = c.p[2]! - a.p[2]!;
    const d = (uy * wz - uz * wy) * (a.n[0]! + b.n[0]! + c.n[0]!) + (uz * wx - ux * wz) * (a.n[1]! + b.n[1]! + c.n[1]!) + (ux * wy - uy * wx) * (a.n[2]! + b.n[2]! + c.n[2]!);
    const i = this.push(a), j = this.push(b), k = this.push(c);
    if (d < 0) this.ix.push(i, k, j); else this.ix.push(i, j, k);
  }
  quad(a: SV, b: SV, c: SV, d: SV): void { this.tri(a, b, c); this.tri(a, c, d); }
  /** A ready-made shape (three.js geometry, its own normals) placed by `m`, in one colour. */
  shape(g: BufferGeometry, m: Matrix4, col: Tint, o: Surf = {}): void {
    if (!this.take(m.elements[12]!, m.elements[13]!, m.elements[14]!)) return;
    const P = g.getAttribute('position'), N = g.getAttribute('normal'), nm = new Matrix3().getNormalMatrix(m), c = rgb(col), s = surf(o);
    const v = new Vector3(), w = new Vector3(), at = this.g.length, flip = m.determinant() < 0;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P as BufferAttribute, i).applyMatrix4(m); w.fromBufferAttribute(N as BufferAttribute, i).applyMatrix3(nm).normalize();
      this.p.push(v.x, v.y, v.z); this.n.push(w.x, w.y, w.z); this.c.push(...c); this.s.push(...s); this.g.push(o.glow ?? 0);
    }
    const ix = g.index, n = ix ? ix.count : P.count;
    for (let i = 0; i < n; i += 3) {
      const a = at + (ix ? ix.getX(i) : i), b = at + (ix ? ix.getX(i + 1) : i + 1), d = at + (ix ? ix.getX(i + 2) : i + 2);
      if (flip) this.ix.push(a, d, b); else this.ix.push(a, b, d);
    }
    this.gen++;
  }
  geometry(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new Int8BufferAttribute(quantise(Int8Array, this.n, 127), 3, true));
    g.setAttribute('color', new Uint16BufferAttribute(quantise(Uint16Array, this.c, 65535, 0, 1), 3, true));
    g.setAttribute('aS', new Int16BufferAttribute(quantise(Int16Array, this.s, 32767, -1, 1), 4, true));
    g.setAttribute('aGlow', new Uint8BufferAttribute(quantise(Uint8Array, this.g, 127.5, -Infinity, 2), 1, true));
    g.setIndex(this.ix);
    return g;
  }
}

/** One triangle in one point, with the formats the real shells are made with. */
function oneTri(): BufferGeometry {
  const s = new Sink(), v = s.v(0, 0, 0, 0, 1, 0, 0);
  s.tri(v, v, v);
  return s.geometry();
}

/** A door or garage mouth on a region's wall (ground floor), snapped to its outline: arc length `s` on loop `loop`. */
export interface DoorSpot { loop: number; s: number; garage: boolean; level: number }

export interface ShellCtx {
  grid: Grid; reg: Region; plan: Plan; loops: Loop[];
  /** A stable number of the region (its first cell). */
  id: number;
  /** Level of detail being built: 0 full, 1 mid, 2 far. The same model, fewer segments. */
  lod: 0 | 1 | 2;
  /** Height of the foot of the walls and of the roof deck, and the height between. */
  ground: number; deck: number; height: number;
  /** The house stands on stilts over the water: the walls end at its floor. */
  stilts?: boolean;
  /** The wall colour of the building (palette family, or the player's paint). */
  colour: RGB3;
  doors: DoorSpot[];
  /** No building stands over (x, z) above height y: a window there faces open space. */
  open: (x: number, z: number, y: number) => boolean;
  sink: Sink;
  /** Clear acrylic (only when the kit has glass): position, normal and rib strength. */
  glass: (pos: number[], nrm: number[], rib: number[], ix: number[]) => void;
}

/** A world's shell buildings (`BuildRules.shells`). */
export interface ShellKit {
  /** The outline lies this far inside an open wall line. */
  inset: number;
  /** Blur passes of the outline: more gives rounder plans (default: Kelp's). */
  blur?: number;
  paint: (c: ShellCtx) => void;
  specular: number; shininess: number;
  /** The kit's cells hold only the ground (no walls, roofs or footings): they cast no shadow, which saves drawing them twice. */
  bareCells?: boolean;
  glass?: { glass: number; steel: number };
  /** How high the plain stand-in roof is (times Kelp's vault; 0 flat): shadows and picking use a plain copy of each shell. It must stay under the drawn roof, or it shades it in blotches. */
  roof: number | ((c: ShellCtx) => number);
}

const PARS = `attribute vec4 aS; attribute float aGlow; varying vec4 vS; varying float vGlowS; varying vec3 vWs;`;
/** Metal: ordered rings and gores of large panels with thin dark seams and a lit lower lip, a few rivets, a slight tone per panel. Mud: soft hand-smoothed patches, straw flecks. Solar: a cell grid. Cloth: broad stripes. */
const FRAG = `varying vec4 vS; varying float vGlowS; varying vec3 vWs;
float sH(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float sN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(sH(i), sH(i + vec2(1.0, 0.0)), f.x), mix(sH(i + vec2(0.0, 1.0)), sH(i + 1.0), f.x), f.y); }`;
const BODY = `{
  int code = int(vS.w * 1024.0 + 0.5), m = code - (code / 8) * 8;
  float N = float(code / 8), ring = vS.z * 64.0;
  if (m == 1 || m == 3 || m == 5) {
    float ph = atan(vS.y, vS.x) / 6.2831853, g = ph * N;
    float fr = fwidth(ring) + 1e-4;
    /* (the phase jumps once a turn: take the smaller of two derivatives, half a turn apart) */
    float fg = min(fwidth(g), fwidth(fract(ph + 0.5) * N)) + 1e-4;
    float dr = abs(fract(ring + 0.5) - 0.5), dg = abs(fract(g + 0.5) - 0.5);
    /* gores end where the phase is not one value (the middle of a roof) and, on domes, under the smooth crown plate */
    if (m == 5) {
      /* polished metal: a bright glint towards the sun, a soft dark reflection of the horizon low on the dome */
      vec3 wn = normalize((vec4(vNormal, 0.0) * viewMatrix).xyz);
      diffuseColor.rgb *= 0.92 + 0.14 * wn.y - 0.14 * (1.0 - smoothstep(0.03, 0.16, abs(wn.y - 0.42)));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.15, 1.13, 1.1), pow(max(dot(wn, normalize(vec3(-0.4, 0.75, 0.52))), 0.0), 22.0) * 0.75);
    }
    float on = step(0.5, N) * smoothstep(0.9, 0.97, length(vS.xy)) * (m == 5 ? 1.0 - step(2.0, ring) : 1.0);
    float sr = (1.0 - smoothstep(0.014, 0.014 + fr * 1.3, dr)) * clamp(0.25 / fr, 0.0, 1.0);
    float sg = (1.0 - smoothstep(0.018, 0.018 + fg * 1.3, dg)) * clamp(0.25 / fg, 0.0, 1.0) * on;
    float seam = max(sr, sg);
    if (m == 3) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.58, 0.7), seam * 0.85);
    else {
      float lip = (1.0 - smoothstep(0.05, 0.05 + fr, abs(fract(ring) - 0.08))) * clamp(0.3 / fr, 0.0, 1.0) * step(0.5, ring) * (m == 5 ? 0.0 : 1.0);
      float tone = (sH(vec2(floor(ring), floor(g) * on)) - 0.5) * (m == 5 ? 0.025 : 0.05);
      /* rivets a few pixels wide beside the seams, only close up */
      float riv = (1.0 - smoothstep(1.4, 2.4, length(vec2((dr - 0.06) / fr, (dg - 0.06) / fg)))) * (1.0 - smoothstep(0.012, 0.025, max(fr, fg))) * on;
      diffuseColor.rgb *= 1.0 + tone - seam * 0.3 + lip * 0.1 - riv * 0.3;
    }
  } else if (m == 2) {
    float a = sN(vWs.xz * 3.1 + vWs.y * 2.3) - 0.5, b = sN(vec2(vWs.x + vWs.z, vWs.y) * 11.0) - 0.5, c = sN(vec2(vWs.x - vWs.z, vWs.y * 3.0) * 24.0) - 0.5;
    diffuseColor.rgb *= 1.0 + a * 0.13 + b * 0.07 + c * 0.05;
  } else if (m == 4) {
    float f = fwidth(ring) + 1e-4;
    float stripe = smoothstep(0.25 - f, 0.25 + f, abs(fract(ring) - 0.5));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.78, 0.62), stripe * clamp(0.5 / f, 0.0, 1.0) * 0.85);
  }
}`;

function shellMaterial(k: ShellKit, night: { value: number }): MeshPhongMaterial {
  const m = new MeshPhongMaterial({ vertexColors: true, side: DoubleSide, specular: k.specular, shininess: k.shininess });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uShellNight = night;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${PARS}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvS = aS; vGlowS = aGlow * 2.0; vWs = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uShellNight;\n${FRAG}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${BODY}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.74, 0.42) * vGlowS * uShellNight * (0.35 + diffuseColor.rgb * 0.9);');
  };
  m.customProgramCacheKey = () => 'shell';
  m.shadowSide = BackSide; // (only the far faces cast: no acne on the lit side of the curved roofs)
  return withPools(m); // (no sky occlusion: its eave map blotched the curved roofs)
}

const NEAR = 9, MID = 30;

/** A region planned: everything a window of it is painted from, the squares it reaches (hashed) and its plain stand-in. */
interface Planned { ctx: Omit<ShellCtx, 'lod' | 'sink' | 'glass'>; squares: Map<string, number>; proxy: BufferGeometry }

/** The plain shape of a region (wall round the outline, roof over it): a few dozen triangles that cast the shadow and take the clicks. */
function proxyOf(c: ShellCtx, k: ShellKit['roof']): BufferGeometry {
  const roof = typeof k === 'number' ? k : k(c);
  for (const L of c.loops) band(c, ringOf(L, 2), [[0.02, c.ground], [0.02, c.deck]], 0);
  if (roof > 0) { const v = vaultOf(c, roof); skin<SV>(c, 0, (p) => c.sink.v(p.x, c.deck + (p.d <= 1e-6 ? 0 : v.at(p.x, p.z)), p.z, 0, 1, 0, 0), (a, b, d) => c.sink.tri(a, b, d)); }
  else deck(c, c.deck, 0);
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(c.sink.p, 3));
  g.setIndex(c.sink.ix);
  return g;
}

/** Shell triangles in one picture above which a town counts as packed: a generated or hand-built town draws about 0.2M (#250). */
const PACKED_SHELLS = 420_000;

export function createShellView(scene: Scene, town: () => { wallColour: (v: number, level: number) => RGB3; doorSpots: () => { x: number; z: number; nx: number; nz: number; v: number; level: number; garage: boolean }[]; version: number }) {
  const kit = theme().build.shells!;
  const group = new Group();
  group.name = 'shells';
  scene.add(group);
  const night = { value: 0 };
  const solid = shellMaterial(kit, night);
  const glass = kit.glass ? new ShaderMaterial({
    vertexShader: GLASS_VERT, fragmentShader: GLASS_FRAG, transparent: true, depthWrite: false, fog: true,
    uniforms: UniformsUtils.merge([UniformsLib.fog, { uColor: { value: new Color(kit.glass.glass) }, uSteel: { value: new Color(kit.glass.steel) }, uLight: { value: 1 }, uNight: { value: 0 } }]),
  }) : null;
  // the plain copy: drawn into the shadow map only (nothing in the picture), and what a click hits
  const proxy = new Mesh(new BufferGeometry(), new MeshBasicMaterial({ side: DoubleSide, colorWrite: false, depthWrite: false }));
  proxy.castShadow = true; proxy.frustumCulled = false;
  proxy.customDepthMaterial = new MeshDepthMaterial(); // (its own, so its two-sided depth shader is built by the stand-in and not at the first house)
  proxy.onBeforeShadow = () => proxy.geometry.setDrawRange(0, Infinity);
  proxy.onAfterShadow = () => proxy.geometry.setDrawRange(0, 0);
  group.add(proxy);
  // Picking casts at the proxy too, and three.js keeps a raycast to the draw range, which is empty outside the shadow pass.
  proxy.raycast = (ray, hits) => {
    proxy.geometry.setDrawRange(0, Infinity);
    Mesh.prototype.raycast.call(proxy, ray, hits);
    proxy.geometry.setDrawRange(0, 0);
  };
  const pools = [new Pool(solid, 0), ...(glass ? [new Pool(glass, 6)] : [])];
  for (const p of pools) { if (p.mesh.material === solid) p.mesh.receiveShadow = true; group.add(p.mesh); }
  const chunks = createChunks(pools, NEAR, MID, PACKED_SHELLS);
  let key = '', lastOcc: Occupancy | null = null, cacheGrid: Grid | null = null;
  const cache = new Map<string, Planned | null>();
  /** Who stands over whom, as of the last sync: the walls ask it where a window faces open space. */
  let open: ShellCtx['open'] = () => true;
  const frustum = new Frustum(), proj = new Matrix4(), eye = new Vector3();

  /** One level of one window of a region: the solid shell and the clear acrylic. */
  function paint(c: Planned['ctx'], lod: 0 | 1 | 2, win: Win): [BufferGeometry | null, BufferGeometry | null] {
    const sink = new Sink(), glassParts: BufferGeometry[] = [];
    sink.win = win;
    kit.paint({
      ...c, open, lod, sink,
      glass: (pos, nrm, rib, ix) => {
        if (!ix.length) return;
        const g = new BufferGeometry();
        g.setAttribute('position', new Float32BufferAttribute(pos, 3));
        g.setAttribute('normal', new Float32BufferAttribute(nrm, 3));
        g.setAttribute('aRib', new Float32BufferAttribute(rib, 1));
        g.setIndex(ix);
        glassParts.push(g);
      },
    });
    return [sink.ix.length ? sink.geometry() : null, glassParts.length ? mergeGeometries(glassParts, false) : null];
  }

  function piece(a: Planned, sq: string, h: number): Piece {
    const [i, j] = sq.split(',').map(Number) as [number, number], win = windowOf(i, j, SHELL_SQ), c = a.ctx;
    return {
      id: `${c.id}|${sq}`,
      sig: `${c.reg.f}|${c.ground.toFixed(3)}|${c.deck.toFixed(3)}|${h}`,
      box: new Box3(new Vector3(win.x0 - 0.4, c.ground - 0.6, win.z0 - 0.4), new Vector3(win.x1 + 0.4, c.deck + 1.9, win.z1 + 0.4)),
      build: (lod) => paint(c, lod, win).slice(0, pools.length),
    };
  }

  /** The pieces of the town as it stands, region by region; the stand-in for shadows and picking is put together at the end. */
  function* pieces(grid: Grid, occ: Occupancy): Generator<void, Piece[]> {
    const t = town(), P = grid.positions, regions = roofRegions(grid, occ, true), spots = t.doorSpots();
    const byCell = new Map<number, typeof spots>();
    for (const d of spots) (byCell.get(d.v) ?? byCell.set(d.v, []).get(d.v)!).push(d);
    // the storeys standing over a point (for "does this window face open space")
    const tops = new Map<number, number>();
    for (const r of regions) for (const v of r.cells) tops.set(v, r.base);
    const buckets = new Map<string, number[]>();
    for (const v of tops.keys()) { const at = `${Math.floor(P[v * 2]!)},${Math.floor(P[v * 2 + 1]!)}`; (buckets.get(at) ?? buckets.set(at, []).get(at)!).push(v); }
    open = (x: number, z: number, y: number): boolean => {
      const gx = x, gy = -z;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const v of buckets.get(`${Math.floor(gx) + i},${Math.floor(gy) + j}`) ?? []) if (tops.get(v)! > y && Math.hypot(P[v * 2]! - gx, P[v * 2 + 1]! - gy) < 0.42) return false;
      return true;
    };
    const out: Piece[] = [], proxies: BufferGeometry[] = [], used = new Set<string>();
    for (const r of regions) {
      const colour = t.wallColour(r.cells[0]!, 0), doors = r.cells.flatMap((v) => byCell.get(v) ?? []);
      const near = r.cells.flatMap((v) => [...(buckets.get(`${Math.floor(P[v * 2]!)},${Math.floor(P[v * 2 + 1]!)}`) ?? [])]).length;
      const sig = `${occ.stilted(r.cells[0]!, 0) ? 's' : ''}${r.f}|${r.base.toFixed(3)}|${r.cells.join(',')}|${[...r.tall].sort((a, c) => a - c).join(',')}|${colour.join(',')}|${doors.map((d) => `${d.x.toFixed(2)},${d.z.toFixed(2)},${d.level}`).join(';')}|${near}`;
      let a = cache.get(sig);
      if (a === undefined) {
        a = yield* planOf(grid, r, occ.stilted(r.cells[0]!, 0), colour, doors);
        cache.set(sig, a);
        yield;
      }
      used.add(sig);
      if (!a) continue;
      proxies.push(a.proxy);
      for (const [sq, h] of a.squares) out.push(piece(a, sq, h));
    }
    for (const [s, a] of cache) if (!used.has(s)) { a?.proxy.dispose(); cache.delete(s); }
    proxy.geometry.dispose();
    proxy.geometry = proxies.length ? mergeGeometries(proxies, false) : new BufferGeometry();
    if (proxies.length) proxy.geometry.computeBoundingSphere();
    proxy.geometry.setDrawRange(0, 0);
    return out;
  }

  function* planOf(grid: Grid, r: Region, stilts: boolean, colour: RGB3, doors: ReturnType<ReturnType<typeof town>['doorSpots']>): Generator<void, Planned | null> {
    const plan = yield* planSteps(grid, r, kit.inset, kit.blur);
    if (plan.uMax <= 0.004) return null;
    yield* plan.prepare();
    const loops = plan.loops(), height = (r.f - (stilts ? 1 : 0)) * FLOOR_HEIGHT; // (over water the lowest storey is the open stilts)
    const snapped: DoorSpot[] = [];
    for (const d of doors) {
      let best = 0.3, li = -1, s = 0;
      loops.forEach((L, i) => { for (let a = 0; a < L.len; a += 0.02) { const p = L.at(a), e = Math.hypot(p.x - d.x, p.z - d.z); if (e < best && p.nx * d.nx + p.nz * d.nz > 0.3) { best = e; li = i; s = a; } } });
      if (li >= 0) snapped.push({ loop: li, s, garage: d.garage, level: d.level });
      yield;
    }
    const ctx: Planned['ctx'] = { grid, reg: stilts ? { ...r, f: r.f - 1 } : r, plan, loops, id: r.cells[0]!, ground: r.base - height, deck: r.base, height, stilts, colour, doors: snapped, open: (x, z, y) => open(x, z, y) };
    const squares = yield* squaresOf(grid, r, plan, loops, undefined, SHELL_SQ);
    // where the painter puts its things, from a run that keeps nothing: a square is built again when anything on it moved
    const sink = new Sink();
    sink.win = { x0: 0, x1: 0, z0: 0, z1: 0, has: () => false };
    sink.note = (x, y, z) => { const k = squareKey(x, z, SHELL_SQ), h = squares.get(k); if (h !== undefined) squares.set(k, mix(mix(mix(h, Math.round(x * 200)), Math.round(y * 200)), Math.round(z * 200))); };
    kit.paint({ ...ctx, lod: 1, sink, glass: () => {} });
    const whole = mix(mix(mix(Math.min(5, r.cells.length), Math.round(plan.mx * 50)), Math.round(plan.mz * 50)), Math.round(plan.uMax * 100));
    for (const [k, h] of squares) squares.set(k, mix(h, whole));
    yield;
    return { ctx, squares, proxy: proxyOf({ ...ctx, lod: 2, sink: new Sink(), glass: () => {} }, kit.roof) };
  }

  function sync(grid: Grid, occ: Occupancy): void {
    const k = `${town().version}`;
    if (k === key && occ === lastOcc) return;
    key = k; lastOcc = occ;
    if (cacheGrid !== grid) { chunks.clear(); for (const a of cache.values()) a?.proxy.dispose(); cache.clear(); cacheGrid = grid; }
    chunks.set(pieces(grid, occ));
  }

  return {
    group, pickMesh: proxy, sync,
    standIns: () => [
      standIn(solid, oneTri(), false, true),
      Object.assign(standIn(proxy.material as Material, { position: 3 }, true), { customDepthMaterial: proxy.customDepthMaterial }),
      ...(glass ? [standIn(glass, { position: 3, normal: 3, aRib: 1 })] : []),
    ],
    /** Per frame: windows and lamps glow with `light` (0 by day, 1 at night); each unit shows the level of detail its distance asks for, if it is in view. */
    update(camera: Camera, light: number) {
      night.value = light;
      if (glass) { glass.uniforms.uLight!.value = 1 - 0.5 * light; glass.uniforms.uNight!.value = light; }
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(proj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorld.clone().invert()));
      eye.setFromMatrixPosition(camera.matrixWorld);
      chunks.update(eye, frustum);
    },
    get pending() { return chunks.pending; },
  };
}

