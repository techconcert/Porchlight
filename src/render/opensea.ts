import { withSeason } from './season';
import {
  AdditiveBlending, BoxGeometry, BufferGeometry, Color, CylinderGeometry, DoubleSide, DynamicDrawUsage, ExtrudeGeometry, Float32BufferAttribute, Group, Material, Matrix4, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, Quaternion, Scene, Shape, SphereGeometry, Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { SEA_Y } from '../config';
import { theme } from '../theme';
import { hasOpenSea } from '../theme/surround';
import { beach } from './sea';
import { DEEP, type Grid } from '../grid/grid';
import { bedAt } from '../grid/seabed';
import type { Daylight } from './daylight';
import { Builder } from '../theme/geo';
import { jettyOf } from '../town/ferry';

/**
 * The open sea (v3 #39, docs/specs/v3-infinity-island.md 6 and 7): unbuildable scenery beyond the deep-water limit, five draw calls in all.
 *  - static (1): the distant islets (polar mesh with a sand rim, grass and rock by vertex colour), their trees and bushes, a few tiny cottages and the lighthouse, merged;
 *  - glass (1): the cottage windows and the lantern, one unlit material that warms at night;
 *  - beam (1): the lighthouse beam, two additive cones turning slowly, drawn only at night;
 *  - boats (1): every boat (rowing boat, sailboat, fishing boat) merged into one dynamic mesh, re-posed each frame on a smooth loop in deep water, bobbing;
 *  - halo (1): the turquoise shallows and the foam round each islet, and the soft wake behind each boat.
 * Everything is a pure function of the map seed (`planOpenSea`): Reset map gives a new set. Islets are placed outside the camera's play area (the farthest buildable vertex plus the camera's
 * maximum distance), so the camera never ends up inside one, and they are hazed by their own, longer fog (`haze`) than the scene's (the scene fog would hide anything this far).
 * Grid (x, y) maps to world (x, -y); the plan is in world (x, z) throughout. Units: 1 world unit is about 4 m (QUAD 1.9 = 7.6 m), the boats and cottages are a little larger than life so they read.
 */
export interface Quality { islets: number; boats: number }
/** Desktop is the default; mobile (later, user decision 2026-12-01) gets fewer islets and boats. One switch: `OPENSEA_PROFILE`. */
export const OPENSEA_QUALITY = { desktop: { islets: 5, boats: 4 }, mobile: { islets: 3, boats: 2 } } as const satisfies Record<string, Quality>;
export const OPENSEA_PROFILE: keyof typeof OPENSEA_QUALITY = 'desktop';
/** Draw calls the whole feature may use. */
export const OPENSEA_CALL_BUDGET = 6;

/** Water this deep (world units) is the natural limit: boats stay in it, islets stand beyond it. */
export const DEEP_DEPTH = 5;
/** Signed distance from the land (grid.seabed.dist) at which the bed has reached its deep level (found from the bed profile, not assumed). */
export const DEEP_LIMIT = (() => { const deep = bedAt(200); let s = 0; while (bedAt(s) > deep + 0.01 && s < 200) s += 0.1; return s; })();
/** A boat loop keeps this far past the deep limit (the boat is a few units long and the loop wobbles). */
const LOOP_MARGIN = 4;

/** The sea's mist reaches this high: full below MIST_LO, gone by MIST_HI (world y). */
const MIST_LO = 1, MIST_HI = 9;
const TAU = Math.PI * 2;
export const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const mulberry = (a: number) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const h2 = (ix: number, iy: number, s: number) => { let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(s, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vnoise = (x: number, y: number, s: number) => {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return (h2(ix, iy, s) * (1 - u) + h2(ix + 1, iy, s) * u) * (1 - v) + (h2(ix, iy + 1, s) * (1 - u) + h2(ix + 1, iy + 1, s) * u) * v;
};
const fbm = (x: number, y: number, s: number) => 0.6 * vnoise(x, y, s) + 0.3 * vnoise(x * 2.1, y * 2.1, s + 1) + 0.1 * vnoise(x * 4.3, y * 4.3, s + 2);

// ---------------------------------------------------------------- plan (pure data)

export interface Islet {
  x: number; z: number;
  /** Mean radius of the coast and its three smooth harmonics (k = 2, 3, 5): [amplitude, phase]. */
  r: number; harm: [number, number][];
  /** Peak height above the sea, noise seed, a rocky islet (the lighthouse stands on one), tiny cottages on it. */
  height: number; seed: number; rock: boolean; cottages: number;
  /** Radius that holds the whole islet and its shallows (the halo reaches rho 1.45). */
  cap: number;
}
export interface Boat {
  kind: 0 | 1 | 2; hull: number; trim: number; coat: number;
  /** Loop (polar round the island centre): mean radius, wobble harmonics (k = 2, 3), direction, start angle, speed (units per second). */
  r0: number; harm: [number, number][]; dir: 1 | -1; theta0: number; speed: number; bob: number;
}
export interface Plan {
  seed: number; playRadius: number; islets: Islet[]; boats: Boat[];
  /** The lighthouse lamp (world), when there is one. */
  lamp: { x: number; y: number; z: number } | null;
}
const BOAT_KINDS: (0 | 1 | 2)[] = [1, 2, 0, 1];
/** Where the islets sit round the circle, from the side opposite the default camera (it looks from azimuth 0.62 rad, scene.ts), so the first two are in the default view. */
const FAR_SIDE = Math.atan2(-Math.cos(0.62), -Math.sin(0.62));
const ISLET_ANGLES = [-0.55, 0.5, 2.1, -2.1, 3.3];
const ISLET_COTTAGES = [1, 2, 0, 1, 0];

export const coastR = (i: Islet, t: number) => i.r * (1 + i.harm.reduce((s, [a, p], n) => s + a * Math.cos([2, 3, 5][n]! * t + p), 0));
const loopR = (b: Boat, t: number) => b.r0 + b.harm.reduce((s, [a, p], n) => s + a * Math.cos([2, 3][n]! * t + p), 0);

/** Height (world y) of an islet at its polar (angle t, fraction rho of the coast radius): hills inside, a sand berm, the waterline exactly at rho 1, then the bed falling away. */
export function isletY(i: Islet, t: number, rho: number): number {
  if (rho >= 1) { const u = Math.min(1, (rho - 1) / 0.4); return SEA_Y - 1.6 * (1 - (1 - u) * (1 - u)); }
  const beach = 0.4 * sstep(1, 0.9, rho), n = fbm(Math.cos(t) * rho * 2.2 + i.seed * 0.37, Math.sin(t) * rho * 2.2 - i.seed * 0.21, i.seed);
  return SEA_Y + beach + (i.height - 0.4) * sstep(0.97, 0.45, rho) * (0.78 + 0.44 * n);
}
/** Ground height at a world point (x, z) over an islet (the waterline level or below outside it). */
export function isletHeightAt(i: Islet, x: number, z: number): number {
  const dx = x - i.x, dz = z - i.z, t = Math.atan2(dz, dx);
  return isletY(i, t, Math.hypot(dx, dz) / coastR(i, t));
}
/** World point of an islet at polar (angle, rho). */
const isletPoint = (i: Islet, t: number, rho: number): [number, number] => { const r = rho * coastR(i, t); return [i.x + Math.cos(t) * r, i.z + Math.sin(t) * r]; };

/** Farthest buildable vertex (land or shallows) from the island centre. */
export function reachOf(grid: Grid): number {
  let r = 0;
  for (let v = 0; v < grid.vertexCount; v++) if (grid.terrain[v] !== DEEP) r = Math.max(r, Math.hypot(grid.positions[v * 2]!, grid.positions[v * 2 + 1]!));
  return r;
}
/** World position and heading (yaw about y, +x forward) of a boat at time t (seconds). */
export function boatPose(b: Boat, t: number): { x: number; z: number; yaw: number } {
  const th = b.theta0 + (b.dir * b.speed * t) / b.r0, p = (a: number): [number, number] => [Math.cos(a) * loopR(b, a), Math.sin(a) * loopR(b, a)];
  const [x, z] = p(th), [x1, z1] = p(th + 0.01 * b.dir);
  return { x, z, yaw: Math.atan2(-(z1 - z), x1 - x) };
}
/** Point on a boat's loop at polar angle `th`. */
const loopAt = (b: Boat, th: number): [number, number] => [Math.cos(th) * loopR(b, th), Math.sin(th) * loopR(b, th)];

/**
 * The whole layout for a map seed. `maxDistance` is the camera's farthest orbit distance. Islets lie on a ring outside `playRadius` (farthest buildable vertex plus `maxDistance`),
 * never overlapping each other; each boat gets its own concentric, non-crossing loop, pushed outward until every sample of it is in deep water and clear of every islet.
 */
export function planOpenSea(seed: number, grid: Grid, maxDistance: number, q: Quality = OPENSEA_QUALITY[OPENSEA_PROFILE]): Plan {
  const rnd = mulberry((seed ^ 0x9e3779b9) | 0), reach = reachOf(grid), play = reach + maxDistance;
  const islets: Islet[] = [];
  for (let k = 0; k < q.islets; k++) {
    const r = 13 + rnd() * 9, harm: [number, number][] = [[0.05 + 0.12 * rnd(), rnd() * TAU], [0.03 + 0.09 * rnd(), rnd() * TAU], [0.01 + 0.04 * rnd(), rnd() * TAU]];
    const cap = r * (1 + harm.reduce((s, h) => s + h[0], 0)) * 1.45, ang = FAR_SIDE + ISLET_ANGLES[k % ISLET_ANGLES.length]! + (rnd() - 0.5) * 0.44;
    let dist = play + cap + 6 + rnd() * play * 0.4;
    const place = (): Islet => ({ x: Math.cos(ang) * dist, z: Math.sin(ang) * dist, r, harm, height: k === 0 ? 3.8 : 2.2 + rnd() * 1.4, seed: Math.floor(rnd() * 1e6), rock: k === 0, cottages: ISLET_COTTAGES[k % ISLET_COTTAGES.length]!, cap });
    let it = place();
    for (let n = 0; n < 40 && islets.some((o) => Math.hypot(o.x - it.x, o.z - it.z) < o.cap + it.cap + 4); n++) { dist += 12; it = place(); }
    islets.push(it);
  }
  const boats: Boat[] = [];
  let prev = reach + 24;
  const clear = (b: Boat) => {
    for (let n = 0; n < 240; n++) {
      const [x, z] = loopAt(b, (n / 240) * TAU);
      if (grid.seabed.dist(x, -z) < DEEP_LIMIT + LOOP_MARGIN || islets.some((o) => Math.hypot(x - o.x, z - o.z) < o.cap + 8)) return false;
    }
    return true;
  };
  for (let k = 0; k < q.boats; k++) {
    const kind = BOAT_KINDS[k % BOAT_KINDS.length]!, coats = theme().palette.coats, b: Boat = {
      kind, hull: coats[Math.floor(rnd() * coats.length)]!, trim: theme().palette.trim, coat: coats[Math.floor(rnd() * coats.length)]!,
      r0: prev + 14 + rnd() * 6, harm: [[1 + rnd() * 1.6, rnd() * TAU], [0.6 + rnd() * 0.9, rnd() * TAU]], dir: k % 2 ? 1 : -1, theta0: rnd() * TAU, speed: 1 + rnd() * 0.8, bob: rnd() * TAU,
    };
    while (!clear(b) && b.r0 < play) b.r0 += 2;
    if (!clear(b)) continue; // (no deep, island-free ring left: this boat is dropped)
    prev = b.r0;
    boats.push(b);
  }
  const light = islets[0], plan: Plan = { seed, playRadius: play, islets, boats, lamp: null };
  if (light) { const [x, z] = lighthouseAt(light); plan.lamp = { x, y: isletHeightAt(light, x, z) - 0.3 + LAMP_Y, z }; }
  return plan;
}

// ---------------------------------------------------------------- geometry

const LH = 0.85, LAMP_Y = 7.5 * LH;
/** The lighthouse stands a quarter of the way in from the coast's centre, on the rock. */
const lighthouseAt = (i: Islet): [number, number] => [i.x + i.r * 0.12, i.z - i.r * 0.1];

const ROCK = new Color(0xb4a38e), ROCK_HI = new Color(0xd6c9b0);
const GRASS_A = new Color(0x84b852), GRASS_B = new Color(0x6c9f48), LEAVES = [new Color(0x86a864), new Color(0x6f9a4e), new Color(0x93b46c)];
const c1 = new Color(), c2 = new Color();
const UPV = new Vector3(0, 1, 0);

/** A non-indexed part with a normal and one flat colour or a colour per vertex, transformed by `m`. */
export function bake(g: BufferGeometry, colour: number | ((x: number, y: number, z: number) => Color), m?: Matrix4): BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g;
  if (out !== g) g.dispose();
  if (m) out.applyMatrix4(m);
  out.deleteAttribute('uv');
  const p = out.getAttribute('position')!, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const c = typeof colour === 'number' ? c1.setHex(colour) : colour(p.getX(i), p.getY(i), p.getZ(i));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  out.setAttribute('color', new Float32BufferAttribute(col, 3));
  return out;
}
export const tf = (x: number, y: number, z: number, yaw = 0, sx = 1, sy = 1, sz = 1) => new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromAxisAngle(UPV, yaw), new Vector3(sx, sy, sz));
/** Rounded box: one bevel segment (108 triangles) for small parts, two (300) where the form is seen (walls, roofs). */
const rbox = (w: number, h: number, d: number, r: number, seg = 1) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.05, h / 2.05, d / 2.05));
export const ball = (r = 1) => new SphereGeometry(r, 7, 5);

