// Default theme props: three tree types (round, conifer, blossom) at three sizes, three people, two cars, lamps, fences, garden bits.
// Every builder takes a level of detail (0 detail, 1 mid, 2 far) so the instancing plan in docs/visual-guide.md has per-type counts.
import { Builder, V, RGB, col, mulc, mixc, rnd, roundRect, circleSec, sweep, blob, dome } from '../geo';
import { broadleaf, conifer, tones } from '../foliage';
import type { YardStyle } from '../yard';
import type { PersonKind, TreeKind } from '../types';
import { buildPerson, type Outfit, type Seat } from '../people';

type CarKind = 'hatch' | 'van';

const BARK = col(0x86603e);
/** Three tones per species, one with each shape. */
const LEAVES = [tones(0x27563f, 0x55933c, 0xa9cf52), tones(0x2b5a37, 0x6a9a3a, 0xc2cf58), tones(0x1f4f45, 0x41834a, 0x86bd5a)];
const PINK = [tones(0xa8577c, 0xe58fb0, 0xffd3df), tones(0x9c6a8e, 0xd9a6c4, 0xfae6ee), tones(0xa84e68, 0xe47a92, 0xfdc0c8)];
const FIRS = [tones(0x173b33, 0x2f6b45, 0x74a854), tones(0x16383a, 0x2a6450, 0x5f9a68), tones(0x233f2c, 0x44703c, 0x93aa4e)];

export const TREE_SIZES = [0.8, 1.0, 1.3];
//                                  bush flowers tuft hedge fence store bed stones rock
export const YARDS: YardStyle = { greens: LEAVES, blooms: [0xf4739c, 0xffd23f, 0xfff4e4, 0xe8503c, 0xa98be0], rock: 0xb4b0a6, home: [22, 20, 16, 12, 9, 7, 8, 5, 1], open: [34, 30, 28, 0, 0, 0, 0, 0, 8], groves: 0.18, composed: true };

/** A tree at (x, z) with scale s, level of detail lod. The seed picks one of three shapes. Local units: about 1.5 tall at s = 1. */
export function tree(b: Builder, kind: TreeKind, x: number, z: number, s: number, lod: number, seed = 1): void {
  const xf = b.xf, v = Math.max(0, seed - 1) % 3;
  b.xf = (p) => xf([p[0] * s + x, p[1] * s, p[2] * s + z]);
  try {
    if (kind === 'conifer') conifer(b, { seed: 3 + v, lod, tones: FIRS[v]!, bark: BARK, h: [1.62, 1.8, 1.42][v]!, r: [0.48, 0.42, 0.56][v]!, tiers: [5, 6, 4][v]! });
    else if (kind === 'round') broadleaf(b, { variant: v, lod, tones: LEAVES[v]!, bark: BARK });
    else broadleaf(b, { variant: v, lod, tones: PINK[v]!, bark: col(0x6e4a3c), fleck: col(0xfff0f4) });
  } finally { b.xf = xf; }
}

// ---------------------------------------------------------------------------------------------- people (about 0.26 tall, 1 P)

export const COATS = [col(0xd9694f), col(0x5b83c7), col(0xf0c24a), col(0x7fb86a), col(0x9a6bc0), col(0xf08aa8)];

/**
 * The Bay's outfit: modern casual clothes and trades. A jacket, jumper or skirt and blouse with a collar and belt, dark or pale trousers; some wear a peaked cap, a sun hat, a rucksack, a striped jumper,
 * a baker's apron or a fisher's overalls.
 */
