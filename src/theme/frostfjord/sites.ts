// Frostfjord work sites (R11 #176): a Viking-age coast village's shared work. Stockfish racks (hjell) on the shore where cod is hung in the cold months, a woodpile with a chopping block, a hay meadow with hesje drying wires, and a boat slip
// with a clinker (lapstrake) hull in progress. Natural wood and turf only: no paint, no iron beyond tools, no glass. Local frame: x along the long side, z toward the front (the sidewalk), origin on the ground, y up; a person is about 0.3 tall.
import { Builder, V, col, mulc, mixc, rnd, circleSec, roundRect, sweep, blob, beam } from '../geo';
import type { SiteAct, SiteKind, SiteBuild, WorkSiteKit } from '../sites';

const linen = col(0xd8d0bc), basketC = col(0x9a7a4a), wood = col(0x8a6a48), woodD = col(0x4d3b2c), grey = col(0x8e8b81), fresh = col(0xc9a27a), cod = col(0xd8c9a8), codD = col(0x9a8a6a), rope = col(0xb8a070), hay = col(0xc9a65e), hayD = col(0xa88a48), turf = col(0x56743a), gravel = col(0x8c8678), steel = col(0xaeb8c0), logEnd = col(0xe0c08a), bark = col(0x6a4a30);
const WORK: readonly (readonly [number, number])[] = [[9, 15.5]];
const ground = (season: SiteBuild['season'], base: ReturnType<typeof col>) => (season === 'winter' ? mixc(base, col(0xdde5e0), 0.95) : base);
const post = (b: Builder, x: number, z: number, y0: number, y1: number, r: number, c = wood) => sweep(b, [[x, y0, z], [x, y1, z]], circleSec(r, 6), (t) => mulc(c, 0.85 + 0.25 * t), { up: [1, 0, 0], round: 0.6 });
const pole = (b: Builder, a: V, c: V, r: number, col2 = wood) => sweep(b, [a, c], circleSec(r, 6), (t) => mulc(col2, 0.88 + 0.2 * t), { up: [0, 1, 0], round: 0.6 });
const patch = (b: Builder, rx: number, rz: number, c: ReturnType<typeof col>, lod: number) => blob(b, [0, 0.012, 0], [rx, 0.03, rz], (i) => mulc(c, 0.92 + 0.04 * i), { rows: 2, cols: lod ? 10 : 28 });

/** A stockfish rack (hjell): A-frames of poles carrying long rails, cod hung in pairs over them by the tails in winter and spring, bare in summer and autumn. */
function rack(b: Builder, { lod, season }: SiteBuild): void {
  const L = 2.6, frames = 4, loaded = season === 'winter' || season === 'spring';
  patch(b, L / 2 + 0.2, 0.75, ground(season, gravel), lod);
  if (lod === 2) { beam(b, [-L / 2, 0.3, 0], [L / 2, 0.3, 0], 0.3, 0.5, 0.05, () => (loaded ? cod : wood), { up: [0, 1, 0] }); return; }
  for (let f = 0; f < frames; f++) {
    const x = -L / 2 + (f / (frames - 1)) * L;
    for (const sg of [-1, 1]) pole(b, [x, 0, sg * 0.3], [x, 0.78, sg * 0.03], 0.022, mulc(grey, 0.9 + 0.15 * rnd(f, sg)));
    beam(b, [x, 0.75, -0.04], [x, 0.75, 0.04], 0.04, 0.04, 0.015, () => woodD, { up: [0, 1, 0] });
  }
  for (const [y, z] of [[0.34, 0.2], [0.34, -0.2], [0.52, 0.12], [0.52, -0.12], [0.7, 0.04], [0.7, -0.04]] as const) pole(b, [-L / 2 - 0.06, y, z], [L / 2 + 0.06, y, z], 0.014, wood);
  if (!loaded) return;
  const rows = [[0.34, 0.2], [0.34, -0.2], [0.52, 0.12], [0.52, -0.12], [0.7, 0.04]] as const;
  for (const [ri, [y, z]] of rows.entries()) {
    if (lod && ri % 2) continue;
    for (let k = 0; k < (lod ? 10 : 17); k++) {
      const x = -L / 2 + 0.05 + k * (L - 0.1) / (lod ? 9 : 16), t = 0.9 + 0.15 * rnd(ri, k);
      for (const sg of [-1, 1]) blob(b, [x + sg * 0.014, y - 0.075, z], [0.012, 0.085, 0.022], (i) => mulc(i < 2 ? codD : cod, t), { rows: 3, cols: 5 });
    }
  }
}

