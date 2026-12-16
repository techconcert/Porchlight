// Lantern Valley work sites (R12 #186): the valley's seasonal work. Tea rows on a hillside or flat, a rice paddy (flooded, planted, golden, drained), a silkworm house (a thatched rack shelter of bamboo trays), a paper-drying yard (boards leaning in the sun, a vat),
// and a bank on the canal for fishing (a stone seat, a bamboo rod, a cormorant on its post; a sampan rows out). Bamboo, straw, timber and stone only: no iron beyond a hoe blade, no glass, no wheels. Local frame: x along the long side, z toward the front (the sidewalk), y up; a person is about 0.3 tall.
import { Builder, V, col, mulc, mixc, rnd, circleSec, roundRect, sweep, blob, beam } from '../geo';
import type { SiteAct, SiteKind, SiteBuild, WorkSiteKit } from '../sites';

const teaG = col(0x3d6a3a), teaT = col(0x9cbb52), teaD = col(0x2f5230), earth = col(0x6e583c), bund = col(0x8a7650), bamboo = col(0xb4a15a), bambooG = col(0x7f9a4a), straw = col(0xc9a86a), strawD = col(0xa88a4c), timber = col(0x6b4a2e), timberD = col(0x45301f);
const paper = col(0xf1ecd8), stone = col(0x8a8d88), stoneD = col(0x686b68), snow = col(0xeef3f6), riceG = col(0x6fa04a), riceL = col(0x9cc060), riceGold = col(0xd2a93c), stubble = col(0xb09a5a), leaf = col(0x6b9a3c), cocoon = col(0xf4eed8), black = col(0x24272b), hat = col(0xd4b878), water = col(0x7f9a8c), mud = col(0x8a7a5a);
const earthC = col(0x5a4630);
const WORK: readonly (readonly [number, number])[] = [[9, 15.5]];
const ground = (season: SiteBuild['season'], base: ReturnType<typeof col>, k = 0.9) => (season === 'winter' ? mixc(base, snow, k) : base);
const post = (b: Builder, x: number, z: number, y0: number, y1: number, r: number, c = timber) => sweep(b, [[x, y0, z], [x, y1, z]], circleSec(r, 6), (t) => mulc(c, 0.85 + 0.25 * t), { up: [1, 0, 0], round: 0.6 });
const pole = (b: Builder, a: V, c: V, r: number, col2 = bamboo) => sweep(b, [a, c], circleSec(r, 6), (t) => mulc(col2, 0.88 + 0.2 * t), { up: [0, 1, 0], round: 0.6 });
/** A flat rounded slab (earth, bund, floor): x0..x1 by z0..z1, h thick. */
const slab = (b: Builder, x0: number, x1: number, z0: number, z1: number, h: number, c: ReturnType<typeof col>, r = 0.03) => beam(b, [x0, h / 2, (z0 + z1) / 2], [x1, h / 2, (z0 + z1) / 2], z1 - z0, h, Math.min(r, h * 0.45), (t, m) => mulc(c, 0.94 + 0.1 * rnd(Math.round(t * 9), m)), { up: [0, 1, 0] });
const patch = (b: Builder, rx: number, rz: number, c: ReturnType<typeof col>, lod: number) => blob(b, [0, 0.012, 0], [rx, 0.03, rz], (i) => mulc(c, 0.92 + 0.04 * i), { rows: 2, cols: lod ? 10 : 28 });

