// Lantern Valley's festival props (R15 #225): lion dance drum, floating lantern stand, fireworks rack.
import { CREATURES } from '../creatures';
import { beam, circleSec, col, mixc, mulc, sweep, type Builder, type RGB, type V } from '../geo';
import type { Character } from '../people';
import type { Point, StoryProp } from '../stories';
import { ball, rod, icon, CREAM, DARK, PALEWOOD, WOOD, TAU } from '../wildwood/storykit';
import * as hair from '../hairkit';
import { lanternCast } from './cast';
import { LRED, LGOLD, BAMBOO, lantern, pool, stick } from './storybits';

const player = (name: string, top: number, band: number): Character => ({
  name, kind: 'adult', hairColour: col(0x221c22), build: { width: 1.06 }, face: { brows: 'thick', ears: true },
  top: () => col(top), pants: () => col(band), shoes: () => col(0x26222a), hem: () => 0.064, flare: 1.15, cuffWidth: 1.2,
  trims: () => [[0.096, 0.112, LGOLD, 0.003]], legBands: () => [[1.4, 2, CREAM]],
  hair: hair.crop,
  dress: (c) => c.roll(c.headY + c.hr * 0.55, c.hr * 0.13, c.hr * 0.1, col(band), c.hr * 1.08, c.hr * 1.04),
});
const DRUMMER = player('drummer', 0x2f4a6e, 0xc84a2e), FRONT = player('lion dancer', 0xe9b23a, 0xc84a2e), REAR = player('lion dancer', 0xf4ecd8, 0xc84a2e), MASTER = player('fireworks master', 0x6e2f56, 0x2b3a52);