/** A woodpile: a long stack of split logs showing their pale ends under a bark and turf lean-to, a chopping block with an axe in it, a few whole logs and chips. */
function woodpile(b: Builder, { lod, season }: SiteBuild): void {
  patch(b, 1.05, 0.85, ground(season, mulc(gravel, 0.8)), lod);
  if (lod === 2) { beam(b, [-0.9, 0.17, -0.1], [0.1, 0.17, -0.1], 0.5, 0.34, 0.1, () => bark, { up: [0, 1, 0] }); return; }
  const rows = lod ? 3 : 5, per = lod ? 6 : 10;
  for (let r = 0; r < rows; r++) for (let k = 0; k < per - (r % 2); k++) {
    const x = -0.9 + (r % 2) * 0.045 + k * 0.09, y = 0.04 + r * 0.075, t = 0.88 + 0.2 * rnd(r, k);
    beam(b, [x, y, -0.34], [x, y, 0.14], 0.08, 0.075, 0.035, (u) => mulc(u > 0.96 ? logEnd : bark, t), { up: [1, 0, 0] });
  }
  if (lod < 2) {
    for (const x of [-0.95, 0.05]) post(b, x, -0.36, 0, 0.5, 0.02, woodD);
    for (const x of [-0.95, 0.05]) post(b, x, 0.16, 0, 0.36, 0.02, woodD);
    beam(b, [-0.5, 0.52, -0.38], [-0.5, 0.38, 0.2], 1.15, 0.05, 0.02, (t) => mulc(ground(season, turf), 0.85 + 0.2 * t), { up: [0, 0, 1] });
  }
  const bx = 0.5, bz = 0.42; // the chopping block
  sweep(b, [[bx, 0, bz], [bx, 0.13, bz]], circleSec(0.075, lod ? 6 : 9), (t) => mulc(bark, 0.9 + 0.2 * t), { up: [1, 0, 0], round: 0.5, full: true });
  blob(b, [bx, 0.13, bz], [0.072, 0.01, 0.072], () => logEnd, { rows: 2, cols: lod ? 6 : 9 });
  beam(b, [bx + 0.03, 0.2, bz], [bx + 0.06, 0.1, bz], 0.012, 0.012, 0.005, () => wood); // axe stuck in the block
  blob(b, [bx + 0.03, 0.2, bz], [0.03, 0.022, 0.006], () => steel, { rows: 2, cols: 6 });
  if (!lod) for (let k = 0; k < 9; k++) blob(b, [bx + Math.cos(k * 2.3) * (0.14 + 0.05 * rnd(k, 1)), 0.015, bz + Math.sin(k * 2.3) * (0.14 + 0.05 * rnd(k, 2))], [0.03, 0.008, 0.012], () => logEnd, { rows: 2, cols: 5, rot: k });
  for (let k = 0; k < 3; k++) beam(b, [0.1 + k * 0.09, 0.04 + 0.01 * k, 0.55], [0.18 + k * 0.09, 0.04 + 0.01 * k, 0.8], 0.085, 0.085, 0.038, (u) => mulc(u > 0.96 ? logEnd : bark, 0.9), { up: [0, 1, 0] });
}

