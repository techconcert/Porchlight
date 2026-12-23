// Hearthmoor's games on the green (R15 #226): the tilting post, the archery butts and the maypole.
import { BEASTS, CREATURES } from '../creatures';
import { circleSec, col, mulc, sweep, type Builder, type RGB, type V } from '../geo';
import type { Point, StoryProp } from '../stories';
import { ball, rod, icon, CREAM, DARK, WOOD } from '../wildwood/storykit';
import { hearthCast } from './cast';
import { buttons, strap } from '../castkit';
import type { Character } from '../people';

const OAK = col(0x7a5232), STRAW = col(0xd2ac58), STRAW2 = col(0xa8833a), RED = col(0xc0382c), WHITE = col(0xf6efdc), BLUE = col(0x2f62b0), GOLD = col(0xf2c23a), GREEN = col(0x5a8a3a), SACK = col(0xc4a870);
const [, page, guard, miller, , , lady, minstrel] = hearthCast;

const IRON = col(0xaab2bc), PLUME = col(0xc8342a), MADDER = col(0xb83a2e);

/** A knight in bright plate with a tall red plume. */
export const knight: Character = {
  name: 'knight', kind: 'adult', tall: 0.04,
  build: { width: 1.16, shoulders: 1.15, head: 1.08 }, face: { beard: 'moustache', brows: 'thick' }, hairColour: col(0x6a4020),
  top: () => IRON, sleeve: () => IRON, pants: () => mulc(IRON, 0.82), shoes: () => mulc(IRON, 0.62), hands: () => mulc(IRON, 0.7), shoeLen: 1.3, hem: () => 0.072,
  armBands: () => [[0.5, 0.64, mulc(IRON, 0.65)], [1.2, 1.36, mulc(IRON, 0.65)]],
  trims: () => [[0.096, 0.11, OAK, 0.004]],
  dress: (c) => {
    const hr = c.hr, y = c.headY + hr * 0.45;
    c.apron(0.05, 0.162, MADDER);
    strap(c, [[-0.03, 0.163], [0.03, 0.11]], col(0xeac04a), 0.005);
    buttons(c, [0.14], col(0xeac04a), 0, 0.009);
    c.loft([[y - hr * 0.1, hr * 1.2, hr * 1.18, mulc(IRON, 0.7)], [y + hr * 0.3, hr * 1.2, hr * 1.18, IRON], [y + hr * 0.8, hr * 0.85, hr * 0.84, IRON], [y + hr * 1.05, 0, 0, IRON]]);
    c.on('head', () => c.tube([[0, y + hr * 0.95, 0], [0, y + hr * 1.75, -hr * 0.2], [0, y + hr * 1.7, -hr * 1.1], [0, y + hr * 0.9, -hr * 1.7]], [hr * 0.22, hr * 0.5, hr * 0.42, hr * 0.1], PLUME));
  },
};

