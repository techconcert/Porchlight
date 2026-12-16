// Palm Oasis work sites (R12 #186): the oasis's shared work. A palm garden plot (date palms over fruit bushes over beds, pollinated in spring and harvested in autumn), a seguia gate where the water keeper opens and closes the channel, a shaduf well, a pottery yard with a mud kiln, and mats where dates dry.
// Mudbrick, palm trunk and palm frond only: no glass, no wheels, no pitched tiles. Local frame: x along the long side, z toward the front (the sidewalk), y up; a person is about 0.3 tall.
import { Builder, V, col, mulc, mixc, rnd, circleSec, roundRect, sweep, blob, beam } from '../geo';
import type { SiteAct, SiteKind, SiteBuild, WorkSiteKit } from '../sites';

const mudC = col(0xc89a6a), mudD = col(0x8a5a3c), palmW = col(0xb98a4e), palmWD = col(0x7a5a30), frond = col(0x6f7b4a), frondD = col(0x56633a), sand = col(0xebcf98), salt = col(0xe4ded0), water = col(0x6f8a6a), dateD = col(0x7a4a2a), dateF = col(0xd08a30), spathe = col(0xe8dcb0);
const pom = col(0xb83a2a), veg = col(0x6a8a3a), vegL = col(0x8aa84a), fig = col(0x5a7a3a), matC = col(0xc9a65e), matD = col(0xa88a48), clay = col(0xb8643a), clayD = col(0x8a4a2c), black = col(0x2a2622), rope = col(0xb89a68), snowish = col(0xeef0ea);
const WORK: readonly (readonly [number, number])[] = [[8.5, 15.5]];
const post = (b: Builder, x: number, z: number, y0: number, y1: number, r: number, c = palmW) => sweep(b, [[x, y0, z], [x, y1, z]], circleSec(r, 6), (t) => mulc(c, 0.85 + 0.25 * t), { up: [1, 0, 0], round: 0.6 });
const pole = (b: Builder, a: V, c: V, r: number, c2 = palmW) => sweep(b, [a, c], circleSec(r, 6), (t) => mulc(c2, 0.88 + 0.2 * t), { up: [0, 1, 0], round: 0.6 });
const slab = (b: Builder, x0: number, x1: number, z0: number, z1: number, h: number, c: ReturnType<typeof col>, r = 0.03) => beam(b, [x0, h / 2, (z0 + z1) / 2], [x1, h / 2, (z0 + z1) / 2], z1 - z0, h, Math.min(r, h * 0.45), (t, m) => mulc(c, 0.94 + 0.1 * rnd(Math.round(t * 9), m)), { up: [0, 1, 0] });
const patch = (b: Builder, rx: number, rz: number, c: ReturnType<typeof col>, lod: number) => blob(b, [0, 0.012, 0], [rx, 0.03, rz], (i) => mulc(c, 0.92 + 0.04 * i), { rows: 2, cols: lod ? 10 : 28 });
/** Bare earth: oasis ground is dry sand-earth all year; winter only dulls it a little. */
const earth = (season: SiteBuild['season']) => (season === 'winter' ? mixc(sand, col(0xb8b09a), 0.4) : mixc(sand, mudC, 0.35));

