import { BufferGeometry, CapsuleGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, ShaderMaterial, SphereGeometry, UniformsLib, UniformsUtils, type Scene } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { FLOOR_HEIGHT } from '../config';
import { theme } from '../theme';
import { uw } from './underwater';

/**
 * Glass vault roofs (R14; Kelp Hollow): every habitat is capped by see-through acrylic. Hulls of the same height that touch share ONE vault: a smooth height field over the whole roof region,
 * round at the rim (a vertical-ish quarter ellipse over the region's outline, inset a hand from the walls so it sits inside the steel collar), rising to a gentle crown. The outline is the exact wall line of the
 * dual cells (edge midpoint to quad centre), so the vault follows the footprint and joins its neighbours with no seam. Under the glass: a pale floor, a few props (tables with stools, couches, bunks, plants, lamps) and residents.
 * Three draw calls in all: glass (transparent, no depth write), floor and furniture, lamps. The steel deck under the glass is drawn by the cottage kit (theme/bay/kit/hab.ts).
 */
const GLASS_VERT = `attribute float aX; varying float vX; varying vec3 vW; varying vec3 vNW; varying vec3 vN; varying vec3 vV;
#include <fog_pars_vertex>
void main() { vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vNW = normal; vW = position; vX = aX; vV = normalize(-mvPosition.xyz); gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`;
/** Clear blue-tinted acrylic: a pale fresnel rim, a soft specular glint, thin steel ribs on a world lattice (width kept constant on the curved skin), a steel rim band at the foot, a warm glow from inside at night. */
const GLASS_FRAG = `uniform vec3 uColor; uniform vec3 uSteel; uniform float uLight; uniform float uNight; varying float vX; varying vec3 vW; varying vec3 vNW; varying vec3 vN; varying vec3 vV;
#include <fog_pars_fragment>
void main() {
  vec3 v = normalize(vV), n = normalize(vN); if (dot(n, v) < 0.0) n = -n;
  float f = pow(1.0 - dot(n, v), 2.2), inner = 1.0 - f;
  vec3 L = normalize(vec3(-0.35, 0.8, 0.5)); float spec = pow(max(dot(reflect(-L, n), v), 0.0), 26.0);
  vec3 c = mix(uColor * uLight * 0.9, vec3(1.0), min(1.0, f * 0.95) * uLight) + vec3(spec * 0.25 * uLight);
  c = mix(c, vec3(1.0, 0.72, 0.36), uNight * 0.3 * inner);
  float a = 0.13 + 0.68 * f + spec * 0.15 + uNight * 0.1 * inner;
  vec2 q = abs(fract(vW.xz / 0.5 + 0.5) - 0.5) * 0.5; float w = 0.0055 * clamp(abs(vNW.y), 0.3, 1.0), d = min(q.x, q.y), fw = fwidth(d) + 1e-5;
  float rib = 1.0 - smoothstep(w, w + fw, d);
  c = mix(c, uSteel * (0.5 + 0.5 * uLight), rib); a = mix(a, 0.95, rib);
  gl_FragColor = vec4(c, a);
#include <fog_fragment>
}`;

