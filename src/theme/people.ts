// The shared resident model (R14, #206): an original toy figure, about 2.6 heads tall, built in code. One lofted body from the hem to the neck (collar, hem and belt are bands of that surface), limbs that are single
// tubes with a bending elbow and knee, mitten hands with a thumb, rounded shoes, a round head with a face. Every world has its own cast of eight `Character`s (theme/<world>/cast.ts): body proportions, hair,
// headgear, clothes, face details and a signature item (hair shapes: theme/hairkit.ts). The proportions are one smooth warp of the finished model, so clothes and items follow the body without gaps. The three
// detail levels are the same shapes with fewer segments, so nothing pops.
// Animation: every vertex carries `aRig` = (part, side, weight of the lower segment, hip height), which the figure shader reads (render/figures.ts). `sit` bakes a seated pose for figures that never move.
// Colours: coat, skin, hair and blush are markers (magenta, cyan, yellow, green) that the shader swaps per resident; when the caller passes a real coat colour (a static figure such as a rower) the real skin and hair of the seed are baked instead.
import type { BufferGeometry } from 'three';
import { Builder, RGB, V, col, mulc } from './geo';
import type { FigureBuilder } from './kits';
import type { PersonKind } from './types';

export const SKIN_MARK: RGB = [0, 1, 1], HAIR_MARK: RGB = [1, 1, 0], BLUSH_MARK: RGB = [0, 1, 0];
/** Blush is the skin colour times this (baked figures and the shader). */
export const BLUSH: RGB = [1, 0.66, 0.66];
/** Skin tones (hex), light to deep, for worlds that name none and for baked figures. */
export const SKINS = [0xfbd7b8, 0xf2c29a, 0xdfa678, 0xc4875a, 0xa06a44, 0x7c4c32, 0x5c3826];
/** Default hair colours (hex) when a theme names none: black, dark brown, chestnut, ginger, blond, auburn. */
export const HAIRS = [0x2b2028, 0x4a2c20, 0x7a4526, 0xc4642c, 0xe8bc5a, 0x8a3a24];
const GREY = col(0xd2cbc4);
/** Every world's cast has this many members (the figure seeds are 1 to this). */
export const CAST_SIZE = 8;

/** Figure parts as the shader knows them (`aRig.x`). PROP: a hand-held thing that follows the right forearm; STILL: a thing on the ground that never moves. */
export const PART = { BODY: 0, LEG: 1, ARM: 2, HEAD: 3, SKIRT: 4, PROP: 5, STILL: 6 } as const;
/** Model heights (before the scale): hip, and the factor from the model frame to the world. */
export const HIP = 0.086, FIGURE_SCALE = 1.4, KID_SCALE = 0.74;

/** Where a head covering (hair, hood, scarf, cap) ends, as heights in head radii at the front, the sides and the back (below 0 it hangs under the head's middle). `flare` widens a hanging hem, `lift` puffs the crown. */
export interface Edge { front: number; side: number; back: number; flare?: number; lift?: number }
/** A band of the body's surface from y0 to y1, `grow` proud of it. */
export type Trim = [y0: number, y1: number, colour: RGB, grow?: number];
/** A ring of a loft: height, half width, half depth, colour, forward offset. */
export type Ring = [y: number, rx: number, rz: number, colour: RGB, z?: number];

export interface PersonCtx {
  b: Builder; kind: PersonKind; seed: number; lod: number;
  /** The coat (marker), skin (marker) and hair (marker; grey on elders), shaded by k. */
  coat: (k?: number) => RGB; skin: (k?: number) => RGB; hair: (k?: number) => RGB;
  /** The head centre and radius, the hem of the body loft, the child/elder flags, the body's girth; `placed`: a baked figure in a scene or vehicle (nothing in the hands, nothing wide or long); `seated`: at a wheel, on a thwart or astride (no tall hats). */
  headY: number; hr: number; hem: number; child: boolean; elder: boolean; girth: number; placed: boolean; seated: boolean;
  /** An ellipsoid that turns with the head wherever it sits (hair knots, curls, buns). */
  knot: (at: V, r: V, colour: RGB, q?: number) => void;
  /** Build parts rigged as a whole to the head, the body, or a hand (-1 left, 1 right: things held swing with that arm; `handAt` is where it is). */
  on: (part: 'head' | 'body' | -1 | 1, build: () => void) => void;
  handAt: (side: -1 | 1) => V;
  /** A smooth ellipsoid at centre c with radii r; `boxy` below 1 squares it off (packs, chest boxes). */
  ell: (c: V, r: V, colour: RGB, q?: number, boxy?: number) => void;
  /** A surface about the upright axis through rings (bottom up), all round or from azimuth a0 to a1 (0 is the front). Parts high up turn with the head. */
  loft: (rings: Ring[], q?: number, a0?: number, a1?: number) => void;
  /** A tube along points with radii and a colour per point (or one colour). */
  tube: (pts: V[], radii: number[], colours: RGB[] | RGB) => void;
  /** A thick shell around the head (radius `scale` head radii) down to the edge: hair, caps, hoods, scarves. */
  shell: (scale: number, edge: Edge, colour: RGB, strands?: boolean) => void;
  /** A closed solid over an outline, bulging to the points `a` and `z` on its two sides: shields, kites, fins, wings, parasols, blades. `colour(j, side)` by outline point. */
  slab: (outline: V[], a: V, z: V, colour: RGB | ((j: number, side: number) => RGB)) => void;
  /** A soft oval decal on the head (or on a shell of `scale`): azimuth from the front, elevation, half width and height (head radii). `bend` curves it (a smile). */
  patch: (az: number, el: number, w: number, h: number, colour: RGB, scale?: number, bend?: number) => void;
  /** A round plate on a sphere of `s` head radii about the head (visors, masks, goggles): azimuth, elevation, half width and height (radians). */
  disc: (az: number, el: number, w: number, h: number, colour: RGB, s: number) => void;
  /** A roll round the body or neck at height y: half height h, standing t proud (collars, scarves, fur). */
  roll: (y: number, h: number, t: number, colour: RGB, rx?: number, rz?: number) => void;
  /** A point on the head at azimuth and elevation, `s` head radii out. */
  headPt: (az: number, el: number, s?: number) => V;
  /** The body's half width and half depth at height y. */
  girthAt: (y: number) => [number, number];
  /** A cloak hanging from the shoulders down the back to y0. */
  cape: (y0: number, colour: RGB, flare?: number) => void;
  /** An apron down the front from y1 to y0. */
  apron: (y0: number, y1: number, colour: RGB) => void;
  /** A brimmed hat: crown of radius `crown` head radii and height `high`, brim of radius `brim`, sitting at `at` head radii above the head's middle. */
  hat: (crown: number, high: number, brim: number, at: number, colour: RGB, band?: RGB) => void;
}