/** A date palm: a slightly leaning ringed trunk, a crown of drooping fronds, and (by season) the pale spathe in spring or hanging date bunches in autumn. `t` is the tall one. */
function palm(b: Builder, x: number, z: number, h: number, lean: number, lod: number, season: SiteBuild['season'], seed: number): void {
  if (lod === 2) { post(b, x, z, 0, h, 0.045, palmW); blob(b, [x + lean, h + 0.04, z], [0.22, 0.08, 0.22], () => frond, { rows: 2, cols: 6 }); return; }
  const N = lod ? 4 : 8, path: V[] = Array.from({ length: N + 1 }, (_, i) => [x + lean * (i / N) ** 2, h * i / N, z] as V);
  sweep(b, path, circleSec(0.04, lod ? 6 : 8), (t) => mulc(palmW, (Math.floor(t * (lod ? 8 : 18)) % 2 ? 0.8 : 0.98) * (1 - 0.1 * t)), { up: [0, 0, 1], round: 0.5, scale: (t) => 1.1 - 0.25 * t });
  const cx = x + lean, cy = h;
  const nF = lod ? 6 : 9;
  for (let k = 0; k < nF; k++) {
    const a = (k / nF) * Math.PI * 2 + seed, len = 0.34 + 0.06 * rnd(k, seed), ca = Math.cos(a), sa = Math.sin(a), up = k % 2 ? 0.1 : 0.16;
    beam(b, [cx, cy + 0.02, z], [cx + ca * len, cy - 0.16 - 0.04 * rnd(k, 3), z + sa * len], 0.06, 0.012, 0.005, (t) => mulc(mixc(frond, frondD, t * 0.6 + (k % 3) * 0.1), 0.9 + 0.2 * rnd(k, 4)), { up: [0, 1, 0], mid: [cx + ca * len * 0.55, cy + up, z + sa * len * 0.55] });
  }
  blob(b, [cx, cy, z], [0.06, 0.04, 0.06], () => palmWD, { rows: 2, cols: 6 });
  if (season === 'autumn') for (let k = 0; k < (lod ? 2 : 4); k++) { const a = k * 1.6 + seed; blob(b, [cx + Math.cos(a) * 0.09, cy - 0.1, z + Math.sin(a) * 0.09], [0.04, 0.08, 0.04], (i) => mulc(i < 2 ? dateF : dateD, 0.9 + 0.1 * rnd(k, 5)), { rows: 3, cols: 6 }); }
  if (season === 'spring') for (let k = 0; k < (lod ? 1 : 2); k++) { const a = k * 3.1 + seed; blob(b, [cx + Math.cos(a) * 0.08, cy - 0.05, z + Math.sin(a) * 0.08], [0.025, 0.07, 0.025], () => spathe, { rows: 2, cols: 6 }); }
}

/** A palm garden plot: an earth bank round three layers (tall date palms over pomegranate and fig bushes over vegetable beds) with a little irrigation furrow; in spring a rope loop and notched trunk show the climb, in autumn dates hang in bunches and a basket stands under a palm. */
function garden(b: Builder, { lod, season }: SiteBuild): void {
  const L = 3.1, W = 1.5;
  slab(b, -L / 2 - 0.05, L / 2 + 0.05, -W / 2 - 0.05, W / 2 + 0.05, 0.03, earth(season), 0.02);
  slab(b, -L / 2 - 0.05, L / 2 + 0.05, -W / 2 - 0.05, -W / 2 + 0.07, 0.07, mixc(mudC, mudD, 0.4), 0.03); // the earth bank along the back
  if (lod < 2) beam(b, [-L / 2, 0.036, 0.62], [L / 2, 0.036, 0.62], 0.07, 0.014, 0.005, () => mixc(water, mudD, 0.3), { up: [0, 1, 0] }); // irrigation furrow
  palm(b, -1.05, -0.3, 0.95, 0.07, lod, season, 1);
  palm(b, 0.1, -0.1, 1.1, -0.06, lod, season, 2);
  palm(b, 1.15, -0.35, 0.9, 0.05, lod, season, 3);
  if (lod === 2) { slab(b, -L / 2 + 0.2, L / 2 - 0.2, 0.1, W / 2 - 0.1, 0.05, season === 'winter' ? mixc(veg, snowish, 0.0) : veg, 0.02); return; }
  for (const [x, z, r] of [[-0.45, 0.2, 0.15], [0.7, 0.1, 0.14], [-1.4, 0.15, 0.13], [1.5, 0.15, 0.12]] as const) blob(b, [x, r * 0.8, z], [r, r * 0.8, r], (i) => mulc(r > 0.14 ? fig : mixc(fig, frond, 0.4), 0.85 + 0.05 * i), { rows: 3, cols: lod ? 6 : 8 });
  if (season === 'autumn' && !lod) for (const [x, z] of [[-0.4, 0.28], [0.74, 0.18]] as const) blob(b, [x, 0.14, z], [0.03, 0.03, 0.03], () => pom, { rows: 2, cols: 5 });
  for (let i = 0; i < 3; i++) { // vegetable beds in the front layer
    const z = 0.33 + i * 0.13;
    beam(b, [-0.9, 0.04, z], [0.7, 0.04, z], 0.08, 0.06, 0.025, (t, m) => mulc(mixc(i === 1 ? vegL : veg, mudD, season === 'winter' ? 0.5 : m % 4 === 3 ? 0.2 : 0), 0.9 + 0.15 * rnd(Math.round(t * 16), i)), { up: [0, 1, 0] });
  }
  if (lod) return;
  if (season === 'spring') { // the climber's rope loop and cut footholds on the middle palm
    for (let k = 0; k < 5; k++) beam(b, [0.06 - 0.01 * k, 0.12 + k * 0.17, -0.06], [0.14 - 0.01 * k, 0.12 + k * 0.17, -0.06], 0.012, 0.012, 0.005, () => palmWD);
    sweep(b, Array.from({ length: 10 }, (_, i) => { const a = (i / 9) * Math.PI * 2; return [0.1 + Math.cos(a) * 0.075, 0.5, -0.1 + Math.sin(a) * 0.075] as V; }), circleSec(0.008, 5), () => rope, { up: [0, 1, 0], round: 0.5 });
  }
  if (season === 'autumn') { blob(b, [0.4, 0.07, -0.1], [0.1, 0.07, 0.1], () => palmW, { rows: 3, cols: 9 }); blob(b, [0.4, 0.13, -0.1], [0.085, 0.03, 0.085], () => dateF, { rows: 2, cols: 8 }); }
}

