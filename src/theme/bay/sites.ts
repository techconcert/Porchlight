// Porchlight Bay work sites (R11 #177): the shared work of a 1950s-style coastal village. Lobster pots at the end of a pier, nets mended on the quay, fish racks and a smokehouse on the shore, allotments behind the cottages,
// a washing line, kelp gathered on the beach. Painted timber, rope and buoys; rounded edges, soft colours. Local frame: x along the long side, z toward the front (the sidewalk), origin on the ground, y up; a person is about 0.3 tall.
import { Builder, V, col, mulc, mixc, rnd, circleSec, sweep, blob, beam } from '../geo';
import type { SiteAct, SiteKind, SiteBuild, WorkSiteKit } from '../sites';

const cream = col(0xfbe2ae), sky = col(0x8ec8e0), peach = col(0xf6a872), buoyRed = col(0xe05a48), wood = col(0x9a7a56), woodD = col(0x5a4636), rope = col(0xcdb98a), linen = col(0xf6f6f2), slate = col(0x5f7388), gravel = col(0xc9bfa0), turf = col(0x7fa05a), soil = col(0x6b4f3a), kelpC = col(0x4f6b3a), leaf = col(0x4d9a4a), cabbage = col(0x8fbf6a), wire = col(0xa8b0b4), seafoam = col(0x7cc4b0);
const DAY: readonly (readonly [number, number])[] = [[8, 16.5]];
const patch = (b: Builder, rx: number, rz: number, c: ReturnType<typeof col>, lod: number) => blob(b, [0, 0.012, 0], [rx, 0.03, rz], (i) => mulc(c, 0.92 + 0.04 * i), { rows: 2, cols: lod ? 10 : 28 });
const pole = (b: Builder, a: V, c: V, r: number, col2 = wood) => sweep(b, [a, c], circleSec(r, 6), (t) => mulc(col2, 0.88 + 0.2 * t), { up: [0, 1, 0], round: 0.6 });
const buoy = (b: Builder, x: number, y: number, z: number, c = buoyRed, lod = 0) => blob(b, [x, y, z], [0.045, 0.05, 0.045], (i) => (i < 2 ? c : linen), { rows: 3, cols: lod ? 6 : 9 });

/** The end of a pier: a stack of wire lobster pots with painted buoys, a coil of rope and a bait box. */
function pots(b: Builder, { lod }: SiteBuild): void {
  if (lod === 2) { blob(b, [0, 0.12, 0], [0.4, 0.12, 0.2], () => wire, { rows: 2, cols: 6 }); return; }
  for (const [x, y, z, r] of [[-0.3, 0.1, 0.1, 0], [0.0, 0.1, 0.12, 1], [-0.15, 0.26, 0.11, 2], [0.32, 0.1, -0.05, 3]] as const) {
    blob(b, [x, y, z], [0.14, 0.1, 0.1], (i) => mulc(i % 2 ? wire : wood, 0.9 + 0.05 * r), { rows: 3, cols: lod ? 7 : 12, rot: r });
    if (!lod) beam(b, [x, y + 0.1, z], [x + 0.03, y + 0.16, z], 0.04, 0.012, 0.005, () => rope, { up: [0, 0, 1] });
  }
  buoy(b, -0.45, 0.07, -0.2, buoyRed, lod); buoy(b, 0.5, 0.07, 0.15, col(0xf8d152), lod);
  if (!lod) blob(b, [0.2, 0.04, 0.3], [0.1, 0.035, 0.1], () => rope, { rows: 3, cols: 10 });
}

