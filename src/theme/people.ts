// The shared resident model (R14): a chunky, rounded little person about 0.26 tall (before the 1.3 scale), built in parts that the figure shader animates through the `aRig` attribute of the Builder:
// legs swing from the hip (feet stay planted because the whole body dips as the legs spread), arms swing opposite the legs, the right arm lifts forward to hold a prop. Every world dresses the same body with an `Outfit`.
// Colours: the coat is the resident's body colour marker (magenta), skin and hair are markers too (cyan and yellow) that the shader swaps per resident; when the caller passes a real coat colour (a static figure such
// as a rower) the real skin and hair of the seed are baked instead.
import { Builder, RGB, V, blob, circleSec, col, mulc, sweep } from './geo';
import type { PersonKind } from './types';

export const SKIN_MARK: RGB = [0, 1, 1], HAIR_MARK: RGB = [1, 1, 0];
/** Default hair colours (hex) when a theme names none: black, dark brown, brown, auburn, blond, grey. */
export const HAIRS = [0x2b2530, 0x3f2a22, 0x6a4430, 0xa8532e, 0xd9b062, 0xc9c4bc];
const STATIC_SKIN = [col(0xf2c9a5), col(0xdfaa84), col(0xb98060), col(0x8a5a44)], STATIC_HAIR = HAIRS.map(col);

export interface PersonCtx {
  b: Builder; kind: PersonKind; seed: number; lod: number; sides: number;
  /** Shaded colour of the coat (marker), skin (marker) and hair (marker). */
  coat: (k?: number) => RGB; skin: (k?: number) => RGB; hair: (k?: number) => RGB;
  /** Unscaled frame: the head centre and radius, the hip height, the shoulder height, the man/woman/child flags. */
  headY: number; hr: number; hip: number; shoulder: number; child: boolean; woman: boolean;
  /** Hair style: 0 crop, 1 fringe, 2 long, 3 bun, 4 bob, 5 beard, 6 pigtails. */
  style: number;
  /** A soft ellipsoid at c (radii r) with rows/cols picked for the detail level. */
  ell: (c: V, r: V, colour: (i: number, j: number) => RGB, q?: number) => void;
  /** A swept tube along the path with the person's detail level. */
  tube: (path: V[], rad: number, colour: (t: number) => RGB, scale?: (t: number) => number, o?: { up?: V; ring?: number }) => void;
}

export interface Outfit {
  /** What covers the legs: trousers (default), a short skirt over visible legs, a long robe to the hem height `hem`. */
  lower?: 'trousers' | 'skirt' | 'robe';
  hem?: number;
  /** Trousers, sleeves and shoes colours (default: dark cloth, the coat, dark brown). */
  pants?: (seed: number) => RGB; sleeve?: (c: PersonCtx) => RGB; shoes?: (seed: number) => RGB;
  /** 'show' draws the hair of the style, 'cap' only a close cap of it (under a hat), 'none' none (a helmet or hood covers it). */
  hairMode?: (c: PersonCtx) => 'show' | 'cap' | 'none';
  /** Clothes and hats on top of the body (collars, belts, packs, hats). Runs at every detail level; check `c.lod`. */
  dress?: (c: PersonCtx) => void;
  /** A helmet or mask replaces the bare face: skip the eyes and mouth. */
  faceless?: boolean;
  /** The torso's cross-section radius across and front-back (default 0.05, 0.04). */
  girth?: [number, number];
}

const DARK = col(0x2b2530), MOUTH = col(0x8a4a44), WHITE = col(0xfaf6ee), SHOE = col(0x3a2e2a), CLOTH = [col(0x3f4a6b), col(0x5a4a3e), col(0x4b5d4a), col(0x6b6a72)];

/** The hair style of a variant (seed). */
const styleOf = (kind: PersonKind, seed: number) => (kind === 'dress' ? [2, 3, 4, 3, 2, 4][seed % 6]! : kind === 'kid' ? 6 : [0, 1, 0, 1, 5, 0, 5][seed % 7]!);