/** Tea rows: long domed bushes in lines with a trodden path between, fresh pale tips in spring (picking) and a second flush in summer, dull in autumn, snow caps in winter; a bamboo basket at the end of a row. */
function tea(b: Builder, { lod, season }: SiteBuild): void {
  const L = 3.1, rows = 4, W = 1.5;
  slab(b, -L / 2 - 0.1, L / 2 + 0.1, -W / 2 - 0.05, W / 2 + 0.05, 0.02, ground(season, earth, 0.7), 0.02);
  const base = season === 'autumn' ? mixc(teaG, strawD, 0.12) : teaG;
  if (lod === 2) { slab(b, -L / 2, L / 2, -W / 2, W / 2, 0.1, season === 'winter' ? mixc(teaG, snow, 0.55) : base, 0.05); return; }
  for (let i = 0; i < rows; i++) {
    const z = -W / 2 + 0.2 + i * (W - 0.4) / (rows - 1), k = 0.92 + 0.12 * rnd(i, 3);
    beam(b, [-L / 2 + 0.08, 0.075, z], [L / 2 - 0.08, 0.075, z], 0.23, 0.15, 0.075, (t, m) => mulc(mixc(base, teaD, m % 5 === 4 ? 0.3 : 0), k * (0.92 + 0.14 * rnd(Math.round(t * 22), i))), { up: [0, 1, 0], mid: [0, 0.09, z] });
    if (season === 'winter') beam(b, [-L / 2 + 0.2, 0.15, z], [L / 2 - 0.2, 0.15, z], 0.2, 0.025, 0.012, () => snow, { up: [0, 1, 0] });
    else if (!lod && (season === 'spring' || season === 'summer')) for (let x = -L / 2 + 0.15; x < L / 2 - 0.1; x += 0.17) blob(b, [x + 0.04 * rnd(i, Math.round(x * 9)), 0.145, z + 0.05 * (rnd(i, Math.round(x * 5)) - 0.5)], [0.03, 0.016, 0.03], () => (season === 'spring' ? teaT : mixc(teaT, teaG, 0.5)), { rows: 2, cols: 5 });
  }
  if (lod) return;
  blob(b, [L / 2 - 0.05, 0.08, W / 2 + 0.16], [0.1, 0.08, 0.1], () => bamboo, { rows: 3, cols: 9 }); // the picking basket
  if (season === 'spring' || season === 'summer') blob(b, [L / 2 - 0.05, 0.14, W / 2 + 0.16], [0.08, 0.035, 0.08], () => teaT, { rows: 2, cols: 8 });
  for (const x of [-L / 2 - 0.08, L / 2 + 0.08]) blob(b, [x, 0.04, 0], [0.06, 0.05, 0.08], () => stone, { rows: 2, cols: 6 }); // boundary stones
}

/** A rice paddy: a rounded earth bund around a levelled field, brown flooded water in spring, flooded green with transplanted rows in summer, ripe gold in autumn, drained stubble under snow in winter. */
function paddy(b: Builder, { lod, season }: SiteBuild): void {
  const L = 3.1, W = 1.5, iw = 0.1;
  const wc = season === 'spring' ? mixc(water, mud, 0.5) : season === 'summer' ? mixc(water, riceG, 0.35) : season === 'autumn' ? mixc(mud, stubble, 0.3) : mixc(mud, snow, 0.7);
  const bc = ground(season, bund, 0.85); // the bund: four rounded earth banks round the field
  slab(b, -L / 2 - 0.08, L / 2 + 0.08, -W / 2 - 0.08, -W / 2 + iw, 0.06, bc, 0.04); slab(b, -L / 2 - 0.08, L / 2 + 0.08, W / 2 - iw, W / 2 + 0.08, 0.06, bc, 0.04);
  slab(b, -L / 2 - 0.08, -L / 2 + iw, -W / 2, W / 2, 0.06, bc, 0.04); slab(b, L / 2 - iw, L / 2 + 0.08, -W / 2, W / 2, 0.06, bc, 0.04);
  slab(b, -L / 2, L / 2, -W / 2, W / 2, 0.02, mixc(earthC, mud, 0.5), 0.01);
  slab(b, -L / 2 + iw, L / 2 - iw, -W / 2 + iw, W / 2 - iw, season === 'spring' || season === 'summer' ? 0.035 : 0.06, wc, 0.015); // the mud or water, below the bund top
  if (lod === 2) { slab(b, -L / 2 + 0.15, L / 2 - 0.15, -W / 2 + 0.15, W / 2 - 0.15, 0.04, season === 'autumn' ? riceGold : season === 'summer' ? riceG : wc, 0.015); return; }
  const cols = lod ? 9 : 17, rws = lod ? 4 : 6;
  if (season === 'summer' || season === 'autumn') {
    const c = season === 'summer' ? riceG : riceGold, h = season === 'summer' ? 0.1 : 0.2;
    for (let r = 0; r < rws; r++) for (let k = 0; k < cols; k++) {
      const x = -L / 2 + 0.25 + k * (L - 0.5) / (cols - 1), z = -W / 2 + 0.22 + r * (W - 0.44) / (rws - 1), t = 0.88 + 0.22 * rnd(r, k);
      blob(b, [x + 0.02 * (rnd(r, k + 5) - 0.5), 0.04 + h / 2, z], [0.06, h / 2, 0.06], (i) => mulc(i < 2 && season === 'summer' ? riceL : c, t), { rows: lod ? 2 : 3, cols: lod ? 5 : 7 });
    }
    if (season === 'autumn' && !lod) for (let k = 0; k < 7; k++) blob(b, [-L / 2 + 0.3 + k * 0.4, 0.31, 0.2 * (k % 2 ? 1 : -1)], [0.03, 0.02, 0.05], () => riceGold, { rows: 2, cols: 5, rot: k }); // drooping heavy heads
  } else if (season === 'winter' && !lod) for (let k = 0; k < 8; k++) blob(b, [-L / 2 + 0.3 + (k % 4) * 0.8, 0.07, -0.4 + 0.5 * Math.floor(k / 4) + 0.1 * rnd(k, 2)], [0.05, 0.02, 0.05], () => stubble, { rows: 2, cols: 5 });
  if (season === 'spring' && !lod) for (let k = 0; k < 6; k++) blob(b, [-L / 2 + 0.4 + k * 0.45, 0.058, 0.3 * (rnd(k, 3) - 0.5)], [0.16, 0.004, 0.06], () => mixc(wc, col(0xcfe0d8), 0.35), { rows: 2, cols: 8, rot: k }); // sky on the water
  if (lod) return;
  for (let k = 0; k < 3; k++) beam(b, [-L / 2 + 0.2 + k * 0.1, 0.06, W / 2 + 0.12], [-L / 2 + 0.3 + k * 0.1, 0.06, W / 2 + 0.2], 0.05, 0.05, 0.02, () => riceL); // spare seedling bundles on the bund
  post(b, L / 2 + 0.1, -W / 2 - 0.05, 0.05, 0.16, 0.015, timberD); // the sluice stake
}