/** A hay meadow: the cut or standing grass, hesje wires strung between posts carrying hay in summer and autumn, and haycocks on poles. */
function meadow(b: Builder, { lod, season }: SiteBuild): void {
  const L = 3.1, W = 1.4, gr = season === 'summer' ? mixc(turf, col(0x7aa045), 0.5) : season === 'autumn' ? mixc(hayD, turf, 0.3) : turf;
  patch(b, L / 2 + 0.1, W / 2 + 0.1, ground(season, gr), lod);
  if (lod === 2) return;
  const loaded = season === 'summer' || season === 'autumn', mowed = season === 'autumn';
  if (season === 'summer' && !lod) for (let i = 0; i < 6; i++) beam(b, [-L / 2 + 0.1, 0.045, -0.5 + i * 0.2], [L / 2 - 0.1, 0.045, -0.5 + i * 0.2], 0.07, 0.05, 0.02, (t) => mulc(mixc(hay, turf, 0.2 + 0.3 * rnd(i, Math.round(t * 9))), 0.95), { up: [0, 1, 0] }); // swaths on the lower half
  for (let r = 0; r < 2; r++) { // two hesje rows: posts with wires, hay hung on the wires
    const zz = r ? 0.55 : -0.45;
    for (let k = 0; k < 4; k++) post(b, -1.2 + k * 0.8, zz, 0, 0.62, 0.018, grey);
    for (const y of [0.22, 0.4, 0.58]) {
      beam(b, [-1.25, y, zz], [1.25, y, zz], 0.008, 0.008, 0.003, () => rope, { up: [0, 1, 0] });
      if (loaded && !(season === 'summer' && y > 0.5)) for (let k = 0; k < (lod ? 4 : 9); k++) blob(b, [-1.1 + k * (lod ? 0.7 : 0.275), y - 0.03, zz], [0.12, 0.05, 0.045], () => mulc(hay, 0.88 + 0.2 * rnd(k, Math.round(y * 9))), { rows: 3, cols: 6 });
    }
  }
  if (!mowed && !lod) for (let k = 0; k < 2; k++) { // haycocks on a central pole
    const x = -0.5 + k * 1.1, z = 0.05;
    post(b, x, z, 0, 0.5, 0.014, woodD);
    blob(b, [x, 0.2, z], [0.2, 0.2, 0.2], (i) => mulc(hay, 0.85 + 0.06 * i), { rows: 4, cols: 8 });
  }
}

