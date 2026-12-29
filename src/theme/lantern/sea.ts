// Lantern Valley's open sea (R9-LV-03 and R10 sea lessons): a round stone beacon tower with a fire in an open lantern house instead of the lighthouse, sampans with a woven-mat awning and a junk with a battened sail
// instead of the Bay's boats, a covered river boat for the ferry, thatched islet huts, a grey-jade sea. Everything builds from the shared geometry helpers (render/seageo.ts).
import { residents } from './residents';
import { figureGeometry, placeFigure } from '../people';
import { BufferGeometry, Color, CylinderGeometry, Matrix4 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ball, bake, hull, lathe, rbox, rod, sail, tf } from '../../render/seageo';
import type { OpenSeaKit, SeaBoat, SurroundKit } from '../kits';
import type { FerryKit } from '../ferry';
import type { SkyKey, Theme } from '../types';
import { FERRY_LENGTH } from '../ferry';
import { Builder, RGB, blob, circleSec, col, mulc, roundRect, sweep } from '../geo';
import { timberJetty } from '../seashared';
import { palette, LV } from './palette';
import { sstep } from '../../util';

const PLASTER = LV.plaster, TIMBER = LV.timber, THATCH = LV.thatch, STONE = 0x9a9d92, WOOD = 0x8a6a44, WOOD_D = 0x5a4330, BAMBOO = 0xb8a458, MAT = 0xcfb878, RED = LV.red;
const PLANK_L = 0x9a7a52, PLANK_D = 0x6a5238;
const ROCK = new Color(0xa8a89a), ROCK_HI = new Color(0xcfcdb8), c1 = new Color();
const merge = (parts: BufferGeometry[]): BufferGeometry => { const g = mergeGeometries(parts, false)!; for (const p of parts) p.dispose(); return g; };
const cyl = (r0: number, r1: number, h: number, hex: number, m: Matrix4, seg = 8) => bake(new CylinderGeometry(r1, r0, h, seg, 1), hex, m);

// ------------------------------------------------------------------ beacon: a round stone tower with an open lantern house
const TOWER_H = 6.4;
function footRocks(parts: BufferGeometry[], x: number, y: number, z: number, n: number, d0: number): void {
  for (let k = 0; k < n; k++) {
    const a = k * 2.4 + 0.4, d = d0 + (k % 3) * 0.7, r = 1.1 + (k % 4) * 0.35;
    parts.push(bake(ball(), (px, py, pz) => c1.copy(ROCK).lerp(ROCK_HI, 0.3 + 0.4 * (0.5 + 0.5 * Math.sin(px * 1.7 + pz * 2.3))).multiplyScalar(0.92 + 0.12 * Math.sin(py * 3)), tf(x + Math.cos(a) * d, y - 0.55 + r * 0.25, z + Math.sin(a) * d, a, r * 1.2, r * 0.62, r)));
  }
}
function tower(parts: BufferGeometry[], _glass: BufferGeometry[], x: number, y: number, z: number): void {
  const y0 = y - 0.3, light = new Color(STONE), dark = new Color(STONE).multiplyScalar(0.86), foot = new Color(0x86897f), P: [number, number, Color][] = [];
  const add = (r: number, yy: number, c: Color) => P.push([r, yy, c]);
  add(0.01, 0, foot); add(2.2, 0.02, foot); add(2.4, 0.3, foot); add(2.15, 0.75, foot); add(1.8, 0.95, foot);
  const yb = 0.95, yt = 5.0, rad = (yy: number) => 1.8 - 0.6 * ((yy - yb) / (yt - yb)), N = 10;
  for (let s = 0; s < N; s++) { const a = yb + ((yt - yb) * s) / N, b = yb + ((yt - yb) * (s + 1)) / N, c = s % 2 ? dark : light; add(rad(a), a, c); add(rad(b), b - 0.001, c); }
  // a rounded stone gallery that steps out under the lantern house
  add(rad(yt) + 0.05, yt, foot); add(1.45, yt + 0.12, foot); add(1.72, yt + 0.3, foot); add(1.72, yt + 0.5, light); add(1.4, yt + 0.56, foot); add(0.01, yt + 0.56, foot);
  const g = lathe(P, 18);
  g.applyMatrix4(tf(x, y0, z)); g.deleteAttribute('uv'); parts.push(g);
  const top = y0 + yt + 0.56;
  // the lantern house: six dark wood posts round a firebox of stone, a wide soft cap of grey tile with an upturned rim, a bead on top; the fire shows between the posts
  parts.push(cyl(0.7, 0.7, 0.28, 0x7c7e76, new Matrix4().makeTranslation(x, top + 0.14, z), 10));
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + 0.3; parts.push(bake(rbox(0.16, 1.15, 0.16, 0.05), 0x4a3322, new Matrix4().makeTranslation(x + Math.cos(a) * 0.9, top + 0.28 + 0.575, z + Math.sin(a) * 0.9))); }
  parts.push(bake(new CylinderGeometry(0.05, 1.75, 0.62, 12, 1), (_px, py) => c1.setHex(0x3c4146).lerp(c1.clone().setHex(0x585e62), sstep(top + 1.2, top + 1.8, py)), new Matrix4().makeTranslation(x, top + 1.72, z)));
  parts.push(bake(new CylinderGeometry(1.95, 1.8, 0.1, 12, 1), 0x2f3337, new Matrix4().makeTranslation(x, top + 1.44, z)));
  parts.push(bake(ball(), 0x7c7e76, tf(x, top + 2.12, z, 0, 0.14, 0.2, 0.14)));
  // a low arched door in the tower foot
  parts.push(bake(rbox(0.5, 0.9, 0.3, 0.12), 0x4a3322, tf(x + 1.76, y0 + 1.35, z, Math.PI / 2)));
  footRocks(parts, x, y, z, 7, 2.8);
}

