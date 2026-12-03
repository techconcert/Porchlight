// Three hero houses on the same footprint size (3.0 x 1.9 m): cottage, tall townhouse (footprint turned 90 degrees) and shop hall.
import { inFrame, Builder, V, RGB, col, mulc, mixc, add, mul, norm, clamp, smooth, roundRect, circleSec, sweep, blob, beam, roundPoly, extrudeX } from '../../src/theme/geo';
import { C, LOD, face, P, faceBeam, roof, ridgeCap, bargeboard, plinth, windowAt, doorAt, chimney, ROOFS, sMin, Tone } from './parts';

export interface Built { main: Builder; glow: Builder; halos: V[]; door: V; parts: Record<string, number>; name: string; lod: number }

const TH = 0.085;

function setup(yaw: number, at: V, W: number, H: number, D: number, bulge: number, seed: number): { main: Builder; glow: Builder; xf: (p: V) => V } {
  const main = new Builder(), glow = new Builder();
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  const xf = (p: V): V => {
    let [x, y, z] = p;
    // swollen walls (barrel bulge, below the eaves) and a hand-made wobble
    const fy = y > 0 && y < H ? Math.sin((Math.PI * y) / H) : 0;
    const kz = bulge * fy * Math.max(0, 1 - Math.pow((2 * x) / W, 2)), kx = bulge * 0.7 * fy * Math.max(0, 1 - Math.pow((2 * z) / D, 2));
    z *= 1 + kz; x *= 1 + kx;
    x += 0.006 * Math.sin(2.7 * y + 1.9 * z + seed) + 0.004 * Math.sin(5.1 * z - 3 * y);
    z += 0.006 * Math.sin(2.3 * x + 1.1 * y + seed * 2) + 0.004 * Math.sin(4.3 * x);
    y += 0.007 * Math.sin(1.7 * x + 2.9 * z + seed * 3);
    return [x * cs + z * sn + at[0], y + at[1], -x * sn + z * cs + at[2]];
  };
  main.xf = xf; glow.xf = xf;
  return { main, glow, xf };
}

function track(b: Builder, parts: Record<string, number>) {
  let last = b.triangles;
  return (name: string) => { parts[name] = (parts[name] ?? 0) + b.triangles - last; last = b.triangles; };
}

const plaster = (base: RGB, H: number, gableFrom: number, up?: RGB, split = 0, ph = 0.2) => (u: number, v: number, x: number): RGB => {
  let c = up && v > split ? up : base;
  if (LOD.level >= 2 && v < ph) c = mixc(C.stone, C.stoneLight, 0.3);
  c = mulc(c, 0.95 + 0.05 * smooth(0, H, v));
  c = mulc(c, 1 - 0.3 * Math.exp(-Math.max(0, v - ph) / 0.07));
  c = mulc(c, 1 - 0.3 * smooth(gableFrom - 0.5, gableFrom, v) * (v <= gableFrom ? 1 : 0.7));
  c = mulc(c, 1 + 0.03 * Math.sin(x * 7 + v * 5 + u * 3));
  return c;
};

/** Gable roof height field: ridge along x. */
function gableField(H: number, rise: number, zw: number, Xo: number, Zo: number, sway: number, flare: number, sagX: number) {
  return (x: number, z: number) => {
    const a = Math.abs(z), k = 0.07, ae = Math.sqrt(a * a + k * k) - k;
    let y = H + 0.05 + rise * (1 - ae / zw);
    y -= sway * Math.sin(Math.PI * clamp(a / Zo));
    if (a > zw) y += flare * Math.pow((a - zw) / (Zo - zw), 2);
    y -= sagX * (1 - Math.pow(x / Xo, 2)) * Math.max(0, 1 - a / zw);
    y += 0.008 * Math.sin(x * 4.1 + a * 2);
    return y;
  };
}

function gableFacets(Xo: number, Zo: number): import('./parts').Facet[] {
  const e = 0.045;
  return [
    { E0: [-Xo + e, Zo - e], E1: [Xo - e, Zo - e], R0: [-Xo + e, 0.05], R1: [Xo - e, 0.05] },
    { E0: [Xo - e, -Zo + e], E1: [-Xo + e, -Zo + e], R0: [Xo - e, -0.05], R1: [-Xo + e, -0.05] },
  ];
}

