// The Bay's two food stories (R15 #222): the picnic blanket with the thieving gull, and the ice cream cart with the thieving dog.
import { CREATURES } from '../creatures';
import { beam, col, mulc, type Builder } from '../geo';
import type { Point, StoryProp } from '../stories';
import { bayCast } from './cast';
import { ball, flat, icon, parasol, put, ramp, rod, CREAM, PINK, RED, TAU, WHITE, WICKER, WOOD, YELLOW } from './storykit';

const [, child, , , gardener, student] = bayCast as [unknown, (typeof bayCast)[number], unknown, unknown, (typeof bayCast)[number], (typeof bayCast)[number]];

// ---------------------------------------------------------------------------------------------- picnic blanket
const BW = 0.72, BD = 0.56, BASKET: [number, number, number] = [-0.52, 0, -0.38];
const bread = col(0xe8b868), lettuce = col(0x6fae3a), ham = col(0xe87a6a);
function sandwich(b: Builder): void {
  for (const [y, c, k] of [[0, bread, 1], [0.028, lettuce, 1.12], [0.046, ham, 1.06], [0.064, bread, 1]] as const) beam(b, [-0.075 * k, y + 0.014, 0], [0.075 * k, y + 0.014, 0], 0.11 * k, y === 0 || y === 0.064 ? 0.032 : 0.018, 0.008, () => c);
}
export const picnic: StoryProp = {
  id: 'picnic', label: 'Picnic blanket', cells: 1, where: 'grass', rest: [70, 150], length: 38, hours: [[9, 18]], seasons: ['spring', 'summer', 'autumn'], weather: ['clear'],
  icon: icon('M3 17l5-7h8l5 7H3zM9 10l-1 7M15 10l1 7M5.500 13.500h13M9 6a3 3 0 0 1 6 0'),
  build(b) {
    // a big red gingham blanket with a cream fringe
    const nx = 7, nz = 6, pink = col(0xee8d80);
    flat(b, -BW - 0.05, -BD - 0.05, BW + 0.05, BD + 0.05, 0.012, CREAM);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) flat(b, -BW + (i * 2 * BW) / nx, -BD + (j * 2 * BD) / nz, -BW + ((i + 1) * 2 * BW) / nx, -BD + ((j + 1) * 2 * BD) / nz, 0.02, i % 2 && j % 2 ? RED : i % 2 || j % 2 ? pink : WHITE);
    // the wicker hamper: a fat rounded body, a darker rim and a tall handle
    const [x, , z] = BASKET;
    beam(b, [x - 0.19, 0.11, z], [x + 0.19, 0.11, z], 0.25, 0.19, 0.07, (_t, m) => (m % 2 ? WICKER : mulc(WICKER, 1.15)), { round: 0.8 });
    beam(b, [x - 0.2, 0.2, z], [x + 0.2, 0.2, z], 0.27, 0.045, 0.02, () => mulc(WICKER, 0.7));
    beam(b, [x - 0.15, 0.2, z], [x + 0.15, 0.2, z], 0.035, 0.035, 0.015, () => mulc(WICKER, 0.7), { mid: [x, 0.5, z] });
    // two cushions
    ball(b, [0.5, 0.045, -0.36], [0.17, 0.05, 0.13], YELLOW);
    ball(b, [-0.54, 0.045, 0.34], [0.13, 0.05, 0.16], col(0x4a8ac0));
  },
  moving: {
    lid(b) { const [x, , z] = BASKET; beam(b, [x - 0.18, 0.23, z - 0.07], [x + 0.18, 0.23, z - 0.07], 0.12, 0.035, 0.015, () => mulc(WICKER, 1.05)); },
    plate(b) { ball(b, [0, 0.032, 0.06], [0.2, 0.012, 0.16], WHITE, 3, 12); for (const [dx, dz] of [[-0.08, 0], [0.07, 0.04]] as const) { const xf = b.xf; b.xf = (p) => xf([p[0] + dx, p[1] + 0.04, p[2] + 0.06 + dz]); sandwich(b); b.xf = xf; } },
    jug(b) { ball(b, [0.34, 0.11, -0.12], [0.075, 0.1, 0.075], col(0xf2a53c), 5, 10); ball(b, [0.34, 0.215, -0.12], [0.05, 0.022, 0.05], WHITE, 3, 8); rod(b, [0.4, 0.17, -0.12], [0.41, 0.07, -0.12], 0.025, WHITE); },
    cake(b) { ball(b, [0.34, 0.06, 0.24], [0.115, 0.055, 0.115], col(0xf3d9b0)); ball(b, [0.34, 0.12, 0.24], [0.1, 0.028, 0.1], PINK, 3); ball(b, [0.34, 0.165, 0.24], 0.032, RED, 3, 6); },
  },
  cast: {
    mum: { person: gardener, coat: 0x5a9a5a }, dad: { person: student, coat: 0xd87838 }, kid: { person: child, coat: 0xf0c020 },
    gull: { beast: CREATURES.gull, scale: 2.3 }, flyer: { beast: CREATURES['gull-flying'], scale: 2.3 }, mate: { beast: CREATURES.gull, scale: 1.9 },
    snack: { thing: (b) => sandwich(b) },
  },
  play(s, t) {
    const sx = Math.sign(s.entry()[0]) || 1;
    const MUM: Point = [-sx * 0.42, 0.14], DAD: Point = [sx * 0.04, -0.42], KID: Point = [sx * 0.4, 0.04];
    // the family arrives, sits and unpacks
    const family = [['mum', MUM, 0], ['dad', DAD, 0.5], ['kid', KID, 1]] as const;
    for (const [name, seat, lag] of family) s.actor(name).walk(0.2 + lag, 3.4 + lag, [s.entry(2.4, lag * 0.5 - 0.25), s.entry(1.2, lag * 0.4 - 0.2), seat]).look(0, 0.3, 3.4 + lag);
    s.actor('mum').pose('sit', 3.8, 33).pose('reach', 4.6, 7.6).say('happy', 7.6);
    s.actor('dad').pose('sit', 4.2, 16).pose('reach', 6, 8.5);
    const kid = s.actor('kid').pose('sit', 4.6, 15.8);
    s.part('lid').turn(4, 4.6, -1.5).turn(8.4, 9, 1.5).turn(32, 32.4, -1.5).turn(34.2, 34.8, 1.5);
    for (const [name, x, z, at] of [['plate', 0, 0.06, 4.8], ['jug', 0.34, -0.12, 5.6], ['cake', 0.34, 0.24, 6.4]] as const) {
      // out of the hamper in a little arc, and back into it
      const u = ramp(t, at, at + 0.9) - ramp(t, 32.4 + (at - 4.8) * 0.4, 33.2 + (at - 4.8) * 0.4);
      put(s, name, (BASKET[0] - x) * (1 - u), 0.18 * (1 - u) + 0.3 * Math.sin(u * Math.PI), (BASKET[2] - z) * (1 - u));
      s.part(name).hide(0, at).hide(33.4 + (at - 4.8) * 0.4, 38).scale(-1, -1, 0.3 + 0.7 * u);
    }
    // the kid lifts a sandwich for a great big bite
    s.actor('snack').at(0, 0.3, 0, 8.6).hide(17.2, 38);
    kid.hold('snack', 9, 16).pose('point', 10.4, 16).say('heart', 9.4);
    // the gulls fly down and edge closer, a step at a time, while nobody looks
    const LAND: Point = [sx * 1.55, 0.6];
    s.actor('flyer').lift(0, 0, 1.6).walk(5.5, 8.6, [s.entry(2.4), [sx * 1.6, -0.2], LAND]).lift(6.4, 8.6, 0).hide(8.6, 38);
    const g = s.actor('gull').walk(8.6, 8.7, [LAND, LAND]).look(KID[0], KID[1], 8.7).walk(9.6, 10.2, [[sx * 1.27, 0.46]]).walk(11.4, 12, [[sx * 1.0, 0.36]]).walk(13.2, 13.8, [[sx * 0.74, 0.3]]).hop(14.4, 1);
    s.actor('mate').walk(9, 12.4, [s.entry(2.4, 0.9), [sx * 1.3, 1.05]]).look(0, 0, 12.4).hop(16, 2).hop(20, 2).say('question', 14).walk(27.5, 30, [[sx * 0.55, 0.72]]).pose('eat', 30.2, 31.6).hop(31.8, 3).walk(32.2, 34.8, [s.entry(2.4, 0.9)]);
    // SNATCH: the gull has the sandwich, the kid is up, and round and round the blanket they go
    g.walk(14.8, 15.6, [[sx * 0.5, 0.22]]).pose('reach', 15.6, 16).hold('snack', 16, 24.2);
    const lap = (a: number): Point => [Math.sin(a) * 1.02, Math.cos(a) * 0.86], a0 = Math.atan2(sx * 0.9, 0.3);
    const loop = (from: number, n: number): Point[] => Array.from({ length: n }, (_, i) => lap(from + sx * i * (TAU / 12)));
    g.walk(16.3, 23, [[sx * 0.5, 0.22], ...loop(a0, 22)]);
    kid.say('alarm', 16.2).hop(16.2, 2).walk(17.2, 23.4, [KID, ...loop(a0, 19)]).pose('reach', 17.4, 23);
    s.actor('dad').say('alarm', 16.6).pose('point', 17.5, 22).say('happy', 21);
    s.actor('mum').look(sx * 2, 0.6, 16.4).look(0, 2, 19).look(-sx * 2, 0.6, 21);
    // it stops by the hamper and swallows the lot, staring the kid in the eye; then it flies off
    const PROUD: Point = [-sx * 0.25, 0.86];
    g.walk(23, 24, [PROUD]).look(PROUD[0] - sx, 1.3, 24).pose('reach', 24, 26.2).say('heart', 24.4).hop(25, 2).hide(26.6, 38);
    s.puff(PROUD[0], 0.36, PROUD[1], 24.2, 'spark');
    kid.walk(23.4, 24.4, [[-sx * 0.72, 0.66]]).look(PROUD[0], PROUD[1], 24.4).say('angry', 24.8).hop(25.6, 2);
    s.actor('flyer').walk(26.6, 30, [PROUD, [-sx * 0.9, 0.3], [-sx * 2.4, -0.4]]).lift(26.6, 28.4, 1.5);
    // sulk, then mum passes another one across and all is well
    kid.walk(27.4, 29.4, [[sx * 0.7, 0.5], KID]).look(0, 0.3, 29.4).pose('sit', 29.6, 33).say('heart', 31);
    // packing up and home
    for (const [name, seat, lag] of family) s.actor(name).walk(33.6 + lag * 0.3, 37 + lag * 0.3, [seat, s.entry(1.2, lag * 0.4 - 0.2), s.entry(2.4, lag * 0.5 - 0.25)]);
    s.sound('squeak', 16); s.sound('gasp', 16.3); s.sound('pop', 24.2); s.sound('squeak', 26.6);
  },
};