// ------------------------------------------------------------------ islet hut: plaster walls, dark posts, a soft thatched hip roof, paper lantern at the door
function hut(parts: BufferGeometry[], glass: BufferGeometry[], x: number, y: number, z: number, yaw: number, w: number, d: number, h: number): void {
  const at = (lx: number, ly: number, lz: number) => tf(x, y, z, yaw).multiply(new Matrix4().makeTranslation(lx, ly, lz));
  parts.push(bake(rbox(w * 0.96, h, d * 0.96, 0.17, 1), (px, py) => c1.setHex(PLASTER).multiplyScalar(0.94 + 0.08 * Math.sin(px * 5 + py * 3)), tf(x, y + h / 2 - 0.1, z, yaw)));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(bake(rbox(0.12, h + 0.04, 0.12, 0.04), TIMBER, at(sx * w * 0.485, h / 2 - 0.1, sz * d * 0.485)));
  parts.push(bake(rbox(w * 0.99, 0.07, d * 0.99, 0.03), TIMBER, at(0, h * 0.58 - 0.1, 0)));
  // thatch: a soft hipped cone-pyramid, wide eaves all round (a rounded eight-sided hip scaled to the plan)
  const rh = Math.max(w, d) * 0.6, dk = new Color(0xa98d58), base = y + h - 0.1;
  const thatch = (px: number, py: number, pz: number) => c1.setHex(THATCH).lerp(dk, 0.5 * (1 - sstep(base, base + rh, py)) + 0.12 * Math.sin(px * 19 + pz * 5 + py * 9));
  parts.push(bake(new CylinderGeometry(0.06, 0.72, rh, 8, 2), thatch, tf(x, y + h - 0.1 + rh / 2, z, yaw + Math.PI / 8, w * 0.74 * 1.4, 1, d * 0.74 * 1.4)));
  parts.push(bake(ball(), 0xb99a52, tf(x, y + h - 0.1 + rh, z, 0, 0.1, 0.13, 0.1)));
  parts.push(bake(rbox(0.07, 0.78, 0.42, 0.03), 0x5a4330, at(w * 0.48, 0.3, 0)));
  // paper-screen windows on the long walls, lit at night
  for (const s of [-1, 1]) glass.push(bake(rbox(0.3, 0.26, 0.05, 0.05), 0xffffff, at(0, h * 0.5, s * d * 0.485)));
}