function postVert(b: Builder, x: number, z: number, y0: number, y1: number, w: number, c: RGB, lean = 0) {
  if (LOD.level >= 2) return;
  if (LOD.level === 1) { sweep(b, [[x, y0, z], [x, y1, z]], roundRect(w, w, w * 0.35, 0), () => c, { up: [1, 0, 0], round: 0.2 }); return; }
  sweep(b, [[x, y0, z], [x + lean * 0.5, (y0 + y1) / 2, z], [x + lean, y1, z]], roundRect(w, w, w * 0.35, 3), (_t, m) => mulc(c, m % 4 === 3 ? 0.88 : 1), { up: [1, 0, 0], round: 0.35, scale: (t) => 1 - 0.1 * t });
}

/** Dormer on the front slope: plaster cheeks, a window with a flower box, its own gabled shingle roof. */
function dormer(b: Builder, g: Builder, x0: number, _zc: number, h: (x: number, z: number) => number, tone: Tone, seed: number): void {
  if (LOD.level) return;
  const half = 0.2, xHalf = 0.3, Hd = 0.58, rise = 0.2, th = 0.05, zc = 0.62;
  const y0 = h(x0, zc + xHalf) - 0.09;
  inFrame([b, g], [x0, y0, zc], -Math.PI / 2, () => {
    const apex = Hd + rise - th - 0.03;
    const prof = roundPoly([[-half, 0], [half, 0], [half, Hd], [0, apex], [-half, Hd]], [0.02, 0.02, 0.03, 0.05, 0.03], 3, 0.3);
    extrudeX(b, prof, xHalf, 0.03, 0.012, [0], plaster(C.cream, Hd, Hd, undefined, 0, 0), 'dormer');
    const f = face([xHalf, 0, 0], [1, 0, 0]);
    windowAt(b, g, f, 0, 0.26, { w: 0.24, h: 0.22, box: true, seed });
    const hh = gableField(Hd, rise, half, xHalf + 0.07, half + 0.08, 0.01, 0.03, 0.01);
    roof(b, { Xo: xHalf + 0.07, Zo: half + 0.08, rc: 0.05, th, h: hh, facets: gableFacets(xHalf + 0.07, half + 0.08), tone, tileW: 0.2, tileH: 0.13, seed });
    ridgeCap(b, [-3, -1, 1, 3].map((k) => [(k / 3) * (xHalf + 0.03), hh((k / 3) * (xHalf + 0.03), 0) + 0.015, 0] as V), tone, 0.07, 0.05, false, seed);
    for (const sx of [-1, 1]) bargeboard(b, [-0.2, -0.1, 0, 0.1, 0.2].map((z) => [sx * (xHalf + 0.04), hh(sx * (xHalf + 0.04), z) - th - 0.03, z] as V).map((p) => [p[0], p[1], p[2]] as V), C.timber);
  });
}

/** Gabled porch on two posts over the townhouse door (local frame of the house, front face +x, door at z = -0.38). */
function porch(b: Builder, g: Builder, W: number, tone: Tone): void {
  if (LOD.level) return;
  inFrame([b, g], [W / 2, 0, -0.38], 0, () => {
    const px = 0.5, pz = 0.27, top = 0.62;
    for (const sg of [-1, 1]) {
      sweep(b, [[px, 0.02, sg * pz], [px + 0.005, top / 2, sg * pz], [px, top, sg * pz]], roundRect(0.07, 0.07, 0.025, 1), () => C.timber, { up: [1, 0, 0], round: 0.3, full: true });
      beam(b, [px - 0.01, top - 0.2, sg * (pz + 0.0)], [px - 0.24, top - 0.01, sg * pz], 0.045, 0.06, 0.02, () => C.timberDark, { up: [0, 0, 1] });
      blob(b, [px, 0.02, sg * pz], [0.07, 0.03, 0.07], () => C.stoneLight, { rows: 2, cols: 7 });
    }
    beam(b, [px, top, -pz - 0.04], [px, top, pz + 0.04], 0.07, 0.07, 0.025, () => C.timber, { up: [1, 0, 0] });
    const Xo = 0.34, Zo = 0.4, hh = gableField(top + 0.05, 0.2, 0.3, Xo, Zo, 0.01, 0.03, 0.01);
    inFrame([b, g], [0.27, 0, 0], 0, () => {
      roof(b, { Xo, Zo, rc: 0.05, th: 0.05, h: hh, facets: gableFacets(Xo, Zo), tone, tileW: 0.2, tileH: 0.13, seed: 41, ao: [{ x: -0.1, z: 0, r: 0.3 }] });
      ridgeCap(b, [-3, -1, 1, 3].map((k) => [(k / 3) * (Xo - 0.04), hh((k / 3) * (Xo - 0.04), 0) + 0.015, 0] as V), tone, 0.07, 0.05, false, 41);
      b.add([[[Xo - 0.07, top + 0.04, -0.28], [Xo - 0.07, top + 0.04, 0.28]], [[Xo - 0.07, top + 0.2, 0], [Xo - 0.07, top + 0.2, 0]]] as V[][], (i) => mulc(C.cream, i ? 0.95 : 0.8), { out: [1, 0, 0] });
      for (const sx of [1]) bargeboard(b, [-0.3, -0.15, 0, 0.15, 0.3].map((z) => [sx * (Xo - 0.03), hh(sx * (Xo - 0.03), z) - 0.08, z] as V), C.timber);
    });
  });
}