/** A boat slip: a clinker hull on stocks, the lower strakes laid on both sides and the upper ones only on the far side so the ribs show, stems curving up at the ends, planks stacked and a steaming trough beside it. */
function slip(b: Builder, { lod, season }: SiteBuild): void {
  const L = 2.5;
  patch(b, L / 2 + 0.25, 0.85, ground(season, gravel), lod);
  const half = (u: number, k: number) => (0.1 + 0.042 * k) * Math.pow(Math.max(0, 1 - u * u), 0.55);
  const rise = (u: number, k: number) => 0.2 + 0.052 * k + 0.2 * Math.pow(Math.abs(u), 4);
  if (lod === 2) { blob(b, [0, 0.22, 0], [L / 2, 0.16, 0.34], () => fresh, { rows: 3, cols: 8 }); return; }
  const strakes = lod ? 4 : 6;
  for (const sg of [-1, 1]) for (let k = 0; k < strakes; k++) {
    if (sg > 0 && k >= 3) continue; // the near side is still open above the third strake: the ribs show
    const N = lod ? 10 : 18, path: V[] = Array.from({ length: N + 1 }, (_, i) => { const u = -0.98 + 1.96 * i / N; return [u * L / 2, rise(u, k) - 0.1, sg * half(u, k)] as V; });
    sweep(b, path, roundRect(0.03, 0.062, 0.012), (t) => mulc(k % 2 ? fresh : mixc(fresh, wood, 0.5), 0.9 + 0.15 * rnd(Math.round(t * 12), k + sg)), { up: [0, 0, 1], round: 0.5 });
  }
  pole(b, [-L / 2 - 0.02, 0.24, 0], [L / 2 + 0.02, 0.24, 0], 0.03, woodD); // keel
  for (const sg of [-1, 1]) {
    const stem: V[] = [[sg * (L / 2 + 0.02), 0.24, 0], [sg * (L / 2 + 0.05), 0.4, 0], [sg * (L / 2 + 0.02), 0.58, 0], [sg * (L / 2 - 0.08), 0.72, 0]];
    sweep(b, stem, circleSec(0.025, 6), (t) => mulc(wood, 0.85 + 0.2 * t), { up: [0, 0, 1], round: 0.6 });
  }
  if (lod < 2) for (const [i, u] of [-0.55, -0.2, 0.2, 0.55].entries()) { // ribs (frames) and the skids and props
    const x = u * L / 2;
    for (const sg of [-1, 1]) pole(b, [x, 0.12, sg * half(u, 0) * 0.5], [x, rise(u, 4) - 0.08, sg * half(u, 4) * 0.92], 0.014, mulc(wood, 0.85 + 0.2 * rnd(i, sg)));
    if (!lod) beam(b, [x, 0.0, -0.4], [x, 0.0, 0.4], 0.06, 0.04, 0.015, () => woodD, { up: [0, 1, 0] });
  }
  for (const z of [-0.2, 0.2]) beam(b, [-L / 2 - 0.4, 0.015, z], [L / 2 + 0.4, 0.015, z], 0.06, 0.03, 0.012, () => woodD, { up: [0, 1, 0] }); // the skids
  if (lod) return;
  for (let k = 0; k < 5; k++) beam(b, [-1.2, 0.04 + k * 0.04, -0.68], [-0.2, 0.04 + k * 0.04, -0.68], 0.16, 0.036, 0.012, () => mulc(fresh, 0.9 + 0.1 * rnd(k, 4)), { up: [0, 1, 0] }); // planks
  for (const sg of [-1, 1]) post(b, 0.9 + sg * 0.0, sg * 0.55, 0, 0.4, 0.015, grey); // a prop pole each side
}

/** The end of a jetty: a mooring post, a spare rod leaning on it, a wicker creel with the catch and a coil of line; built on the deck (the site stands on the end vertex of a pier). */
function jettyEnd(b: Builder, { lod, season }: SiteBuild): void {
  const snow = season === 'winter';
  post(b, 0.62, -0.2, 0, 0.3, 0.045, woodD);
  blob(b, [0.62, 0.31, -0.2], [0.06, 0.03, 0.06], () => wood, { rows: 2, cols: 8 });
  if (lod === 2) return;
  pole(b, [0.55, 0.0, -0.05], [0.4, 0.55, -0.2], 0.01, woodD); // the spare rod leans on the post
  blob(b, [-0.62, 0.07, 0.12], [0.1, 0.075, 0.1], () => basketC, { rows: 3, cols: lod ? 7 : 10 }); // creel
  if (lod === 0) for (let k = 0; k < 3; k++) blob(b, [-0.62 + (k - 1) * 0.04, 0.15, 0.12], [0.05, 0.022, 0.016], (i) => (i < 2 ? codD : cod), { rows: 2, cols: 6, rot: 0.5 * k });
  blob(b, [-0.2, 0.025, 0.3], [0.1, 0.02, 0.1], () => rope, { rows: 2, cols: lod ? 8 : 12 }); // coiled line
  if (snow) blob(b, [0.62, 0.34, -0.2], [0.06, 0.02, 0.06], () => col(0xeef3f6), { rows: 2, cols: 6 });
}