// ------------------------------------------------------------------ boats
const lift = (g: BufferGeometry, k: number): BufferGeometry => g.applyMatrix4(new Matrix4().makeTranslation(0, k, 0));
const thwart = (x: number, W: number, y: number) => bake(rbox(0.1, 0.05, W * 0.8, 0.02), WOOD_D, new Matrix4().makeTranslation(x, y, 0));
const figureOn = (parts: BufferGeometry[], b: SeaBoat, x: number, y: number, z: number, sit: 'sit' | false = false): void => {
  parts.push(figureGeometry(residents.figure, { x, y, z, yaw: 1.57, s: 1.3, seed: 3, coat: col(b.coat), sit }));
};

/** The sampan: a slim flat-bottomed boat with a rounded woven-mat awning amidships, a long stern oar (yuloh) and a person poling. */
function sampan(b: SeaBoat): BufferGeometry {
  const L = 1.9, W = 0.74, D = 0.24, parts: BufferGeometry[] = [];
  parts.push(hull(L, W, D, 0.14, PLANK_L, PLANK_D, WOOD, { rows: 5, band: PLANK_D }));
  parts.push(bake(new CylinderGeometry(W * 0.34, W * 0.34, 0.62, 10, 1, false, 0, Math.PI), MAT, tf(0.05, 0.08, 0, 0).multiply(new Matrix4().makeRotationZ(Math.PI / 2)).multiply(new Matrix4().makeRotationX(-Math.PI / 2))));
  parts.push(rod([-0.9, 0.12, 0.08], [-1.4, -0.12, 0.2], 0.03, WOOD));
  parts.push(thwart(0.55, W, 0.06));
  figureOn(parts, b, -0.62, 0.03, 0);
  return lift(merge(parts), 0.55 * D);
}
/** A fishing sampan: open, with a bamboo pole and a net heap. */
function skiff(b: SeaBoat): BufferGeometry {
  const L = 1.6, W = 0.66, D = 0.22, parts: BufferGeometry[] = [];
  parts.push(hull(L, W, D, 0.12, PLANK_L, PLANK_D, WOOD, { rows: 5, band: PLANK_D }));
  parts.push(thwart(0.15, W, 0.06), thwart(-0.3, W, 0.06));
  parts.push(rod([0.5, 0.05, 0.1], [1.1, 0.75, 0.3], 0.025, BAMBOO)); // a fishing pole
  parts.push(bake(ball(), 0x6a7a68, tf(0.45, 0.1, -0.12, 0, 0.18, 0.07, 0.14)));
  figureOn(parts, b, -0.3, 0.085, 0, 'sit');
  return lift(merge(parts), 0.55 * D);
}
/** The junk: a wide flat-bottomed hull with a raised stern, a big battened sail on a bamboo-brown mast, a smaller foresail, a pole rudder. */
function junk(b: SeaBoat): BufferGeometry {
  const L = 3.0, W = 1.0, D = 0.38, parts: BufferGeometry[] = [];
  parts.push(hull(L, W, D, 0.2, PLANK_L, PLANK_D, WOOD, { rows: 7, band: PLANK_D, keel: 0x4a3626 }));
  // raised stern deck with a low rail wall
  parts.push(bake(rbox(0.75, 0.05, 0.84, 0.02), 0xb08a58, new Matrix4().makeTranslation(-1.0, 0.46, 0)));
  for (const s of [-1, 1]) parts.push(bake(rbox(0.75, 0.16, 0.05, 0.02), WOOD, new Matrix4().makeTranslation(-1.0, 0.56, s * 0.4)));
  parts.push(rod([-0.7, 0.05, 0.3], [-0.7, 0.45, 0.3], 0.04, WOOD_D), rod([-0.7, 0.05, -0.3], [-0.7, 0.45, -0.3], 0.04, WOOD_D));
  // main mast and a tall battened sail: tan cloth with dark bamboo battens
  parts.push(cyl(0.06, 0.04, 3.1, WOOD_D, new Matrix4().makeTranslation(0.2, 1.55, 0), 7));
  const s1 = sail(0.2, 2.2, 0.4, 0.22, [0xc8a05a, 0xb89048, 0xc8a05a, 0xb89048, 0xc8a05a, 0xb89048], 6);
  s1.applyMatrix4(new Matrix4().makeScale(1.7, 1, 2.2)); s1.applyMatrix4(new Matrix4().makeTranslation(0.24, 0, 0)); parts.push(s1);
  parts.push(cyl(0.04, 0.03, 1.8, WOOD_D, new Matrix4().makeTranslation(0.9, 0.9, 0), 6));
  const s2 = sail(0.2, 1.3, 0.4, 0.18, [0xb89048, 0xc8a05a, 0xb89048, 0xc8a05a], 4);
  s2.applyMatrix4(new Matrix4().makeScale(1.4, 1, 1.5)); s2.applyMatrix4(new Matrix4().makeTranslation(0.94, 0, 0)); parts.push(s2);
  parts.push(rod([-1.35, 0.15, 0], [-1.75, -0.2, 0], 0.045, WOOD_D));
  // the battens: bamboo yards across both sails
  for (let k = 0; k <= 5; k++) { const y = 0.45 + k * 0.42, w = 0.36 - 0.028 * k; parts.push(rod([0.29, y, -w], [0.29, y + 0.06, w], 0.026, WOOD_D), rod([0.46, y, 0], [0.29, y + 0.06, w], 0.02, WOOD_D)); }
  for (let k = 0; k <= 3; k++) { const y = 0.45 + k * 0.4; parts.push(rod([0.98, y, -0.22 + 0.02 * k], [0.98, y + 0.05, 0.22 - 0.02 * k], 0.022, WOOD_D)); }
  figureOn(parts, b, -0.95, 0.48, 0.1);
  parts.push(bake(rbox(0.3, 0.2, 0.28, 0.06), RED, new Matrix4().makeTranslation(0.65, 0.1, 0.22)));
  return lift(merge(parts), 0.55 * D);
}
const boat = (b: SeaBoat): BufferGeometry => (b.kind === 2 ? skiff(b) : b.kind === 1 ? junk(b) : sampan(b));

