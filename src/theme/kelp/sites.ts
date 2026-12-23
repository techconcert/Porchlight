// Kelp Hollow work sites (R13 #142): the reef's shared work, in the open water between the habitats. A kelp longline (floats and hanging seedling ropes; harvest in spring), a mussel rope frame (dark shells, pearl nets), a coral
// nursery tree (steel rods with coral fragments hung to grow, replanted in autumn) and a dive locker (tank rack and a compressor: refills, hull and viewport scrub kit). Steel, acrylic, rope and reef colours only: cool blue-green,
// no brown. Local frame: x along the long side, z toward the front (the tube side), y up; a person is about 0.3 tall. Act ids start with `kh-` (unique per theme).
import { Builder, V, col, mulc, mixc, rnd, circleSec, roundRect, sweep, blob, beam } from '../geo';
import type { SiteAct, SiteKind, SiteBuild, WorkSiteKit } from '../sites';

const steel = col(0x7e8d95), steelD = col(0x4a5a64), alu = col(0xe8f4f6), rope = col(0xd8e8e4), ropeD = col(0x9ab8b4), floatC = col(0xff6aa0), floatW = col(0xe8f4f6);
const kelpA = col(0x2f8a68), kelpB = col(0x3fae80), shell = col(0x24384a), shellL = col(0x4a6a84), pearl = col(0xf0f4f8), coral = [col(0xff6a9a), col(0x9a8ae0), col(0xf08ab8), col(0x70e0d8)];
const sand = col(0xc4d8d0), sandD = col(0x9ab8b0), tankC = col(0xd8e6ea), teal = col(0x2e7d7a), orange = col(0xff6aa0), net = col(0x8fc0b8);
const WORK: readonly (readonly [number, number])[] = [[8.5, 15.5]];
const rod = (b: Builder, a: V, c: V, r: number, k = steel, sides = 6) => sweep(b, [a, c], circleSec(r, sides), (t) => mulc(k, 0.9 + 0.15 * t), { up: [0, 0, 1], round: 0.6 });
const pad = (b: Builder, rx: number, rz: number, lod: number) => blob(b, [0, 0.012, 0], [rx, 0.03, rz], (i) => mulc(sand, 0.94 + 0.04 * i), { rows: 2, cols: lod ? 10 : 24 });
const anchor = (b: Builder, x: number, z: number, lod: number) => blob(b, [x, 0.05, z], [0.1, 0.06, 0.1], (i) => mulc(sandD, 0.9 + 0.08 * i), { rows: 2, cols: lod ? 5 : 8 });
const floatB = (b: Builder, x: number, y: number, z: number, r: number, i: number, lod: number) => blob(b, [x, y, z], [r, r, r], () => (i % 2 ? floatC : floatW), { rows: lod ? 2 : 3, cols: lod ? 5 : 8 });

