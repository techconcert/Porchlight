// Frostfjord's open sea (R10 FF-D02): a beacon fire on a stone cairn, a Viking longship (clinker hull, curled dragon prow, shields along the rail, striped square sail, rowers at their oars), a trader's byrding, small faerings, a knarr as the
// ferry, turf longhouses on the islets and a steel-green fjord. Shared geometry helpers are render/seageo.ts; the Bay's lighthouse, sailboats and motor ferry are not used here.
import { BufferGeometry, Color, CylinderGeometry, Matrix4 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ball, bake, hull, rbox, rod, sail, tf, tri, tube } from '../../render/seageo';
import type { OpenSeaKit, SeaBoat } from '../kits';
import type { FerryKit } from '../ferry';
import type { Theme } from '../types';
import { FERRY_LENGTH } from '../ferry';
import { Builder, RGB, circleSec, col, mulc, roundRect, sweep } from '../geo';
import { timberJetty } from '../seashared';
import { palette } from './palette';
import { residents } from './residents';
import { figureGeometry, placeFigure } from '../people';
import { sstep } from '../../util';

const SLATE = 0x8a949c, TURF = 0x5f7e3f, PLANK = 0x4a3626, OAK = 0x8a6a44, OAK_D = 0x5a4532, CREAM = 0xf1e8d2, RED = 0xb53a2c, IRON = 0x34333a;
const SHIELDS = [0xd7b13f, RED, CREAM, 0x3a5a86, RED, 0xd7b13f];
const c1 = new Color(), c2 = new Color();
const merge = (parts: BufferGeometry[]): BufferGeometry => { const g = mergeGeometries(parts, false)!; for (const p of parts) p.dispose(); return g; };
const cyl = (r0: number, r1: number, h: number, hex: number, m: Matrix4, seg = 8) => bake(new CylinderGeometry(r1, r0, h, seg, 1), hex, m);
const noise = (a: number, b: number) => { const h = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return h - Math.floor(h); };

