// Hearthmoor's open sea (R10 HM-D02): a stone beacon tower with a fire basket, river punts, round coracles and the rare cog, a broad timber ferry barge, thatched wattle-and-daub huts on
// the islets, and a grey-green North Sea. Everything builds from the shared geometry helpers (render/seageo.ts); the Bay's lighthouse, sailboats and motor ferry are not used here.
import { BufferGeometry, Color, CylinderGeometry, Matrix4 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ball, bake, hull, lathe, rbox, rod, sail, tf, tri } from '../../render/seageo';
import type { OpenSeaKit, SeaBoat, SurroundKit } from '../kits';
import type { FerryKit } from '../ferry';
import type { SkyKey, Theme } from '../types';
import { FERRY_LENGTH } from '../ferry';
import { Builder, RGB, blob, circleSec, col, mulc, roundRect, sweep } from '../geo';
import { timberJetty } from '../seashared';
import { palette } from './palette';
import { residents } from './residents';
import { figureGeometry, placeFigure } from '../people';
import { HM } from './palette';
import { sstep } from '../../util';

const DAUB = 0xeadbb8, TIMBER = HM.timber, THATCH = HM.thatch, STONE = HM.stone, IRON = 0x35323a, OAK = 0x8a6a44, OAK_D = 0x6a4c30, CREAM = 0xf1e8d2, BANNER = HM.banner;
const PLANK_L = 0xa88050, PLANK_D = 0x765636;
const ROCK = new Color(0xb4a38e), ROCK_HI = new Color(0xd6c9b0), c1 = new Color();
const merge = (parts: BufferGeometry[]): BufferGeometry => { const g = mergeGeometries(parts, false)!; for (const p of parts) p.dispose(); return g; };
const cyl = (r0: number, r1: number, h: number, hex: number, m: Matrix4, seg = 8) => bake(new CylinderGeometry(r1, r0, h, seg, 1), hex, m);

