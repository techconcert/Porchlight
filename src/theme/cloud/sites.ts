// Cloudrest work sites (#167 first pass): fog nets on a windward ridge with troughs (emptied at dawn), terrace plots, beehives, a rope-walk where grass and hemp rope is twisted, and a weather-tower site.
// Local frame: x along the long side, z toward the front (the sidewalk), origin on the ground, y up; a person is about 0.3 tall. Three levels of detail; lod 2 is a few flat blobs.
import { Builder, V, col, mulc, mixc, rnd, circleSec, sweep, blob, beam } from '../geo';
import type { SiteAct, SiteBuild, SiteKind, WorkSiteKit } from '../sites';

const timber = col(0x7a5230), timberD = col(0x4a3220), rope = col(0xc9a66b), steel = col(0x4e5a63), net = col(0xe6e2d4), turf = col(0x7fa65a), turfD = col(0x6a904e), stone = col(0xa8a69e), soil = col(0x8a6a48), honey = col(0xe0a830), canvas = col(0xe9dcc0), brass = col(0xb5893a), white = col(0xf4eedc), paper = col(0xf0e6c8);
const ground = (season: SiteBuild['season'], c: ReturnType<typeof col>) => (season === 'winter' ? mixc(c, col(0xe6edf2), 0.9) : c);
const post = (b: Builder, x: number, z: number, y0: number, y1: number, r: number, c = timber) => sweep(b, [[x, y0, z], [x, y1, z]], circleSec(r, 6), (t) => mulc(c, 0.85 + 0.25 * t), { up: [1, 0, 0], round: 0.6 });
const rod = (b: Builder, a: V, c: V, r: number, c2 = timber) => sweep(b, [a, c], circleSec(r, 5), (t) => mulc(c2, 0.9 + 0.15 * t), { up: [0, 1, 0], round: 0.6 });
const patch = (b: Builder, rx: number, rz: number, c: ReturnType<typeof col>, lod: number) => blob(b, [0, 0.012, 0], [rx, 0.03, rz], (i) => mulc(c, 0.92 + 0.04 * i), { rows: 2, cols: lod ? 10 : 24 });