// ---------------------------------------------------------------------------------------------- lion dance drum
const DX = -0.72, DZ = -0.4, ORANGE = col(0xf0701e), WHITE = col(0xfbf6ea), JADE = col(0x2f9a7a);
/** The lion's head, worn over the front dancer's head and shoulders. */
function lionHead(b: Builder, lod: number): void {
  const y = 0.4;
  ball(b, [0, y + 0.02, 0.02], [0.17, 0.14, 0.15], LRED, lod ? 7 : 12, lod ? 12 : 22);
  ball(b, [0, y - 0.04, 0.13], [0.13, 0.055, 0.09], ORANGE, 7, 14); // muzzle
  ball(b, [0, y - 0.105, 0.11], [0.11, 0.032, 0.085], LRED, 6, 14); // lower jaw
  ball(b, [0, y - 0.078, 0.13], [0.09, 0.02, 0.07], DARK, 4, 10);
  for (let k = -3; k <= 3; k++) ball(b, [k * 0.03, y - 0.135 + Math.abs(k) * 0.006, 0.12 - k * k * 0.006], [0.02, 0.035, 0.018], WHITE, 4, 7); // beard
  ball(b, [0, y - 0.015, 0.212], [0.04, 0.028, 0.026], LGOLD, 6, 10);
  for (const s of [-1, 1]) {
    ball(b, [s * 0.072, y + 0.055, 0.13], [0.05, 0.054, 0.035], WHITE, 7, 12);
    ball(b, [s * 0.07, y + 0.05, 0.163], [0.025, 0.03, 0.012], DARK, 5, 9);
    for (let k = 0; k < 4; k++) ball(b, [s * (0.028 + k * 0.034), y + 0.112 + Math.sin(k + 0.6) * 0.016, 0.115 - k * 0.014], 0.027, k % 2 ? WHITE : LGOLD, 4, 8); // brows
    sweep(b, [[s * 0.13, y + 0.08, 0], [s * 0.2, y + 0.14, -0.01], [s * 0.215, y + 0.2, 0]], circleSec(0.048, 8), (t) => mixc(ORANGE, WHITE, t > 0.7 ? 1 : 0), { up: [0, 0, 1], round: 0.8, scale: (t) => 1 - 0.7 * t });
  }
  sweep(b, [[0, y + 0.14, 0.06], [0, y + 0.21, 0.075], [0, y + 0.25, 0.055]], circleSec(0.04, 9), () => LGOLD, { up: [1, 0, 0], round: 0.8, scale: (t) => 1 - 0.6 * t });
  ball(b, [0, y + 0.085, 0.158], 0.026, JADE, 5, 9);
  for (let k = -3; k <= 3; k++) { ball(b, [k * 0.045, y + 0.135 - k * k * 0.007, -0.04], [0.028, 0.024, 0.03], k % 2 ? WHITE : LGOLD, 4, 8); ball(b, [k * 0.047, y + 0.06 - k * k * 0.006, -0.125 + k * k * 0.004], [0.03, 0.028, 0.024], k % 2 ? LGOLD : WHITE, 4, 8); }
}
/** A run of the lion's cloth body from z0 to z1: humped, in folds, with a gold band and a white fringe. */
function lionBody(b: Builder, z0: number, z1: number, lod: number): void {
  const N = lod ? 5 : 9, M = lod ? 14 : 24;
  const at = (i: number, j: number): V => { const u = i / N, a = (j / M) * Math.PI - Math.PI / 2, fold = 1 + 0.08 * Math.sin(j * 1.9) * Math.abs(Math.sin(a)); return [Math.sin(a) * 0.135 * fold, 0.17 + Math.cos(a) * (0.285 + 0.035 * Math.sin(Math.PI * u)) + 0.012 * Math.sin(i * 2 + j), z0 + (z1 - z0) * u]; };
  b.add(Array.from({ length: N + 1 }, (_, i) => Array.from({ length: M + 1 }, (_, j) => at(i, j))), (i, j) => (j < 3 || j > M - 3 ? LGOLD : (i + Math.floor(j / 3)) % 2 ? LRED : ORANGE), { out: [0, 1, 0] });
  for (const j of [0, M]) for (let k = 0; k <= (lod ? 4 : 8); k++) { const p = at((k / (lod ? 4 : 8)) * N, j); ball(b, [p[0], p[1] - 0.012, p[2]], [0.024, 0.032, 0.028], WHITE, 3, 6); }
}
export const lionDrum: StoryProp = {
  id: 'liondrum', label: 'Lion drum', cells: 1, where: 'land', rest: [70, 160], length: 32, hours: [[9, 22]],
  icon: icon('M4 8c0-4 16-4 16 0s-16 4-16 0zM4 8v7c0 5 16 5 16 0V8M7 2l4 4M17 2l-4 4'),
  build(b, { lod }) {
    // the stand: crossed legs, then the barrel drum with its hide and studs
    for (const s of [-1, 1]) for (const d of [-1, 1]) stick(b, [DX + s * 0.19, 0, DZ + d * 0.17], [DX - s * 0.08, 0.18, DZ + d * 0.14], 0.04, WOOD, lod);
    sweep(b, [0, 1, 2, 3, 4].map((k): V => [DX, 0.13 + k * 0.06, DZ]), circleSec(0.2, lod === 2 ? 8 : lod ? 12 : 24), (t) => (t < 0.12 || t > 0.88 ? LGOLD : LRED), { up: [0, 0, 1], round: 0.12, scale: (t) => 1 + 0.2 * Math.sin(Math.PI * t) });
    ball(b, [DX, 0.4, DZ], [0.19, 0.016, 0.19], col(0xf0dcb0), 4, lod ? 10 : 22);
    if (lod === 0) for (let k = 0; k < 18; k++) { const a = (k / 18) * TAU; ball(b, [DX + Math.cos(a) * 0.202, 0.365, DZ + Math.sin(a) * 0.202], 0.014, LGOLD, 3, 6); }
    // two festival banners with swallow tails
    for (const [x, c] of [[-0.3, LRED], [0.95, LGOLD]] as const) {
      const z = -0.85;
      stick(b, [x, 0, z], [x, 0.92, z], 0.032, BAMBOO, lod);
      ball(b, [x, 0.94, z], 0.032, LGOLD, 4, 8);
      const N = lod === 2 ? 2 : 7;
      b.add(Array.from({ length: N + 1 }, (_, i) => { const u = i / N; return Array.from({ length: 5 }, (_, j): V => [x + 0.02 + 0.23 * (j / 4), 0.89 - u * 0.5 + (i === N && j === 2 ? 0.09 : 0), z + 0.028 * Math.sin(j * 1.5 + u * 3)]); }), (i, j) => mulc(c, (j % 2 ? 1.08 : 0.92) * (i === 0 ? 0.7 : 1)), { out: [0, 0, 1] });
      stick(b, [x, 0.89, z], [x + 0.26, 0.89, z], 0.018, WOOD, lod);
    }
  },
  moving: {
    skin(b) { ball(b, [DX, 0.418, DZ], [0.12, 0.004, 0.12], col(0xc84a2e), 3, 16); ball(b, [DX, 0.421, DZ], [0.07, 0.004, 0.07], col(0xf0dcb0), 3, 14); },
  },
  cast: {
    drummer: { person: DRUMMER }, front: { person: FRONT }, rear: { person: REAR },
    head: { thing: (b, o) => lionHead(b, o.lod) }, fore: { thing: (b, o) => lionBody(b, -0.18, 0.04, o.lod) },
    hind: { thing: (b, o) => { lionBody(b, -0.2, 0.19, o.lod); sweep(b, [[0, 0.41, -0.18], [0, 0.48, -0.27], [0, 0.58, -0.29]], circleSec(0.045, 8), (t) => (t > 0.55 ? WHITE : ORANGE), { up: [1, 0, 0], round: 0.9, scale: (t) => 0.7 + 0.6 * Math.sin(Math.PI * t * 0.8) }); } },
    stick: { thing: (b) => { rod(b, [0, -0.02, 0], [0, 0.08, 0.09], 0.018, PALEWOOD); ball(b, [0, 0.085, 0.096], 0.026, LRED, 5, 8); } },
  },
  play(s, t) {
    const post: Point = [DX - 0.34, DZ + 0.02], e = s.entry(), sx = Math.sign(e[0]) || 1;
    const C: Point = [0.28, 0.42], R = 0.42, on = (a: number): Point => [C[0] + Math.sin(a) * R, C[1] + Math.cos(a) * R];
    const round = (a0: number): Point[] => Array.from({ length: 15 }, (_, i) => on(a0 + (i / 14) * TAU * 1.15));
    const way = (end: Point): Point[] => (e[1] > 0.3 ? [e, end] : [e, [sx * 1.35, -0.1], [sx * 1.2, 0.7], end]);
    const drum = s.actor('drummer').walk(0.2, 3.2, e[1] > 0.3 ? [e, [-1.3, 0.2], post] : [e, post]).look(DX, DZ, 3.2).hold('stick', 3, 27).say('music', 4);
    for (let k = 4; k < 14.4; k += 0.8) { drum.pose('reach', k, k + 0.62); s.puff(DX, 0.45, DZ, k + 0.3, 'dust'); }
    // the lion comes in and dances its round
    const f = s.actor('front').walk(1.5, 5.5, way(on(0))).walk(5.6, 11.6, round(0)).walk(11.8, 13, [[0.3, 0.7]]).look(0.3, 3, 13);
    const r = s.actor('rear').walk(1.9, 5.6, way(on(-0.85))).walk(5.6, 11.6, round(-0.85)).walk(11.8, 13, [[0.3, 0.34]]).look(0.3, 3, 13.4);
    // it nods off; BOOM; the head flies, and there the dancer stands
    f.pose('crouch', 14.4, 16.9).say('sleep', 14.6).say('alarm', 17.1).hop(17.1, 2).look(0.3, 0, 19).look(0.3, 3, 20.6).say('happy', 22);
    r.pose('crouch', 14.4, 16.9).hop(17.2, 1).say('question', 18.2);
    drum.look(0.3, 0.6, 14.8).say('question', 15.2).pose('cheer', 16.2, 17.1).look(DX, DZ, 16.2).pose('reach', 17, 17.4).look(0.3, 0.6, 17.6).say('happy', 18.8).hop(18.8, 3);
    s.sound('thud', 17); s.sound('cheer', 22); s.sound('music', 4); s.sound('music', 8);
    s.puff(DX, 0.5, DZ, 17, 'spark');
    // the costume rides the dancers' own ways (the same paths, a shade ahead and behind)
    const head = s.actor('head').walk(1.5, 5.5, way(on(0))).walk(5.6, 11.6, round(0)).walk(11.8, 13, [[0.3, 0.7]]).look(0.3, 3, 13).lift(14.4, 15.4, -0.09).lift(17, 17.45, 0.55).lift(19.3, 20, 0).spin(17, 19.8, 2);
    for (let k = 4.4; k < 11.4; k += 0.8) { head.hop(k, 1); s.actor('fore').hop(k, 1); }
    head.hop(22, 3); s.actor('fore').hop(22, 3);
    s.actor('fore').walk(1.5, 5.5, way(on(0))).walk(5.6, 11.6, round(0)).walk(11.8, 13, [[0.3, 0.7]]).look(0.3, 3, 13).lift(14.4, 15.4, -0.07).lift(17, 17.3, 0);
    s.actor('hind').walk(1.9, 5.6, way(on(-0.85))).walk(5.6, 11.6, round(-0.85)).walk(11.8, 13, [[0.3, 0.34]]).look(0.3, 3, 13.4).lift(14.4, 15.4, -0.07).lift(17, 17.3, 0);
    // off they go, lion first
    const out: Point = e, mid: Point = e[1] > 0.3 ? s.entry(1.4) : [sx * 1.25, 0.6];
    for (const [n, k] of [['head', 0], ['fore', 0], ['front', 0], ['hind', 0.15], ['rear', 0.15]] as const) s.actor(n).walk(25 + k, 30.5 + k, [mid, out]);
    s.actor('drummer').walk(27, 31.5, e[1] > 0.3 ? [[-1.3, 0.2], out] : [out]);
    void t;
  },
};

