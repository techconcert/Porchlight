// Hearthmoor's five story props (R15 #226), in the order of the island codes: tilting post, archery butts, pie table, maypole, dragon cave.
import { CREATURES } from '../creatures';
import { circleSec, col, mixc, mulc, sweep, type Builder, type V } from '../geo';
import type { Character } from '../people';
import type { Point, StoryKit, StoryProp } from '../stories';
import { lump } from '../wildwood/flora';
import { ball, rod, icon, CREAM, DARK, WOOD } from '../wildwood/storykit';
import { archeryButts, knight, maypole, tiltingPost } from './storygames';

const STONE = col(0x8e8b86), STONE2 = col(0x74716e), MOSS = col(0x7f9a4a), LINEN = col(0xf2ead6), OAK = col(0x7a5232);
const CRUST = col(0xe8a84a), BERRY = col(0x8a2448), MADDER = col(0xb83a2e);

// ---- dragon cave
/** The mouth of the cave, on the stage. */
const MOUTH: V = [0, 0, -0.38];
function cave(b: Builder, lod: number): void {
  const rows = [5, 3, 2][lod]!, cols = [10, 7, 5][lod]!;
  // the mound: a few great rounded boulders, mossy on top
  for (const [x, y, z, rx, ry, rz, i] of [[0, 0.3, -0.95, 0.72, 0.62, 0.52, 0], [-0.55, 0.16, -0.7, 0.38, 0.38, 0.36, 1], [0.56, 0.18, -0.74, 0.4, 0.42, 0.38, 2], [0.05, 0.74, -0.82, 0.44, 0.26, 0.38, 3]] as const)
    lump(b, [x, y, z], [rx, ry, rz], i % 2 ? STONE2 : STONE, { seed: 40 + i, rows: rows + (i === 3 ? 4 : 1), cols: cols + (i === 3 ? 8 : 1), amp: i === 3 ? 0.06 : 0.14 }); // (the top one is seen from above, lit: finer and rounder)
  // moss in soft cushions, ferns at the foot
  if (lod < 2) for (const [x, y, z, r] of [[0.02, 0.99, -0.8, 0.2], [-0.24, 0.9, -0.76, 0.13], [0.27, 0.92, -0.86, 0.14], [-0.62, 0.5, -0.66, 0.14], [0.66, 0.54, -0.72, 0.13], [-0.2, 0.84, -0.6, 0.09]] as const) lump(b, [x, y, z], [r, r * 0.36, r * 0.9], mulc(MOSS, 0.82), { seed: 7 + r * 90, rows: lod ? 3 : 5, cols: lod ? 6 : 9, amp: 0.2 });
  if (lod === 0) for (const [x, z] of [[-0.82, -0.45], [0.84, -0.5]] as const) for (let k = 0; k < 7; k++) { const a = k * 0.9, tip: V = [x + Math.cos(a) * 0.17, 0.11, z + Math.sin(a) * 0.17]; rod(b, [x, 0, z], [x + Math.cos(a) * 0.08, 0.15, z + Math.sin(a) * 0.08], 0.03, MOSS); rod(b, [x + Math.cos(a) * 0.08, 0.15, z + Math.sin(a) * 0.08], tip, 0.022, mulc(MOSS, 1.2), 0.3); }
  // the dark mouth and its arch of stones
  const [mx, , mz] = MOUTH;
  ball(b, [mx, 0.14, mz - 0.07], [0.3, 0.38, 0.09], col(0x140f12), rows, cols);
  const n = lod === 2 ? 5 : 7;
  for (let k = 0; k < n; k++) { const a = (k / (n - 1)) * Math.PI; ball(b, [mx - Math.cos(a) * 0.35, 0.09 + Math.sin(a) * 0.45, mz - 0.02], [0.12, 0.11, 0.1], mulc(STONE, k % 2 ? 1.18 : 1), lod ? 2 : 4, lod === 2 ? 5 : 8); }
  if (lod === 2) return;
  // a scorch mark, a gnawed bone and a few gold coins: somebody lives here
  for (let k = 0; k < 9; k++) { const a = k * 2.4, r = 0.08 + 0.2 * ((k * 0.37) % 1); ball(b, [Math.cos(a) * r, 0.008, -0.1 + Math.sin(a) * r * 0.6], [0.03 + 0.012 * (k % 3), 0.014, 0.03], mulc(STONE2, k % 2 ? 0.6 : 0.85), 3, 6); }
  rod(b, [-0.5, 0.035, -0.16], [-0.3, 0.035, -0.06], 0.045, CREAM);
  for (const [x, z] of [[-0.51, -0.19], [-0.54, -0.13], [-0.29, -0.09], [-0.32, -0.03]] as const) ball(b, [x, 0.04, z], 0.034, CREAM, 2, 6);
  for (const [x, z] of [[0.38, -0.22], [0.47, -0.14], [0.36, -0.08]] as const) ball(b, [x, 0.022, z], [0.048, 0.02, 0.048], col(0xf6c23c), 2, 8);
}
const dragonCave: StoryProp = {
  id: 'dragoncave', label: 'Dragon cave', cells: 1, where: 'land', near: 'rock', face: 'away', rest: [70, 160], length: 28,
  icon: icon('M3 20c0-10 4-15 9-15s9 5 9 15H3zM8 20c0-9 8-9 8 0M10.500 16h.01M13.500 16h.01'),
  build(b, { lod }) { cave(b, lod); },
  moving: {
    eyes(b) { for (const s of [-1, 1]) { ball(b, [s * 0.085, 0.24, MOUTH[2] + 0.025], [0.05, 0.062, 0.02], col(0xffd83a), 3, 7); ball(b, [s * 0.085, 0.24, MOUTH[2] + 0.045], [0.014, 0.046, 0.008], DARK, 3, 5); } },
  },
  cast: {
    knight: { person: knight }, dragon: { beast: CREATURES.dragon, scale: 1.8 },
    // the sneeze: a burst of flame, three lofted tongues that open from the nose round a yellow heart
    jet: { thing: (b, { lod }) => {
      for (const [side, up, len, w, a, c] of [[0, 0, 0.46, 0.075, col(0xffb000), col(0xd82a04)], [0.09, -0.01, 0.34, 0.045, col(0xff6600), col(0xd82a04)], [-0.09, 0, 0.36, 0.05, col(0xff6600), col(0xd82a04)], [0, 0.06, 0.26, 0.038, col(0xffe060), col(0xff6600)]] as const) {
        const N = lod ? 5 : 9, path = Array.from({ length: N }, (_, i): V => { const t = i / (N - 1); return [side * t * t + 0.018 * Math.sin(t * 7 + len * 20), 0.07 + up * Math.sin(t * Math.PI) + 0.05 * t * t, len * t]; });
        b.glow = 0.9;
        sweep(b, path, circleSec(w, lod ? 7 : 12), (t) => mixc(a, c, t), { up: [1, 0, 0], round: 0.8, scale: (t) => Math.max(0.05, t < 0.55 ? 0.3 + 1.27 * t : 1 - ((t - 0.55) / 0.45) ** 1.4) });
        b.glow = 0;
      }
    } },
  },
  play(s) {
    const sx = Math.sign(s.entry()[0]) || 1, peek: Point = [sx * 0.55, 0.42], near: Point = [sx * 0.3, 0.3], out: Point = [-sx * 0.12, 0.02];
    // the knight tiptoes up in little bursts, stopping to listen
    const k = s.actor('knight').walk(0.5, 3.2, [s.entry(), [sx * 1.3, 0.75]]).say('question', 3.3).pose('crouch', 3.4, 4.4)
      .walk(4.4, 5.8, [[sx * 0.85, 0.55]]).pose('crouch', 5.9, 6.9).walk(6.9, 8, [peek]).look(0, MOUTH[2], 8).pose('crouch', 8, 9.8).walk(9.8, 10.6, [near]).look(0, MOUTH[2], 10.6).pose('reach', 10.8, 12);
    // eyes open in the dark: he freezes
    s.part('eyes').hide(0, 9.2).hide(10.4, 10.7).hide(12.4, 28);
    k.say('alarm', 11.8).walk(12, 13, [[sx * 0.95, 0.55]]).look(0, MOUTH[2], 13);
    // out comes a very small dragon, who looks up at him, winds up and sneezes
    const d = s.actor('dragon').hide(0, 12.4).at(0, MOUTH[2] - 0.12, 0, 12.4).walk(12.4, 14.6, [out]).look(sx * 0.95, 0.55, 14.6).pose('sit', 14.8, 16)
      .pose('reach', 16.2, 17.9).pose('eat', 18, 18.8);
    for (const t of [16.3, 16.9, 17.4]) d.say('dust', t);
    for (let i = 0; i < 16; i++) { const u = i / 15; s.puff(out[0] + sx * (0.25 + 0.7 * u) + 0.1 * Math.sin(i * 2.3), 0.3 + 0.2 * Math.sin(i * 1.7), out[1] + 0.3 * u + 0.12 * Math.cos(i * 3.1), 18.1 + 0.07 * i, 'smoke'); }
    for (let i = 0; i < 9; i++) { s.puff(out[0] + sx * (0.3 + 0.09 * i), 0.22 + 0.05 * (i % 4), out[1] + 0.06 * (i % 3), 18.1 + 0.06 * i, 'dust'); s.puff(out[0] + sx * (0.3 + 0.07 * i), 0.36 + 0.06 * (i % 3), out[1] + 0.1, 18.3 + 0.1 * i, 'smoke'); }
    s.sound('pop', 18);
    s.actor('jet').at(out[0], out[1], Math.atan2(sx * 0.95 - out[0], 0.55 - out[1]), 18).lift(0, 0, 0.1).walk(18, 18.35, [[out[0] + sx * 0.2, out[1] + 0.1]]).hide(0, 18).hide(19.3, 28);
    // the knight runs for his life
    k.say('alarm', 18.5).hop(18.5, 1).pose('cheer', 18.5, 19.6).walk(19.6, 22.2, [[sx * 1.5, 0.7], s.entry()]);
    s.sound('gasp', 18.5);
    // very pleased with itself, the dragon hops, sits, and goes home
    d.say('heart', 21).hop(21.2, 2).pose('sit', 22.2, 24.8).say('music', 22.6).walk(25, 27, [[0, MOUTH[2] - 0.12]]).hide(27, 28);
  },
};

