// Wildwood animal figure kit (R13 #170): fox, rabbit, badger, hedgehog, squirrel, beaver, roe deer. Procedural, soft and toy-like (smooth ellipsoids, tube legs, tails and necks), three levels of detail, facing +z with the feet at
// y = 0 (a person is 0.26 tall; the animals are 0.07 to 0.2). The legs end at each species' hip height (`HIP`): the figure renderer swings everything below it in diagonal pairs (a trot) and bobs the body, so legs are tubes that
// start inside the belly and hang straight down, and nothing else (tails, ears) dips below the hip. Colours are baked (no coat marker).
import { Builder, RGB, V, col, mulc, mixc, smooth, blob, sweep, circleSec } from '../geo';
import type { FigureBuilder } from '../kits';
import type { PersonKind } from '../types';

export const SPECIES = ['fox', 'rabbit', 'badger', 'hedgehog', 'squirrel', 'beaver', 'deer', 'otter', 'owl', 'mole', 'boar', 'bear'] as const;
/** Hip height of each species in its frame: legs are below, the belly sits on it. */
export const HIP = [0.045, 0.034, 0.026, 0.014, 0.026, 0.02, 0.1, 0.02, 0.024, 0.012, 0.042, 0.05] as const;
const dark = col(0x1c1812), nose = col(0x241c1a), white = col(0xf4f0e6), pink = col(0xd9958a);

interface Look { len: number; w: number; h: number; hip: number; fur: RGB; belly: RGB; leg: RGB; head: number }
const LOOK: Look[] = [
  { len: 0.075, w: 0.034, h: 0.034, hip: HIP[0], fur: col(0xd0641c), belly: col(0xf4e8d2), leg: col(0x2e2220), head: 0.03 },
  { len: 0.052, w: 0.03, h: 0.032, hip: HIP[1], fur: col(0xa8906c), belly: col(0xeee2ca), leg: col(0x9a8460), head: 0.025 },
  { len: 0.082, w: 0.045, h: 0.036, hip: HIP[2], fur: col(0x84807a), belly: col(0x403d3a), leg: col(0x2c2a28), head: 0.03 },
  { len: 0.05, w: 0.036, h: 0.036, hip: HIP[3], fur: col(0x6a5238), belly: col(0xc8b090), leg: col(0xc8b090), head: 0.018 },
  { len: 0.046, w: 0.022, h: 0.026, hip: HIP[4], fur: col(0xb85a1e), belly: col(0xf4ead6), leg: col(0xa04c18), head: 0.02 },
  { len: 0.075, w: 0.04, h: 0.036, hip: HIP[5], fur: col(0x7a5430), belly: col(0x95704a), leg: col(0x3a2818), head: 0.027 },
  { len: 0.115, w: 0.036, h: 0.046, hip: HIP[6], fur: col(0xb98850), belly: col(0xeadcc0), leg: col(0x8a6238), head: 0.032 },
  { len: 0.1, w: 0.026, h: 0.027, hip: HIP[7], fur: col(0x6a4a30), belly: col(0xcfb190), leg: col(0x4a3424), head: 0.025 },
  { len: 0.034, w: 0.03, h: 0.05, hip: HIP[8], fur: col(0x9a7a52), belly: col(0xe6d6b4), leg: col(0xc8a870), head: 0.034 },
  { len: 0.05, w: 0.03, h: 0.028, hip: HIP[9], fur: col(0x3a3842), belly: col(0x58545c), leg: col(0xd9958a), head: 0.02 },
  { len: 0.11, w: 0.05, h: 0.05, hip: HIP[10], fur: col(0x4c3e36), belly: col(0x62544a), leg: col(0x2a2220), head: 0.036 },
  { len: 0.13, w: 0.062, h: 0.064, hip: HIP[11], fur: col(0x6e4a30), belly: col(0x7c563a), leg: col(0x4a3022), head: 0.042 },
];

/** Detail per level: rows and columns of a body ellipsoid. */
const RC = (lod: number): [number, number] => (lod === 2 ? [4, 7] : lod ? [6, 11] : [10, 18]);
const unit = (v: V): V => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

