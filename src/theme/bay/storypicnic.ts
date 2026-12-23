// The Bay's picnic story (R15 #222): a family on a soft gingham blanket, and the gull that flies off with the child's sandwich.
import { CREATURES } from '../creatures';
import { blob, circleSec, col, mulc, sweep, type Builder, type RGB, type V } from '../geo';
import type { Character } from '../people';
import type { Point, StoryProp } from '../stories';
import * as hair from '../hairkit';
import { bayCast } from './cast';
import { ball, icon, put, ramp, rod, CREAM, RED, TAU, WHITE, WICKER, YELLOW } from './storykit';

const [, child, , , gardener] = bayCast as [unknown, Character, unknown, unknown, Character];
// the family: the cast without its hats and balloons, so that faces and bodies show from above
const MUM: Character = { ...gardener, name: 'mum', tall: 0, dress: (c) => c.roll(0.163, 0.01, 0.006, CREAM, 0.028, 0.026) };
const DAD: Character = { ...gardener, name: 'dad', kind: 'adult', build: { width: 1.06 }, face: { beard: 'full', brows: 'thick' }, hands: undefined, legBands: undefined, trims: () => [[0.08, 0.092, col(0x3a2c24), 0.002]], hair: hair.quiff, dress: undefined };
const KID: Character = { ...child, name: 'picnic child', dress: undefined };

const BW = 0.76, BD = 0.6;
const SEATS: Record<'mum' | 'dad' | 'kid', Point> = { mum: [-0.48, -0.02], dad: [0.48, -0.06], kid: [0, 0.36] };
const SEAT = 0.065, BASKET: V = [-0.5, 0, -0.44];
const BREAD = col(0xf0c478), CRUST = col(0xb8742c), LETTUCE = col(0x74b83a), HAM = col(0xee8478), CHEESE = col(0xffcb30), MELON = col(0xf0504a), RIND = col(0x3f8a3a), PINK = col(0xf6a0b4), SPONGE = col(0xf3d49a), JAM = col(0xc8404c);
/** The height of the blanket at (x, z): it lies on the grass in soft wrinkles. */
const lie = (x: number, z: number) => 0.016 + 0.007 * Math.sin(x * 19 + z * 7) * Math.sin(z * 23 - x * 5) + 0.004 * Math.sin(x * 9 - z * 13);
/** The hem waves a little: no ruled edge anywhere. */
const at = (x: number, z: number): V => { const px = x + 0.022 * Math.sin(z * 8), pz = z + 0.022 * Math.sin(x * 7 + 1); return [px, lie(px, pz), pz]; };

