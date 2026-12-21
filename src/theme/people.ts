// The shared resident model (R14): an original stylised chibi townsperson, about 2.4 heads tall (0.26 before the 1.3 scale), built in parts that the figure shader animates through the `aRig` attribute of the Builder:
// legs swing from the hip (feet stay planted because the whole body dips as the legs spread), arms swing opposite the legs, the right arm lifts forward to hold a prop. Every world dresses the same body with an `Outfit`.
// Every part is one smooth welded surface; the three detail levels are the same shapes with fewer segments, so nothing pops.
// Colours: coat, skin, hair and blush are markers (magenta, cyan, yellow, green) that the shader swaps per resident; when the caller passes a real coat colour (a static figure such as a rower) the real skin and hair of the seed are baked instead.
import { Builder, RGB, V, col, mulc } from './geo';
import type { PersonKind } from './types';

export const SKIN_MARK: RGB = [0, 1, 1], HAIR_MARK: RGB = [1, 1, 0], BLUSH_MARK: RGB = [0, 1, 0];
/** Blush is the skin colour times this (baked figures and the shader). */
export const BLUSH: RGB = [1, 0.66, 0.66];
/** Default hair colours (hex) when a theme names none: black, dark brown, chestnut, ginger, blond, silver. */
export const HAIRS = [0x2b2028, 0x4a2c20, 0x7a4526, 0xc4642c, 0xe8bc5a, 0xbdb4ae];
const STATIC_SKIN = [col(0xf2c9a5), col(0xdfaa84), col(0xb98060), col(0x8a5a44)], STATIC_HAIR = HAIRS.map(col);

/** Where a head covering (hair, hat, hood, helmet) ends, as heights in head radii at the front, the sides and the back (below 0 it hangs under the head's middle). `flare` widens a hanging hem, `curl` bumps the surface. */
export interface Edge { front: number; side: number; back: number; flare?: number; curl?: number }

export interface PersonCtx {
  b: Builder; kind: PersonKind; seed: number; lod: number;
  /** Shaded colour of the coat (marker), skin (marker) and hair (marker). */
  coat: (k?: number) => RGB; skin: (k?: number) => RGB; hair: (k?: number) => RGB;
  /** Unscaled frame: the head centre and radius, the hip height, the shoulder height, the man/woman/child flags. */
  headY: number; hr: number; hip: number; shoulder: number; child: boolean; woman: boolean;
  /** Hair style: 0 crop, 1 side fringe, 2 long, 3 bun, 4 bob, 5 short with a beard, 6 pigtails, 7 ponytail, 8 curly. */
  style: number;
  /** A smooth ellipsoid at centre c with radii r. */
  ell: (c: V, r: V, colour: RGB, q?: number) => void;
  /** A surface of revolution about the body's upright axis: rings of [height, half width, half depth], bottom up. */
  lathe: (rings: [number, number, number][], colour: RGB | ((row: number) => RGB), q?: number) => void;
  /** A shell around the head (radius `scale` head radii) down to the edge: hair, caps, hoods, scarves, helmets. */
  shell: (scale: number, edge: Edge, colour: RGB) => void;
  /** A soft oval decal on the head (or on a shell of `scale`): azimuth from the front, elevation, half width and height (head radii). `bend` curves it (a smile). */
  patch: (az: number, el: number, w: number, h: number, colour: RGB, scale?: number, bend?: number) => void;
  /** A belt, sash or collar band hugging the torso at height y. */
  band: (y: number, h: number, colour: RGB, grow?: number) => void;
  /** A tunic or gown skirt from the waist down to `y0`, flaring by `flare`. */
  skirt: (y0: number, flare: number, colour: RGB) => void;
  /** The torso's half width and half depth at height y. */
  girthAt: (y: number) => [number, number];
}

export interface Outfit {
  /** What covers the legs: trousers (default), a skirt over visible legs, a long robe to the hem height `hem`. */
  lower?: 'trousers' | 'skirt' | 'robe';
  hem?: number;
  /** Trousers, sleeves and shoes colours (default: cloth, the coat, warm brown). */
  pants?: (seed: number) => RGB; sleeve?: (c: PersonCtx) => RGB; shoes?: (seed: number) => RGB; hands?: (c: PersonCtx) => RGB;
  /** 'show' draws the hair of the style, 'cap' only a short crop of it (under a hat), 'none' none (a helmet or hood covers it). */
  hairMode?: (c: PersonCtx) => 'show' | 'cap' | 'none';
  /** Clothes and hats on top of the body (collars, belts, packs, hats). Runs at every detail level; check `c.lod`. */
  dress?: (c: PersonCtx) => void;
  /** Girth factor of the torso (suits are bulkier). */
  girth?: number;
}