/** A silkworm house: a thatched open shelter on four posts over a stone floor, three tiers of round bamboo trays on a rack (mulberry leaves in spring and summer, white cocoons in autumn), a bamboo ladder, and a young mulberry beside it. */
function silk(b: Builder, { lod, season }: SiteBuild): void {
  patch(b, 1.0, 0.8, ground(season, mixc(earth, stone, 0.4)), lod);
  slab(b, -0.7, 0.7, -0.5, 0.5, 0.05, ground(season, stoneD, 0.6), 0.03);
  const roof = ground(season, straw, 0.8);
  if (lod === 2) { blob(b, [0, 0.4, 0], [0.82, 0.3, 0.62], () => roof, { rows: 3, cols: 8 }); return; }
  for (const x of [-0.62, 0.62]) for (const z of [-0.42, 0.42]) post(b, x, z, 0.04, 0.55, 0.035);
  for (const sg of [-1, 1]) beam(b, [0, 0.5, sg * 0.56], [0, 0.82, sg * 0.02], 1.5, 0.07, 0.03, (t) => mulc(roof, 0.88 + 0.16 * t), { up: [0, 1, 0] }); // pitched thatch, both slopes with an overhang
  beam(b, [-0.88, 0.84, 0], [0.88, 0.84, 0], 0.07, 0.06, 0.025, () => strawD, { up: [0, 1, 0] }); // ridge roll
  const tiers = lod ? 2 : 3;
  for (const sx of [-0.3, 0.3]) for (let t = 0; t < tiers; t++) { // rack uprights and shelves
    const y = 0.14 + t * 0.14;
    beam(b, [sx - 0.25, y, -0.2], [sx + 0.25, y, -0.2], 0.04, 0.025, 0.01, () => bamboo, { up: [0, 1, 0] });
    for (let k = 0; k < (lod ? 1 : 2); k++) {
      const x = sx - 0.12 + k * 0.24, c: [number, number, number] = season === 'autumn' ? cocoon : season === 'winter' ? mixc(bamboo, snow, 0.0) : leaf;
      blob(b, [x, y + 0.04, -0.2], [0.115, 0.03, 0.115], (i) => mulc(i < 2 ? c : bamboo, 0.9 + 0.05 * i), { rows: 2, cols: lod ? 7 : 11 });
      if (!lod && season !== 'winter') blob(b, [x, y + 0.068, -0.2], [0.085, 0.012, 0.085], () => (season === 'autumn' ? cocoon : mixc(leaf, teaT, 0.3)), { rows: 2, cols: 8 });
    }
  }
  for (const sx of [-0.6, 0, 0.6]) pole(b, [sx, 0.04, -0.2], [sx, 0.52, -0.2], 0.014, bambooG);
  if (lod) return;
  for (const sx of [-0.1, 0.1]) pole(b, [sx + 0.55, 0.0, 0.6], [sx + 0.55, 0.62, 0.38], 0.012, bamboo); // the ladder
  for (let k = 0; k < 4; k++) pole(b, [0.45, 0.06 + k * 0.13, 0.58 - k * 0.04], [0.65, 0.06 + k * 0.13, 0.58 - k * 0.04], 0.007, bamboo);
  post(b, -0.95, 0.5, 0, 0.3, 0.012, timberD); // the young mulberry
  blob(b, [-0.95, 0.38, 0.5], [0.15, 0.1, 0.15], (i) => mulc(season === 'winter' ? col(0x8a7a5a) : leaf, 0.85 + 0.05 * i), { rows: 3, cols: 8 });
}