// ------------------------------------------------------------------ beacon cairn
const MAST_H = 4.7;
function cairn(parts: BufferGeometry[], _glass: BufferGeometry[], x: number, y: number, z: number): void {
  const y0 = y - 0.3, stone = (px: number, py: number, pz: number) => c1.setHex(SLATE).lerp(c2.setHex(0x6f7a84), 0.5 + 0.5 * Math.sin(px * 3.1 + pz * 2.3 + py * 4.1)).multiplyScalar(0.92 + 0.14 * noise(px * 3, pz * 3));
  // Dry-stone cairn: rings of flattened rounded stones, each ring smaller and higher.
  const ring = (n: number, r: number, yy: number, s: number, off: number) => { for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + off + 0.3 * noise(k, n), rr = r * (0.9 + 0.2 * noise(k + 3, n)); parts.push(bake(ball(), stone, tf(x + Math.cos(a) * rr, y0 + yy, z + Math.sin(a) * rr, a, s * 1.15, s * 0.62, s))); } };
  ring(11, 2.5, 0.28, 0.95, 0.1); ring(9, 1.85, 0.8, 0.82, 0.5); ring(7, 1.25, 1.3, 0.7, 0.2); ring(5, 0.62, 1.75, 0.6, 0.9);
  parts.push(bake(ball(), stone, tf(x, y0 + 1.8, z, 0.4, 1.15, 0.8, 1.0)));
  // The beacon pole stands in the cairn: a timber mast, a ladder up one side, three stays, and an iron fire basket on a plank platform at the head.
  const top = y0 + MAST_H;
  parts.push(cyl(0.12, 0.09, MAST_H - 1.4, PLANK, new Matrix4().makeTranslation(x, y0 + 1.4 + (MAST_H - 1.4) / 2, z), 7));
  for (const s of [-1, 1]) parts.push(rod([x + 0.3, y0 + 1.6, z + s * 0.15], [x + 0.3, top - 0.4, z + s * 0.15], 0.03, OAK_D));
  for (let k = 0; k < 8; k++) parts.push(rod([x + 0.3, y0 + 2.0 + k * 0.3, z - 0.15], [x + 0.3, y0 + 2.0 + k * 0.3, z + 0.15], 0.022, OAK));
  for (const s of [0, 1, 2]) { const a = (s / 3) * Math.PI * 2 + 0.5; parts.push(rod([x + Math.cos(a) * 1.0, y0 + 1.5, z + Math.sin(a) * 1.0], [x, top - 0.9, z], 0.05, OAK_D)); }
  parts.push(cyl(0.55, 0.5, 0.1, OAK, new Matrix4().makeTranslation(x, top - 0.45, z), 9));
  const by = top - 0.4;
  for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; parts.push(rod([x + Math.cos(a) * 0.3, by, z + Math.sin(a) * 0.3], [x + Math.cos(a) * 0.58, by + 0.75, z + Math.sin(a) * 0.58], 0.035, IRON)); }
  parts.push(cyl(0.56, 0.6, 0.07, IRON, new Matrix4().makeTranslation(x, by + 0.75, z), 10), cyl(0.42, 0.44, 0.06, IRON, new Matrix4().makeTranslation(x, by + 0.38, z), 10));
  for (let k = 0; k < 3; k++) parts.push(cyl(0.07, 0.07, 0.65, 0x3a2a1f, tf(x, by + 0.1 + k * 0.07, z, k * 1.05).multiply(new Matrix4().makeRotationZ(Math.PI / 2 + (k - 1) * 0.35)), 6));
  // A stack of firewood at the foot, a few boulders round the cairn.
  for (let r = 0; r < 3; r++) for (let k = 0; k < 4 - r; k++) parts.push(cyl(0.11, 0.11, 0.9, 0x6b4a30, tf(x - 2.5, y0 + 0.12 + r * 0.2, z + 1.2 + (k - (3 - r) / 2) * 0.23, 0.3).multiply(new Matrix4().makeRotationZ(Math.PI / 2)), 6));
  for (let k = 0; k < 6; k++) { const a = k * 2.4 + 1.0, d = 3.2 + (k % 3) * 0.6, r = 0.8 + (k % 4) * 0.3; parts.push(bake(ball(), stone, tf(x + Math.cos(a) * d, y - 0.55 + r * 0.25, z + Math.sin(a) * d, a, r * 1.2, r * 0.62, r))); }
}

// ------------------------------------------------------------------ turf longhouse
function longhouse(parts: BufferGeometry[], glass: BufferGeometry[], x: number, y: number, z: number, yaw: number, w0: number, d0: number): void {
  const w = w0 * 0.95, d = d0 * 1.3, wh = 0.62, at = (lx: number, ly: number, lz: number) => tf(x, y, z, yaw).multiply(new Matrix4().makeTranslation(lx, ly, lz));
  parts.push(bake(rbox(w, wh, d, 0.2, 1), (px, py, pz) => c1.setHex(0x7b7468).multiplyScalar(0.92 + 0.14 * noise(px * 6, pz * 6 + py * 5)), tf(x, y + wh / 2 - 0.1, z, yaw)));
  // Turf roof: a rounded, heavy diamond running down nearly to the ground; sod courses in the colour.
  const hw = w / 2 + 0.34, a = hw / 0.565, sy = 0.95, peak = 0.7071 * a * sy * 0.8, base = y + wh - 0.28;
  const m = tf(x, base, z, yaw).multiply(new Matrix4().makeScale(1, sy, 1)).multiply(new Matrix4().makeRotationZ(Math.PI / 4)).multiply(new Matrix4().makeScale(a, a, d + 0.2));
  parts.push(bake(rbox(1, 1, 1, 0.17, 2), (_px, py, pz) => c1.setHex(TURF).lerp(c2.setHex(0x44602d), 0.5 * (1 - sstep(base, base + peak * 0.9, py))).multiplyScalar(0.92 + 0.16 * Math.sin(py * 22 + noise(Math.round(pz * 4), 1) * 3)), m));
  // Gable ends: a plank triangle just proud of the turf, gable horns crossed over each ridge end, a smoke hole on the ridge.
  const ridge = base + peak * 0.9, gw = hw * 0.8;
  for (const s of [-1, 1]) {
    parts.push(tri([[-gw, 0], [gw, 0], [0, ridge - base - 0.05]], 0.05, PLANK, tf(x, base + 0.02, z, yaw).multiply(new Matrix4().makeTranslation(0, 0, s * (d / 2 + 0.12)))));
    for (const k of [-1, 1]) parts.push(bake(new CylinderGeometry(0.035, 0.035, 0.8, 5), PLANK, tf(x, ridge - 0.1, z, yaw).multiply(new Matrix4().makeTranslation(0, 0, s * (d / 2 + 0.17))).multiply(new Matrix4().makeRotationZ(k * 0.6))));
  }
  parts.push(bake(rbox(0.34, 0.2, 0.4, 0.07), 0x2f2a26, tf(x, ridge - 0.02, z, yaw)));
  // Door in the +x wall, a lit slit window on each long wall.
  parts.push(bake(rbox(0.08, 0.5, 0.36, 0.03), 0x4a3626, at(w / 2 - 0.01, 0.25, d * 0.12)));
  for (const s of [-1, 1]) glass.push(bake(new CylinderGeometry(0.1, 0.1, 0.06, 6), 0xffffff, at(s * (w / 2 - 0.0), wh * 0.55, -d * 0.18).multiply(new Matrix4().makeRotationZ(Math.PI / 2))));
}

