// The swimmers of Kelp Hollow's story props (R15 #224): dolphin, shark and cleaner fish, each one smooth lofted body with its own fins. All face +x, about y = 0.
import { blob, circleSec, col, mixc, mulc, smooth, sweep, type Builder, type RGB, type V } from '../geo';
import { TAU } from '../wildwood/storykit';

/** A station of a body: [x, middle y, height above it, depth below it, half width]. */
type St = readonly [number, number, number, number, number];
const DARK = col(0x14202c), WHITE = col(0xffffff);

/** The smoothed station at x. */
function at(st: readonly St[], x: number): St {
  let i = 0;
  while (i < st.length - 2 && x > st[i + 1]![0]) i++;
  const p = st[Math.max(0, i - 1)]!, q = st[i]!, r = st[i + 1]!, u = st[Math.min(st.length - 1, i + 2)]!, t = (x - q[0]) / (r[0] - q[0]);
  const c = (k: number) => 0.5 * (2 * q[k]! + (r[k]! - p[k]!) * t + (2 * p[k]! - 5 * q[k]! + 4 * r[k]! - u[k]!) * t * t + (3 * q[k]! - p[k]! - 3 * r[k]! + u[k]!) * t * t * t);
  return [x, c(1), Math.max(0, c(2)), Math.max(0, c(3)), Math.max(0, c(4))];
}
/** A point of the skin at x, angle a from the top towards +z, k times out. */
function skin(st: readonly St[], x: number, a: number, k = 1): V {
  const [, y, top, bot, w] = at(st, x), c = Math.cos(a);
  return [x, y + c * (c > 0 ? top : bot) * k, Math.sin(a) * w * k];
}
/** The body: rings from tail to nose; `paint` by x and how high on the body (1 the back, -1 the belly). */
function body(b: Builder, st: readonly St[], lod: number, paint: (x: number, up: number) => RGB): void {
  const C = lod ? 10 : 18, x0 = st[0]![0], x1 = st[st.length - 1]![0], N = lod ? 12 : 24;
  const xs = Array.from({ length: N + 1 }, (_, i) => x0 + ((x1 - x0) * i) / N);
  b.add(xs.map((x) => Array.from({ length: C }, (_, j) => skin(st, x, (j / C) * TAU))), (i, j) => paint(xs[i]!, Math.cos((j / C) * TAU)), { wrapJ: true, inside: [(x0 + x1) / 2, st[0]![1], 0] });
}
/** A fin from its leading and trailing edges (base to tip), thick `t` along `n` at the base. */
function fin(b: Builder, lead: V[], trail: V[], n: V, t: number, colour: RGB): void {
  const rows = lead.map((l, i): V[] => {
    const r = trail[i]!, k = t * (1 - (0.85 * i) / (lead.length - 1));
    const m = (u: number, h: number): V => [l[0] + (r[0] - l[0]) * u + n[0] * h, l[1] + (r[1] - l[1]) * u + n[1] * h, l[2] + (r[2] - l[2]) * u + n[2] * h];
    return [l, m(0.3, k), m(0.7, k * 0.6), r, m(0.7, -k * 0.6), m(0.3, -k)];
  });
  const mid = rows[0]!, far = rows[rows.length - 1]!;
  b.add(rows, (_i, j) => mulc(colour, j === 0 ? 0.85 : 1), { wrapJ: true, inside: [(mid[0]![0] + mid[3]![0] + far[0]![0] + far[3]![0]) / 4, (mid[0]![1] + mid[3]![1] + far[0]![1] + far[3]![1]) / 4, (mid[0]![2] + mid[3]![2] + far[0]![2] + far[3]![2]) / 4] });
}
const line = (b: Builder, pts: V[], r: number, colour: RGB) => sweep(b, pts, circleSec(r, 5), () => colour, { up: [0, 0, 1], round: 0.8 });
function eye(b: Builder, p: V, side: number, r: number): void {
  blob(b, p, [r, r, r * 0.6], () => WHITE, { rows: 5, cols: 10 });
  blob(b, [p[0] + r * 0.2, p[1], p[2] + side * r * 0.45], [r * 0.62, r * 0.66, r * 0.35], () => DARK, { rows: 4, cols: 8 });
  blob(b, [p[0] + r * 0.05, p[1] + r * 0.3, p[2] + side * r * 0.75], [r * 0.2, r * 0.2, r * 0.12], () => WHITE, { rows: 2, cols: 6 });
}