/** A seguia gate: a stretch of narrow earth channel with water in it, two mud pillars and a slotted palm-plank slide gate (up in summer's flood share, down otherwise), a stone to mark the share, the keeper's hoe leaning on a pillar. */
function gate(b: Builder, { lod, season }: SiteBuild): void {
  patch(b, 0.9, 0.6, earth(season), lod);
  const L = 1.5;
  slab(b, -L / 2, L / 2, -0.17, 0.17, 0.05, mixc(mudC, mudD, 0.55), 0.03); // the channel bed and its banks
  slab(b, -L / 2 + 0.03, L / 2 - 0.03, -0.1, 0.1, 0.06, mixc(water, mudD, 0.12), 0.02);
  if (lod === 2) { for (const sg of [-1, 1]) blob(b, [0, 0.14, sg * 0.15], [0.09, 0.13, 0.07], () => mudC, { rows: 2, cols: 6 }); return; }
  for (const sg of [-1, 1]) {
    blob(b, [0, 0.14, sg * 0.17], [0.075, 0.14, 0.065], (i) => mulc(mudC, 0.9 + 0.05 * i), { rows: 3, cols: lod ? 6 : 9 });
    blob(b, [0, 0.29, sg * 0.17], [0.05, 0.02, 0.045], () => mudD, { rows: 2, cols: 6 });
  }
  const open = season === 'summer' || season === 'spring';
  beam(b, [0, open ? 0.2 : 0.06, -0.12], [0, open ? 0.2 : 0.06, 0.12], 0.045, open ? 0.2 : 0.14, 0.012, (t) => mulc(palmW, 0.9 + 0.12 * t), { up: [1, 0, 0] });
  if (lod) return;
  for (let k = 0; k < 4; k++) beam(b, [0.0, 0.03 + k * 0.02, -0.12], [0.0, 0.03 + k * 0.02, 0.12], 0.05, 0.016, 0.006, (t) => mulc(palmW, 0.9 + 0.1 * rnd(k, Math.round(t * 4))), { up: [1, 0, 0] });
  beam(b, [0.45, 0.01, 0.33], [0.65, 0.01, 0.33], 0.08, 0.06, 0.03, () => salt, { up: [0, 1, 0] }); // share stones
  blob(b, [-0.5, 0.04, 0.3], [0.07, 0.04, 0.05], () => salt, { rows: 2, cols: 6 });
  pole(b, [0.0, 0.0, 0.38], [0.02, 0.26, 0.22], 0.01, palmWD); // the keeper's hoe
  beam(b, [0.02, 0.26, 0.22], [0.02, 0.26, 0.16], 0.05, 0.012, 0.005, () => col(0x8a8a86));
}

