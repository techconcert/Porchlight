// Frostfjord's ice fishing hole (R15 #228): an opening sawn in clear lake ice (short straight cuts, a thin edge, black water below the surface), the shavings
// round it, the catch of perch and the saw beside it; a seal comes up through the hole.
import { CREATURES } from '../creatures';
import { blob, circleSec, col, lerp, mixc, mulc, rnd, smooth, sweep, type Builder, type RGB, type V } from '../geo';
import type { Character } from '../people';
import type { Point, StoryProp } from '../stories';
import { ball, rod, icon, TAU } from '../wildwood/storykit';
import { frostCast } from './cast';
import { grown } from './storysnow';

const SNOW = col(0xccd8e8), ICE = col(0x86adc6), FROST = col(0xc3dae8), CUT = col(0xecf8fc), WALL = col(0x9fd6d4), DEEP = col(0x3d7f8e), WATER = col(0x03101f), GLINT = col(0x0b2540);
const OAK = col(0x7a5434), OAKD = col(0x4c3424), CLOTH = col(0xe8dfc8), IRON = col(0x4c545e), EDGE = col(0x96a0aa), STONE = col(0x8c8678);
const FISH = col(0x7fa6b8), BELLY = col(0xf0ead8), BACK = col(0x34480f), FLANK = col(0xa8a63c), BAR = col(0x1f2c22), FIN = col(0xe8501a);
const fishDrier = (frostCast as readonly Character[])[6]!;

const HOLE: Point = [0, 0.22], STOOL: Point = [0, -0.4];
/** The ice stands this high over the ground, so the water lies well below its surface. */
const HI = 0.06, WET = 0.008;
/** The corners of the hole (angle, radius): straight saw cuts of uneven length, each at its own angle. */
const CORNERS = [[0.05, 0.3], [0.45, 0.34], [0.95, 0.296], [1.38, 0.282], [1.52, 0.322], [2.05, 0.306], [2.55, 0.335], [3.08, 0.27], [3.36, 0.294], [3.85, 0.3], [4.4, 0.342], [4.58, 0.305], [5.12, 0.284], [5.42, 0.33]] as const;
const corner = (k: number): [number, number] => { const [a, r] = CORNERS[k % CORNERS.length]!; return [Math.sin(a) * r, Math.cos(a) * r]; };
/** The ice's height at distance r from the middle of the hole: flat, then thinning into the snow with no lip. */
const iceAt = (r: number) => HI * (1 - smooth(0.42, 0.82, r));
const onIce = (x: number, z: number, lift = 0.003): V => [x, iceAt(Math.hypot(x - HOLE[0], z - HOLE[1])) + lift, z];