const DOLPHIN: readonly St[] = [[-0.29, 0, 0.014, 0.014, 0.01], [-0.2, 0, 0.032, 0.03, 0.022], [-0.08, 0, 0.07, 0.064, 0.056], [0.05, 0, 0.084, 0.078, 0.07], [0.14, 0, 0.072, 0.066, 0.058], [0.2, -0.004, 0.056, 0.047, 0.043], [0.228, -0.022, 0.022, 0.024, 0.024], [0.29, -0.028, 0.015, 0.016, 0.016], [0.315, -0.028, 0.003, 0.003, 0.003]];
/** Draw with the body bent: everything behind x0 goes `d` off along the axis at the tail tip (x1), more the further back. */
function bent(b: Builder, axis: 1 | 2, d: number, x0: number, x1: number, draw: () => void): void {
  const prev = b.xf;
  b.xf = (p) => { const u = Math.max(0, (x0 - p[0]) / (x0 - x1)), q: V = [p[0], p[1], p[2]]; q[axis] += d * u * u; return prev(q); };
  draw();
  b.xf = prev;
}
/** The swim beat's three shapes (tail to one side, straight, to the other): which one shows at second t. */
export const beat = (t: number, rate = 9): number => [0, 1, 2, 1][Math.floor(t * rate) % 4]!;

/** `wave`: -1, 0 or 1, the flukes down, level or up. */
export function dolphin(b: Builder, lod: number, back: RGB, wave = 0): void {
  bent(b, 1, wave * 0.085, 0.09, -0.34, () => dolphinShape(b, lod, back));
}
function dolphinShape(b: Builder, lod: number, back: RGB): void {
  const flank = mixc(back, WHITE, 0.4), belly = col(0xf4f7f4);
  body(b, DOLPHIN, lod, (_x, up) => (up > 0.45 ? back : up > -0.25 ? mixc(flank, back, smooth(0.1, 0.45, up)) : mixc(belly, flank, smooth(-0.55, -0.25, up))));
  // the hooked dorsal fin, the two flippers low on the chest, the flat tail flukes
  fin(b, [[0.06, 0.068, 0], [0.01, 0.14, 0], [-0.085, 0.172, 0]], [[-0.085, 0.06, 0], [-0.06, 0.115, 0], [-0.087, 0.17, 0]], [0, 0, 1], 0.016, back);
  for (const s of [-1, 1]) {
    fin(b, [[0.13, -0.035, s * 0.05], [0.07, -0.085, s * 0.115], [-0.01, -0.105, s * 0.15]], [[0.06, -0.05, s * 0.05], [0.03, -0.085, s * 0.095], [-0.013, -0.106, s * 0.148]], [0, 1, 0], 0.012, back);
    fin(b, [[-0.25, 0.004, 0], [-0.3, 0.004, s * 0.07], [-0.375, 0.004, s * 0.135]], [[-0.32, 0.004, 0], [-0.33, 0.004, s * 0.065], [-0.377, 0.004, s * 0.132]], [0, 1, 0], 0.012, back);
    eye(b, skin(DOLPHIN, 0.175, s * 1.45, 1), s, 0.017);
    // the smile: from the beak's tip back to under the eye
    line(b, [skin(DOLPHIN, 0.305, s * 1.75, 1.05), skin(DOLPHIN, 0.25, s * 1.9, 1.05), skin(DOLPHIN, 0.19, s * 1.95, 1.03), skin(DOLPHIN, 0.165, s * 1.8, 1.03)], 0.0042, DARK);
  }
}

