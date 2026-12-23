// Hair shapes of the resident model (R14, #206): sculpted shells with buns, puffs, tails, braids, locks and curls grown out of them. A character's `hair` is one of these; each world's cast picks and mixes its own.
// `under` is the low fit that shows below a hat or cap.
import { mulc, type V } from './geo';
import type { Edge, PersonCtx } from './people';

export type Hair = (c: PersonCtx) => void;

/** A sculpted shell down to the edge, catching the light in soft locks. */
const cap = (c: PersonCtx, edge: Edge, s = 1.12) => c.shell(s, edge, c.hair(), true);
const SHORT: Edge = { front: 0.52, side: 0.0, back: -0.45, lift: 0.07 }, TIGHT: Edge = { front: 0.56, side: 0.08, back: -0.42 };

export const crop: Hair = (c) => cap(c, SHORT);
export const under: Hair = (c) => cap(c, { front: 0.6, side: -0.1, back: -0.5 }, 1.075);
export const underLong: Hair = (c) => cap(c, { front: 0.6, side: -0.8, back: -1.15, flare: 0.14 }, 1.075);
/** A swept forelock to one side. */
export const quiff: Hair = (c) => { cap(c, SHORT); if (c.lod < 2) c.knot(c.headPt(-0.35, 0.72, 1.1), [c.hr * 0.62, c.hr * 0.26, c.hr * 0.4], c.hair(1.07)); };
/** Thin on top: a fringe round the back and sides. */
export const fringe: Hair = (c) => c.shell(1.035, { front: 0.99, side: 0.12, back: -0.45 }, c.hair(0.97));
export const bob: Hair = (c) => cap(c, { front: 0.42, side: -0.78, back: -0.86, flare: 0.2, lift: 0.04 });
export const long: Hair = (c) => cap(c, { front: 0.46, side: -1.0, back: -1.45, flare: 0.16, lift: 0.03 });
/** A round cloud of tight curls. */
export const puff: Hair = (c) => {
  cap(c, TIGHT, 1.08);
  c.knot([0, c.headY + c.hr * 0.55, -c.hr * 0.22], [c.hr * 1.42, c.hr * 1.14, c.hr * 1.26], c.hair(), 1.3);
};
/** Two round puffs or buns high on the head. */
export const twinPuffs = (size = 0.42, up = 0.85): Hair => (c) => { cap(c, TIGHT, 1.09); for (const sg of [-1, 1]) c.knot(c.headPt(sg * 1.35, up, 1.3), [c.hr * size, c.hr * size, c.hr * size], c.hair(0.95)); };
/** A knot: high on the crown (`el` about 1.2), at the back (0.6) or low in the nape (-0.3). */
export const bun = (el = 0.72, size = 0.46): Hair => (c) => { cap(c, TIGHT, 1.1); c.knot(c.headPt(Math.PI, el, 1.28), [c.hr * size, c.hr * size * 0.9, c.hr * size], c.hair(0.95)); };
export const ponytail: Hair = (c) => {
  cap(c, { front: 0.46, side: -0.1, back: -0.45 });
  const hr = c.hr, a = c.headPt(Math.PI, 0.45, 1.05);
  c.on('head', () => c.tube([a, [0, a[1] - hr * 0.12, a[2] - hr * 0.55], [0, a[1] - hr * 0.75, a[2] - hr * 0.72], [0, a[1] - hr * 1.3, a[2] - hr * 0.5]], [hr * 0.24, hr * 0.33, hr * 0.27, hr * 0.08], c.hair()));
  if (c.lod < 2) c.knot(c.headPt(Math.PI, 0.45, 1.2), [hr * 0.24, hr * 0.24, hr * 0.2], c.coat(), 0.6);
};
/** One thick braid down the back. */
export const braid: Hair = (c) => {
  cap(c, { front: 0.5, side: -0.2, back: -0.55 });
  const hr = c.hr, hy = c.headY;
  for (let i = 0; i < 5; i++) c.knot([(i % 2 ? 1 : -1) * hr * 0.09, hy - hr * (0.55 + i * 0.27), -hr * (1.0 + 0.1 * Math.sin(i * 0.9))], [hr * (0.33 - i * 0.03), hr * 0.27, hr * (0.27 - i * 0.022)], c.hair(i % 2 ? 1.12 : 0.9), 0.65);
};
/** Two braids over the shoulders to the chest, tied with `tie`. */
export const twinBraids = (tie?: number): Hair => (c) => {
  cap(c, { front: 0.5, side: -0.45, back: -0.7 });
  const hr = c.hr, hy = c.headY, z = c.girthAt(0.14)[1];
  for (const sg of [-1, 1]) {
    const pts: V[] = [[sg * hr * 0.95, hy - hr * 0.3, -hr * 0.1], [sg * hr * 0.86, hy - hr * 1.0, hr * 0.3], [sg * hr * 0.62, 0.15, z + 0.006], [sg * hr * 0.6, 0.122, z + 0.006]];
    c.on('head', () => {
      c.tube(pts, [hr * 0.24, hr * 0.22, hr * 0.19, hr * 0.1], c.hair());
      if (c.lod === 0) for (const [i, p] of pts.slice(1, 3).entries()) c.knot(p, [hr * 0.25, hr * 0.14, hr * 0.25], c.hair(i ? 1.14 : 0.9), 0.55);
    });
    if (c.lod < 2) c.knot(pts[3]!, [hr * 0.14, hr * 0.1, hr * 0.14], tie === undefined ? c.coat() : c.hair(tie), 0.5);
  }
};
/** Many ropes of hair hanging to the shoulders. */
export const locs: Hair = (c) => {
  cap(c, TIGHT, 1.14);
  const hr = c.hr, hy = c.headY, azs = c.lod === 2 ? [1.7, 2.5, 3.14, -2.5, -1.7] : [1.35, 1.75, 2.15, 2.55, 2.95, -2.95, -2.55, -2.15, -1.75, -1.35];
  c.on('head', () => azs.forEach((a, i) => c.tube([c.headPt(a, 0.35, 1.08), c.headPt(a, -0.3, 1.3), [Math.sin(a) * hr * 1.26, hy - hr * (1.15 + 0.16 * (i % 2)), Math.cos(a) * hr * 1.1]], [hr * 0.16, hr * 0.17, hr * 0.1], c.hair(i % 2 ? 1.08 : 0.92))));
};
export const curls: Hair = (c) => {
  cap(c, { front: 0.5, side: -0.3, back: -0.62, lift: 0.08 });
  const at: [number, number][] = [[0, 0.82], [0.55, 0.62], [-0.55, 0.62], [1.2, 0.5], [-1.2, 0.5], [1.7, 0.1], [-1.7, 0.1], [2.4, 0.4], [-2.4, 0.4], [3.14, 0.65], [2.6, -0.2], [-2.6, -0.2], [0.3, 1.25], [-2.2, 1.0], [2.2, 1.0]];
  for (const [az, el] of c.lod === 2 ? at.filter((_, i) => i % 3 === 0) : at) c.knot(c.headPt(az, el, 1.12), [c.hr * 0.3, c.hr * 0.28, c.hr * 0.3], mulc(c.hair(), el > 0.6 ? 1.06 : 0.96), 0.62);
};
/** A ridge of short hair from brow to nape over a shaved head. */
export const crest: Hair = (c) => {
  cap(c, { front: 0.7, side: 0.35, back: -0.3 }, 1.03);
  const els = [0.75, 1.15, 1.57, 1.15, 0.7, 0.25];
  els.forEach((el, i) => c.knot(c.headPt(i < 3 ? 0 : Math.PI, el, 1.1), [c.hr * 0.2, c.hr * 0.28, c.hr * 0.34], c.hair(1.05), 0.55));
};