export interface Outfit {
  /** What covers the legs: trousers (default), a skirt over visible legs, a long robe. */
  lower?: 'trousers' | 'skirt' | 'robe';
  /** The hem height of the body loft (a tunic or coat over trousers; the robe's or skirt's end). */
  hem?: (c: PersonCtx) => number;
  /** How far the hem flares. */
  flare?: number;
  /** Colours: the top (default the coat), trousers, sleeves, shoes, hands. */
  top?: (c: PersonCtx) => RGB; pants?: (c: PersonCtx) => RGB; sleeve?: (c: PersonCtx) => RGB; shoes?: (c: PersonCtx) => RGB; hands?: (c: PersonCtx) => RGB;
  /** Short sleeves show the forearm. */
  short?: (c: PersonCtx) => boolean;
  /** Bands of the sleeves (cuffs, stripes) and of the trouser legs (boot tops), as fractions 0 (root) to 2 (end; 1 is the joint). */
  armBands?: (c: PersonCtx) => [number, number, RGB][];
  legBands?: (c: PersonCtx) => [number, number, RGB][];
  /** Width of the sleeve's end (robes and gowns hang wide). */
  cuffWidth?: number;
  /** Bands of the body: collar, hem, belt, stripes. */
  trims?: (c: PersonCtx) => Trim[];
  /** The hair (theme/hairkit.ts); absent: none shows (bald, or a hood, veil or helmet covers the head). */
  hair?: (c: PersonCtx) => void;
  /** No face (a full visor). */
  noFace?: boolean;
  /** A raised wooden sole under each shoe (clogs). */
  clogs?: RGB;
  /** Girth factor (suits are bulkier). */
  girth?: number;
  /** Shoe length factor (flippers). */
  shoeLen?: number;
  /** Hats, hoods, packs, aprons, cloaks, items. Runs at every detail level; check `c.lod`. */
  dress?: (c: PersonCtx) => void;
}

/** Body proportions, each a factor of the plain figure (default 1; `belly` is how far it stands out, model units, default 0). */
export interface Build { leg?: number; torso?: number; width?: number; shoulders?: number; hips?: number; belly?: number; head?: number; stoop?: number }
export interface Face {
  beard?: 'full' | 'long' | 'goatee' | 'moustache' | 'stubble';
  /** Default: the hair colour. */
  beardColour?: RGB;
  brows?: 'thick' | 'thin' | 'none';
  /** Frame colour. */
  glasses?: RGB;
  freckles?: true; wrinkles?: true;
  ears?: true;
}
/** One member of a world's cast. */
export interface Character extends Outfit {
  name: string;
  kind: PersonKind;
  elder?: true;
  build?: Build;
  face?: Face;
  /** A fixed hair colour (default: the resident's own; elders grey). */
  hairColour?: RGB;
  /** Work site kinds this one staffs (theme/<world>/sites.ts). */
  jobs?: readonly string[];
  /** Extra height of the headgear over a plain head, model units (umbrellas open above it). */
  tall?: number;
}

/** The character a resident of figure seed `seed` (1 to the cast's size) is; children and grown-ups are never swapped for one another. */
export function castMember(cast: readonly Character[], seed: number, kind: PersonKind): Character {
  const n = Math.abs(seed - 1) % cast.length, c = cast[n]!;
  if ((c.kind === 'kid') === (kind === 'kid')) return c;
  const same = cast.filter((e) => (e.kind === 'kid') === (kind === 'kid'));
  return same[n % same.length] ?? c;
}
/** A world's figure builder from its cast; `coat` for baked figures that pass none. */
export const castFigure = (cast: readonly Character[], coat: RGB): FigureBuilder => (b, kind, x, z, yaw, lod, seed = 1, coatCol, sit) =>
  buildPerson(b, kind, x, z, yaw, lod, seed, coatCol ?? coat, castMember(cast, seed, kind), sit);

const EYE = col(0x2a1a1c), MOUTH = col(0xa0453f), WHITE = col(0xffffff), SHOE = col(0x5e3a28), CLOTH = [col(0x34466e), col(0xd8c6a4), col(0x4a3a34), col(0x6a7a5a)];
const smooth01 = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;