/** Longline: two anchor stones, two risers and a taut line at about 0.7 with floats, hanging kelp seedling ropes; in spring the ropes are long and full (ready to cut), later short. */
function longline(b: Builder, { lod, season }: SiteBuild): void {
  pad(b, 1.75, 0.7, lod);
  const L = 3.0, full = season === 'spring' ? 1 : season === 'summer' ? 0.8 : season === 'autumn' ? 0.3 : 0.15, H = 0.72;
  anchor(b, -L / 2, 0, lod); anchor(b, L / 2, 0, lod);
  if (lod === 2) { beam(b, [-L / 2, H, 0], [L / 2, H, 0], 0.03, 0.03, 0.01, () => rope, { up: [0, 1, 0] }); blob(b, [0, H - 0.2 * full, 0], [L * 0.4, 0.2 * full + 0.05, 0.1], () => kelpA, { rows: 2, cols: 6 }); return; }
  for (const sg of [-1, 1]) sweep(b, [[sg * L / 2, 0.06, 0], [sg * L / 2 + sg * 0.03, H * 0.5, 0], [sg * L / 2, H, 0]], circleSec(0.014, 5), () => ropeD, { up: [0, 0, 1], round: 0.5 });
  sweep(b, Array.from({ length: lod ? 4 : 8 }, (_, i) => { const t = i / (lod ? 3 : 7); return [-L / 2 + L * t, H - 0.03 * Math.sin(Math.PI * t), 0] as V; }), circleSec(0.012, 5), () => rope, { up: [0, 0, 1], round: 0.5 });
  const n = lod ? 5 : 9;
  for (let k = 0; k < n; k++) {
    const x = -L / 2 + 0.2 + (L - 0.4) * k / (n - 1), len = (0.3 + 0.25 * rnd(k, 3)) * (0.4 + 0.6 * full) + 0.08;
    floatB(b, x, H + 0.03, 0, 0.032, k, lod);
    const wob = (rnd(k, 5) - 0.5) * 0.05;
    sweep(b, [[x, H, 0], [x + wob, H - len * 0.5, 0.01], [x - wob, H - len, 0]], roundRect(0.05, 0.012, 0.004, 0), (t) => mulc(k % 2 ? kelpA : kelpB, 0.85 + 0.25 * (1 - t)), { up: [0, 0, 1], round: 0.3, scale: (t) => 1 - 0.3 * t });
  }
  if (lod) return;
  blob(b, [0.55, 0.05, 0.35], [0.14, 0.05, 0.09], () => kelpB, { rows: 3, cols: 8 }); // a heap of cut kelp
  blob(b, [0.4, 0.04, 0.4], [0.08, 0.03, 0.06], () => kelpA, { rows: 2, cols: 6 });
}
/** Mussel ropes: a steel A-frame with a top bar, six dark ropes hung with clustered shells in a net sleeve, a pearl net basket at one end. */
function mussels(b: Builder, { lod, season }: SiteBuild): void {
  pad(b, 1.0, 0.7, lod);
  const W = 1.1, H = 0.8;
  if (lod === 2) { beam(b, [-W / 2, H, 0], [W / 2, H, 0], 0.04, 0.04, 0.01, () => steel, { up: [0, 1, 0] }); blob(b, [0, H * 0.5, 0], [W * 0.45, H * 0.5, 0.08], () => shell, { rows: 2, cols: 6 }); return; }
  for (const sg of [-1, 1]) { rod(b, [sg * W / 2, 0.02, -0.12], [sg * W / 2, H, 0], 0.022, steel); rod(b, [sg * W / 2, 0.02, 0.12], [sg * W / 2, H, 0], 0.022, steel); }
  rod(b, [-W / 2, H, 0], [W / 2, H, 0], 0.024, steelD);
  const n = lod ? 4 : 6, grow = season === 'winter' ? 0.8 : season === 'spring' ? 0.55 : 1;
  for (let k = 0; k < n; k++) {
    const x = -W / 2 + 0.12 + (W - 0.24) * k / (n - 1), len = (0.4 + 0.25 * rnd(k, 2)) * (0.6 + 0.4 * grow);
    rod(b, [x, H, 0], [x, H - len, 0], 0.011, rope, 5);
    for (let j = 0; j < (lod ? 3 : 6); j++) blob(b, [x + (rnd(k, j) - 0.5) * 0.03, H - 0.06 - j * len / 6.4, (rnd(j, k) - 0.5) * 0.03], [0.035, 0.05, 0.03], (i) => mixc(shell, shellL, i * 0.2), { rows: 2, cols: lod ? 5 : 6 });
  }
  if (lod) return;
  blob(b, [W / 2 + 0.28, 0.1, 0.12], [0.14, 0.1, 0.14], () => net, { rows: 3, cols: 9 }); // a pearl net basket
  blob(b, [W / 2 + 0.28, 0.17, 0.12], [0.07, 0.02, 0.07], () => pearl, { rows: 2, cols: 7 });
}
/** Coral nursery tree: a vertical steel mast on a base with three tiers of horizontal arms; each arm hangs small coral fragments on lines (more and bigger in summer and autumn). */
function nursery(b: Builder, { lod, season }: SiteBuild): void {
  pad(b, 0.95, 0.8, lod);
  const grown = season === 'winter' || season === 'spring' ? 0.7 : 1;
  blob(b, [0, 0.05, 0], [0.16, 0.05, 0.16], () => steelD, { rows: 2, cols: lod ? 6 : 10 });
  if (lod === 2) { rod(b, [0, 0.05, 0], [0, 0.85, 0], 0.03); blob(b, [0, 0.55, 0], [0.4, 0.2, 0.4], () => coral[0]!, { rows: 2, cols: 6 }); return; }
  rod(b, [0, 0.05, 0], [0, 0.9, 0], 0.024, steel, lod ? 5 : 7);
  for (let tier = 0; tier < 3; tier++) {
    const y = 0.35 + tier * 0.22, n = lod ? 3 : 4;
    for (let a = 0; a < n; a++) {
      const th = (a / n) * Math.PI * 2 + tier * 0.6, len = 0.42 - tier * 0.05, ex = Math.cos(th) * len, ez = Math.sin(th) * len;
      rod(b, [0, y, 0], [ex, y, ez], 0.012, steel, 4);
      for (let k = 1; k <= (lod ? 1 : 2); k++) {
        const f = k / ((lod ? 1 : 2) + 0.3), cx = ex * f, cz = ez * f, r = (0.028 + 0.012 * rnd(tier, a, k)) * grown;
        if (!lod) rod(b, [cx, y, cz], [cx, y - 0.07, cz], 0.004, rope, 3);
        blob(b, [cx, y - 0.07 - r * 0.5, cz], [r, r * 1.1, r], (i) => mulc(coral[(a + tier + k) % 4]!, 0.85 + 0.2 * (1 - i / 3)), { rows: 2, cols: lod ? 5 : 7 });
      }
    }
  }
  if (!lod) for (let k = 0; k < 4; k++) blob(b, [0.45 + 0.1 * (k % 2), 0.04, 0.35 + 0.08 * (k >> 1)], [0.04, 0.03, 0.04], () => coral[k]!, { rows: 2, cols: 6 }); // spare fragments in a tray
}
/** Dive locker: a low rounded steel cage with a row of tanks standing in it, a compressor with a gauge, a coiled hose and a scrub brush rack. */
function locker(b: Builder, { lod, season }: SiteBuild): void {
  pad(b, 1.7, 0.75, lod);
  void season;
  if (lod === 2) { blob(b, [-0.2, 0.2, 0], [1.1, 0.2, 0.3], () => steel, { rows: 2, cols: 7 }); return; }
  beam(b, [-1.4, 0.04, -0.2], [0.4, 0.04, -0.2], 0.4, 0.06, 0.03, () => steelD, { up: [0, 1, 0] }); // a floor grid
  for (let k = 0; k < (lod ? 3 : 5); k++) { const x = -1.2 + k * 0.3; sweep(b, [[x, 0.06, -0.2], [x, 0.3, -0.2], [x, 0.5, -0.2]], circleSec(0.075, lod ? 6 : 9), (t) => mulc(k % 2 ? tankC : mixc(tankC, teal, 0.5), 0.92 + 0.1 * t), { up: [1, 0, 0], round: 0.9, full: true, scale: (t) => (t > 0.85 ? 1 - (t - 0.85) * 4 : 1) }); blob(b, [x, 0.53, -0.2], [0.02, 0.025, 0.02], () => col(0xdcf4f0), { rows: 2, cols: 5 }); }
  for (const x of [-1.4, 0.4]) rod(b, [x, 0.04, -0.2], [x, 0.6, -0.2], 0.018, steel, 5);
  rod(b, [-1.4, 0.6, -0.2], [0.4, 0.6, -0.2], 0.016, steel, 5);
  if (lod) return;
  blob(b, [0.95, 0.15, -0.1], [0.2, 0.14, 0.14], () => teal, { rows: 3, cols: 10 }); // the compressor
  blob(b, [0.95, 0.31, -0.1], [0.1, 0.03, 0.1], () => steelD, { rows: 2, cols: 8 });
  blob(b, [1.08, 0.2, 0.0], [0.035, 0.035, 0.012], () => alu, { rows: 2, cols: 7 }); // gauge
  sweep(b, Array.from({ length: 12 }, (_, i) => { const a = (i / 11) * Math.PI * 2.4; return [0.5 + Math.cos(a) * 0.13, 0.03 + 0.012 * i, 0.4 + Math.sin(a) * 0.13] as V; }), circleSec(0.012, 5), () => orange, { up: [0, 1, 0], round: 0.5 }); // a coiled hose
  rod(b, [-1.0, 0.05, 0.4], [-0.75, 0.6, 0.35], 0.008, ropeD, 4); // brush
  blob(b, [-0.75, 0.62, 0.35], [0.05, 0.02, 0.02], () => col(0xdcf4f0), { rows: 2, cols: 6 });
}