function animal(b: Builder, s: number, lod: number, stag = false): void {
  const L = LOOK[s]!, [R, C] = RC(lod), cy = L.hip + L.h, near = lod < 2, len = L.len, w = L.w, h = L.h, hr = L.head;
  const ball = (c: V, r: V, color: (p: V, i: number) => RGB, rows = R, cols = C): void => blob(b, c, r, (i, _j, p) => color(p, i), { rows, cols });
  const flat = (c: RGB) => () => c;
  /** Fur with a pale belly that melts into the coat, a touch lighter on top. */
  const coat = (fur: RGB, belly: RGB, y0: number, hh: number, lo = 0.12, hi = 0.6) => (p: V): RGB => { const t = smooth(lo, hi, (p[1] - y0) / hh); return mulc(mixc(belly, fur, t), 0.88 + 0.14 * t); };
  const body = (extra?: (p: V, c: RGB) => RGB) => ball([0, cy, 0], [w, h, len], (p) => { const c = coat(L.fur, L.belly, cy - h, 2 * h)(p); return extra ? extra(p, c) : c; });
  // head: centre, and a point on its surface in a given direction (for eyes, nose)
  const hz = len * 0.95, hy = cy + h * 0.35;
  const hs: V = [hr, hr * 0.92, hr * 1.05];
  const onHead = (d: V, k = 1): V => { const u = unit([d[0] / hs[0], d[1] / hs[1], d[2] / hs[2]]); return [u[0] * hs[0] * k, hy + u[1] * hs[1] * k, hz + u[2] * hs[2] * k]; };
  const eyes = (r = 0.0042, d: V = [0.72, 0.28, 0.6]): void => { if (lod > 1) return; for (const sx of [-1, 1]) { const p = onHead([d[0] * sx, d[1], d[2]], 0.99); ball([p[0], p[1], p[2]], [r, r, r], flat(dark), 4, 6); } };
  const legs = (rad: number, x: number, zf: number, zb: number, color: (t: number) => RGB, taper = 0.78, tall = L.hip): void => {
    if (lod > 1) return;
    for (const sx of [-1, 1]) for (const z of [zf, zb]) {
      const top = cy - h * 0.25;
      sweep(b, [[sx * x, top, z], [sx * x, tall * 0.5, z], [sx * x, rad * 0.9, z]], circleSec(rad, lod ? 7 : 12), (t) => color(t), { up: [0, 0, 1], round: 0.9, scale: (t) => 1 - (1 - taper) * t });
    }
  };
  const tube = (path: V[], rad: number, color: (t: number) => RGB, scale: (t: number) => number, round = 0.7, n = lod ? 6 : 10): void => sweep(b, path, circleSec(rad, n), (t) => color(t), { up: [1, 0, 0], round, scale });
  /** A flat, soft ear leaning back from `base` to `tip`. */
  const ear = (base: V, tip: V, rw: number, rt: number, color: RGB): void => { if (lod > 1) return; sweep(b, [base, tip], [[1, 0], [0.7, 0.7], [0, 1], [-0.7, 0.7], [-1, 0], [-0.7, -0.7], [0, -1], [0.7, -0.7]].map(([a, c]) => [a! * rw, c! * rt] as [number, number]), () => color, { up: [0, 0, 1], round: 0.8, scale: (t) => 1 - 0.35 * t }); };

  if (s === 0) { // fox: orange, white chest and cheeks, black socks and ears, a bushy white-tipped tail
    body((p, c) => mixc(c, white, smooth(len * 0.25, len * 0.85, p[2]) * smooth(cy + h * 0.1, cy - h * 0.35, p[1])));
    ball([0, hy, hz], hs, (p) => mixc(L.fur, white, smooth(hy - 0.002, hy - hr * 0.7, p[1]) * 0.9));
    ball([0, hy - hr * 0.3, hz + hr * 1.1], [hr * 0.42, hr * 0.38, hr * 0.95], (p) => mixc(L.fur, white, smooth(hy - hr * 0.2, hy - hr * 0.5, p[1])));
    ball([0, hy - hr * 0.12, hz + hr * 2.0], [0.0065, 0.0055, 0.0065], flat(nose), 4, 7);
    eyes(0.0042);
    if (near) {
      for (const sx of [-1, 1]) { const e = onHead([sx * 0.6, 0.95, -0.2], 0.95); ear([e[0], e[1], e[2]], [e[0] + sx * 0.004, e[1] + hr * 0.95, e[2] - hr * 0.2], hr * 0.4, hr * 0.14, mixc(L.fur, L.leg, 0.55)); }
    }
    legs(0.0095, w * 0.62, len * 0.55, -len * 0.55, (t) => (t < 0.5 ? L.fur : L.leg), 0.8);
    tube([[0, cy - 0.003, -len * 0.8], [0, cy + 0.004, -len - 0.03], [0, cy + 0.002, -len - 0.075], [0, cy - 0.008, -len - 0.115]], 0.021, (t) => (t > 0.78 ? white : mulc(L.fur, 0.92 + 0.1 * (1 - t))), (t) => 0.55 + 0.6 * Math.sin(Math.PI * Math.min(1, t * 0.9)) , 0.5);
  } else if (s === 1) { // rabbit: round, with a big haunch, long leaning ears and a cotton tail
    ball([0, cy, len * 0.1], [w * 0.95, h * 0.95, len * 0.75], coat(L.fur, L.belly, cy - h, 2 * h));
    ball([0, cy + 0.004, -len * 0.4], [w * 1.12, h * 1.18, len * 0.62], coat(L.fur, L.belly, cy - h, 2 * h));
    ball([0, hy + 0.002, hz - 0.004], [hr, hr * 0.92, hr * 1.05], coat(L.fur, L.belly, hy - hr, 2 * hr, 0.0, 0.3));
    ball([0, hy - hr * 0.3, hz + hr * 0.85], [hr * 0.5, hr * 0.4, hr * 0.5], flat(L.belly), Math.max(3, R - 3), Math.max(6, C - 6));
    ball([0, hy - hr * 0.2, hz + hr * 1.3], [0.005, 0.004, 0.004], flat(pink), 4, 6);
    for (const sx of [-1, 1]) { ear([sx * hr * 0.42, hy + hr * 0.8, hz - hr * 0.35], [sx * hr * 0.6, hy + hr * 2.6, hz - hr * 1.0], hr * 0.3, hr * 0.14, L.fur); ear([sx * hr * 0.42, hy + hr * 0.95, hz - hr * 0.25], [sx * hr * 0.58, hy + hr * 2.4, hz - hr * 0.85], hr * 0.15, hr * 0.08, pink); }
    eyes(0.0042, [0.82, 0.32, 0.42]);
    legs(0.0095, w * 0.62, len * 0.5, -len * 0.5, () => L.fur, 0.85);
    ball([0, cy + 0.006, -len - 0.003], [0.013, 0.013, 0.013], flat(white));
  } else if (s === 2) { // badger: a broad grey wedge, white face with two black stripes
    body((p, c) => mixc(c, mulc(L.fur, 1.12), smooth(cy, cy + h, p[1]) * 0.5));
    const stripe = (p: V): RGB => { const x = Math.abs(p[0]) / hr, band = smooth(0.18, 0.34, x) * (1 - smooth(0.62, 0.82, x)); return mixc(white, dark, band * smooth(hz - hr * 0.9, hz - hr * 0.2, p[2])); };
    ball([0, hy, hz], [hr, hr * 0.9, hr * 1.05], stripe, R, C + 6);
    ball([0, hy - hr * 0.3, hz + hr * 0.9], [hr * 0.5, hr * 0.38, hr * 0.8], flat(white), Math.max(4, R - 2), Math.max(7, C - 6));
    ball([0, hy - hr * 0.1, hz + hr * 1.68], [0.0062, 0.0055, 0.0055], flat(nose), 4, 7);
    eyes(0.004, [0.55, 0.3, 0.75]);
    for (const sx of [-1, 1]) { const e = onHead([sx * 0.62, 0.8, -0.2], 0.96); ball([e[0], e[1], e[2]], [hr * 0.24, hr * 0.22, hr * 0.12], flat(mixc(L.fur, white, 0.3)), 4, 7); }
    legs(0.012, w * 0.62, len * 0.55, -len * 0.55, () => L.leg, 0.85);
    ball([0, cy + 0.002, -len - 0.008], [0.011, 0.011, 0.018], flat(L.fur), 4, 7);
  } else if (s === 3) { // hedgehog: a dome of soft spines, a pale pointed face
    const cz = -len * 0.18;
    ball([0, cy, cz], [w * 1.04, h * 1.1, len * 0.98], (p) => mulc(mixc(col(0x4a3826), L.fur, smooth(cy - h, cy + h, p[1])), 0.9 + 0.1 * smooth(cy, cy + h, p[1])));
    ball([0, hy - 0.006, hz - 0.002], [hr * 0.95, hr * 0.88, hr * 1.25], flat(mulc(L.belly, 0.95)), Math.max(4, R - 2), Math.max(8, C - 4));
    ball([0, hy - hr * 0.35, hz + hr * 1.45], [0.0055, 0.005, 0.0055], flat(nose), 4, 6);
    eyes(0.0034, [0.62, 0.35, 0.6]);
    if (near) for (const sx of [-1, 1]) ball([sx * hr * 0.62, hy + hr * 0.62, hz - hr * 0.3], [hr * 0.26, hr * 0.26, hr * 0.14], flat(mulc(L.belly, 0.85)), 4, 7);
    legs(0.0075, w * 0.58, len * 0.45, -len * 0.55, () => L.leg, 0.85);
    if (near) { // soft cones over the back, cream tipped
      const n = lod ? 22 : 40;
      for (let i = 0; i < n; i++) {
        const y = 0.2 + 0.8 * ((i + 0.5) / n), r = Math.sqrt(1 - y * y), a = i * 2.39996;
        const d: V = [Math.cos(a) * r, y, Math.sin(a) * r];
        if (d[2] > 0.55 && d[1] < 0.8) continue;
        const p: V = [d[0] * w * 1.04 * 0.96, cy + d[1] * h * 1.1 * 0.96, cz + d[2] * len * 0.98 * 0.96], dir = unit([d[0] * 0.8, d[1] * 0.9 + 0.3, d[2] * 0.7 - 0.8]);
        sweep(b, [p, [p[0] + dir[0] * 0.007, p[1] + dir[1] * 0.007, p[2] + dir[2] * 0.007], [p[0] + dir[0] * 0.016, p[1] + dir[1] * 0.016, p[2] + dir[2] * 0.016]], circleSec(0.0058, 5), (t) => mixc(col(0x5a4630), col(0xe0cfa8), smooth(0.55, 1, t)), { up: [0, 1, 0.01], round: 0.3, scale: (t) => 1 - 0.85 * t });
      }
    }
  } else if (s === 4) { // squirrel: red, cream belly, ear tufts, a big plume tail curled over its back
    ball([0, cy, len * 0.05], [w, h, len * 0.8], coat(L.fur, L.belly, cy - h, 2 * h));
    ball([0, cy + 0.004, -len * 0.4], [w * 1.12, h * 1.12, len * 0.6], coat(L.fur, L.belly, cy - h, 2 * h));
    ball([0, hy + 0.002, hz], [hr, hr * 0.95, hr * 1.02], coat(L.fur, L.belly, hy - hr, 2 * hr, 0.1, 0.4));
    ball([0, hy - hr * 0.35, hz + hr * 0.85], [hr * 0.45, hr * 0.38, hr * 0.55], flat(L.belly), Math.max(3, R - 3), Math.max(6, C - 5));
    ball([0, hy - hr * 0.2, hz + hr * 1.35], [0.0045, 0.004, 0.004], flat(nose), 4, 6);
    for (const sx of [-1, 1]) { const e = onHead([sx * 0.6, 0.9, -0.15], 0.96); ear([e[0], e[1], e[2]], [e[0] + sx * 0.002, e[1] + hr * 0.9, e[2] - hr * 0.2], hr * 0.34, hr * 0.14, mulc(L.fur, 0.9)); }
    eyes(0.004, [0.8, 0.3, 0.5]);
    legs(0.0085, w * 0.62, len * 0.5, -len * 0.5, () => L.fur, 0.85);
    tube([[0, cy - 0.003, -len * 0.85], [0, cy + 0.008, -len - 0.02], [0, cy + 0.04, -len - 0.03], [0, cy + 0.068, -len - 0.012], [0, cy + 0.074, -len * 0.6]], 0.0135, (t) => mixc(mulc(L.fur, 0.9), mixc(L.fur, white, 0.45), smooth(0.5, 1, t) * 0.7), (t) => 0.8 + 0.7 * Math.sin(Math.PI * Math.min(1, t * 1.1)), 0.6, lod ? 7 : 10);
  } else if (s === 5) { // beaver: a chunky brown barrel, round head, big orange teeth, a flat dark tail
    body((p, c) => mixc(c, mulc(L.fur, 1.1), smooth(cy, cy + h, p[1]) * 0.4));
    ball([0, hy, hz], [hr, hr * 0.92, hr * 1.02], flat(mulc(L.fur, 1.05)));
    ball([0, hy - hr * 0.35, hz + hr * 0.8], [hr * 0.52, hr * 0.42, hr * 0.5], flat(mixc(L.fur, L.belly, 0.7)), Math.max(4, R - 2), Math.max(7, C - 5));
    ball([0, hy - hr * 0.15, hz + hr * 1.25], [0.0065, 0.005, 0.005], flat(nose), 4, 6);
    if (near) ball([0, hy - hr * 0.62, hz + hr * 1.12], [0.006, 0.0065, 0.0035], flat(col(0xe8a040)), 4, 6);
    if (near) for (const sx of [-1, 1]) { const e = onHead([sx * 0.62, 0.78, -0.2], 0.97); ball([e[0], e[1], e[2]], [hr * 0.26, hr * 0.26, hr * 0.14], flat(mulc(L.fur, 0.75)), 4, 7); }
    eyes(0.004, [0.75, 0.3, 0.55]);
    legs(0.0105, w * 0.6, len * 0.5, -len * 0.5, () => L.leg, 0.9);
    ball([0, L.hip + 0.009, -len - 0.03], [0.034, 0.0075, 0.05], (_p, i) => mulc(col(0x3c2e24), i % 2 ? 1 : 0.9), Math.max(4, R - 2), C);
  } else if (s === 7) { // otter: a long sleek brown body, cream throat, flat round head with small ears, a thick tapering tail
    body((p, c) => mixc(c, L.belly, smooth(cy - h * 0.1, cy - h * 0.8, p[1]) * 0.55));
    ball([0, hy - 0.002, hz], [hr * 0.95, hr * 0.8, hr * 1.1], (p) => mixc(L.fur, L.belly, smooth(hy - hr * 0.1, hy - hr * 0.7, p[1])));
    ball([0, hy - hr * 0.3, hz + hr * 0.95], [hr * 0.5, hr * 0.4, hr * 0.55], flat(L.belly), Math.max(4, R - 3), Math.max(7, C - 6));
    ball([0, hy - hr * 0.05, hz + hr * 1.4], [0.0055, 0.0045, 0.0045], flat(nose), 4, 6);
    eyes(0.0038, [0.7, 0.32, 0.55]);
    if (near) for (const sx of [-1, 1]) { const e = onHead([sx * 0.7, 0.75, -0.3], 0.97); ball([e[0], e[1], e[2]], [hr * 0.22, hr * 0.22, hr * 0.12], flat(mulc(L.fur, 0.8)), 4, 7); }
    legs(0.0095, w * 0.62, len * 0.55, -len * 0.55, () => L.leg, 0.85);
    tube([[0, cy - 0.002, -len * 0.8], [0, cy - 0.004, -len - 0.03], [0, cy - 0.012, -len - 0.07], [0, cy - 0.016, -len - 0.1]], 0.0165, () => L.fur, (t) => 1 - 0.8 * t, 0.5);
  } else if (s === 8) { // owl: an upright round-bellied bird, big facial discs with round yellow eyes, ear tufts, a small hooked beak, folded wings
    const by = L.hip + h * 0.85;
    ball([0, by, -len * 0.1], [w, h * 0.95, len], (p) => mixc(L.fur, L.belly, smooth(by + h * 0.3, by - h * 0.3, p[1]) * smooth(-len * 0.4, len * 0.6, p[2]) * 0.9));
    const oy = by + h * 0.78, oz = len * 0.25;
    ball([0, oy, oz], [hr, hr * 0.92, hr * 0.92], (p) => mixc(L.fur, L.belly, 0.25 * smooth(oy, oy - hr, p[1])));
    for (const sx of [-1, 1]) {
      ball([sx * hr * 0.5, oy - hr * 0.05, oz + hr * 0.7], [hr * 0.52, hr * 0.5, hr * 0.28], flat(mulc(white, 0.97)), Math.max(4, R - 3), Math.max(7, C - 6));
      if (lod < 2) ball([sx * hr * 0.5, oy, oz + hr * 0.92], [hr * 0.24, hr * 0.24, hr * 0.12], flat(col(0xf0c030)), 4, 8);
      if (lod < 1) ball([sx * hr * 0.5, oy, oz + hr * 1.0], [hr * 0.11, hr * 0.11, hr * 0.06], flat(dark), 4, 6);
      if (near) ear([sx * hr * 0.55, oy + hr * 0.8, oz], [sx * hr * 0.75, oy + hr * 1.05, oz - hr * 0.15], hr * 0.22, hr * 0.17, mulc(L.fur, 0.85));
      if (lod > 1) ball([sx * w * 0.92, by - h * 0.0, -len * 0.3], [w * 0.2, h * 0.85, len * 0.5], () => mulc(L.fur, 0.85), 3, 6);
      else { // a folded wing: a broad leaf hugging the flank from the shoulder back to a pointed tip over the tail, covert feathers over longer darker flight feathers
        const leaf = (a: V, c: V, rw: number, rt: number, color: RGB): void => sweep(b, [a, [(a[0] + c[0]) / 2 + sx * 0.0015, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2], c], [[1, 0], [0.7, 0.7], [0, 1], [-0.7, 0.7], [-1, 0], [-0.7, -0.7], [0, -1], [0.7, -0.7]].map(([u, v]) => [u! * rw, v! * rt] as [number, number]), () => color, { up: [1, 0, 0], round: 0.9, scale: (t) => 0.55 + 0.45 * Math.sin(Math.PI * (0.25 + 0.6 * t)) - 0.25 * t * t });
        leaf([sx * w * 0.8, by - h * 0.15, -len * 0.45], [sx * w * 0.5, by - h * 0.85, -len * 1.35], len * 0.34, w * 0.13, mulc(L.fur, 0.7)); // flight feathers (dark, long)
        leaf([sx * w * 0.9, by + h * 0.35, len * 0.05], [sx * w * 0.66, by - h * 0.5, -len * 0.85], len * 0.4, w * 0.15, mulc(L.fur, 1.0)); // the wing proper
        if (!lod) leaf([sx * w * 0.9, by + h * 0.05, -len * 0.05], [sx * w * 0.74, by - h * 0.28, -len * 0.55], len * 0.3, w * 0.12, mulc(L.fur, 1.18)); // covert feathers
      }
    }
    ball([0, oy - hr * 0.35, oz + hr * 0.95], [hr * 0.17, hr * 0.2, hr * 0.28], flat(col(0xd8a850)), 4, 6);
    ball([0, by - h * 0.55, -len * 0.95], [w * 0.5, h * 0.2, len * 0.55], flat(mulc(L.fur, 0.75)), 4, 7);
    if (lod < 2) for (const sx of [-1, 1]) for (const dz of [0.0, 0.012]) sweep(b, [[sx * w * 0.35, by - h * 0.5, dz], [sx * w * 0.35, L.hip * 0.5, dz], [sx * w * 0.35, 0.004, dz + 0.006]], circleSec(0.0045, lod ? 5 : 8), () => L.leg, { up: [0, 0, 1], round: 0.9, scale: (t) => 1 - 0.2 * t });
  } else if (s === 9) { // mole: a velvety dark round body, a long pink snout, big pink spade hands, tiny eyes
    ball([0, cy, 0], [w, h, len], (p) => mulc(mixc(L.belly, L.fur, smooth(cy - h, cy, p[1])), 0.9 + 0.14 * smooth(cy, cy + h, p[1])));
    ball([0, hy - 0.002, hz - 0.004], [hr * 0.95, hr * 0.85, hr * 1.1], flat(mulc(L.fur, 1.05)));
    ball([0, hy - hr * 0.25, hz + hr * 1.35], [hr * 0.36, hr * 0.32, hr * 0.85], flat(pink), Math.max(4, R - 3), Math.max(7, C - 6));
    ball([0, hy - hr * 0.2, hz + hr * 2.15], [0.0042, 0.0038, 0.0042], flat(mulc(pink, 0.8)), 4, 6);
    if (lod < 1) for (const sx of [-1, 1]) ball([sx * hr * 0.55, hy + hr * 0.15, hz + hr * 0.75], [0.0024, 0.0024, 0.0024], flat(dark), 4, 5);
    if (lod < 2) for (const sx of [-1, 1]) ball([sx * (w * 0.95), cy - h * 0.2, len * 0.55], [0.0065, 0.015, 0.016], flat(pink), 5, 8);
    legs(0.0065, w * 0.5, len * 0.4, -len * 0.5, () => L.leg, 0.9);
    tube([[0, cy - 0.002, -len * 0.85], [0, cy, -len - 0.012], [0, cy - 0.004, -len - 0.026]], 0.0045, () => pink, (t) => 1 - 0.5 * t, 0.5, lod ? 5 : 7);
  } else if (s === 10) { // wild boar: a heavy wedge, a shaggy dark ridge along the back, a long snout disc, tusks, triangular ears, a thin tail
    body((p, c) => mixc(c, mulc(L.fur, 0.78), smooth(cy + h * 0.1, cy + h, p[1]) * 0.5));
    ball([0, cy + h * 0.15, len * 0.45], [w * 0.9, h * 0.95, len * 0.5], (p) => mulc(L.fur, 0.9 + 0.12 * smooth(cy, cy + h, p[1]))); // shoulder hump
    const bz = hz + hr * 0.2;
    ball([0, hy - hr * 0.1, bz], [hr * 0.95, hr * 0.9, hr * 1.35], (p) => mixc(L.fur, mulc(L.belly, 1.1), smooth(hy, hy - hr, p[1]) * 0.5));
    ball([0, hy - hr * 0.35, bz + hr * 1.35], [hr * 0.42, hr * 0.38, hr * 0.5], flat(mixc(L.belly, pink, 0.35)), Math.max(4, R - 2), Math.max(7, C - 5));
    ball([0, hy - hr * 0.3, bz + hr * 1.78], [hr * 0.38, hr * 0.34, hr * 0.12], flat(mixc(L.belly, pink, 0.55)), 4, 8);
    if (lod < 1) for (const sx of [-1, 1]) ball([sx * hr * 0.14, hy - hr * 0.3, bz + hr * 1.9], [0.0028, 0.0028, 0.002], flat(dark), 3, 5);
    if (near) for (const sx of [-1, 1]) sweep(b, [[sx * hr * 0.36, hy - hr * 0.55, bz + hr * 1.5], [sx * hr * 0.46, hy - hr * 0.45, bz + hr * 1.6], [sx * hr * 0.5, hy - hr * 0.1, bz + hr * 1.55]], circleSec(0.0032, 5), () => white, { up: [1, 0, 0], round: 0.4, scale: (t) => 1 - 0.7 * t });
    eyes(0.0042, [0.75, 0.28, 0.35]);
    for (const sx of [-1, 1]) { const e = onHead([sx * 0.6, 0.8, -0.45], 0.97); if (near) ear([e[0], e[1], e[2]], [e[0] + sx * 0.014, e[1] + hr * 0.7, e[2] - hr * 0.4], hr * 0.34, hr * 0.12, mulc(L.fur, 0.8)); }
    if (near) for (let i = 0; i < 7; i++) { const z = len * (0.7 - 0.22 * i); ball([0, cy + h * (1.0 + (i < 3 ? 0.18 : 0)) - 0.002, z], [0.007, 0.008, 0.016], flat(mulc(L.fur, 0.6)), 3, 6); }
    legs(0.0125, w * 0.58, len * 0.58, -len * 0.58, (t) => (t < 0.35 ? L.fur : L.leg), 0.78);
    tube([[0, cy + h * 0.3, -len * 0.92], [0, cy + h * 0.4, -len - 0.016], [0, cy + h * 0.3, -len - 0.032]], 0.0045, () => mulc(L.fur, 0.7), (t) => 1 - 0.5 * t, 0.5, lod ? 5 : 7);
  } else if (s === 11) { // brown bear: a big soft barrel, a hump over the shoulders, a round head with a tan muzzle, round ears, a stub tail
    body((p, c) => mixc(c, mulc(L.fur, 1.12), smooth(cy, cy + h, p[1]) * 0.4));
    ball([0, cy + h * 0.2, len * 0.38], [w * 0.95, h * 0.92, len * 0.5], (p) => mulc(L.fur, 0.95 + 0.14 * smooth(cy, cy + h, p[1])));
    ball([0, hy + 0.002, hz + 0.004], [hr, hr * 0.95, hr * 1.02], flat(mulc(L.fur, 1.05)));
    ball([0, hy - hr * 0.3, hz + hr * 0.85], [hr * 0.52, hr * 0.42, hr * 0.55], flat(col(0xb08a60)), Math.max(4, R - 2), Math.max(7, C - 5));
    ball([0, hy - hr * 0.1, hz + hr * 1.35], [0.0075, 0.006, 0.006], flat(nose), 4, 7);
    if (near) for (const sx of [-1, 1]) { const e = onHead([sx * 0.62, 0.85, -0.2], 0.96); ball([e[0], e[1], e[2]], [hr * 0.3, hr * 0.3, hr * 0.17], flat(mulc(L.fur, 0.85)), 4, 8); }
    eyes(0.0048, [0.7, 0.3, 0.55]);
    legs(0.0175, w * 0.62, len * 0.55, -len * 0.55, (t) => (t < 0.45 ? L.fur : L.leg), 0.88);
    ball([0, cy + h * 0.1, -len - 0.004], [0.012, 0.012, 0.011], flat(mulc(L.fur, 0.9)), 4, 7);
  } else { // deer: a slender toy roe deer; a white rump that fades in, dark socks, a long neck, big ears; stags carry antlers
    const rump = (p: V) => smooth(-len * 0.62, -len * 0.95, p[2]);
    ball([0, cy, 0], [w, h, len], (p) => mixc(coat(L.fur, L.belly, cy - h, 2 * h, 0.1, 0.5)(p), white, rump(p) * smooth(cy - h * 0.2, cy + h * 0.2, p[1]) * 0.95));
    const hy2 = cy + 0.065, hz2 = len * 0.95 + 0.012, n0: V = [0, cy + h * 0.5, len * 0.62], n1: V = [0, hy2 - 0.004, hz2 - hr * 0.7];
    tube([n0, [0, (n0[1] + n1[1]) / 2 + 0.004, (n0[2] + n1[2]) / 2], n1], 0.019, () => mulc(L.fur, 1.02), (t) => 1 - 0.28 * t, 0.7, lod ? 7 : 11);
    ball([0, hy2, hz2], [hr * 0.78, hr * 0.8, hr * 1.05], flat(L.fur));
    ball([0, hy2 - hr * 0.32, hz2 + hr * 0.95], [hr * 0.4, hr * 0.38, hr * 0.8], (p) => mixc(L.fur, white, smooth(hz2 + hr * 0.9, hz2 + hr * 1.6, p[2]) * 0.6), Math.max(4, R - 2), Math.max(7, C - 5));
    ball([0, hy2 - hr * 0.28, hz2 + hr * 1.7], [0.0075, 0.0065, 0.0065], flat(nose), 4, 7);
    for (const sx of [-1, 1]) {
      if (lod < 2) { const eh: V = [sx * hr * 0.62, hy2 + hr * 0.3, hz2 + hr * 0.45]; ball(eh, [0.0045, 0.0045, 0.0045], flat(dark), 4, 6); }
      ear([sx * hr * 0.5, hy2 + hr * 0.6, hz2 - hr * 0.5], [sx * hr * 1.45, hy2 + hr * 1.5, hz2 - hr * 0.7], hr * 0.34, hr * 0.12, mulc(L.fur, 0.92));
      if (stag && near) { // two tines each, pale tan
        const a = (p: V[], r = 0.0034): void => sweep(b, p, circleSec(r, 5), () => col(0xd8c49a), { up: [0, 0, 1], round: 0.6, scale: (t) => 1 - 0.4 * t });
        const x0 = sx * hr * 0.4, y0 = hy2 + hr * 0.7, z0 = hz2 - hr * 0.5;
        a([[x0, y0, z0], [x0 + sx * 0.006, y0 + 0.02, z0 - 0.008], [x0 + sx * 0.012, y0 + 0.042, z0 - 0.004]]);
        a([[x0 + sx * 0.006, y0 + 0.02, z0 - 0.008], [x0 + sx * 0.004, y0 + 0.03, z0 + 0.012]], 0.003);
        a([[x0 + sx * 0.011, y0 + 0.037, z0 - 0.006], [x0 + sx * 0.02, y0 + 0.052, z0 - 0.012]], 0.003);
      }
    }
    legs(0.0078, w * 0.6, len * 0.62, -len * 0.62, (t) => (t < 0.5 ? L.fur : mixc(L.fur, L.leg, 0.4 + 0.6 * smooth(0.6, 0.85, t))), 0.72);
    ball([0, cy + 0.012, -len * 0.99], [0.011, 0.012, 0.01], flat(white), 4, 7);
  }
}

const KIND_OF = (i: number): PersonKind => (['adult', 'kid', 'dress'] as const)[i % 3]!;
void KIND_OF;
/** The residents' figure: the species index is the figure variant (`seed - 1`). */
export const figure: FigureBuilder = (b: Builder, _kind: PersonKind, x: number, z: number, yaw: number, lod: number, seed = 1) => {
  const s = ((seed - 1) % SPECIES.length + SPECIES.length) % SPECIES.length, xf = b.xf, cs = Math.cos(yaw), sn = Math.sin(yaw), k = 1.5;
  b.xf = (p) => xf([(p[0] * cs + p[2] * sn) * k + x, p[1] * k, (-p[0] * sn + p[2] * cs) * k + z]);
  try { animal(b, s, lod); } finally { b.xf = xf; }
};
/** An animal in vehicle frame (heading +x), for the herd on the trails: species s built forward along +x. */
export function animalAlongX(b: Builder, s: number, lod: number, scale: number, stag = false): void {
  const xf = b.xf;
  b.xf = (p) => xf([p[2] * scale, p[1] * scale, -p[0] * scale]);
  try { animal(b, s, lod, stag); } finally { b.xf = xf; }
}