const CREAM = col(0xfdf3dc), BELT = col(0x4a3222), DENIM = col(0x2f4a72), KHAKI = col(0xd9c49a), APRON = col(0xf6f0e2);
export const bayOutfit: Outfit = {
  pants: (c) => [DENIM, KHAKI, col(0x3d3a48), col(0x6e4a38)][c.seed % 4]!,
  flare: 1.12,
  hem: (c) => (c.woman ? 0.048 : 0.078),
  short: (c) => c.kind === 'kid' || c.seed % 8 === 3,
  hair: (c) => (c.seed % 8 === 1 || c.seed % 8 === 2 || c.seed % 8 === 7 ? 'under' : 'show'),
  trims: (c) => {
    const out: [number, number, RGB, number?][] = [];
    if (c.seed % 8 === 3) out.push([0.108, 0.118, CREAM], [0.129, 0.139, CREAM]); // stripes
    if (c.woman) out.push([0.048, 0.056, CREAM, 0.0014], [0.103, 0.111, BELT, 0.0024]);
    else out.push([0.078, 0.086, c.coat(0.7), 0.0022], [0.092, 0.1, BELT, 0.002]);
    out.push([0.16, 0.169, CREAM, 0.003]);
    return out;
  },
  armBands: (c) => (c.seed % 8 === 3 ? [] : [[1.72, 2, CREAM]]),
  dress: (c) => {
    const n = c.seed % 8;
    if (n === 1 || n === 2) { // a peaked cap
      const cap = n === 1 ? col(0xd9573f) : col(0x2f4a72);
      c.shell(1.16, { front: 0.55, side: 0.2, back: -0.1, lift: 0.04 }, cap);
      c.ell([0, c.headY + c.hr * 0.62, c.hr * 1.1], [c.hr * 0.66, c.hr * 0.09, c.hr * 0.52], mulc(cap, 0.85));
    }
    if (n === 7) c.hat(1.14, 0.72, 1.7, 0.55, col(0xf0d488), col(0xd9694f)); // a sun hat
    if (n === 5) c.apron(0.056, 0.128, APRON);
    if (n === 4 && !c.woman) c.apron(0.084, 0.135, DENIM); // a fisher's bib
    if (n === 0 && c.lod < 2) c.ell([0, 0.128, -0.045], [0.03, 0.036, 0.02], col(0xc9843c), 0.9, 0.6); // a rucksack
  },
};
export function person(b: Builder, kind: PersonKind, x: number, z: number, yaw: number, lod: number, seed = 1, coatCol?: RGB, sit?: Seat): void {
  buildPerson(b, kind, x, z, yaw, lod, seed, coatCol ?? COATS[seed % COATS.length]!, { ...bayOutfit, lower: kind === 'dress' ? 'skirt' : 'trousers' }, sit);
}

// ---------------------------------------------------------------------------------------------- cars (hatchback 2 P long, van 2.3 P)

export const CARS = [col(0xdc5a45), col(0x5b83c7), col(0xf2c24a), col(0x6fae92), col(0xf2eadc)];