// ------------------------------------------------------------------------------------------------------------------ cottage

export const cottage = (at: V, tone: Tone = ROOFS.slate, lod = 0): Built => { LOD.level = lod; try { return cottageImpl(at, tone, lod); } finally { LOD.level = 0; } };
function cottageImpl(at: V, tone: Tone, lod: number): Built {
  const W = 3.0, D = 1.9, H = 1.3, rise = 1.04, oz = 0.27, ox = 0.25, zw = D / 2, Xo = W / 2 + ox, Zo = zw + oz;
  const { main: b, glow: g, xf } = setup(0, at, W, H, D, 0.022, 1);
  const parts: Record<string, number> = {}, tk = track(b, parts);
  const halos: V[] = [];
  const apex = H + rise + 0.05 - TH - 0.04;
  // body
  const prof = roundPoly([[-zw, 0], [zw, 0], [zw, H], [0, apex], [-zw, H]], [0.04, 0.04, 0.06, 0.09, 0.06], lod ? 2 : 4, lod ? 0.7 : 0.22);
  extrudeX(b, prof, W / 2, 0.05, 0.004, lod ? [0] : [-1.0, -0.5, 0, 0.5, 1.0], plaster(C.cream, H, H, undefined, 0, 0.21), 'body', lod ? 1 : 0);
  tk('walls');
  plinth(b, W, D, 0.21, C.stone, 5, (x, z) => z < -0.2 && Math.abs(x) < 1.2);
  tk('plinth and cobbles');
  const F = face([0, 0, zw], [0, 0, 1]), Bk = face([0, 0, -zw], [0, 0, -1]), R = face([W / 2, 0, 0], [1, 0, 0]), L = face([-W / 2, 0, 0], [-1, 0, 0]);
  // timber
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]] as [number, number][]) postVert(b, sx * (W / 2 - 0.012), sz * (zw - 0.012), 0.02, H - 0.015, 0.1, C.timber, sx * 0.01);
  for (const f of [F, Bk]) {
    faceBeam(b, f, -W / 2 + 0.05, 0.65, W / 2 - 0.05, 0.65, 0.075, 0.055, C.timber, 0.012, 3);
    faceBeam(b, f, -W / 2 + 0.05, H - 0.04, W / 2 - 0.05, H - 0.04, 0.065, 0.05, C.timber, 0.01, 4);
    for (const u of [-0.5, 0.5]) faceBeam(b, f, u, 0.68, u, H - 0.06, 0.065, 0.05, C.timber, 0.01, Math.round(u * 10));
    for (const sg of [-1, 1]) faceBeam(b, f, sg * (W / 2 - 0.06), H - 0.1, sg * (W / 2 - 0.42), 0.68 + 0.02, 0.05, 0.04, C.timber, 0.008, 9);
  }
  for (const f of [R, L]) {
    faceBeam(b, f, -zw + 0.05, 0.65, zw - 0.05, 0.65, 0.075, 0.055, C.timber, 0.012, 5);
    faceBeam(b, f, -zw + 0.05, H - 0.04, zw - 0.05, H - 0.04, 0.065, 0.05, C.timber, 0.01, 6);
    faceBeam(b, f, 0, H - 0.04, 0, apex - 0.25, 0.07, 0.05, C.timber, 0.01, 7); // king post
    faceBeam(b, f, 0, H - 0.04, -0.5, H + 0.28, 0.05, 0.04, C.timber, 0, 1);
    faceBeam(b, f, 0, H - 0.04, 0.5, H + 0.28, 0.05, 0.04, C.timber, 0, 2);
  }
  tk('timber');
  // openings
  windowAt(b, g, F, -1.0, 0.2, { shutters: 1, seed: 11 });
  doorAt(b, g, F, 0.0, { halos, seed: 3, v0: 0.2, h: 0.4 });
  windowAt(b, g, F, 1.0, 0.2, { seed: 12 });
  windowAt(b, g, F, -1.0, 0.8, { shutters: 1, box: true, seed: 13 });
  windowAt(b, g, F, 0.0, 0.8, { box: true, seed: 14 });
  windowAt(b, g, F, 1.0, 0.8, { shutters: 2, seed: 15 });
  windowAt(b, g, Bk, -0.8, 0.2, { seed: 16 }); windowAt(b, g, Bk, 0.8, 0.2, { seed: 17 });
  windowAt(b, g, Bk, -0.8, 0.8, { seed: 18 }); windowAt(b, g, Bk, 0.8, 0.8, { seed: 19 });
  for (const f of [R, L]) { windowAt(b, g, f, 0, 0.2, { seed: 21, sill: true }); windowAt(b, g, f, 0, 0.8, { shutters: 1, seed: 22 }); }
  tk('door, windows, shutters, boxes');
  // gable round windows
  for (const f of lod ? [] : [R, L]) {
    const m = 9, ring: V[] = [];
    for (let k = 0; k <= m; k++) { const a = (k / m) * Math.PI * 2; ring.push(P(f, Math.cos(a) * 0.115, H + 0.38 + Math.sin(a) * 0.115, 0.03)); }
    sweep(b, ring, roundRect(0.045, 0.045, 0.016, 0), () => C.timber, { up: f.n, round: 0.2 });
    const disc: V[][] = [];
    for (let i = 0; i <= 2; i++) { const row: V[] = []; for (let j = 0; j < 10; j++) { const a = (j / 10) * Math.PI * 2, r = i === 0 ? 0 : 0.105 * (i / 2); row.push(P(f, Math.cos(a) * r, H + 0.38 + Math.sin(a) * r, 0.014 + 0.016 * (1 - i / 2))); } disc.push(row); }
    g.add(disc, (i) => mixc(C.glassHi, C.glass, i / 2), { wrapJ: true, out: f.n });
  }
  tk('gable windows');
  // roof
  const h = gableField(H, rise, zw, Xo, Zo, 0.045, 0.06, 0.028);
  roof(b, { Xo, Zo, rc: 0.1, th: TH, h, facets: gableFacets(Xo, Zo), tone, tileW: 0.3, tileH: 0.19, seed: 7, ao: [{ x: W / 2 - 0.62, z: 0, r: 0.5 }, { x: -0.75, z: 0.55, r: 0.6 }] });
  tk('roof slabs and shingles');
  dormer(b, g, -0.75, 0.0, h, tone, 31);
  tk('dormer');
  const ry = (x: number) => h(x, 0) + 0.02;
  ridgeCap(b, [-5, -3, -1, 1, 3, 5].map((k) => [(k / 5) * (Xo - 0.08), ry((k / 5) * (Xo - 0.08)), 0] as V), tone, 0.11, 0.07, true, 4);
  for (const sx of [-1, 1]) {
    const path: V[] = [];
    for (let k = 0; k <= 7; k++) { const z = -Zo + 0.03 + ((2 * Zo - 0.06) * k) / 7; path.push([sx * (Xo - 0.035), h(sx * (Xo - 0.035), z) - TH - 0.045, z]); }
    bargeboard(b, path, C.timber);
  }
  tk('ridge and bargeboards');
  chimney(b, W / 2 - 0.62, 0, ry(W / 2 - 0.62) - 0.5, ry(W / 2 - 0.62) + 0.44, 0.34, 0.27, 17);
  tk('chimney');
  return { main: b, glow: g, halos: halos.map(xf), door: xf(P(F, 0, 0, 0.2)), parts, name: 'cottage', lod };
}