/** A fishing place on the bank of a stream or the shore: a flat stone to sit on, a forked stick for the rod and a creel; the grass trodden bare. */
function bankSpot(b: Builder, { lod, season }: SiteBuild): void {
  patch(b, 0.42, 0.34, ground(season, mixc(turf, gravel, 0.8)), lod);
  blob(b, [0.2, 0.06, 0.28], [0.15, 0.07, 0.12], (i) => mulc(grey, 0.9 + 0.05 * i), { rows: 3, cols: lod ? 6 : 9, rot: 0.4 });
  if (lod === 2) return;
  for (const sg of [-1, 1]) pole(b, [-0.35 + sg * 0.02, 0.0, -0.1], [-0.35 + sg * 0.07, 0.3, -0.16], 0.012, woodD); // the forked rest
  pole(b, [-0.5, 0.2, 0.3], [-0.3, 0.27, -0.55], 0.008, wood); // a rod laid in the fork
  blob(b, [-0.5, 0.07, 0.25], [0.09, 0.07, 0.09], () => basketC, { rows: 3, cols: lod ? 7 : 10 });
  if (lod === 0) for (let k = 0; k < 2; k++) blob(b, [-0.52 + k * 0.05, 0.15, 0.25], [0.045, 0.02, 0.015], () => cod, { rows: 2, cols: 6, rot: k });
}

/** A rowing boat drawn up on the shore (a small clinker faering): both sides planked, a thwart, two oars shipped, with a hand net spread to dry on stakes beside it. */
function faering(b: Builder, { lod, season }: SiteBuild): void {
  const L = 1.05;
  patch(b, L / 2 + 0.4, 0.5, ground(season, mixc(gravel, turf, 0.35)), lod);
  const half = (u: number, k: number) => (0.075 + 0.03 * k) * Math.pow(Math.max(0, 1 - u * u), 0.55);
  const rise = (u: number, k: number) => 0.06 + 0.03 * k + 0.1 * Math.pow(Math.abs(u), 3);
  if (lod === 2) { blob(b, [0, 0.16, -0.1], [L / 2, 0.12, 0.26], () => fresh, { rows: 3, cols: 8 }); return; }
  const strakes = lod ? 3 : 4;
  for (const sg of [-1, 1]) for (let k = 0; k < strakes; k++) {
    const N = lod ? 10 : 16, path: V[] = Array.from({ length: N + 1 }, (_, i) => { const u = -0.98 + 1.96 * i / N; return [u * L / 2, rise(u, k), -0.1 + sg * half(u, k)] as V; });
    sweep(b, path, roundRect(0.022, 0.036, 0.008), (t) => mulc(k % 2 ? fresh : mixc(fresh, wood, 0.5), 0.9 + 0.15 * rnd(Math.round(t * 12), k + sg)), { up: [0, 0, 1], round: 0.5 });
  }
  pole(b, [-L / 2, 0.06, -0.1], [L / 2, 0.06, -0.1], 0.02, woodD);
  for (const sg of [-1, 1]) sweep(b, [[sg * (L / 2), 0.06, -0.1], [sg * (L / 2 + 0.04), 0.15, -0.1], [sg * (L / 2 - 0.01), 0.25, -0.1]], circleSec(0.015, 6), (t) => mulc(wood, 0.85 + 0.2 * t), { up: [0, 0, 1], round: 0.6 });
  if (lod) return;
  beam(b, [0.05, 0.13, -0.1 - 0.11], [0.05, 0.13, -0.1 + 0.11], 0.06, 0.018, 0.008, () => fresh, { up: [0, 1, 0] }); // thwart
  for (const sg of [-1, 1]) pole(b, [-0.3, 0.15, -0.1 + sg * 0.06], [0.3, 0.17, -0.1 + sg * 0.16], 0.008, wood); // oars shipped
  for (const x of [0.6, 0.95]) for (const z of [0.3, 0.6]) post(b, x, z, 0, 0.1, 0.01, woodD); // the net stakes
  blob(b, [0.78, 0.1, 0.45], [0.2, 0.01, 0.17], () => mulc(rope, 0.85), { rows: 2, cols: 12 });
}