/** A fishermen's quay corner: a painted bench, a rack of nets drying on poles, a rope coil and floats. */
function netQuay(b: Builder, { lod }: SiteBuild): void {
  patch(b, 1.4, 0.7, gravel, lod);
  if (lod === 2) { beam(b, [-0.8, 0.3, -0.1], [0.8, 0.3, -0.1], 0.55, 0.5, 0.05, () => rope, { up: [0, 1, 0] }); return; }
  for (const x of [-0.85, 0, 0.85]) for (const sg of [-1, 1]) pole(b, [x, 0, -0.1 + sg * 0.08], [x, 0.55, -0.1 + sg * 0.01], 0.025, sky);
  beam(b, [-0.88, 0.54, -0.1], [0.88, 0.54, -0.1], 0.05, 0.05, 0.02, () => woodD, { up: [0, 1, 0] });
  for (let k = 0; k < (lod ? 4 : 9); k++) { const x = -0.8 + k * (lod ? 0.5 : 0.2); beam(b, [x, 0.54, -0.1], [x + 0.02, 0.18, -0.1], 0.17, 0.02, 0.008, (t) => mulc(rope, 0.85 + 0.15 * rnd(k, Math.round(t * 5))), { up: [0, 0, 1] }); }
  if (!lod) { for (let k = 0; k < 5; k++) buoy(b, -0.7 + k * 0.33, 0.2, -0.1 + (k % 2) * 0.02, k % 2 ? buoyRed : cream); beam(b, [-0.4, 0.14, 0.5], [0.4, 0.14, 0.5], 0.14, 0.04, 0.015, () => peach, { up: [0, 1, 0] }); for (const x of [-0.3, 0.3]) pole(b, [x, 0, 0.5], [x, 0.12, 0.5], 0.03, woodD); }
}

/** A smokehouse: a small painted timber hut (cream boards, slate roof, brick chimney) with split fish hung on a rack beside it. */
function smokehouse(b: Builder, { lod }: SiteBuild): void {
  patch(b, 1.6, 0.8, gravel, lod);
  beam(b, [-0.75, 0.22, -0.15], [-0.75, 0.24, -0.15], 0.56, 0.5, 0.2, () => cream, { up: [0, 1, 0] }); // the hut (rounded)
  beam(b, [-0.75, 0.52, -0.15], [-0.75, 0.52, -0.15], 0.66, 0.6, 0.05, () => slate, { up: [0, 1, 0] });
  if (lod === 2) return;
  blob(b, [-0.62, 0.72, -0.2], [0.06, 0.12, 0.06], () => peach, { rows: 3, cols: lod ? 6 : 9 }); // chimney
  if (!lod) blob(b, [-0.75, 0.14, 0.12], [0.07, 0.14, 0.02], () => seafoam, { rows: 2, cols: 8 }); // the door
  for (const x of [0.1, 1.1]) for (const sg of [-1, 1]) pole(b, [x, 0, -0.1 + sg * 0.15], [x, 0.6, -0.1 + sg * 0.03], 0.022, wood);
  for (const z of [-0.12, -0.08]) pole(b, [0.05, 0.58, z], [1.15, 0.58, z], 0.014, woodD);
  for (let k = 0; k < (lod ? 5 : 10); k++) blob(b, [0.2 + k * (lod ? 0.2 : 0.1), 0.46, -0.1], [0.018, 0.1, 0.012], (i) => mulc(i < 2 ? col(0xc9a265) : col(0xe0c08a), 0.9 + 0.15 * rnd(k, 1)), { rows: 3, cols: 5 });
}

/** Allotment beds behind the cottages: three raised beds with rows of cabbages and bean canes, a watering can. */
function allotment(b: Builder, { lod }: SiteBuild): void {
  patch(b, 1.5, 0.78, mixc(turf, soil, 0.35), lod);
  for (const [i, z] of [-0.3, 0.1, 0.5].entries()) {
    beam(b, [-1.0, 0.035, z], [1.0, 0.035, z], 0.26, 0.26, 0.04, () => soil, { up: [0, 1, 0] });
    if (lod === 2) continue;
    for (let k = 0; k < (lod ? 4 : 9); k++) { const x = -0.9 + k * (lod ? 0.55 : 0.225); blob(b, [x, 0.09, z], [0.065, 0.055, 0.065], (j) => (i === 1 ? mulc(leaf, 0.9 + 0.1 * j / 3) : cabbage), { rows: 3, cols: lod ? 6 : 8 }); }
  }
  if (lod) return;
  for (const x of [-0.8, -0.4, 0.0]) { pole(b, [x, 0, 0.1 - 0.06], [x + 0.06, 0.4, 0.1], 0.008, woodD); pole(b, [x + 0.14, 0, 0.1 - 0.06], [x + 0.08, 0.4, 0.1], 0.008, woodD); }
  blob(b, [0.8, 0.07, 0.72], [0.05, 0.06, 0.05], () => sky, { rows: 3, cols: 8 });
}