/** Fog nets: tall posts carrying a fine mesh of cream netting, a trough along the foot, a bucket. */
function fogNets(b: Builder, { lod, season }: SiteBuild): void {
  const L = 2.8;
  patch(b, L / 2 + 0.15, 0.6, ground(season, turfD), lod);
  if (lod === 2) { beam(b, [-L / 2, 0.45, 0], [L / 2, 0.45, 0], 0.03, 0.9, 0.01, () => net, { up: [0, 1, 0] }); return; }
  const n = 4;
  for (let i = 0; i < n; i++) post(b, -L / 2 + (i / (n - 1)) * L, 0, 0, 1.0, 0.03);
  for (const y of [0.18, 0.95]) rod(b, [-L / 2, y, 0], [L / 2, y, 0], 0.014);
  // the mesh: a sagging sheet between each pair of posts (two blobs thin as cloth) and a few ropes across it
  for (let k = 0; k < n - 1; k++) {
    const cx = -L / 2 + ((k + 0.5) / (n - 1)) * L;
    blob(b, [cx, 0.58, 0.004], [L / (n - 1) / 2 - 0.02, 0.38, 0.006], (i) => mulc(net, 0.88 + 0.06 * i), { rows: 3, cols: 8 });
    if (!lod) for (const y of [0.35, 0.58, 0.8]) beam(b, [cx - 0.4, y, 0.012], [cx + 0.4, y - 0.01, 0.012], 0.006, 0.006, 0.003, () => rope);
  }
  // the trough: a long timber channel under the nets with a drip of water, and a bucket at the low end
  beam(b, [-L / 2, 0.1, 0.08], [L / 2, 0.08, 0.08], 0.1, 0.07, 0.025, () => mulc(timber, 1.05), { up: [0, 1, 0] });
  beam(b, [-L / 2 + 0.03, 0.125, 0.08], [L / 2 - 0.03, 0.115, 0.08], 0.06, 0.012, 0.006, () => col(0x9cc0d8), { up: [0, 1, 0] });
  blob(b, [L / 2 + 0.12, 0.06, 0.14], [0.05, 0.06, 0.05], () => steel, { rows: 3, cols: 8 });
  if (!lod) for (const x of [-L / 2 + 0.2, L / 2 - 0.2]) rod(b, [x, 0.0, 0.0], [x + 0.14, 0, 0.5], 0.01, rope); // guy ropes
}
/** A terrace plot: two stepped drystone-edged beds of cabbages and beans, in rows. */
function terrace(b: Builder, { lod, season }: SiteBuild): void {
  const green = season === 'winter' ? col(0xdde5e0) : season === 'autumn' ? col(0xa8984a) : col(0x6a9a4a);
  for (const [i, y] of [0.0, 0.14].entries()) {
    const z = 0.28 - i * 0.5, w = 1.5 - i * 0.2;
    blob(b, [0, y + 0.05, z], [w / 2, 0.06, 0.34], (j) => mulc(ground(season, soil), 0.85 + 0.08 * j), { rows: 2, cols: lod ? 10 : 20 });
    blob(b, [0, y + 0.03, z + 0.36], [w / 2 + 0.03, 0.07, 0.04], (j) => mulc(stone, 0.82 + 0.1 * j), { rows: 2, cols: lod ? 10 : 20 }); // the drystone riser
    if (lod === 2) continue;
    for (let k = 0; k < (lod ? 4 : 7); k++) for (const dz of [-0.13, 0.05]) blob(b, [-w / 2 + 0.16 + k * ((w - 0.32) / (lod ? 3 : 6)), y + 0.12, z + dz], [0.07, 0.06, 0.07], (j) => mulc(green, 0.82 + 0.1 * j + 0.1 * rnd(k, i)), { rows: 2, cols: 6 });
  }
  if (lod < 2) for (let k = 0; k < 3; k++) rod(b, [-0.6 + k * 0.1, 0.14, -0.12], [-0.55 + k * 0.1, 0.5, -0.12], 0.008); // bean poles
}
/** Beehives: three wooden box hives on a stone bench with flowers, a straw skep. */
function hives(b: Builder, { lod, season }: SiteBuild): void {
  patch(b, 0.8, 0.7, ground(season, turf), lod);
  if (lod === 2) { blob(b, [0, 0.2, 0], [0.55, 0.2, 0.2], () => white, { rows: 2, cols: 8 }); return; }
  beam(b, [-0.6, 0.1, 0], [0.6, 0.1, 0], 0.3, 0.08, 0.03, () => stone, { up: [0, 1, 0] });
  for (let i = 0; i < 3; i++) {
    const x = -0.4 + i * 0.4, c = [white, col(0xdcc890), col(0xb4c8d6)][i]!;
    beam(b, [x, 0.14, 0], [x, 0.36, 0], 0.22, 0.2, 0.04, () => c, { up: [0, 1, 0] });
    beam(b, [x, 0.38, 0], [x, 0.42, 0], 0.27, 0.25, 0.05, () => mulc(c, 0.7), { up: [0, 1, 0] });
    blob(b, [x, 0.2, 0.105], [0.04, 0.012, 0.006], () => timberD, { rows: 2, cols: 6 });
  }
  if (season === 'spring' || season === 'summer') for (let k = 0; k < 8; k++) blob(b, [-0.7 + k * 0.2, 0.04, 0.4 + 0.1 * rnd(k, 2)], [0.03, 0.04, 0.03], () => [col(0xf0c040), col(0xe8e8f0), col(0xc080c8)][k % 3]!, { rows: 2, cols: 5 });
}
/** A rope-walk: a long lane of posts with rope strands strung along it, a twisting frame with a crank at the near end and a sled with a top at the far end. */
function ropewalk(b: Builder, { lod, season }: SiteBuild): void {
  const L = 3.0;
  patch(b, L / 2 + 0.2, 0.45, ground(season, mulc(soil, 1.1)), lod);
  if (lod === 2) { beam(b, [-L / 2, 0.22, 0], [L / 2, 0.22, 0], 0.03, 0.03, 0.01, () => rope, { up: [0, 1, 0] }); return; }
  for (let i = 0; i < 5; i++) { post(b, -L / 2 + 0.5 + i * ((L - 0.7) / 4), 0, 0, 0.26, 0.018); rod(b, [-L / 2 + 0.5 + i * ((L - 0.7) / 4) - 0.04, 0.26, 0], [-L / 2 + 0.5 + i * ((L - 0.7) / 4) + 0.04, 0.26, 0], 0.01); }
  for (const dz of [-0.03, 0, 0.03]) beam(b, [-L / 2 + 0.2, 0.27 + dz * 0.3, dz], [L / 2 - 0.2, 0.27 + dz * 0.3, dz], 0.012, 0.012, 0.005, (t) => mulc(rope, 0.85 + 0.2 * Math.sin(t * 90)), { up: [0, 1, 0] });
  // the twisting frame: a timber A-frame with a hooked crank wheel
  for (const dz of [-0.2, 0.2]) rod(b, [-L / 2, 0, dz], [-L / 2 + 0.1, 0.55, 0], 0.025);
  rod(b, [-L / 2 + 0.1, 0.55, -0.05], [-L / 2 + 0.1, 0.55, 0.05], 0.02);
  sweep(b, [[-L / 2 + 0.16, 0.4, -0.15], [-L / 2 + 0.16, 0.4, -0.12]], circleSec(0.09, lod ? 8 : 12), () => brass, { up: [0, 1, 0], round: 0.4, full: true });
  // the sled at the far end carrying a conical top
  beam(b, [L / 2 - 0.1, 0.05, -0.1], [L / 2 - 0.1, 0.05, 0.1], 0.18, 0.05, 0.02, () => timber, { up: [0, 1, 0] });
  blob(b, [L / 2 - 0.1, 0.14, 0], [0.04, 0.07, 0.04], () => timberD, { rows: 3, cols: 7 });
  blob(b, [L / 2 + 0.25, 0.04, 0.3], [0.1, 0.04, 0.1], () => rope, { rows: 2, cols: 8 }); // a coil on the ground
}
/** A weather post: a timber mast with a vane and cup anemometer over a white louvred Stevenson screen on legs, a rain gauge, a fenced patch of grass. */
function weather(b: Builder, { lod, season }: SiteBuild): void {
  patch(b, 0.8, 0.8, ground(season, turf), lod);
  if (lod === 2) { post(b, 0, 0, 0, 1.2, 0.03); blob(b, [0.4, 0.2, 0.2], [0.14, 0.1, 0.1], () => white, { rows: 2, cols: 6 }); return; }
  post(b, 0, 0, 0, 1.15, 0.03, timber);
  rod(b, [-0.12, 1.15, 0], [0.12, 1.15, 0], 0.01, steel); // cross arm
  for (const sx of [-0.12, 0.12]) blob(b, [sx, 1.18, 0], [0.025, 0.02, 0.025], () => brass, { rows: 2, cols: 6 }); // cup anemometer
  beam(b, [0, 1.22, 0], [0.2, 1.22, 0.02], 0.015, 0.06, 0.005, () => steel, { up: [0, 1, 0] }); // vane
  for (const [dx, dz] of [[-0.12, -0.08], [0.12, -0.08], [-0.12, 0.08], [0.12, 0.08]] as const) rod(b, [0.45 + dx, 0, 0.25 + dz], [0.45 + dx, 0.3, 0.25 + dz], 0.012, timber);
  beam(b, [0.33, 0.35, 0.25], [0.57, 0.35, 0.25], 0.17, 0.12, 0.025, () => white, { up: [0, 1, 0] });
  if (!lod) for (let k = 0; k < 4; k++) beam(b, [0.34, 0.31 + k * 0.025, 0.335], [0.56, 0.31 + k * 0.025, 0.335], 0.004, 0.012, 0.002, () => mulc(white, 0.7));
  blob(b, [-0.4, 0.06, 0.3], [0.04, 0.06, 0.04], () => steel, { rows: 3, cols: 7 }); // rain gauge
  void paper; void canvas; void honey;
}

