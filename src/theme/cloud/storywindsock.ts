// The windsock (#229): a gust, everyone grabs the rail, three hats sail off; the next gust brings them back.
import { col, mulc, type Builder, type V } from '../geo';
import type { Character } from '../people';
import type { Point, StoryProp } from '../stories';
import * as hair from '../hairkit';
import { ball, icon, rod, TAU } from '../wildwood/storykit';

const WOOD = col(0x8a5a36), PALE = col(0xd2b488), CREAM = col(0xf6efdc), ORANGE = col(0xf2641e), TEAL = col(0x2e8a82), NAVY = col(0x23305a), BRASS = col(0xd9a441), SUN = col(0xffcb2e), PLUM = col(0x6a4a92), RED = col(0xd8452e), BOOT = col(0x5a3e2b), STONE = col(0xaaa398);
const TOP = 1.05, RAIL = 0.2, HEAD = 0.36;
function mast(b: Builder, lod: number): void {
  const far = lod === 2;
  rod(b, [0, -0.02, -0.25], [0, TOP + 0.04, -0.25], 0.07, WOOD, 0.7);
  ball(b, [0, TOP + 0.08, -0.25], 0.045, BRASS, far ? 3 : 5, far ? 6 : 10);
  rod(b, [0, -0.02, -0.25], [0, 0.07, -0.25], 0.22, STONE, 0.8);
  // the rail to hold on to
  for (const x of far ? [-0.62, 0.62] : [-0.62, -0.2, 0.2, 0.62]) rod(b, [x, -0.02, 0.2], [x, RAIL, 0.2], 0.055, WOOD);
  rod(b, [-0.68, RAIL, 0.2], [0.68, RAIL, 0.2], 0.05, PALE);
}
/** The sock from its hoop at the mast, in bands of orange and white; `droop`: 0 flies level, 1 hangs straight down. */
const sock = (droop: number) => (b: Builder, lod: number): void => {
  const n = lod ? 8 : 12, K = 10, L = 0.72;
  let x = 0.04, y = TOP - 0.02;
  const rows: V[][] = [];
  for (let i = 0; i <= K; i++) {
    const u = i / K, down = droop * Math.min(1, 0.25 + u * 1.6) * (Math.PI / 2) * 0.96, r = 0.14 - 0.085 * u;
    rows.push(Array.from({ length: n }, (_, j): V => { const a = (j / n) * TAU, c = Math.cos(a) * r; return [x + Math.sin(down) * c, y + Math.cos(down) * c, -0.25 + Math.sin(a) * r]; }));
    x += (Math.cos(down) * L) / K; y -= (Math.sin(down) * L) / K - (1 - droop) * 0.012 * Math.sin(u * 9);
  }
  b.add(rows, (i) => (Math.floor(i / 2) % 2 ? CREAM : ORANGE), { wrapJ: true, out: [0, 0, 1] });
};
/** A hat about its own foot: a crown, a brim and a band. */
const hat = (c: typeof SUN, band: typeof SUN) => (b: Builder): void => {
  const n = 12, rows: [number, number][] = [[0.004, 0.001], [0, 0.115], [0.014, 0.112], [0.022, 0.066], [0.08, 0.058], [0.095, 0.001]];
  b.add(rows.map(([y, r]) => Array.from({ length: n }, (_, j): V => { const a = (j / n) * TAU; return [Math.cos(a) * r, y, Math.sin(a) * r]; })), (i) => (i === 3 ? band : mulc(c, i < 2 ? 0.9 : 1)), { wrapJ: true, inside: [0, 0.035, 0] });
};
const folk = (name: string, coat: typeof SUN, legs: typeof SUN, hairdo: Character['hair']): Character => ({ name, kind: 'dress', top: () => coat, pants: () => legs, shoes: () => BOOT, hem: () => 0.05, flare: 1.3, hair: hairdo, dress: (c) => { c.roll(0.163, 0.011, 0.008, CREAM, 0.029, 0.027); } });