export function buildPerson(b: Builder, kind: PersonKind, x: number, z: number, yaw: number, lod: number, seed = 1, coatCol?: RGB, o: Outfit = {}): void {
  const xf = b.xf, cs = Math.cos(yaw), sn = Math.sin(yaw), k = (kind === 'kid' ? 0.74 : 1) * 1.3;
  b.xf = (p) => xf([(p[0] * cs + p[2] * sn) * k + x, p[1] * k, (-p[0] * sn + p[2] * cs) * k + z]);
  const live = !!coatCol && coatCol[1] < 0.01 && Math.abs(coatCol[0] - coatCol[2]) < 0.01 && coatCol[0] > 0.15;
  const baseCoat = coatCol ?? col(0x5b83c7), sk = live ? SKIN_MARK : STATIC_SKIN[seed % STATIC_SKIN.length]!, hr0 = live ? HAIR_MARK : STATIC_HAIR[seed % STATIC_HAIR.length]!;
  const child = kind === 'kid', woman = kind === 'dress', hip = 0.092, shoulder = 0.155, headY = child ? 0.222 : 0.214, hr = child ? 0.056 : 0.05;
  const sides = lod === 0 ? 10 : lod === 1 ? 7 : 5, q = lod === 0 ? 1 : lod === 1 ? 0.6 : 0.4;
  const c: PersonCtx = {
    b, kind, seed, lod, sides, headY, hr, hip, shoulder, child, woman, style: styleOf(kind, seed),
    coat: (m = 1) => mulc(baseCoat, m), skin: (m = 1) => mulc(sk, m), hair: (m = 1) => mulc(hr0, m),
    ell: (cc, r, colour, qq = 1) => blob(b, cc, r, colour, { rows: Math.max(2, Math.round(5 * q * qq)), cols: Math.max(4, Math.round(9 * q * qq)) }),
    tube: (path, rad, colour, scale, oo = {}) => sweep(b, path, circleSec(rad, oo.ring ?? sides), colour, { up: oo.up ?? [1, 0, 0], round: 0.9, full: true, scale }),
  };
  const H = hip * k, rig = (amp: number, piv: number, hold: number) => { b.rig = [amp, piv * k, hold, H]; };
  const lower = o.lower ?? 'trousers', [gx, gz] = o.girth ?? [0.05, 0.04];
  try {
    rig(0, 0, 0);
    // ---- far: two blobs
    if (lod === 2) {
      c.ell([0, 0.1, 0], [0.052, 0.1, 0.042], () => baseCoat, 0.5);
      c.ell([0, headY, 0], [hr, hr, hr], () => c.skin(), 0.5);
      if (o.hairMode?.(c) !== 'none') c.ell([0, headY + hr * 0.45, -0.004], [hr * 1.06, hr * 0.62, hr * 1.04], () => c.hair(), 0.4);
      o.dress?.(c);
      return;
    }
    // ---- legs, shoes (the legs swing from the hip)
    const pants = (o.pants ?? ((s) => CLOTH[s % CLOTH.length]!))(seed), shoe = (o.shoes ?? (() => SHOE))(seed);
    if (lower !== 'robe') for (const sg of [-1, 1]) {
      rig(sg, hip, 0);
      c.tube([[sg * 0.022, hip + 0.012, 0], [sg * 0.022, 0.05, 0], [sg * 0.022, 0.024, 0.001]], 0.0195, (t) => (lower === 'skirt' ? c.skin(0.96 - 0.06 * t) : mulc(pants, 0.92 + 0.1 * (1 - t))), (t) => 1 - 0.1 * t, { ring: lod ? 6 : 7 });
    }
    for (const sg of [-1, 1]) { rig(sg, hip, 0); c.ell([sg * 0.022, 0.014, 0.011], [0.0215, 0.015, 0.034], (i) => mulc(shoe, 0.8 + 0.2 * (1 - i / 6))); }
    // ---- torso (a soft bell: hips a little narrower than the chest), shoulders
    rig(0, 0, 0);
    const bot = lower === 'robe' ? (o.hem ?? 0.03) : hip - 0.004;
    const flare = (t: number) => (lower === 'robe' ? 1.32 - 0.34 * Math.sqrt(t) - 0.0 : 0.94 + 0.1 * Math.sin(Math.min(1, t * 1.2) * 1.6) - 0.18 * t * t * t);
    sweep(b, [[0, bot, 0], [0, (bot + shoulder + 0.01) / 2, 0], [0, shoulder + 0.012, 0]], circleSec(1, lod === 0 ? 12 : 8).map(([a, bb]) => [a * gx, bb * gz] as [number, number]), (t) => c.coat(0.88 + 0.12 * t), { up: [1, 0, 0], round: 0.85, full: true, scale: flare });
    if (lower === 'skirt') c.tube([[0, 0.044, 0], [0, 0.07, 0], [0, 0.112, 0]], 0.05, (t) => c.coat(0.78 + 0.22 * t), (t) => 1.3 - 0.5 * t, { ring: lod ? 8 : 14 });
    // ---- arms (swing opposite the legs; the +x arm lifts forward to hold a prop), hands
    const sleeve = o.sleeve?.(c) ?? c.coat(0.95);
    for (const sg of [-1, 1]) {
      rig(-sg * 0.78, shoulder, sg > 0 ? 1 : 0);
      c.tube([[sg * 0.058, shoulder, 0], [sg * 0.064, 0.118, 0.003], [sg * 0.063, 0.086, 0.01]], 0.0165, (t) => mulc(sleeve, 0.94 + 0.1 * (1 - t)), (t) => 1 - 0.1 * t, { up: [0, 0, 1], ring: lod ? 6 : 7 });
      if (lod === 0) c.ell([sg * 0.063, 0.071, 0.012], [0.0145, 0.0155, 0.0145], () => c.skin());
    }
    if (lod === 1) for (const sg of [-1, 1]) { rig(-sg * 0.78, shoulder, sg > 0 ? 1 : 0); c.ell([sg * 0.063, 0.074, 0.011], [0.012, 0.012, 0.012], () => c.skin(), 0.8); }
    rig(0, 0, 0);
    c.ell([0, shoulder - 0.002, 0], [gx * 1.04, 0.026, gz * 1.1], () => c.coat(1.0)); // rounded shoulders
    // ---- head
    c.ell([0, headY, 0], [hr, hr * 1.02, hr], () => c.skin(), 1.3);
    if (lod === 0) {
      c.ell([0, headY - hr * 0.78, hr * 0.1], [hr * 0.3, hr * 0.28, hr * 0.3], () => c.skin(0.88), 0.6); // neck
      for (const sg of [-1, 1]) c.ell([sg * hr * 0.98, headY - hr * 0.02, -hr * 0.02], [hr * 0.17, hr * 0.24, hr * 0.14], () => c.skin(0.92), 0.5); // ears
    }
    const mode = o.hairMode?.(c) ?? 'show';
    if (!o.faceless && lod === 0) {
      c.ell([0, headY - hr * 0.1, hr * 0.97], [hr * 0.11, hr * 0.12, hr * 0.12], () => c.skin(0.88), 0.5); // nose
      c.ell([0, headY - hr * 0.42, hr * 0.88], [hr * 0.2, hr * 0.05, hr * 0.08], () => MOUTH, 0.4); // smile
      for (const sg of [-1, 1]) {
        const ex = sg * hr * 0.38, ey = headY + hr * 0.02, ez = Math.sqrt(Math.max(0.01, 1 - 0.38 ** 2 - 0.02 ** 2)) * hr;
        c.ell([ex, ey, ez * 0.96], [hr * 0.115, hr * 0.15, hr * 0.07], () => DARK, 0.5);
        c.ell([ex + sg * -hr * 0.03, ey + hr * 0.06, ez * 1.0], [hr * 0.035, hr * 0.04, hr * 0.03], () => WHITE, 0.3); // a glint
        if (mode !== 'none') c.ell([ex, ey + hr * 0.27, ez * 0.9], [hr * 0.17, hr * 0.045, hr * 0.07], () => c.hair(0.9), 0.4); // brows
      }
    } else if (!o.faceless && lod === 1) for (const sg of [-1, 1]) c.ell([sg * hr * 0.38, headY + hr * 0.02, hr * 0.88], [hr * 0.12, hr * 0.16, hr * 0.1], () => DARK, 0.5);
    // ---- hair
    if (mode !== 'none') {
      const full = mode === 'show', top = headY + hr * 0.56;
      c.ell([0, top, -hr * 0.04], [hr * 1.07, hr * 0.62, hr * 1.06], () => c.hair(), 1.1); // the cap of the hair
      if (full && lod < 2) {
        if (c.style === 1 || c.style === 4) c.ell([0, headY + hr * 0.42, hr * 0.62], [hr * 0.86, hr * 0.26, hr * 0.5], () => c.hair(1.05), 0.7); // a fringe
        if (c.style === 2 || c.style === 4) c.ell([0, headY - hr * (c.style === 2 ? 0.45 : 0.15), -hr * 0.5], [hr * 1.05, hr * (c.style === 2 ? 1.0 : 0.7), hr * 0.66], () => c.hair(0.92), 0.9); // long hair or a bob behind
        if (c.style === 3) { c.ell([0, headY + hr * 1.12, -hr * 0.3], [hr * 0.4, hr * 0.36, hr * 0.4], () => c.hair(0.95), 0.6); c.ell([0, headY - hr * 0.15, -hr * 0.55], [hr * 1.0, hr * 0.55, hr * 0.6], () => c.hair(0.9), 0.7); } // a bun
        if (c.style === 6) for (const sg of [-1, 1]) c.ell([sg * hr * 1.05, headY - hr * 0.4, -hr * 0.12], [hr * 0.3, hr * 0.5, hr * 0.3], () => c.hair(0.95), 0.6); // pigtails
        if (c.style === 5) { c.ell([0, headY - hr * 0.5, hr * 0.5], [hr * 0.7, hr * 0.5, hr * 0.5], () => c.hair(0.94), 0.8); c.ell([0, headY - hr * 0.3, hr * 0.93], [hr * 0.28, hr * 0.07, hr * 0.14], () => c.hair(1.02), 0.4); } // a beard and moustache
      }
    }
    o.dress?.(c);
  } finally { b.xf = xf; b.rig = null; }
}
