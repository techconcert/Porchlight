import {
  AdditiveBlending, BufferGeometry, CapsuleGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, Object3D, Shape, ExtrudeGeometry, SphereGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PALETTE } from '../../src/config';
import { fbm, SEA_Y, sstep } from './shape';
import { cottage, lam } from './props';
import { foamMaterials, foamRing } from './sea';

export interface IsletSpec {
  name: string; phi: number; dist: number; rx: number; rz: number; height: number; seed: number; yaw?: number;
  /** [x, z] in the island's local frame (units of world), houses to place (nearest suitable ground); */
  houses?: number; trees?: number; cliffs?: boolean; lighthouse?: boolean;
}

const sand = new Color(0xefdba6), grassA = new Color(0x86b45a), grassB = new Color(0x6f9f4c), cliff = new Color(0xb8a48e), cliffHi = new Color(0xd8c9ae), c = new Color();
const islandMat = new MeshLambertMaterial({ vertexColors: true });

/** Height of a distant island at polar (angle t, radius fraction rho): rounded hills inside, a sand shelf, then sinking under the sea. */
function profile(sp: IsletSpec, t: number, rho: number): number {
  const wob = 1 + 0.28 * (fbm(Math.cos(t) * 1.3 + sp.seed, Math.sin(t) * 1.3 + sp.seed * 2) - 0.5) * 2;
  const r = rho / wob;
  const base = sstep(1.15, 0.62, r);
  const hills = 0.65 + 0.7 * fbm(Math.cos(t) * r * 2.2 + sp.seed * 3.1, Math.sin(t) * r * 2.2 - sp.seed);
  return SEA_Y - 0.9 + (sp.height + 0.9) * Math.pow(base, 1.35) * (0.55 + 0.45 * hills * sstep(0.95, 0.5, r));
}