const act = (id: string, doing: string, hours: SiteAct['hours'] | undefined, mood: SiteAct['mood'], squash: number, prop: SiteAct['prop'], extra: Partial<SiteAct> = {}): SiteAct => ({ id, doing, hours: hours ?? [[6, 17.5]], mood, squash, prop, at: undefined, ...extra });
const bucketP: SiteAct['prop'] = (b) => { blob(b, [0.078, 0.04, 0.07], [0.022, 0.026, 0.022], () => steel, { rows: 3, cols: 8 }); };
const hoe: SiteAct['prop'] = (b) => { beam(b, [0.078, 0.2, 0.05], [0.09, 0.03, 0.1], 0.006, 0.006, 0.002, () => timber, { up: [1, 0, 0] }); blob(b, [0.092, 0.025, 0.1], [0.026, 0.006, 0.014], () => steel, { rows: 2, cols: 6 }); };
const smoker: SiteAct['prop'] = (b) => { blob(b, [0.078, 0.07, 0.07], [0.016, 0.026, 0.016], () => steel, { rows: 3, cols: 7 }); blob(b, [0.078, 0.14, 0.07], [0.02, 0.016, 0.02], () => col(0xd8d8d8), { rows: 2, cols: 6 }); };
const strand: SiteAct['prop'] = (b) => { beam(b, [0.078, 0.07, 0.05], [0.1, 0.06, 0.2], 0.006, 0.006, 0.003, () => rope); };
const book: SiteAct['prop'] = (b) => { blob(b, [0.078, 0.085, 0.075], [0.022, 0.003, 0.028], () => paper, { rows: 2, cols: 6, tilt: [0.5, 0, 0] }); };
const front = (x: number, z = 0.5) => ({ x, z, fx: 0, fz: -1 });