function blanket(b: Builder, lod: number): void {
  const NX = 10, NZ = 8, dx = (2 * BW) / NX, dz = (2 * BD) / NZ, n = lod === 0 ? 2 : 1;
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
    const colour = i % 2 && j % 2 ? mulc(RED, 0.9) : i % 2 || j % 2 ? col(0xee8478) : CREAM;
    b.add(Array.from({ length: n + 1 }, (_, a) => Array.from({ length: n + 1 }, (_, c) => at(-BW + (i + a / n) * dx, -BD + (j + c / n) * dz))), () => colour, { out: [0, 1, 0], group: 'cloth' });
  }
  // the rolled hem, and a tasselled fringe at both ends
  const edge = (k: number, z: number): V => at(-BW + k * 2 * BW, z);
  for (const z of [-BD, BD]) sweep(b, Array.from({ length: 17 }, (_, i) => edge(i / 16, z)), circleSec(0.011, 4), () => CREAM, { up: [0, 1, 0], round: 0.6 });
  for (const x of [-BW, BW]) sweep(b, Array.from({ length: 13 }, (_, i) => at(x, -BD + (i / 12) * 2 * BD)), circleSec(0.011, 4), () => CREAM, { up: [0, 1, 0], round: 0.6 });
  if (lod === 0) for (const s of [-1, 1]) for (let k = 0; k <= 9; k++) { const p = at(s * BW, -BD + (k / 9) * 2 * BD); rod(b, p, [p[0] + s * 0.045, 0.006, p[2] + 0.008 * Math.sin(k * 5)], 0.009, CREAM); }
}
/** A plump cushion with piping and a button. */
function cushion(b: Builder, [x, z]: Point, c: RGB): void {
  blob(b, [x, 0.035, z], [0.105, 0.03, 0.095], (_i, j) => mulc(c, j % 4 < 2 ? 1 : 1.12), { rows: 6, cols: 16 });
  sweep(b, Array.from({ length: 21 }, (_, i): V => { const a = (i / 20) * TAU; return [x + Math.cos(a) * 0.103, 0.035, z + Math.sin(a) * 0.093]; }), circleSec(0.008, 5), () => CREAM, { up: [0, 1, 0], round: 0.3 });
}
/** A slab of food with soft edges: an outline (x, z) from y0 to y1, capped. */
function slab(b: Builder, pts: Point[], y0: number, y1: number, side: RGB, top: RGB = side): void {
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cz = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  const ring = (k: number, y: number) => [...pts, pts[0]!].map(([x, z]): V => [cx + (x - cx) * k, y, cz + (z - cz) * k]);
  const e = Math.min(0.008, (y1 - y0) / 3);
  b.add([ring(0.94, y0), ring(1, y0 + e), ring(1, y1 - e), ring(0.93, y1)], () => side, { inside: [cx, (y0 + y1) / 2, cz] });
  b.add([ring(0.93, y1), ring(0.8, y1 + 0.002), ring(0.01, y1 + 0.004)], (i) => (i ? top : side), { out: [0, 1, 0] });
}
/** Points round a circle arc. */
const arc = (r: number, a0: number, a1: number, n: number): Point[] => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [Math.cos(a) * r, Math.sin(a) * r]; });
/** A thick half sandwich: golden crust, a ruffle of lettuce, ham and a corner of cheese poking out. */
function sandwich(b: Builder, x: number, y: number, z: number, s: number, yaw = 0): void {
  const c = Math.cos(yaw), n = Math.sin(yaw), xf = b.xf;
  b.xf = (p) => xf([x + (p[0] * c + p[2] * n) * s, y + p[1] * s, z + (p[2] * c - p[0] * n) * s]);
  const tri: Point[] = [[-0.064, -0.036], [-0.05, -0.046], [0.05, -0.046], [0.064, -0.036], [0.01, 0.052], [-0.01, 0.052]];
  const grow = (k: number) => tri.map(([px, pz]): Point => [px * k, pz * k]);
  slab(b, grow(1), 0, 0.022, CRUST, BREAD);
  slab(b, Array.from({ length: 36 }, (_, i): Point => { const k = i / 6, a = Math.floor(k) % 6, u = k - Math.floor(k), p = tri[a]!, q = tri[(a + 1) % 6]!, w = 1.14 + 0.1 * Math.sin(i * 2.1); return [(p[0] + (q[0] - p[0]) * u) * w, (p[1] + (q[1] - p[1]) * u) * w]; }), 0.022, 0.033, LETTUCE);
  slab(b, grow(1.08), 0.033, 0.047, HAM);
  slab(b, [[-0.066, -0.02], [-0.02, -0.066], [0.07, -0.02], [0.018, 0.05]], 0.047, 0.056, CHEESE);
  slab(b, grow(1), 0.056, 0.082, CRUST, BREAD);
  for (const [px, pz] of [[-0.018, -0.016], [0.022, -0.004], [0, 0.022]] as const) ball(b, [px, 0.087, pz], [0.006, 0.003, 0.006], CRUST, 3, 6);
  b.xf = xf;
}
/** A slice of watermelon lying flat: red flesh, pale pith, dark green skin and black seeds. */
function melon(b: Builder, x: number, y: number, z: number, yaw: number): void {
  const xf = b.xf, c = Math.cos(yaw), n = Math.sin(yaw);
  b.xf = (p) => xf([x + p[0] * c + p[2] * n, y + p[1], z + p[2] * c - p[0] * n]);
  slab(b, arc(0.115, 0, Math.PI, 14), 0, 0.028, RIND);
  slab(b, arc(0.098, 0.02, Math.PI - 0.02, 14), 0.004, 0.034, col(0xe8f0c0));
  slab(b, arc(0.084, 0.04, Math.PI - 0.04, 14), 0.008, 0.04, MELON);
  for (const [px, pz] of [[-0.045, 0.026], [-0.015, 0.052], [0.022, 0.048], [0.048, 0.022], [0, 0.024]] as const) ball(b, [px, 0.044, pz], [0.006, 0.004, 0.009], col(0x2a1c18), 3, 6);
  b.xf = xf;
}
/** A round of vertical profile: [height, radius] pairs. */
function turned(b: Builder, x: number, y: number, z: number, profile: [number, number][], colour: (i: number) => RGB, cols = 16): void {
  b.add(profile.map(([h, r]) => Array.from({ length: cols + 1 }, (_, j): V => { const a = (j / cols) * TAU; return [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r]; })), (i) => colour(i), { inside: [x, y + profile[profile.length >> 1]![0], z] });
}
/** A layered cake with pink icing, one slice pulled out, and strawberries on top. */
function cake(b: Builder, [x, , z]: V): void {
  const xf = b.xf;
  turned(b, x, 0.018, z, [[0, 0.002], [0.002, 0.15], [0.012, 0.158], [0.016, 0.13]], () => WHITE, 20);
  const layers: [number, number, RGB, number][] = [[0.03, 0.056, SPONGE, 0.11], [0.056, 0.068, JAM, 0.113], [0.068, 0.092, SPONGE, 0.11], [0.092, 0.11, PINK, 0.116]];
  const wedge = (r: number, a0: number, a1: number, dx: number, dz: number, y0: number, y1: number, c: RGB) => slab(b, [[dx, dz], ...arc(r, a0, a1, Math.ceil((a1 - a0) * 3)).map(([px, pz]): Point => [px + dx, pz + dz])], y0, y1, c);
  b.xf = (p) => xf([x + p[0], p[1], z + p[2]]);
  for (const [y0, y1, c, r] of layers) { wedge(r, 1.75, 1.75 + TAU - 0.9, 0, 0, y0, y1, c); wedge(r, 0.9, 1.7, 0.012, 0.04, y0, y1, c); }
  for (const a of [2.4, 3.6, 4.8, 6, 1.3]) { const d = a === 1.3 ? 0.1 : 0.072, p: V = [Math.cos(a) * d, 0.128, Math.sin(a) * d]; turned(b, p[0], p[1] - 0.012, p[2], [[0, 0.002], [0.012, 0.016], [0.026, 0.019], [0.034, 0.001]], () => RED, 8); ball(b, [p[0], p[1] + 0.024, p[2]], [0.009, 0.003, 0.009], LETTUCE, 3, 6); }
  b.xf = xf;
}
/** A glass jug of lemonade with a handle and a slice of lemon on the rim, and two cups. */
function drinks(b: Builder, [x, , z]: V): void {
  turned(b, x, 0.018, z, [[0, 0.002], [0.004, 0.058], [0.05, 0.074], [0.11, 0.062], [0.15, 0.044], [0.178, 0.054], [0.186, 0.048]], (i) => (i < 3 ? col(0xffcf3a) : col(0xdff0f4)));
  sweep(b, [[x + 0.05, 0.17, z], [x + 0.105, 0.155, z], [x + 0.108, 0.095, z], [x + 0.064, 0.072, z]], circleSec(0.012, 7), () => col(0xdff0f4), { up: [0, 0, 1], round: 0.6 });
  ball(b, [x - 0.05, 0.205, z], [0.008, 0.032, 0.032], YELLOW, 4, 12);
  for (const [dx, dz, c] of [[0.02, 0.14, col(0x4a90d0)], [0.13, 0.09, col(0x6fae5a)]] as const) { turned(b, x + dx, 0.018, z + dz, [[0, 0.002], [0.002, 0.028], [0.07, 0.038], [0.076, 0.034], [0.06, 0.03]], () => c, 12); ball(b, [x + dx, 0.08, z + dz], [0.029, 0.004, 0.029], col(0xffcf3a), 3, 12); }
}
/** The wicker hamper: woven rows, a red checked lining and what is still in it. */
function hamper(b: Builder): void {
  const [x, , z] = BASKET, W = 0.17, D = 0.12;
  const oval = (y: number, k: number, wave: number): V[] => Array.from({ length: 25 }, (_, i): V => { const a = (i / 24) * TAU, c = Math.cos(a), s = Math.sin(a), w = 1 + 0.03 * Math.sin(a * 12 + wave); return [x + Math.sign(c) * Math.abs(c) ** 0.6 * W * k * w, y, z + Math.sign(s) * Math.abs(s) ** 0.6 * D * k * w]; });
  for (let k = 0; k < 3; k++) sweep(b, oval(0.035 + k * 0.064, 0.9 + k * 0.06, k * Math.PI), circleSec(0.038, 5), (t) => mulc(WICKER, Math.floor(t * 24 + k) % 2 ? 1.14 : 0.82), { up: [0, 1, 0], round: 0.3 });
  sweep(b, oval(0.2, 1.06, 0), circleSec(0.02, 5), () => mulc(WICKER, 0.65), { up: [0, 1, 0], round: 0.3 });
  blob(b, [x, 0.17, z], [W * 0.98, 0.02, D * 0.98], (_i, j) => (j % 2 ? RED : CREAM), { rows: 5, cols: 20 });
  sweep(b, Array.from({ length: 13 }, (_, i): V => { const a = (i / 12) * Math.PI; return [x - Math.cos(a) * W, 0.2 + Math.sin(a) * 0.2, z]; }), circleSec(0.017, 8), (t) => mulc(WICKER, Math.floor(t * 18) % 2 ? 0.85 : 0.65), { up: [0, 0, 1], round: 0.5 });
  sweep(b, [[x + 0.02, 0.16, z], [x + 0.09, 0.25, z - 0.02], [x + 0.15, 0.31, z - 0.04]], circleSec(0.03, 10), (t) => (t > 0.2 ? mulc(CRUST, 1.25) : BREAD), { up: [0, 0, 1], round: 0.9 });
}
/** The same picnic from far off: the checks, the hamper and the cushions as plain shapes. */
function farPicnic(b: Builder): void {
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
    const x = -BW + (i * 2 * BW) / 5, z = -BD + (j * BD) / 2;
    b.add([[at(x, z), at(x + (2 * BW) / 5, z)], [at(x, z + BD / 2), at(x + (2 * BW) / 5, z + BD / 2)]], () => ((i + j) % 2 ? col(0xe4685c) : CREAM), { out: [0, 1, 0] });
  }
  const [x, , z] = BASKET;
  blob(b, [x, 0.11, z], [0.19, 0.11, 0.14], () => WICKER, { rows: 4, cols: 8 });
  for (const [seat, c] of [[SEATS.mum, col(0x4a8ac0)], [SEATS.dad, col(0x6a9a4a)], [SEATS.kid, YELLOW]] as const) blob(b, [seat[0], 0.035, seat[1]], [0.11, 0.032, 0.1], () => c, { rows: 3, cols: 8 });
  for (const [mx, mz] of [[0.56, 0.34], [0.42, 0.45]] as const) blob(b, [mx, 0.045, mz], [0.09, 0.025, 0.06], () => MELON, { rows: 3, cols: 6 });
}
const PLATE: Point = [0, -0.06], JUG: V = [0.17, 0, -0.33], CAKE: V = [-0.19, 0, -0.29];
export const picnic: StoryProp = {
  id: 'picnic', label: 'Picnic blanket', cells: 1, where: 'grass', rest: [70, 150], length: 38, hours: [[9, 18]], seasons: ['spring', 'summer', 'autumn'], weather: ['clear'],
  icon: icon('M3 17l5-7h8l5 7H3zM9 10l-1 7M15 10l1 7M5.500 13.500h13M9 6a3 3 0 0 1 6 0'),
  build(b, { lod }) {
    if (lod === 2) return farPicnic(b);
    blanket(b, lod);
    hamper(b);
    cushion(b, SEATS.mum, col(0x4a8ac0)); cushion(b, SEATS.dad, col(0x6a9a4a)); cushion(b, SEATS.kid, YELLOW);
    // watermelon already out
    melon(b, 0.56, 0.024, 0.34, 0.5); melon(b, 0.42, 0.024, 0.45, -0.4);
  },
  moving: {
    lid(b) {
      const [x, , z] = BASKET;
      slab(b, Array.from({ length: 24 }, (_, i): Point => { const a = (i / 24) * TAU, c = Math.cos(a), s = Math.sin(a); return [x + Math.sign(c) * Math.abs(c) ** 0.6 * 0.18, z - 0.065 + Math.sign(s) * Math.abs(s) ** 0.6 * 0.062]; }), 0.21, 0.236, mulc(WICKER, 0.8), mulc(WICKER, 1.12));
      for (let k = -3; k <= 3; k++) rod(b, [x + k * 0.045, 0.24, z - 0.115], [x + k * 0.045, 0.24, z - 0.015], 0.012, mulc(WICKER, 0.85));
    },
    plate(b) {
      turned(b, PLATE[0], 0.018, PLATE[1], [[0, 0.002], [0.004, 0.15], [0.02, 0.19], [0.016, 0.16], [0.012, 0.002]], (i) => (i === 1 ? col(0x4a8ac0) : WHITE), 24);
      sandwich(b, -0.072, 0.03, PLATE[1] - 0.02, 1, 0.4); sandwich(b, 0.072, 0.03, PLATE[1] - 0.035, 1, -0.5); sandwich(b, 0.005, 0.03, PLATE[1] + 0.085, 1, Math.PI);
    },
    jug(b) { drinks(b, JUG); },
    cake(b) { cake(b, CAKE); },
  },
  cast: {
    mum: { person: MUM, coat: 0x8a5aa8 }, dad: { person: DAD, coat: 0x3a80b0 }, kid: { person: KID, coat: 0xf0c020 },
    gull: { beast: CREATURES.gull, scale: 1.1 }, flyer: { beast: CREATURES['gull-flying'], scale: 1.2 }, mate: { beast: CREATURES.gull, scale: 0.85 },
    snack: { thing: (b) => sandwich(b, 0, -0.04, 0.02, 1.1) },
  },
  play(s, t) {
    const sx = Math.sign(s.entry()[0]) || 1;
    const { mum: M, dad: D, kid: K } = SEATS;
    // the family arrives, sits on the cushions (knees up, feet on the cloth) and unpacks
    const family = [['mum', M, 0, [0.1, 0.9]], ['dad', D, 0.5, [-0.1, 0.9]], ['kid', K, 1, [-sx * 0.5, 1.6]]] as const;
    for (const [name, seat, lag, face] of family) s.actor(name).walk(0.2 + lag, 3.4 + lag, [s.entry(2.4, lag * 0.5 - 0.25), s.entry(1.2, lag * 0.4 - 0.2), seat]).look(face[0], face[1], 3.4 + lag);
    const mum = s.actor('mum').pose('sit', 3.8, 33.4, SEAT).pose('reach', 4.6, 7.6).say('happy', 7.6);
    const dad = s.actor('dad').pose('sit', 4.2, 16.4, SEAT).pose('reach', 6, 8.5);
    const kid = s.actor('kid').pose('sit', 4.6, 16.2, SEAT);
    s.part('lid').turn(4, 4.6, -1.7).move(4, 4.6, 0, 0.06, -0.07).turn(8.4, 9, 1.7).move(8.4, 9, 0, -0.06, 0.07).turn(32, 32.4, -1.7).move(32, 32.4, 0, 0.06, -0.07).turn(34.2, 34.8, 1.7).move(34.2, 34.8, 0, -0.06, 0.07);
    for (const [name, x, z, from] of [['plate', PLATE[0], PLATE[1], 4.8], ['jug', JUG[0], JUG[2], 5.6], ['cake', CAKE[0], CAKE[2], 6.4]] as const) {
      // out of the hamper in a little arc, and back into it
      const back = 32.4 + (from - 4.8) * 0.4, u = ramp(t, from, from + 0.9) - ramp(t, back, back + 0.8);
      put(s, name, (BASKET[0] - x) * (1 - u), 0.18 * (1 - u) + 0.3 * Math.sin(u * Math.PI), (BASKET[2] - z) * (1 - u));
      s.part(name).hide(0, from).hide(back + 1, 38).scale(-1, -1, 0.3 + 0.7 * u);
    }
    // the kid holds up a great big sandwich and admires it
    s.actor('snack').at(0, 0.3, 0, 8.6).hide(25.4, 38);
    kid.hold('snack', 9, 15.9).pose('point', 9.2, 15.9).say('heart', 9.6);
    // a gull drops in and edges closer, a step at a time, while nobody looks
    const LAND: Point = [sx * 1.45, 0.95];
    s.actor('flyer').lift(0, 0, 1.6).walk(5.5, 8.6, [s.entry(2.4), [sx * 1.7, 0.2], LAND]).lift(6.6, 8.6, 0).hide(8.6, 15.9);
    const g = s.actor('gull').walk(8.6, 8.7, [LAND, LAND]).look(K[0], K[1], 8.7).walk(9.8, 10.4, [[sx * 1.1, 0.82]]).walk(11.4, 12, [[sx * 0.8, 0.68]]).walk(13.2, 13.8, [[sx * 0.52, 0.55]]).walk(14.8, 15.4, [[sx * 0.27, 0.46]]).pose('reach', 15.5, 16).hide(0, 8.6).hide(15.9, 23.6);
    s.actor('mate').walk(9, 12.4, [s.entry(2.4, 0.9), [-sx * 1.1, 1.0]]).look(0, 0, 12.4).hop(16, 2).hop(20, 2).say('question', 14).walk(27.5, 30, [[-sx * 0.5, 0.85]]).pose('eat', 30.2, 31.6).hop(31.8, 3).walk(32.2, 34.8, [s.entry(2.4, 0.9)]);
    // SNATCH: up it goes with the sandwich, wings beating, and round and round, the kid running underneath
    const lap = (a: number): Point => [Math.sin(a) * 1.08, Math.cos(a) * 0.9], a0 = Math.atan2(sx * 0.3, 0.6);
    const loop = (n: number): Point[] => Array.from({ length: n }, (_, i) => lap(a0 + sx * i * (TAU / 12)));
    const PROUD: Point = [sx * 0.2, 0.92];
    s.actor('flyer').at(sx * 0.27, 0.46, 0, 15.9).hold('snack', 15.9, 23.6).walk(16, 22.2, [...loop(17)]).walk(22.3, 23.5, [PROUD]).lift(15.9, 16.8, 0.42).lift(22.3, 23.5, 0).hide(23.6, 26.6);
    kid.say('alarm', 16.1).hop(16.2, 2).walk(17, 23, [K, ...loop(15)]).pose('cheer', 17.2, 22.6);
    dad.say('alarm', 16.6).pose('point', 17, 22).say('happy', 21);
    mum.say('alarm', 16.8);
    // the grown-ups' heads follow it round
    for (let k = 0; k < 6; k++) { const p = lap(a0 + sx * k * 1.45); mum.look(p[0], p[1], 16.2 + k); dad.look(p[0], p[1], 16.5 + k); }
    // down by the blanket: it shows the kid the prize, then swallows it whole and flies off
    g.walk(23.6, 23.7, [PROUD, PROUD]).look(K[0], K[1], 23.7).hold('snack', 23.6, 25.4).pose('reach', 25.2, 26).say('heart', 25.6).hop(26, 2).hide(26.6, 38);
    s.puff(PROUD[0], 0.3, PROUD[1], 25.4, 'spark');
    mum.look(PROUD[0], PROUD[1], 23.6); dad.look(PROUD[0], PROUD[1], 23.6);
    kid.walk(23.4, 24.4, [[-sx * 0.42, 0.82]]).look(PROUD[0], PROUD[1], 24.4).say('angry', 25.6).hop(26, 2);
    s.actor('flyer').walk(26.6, 30, [PROUD, [sx * 0.9, 0.3], [sx * 2.4, -0.4]]).lift(26.6, 28.4, 1.5);
    // sulk, then mum passes a slice across and all is well
    kid.walk(27.4, 29.2, [[-sx * 0.3, 0.7], K]).look(0, 1.4, 29.2).pose('sit', 29.4, 33.4, SEAT).say('heart', 31);
    mum.look(K[0], K[1], 29).pose('point', 29.6, 31);
    dad.walk(24, 25, [D]).pose('sit', 29, 33.4, SEAT).look(-0.1, 0.9, 29);
    // packing up and home
    for (const [name, seat, lag] of family) s.actor(name).walk(33.6 + lag * 0.3, 37 + lag * 0.3, [seat, s.entry(1.2, lag * 0.4 - 0.2), s.entry(2.4, lag * 0.5 - 0.25)]);
    s.sound('squeak', 15.9); s.sound('gasp', 16.3); s.sound('pop', 25.4); s.sound('squeak', 26.6);
  },
};