/** The fisher's rowing boat afloat: a clinker faering (bow toward +x, origin on the waterline) with a person on the thwart in a wool cap, a rod over the side with its line, a creel and a pair of oars shipped. */
function rowBoat(b: Builder, { lod }: { lod: 0 | 1 | 2 }): void {
  const L = 0.8, half = (u: number, k: number) => (0.07 + 0.03 * k) * Math.pow(Math.max(0, 1 - u * u), 0.55), rise = (u: number, k: number) => 0.02 + 0.03 * k + 0.1 * Math.pow(Math.abs(u), 3);
  if (lod === 2) { blob(b, [0, 0.05, 0], [L / 2, 0.06, 0.12], () => fresh, { rows: 2, cols: 6 }); blob(b, [0, 0.2, 0], [0.05, 0.1, 0.05], () => linen, { rows: 2, cols: 5 }); return; }
  for (const sg of [-1, 1]) for (let k = 0; k < (lod ? 2 : 3); k++) {
    const N = lod ? 8 : 14, path: V[] = Array.from({ length: N + 1 }, (_, i) => { const u = -0.98 + 1.96 * i / N; return [u * L / 2, rise(u, k), sg * half(u, k)] as V; });
    sweep(b, path, roundRect(0.02, 0.034, 0.008), (t) => mulc(k % 2 ? fresh : mixc(fresh, wood, 0.5), 0.9 + 0.15 * rnd(Math.round(t * 12), k + sg)), { up: [0, 0, 1], round: 0.5 });
  }
  blob(b, [0, 0.07, 0], [L / 2 - 0.05, 0.03, 0.09], () => woodD, { rows: 2, cols: lod ? 6 : 10 }); // floorboards
  blob(b, [-0.02, 0.17, 0], [0.055, 0.075, 0.045], () => col(0x6b7f8e), { rows: 3, cols: lod ? 6 : 9 }); // the fisher: a blue wool tunic
  blob(b, [-0.02, 0.27, 0], [0.036, 0.04, 0.036], () => col(0xe0b896), { rows: 3, cols: lod ? 6 : 9 });
  if (lod) return;
  blob(b, [-0.02, 0.31, 0], [0.04, 0.025, 0.04], () => col(0x9a4a3a), { rows: 2, cols: 8 });
  pole(b, [0.02, 0.2, 0.0], [0.34, 0.5, 0.2], 0.01, wood); // the rod over the side
  pole(b, [0.34, 0.5, 0.2], [0.35, 0.02, 0.21], 0.0035, linen);
  for (const sg of [-1, 1]) pole(b, [-0.1, 0.13, sg * 0.07], [0.12, 0.1, sg * 0.2], 0.008, wood);
  blob(b, [-0.28, 0.1, 0.03], [0.06, 0.05, 0.06], () => basketC, { rows: 3, cols: 8 });
}

const act = (id: string, doing: string, mood: SiteAct['mood'], squash: number, prop: SiteAct['prop'], extra: Partial<SiteAct> = {}): SiteAct => ({ id, hours: WORK, mood, doing, squash, prop, ...extra });
const haft = (b: Builder, to: V, w = 0.01) => beam(b, [0.078, 0.07, 0.06], to, w, w, 0.004, (t) => mulc(wood, 0.85 + 0.2 * t));