/** One low rounded island (or headland): polar mesh with vertex colours (sand, grass, rock), houses, trees, foam and a shallow halo around it. */
export function createIslet(sp: IsletSpec) {
  const g = new Group();
  const T = 56, K = 16, pos: number[] = [], col: number[] = [], idx: number[] = [];
  const yaw = sp.yaw ?? 0, cy = Math.cos(yaw), sy = Math.sin(yaw);
  const local = (t: number, rho: number) => { const x = Math.cos(t) * rho * sp.rx, z = Math.sin(t) * rho * sp.rz; return [x * cy - z * sy, z * cy + x * sy] as const; };
  const rhoMax = 1.35;
  for (let k = 0; k <= K; k++) for (let i = 0; i < T; i++) {
    const t = (i / T) * Math.PI * 2, rho = k === 0 ? 0 : (k / K) * rhoMax, y = profile(sp, t, rho), [x, z] = local(t, rho), h = y - SEA_Y;
    pos.push(x, y, z);
    const tone = fbm(x * 0.09 + sp.seed, z * 0.09);
    c.copy(grassA).lerp(grassB, tone);
    if (sp.cliffs) c.lerp(cliff, sstep(0.25, 0.8, fbm(x * 0.05 - sp.seed, z * 0.05 + 3)) * sstep(0.3, 1.2, h)).lerp(cliffHi, sstep(0.6, 0.78, tone) * 0.0);
    c.lerp(sand, 1 - sstep(0.05, 0.5, h));
    col.push(c.r, c.g, c.b);
  }
  for (let k = 0; k < K; k++) for (let i = 0; i < T; i++) {
    const a = k * T + i, b = k * T + (i + 1) % T, d = a + T, e = b + T;
    if (k === 0) idx.push(0, T + (i + 1) % T, T + i); else idx.push(a, b, d, b, e, d);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  g.add(new Mesh(geo, islandMat));

  // Shallow halo: foam line at the waterline, then light turquoise fading out (alpha strip on the water).
  {
    const hp: number[] = [], hc: number[] = [], hi: number[] = [], rows = [[-0.015, 1, 1, 1, 0.0], [0.0, 1, 1, 1, 0.7], [0.03, 1, 1, 1, 0.45], [0.06, 0.56, 0.92, 0.86, 0.5], [0.22, 0.56, 0.92, 0.86, 0.34], [0.55, 0.56, 0.92, 0.86, 0.0]];
    for (const [dr, r, gg, b, a] of rows as number[][]) for (let i = 0; i < T; i++) {
      const t = (i / T) * Math.PI * 2;
      let lo = 0, hi = rhoMax; for (let n = 0; n < 24; n++) { const m = (lo + hi) / 2; if (profile(sp, t, m) > SEA_Y) lo = m; else hi = m; }
      const [x, z] = local(t, lo + dr! * 1.0 * (1 + 0.6 * (dr! > 0.1 ? 1 : 0)));
      hp.push(x, SEA_Y + 0.02, z); hc.push(r!, gg!, b!, a!);
    }
    for (let k = 0; k + 1 < rows.length; k++) for (let i = 0; i < T; i++) { const a = k * T + i, b = k * T + (i + 1) % T, d = a + T, e = b + T; hi.push(a, d, b, b, d, e); }
    const hg = new BufferGeometry();
    hg.setAttribute('position', new Float32BufferAttribute(hp, 3));
    hg.setAttribute('color', new Float32BufferAttribute(hc, 4));
    hg.setIndex(hi);
    const hm = new Mesh(hg, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide }));
    hm.renderOrder = 3;
    foamMaterials.push(hm.material as MeshBasicMaterial);
    g.add(hm);
  }

  // Scatter: trees (instanced soft blobs) and houses on gentle ground above the sand.
  const spots: [number, number, number][] = [];
  for (let n = 0; n < 400; n++) {
    const ang = (n * 2.399963) % (Math.PI * 2), r = Math.sqrt((n + 0.5) / 400) * 0.78, y = profile(sp, ang, r), [x, z] = local(ang, r);
    if (y - SEA_Y > 0.6) spots.push([x, y, z]);
  }
  const used: [number, number][] = [];
  const free = (x: number, z: number, d: number) => used.every(([u, w]) => Math.hypot(x - u, z - w) > d);
  const houses = new Group();
  const walls = [0xfbe2ae, 0xf6a872, 0xf8d152, 0xf6f6f2, 0x8ec8e0, 0xee8f86], roofs = [0x6c82ba, 0xb5573f, 0x6d8a58, 0x5e8199, 0x856442];
  let hn = 0;
  for (const [x, y, z] of spots) {
    if (hn >= (sp.houses ?? 0)) break;
    if (!free(x, z, 6.5) || y - SEA_Y > 3.2 || Math.hypot(x - 0, z - 0) < 2) continue;
    const s = 1.9, w = (2.0 + (hn % 2) * 0.5) * s, hh = 1.1 * s;
    const h = cottage({ w, d: 1.7 * s, h: hh, wall: walls[(hn + sp.seed) % walls.length]!, roof: roofs[(hn * 2 + sp.seed) % roofs.length]!, door: false });
    h.position.set(x, y - 0.05, z);
    h.rotation.y = ((hn * 2.1 + sp.seed) % 1.2) - 0.6 + (sp.phi > 2 ? 0.0 : 0.0);
    houses.add(h);
    used.push([x, z]);
    hn++;
  }
  g.add(houses);
  const nT = sp.trees ?? 0;
  if (nT) {
    const trees = new InstancedMesh(new SphereGeometry(1, 8, 6), new MeshLambertMaterial({ color: 0xffffff }), nT);
    const o = new Object3D(); let ti = 0;
    for (const [x, y, z] of spots) {
      if (ti >= nT) break;
      if (!free(x, z, 1.8)) continue;
      const r = 1.1 + 0.9 * fbm(x * 0.7, z * 0.7);
      o.position.set(x, y + r * 0.7, z); o.scale.set(r, r * 1.2, r); o.updateMatrix();
      trees.setMatrixAt(ti, o.matrix);
      trees.setColorAt(ti, c.setHex(0x5f9548).lerp(new Color(0x86a864), fbm(x * 0.3, z * 0.3)));
      used.push([x, z]); ti++;
    }
    trees.count = ti;
    g.add(trees);
  }
  g.position.set(Math.cos(sp.phi) * sp.dist, 0, Math.sin(sp.phi) * sp.dist);
  /** Ground height at an offset (x, z) from the island centre (world axes). */
  const heightAt = (x: number, z: number) => { const lx = (x * cy + z * sy) / sp.rx, lz = (-x * sy + z * cy) / sp.rz; return profile(sp, Math.atan2(lz, lx), Math.hypot(lx, lz)); };
  return { group: g, heightAt };
}