const EYE = col(0x2a1c1c), MOUTH = col(0x9c4a44), WHITE = col(0xffffff), SHOE = col(0x6e442c), CLOTH = [col(0x44598a), col(0x8a6a4c), col(0x5c7652), col(0x76607e)];

/** The hair style of a variant (seed). */
const styleOf = (kind: PersonKind, seed: number) => (kind === 'dress' ? [2, 3, 7, 4, 3, 7][seed % 6]! : kind === 'kid' ? 6 : [0, 1, 8, 0, 8, 1, 5][seed % 7]!);

const HAIRLINE: Edge[] = [
  { front: 0.56, side: 0.08, back: -0.35 }, // crop
  { front: 0.45, side: -0.05, back: -0.45 }, // side fringe
  { front: 0.46, side: -0.85, back: -1.25, flare: 0.12 }, // long
  { front: 0.55, side: -0.1, back: -0.45 }, // bun
  { front: 0.38, side: -0.72, back: -0.8, flare: 0.16 }, // bob
  { front: 0.6, side: 0.1, back: -0.35 }, // beard
  { front: 0.42, side: -0.25, back: -0.55 }, // pigtails
  { front: 0.5, side: -0.1, back: -0.45 }, // ponytail
  { front: 0.5, side: -0.4, back: -0.6, curl: 0.1 }, // curly
];

