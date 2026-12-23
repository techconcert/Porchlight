// Animals of Cloudrest's story props (#229) that theme/creatures.ts does not have, in the same smooth lofted style.
import { fowl, quad, type Creature } from '../creatures';
import { col, mixc, smooth, type V } from '../geo';

/** A nanny goat: white with a tan saddle, swept-back horns, long ears and a beard. */
export const goat = (): Creature => {
  const q = quad({ len: 0.16, w: 0.062, h: 0.062, hip: 0.085, head: 0.044, up: 0.07, reach: 0.035, muzzle: 0.034, snout: 0.02 });
  const white = col(0xf2ece0), tan = col(0xa8713e), horn = col(0x6a5844), pink = col(0xe0a89a), hoof = col(0x33282a);
  return {
    body: q.body, neck: q.neck, coat: white, belly: col(0xe4dccc),
    paint: (k, _p, up, s) => mixc(k, tan, Math.max(smooth(4.9, 5.5, s), smooth(0.25, 0.7, up) * (1 - smooth(2.2, 3, s))) * (s > 7.6 ? 0.2 : 1)),
    legs: { hip: 0.085, r: 0.013, x: 0.036, front: 0.052, hind: -0.054, colour: white, foot: hoof, hoof: true },
    extra: (c) => {
      c.eyes(6.4, 0.8, 0.0095);
      for (const sx of [-1, 1]) {
        const e = c.surf(5.5, sx * 1.15, 0.9).p;
        c.leaf(e, [e[0] + sx * 0.062, e[1] - 0.022, e[2]], 0.017, 0.007, tan);
        const h = c.surf(5.9, sx * 0.45, 0.9).p;
        c.tube([h, [h[0] + sx * 0.012, h[1] + 0.045, h[2] - 0.012], [h[0] + sx * 0.026, h[1] + 0.062, h[2] - 0.045], [h[0] + sx * 0.036, h[1] + 0.052, h[2] - 0.07]], [0.012, 0.01, 0.007, 0.003], horn);
      }
      const t = c.stations[c.stations.length - 1]!;
      c.ball([0, t[1] + 0.006, t[0] + 0.008], [0.014, 0.01, 0.01], pink, 0.6);
      c.tube([[0, q.hy - 0.035, q.hz + 0.02], [0, q.hy - 0.07, q.hz + 0.015], [0, q.hy - 0.1, q.hz]], [0.012, 0.009, 0.002], white); // beard
      const r = c.stations[0]!, root: V = [0, r[1] + 0.03, r[0]];
      c.onTail(root[2], root[1]);
      c.tube([root, [0, root[1] + 0.03, root[2] - 0.025], [0, root[1] + 0.05, root[2] - 0.025]], [0.018, 0.014, 0.005], white);
    },
  };
};
/** A town pigeon: slate grey, pale wings barred dark, a green and violet neck, a white cere and coral feet. */
export const pigeon = (flying = false): Creature => fowl({
  size: 0.85, len: 0.14, w: 0.055, h: 0.056, hip: 0.03, r: 0.036, up: 0.058, beakL: 0.022, beakW: 0.01, coat: col(0x8793a8), belly: col(0xb4bccb), head: col(0x66728c), beak: col(0x3c3a44), feet: col(0xe8685a), wing: col(0xc2cad8), flying, tailUp: 0.45,
  paint: (k, p, _up, s) => (s > 3.3 && s < 4.5 ? mixc(col(0x2f9a7a), col(0x8a5aa8), smooth(3.6, 4.3, s)) : s > 6.7 ? col(0xf2f0ea) : p[2] < -0.07 ? col(0x39404e) : k),
});