/** Lighthouse: striped rounded tower, gallery, glass lantern and a slow sweeping beam at night. `at` is where the base stands (world). */
export function createLighthouse(scale = 1.6) {
  const g = new Group(), stripe = [0xf6ecd9, 0xd9694f];
  let y = 0;
  const rad = (k: number) => (1.15 - k * 0.1) * scale;
  for (let k = 0; k < 5; k++) {
    const h = 1.5 * scale, m = new Mesh(new CylinderGeometry(rad(k + 1) * 0.92, rad(k) * 0.92, h, 20), lam(stripe[k % 2]!));
    m.position.y = y + h / 2; m.castShadow = true; g.add(m); y += h;
  }
  const base = new Mesh(new CylinderGeometry(rad(0) * 1.2, rad(0) * 1.3, 0.5 * scale, 20), lam(0xb8aeb0)); base.position.y = 0.2 * scale; g.add(base);
  const gal = new Mesh(new CylinderGeometry(rad(5) * 1.55, rad(5) * 1.4, 0.22 * scale, 20), lam(PALETTE.iron)); gal.position.y = y + 0.1 * scale; g.add(gal);
  const lanternMat = new MeshBasicMaterial({ color: 0x9ec4d8 });
  const lantern = new Mesh(new CylinderGeometry(rad(5) * 0.85, rad(5) * 0.85, 0.9 * scale, 16), lanternMat); lantern.position.y = y + 0.66 * scale; g.add(lantern);
  const cap = new Mesh(new SphereGeometry(rad(5) * 1.0, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), lam(PALETTE.awning)); cap.position.y = y + 1.1 * scale; cap.scale.y = 1.1; g.add(cap);
  const top = new Mesh(new SphereGeometry(0.16 * scale, 8, 6), lam(PALETTE.iron)); top.position.y = y + 1.1 * scale + rad(5) * 1.15; g.add(top);
  const lampY = y + 0.66 * scale;
  // Beam: two opposite soft cones (additive, alpha fading along the length) on a rotating pivot.
  const pivot = new Group(); pivot.position.y = lampY; g.add(pivot);
  const L = 120, cone = new CylinderGeometry(0.1, 5.5, L, 16, 12, true), cp = cone.getAttribute('position')!, ca: number[] = [];
  for (let i = 0; i < cp.count; i++) { const t = (cp.getY(i) + L / 2) / L; ca.push(1, 0.92, 0.65, 0.34 * t * t); }
  cone.setAttribute('color', new Float32BufferAttribute(ca, 4));
  cone.rotateZ(Math.PI / 2); cone.translate(L / 2, 0, 0); // along +x from the lamp
  const beamMat = new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, opacity: 0 });
  const b1 = new Mesh(cone, beamMat), b2 = new Mesh(cone, beamMat); b2.rotation.y = Math.PI; b2.scale.set(0.6, 0.6, 0.6);
  pivot.add(b1, b2);
  const halo = new Mesh(new SphereGeometry(0.9 * scale, 12, 8), new MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }));
  halo.position.y = lampY; g.add(halo);
  return {
    group: g, pivot,
    setNight(n: number) { beamMat.opacity = n; (halo.material as MeshBasicMaterial).opacity = 0.55 * n; lanternMat.color.setHex(0x9ec4d8).lerp(new Color(0xfff0b0), n); },
    sweep(sec: number) { pivot.rotation.y = sec * 0.42; },
  };
}