// ------------------------------------------------------------------ beacon tower
const TOWER_H = 6.6;
/** Rock lumps round a foot: flattened rounded stones. */
export function footRocks(parts: BufferGeometry[], x: number, y: number, z: number, n: number, d0: number): void {
  for (let k = 0; k < n; k++) {
    const a = k * 2.4 + 0.4, d = d0 + (k % 3) * 0.7, r = 1.1 + (k % 4) * 0.35;
    parts.push(bake(ball(), (px, py, pz) => c1.copy(ROCK).lerp(ROCK_HI, 0.3 + 0.4 * (0.5 + 0.5 * Math.sin(px * 1.7 + pz * 2.3))).multiplyScalar(0.92 + 0.12 * Math.sin(py * 3)), tf(x + Math.cos(a) * d, y - 0.55 + r * 0.25, z + Math.sin(a) * d, a, r * 1.2, r * 0.62, r)));
  }
}
function tower(parts: BufferGeometry[], _glass: BufferGeometry[], x: number, y: number, z: number): void {
  const y0 = y - 0.3, light = new Color(STONE), dark = new Color(STONE).multiplyScalar(0.84), P: [number, number, Color][] = [];
  const add = (r: number, yy: number, c: Color) => P.push([r, yy, c]);
  const foot = new Color(0x867e72);
  add(0.01, 0, foot); add(2.3, 0.02, foot); add(2.5, 0.3, foot); add(2.25, 0.75, foot); add(1.95, 0.95, foot);
  // Courses of dressed stone: a band every 0.42, alternating light and dark, the wall drawing in as it rises.
  const yb = 0.95, yt = 5.9, rad = (yy: number) => 1.9 - 0.62 * ((yy - yb) / (yt - yb)), N = 12;
  for (let s = 0; s < N; s++) { const a = yb + ((yt - yb) * s) / N, b = yb + ((yt - yb) * (s + 1)) / N, c = s % 2 ? dark : light; add(rad(a), a, c); add(rad(b), b - 0.001, c); }
  // A corbelled head: the wall steps out under the parapet.
  add(rad(yt) + 0.06, yt, foot); add(1.5, yt + 0.12, foot); add(1.78, yt + 0.32, foot); add(1.78, yt + 0.62, light); add(1.5, yt + 0.68, foot); add(0.01, yt + 0.68, foot);
  const g = lathe(P, 18);
  g.applyMatrix4(tf(x, y0, z)); g.deleteAttribute('uv'); parts.push(g);
  const top = y0 + yt + 0.68;
  // Parapet: eight rounded merlons round the platform.
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; parts.push(bake(rbox(0.5, 0.52, 0.34, 0.07), STONE, tf(x + Math.cos(a) * 1.58, top + 0.24, z + Math.sin(a) * 1.58, -a))); }
  // The fire basket: an iron cage on a stone plinth (rods flaring to a rim, a hoop), logs inside.
  parts.push(cyl(0.45, 0.4, 0.28, 0x6f685c, new Matrix4().makeTranslation(x, top + 0.14, z), 8));
  const by = top + 0.28;
  for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; parts.push(rod([x + Math.cos(a) * 0.3, by, z + Math.sin(a) * 0.3], [x + Math.cos(a) * 0.62, by + 0.8, z + Math.sin(a) * 0.62], 0.035, IRON)); }
  parts.push(cyl(0.6, 0.64, 0.07, IRON, new Matrix4().makeTranslation(x, by + 0.8, z), 10), cyl(0.44, 0.46, 0.06, IRON, new Matrix4().makeTranslation(x, by + 0.4, z), 10));
  for (let k = 0; k < 3; k++) parts.push(cyl(0.07, 0.07, 0.7, 0x3a2a1f, tf(x, by + 0.12 + k * 0.07, z, k * 1.05).multiply(new Matrix4().makeRotationZ(Math.PI / 2 + (k - 1) * 0.35)), 6));
  // Door (a low oak door in a stone surround), two arrow slits and a timber stair-hatch bracket.
  parts.push(bake(rbox(0.62, 1.0, 0.3, 0.08), 0x6f685c, tf(x + 1.78, y0 + 1.35, z, Math.PI / 2 - 0.0)), bake(rbox(0.44, 0.84, 0.3, 0.09), 0x6b4a30, tf(x + 1.82, y0 + 1.28, z, Math.PI / 2)));
  for (const [yy, a] of [[3.1, 1.2], [4.5, -1.4]] as const) parts.push(bake(rbox(0.1, 0.5, 0.3, 0.03), 0x2a2622, tf(x + Math.cos(a) * (rad(yy) + 0.03), y0 + yy, z + Math.sin(a) * (rad(yy) + 0.03), -a + Math.PI / 2)));
  footRocks(parts, x, y, z, 7, 2.9);
}