const smooth01 = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function buildPerson(b: Builder, kind: PersonKind, x: number, z: number, yaw: number, lod: number, seed = 1, coatCol?: RGB, o: Outfit = {}): void {
  const xf = b.xf, cs = Math.cos(yaw), sn = Math.sin(yaw), k = (kind === 'kid' ? 0.74 : 1) * 1.3;
  b.xf = (p) => xf([(p[0] * cs + p[2] * sn) * k + x, p[1] * k, (-p[0] * sn + p[2] * cs) * k + z]);
  const live = !!coatCol && coatCol[1] < 0.01 && Math.abs(coatCol[0] - coatCol[2]) < 0.01 && coatCol[0] > 0.15;
  const baseCoat = coatCol ?? col(0x5b83c7), sk = live ? SKIN_MARK : STATIC_SKIN[seed % STATIC_SKIN.length]!, hr0 = live ? HAIR_MARK : STATIC_HAIR[seed % STATIC_HAIR.length]!;
  const blush: RGB = live ? BLUSH_MARK : [sk[0] * BLUSH[0], sk[1] * BLUSH[1], sk[2] * BLUSH[2]];
  const child = kind === 'kid', woman = kind === 'dress', hip = 0.085, shoulder = 0.15, headY = child ? 0.21 : 0.207, hr = child ? 0.061 : 0.056;
  const lower = o.lower ?? 'trousers', gk = o.girth ?? 1;
  /** Ring segments at this detail level. */
  const n = (full: number) => Math.max(4, Math.round(full * [1, 0.56, 0.34][lod]!));
  let part = 0;
  const surface = (rows: V[][], colour: (i: number) => RGB, opt: { inside?: V; out?: V }) => b.add(rows, (i) => colour(i), { wrapJ: !opt.out, group: `p${part++}`, ...opt });
  const ring = (cols: number, f: (a: number) => V) => Array.from({ length: cols }, (_, j) => f((j / cols) * Math.PI * 2));
  const ell = (c: V, r: V, colour: RGB, q = 1) => {
    const R = Math.max(3, Math.round(n(8) * q)), C = Math.max(4, Math.round(n(12) * q));
    surface(Array.from({ length: R + 1 }, (_, i) => { const t = (i / R) * Math.PI, s = Math.sin(t), y = c[1] - r[1] * Math.cos(t); return ring(C, (a) => [c[0] + r[0] * s * Math.sin(a), y, c[2] + r[2] * s * Math.cos(a)]); }), () => colour, { inside: c });
  };
  const lathe = (rings: [number, number, number][], colour: RGB | ((row: number) => RGB), q = 1) => {
    const C = Math.max(5, Math.round(n(14) * q)), first = rings[0]!, last = rings[rings.length - 1]!;
    const all: [number, number, number][] = [[first[0], 0, 0], ...(lod === 2 && rings.length > 4 ? rings.filter((_, i) => i % 2 === 0 || i === rings.length - 1) : rings), [last[0], 0, 0]];
    surface(all.map(([y, rx, rz]) => ring(C, (a) => [rx * Math.sin(a), y, rz * Math.cos(a)])), (i) => (typeof colour === 'function' ? colour(Math.max(0, i - 1)) : colour), { inside: [0, (first[0] + last[0]) / 2, 0] });
  };
  /** A point of the head's surface (a soft sphere with a gentle jaw) at radius s head radii. */
  const headPt = (az: number, el: number, s = 1): V => {
    const y = Math.sin(el), low = Math.max(0, -y), c = Math.cos(el);
    return [Math.sin(az) * c * hr * s * 1.03 * (1 - 0.14 * low * low), headY + y * hr * s * 0.97, Math.cos(az) * c * hr * s * 0.98 * (1 - 0.05 * low)];
  };
  const shell = (s: number, e: Edge, colour: RGB) => {
    const R = Math.max(3, n(7)), C = Math.max(7, n(18)), rows: V[][] = [];
    const hem = (a: number) => { const c = Math.cos(a); return c > 0 ? e.side + (e.front - e.side) * smooth01(0.3, 0.8, c) : e.side + (e.back - e.side) * -c; };
    const at = (a: number, u: number, sc: number): V => {
      const end = hem(a), aEnd = end >= 0 ? Math.acos(Math.min(1, end)) : Math.PI / 2 - end, t = u * aEnd;
      const h = t <= Math.PI / 2 ? Math.cos(t) : -(t - Math.PI / 2), low = Math.max(0, -h);
      const w = t <= Math.PI / 2 ? Math.sin(t) : 1 - 0.12 * low * low + (e.flare ?? 0) * low;
      const curl = e.curl && lod < 2 ? 1 + e.curl * Math.sin(a * 6) * Math.sin(u * 9) * Math.min(1, u * 3) : 1;
      return [Math.sin(a) * w * hr * sc * curl * 1.02, headY + h * hr * sc * curl, Math.cos(a) * w * hr * sc * curl];
    };
    for (let i = 0; i <= R; i++) rows.push(ring(C, (a) => at(a, i / R, s)));
    rows.push(ring(C, (a) => at(a, 1, Math.min(s * 0.9, 0.96)))); // tucked back to the head: a rounded edge
    surface(rows, () => colour, { inside: [0, headY - hr * 0.2, 0] });
  };
  const patch = (az: number, el: number, w: number, h: number, colour: RGB, s = 1, bend = 0) => {
    const C = Math.max(5, n(10)), rows: V[][] = [];
    for (const f of lod === 0 ? [0, 0.6, 1] : [0, 1]) rows.push(Array.from({ length: C + 1 }, (_, j) => {
      const a = (j / C) * Math.PI * 2, u = Math.cos(a) * f, v = Math.sin(a) * f, e = el + v * h + bend * u * u;
      return headPt(az + (u * w) / Math.max(0.3, Math.cos(el)), e, s * (1.012 + 0.035 * (1 - f * f)));
    }));
    const c = headPt(az, el, 1);
    surface(rows, () => colour, { out: [c[0], c[1] - headY, c[2]] });
  };
  // the torso: the jacket's outline from the hem up to the neck
  const TORSO: [number, number, number][] = [[0.086, 0.043, 0.037], [0.092, 0.046, 0.039], [0.112, 0.042, 0.035], [0.132, 0.044, 0.036], [0.148, 0.041, 0.033], [0.16, 0.029, 0.026], [0.168, 0.018, 0.018]].map(([y, rx, rz]) => [y!, rx! * gk, rz! * gk]);
  const girthAt = (y: number): [number, number] => {
    let i = 1;
    while (i < TORSO.length - 1 && TORSO[i]![0] < y) i++;
    const p = TORSO[i - 1]!, q = TORSO[i]!, t = Math.min(1, Math.max(0, (y - p[0]) / (q[0] - p[0])));
    return [p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
  };
  const band = (y: number, h: number, colour: RGB, grow = 0.0028) => {
    const at = (yy: number, g: number): [number, number, number] => { const [rx, rz] = girthAt(yy); return [yy, rx + g, rz + g]; };
    lathe([at(y - h, 0), at(y - h * 0.6, grow), at(y + h * 0.6, grow), at(y + h, 0)], colour);
  };
  const skirt = (y0: number, flare: number, colour: RGB) => {
    const [rx, rz] = girthAt(0.108), dy = 0.108 - y0;
    lathe([[y0 + 0.003, rx * flare * 0.9, rz * flare * 0.9], [y0, rx * flare, rz * flare], [y0 + 0.006, rx * flare * 1.02, rz * flare * 1.02], [y0 + dy * 0.55, rx * (1 + (flare - 1) * 0.55), rz * (1 + (flare - 1) * 0.55)], [0.108, rx + 0.001, rz + 0.001], [0.116, rx * 0.8, rz * 0.8]], colour);
  };
  /** A rounded, tapering limb from a to b (radius r0 to r1). */
  const limb = (a: V, c: V, r0: number, r1: number, colour: RGB) => {
    const d: V = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], l = Math.hypot(...d), T: V = [d[0] / l, d[1] / l, d[2] / l];
    // a frame around the limb's axis
    const sl = Math.hypot(T[0], T[1]) || 1, N: V = [T[1] / sl, -T[0] / sl, 0], B: V = [N[1] * T[2], -N[0] * T[2], N[0] * T[1] - N[1] * T[0]];
    const C = Math.max(5, n(8)), rows: V[][] = [];
    const push = (along: number, r: number) => rows.push(ring(C, (t) => [a[0] + T[0] * along + (N[0] * Math.cos(t) + B[0] * Math.sin(t)) * r, a[1] + T[1] * along + (N[1] * Math.cos(t) + B[1] * Math.sin(t)) * r, a[2] + T[2] * along + (N[2] * Math.cos(t) + B[2] * Math.sin(t)) * r]));
    const caps = lod === 0 ? [1, 0.55] : [1];
    for (const u of caps) push(-r0 * Math.sin((u * Math.PI) / 2), r0 * Math.cos((u * Math.PI) / 2));
    push(0, r0); push(l, r1);
    for (const u of [...caps].reverse()) push(l + r1 * Math.sin((u * Math.PI) / 2), r1 * Math.cos((u * Math.PI) / 2));
    surface(rows, () => colour, { inside: [a[0] + d[0] / 2, a[1] + d[1] / 2, a[2] + d[2] / 2] });
  };
  const c: PersonCtx = {
    b, kind, seed, lod, headY, hr, hip, shoulder, child, woman, style: styleOf(kind, seed),
    coat: (m = 1) => mulc(baseCoat, m), skin: (m = 1) => mulc(sk, m), hair: (m = 1) => mulc(hr0, m),
    ell, lathe, shell, patch, band, skirt, girthAt,
  };
  const H = hip * k, rig = (amp: number, piv: number, hold: number) => { b.rig = [amp, piv * k, hold, H]; };
  try {
    // ---- legs and rounded shoes (they swing from the hip)
    const pants = (o.pants ?? ((s) => CLOTH[s % CLOTH.length]!))(seed), shoe = (o.shoes ?? (() => SHOE))(seed);
    for (const sg of [-1, 1]) {
      rig(sg, hip, 0);
      if (lower !== 'robe') limb([sg * 0.021, hip + 0.004, 0], [sg * 0.022, 0.026, 0.001], 0.0185, 0.0145, lower === 'skirt' ? c.skin(0.97) : pants);
      // the shoe: a rounded toe on a flat sole
      const R = Math.max(3, n(6)), C = Math.max(5, n(10));
      surface(Array.from({ length: R + 1 }, (_, i) => { const t = (i / R) * Math.PI, s = Math.sin(t), y = Math.max(0.001, 0.014 - 0.0155 * Math.cos(t)); return ring(C, (a) => [sg * 0.023 + 0.02 * s * Math.sin(a), y, 0.008 + 0.03 * s * Math.cos(a)]); }), () => shoe, { inside: [sg * 0.023, 0.012, 0.008] });
    }
    // ---- hips, torso, hem
    rig(0, 0, 0);
    if (lower === 'robe') {
      const hem = o.hem ?? 0.03, [rx, rz] = girthAt(0.1);
      lathe([[hem + 0.004, rx * 1.18, rz * 1.18], [hem, rx * 1.34, rz * 1.34], [hem + 0.008, rx * 1.36, rz * 1.36], [0.065, rx * 1.14, rz * 1.14], [0.1, rx, rz], ...TORSO.slice(2)], (i) => c.coat(i < 3 ? 0.74 : 1));
    } else {
      if (lower === 'trousers') lathe([[0.07, 0.026 * gk, 0.024 * gk], [0.078, 0.038 * gk, 0.031 * gk], [0.092, 0.041 * gk, 0.035 * gk]], pants);
      lathe(TORSO, (i) => c.coat(i < 1 ? 0.72 : 1));
      if (lower === 'skirt') skirt(0.048, 1.34, c.coat(0.82));
    }
    // ---- arms (swing opposite the legs; the +x arm lifts forward to hold a prop), round hands
    const sleeve = o.sleeve?.(c) ?? c.coat(0.9), hand = o.hands?.(c) ?? c.skin();
    for (const sg of [-1, 1]) {
      rig(-sg * 0.78, shoulder, sg > 0 ? 1 : 0);
      limb([sg * 0.043 * gk, shoulder - 0.002, 0], [sg * (0.062 * gk + 0.002), 0.095, 0.004], 0.0165 * gk, 0.013 * gk, sleeve);
      ell([sg * (0.064 * gk + 0.003), 0.08, 0.006], [0.0135 * gk, 0.015 * gk, 0.0135 * gk], hand, 0.75);
    }
    rig(0, 0, 0);
    // ---- head: a smooth round head with a gentle jaw
    const R = Math.max(5, n(12)), C = Math.max(7, n(18));
    surface(Array.from({ length: R + 1 }, (_, i) => ring(C, (a) => headPt(a, -Math.PI / 2 + (i / R) * Math.PI))), () => c.skin(), { inside: [0, headY, 0] });
    const mode = o.hairMode?.(c) ?? 'show';
    if (lod < 2) {
      for (const sg of [-1, 1]) {
        patch(sg * 0.36, -0.08, 0.1, 0.16, EYE);
        if (lod === 0) {
          patch(sg * 0.33, -0.01, 0.036, 0.048, WHITE, 1.045);
          patch(sg * 0.64, -0.3, 0.14, 0.085, blush);
          if (mode !== 'none') ell(headPt(sg * 1.5, -0.12, 0.99), [hr * 0.1, hr * 0.19, hr * 0.15], c.skin(0.94), 0.6); // ears
        }
      }
      if (lod === 0) {
        patch(0, -0.43, 0.13, 0.03, MOUTH, 1, 0.07); // a smile
        ell(headPt(0, -0.23, 0.99), [hr * 0.095, hr * 0.08, hr * 0.08], c.skin(0.95), 0.55); // a button nose
      }
    } else for (const sg of [-1, 1]) patch(sg * 0.36, -0.06, 0.12, 0.18, EYE);
    // ---- hair: one sculpted shell per style, with buns, tails and curls on top
    if (mode !== 'none') {
      const style = mode === 'show' ? c.style : 0, edge = mode === 'show' ? HAIRLINE[style]! : { front: 0.62, side: 0, back: -0.45 };
      shell(mode === 'show' ? 1.12 : 1.07, edge, c.hair());
      if (mode === 'show') {
        if (style === 1 && lod < 2) ell(headPt(-0.34, 0.66, 1.06), [hr * 0.62, hr * 0.24, hr * 0.34], c.hair(1.08), 0.8); // a swept fringe
        if (style === 3) ell([0, headY + hr * 1.18, -hr * 0.3], [hr * 0.46, hr * 0.4, hr * 0.46], c.hair(0.92));
        if (style === 6) for (const sg of [-1, 1]) { ell([sg * hr * 1.26, headY - hr * 0.14, -hr * 0.12], [hr * 0.33, hr * 0.46, hr * 0.33], c.hair(0.95)); ell([sg * hr * 1.08, headY + hr * 0.18, -hr * 0.1], [hr * 0.14, hr * 0.14, hr * 0.14], c.coat(), 0.6); }
        if (style === 7) { ell([0, headY + hr * 0.42, -hr * 1.14], [hr * 0.2, hr * 0.2, hr * 0.2], c.coat(), 0.6); limb([0, headY + hr * 0.36, -hr * 1.3], [0, headY - hr * 0.6, -hr * 1.36], hr * 0.3, hr * 0.12, c.hair(0.95)); }
        if (style === 5) { shell(1.03, { front: 0.62, side: 0.1, back: -0.4 }, c.hair()); patch(0, -0.62, 0.52, 0.24, c.hair(0.94), 1.02); if (lod === 0) patch(0, -0.33, 0.2, 0.055, c.hair(1.06), 1.06, -0.06); } // beard and moustache
      }
    }
    o.dress?.(c);
  } finally { b.xf = xf; b.rig = null; }
}
