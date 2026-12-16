import { BufferGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, Matrix4, Mesh, MeshBasicMaterial, Quaternion, MeshLambertMaterial, ShaderMaterial, SphereGeometry, TorusGeometry, UniformsLib, UniformsUtils, Vector3, type Scene } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { FLOOR_HEIGHT } from '../config';
import { theme } from '../theme';
import { uw } from './underwater';

/**
 * Glass bubble roofs (R13; Kelp Hollow): every hull is capped by see-through acrylic, in one of three shapes picked per vertex:
 * a dome over the whole footprint (a cluster where hulls stand together), a round pod raised on legs, or a cluster of small bubbles round a bigger one.
 * Under the glass: a floor, a couple of furniture blobs, a plant and a warm lamp. Three draw calls in all: glass (transparent, no depth write), steel and furniture, lamps.
 * The steel deck and collar ring under the glass are drawn by the cottage kit (theme/bay/kit/hab.ts).
 */
const GLASS_VERT = `attribute vec2 aRib; varying vec2 vRib; varying vec3 vN; varying vec3 vV;
#include <fog_pars_vertex>
void main() { vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mvPosition.xyz); vRib = aRib; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`;
/** Clear blue-tinted acrylic: a pale fresnel rim, a soft specular glint, steel ribs where the rib distance is small, a warm glow from inside at night. */
const GLASS_FRAG = `uniform vec3 uColor; uniform vec3 uSteel; uniform float uLight; uniform float uNight; varying vec2 vRib; varying vec3 vN; varying vec3 vV;
#include <fog_pars_fragment>
void main() {
  vec3 v = normalize(vV), n = normalize(vN); if (dot(n, v) < 0.0) n = -n;
  float f = pow(1.0 - dot(n, v), 2.2), inner = 1.0 - f;
  vec3 L = normalize(vec3(-0.35, 0.8, 0.5)); float spec = pow(max(dot(reflect(-L, n), v), 0.0), 26.0);
  vec3 c = mix(uColor * uLight * 0.9, vec3(1.0), min(1.0, f * 0.95) * uLight) + vec3(spec * 0.7 * uLight);
  c = mix(c, vec3(1.0, 0.72, 0.36), uNight * 0.8 * inner);
  float a = 0.15 + 0.68 * f + spec * 0.5 + uNight * 0.3 * inner;
  float rib = 1.0 - smoothstep(0.005, 0.009, min(vRib.x, vRib.y));
  c = mix(c, uSteel * (0.5 + 0.5 * uLight), rib); a = mix(a, 0.96, rib);
  gl_FragColor = vec4(c, a);
#include <fog_fragment>
}`;