const hangCod: SiteAct['prop'] = (b) => { for (const sg of [-1, 1]) { blob(b, [0.078 + sg * 0.012, 0.045, 0.07], [0.012, 0.07, 0.022], (i) => (i < 2 ? codD : cod), { rows: 3, cols: 5 }); } beam(b, [0.078, 0.11, 0.07], [0.078, 0.1, 0.07], 0.03, 0.006, 0.002, () => rope); };
const tie: SiteAct['prop'] = (b) => { beam(b, [0.078, 0.07, 0.06], [0.078, 0.12, 0.09], 0.006, 0.006, 0.002, () => rope); blob(b, [-0.07, 0.07, 0.04], [0.025, 0.03, 0.025], () => rope, { rows: 3, cols: 7 }); };
const axe: SiteAct['prop'] = (b) => { haft(b, [0.1, 0.2, 0.1], 0.012); blob(b, [0.1, 0.205, 0.105], [0.03, 0.02, 0.008], () => steel, { rows: 2, cols: 7, rot: 0.3 }); };
const carry: SiteAct['prop'] = (b) => { for (let k = 0; k < 2; k++) beam(b, [-0.04 + k * 0.1, 0.09 + k * 0.03, 0.06], [0.1 + k * 0.0, 0.1 + k * 0.03, 0.12], 0.04, 0.04, 0.018, (t) => (t > 0.95 ? logEnd : bark), { up: [0, 1, 0] }); };
const scythe: SiteAct['prop'] = (b) => {
  beam(b, [0.06, 0.27, -0.04], [0.09, 0.03, 0.17], 0.012, 0.012, 0.005, () => wood);
  beam(b, [0.09, 0.03, 0.17], [0.01, 0.012, 0.36], 0.036, 0.006, 0.002, () => steel, { up: [0, 1, 0] });
};
const rake: SiteAct['prop'] = (b) => {
  haft(b, [0.1, 0.0, 0.3]);
  beam(b, [0.04, 0.012, 0.3], [0.16, 0.012, 0.3], 0.02, 0.012, 0.005, () => woodD, { up: [0, 1, 0] });
  for (let k = 0; k < 5; k++) beam(b, [0.05 + k * 0.026, 0.012, 0.3], [0.05 + k * 0.026, 0.0, 0.34], 0.006, 0.006, 0.002, () => wood);
};
const fork: SiteAct['prop'] = (b) => {
  haft(b, [0.1, 0.12, 0.3]);
  for (let k = -1; k <= 1; k++) beam(b, [0.1 + k * 0.014, 0.12, 0.3], [0.1 + k * 0.014, 0.1, 0.37], 0.006, 0.006, 0.002, () => wood);
  blob(b, [0.1, 0.13, 0.33], [0.05, 0.03, 0.05], () => hay, { rows: 3, cols: 7 });
};
const adze: SiteAct['prop'] = (b) => { haft(b, [0.1, 0.05, 0.16], 0.012); blob(b, [0.1, 0.05, 0.17], [0.02, 0.012, 0.03], () => steel, { rows: 2, cols: 6 }); };
const mallet: SiteAct['prop'] = (b) => { haft(b, [0.1, 0.16, 0.1], 0.012); blob(b, [0.1, 0.17, 0.105], [0.026, 0.02, 0.02], () => woodD, { rows: 3, cols: 7 }); };

const rod: SiteAct['prop'] = (b) => { // a long rod held out over the water with its line
  beam(b, [0.078, 0.07, 0.04], [0.09, 0.2, 0.42], 0.012, 0.012, 0.004, (t) => mulc(wood, 0.85 + 0.2 * t));
  beam(b, [0.09, 0.2, 0.42], [0.09, 0.02, 0.46], 0.0035, 0.0035, 0.0015, () => linen);
};
const net: SiteAct['prop'] = (b) => { beam(b, [-0.05, 0.07, 0.05], [0.1, 0.07, 0.09], 0.09, 0.012, 0.005, () => mulc(rope, 0.9), { up: [0, 1, 0] }); blob(b, [0.12, 0.08, 0.1], [0.03, 0.02, 0.03], () => woodD, { rows: 2, cols: 6 }); };