/** Surface of revolution (rings from the profile [radius, y, colour], `seg` around), smooth normals, wound outward. */
function lathe(profile: [number, number, Color][], seg: number): BufferGeometry {
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  for (const [r, y, c] of profile) for (let j = 0; j < seg; j++) { const a = (j / seg) * TAU; pos.push(Math.cos(a) * r, y, Math.sin(a) * r); col.push(c.r, c.g, c.b); }
  for (let i = 0; i + 1 < profile.length; i++) for (let j = 0; j < seg; j++) {
    const a = i * seg + j, b = a + seg, c = i * seg + (j + 1) % seg, d = c + seg;
    idx.push(a, b, c, b, d, c);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('color', new Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g.toNonIndexed();
}

/** One islet: a polar mesh whose waterline is exactly rho 1, with sand rim, grass and (on a rocky islet) rock by vertex colour. */
function isletMesh(i: Islet): BufferGeometry {
  const RHOS = [0.25, 0.5, 0.7, 0.84, 0.93, 1, 1.08, 1.2, 1.45], T = 40, pos: number[] = [i.x, isletY(i, 0, 0), i.z], col: number[] = [], idx: number[] = [];
  const paint = (x: number, z: number, y: number) => {
    const h = y - SEA_Y, tone = fbm((x - i.x) * 0.12 + i.seed, (z - i.z) * 0.12, i.seed + 7);
    const c = c1.copy(GRASS_A).lerp(GRASS_B, tone);
    if (i.rock) c.lerp(ROCK, sstep(0.7, 2.0, h) * (0.55 + 0.45 * fbm((x - i.x) * 0.2, (z - i.z) * 0.2 - i.seed, i.seed + 3))).lerp(ROCK_HI, sstep(2.4, 3.6, h) * 0.5);
    c.lerp(beach().sand, 1 - sstep(0.1, 0.42, h)).lerp(beach().wet, 1 - sstep(0.0, 0.1, h)).lerp(beach().bed, sstep(-0.05, -0.5, h));
    col.push(c.r, c.g, c.b);
  };
  paint(i.x, i.z, pos[1]!);
  for (const rho of RHOS) for (let n = 0; n < T; n++) { const t = (n / T) * TAU, [x, z] = isletPoint(i, t, rho), y = isletY(i, t, rho); pos.push(x, y, z); paint(x, z, y); }
  for (let n = 0; n < T; n++) idx.push(0, 1 + (n + 1) % T, 1 + n);
  for (let k = 0; k + 1 < RHOS.length; k++) for (let n = 0; n < T; n++) {
    const a = 1 + k * T + n, c = 1 + k * T + (n + 1) % T, b = a + T, d = c + T;
    idx.push(a, c, b, b, c, d);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('color', new Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g.toNonIndexed();
}

/** A tiny cottage with the long walls along z: rounded walls, a roof that is a flattened rounded diamond, a chimney, windows (to `glass`) and a door. */
function cottage(parts: BufferGeometry[], glass: BufferGeometry[], x: number, y: number, z: number, yaw: number, w: number, d: number, h: number, wall: number, roof: number): void {
  parts.push(bake(rbox(w, h, d, 0.16, 1), wall, tf(x, y + h / 2 - 0.12, z, yaw)));
  const hw = w / 2 + 0.22, a = hw / 0.565, m = tf(x, y + h - 0.12, z, yaw).multiply(new Matrix4().makeScale(1, 0.72, 1)).multiply(new Matrix4().makeRotationZ(Math.PI / 4)).multiply(new Matrix4().makeScale(a, a, d + 0.5));
  parts.push(bake(rbox(1, 1, 1, 0.14, 2), roof, m));
  parts.push(bake(rbox(0.34, 0.8, 0.34, 0.07), theme().palette.chimney, tf(x, y + h + 0.3, z, yaw).multiply(new Matrix4().makeTranslation(w * 0.18, 0, d * 0.18))));
  const at = (lx: number, ly: number, lz: number, sx: number, sz: number) => tf(x, y, z, yaw).multiply(new Matrix4().makeTranslation(lx, ly, lz)).multiply(new Matrix4().makeScale(sx, 1, sz));
  for (const s of [-1, 1]) for (const lz of [-d * 0.26, d * 0.26]) glass.push(bake(new BoxGeometry(0.07, 0.42, 0.34), 0xffffff, at(s * (w / 2 + 0.0), h * 0.5 - 0.1, lz, 1, 1)));
  glass.push(bake(new BoxGeometry(0.3, 0.36, 0.07), 0xffffff, at(0, h * 0.62, d / 2 + 0.0, 1, 1)));
  parts.push(bake(rbox(0.07, 0.8, 0.42, 0.03), theme().palette.door, at(w / 2 + 0.0, 0.28, 0, 1, 1)));
}

/** The lighthouse: stone foot, tapered tower in four cream and red stripes, iron gallery, red cap (rounded throughout, one lathe), and the glass lantern. */
function lighthouse(parts: BufferGeometry[], glass: BufferGeometry[], x: number, y: number, z: number): void {
  const stone = new Color(theme().palette.stone), cream = new Color(theme().palette.trim), red = new Color(theme().palette.awning), iron = new Color(theme().palette.iron), P: [number, number, Color][] = [];
  const add = (r: number, yy: number, c: Color) => P.push([r, yy, c]);
  add(0.01, 0, stone); add(2.1, 0.02, stone); add(2.45, 0.3, stone); add(2.3, 0.75, stone); add(1.85, 0.95, stone); add(1.8, 1.0, stone);
  const y0 = 1.0, y1 = 6.4, stripes = 4;
  for (let s = 0; s < stripes; s++) {
    const c = s % 2 ? cream : red, a = y0 + ((y1 - y0) * s) / stripes, b = y0 + ((y1 - y0) * (s + 1)) / stripes, rad = (yy: number) => 1.75 - 0.6 * ((yy - y0) / (y1 - y0));
    add(rad(a), a + (s ? 0 : 0.0), c); add(rad(b), b - 0.001, c);
  }
  add(1.2, y1 + 0.05, cream); add(1.2, y1 + 0.1, iron); add(1.85, y1 + 0.2, iron); add(2.0, y1 + 0.38, iron); add(1.85, y1 + 0.52, iron); add(1.0, y1 + 0.58, iron);
  const top = y1 + 0.58;
  add(0.95, top, red); add(1.0, top + 1.05, red); add(1.0, top + 1.1, red); add(0.85, top + 1.45, red); add(0.5, top + 1.7, red); add(0.2, top + 1.8, red); add(0.01, top + 1.82, red);
  const g = lathe(P, 20); // (the lathe carries its own colours)
  g.applyMatrix4(tf(x, y - 0.3, z, 0, LH, LH, LH)); g.deleteAttribute('uv'); parts.push(g);
  const lantern = lathe([[0.01, top + 0.0, new Color(1, 1, 1)], [0.85, top + 0.0, new Color(1, 1, 1)], [0.9, top + 0.15, new Color(1, 1, 1)], [0.9, top + 1.0, new Color(1, 1, 1)], [0.85, top + 1.05, new Color(1, 1, 1)]], 16);
  lantern.applyMatrix4(tf(x, y - 0.3, z, 0, LH, LH, LH)); lantern.deleteAttribute('uv'); glass.push(lantern);
  // Rock round the foot: a few flattened rounded lumps.
  for (let n = 0; n < 7; n++) {
    const a = n * 2.4 + 0.4, d = 2.6 + (n % 3) * 0.7, r = 1.1 + (n % 4) * 0.35;
    parts.push(bake(ball(), (px, py, pz) => c1.copy(ROCK).lerp(ROCK_HI, 0.3 + 0.4 * fbm(px * 0.5, pz * 0.5, 9)).multiplyScalar(0.92 + 0.12 * Math.sin(py * 3)), tf(x + Math.cos(a) * d, y - 0.55 + r * 0.25, z + Math.sin(a) * d, a, r * 1.2, r * 0.62, r)));
  }
}

/** Trees and bushes of an islet on the grass above the beach, clear of the cottages and the lighthouse. */
function vegetation(parts: BufferGeometry[], i: Islet, taken: [number, number, number][], rnd: () => number, hide: [number, number, number][] = []): void {
  const want = Math.round(3 + i.r * 0.35), placed: [number, number][] = [];
  for (let n = 0; n < 160 && placed.length < want; n++) {
    const t = n * 2.399963 + rnd() * 0.3, rho = 0.12 + Math.sqrt((n + 0.5) / 160) * 0.62, [x, z] = isletPoint(i, t, rho), y = isletY(i, t, rho);
    if (y - SEA_Y < 0.8 || taken.some(([tx, tz, tr]) => Math.hypot(x - tx, z - tz) < tr) || placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 2.4)) continue;
    placed.push([x, z]);
    const bush = rnd() < 0.3, s = bush ? 0.45 + rnd() * 0.3 : 0.75 + rnd() * 0.55, leaf = LEAVES[Math.floor(rnd() * LEAVES.length)]!, tint = new Color().copy(leaf).multiplyScalar(bush ? 0.88 : 1);
    const yaw = rnd() * TAU;
    if (hide.some(([hx, hz, hr]) => Math.hypot(x - hx, z - hz) < hr)) continue;
    parts.push(bake(ball(), (_px, py) => c2.copy(tint).multiplyScalar(0.84 + 0.2 * sstep(y, y + 2.6 * s, py)), tf(x, y + s * 0.55, z, yaw, s * 1.05, s * (bush ? 0.8 : 1.25), s * 1.05)));
  }
}

const COTTAGE_COLOURS: [number, number][] = [[0, 0], [5, 4], [4, 0], [2, 1]]; // [wall family, roof colour]
interface Built { statics: BufferGeometry; glass: BufferGeometry; lampY: number; village: number }

/** Cottages the ferry brings to the islet it serves (R7 #82). */
const VILLAGE = 3;
/** The ferry's landing: a jetty facing the island and a few more cottages behind it. Returns the spots they take. */
function village(parts: BufferGeometry[], glass: BufferGeometry[], i: Islet, taken: [number, number, number][], seed: number): [number, number, number][] {
  const j = jettyOf(i), len = Math.hypot(j.ex - j.x, j.ez - j.z), b = new Builder(), rnd = mulberry((seed ^ 0x2f6b1a35) | 0);
  theme().ferry.jetty(b, len, 1.4);
  const deck = b.geometry(), flatDeck = deck.toNonIndexed();
  deck.dispose();
  flatDeck.applyMatrix4(tf(j.x, SEA_Y + 0.42, j.z, Math.atan2(-(j.ez - j.z), j.ex - j.x)));
  parts.push(flatDeck);
  const spots: [number, number, number][] = [];
  // Flat grass near the landing first, then (if the islet is hilly there) anywhere with a footing.
  for (let tries = 0; tries < 600 && spots.length < VILLAGE; tries++) {
    const loose = tries > 300, t = j.angle + (rnd() - 0.5) * (loose ? TAU : 2.2), rho = 0.35 + rnd() * 0.4, [x, z] = isletPoint(i, t, rho), y = isletY(i, t, rho);
    const flat = [[1.4, 0], [-1.4, 0], [0, 1.6], [0, -1.6]].every(([dx, dz]) => Math.abs(isletHeightAt(i, x + dx!, z + dz!) - y) < (loose ? 0.8 : 0.45));
    if (y - SEA_Y < 0.8 || !flat || [...taken, ...spots].some(([tx, tz, tr]) => Math.hypot(x - tx, z - tz) < Math.min(tr, 3.5) + 1)) continue;
    const [wf, rf] = COTTAGE_COLOURS[(spots.length + 1) % COTTAGE_COLOURS.length]!;
    cottage(parts, glass, x, y, z, Math.atan2(j.x - x, j.z - z) - Math.PI / 2, 2.2, 2.9, 1.7, theme().palette.wallFamilies[wf]!.tones[0], theme().palette.roofColours[rf]!.rgb); // (door toward the landing)
    spots.push([x, z, 3.5]);
  }
  return spots;
}

/** The static merged geometry of a plan (the glass is separate). */
function buildStatic(plan: Plan, served: number | null = null): Built {
  const parts: BufferGeometry[] = [], glass: BufferGeometry[] = [], rnd = mulberry((plan.seed ^ 0x51ed270b) | 0);
  let built = 0;
  plan.islets.forEach((i, k) => {
    parts.push(isletMesh(i));
    const taken: [number, number, number][] = [];
    if (k === 0 && plan.lamp) { const [x, z] = lighthouseAt(i); lighthouse(parts, glass, x, isletHeightAt(i, x, z), z); taken.push([x, z, 5]); }
    for (let n = 0; n < i.cottages; n++) {
      // A flat spot at the grass level, away from the others and from the tower.
      for (let tries = 0; tries < 60; tries++) {
        const t = rnd() * TAU, rho = 0.3 + rnd() * 0.3, [x, z] = isletPoint(i, t, rho), y = isletY(i, t, rho), flat = [[1.4, 0], [-1.4, 0], [0, 1.6], [0, -1.6]].every(([dx, dz]) => Math.abs(isletHeightAt(i, x + dx!, z + dz!) - y) < 0.45);
        if (y - SEA_Y < 1 || !flat || taken.some(([tx, tz, tr]) => Math.hypot(x - tx, z - tz) < tr + 4)) continue;
        const [wf, rf] = COTTAGE_COLOURS[(k + n) % COTTAGE_COLOURS.length]!;
        cottage(parts, glass, x, y, z, rnd() * TAU, 2.2, 2.9, 1.7, theme().palette.wallFamilies[wf]!.tones[0], theme().palette.roofColours[rf]!.rgb);
        taken.push([x, z, 3.5]);
        break;
      }
    }
    const homes = k === served ? village(parts, glass, i, taken, plan.seed) : [];
    built += homes.length;
    vegetation(parts, i, taken, rnd, homes);
  });
  const statics = parts.length ? mergeGeometries(parts, false)! : new BufferGeometry();
  for (const p of parts) p.dispose();
  const gl = glass.length ? mergeGeometries(glass, false)! : new BufferGeometry();
  for (const g of glass) g.dispose();
  return { statics, glass: gl, lampY: plan.lamp?.y ?? 0, village: built };
}

/** Beam: two opposite soft cones along +x and -x from the origin, each three nested cones (a bright core inside wider, fainter ones: a soft edge), bright at the lamp and fading out (alpha per vertex). */
function beamGeometry(): BufferGeometry {
  const L = 150, cones: BufferGeometry[] = [];
  for (const [r, alpha] of [[5.5, 0.05], [3.6, 0.06], [1.8, 0.08]] as const) {
    const cone = new CylinderGeometry(r, 0.1, L, 10, 5, true), p = cone.getAttribute('position')!, a: number[] = [];
    for (let n = 0; n < p.count; n++) { const t = (p.getY(n) + L / 2) / L; a.push(1, 0.74, 0.34, alpha * (1 - t) ** 1.3); }
    cone.setAttribute('color', new Float32BufferAttribute(a, 4));
    cone.rotateZ(-Math.PI / 2); cone.translate(L / 2, 0, 0);
    const back = cone.clone(); back.rotateY(Math.PI);
    cones.push(cone, back);
  }
  const g = mergeGeometries(cones, false)!;
  for (const c of cones) c.dispose();
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  return g;
}

// ---------------------------------------------------------------- boats

/** Flip triangles of an indexed surface that face the wrong way round `inside` (outward true: away from it). */
function windOut(pos: number[], idx: number[], inside: [number, number, number], outward: boolean): void {
  for (let n = 0; n < idx.length; n += 3) {
    const a = idx[n]! * 3, b = idx[n + 1]! * 3, c = idx[n + 2]! * 3, ux = pos[b]! - pos[a]!, uy = pos[b + 1]! - pos[a + 1]!, uz = pos[b + 2]! - pos[a + 2]!, vx = pos[c]! - pos[a]!, vy = pos[c + 1]! - pos[a + 1]!, vz = pos[c + 2]! - pos[a + 2]!;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, cx = (pos[a]! + pos[b]! + pos[c]!) / 3 - inside[0], cy = (pos[a + 1]! + pos[b + 1]! + pos[c + 1]!) / 3 - inside[1], cz = (pos[a + 2]! + pos[b + 2]! + pos[c + 2]!) / 3 - inside[2];
    if ((nx * cx + ny * cy + nz * cz > 0) !== outward) { const t = idx[n + 1]!; idx[n + 1] = idx[n + 2]!; idx[n + 2] = t; }
  }
}
/** Hull: an open bowl (+x bow, a pointed bow and sheer at both ends), wooden inside, with a gunwale strip. Origin on the rim line at midships. */
function hull(L: number, W: number, D: number, sheer: number, hullHex: number, trimHex: number, woodHex: number): BufferGeometry {
  const ROWS = 4, SEG = 14, pts = (inset: number, depth: number, base: number, pos: number[], idx: number[]) => {
    for (let k = 0; k <= ROWS; k++) {
      const a = (k / ROWS) * (Math.PI / 2), rad = Math.cos(a) * inset;
      for (let j = 0; j < SEG; j++) {
        const p = (j / SEG) * TAU, px = Math.cos(p) * rad, pz = Math.sin(p) * rad, taper = 1 - 0.58 * sstep(0, 1, px) - 0.12 * Math.max(0, -px) ** 2;
        pos.push(px * L / 2, -Math.sin(a) * depth + sheer * px * px, pz * taper * W / 2);
      }
    }
    for (let k = 0; k < ROWS; k++) for (let j = 0; j < SEG; j++) { const a = base + k * SEG + j, b = base + k * SEG + (j + 1) % SEG; idx.push(a, a + SEG, b, a + SEG, b + SEG, b); }
  };
  const gs: BufferGeometry[] = [], mk = (pos: number[], idx: number[], hex: number) => {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    gs.push(bake(g, hex));
  };
  const op: number[] = [], oi: number[] = [], ip: number[] = [], ii: number[] = [], sp: number[] = [], si: number[] = [];
  pts(1, D, 0, op, oi); windOut(op, oi, [0, -D * 0.3, 0], true); mk(op, oi, hullHex);
  pts(0.9, D * 0.82, 0, ip, ii); windOut(ip, ii, [0, -D * 0.3, 0], false); mk(ip, ii, woodHex);
  for (let j = 0; j < SEG; j++) sp.push(op[j * 3]!, op[j * 3 + 1]!, op[j * 3 + 2]!);
  for (let j = 0; j < SEG; j++) sp.push(ip[j * 3]!, ip[j * 3 + 1]! + 0.01, ip[j * 3 + 2]!);
  for (let j = 0; j < SEG; j++) { const b = (j + 1) % SEG; si.push(j, SEG + j, b, SEG + j, SEG + b, b); }
  windOut(sp, si, [0, -3, 0], true); mk(sp, si, trimHex);
  const g = mergeGeometries(gs, false)!;
  for (const p of gs) p.dispose();
  return g;
}
const tri = (pts: [number, number][], depth: number, hex: number, m: Matrix4): BufferGeometry => {
  const s = new Shape(); s.moveTo(pts[0]![0], pts[0]![1]);
  for (const [x, y] of pts.slice(1)) s.lineTo(x, y);
  const g = new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 6 });
  g.translate(0, 0, -depth / 2);
  return bake(g, hex, m);
};
/** A boat of the given kind, built once: local frame +x bow, y up, waterline at y = 0 (rim a little above it), merged with colours. */
function boatGeometry(b: Boat): BufferGeometry {
  const wood = theme().palette.garage, cream = theme().palette.trim, parts: BufferGeometry[] = [], lift = new Matrix4();
  if (b.kind === 2) {
    parts.push(hull(1.5, 0.62, 0.2, 0.1, b.hull, cream, wood));
    parts.push(bake(rbox(0.12, 0.05, 0.52, 0.02), wood, new Matrix4().makeTranslation(0.0, -0.02, 0)));
    for (const s of [-1, 1]) parts.push(bake(rbox(0.9, 0.03, 0.05, 0.015), wood, tf(0.05, 0.1, s * 0.4, s * 0.42)));
    parts.push(bake(ball(), b.coat, tf(-0.08, 0.2, 0, 0, 0.1, 0.17, 0.1)), bake(ball(), theme().palette.skin[0]!, tf(-0.08, 0.41, 0, 0, 0.075, 0.075, 0.075)));
  } else if (b.kind === 1) {
    parts.push(hull(2.6, 0.95, 0.34, 0.14, b.hull, cream, wood));
    parts.push(bake(new CylinderGeometry(0.035, 0.045, 3.6, 8), wood, new Matrix4().makeTranslation(0.35, 1.8, 0)));
    parts.push(tri([[0, 0.35], [-1.55, 0.35], [-0.05, 3.2]], 0.05, cream, tf(0.3, 0.1, 0, 0.06)));
    parts.push(tri([[0, 0.3], [1.1, 0.3], [0.05, 2.7]], 0.04, b.trim === cream ? 0xf0c27b : b.trim, tf(0.45, 0.1, 0, -0.05)));
    parts.push(bake(rbox(1.5, 0.05, 0.05, 0.02), wood, new Matrix4().makeTranslation(-0.45, 0.38, 0)));
  } else {
    parts.push(hull(3.1, 1.15, 0.42, 0.16, b.hull, cream, wood));
    parts.push(bake(rbox(0.85, 0.72, 0.8, 0.14), cream, new Matrix4().makeTranslation(-0.7, 0.34, 0)), bake(rbox(1.05, 0.12, 0.98, 0.05), theme().palette.awning, new Matrix4().makeTranslation(-0.7, 0.74, 0)));
    parts.push(bake(rbox(0.05, 0.3, 0.4, 0.02), theme().palette.glass, new Matrix4().makeTranslation(-0.27, 0.42, 0)));
    parts.push(bake(new CylinderGeometry(0.03, 0.04, 1.5, 8), wood, new Matrix4().makeTranslation(0.45, 0.75, 0)), bake(ball(0.07), theme().palette.lamp, new Matrix4().makeTranslation(0.45, 1.5, 0)));
    parts.push(bake(rbox(0.4, 0.24, 0.34, 0.05), wood, new Matrix4().makeTranslation(0.78, 0.1, 0.18)), bake(rbox(0.34, 0.2, 0.34, 0.05), b.coat, new Matrix4().makeTranslation(0.9, 0.1, -0.22)));
  }
  lift.makeTranslation(0, 0.55 * [0.42, 0.34, 0.2][b.kind]!, 0); // (freeboard: the rim stands a bit over half the hull depth above the water)
  const g = mergeGeometries(parts, false)!;
  for (const p of parts) p.dispose();
  g.applyMatrix4(lift);
  return g;
}

// ---------------------------------------------------------------- halo (shallows, foam) and wake

const WAKE_N = 9, WAKE_STEP = 0.9;
/** Rows of the halo round an islet, as [rho, r, g, b, alpha]: foam at the waterline, turquoise shallows fading out. */
const HALO_ROWS: number[][] = [[0.985, 1, 1, 1, 0], [1, 1, 1, 1, 0.8], [1.035, 1, 1, 1, 0.5], [1.09, 0.41, 0.87, 0.82, 0.55], [1.25, 0.41, 0.87, 0.82, 0.32], [1.55, 0.41, 0.87, 0.82, 0]];
const HALO_Y = SEA_Y + 0.05, HALO_T = 32;

// ---------------------------------------------------------------- scene object

export interface OpenSea {
  group: Group;
  /** Build everything for a map: islets, lighthouse, boats (disposing the previous set). */
  set(seed: number, grid: Grid, maxDistance: number, quality?: Quality): Plan;
  /** Give islet k the ferry's jetty and cottages (null: none). Returns how many cottages were built. */
  serve(k: number | null): number;
  /** The longer fog of the far scenery, for what sails out there (the ferry). */
  haze<M extends Material>(m: M): M;
  /** Advance the animation: boats, wakes, beam (seconds). */
  update(t: number): void;
  /** Light the lamp and the windows and dim the foam from the day light. */
  setLight(light: Pick<Daylight, 'sunI'>): void;
  /** Pose of boat `i` at time t (seconds). */
  boatPose(i: number, t: number): { x: number; z: number; yaw: number };
  /** Draw calls and triangles the feature adds (every mesh counted, the beam too). */
  stats(): { calls: number; triangles: number };
  plan: Plan | null;
  dispose(): void;
}

/**
 * Longer fog for the far scenery: the scene fog (render/scene.ts) is full at about 5.5 island extents, which would hide islets placed past the camera's play area. Same fog colour.
 * Low parts stand in the sea's own mist: below a few units the fog is at least the scene fog (as the sea beside them), so a beach melts into the horizon exactly where the sea does and
 * only the hills, trees, masts and the lighthouse rise out of it, hazed by the longer fog. (Needs the world height: a varying added to the vertex shader.)
 */
function haze<M extends Material>(m: M, near: { value: number }, far: { value: number }): M {
  m.onBeforeCompile = (s) => {
    s.uniforms.uHazeNear = near; s.uniforms.uHazeFar = far;
    s.vertexShader = 'varying float vMistY;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vMistY = (modelMatrix * vec4(transformed, 1.0)).y;');
    s.fragmentShader = 'uniform float uHazeNear;\nuniform float uHazeFar;\nvarying float vMistY;\n' + s.fragmentShader.replace('#include <fog_fragment>', `#ifdef USE_FOG
  float hzFar = smoothstep(uHazeNear, uHazeFar, vFogDepth), hzSea = smoothstep(fogNear, fogFar, vFogDepth);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, max(hzFar, hzSea * (1.0 - smoothstep(${MIST_LO.toFixed(1)}, ${MIST_HI.toFixed(1)}, vMistY))));
#endif`);
  };
  m.customProgramCacheKey = () => 'opensea-haze';
  return m;
}