/** A shaduf well: a pit lined with mud, two mud pillars carrying a palm-trunk pole that swings on a crosspiece, a clay counterweight at the short end and a bucket on a rope at the long end, a trough and a small bed it waters. */
function shaduf(b: Builder, { lod, season }: SiteBuild): void {
  patch(b, 1.0, 0.8, earth(season), lod);
  blob(b, [0.45, 0.05, -0.1], [0.3, 0.05, 0.3], () => mixc(mudC, mudD, 0.5), { rows: 2, cols: lod ? 8 : 14 }); // the rim of the pit
  blob(b, [0.45, 0.075, -0.1], [0.22, 0.01, 0.22], () => water, { rows: 2, cols: lod ? 8 : 12 });
  if (lod === 2) { blob(b, [-0.3, 0.22, 0], [0.12, 0.22, 0.12], () => mudC, { rows: 2, cols: 6 }); return; }
  for (const sg of [-1, 1]) blob(b, [-0.2, 0.22, sg * 0.15], [0.07, 0.22, 0.07], (i) => mulc(mudC, 0.9 + 0.05 * i), { rows: 3, cols: lod ? 6 : 8 });
  beam(b, [-0.2, 0.42, -0.2], [-0.2, 0.42, 0.2], 0.035, 0.035, 0.012, () => palmWD, { up: [0, 1, 0] }); // crosspiece
  beam(b, [-0.58, 0.58, 0.0], [0.62, 0.34, -0.1], 0.05, 0.045, 0.018, (t) => mulc(palmW, 0.88 + 0.2 * t), { up: [0, 1, 0], scale: (t) => 1.2 - 0.4 * t }); // the swing pole
  blob(b, [-0.58, 0.52, 0.0], [0.09, 0.08, 0.08], (i) => mulc(clay, 0.9 + 0.05 * i), { rows: 3, cols: lod ? 6 : 8 }); // clay counterweight
  pole(b, [0.62, 0.34, -0.1], [0.62, 0.1, -0.1], 0.006, rope);
  blob(b, [0.62, 0.09, -0.1], [0.05, 0.05, 0.05], () => clayD, { rows: 3, cols: lod ? 6 : 8 }); // the bucket
  if (lod) return;
  slab(b, 0.0, 0.5, 0.35, 0.55, 0.08, mixc(mudC, mudD, 0.3), 0.03);
  slab(b, 0.04, 0.46, 0.38, 0.52, 0.1, mixc(water, mudD, 0.1), 0.02);
  for (let k = 0; k < 4; k++) blob(b, [-0.75 + k * 0.1, 0.05, 0.4], [0.05, 0.04, 0.05], (i) => (season === 'winter' ? mixc(veg, mudD, 0.5) : i < 2 ? vegL : veg), { rows: 2, cols: 6 });
}