// ---- pie table
/** The goodwife who bakes: white coif and apron over woad blue. */
const baker: Character = {
  name: 'baker', kind: 'dress', build: { hips: 1.2, width: 1.14, head: 1.1 }, face: {}, hairColour: col(0x8a4a24),
  lower: 'robe', top: () => col(0x3f66a8), shoes: () => OAK, hem: () => 0.014, flare: 1.55, short: () => true,
  armBands: () => [[1.05, 1.3, LINEN]],
  trims: () => [[0.104, 0.116, OAK, 0.003]],
  dress: (c) => {
    const hr = c.hr, y = c.headY + hr * 0.42;
    c.apron(0.03, 0.135, LINEN);
    c.loft([[y - hr * 0.1, hr * 1.18, hr * 1.16, mulc(LINEN, 0.85)], [y + hr * 0.3, hr * 1.24, hr * 1.2, LINEN], [y + hr * 0.85, hr * 0.85, hr * 0.82, LINEN], [y + hr * 1.02, 0, 0, LINEN]]);
  },
};
const TOP = 0.27;
function pieTable(b: Builder, lod: number): void {
  const rows = [4, 3, 2][lod]!, cols = [12, 8, 6][lod]!;
  ball(b, [0, TOP - 0.03, 0], [0.44, 0.035, 0.32], OAK, rows, cols);
  // a madder cloth that hangs in folds, with a pale hem
  const n = lod === 2 ? 12 : lod ? 20 : 36, ring = (y: number, k: number, fold: number): V[] => Array.from({ length: n }, (_, j): V => { const a = -(j / n) * Math.PI * 2, f = k * (1 + fold * Math.sin(a * 9)); return [Math.cos(a) * f, y + fold * 0.12 * Math.cos(a * 9), Math.sin(a) * f * 0.73]; });
  b.add([ring(TOP + 0.022, 0.001, 0), ring(TOP + 0.02, 0.38, 0), ring(TOP, 0.44, 0.02), ring(TOP - 0.07, 0.46, 0.08), ring(TOP - 0.1, 0.465, 0.1)], (i) => (i > 2 ? LINEN : MADDER), { wrapJ: true, inside: [0, 0, 0] });
  // loaves and apples set out
  if (lod < 2) { for (const [x, z] of [[-0.33, 0.07], [-0.3, -0.1]] as const) { ball(b, [x, TOP + 0.062, z], [0.12, 0.055, 0.065], col(0xa8672c), rows, 9); for (const d of [-0.05, 0, 0.05]) rod(b, [x + d - 0.018, TOP + 0.113, z - 0.032], [x + d + 0.018, TOP + 0.113, z + 0.032], 0.016, col(0xf0cc8c)); } for (const [x, z] of [[0.34, 0.1], [0.37, -0.02], [0.28, 0.17]] as const) { ball(b, [x, TOP + 0.066, z], 0.048, col(0xc8302a), 4, 8); rod(b, [x, TOP + 0.105, z], [x + 0.012, TOP + 0.135, z], 0.01, OAK); } }
  for (const x of [-0.28, 0.28]) for (const z of [-0.18, 0.18]) rod(b, [x, -0.01, z], [x * 0.9, TOP - 0.03, z * 0.9], 0.065, WOOD);
  // a stool and a cask
  ball(b, [-0.66, 0.15, -0.2], [0.13, 0.04, 0.13], OAK, rows, cols);
  if (lod < 2) for (let k = 0; k < 3; k++) { const a = k * 2.1; rod(b, [-0.66 + Math.cos(a) * 0.11, -0.01, -0.2 + Math.sin(a) * 0.11], [-0.66 + Math.cos(a) * 0.06, 0.14, -0.2 + Math.sin(a) * 0.06], 0.035, WOOD); }
  ball(b, [0.68, 0.17, -0.3], [0.17, 0.2, 0.17], mulc(WOOD, 1.1), rows + 1, cols);
  for (const y of [0.09, 0.26]) if (lod < 2) ball(b, [0.68, y, -0.3], [0.168, 0.018, 0.168], STONE2, 2, cols);
  if (lod < 2) { ball(b, [0.26, TOP + 0.085, -0.17], [0.065, 0.095, 0.065], col(0xb8704a), rows, 8); ball(b, [0.26, TOP + 0.18, -0.17], [0.038, 0.022, 0.038], col(0xb8704a), 2, 7); }
}
/** A great golden pie in its tin: a deep crust wall, a crimped rim, and a woven lattice over dark berries. */
function pie(b: Builder): void {
  const n = 28, y = TOP + 0.02, Z = 0.03, round = (r: number, h: number): V[] => Array.from({ length: n + 1 }, (_, j): V => { const a = (j / n) * Math.PI * 2; return [Math.sin(a) * r, y + h, Z + Math.cos(a) * r]; });
  b.add([round(0.001, 0), round(0.23, 0), round(0.27, 0.028), round(0.245, 0.03)], (i) => mulc(col(0x8c939c), i === 2 ? 1.25 : 1), { inside: [0, y - 0.1, Z] });
  b.add([round(0.225, 0.02), round(0.25, 0.085), round(0.22, 0.095)], (i, j) => mulc(CRUST, (i ? 1 : 0.8) + 0.05 * Math.sin(j * 2.3)), { inside: [0, y + 0.05, Z] });
  b.add([round(0.22, 0.09), round(0.12, 0.11), round(0.001, 0.116)], (i, j) => mulc(BERRY, 1 + 0.25 * Math.sin(j * 2.9 + i * 4)), { out: [0, 1, 0] });
  // the crimped edge
  sweep(b, Array.from({ length: 57 }, (_, i): V => { const a = (i / 56) * Math.PI * 2; return [Math.sin(a) * 0.232, y + 0.098 + (i % 2 ? 0.012 : -0.004), Z + Math.cos(a) * 0.232]; }), circleSec(0.024, 5), (_t, m) => mulc(CRUST, m % 2 ? 1.08 : 0.94), { up: [0, 1, 0] });
  // lattice strips over and under, flat and domed
  for (const d of [-0.13, -0.044, 0.044, 0.13]) for (const across of [false, true]) {
    const half = Math.sqrt(0.22 ** 2 - d * d);
    sweep(b, Array.from({ length: 7 }, (_, i): V => { const u = -half + (i / 6) * 2 * half, h = y + 0.104 + 0.028 * (1 - (u * u + d * d) / 0.05) + (across ? 0.004 : 0); return across ? [u, h, Z + d] : [d, h, Z + u]; }), [[-0.02, 0], [0, 0.009], [0.02, 0], [0, -0.004]], () => mulc(CRUST, across ? 1.12 : 0.98), { up: [0, 1, 0] });
  }
}
const pieProp: StoryProp = {
  id: 'pietable', label: 'Pie table', cells: 1, where: 'land', near: 'home', rest: [70, 160], length: 31, hours: [[8, 18]],
  icon: icon('M4 13h16l-2 5H6l-2-5zM5 13c0-7 14-7 14 0M10 8l1 2M14 8l-1 2'),
  build(b, { lod }) { pieTable(b, lod); },
  moving: {
    pie,
    crumbs(b) {
      ball(b, [0, TOP + 0.025, 0.03], [0.26, 0.014, 0.26], col(0x8c939c), 3, 14);
      for (let k = 0; k < 14; k++) { const a = k * 2.4, r = 0.05 + 0.23 * ((k * 0.37) % 1); ball(b, [Math.cos(a) * r, TOP + 0.042, 0.03 + Math.sin(a) * r * 0.8], [0.032, 0.018, 0.026], k % 3 ? CRUST : BERRY, 2, 5); }
    },
  },
  cast: {
    baker: { person: baker }, pig: { beast: CREATURES.pig, scale: 1.55 },
    steam: { thing: (b) => { for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) ball(b, [(k - 1) * 0.07 + 0.015 * Math.sin(i * 2 + k), 0.03 * i, 0], 0.016 - 0.0025 * i, LINEN, 3, 6); } },
    pin: { thing: (b) => { rod(b, [0, 0, -0.02], [0, 0.1, 0.2], 0.035, WOOD); rod(b, [0, 0.03, 0.04], [0, 0.085, 0.16], 0.085, col(0xd9b27a)); } },
  },
  play(s) {
    const sx = Math.sign(s.entry()[0]) || 1;
    // the baker sets the pie down to cool, admires it and goes to the cask side
    const b = s.actor('baker').walk(0.3, 4, [s.entry(), [sx * 0.9, 0.35], [0, 0.48]]).look(0, 0, 4).pose('reach', 4.1, 5.4).say('happy', 5.6).walk(7.2, 9.4, [[sx * 1.15, -0.15], s.entry(1.9, -0.4)]).look(sx * 4, -0.4, 9.4);
    // (she carries it at her waist until it is down)
    s.part('crumbs').hide(0, 17.4);
    s.actor('steam').hide(0, 4.8).at(0, 0.03, 0, 4.8).lift(0, 0, TOP + 0.15).hide(14, 31);
    s.part('pie').hide(0, 0.6).hide(17.4, 31).follow('baker', 0.6, 4.6, [0, 0.17, 0.14]);
    // the pig creeps out, sniffs, rears up to the table and eats the lot
    const p = s.actor('pig').walk(8.5, 12.2, [s.entry(2.4, 0.3), [sx * 0.9, 0.8], [0, 0.48]]).look(0, 0, 12.2).say('question', 12.3).pose('reach', 13.4, 18).say('heart', 15.6);
    for (let t = 14; t < 17.6; t += 0.45) s.puff(0, TOP + 0.14, 0.14, t, 'dust');
    s.sound('squeak', 12.4);
    // she sees it: an angry chase twice round the table, rolling pin high
    b.hold('pin', 17, 31).look(0, 0.4, 17).say('angry', 17.6).pose('cheer', 17.8, 18.9);
    s.sound('gasp', 17.6);
    const ring = (from: number, laps: number, r: number): Point[] => Array.from({ length: Math.ceil(laps * 10) + 1 }, (_, i): Point => { const a = from + sx * (i / 10) * Math.PI * 2; return [Math.sin(a) * r * 1.2, Math.cos(a) * r]; });
    p.say('alarm', 18.2).hop(18.2, 1).walk(18.8, 26, ring(0, 2, 0.68));
    b.walk(19, 19.8, [[sx * 0.82, 0.05]]).walk(19.8, 26.4, ring(sx * Math.PI * 0.5, 1.6, 0.72));
    for (const t of [20, 22, 24]) b.say('angry', t);
    p.walk(26, 29, [[sx * 1.4, 0.5], s.entry()]).say('happy', 26.6);
    // and she is left shaking the pin after it
    b.walk(26.4, 27.6, [[sx * 0.8, 0.62]]).look(sx * 4, 0.6, 27.6).pose('cheer', 27.7, 29.2).say('angry', 27.8).walk(29.4, 30.9, [s.entry()]);
  },
};

export const stories: StoryKit = { props: [tiltingPost, archeryButts, pieProp, maypole, dragonCave] };
