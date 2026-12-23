// Pigeon post (#229): the postman leaves a great big parcel; the pigeon takes it anyway, and drops it on the wrong roof. Up the ladder he goes.
import { beam, blob, col, mulc, sweep, circleSec, type Builder, type V } from '../geo';
import type { Character } from '../people';
import type { Point, StoryProp } from '../stories';
import * as hair from '../hairkit';
import { ball, icon, rod } from '../wildwood/storykit';
import { pigeon } from './storycreatures';

const WOOD = col(0x8a5a36), PALE = col(0xd2b488), CREAM = col(0xf6efdc), RED = col(0xd8452e), TEAL = col(0x2e8a82), NAVY = col(0x2c3f7a), BRASS = col(0xd9a441), DARK = col(0x2a2024), PAPER = col(0xc9924e), BOOT = col(0x5a3e2b);
const LOFT: Point = [0.55, -0.2], SHED: Point = [-0.62, -0.22], ROOF = 0.56, TABLE = 0.17;
/** A little house about (x, z) from y up: walls with gable ends and a pitched plank roof that overhangs them. */
function house(b: Builder, x: number, z: number, y: number, w: number, d: number, wall: number, rise: number, walls: typeof CREAM, roof: typeof CREAM, far: boolean): void {
  const top = y + wall;
  beam(b, [x, y, z], [x, top, z], w * 2, d * 2, 0.02, () => walls, { up: [0, 0, 1] });
  const ring = (at: number): V[] => [[x - w, top, at], [x, top + rise, at], [x + w, top, at]], mid = (at: number): V[] => Array.from({ length: 3 }, (): V => [x, top + rise * 0.33, at]);
  b.add([mid(z - d), ring(z - d), ring(z + d), mid(z + d)], () => walls, { wrapJ: true, inside: [x, top + rise * 0.33, z] });
  const len = Math.hypot(w, rise);
  for (const s of [-1, 1]) {
    const c: V = [x + s * w * 0.56, top + rise * 0.48 + 0.02, z], up: V = [(s * rise) / len, w / len, 0];
    beam(b, [c[0], c[1], z - d - 0.05], [c[0], c[1], z + d + 0.05], len * 1.22, 0.04, 0.014, () => roof, { up });
  }
  if (!far) rod(b, [x, top + rise + 0.035, z - d - 0.06], [x, top + rise + 0.035, z + d + 0.06], 0.045, mulc(roof, 0.75));
}
function loft(b: Builder, lod: number): void {
  const far = lod === 2, [x, z] = LOFT;
  // the dovecote: a post, a white house with dark doorways and a perch, a red roof
  rod(b, [x, -0.02, z], [x, 0.42, z], 0.08, WOOD);
  house(b, x, z, 0.4, 0.17, 0.13, 0.22, 0.15, CREAM, RED, far);
  // the neighbour's boarded shed with its teal roof
  const [sx, sz] = SHED;
  house(b, sx, sz, -0.01, 0.23, 0.18, 0.37, 0.18, PALE, TEAL, far);
  // the post table
  beam(b, [0, TABLE - 0.04, 0.22], [0, TABLE, 0.22], 0.36, 0.26, 0.015, () => WOOD, { up: [0, 0, 1] });
  if (far) return;
  for (const s of [-0.13, 0.13]) rod(b, [s, -0.01, 0.22], [s, TABLE - 0.03, 0.22], 0.045, WOOD);
  for (const s of [-0.075, 0.075]) ball(b, [x + s, 0.52, z + 0.132], [0.042, 0.055, 0.008], DARK, 4, 8);
  beam(b, [x - 0.17, 0.43, z + 0.17], [x + 0.17, 0.43, z + 0.17], 0.09, 0.022, 0.008, () => WOOD, { up: [0, 1, 0] });
  // the shed's plank door with its brass knob
  beam(b, [sx + 0.08, 0, sz + 0.185], [sx + 0.08, 0.27, sz + 0.185], 0.13, 0.015, 0.006, () => WOOD, { up: [0, 0, 1] });
  ball(b, [sx + 0.12, 0.14, sz + 0.2], 0.016, BRASS, 3, 6);
  // letters on the table, and the ladder that leans on the shed
  beam(b, [-0.11, TABLE, 0.27], [-0.11, TABLE + 0.022, 0.27], 0.09, 0.06, 0.006, () => CREAM, { up: [0, 0, 1] });
  ball(b, [-0.11, TABLE + 0.025, 0.27], [0.016, 0.006, 0.016], RED, 3, 6);
  for (const s of [-0.09, 0.09]) rod(b, [sx + s, -0.01, sz + 0.55], [sx + s, ROOF - 0.08, sz + 0.24], 0.032, WOOD);
  for (let k = 1; k < 5; k++) { const u = k / 5.2; rod(b, [sx - 0.09, u * (ROOF - 0.08), sz + 0.55 - 0.31 * u], [sx + 0.09, u * (ROOF - 0.08), sz + 0.55 - 0.31 * u], 0.024, PALE); }
}
/** A brown paper parcel tied with red string, a label and a stamp: bigger than the bird that is to carry it. About its own foot. */
function parcel(b: Builder): void {
  beam(b, [0, 0, 0], [0, 0.19, 0], 0.26, 0.22, 0.035, () => PAPER, { up: [0, 0, 1] });
  sweep(b, [[-0.134, 0.004, 0], [-0.134, 0.194, 0], [0.134, 0.194, 0], [0.134, 0.004, 0]], circleSec(0.011, 4), () => RED, { up: [0, 0, 1], round: 0.15 });
  sweep(b, [[0, 0.004, -0.114], [0, 0.196, -0.114], [0, 0.196, 0.114], [0, 0.004, 0.114]], circleSec(0.011, 4), () => RED, { up: [1, 0, 0], round: 0.15 });
  for (const s of [-1, 1]) ball(b, [s * 0.035, 0.22, 0], [0.038, 0.022, 0.022], RED, 4, 7);
  blob(b, [-0.06, 0.09, 0.114], [0.045, 0.03, 0.004], () => CREAM, { rows: 3, cols: 8 });
}
const postman: Character = {
  name: 'postman', kind: 'dress', face: { brows: 'thick' }, build: { leg: 1.08, shoulders: 1.06 },
  top: () => NAVY, pants: () => col(0x23305a), shoes: () => BOOT, hem: () => 0.06, hair: hair.under,
  dress: (c) => {
    c.shell(1.16, { front: 0.62, side: 0.05, back: -0.2, lift: 0.1 }, NAVY);
    c.roll(c.headY + c.hr * 0.58, c.hr * 0.16, c.hr * 0.09, RED, c.hr * 1.1, c.hr * 1.06);
    c.roll(0.095, 0.007, 0.004, BRASS);
  },
};