// ------------------------------------------------------------------------------------------------------------------ townhouse

export const townhouse = (at: V, tone: Tone = ROOFS.terracotta, lod = 0): Built => { LOD.level = lod; try { return townhouseImpl(at, tone, lod); } finally { LOD.level = 0; } };
function townhouseImpl(at: V, tone: Tone, lod: number): Built {
  const W = 3.0, D = 1.9, H = 1.95, rise = 1.25, oz = 0.24, ox = 0.28, zw = D / 2, Xo = W / 2 + ox, Zo = zw + oz;
  // local frame: ridge along x like the cottage; the whole house is turned so the gable end (+x) faces the viewer (+z)
  const { main: b, glow: g, xf } = setup(-Math.PI / 2, at, W, H, D, 0.024, 2);
  const parts: Record<string, number> = {}, tk = track(b, parts);
  const halos: V[] = [];
  const apex = H + rise + 0.05 - TH - 0.04;
  const stoneBand = 0.66;
  const prof = roundPoly([[-zw, 0], [zw, 0], [zw, H], [0, apex], [-zw, H]], [0.04, 0.04, 0.06, 0.11, 0.06], lod ? 2 : 4, lod ? 0.7 : 0.22);
  const wallFn = plaster(col(0xfbe08a), H, H, col(0xf9c9a0), 1.3);
  extrudeX(b, prof, W / 2, 0.05, 0.004, lod ? [0] : [-1.0, -0.5, 0, 0.5, 1.0], (u, v, x) => (v < stoneBand ? mulc(mixc(C.stone, C.stoneLight, 0.25), 1 - 0.3 * Math.exp(-v / 0.14)) : wallFn(u, v, x)), 'body', lod ? 1 : 0);
  tk('walls');
  plinth(b, W, D, stoneBand, C.stone, 9, (x, z) => x < W / 2 - 1.9 || (x > W / 2 - 0.2 && Math.abs(z + 0.38) < 0.3), (x, z) => x > W / 2 - 0.3 && Math.abs(z + 0.38) < 0.29);
  tk('plinth and cobbles');
  const Fr = face([W / 2, 0, 0], [1, 0, 0]), Sd = face([0, 0, zw], [0, 0, 1]), Sd2 = face([0, 0, -zw], [0, 0, -1]);
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]] as [number, number][]) postVert(b, sx * (W / 2 - 0.012), sz * (zw - 0.012), stoneBand - 0.02, H - 0.015, 0.1, C.timber, 0);
  // front (gable end, local +x face): floors at 0.66 (stone to timber), 1.3 and 1.95
  for (const vv of [stoneBand + 0.02, 1.3, H - 0.04]) faceBeam(b, Fr, -zw + 0.05, vv, zw - 0.05, vv, 0.075, 0.055, C.timber, 0.012, 3 + Math.round(vv * 10));
  faceBeam(b, Fr, 0, 1.33, 0, H - 0.06, 0.07, 0.05, C.timber, 0.01, 2);
  faceBeam(b, Fr, 0, H - 0.04, 0, apex - 0.3, 0.07, 0.05, C.timber, 0.01, 1);
  for (const sg of [-1, 1]) {
    faceBeam(b, Fr, sg * (zw - 0.05), 1.3 - 0.02, sg * (zw - 0.4), 0.7, 0.05, 0.04, C.timber, 0.008, 5);
    faceBeam(b, Fr, sg * (zw - 0.05), H - 0.06, sg * (zw - 0.42), 1.36, 0.05, 0.04, C.timber, 0.008, 6);
    faceBeam(b, Fr, sg * (zw - 0.12), H - 0.04, sg * 0.06, H + 0.55, 0.05, 0.04, C.timber, 0.01, 7); // gable struts
  }
  // ground floor: arched door (left) and arched window (right), then two floors of windows
  doorAt(b, g, Fr, 0.38, { halos, seed: 4, surround: C.timberDark });
  windowAt(b, g, Fr, -0.32, 0.2, { arch: true, seed: 31, w: 0.36, h: 0.3 });
  windowAt(b, g, Fr, -0.4, 0.82, { shutters: 2, box: true, seed: 32 });
  windowAt(b, g, Fr, 0.4, 0.82, { shutters: 2, seed: 33 });
  windowAt(b, g, Fr, -0.4, 1.47, { shutters: 2, seed: 34 });
  windowAt(b, g, Fr, 0.4, 1.47, { shutters: 2, box: true, seed: 35 });
  // round gable window above (diamond-ish circle)
  if (!lod) {
    const m = 9, ring: V[] = [], cy = H + 0.44;
    for (let k = 0; k <= m; k++) { const a = (k / m) * Math.PI * 2; ring.push(P(Fr, Math.cos(a) * 0.13, cy + Math.sin(a) * 0.13, 0.03)); }
    sweep(b, ring, roundRect(0.05, 0.05, 0.018, 0), () => C.timber, { up: Fr.n, round: 0.2 });
    const disc: V[][] = [];
    for (let i = 0; i <= 2; i++) { const row: V[] = []; for (let j = 0; j < 10; j++) { const a = (j / 10) * Math.PI * 2, r = 0.12 * (i / 2); row.push(P(Fr, Math.cos(a) * r, cy + Math.sin(a) * r, 0.014 + 0.016 * (1 - i / 2))); } disc.push(row); }
    g.add(disc, (i) => mixc(C.glassHi, C.glass, i / 2), { wrapJ: true, out: Fr.n });
  }
  // side walls (towards camera on the left): beams and windows
  for (const f of [Sd, Sd2]) {
    for (const vv of [1.3, H - 0.04]) faceBeam(b, f, -W / 2 + 0.05, vv, W / 2 - 0.05, vv, 0.07, 0.05, C.timber, 0.01, 40 + Math.round(vv * 10));
    for (const u of [-0.9, 0.9]) windowAt(b, g, f, u, 0.82, { seed: 41 + Math.round(u * 5) }), windowAt(b, g, f, u, 1.47, { seed: 51 + Math.round(u * 5), shutters: 1 });
    for (const u of [-0.9, 0.9]) windowAt(b, g, f, u, 0.2, { seed: 61 + Math.round(u * 5) });
  }
  tk('timber, door, windows');
  const h = gableField(H, rise, zw, Xo, Zo, 0.05, 0.06, 0.03);
  roof(b, { Xo, Zo, rc: 0.1, th: TH, h, facets: gableFacets(Xo, Zo), tone, tileW: 0.3, tileH: 0.19, seed: 15, ao: [{ x: -0.55, z: 0, r: 0.5 }] });
  tk('roof slabs and shingles');
  porch(b, g, W, tone);
  tk('porch');
  const ry = (x: number) => h(x, 0) + 0.02;
  ridgeCap(b, [-5, -3, -1, 1, 3, 5].map((k) => [(k / 5) * (Xo - 0.08), ry((k / 5) * (Xo - 0.08)), 0] as V), tone, 0.11, 0.07, true, 8);
  for (const sx of [-1, 1]) {
    const path: V[] = [];
    for (let k = 0; k <= 7; k++) { const z = -Zo + 0.03 + ((2 * Zo - 0.06) * k) / 7; path.push([sx * (Xo - 0.035), h(sx * (Xo - 0.035), z) - TH - 0.045, z]); }
    bargeboard(b, path, C.timber);
  }
  tk('ridge and bargeboards');
  chimney(b, -0.55, 0, ry(-0.55) - 0.5, ry(-0.55) + 0.5, 0.34, 0.27, 23);
  tk('chimney');
  return { main: b, glow: g, halos: halos.map(xf), door: xf(P(Fr, 0.38, 0, 0.2)), parts, name: 'townhouse', lod };
}