/** A paper-drying yard: boards leaning on a frame with a sheet brushed on each, a timber vat of pulp by the stream with a mould frame laid across it, and a stack of finished sheets under a stone. */
function paperYard(b: Builder, { lod, season }: SiteBuild): void {
  patch(b, 1.3, 0.8, ground(season, mixc(earth, stone, 0.35)), lod);
  if (lod === 2) { beam(b, [-0.5, 0.3, -0.1], [0.5, 0.3, -0.1], 1.0, 0.04, 0.02, () => paper, { up: [0, 0, 1] }); blob(b, [-0.9, 0.12, 0.2], [0.2, 0.12, 0.2], () => timber, { rows: 2, cols: 6 }); return; }
  for (let i = 0; i < (lod ? 2 : 3); i++) { // boards on a tilted frame, the paper side to the sun
    const x = -0.15 + i * 0.5;
    beam(b, [x, 0.04, -0.4], [x, 0.56, -0.1], 0.42, 0.03, 0.012, (t) => mulc(timber, 0.9 + 0.12 * t), { up: [0, 0, 1] });
    beam(b, [x, 0.07, -0.37], [x, 0.54, -0.09], 0.36, 0.014, 0.006, () => (season === 'winter' ? mixc(paper, col(0xdde3e6), 0.2) : paper), { up: [0, 0, 1] });
    if (!lod) pole(b, [x, 0.04, 0.05], [x, 0.5, -0.12], 0.012, bamboo); // the prop
  }
  pole(b, [-0.35, 0.18, -0.12], [1.15, 0.18, -0.12], 0.012, bamboo);
  const ring: V[] = Array.from({ length: lod ? 9 : 14 }, (_, i) => { const a = (i / (lod ? 8 : 13)) * Math.PI * 2; return [-0.85 + Math.cos(a) * 0.24, 0.17, 0.25 + Math.sin(a) * 0.24] as V; });
  sweep(b, ring, roundRect(0.05, 0.3, 0.02), (t) => mulc(timber, 0.88 + 0.2 * rnd(Math.round(t * 14), 1)), { up: [0, 1, 0], round: 0.5 }); // the vat staves
  blob(b, [-0.85, 0.28, 0.25], [0.22, 0.012, 0.22], () => (season === 'winter' ? mixc(paper, col(0xc8d8d8), 0.4) : mixc(paper, water, 0.35)), { rows: 2, cols: lod ? 8 : 12 }); // pulp
  if (lod) return;
  beam(b, [-1.05, 0.31, 0.25], [-0.65, 0.31, 0.25], 0.28, 0.02, 0.008, () => bamboo, { up: [0, 1, 0] }); // the mould frame
  for (let k = 0; k < 6; k++) beam(b, [0.55, 0.012 + k * 0.012, 0.42], [0.95, 0.012 + k * 0.012, 0.44], 0.28, 0.011, 0.004, () => mulc(paper, 0.94 + 0.05 * (k % 2)), { up: [0, 1, 0] }); // finished sheets
  blob(b, [0.75, 0.095, 0.43], [0.07, 0.04, 0.06], () => stone, { rows: 2, cols: 7 });
}

