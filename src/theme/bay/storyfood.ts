// The Bay's ice cream story (R15 #222): the cart, and the dog that takes the cone.
import { CREATURES } from '../creatures';
import { beam, col, type Builder } from '../geo';
import type { Point, StoryProp } from '../stories';
import { bayCast } from './cast';
import { ball, icon, parasol, rod, CREAM, TAU, WHITE, WOOD } from './storykit';

const child = bayCast[1]!;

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
    beam(b, [-0.37, 0.42, z], [0.37, 0.42, z], 0.39, 0.05, 0.022, () => CREAM, { round: 0.9 });
    // a scalloped skirt under the counter, front and back
    for (const dz of [-0.19, 0.19]) for (let k = 0; k < 9; k++) ball(b, [-0.32 + k * 0.08, 0.392, z + dz], [0.042, 0.038, 0.016], k % 2 ? CREAM : AWNING, 4, 10);
    for (const s of [-1, 1]) for (const f of [-1, 1]) { // wheels on both sides, so it is a cart from anywhere
      const wz = z + f * 0.2;
      ball(b, [s * 0.25, 0.14, wz + f * 0.015], [0.145, 0.145, 0.04], AWNING, 7, lod ? 12 : 24);
      ball(b, [s * 0.25, 0.14, wz + f * 0.05], [0.105, 0.105, 0.016], CREAM, 4, lod ? 10 : 20);
      ball(b, [s * 0.25, 0.14, wz + f * 0.062], [0.04, 0.04, 0.022], AWNING);
    }
    rod(b, [-0.38, 0.36, z], [-0.52, 0.43, z], 0.035, WOOD);
    // the great striped parasol, and a giant cone on top to be seen from far away
    rod(b, [-0.3, 0.4, z - 0.14], [-0.3, 1.2, z - 0.14], 0.045, WHITE);
    parasol(b, [-0.3, 1.32, z - 0.14], 0.5, 0.2, AWNING, CREAM, 10);
    cone(b, -0.3, 1.3, z - 0.14, 1.9);
    // tubs of ice cream on the counter and a board with a cone on the front
    for (let i = 0; i < 3; i++) { const x = -0.2 + i * 0.2; ball(b, [x, 0.447, z + 0.03], [0.086, 0.016, 0.086], col(0xc8d4dc), 4, 20); ball(b, [x, 0.455, z + 0.03], [0.07, 0.05, 0.07], SCOOPS[i]!, 7, 16); ball(b, [x + 0.02, 0.494, z + 0.04], [0.035, 0.022, 0.035], SCOOPS[i]!, 4, 10); }
    if (lod < 2) for (const f of [-1, 1]) cone(b, 0, 0.19, z + f * 0.19, 0.95);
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
    girl.say('angry', 18.2).pose('sit', 18.6, 21.6);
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