/** A pottery yard: a domed mud kiln with a fire mouth and a smoke hole, a low wheel with a lump of clay, drying jars in rows on a mat, a clay heap and a stack of palm fuel; in winter a thin smoke plume. */
function pottery(b: Builder, { lod, season }: SiteBuild): void {
  patch(b, 1.5, 0.8, earth(season), lod);
  blob(b, [-0.95, 0.19, -0.2], [0.34, 0.26, 0.34], (i) => mulc(mudC, 0.88 + 0.05 * i), { rows: 4, cols: lod ? 8 : 14 }); // the kiln dome
  if (lod === 2) { blob(b, [0.5, 0.06, 0.1], [0.5, 0.06, 0.3], () => clay, { rows: 2, cols: 6 }); return; }
  blob(b, [-0.95, 0.07, 0.1], [0.11, 0.07, 0.06], () => black, { rows: 2, cols: lod ? 6 : 8 }); // fire mouth
  blob(b, [-0.95, 0.43, -0.2], [0.07, 0.03, 0.07], () => black, { rows: 2, cols: 6 }); // smoke hole
  blob(b, [-0.95, 0.03, 0.18], [0.14, 0.03, 0.08], () => mudD, { rows: 2, cols: 7 });
  if (season === 'winter' && !lod) for (let k = 0; k < 4; k++) blob(b, [-0.95 + 0.04 * k, 0.55 + 0.1 * k, -0.2 + 0.02 * k], [0.05 + 0.015 * k, 0.04, 0.05 + 0.015 * k], () => mulc(col(0xcfcac2), 1 - 0.06 * k), { rows: 2, cols: 6 });
  slab(b, 0.0, 1.2, 0.0, 0.62, 0.015, matC, 0.006); // drying mat
  const jars = lod ? 3 : 6;
  for (let k = 0; k < jars; k++) {
    const x = 0.2 + (k % 3) * 0.33, z = 0.15 + Math.floor(k / 3) * 0.3;
    blob(b, [x, 0.1, z], [0.08, 0.09, 0.08], (i) => mulc(i < 2 ? clayD : clay, 0.9 + 0.1 * rnd(k, i)), { rows: 3, cols: lod ? 6 : 9 });
    blob(b, [x, 0.19, z], [0.04, 0.02, 0.04], () => clayD, { rows: 2, cols: lod ? 5 : 7 });
  }
  if (lod) return;
  sweep(b, Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [-0.2 + Math.cos(a) * 0.17, 0.05, 0.1 + Math.sin(a) * 0.17] as V; }), roundRect(0.05, 0.1, 0.02), (t) => mulc(mudC, 0.9 + 0.1 * rnd(Math.round(t * 12), 2)), { up: [0, 1, 0], round: 0.5 }); // the wheel bed
  blob(b, [-0.2, 0.12, 0.1], [0.06, 0.05, 0.06], () => clay, { rows: 2, cols: 8 });
  blob(b, [-0.3, 0.07, -0.45], [0.18, 0.07, 0.12], () => mulc(clay, 0.8), { rows: 2, cols: 9 }); // clay heap
  for (let k = 0; k < 5; k++) beam(b, [0.35, 0.03 + (k % 2) * 0.04, -0.5 + k * 0.01], [1.0, 0.03 + (k % 2) * 0.04, -0.45 + k * 0.02], 0.03, 0.03, 0.012, () => palmWD, { up: [0, 1, 0] }); // palm-rib fuel
}

/** Date drying mats: woven palm-frond mats laid flat in the sun, in autumn covered with rows of dates brown and amber; in spring rolled and stacked at the side; bare and weathered otherwise, with a pile of green fronds to weave. */
function mats(b: Builder, { lod, season }: SiteBuild): void {
  patch(b, 1.8, 0.85, earth(season), lod);
  const L = 3.1, W = 1.4, n = 3, laid = season !== 'spring';
  if (lod === 2) { slab(b, -L / 2 + 0.2, L / 2 - 0.2, -W / 2, W / 2, 0.02, season === 'autumn' ? dateD : matC, 0.008); return; }
  if (laid) for (let i = 0; i < n; i++) {
    const z = -W / 2 + 0.25 + i * 0.45;
    slab(b, -L / 2 + 0.1, L / 2 - 0.1, z - 0.2, z + 0.2, 0.015, i % 2 ? matD : matC, 0.006);
    if (!lod) for (let k = 0; k < 14; k++) beam(b, [-L / 2 + 0.14 + k * 0.2, 0.017, z - 0.19], [-L / 2 + 0.14 + k * 0.2, 0.017, z + 0.19], 0.012, 0.004, 0.002, () => mulc(matD, 0.95), { up: [0, 1, 0] }); // the weave
    if (season === 'autumn') {
      const cols = lod ? 8 : 16;
      for (let r = 0; r < (lod ? 2 : 3); r++) for (let k = 0; k < cols; k++) {
        const x = -L / 2 + 0.22 + k * (L - 0.44) / (cols - 1), zz = z - 0.12 + r * 0.12, t = rnd(r + i * 3, k);
        blob(b, [x + 0.03 * (t - 0.5), 0.04, zz], [0.06, 0.03, 0.04], (j) => mulc(t < 0.4 ? dateF : dateD, 0.88 + 0.1 * j), { rows: 2, cols: lod ? 5 : 6, rot: t * 3 });
      }
    }
  } else for (let k = 0; k < 4; k++) beam(b, [-0.6, 0.05 + k * 0.08, -0.4], [0.6, 0.05 + k * 0.08, -0.4], 0.16, 0.07, 0.03, (_t, m) => mulc(m % 3 ? matC : matD, 0.95), { up: [0, 1, 0] }); // rolled mats stacked
  if (lod) return;
  for (let k = 0; k < 5; k++) beam(b, [L / 2 - 0.4 + k * 0.03, 0.03 + k * 0.012, 0.55], [L / 2 + 0.05 + k * 0.03, 0.05 + k * 0.012, 0.62 + 0.03 * k], 0.07, 0.02, 0.008, () => mulc(frond, 0.85 + 0.1 * (k % 2)), { up: [0, 1, 0] }); // fronds to weave
}