/** A washing line between two painted posts: sheets and shirts pegged out. */
function laundry(b: Builder, { lod }: SiteBuild): void {
  patch(b, 0.9, 0.5, turf, lod);
  if (lod === 2) { beam(b, [-0.7, 0.4, 0], [0.7, 0.4, 0], 0.5, 0.5, 0.02, () => linen, { up: [0, 0, 1] }); return; }
  for (const sg of [-1, 1]) pole(b, [sg * 0.8, 0, 0], [sg * 0.8, 0.62, 0], 0.03, sky);
  beam(b, [-0.8, 0.6, 0], [0.8, 0.6, 0], 0.012, 0.012, 0.005, () => rope, { up: [0, 1, 0] });
  const cloth = [linen, sky, peach, cream, linen], w = [0.28, 0.2, 0.16, 0.22, 0.26];
  let x = -0.7;
  for (let k = 0; k < (lod ? 3 : 5); k++) { beam(b, [x + w[k]! / 2, 0.6, 0], [x + w[k]! / 2 + 0.01, 0.6 - (k % 2 ? 0.2 : 0.32), 0.0], w[k]!, w[k]! * 0.95, 0.008, (t) => mulc(cloth[k]!, 0.95 + 0.06 * t), { up: [0, 0, 1] }); x += w[k]! + 0.05; }
}

/** The beach at low tide: heaps of dark kelp, a woven basket and a handcart's worth of wet weed on the sand. */
function kelp(b: Builder, { lod }: SiteBuild): void {
  patch(b, 0.75, 0.55, col(0xdac79a), lod);
  for (const [x, z, s] of [[-0.3, -0.05, 1], [0.15, 0.1, 0.8], [0.35, -0.2, 0.6]] as const) blob(b, [x, 0.04 * s, z], [0.2 * s, 0.07 * s, 0.14 * s], (i) => mulc(kelpC, 0.85 + 0.1 * i), { rows: 3, cols: lod ? 6 : 11 });
  if (lod === 2) return;
  blob(b, [-0.5, 0.07, 0.25], [0.1, 0.07, 0.1], () => col(0x9a7a4a), { rows: 3, cols: lod ? 7 : 10 });
  if (!lod) for (let k = 0; k < 4; k++) pole(b, [-0.1 + k * 0.1, 0.01, 0.35], [-0.05 + k * 0.1, 0.012, 0.5], 0.012, kelpC);
}