const hash = (a: number, b: number) => { let x = (Math.imul(a + 1, 374761393) + Math.imul(b + 7, 668265263)) | 0; x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const PALE = 0xe4d6ae, COUCH = [0xe0705a, 0x3f9aa0, 0xd9a24a, 0x8d7bc4], LEAF = [0x2f8a68, 0x4aa56a, 0x3b7f5a];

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
  const lampColour = new Color(rules.lamp);
  let key = '', meshes: Mesh[] = [], lastOcc: Occupancy | null = null;
  const dispose = () => { for (const m of meshes) { group.remove(m); m.geometry.dispose(); } meshes = []; };

  function sync(grid: Grid, occ: Occupancy, version: number): void {
    const k = `${version}`;
    if (k === key && occ === lastOcc) return;
    key = k; lastOcc = occ;
    dispose();
    const G: BufferGeometry[] = [], S: BufferGeometry[] = [], L: BufferGeometry[] = [], P = grid.positions;
    const flat = (g: BufferGeometry) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; };
    const paint = (g: BufferGeometry, hex: number) => { const c = new Color(hex), n = g.getAttribute('position').count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new Float32BufferAttribute(a, 3)); return g; };
    const solidPart = (g: BufferGeometry, hex: number, m?: Matrix4) => { const f = flat(g); if (m) f.applyMatrix4(m); S.push(paint(f, hex)); };
    const lampPart = (g: BufferGeometry, m: Matrix4) => { const f = flat(g); f.applyMatrix4(m); f.deleteAttribute('normal'); L.push(f); };
    const at = (x: number, y: number, z: number, sx = 1, sy = sx, sz = sx, ry = 0) => new Matrix4().makeRotationY(ry).setPosition(x, y, z).multiply(new Matrix4().makeScale(sx, sy, sz));
    /** A glass sphere (unit sphere scaled to r, centre c): rib distances in metres to four meridians and the equator. */
    const glassSphere = (cx: number, cy: number, cz: number, r: number, ws: number, hs: number) => {
      const g = flat(new SphereGeometry(1, ws, hs)), p = g.getAttribute('position'), rib = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), u = Math.atan2(z, x) / (Math.PI / 2), hr = Math.hypot(x, z); rib[i * 2] = Math.abs(u - Math.round(u)) * (Math.PI / 2) * hr * r; rib[i * 2 + 1] = Math.min(Math.abs(Math.asin(y)), Math.abs(Math.asin(y) - 0.85)) * r; }
      g.setAttribute('aRib', new Float32BufferAttribute(rib, 2));
      g.applyMatrix4(at(cx, cy, cz, r)); G.push(g);
    };
    const strut = (a: Vector3, b: Vector3, rad: number, hex: number) => {
      const d = b.clone().sub(a), len = d.length(), q = new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.normalize()));
      solidPart(new CylinderGeometry(rad, rad, len, 6, 1), hex, new Matrix4().setPosition(a.clone().add(b).multiplyScalar(0.5)).multiply(q));
    };
    /** Furniture on a floor at height y round (x, z): a couch blob, a plant, a table and always a lamp at the centre point (lx, lz). */
    const furnish = (x: number, y: number, z: number, size: number, id: number, count: number, lamp: boolean) => {
      for (let i = 0; i < count; i++) {
        const a = hash(id, 10 + i) * 6.283, d = size * (0.28 + 0.32 * hash(id, 20 + i)), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, r = hash(id, 30 + i);
        if (r < 0.4) { solidPart(new SphereGeometry(1, 8, 5), COUCH[Math.floor(hash(id, 40 + i) * COUCH.length)]!, at(px, y + size * 0.1, pz, size * 0.3, size * 0.13, size * 0.19, a)); solidPart(new SphereGeometry(1, 8, 5), 0xf0e6c8, at(px, y + size * 0.19, pz, size * 0.2, size * 0.07, size * 0.14, a)); }
        else if (r < 0.8) { solidPart(new CylinderGeometry(size * 0.07, size * 0.05, size * 0.12, 8, 1), 0xb06a48, at(px, y + size * 0.06, pz)); solidPart(new SphereGeometry(1, 8, 6), LEAF[Math.floor(hash(id, 50 + i) * LEAF.length)]!, at(px, y + size * 0.24, pz, size * 0.12, size * 0.14, size * 0.12)); }
        else { solidPart(new CylinderGeometry(size * 0.16, size * 0.16, size * 0.025, 10, 1), 0xb09a78, at(px, y + size * 0.14, pz)); solidPart(new CylinderGeometry(size * 0.02, size * 0.02, size * 0.14, 5, 1), 0x6f8790, at(px, y + size * 0.07, pz)); }
      }
      if (lamp) { solidPart(new CylinderGeometry(size * 0.012, size * 0.012, size * 0.3, 5, 1), 0x6f8790, at(x, y + size * 0.15, z)); lampPart(new SphereGeometry(1, 8, 6), at(x, y + size * 0.33, z, size * 0.09)); }
    };
    const mast = (x: number, y: number, z: number) => { solidPart(new CylinderGeometry(0.009, 0.012, 0.5, 5, 1), 0x6f8790, at(x, y + 0.25, z)); solidPart(new SphereGeometry(1, 8, 6), 0xe0705a, at(x, y + 0.42, z, 0.05)); lampPart(new SphereGeometry(1, 6, 4), at(x, y + 0.53, z, 0.022)); };

    for (let v = 0; v < grid.vertexCount; v++) {
      const f = occ.floors(v);
      if (f < 1 || grid.boundary[v]) continue;
      // The four quadrants of the vertex's cell: (vertex, edge midpoint, quad centre, edge midpoint) in the plane, bilinear like the cottage kit's cell.
      const quads: { Q: (s: number, t: number) => [number, number]; base: number }[] = [];
      let dmin = 9, bsum = 0;
      for (const q of grid.vertexQuads[v]!) {
        const c = [0, 1, 2, 3].map((j) => grid.quads[q * 4 + j]!), i = c.indexOf(v);
        const px = (j: number) => P[c[j % 4]! * 2]!, py = (j: number) => P[c[j % 4]! * 2 + 1]!;
        const vx = px(i), vy = py(i), ax = (vx + px(i + 1)) / 2, ay = (vy + py(i + 1)) / 2, bx = (vx + px(i + 3)) / 2, by = (vy + py(i + 3)) / 2, cx = (vx + px(i + 1) + px(i + 2) + px(i + 3)) / 4, cy = (vy + py(i + 1) + py(i + 2) + py(i + 3)) / 4;
        dmin = Math.min(dmin, Math.hypot(ax - vx, ay - vy), Math.hypot(bx - vx, by - vy));
        const sv = c.find((u) => occ.solid(u, f)), fv = c.find((u) => occ.floors(u) > 0), base = f * FLOOR_HEIGHT + (occ.relief ? occ.groundY(sv ?? fv ?? c[0]!) : 0);
        bsum += base;
        quads.push({ Q: (s, t) => [(1 - s) * (1 - t) * vx + s * (1 - t) * ax + s * t * cx + (1 - s) * t * bx, (1 - s) * (1 - t) * vy + s * (1 - t) * ay + s * t * cy + (1 - s) * t * by], base });
      }
      if (!quads.length) continue;
      const vx = P[v * 2]!, vz = -P[v * 2 + 1]!, base = bsum / quads.length + 0.012, tall = f >= 3, r = hash(v, 1), kind = r < 0.5 ? 0 : r < 0.78 ? 1 : 2, id = v * 7 + 3;
      let topY = base;
      if (kind === 0) { // a dome over the whole footprint: a round profile (sin / cos spacing) so the rim meets the collar upright
        const H = 0.8 * dmin, N = 6, ang = (i: number) => (i / N) * (Math.PI / 2);
        topY = base + H;
        quads.forEach(({ Q, base: b0 }, qi) => {
          const y0 = b0 + 0.012, yf = y0 + 0.07; // (the floor and furniture stand a hand above the deck: the steel deck and its collar are drawn by the kit and hid a floor at 2 cm)
          // (square-to-disc map: the rim is a circle through the edge midpoints, round all the way, no pointed corner flares)
          const pos = (s: number, t: number): Vector3 => { const m = Math.max(s, t), l = Math.hypot(s, t), k = l > 1e-6 ? m / l : 0, [x, y] = Q(s * k, t * k); return new Vector3(x, y0 + H * Math.sqrt(Math.max(0, 1 - m * m)), -y); };
          const nrm = (s: number, t: number): Vector3 => { const e = 0.02, a = pos(Math.min(1, s + e), t).sub(pos(Math.max(0, s - e), t)), b = pos(s, Math.min(1, t + e)).sub(pos(s, Math.max(0, t - e))), n = a.cross(b).normalize(); return n.y < 0 ? n.negate() : n; };
          const pa: number[] = [], na: number[] = [], ra: number[] = [];
          const vert = (i: number, j: number) => { const s = Math.sin(ang(i)), t = Math.sin(ang(j)), p = pos(s, t), n = nrm(s, t); pa.push(p.x, p.y, p.z); na.push(n.x, n.y, n.z); ra.push(Math.min(s, t) * dmin, Math.abs(Math.max(s, t) - 0.62) * dmin); };
          for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { for (const [a, b] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]] as const) vert(a, b); }
          const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pa, 3)); g.setAttribute('normal', new Float32BufferAttribute(na, 3)); g.setAttribute('aRib', new Float32BufferAttribute(ra, 2)); G.push(g);
          // floor and furniture: a pale floor plate, a couch or plant per quadrant
          const fp: number[] = [], fn: number[] = [], FS = 6, fq = (i: number) => { const a = (i / FS) * (Math.PI / 2), [x, y] = Q(0.94 * Math.cos(a), 0.94 * Math.sin(a)); return [x, yf, -y]; }, c0 = Q(0, 0), fc = [c0[0], yf, -c0[1]];
          for (let i = 0; i < FS; i++) { fp.push(...fc, ...fq(i), ...fq(i + 1)); fn.push(0, 1, 0, 0, 1, 0, 0, 1, 0); }
          const fg = new BufferGeometry(); fg.setAttribute('position', new Float32BufferAttribute(fp, 3)); fg.setAttribute("normal", new Float32BufferAttribute(fn, 3)); S.push(paint(fg, PALE));
          const [fx, fy] = Q(0.4, 0.38); furnish(fx, yf, -fy, dmin * 0.75, id * 4 + qi, 1, false);
        });
        furnish(vx, base + 0.02, vz, dmin * 0.75, id, 0, true);
      } else if (kind === 1) { // a round pod raised on four legs over the deck
        const R = 0.5 * dmin, cy = base + 0.1 + R, fy = cy - 0.3 * R, fr = Math.sqrt(1 - 0.09) * R;
        topY = cy + R;
        glassSphere(vx, cy, vz, R, 16, 10);
        solidPart(new CylinderGeometry(fr, fr * 0.96, 0.02, 20, 1), PALE, at(vx, fy - 0.01, vz));
        solidPart(new TorusGeometry(fr, 0.016, 5, 20), 0x6f8790, at(vx, fy, vz).multiply(new Matrix4().makeRotationX(Math.PI / 2)));
        for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2, ca = Math.cos(a), sa = Math.sin(a), lat = -0.85; strut(new Vector3(vx + ca * R * 1.0, base, vz + sa * R * 1.0), new Vector3(vx + ca * R * Math.cos(lat), cy + R * Math.sin(lat), vz + sa * R * Math.cos(lat)), 0.017, 0x6f8790); solidPart(new CylinderGeometry(0.045, 0.05, 0.02, 8, 1), 0x6f8790, at(vx + ca * R, base + 0.008, vz + sa * R)); }
        furnish(vx, fy + 0.01, vz, R * 0.95, id, 2, true);
      } else { // a big bubble with a few small ones round it on the deck
        const Rm = 0.42 * dmin, cy = base + 0.8 * Rm;
        topY = cy + Rm;
        glassSphere(vx, cy, vz, Rm, 14, 8);
        const ringR = (r: number) => 0.6 * r;
        solidPart(new TorusGeometry(ringR(Rm), 0.017, 5, 18), 0x6f8790, at(vx, base + 0.004, vz).multiply(new Matrix4().makeRotationX(Math.PI / 2)));
        solidPart(new CylinderGeometry(ringR(Rm) * 0.95, ringR(Rm) * 0.95, 0.02, 16, 1), PALE, at(vx, base + 0.012, vz));
        furnish(vx, base + 0.02, vz, Rm * 0.9, id, 1, true);
        const n = 2 + Math.floor(hash(v, 3) * 2), a0 = hash(v, 4) * 6.283;
        for (let i = 0; i < n; i++) {
          const rs = (0.17 + 0.04 * hash(v, 5 + i)) * dmin, a = a0 + (i * 6.283) / n + (hash(v, 9 + i) - 0.5) * 0.4, d = Rm + rs * 0.55, sx = vx + Math.cos(a) * d, sz = vz + Math.sin(a) * d, sy = base + 0.8 * rs;
          glassSphere(sx, sy, sz, rs, 10, 6);
          solidPart(new TorusGeometry(ringR(rs), 0.013, 5, 12), 0x6f8790, at(sx, base + 0.004, sz).multiply(new Matrix4().makeRotationX(Math.PI / 2)));
          solidPart(new CylinderGeometry(ringR(rs) * 0.95, ringR(rs) * 0.95, 0.02, 12, 1), PALE, at(sx, base + 0.012, sz));
          if (hash(v, 15 + i) < 0.5) { solidPart(new SphereGeometry(1, 7, 5), LEAF[i % LEAF.length]!, at(sx, base + rs * 0.35, sz, rs * 0.4, rs * 0.45, rs * 0.4)); }
          lampPart(new SphereGeometry(1, 6, 4), at(sx, base + rs * 0.95, sz, rs * 0.12));
        }
      }
      if (tall) mast(vx, topY - 0.02, vz);
    }
    const make = (parts: BufferGeometry[], mat: ShaderMaterial | MeshLambertMaterial | MeshBasicMaterial, order: number) => {
      if (!parts.length) return;
      const g = mergeGeometries(parts, false);
      for (const p of parts) p.dispose();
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