/** A bank on the canal: a flat stone seat at the water's edge, a bamboo rod rested in a forked stick, a woven creel with a fish, and a cormorant on its mooring post. */
function bank(b: Builder, { lod, season }: SiteBuild): void {
  patch(b, 0.5, 0.4, ground(season, mixc(earth, stone, 0.5)), lod);
  blob(b, [0.18, 0.06, 0.28], [0.16, 0.06, 0.12], (i) => mulc(stone, 0.9 + 0.05 * i), { rows: 3, cols: lod ? 6 : 9, rot: 0.3 });
  if (lod === 2) { post(b, 0.38, -0.3, 0, 0.3, 0.03, timberD); return; }
  for (const sg of [-1, 1]) pole(b, [-0.3 + sg * 0.02, 0.0, -0.1], [-0.3 + sg * 0.07, 0.3, -0.16], 0.012, timberD);
  pole(b, [-0.46, 0.2, 0.32], [-0.26, 0.27, -0.6], 0.008, bambooG);
  blob(b, [-0.46, 0.07, 0.24], [0.09, 0.07, 0.09], () => straw, { rows: 3, cols: lod ? 7 : 10 });
  post(b, 0.38, -0.3, 0, 0.3, 0.03, timberD); // the mooring post with a cormorant on it
  blob(b, [0.38, 0.38, -0.3], [0.045, 0.07, 0.035], () => black, { rows: 3, cols: lod ? 6 : 8 });
  if (lod) return;
  sweep(b, [[0.38, 0.4, -0.3], [0.38, 0.5, -0.31], [0.4, 0.55, -0.34]], circleSec(0.012, 6), () => black, { up: [1, 0, 0], round: 0.6 });
  blob(b, [0.42, 0.55, -0.35], [0.014, 0.01, 0.022], () => col(0xc9a24a), { rows: 2, cols: 5 });
  blob(b, [-0.48, 0.15, 0.24], [0.045, 0.015, 0.02], () => col(0xb0b8bc), { rows: 2, cols: 6, rot: 0.3 });
}

/** A sampan on the canal: a low flat-bottomed bamboo boat (bow toward +x, origin on the waterline) with a woven arched shade amidships, the fisher in a straw hat with a pole. */
function sampan(b: Builder, { lod }: { lod: 0 | 1 | 2 }): void {
  const L = 0.8, half = (u: number) => 0.075 * Math.pow(Math.max(0, 1 - u * u), 0.5), rise = (u: number) => 0.035 + 0.07 * Math.pow(Math.abs(u), 3);
  if (lod === 2) { blob(b, [0, 0.05, 0], [L / 2, 0.05, 0.1], () => timber, { rows: 2, cols: 6 }); blob(b, [-0.05, 0.2, 0], [0.05, 0.1, 0.05], () => hat, { rows: 2, cols: 5 }); return; }
  for (const sg of [-1, 1]) for (let k = 0; k < (lod ? 1 : 2); k++) {
    const N = lod ? 8 : 14, path: V[] = Array.from({ length: N + 1 }, (_, i) => { const u = -0.98 + 1.96 * i / N; return [u * L / 2, rise(u) + 0.03 * k, sg * (half(u) + 0.01 * k)] as V; });
    sweep(b, path, roundRect(0.022, 0.034, 0.008), (t) => mulc(k % 2 ? timber : mixc(timber, bamboo, 0.4), 0.9 + 0.15 * rnd(Math.round(t * 12), k + sg)), { up: [0, 0, 1], round: 0.5 });
  }
  blob(b, [0, 0.05, 0], [L / 2 - 0.05, 0.025, 0.07], () => timberD, { rows: 2, cols: lod ? 6 : 10 });
  blob(b, [0.12, 0.17, 0], [0.065, 0.08, 0.055], () => col(0x4f6a7a), { rows: 3, cols: lod ? 6 : 8 }); // the fisher, a blue cotton jacket
  blob(b, [0.12, 0.27, 0], [0.04, 0.028, 0.04], () => hat, { rows: 2, cols: lod ? 6 : 9 }); // conical straw hat
  if (lod) return;
  const arch: V[] = Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [-0.14, 0.07 + Math.sin(a) * 0.1, Math.cos(a) * 0.075] as V; });
  sweep(b, arch, roundRect(0.014, 0.01, 0.004), () => bamboo, { up: [1, 0, 0], round: 0.5 });
  beam(b, [-0.14, 0.17, 0.0], [-0.42, 0.17, 0.0], 0.1, 0.012, 0.005, () => straw, { up: [0, 1, 0] });
  pole(b, [0.18, 0.2, 0.0], [0.48, 0.0, 0.22], 0.008, bambooG);
  blob(b, [-0.3, 0.09, 0], [0.04, 0.03, 0.05], () => black, { rows: 2, cols: 6 }); // a cormorant aboard
}