/** A car at (x, z) heading along +x rotated by yaw. `glow` receives lights (emissive at night). Lengths follow the scale bible. */
export function car(b: Builder, glow: Builder, kind: CarKind, x: number, z: number, yaw: number, lod: number, seed = 0, bodyCol?: RGB): void {
  const xf = b.xf, gxf = glow.xf, cs = Math.cos(yaw), sn = Math.sin(yaw);
  const SC = 1.15, m = (p: V): V => [(p[0] * cs + p[2] * sn) * SC + x, p[1] * SC, (-p[0] * sn + p[2] * cs) * SC + z];
  b.xf = (p) => xf(m(p)); glow.xf = (p) => gxf(m(p));
  const body = bodyCol ?? CARS[seed % CARS.length]!, glass = col(0x35455f), tyre = col(0x2b2a33), hub = col(0xcfd3da);
  const L = kind === 'van' ? 0.575 : 0.5, Wd = 0.2125;
  try {
    const sec = (w: number, h: number, r: number) => roundRect(w, h, r, lod === 0 ? 2 : lod === 1 ? 1 : 0);
    if (lod === 2) {
      sweep(b, [[-L / 2 + 0.03, 0.075, 0], [L / 2 - 0.03, 0.075, 0]], sec(Wd, 0.1, 0.03), () => body, { up: [0, 1, 0], round: 0.3 });
      sweep(b, [[-L * 0.22, 0.14, 0], [L * 0.12, 0.14, 0]], sec(Wd * 0.8, 0.07, 0.025), () => glass, { up: [0, 1, 0], round: 0.3 });
      blob(glow, [L / 2 - 0.004, 0.082, 0], [0.026, 0.026, 0.08], () => col(0xfff2c4), { rows: 2, cols: 4 });
      blob(glow, [-L / 2 + 0.004, 0.082, 0], [0.022, 0.024, 0.07], () => col(0xe0443c), { rows: 2, cols: 4 });
      return;
    }
    sweep(b, [[-L / 2 + 0.02, 0.07, 0], [0, 0.075, 0], [L / 2 - 0.015, 0.068, 0]], sec(Wd, 0.092, 0.036), (t, mm) => mulc(body, mm % 4 === 3 ? 0.82 : 0.95 + 0.1 * Math.sin(t * 3)), { up: [0, 1, 0], round: 0.45, full: lod === 0 });
    const cx0 = kind === 'van' ? -L / 2 + 0.025 : -L * 0.26, cx1 = L * 0.1, ch = kind === 'van' ? 0.12 : 0.072, cy = kind === 'van' ? 0.155 : 0.138;
    const cw = Wd * (kind === 'van' ? 0.96 : 0.82);
    sweep(b, [[cx0, cy, 0], [cx1, cy, 0]], sec(cw, ch, 0.034), (_t, mm) => mulc(body, mm % 4 === 3 ? 0.78 : 1.02), { up: [0, 1, 0], round: 0.4, full: lod === 0 });
    const gy0 = cy - ch * 0.12, gy1 = cy + ch * 0.32;
    for (const sg of [-1, 1]) {
      const zz = sg * (cw / 2 + 0.002);
      b.add([[[cx0 + 0.03, gy0, zz], [cx1 - 0.02, gy0, zz]], [[cx0 + 0.04, gy1, zz], [cx1 - 0.04, gy1, zz]]], (i) => mulc(glass, i ? 1.3 : 1), { out: [0, 0, sg] });
    }
    b.add([[[cx1 + 0.002, gy0, -Wd * 0.35], [cx1 + 0.002, gy0, Wd * 0.35]], [[cx1 - 0.02, gy1, -Wd * 0.3], [cx1 - 0.02, gy1, Wd * 0.3]]], (i) => mulc(glass, i ? 1.4 : 1), { out: [1, 0.3, 0] });
    for (const wx of [-L * 0.3, L * 0.3]) for (const sg of [-1, 1]) {
      sweep(b, [[wx, 0.04, sg * (Wd / 2 - 0.01)], [wx, 0.04, sg * (Wd / 2 + 0.03)]], circleSec(0.042, lod === 0 ? 10 : 6), () => tyre, { up: [1, 0, 0], round: 0.3 });
      if (lod === 0) dome(b, [wx, 0.04, sg * (Wd / 2 + 0.03)], [0, 0, sg], [1, 0, 0], 0.024, 0.024, 0.008, () => hub, 2, 8);
    }
    for (const sg of [-1, 1]) {
      blob(glow, [L / 2 - 0.006, 0.082, sg * 0.068], [0.022, 0.026, 0.034], () => col(0xfff2c4), { rows: lod ? 2 : 3, cols: 6 });
      blob(glow, [-L / 2 + 0.006, 0.082, sg * 0.07], [0.02, 0.022, 0.03], () => col(0xe0443c), { rows: lod ? 2 : 3, cols: 6 });
    }
    if (lod === 0) for (const e of [L / 2 - 0.012, -L / 2 + 0.012]) sweep(b, [[e, 0.045, -Wd * 0.45], [e, 0.045, Wd * 0.45]], roundRect(0.03, 0.03, 0.012, 1), () => mulc(body, 0.7), { up: [0, 1, 0], round: 0.5 });
  } finally { b.xf = xf; glow.xf = gxf; }
}

// ---------------------------------------------------------------------------------------------- street furniture and garden bits

/** Street lamp like the icon's: iron post, lantern with glass in the glow builder. Returns the halo position. */
export function lamp(b: Builder, g: Builder, x: number, z: number): V {
  const iron = col(0x3c3a48);
  sweep(b, [[x, 0.0, z], [x, 0.3, z], [x, 0.6, z]], circleSec(0.018, 7), () => iron, { up: [1, 0, 0], round: 0.3, scale: (t) => 1 - 0.3 * t });
  blob(b, [x, 0.01, z], [0.045, 0.03, 0.045], () => iron, { rows: 2, cols: 8 });
  sweep(g, [[x, 0.6, z], [x, 0.7, z]], roundRect(0.06, 0.06, 0.02, 1), () => col(0xffe0a0), { up: [0, 0, 1], round: 0.35 });
  blob(b, [x, 0.715, z], [0.048, 0.03, 0.048], () => iron, { rows: 2, cols: 8 });
  blob(b, [x, 0.585, z], [0.036, 0.016, 0.036], () => iron, { rows: 2, cols: 8 });
  return [x, 0.65, z];
}

