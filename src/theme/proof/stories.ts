// The proof world's one story (R15 #220): a camper by a fire, a bear after the picnic basket. It exercises the verbs; real worlds bring five each.
import { CREATURES } from '../creatures';
import { beam, blob, col, dome, type Builder, type V } from '../geo';
import type { StoryKit, StoryProp } from '../stories';

const CANVAS = col(0xe8a54a), LINING = col(0x8a5530), WOOD = col(0x8a5a36), ASH = col(0x55504c), STONE = col(0xb4aca4), FLAME = col(0xff8a2a), CORE = col(0xffd860), WICKER = col(0xc89558), CLOTH = col(0xd9534a), APPLE = col(0xc8362e);
/** Tent: ridge along z from TZ0 to TZ1, half width TW, height TH. */
const TW = 0.4, TH = 0.62, TZ0 = -0.98, TZ1 = -0.34;

function tent(b: Builder): void {
  const profile = (z: number, k = 1): V[] => [[-TW * k, 0, z], [-TW * 0.55 * k, TH * 0.5 * k, z], [-0.035, TH * k, z], [0.035, TH * k, z], [TW * 0.55 * k, TH * 0.5 * k, z], [TW * k, 0, z]];
  b.add([profile(TZ0), profile((TZ0 + TZ1) / 2, 0.96), profile(TZ1)], () => CANVAS, { inside: [0, 0.2, (TZ0 + TZ1) / 2] });
  b.add([profile(TZ0), profile(TZ0).map((): V => [0, TH * 0.4, TZ0])], () => LINING, { out: [0, 0, -1] });
  for (const z of [TZ0, TZ1]) for (const s of [-1, 1]) beam(b, [s * TW, 0.01, z], [s * 0.015, TH + 0.02, z], 0.035, 0.035, 0.012, () => WOOD);
  beam(b, [0, TH + 0.01, TZ0 - 0.04], [0, TH + 0.01, TZ1 + 0.04], 0.04, 0.04, 0.012, () => WOOD);
}
const FIRE: V = [-0.08, 0, 0.3], BASKET: V = [0.52, 0, -0.02];
const camp: StoryProp = {
  id: 'camp', label: 'Camp', cells: 1, where: 'grass', rest: [60, 150], length: 31,
  icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19 12 5l9 14H3zM12 19l-3-5-3 5"/></svg>',
  build(b, { lod }) {
    tent(b);
    const [fx, , fz] = FIRE;
    if (lod < 2) for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; blob(b, [fx + Math.cos(a) * 0.13, 0.025, fz + Math.sin(a) * 0.13], [0.042, 0.035, 0.042], () => STONE, { rows: 3, cols: 6 }); }
    blob(b, [fx, 0.008, fz], [0.11, 0.012, 0.11], () => ASH, { rows: 2, cols: 8 });
    for (const a of [0.4, 2.5]) beam(b, [fx - Math.cos(a) * 0.1, 0.035, fz - Math.sin(a) * 0.1], [fx + Math.cos(a) * 0.1, 0.055, fz + Math.sin(a) * 0.1], 0.04, 0.04, 0.015, () => WOOD);
    const [x, , z] = BASKET;
    blob(b, [x, 0.055, z], [0.11, 0.065, 0.085], () => WICKER, { rows: 4, cols: 10 });
    if (lod < 2) blob(b, [x, 0.105, z], [0.1, 0.022, 0.078], () => CLOTH, { rows: 3, cols: 10 });
  },
  moving: {
    flame(b) {
      const [x, , z] = FIRE;
      dome(b, [x, 0.035, z], [0, 1, 0], [1, 0, 0], 0.075, 0.075, 0.2, (i) => (i < 2 ? FLAME : CORE), 4, 8);
    },
    flap(b) { // (the tent's front, shut while the camper hides)
      b.add([[[-TW * 0.92, 0.01, TZ1], [-0.01, TH - 0.04, TZ1]], [[TW * 0.92, 0.01, TZ1], [0.01, TH - 0.04, TZ1]]], () => CANVAS, { out: [0, 0, 1] });
      beam(b, [0, 0.01, TZ1 + 0.008], [0, TH - 0.08, TZ1 + 0.008], 0.018, 0.018, 0.006, () => LINING);
    },
  },
  idle(s, t) {
    s.part('flame').scale(0, 0, 1 + 0.14 * Math.sin(t * 11) * Math.sin(t * 4.3));
    for (let k = Math.floor(t / 0.55), i = 0; i < 3 && k >= 0; i++, k--) s.puff(FIRE[0], 0.24, FIRE[2], k * 0.55, 'smoke');
  },
  cast: {
    camper: { person: 1 },
    bear: { beast: CREATURES.bear, scale: 0.95 },
    apple: { thing: (b) => { blob(b, [0, 0.03, 0], [0.034, 0.032, 0.034], () => APPLE, { rows: 4, cols: 8 }); beam(b, [0, 0.055, 0], [0.008, 0.08, 0], 0.008, 0.008, 0.003, () => WOOD); } },
  },
  play(s) {
    const inside: [number, number] = [0, -0.68], door: [number, number] = [0, -0.2], seat: [number, number] = [-0.55, 0.36];
    const side = Math.sign(s.entry()[0]) || 1;
    // the camper comes out, sits by the fire, sees the bear, bolts into the tent and peeks out when it has gone
    s.actor('camper').at(inside[0], inside[1], 0).walk(0.6, 3, [door, seat]).look(FIRE[0], FIRE[2], 3).pose('sit', 3.3, 8.4)
      .look(BASKET[0] + side * 1.4, BASKET[2], 8.6).say('alarm', 8.7).hop(8.7, 1).walk(9.6, 10.6, [door, inside]).hide(10.7, 23.5)
      .walk(23.8, 25, [door, [0.05, 0.05]]).look(side * 2, 0.2, 25).pose('point', 25.3, 26.6).pose('cheer', 26.8, 28.6).hop(27, 3).walk(29, 30.4, [door, inside]);
    s.part('flap').hide(0, 10.8).hide(23.4, 31);
    // the bear ambles in, noses about in the basket, takes an apple and leaves
    const stand: [number, number] = [BASKET[0] + side * 0.36, BASKET[2] + 0.04];
    s.actor('bear').walk(5, 12, [s.entry(), s.entry(1.25, 0.1), stand]).look(BASKET[0], BASKET[2], 12).pose('eat', 12.4, 18.4).say('heart', 17)
      .hold('apple', 15, 20.6).look(0, -0.6, 18.8).walk(20.4, 26.5, [s.entry(1.25, -0.1), s.entry()]);
    s.actor('apple').at(BASKET[0], BASKET[2], 0, 0).hide(0, 15).hide(20.6, 31);
    for (let k = 12.6; k < 18; k += 1.1) s.puff(BASKET[0] + side * 0.04, 0.14, BASKET[2], k, 'dust');
    s.sound('gasp', 8.7);
    s.sound('growl', 9.4);
    s.sound('cheer', 26.8);
  },
};
export const proofStories: StoryKit = { props: [camp] };