// ------------------------------------------------------------------ hut
function hut(parts: BufferGeometry[], glass: BufferGeometry[], x: number, y: number, z: number, yaw: number, w: number, d: number, h: number): void {
  const at = (lx: number, ly: number, lz: number) => tf(x, y, z, yaw).multiply(new Matrix4().makeTranslation(lx, ly, lz));
  parts.push(bake(rbox(w * 0.96, h, d * 0.96, 0.17, 1), (px, py) => c1.setHex(DAUB).multiplyScalar(0.94 + 0.08 * Math.sin(px * 5 + py * 3)), tf(x, y + h / 2 - 0.1, z, yaw)));
  // Timber frame: four corner posts and a belt rail round the wall, the daub between them.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(bake(rbox(0.12, h + 0.06, 0.12, 0.04), TIMBER, at(sx * w * 0.485, h / 2 - 0.1, sz * d * 0.485)));
  parts.push(bake(rbox(w * 0.99, 0.07, d * 0.99, 0.03), TIMBER, at(0, h * 0.58 - 0.1, 0)));
  // Thatch: a clear gabled roof, two sloped slabs meeting at a bound ridge, a small overhang all round (ridge along z); daub gable ends framed in timber.
  const top = h - 0.1, eave = top + 0.02, hw = w / 2 + 0.1, rh = hw * 1.18, sl = Math.hypot(hw, rh), ang = Math.atan2(rh, hw), L = d + 0.16;
  const dk = new Color(0xa88748), base = y + eave;
  const thatch = (px: number, py: number, pz: number) => c1.setHex(THATCH).lerp(dk, 0.5 * (1 - sstep(base, base + rh * 0.85, py)) + 0.12 * Math.sin(px * 19 + pz * 5 + py * 9));
  for (const s of [-1, 1]) parts.push(bake(rbox(sl + 0.12, 0.13, L, 0.055, 2), thatch, at(s * hw / 2, eave + rh / 2 + 0.01, 0).multiply(new Matrix4().makeRotationZ(-s * ang))));
  parts.push(bake(new CylinderGeometry(0.085, 0.085, L + 0.08, 8), (_px, _py, pz) => c1.setHex(0xb99a52).lerp(dk, 0.3 + 0.2 * Math.sin(pz * 14)), at(0, eave + rh + 0.03, 0).multiply(new Matrix4().makeRotationX(Math.PI / 2))));
  const gw = w / 2 + 0.02, gh = rh * 0.94;
  for (const s of [-1, 1]) {
    const zz = s * d * 0.485;
    parts.push(tri([[-gw, 0], [gw, 0], [0, gh]], 0.09, DAUB, at(0, top, zz)));
    for (const e of [-1, 1]) parts.push(rod([e * (gw - 0.02), top + 0.03, zz + s * 0.06], [0, top + gh - 0.04, zz + s * 0.06], 0.032, TIMBER).applyMatrix4(tf(x, y, z, yaw))); // raking bargeboards
    parts.push(bake(rbox(gw * 2 + 0.06, 0.06, 0.08, 0.025), TIMBER, at(0, top + 0.035, zz + s * 0.04)));          // tie beam
    parts.push(bake(rbox(0.06, gh * 0.82, 0.08, 0.025), TIMBER, at(0, top + gh * 0.42, zz + s * 0.04)));        // king post
    parts.push(bake(rbox(0.2, 0.05, 0.05, 0.02), 0x3b2a1e, at(0, top + gh * 0.62, zz + s * 0.07)));            // vent slit
  }
  // Door on the +x wall, a shuttered window on each long wall (lit at night), a smoke hole in the thatch.
  parts.push(bake(rbox(0.07, 0.78, 0.42, 0.03), 0x6b4a30, at(w * 0.48, 0.3, 0)));
  for (const s of [-1, 1]) glass.push(bake(new CylinderGeometry(0.15, 0.15, 0.05, 8), 0xffffff, at(0, h * 0.5, s * d * 0.485).multiply(new Matrix4().makeRotationX(Math.PI / 2))));
  parts.push(bake(rbox(0.28, 0.22, 0.28, 0.08), 0x4a3a2a, at(0, eave + rh + 0.1, d * 0.2)));
}

// ------------------------------------------------------------------ boats
const lift = (g: BufferGeometry, k: number): BufferGeometry => g.applyMatrix4(new Matrix4().makeTranslation(0, k, 0));