/** A stooked haystack: three ragged thatched skirts one over the other, tied round a pole that comes out of the top. */
function haystack(b: Builder, x: number, z: number, lod: number): void {
  const n = [32, 22, 10][lod]!;
  // per tier: top height and radius, hem height and radius
  for (const [t, [top, r0, hem, r1]] of ([[0.3, 0.27, 0, 0.45], [0.48, 0.17, 0.19, 0.38], [0.68, 0.035, 0.37, 0.29]] as const).entries()) {
    const rows = [0, 0.3, 0.65, 1, 1.02];
    b.add(rows.map((u, i) => Array.from({ length: n }, (_, j): V => {
      const a = (j / n) * Math.PI * 2, ridge = 1 + (j % 2 ? 0.07 : -0.03) * u, ragged = i >= 3 ? 0.035 * Math.abs(Math.sin(j * 2.7 + t)) * (j % 2 ? -0.6 : 1) : 0;
      const r = (i === 4 ? r1 * 0.86 : r0 + (r1 - r0) * u ** 0.7) * ridge, y = i === 4 ? hem + 0.035 : top + (hem - top) * u + ragged;
      return [x + Math.sin(a) * r, Math.max(0, y), z + Math.cos(a) * r];
    })), (i, j) => mulc(i === 4 ? STRAW2 : i === 0 ? mulc(STRAW, 0.82) : STRAW, j % 4 === 1 ? 1.2 : j % 4 === 3 ? 0.82 : 1), { wrapJ: true, inside: [x, hem + 0.02, z] });
  }
  if (lod === 2) return rod(b, [x, 0.6, z], [x, 0.88, z], 0.05, OAK);
  rod(b, [x, 0.6, z], [x, 0.88, z], 0.045, OAK);
  // the tuft bound round the pole, and its twine
  for (let k = 0; k < 9; k++) { const a = k * 2.4; rod(b, [x, 0.66, z], [x + Math.cos(a) * 0.09, 0.76 + 0.025 * (k % 3), z + Math.sin(a) * 0.09], 0.018, k % 2 ? STRAW : mulc(STRAW, 1.2)); }
  rod(b, [x - 0.045, 0.665, z], [x + 0.045, 0.665, z], 0.05, OAK);
  // loose straws at the foot
  for (let k = 0; k < (lod ? 12 : 30); k++) { const a = k * 2.4, r = 0.4 + 0.1 * ((k * 0.618) % 1); rod(b, [x + Math.cos(a) * r, 0.05, z + Math.sin(a) * r], [x + Math.cos(a + 0.14) * (r + 0.1), 0.008, z + Math.sin(a + 0.14) * (r + 0.1)], 0.013, k % 2 ? STRAW2 : STRAW); }
}