const hash = (a: number, b: number) => { let x = (Math.imul(a + 1, 374761393) + Math.imul(b + 7, 668265263)) | 0; x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const COUCH = [0xe0705a, 0x3f9aa0, 0xd9a24a, 0x8d7bc4], LEAF = [0x2f8a68, 0x4aa56a, 0x3b7f5a], SKIN = [0xe8b690, 0xc98a62, 0x8f5d3e, 0xf0c8a0], SHIRT = [0xe0705a, 0x3f9aa0, 0xd9a24a, 0x8d7bc4, 0xf0e6c8, 0x5a7fc4];

/** The vault's plan: the rim sits INSET inside the wall line, the lattice of height samples is SP apart, distances are looked up within DMAX of the outline. */
const BLUR = 14, SPM = 0.15, SPF = 0.45, FLOORS = [0xc79a62, 0x5fa5a0, 0x9b8fc4, 0x8fb58a], INSET = 0.07, SP = 0.05, DMAX = 1.3, BK = 0.9, FLOOR_UP = 0.07, SEG_EPS = 1e-9;

interface Region { cells: number[]; f: number; base: number }
interface Built { G: BufferGeometry[]; S: BufferGeometry[]; L: BufferGeometry[] }

export function createDomeView(scene: Scene) {
  const group = new Group();
  group.name = 'domes';
  scene.add(group);
  const rules = theme().build.domes!;
  const glass = new ShaderMaterial({
    vertexShader: GLASS_VERT, fragmentShader: GLASS_FRAG, transparent: true, depthWrite: false, side: DoubleSide, fog: true,
    uniforms: UniformsUtils.merge([UniformsLib.fog, { uColor: { value: new Color(rules.glass) }, uSteel: { value: new Color(rules.steel) }, uLight: { value: 1 }, uNight: { value: 0 } }]),
  });
  const solid = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }), lampMat = new MeshBasicMaterial({ color: rules.lamp });
  // The night glow takes each surface's own colour, so furniture and residents stay readable against the lit floor.
  solid.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb * 1.7;'); };
  const lampColour = new Color(rules.lamp);
  let key = '', meshes: Mesh[] = [], lastOcc: Occupancy | null = null, cacheGrid: Grid | null = null;
  /** Built geometry per region signature (cells, floors, base height): an edit elsewhere in the town rebuilds only the vaults it touched. */
  const cache = new Map<string, Built>();
  const dropCache = () => { for (const b of cache.values()) for (const g of [...b.G, ...b.S, ...b.L]) g.dispose(); cache.clear(); };
  const dispose = () => { for (const m of meshes) { group.remove(m); m.geometry.dispose(); } meshes = []; };

  const flat = (g: BufferGeometry) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; };
  const paint = (g: BufferGeometry, hex: number) => { const c = new Color(hex), n = g.getAttribute('position').count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new Float32BufferAttribute(a, 3)); return g; };
  const at = (x: number, y: number, z: number, sx = 1, sy = sx, sz = sx, ry = 0) => new Matrix4().makeRotationY(ry).setPosition(x, y, z).multiply(new Matrix4().makeScale(sx, sy, sz));

  /** One roof region: the vault, its floor, props and residents. Plan coordinates are (x, z) with z = -grid y. */
  function buildRegion(grid: Grid, reg: Region, id: number): Built {
    const inReg = new Set(reg.cells), P = grid.positions, G: BufferGeometry[] = [], S: BufferGeometry[] = [], L: BufferGeometry[] = [];
    let SCL = 1, AX = 0, AZ = 0; // (props are drawn at 1:1 round their own anchor, then scaled up by SCL so they read from above)
    const solidPart = (g: BufferGeometry, hex: number, m?: Matrix4) => { const f = flat(g); if (m) f.applyMatrix4(m); if (SCL !== 1) { f.translate(-AX, -yf, -AZ); f.scale(SCL, SCL, SCL); f.translate(AX, yf, AZ); } S.push(paint(f, hex)); };
    const lampPart = (g: BufferGeometry, m: Matrix4) => { const f = flat(g); f.applyMatrix4(m); f.deleteAttribute('normal'); L.push(f); };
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
        if (!inReg.has(u1)) segs.push([ax, az, cx, cz]);
        if (!inReg.has(u3)) segs.push([cx, cz, bx, bz]);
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
    /** Signed distance to the wall outline (positive inside the region), capped at DMAX. */
    const sd = (x: number, z: number): number => {
      const k = bk(x, z), ql = bq.get(k), sl = bs.get(k);
      let inside = false;
      if (ql) for (const i of ql) { const q = ql && quads[i]!; if (inTri(x, z, q[0]!, q[1]!, q[2]!, q[3]!, q[4]!, q[5]!) || inTri(x, z, q[0]!, q[1]!, q[4]!, q[5]!, q[6]!, q[7]!)) { inside = true; break; } }
      let d = DMAX;
      if (sl) for (const i of sl) {
        const s = segs[i]!, dx = s[2]! - s[0]!, dz = s[3]! - s[1]!, l2 = dx * dx + dz * dz + SEG_EPS, t = Math.max(0, Math.min(1, ((x - s[0]!) * dx + (z - s[1]!) * dz) / l2));
        d = Math.min(d, Math.hypot(x - s[0]! - dx * t, z - s[1]! - dz * t));
      }
      return inside ? d : -d;
    };
    // ---- lattice of samples: the signed distance, blurred so convex corners round off (a straight wall's linear field is unchanged) and the crown has no crease
    const MARGIN = 10, i0 = Math.floor(minX / SP) - MARGIN, i1 = Math.ceil(maxX / SP) + MARGIN, j0 = Math.floor(minZ / SP) - MARGIN, j1 = Math.ceil(maxZ / SP) + MARGIN, W = i1 - i0 + 1, Hh = j1 - j0 + 1;
    let nodeSd = new Float32Array(W * Hh), tmp = new Float32Array(W * Hh);
    for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) nodeSd[j * W + i] = Math.max(-0.45, sd((i0 + i) * SP, (j0 + j) * SP));
    for (let pass = 0; pass < BLUR; pass++) {
      for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { const k = j * W + i; tmp[k] = (nodeSd[j * W + Math.max(0, i - 1)]! + 2 * nodeSd[k]! + nodeSd[j * W + Math.min(W - 1, i + 1)]!) / 4; }
      for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { const k = j * W + i; nodeSd[k] = (tmp[Math.max(0, j - 1) * W + i]! + 2 * tmp[k]! + tmp[Math.min(Hh - 1, j + 1) * W + i]!) / 4; }
    }
    const sdB = (x: number, z: number): number => {
      const fx = x / SP - i0, fz = z / SP - j0, i = Math.max(0, Math.min(W - 2, Math.floor(fx))), j = Math.max(0, Math.min(Hh - 2, Math.floor(fz))), tx = Math.max(0, Math.min(1, fx - i)), tz = Math.max(0, Math.min(1, fz - j));
      const a = nodeSd[j * W + i]!, b = nodeSd[j * W + i + 1]!, c = nodeSd[(j + 1) * W + i]!, d = nodeSd[(j + 1) * W + i + 1]!;
      return (a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz;
    };
    const grad = (x: number, z: number, e: number): [number, number] => {
      const gx = sdB(x + e, z) - sdB(x - e, z), gz = sdB(x, z + e) - sdB(x, z - e), l = Math.hypot(gx, gz) || 1; return [gx / l, gz / l];
    };
    let maxSd = 0, mx = 0, mz = 0;
    for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { const d = nodeSd[j * W + i]!; if (d > maxSd) { maxSd = d; mx = (i0 + i) * SP; mz = (j0 + j) * SP; } }
    if (maxSd <= INSET + 0.05) return { G, S, L };
    const R = Math.max(0.2, Math.min(0.5, maxSd - INSET)), PSC = 1.4, Hmax = 1.0 * R + 0.06, y0 = reg.base + 0.012, yf = y0 + FLOOR_UP, FLOOR = FLOORS[Math.floor(hash(id, 99) * FLOORS.length)]!;
    /** Height above the deck for a signed distance. */
    const hf = (d: number) => {
      const x = Math.max(0, Math.min(1, (d - INSET) / R)), t = Math.max(0, Math.min(1, (d - INSET - R) / (2 * R)));
      return Hmax * (1 - Math.pow(1 - x, 2.1) + 0.15 * t * t * (3 - 2 * t));
    };
    const slope = (d: number) => Math.min(6, (hf(d + 0.012) - hf(d - 0.012)) / 0.024);
    /**
     * A skin over the region on a lattice of spacing `sp`: every triangle is clipped against the contour d = `lvl` of the blurred field (exact crossings, so the rim is a clean polyline), and the clipped polygons are fanned.
     * `glassSkin` gives each vertex its height, a slope normal and the rim distance; the floor is flat. Returns the contour segments (for the steel rim ribbon).
     */
    const skin = (sp: number, lvl: number, glassSkin: boolean) => {
      const gp: number[] = [], gn: number[] = [], gx: number[] = [], tris: number[] = [], rim: number[] = [];
      const ci0 = Math.floor(minX / sp) - 2, ci1 = Math.ceil(maxX / sp) + 2, cj0 = Math.floor(minZ / sp) - 2, cj1 = Math.ceil(maxZ / sp) + 2, CW = ci1 - ci0 + 1, CH = cj1 - cj0 + 1;
      type PV = { x: number; z: number; d: number; k: number };
      const nodes: PV[] = [], nodeV = new Int32Array(CW * CH).fill(-1);
      for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const x = (ci0 + i) * sp, z = (cj0 + j) * sp; nodes.push({ x, z, d: sdB(x, z), k: j * CW + i }); }
      const vtx = (x: number, z: number, d: number): number => {
        const n = gp.length / 3;
        if (glassSkin) { const [ux, uz] = grad(x, z, 0.045), sl = slope(d), nl = Math.hypot(sl * ux, 1, sl * uz); gp.push(x, y0 + hf(d), z); gn.push(-sl * ux / nl, 1 / nl, -sl * uz / nl); gx.push(Math.max(0, d - INSET)); } else gp.push(x, yf, z);
        return n;
      };
      const vOf = (p: PV): number => p.k >= 0 ? (nodeV[p.k]! >= 0 ? nodeV[p.k]! : (nodeV[p.k] = vtx(p.x, p.z, p.d))) : vtx(p.x, p.z, lvl);
      const clip = (t: PV[]) => {
        const poly: PV[] = [];
        for (let e = 0; e < 3; e++) {
          const a = t[e]!, b = t[(e + 1) % 3]!, ia = a.d >= lvl, ib = b.d >= lvl;
          if (ia) poly.push(a);
          if (ia !== ib) { const u = (lvl - a.d) / (b.d - a.d); poly.push({ x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, d: lvl, k: -1 }); }
        }
        if (poly.length < 3) return;
        const ids = poly.map(vOf);
        for (let q = 1; q < poly.length - 1; q++) tris.push(ids[0]!, ids[q]!, ids[q + 1]!);
        if (!glassSkin) return;
        const edge = poly.findIndex((p, i) => p.k < 0 && poly[(i + 1) % poly.length]!.k < 0);
        if (edge >= 0) { const p = poly[edge]!, q = poly[(edge + 1) % poly.length]!, dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, w = 0.017, ex = 0.012, y = y0 + 0.014;
          const c = (x: number, z: number) => rim.push(x, y, z);
          const ax0 = p.x - ux * ex, az0 = p.z - uz * ex, bx0 = q.x + ux * ex, bz0 = q.z + uz * ex;
          c(ax0 - uz * w, az0 + ux * w); c(ax0 + uz * w, az0 - ux * w); c(bx0 + uz * w, bz0 - ux * w); c(ax0 - uz * w, az0 + ux * w); c(bx0 + uz * w, bz0 - ux * w); c(bx0 - uz * w, bz0 + ux * w);
        }
      };
      for (let j = 0; j < CH - 1; j++) for (let i = 0; i < CW - 1; i++) {
        const a = nodes[j * CW + i]!, b = nodes[j * CW + i + 1]!, c = nodes[(j + 1) * CW + i + 1]!, d = nodes[(j + 1) * CW + i]!;
        if (a.d < lvl && b.d < lvl && c.d < lvl && d.d < lvl) continue;
        clip([a, c, b]); clip([a, d, c]);
      }
      const g = new BufferGeometry(); g.setIndex(tris); g.setAttribute('position', new Float32BufferAttribute(gp, 3));
      if (glassSkin) { g.setAttribute('normal', new Float32BufferAttribute(gn, 3)); g.setAttribute('aX', new Float32BufferAttribute(gx, 1)); }
      return { g, rim };
    };
    const gs = skin(SPM, INSET, true);
    G.push(gs.g.toNonIndexed()); gs.g.dispose();
    const fs = skin(SPF, INSET + 0.03, false), fn = flat(fs.g); fs.g.dispose();
    const fnrm = new Float32Array(fn.getAttribute('position').count * 3); for (let i = 1; i < fnrm.length; i += 3) fnrm[i] = 1;
    fn.setAttribute('normal', new Float32BufferAttribute(fnrm, 3)); S.push(paint(fn, FLOOR));
    if (gs.rim.length) { const rg = new BufferGeometry(); rg.setAttribute('position', new Float32BufferAttribute(gs.rim, 3)); const nn = new Float32Array(gs.rim.length); for (let i = 1; i < nn.length; i += 3) nn[i] = 1; rg.setAttribute('normal', new Float32BufferAttribute(nn, 3)); S.push(paint(rg, 0x6f8790)); }
    // ---- props: the glass above a point must clear the prop with a hand to spare
    const room = (x: number, z: number, h: number, m = 0.1) => { const d = sdB(x, z); return d >= INSET + m && y0 + hf(d) >= yf + h + 0.05; };
    const stool = (x: number, z: number, hex: number) => solidPart(new CylinderGeometry(0.03, 0.026, 0.07, 6, 1), hex, at(x, yf + 0.035, z));
    const person = (x: number, z: number, h: number, k: number, ry: number) => {
      // a resident: legs and torso in a shirt, arms, a head with hair, scaled to h (the people outside are 0.325)
      const s = h / 0.3, shirt = SHIRT[Math.floor(hash(k, 61) * SHIRT.length)]!, skin = SKIN[Math.floor(hash(k, 62) * SKIN.length)]!;
      solidPart(new CylinderGeometry(0.03, 0.03, 0.12, 6, 1), 0x3d4b63, at(x, yf + 0.06 * s, z, s));
      solidPart(new CylinderGeometry(0.036, 0.034, 0.1, 6, 1), shirt, at(x, yf + 0.17 * s, z, s));
      solidPart(new SphereGeometry(1, 6, 4), skin, at(x, yf + 0.27 * s, z, 0.034 * s));
      solidPart(new SphereGeometry(1, 6, 4), 0x4a3426, at(x, yf + 0.285 * s, z, 0.036 * s, 0.024 * s, 0.036 * s, ry));
    };
    const prop = (x: number, z: number, kind: number, k: number) => {
      const a = hash(k, 3) * 6.283;
      if (kind === 0) { // a table with two stools and a resident
        solidPart(new CylinderGeometry(0.1, 0.1, 0.012, 6, 1), 0xb09a78, at(x, yf + 0.12, z)); solidPart(new CylinderGeometry(0.018, 0.018, 0.12, 6, 1), 0x6f8790, at(x, yf + 0.06, z));
        solidPart(new CylinderGeometry(0.028, 0.028, 0.02, 6, 1), 0xf0e6c8, at(x + 0.03, yf + 0.133, z - 0.02));
        for (const sgn of [-1, 1]) stool(x + Math.cos(a) * 0.17 * sgn, z + Math.sin(a) * 0.17 * sgn, COUCH[Math.floor(hash(k, 4 + sgn) * COUCH.length)]!);
        if (hash(k, 5) < 0.7) person(x + Math.cos(a) * 0.17, z + Math.sin(a) * 0.17, 0.23, k, a);
      } else if (kind === 1) { // a couch with a cushion
        const c = COUCH[Math.floor(hash(k, 6) * COUCH.length)]!;
        solidPart(new SphereGeometry(1, 6, 4), c, at(x, yf + 0.05, z, 0.14, 0.05, 0.075, a)); solidPart(new SphereGeometry(1, 6, 4), c, at(x - Math.sin(a) * 0.06, yf + 0.1, z - Math.cos(a) * 0.06, 0.14, 0.06, 0.03, a));
        solidPart(new SphereGeometry(1, 6, 4), 0xf0e6c8, at(x, yf + 0.1, z, 0.045, 0.02, 0.04, a));
        if (hash(k, 7) < 0.6) person(x, z, 0.2, k, a);
      } else if (kind === 2) { // a bunk: two mattresses between four posts
        for (const lv of [0.05, 0.13]) { solidPart(new CapsuleGeometry(0.045, 0.14, 2, 6), COUCH[(Math.floor(hash(k, 8) * 4) + (lv > 0.1 ? 1 : 0)) % 4]!, at(x, yf + lv, z, 1, 0.5, 1.1, a).multiply(new Matrix4().makeRotationZ(Math.PI / 2))); }
        for (const [px, pz] of [[-0.1, -0.05], [-0.1, 0.05], [0.1, -0.05], [0.1, 0.05]] as const) { const c = Math.cos(a), s = Math.sin(a); solidPart(new CylinderGeometry(0.008, 0.008, 0.17, 6, 1), 0x6f8790, at(x + px * c - pz * s, yf + 0.085, z + px * s + pz * c)); }
      } else { // a plant in a pot
        solidPart(new CylinderGeometry(0.04, 0.03, 0.07, 6, 1), 0xb06a48, at(x, yf + 0.035, z)); solidPart(new SphereGeometry(1, 6, 4), LEAF[Math.floor(hash(k, 9) * LEAF.length)]!, at(x, yf + 0.12, z, 0.07, 0.085, 0.07));
        solidPart(new SphereGeometry(1, 6, 4), LEAF[Math.floor(hash(k, 10) * LEAF.length)]!, at(x + 0.03, yf + 0.17, z + 0.02, 0.045));
      }
    };
    const lamp = (x: number, z: number) => { solidPart(new CylinderGeometry(0.009, 0.009, 0.2, 6, 1), 0x6f8790, at(x, yf + 0.1, z)); lampPart(new SphereGeometry(1, 6, 4), at(x, yf + 0.22, z, 0.034)); };
    const heights = [0.22, 0.14, 0.2, 0.2];
    for (const v of reg.cells) {
      const vx = P[v * 2]!, vz = -P[v * 2 + 1]!, k = v * 7 + id;
      // candidate spots: the vertex and the middle of the way to each quad centre
      const spots: [number, number][] = [[vx, vz]];
      for (const q of grid.vertexQuads[v]!) { const c = [0, 1, 2, 3].map((j) => grid.quads[q * 4 + j]!); spots.push([(vx + c.reduce((s, u) => s + P[u * 2]!, 0) / 4) / 2, (vz - c.reduce((s, u) => s + P[u * 2 + 1]!, 0) / 4) / 2]); }
      let lit = false;
      spots.forEach(([x, z], n) => {
        const kind = Math.floor(hash(k, 20 + n) * 4), r = hash(k, 40 + n);
        if (n === 0) { if (room(x, z, 0.27)) { lamp(x + 0.01, z + 0.01); lit = true; } return; }
        if (r < 0.55 && room(x, z, (heights[kind]! + (kind === 0 ? 0.08 : 0)) * PSC, [0.3, 0.2, 0.2, 0.1][kind])) { SCL = PSC; AX = x; AZ = z; prop(x, z, kind, k * 5 + n); SCL = 1; }
      });
      if (!lit && spots[1] && room(spots[1][0], spots[1][1], 0.27)) lamp(spots[1][0], spots[1][1]);
    }
    if (reg.f >= 3) { // buoy mast on the crown
      const my = y0 + hf(maxSd);
      solidPart(new CylinderGeometry(0.009, 0.012, 0.5, 6, 1), 0x6f8790, at(mx, my - 0.02 + 0.25, mz)); solidPart(new SphereGeometry(1, 6, 4), 0xe0705a, at(mx, my + 0.4, mz, 0.05)); lampPart(new SphereGeometry(1, 6, 4), at(mx, my + 0.51, mz, 0.022));
    }
    return { G, S, L };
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
      regions.push({ cells: cells.sort((a, c) => a - c), f: occ.floors(v), base: b / cells.length });
    }
    const G: BufferGeometry[] = [], S: BufferGeometry[] = [], L: BufferGeometry[] = [], used = new Set<string>();
    for (const r of regions) {
      const sig = `${r.f}|${r.base.toFixed(3)}|${r.cells.join(',')}`;
      let b = cache.get(sig);
      if (!b) { b = buildRegion(grid, r, r.cells[0]!); cache.set(sig, b); }
      used.add(sig); G.push(...b.G); S.push(...b.S); L.push(...b.L);
    }
    if (cache.size > used.size + 400) for (const [s, b] of cache) if (!used.has(s)) { for (const g of [...b.G, ...b.S, ...b.L]) g.dispose(); cache.delete(s); }
    const make = (parts: BufferGeometry[], mat: ShaderMaterial | MeshLambertMaterial | MeshBasicMaterial, order: number) => {
      if (!parts.length) return;
      const g = mergeGeometries(parts, false);
      const m = new Mesh(g, mat);
      m.renderOrder = order; m.frustumCulled = false;
      group.add(m); meshes.push(m);
    };
    make(S, solid, 0); make(L, lampMat, 1); make(G, glass, 6);
  }

  return {
    group, sync, dispose,
    /** `day` 0..1 (the sun's strength): the glass dims toward dusk and glows warm from inside at night; lamps and furniture lift. */
    setLight(_sun: number) {
      const night = uw.uNight.value, d = 1 - night; // (the world's own day and night blend, 0 by day)
      glass.uniforms.uLight!.value = 0.5 + 0.5 * d; glass.uniforms.uNight!.value = night;
      solid.emissive.setRGB(0.6, 0.38, 0.16).multiplyScalar(night * 0.9);
      lampMat.color.copy(lampColour).multiplyScalar(0.7 + 0.9 * night);
    },
    get count() { return meshes.length; },
  };
}