/** The proportions of a character as one smooth map of the plain model (model units, before the scale). */
function warpOf(build: Build, elder: boolean): (p: V) => V {
  const { leg = 1, torso = 1, shoulders = 1, hips = 1, belly = 0, head = 1, stoop = elder ? 0.013 : 0 } = build;
  const bump = (y: number, at: number, w: number) => { const u = (y - at) / w; return Math.abs(u) < 1 ? (1 - u * u) ** 2 : 0; };
  return (p) => {
    let [x, y, z] = p;
    z += smooth01(0.12, 0.215, y) * stoop; // the back rounds, shoulders and head come forward; the legs stay upright
    if (head !== 1) { const s = 1 + (head - 1) * smooth01(0.164, 0.19, y); x *= s; z *= s; y = 0.174 + (y - 0.174) * s; }
    x *= (1 + (shoulders - 1) * bump(p[1], 0.148, 0.035)) * (1 + (hips - 1) * bump(p[1], 0.09, 0.04));
    if (belly) { const k = bump(p[1], 0.11, 0.04) * (1 - smooth01(0.036, 0.056, Math.abs(p[0]))); x *= 1 + belly * 9 * k; if (p[2] > 0) z += belly * k * smooth01(0, 0.02, p[2]); }
    return [x, y < HIP ? y * leg : y < 0.167 ? HIP * leg + (y - HIP) * torso : HIP * leg + (0.167 - HIP) * torso + (y - 0.167), z];
  };
}
const HAND = (side: number, girth: number): V => [side * 0.0635 * (girth * 0.5 + 0.5), 0.078, 0.008];
/** How far a character's right hand is from the plain figure's, in the person's frame: a held thing (an act's prop) moves by this. */
export function handShift(ch: Character): V {
  const g = (ch.girth ?? 1) * (ch.build?.width ?? 1), a = warpOf(ch.build ?? {}, false)(HAND(1, g)), k = (ch.kind === 'kid' ? KID_SCALE : 1) * FIGURE_SCALE;
  return [(a[0] - HAND(1, 1)[0]) * k, (a[1] - HAND(1, 1)[1]) * k, 0];
}
/** A character's neck height and shoulder width as factors of the plain figure's (scarves and umbrellas). */
export function neckScale(ch: Character): [width: number, height: number] {
  return [(ch.build?.width ?? 1) * (ch.girth ?? 1), warpOf(ch.build ?? {}, false)([0, 0.167, 0])[1] / 0.167];
}

/** A baked pose for figures that never move: on a bench or a thwart, astride an animal, or caught mid-step. */
export type Seat = false | 'stand' | 'sit' | 'astride' | 'stride';