const act = (id: string, doing: string, mood: SiteAct['mood'], squash: number, prop: SiteAct['prop'], extra: Partial<SiteAct> = {}): SiteAct => ({ id, hours: WORK, mood, doing, squash, prop, ...extra });
const haft = (b: Builder, to: V, w = 0.01, c = palmWD) => beam(b, [0.078, 0.07, 0.06], to, w, w, 0.004, (t) => mulc(c, 0.85 + 0.2 * t));
const spatheProp: SiteAct['prop'] = (b) => { for (let k = 0; k < 2; k++) blob(b, [0.08 + 0.025 * k, 0.12, 0.06], [0.02, 0.06, 0.02], () => spathe, { rows: 2, cols: 6, rot: k }); haft(b, [0.1, 0.18, 0.1], 0.006, frond); };
const dateBunch: SiteAct['prop'] = (b) => { blob(b, [0.09, 0.07, 0.09], [0.06, 0.04, 0.06], () => palmW, { rows: 2, cols: 8 }); blob(b, [0.09, 0.1, 0.09], [0.05, 0.02, 0.05], () => dateF, { rows: 2, cols: 7 }); pole(b, [0.07, 0.07, 0.07], [0.04, 0.2, 0.12], 0.008, dateD); };
const hoe: SiteAct['prop'] = (b) => { haft(b, [0.12, 0.0, 0.25], 0.012); beam(b, [0.12, 0.004, 0.25], [0.12, 0.004, 0.31], 0.05, 0.012, 0.005, () => col(0x8a8a86)); };
const knife: SiteAct['prop'] = (b) => { haft(b, [0.1, 0.12, 0.14], 0.01); beam(b, [0.1, 0.12, 0.14], [0.11, 0.1, 0.22], 0.016, 0.006, 0.002, () => col(0xaeb8c0), { up: [0, 1, 0] }); blob(b, [0.05, 0.06, 0.06], [0.05, 0.015, 0.03], () => frond, { rows: 2, cols: 6 }); };
const bucket: SiteAct['prop'] = (b) => { pole(b, [0.07, 0.15, 0.08], [0.1, 0.06, 0.12], 0.006, rope); blob(b, [0.1, 0.05, 0.12], [0.035, 0.04, 0.035], () => clayD, { rows: 3, cols: 7 }); };
const clayLump: SiteAct['prop'] = (b) => { blob(b, [0.09, 0.07, 0.1], [0.05, 0.04, 0.05], () => clay, { rows: 2, cols: 8 }); };
const fuel: SiteAct['prop'] = (b) => { for (let k = 0; k < 3; k++) beam(b, [-0.03 + k * 0.02, 0.09 + k * 0.012, 0.05], [0.13, 0.12 + k * 0.01, 0.15], 0.035, 0.018, 0.008, () => frond, { up: [0, 1, 0] }); };
const rib: SiteAct['prop'] = (b) => { haft(b, [0.12, 0.0, 0.28], 0.01); beam(b, [0.07, 0.01, 0.28], [0.17, 0.01, 0.28], 0.02, 0.012, 0.005, () => palmWD, { up: [0, 1, 0] }); };
const weave: SiteAct['prop'] = (b) => { beam(b, [-0.02, 0.08, 0.06], [0.16, 0.08, 0.1], 0.1, 0.012, 0.005, () => frond, { up: [0, 1, 0] }); beam(b, [0.02, 0.09, 0.05], [0.14, 0.09, 0.12], 0.012, 0.01, 0.004, () => matD, { up: [0, 1, 0] }); };