const act = (id: string, doing: string, mood: SiteAct['mood'], squash: number, prop: SiteAct['prop'], extra: Partial<SiteAct> = {}): SiteAct => ({ id, hours: WORK, mood, doing, squash, prop, ...extra });
const haft = (b: Builder, to: V, w = 0.01, c = steelD) => beam(b, [0.078, 0.07, 0.06], to, w, w, 0.004, (t) => mulc(c, 0.85 + 0.2 * t));
const knife: SiteAct['prop'] = (b) => { haft(b, [0.1, 0.12, 0.14], 0.01); beam(b, [0.1, 0.12, 0.14], [0.11, 0.1, 0.22], 0.016, 0.006, 0.002, () => col(0xd8e6ea), { up: [0, 1, 0] }); blob(b, [0.05, 0.06, 0.06], [0.05, 0.015, 0.03], () => kelpB, { rows: 2, cols: 6 }); };
const seedling: SiteAct['prop'] = (b) => { beam(b, [0.05, 0.1, 0.06], [0.14, 0.12, 0.1], 0.1, 0.012, 0.005, () => rope, { up: [0, 1, 0] }); blob(b, [0.1, 0.12, 0.09], [0.03, 0.04, 0.03], () => kelpA, { rows: 2, cols: 6 }); };
const ropeLift: SiteAct['prop'] = (b) => { rod(b, [0.07, 0.04, 0.08], [0.1, 0.18, 0.12], 0.006, rope, 4); blob(b, [0.08, 0.07, 0.09], [0.025, 0.035, 0.022], () => shell, { rows: 2, cols: 6 }); };
const fragment: SiteAct['prop'] = (b) => { blob(b, [0.09, 0.09, 0.09], [0.035, 0.04, 0.035], () => coral[2]!, { rows: 2, cols: 7 }); rod(b, [0.09, 0.12, 0.09], [0.09, 0.2, 0.09], 0.004, rope, 3); };
const tank: SiteAct['prop'] = (b) => { sweep(b, [[0.08, 0.02, 0.1], [0.08, 0.1, 0.1], [0.08, 0.17, 0.1]], circleSec(0.03, 7), () => tankC, { up: [1, 0, 0], round: 0.9, full: true }); };
const brushP: SiteAct['prop'] = (b) => { haft(b, [0.12, 0.2, 0.2], 0.008, ropeD); blob(b, [0.12, 0.21, 0.21], [0.025, 0.012, 0.014], () => col(0xdcf4f0), { rows: 2, cols: 6 }); };
const front = (x: number, z = 0.62) => ({ x, z, fx: 0, fz: -1 });