// ------------------------------------------------------------------ boats
const lift = (g: BufferGeometry, k: number): BufferGeometry => g.applyMatrix4(new Matrix4().makeTranslation(0, k, 0));
const halfBeam = (px: number, W: number) => Math.sqrt(Math.max(0, 1 - px * px)) * (1 - 0.58 * sstep(0, 1, px) - 0.12 * Math.max(0, -px) ** 2) * W / 2;
const oar = (x: number, s: number, hb: number, y: number, len: number) => merge([rod([x, y, s * hb * 0.9], [x - 0.22, y - 0.28, s * (hb + len)], 0.022, OAK), bake(rbox(0.12, 0.02, 0.22, 0.01), OAK, new Matrix4().makeTranslation(x - 0.24, y - 0.3, s * (hb + len + 0.08)))]);
/** A curled prow (neck sweeping up and back; a carved head when `head`) at (x0, y0), pointing along `dir` (+1 bow, -1 stern), scale k. */
function dragon(parts: BufferGeometry[], x0: number, y0: number, dir: number, k: number, head: boolean): void {
  const p = (dx: number, dy: number): [number, number, number] => [x0 + dir * dx * k, y0 + dy * k, 0];
  parts.push(tube([p(-0.1, -0.05), p(0.08, 0.22), p(0.2, 0.55), p(0.2, 0.88), p(0.08, 1.08), p(-0.08, 1.06), p(-0.14, 0.92)], 0.065 * k, head ? 0.04 * k : 0.032 * k, OAK_D, 12, 6));
  if (head) {
    parts.push(bake(ball(), 0xc9a04a, tf(x0, y0 + 0.96 * k, 0, 0, 0.1 * k, 0.085 * k, 0.07 * k)), bake(rbox(0.16 * k, 0.05 * k, 0.07 * k, 0.02), 0xc9a04a, new Matrix4().makeTranslation(x0 + dir * 0.1 * k, y0 + 0.99 * k, 0)));
    for (const s of [-1, 1]) parts.push(bake(new CylinderGeometry(0.0, 0.025 * k, 0.1 * k, 5), 0xc9a04a, new Matrix4().makeTranslation(x0 - dir * 0.04 * k, y0 + 1.1 * k, s * 0.05 * k)));
  }
}
function longship(): BufferGeometry {
  const L = 4.8, W = 1.1, D = 0.34, sheer = 0.2, parts: BufferGeometry[] = [];
  parts.push(hull(L, W, D, sheer, 0xa88050, PLANK, OAK, { rows: 8, band: 0x765636, keel: 0x4a3626 }));
  const hx = L / 2;
  dragon(parts, hx - 0.05, sheer * 0.98, 1, 1, true); dragon(parts, -hx + 0.05, sheer * 0.98, -1, 0.8, false);
  // Shields hung along the rail, both sides, alternating colours; oars through every other port.
  const n = 8;
  for (let i = 0; i < n; i++) {
    const px = -0.78 + (1.56 * i) / (n - 1), x = px * hx, hb = halfBeam(px, W), yR = sheer * px * px;
    for (const s of [-1, 1]) parts.push(bake(new CylinderGeometry(0.12, 0.12, 0.035, 9), SHIELDS[i % SHIELDS.length]!, tf(x, yR + 0.04, s * (hb + 0.02)).multiply(new Matrix4().makeRotationX(Math.PI / 2))), bake(ball(0.035), 0x6f6a60, new Matrix4().makeTranslation(x, yR + 0.04, s * (hb + 0.05))));
    if (i % 2 === 0) for (const s of [-1, 1]) {
      parts.push(oar(x - 0.1, s, hb, yR + 0.1, 1.0));
      // one of the village on the bench at every oar, facing aft
      parts.push(figureGeometry(residents.figure, { x: x - 0.02, y: 0.075, z: s * hb * 0.5, yaw: -1.57, s: 1.2, seed: 1 + ((i + (s > 0 ? 3 : 0)) % 8), coat: col(SHIELDS[(i + (s > 0 ? 2 : 1)) % SHIELDS.length]!), sit: 'sit' }));
    }
  }
  const mx = 0.1, mh = 4.3, sw = 2.1, sh = 1.95, sy = mh - sh - 0.25;
  parts.push(cyl(0.05, 0.035, mh, OAK_D, new Matrix4().makeTranslation(mx, mh / 2, 0), 7), rod([mx - 0.02, sy + sh, -sw / 2], [mx - 0.02, sy + sh, sw / 2], 0.03, OAK));
  const s = sail(sw * 0.94, sh, sy, 0.36, [RED, CREAM], 8); s.applyMatrix4(new Matrix4().makeTranslation(mx + 0.02, 0, 0)); parts.push(s);
  parts.push(rod([-hx * 0.8, 0.1, W * 0.28], [-hx * 0.97, -0.2, W * 0.34], 0.035, OAK)); // steering oar
  for (const x of [-0.5, 0.7]) parts.push(bake(rbox(0.1, 0.05, W * 0.72, 0.02), OAK_D, new Matrix4().makeTranslation(x, 0.05, 0)));
  return lift(merge(parts), 0.55 * D);
}
function faering(b: SeaBoat): BufferGeometry {
  const L = 1.9, W = 0.64, D = 0.22, parts: BufferGeometry[] = [];
  parts.push(hull(L, W, D, 0.15, 0xa88050, PLANK, OAK, { rows: 6, band: 0x765636 }));
  for (const s of [-1, 1]) parts.push(oar(-0.05, s, halfBeam(-0.05 / 0.95, W), 0.14, 0.7));
  parts.push(bake(rbox(0.1, 0.05, W * 0.8, 0.02), OAK_D, new Matrix4().makeTranslation(-0.05, 0.06, 0)), figureGeometry(residents.figure, { x: -0.05, y: 0.085, z: 0, yaw: -1.57, s: 1.35, seed: 0, coat: col(b.coat), sit: 'sit' }));
  parts.push(rod([0.95, 0.12, 0], [1.05, 0.34, 0], 0.03, OAK_D), rod([-0.95, 0.12, 0], [-1.05, 0.34, 0], 0.03, OAK_D));
  return lift(merge(parts), 0.55 * D);
}
/** A trader's byrding: short, broad and deep, upright stems with no beast's head and no shields, barrels and bales under a hide, a brown wool sail with one blue cloth, a steersman and a passenger. */
function byrding(b: SeaBoat): BufferGeometry {
  const L = 3.4, W = 1.3, D = 0.46, sheer = 0.26, hx = L / 2, parts: BufferGeometry[] = [];
  parts.push(hull(L, W, D, sheer, 0x8c6a42, 0x2f241b, 0xb08c5c, { rows: 8, band: 0x5f4630, keel: 0x3a2b20 }));
  for (const s of [-1, 1]) parts.push(rod([s * (hx - 0.06), sheer * 0.8, 0], [s * (hx + 0.06), sheer + 0.5, 0], 0.055, OAK_D), bake(ball(0.075), OAK_D, new Matrix4().makeTranslation(s * (hx + 0.06), sheer + 0.52, 0)));
  // the cargo amidships: a hide-covered heap, barrels and a chest
  parts.push(bake(rbox(0.82, 0.28, 0.74, 0.13), 0x9a7a58, new Matrix4().makeTranslation(-0.12, 0.17, 0)), rod([-0.34, 0.32, -0.36], [-0.34, 0.32, 0.36], 0.018, 0xc9b080), rod([0.1, 0.32, -0.36], [0.1, 0.32, 0.36], 0.018, 0xc9b080));
  for (const [x, z] of [[0.55, -0.22], [0.62, 0.17], [0.84, -0.04]] as const) parts.push(cyl(0.14, 0.14, 0.36, 0x7a5432, new Matrix4().makeTranslation(x, 0.18, z), 8), cyl(0.147, 0.147, 0.05, IRON, new Matrix4().makeTranslation(x, 0.28, z), 8));
  const mx = 0.28, mh = 3.0, sw = 1.9, sh = 1.35, sy = mh - sh - 0.2;
  parts.push(cyl(0.055, 0.04, mh, OAK_D, new Matrix4().makeTranslation(mx, mh / 2, 0), 7), rod([mx - 0.02, sy + sh, -sw / 2], [mx - 0.02, sy + sh, sw / 2], 0.035, OAK));
  parts.push(sail(sw * 0.94, sh, sy, 0.32, [0xb08a5e, 0x9a744c, 0x3a5a86, 0x9a744c, 0xb08a5e], 5).applyMatrix4(new Matrix4().makeTranslation(mx + 0.02, 0, 0)));
  for (const s of [-1, 1]) parts.push(oar(0.95, s, halfBeam(0.95 / hx, W), sheer * 0.4 + 0.08, 0.6));
  parts.push(rod([-hx * 0.7, 0.3, W * 0.3], [-hx * 0.93, -0.22, W * 0.42], 0.04, OAK)); // steering oar
  parts.push(figureGeometry(residents.figure, { x: -1.12, y: 0.13, z: 0.12, yaw: 1.57, s: 1.3, seed: 4, coat: col(b.coat) }));
  parts.push(figureGeometry(residents.figure, { x: -0.3, y: 0.3, z: -0.05, yaw: 0, s: 1.2, seed: 7, coat: col(b.trim), sit: 'sit' }));
  return lift(merge(parts), 0.55 * D);
}
const boat = (b: SeaBoat): BufferGeometry => (b.kind === 2 ? faering(b) : b.kind === 1 ? byrding(b) : longship());