// ---- tilting post
const ARM = 0.66, REACH = 0.46, HAY: Point = [0.15, -1.15];
export const tiltingPost: StoryProp = {
  id: 'tiltingpost', label: 'Tilting post', cells: 2, where: 'land', rest: [70, 150], length: 26, hours: [[8, 19]],
  icon: icon('M12 21V5M5 7h14M5 5v6h3V5M18 7v5M16.500 12h3v3h-3zM8 21h8'),
  build(b, { lod }) {
    rod(b, [0, -0.02, 0], [0, ARM, 0], 0.11, OAK);
    ball(b, [0, ARM + 0.07, 0], 0.075, GOLD, [4, 3, 2][lod]!, [8, 6, 5][lod]!);
    if (lod < 2) for (const a of [0.8, 2.9, 5]) rod(b, [Math.cos(a) * 0.26, -0.01, Math.sin(a) * 0.26], [0, 0.22, 0], 0.06, OAK);
    haystack(b, HAY[0], HAY[1] - 0.22, lod); // (behind where the knight lands, so the pole is clear of him)
  },
  moving: {
    burst(b) { // straw thrown up as he lands
      for (let k = 0; k < 22; k++) { const a = k * 2.4, r = 0.14 + 0.2 * ((k * 0.37) % 1), y = 0.06 + 0.16 * ((k * 0.618) % 1); rod(b, [Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(a) * (r + 0.09), y + 0.06 * Math.sin(k), Math.sin(a) * (r + 0.09)], 0.02, k % 2 ? STRAW : mulc(STRAW, 1.2)); }
    },
    arm(b) { // the beam, the shield to strike and the sandbag that answers
      rod(b, [0, ARM, -REACH], [0, ARM, REACH], 0.075, mulc(OAK, 1.2));
      for (const [r, c, d] of [[0.19, RED, 0], [0.13, WHITE, 0.014], [0.065, RED, 0.028]] as const) for (const face of d ? [-d, d] : [0]) ball(b, [face, ARM - 0.05, REACH], [0.035, r, r * 0.9], c, 4, 10);
      rod(b, [0, ARM, -REACH], [0, ARM - 0.14, -REACH], 0.022, DARK);
      ball(b, [0, ARM - 0.24, -REACH], [0.11, 0.14, 0.11], SACK, 4, 9);
      ball(b, [0, ARM - 0.1, -REACH], [0.045, 0.035, 0.045], mulc(SACK, 0.7), 2, 7);
    },
  },
  cast: {
    knight: { person: knight },
    horse: { beast: () => BEASTS.horse({ coat: col(0x8a4a2a), mane: col(0x2a1a14), tack: RED }), scale: 1.35 },
    lance: { thing: (b) => { rod(b, [0, -0.02, -0.12], [0, 0.05, 0.56], 0.032, WHITE); for (const z of [0.1, 0.26, 0.42]) ball(b, [0, 0.05 * (z + 0.12) / 0.68 - 0.02, z], [0.022, 0.022, 0.04], RED, 3, 6); ball(b, [0, 0.05, 0.57], 0.032, col(0x8c939c), 3, 6); } },
  },
  play(s) {
    const sx = Math.sign(s.entry()[0]) || 1, Z = 0.56, start: Point = [sx * 1.45, Z], SADDLE: V = [0, 0.27, -0.01], HIT = 12.4, gone: Point = [-sx * 2.35, Z];
    // trots in, wheels, salutes, couches the lance and charges; after the blow the horse trots on without him
    s.actor('horse').walk(0.4, 3.6, [[sx * 2.35, Z], start]).look(-sx * 3, Z, 3.6).pose('reach', 6, 7.4).walk(10.6, HIT, [[0, Z]]).walk(HIT, HIT + 2.4, [[-sx * 1.5, Z]])
      .look(sx * 2, 0, 15.2).say('question', 17).pose('eat', 18.5, 21.5).walk(22, 25.6, [gone]);
    s.sound('cheer', 6.2); s.sound('whoosh', 10.6);
    for (let t = 10.8; t < HIT; t += 0.3) s.puff(sx * 1.45 * ((HIT - t) / 1.8) + sx * 0.2, 0.05, Z, t, 'dust');
    const k = s.actor('knight').ride('horse', 0, HIT + 0.12, SADDLE).pose('sit', 0, HIT + 0.12).hold('lance', 0, HIT + 0.12).say('happy', 5);
    k.pose('cheer', 6.2, 7.4);
    // the arm spins round, the sandbag catches him, and into the hay he goes
    s.part('arm').turn(HIT, HIT + 0.45, 0, sx * Math.PI).turn(HIT + 0.45, HIT + 3.4, 0, sx * Math.PI * 5);
    s.sound('thud', HIT); s.puff(0, 0.6, 0.45, HIT, 'spark');
    k.at(0, Z, -sx * Math.PI / 2, HIT + 0.12).lift(0, 0, 0.36).walk(HIT + 0.12, HIT + 1.3, [HAY]).lift(HIT + 0.12, HIT + 0.6, 0.95).lift(HIT + 0.6, HIT + 1.3, 0.25)
      .spin(HIT + 0.12, HIT + 1.3, 2).say('alarm', HIT + 0.2).look(0, 2, HIT + 1.3).pose('sit', HIT + 1.3, 20.5).say('question', 16).say('angry', 18.4);
    for (let i = 0; i < 10; i++) s.puff(HAY[0] + 0.28 * Math.cos(i * 2.2), 0.3 + 0.05 * (i % 3), HAY[1] + 0.24 * Math.sin(i * 2.2), HIT + 1.3 + 0.03 * i, 'dust');
    s.sound('thud', HIT + 1.3);
    const L = HIT + 1.25;
    s.part('burst').hide(0, L).hide(L + 1.6, 26).move(0, 0, HAY[0], 0.25, HAY[1]).scale(0, 0, 0.5).scale(L, L + 0.5, 3).move(L, L + 0.5, 0, 0.3, 0).move(L + 0.5, L + 1.6, 0, -0.45, 0);
    // picks himself up and limps after the horse
    k.lift(20.5, 21.1, 0).walk(21.1, 25.6, [[-sx * 0.8, -0.7], [-sx * 2.2, -0.1], [-sx * 2.4, 0.2]]);
  },
};