const act = (id: string, doing: string, mood: SiteAct['mood'], squash: number, prop: SiteAct['prop'], extra: Partial<SiteAct> = {}): SiteAct => ({ id, hours: DAY, mood, doing, squash, prop, ...extra });
const hold = (b: Builder, to: V, w = 0.01) => beam(b, [0.078, 0.07, 0.06], to, w, w, 0.004, (t) => mulc(wood, 0.85 + 0.2 * t));
const haulPot: SiteAct['prop'] = (b) => { blob(b, [0.08, 0.05, 0.1], [0.06, 0.045, 0.045], () => wire, { rows: 3, cols: 8 }); hold(b, [0.08, 0.08, 0.1], 0.006); };
const needle: SiteAct['prop'] = (b) => { beam(b, [-0.05, 0.07, 0.05], [0.1, 0.07, 0.09], 0.08, 0.012, 0.005, () => mulc(rope, 0.9), { up: [0, 1, 0] }); };
const hangFish: SiteAct['prop'] = (b) => { blob(b, [0.08, 0.07, 0.08], [0.012, 0.06, 0.02], () => col(0xc9a265), { rows: 3, cols: 5 }); };
const hoe: SiteAct['prop'] = (b) => { hold(b, [0.1, 0.0, 0.3]); beam(b, [0.04, 0.012, 0.3], [0.16, 0.012, 0.3], 0.02, 0.012, 0.005, () => wire, { up: [0, 1, 0] }); };
const peg: SiteAct['prop'] = (b) => { beam(b, [0.0, 0.1, 0.05], [0.12, 0.06, 0.08], 0.1, 0.1, 0.006, () => linen, { up: [0, 0, 1] }); };
const gather: SiteAct['prop'] = (b) => { blob(b, [0.08, 0.04, 0.08], [0.05, 0.03, 0.05], () => kelpC, { rows: 2, cols: 7 }); };

const front = (x: number, z = 0.6) => ({ x, z, fx: 0, fz: -1 });
const kinds: SiteKind[] = [
  { id: 'pot-line', cells: 1, job: 'Hauls the lobster pots', build: pots, rule: { near: 'pier', ground: 'any', per: 5, max: 2, gap: 3.4, reach: 2.4 }, spots: [{ x: -0.1, z: 0.35, fx: 0, fz: -1 }, { x: 0.35, z: 0.25, fx: 0, fz: -1 }], acts: [act('bay-haul-pot', 'Hauling a lobster pot', () => 'cup', 0.9, haulPot)] },
  { id: 'net-quay', cells: 2, job: 'Mends nets on the quay', build: netQuay, rule: { near: 'water', ground: 'flat', seaward: true, per: 6, max: 2, gap: 5 }, spots: [front(-0.4, 0.55), front(0.45, 0.55)], acts: [act('bay-net', 'Mending a net on the quay', () => 'note', 0.85, needle)] },
  { id: 'smokehouse', cells: 2, job: 'Smokes and dries the catch', build: smokehouse, rule: { near: 'water', ground: 'flat', per: 8, max: 1, gap: 5 }, spots: [front(0.6, 0.5), front(-0.1, 0.5)], acts: [act('bay-smoke', 'Hanging fish in the smokehouse rack', () => 'bread', 1, hangFish, { spots: [0] }), act('bay-smoke-tend', 'Tending the smokehouse', () => 'heart', 1, undefined, { spots: [1] })] },
  { id: 'allotment', cells: 2, job: 'Tends an allotment', build: allotment, rule: { near: 'town', ground: 'flat', per: 5, max: 2, gap: 4 }, spots: [{ x: -0.5, z: 0.0, fx: 0, fz: -1 }, { x: 0.5, z: 0.4, fx: 0, fz: -1 }], acts: [act('bay-hoe', 'Hoeing the allotment', () => null, 1, hoe, { pace: 0.5 })] },
  { id: 'laundry', cells: 1, job: 'Hangs out the washing', build: laundry, rule: { near: 'town', ground: 'flat', per: 4, max: 2, gap: 3.4 }, spots: [{ x: 0, z: 0.3, fx: 0, fz: -1 }], acts: [act('bay-wash', 'Pegging out the washing', () => 'heart', 1, peg, { hours: [[8, 12]] })] },
  { id: 'kelp', cells: 1, job: 'Gathers kelp on the beach', build: kelp, rule: { near: 'water', ground: 'flat', seaward: true, per: 6, max: 2, gap: 4 }, spots: [{ x: 0.0, z: 0.3, fx: 0, fz: -1 }], acts: [act('bay-kelp', 'Gathering kelp at low tide', () => null, 0.9, gather, { hours: [[6.5, 10]] })] },
];

export const sites: WorkSiteKit = { kinds, share: 0.25, minHomes: 6, path: 0xb8a37a };