// ------------------------------------------------------------------ ferry: a knarr
const oak = col(OAK), oakD = col(OAK_D), plank = col(0x9a7a4c), plankD = col(0x6f5436), redC = col(RED), creamC = col(CREAM), crate = col(0x9a7440);
function knarr(b: Builder): void {
  const L = FERRY_LENGTH / 2;
  const strake = (y: number, wd: number, hh: number, c: RGB) => sweep(b, [[-L, y, 0], [-L * 0.5, y, 0], [0, y, 0], [L * 0.5, y, 0], [L, y, 0]], roundRect(wd, hh, hh * 0.45, 2), () => c, { scale: (t) => 1 - 0.33 * Math.max(0, Math.abs(t - 0.5) * 2 - 0.55) / 0.45, full: true, round: 0.3 });
  strake(0.08, 0.8, 0.2, plankD); strake(0.22, 1.1, 0.16, plank); strake(0.35, 1.22, 0.14, plankD); strake(0.46, 1.26, 0.1, plank);
  // Raised, curled stem and stern posts.
  for (const s of [-1, 1]) sweep(b, [[s * (L - 0.1), 0.3, 0], [s * (L + 0.05), 0.68, 0], [s * (L + 0.12), 1.0, 0], [s * (L + 0.02), 1.18, 0], [s * (L - 0.1), 1.14, 0]], circleSec(0.06, 7), () => oakD, { up: [0, 0, 1], full: true, round: 0.4 });
  // Half deck forward and aft, an open hold amidships holding cargo.
  for (const [x0, x1] of [[-L + 0.15, -0.9], [1.0, L - 0.15]] as const) sweep(b, [[x0, 0.5, 0], [x1, 0.5, 0]], roundRect(1.0, 0.05, 0.02, 1), () => plank, { round: 0.2, full: true });
  sweep(b, [[-0.9, 0.3, 0], [1.0, 0.3, 0]], roundRect(1.0, 0.04, 0.015, 1), () => plankD, { round: 0.2, full: true });
  for (const [x, z, k] of [[-0.3, 0.2, 1], [0.35, -0.22, 0.88], [0.1, 0.25, 0.95]] as const) sweep(b, [[x - 0.17, 0.5, z], [x + 0.17, 0.5, z]], roundRect(0.34, 0.34, 0.05, 1), () => mulc(crate, k), { up: [0, 1, 0], full: true, round: 0.2 });
  for (const [x, z] of [[-0.55, -0.2], [0.65, 0.2]] as const) sweep(b, [[x, 0.32, z], [x, 0.7, z]], circleSec(0.14, 9), (t) => mulc(oak, 0.85 + 0.2 * t), { up: [1, 0, 0], full: true, round: 0.3 });
  // Mast, yard, striped square sail (red and cream), steering oar, two people.
  sweep(b, [[0.1, 0.36, 0], [0.1, 2.5, 0]], circleSec(0.05, 7), () => oakD, { up: [1, 0, 0], full: true, round: 0.4 });
  sweep(b, [[0.09, 2.2, -0.85], [0.09, 2.2, 0.85]], circleSec(0.03, 6), () => oak, { up: [0, 1, 0], full: true, round: 0.4 });
  for (let i = 0; i < 6; i++) { const z = -0.7 + i * 0.28, c = i % 2 ? creamC : redC; sweep(b, [[0.13, 0.85, z], [0.3, 1.5, z], [0.13, 2.15, z]], roundRect(0.265, 0.025, 0.01, 1), () => c, { up: [1, 0, 0], round: 0.1 }); }
  sweep(b, [[-L + 0.2, 0.55, 0.48], [-L - 0.05, 0.1, 0.54]], circleSec(0.035, 5), () => oak, { up: [0, 1, 0], full: true, round: 0.4 });
  for (const [x, z, k] of [[1.2, 0.2, 0], [-1.25, -0.1, 1]] as const) placeFigure(residents.figure, b, { x, y: 0.52, z, yaw: Math.sign(x) * 1.57, s: 1.2, seed: 3 * k, coat: col(palette.coats[k]!) });
}
const jetty = (b: Builder, length: number, depth: number) => timberJetty(b, length, depth, col(0x8c7b66), col(0x3b2e24), 23);
export const ferry: FerryKit = { boat: knarr, jetty, note: 'The knarr is calling at your landing' };

export const openSea = (bay: OpenSeaKit): OpenSeaKit => ({
  ...bay,
  beacon: { lampY: MAST_H - 0.05, build: cairn, fire: { size: 1.5 } },
  boat,
  cottage: longhouse,
  halo: [0.56, 0.74, 0.76],
  leaves: [0x3f6a52, 0x35594a, 0x4a7660],
});
export const seaParts = (bay: Theme): Pick<Theme, 'openSea' | 'ferry' | 'piers'> => ({ openSea: openSea(bay.openSea), ferry, piers: { plain: true, racks: true, boats: true } });