const rb = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 3, r);
/** Small drifting boat: rounded hull, cabin or sail, lantern; `kind` 0 = fishing boat, 1 = sailboat, 2 = rowing dinghy. Foam ring at the waterline. */
export function createBoat(kind: 0 | 1 | 2, hull: number, trim: number) {
  const g = new Group(), body = new Group();
  const s = kind === 2 ? 0.7 : 1;
  const hl = new Mesh(new CapsuleGeometry(0.5 * s, 2.0 * s, 6, 14), lam(hull)); hl.rotation.z = Math.PI / 2; hl.scale.set(1, 1, 0.9); hl.scale.x = 1; hl.position.y = 0.05; body.add(hl);
  hl.scale.set(0.55, 1, 1); // flatten (y after rotation: scale.x acts on capsule radial dir -> squash the height)
  const rim = new Mesh(new CapsuleGeometry(0.5 * s, 2.0 * s, 4, 14), lam(trim)); rim.rotation.z = Math.PI / 2; rim.scale.set(0.2, 1.04, 1.04); rim.position.y = 0.3 * s; body.add(rim);
  if (kind === 0) {
    const cab = new Mesh(rb(0.9, 0.7, 0.8, 0.12), lam(0xf6ecd9)); cab.position.set(-0.35, 0.65, 0); body.add(cab);
    const roof = new Mesh(rb(1.05, 0.14, 0.95, 0.06), lam(0xd9694f)); roof.position.set(-0.35, 1.05, 0); body.add(roof);
    const w = new Mesh(rb(0.05, 0.25, 0.4, 0.02), windowMatRef()); w.position.set(0.12, 0.7, 0); body.add(w);
  } else if (kind === 1) {
    const mast = new Mesh(new CylinderGeometry(0.04, 0.05, 3.4, 8), lam(0x9a6a43)); mast.position.set(0.1, 1.9, 0); body.add(mast);
    const sh = new Shape(); sh.moveTo(0, 0); sh.lineTo(1.7, 0); sh.quadraticCurveTo(0.5, 1.5, 0, 3.0); sh.closePath();
    const sail = new Mesh(new ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.02, bevelSegments: 2 }), lam(0xf6ecd9));
    sail.rotation.y = Math.PI / 2; sail.position.set(0.15, 0.5, -0.02); body.add(sail);
  } else {
    const seat = new Mesh(rb(0.12, 0.08, 0.7, 0.03), lam(0x9a6a43)); seat.position.set(0.1, 0.32, 0); body.add(seat);
  }
  const lamp = new Mesh(new SphereGeometry(0.08, 8, 6), lampMat); lamp.position.set(kind === 1 ? 1.2 : 0.9, 0.55, 0); body.add(lamp);
  body.traverse((o) => { if (o instanceof Mesh) o.castShadow = false; });
  g.add(body);
  const foam = foamRing(1, 0.5, 0.5); foam.scale.set(2.4 * s, 1, 1.3 * s); g.add(foam); // oval foam under the hull (kept at sea level)
  return { group: g, body, foam };
}
const lampMat = new MeshBasicMaterial({ color: 0xffd98a });
let _w: MeshBasicMaterial | null = null;
const windowMatRef = () => (_w ??= new MeshBasicMaterial({ color: 0x7fb2cc }));
export const setBoatNight = (n: number) => { lampMat.color.setHex(0xe8d8b0).lerp(new Color(0xffc060), n); windowMatRef().color.setHex(0x7fb2cc).lerp(new Color(0xffd48a), n); };