export function buildPerson(b: Builder, kind: PersonKind, x: number, z: number, yaw: number, lod: number, seed: number, coatCol: RGB, o: Character, sit: Seat = false): void {
  const xf = b.xf, cs = Math.cos(yaw), sn = Math.sin(yaw), child = kind === 'kid';
  const k = (child ? KID_SCALE : 1) * FIGURE_SCALE, elder = !!o.elder, build = o.build ?? {}, gk = (o.girth ?? 1) * (build.width ?? 1), leg = build.leg ?? 1;
  const live = coatCol[1] < 0.01 && Math.abs(coatCol[0] - coatCol[2]) < 0.01 && coatCol[0] > 0.15;
  const baseCoat = coatCol, sk = live ? SKIN_MARK : col(SKINS[(seed * 3) % SKINS.length]!), hr0 = o.hairColour ?? (elder ? GREY : live ? HAIR_MARK : col(HAIRS[seed % HAIRS.length]!));
  const blush: RGB = live ? BLUSH_MARK : [sk[0] * BLUSH[0], sk[1] * BLUSH[1], sk[2] * BLUSH[2]];
  const hr = child ? 0.058 : 0.052, headY = child ? 0.214 : 0.218;
  const lower = o.lower ?? 'trousers', H = HIP * k * leg, warp = warpOf(build, elder);
  // (a seated figure has its thighs forward and its hips at the plain figure's height, so it sits on the seat whatever its legs)
  const lift = sit === 'sit' || sit === 'astride' ? HIP * (1 - leg) : 0;
  b.xf = (p) => { const q = warp(p); return xf([(q[0] * cs + q[2] * sn) * k + x, (q[1] + lift) * k, (-q[0] * sn + q[2] * cs) * k + z]); };
  const prevRig = b.rig;
  const n = (full: number) => Math.max(4, Math.round(full * [1, 0.56, 0.38][lod]!));
  let part = 0;
  const surface = (rows: V[][], colour: (i: number, j: number) => RGB, opt: { inside?: V; out?: V; open?: boolean }) => b.add(rows, (i, j) => colour(i, j), { wrapJ: !opt.out && !opt.open, group: `h${part++}`, ...opt });
  const ring = (cols: number, f: (a: number) => V) => Array.from({ length: cols }, (_, j) => f((j / cols) * TAU));
  const rigged = (id: number, side: number, low: (p: V) => number) => { b.rig = (p) => [id, side, low(p), H]; };
  const none = () => 0;
  /** Parts high up turn with the head (unless built `on` something). */
  let holding: 'head' | 'body' | -1 | 1 | null = null;
  const place = (y: number) => (typeof holding === 'number' ? rigged(PART.ARM, holding, () => 1) : rigged(holding === 'head' || (holding === null && y > 0.172) ? PART.HEAD : PART.BODY, 0, none));
  /** A seated figure's legs: thighs forward, shins down, the hips on the seat; astride, the legs hang down both flanks (baked). */
  const seat = (p: V, low: number): V => {
    if (!sit || sit === 'stand') return p;
    if (sit === 'stride') { const a = Math.sign(p[0]) * 0.38, yy = p[1] - HIP; return [p[0], HIP + yy * Math.cos(a) - p[2] * Math.sin(a) + (1 - Math.cos(a)) * HIP, yy * Math.sin(a) + p[2] * Math.cos(a)]; }
    const knee = HIP * 0.56, rot = (q: V, a: number, y0: number, z0: number): V => { const yy = q[1] - y0, zz = q[2] - z0; return [q[0], y0 + yy * Math.cos(a) - zz * Math.sin(a), z0 + yy * Math.sin(a) + zz * Math.cos(a)]; };
    const astride = sit === 'astride', q = rot(rot(p, (astride ? 0.7 : 1.35) * low, knee, 0), astride ? -0.8 : -1.45, HIP, 0);
    return astride ? [q[0] + Math.sign(q[0]) * Math.max(0, HIP - p[1]) * 0.8, q[1], q[2]] : q;
  };

  /** Small things take fewer segments, and specks are left out further away. */
  const fine = (size: number) => (size > 0.018 ? 1 : size > 0.009 ? 0.72 : 0.55);
  const speck = (size: number) => lod > 0 && size < (lod === 1 ? 0.0045 : 0.0105);
  const ell = (c: V, r: V, colour: RGB, q = 1, boxy = 1) => {
    const size = Math.max(...r);
    if (speck(size)) return;
    q *= fine(size);
    const R = Math.max(3, Math.round(n(8) * q)), C = Math.max(4, Math.round(n(12) * q)), sq = (v: number) => (boxy === 1 ? v : Math.sign(v) * Math.abs(v) ** boxy);
    place(c[1]);
    surface(Array.from({ length: R + 1 }, (_, i) => { const t = (i / R) * Math.PI, s = sq(Math.sin(t)), y = c[1] - r[1] * sq(Math.cos(t)); return ring(C, (a) => [c[0] + r[0] * s * sq(Math.sin(a)), y, c[2] + r[2] * s * sq(Math.cos(a))]); }), () => colour, { inside: c });
  };
  const sheet = (rings: Ring[], q = 1, a0 = 0, a1 = TAU) => {
    const closed = a1 - a0 >= TAU - 1e-3, C = Math.max(closed ? 6 : 3, Math.round(n(16) * q * Math.max(0.35, (a1 - a0) / TAU)));
    const rows = rings.map(([y, rx, rz, , zz]) => Array.from({ length: closed ? C : C + 1 }, (_, j): V => { const a = a0 + ((a1 - a0) * j) / C; return [rx * Math.sin(a), y, rz * Math.cos(a) + (zz ?? 0)]; }));
    const mid = (rings[0]![0] + rings[rings.length - 1]![0]) / 2;
    surface(rows, (i) => rings[i]![3], closed ? { inside: [0, mid, 0] } : { inside: [0, mid, 0], open: true });
  };
  const loft = (rings: Ring[], q = 1, a0 = 0, a1 = TAU) => { place((rings[0]![0] + rings[rings.length - 1]![0]) / 2); sheet(rings, q, a0, a1); };
  const pipe = (pts: V[], radii: number[], colours: RGB[]) => {
    const thick = Math.max(...radii);
    const C = lod === 2 ? (thick < 0.0075 ? 3 : 4) : thick < 0.0075 ? [5, 4][lod]! : Math.max(5, n(9)), rows: V[][] = [], cols: RGB[] = [];
    /** The tube's direction at point i, from the nearest distinct neighbours (band edges repeat a point). */
    const dir = (i: number): V => { const far = (step: number) => { let j = i; while (pts[j + step] && pts[j]!.every((v, d) => v === pts[i]![d])) j += step; return pts[j]!; }; const a = far(-1), c = far(1), l = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) || 1; return [(c[0] - a[0]) / l, (c[1] - a[1]) / l, (c[2] - a[2]) / l]; };
    const push = (i: number, along: number, r: number) => {
      const T = dir(i), sl = Math.hypot(T[0], T[1]) || 1, N: V = [T[1] / sl, -T[0] / sl, 0], B: V = [N[1] * T[2], -N[0] * T[2], N[0] * T[1] - N[1] * T[0]], p = pts[i]!;
      rows.push(ring(C, (t) => [p[0] + T[0] * along + (N[0] * Math.cos(t) + B[0] * Math.sin(t)) * r, p[1] + T[1] * along + (N[1] * Math.cos(t) + B[1] * Math.sin(t)) * r, p[2] + T[2] * along + (N[2] * Math.cos(t) + B[2] * Math.sin(t)) * r]));
      cols.push(colours[i]!);
    };
    const last = pts.length - 1, caps = lod === 0 && thick >= 0.0075 ? [1, 0.55] : [1];
    for (const u of caps) push(0, -radii[0]! * Math.sin((u * Math.PI) / 2), radii[0]! * Math.cos((u * Math.PI) / 2));
    for (let i = 0; i <= last; i++) push(i, 0, radii[i]!);
    for (const u of [...caps].reverse()) push(last, radii[last]! * Math.sin((u * Math.PI) / 2), radii[last]! * Math.cos((u * Math.PI) / 2));
    const m = pts[Math.floor(pts.length / 2)]!;
    surface(rows, (i) => cols[i]!, { inside: [m[0], m[1], m[2]] });
  };
  const tube = (pts: V[], radii: number[], colours: RGB[] | RGB) => { place(pts[Math.floor(pts.length / 2)]![1]); pipe(pts, radii, typeof colours[0] === 'number' ? pts.map(() => colours as RGB) : (colours as RGB[])); };
  /** A point of the head's surface (a soft sphere with a gentle jaw) at radius s head radii. */
  const headPt = (az: number, el: number, s = 1): V => {
    const y = Math.sin(el), low = Math.max(0, -y), c = Math.cos(el);
    return [Math.sin(az) * c * hr * s * 1.02 * (1 - 0.12 * low * low), headY + y * hr * s, Math.cos(az) * c * hr * s * 0.96 * (1 - 0.04 * low)];
  };
  const shell = (s: number, e: Edge, colour: RGB, strands = false) => {
    const R = Math.max(3, n(7)), C = Math.max(8, n(20)), rows: V[][] = [];
    const hemAt = (a: number) => { const c = Math.cos(a); return c > 0 ? e.side + (e.front - e.side) * smooth01(0.35, 0.82, c) : e.side + (e.back - e.side) * -c; };
    const at = (a: number, u: number, sc: number): V => {
      const end = hemAt(a), aEnd = end >= 0 ? Math.acos(Math.min(1, end)) : Math.PI / 2 - end, t = u * aEnd;
      const h = t <= Math.PI / 2 ? Math.cos(t) : -(t - Math.PI / 2), low = Math.max(0, -h);
      const w = t <= Math.PI / 2 ? Math.sin(t) : 1 - 0.1 * low * low + (e.flare ?? 0) * low;
      const puff = 1 + (e.lift ?? 0) * Math.max(0, h) * (1 + 0.5 * Math.max(0, Math.cos(a)));
      return [Math.sin(a) * w * hr * sc * puff * 1.02, headY + h * hr * sc * puff, Math.cos(a) * w * hr * sc * puff * 0.98];
    };
    for (let i = 0; i <= R; i++) rows.push(ring(C, (a) => at(a, i / R, s)));
    // a rounded, thick edge that turns back into the head
    rows.push(ring(C, (a) => { const p = at(a, 1, s * 0.96); return [p[0], p[1] - hr * 0.05, p[2]]; }));
    if (lod < 2) rows.push(ring(C, (a) => at(a, 0.93, Math.min(s * 0.86, 0.95))));
    rigged(PART.HEAD, 0, none);
    // hair catches the light in soft locks, lighter on the crown
    surface(rows, strands && lod < 2 ? (i, j) => mulc(colour, (j % 2 ? 0.93 : 1.05) * (i < 3 ? 1.1 : 1)) : () => colour, { inside: [0, headY - hr * 0.2, 0] });
  };
  const patch = (az: number, el: number, w: number, h: number, colour: RGB, s = 1, bend = 0) => {
    const C = lod === 2 ? 4 : Math.max(6, n(10)), rows: V[][] = [];
    for (const f of lod === 0 ? [0, 0.6, 1] : [0, 1]) rows.push(Array.from({ length: C + 1 }, (_, j) => {
      const a = (j / C) * TAU, u = Math.cos(a) * f, v = Math.sin(a) * f, e = el + v * h + bend * u * u;
      return headPt(az + (u * w) / Math.max(0.3, Math.cos(el)), e, s * (1.014 + 0.035 * (1 - f * f)));
    }));
    const c = headPt(az, el, 1);
    rigged(PART.HEAD, 0, none);
    surface(rows, () => colour, { out: [c[0], c[1] - headY, c[2]] });
  };

  const c = {
    b, kind, seed, lod, headY, hr, child, elder, girth: gk, placed: !!sit, seated: sit === 'sit' || sit === 'astride',
    coat: (m = 1) => mulc(baseCoat, m), skin: (m = 1) => mulc(sk, m), hair: (m = 1) => mulc(hr0, m),
    knot: (at, r, colour, q = 0.8) => { rigged(PART.HEAD, 0, none); surfaceEll(at, r, colour, q); },
    on: (part, fn) => { const was = holding; holding = part; try { fn(); } finally { holding = was; } },
    handAt: (side) => HAND(side, gk),
    ell, loft, tube, shell, patch, headPt,
  } as PersonCtx;
  c.slab = (outline, a, z, colour) => {
    const n2 = outline.length, mid = [0, 1, 2].map((d) => outline.reduce((t, p) => t + p[d]!, 0) / n2) as V;
    place(mid[1]);
    surface([outline.map(() => a), outline, outline.map(() => z)], (i, j) => (typeof colour === 'function' ? colour(j, i) : colour), { inside: mid });
  };
  c.disc = (az, el, w, h, colour, s) => {
    const C = Math.max(8, n(14)), R = hr * s, at = (u: number, v: number, lift: number): V => { const e = el + v, a = az + u / Math.max(0.3, Math.cos(e)); return [Math.sin(a) * Math.cos(e) * R * lift, headY + Math.sin(e) * R * lift, Math.cos(a) * Math.cos(e) * R * lift]; };
    const rows = [0, 0.55, 1].map((f) => Array.from({ length: C + 1 }, (_, j) => { const t = (j / C) * TAU; return at(Math.cos(t) * w * f, Math.sin(t) * h * f, 1.012 + 0.05 * (1 - f * f)); }));
    const m = at(0, 0, 1);
    rigged(PART.HEAD, 0, none);
    surface(rows, () => colour, { out: [m[0], m[1] - headY, m[2]] });
  };
  const hem = o.hem?.(c) ?? (lower === 'robe' ? 0.018 : lower === 'skirt' ? 0.048 : 0.082), flare = o.flare ?? (lower === 'robe' ? 1.45 : lower === 'skirt' ? 1.5 : 1.14);
  c.hem = hem;
  // ---- the body: one outline from the hem to the neck
  const long = hem < 0.072;
  const PROFILE: [number, number, number][] = [
    ...(long ? [[hem, 0.036 * flare, 0.031 * flare], [hem + 0.006, 0.0365 * flare, 0.0315 * flare], [hem + (0.096 - hem) * 0.55, 0.036 * (1 + (flare - 1) * 0.45), 0.031 * (1 + (flare - 1) * 0.45)]] as [number, number, number][]
      : [[hem - 0.004, 0.022, 0.02], [hem + 0.002, 0.034, 0.029]] as [number, number, number][]),
    [0.096, 0.037, 0.031], [0.108, 0.033, 0.027], [0.128, 0.0385, 0.0305], [0.142, 0.043, 0.0315], [0.153, 0.041, 0.029], [0.161, 0.031, 0.025], [0.167, 0.019, 0.018], [0.18, 0.0175, 0.017],
  ];
  for (const r of PROFILE) if (r[0] < 0.17) { r[1] *= gk; r[2] *= gk * (elder ? 1.04 : 1); }
  const girthAt = (y: number): [number, number] => {
    let i = 1;
    while (i < PROFILE.length - 1 && PROFILE[i]![0] < y) i++;
    const p = PROFILE[i - 1]!, q = PROFILE[i]!, t = Math.min(1, Math.max(0, (y - p[0]) / (q[0] - p[0])));
    return [p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
  };
  c.girthAt = girthAt;
  c.roll = (y, h, t, colour, rx, rz) => {
    const [a, d] = girthAt(y), x0 = rx ?? a, z0 = rz ?? d;
    loft([[y - h, x0 * 0.94, z0 * 0.94, mulc(colour, 0.82)], [y - h * 0.6, x0 + t * 0.8, z0 + t * 0.8, colour], [y, x0 + t, z0 + t, colour], [y + h * 0.6, x0 + t * 0.8, z0 + t * 0.8, colour], [y + h, x0 * 0.94, z0 * 0.94, mulc(colour, 1.06)]]);
  };
  const skirtRig = (top = 0.1) => rigged(PART.SKIRT, 0, (p) => Math.min(1, Math.max(0, (top - p[1]) / Math.max(0.01, top - hem))));
  c.cape = (y0, colour, flare = 1.5) => {
    const fl = sit ? Math.min(flare, 1.2) : flare; // (a figure in a scene or vehicle carries nothing wide)
    const at = (y: number, grow: number, m: number): Ring => { const [rx, rz] = girthAt(Math.max(0.1, y)), f = 1 + (fl - 1) * smooth01(0.155, y0, y); return [y, (rx + grow) * f, (rz + grow) * f, mulc(colour, m)]; };
    const rings = [at(y0, 0.004, 0.86), at(y0 + 0.006, 0.0075, 1), at(0.1, 0.009, 0.94), at(0.13, 0.008, 1), at(0.15, 0.008, 1), at(0.163, 0.006, 1), at(0.167, 0.002, 0.9)];
    skirtRig(0.12);
    sheet(rings, 1, Math.PI * 0.48, Math.PI * 1.52);
    // the lining, so the cloak never shows through from the front
    sheet(rings.slice(0, 3).map(([y, rx, rz, cc]): Ring => [y, rx - 0.0025, rz - 0.0025, mulc(cc, 0.7)]).reverse(), 1, Math.PI * 0.48, Math.PI * 1.52);
  };
  c.apron = (y0, y1, colour) => {
    const ys = [y0, y0 + 0.004, (y0 + y1) / 2, y1 - 0.004, y1];
    skirtRig();
    sheet(ys.map((y, i): Ring => { const [rx, rz] = girthAt(y), g = i === 0 || i === 4 ? 0.0012 : 0.0036; return [y, rx + g, rz + g, mulc(colour, i === 0 ? 0.85 : 1)]; }), 1, -0.85, 0.85);
  };
  c.hat = (crown, high, brim, at, colour, band) => {
    const y = headY + hr * at, R = hr * crown, B = hr * brim, C = hr * high, t = hr * 0.09;
    loft([[y, R * 0.96, R * 0.96, mulc(colour, 0.7)], [y - t, B * 0.96, B * 0.96, mulc(colour, 0.82)], [y, B, B, colour], [y + t, B * 0.94, B * 0.94, colour], [y + t * 1.5, R * 1.04, R * 1.04, colour]], 1.15);
    const rows: Ring[] = [[y + t, R, R, band ?? colour], [y + t + C * 0.3, R * 0.99, R * 0.99, band ?? colour], [y + t + C * 0.32, R * 0.98, R * 0.98, colour], [y + t + C * 0.75, R * 0.86, R * 0.86, colour], [y + t + C * 0.96, R * 0.55, R * 0.55, colour], [y + t + C, 0, 0, colour]];
    loft(rows);
  };
  try {
    // ---- legs and shoes
    const pants = (o.pants ?? ((q) => CLOTH[q.seed % CLOTH.length]!))(c), shoe = (o.shoes ?? (() => SHOE))(c), legCol = lower === 'trousers' ? pants : lower === 'skirt' ? c.skin(0.97) : mulc(pants, 0.9);
    const limbStops = (base: [number, RGB][], bands: [number, number, RGB][]) => {
      // ring stations along a limb (0 root, 1 joint, 2 end) with their colours; a band's edges get two rings so it is crisp
      if (lod === 2) { base = base.filter(([t]) => t === 0 || t === 1 || t === 2 || t === 0.82); bands = bands.filter(([a, d]) => d - a > 0.3); } // (far: the same colours, fewer rings)
      const ts = [...new Set([...base.map((e) => e[0]), ...bands.flatMap(([a, d]) => [a, d])])].sort((p, q) => p - q), out: [number, RGB][] = [];
      const at = (t: number) => { for (const [a, d, cc] of bands) if (t > a && t < d) return cc; let cc = base[0]![1]; for (const [u, col1] of base) if (t > u) cc = col1; return cc; };
      for (let i = 0; i < ts.length; i++) {
        const t = ts[i]!, before = at(t - 1e-4), after = at(t + 1e-4);
        if (i > 0) out.push([t, before]);
        if (i === 0 || (i < ts.length - 1 && before !== after)) out.push([t, after]);
      }
      return out;
    };
    const along = (a: V, m: V, e: V, t: number): V => (t <= 1 ? [a[0] + (m[0] - a[0]) * t, a[1] + (m[1] - a[1]) * t, a[2] + (m[2] - a[2]) * t] : [m[0] + (e[0] - m[0]) * (t - 1), m[1] + (e[1] - m[1]) * (t - 1), m[2] + (e[2] - m[2]) * (t - 1)]);
    const lowW = (t: number) => smooth01(0.78, 1.22, t);
    const limb = (id: number, side: number, a: V, m: V, e: V, radius: (t: number) => number, stops: [number, RGB][], bend: (p: V, low: number) => V) => {
      const pts = stops.map(([t]) => bend(along(a, m, e, t), lowW(t)));
      // (the lower-segment weight comes from the vertex height: the limbs hang, so height maps to the station)
      rigged(id, side, (p) => 1 - smooth01(m[1] - 0.011, m[1] + 0.011, p[1]));
      pipe(pts, stops.map(([t]) => radius(t)), stops.map(([, cc]) => cc));
    };
    const still = (p: V) => p;
    for (const sg of [-1, 1]) {
      const hip: V = [sg * 0.019, HIP + 0.004, 0], knee: V = [sg * 0.021, HIP * 0.56, 0.002], ankle: V = [sg * 0.022, 0.017, 0];
      const thick = 0.9 + 0.1 * gk;
      if (lower !== 'robe' || sit) limb(PART.LEG, sg, hip, knee, ankle, (t) => (t < 1 ? 0.019 - 0.0045 * t : 0.0145 - 0.0035 * (t - 1)) * thick, limbStops([[0, legCol], [0.5, legCol], [0.82, legCol], [1, legCol], [1.18, legCol], [1.55, legCol], [2, legCol]], o.legBands?.(c) ?? []), seat);
      else limb(PART.LEG, sg, hip, knee, ankle, () => 0.0105, [[0, legCol], [1, legCol], [2, legCol]], still);
      const sole = seat([sg * 0.023, 0.012, 0.008], 1), R = Math.max(3, n(6)), C = Math.max(6, n(10)), len = o.shoeLen ?? 1;
      rigged(PART.LEG, sg, () => 1);
      if (o.clogs) { const w0 = 0.017, clog = o.clogs; surface([0, 0.001, 0.007, 0.008].map((y, i) => ring(C, (q) => { const g = i === 0 || i === 3 ? 0.82 : 1; return [sole[0] + w0 * g * Math.sin(q), sole[1] - 0.012 + y, sole[2] + 0.028 * g * Math.cos(q) * len]; })), () => clog, { inside: [sole[0], sole[1] - 0.008, sole[2]] }); }
      surface(Array.from({ length: R + 1 }, (_, i) => { const t = (i / R) * Math.PI, s = Math.sin(t) ** 0.8, y = sole[1] - Math.min(0.011, 0.0145 * Math.cos(t)); return ring(C, (q) => [sole[0] + 0.0175 * s * Math.sin(q), y, sole[2] + 0.029 * s * Math.cos(q) * len + 0.012 * (len - 1)]); }), (i) => (i < 2 ? mulc(shoe, 0.6) : shoe), { inside: sole });
    }
    // ---- the body loft with its bands
    {
      const top = (o.top ?? (() => c.coat()))(c), trims = o.trims?.(c) ?? [], under = lower === 'trousers' && !long ? pants : top;
      const base = (y: number) => (y > 0.1675 ? c.skin(0.92) : y < 0.092 && !long ? under : top);
      const bandAt = (y: number) => { let out: Trim | undefined; for (const t of trims) if (y > t[0] && y < t[1]) out = t; return out; };
      const keep = lod === 2 ? PROFILE.filter((r, i) => i === 0 || r[0] === 0.096 || r[0] === 0.128 || r[0] === 0.153 || r[0] >= 0.167 || (long && i < 2)) : PROFILE;
      const cut = [...new Set([...keep.map((r) => r[0]), 0.092, 0.1675, ...trims.flatMap((t) => [t[0], t[1]])])].filter((y) => y >= PROFILE[0]![0] && y <= 0.18).sort((p, q) => p - q);
      const rings: Ring[] = [[PROFILE[0]![0], 0, 0, mulc(under, 0.6)]];
      for (let i = 0; i + 1 < cut.length; i++) {
        const y0 = cut[i]!, y1 = cut[i + 1]!, t = bandAt((y0 + y1) / 2), cc = t?.[2] ?? base((y0 + y1) / 2), g = t?.[3] ?? 0;
        for (const y of [y0, y1]) { const [rx, rz] = girthAt(y), next: Ring = [y, rx + g, rz + g, cc], p = rings[rings.length - 1]!; if (p[0] !== next[0] || p[1] !== next[1] || p[3] !== next[3]) rings.push(next); }
      }
      rings.push([0.182, 0, 0, c.skin(0.92)]);
      if (long) skirtRig(); else rigged(PART.BODY, 0, none);
      sheet(rings);
    }
    // ---- arms and mitten hands (swing opposite the legs; the +x arm lifts to hold a prop)
    const sleeve = (o.sleeve ?? (() => (o.top ?? (() => c.coat()))(c)))(c), hand = (o.hands ?? (() => c.skin()))(c), shortS = !!o.short?.(c), cuff = o.cuffWidth ?? 1;
    for (const sg of [-1, 1]) {
      const w = gk * 0.5 + 0.5, root: V = [sg * 0.038 * w, 0.147, 0], elbow: V = [sg * 0.056 * w, 0.117, -0.001], wrist: V = [sg * 0.062 * w, 0.09, 0.006];
      const bare = c.skin(0.98), lowc = shortS ? bare : sleeve;
      const stops = limbStops([[0, sleeve], [0.45, sleeve], [0.82, shortS ? bare : sleeve], [1, lowc], [1.18, lowc], [1.55, lowc], [2, lowc]], o.armBands?.(c) ?? []);
      limb(PART.ARM, sg, root, elbow, wrist, (t) => (t < 1 ? 0.0155 - 0.0035 * t : 0.012 + (0.0095 * cuff - 0.012) * (t - 1)) * w, stops, still);
      rigged(PART.ARM, sg, () => 1);
      const at: V = [sg * 0.0635 * w, 0.078, 0.008];
      surfaceEll(at, [0.0105, 0.0135, 0.0118], hand, 0.85);
      if (lod < 2) surfaceEll([at[0] - sg * 0.0065, at[1] + 0.003, at[2] + 0.0095], [0.0052, 0.0078, 0.0055], hand, 0.55);
    }
    // ---- head
    const R = Math.max(5, n(12)), C = Math.max(8, n(18));
    rigged(PART.HEAD, 0, none);
    surface(Array.from({ length: R + 1 }, (_, i) => ring(C, (a) => headPt(a, -Math.PI / 2 + (i / R) * Math.PI))), () => c.skin(), { inside: [0, headY, 0] });
    const f = o.face ?? {}, beard = f.beard, beardC = f.beardColour ?? c.hair(0.97);
    if (!o.noFace) {
      if (lod < 2) {
        for (const sg of [-1, 1]) {
          patch(sg * 0.37, -0.08, 0.105, 0.155, EYE);
          if (lod === 0) {
            patch(sg * 0.34, -0.015, 0.038, 0.048, WHITE, 1.05);
            patch(sg * 0.66, -0.3, 0.14, 0.085, blush);
            if (f.freckles) for (const [du, dv] of [[-0.09, 0.02], [0.02, -0.04], [0.11, 0.03]]) patch(sg * (0.58 + du!), -0.25 + dv!, 0.026, 0.024, c.skin(0.66), 1.035);
            if (f.wrinkles) { patch(sg * 0.38, -0.32, 0.12, 0.014, c.skin(0.74), 1.03, 0.03); patch(sg * 0.2, 0.42, 0.13, 0.012, c.skin(0.78), 1.02, -0.02); }
          }
          if (f.brows !== 'none' && (lod === 0 || f.brows === 'thick')) patch(sg * 0.37, 0.19, f.brows === 'thick' ? 0.19 : 0.15, f.brows === 'thick' ? 0.06 : f.brows === 'thin' ? 0.02 : 0.032, c.hair(0.75), 1.03, -0.035);
          if (f.ears && lod === 0) ell(headPt(sg * 1.55, -0.12, 0.99), [hr * 0.12, hr * 0.2, hr * 0.15], c.skin(0.94), 0.6);
          if (f.glasses) c.on('head', () => {
            const ring1 = Array.from({ length: lod ? 7 : 11 }, (_, i) => headPt(sg * 0.38 + Math.cos((i / (lod ? 6 : 10)) * TAU) * 0.25, -0.07 + Math.sin((i / (lod ? 6 : 10)) * TAU) * 0.23, 1.1));
            tube(ring1, ring1.map(() => hr * 0.038), f.glasses!);
            if (lod === 0) { tube([headPt(sg * 0.13, -0.04, 1.11), headPt(0, -0.02, 1.13)], [hr * 0.035, hr * 0.035], f.glasses!); tube([headPt(sg * 0.63, -0.05, 1.1), headPt(sg * 1.1, -0.03, 1.12), headPt(sg * 1.5, -0.08, 1.04)], [hr * 0.035, hr * 0.035, hr * 0.035], f.glasses!); }
          });
        }
        if (!beard || beard === 'stubble') patch(0, -0.47, 0.14, 0.032, MOUTH, 1.02, 0.075); // a smile
        if (lod === 0) { rigged(PART.HEAD, 0, none); ell(headPt(0, -0.24, 1.02), [hr * 0.13, hr * 0.11, hr * 0.15], c.skin(0.95), 0.6); } // a button nose
      } else for (const sg of [-1, 1]) patch(sg * 0.37, -0.07, 0.13, 0.18, EYE);
      if (beard === 'stubble') { if (lod < 2) patch(0, -0.7, 0.62, 0.22, mulc(beardC, 1.25), 1.0, 0.2); }
      else if (beard) {
        if (beard === 'full' || beard === 'long') {
          c.on('head', () => ell(headPt(0, -0.82, 0.82), [hr * 0.72, hr * 0.42, hr * 0.46], beardC, 0.9));
          patch(0, -0.66, 0.92, 0.3, beardC, 1.06, 0.3);
          if (beard === 'long') c.on('head', () => tube([headPt(0, -0.85, 0.95), [0, headY - hr * 1.5, hr * 0.95], [0, headY - hr * 2.25, hr * 0.86]], [hr * 0.44, hr * 0.32, hr * 0.06], beardC));
        }
        if (beard === 'goatee') c.on('head', () => ell(headPt(0, -0.8, 1.0), [hr * 0.24, hr * 0.3, hr * 0.2], beardC, 0.8));
        if (beard !== 'goatee' || lod < 2) for (const sg of [-1, 1]) c.on('head', () => tube([headPt(0, -0.4, 1.1), headPt(sg * 0.22, -0.43, 1.11), headPt(sg * 0.42, -0.52, 1.07)], [hr * 0.085, hr * 0.095, hr * 0.03], beardC));
      }
    }
    o.hair?.(c);
    o.dress?.(c);
  } finally { b.xf = xf; b.rig = prevRig; }

  /** An ellipsoid that keeps the current rig (hands, hair knots). */
  function surfaceEll(at: V, r: V, colour: RGB, q = 1) {
    q *= fine(Math.max(...r));
    const R = Math.max(3, Math.round(n(8) * q)), C = Math.max(4, Math.round(n(12) * q));
    surface(Array.from({ length: R + 1 }, (_, i) => { const t = (i / R) * Math.PI, s = Math.sin(t), y = at[1] - r[1] * Math.cos(t); return ring(C, (a) => [at[0] + r[0] * s * Math.sin(a), y, at[2] + r[2] * s * Math.cos(a)]); }), () => colour, { inside: at });
  }
}