/** Low wooden fence along x from x0 to x1 at depth z, with a gap [g0, g1]. */
export function fence(b: Builder, x0: number, x1: number, z: number, g0: number, g1: number, lod = 0): void {
  const wood = col(0xc58a4c), wood2 = col(0xa86a36);
  const segs: [number, number][] = [[x0, g0], [g1, x1]];
  for (const [a, c] of segs) {
    if (c - a < 0.2) continue;
    const n = Math.max(2, Math.round((c - a) / 0.3));
    if (lod < 2) for (let k = 0; k <= n; k++) { // (the far copy is one rail)
      const px = a + ((c - a) * k) / n;
      sweep(b, [[px, 0, z], [px, 0.16, z]], roundRect(0.035, 0.035, 0.012, 0), () => mixc(wood, wood2, rnd(k, Math.round(a * 10))), { up: [1, 0, 0], round: 0.3 });
    }
    for (const y of lod >= 2 ? [0.1] : [0.06, 0.12]) sweep(b, [[a, y, z], [c, y, z]], roundRect(0.02, 0.03, 0.01, 0), () => wood, { up: [0, 1, 0], round: 0.3 });
  }
}

export function barrel(b: Builder, x: number, z: number, lod = 0): void {
  const w = col(0xb07a45);
  if (lod >= 2) { sweep(b, [[x, 0.0, z], [x, 0.15, z]], circleSec(0.07, 5), () => w, { up: [1, 0, 0], round: 0.25 }); return; }
  sweep(b, [[x, 0.0, z], [x, 0.075, z], [x, 0.15, z]], circleSec(0.065, lod ? 6 : 9), (t) => mulc(w, 0.9 + 0.15 * Math.sin(t * 20)), { up: [1, 0, 0], round: 0.25, full: true, scale: (t) => 0.82 + 0.28 * Math.sin(Math.PI * t) });
}
export function crate(b: Builder, x: number, y: number, z: number, s: number): void {
  sweep(b, [[x, y, z], [x, y + s, z]], roundRect(s, s, s * 0.18, 1), (_t, m) => mulc(col(0xd2a05c), m % 4 === 3 ? 0.85 : 1), { up: [1, 0, 0], round: 0.2 });
}

/** Vegetable bed: soil with rows of leafy blobs. */
export function vegBed(b: Builder, x: number, z: number, w: number, d: number, lod = 0): void {
  sweep(b, [[x - w / 2, 0.015, z], [x + w / 2, 0.015, z]], roundRect(d, 0.04, 0.015, 1), (_t, m) => mulc(col(0x8a6444), m % 4 ? 1 : 0.82), { up: [0, 1, 0], round: 0.2 });
  const rows = Math.max(2, Math.round(d / (lod >= 2 ? 0.3 : lod ? 0.2 : 0.12))), cols = Math.round(w / (lod >= 2 ? 0.3 : lod ? 0.2 : 0.13));
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const px = x - w / 2 + 0.07 + c * ((w - 0.14) / Math.max(1, cols - 1)), pz = z - d / 2 + 0.07 + r * ((d - 0.14) / Math.max(1, rows - 1));
    const lc = [col(0x4f9a3f), col(0x7cc45a), col(0xd24b3c), col(0xe8b43a)][(r + c) % 4]!;
    blob(b, [px, 0.065, pz], [0.07, 0.058, 0.07], (i) => mulc(lc, 0.75 + 0.3 * (1 - i / 3)), lod >= 2 ? { rows: 2, cols: 4 } : lod ? { rows: 2, cols: 5 } : { rows: 3, cols: 7 });
  }
}

/** A patch of wild flowers: small domes in a few colours. */
export function flowers(b: Builder, x: number, z: number, n: number, seed: number, spread = 0.35, far = false): void {
  const cols = [col(0xf48fb1), col(0xffd54f), col(0xfff3e0), col(0xff8a65), col(0xb39ddb)];
  for (let k = 0; k < n; k++) {
    const a = rnd(seed, k) * Math.PI * 2, r = Math.sqrt(rnd(seed, k, 1)) * spread;
    dome(b, [x + Math.cos(a) * r, 0, z + Math.sin(a) * r], [0, 1, 0], [1, 0, 0], 0.04, 0.04, 0.025 + 0.02 * rnd(seed, k, 2), (i) => mulc(cols[k % cols.length]!, i === 0 ? 1.1 : 0.9), far ? 1 : 2, far ? 4 : 6);
  }
}