export function createOpenSea(scene: Scene): OpenSea {
  const group = new Group(), near = { value: 100 }, far = { value: 500 };
  const staticMat = withSeason(haze(new MeshLambertMaterial({ vertexColors: true }), near, far), 'prop'); // (the islets turn with the island, #84)
  const glassMat = haze(new MeshBasicMaterial({ color: theme().palette.glass, vertexColors: true }), near, far);
  const boatMat = haze(new MeshLambertMaterial({ vertexColors: true }), near, far);
  const haloMat = haze(new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), near, far);
  const beamMat = new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false, opacity: 0 });
  const glassDay = new Color(theme().palette.glass), glassNight = new Color(theme().palette.lamp);
  const mats: Material[] = [staticMat, glassMat, boatMat, haloMat, beamMat];
  let meshes: Mesh[] = [], beam: Mesh | null = null, statics: Mesh | null = null, glazing: Mesh | null = null;
  // Boats: the source geometry of each (posed every frame into one buffer), and the halo/wake buffer.
  let boatSrc: { pos: Float32Array; nrm: Float32Array; start: number; count: number }[] = [], boatPos: Float32Array | null = null, boatNrm: Float32Array | null = null, boatGeo: BufferGeometry | null = null;
  let haloGeo: BufferGeometry | null = null, haloFixed = 0;
  const api: OpenSea = {
    group, plan: null,
    set(seed, grid, maxDistance, quality = OPENSEA_QUALITY[OPENSEA_PROFILE]) {
      clear();
      const plan = planOpenSea(seed, grid, maxDistance, quality);
      // What the theme leaves out (R9-TS-06): the plan was drawn in full (same random stream), then trimmed.
      if (!hasOpenSea('islets')) { plan.islets = []; plan.lamp = null; }
      if (!hasOpenSea('boats')) plan.boats = [];
      if (!hasOpenSea('lighthouse')) plan.lamp = null;
      if (!hasOpenSea('cottages')) for (const i of plan.islets) i.cottages = 0;
      api.plan = plan;
      near.value = plan.playRadius * 0.6; far.value = plan.playRadius * 3;
      const built = buildStatic(plan);
      const add = (g: BufferGeometry, m: Material, order = 0) => { const o = new Mesh(g, m); o.renderOrder = order; o.frustumCulled = g === built.statics; group.add(o); meshes.push(o); return o; };
      statics = built.statics.getAttribute('position') ? add(built.statics, staticMat) : null; // (no islets: nothing static to draw)
      glazing = built.glass.getAttribute('position') ? add(built.glass, glassMat, 1) : null;
      // Boats.
      const sources = plan.boats.map(boatGeometry);
      let total = 0;
      boatSrc = sources.map((g) => { const count = g.getAttribute('position')!.count; const s = { pos: Float32Array.from(g.getAttribute('position')!.array), nrm: Float32Array.from(g.getAttribute('normal')!.array), start: total, count }; total += count; return s; });
      if (total) {
        const col = new Float32Array(total * 3);
        sources.forEach((g, n) => col.set(g.getAttribute('color')!.array as Float32Array, boatSrc[n]!.start * 3));
        boatGeo = new BufferGeometry();
        boatGeo.setAttribute('position', new Float32BufferAttribute(total * 3, 3).setUsage(DynamicDrawUsage));
        boatGeo.setAttribute('normal', new Float32BufferAttribute(total * 3, 3).setUsage(DynamicDrawUsage));
        boatPos = boatGeo.getAttribute('position').array as Float32Array; boatNrm = boatGeo.getAttribute('normal').array as Float32Array; // (the attributes copy what they are given: pose into their own arrays)
        boatGeo.setAttribute('color', new Float32BufferAttribute(col, 3));
        add(boatGeo, boatMat, 2);
      }
      for (const g of sources) g.dispose();
      // Halo (static rows) then wakes (3 vertices a section, rewritten every frame).
      const hp: number[] = [], hc: number[] = [], hi: number[] = [];
      for (const i of plan.islets) {
        const base = hp.length / 3;
        for (const [rho, r, g, b, a] of HALO_ROWS as [number, number, number, number, number][]) for (let n = 0; n < HALO_T; n++) { const [x, z] = isletPoint(i, (n / HALO_T) * TAU, rho); hp.push(x, HALO_Y, z); hc.push(r, g, b, a); }
        for (let k = 0; k + 1 < HALO_ROWS.length; k++) for (let n = 0; n < HALO_T; n++) { const a = base + k * HALO_T + n, c = base + k * HALO_T + (n + 1) % HALO_T, b = a + HALO_T, d = c + HALO_T; hi.push(a, b, c, c, b, d); }
      }
      haloFixed = hp.length / 3;
      for (let b = 0; b < plan.boats.length; b++) {
        const base = hp.length / 3;
        for (let k = 0; k < WAKE_N; k++) { hp.push(0, HALO_Y, 0, 0, HALO_Y, 0, 0, HALO_Y, 0); const a = 0.62 * (1 - k / WAKE_N) ** 1.5; hc.push(1, 1, 1, 0, 1, 1, 1, a, 1, 1, 1, 0); }
        for (let k = 0; k + 1 < WAKE_N; k++) { const a = base + k * 3, d = a + 3; hi.push(a, d, a + 1, a + 1, d, d + 1, a + 1, d + 1, a + 2, a + 2, d + 1, d + 2); }
      }
      if (hp.length) {
        haloGeo = new BufferGeometry();
        haloGeo.setAttribute('position', new Float32BufferAttribute(hp, 3).setUsage(DynamicDrawUsage));
        haloGeo.setAttribute('color', new Float32BufferAttribute(hc, 4));
        haloGeo.setIndex(hi);
        add(haloGeo, haloMat, 5);
      }
      if (plan.lamp) {
        beam = add(beamGeometry(), beamMat, 6);
        beam.position.set(plan.lamp.x, plan.lamp.y, plan.lamp.z);
        beam.visible = false;
      }
      scene.add(group);
      api.update(0);
      return plan;
    },
    serve(k) {
      if (!api.plan || !statics) return 0;
      const built = buildStatic(api.plan, k);
      statics.geometry.dispose();
      statics.geometry = built.statics;
      if (glazing) { glazing.geometry.dispose(); glazing.geometry = built.glass; } else built.glass.dispose(); // (every plan has the lantern, so glass there is)
      return built.village;
    },
    haze: (m) => haze(m, near, far),
    update(t) {
      const plan = api.plan;
      if (!plan) return;
      if (boatGeo && boatPos && boatNrm) {
        const bp = boatPos, bn = boatNrm;
        const q = new Quaternion(), qa = new Quaternion(), v = new Vector3(), X = new Vector3(1, 0, 0), Z = new Vector3(0, 0, 1);
        plan.boats.forEach((b, n) => {
          const s = boatSrc[n]!, pose = boatPose(b, t), k = b.kind === 2 ? 1.3 : 1;
          q.setFromAxisAngle(UPV, pose.yaw).multiply(qa.setFromAxisAngle(Z, 0.035 * Math.sin(t * 1.1 + b.bob))).multiply(qa.setFromAxisAngle(X, 0.05 * Math.sin(t * 0.9 + b.bob * 2)));
          const oy = SEA_Y + 0.05 * Math.sin(t * 1.4 + b.bob) * k;
          for (let n3 = 0; n3 < s.count; n3++) {
            const o = (s.start + n3) * 3;
            v.set(s.pos[n3 * 3]!, s.pos[n3 * 3 + 1]!, s.pos[n3 * 3 + 2]!).applyQuaternion(q);
            bp[o] = v.x + pose.x; bp[o + 1] = v.y + oy; bp[o + 2] = v.z + pose.z;
            v.set(s.nrm[n3 * 3]!, s.nrm[n3 * 3 + 1]!, s.nrm[n3 * 3 + 2]!).applyQuaternion(q);
            bn[o] = v.x; bn[o + 1] = v.y; bn[o + 2] = v.z;
          }
        });
        boatGeo.getAttribute('position')!.needsUpdate = true; boatGeo.getAttribute('normal')!.needsUpdate = true;
      }
      if (haloGeo) {
        const a = haloGeo.getAttribute('position')!.array as Float32Array;
        plan.boats.forEach((b, n) => {
          const th = b.theta0 + (b.dir * b.speed * t) / b.r0, half = (b.kind === 2 ? 0.3 : b.kind === 1 ? 0.45 : 0.55);
          for (let k = 0; k < WAKE_N; k++) {
            // Section k is k steps back along the loop (arc length / radius is the angle step).
            const back = th - (b.dir * (k * WAKE_STEP + 0.6)) / b.r0, [x, z] = loopAt(b, back), [x1, z1] = loopAt(b, back + 0.01 * b.dir);
            let nx = -(z1 - z), nz = x1 - x; const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
            const w = half + k * 0.2, o = (haloFixed + n * WAKE_N * 3 + k * 3) * 3;
            a[o] = x + nx * w; a[o + 2] = z + nz * w; a[o + 3] = x; a[o + 5] = z; a[o + 6] = x - nx * w; a[o + 8] = z - nz * w;
          }
        });
        haloGeo.getAttribute('position')!.needsUpdate = true;
      }
      if (beam) beam.rotation.y = t * 0.52; // about one turn in 12 s
    },
    setLight(light) {
      const night = 1 - sstep(1.3, 2.3, light.sunI);
      glassMat.color.copy(glassDay).lerp(glassNight, night);
      if (beam) { beamMat.opacity = night; beam.visible = night > 0.01; }
      const day = 1 - night;
      haloMat.color.setRGB(1, 1, 1).multiplyScalar(0.3 + 0.7 * day);
    },
    boatPose: (i, t) => boatPose(api.plan!.boats[i]!, t),
    stats() {
      let triangles = 0;
      for (const m of meshes) { const g = m.geometry; triangles += (g.index ? g.index.count : g.getAttribute('position')!.count) / 3; }
      return { calls: meshes.length, triangles };
    },
    dispose() { clear(); for (const m of mats) m.dispose(); },
  };
  function clear() {
    for (const m of meshes) { group.remove(m); m.geometry.dispose(); }
    meshes = []; beam = null; statics = null; glazing = null; boatGeo = null; haloGeo = null; boatPos = null; boatNrm = null; boatSrc = []; api.plan = null;
    scene.remove(group);
  }
  return api;
}