const front = (x: number, z = 0.6) => ({ x, z, fx: 0, fz: -1 });
const rackKind: SiteKind = {
  id: 'fish-rack', cells: 2, job: 'Hangs stockfish on the shore racks', build: rack,
  rule: { near: 'water', ground: 'flat', per: 5, max: 2, gap: 4 },
  spots: [front(-0.6), front(0.5)],
  acts: [
    act('ff-hang', 'Hanging cod to dry on the racks', () => 'bread', 1, hangCod, { seasons: ['winter', 'spring'] }),
    act('ff-tie', 'Mending the rack lashings', () => null, 1, tie, { seasons: ['summer', 'autumn'] }),
  ],
};
const woodKind: SiteKind = {
  id: 'woodpile', cells: 1, job: 'Chops and stacks firewood', build: woodpile,
  rule: { near: 'road', ground: 'flat', per: 4, max: 2, gap: 4 },
  spots: [{ x: 0.5, z: 0.66, fx: 0, fz: -1 }, { x: -0.4, z: 0.55, fx: 0, fz: -1 }],
  acts: [
    act('ff-chop', 'Chopping firewood', () => null, 1, axe, { spots: [0] }),
    act('ff-stack', 'Stacking firewood', () => 'heart', 0.9, carry, { spots: [1] }),
  ],
};
const meadowKind: SiteKind = {
  id: 'hay-meadow', cells: 2, job: 'Makes hay in the meadow', build: meadow,
  rule: { near: 'town', ground: 'flat', per: 6, max: 2, gap: 4 },
  spots: [{ x: -0.5, z: 0.35, fx: 1, fz: 0 }, { x: 0.3, z: -0.1, fx: -1, fz: 0 }, { x: 0.9, z: 0.15, fx: 1, fz: 0 }],
  acts: [
    act('ff-scythe', 'Mowing the hay', () => null, 1, scythe, { seasons: ['summer'], spots: [0], pace: 0.8 }),
    act('ff-rake', 'Turning the hay to dry', () => 'cup', 1, rake, { seasons: ['summer'], pace: 0.5 }),
    act('ff-fork', 'Forking hay onto the drying wires', () => 'bread', 1, fork, { seasons: ['autumn'], pace: 0.4 }),
    act('ff-feed', 'Forking hay out for the sheep', () => 'heart', 1, fork, { seasons: ['winter', 'spring'], pace: 0.4 }),
  ],
};
const slipKind: SiteKind = {
  id: 'boat-slip', cells: 2, job: 'Builds a boat on the slip', build: slip,
  rule: { near: 'water', ground: 'flat', per: 7, max: 1, gap: 5 },
  spots: [front(-0.55, 0.62), front(0.55, 0.62)],
  acts: [
    act('ff-adze', 'Shaping a plank with an adze', () => null, 1, adze, { spots: [0] }),
    act('ff-mallet', 'Fitting a plank on the clinker hull', () => 'note', 1, mallet, { spots: [1] }),
  ],
};

const jettyKind: SiteKind = {
  id: 'jetty-line', cells: 1, job: 'Fishes with a hand line from the jetty', build: jettyEnd,
  rule: { near: 'pier', ground: 'any', per: 5, max: 2, gap: 3.4, reach: 2.4 },
  spots: [{ x: -0.3, z: 0.05, fx: 0, fz: -1 }, { x: 0.25, z: 0.05, fx: 0, fz: -1 }],
  acts: [act('ff-jetty-line', 'Fishing from the end of the jetty', () => 'cup', 0.95, rod, { hours: [[8, 16.5]] })],
};
const bankKind: SiteKind = {
  id: 'bank-line', cells: 1, job: 'Fishes the stream bank with a rod', build: bankSpot,
  rule: { near: 'water', ground: 'flat', seaward: true, per: 6, max: 2, gap: 4 },
  spots: [{ x: 0, z: 0.1, fx: 0, fz: -1 }],
  acts: [act('ff-bank-line', 'Fishing from the bank', () => 'cup', 0.9, rod, { hours: [[8, 17]] })],
};
const faeringKind: SiteKind = {
  id: 'faering', cells: 2, job: 'Mends nets by the rowing boat', build: faering,
  rule: { near: 'water', ground: 'flat', seaward: true, per: 8, max: 1, gap: 5 },
  spots: [{ x: 0.78, z: 0.8, fx: 0, fz: -1 }, { x: -0.15, z: 0.55, fx: 0, fz: -1 }],
  row: { hours: [8.5, 15.5], build: rowBoat },
  acts: [act('ff-mend-net', 'Mending the net beside the boat', () => 'note', 0.85, net, { hours: [[8, 16]] })],
};

export const sites: WorkSiteKit = { kinds: [rackKind, woodKind, meadowKind, slipKind, jettyKind, bankKind, faeringKind], share: 0.4, minHomes: 3, path: 0x7a6a56 };