// ---------------------------------------------------------------------------------------------- ice cream cart
const SCOOPS = [col(0xf497ab), col(0xfbf0cc), col(0x8fd4bc)];
/** A cone with two or three scoops, from its tip up. */
function cone(b: Builder, x: number, y: number, z: number, k: number, first = 0): void {
  beam(b, [x, y, z], [x, y + 0.11 * k, z], 0.07 * k, 0.07 * k, 0.03 * k, () => col(0xd89a4a), { up: [0, 0, 1], scale: (t) => 0.15 + t });
  ball(b, [x, y + 0.135 * k, z], 0.052 * k, SCOOPS[first]!, 5, 9);
  ball(b, [x, y + 0.195 * k, z], 0.04 * k, SCOOPS[(first + 1) % 3]!, 4, 8);
}
const AWNING = col(0xf0708c), CART = col(0x7fc8b4);
export const icecream: StoryProp = {
  id: 'icecream', label: 'Ice cream cart', cells: 1, where: 'land', near: 'walk', rest: [60, 140], length: 34, hours: [[10, 19]], seasons: ['spring', 'summer', 'autumn'], weather: ['clear'],
  icon: icon('M7.500 10a4.500 4.500 0 0 1 9 0M6.500 10h11L12 22z'),
  build(b, { lod }) {
    const z = -0.12;
    // the cart: a fat mint box on two big wheels and a leg, a cream counter, a push bar
    beam(b, [-0.34, 0.27, z], [0.34, 0.27, z], 0.34, 0.27, 0.08, () => CART, { round: 0.8 });
    beam(b, [-0.35, 0.21, z], [0.35, 0.21, z], 0.36, 0.05, 0.02, () => WHITE);
    beam(b, [-0.37, 0.42, z], [0.37, 0.42, z], 0.39, 0.05, 0.022, () => CREAM);
    for (const s of [-1, 1]) {
      const wz = z + 0.2;
      ball(b, [s * 0.25, 0.14, wz + 0.015], [0.145, 0.145, 0.04], AWNING, 5, 14);
      ball(b, [s * 0.25, 0.14, wz + 0.055], [0.045, 0.045, 0.025], WHITE);
    }
    rod(b, [-0.38, 0.36, z], [-0.52, 0.43, z], 0.035, WOOD);
    // the great striped parasol, and a giant cone on top to be seen from far away
    rod(b, [-0.3, 0.4, z - 0.14], [-0.3, 1.2, z - 0.14], 0.045, WHITE);
    parasol(b, [-0.3, 1.32, z - 0.14], 0.5, 0.2, AWNING, CREAM, 10);
    cone(b, -0.3, 1.3, z - 0.14, 1.9);
    // tubs of ice cream on the counter and a board with a cone on the front
    for (let i = 0; i < 3; i++) ball(b, [-0.2 + i * 0.2, 0.445, z + 0.03], [0.075, 0.045, 0.075], SCOOPS[i]!, 4, 9);
    if (lod < 2) cone(b, 0, 0.2, z + 0.19, 0.95);
  },
  cast: {
    seller: { person: bayCast[0]!, coat: 0xf0f0f0 }, girl: { person: child, coat: 0x4a90d0 }, post: { person: bayCast[2]!, coat: 0x8ab4dc }, gran: { person: bayCast[7]!, coat: 0x7d8a52 },
    dog: { beast: CREATURES.dog, scale: 2 },
    coneA: { thing: (b) => cone(b, 0, -0.04, 0, 1.15) }, coneB: { thing: (b) => cone(b, 0, -0.04, 0, 1.15, 2) }, coneC: { thing: (b) => cone(b, 0, -0.04, 0, 1.15, 1) },
  },
  play(s) {
    const sx = Math.sign(s.entry()[0]) || 1;
    const SELL: Point = [0.14, -0.46], FRONT: Point = [sx * 0.08, 0.4], SECOND: Point = [sx * 0.55, 0.5], THIRD: Point = [sx * 1.02, 0.56];
    const sell = s.actor('seller').walk(0.2, 2.6, [s.entry(2.4, -0.3), [-sx * 0.7, -0.6], SELL]).look(0, 1, 2.6);
    // the queue forms
    const girl = s.actor('girl').walk(1, 4, [s.entry(), [sx * 0.9, 0.5], FRONT]).look(0, -0.3, 4).hop(4.4, 3).say('heart', 4.6);
    const post = s.actor('post').walk(2.4, 5.6, [s.entry(), SECOND]).look(0, -0.1, 5.6);
    const gran = s.actor('gran').walk(3.8, 7.6, [s.entry(), THIRD]).look(0, -0.1, 7.6);
    // the first cone: scooped, handed over
    sell.pose('reach', 5.8, 7.4).pose('point', 8, 9.2).say('happy', 8);
    girl.pose('reach', 8.4, 9.6).hop(9.4, 2);
    s.actor('coneA').at(0, -0.12, 0, 6).hide(17.6, 34);
    sell.hold('coneA', 6.2, 8.7);
    girl.hold('coneA', 8.7, 12.6);
    // she steps out to enjoy it, and in comes the dog
    const OUT: Point = [-sx * 0.7, 0.55];
    girl.walk(9.8, 11, [OUT]).look(-sx * 0.55, 2, 11).say('heart', 10.8);
    post.walk(10.4, 11.4, [FRONT]).look(0, -0.3, 11.4);
    gran.walk(10.8, 12, [SECOND]).look(0, -0.3, 12);
    const dog = s.actor('dog').walk(9.6, 11.8, [s.entry(2.4, 0.8), [-sx * 0.3, 1.25], [-sx * 1.05, 0.8]]).look(OUT[0], OUT[1], 11.8).pose('crouch', 11.8, 12.4).hop(12.4, 1);
    dog.hold('coneA', 12.6, 17.6);
    girl.say('alarm', 12.8).hop(12.8, 2);
    // the chase: the dog right round the cart with the cone, the girl after it
    const ring = (from: number, n: number): Point[] => Array.from({ length: n }, (_, i): Point => { const a = from + sx * i * (TAU / 10); return [Math.sin(a) * 1.0, Math.cos(a) * 0.85 - 0.08]; });
    const a0 = Math.atan2(-sx * 0.98, 1.0);
    const BRAG: Point = [sx * 0.05, 1.02];
    dog.walk(13, 17.4, [...ring(a0, 12), BRAG]).look(BRAG[0] - sx * 0.6, 3, 17.4).say('heart', 18.4).hop(19.4, 2).hop(21.6, 2);
    girl.walk(13.8, 18, [...ring(a0, 11), [-sx * 0.7, 0.55]]).pose('reach', 14, 17.6).look(-sx * 0.2, 2, 18);
    for (let k = 18; k < 22; k += 0.9) s.puff(-sx * 0.7, 0.5, 0.55, k, 'splash'); // tears
    girl.say('angry', 18.2).pose('crouch', 19, 21.6);
    post.look(-sx * 2, 1, 13.4).look(0, -0.3, 22);
    // a new one, on the house
    s.actor('coneB').at(0, -0.12, 0, 22).hide(33.6, 34);
    sell.hold('coneB', 22, 25.4).pose('reach', 21.6, 22.8).walk(23, 25, [[-sx * 0.55, -0.45], [-sx * 0.6, 0.34]]).look(OUT[0], OUT[1], 25).pose('point', 25, 26).walk(26.6, 28.4, [[-sx * 0.55, -0.45], SELL]).look(0, 1, 28.4);
    girl.look(-sx * 0.6, 0.34, 24.6).hold('coneB', 25.6, 34).say('heart', 25.8).hop(26, 3);
    s.actor('coneC').at(0, -0.12, 0, 27).hide(33, 34);
    sell.hold('coneC', 28.2, 29.8).pose('point', 29, 30);
    post.hold('coneC', 29.8, 34).say('happy', 30);
    // everybody off, the dog after the next cone
    dog.walk(24.6, 27.4, [s.entry(1.7, 1.2), s.entry(2.4, 1.6)]);
    girl.walk(29, 33, [[-sx * 1.3, 0.9], [-sx * 2.4, 0.5]]);
    post.walk(30.6, 33.8, [s.entry(1.5), s.entry()]);
    gran.walk(30, 33.8, [FRONT, s.entry(1.5, 0.5), s.entry()]);
    sell.walk(31, 33.6, [[-sx * 0.7, -0.6], s.entry(2.4, -0.3)]);
    s.sound('pop', 8.7); s.sound('bark', 12.5); s.sound('gasp', 12.9); s.sound('bark', 17.6); s.sound('cheer', 25.8);
  },
};