const act = (id: string, doing: string, mood: SiteAct['mood'], squash: number, prop: SiteAct['prop'], extra: Partial<SiteAct> = {}): SiteAct => ({ id, hours: WORK, mood, doing, squash, prop, ...extra });
const haft = (b: Builder, to: V, w = 0.01, c = timber) => beam(b, [0.078, 0.07, 0.06], to, w, w, 0.004, (t) => mulc(c, 0.85 + 0.2 * t));

const pickBasket: SiteAct['prop'] = (b) => { blob(b, [0.1, 0.08, 0.1], [0.055, 0.04, 0.055], () => bamboo, { rows: 3, cols: 8 }); blob(b, [0.1, 0.11, 0.1], [0.045, 0.018, 0.045], () => teaT, { rows: 2, cols: 7 }); };
const hoe: SiteAct['prop'] = (b) => { haft(b, [0.12, 0.0, 0.25], 0.012); beam(b, [0.12, 0.004, 0.25], [0.12, 0.004, 0.31], 0.05, 0.012, 0.005, () => stoneD); };
const seedlings: SiteAct['prop'] = (b) => { for (let k = 0; k < 3; k++) beam(b, [0.07 + k * 0.02, 0.05, 0.07], [0.09 + k * 0.02, 0.1, 0.1], 0.035, 0.03, 0.012, () => riceL); beam(b, [0.07, 0.065, 0.08], [0.13, 0.065, 0.08], 0.01, 0.01, 0.004, () => strawD); };
const sickle: SiteAct['prop'] = (b) => { haft(b, [0.1, 0.1, 0.17], 0.01); beam(b, [0.1, 0.1, 0.17], [0.13, 0.12, 0.24], 0.02, 0.006, 0.002, () => col(0xaeb8c0), { up: [0, 1, 0] }); blob(b, [0.06, 0.07, 0.06], [0.03, 0.05, 0.03], () => riceGold, { rows: 2, cols: 6 }); };
const leaves: SiteAct['prop'] = (b) => { blob(b, [0.09, 0.075, 0.1], [0.07, 0.035, 0.06], () => bamboo, { rows: 3, cols: 8 }); blob(b, [0.09, 0.105, 0.1], [0.06, 0.02, 0.05], () => leaf, { rows: 2, cols: 7 }); };
const reel: SiteAct['prop'] = (b) => { blob(b, [0.08, 0.075, 0.1], [0.05, 0.03, 0.05], () => bamboo, { rows: 2, cols: 8 }); blob(b, [0.08, 0.095, 0.1], [0.04, 0.018, 0.04], () => cocoon, { rows: 2, cols: 7 }); pole(b, [0.0, 0.14, 0.12], [0.16, 0.14, 0.12], 0.005, timberD); };
const brush: SiteAct['prop'] = (b) => { haft(b, [0.1, 0.12, 0.2], 0.008, bamboo); beam(b, [0.1, 0.12, 0.2], [0.1, 0.13, 0.25], 0.05, 0.018, 0.008, () => straw, { up: [0, 1, 0] }); };
const mould: SiteAct['prop'] = (b) => { beam(b, [0.0, 0.07, 0.12], [0.16, 0.07, 0.12], 0.13, 0.014, 0.006, () => bamboo, { up: [0, 1, 0] }); beam(b, [0.01, 0.075, 0.12], [0.15, 0.075, 0.12], 0.11, 0.006, 0.003, () => paper, { up: [0, 1, 0] }); };
const rod: SiteAct['prop'] = (b) => { beam(b, [0.078, 0.07, 0.04], [0.09, 0.2, 0.42], 0.012, 0.012, 0.004, (t) => mulc(bambooG, 0.85 + 0.2 * t)); beam(b, [0.09, 0.2, 0.42], [0.09, 0.02, 0.46], 0.0035, 0.0035, 0.0015, () => paper); };