/** The plate, the cut wall and the water. */
function lake(b: Builder, lod: number, winter: boolean): void {
  const [hx, hz] = HOLE, per = lod === 2 ? 1 : 2, n = CORNERS.length * per;
  // columns round the hole: points on the straight cuts
  const rim = Array.from({ length: n + 1 }, (_, j): [number, number] => { const k = Math.floor(j / per), t = (j % per) / per, p = corner(k), q = corner(k + 1); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; });
  const out = (j: number) => 0.86 + 0.09 * Math.sin(((j % n) / n) * TAU * 3 + 1) + 0.05 * Math.sin(((j % n) / n) * TAU * 7);
  /** A point `f` of the way from the hole's edge (plus `d`) to the plate's rim. */
  const at = (j: number, f: number, d = 0): V => {
    const [x, z] = rim[j]!, r = Math.hypot(x, z), R = r + d + (out(j) - r - d) * f;
    return [hx + (x / r) * R, iceAt(R) + (f === 1 ? -0.002 : 0), hz + (z / r) * R];
  };
  const tone = (p: V): RGB => {
    const r = Math.hypot(p[0] - hx, p[2] - hz), frost = smooth(0.2, 0.9, Math.sin(p[0] * 13 + Math.sin(p[2] * 9) * 2) * Math.sin(p[2] * 11 + p[0] * 4));
    const c = winter ? mixc(mixc(ICE, FROST, frost * 0.7), SNOW, smooth(0.45, 0.78, r)) : mulc(STONE, 0.9 + 0.2 * frost);
    return c;
  };
  const bands = lod === 2 ? [0, 0.3, 1] : [0, 0.09, 0.24, 0.46, 0.7, 1];
  b.add(bands.map((f) => rim.map((_, j) => at(j, f, 0.012))), (_i, _j, p) => tone(p), { out: [0, 1, 0] });
  // the slim pale edge of fresh cut ice
  b.add([0, 0.012].map((d) => rim.map((_, j) => at(j, 0, d))), () => (winter ? CUT : mulc(STONE, 1.25)), { out: [0, 1, 0] });
  // the cut wall, pale blue-green, darker at the waterline
  b.add([HI, WET].map((y) => rim.map(([x, z]): V => [hx + x, y, hz + z])), (i) => (winter ? (i ? DEEP : WALL) : mulc(STONE, i ? 0.4 : 0.7)), { inside: [hx, 0.03, hz], flip: true });
  b.add([rim.map(([x, z]): V => [hx + x, WET, hz + z]), rim.map((): V => [hx, WET, hz])], () => WATER, { out: [0, 1, 0] });
  if (lod === 2) return;
  // one faint glint on the water
  for (const [x, z, w] of [[-0.12, 0.04, 0.09], [-0.09, 0.1, 0.05]] as const) flat(b, [[hx + x - w, WET + 0.002, hz + z - 0.012], [hx + x, WET + 0.002, hz + z + 0.004], [hx + x + w, WET + 0.002, hz + z + 0.03], [hx + x, WET + 0.002, hz + z + 0.012]], GLINT);
}
/** A flat sliver of any four corners lying on the ice. */
function flat(b: Builder, p: V[], c: RGB): void { b.add([[p[0]!, p[1]!], [p[3]!, p[2]!]], () => c, { out: [0, 1, 0] }); }
/** A thin line across the ice, jagged, fading to a point. */
function crack(b: Builder, path: Point[], w: number, c: RGB): void {
  const side = (i: number, s: number): V => { const [x, z] = path[i]!, [ax, az] = path[Math.max(0, i - 1)]!, [bx, bz] = path[Math.min(path.length - 1, i + 1)]!, l = Math.hypot(bx - ax, bz - az) || 1, k = s * w * (1 - i / path.length); return onIce(x - ((bz - az) / l) * k, z + ((bx - ax) / l) * k, 0.0025); };
  b.add([path.map((_, i) => side(i, 1)), path.map((_, i) => side(i, -1))], () => c, { out: [0, 1, 0] });
}
/** Saw overcuts at the corners, cracks, and the shavings: thick by the edge, thinning outwards. */
function cuttings(b: Builder, lod: number): void {
  const [hx, hz] = HOLE;
  for (const k of [1, 6, 10]) { const p = corner(k), q = corner(k - 1), l = Math.hypot(p[0] - q[0], p[1] - q[1]), ux = (p[0] - q[0]) / l, uz = (p[1] - q[1]) / l; crack(b, [0, 0.045, 0.095].map((d): Point => [hx + p[0] * 1.03 + ux * d, hz + p[1] * 1.03 + uz * d]), 0.006, DEEP); }
  for (const [a, turn] of [[0.5, 0.5], [2.4, -0.4], [4.1, 0.35], [5.4, -0.55]] as const) {
    const path = [0.4, 0.49, 0.57, 0.66, 0.73].map((r, i): Point => { const t = a + turn * i * 0.16 + (i % 2) * 0.07; return [hx + Math.sin(t) * r, hz + Math.cos(t) * r]; });
    crack(b, path, 0.006, CUT);
  }
  // soft slush patches against the edge, then fine shavings: most by the cut, a few far out
  for (let k = 0; k < (lod ? 5 : 11); k++) {
    const a = k * 2.4 + 0.3, d = 0.37 + 0.05 * rnd(k, 8), x = hx + Math.sin(a) * d, z = hz + Math.cos(a) * d;
    flat(b, [0, 1, 2, 3].map((i) => { const t = a + i * 1.57 + rnd(k, 9 + i), r = (i % 2 ? 0.05 : 0.022) * (0.6 + 0.7 * rnd(k, 14 + i)); return onIce(x + Math.sin(t) * r, z + Math.cos(t) * r, 0.0032); }), mixc(ICE, CUT, 0.55));
  }
  const n = lod ? 60 : 180;
  for (let k = 0; k < n; k++) {
    const a = rnd(k, 1) * TAU, d = 0.345 + 0.32 * rnd(k, 2) ** 2.6, s = (0.007 + 0.014 * rnd(k, 3) ** 2) * (1.3 - (d - 0.345) * 1.5), turn = rnd(k, 4) * TAU;
    const x = hx + Math.sin(a) * d, z = hz + Math.cos(a) * d;
    // (a three-cornered chip: one triangle)
    const P = [0, 1, 2].map((i) => { const t = turn + i * 2.1 + 0.8 * rnd(k, 6 + i), r = s * (i ? 0.7 : 1.3); return onIce(x + Math.sin(t) * r, z + Math.cos(t) * r, 0.004 + 0.002 * (k % 3)); });
    b.add([[P[0]!, P[0]!], [P[1]!, P[2]!]], () => mixc(CUT, FROST, rnd(k, 5)), { out: [0, 1, 0] });
  }
  // a few crumbs of ice with some body
  for (let k = 0; k < (lod ? 0 : 8); k++) { const a = rnd(k, 11) * TAU, d = 0.36 + 0.07 * rnd(k, 12), s = 0.009 + 0.008 * rnd(k, 13); blob(b, onIce(hx + Math.sin(a) * d, hz + Math.cos(a) * d, s * 0.4), [s * 1.4, s * 0.7, s], () => CUT, { rows: 2, cols: 4, rot: a * 3 }); }
}
/** A perch lying on its side, its head towards `yaw`, its back to the left of that; l long. */
function perch(b: Builder, x: number, y: number, z: number, yaw: number, l: number, lod: number): void {
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  // (u along the fish, w from belly (+) to back (-), h up)
  const at = (u: number, w: number, h: number): V => [x + fx * u * l - fz * w * l, y + h * l, z + fz * u * l + fx * w * l];
  const R = lod ? 7 : 10, C = lod ? 5 : 7;
  const wide = [0.035, 0.04, 0.07, 0.1, 0.13, 0.15, 0.158, 0.155, 0.14, 0.115, 0.075, 0.01];
  const wAt = (t: number) => { const k = t * (wide.length - 1), i = Math.min(wide.length - 2, Math.floor(k)); return wide[i]! + (wide[i + 1]! - wide[i]!) * (k - i); };
  b.add(Array.from({ length: R }, (_, i) => Array.from({ length: C }, (_, j): V => { const t = i / (R - 1), a = (j / (C - 1)) * TAU, w = wAt(t); return at(t - 0.5, Math.cos(a) * w, Math.sin(a) * w * 0.46); })),
    (i, j) => { const t = i / (R - 1), side = Math.cos((j / (C - 1)) * TAU); if (side > 0.6) return BELLY; if (t > 0.82) return BACK; const bar = i % 2 === 0 && t > 0.15 && side < 0.3; return bar ? BAR : side < -0.6 ? BACK : FLANK; }, {});
  const fin = (p: V[], c: RGB) => flat(b, p, c);
  fin([at(-0.47, -0.03, 0.01), at(-0.66, -0.13, 0.01), at(-0.59, 0, 0.012), at(-0.66, 0.13, 0.01)], FIN);
  fin([at(-0.47, 0.03, 0.009), at(-0.66, 0.13, 0.009), at(-0.59, 0, 0.011), at(-0.47, -0.03, 0.009)], FIN);
  // the tall spiny back fin, the orange belly fins, and a gill line
  fin([at(0.16, -0.14, 0.02), at(0.06, -0.22, 0.012), at(-0.17, -0.17, 0.012), at(-0.22, -0.1, 0.02)], BACK);
  fin([at(0.12, 0.13, 0.03), at(-0.02, 0.24, 0.012), at(-0.08, 0.2, 0.012), at(0.02, 0.13, 0.04)], FIN);
  fin([at(-0.2, 0.09, 0.03), at(-0.3, 0.18, 0.012), at(-0.35, 0.14, 0.012), at(-0.29, 0.07, 0.04)], FIN);
  blob(b, at(0.37, -0.02, 0.04), [0.04 * l, 0.02 * l, 0.04 * l], () => col(0xf4c430), { rows: 2, cols: 6 });
  blob(b, at(0.375, -0.02, 0.058), [0.022 * l, 0.01 * l, 0.022 * l], () => BAR, { rows: 2, cols: 5 });
}
/** The catch: fish thrown down beside the hole, one across another. */
function catchPile(b: Builder, lod: number): void {
  for (const [x, z, yaw, l, up] of [[0.56, 0.32, -1.8, 0.34, 0], [0.58, 0.17, -1.35, 0.29, 0], [0.55, 0.47, -2.15, 0.28, 0], [0.63, 0.27, -0.9, 0.26, 0.035]] as const) perch(b, x, onIce(x, z)[1] + 0.02 + up, z, yaw, l, lod);
}
/** An ice saw lying flat: a long toothed blade in a wooden grip. */
function saw(b: Builder, lod: number): void {
  const A: Point = [-0.66, 0.02], B: Point = [-0.38, 0.55], L = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L;
  const at = (u: number, w: number, lift = 0.012): V => onIce(A[0] + ux * u - uz * w, A[1] + uz * u + ux * w, lift);
  const n = lod ? 7 : 15;
  b.add([Array.from({ length: n }, (_, i) => at(0.15 + (i / (n - 1)) * (L - 0.15), -0.034 + 0.014 * (i / (n - 1)))), Array.from({ length: n }, (_, i) => at(0.15 + (i / (n - 1)) * (L - 0.15), (i % 2 ? 0.05 : 0.024) - 0.014 * (i / (n - 1))))], (_i, j) => (j % 2 ? EDGE : IRON), { out: [0, 1, 0] });
  sweep(b, ([[0.2, -0.04], [0.11, -0.05], [0.03, -0.03], [0.01, 0.015], [0.04, 0.052], [0.11, 0.06], [0.18, 0.035]] as const).map(([u, w]) => at(u, w, 0.02)), circleSec(0.017, lod ? 5 : 6), () => OAK, { up: [0, 1, 0], round: 0.6 });
  rod(b, at(0.17, -0.052, 0.02), at(0.17, 0.05, 0.02), 0.03, OAKD);
}
/** A short wooden rod laid on a forked twig, its line on the ice. */
function spareRod(b: Builder): void {
  const tip = onIce(-0.3, 0.02, 0.09), butt = onIce(-0.6, -0.3, 0.022);
  rod(b, butt, tip, 0.034, OAK, 0.45);
  rod(b, butt, lerp(butt, tip, 0.3), 0.05, OAKD);
  for (const d of [-1, 1]) rod(b, onIce(-0.37 + d * 0.035, -0.05 - d * 0.03, 0), lerp(butt, tip, 0.74), 0.018, OAKD);
  crack(b, [[-0.3, 0.02], [-0.27, 0.05], [-0.29, 0.08], [-0.25, 0.1]], 0.004, CLOTH);
}
export function stool(b: Builder, x: number, z: number, lod: number): void {
  for (let k = 0; k < (lod === 2 ? 0 : 3); k++) { const a = (k / 3) * TAU + 0.5; rod(b, [x + Math.sin(a) * 0.085, -0.01, z + Math.cos(a) * 0.085], [x + Math.sin(a) * 0.04, 0.1, z + Math.cos(a) * 0.04], 0.03, OAKD); }
  ball(b, [x, 0.105, z], [0.095, 0.022, 0.095], OAK, lod === 2 ? 2 : lod ? 3 : 4, lod === 2 ? 6 : lod ? 8 : 12);
}
/** A plump cod lying along x, its middle at c. */
function cod(b: Builder, [x, y, z]: V, s: number, lod: number): void {
  sweep(b, Array.from({ length: 7 }, (_, i): V => [x + (i / 6 - 0.5) * 0.24 * s, y, z]), circleSec(0.05 * s, lod ? 7 : 14), (_t, _m, p) => (p[1] < y - 0.012 * s ? BELLY : FISH), { up: [0, 1, 0], round: 0.9, scale: (t) => 0.28 + 0.8 * Math.sin(Math.PI * Math.min(0.92, 0.1 + t * 0.85)) ** 0.8 });
  for (const d of [-1, 1]) rod(b, [x - 0.11 * s, y, z], [x - 0.18 * s, y + d * 0.05 * s, z], 0.028 * s, mulc(FISH, 0.75), 0.4);
  rod(b, [x, y + 0.042 * s, z], [x - 0.035 * s, y + 0.072 * s, z], 0.02 * s, mulc(FISH, 0.75), 0.4);
  for (const d of [-1, 1]) { ball(b, [x + 0.078 * s, y + 0.012 * s, z + d * 0.034 * s], 0.012 * s, BELLY, 4, 8); ball(b, [x + 0.08 * s, y + 0.012 * s, z + d * 0.043 * s], 0.006 * s, OAKD, 3, 6); }
}
export const fishing: StoryProp = {
  id: 'icefishing', label: 'Ice fishing', cells: 1, where: 'edge', rest: [70, 160], length: 31, hours: [[8, 17]], seasons: ['winter'],
  icon: icon('M3 18h18M7 18a5 2 0 0 0 10 0M4 4l12 3v9M16 14c-2 0-2 3 0 3'),
  // on the ice plate (the seal and the fish stay at the water's level in the hole)
  deck: (x, z) => { const r = Math.hypot(x - HOLE[0], z - HOLE[1]); return r > 0.34 && r < 0.82 ? iceAt(r) : undefined; },
  build(b, { lod }) {
    const winter = true; // (the ground here is snow-white all year: an earth look shows as a brown patch)
    lake(b, lod, winter);
    const y = onIce(STOOL[0], STOOL[1], 0)[1], xf = b.xf;
    b.xf = (p) => xf([p[0], p[1] + y, p[2]]);
    stool(b, STOOL[0], STOOL[1], lod);
    b.xf = xf;
    if (lod === 2) return;
    if (winter) cuttings(b, lod);
    catchPile(b, lod);
    saw(b, lod);
    spareRod(b);
  },
  moving: {
    fish: (b) => cod(b, [HOLE[0], 0.06, HOLE[1]], 2.2, 0),
  },
  cast: {
    fisher: { person: fishDrier!, coat: 0 }, seal: { beast: CREATURES.seal, scale: 2.1 },
    rod: { thing: (b) => { rod(b, [0, 0, -0.03], [0, 0.13, 0.27], 0.022, OAK, 0.5); rod(b, [0, 0.13, 0.27], [0, -0.1, 0.34], 0.005, CLOTH); } },
    flipL: { thing: (b) => grown(b, 1.3, [0, 0, 0], () => flipper(b)) }, flipR: { thing: (b) => grown(b, 1.3, [0, 0, 0], () => flipper(b)) },
  },
  play(s, t) {
    const [hx, hz] = HOLE, seat: Point = [STOOL[0], STOOL[1]], back: Point = [-0.08, -0.62];
    s.actor('fisher').walk(0.2, 3.6, [s.entry(), [s.entry(1)[0] * 0.8, -0.6], seat]).look(hx, hz, 3.6).pose('sit', 3.8, 9, 0.11).say('sleep', 6).say('alarm', 9)
      // the big pull
      .pose('crouch', 9.2, 10.4).pose('reach', 10.2, 16).hop(9.3, 1).hop(11.8, 2).say('happy', 13.6)
      .walk(16.6, 17.1, [back]).look(hx, hz, 17.1).pose('fall', 17.2, 19.6).say('angry', 20.4).pose('point', 21, 24).say('question', 25.6).walk(27.6, 30.8, [s.entry(1.3), s.entry()]);
    s.actor('rod').hide(0, 31);
    if (t > 4 && t < 17.2) s.actor('fisher').hold('rod', 4, 17.2);
    // the fish: out of the hole, held high and wriggling, then in the seal's mouth
    const fish = s.part('fish').hide(0, 11.6).move(11.6, 12.8, 0, 0.4, 0.02).move(15.8, 16.8, -0.3, 0.02, -0.1);
    if (t > 12.8 && t < 16) fish.turn(0, 0, 0, 0, 0.35 * Math.sin(t * 11));
    fish.follow('seal', 17, 22.5, [0, 0.31, 0.28]).hide(22.5, 31);
    // the seal comes up through the hole, takes the fish, claps and dives
    // (its long hind end stays inside the cut: it rises at the back of the hole, rocks forward once up, and sits no higher than its chest)
    s.actor('seal').at(hx, hz - 0.1, 0.1, 15.4).hide(0, 15.4).lift(0, 0.01, -0.62).lift(15.6, 17, -0.09).walk(16.1, 17, [[hx, hz + 0.09]]).pose('eat', 22, 23.4).say('heart', 19.4)
      .walk(24.6, 25.5, [[hx, hz - 0.1]]).lift(25, 26.4, -0.62).hide(26.6, 31);
    const clap = t > 18.2 && t < 21.8 ? Math.abs(Math.sin((t - 18.2) * 7)) : 1, y = t > 18 && t < 22 ? 0.19 : 0.13, x = 0.022 + 0.09 * clap;
    s.actor('flipL').ride('seal', 15.4, 26.6, [-x, y, 0.175]);
    s.actor('flipR').ride('seal', 15.4, 26.6, [x, y, 0.175]);
    for (const k of [15.6, 25.6]) s.puff(hx, 0.08, hz, k, 'splash');
    for (let k = 18.45; k < 21.6; k += 0.9) { s.puff(hx + 0.02, 0.34, hz + 0.2, k, 'spark'); s.sound('pop', k); }
    s.sound('splash', 11.8); s.sound('splash', 15.6); s.sound('honk', 18); s.sound('splash', 25.6);
  },
};
/** A seal's fore flipper, flat side to the other. */
function flipper(b: Builder): void {
  blob(b, [0, 0, 0.012], [0.022, 0.042, 0.072], () => col(0x56616f), { rows: 7, cols: 12, tilt: [0, 0.35, 0.94] });
}