// ---------------------------------------------------------------------------------------------- floating lantern stand
const PZ = 0.22, BOATS: readonly (readonly [number, number, number])[] = [[-0.45, 0.12, 0], [0.2, 0.3, 1], [0.5, 0.05, 2]];
/** A lotus lantern afloat: petals round a glowing paper box. */
function boat(b: Builder, x: number, z: number, colour: RGB, lod: number): void {
  const n = lod ? 5 : 7;
  ball(b, [x, 0.062, z], [0.1, 0.022, 0.1], col(0x4f8a48), lod ? 2 : 4, lod ? 6 : 12);
  for (let k = 0; k < n; k++) { const a = (k / n) * TAU; ball(b, [x + Math.cos(a) * 0.082, 0.085, z + Math.sin(a) * 0.082], [0.036 + 0.008 * lod, 0.03, 0.036 + 0.008 * lod], colour, lod ? 2 : 4, lod ? 4 : 7); }
  b.glow = 0.7;
  if (lod === 0) beam(b, [x, 0.08, z], [x, 0.17, z], 0.085, 0.085, 0.025, () => col(0xffd27a));
  else stick(b, [x, 0.08, z], [x, 0.17, z], 0.085, col(0xffd27a), lod);
  ball(b, [x, 0.19, z], [0.014, 0.028, 0.014], col(0xffb030), lod ? 2 : 4, lod ? 4 : 8);
  b.glow = 0;
}
const BOAT_C = [col(0xf48aa8), col(0xf0602e), col(0xf7c338)];
export const lanternStand: StoryProp = {
  id: 'lanternstand', label: 'Floating lanterns', cells: 1, where: 'land', rest: [70, 160], length: 30, hours: [[17, 23]],
  icon: icon('M8 6h8v9H8zM12 3v3M4 17q4 4 8 0t8 0M4 21q4 2 8 0t8 0'),
  build(b, { lod }) {
    pool(b, 0, PZ, 0.86, 0.5, lod);
    // the stand: a bamboo frame hung with lanterns
    for (const x of [-0.66, 0.66]) stick(b, [x, 0, -0.55], [x, 0.66, -0.55], 0.045, BAMBOO, lod);
    stick(b, [-0.74, 0.65, -0.55], [0.74, 0.65, -0.55], 0.04, col(0x7a2420), lod);
    [LRED, LGOLD, LRED].forEach((c, k) => lantern(b, -0.4 + k * 0.4, 0.5, -0.55, k === 1 ? 1.15 : 0.95, lod, c));
    if (lod === 2) return;
    // a low table with lanterns waiting
    beam(b, [-0.34, 0.11, -0.45], [0.34, 0.11, -0.45], 0.2, 0.03, 0.012, () => PALEWOOD);
    for (const x of [-0.3, 0.3]) stick(b, [x, 0, -0.45], [x, 0.11, -0.45], 0.035, WOOD, lod);
    for (let k = 0; k < 3; k++) { const x = -0.2 + k * 0.2; ball(b, [x, 0.14, -0.45], [0.075, 0.016, 0.065], BOAT_C[k]!, lod ? 2 : 3, lod ? 5 : 9); stick(b, [x, 0.15, -0.45], [x, 0.21, -0.45], 0.065, CREAM, lod); }
  },
  idle(s, t) { for (let k = 0; k < 3; k++) s.part(`boat${k}`).move(0, 0, 0.035 * Math.sin(t * 0.5 + k * 2), 0.006 * Math.sin(t * 2 + k), 0.025 * Math.cos(t * 0.4 + k)).turn(0, 0, 0, t * 0.15 * (k % 2 ? 1 : -1), 0); },
  moving: { boat0: (b, o) => boat(b, BOATS[0]![0], BOATS[0]![1], BOAT_C[0]!, o.lod), boat1: (b, o) => boat(b, BOATS[1]![0], BOATS[1]![1], BOAT_C[1]!, o.lod), boat2: (b, o) => boat(b, BOATS[2]![0], BOATS[2]![1], BOAT_C[2]!, o.lod) },
  cast: { child: { person: lanternCast[1]! }, lady: { person: lanternCast[3]! }, duck: { beast: CREATURES.duck, scale: 1.25 } },
  play(s, t) {
    const e = s.entry(), sx = Math.sign(e[0]) || 1;
    const way = (end: Point): Point[] => (e[1] > 0.3 ? [e, end] : [e, [sx * 1.35, -0.1], end]);
    // the two come to set their lanterns on the water: the pond starts with one, the others are theirs
    const cp: Point = [-0.62, 0.82], lp: Point = [0.72, 0.76];
    const child = s.actor('child').walk(0.3, 4.2, way(cp)).look(-0.45, 0.12, 4.2).pose('crouch', 4.6, 7).say('heart', 7.2);
    const lady = s.actor('lady').walk(1.2, 5, way(lp)).look(0.5, 0.05, 5).pose('crouch', 5.6, 8);
    s.part('boat0').hide(0, 5.6); s.part('boat2').hide(0, 6.8);
    s.puff(-0.45, 0.12, 0.12, 5.6, 'splash'); s.puff(0.5, 0.12, 0.05, 6.8, 'splash');
    // a duck paddles in, climbs aboard the biggest and sails it round like a captain
    const [bx, bz] = BOATS[1]!, side: Point = [bx + sx * 0.3, bz + 0.08];
    const duck = s.actor('duck').walk(7, 11, way([sx * 1.1, 0.35])).walk(11, 12.4, [side]).lift(11, 11.4, 0.01).say('question', 12.5).hop(13.2, 1).ride('boat1', 13.4, 23, [bx, 0.11, bz]).pose('sit', 13.4, 23);
    const a = Math.max(0, Math.min(1, (t - 15) / 7)) * TAU;
    s.part('boat1').move(13.4, 13.8, 0, -0.02, 0).move(0, 0, -0.45 * Math.sin(a), 0, -0.17 * (1 - Math.cos(a)));
    child.say('alarm', 13.6).hop(13.6, 2).look(0, PZ, 15).pose('cheer', 18, 21).hop(18, 4).say('happy', 18.2);
    lady.say('question', 14).look(0, PZ, 15).pose('point', 15, 17.5).say('happy', 19.5);
    s.puff(bx, 0.1, bz, 13.4, 'splash'); s.puff(bx, 0.16, bz, 16.5, 'heart');
    duck.say('music', 17);
    // hops ashore and waddles off, pleased
    duck.lift(23, 23.4, 0).walk(23.2, 24.4, [[sx * 1.1, 0.5]]).walk(24.4, 29.4, [e]);
    child.walk(25.4, 29.6, way(cp).reverse()); lady.walk(25.8, 29.9, way(lp).reverse());
    s.sound('splash', 13.4); s.sound('honk', 17); s.sound('cheer', 18);
  },
};