const front = (x: number, z = 0.62) => ({ x, z, fx: 0, fz: -1 });
const gardenKind: SiteKind = {
  id: 'palm-garden', cells: 2, job: 'Tends the palm garden', build: garden,
  rule: { near: 'water', ground: 'flat', per: 5, max: 2, gap: 4 },
  spots: [front(-0.7, 0.7), { x: 0.45, z: 0.15, fx: 0, fz: -1 }],
  acts: [
    act('oa-pollinate', 'Pollinating the date palms', () => 'flower', 1, spatheProp, { seasons: ['spring'] }),
    act('oa-hoe', 'Hoeing the garden beds', () => null, 0.85, hoe, { seasons: ['summer'], pace: 0.3 }),
    act('oa-harvest', 'Cutting down the date bunches', () => 'bread', 0.95, dateBunch, { seasons: ['autumn'] }),
    act('oa-prune', 'Trimming old fronds from the palms', () => null, 0.95, knife, { seasons: ['winter'] }),
  ],
};
const gateKind: SiteKind = {
  id: 'seguia-gate', cells: 1, job: 'Keeps the water gates', build: gate,
  rule: { near: 'water', ground: 'flat', per: 6, max: 2, gap: 4 },
  spots: [{ x: 0.2, z: 0.4, fx: 0, fz: -1 }],
  acts: [act('oa-gate', 'Opening the gate to give a garden its share of water', () => 'cup', 1, hoe, { pace: 0.3 })],
};
const shadufKind: SiteKind = {
  id: 'shaduf-well', cells: 1, job: 'Lifts water at the shaduf', build: shaduf,
  rule: { near: 'town', ground: 'flat', per: 7, max: 1, gap: 5 },
  spots: [{ x: 0.1, z: 0.35, fx: 0, fz: -1 }],
  acts: [act('oa-lift', 'Lifting water with the shaduf', () => 'cup', 0.95, bucket, { pace: 0.2 })],
};
const potteryKind: SiteKind = {
  id: 'pottery-yard', cells: 2, job: 'Makes pots at the kiln', build: pottery,
  rule: { near: 'road', ground: 'flat', per: 7, max: 1, gap: 5 },
  spots: [{ x: -0.2, z: 0.5, fx: 0, fz: -1 }, { x: -0.9, z: 0.5, fx: 0, fz: -1 }],
  acts: [
    act('oa-throw', 'Shaping a jar on the wheel', () => 'note', 0.7, clayLump, { spots: [0] }),
    act('oa-fire', 'Feeding palm fuel to the kiln', () => null, 0.95, fuel, { spots: [1] }),
  ],
};
const matsKind: SiteKind = {
  id: 'date-mats', cells: 2, job: 'Dries dates on mats', build: mats,
  rule: { near: 'town', ground: 'flat', per: 6, max: 2, gap: 4 },
  spots: [front(-0.5, 0.8), front(0.7, 0.8)],
  acts: [
    act('oa-turn', 'Turning the dates to dry in the sun', () => 'bread', 0.8, rib, { seasons: ['autumn'], pace: 0.4 }),
    act('oa-weave', 'Weaving palm fronds into mats', () => 'note', 0.75, weave, { seasons: ['spring', 'summer', 'winter'] }),
  ],
};

export const sites: WorkSiteKit = { kinds: [gardenKind, gateKind, shadufKind, potteryKind, matsKind], share: 0.4, minHomes: 3, path: 0xb0925e };