// ------------------------------------------------------------------ ferry: a covered river boat with a tiled cabin and red lanterns, sculled from the stern
const woodD = col(WOOD_D), deck = col(0xb09468), bam = col(BAMBOO), red = col(RED), tile = col(0x565e66), paper = col(0xf1e6cc);
function riverBoat(b: Builder): void {
  const L = FERRY_LENGTH / 2;
  const strake = (y: number, wd: number, hh: number, c: RGB) => sweep(b, [[-L, y + 0.14, 0], [-L * 0.62, y, 0], [0, y, 0], [L * 0.62, y, 0], [L, y + 0.2, 0]], roundRect(wd, hh, hh * 0.45, 2), () => c, { full: true, round: 0.25, scale: (t) => 1 - 0.28 * Math.pow(Math.abs(t - 0.5) * 2, 3) });
  strake(0.06, 0.96, 0.17, mulc(woodD, 0.95)); strake(0.19, 1.14, 0.16, red); strake(0.3, 1.2, 0.11, mulc(woodD, 1.05));
  sweep(b, [[-L + 0.15, 0.37, 0], [L - 0.15, 0.37, 0]], roundRect(1.0, 0.05, 0.02, 1), () => deck, { round: 0.2, full: true });
  // the cabin: paper walls between lacquer posts
  sweep(b, [[-0.75, 0.66, 0], [0.55, 0.66, 0]], roundRect(0.74, 0.52, 0.06, 2), () => paper, { round: 0.1, full: true });
  for (const x of [-0.76, -0.43, -0.1, 0.23, 0.56]) for (const s of [-1, 1]) sweep(b, [[x, 0.4, s * 0.385], [x, 0.93, s * 0.385]], circleSec(0.03, 6), () => red, { up: [1, 0, 0], round: 0.3 });
  for (const y of [0.56, 0.8]) for (const s of [-1, 1]) sweep(b, [[-0.76, y, s * 0.388], [0.56, y, s * 0.388]], circleSec(0.018, 5), () => woodD, { round: 0.3 });
  // a swept tile roof
  const n = 10, eave = (x: number, lift: number): [number, number, number][] => Array.from({ length: n + 1 }, (_, k) => { const u = (k / n) * 2 - 1; return [x, 1.22 + lift - 0.34 * Math.abs(u) + 0.16 * u * u * u * u, u * 0.55]; });
  b.add([eave(-1.02, 0.1), eave(-0.78, 0.02), eave(-0.1, -0.02), eave(0.58, 0.02), eave(0.82, 0.1)], (i, j) => mulc(tile, (j % 2 ? 1.14 : 0.94) * (i === 0 || i === 4 ? 0.85 : 1)), { inside: [-0.1, 0.6, 0], group: 'roof' });
  sweep(b, [[-1.02, 1.34, 0], [-0.78, 1.25, 0], [-0.1, 1.21, 0], [0.58, 1.25, 0], [0.82, 1.34, 0]], circleSec(0.045, 7), () => mulc(tile, 0.7), { full: true, round: 0.4 });
  for (const s of [-1, 1]) for (const x of [-0.9, 0.7]) blob(b, [x, 0.82, s * 0.46], [0.085, 0.11, 0.085], () => red, { rows: 4, cols: 8 });
  sweep(b, [[-L + 0.2, 0.52, 0.25], [-L - 0.45, -0.15, 0.62]], circleSec(0.028, 6), () => bam, { up: [0, 1, 0], full: true, round: 0.4 }); // the stern oar
  placeFigure(residents.figure, b, { x: -L + 0.28, y: 0.41, z: 0.08, yaw: 1.57, s: 1.3, seed: 3, coat: col(0x2f4a6e) });
  for (const [x, z, c, seed] of [[0.85, 0.2, 0xc9bb98, 2], [1.12, -0.18, 0x8a6a48, 4]] as const) placeFigure(residents.figure, b, { x, y: 0.42, z, yaw: 1.57, s: 1.2, seed, coat: col(c), sit: 'sit' });
}
const jetty = (b: Builder, length: number, depth: number) => timberJetty(b, length, depth, col(0x9a8058), col(0x4a3626), 13);
export const ferry: FerryKit = { boat: riverBoat, jetty, note: 'The river boat is calling at your jetty' };