const SHARK: readonly St[] = [[-0.45, 0.02, 0.022, 0.022, 0.014], [-0.32, 0.005, 0.05, 0.044, 0.038], [-0.13, 0, 0.11, 0.096, 0.09], [0.07, 0, 0.14, 0.125, 0.122], [0.21, 0, 0.13, 0.105, 0.117], [0.3, 0.005, 0.115, 0.04, 0.106], [0.42, 0.012, 0.085, 0.025, 0.084], [0.52, 0.012, 0.048, 0.016, 0.05], [0.59, 0.01, 0.006, 0.006, 0.006]];
/** The lower jaw, shut. */
const JAW: readonly St[] = [[0.2, -0.05, 0.02, 0.055, 0.092], [0.3, -0.05, 0.01, 0.052, 0.09], [0.42, -0.028, 0.01, 0.032, 0.06], [0.5, -0.018, 0.008, 0.016, 0.026]];
const HINGE: V = [0.22, -0.04, 0];
/** The shark, its jaw dropped by `gape` radians: five gill slits, tall dorsal, long pectorals, the tail upright with the upper lobe long. */
export function shark(b: Builder, lod: number, gape: number, wave = 0): void {
  bent(b, 2, wave * 0.14, 0.15, -0.65, () => sharkShape(b, lod, gape));
}
function sharkShape(b: Builder, lod: number, gape: number): void {
  const grey = col(0x52708a), belly = col(0xf2f0e8), maw = col(0x8a2030), tooth = col(0xfffef4);
  body(b, SHARK, lod, (x, up) => (x > 0.27 && x < 0.56 && up < -0.55 ? maw : up > -0.12 ? mulc(grey, 0.92 + 0.14 * smooth(0, 1, up)) : mixc(belly, grey, smooth(-0.3, -0.12, up))));
  fin(b, [[0.13, 0.125, 0], [0.04, 0.24, 0], [-0.075, 0.33, 0]], [[-0.1, 0.11, 0], [-0.07, 0.2, 0], [-0.079, 0.328, 0]], [0, 0, 1], 0.022, grey);
  fin(b, [[-0.26, 0.055, 0], [-0.3, 0.1, 0], [-0.35, 0.11, 0]], [[-0.34, 0.035, 0], [-0.33, 0.06, 0], [-0.352, 0.109, 0]], [0, 0, 1], 0.01, grey);
  fin(b, [[-0.42, 0.04, 0], [-0.52, 0.17, 0], [-0.68, 0.29, 0]], [[-0.5, 0.015, 0], [-0.56, 0.11, 0], [-0.683, 0.288, 0]], [0, 0, 1], 0.018, grey);
  fin(b, [[-0.42, 0, 0], [-0.47, -0.07, 0], [-0.57, -0.13, 0]], [[-0.5, 0.015, 0], [-0.52, -0.035, 0], [-0.572, -0.128, 0]], [0, 0, 1], 0.014, grey);
  for (const s of [-1, 1]) {
    fin(b, [[0.19, -0.06, s * 0.095], [0.07, -0.13, s * 0.23], [-0.12, -0.17, s * 0.33]], [[0.04, -0.08, s * 0.095], [-0.02, -0.13, s * 0.19], [-0.124, -0.171, s * 0.326]], [0, 1, 0], 0.018, grey);
    eye(b, skin(SHARK, 0.4, s * 1.15), s, 0.026);
    // a brow over each eye
    line(b, [skin(SHARK, 0.45, s * 0.85, 1.08), skin(SHARK, 0.4, s * 0.7, 1.12), skin(SHARK, 0.35, s * 0.85, 1.08)], 0.009, mulc(grey, 0.7));
    for (let k = 0; k < (lod ? 0 : 5); k++) { const x = 0.21 - 0.028 * k; line(b, [skin(SHARK, x, s * 1.05, 1.01), skin(SHARK, x - 0.012, s * 1.55, 1.025), skin(SHARK, x, s * 2.05, 1.01)], 0.0045, DARK); }
  }
  // the jaw swings about its hinge
  const turn = (p: V): V => { const dx = p[0] - HINGE[0], dy = p[1] - HINGE[1], c = Math.cos(gape), n = Math.sin(gape); return [HINGE[0] + dx * c + dy * n, HINGE[1] + dy * c - dx * n, p[2]]; };
  const prev = b.xf;
  b.xf = (p) => prev(turn(p));
  body(b, JAW, lod, (_x, up) => (up > 0.3 ? maw : belly));
  const point = (p: V, dy: number) => sweep(b, [p, [p[0], p[1] + dy, p[2] * 0.93]], circleSec(0.014, 4), () => tooth, { up: [1, 0, 0], round: 0.2, scale: (t) => 1 - 0.95 * t });
  const row = (st: readonly St[], a: number, dy: number) => { for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const x = 0.29 + 0.042 * k; point(skin(st, x, s * a, 0.95), dy); } point([st === JAW ? 0.515 : 0.54, st === JAW ? -0.012 : 0.004, 0], dy); };
  row(JAW, 0.8, 0.042);
  b.xf = prev;
  row(SHARK, 2.3, -0.045);
}

/** A cleaner wrasse: bright blue with a black stripe, a yellow face; drawn large enough to see. */
export function cleaner(b: Builder, lod: number): void {
  const st: readonly St[] = [[-0.075, 0, 0.006, 0.006, 0.004], [-0.04, 0, 0.022, 0.02, 0.012], [0.02, 0, 0.038, 0.032, 0.022], [0.06, 0, 0.026, 0.022, 0.017], [0.085, 0, 0.004, 0.004, 0.004]];
  const blue = col(0x2fc4f0), yellow = col(0xffd832);
  body(b, st, lod, (x, up) => (up > -0.1 && up < 0.45 && x < 0.05 ? DARK : x > 0.02 ? yellow : blue));
  fin(b, [[-0.065, 0, 0], [-0.11, 0.045, 0]], [[-0.085, 0, 0], [-0.112, 0.043, 0]], [0, 0, 1], 0.004, blue);
  fin(b, [[-0.065, 0, 0], [-0.11, -0.04, 0]], [[-0.085, 0, 0], [-0.112, -0.038, 0]], [0, 0, 1], 0.004, blue);
  fin(b, [[0.03, 0.03, 0], [-0.015, 0.062, 0]], [[-0.035, 0.022, 0], [-0.017, 0.061, 0]], [0, 0, 1], 0.004, yellow);
  for (const s of [-1, 1]) eye(b, skin(st, 0.055, s * 1.3), s, 0.009);
}