// ---- archery butts
const BUTT = -1, LINE = 1, AIM = 0.3;
/** The butt's face is turned this far to the front, so it shows from the play view. */
const TURN_FACE = 0.7;
const arrow = (b: Builder, x: number, y: number, z: number): void => {
  rod(b, [x - 0.14, y, z], [x + 0.14, y, z], 0.022, WOOD);
  ball(b, [x - 0.15, y, z], [0.04, 0.024, 0.024], col(0x8c939c), 2, 5);
  for (const [dy, dz] of [[0.03, 0], [-0.03, 0], [0, 0.03], [0, -0.03]] as const) ball(b, [x + 0.12, y + dy, z + dz], [0.05, dy ? 0.026 : 0.008, dz ? 0.026 : 0.008], WHITE, 2, 5);
};
/** The straw boss: a round drum of coiled straw bound with two ropes, the roundels painted on its flat face, loose ends at the rim. Faces +x. */
function butt(b: Builder, lod: number): void {
  const n = [32, 22, 10][lod]!, y = AIM + 0.04, at = (x: number, r: number, j: number): V => { const a = (j / n) * Math.PI * 2; return [BUTT + x, y + Math.cos(a) * r, Math.sin(a) * r]; };
  const straw = (i: number, j: number) => mulc((j * 7 + i * 3) % 5 < 2 ? STRAW : STRAW2, 1 + 0.14 * Math.sin(j * 5.3 + i * 2.1));
  const lathe = (rows: [number, number][], colour: (i: number, j: number) => RGB) => b.add(rows.map(([x, r]) => Array.from({ length: n + 1 }, (_, j) => at(x, r, j))), colour, { inside: [BUTT, y, 0] });
  lathe([[-0.1, 0.001], [-0.11, 0.27], [-0.07, 0.34], [0, 0.352], [0.07, 0.34], [0.11, 0.3], [0.115, 0.27]], straw);
  // each roundel its own band, so the edges are crisp; a shade of the coil shows through the paint
  for (const [r0, r1, c] of [[0.27, 0.2, WHITE], [0.2, 0.135, BLUE], [0.135, 0.068, RED], [0.068, 0.001, GOLD]] as const) lathe([[0.115, r0], [0.122, (r0 + r1) / 2], [0.116, r1]], (i) => mulc(c, i ? 0.93 : 1));
  if (lod === 2) return;
  for (const x of [-0.055, 0.055]) sweep(b, Array.from({ length: n + 1 }, (_, j) => at(x, 0.35, j)), circleSec(0.018, 4), (_t, m) => mulc(OAK, m % 2 ? 1.35 : 1.15), { up: [1, 0, 0] });
  // straw ends bristling from the rim
  for (let k = 0; k < (lod ? 14 : 40); k++) {
    const a = k * 2.399, x = -0.06 + 0.12 * ((k * 0.618) % 1), r = 0.4 + 0.045 * ((k * 0.377) % 1), t = a + 0.1 * Math.sin(k * 5);
    const p0: V = [BUTT + x - 0.008, y + Math.cos(a) * 0.33, Math.sin(a) * 0.33], p1: V = [BUTT + x + 0.008, p0[1], p0[2]], tip: V = [BUTT + x * 1.5, y + Math.cos(t) * r, Math.sin(t) * r];
    b.add([[p0, p1], [tip, tip]], () => mulc(STRAW, 1 + 0.2 * Math.sin(k)), { out: [1, 0, 0] });
    b.add([[p0, p1], [tip, tip]], () => mulc(STRAW2, 0.9), { out: [-1, 0, 0] });
  }
}
const bow = (b: Builder): void => {
  const pts: V[] = [[0, -0.15, -0.02], [0, -0.08, 0.04], [0, 0, 0.06], [0, 0.08, 0.04], [0, 0.15, -0.02]];
  for (let i = 0; i < 4; i++) rod(b, pts[i]!, pts[i + 1]!, 0.024, OAK);
  rod(b, pts[0]!, pts[4]!, 0.008, WHITE);
};
export const archeryButts: StoryProp = {
  id: 'archerybutts', label: 'Archery butts', cells: 2, where: 'land', rest: [70, 150], length: 29, hours: [[8, 19]],
  icon: icon('M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5M12 12l8-8M17 4h3v3'),
  build(b, { lod }) {
    const rows = [6, 4, 2][lod]!, cols = [14, 9, 6][lod]!;
    // a straw butt on two legs, the roundels painted on its face
    const xf = b.xf, c = Math.cos(TURN_FACE), n = Math.sin(TURN_FACE);
    b.xf = (p: V) => xf([BUTT + (p[0] - BUTT) * c - p[2] * n, p[1], (p[0] - BUTT) * n + p[2] * c]);
    butt(b, lod);
    for (const z of [-0.24, 0.24]) rod(b, [BUTT + 0.05, -0.02, z * 1.25], [BUTT - 0.08, 0.5, z * 0.5], 0.065, OAK);
    b.xf = xf;
    if (lod === 2) return;
    rod(b, [BUTT - 0.42, -0.02, 0], [BUTT - 0.08, 0.46, 0], 0.06, OAK);
    // the shooting line: a barrel of arrows
    ball(b, [LINE + 0.15, 0.13, -0.62], [0.13, 0.16, 0.13], OAK, rows, cols);
    for (let k = 0; k < 6; k++) { const x = LINE + 0.15 + 0.06 * Math.cos(k * 1.05), z = -0.62 + 0.06 * Math.sin(k * 1.05); rod(b, [x, 0.2, z], [x + 0.04 * Math.cos(k * 1.05), 0.46, z + 0.04 * Math.sin(k * 1.05)], 0.018, WOOD); ball(b, [x + 0.04 * Math.cos(k * 1.05), 0.46, z + 0.04 * Math.sin(k * 1.05)], [0.026, 0.045, 0.026], k % 2 ? RED : WHITE, 2, 5); }
    for (let k = 0; k < 5; k++) ball(b, [-0.8 + k * 0.45, 0.012, -0.34], [0.07, 0.022, 0.05], col(0xb8b4ac), 2, 7);
  },
  moving: {
    first(b) { arrow(b, LINE - 0.2, AIM, 0); },
    wide(b) { arrow(b, LINE - 0.2, AIM, 0.04); },
    hat(b) { ball(b, [0, 0.015, 0], [0.13, 0.022, 0.13], GREEN, 4, 14); ball(b, [0, 0.05, 0], [0.075, 0.062, 0.075], GREEN, 6, 12); rod(b, [0.045, 0.055, 0], [0.11, 0.2, -0.05], 0.028, RED, 0.4); },
  },
  cast: {
    one: { person: guard! }, two: { person: page! }, gaffer: { person: miller! },
    bowA: { thing: bow }, bowB: { thing: bow },
    hen1: { beast: CREATURES.hen }, hen2: { beast: CREATURES['hen-brown'], scale: 0.95 }, hen3: { beast: CREATURES.hen, scale: 0.9 },
  },
  play(s) {
    const sx = -1; // (the archers shoot towards -x; the gaffer watches beside the butt)
    const spot: Point = [LINE, 0], wait: Point = [LINE + 0.35, 0.62];
    const a = s.actor('one').walk(0.3, 3.2, [s.entry(2.4, -0.3), spot]).look(sx * 3, 0, 3.2).hold('bowA', 0, 29).pose('point', 3.8, 6).say('happy', 7).pose('cheer', 7, 8.4).walk(9, 10.4, [[LINE + 0.35, -0.3]]).look(sx * 3, 0, 10.4);
    const c = s.actor('two').walk(0.8, 4, [s.entry(2.4, 0.3), wait]).look(sx * 3, 0.6, 4).hold('bowB', 0, 29).walk(10, 11.4, [spot]).look(sx * 3, 0, 11.4).pose('point', 12, 14.4).say('question', 14.9).say('alarm', 16.4);
    const g = s.actor('gaffer').walk(0.5, 4, [s.entry(2.4, 0), [0.2, 0.85], [BUTT + 0.25, 0.72]]).look(LINE, 0, 4).say('happy', 7.6);
    // a clean shot to the gold
    s.part('first').hide(0, 4).hide(9, 29).move(6, 6.45, BUTT + 0.27 - (LINE - 0.34), 0.04, 0.13);
    s.sound('whoosh', 6); s.sound('thud', 6.45); s.sound('cheer', 7);
    // the second one wobbles off and takes the gaffer's hat with it
    const HIT = 14.75, gx = BUTT + 0.25, gz = 0.72, fx = -1.95, fz = 1.15;
    s.part('wide').hide(0, 12).hide(25, 29).move(14.4, HIT, gx - (LINE - 0.2), 0.19, gz - 0.04).move(HIT, HIT + 0.4, fx - gx, -0.46, fz - gz);
    s.part('hat').follow('gaffer', 0, HIT, [0, 0.34, 0]).hide(0, 0.5).move(HIT, HIT, gx, 0.45, gz).move(HIT, HIT + 0.4, fx - gx, -0.45, fz - gz).hide(25, 29);
    s.sound('whoosh', 14.4); s.sound('gasp', HIT);
    g.say('alarm', HIT).hop(HIT, 2).pose('cheer', HIT + 0.1, HIT + 1.8).say('angry', HIT + 2.6).look(LINE, 0, HIT);
    // the hens scratch about, then fly in all directions
    for (const [n, k, home] of [['hen1', 0, [0.3, 0.72]], ['hen2', 1, [-0.25, 0.9]], ['hen3', 2, [0.7, 0.95]]] as const) {
      const h = s.actor(n).walk(1 + k * 0.4, 5 + k * 0.4, [s.entry(2.4, 0.5 - k * 0.4), [home[0], home[1]]]);
      for (let t = 6 + k; t < 14; t += 3.2) h.pose('eat', t, t + 1.6);
      const round: Point[] = Array.from({ length: 13 }, (_, i): Point => { const q = k * 2.1 + (k % 2 ? -1 : 1) * i * 0.8; return [home[0] + Math.sin(q) * 0.55, home[1] - 0.15 + Math.cos(q) * 0.55]; });
      h.walk(HIT + 0.2 + k * 0.1, HIT + 4.4, round).say('alarm', HIT + 0.3).walk(21 + k * 0.3, 25 + k * 0.5, [s.entry(1.5, 0.4 - k * 0.4), s.entry()]);
      for (let t = HIT + 0.4; t < HIT + 4; t += 0.7) h.hop(t + k * 0.2, 1);
      for (let i = 0; i < 4; i++) s.puff(home[0], 0.25 + 0.06 * i, home[1], HIT + 0.3 + i * 0.6 + k * 0.1, 'dust');
    }
    s.sound('squeak', HIT + 0.3);
    // the archer who did it makes himself scarce
    c.walk(21, 24.4, [s.entry(1.6, 0.3), s.entry()]);
    a.say('music', 17.5).walk(23, 26.5, [s.entry(1.6, -0.3), s.entry()]);
    g.walk(19.5, 21.5, [[fx + 0.25, fz - 0.1]]).pose('crouch', 21.6, 23).walk(23.4, 28.6, [[-0.4, 1.3], s.entry()]);
  },
};