/** The height of a seated figure's underside above its feet's standing height (model units times the scale). */
export const SEAT_H = HIP * FIGURE_SCALE - 0.024;

/**
 * A figure that never moves (a rower, a driver, a rider), drawn by a world's own resident builder so it wears what the village wears: at (x, y, z) facing `yaw`, `s` times a walker's size. Always a grown-up.
 * Seated, y is the top of the seat.
 */
export function placeFigure(figure: FigureBuilder, b: Builder, at: { x: number; y: number; z: number; yaw: number; s?: number; seed: number; coat?: RGB; lod?: number; sit?: Seat }): void {
  const xf = b.xf, s = at.s ?? 1, seed = 1 + (Math.abs(at.seed) % CAST_SIZE), y = at.y - (at.sit && at.sit !== 'stride' ? SEAT_H * s : 0);
  b.xf = (p) => xf([p[0] * s + at.x, p[1] * s + y, p[2] * s + at.z]);
  try { figure(b, 'adult', 0, 0, at.yaw, at.lod ?? 1, seed, at.coat, at.sit || 'stand'); } finally { b.xf = xf; }
}

/** The same figure as a plain geometry (position, normal, colour) to merge into a baked model. */
export function figureGeometry(figure: FigureBuilder, at: Parameters<typeof placeFigure>[2]): BufferGeometry {
  const b = new Builder();
  placeFigure(figure, b, { lod: 2, ...at }); // (boats out on the water: the far figure)
  const g = b.geometry(), out = g.toNonIndexed();
  out.deleteAttribute('aRig'); g.dispose();
  return out;
}
