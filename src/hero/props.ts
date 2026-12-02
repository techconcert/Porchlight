// Hero props in the new style: three tree types (round, conifer, blossom) at three sizes, three people, two cars, lamps, fences, garden bits.
// Every builder takes a level of detail (0 detail, 1 mid, 2 far) so the instancing plan in docs/specs/art-direction.md has per-type counts.
import { Builder, V, RGB, col, mulc, mixc, rnd, roundRect, circleSec, sweep, blob, dome } from './geo';

const G = { dark: col(0x3f8f37), mid: col(0x62b049), light: col(0x8ccd5e), conifer: col(0x2f7a4a), coniferL: col(0x4d9a5c), pink: col(0xf4a3c0), pinkL: col(0xfcd3e0), white: col(0xfff3f6), trunk: col(0x7a5234) };

export type TreeKind = 'round' | 'conifer' | 'blossom';
export const TREE_SIZES = [0.8, 1.0, 1.3];

/** A tree at (x, z) with scale s, level of detail lod. Local units: about 1.5 tall at s = 1. */
export function tree(b: Builder, kind: TreeKind, x: number, z: number, s: number, lod: number, seed = 1): void {
  const xf = b.xf;
  b.xf = (p) => xf([p[0] * s + x, p[1] * s, p[2] * s + z]);
  try {
    const trunk = (h: number, r: number) => sweep(b, [[0, -0.02, 0], [0.02, h * 0.5, 0.01], [0, h, 0]], circleSec(r, lod ? 5 : 8), (t) => mulc(G.trunk, 1 - 0.25 * t), { up: [1, 0, 0], round: 0.3, scale: (t) => 1 - 0.35 * t, full: lod === 0 });
    if (kind === 'conifer') {
      if (lod === 2) { sweep(b, [[0, 0.1, 0], [0, 1.6, 0]], circleSec(0.3, 6), (t) => mixc(G.conifer, G.coniferL, t), { up: [1, 0, 0], round: 0.1, scale: (t) => Math.max(0.04, 1 - t) }); return; }
      trunk(0.3, 0.06);
      const tiers = lod ? 3 : 4;
      for (let k = 0; k < tiers; k++) {
        const y0 = 0.22 + k * (lod ? 0.4 : 0.31), r = (0.46 - k * (lod ? 0.12 : 0.09)), hgt = lod ? 0.55 : 0.46;
        sweep(b, [[0, y0, 0], [0, y0 + hgt, 0]], circleSec(r, lod ? 7 : 11), (t) => mulc(mixc(G.conifer, G.coniferL, 0.2 + 0.6 * t + 0.1 * rnd(seed, k)), 0.75 + 0.3 * t), { up: [1, 0, 0], round: 0.4, full: lod === 0, scale: (t) => Math.max(0.06, Math.pow(1 - t, 0.85)) });
      }
      return;
    }
    const lumpsAll: [number, number, number, number][] = [[0, 0.95, 0, 0.5], [-0.34, 0.85, 0.12, 0.36], [0.36, 0.9, -0.08, 0.38], [0.04, 1.32, 0.04, 0.4], [0.08, 0.88, 0.38, 0.34], [-0.1, 1.05, -0.36, 0.36], [0.3, 1.22, 0.22, 0.28]];
    const pal = kind === 'round' ? [G.dark, G.mid, G.light] : [G.pink, G.pinkL, G.white];
    if (lod === 2) { trunk(0.25, 0.06); blob(b, [0, 1.0, 0], [0.62, 0.52, 0.6], (i) => mulc(pal[1]!, 0.8 + 0.25 * (1 - i / 4)), { rows: 4, cols: 12 }); return; }
    trunk(0.55, 0.07);
    const lumps = lod ? lumpsAll.slice(0, 5) : lumpsAll;
    lumps.forEach(([dx, dy, dz, r], k) => blob(b, [dx, dy, dz], [r, r * 0.86, r], (i) => mulc(mixc(pal[k % 3]!, pal[(k + 1) % 3]!, 0.3), 0.7 + 0.4 * (1 - i / (lod ? 6 : 8)) + 0.05 * rnd(seed, k)), { rows: lod ? 6 : 8, cols: lod ? 12 : 16 }));
    if (!lod) {
      for (let k = 0; k < 14; k++) {
        const a = rnd(seed, k, 1) * Math.PI * 2, el = 0.2 + rnd(seed, k, 2) * 1.2, L = lumps[k % lumps.length]!, rr = L[3] * 0.98;
        const n: V = [Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)];
        const tangent: V = [-n[2], 0, n[0]];
        const c = kind === 'blossom' ? (rnd(seed, k, 3) > 0.5 ? G.white : G.pinkL) : G.light;
        dome(b, [L[0] + n[0] * rr, L[1] + n[1] * rr * 0.86, L[2] + n[2] * rr], n, tangent, 0.11, 0.1, 0.05, (i) => mulc(c, i === 0 ? 1.1 : 0.85), 2, 6);
      }
    }
  } finally { b.xf = xf; }
}

// ---------------------------------------------------------------------------------------------- people (about 0.26 tall, 1 P)

export type PersonKind = 'adult' | 'kid' | 'dress';
const SKIN = [col(0xf3c6a0), col(0xd9a073), col(0x9a6a46)];
export const COATS = [col(0xd9694f), col(0x5b83c7), col(0xf0c24a), col(0x7fb86a), col(0x9a6bc0), col(0xf08aa8)];