// ---------------------------------------------------------------------------------------------- fireworks rack
const RZ = -0.35, RX = [-0.3, 0, 0.3] as const;
function rocket(b: Builder, x: number, y: number, z: number, lod: number, colour: RGB): void {
  stick(b, [x, y - 0.12, z + 0.03], [x, y + 0.16, z + 0.03], 0.014, BAMBOO, lod);
  sweep(b, [[x, y + 0.04, z + 0.055], [x, y + 0.2, z + 0.055]], circleSec(0.042, lod ? 5 : 12), (t) => (Math.abs(t - 0.5) < 0.16 ? LGOLD : colour), { up: [0, 0, 1], round: 0.2 });
  sweep(b, [[x, y + 0.19, z + 0.055], [x, y + 0.245, z + 0.055], [x, y + 0.29, z + 0.055]], circleSec(0.052, lod ? 5 : 12), () => col(0x2f4a7a), { up: [0, 0, 1], round: 0.4, scale: (t) => 1 - 0.9 * t });
}
const ROCKET_C = [LRED, col(0x3f9a70), col(0xc8408a)];
/** A round shell of soft sparks about (0, cy, z). */
const SKY = 1.35, BR = 0.5;
function burst(b: Builder, x: number, c: RGB, hi: RGB, lod: number): void {
  const n = lod ? 18 : 34;
  b.glow = 1;
  for (let k = 0; k < n; k++) {
    const u = 1 - (2 * (k + 0.5)) / n, r = Math.sqrt(1 - u * u), a = k * 2.39996;
    const at = (d: number): V => [x + Math.cos(a) * r * BR * d, SKY + u * BR * d - 0.05 * d * d, RZ + Math.sin(a) * r * BR * d];
    // each spark trails back towards the middle, drooping, with a bright head
    for (const [d, w] of lod ? [[1, 0.022]] as const : [[1, 0.015], [0.6, 0.01]] as const) sweep(b, [at(d * 0.62), at(d * 0.82), at(d)], circleSec(w, lod ? 4 : 7), (t) => (t > 0.8 ? hi : c), { up: [0, 0, 1], round: 0.9, scale: (t) => 0.15 + 0.85 * t });
  }
  b.glow = 0;
}
export const fireworksRack: StoryProp = {
  id: 'fireworks', label: 'Fireworks', cells: 1, where: 'land', rest: [80, 180], length: 30, hours: [[18, 23]],
  icon: icon('M12 3v5M12 14v7M3 11h5M16 11h5M6 5l3.500 3.500M18 5l-3.500 3.500M6 18l3.500-4M18 18l-3.500-4'),
  build(b, { lod }) {
    for (const x of [-0.48, 0.48]) { stick(b, [x, 0, RZ + 0.14], [x, 0.44, RZ], 0.045, WOOD, lod); stick(b, [x, 0, RZ - 0.2], [x, 0.44, RZ], 0.045, WOOD, lod); }
    for (const y of [0.2, 0.4]) stick(b, [-0.54, y, RZ + 0.02], [0.54, y, RZ + 0.02], 0.032, col(0x7a2420), lod);
    // a tub of spare rockets and a red crate
    sweep(b, [[0.72, 0.005, RZ - 0.05], [0.72, 0.17, RZ - 0.05]], circleSec(0.11, lod ? 6 : 16), (_t, m) => mulc(WOOD, m % 2 ? 1.2 : 0.95), { up: [0, 0, 1], round: 0.15 });
    if (lod < 2) {
      for (let k = 0; k < 3; k++) rocket(b, 0.67 + k * 0.05, 0.14 + 0.02 * (k % 2), RZ - 0.1 + 0.03 * k, 1, ROCKET_C[k]!);
      beam(b, [-0.82, 0.07, RZ], [-0.6, 0.07, RZ], 0.18, 0.13, 0.025, () => LRED);
      ball(b, [-0.71, 0.14, RZ], [0.05, 0.008, 0.05], LGOLD, 3, 10);
    }
  },
  moving: {
    r0: (b, o) => rocket(b, RX[0], 0.3, RZ, o.lod, ROCKET_C[0]!), r1: (b, o) => rocket(b, RX[1], 0.3, RZ, o.lod, ROCKET_C[1]!), r2: (b, o) => rocket(b, RX[2], 0.3, RZ, o.lod, ROCKET_C[2]!),
    b0: (b, o) => burst(b, -0.5, col(0xff4a30), col(0xffc040), o.lod), b1: (b, o) => burst(b, 0.5, col(0x40e8a0), col(0xe8ffb0), o.lod), b2: (b, o) => burst(b, 0, col(0xffb820), col(0xfff0b0), o.lod), b3: (b, o) => burst(b, 0.1, col(0xff60b0), col(0xffd0ec), o.lod),
  },
  cast: {
    master: { person: MASTER }, child: { person: lanternCast[1]! },
    taper: { thing: (b) => { rod(b, [0, -0.01, 0], [0, 0.07, 0.12], 0.014, PALEWOOD); b.glow = 1; ball(b, [0, 0.076, 0.13], 0.022, col(0xff8a20), 5, 8); b.glow = 0; } },
  },
  play(s) {
    const e = s.entry(), sx = Math.sign(e[0]) || 1;
    const way = (end: Point): Point[] => (e[1] > 0.3 ? [e, end] : [e, [sx * 1.3, 0.1], end]);
    const spot = (x: number): Point => [x - 0.08, RZ + 0.42], watch: Point = [0.75, 0.72];
    const m = s.actor('master').walk(0.3, 3.4, way(spot(RX[0]))).hold('taper', 0.3, 27).look(RX[0], RZ, 3.4);
    const kid = s.actor('child').walk(1, 4.6, way(watch)).look(0, RZ, 4.6).say('happy', 5);
    /** Light at t0: a fuse fizz, the climb, the shell opening, then sinking and dying away. */
    const launch = (r: string, b: string, x: number, bx: number, t0: number) => {
      for (let k = 0; k < 4; k++) s.puff(x, 0.32, RZ + 0.08, t0 + k * 0.2, 'spark');
      s.part(r).move(t0 + 0.8, t0 + 1.8, bx - x, SKY - 0.45, 0).hide(t0 + 1.8, 28.5).move(28.4, 28.5, x - bx, 0.45 - SKY, 0);
      for (let k = 0; k < 8; k++) s.puff(x + (bx - x) * (k / 8), 0.3 + (SKY - 0.4) * (k / 8) ** 1.4, RZ + 0.05, t0 + 0.8 + k * 0.12, 'spark');
      const o = t0 + 1.8;
      // (a part scales about its foot: the move keeps the shell's middle in place while it grows)
      s.part(b).hide(0, o).hide(o + 2.6, 30).scale(0, 0, 0.12).scale(o, o + 0.7, 8.33).move(0, 0, 0, BR * 0.88, 0).move(o, o + 0.7, 0, -BR * 0.88, 0)
        .scale(o + 1.3, o + 2.6, 0.3).move(o + 0.8, o + 2.6, 0, 0.05, 0);
      s.sound('whoosh', t0 + 0.8); s.sound('pop', o);
    };
    m.pose('reach', 3.8, 5).walk(5.2, 6, [[spot(RX[0])[0] - 0.14, 0.34]]).look(0, RZ, 6);
    launch('r0', 'b0', RX[0], -0.5, 4.4);
    kid.pose('cheer', 6.2, 8.2).hop(6.3, 3);
    // the second fizzles, climbs a little way and comes back to his feet
    m.walk(8.4, 9.4, [spot(RX[1])]).look(RX[1], RZ, 9.4).pose('reach', 9.6, 10.6).walk(11, 11.8, [[-0.34, 0.5]]);
    for (let k = 0; k < 4; k++) s.puff(RX[1], 0.32, RZ + 0.08, 10 + k * 0.2, 'spark');
    s.part('r1').move(11, 11.7, -0.05, 0.6, 0.2).move(11.7, 12.5, 0.15, -0.88, 0.45).turn(11.7, 12.5, 0, 0, -1.5).hide(16, 28.5).move(28.4, 28.5, -0.1, 0.28, -0.65).turn(28.4, 28.5, 0, 0, 1.5);
    m.look(0.1, RZ + 0.65, 12.4).say('question', 12.6).pose('crouch', 13, 15.9).say('alarm', 16).pose('fall', 16.1, 18.6);
    for (let k = 0; k < 3; k++) { s.puff(0.1 - 0.08 * k, 0.1 + 0.06 * k, RZ + 0.66, 16 + k * 0.08, 'smoke'); s.puff(0.02 - 0.08 * k, 0.12 + 0.08 * k, 0.45, 16.1 + k * 0.1, 'dust'); s.puff(-0.34, 0.25 + 0.05 * k, 0.5, 17 + k * 0.6, 'smoke'); }
    s.puff(0.1, 0.1, RZ + 0.66, 16, 'spark'); s.sound('bonk', 16);
    kid.say('alarm', 16.2).say('happy', 18).hop(18, 4).pose('cheer', 18, 19.6);
    // up again, dusts himself off, and the finale
    m.walk(19, 20, [spot(RX[2])]).look(RX[2], RZ, 20).pose('reach', 20.1, 21).walk(21.1, 22, [[0.1, 0.72]]).look(0, RZ, 22);
    launch('r2', 'b2', RX[2], 0, 20.4);
    // (two more from the tub behind)
    for (const [b, o] of [['b1', 23], ['b3', 24]] as const) { s.part(b).hide(0, o).hide(o + 2.6, 30).scale(0, 0, 0.12).scale(o, o + 0.7, 8.33).move(0, 0, 0, BR * 0.88, 0).move(o, o + 0.7, 0, -BR * 0.88, 0).scale(o + 1.3, o + 2.6, 0.3); s.sound('pop', o); }
    m.pose('cheer', 22.6, 25.4).say('heart', 23); kid.pose('cheer', 22.4, 25.4).hop(22.5, 5);
    m.walk(26, 29.6, way(spot(RX[2])).reverse()); kid.walk(26, 29.8, way(watch).reverse());
  },
};