export const pigeonPost: StoryProp = {
  id: 'pigeonpost', label: 'Pigeon post', icon: icon('M5 11l7-6 7 6M7 11v5h10v-5M12 16v5M11 13h2'),
  cells: 1, where: 'land', near: 'home', face: 'away', hours: [[7, 18]], weather: ['clear', 'windy'], rest: [75, 160], length: 30,
  build(b, { lod }) { loft(b, lod); },
  cast: { post: { person: postman }, sitter: { beast: () => pigeon() }, flyer: { beast: () => pigeon(true) }, parcel: { thing: parcel } },
  play(s, t) {
    const sx = Math.sign(s.entry()[0]) || 1;
    const stand: Point = [0.04, 0.55], foot: Point = [SHED[0], SHED[1] + 0.66], top: Point = [SHED[0], SHED[1] + 0.34], by: Point = [0.1, 0.34];
    const f = s.actor('post');
    f.walk(0.5, 3.6, [s.entry(), [sx * 0.6, 0.85], stand]).look(0, 0.2, 3.6).say('happy', 4.4)
      .look(SHED[0], SHED[1], 13.6).say('alarm', 15.2).say('angry', 17).walk(18.4, 20, [stand, foot]).walk(20, 22, [foot, top]).lift(20, 22, 0.26)
      .look(SHED[0], SHED[1], 22).pose('reach', 22, 23.6).walk(24, 25.8, [top, foot]).lift(24, 25.8, 0).walk(26.2, 29.8, [foot, [sx * 0.6, 0.85], s.entry()]);
    // the parcel: carried in, set down, borne off, dropped on the shed roof, fetched, carried away
    const p = s.actor('parcel');
    p.at(0, 0.24, 0, 3.8).lift(0, 0.01, TABLE);
    if (t < 3.8) p.ride('post', 0.5, 3.8, [0, 0.17, 0.16]);
    if (t >= 8 && t < 13.4) p.ride('flyer', 8, 13.4, [0, -0.2, 0]);
    if (t >= 13.4) p.at(SHED[0], SHED[1], 0.5, 13.4).lift(0, 0.01, 0.9).lift(13.4, 13.9, ROOF);
    if (t >= 22.8) p.ride('post', 22.8, 30, [0, 0.17, 0.16]);
    // the pigeon: down from the loft to the parcel, up with a struggle, over to the shed, and home looking pleased
    const a = s.actor('sitter'), perch: Point = [LOFT[0], LOFT[1] + 0.18];
    a.at(perch[0], perch[1], 0).lift(0, 0.01, 0.445).look(stand[0], stand[1], 4).say('question', 5.6).hide(6.4, 16.8).lift(6, 6.4, 0.3);
    if (t >= 16.8) a.look(sx, 2, 16.8).say('music', 17.6);
    const w = s.actor('flyer').hide(0, 6.4).hide(16.8, 30);
    if (t >= 6.4 && t < 16.8) {
      w.at(perch[0], perch[1], 0, 6.4).lift(0, 0.01, 0.445).walk(6.4, 7.6, [perch, [0, 0.24]]).lift(6.4, 7.6, TABLE + 0.2);
      w.walk(8.6, 13.2, [[0, 0.24], by, [-0.15, 0.5], SHED]).lift(8.6, 10, 0.72).lift(10, 11, 0.55).lift(11, 12.4, 0.95);
      w.walk(14, 16.6, [SHED, [0, 0.4], perch]).lift(14.6, 16.6, 0.445);
    }
    for (let k = 0; k < 3; k++) s.puff(SHED[0] - 0.15 + k * 0.15, ROOF + 0.05, SHED[1] + 0.1, 13.9 + k * 0.08, 'dust');
    s.sound('hoot', 5.6); s.sound('whoosh', 8.6); s.sound('thud', 13.9); s.sound('squeak', 17.6);
  },
};