/** Turn what a `Builder` draws into a boat part. */
function built(fn: (b: Builder) => void): BufferGeometry {
  const b = new Builder(); fn(b);
  const g = b.geometry(), out = g.toNonIndexed(); g.dispose();
  return out;
}
/** A river punt: flat-bottomed and square-ended, poled from the stern, a basket and sacks amidships. */
function punt(b: SeaBoat): BufferGeometry {
  const parts: BufferGeometry[] = [], oak = col(PLANK_L), dark = col(OAK_D);
  parts.push(built((K) => {
    const run = (y: number, z: number, w: number, h: number, c: RGB) => sweep(K, [[-1.15, y + 0.1, z], [-0.9, y, z], [0, y, z], [0.9, y, z], [1.15, y + 0.12, z]], roundRect(w, h, Math.min(w, h) * 0.4, 2), () => c, { up: [0, 1, 0], round: 0.2 });
    run(-0.08, 0, 0.66, 0.07, mulc(dark, 1.1));
    for (const s of [-1, 1]) { run(0.02, s * 0.35, 0.09, 0.2, oak); run(0.13, s * 0.36, 0.12, 0.05, dark); }
    for (const x of [-1.14, 1.14]) sweep(K, [[x, 0.08, -0.36], [x, 0.08, 0.36]], roundRect(0.1, 0.1, 0.035, 2), () => dark, { up: [0, 1, 0], round: 0.3 });
    for (const [x, z, c] of [[0.2, 0.08, 0xd4c296], [0.45, -0.1, 0xb89c6a], [0.62, 0.1, 0x8a6a44]] as const) blob(K, [x, 0.06, z], [0.16, 0.14, 0.15], () => col(c), { rows: 4, cols: 8 });
    sweep(K, [[-0.62, 0.75, 0.3], [-1.35, -0.35, 0.55]], circleSec(0.026, 6), () => col(OAK), { up: [0, 1, 0] }); // the pole
  }));
  parts.push(figureGeometry(residents.figure, { x: -0.75, y: -0.04, z: 0.04, yaw: 1.57, s: 1.45, seed: 3, coat: col(b.coat) }));
  return lift(merge(parts), 0.14);
}
/** A round coracle: tarred hide over woven willow, its paddler in the middle. */
function coracle(b: SeaBoat): BufferGeometry {
  const parts: BufferGeometry[] = [], N = 18, hide = col(0x5a4332), wicker = col(0xb89a66);
  parts.push(built((K) => {
    const ring = (r: number, y: number): [number, number, number][] => Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2; return [Math.cos(a) * r * 1.12, y, Math.sin(a) * r] as [number, number, number]; });
    const bowl: [number, number][] = [[0.01, -0.17], [0.3, -0.155], [0.48, -0.08], [0.56, 0.05], [0.57, 0.14]];
    K.add(bowl.map(([r, y]) => ring(r, y)), (i, j) => mulc(hide, 0.85 + 0.1 * i + (j % 3 ? 0 : 0.12)), { wrapJ: true, inside: [0, 0.3, 0] });
    K.add(bowl.map(([r, y]) => ring(r * 0.9, y + 0.035)), (i, j) => mulc(wicker, 0.6 + 0.09 * i + (j % 2 ? 0 : 0.1)), { wrapJ: true, inside: [0, -0.6, 0] });
    sweep(K, [...ring(0.545, 0.16), ring(0.545, 0.16)[0]!], circleSec(0.045, 6), () => wicker, { up: [0, 1, 0] });
    sweep(K, [[-0.42, 0.11, 0], [0.42, 0.11, 0]], roundRect(0.16, 0.04, 0.015, 1), () => col(OAK), { up: [0, 1, 0] });
    sweep(K, [[0.2, 0.36, 0.14], [0.66, -0.06, 0.42]], circleSec(0.022, 6), () => col(OAK), { up: [0, 1, 0] });
    blob(K, [0.68, -0.08, 0.43], [0.09, 0.03, 0.09], () => col(OAK_D), { rows: 3, cols: 7 });
  }));
  parts.push(figureGeometry(residents.figure, { x: -0.06, y: 0.13, z: 0, yaw: 1.57, s: 1.3, seed: 1, coat: col(b.coat), sit: 'sit' }));
  return lift(merge(parts), 0.12);
}
function mastRig(parts: BufferGeometry[], mx: number, mh: number, yardW: number, sailH: number, sailY: number, stripes: number[], n: number, belly: number): void {
  parts.push(cyl(0.05, 0.035, mh, OAK_D, new Matrix4().makeTranslation(mx, mh / 2, 0), 7));
  parts.push(rod([mx - 0.02, sailY + sailH, -yardW / 2], [mx - 0.02, sailY + sailH, yardW / 2], 0.032, OAK));
  const s = sail(yardW * 0.94, sailH, sailY, belly, stripes, n); s.applyMatrix4(new Matrix4().makeTranslation(mx + 0.02, 0, 0)); parts.push(s);
}
/** The cog: a round bluff hull, a straight stem and stern post, a castle fore and aft, one mast and a square sail with a red stripe, a pennon. */
function cog(b: SeaBoat): BufferGeometry {
  const L = 3.6, W = 1.5, D = 0.6, parts: BufferGeometry[] = [];
  parts.push(hull(L, W, D, 0.04, PLANK_L, OAK_D, OAK, { rows: 8, band: PLANK_D, keel: 0x4a3626 }));
  parts.push(bake(rbox(2.9, 0.05, 1.12, 0.02), 0xb08a58, new Matrix4().makeTranslation(0.05, -0.02, 0)));
  parts.push(rod([1.72, -0.05, 0], [2.0, 1.05, 0], 0.06, OAK_D), rod([-1.72, -0.05, 0], [-2.0, 1.0, 0], 0.06, OAK_D));
  // Castles: a deck on posts with a low wall, merlons on the after one.
  const castle = (x0: number, x1: number, deckY: number, wallY: number, merl: boolean) => {
    const cx = (x0 + x1) / 2, len = x1 - x0, wd = 1.05 * (Math.abs(cx) > 1.4 ? 0.7 : 0.86);
    parts.push(bake(rbox(len, 0.06, wd, 0.025), 0xb08a58, new Matrix4().makeTranslation(cx, deckY, 0)));
    for (const sx of [x0 + 0.06, x1 - 0.06]) for (const sz of [-1, 1]) parts.push(rod([sx, 0, sz * wd * 0.45], [sx, deckY, sz * wd * 0.45], 0.035, OAK_D));
    for (const sz of [-1, 1]) parts.push(bake(rbox(len, wallY, 0.045, 0.02), OAK, new Matrix4().makeTranslation(cx, deckY + wallY / 2, sz * wd / 2)));
    parts.push(bake(rbox(0.045, wallY, wd, 0.02), OAK, new Matrix4().makeTranslation(x0 + 0.03, deckY + wallY / 2, 0)));
    if (merl) for (let k = 0; k < 4; k++) for (const sz of [-1, 1]) parts.push(bake(rbox(0.12, 0.1, 0.05, 0.02), OAK, new Matrix4().makeTranslation(x0 + 0.1 + k * (len - 0.2) / 3, deckY + wallY + 0.05, sz * wd / 2)));
  };
  castle(-1.7, -0.6, 0.55, 0.2, true); castle(1.05, 1.7, 0.5, 0.16, false);
  mastRig(parts, 0.15, 3.5, 2.0, 1.9, 1.0, [CREAM, CREAM, BANNER, CREAM, CREAM], 5, 0.34);
  parts.push(cyl(0.16, 0.13, 0.16, OAK_D, new Matrix4().makeTranslation(0.15, 3.3, 0), 8), bake(rbox(0.24, 0.02, 0.06, 0.01), BANNER, new Matrix4().makeTranslation(-0.0, 3.72, 0)));
  parts.push(figureGeometry(residents.figure, { x: -1.1, y: 0.58, z: 0.1, yaw: 1.57, s: 1.2, seed: 5, coat: col(b.coat) }));
  parts.push(bake(rbox(0.4, 0.28, 0.34, 0.05), OAK_D, new Matrix4().makeTranslation(0.65, 0.08, 0.2)), bake(rbox(0.32, 0.26, 0.3, 0.05), b.coat, new Matrix4().makeTranslation(0.5, 0.08, -0.25)));
  return lift(merge(parts), 0.55 * D);
}
const boat = (b: SeaBoat): BufferGeometry => (b.kind === 2 ? coracle(b) : b.kind === 1 ? punt(b) : cog(b));