const nets: SiteKind = {
  id: 'fog-nets', cells: 2, job: 'Tends the fog nets on the ridge', build: fogNets,
  rule: { near: 'town', ground: 'any', per: 4, max: 2, gap: 4 },
  spots: [front(-0.7, 0.45), front(0.7, 0.45)],
  acts: [act('cl-empty', 'Emptying the fog-net trough', [[5.5, 9.5]], () => 'drop', 1, bucketP), act('cl-mend', 'Mending the fog nets', undefined, () => 'note', 0.9, strand)],
};
const plots: SiteKind = {
  id: 'terrace-plot', cells: 1, job: 'Works the terrace plots', build: terrace, variants: 1,
  rule: { near: 'town', ground: 'any', per: 3, max: 3, gap: 3.4 },
  spots: [{ x: -0.3, z: 0.3, fx: 0, fz: -1 }, { x: 0.4, z: -0.2, fx: 0, fz: -1 }],
  acts: [act('cl-hoe', 'Hoeing the terrace beds', undefined, () => 'flower', 0.85, hoe, { pace: 0.4 })],
};
const hiveKind: SiteKind = {
  id: 'beehives', cells: 1, job: 'Keeps the bees', build: hives,
  rule: { near: 'town', ground: 'flat', per: 5, max: 2, gap: 3.4 },
  spots: [front(-0.2, 0.55)],
  acts: [act('cl-bees', 'Smoking the hives', [[9, 17]], () => 'flower', 0.9, smoker), act('cl-bees2', 'Watching the hives', undefined, () => 'note', 1, book)],
};
const walk: SiteKind = {
  id: 'rope-walk', cells: 2, job: 'Twists rope in the rope-walk', build: ropewalk,
  rule: { near: 'road', ground: 'flat', per: 7, max: 1, gap: 5 },
  spots: [front(-1.2, 0.4), front(0.4, 0.45)],
  acts: [act('cl-twist', 'Twisting rope strands', undefined, () => 'note', 0.95, strand, { pace: 0.7 })],
};
const tower: SiteKind = {
  id: 'weather-post', cells: 1, job: 'Reads the weather post', build: weather,
  rule: { near: 'town', ground: 'any', per: 6, max: 1, gap: 4 },
  spots: [front(0.1, 0.55)],
  acts: [act('cl-read', 'Reading the wind and the glass', undefined, () => 'note', 1, book)],
};
export const sites: WorkSiteKit = { kinds: [nets, plots, hiveKind, walk, tower], share: 0.4, minHomes: 3, path: 0x9a8c72 };