export const windsock: StoryProp = {
  id: 'windsock', label: 'Windsock', icon: icon('M5 21V4M5 5l15 3v4L5 13M10 6v7M15 7v5'),
  cells: 1, where: 'land', hours: [[7, 19]], weather: ['windy'], rest: [65, 140], length: 28,
  build(b, { lod }) { mast(b, lod); },
  moving: { limp: (b, { lod }) => sock(1)(b, lod), half: (b, { lod }) => sock(0.5)(b, lod), full: (b, { lod }) => sock(0.04)(b, lod) },
  cast: {
    a: { person: folk('coat in sun', SUN, NAVY, hair.quiff) }, b: { person: folk('coat in teal', TEAL, NAVY, hair.bun(0.35, 0.5)) }, c: { person: folk('coat in plum', PLUM, BOOT, hair.quiff) },
    hatA: { thing: hat(RED, CREAM) }, hatB: { thing: hat(SUN, NAVY) }, hatC: { thing: hat(TEAL, BRASS) },
  },
  play(s, t) {
    const sx = Math.sign(s.entry()[0]) || 1;
    // two gusts: the sock stands out, and in between it sags
    const gust = (t >= 9 && t < 15) || (t >= 18.5 && t < 22);
    const half = !gust && ((t >= 8.3 && t < 15.8) || (t >= 17.8 && t < 22.8));
    s.part('limp').hide(8.3, 15.8).hide(17.8, 22.8);
    if (!half) s.part('half').hide(0, 99);
    if (gust) s.part('full').turn(0, 0.001, 0, 0.05 * Math.sin(t * 11), 0);
    else s.part('full').hide(0, 99);
    // they stand behind the rail, facing out over it; in, the farthest goes first, and out, the nearest
    const places: Point[] = [[-0.42, 0.06], [0, 0.08], [0.42, 0.06]];
    (['a', 'b', 'c'] as const).forEach((n, k) => {
      const at = places[k]!, p = s.actor(n), off = 9.6 + k * 0.5, back = 19.4 + k * 0.5;
      const turn = sx > 0 ? k : 2 - k;
      p.walk(0.5 + turn * 0.6, 4.5 + turn * 0.6, [s.entry(), [sx * 0.8, 0.05], at]).look(0, -0.25, 6).say('question', 6 + k * 0.2)
        .look(at[0], 0.2, 8.8).pose('crouch', 9, 15.2).pose('reach', 9, 15.2).say('alarm', off + 1.5).look(2.5, 1.4, 15.4).say('angry', 16).look(at[0], 2, 18).pose('cheer', back + 1.2, back + 2.6).say('heart', back + 1.2)
        .walk(23.2 + (2 - turn) * 0.6, 26.6 + (2 - turn) * 0.6, [at, [sx * 0.8, 0.05], s.entry()]);
      // the hat: on the head, off downwind, hanging there, and home again
      const h = s.actor(`hat${n.toUpperCase()}`), away: Point = [1.05 + k * 0.12, 0.05 + k * 0.33];
      if (t < off || t >= back + 1.2) h.ride(n, 0, 30, [0, HEAD, 0]);
      else {
        h.at(at[0], at[1], 0, off).lift(0, 0.01, HEAD).walk(off, off + 1.4, [at, away]).spin(off, off + 1.4, 2 + k).lift(off, off + 0.5, 0.85 + 0.1 * k).lift(off + 0.6, off + 1.8, 0);
        if (t >= back) h.walk(back, back + 1.2, [away, at]).spin(back, back + 1.2, 2).lift(back, back + 0.5, 0.8).lift(back + 0.6, back + 1.2, HEAD);
      }
    });
    for (let k = 0; k < 6; k++) { s.puff(-0.9 + (k % 3) * 0.35, 0.25 + 0.1 * (k % 2), 0.1 + 0.15 * (k % 3), 9 + k * 0.5, 'wisp'); s.puff(1.1, 0.3, 0.1 + 0.1 * k, 18.6 + k * 0.3, 'wisp'); }
    s.sound('whoosh', 9); s.sound('gasp', 9.8); s.sound('whoosh', 18.5); s.sound('cheer', 21);
  },
};