// ------------------------------------------------------------------ ferry: a broad timber barge
const oak = col(OAK), oakD = col(OAK_D), deck = col(0xb08a58), crate = col(0x9a7440), banner = col(BANNER), cream = col(CREAM);
function barge(b: Builder): void {
  const L = FERRY_LENGTH / 2;
  const strake = (y: number, wd: number, hh: number, c: RGB) => sweep(b, [[-L, y, 0], [-L * 0.5, y, 0], [0, y, 0], [L * 0.5, y, 0], [L, y, 0]], roundRect(wd, hh, hh * 0.45, 2), () => c, { scale: (t) => 1 - 0.35 * Math.max(0, Math.abs(t - 0.5) * 2 - 0.82) / 0.18 * 0.5, full: true, round: 0.25 });
  strake(0.06, 1.0, 0.18, mulc(oakD, 0.95)); strake(0.18, 1.2, 0.16, oak); strake(0.3, 1.3, 0.14, mulc(oakD, 1.05)); strake(0.4, 1.34, 0.1, oak);
  sweep(b, [[-L + 0.1, 0.44, 0], [L - 0.1, 0.44, 0]], roundRect(1.16, 0.05, 0.02, 1), () => deck, { round: 0.2, full: true });
  // Rising stem and stern posts.
  for (const s of [-1, 1]) sweep(b, [[s * (L - 0.05), 0.3, 0], [s * (L + 0.06), 0.65, 0], [s * (L + 0.04), 0.88, 0]], circleSec(0.055, 7), () => oakD, { up: [0, 0, 1], full: true, round: 0.4 });
  // Mast with a square sail (cream, a red stripe), the yard across it.
  sweep(b, [[0.25, 0.44, 0], [0.25, 2.35, 0]], circleSec(0.045, 7), () => oakD, { up: [1, 0, 0], full: true, round: 0.4 });
  sweep(b, [[0.24, 2.0, -0.8], [0.24, 2.0, 0.8]], circleSec(0.03, 6), () => oak, { up: [0, 1, 0], full: true, round: 0.4 });
  for (let i = 0; i < 5; i++) { const z = -0.64 + i * 0.32, c = i === 2 ? banner : cream; sweep(b, [[0.28, 0.72, z], [0.42, 1.35, z], [0.28, 1.98, z]], roundRect(0.3, 0.025, 0.01, 1), () => c, { up: [1, 0, 0], round: 0.1 }); }
  // Oars along both sides, a steering oar, cargo: barrels and crates, two people.
  for (const s of [-1, 1]) for (const x of [-0.75, 0, 0.75]) sweep(b, [[x, 0.5, s * 0.62], [x - 0.12, 0.28, s * 1.1], [x - 0.2, 0.08, s * 1.32]], circleSec(0.02, 5), () => oak, { up: [1, 0, 0], full: true, round: 0.4 });
  sweep(b, [[-L + 0.1, 0.5, 0.18], [-L - 0.12, 0.2, 0.22]], circleSec(0.03, 5), () => oak, { up: [0, 1, 0], full: true, round: 0.4 });
  for (const [x, z] of [[-0.95, 0.3], [-0.6, -0.3]] as const) sweep(b, [[x, 0.46, z], [x, 0.76, z]], circleSec(0.15, 9), (t) => mulc(oak, 0.85 + 0.2 * t), { up: [1, 0, 0], full: true, round: 0.3 });
  for (const [x, z, k] of [[-0.45, 0.32, 1], [1.0, -0.3, 0.9]] as const) sweep(b, [[x - 0.17, 0.62, z], [x + 0.17, 0.62, z]], roundRect(0.34, 0.34, 0.05, 1), () => mulc(crate, k), { up: [0, 1, 0], full: true, round: 0.2 });
  for (const [x, z, k] of [[1.1, 0.2, 0], [-1.15, -0.1, 1]] as const) placeFigure(residents.figure, b, { x, y: 0.47, z, yaw: Math.sign(x) * 1.57, s: 1.2, seed: 3 * k, coat: col(palette.coats[k]!) });
}
const jetty = (b: Builder, length: number, depth: number) => timberJetty(b, length, depth, col(0x9a7a4c), col(0x4a3626), 11);
export const ferry: FerryKit = { boat: barge, jetty, note: 'The barge is calling at your quay' };

