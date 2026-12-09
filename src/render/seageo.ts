import { BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, Matrix4, Quaternion, Shape, SphereGeometry, TubeGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Geometry helpers of the open sea (moved out of opensea.ts so the themes' sea builders can share them without importing the scene code).
const TAU = Math.PI * 2;
const c1 = new Color();
const UPV = new Vector3(0, 1, 0);
export const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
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
export const rbox = (w: number, h: number, d: number, r: number, seg = 1) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.05, h / 2.05, d / 2.05));
export const ball = (r = 1) => new SphereGeometry(r, 7, 5);

/** Surface of revolution (rings from the profile [radius, y, colour], `seg` around), smooth normals, wound outward. */
export function lathe(profile: [number, number, Color][], seg: number): BufferGeometry {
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
/** Flip triangles of an indexed surface that face the wrong way round `inside` (outward true: away from it). */
export function windOut(pos: number[], idx: number[], inside: [number, number, number], outward: boolean): void {
  for (let n = 0; n < idx.length; n += 3) {
    const a = idx[n]! * 3, b = idx[n + 1]! * 3, c = idx[n + 2]! * 3, ux = pos[b]! - pos[a]!, uy = pos[b + 1]! - pos[a + 1]!, uz = pos[b + 2]! - pos[a + 2]!, vx = pos[c]! - pos[a]!, vy = pos[c + 1]! - pos[a + 1]!, vz = pos[c + 2]! - pos[a + 2]!;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, cx = (pos[a]! + pos[b]! + pos[c]!) / 3 - inside[0], cy = (pos[a + 1]! + pos[b + 1]! + pos[c + 1]!) / 3 - inside[1], cz = (pos[a + 2]! + pos[b + 2]! + pos[c + 2]!) / 3 - inside[2];
    if ((nx * cx + ny * cy + nz * cz > 0) !== outward) { const t = idx[n + 1]!; idx[n + 1] = idx[n + 2]!; idx[n + 2] = t; }
  }
}
/** Hull: an open bowl (+x bow, a pointed bow and sheer at both ends), wooden inside, with a gunwale strip. Origin on the rim line at midships. */
export function hull(L: number, W: number, D: number, sheer: number, hullHex: number, trimHex: number, woodHex: number, strakes?: { rows: number; band: number; keel?: number }): BufferGeometry {
  const ROWS = strakes?.rows ?? 4, SEG = 14, pts = (inset: number, depth: number, base: number, pos: number[], idx: number[]) => {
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
  pts(1, D, 0, op, oi); windOut(op, oi, [0, -D * 0.3, 0], true);
  if (strakes) {
    // Clinker planking: every quad of a ring row takes the colour of its strake, alternating plank and shadow-line colour (the lowest strake is the keel colour).
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(op, 3)); g.setIndex(oi); g.computeVertexNormals();
    const out = g.toNonIndexed(), col = new Float32Array(out.getAttribute('position')!.count * 3);
    for (let t = 0; t < col.length / 9; t++) {
      const k = Math.floor(Math.floor(t / 2) / SEG), c = c1.setHex(k === ROWS - 1 && strakes.keel !== undefined ? strakes.keel : k % 2 ? strakes.band : hullHex);
      for (let v = 0; v < 3; v++) { col[t * 9 + v * 3] = c.r; col[t * 9 + v * 3 + 1] = c.g; col[t * 9 + v * 3 + 2] = c.b; }
    }
    out.setAttribute('color', new Float32BufferAttribute(col, 3)); out.deleteAttribute('uv'); g.dispose(); gs.push(out);
  } else mk(op, oi, hullHex);
  pts(0.9, D * 0.82, 0, ip, ii); windOut(ip, ii, [0, -D * 0.3, 0], false); mk(ip, ii, woodHex);
  for (let j = 0; j < SEG; j++) sp.push(op[j * 3]!, op[j * 3 + 1]!, op[j * 3 + 2]!);
  for (let j = 0; j < SEG; j++) sp.push(ip[j * 3]!, ip[j * 3 + 1]! + 0.01, ip[j * 3 + 2]!);
  for (let j = 0; j < SEG; j++) { const b = (j + 1) % SEG; si.push(j, SEG + j, b, SEG + j, SEG + b, b); }
  windOut(sp, si, [0, -3, 0], true); mk(sp, si, trimHex);
  const g = mergeGeometries(gs, false)!;
  for (const p of gs) p.dispose();
  return g;
}
export const tri = (pts: [number, number][], depth: number, hex: number, m: Matrix4): BufferGeometry => {
  const s = new Shape(); s.moveTo(pts[0]![0], pts[0]![1]);
  for (const [x, y] of pts.slice(1)) s.lineTo(x, y);
  const g = new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 6 });
  g.translate(0, 0, -depth / 2);
  return bake(g, hex, m);
};

/** A square sail in the plane x = 0 spanning z in [-w/2, w/2] and y in [y0, y0 + h], bellied toward +x by `belly`, in vertical `stripes` (hex colours, cycled over `n` strips); two-sided, flat shaded, a gentle upward curve on the foot. */
export function sail(w: number, h: number, y0: number, belly: number, stripes: number[], n: number): BufferGeometry {
  const pos: number[] = [], col: number[] = [], ROWS = 4;
  const P = (u: number, v: number): [number, number, number] => [belly * Math.sin(Math.PI * u) * Math.sin(Math.PI * v * 0.9 + 0.15) * 1, y0 + h * v, (u - 0.5) * w * (1 - 0.1 * (1 - v))];
  for (let s = 0; s < n; s++) {
    const c = c1.setHex(stripes[s % stripes.length]!);
    for (let r = 0; r < ROWS; r++) {
      const a = P(s / n, r / ROWS), b = P((s + 1) / n, r / ROWS), d = P((s + 1) / n, (r + 1) / ROWS), e = P(s / n, (r + 1) / ROWS);
      for (const t of [a, b, d, a, d, e, a, d, b, a, e, d]) { pos.push(...t); col.push(c.r, c.g, c.b); }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('color', new Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  return g;
}
/** A rounded tube along a smooth path through `pts` (radius `r0` at the start tapering to `r1`), flat colour: dragon necks, oars, ropes. */
export function tube(pts: [number, number, number][], r0: number, r1: number, hex: number, segs = 10, sides = 6): BufferGeometry {
  const curve = new CatmullRomCurve3(pts.map((p) => new Vector3(...p))), g = new TubeGeometry(curve, segs, 1, sides, false), p = g.getAttribute('position')!;
  // TubeGeometry has unit radius: scale each ring about its centre to the taper.
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, c = curve.getPointAt(t), r = r0 + (r1 - r0) * t;
    for (let j = 0; j <= sides; j++) { const k = i * (sides + 1) + j; p.setXYZ(k, c.x + (p.getX(k) - c.x) * r, c.y + (p.getY(k) - c.y) * r, c.z + (p.getZ(k) - c.z) * r); }
  }
  g.computeVertexNormals();
  return bake(g, hex);
}
/** A bar from A to B (round, `r` thick, 6 sides) with flat colour. */
export function rod(A: [number, number, number], B: [number, number, number], r: number, hex: number): BufferGeometry {
  const a = new Vector3(...A), b = new Vector3(...B), d = b.clone().sub(a), g = new CylinderGeometry(r, r, d.length(), 6, 1);
  const m = new Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.normalize()), new Vector3(1, 1, 1));
  return bake(g, hex, m);
}