/** Garden bench along x: seat, back rest and four legs (about 0.38 long). */
export function bench(b: Builder, x: number, z: number, lod = 0): void {
  const wood = col(0xc58a4c), dark = col(0x8a5a30);
  sweep(b, [[x - 0.19, 0.09, z], [x + 0.19, 0.09, z]], roundRect(0.1, 0.025, 0.01, 1), (_t, m) => mulc(wood, m % 4 === 3 ? 0.85 : 1), { up: [0, 1, 0], round: 0.3 });
  if (lod >= 2) return; // (the far copy: the seat only)
  sweep(b, [[x - 0.19, 0.15, z - 0.05], [x + 0.19, 0.15, z - 0.05]], roundRect(0.02, 0.07, 0.008, 1), () => wood, { up: [0, 1, 0], round: 0.3 });
  for (const sx of [-0.16, 0.16]) for (const sz of [-0.03, 0.03]) sweep(b, [[x + sx, 0, z + sz], [x + sx, 0.085, z + sz]], roundRect(0.022, 0.022, 0.006, 0), () => dark, { up: [1, 0, 0], round: 0.3 });
}

// ---------------------------------------------------------------------------------------------- courtyard bits (issue #23)

/** Flat stone strip along x (length 1, scaled by the renderer) and a round of flagstones, in the sidewalk cream with a little variation. */
export function pathStrip(b: Builder): void {
  const stone = col(0xe6dac6);
  sweep(b, [[-0.5, 0.008, 0], [0.5, 0.008, 0]], roundRect(0.2, 0.016, 0.006, 1), (t, m) => mulc(stone, (m % 4 === 3 ? 0.9 : 1) * (0.94 + 0.08 * Math.sin(t * 40))), { up: [0, 1, 0], round: 0.2 });
}
export function pathRound(b: Builder): void {
  blob(b, [0, 0.004, 0], [0.26, 0.014, 0.26], (i) => mulc(col(0xe6dac6), 0.9 + 0.1 * (i % 2)), { rows: 2, cols: 10 });
}

/** A ring of stones round a basin (kerb) and the water inside it: the water builder carries vertex colour r = depth (0.55) for the river shader. */
function basin(b: Builder, w: Builder, r: number, h: number): void {
  const stone = col(0xb9b5c4), n = 14, ring: V[] = [];
  for (let i = 0; i <= n + 1; i++) { const a = (i / n) * Math.PI * 2; ring.push([Math.cos(a) * r, h * 0.5, Math.sin(a) * r]); }
  sweep(b, ring, roundRect(0.075, h, 0.025, 1), (t, m) => mulc(stone, (m % 4 === 3 ? 0.85 : 1) * (0.92 + 0.12 * Math.sin(t * 60))), { up: [0, 1, 0], round: 0.35 });
  blob(w, [0, h * 0.78, 0], [r - 0.01, 0.012, r - 0.01], () => [0.55, 0.5, 0.5], { rows: 2, cols: 12 });
}
/** A small round pond with a stone kerb. */
export function pond(b: Builder, w: Builder): void { basin(b, w, 0.34, 0.07); }
/** A fountain: a kerb, a pedestal and a bowl, and a jet of water (white) over the basin. */
export function fountain(b: Builder, w: Builder): void {
  const stone = col(0xb9b5c4);
  basin(b, w, 0.36, 0.08);
  sweep(b, [[0, 0.03, 0], [0, 0.17, 0]], circleSec(0.055, 9), (t) => mulc(stone, 0.9 + 0.15 * t), { up: [1, 0, 0], round: 0.3, scale: (t) => 1 - 0.35 * t });
  blob(b, [0, 0.2, 0], [0.15, 0.04, 0.15], (i) => mulc(stone, 0.85 + 0.15 * (1 - i / 2)), { rows: 3, cols: 10 });
  blob(w, [0, 0.215, 0], [0.12, 0.012, 0.12], () => [0.55, 0.5, 0.5], { rows: 2, cols: 10 });
  sweep(w, [[0, 0.21, 0], [0, 0.34, 0]], circleSec(0.012, 6), () => [0.55, 0.5, 0.5], { up: [1, 0, 0], round: 0.3, scale: (t) => 1 - 0.5 * t });
  blob(w, [0, 0.35, 0], [0.026, 0.026, 0.026], () => [0.55, 0.5, 0.5], { rows: 2, cols: 6 });
}