// ------------------------------------------------------------------ sea colour and the kit
/** Pull a water tint toward a grey-green North Sea (keeps its light and its time-of-day drift). */
const greyGreen = (hex: number): number => { const c = new Color(hex), l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b, t = 0.82; return new Color(l * 0.9, l * 1.0, l * 0.94).lerp(c.clone(), 1 - t).multiplyScalar(0.98).getHex(); };
export const seaSkyKeys: SkyKey[] = palette.skyKeys.map((k) => ({ ...k, water: greyGreen(k.water) }));
const dayKey = palette.skyKeys.reduce((a, k) => (k.sunI > a.sunI ? k : a));
const NORTH_SEA = { shallow: 0xa2b8a8, mid: 0x82988f, deep: 0x5c7a78, day: greyGreen(dayKey.water) };

export const openSea = (bay: OpenSeaKit): OpenSeaKit => ({
  ...bay,
  beacon: { lampY: TOWER_H + 0.55, build: tower, fire: { size: 1.6 } },
  boat,
  cottage: (parts, glass, x, y, z, yaw, w, d, h) => hut(parts, glass, x, y, z, yaw, w, d, h),
  halo: [0.6, 0.74, 0.68],
});
export const seaParts = (bay: Theme): Pick<Theme, 'openSea' | 'ferry' | 'surround' | 'piers'> => ({
  openSea: openSea(bay.openSea),
  ferry,
  piers: { plain: true, crane: true },
  surround: { ...bay.surround, water: NORTH_SEA } as SurroundKit,
});