// ---- maypole
const POLE = 1.6, ROUND = 0.92, HAND = 0.24;
const HUES = [RED, WHITE, BLUE, GOLD] as const;
export const maypole: StoryProp = {
  id: 'maypole', label: 'Maypole', cells: 1, where: 'grass', rest: [70, 150], length: 33, hours: [[9, 20]], seasons: ['spring', 'summer'],
  icon: icon('M12 3v18M12 4L5 19M12 4l7 15M9 3h6M8 21h8'),
  build(b, { lod }) {
    const rows = [4, 3, 2][lod]!, cols = [9, 7, 5][lod]!;
    // a striped pole, crowned with a garland
    for (let k = 0; k < 8; k++) rod(b, [0, k * (POLE / 8) - 0.01, 0], [0, (k + 1) * (POLE / 8), 0], 0.1 - k * 0.004, k % 2 ? RED : WHITE);
    ball(b, [0, POLE + 0.11, 0], 0.085, GOLD, rows, cols);
    const n = lod === 2 ? 6 : 10;
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; ball(b, [Math.cos(a) * 0.19, POLE - 0.04, Math.sin(a) * 0.19], [0.085, 0.07, 0.085], GREEN, rows, cols); if (lod < 2) ball(b, [Math.cos(a) * 0.245, POLE - 0.02, Math.sin(a) * 0.245], 0.036, k % 2 ? CREAM : col(0xe86a8a), 2, 6); }
    ball(b, [0, 0.02, 0], [0.24, 0.08, 0.24], col(0x8e8b86), rows, cols);
  },
  moving: {
    ribbons(b) {
      HUES.forEach((hue, k) => {
        const a = (k / 4) * Math.PI * 2, at = (u: number): V => { const r = 0.08 + (ROUND - 0.13) * u; return [Math.sin(a) * r, POLE - 0.08 - (POLE - 0.08 - HAND) * u - 0.14 * Math.sin(u * Math.PI), Math.cos(a) * r]; };
        for (let i = 0; i < 6; i++) rod(b, at(i / 6), at((i + 1) / 6), 0.036, hue);
      });
    },
    wrap(b) { // the ribbons wound round the slow one, from knees to chin
      for (let i = 0; i < 52; i++) { // round him and the pole together
        const at = (j: number): V => { const a = j * 0.7; return [Math.cos(a) * (0.16 - 0.0004 * j), 0.03 + j * 0.0049 + 0.012 * Math.sin(a), Math.sin(a) * (0.2 - 0.0004 * j)]; };
        rod(b, at(i), at(i + 1), 0.05, HUES[Math.floor(i / 9) % 4]!);
      }
    },
  },
  cast: { slow: { person: minstrel! }, d0: { person: lady! }, d1: { person: page!, coat: 2 }, d2: { person: hearthCast[4]! }, d3: { person: hearthCast[5]! } },
  play(s) {
    const sx = Math.sign(s.entry()[0]) || 1, names = ['d0', 'd1', 'd2', 'd3'] as const, TURN = Math.PI * 2;
    const arc = (a0: number, turns: number, r = ROUND): Point[] => { const n = Math.ceil(Math.abs(turns) * 12); return Array.from({ length: n + 1 }, (_, i): Point => { const a = a0 + (i / n) * turns * TURN; return [Math.sin(a) * r, Math.cos(a) * r]; }); };
    // in to their ribbons, a merry dance, and all the way back again
    const t0 = 5, t1 = 15, t2 = 21, t3 = 27;
    s.part('ribbons').turn(t0, t1, 0, TURN * 1.5).turn(t2, t3, 0, -TURN * 0.5);
    names.forEach((n, k) => {
      const a0 = (k / 4) * TURN, at: Point = [Math.sin(a0) * ROUND, Math.cos(a0) * ROUND], end = a0 + TURN * 1.5;
      const d = s.actor(n).walk(0.3 + k * 0.3, 4.6, [s.entry(2.4, (k - 1.5) * 0.25), s.entry(1.35, (k - 1.5) * 0.2), at]).look(0, 0, 4.6)
        .walk(t0, t1, arc(a0, 1.5)).say(k % 2 ? 'music' : 'happy', t0 + 0.5 + k * 0.7).look(0, 0, t1)
        // oh. they stop, stare, and unwind the other way
        .say('question', 16 + k * 0.2).walk(t2, t3, arc(end, -0.5)).look(0, 0, t3).pose('cheer', 27.6, 29).hop(27.8, 2);
      for (let t = t0 + 1 + k * 0.4; t < t1 - 0.5; t += 1.6) d.hop(t, 1);
      d.walk(29.4 + k * 0.1, 32.6, [s.entry(1.5, (k - 1.5) * 0.2), s.entry()]);
    });
    // the slow one dawdles in the middle, watching a butterfly, and is wound up tight
    const mid: Point = [sx * 0.03, 0.22], fallen: Point = [sx * 0.35, 0.72];
    s.actor('slow').walk(1.5, 6.5, [s.entry(), [sx * 1.2, 0.3], mid]).look(sx, 2, 6.5).say('music', 7.5).say('question', 10).say('alarm', 13)
      .say('angry', 17).say('alarm', 20)
      // reeled out, he spins off dizzy and lands on his back
      .spin(t2 + 2, t3 - 1, 4).walk(t3 - 1.4, t3 - 0.4, [fallen]).look(sx * 0.3, 3, t3 - 0.4).pose('fall', t3 - 0.6, 30).say('question', 27.4).walk(30.2, 32.8, [s.entry(1.4), s.entry()]);
    s.part('wrap').move(0, 0, 0, 0, 0.11).hide(0, 8).hide(t3 - 2, 33).scale(8, 8, 0.05).scale(8, 15, 20);
    s.sound('music', 5); s.sound('squeak', 13); s.sound('cheer', 27.6);
  },
};