const front = (x: number, z = 0.62) => ({ x, z, fx: 0, fz: -1 });
const teaKind: SiteKind = {
  id: 'tea-rows', cells: 2, job: 'Picks and tends the tea rows', build: tea,
  rule: { near: 'town', ground: 'any', per: 5, max: 2, gap: 4 },
  spots: [front(-0.7, 0.2), { x: 0.5, z: 0.0, fx: 1, fz: 0 }],
  acts: [
    act('ln-pick', 'Picking the new tea leaves', () => 'cup', 0.85, pickBasket, { seasons: ['spring', 'summer'], pace: 0.5 }),
    act('ln-weed', 'Hoeing between the tea rows', () => null, 0.85, hoe, { seasons: ['autumn'], pace: 0.3 }),
    act('ln-mulch', 'Laying straw round the bushes', () => 'heart', 0.9, seedlings, { seasons: ['winter'] }),
  ],
};
const paddyKind: SiteKind = {
  id: 'rice-paddy', cells: 2, job: 'Works the rice paddy', build: paddy,
  rule: { near: 'town', ground: 'any', per: 6, max: 2, gap: 4 },
  spots: [{ x: -0.6, z: 0.3, fx: 1, fz: 0 }, { x: 0.3, z: -0.1, fx: -1, fz: 0 }, { x: 0.9, z: 0.2, fx: 1, fz: 0 }],
  acts: [
    act('ln-level', 'Levelling the flooded paddy', () => null, 0.85, hoe, { seasons: ['spring'], pace: 0.3 }),
    act('ln-plant', 'Transplanting rice seedlings', () => 'flower', 0.65, seedlings, { seasons: ['summer'], pace: 0.4 }),
    act('ln-reap', 'Reaping the golden rice', () => 'bread', 0.75, sickle, { seasons: ['autumn'], pace: 0.4 }),
    act('ln-bund', 'Mending the bund of the paddy', () => null, 0.9, hoe, { seasons: ['winter'] }),
  ],
};
const silkKind: SiteKind = {
  id: 'silk-house', cells: 1, job: 'Raises silkworms', build: silk,
  rule: { near: 'town', ground: 'flat', per: 6, max: 2, gap: 4 },
  spots: [front(-0.2, 0.62), front(0.4, 0.62)],
  acts: [
    act('ln-feed', 'Feeding the silkworms mulberry leaves', () => 'flower', 0.9, leaves, { seasons: ['spring', 'summer'] }),
    act('ln-reel', 'Reeling silk from the cocoons', () => 'note', 0.85, reel, { seasons: ['autumn', 'winter'] }),
  ],
};
const paperKind: SiteKind = {
  id: 'paper-yard', cells: 1, job: 'Makes paper at the stream', build: paperYard,
  rule: { near: 'water', ground: 'flat', per: 7, max: 1, gap: 5 },
  spots: [front(-0.1, 0.55), front(0.6, 0.6)],
  acts: [
    act('ln-vat', 'Dipping a mould in the paper vat', () => 'cup', 0.9, mould, { seasons: ['winter'], spots: [0] }),
    act('ln-brush', 'Brushing paper onto the drying boards', () => 'note', 0.9, brush, { seasons: ['spring', 'summer', 'autumn'] }),
    act('ln-pulp', 'Lifting damp sheets from the stack', () => null, 0.9, brush, { seasons: ['winter'], spots: [1] }),
  ],
};
const bankKind: SiteKind = {
  id: 'canal-bank', cells: 1, job: 'Fishes the canal bank', build: bank,
  rule: { near: 'water', ground: 'flat', seaward: true, per: 6, max: 2, gap: 4 },
  spots: [{ x: 0, z: 0.1, fx: 0, fz: -1 }],
  row: { hours: [8.5, 15.5], build: sampan },
  acts: [act('ln-bank-line', 'Fishing the canal with a bamboo rod', () => 'cup', 0.9, rod, { hours: [[8, 17]] })],
};

export const sites: WorkSiteKit = { kinds: [teaKind, paddyKind, silkKind, paperKind, bankKind], share: 0.4, minHomes: 3, path: 0x7a6a56 };