/** A person standing at (x, z) facing +z (rotated by yaw), level of detail lod. Feet at y = 0. */
export function person(b: Builder, kind: PersonKind, x: number, z: number, yaw: number, lod: number, seed = 1, coatCol?: RGB): void {
  const xf = b.xf, cs = Math.cos(yaw), sn = Math.sin(yaw), k = (kind === 'kid' ? 0.74 : 1) * 1.3;
  b.xf = (p) => xf([(p[0] * cs + p[2] * sn) * k + x, p[1] * k, (-p[0] * sn + p[2] * cs) * k + z]);
  const coat = coatCol ?? COATS[seed % COATS.length]!, skin = SKIN[seed % SKIN.length]!, pants = [col(0x3f4a6b), col(0x5a4a3e), col(0x4b5d4a)][seed % 3]!, hair = [col(0x4a3426), col(0xd9a441), col(0x2b2b33), col(0xb8532e)][seed % 4]!;
  try {
    const headY = kind === 'kid' ? 0.215 : 0.205, hr = kind === 'kid' ? 0.05 : 0.044;
    if (lod === 2) {
      blob(b, [0, 0.09, 0], [0.05, 0.1, 0.04], () => coat, { rows: 2, cols: 5 });
      blob(b, [0, headY, 0], [hr, hr, hr], () => skin, { rows: 2, cols: 5 });
      return;
    }
    if (lod === 1) {
      blob(b, [0, 0.1, 0], [0.052, 0.085, 0.042], (i) => mulc(coat, 0.85 + 0.15 * (1 - i / 3)), { rows: 3, cols: 6 });
      for (const sg of [-1, 1]) blob(b, [sg * 0.02, 0.025, 0], [0.018, 0.03, 0.02], () => pants, { rows: 2, cols: 5 });
      blob(b, [0, headY, 0], [hr, hr, hr], (i) => (i < 2 ? hair : skin), { rows: 4, cols: 7 });
      return;
    }
    if (kind === 'dress') sweep(b, [[0, 0.03, 0], [0, 0.14, 0]], circleSec(0.06, 9), (t) => mulc(coat, 0.8 + 0.25 * t), { up: [1, 0, 0], round: 0.3, full: true, scale: (t) => 1 - 0.55 * t });
    else for (const sg of [-1, 1]) sweep(b, [[sg * 0.021, 0.014, 0], [sg * 0.021, 0.08, 0]], circleSec(0.017, 6), () => pants, { up: [1, 0, 0], round: 0.3 });
    for (const sg of [-1, 1]) blob(b, [sg * 0.021, 0.012, 0.008], [0.02, 0.014, 0.03], () => col(0x3a2e2a), { rows: 2, cols: 6 });
    blob(b, [0, 0.115, 0], [0.05, 0.062, 0.041], (i) => mulc(coat, 0.8 + 0.25 * (1 - i / 4)), { rows: 4, cols: 8 });
    for (const sg of [-1, 1]) {
      blob(b, [sg * 0.056, 0.108, 0], [0.015, 0.042, 0.017], () => coat, { rows: 3, cols: 6 });
      blob(b, [sg * 0.058, 0.066, 0.004], [0.014, 0.014, 0.014], () => skin, { rows: 2, cols: 6 });
    }
    blob(b, [0, headY, 0], [hr, hr * 1.02, hr], (i) => (i < 1 ? mulc(skin, 0.95) : skin), { rows: 5, cols: 9 });
    blob(b, [0, headY + hr * 0.45, -0.004], [hr * 1.06, hr * 0.62, hr * 1.04], () => hair, { rows: 3, cols: 8 });
    if (kind === 'adult') blob(b, [0, headY + hr * 0.78, 0], [hr * 1.15, hr * 0.28, hr * 1.15], () => mulc(coat, 0.7), { rows: 2, cols: 8 });
    if (kind === 'dress') blob(b, [0, headY + hr * 0.95, -0.02], [hr * 0.45, hr * 0.4, hr * 0.45], () => hair, { rows: 2, cols: 6 });
    blob(b, [0, headY - 0.004, hr * 0.98], [0.008, 0.008, 0.008], () => mulc(skin, 0.85), { rows: 2, cols: 5 });
    for (const sg of [-1, 1]) blob(b, [sg * hr * 0.38, headY + 0.006, hr * 0.9], [0.006, 0.008, 0.005], () => col(0x2b2530), { rows: 2, cols: 5 });
  } finally { b.xf = xf; }
}

// ---------------------------------------------------------------------------------------------- cars (hatchback 2 P long, van 2.3 P)

export type CarKind = 'hatch' | 'van';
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
  sweep(b, [[x - w / 2, 0.015, z], [x + w / 2, 0.015, z]], roundRect(d, 0.04, 0.015, 1), (_t, m) => mulc(col(0x5b4030), m % 4 ? 1 : 0.8), { up: [0, 1, 0], round: 0.2 });
  const rows = Math.max(2, Math.round(d / (lod >= 2 ? 0.3 : lod ? 0.2 : 0.12))), cols = Math.round(w / (lod >= 2 ? 0.3 : lod ? 0.2 : 0.13));
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const px = x - w / 2 + 0.07 + c * ((w - 0.14) / Math.max(1, cols - 1)), pz = z - d / 2 + 0.07 + r * ((d - 0.14) / Math.max(1, rows - 1));
    const lc = [col(0x4f9a3f), col(0x7cc45a), col(0xd24b3c), col(0xe8b43a)][(r + c) % 4]!;
    blob(b, [px, 0.055, pz], [0.045, 0.04, 0.045], (i) => mulc(lc, 0.75 + 0.3 * (1 - i / 3)), lod >= 2 ? { rows: 2, cols: 4 } : lod ? { rows: 2, cols: 5 } : { rows: 3, cols: 7 });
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