// ------------------------------------------------------------------------------------------------------------------ shop hall

export const hall = (at: V, tone: Tone = ROOFS.brown, lod = 0): Built => { LOD.level = lod; try { return hallImpl(at, tone, lod); } finally { LOD.level = 0; } };
function hallImpl(at: V, tone: Tone, lod: number): Built {
  const W = 3.0, D = 1.9, H = 0.98, rise = 0.62, oz = 0.32, zw = D / 2, lr = W / 2 - zw, Xo = W / 2 + oz, Zo = zw + oz;
  const { main: b, glow: g, xf } = setup(0, at, W, H, D, 0.02, 3);
  const parts: Record<string, number> = {}, tk = track(b, parts);
  const halos: V[] = [];
  const Ht = H - (lod === 2 ? 0.1 : 0);
  const prof = roundPoly([[-zw, 0], [zw, 0], [zw, Ht], [-zw, Ht]], [0.05, 0.05, 0.06, 0.06], lod ? 2 : 4, lod ? 0.7 : 0.22);
  extrudeX(b, prof, W / 2, 0.05, 0.004, lod ? [0] : [-1.0, -0.5, 0, 0.5, 1.0], plaster(C.blush, H, H, undefined, 0, 0.19), 'body', lod ? 1 : 0);
  tk('walls');
  plinth(b, W, D, 0.19, C.stone, 13, (x, z) => z < -0.2 && Math.abs(x) < 1.2);
  tk('plinth and cobbles');
  const F = face([0, 0, zw], [0, 0, 1]), Bk = face([0, 0, -zw], [0, 0, -1]), R = face([W / 2, 0, 0], [1, 0, 0]), L = face([-W / 2, 0, 0], [-1, 0, 0]);
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]] as [number, number][]) postVert(b, sx * (W / 2 - 0.012), sz * (zw - 0.012), 0.02, H - 0.015, 0.1, C.timber, 0);
  for (const f of [F, Bk]) faceBeam(b, f, -W / 2 + 0.05, H - 0.05, W / 2 - 0.05, H - 0.05, 0.075, 0.055, C.timber, 0.012, 8);
  for (const f of [R, L]) faceBeam(b, f, -zw + 0.05, H - 0.05, zw - 0.05, H - 0.05, 0.075, 0.055, C.timber, 0.012, 9);
  // shopfront: big arched window and door, striped awning on two posts, hanging sign, crates and a barrel
  windowAt(b, g, F, -0.65, 0.26, { w: 0.95, h: 0.42, arch: true, seed: 71 });
  doorAt(b, g, F, 0.75, { halos, seed: 5, w: 0.34, h: 0.48, v0: 0.19, surround: C.timberDark });
  windowAt(b, g, F, 1.2, 0.5, { w: 0.2, h: 0.2, seed: 72, sill: false });
  const u0 = -1.2, u1 = -0.1, ns = lod === 0 ? 8 : lod === 1 ? 4 : 0;
  for (let k = 0; k < ns; k++) {
    const a = u0 + ((u1 - u0) * k) / ns, c2 = u0 + ((u1 - u0) * (k + 1)) / ns;
    const tilt = norm([0, 1, 0]) ;
    void tilt;
    const upv: V = norm(add(mul(F.n, 0.3), [0, 1, 0]));
    beam(b, P(F, a, 0.66 - 0.0, 0.22), P(F, c2, 0.66, 0.22), 0.44, 0.04, 0.016, () => (k % 2 ? C.cream : col(0xe0675a)), { up: upv, round: 0.15 });
  }
  if (lod < 2) for (const u of [u0 + 0.04, u1 - 0.04]) sweep(b, [P(F, u, 0.02, 0.4), P(F, u, 0.58, 0.4)], circleSec(0.032, 8), () => C.timberDark, { up: [1, 0, 0], round: 0.4 });
  if (!lod) sweep(b, [P(F, 0.35, 0.8, 0.02), P(F, 0.35, 0.8, 0.45)], roundRect(0.03, 0.03, 0.01, 2), () => C.iron, { up: [0, 1, 0], round: 0.4 });
  if (!lod) { const sp = P(F, 0.35, 0.69, 0.45), rot = Math.atan2(-F.t[0], F.t[2]); blob(b, sp, [0.13, 0.11, 0.025], (i) => mulc(C.timberDark, i === 0 ? 1.1 : 0.95), { rows: 4, cols: 10, rot }); blob(b, add(sp, mul(F.t, 0.0)), [0.045, 0.045, 0.034], () => C.lamp, { rows: 3, cols: 8, rot }); }
  for (const [uu, ww, hh] of (lod ? [] : [[1.25, 0.17, 0.17], [1.25, 0.15, 0.14]]) as [number, number, number][]) {
    const base = hh === 0.17 ? 0.02 : 0.19;
    sweep(b, [P(F, uu - (hh === 0.17 ? 0 : 0.01), base, 0.2), P(F, uu - (hh === 0.17 ? 0 : 0.01), base + hh, 0.2)], roundRect(ww, ww, 0.03, 2), () => mulc(C.door, hh === 0.17 ? 1 : 1.1), { up: [1, 0, 0], round: 0.3 });
  }
  if (!lod) {
    const bp = P(F, -1.35, 0, 0.26);
    sweep(b, [add(bp, [0, 0.02, 0]), add(bp, [0, 0.13, 0]), add(bp, [0, 0.24, 0])], circleSec(0.1, 10), (t) => mulc(C.timberDark, 0.9 + 0.1 * Math.sin(t * 30)), { up: [1, 0, 0], round: 0.3, scale: (t) => 0.82 + 0.28 * Math.sin(Math.PI * t) });
  }
  windowAt(b, g, Bk, -0.8, 0.3, { seed: 73 }); windowAt(b, g, Bk, 0.8, 0.3, { seed: 74 });
  for (const f of [R, L]) windowAt(b, g, f, 0, 0.3, { seed: 75, shutters: 1 });
  tk('shopfront, awning, sign, crates');
  // hip roof, shallow, deep eaves
  const hb = H + 0.05;
  const h = (x: number, z: number) => {
    const a = Math.abs(z), k = 0.07, ae = Math.sqrt(a * a + k * k) - k, ax = Math.max(0, Math.abs(x) - lr), axe = Math.sqrt(ax * ax + k * k) - k;
    const y1 = hb + rise * (1 - ae / zw), y2 = hb + rise * (1 - (Math.abs(x) <= lr ? 0 : axe) / zw);
    let y = sMin(y1, Math.abs(x) <= lr ? 9 : y2, 40);
    const dist = Math.max(a / zw, Math.abs(x) > lr ? (Math.abs(x) - lr) / zw : 0);
    y -= 0.04 * Math.sin(Math.PI * clamp(dist / ((zw + oz) / zw)));
    const over = Math.max(a - zw, Math.abs(x) - W / 2, 0);
    y += 0.06 * Math.pow(over / oz, 2);
    y += 0.008 * Math.sin(x * 4.1 + a * 2);
    return y;
  };
  const e = 0.045, XoE = Xo - e, ZoE = Zo - e;
  roof(b, {
    Xo, Zo, rc: 0.14, th: TH, h, tone, tileW: 0.3, tileH: 0.19, seed: 31, ao: [{ x: -0.12, z: 0, r: 0.4 }],
    facets: [
      { E0: [-XoE, ZoE], E1: [XoE, ZoE], R0: [-lr - 0.03, 0.04], R1: [lr + 0.03, 0.04] },
      { E0: [XoE, -ZoE], E1: [-XoE, -ZoE], R0: [lr + 0.03, -0.04], R1: [-lr - 0.03, -0.04] },
      { E0: [-XoE, -ZoE], E1: [-XoE, ZoE], R0: [-lr - 0.02, 0], R1: [-lr - 0.02, 0] },
      { E0: [XoE, ZoE], E1: [XoE, -ZoE], R0: [lr + 0.02, 0], R1: [lr + 0.02, 0] },
    ],
  });
  tk('roof slabs and shingles');
  const ry = (x: number, z: number) => h(x, z) + 0.02;
  ridgeCap(b, [-3, -1, 1, 3].map((k) => [(k / 3) * lr, ry((k / 3) * lr, 0), 0] as V), tone, 0.1, 0.065, true, 5);
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]] as [number, number][]) {
    const path: V[] = [];
    for (let k = 0; k <= 7; k++) { const t = k / 7, x = sx * (Xo - 0.12 + (lr - Xo + 0.12) * t), z = sz * (Zo - 0.12) * (1 - t); path.push([x, ry(x, z) - 0.005, z]); }
    ridgeCap(b, path, tone, 0.085, 0.06, false, 6);
  }
  tk('ridge and hips');
  // cupola with a cone cap and a finial
  {
    const cy = ry(-0.12, 0) - 0.04, cx = -0.12;
    sweep(b, [[cx, cy, 0], [cx, cy + 0.26, 0]], circleSec(0.13, 8), (t, _m) => mulc(C.cream, 0.9 + 0.1 * t), { up: [1, 0, 0], round: 0.1 });
    if (!lod) for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + Math.PI / 4; blob(b, [cx + Math.cos(a) * 0.125, cy + 0.14, Math.sin(a) * 0.125], [0.03, 0.045, 0.012], () => C.glass, { rows: 3, cols: 6, rot: -a + Math.PI / 2 }); }
    sweep(b, [[cx, cy + 0.24, 0], [cx, cy + 0.3, 0], [cx, cy + 0.5, 0], [cx, cy + 0.64, 0]], circleSec(0.2, 8), (t) => mulc(mixc(C.terracotta, col(0xe58a68), t * 0.6), 1), { up: [1, 0, 0], round: 0.15, scale: (t) => (t < 0.15 ? 1 : Math.max(0.05, Math.pow(1 - (t - 0.15) / 0.85, 1.4))) });
    blob(b, [cx, cy + 0.69, 0], [0.032, 0.032, 0.032], () => col(0xffd54f), { rows: 4, cols: 8 });
  }
  tk('cupola');
  return { main: b, glow: g, halos: halos.map(xf), door: xf(P(F, 0.75, 0, 0.2)), parts, name: 'hall', lod };
}