// ------------------------------------------------------------------ sea colour and the kit
/** Pull a water tint toward a grey-jade sea (keeps its light and its time-of-day drift): never tropical turquoise. */
const jade = (hex: number): number => { const c = new Color(hex), l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b, t = 0.8; return new Color(l * 0.9, l * 1.0, l * 0.98).lerp(c.clone(), 1 - t).multiplyScalar(0.98).getHex(); };
export const seaSkyKeys: SkyKey[] = palette.skyKeys.map((k) => ({ ...k, water: jade(k.water) }));
const dayKey = palette.skyKeys.reduce((a, k) => (k.sunI > a.sunI ? k : a));
const JADE_SEA = { shallow: 0xa6b8a8, mid: 0x728f8a, deep: 0x405e5e, day: jade(dayKey.water) };

export const openSea = (bay: OpenSeaKit): OpenSeaKit => ({
  ...bay,
  beacon: { lampY: TOWER_H - 0.3, build: tower, fire: { size: 1.1 } },
  boat,
  cottage: (parts, glass, x, y, z, yaw, w, d, h) => hut(parts, glass, x, y, z, yaw, w, d, h),
  halo: [0.64, 0.72, 0.66],
  leaves: [0x4a7a4c, 0x5a8a54, 0x3f6b4a],
});
export const seaParts = (bay: Theme): Pick<Theme, 'openSea' | 'ferry' | 'surround' | 'piers'> => ({
  openSea: openSea(bay.openSea),
  ferry,
  piers: { plain: true },
  surround: { ...bay.surround, water: JADE_SEA } as SurroundKit,
});
