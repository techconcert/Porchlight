// The Bay's busker's corner (R15 #222).
import { CREATURES } from '../creatures';
import { beam, col, mulc, type Builder, type V } from '../geo';
import type { Character } from '../people';
import type { Point, StoryProp } from '../stories';
import * as hair from '../hairkit';
import { bayCast } from './cast';
import { ball, icon, put, rod, CREAM, DARK, MINT, NAVY, PINK, RED, WOOD, YELLOW } from './storykit';

const person = (k: number) => bayCast[k]!;

// ---------------------------------------------------------------------------------------------- busker corner
const PLUM = col(0x8a4a9a), GUITAR = col(0xe0902c);
const BUSKER: Character = {
  name: 'busker', kind: 'adult', hairColour: col(0x4a2c20), build: { width: 1.04, leg: 1.04 }, face: { beard: 'goatee', ears: true },
  top: () => PLUM, pants: () => NAVY, shoes: () => RED, shoeLen: 1.15, hem: () => 0.07, hair: hair.bob,
  dress: (c) => { c.hat(1.12, 0.9, 2.1, 0.55, col(0x2f6a5a), YELLOW); c.roll(0.163, 0.009, 0.006, YELLOW, 0.028, 0.026); },
};
/** A guitar standing on y: two round bouts, the hole, the neck. */
function guitar(b: Builder, x: number, y: number, z: number): void {
  ball(b, [x, y + 0.07, z], [0.085, 0.07, 0.035], GUITAR, 5, 12);
  ball(b, [x, y + 0.155, z], [0.065, 0.052, 0.032], GUITAR, 5, 12);
  ball(b, [x, y + 0.11, z + 0.03], [0.026, 0.026, 0.012], DARK, 3, 8);
  rod(b, [x, y + 0.18, z], [x, y + 0.33, z], 0.026, WOOD);
  ball(b, [x, y + 0.34, z], [0.026, 0.034, 0.016], CREAM, 3, 6);
}
const NOTES: V[] = [[-0.3, 0.75, 0], [0.12, 0.9, -0.05], [0.42, 0.72, 0.05]];
function note(b: Builder, [x, y, z]: V, colour: [number, number, number]): void {
  ball(b, [x, y, z], [0.06, 0.047, 0.04], colour, 4, 8);
  rod(b, [x + 0.047, y, z], [x + 0.047, y + 0.19, z], 0.024, colour);
  rod(b, [x + 0.047, y + 0.19, z], [x + 0.11, y + 0.12, z], 0.034, colour);
}
const STAND: Point = [0, -0.42], STOOL: Point = [-0.34, -0.4];
export const busker: StoryProp = {
  id: 'busker', label: 'Busker corner', cells: 1, where: 'land', near: 'walk', rest: [60, 140], length: 34, hours: [[13, 23]],
  icon: icon('M9 18V5l11-2v13M9 18a3 2.500 0 1 1-6 0 3 2.500 0 0 1 6 0zM20 16a3 2.500 0 1 1-6 0 3 2.500 0 0 1 6 0z'),
  build(b, { lod }) {
    // a round striped rug, a lamp post with bunting, the open case waiting for coins and a stool
    for (const [r, y, c] of [[0.52, 0.012, PLUM], [0.42, 0.018, YELLOW], [0.3, 0.024, PLUM]] as const) ball(b, [0, y - 0.006, -0.3], [r, 0.012, r * 0.85], c, 3, lod ? 14 : 36);
    const px = -0.62, pz = -0.62;
    rod(b, [px, 0, pz], [px, 1.15, pz], 0.065, NAVY, 0.7);
    ball(b, [px, 0.04, pz], [0.11, 0.07, 0.11], NAVY);
    ball(b, [px, 1.22, pz], [0.095, 0.11, 0.095], col(0xffd970), 5, 10);
    ball(b, [px, 1.34, pz], [0.12, 0.045, 0.12], NAVY, 3, 10);
    const end: V = [0.68, 0.72, -0.62];
    rod(b, [end[0], 0, end[2]], end, 0.04, WOOD);
    const n = 7;
    for (let i = 0; i < n; i++) {
      const at = (u: number): V => [px + (end[0] - px) * u, 1.05 + (end[1] - 1.05) * u - 0.14 * Math.sin(u * Math.PI), pz];
      const a = at(i / n), z = at((i + 1) / n), m = at((i + 0.5) / n);
      rod(b, a, z, 0.012, CREAM);
      b.add([[a, z], [[m[0], m[1] - 0.15, m[2]], [m[0], m[1] - 0.15, m[2]]]], () => [RED, YELLOW, MINT, PINK][i % 4]!, { out: [0, 0, 1] });
    }
    // the case
    beam(b, [0.2, 0.035, 0.12], [0.54, 0.035, 0.04], 0.19, 0.055, 0.025, () => col(0x3a2a2a));
    beam(b, [0.21, 0.064, 0.12], [0.53, 0.064, 0.045], 0.14, 0.012, 0.005, () => RED);
    beam(b, [0.21, 0.13, 0.02], [0.53, 0.13, -0.06], 0.035, 0.18, 0.015, () => col(0x3a2a2a));
    ball(b, [-0.34, 0.14, -0.4], [0.11, 0.035, 0.11], WOOD, 6, lod ? 10 : 22);
    rod(b, [-0.34, 0, -0.4], [-0.34, 0.13, -0.4], 0.05, mulc(WOOD, 0.8));
  },
  moving: {
    guitar(b) { guitar(b, -0.33, 0.14, -0.33); },
    note1(b) { note(b, NOTES[0]!, PINK); }, note2(b) { note(b, NOTES[1]!, col(0x4a90e0)); }, note3(b) { note(b, NOTES[2]!, YELLOW); },
    coins(b) { for (let k = 0; k < 7; k++) ball(b, [0.26 + k * 0.038, 0.078 + (k % 2) * 0.008, 0.11 - k * 0.01], [0.028, 0.012, 0.028], col(0xffd34a), 2, 7); },
  },
  cast: {
    player: { person: BUSKER },
    walker: { person: person(2), coat: 0x8ab4dc }, dancer: { person: person(7) }, girl: { person: person(1), coat: 0xe8607a }, baker: { person: person(0), coat: 0xf0f0f0 },
    dog: { beast: CREATURES.dog, scale: 1.9 },
  },
  play(s, t) {
    const sx = Math.sign(s.entry()[0]) || 1;
    const player = s.actor('player').walk(0.2, 2.8, [s.entry(2.4, -0.3), [-sx * 0.2, -0.75], STOOL]).look(0, 2, 2.8).pose('sit', 3, 13.4, 0.175).walk(13.6, 14.4, [STAND]).look(0, 2, 14.4).pose('reach', 3.6, 30).say('music', 4.2).say('music', 14).say('music', 24);
    for (let k = 14.6; k < 27; k += 1.1) player.hop(k, 1);
    s.part('guitar').follow('player', 3.2, 31, [0.02, 0.09, 0.09]);
    s.part('guitar').turn(3.2, 3.6, 0, 0, 1.0).turn(30.6, 31, 0, 0, -1.0);
    // notes rise and drift, over and over
    (['note1', 'note2', 'note3'] as const).forEach((n, k) => {
      const u = ((t - k * 0.8) % 2.4 + 2.4) % 2.4 / 2.4;
      s.part(n).hide(0, 4 + k * 0.8).hide(29, 34).scale(-1, -1, 0.5 + Math.sin(u * Math.PI) * 0.8);
      put(s, n, 0.12 * Math.sin(u * 7 + k), u * 0.55 - 0.15, 0);
    });
    s.part('coins').hide(0, 27).hide(33.6, 34);
    // they walk past, stop one by one, then one can't help it, and soon it is everybody
    const crowd = [['dancer', 5, [sx * 0.62, 0.34], 11], ['walker', 7, [-sx * 0.66, 0.4], 14.5], ['girl', 8.5, [sx * 0.08, 0.72], 16], ['baker', 10, [sx * 1.1, -0.2], 17.5]] as const;
    crowd.forEach(([n, at, spot, go], k) => {
      const from = k % 2 ? s.entry(2.4, 0.5) : s.entry(2.4, -0.2);
      const a = s.actor(n).walk(at - 3, at, [from, [spot[0], spot[1]]]).look(STAND[0], STAND[1], at).say(k ? 'happy' : 'question', at + 0.2);
      // dancing: hops, arms up and full turns
      for (let q = go; q < 26.4; q += 1.6) a.hop(q, 2).pose('cheer', q + 0.1, q + 0.9);
      a.spin(go + 1.6, go + 2.8, 1).spin(21 + k * 0.2, 22.6 + k * 0.2, 1).say('music', go)
        .pose('cheer', 26.8, 28.6).say('heart', 27 + k * 0.2)
        .walk(29 + k * 0.25, 33 + k * 0.2, [[spot[0], spot[1]], from]);
    });
    const dog = s.actor('dog').walk(12, 15, [s.entry(2.4, 0.9), [-sx * 0.3, 1.1]]).look(STAND[0], STAND[1], 15).pose('reach', 16.4, 18).spin(18.2, 20, 2).pose('reach', 21, 22.6).spin(23, 24.8, -2);
    for (let q = 15.4; q < 27; q += 0.8) dog.hop(q, 1);
    dog.say('music', 17).walk(29.4, 33, [[-sx * 0.3, 1.1], s.entry(2.4, 0.9)]);
    player.walk(31, 33.8, [STAND, [-sx * 0.2, -0.75], s.entry(2.4, -0.3)]);
    for (let k = 0; k < 4; k++) s.puff(0.38, 0.2 + 0.06 * k, 0.08, 27 + k * 0.3, 'spark');
    s.sound('music', 4); s.sound('music', 14); s.sound('cheer', 27);
  },
};