const lineKind: SiteKind = {
  id: 'kelp-longline', cells: 2, job: 'Tends the kelp longline', build: longline,
  rule: { near: 'town', ground: 'any', per: 5, max: 2, gap: 4 },
  spots: [front(-0.45), front(0.6)],
  acts: [
    act('kh-cut', 'Cutting the ripe kelp from the longline', () => 'bread', 0.9, knife, { seasons: ['spring'], pace: 0.3 }),
    act('kh-seed', 'Tying seedling ropes to the longline', () => 'note', 0.85, seedling, { seasons: ['summer', 'autumn', 'winter'], pace: 0.3 }),
  ],
};
const musselKind: SiteKind = {
  id: 'mussel-ropes', cells: 1, job: 'Raises mussels and pearl oysters', build: mussels,
  rule: { near: 'town', ground: 'any', per: 6, max: 2, gap: 4 },
  spots: [front(0.0, 0.5)],
  acts: [act('kh-mussel', 'Lifting a mussel rope to check the shells', () => 'drop', 0.9, ropeLift, { pace: 0.25 })],
};
const nurseryKind: SiteKind = {
  id: 'coral-nursery', cells: 1, job: 'Grows coral on the nursery tree', build: nursery,
  rule: { near: 'road', ground: 'any', per: 7, max: 1, gap: 5 },
  spots: [front(0.15, 0.5)],
  acts: [
    act('kh-hang', 'Hanging coral fragments on the nursery tree', () => 'flower', 0.9, fragment, { seasons: ['spring', 'summer', 'winter'] }),
    act('kh-replant', 'Replanting grown coral on the reef', () => 'flower', 0.9, fragment, { seasons: ['autumn'], pace: 0.3 }),
  ],
};
const lockerKind: SiteKind = {
  id: 'dive-locker', cells: 2, job: 'Refills tanks at the dive locker', build: locker,
  rule: { near: 'road', ground: 'any', per: 8, max: 1, gap: 5 },
  spots: [front(-0.7, 0.35), front(0.9, 0.4)],
  acts: [
    act('kh-refill', 'Refilling dive tanks', () => 'note', 0.95, tank, { spots: [0] }),
    act('kh-scrub-kit', 'Scrubbing the viewport brushes clean', () => null, 0.9, brushP, { spots: [1] }),
  ],
};
export const sites: WorkSiteKit = { kinds: [lineKind, musselKind, nurseryKind, lockerKind], share: 0.4, minHomes: 3, path: 0x9ab8b0 };
