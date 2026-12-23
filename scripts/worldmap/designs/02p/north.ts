// The far half: Frostfjord, Red Dust and Cloudrest.
import { type G, type P, hash, rgba, shape, poly, line, ellipse, glow, wash, mountain, cloud, path, tuft, blobPts, INK } from '../02/paint';
import { smoke, longhouse, longship } from '../02/houses2d';
import * as F from '../02/flat';
// @ts-ignore exported at bundle time, see render.mjs
import { redDust } from '../02/worlds';
import { deco, flush, cluster, woods, folks, later, birds } from './kit';

export function frost(g: G): void {
  for (const [x, b, w, h, s] of [[30, 548, 250, 170, 2], [150, 552, 190, 96, 11], [225, 522, 290, 200, 4], [360, 556, 280, 165, 6], [455, 570, 130, 80, 13]] as const) mountain(g, x, b, w, h, s, { far: s > 10 ? 0.3 : 0 });
  for (const [x, y, r] of [[40, 690, 10], [70, 722, 7], [340, 700, 8], [180, 722, 6]] as const) shape(g, blobPts(x, y, r, r * 0.45, x, 0.3, 9), '#f4fbff');
  path(g, [[30, 645], [120, 640], [220, 660], [330, 640], [420, 610]], 7, '#c6d0e0');
  path(g, [[30, 790], [130, 770], [250, 790], [360, 750], [440, 700], [470, 640]], 7, '#c6d0e0');
  const bowed = (x: number, y: number, w: number, s: number) => { deco(y, (q) => longhouse(q, x, y, w, s)); if (s % 3 === 1) deco(y + 1, (q) => smoke(q, x + w * 0.08, y - w * 0.42, s)); };
  const hall = (x: number, y: number, k: number, kind: number, s: number) => deco(y, (q) => F.nordic(q, x, y, k, kind, s));
  hall(76, 612, 1.35, 1, 2); bowed(178, 628, 122, 1); hall(282, 610, 1.45, 3, 0); hall(384, 626, 1.3, 2, 5); deco(627, (q) => smoke(q, 400, 578, 2));
  hall(80, 768, 1.55, 3, 3); bowed(200, 778, 132, 4); hall(330, 758, 1.5, 1, 1); hall(424, 720, 1.2, 4, 0);
  woods([['fir', 'deep'], ['fir', 'deep'], ['fir'], ['pine', 'deep']], [...cluster(30, 588, 24, 22, 4, 13), ...cluster(466, 600, 30, 30, 7, 14), ...cluster(440, 780, 34, 24, 6, 14), ...cluster(28, 800, 26, 20, 4, 14), ...cluster(268, 800, 24, 10, 3, 14), ...cluster(150, 590, 14, 6, 2, 14)], 46);
  for (const [x, y] of [[138, 796], [396, 778]] as const) later(x, y, 1.4, (q) => { line(q, [[x - 14, y], [x - 9, y - 17], [x - 4, y]], '#6a4426', 1.8); line(q, [[x + 4, y], [x + 9, y - 17], [x + 14, y]], '#6a4426', 1.8); line(q, [[x - 11, y - 15], [x + 11, y - 15]], '#6a4426', 1.8); for (let i = -3; i <= 3; i++) ellipse(q, x + i * 2.8, y - 10, 1.2, 4, '#d9d2bc'); });
  folks([[130, 645], [232, 648], [336, 646], [140, 772], [268, 768], [384, 750]], 7);
  deco(692, (q) => longship(q, 112, 706, 82, '#a83a30'));
  deco(706, (q) => longship(q, 252, 712, 66, '#3f5f86', -1));
  birds(g, 300, 400, 3, '#dfeaf8');
  flush(g);
}

export async function planet(g: G): Promise<void> {
  g.save(); g.translate(822, 440); g.scale(1.3, 1.3); g.translate(-1668, -250); await redDust(g); g.restore();
}

export function cloudrest(g: G): void {
  cloud(g, 505, 800, 130, 3, 0.95); cloud(g, 1030, 720, 120, 5, 0.95); cloud(g, 760, 862, 160, 9, 0.9); cloud(g, 540, 560, 90, 2, 0.8);
  const isle = (x: number, y: number, r: number, s: number, fall: number) => {
    const d = r * 0.95;
    const rock: P[] = [[x - r, y], [x - r * 0.93, y + d * 0.22], [x - r * 0.62, y + d * 0.38], [x - r * 0.5, y + d * 0.68], [x - r * 0.2, y + d * 0.62], [x + r * 0.02, y + d], [x + r * 0.22, y + d * 0.6], [x + r * 0.55, y + d * 0.66], [x + r * 0.66, y + d * 0.34], [x + r * 0.94, y + d * 0.2], [x + r, y]];
    poly(g, rock, '#b8957a', rgba(INK, 0.95), 1);
    poly(g, [[x + r * 0.1, y + 4], ...rock.slice(5)], '#97755f');
    g.save(); g.beginPath(); rock.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.clip();
    for (let j = 1; j < 6; j++) { const yy = y + d * j * 0.16; line(g, [[x - r, yy + 3], [x - r * 0.5, yy - 3 + hash(j, s) * 8], [x, yy + 5], [x + r * 0.5, yy - 4 + hash(s, j) * 8], [x + r, yy + 2]], j % 2 ? 'rgba(92,60,56,0.55)' : 'rgba(240,206,170,0.55)', j % 2 ? 1.8 : 3.4); }
    for (let i = 0; i < 14; i++) { const u = x + (hash(i, s + 9) - 0.5) * r * 1.7, v = y + d * (0.12 + hash(s + 9, i) * 0.65); poly(g, [[u - 7, v], [u - 1, v - 7], [u + 7, v - 3], [u + 4, v + 6]], i % 2 ? 'rgba(210,172,140,0.75)' : 'rgba(128,96,84,0.6)'); }
    g.restore();
    for (let i = 0; i < 4; i++) { const u = x - r * 0.6 + i * r * 0.4; line(g, [[u, y + r * 0.18], [u + 4, y + r * 0.34], [u - 2, y + r * 0.5 + hash(i, s) * 14]], '#5f8a40', 2); }
    shape(g, blobPts(x, y + 4, r * 1.04, r * 0.36, s, 0.08, 22), '#66742e');
    shape(g, blobPts(x, y - 3, r, r * 0.32, s, 0.08, 22), '#a8ac52');
    wash(g, x - r * 0.2, y - 6, r * 0.6, r * 0.18, '#d6c468', 0.8, s);
    for (let i = 0; i < 14; i++) tuft(g, x + (hash(i, s + 1) - 0.5) * r * 1.5, y + (hash(s + 1, i) - 0.5) * r * 0.4, '#6e9a40');
    if (fall) {
      ellipse(g, x - r * 0.42, y + 5, 19, 6, '#e8dcb0'); ellipse(g, x - r * 0.42, y + 5.6, 15, 4.2, '#6fb8dc');
      const fx = x - r * 0.42, gr = g.createLinearGradient(0, y, 0, y + fall); gr.addColorStop(0, '#e4f8ff'); gr.addColorStop(0.3, '#86c8ea'); gr.addColorStop(1, 'rgba(190,228,248,0)');
      poly(g, [[fx - 9, y + 7], [fx - 16, y + fall], [fx + 16, y + fall], [fx + 9, y + 7]], gr);
      for (let i = 0; i < 6; i++) { const u = (i / 5 - 0.5) * 13, v = y + 10 + hash(i, s) * 14, len = fall * (0.45 + hash(s, i) * 0.4); line(g, [[fx + u, v], [fx + u * 1.2, v + len * 0.5], [fx + u * 1.8, v + len]], 'rgba(255,255,255,0.7)', 1.6); }
      for (let i = -2; i <= 2; i++) glow(g, fx + i * 11, y + fall - 3 + (i % 2) * 5, 18, '#ffffff', 0.85);
    }
  };
  const bridge = (a: P, b: P, sag: number) => {
    const at = (t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * sag];
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 11), all = [a, at(0.25), at(0.5), at(0.75), b];
    line(g, all, '#5e3f28', 10);
    for (let i = 0; i < n; i++) line(g, [at((i + 0.15) / n), at((i + 0.85) / n)], '#d0a066', 6.5);
    for (let i = 0; i <= n; i += 2) line(g, [at(i / n), [at(i / n)[0], at(i / n)[1] - 16]], '#6a4a30', 2);
    line(g, all.map(([u, v]): P => [u, v - 16]), '#7a5634', 2.2);
  };
  isle(762, 668, 76, 12, 0); isle(622, 790, 112, 3, 118); isle(902, 778, 138, 6, 130);
  bridge([718, 790], [782, 786], 14); bridge([650, 758], [712, 672], 10); bridge([820, 672], [856, 744], 8);
  const homes: [number, number, number, number][] = [[736, 676, 0, 0.85], [792, 672, 4, 0.8], [562, 796, 1, 1.05], [630, 776, 2, 0.95], [682, 802, 0, 1.05], [828, 790, 5, 1.1], [944, 766, 3, 1.05], [1000, 792, 0, 1], [912, 808, 4, 0.95]];
  homes.forEach(([x, y, kind, k], n) => deco(y, (q) => F.cottage(q, x, y, k, kind, n + 2)));
  later(880, 764, 1.3, (q) => F.windmill(q, 880, 764));
  woods([['oak'], ['bush'], ['poplar'], ['oak', 'autumn']], [[535, 784], [598, 808], [712, 782], [780, 806], [866, 814], [968, 812], [1022, 772], [812, 668], [710, 660]], 32);
  woods([['fir', 'deep']], [[590, 764], [966, 756], [662, 756]], 32);
  flush(g);
  folks([[598, 818], [724, 802], [880, 830], [964, 824]], 3, 17);
  flush(g);
  later(520, 720, 1, (q) => F.balloon(q, 515, 728, 24, '#c8503c', '#f8e8c4'));
  later(1028, 670, 1, (q) => F.balloon(q, 1020, 664, 18, '#3f7a6c', '#f2d28a'));
  later(575, 590, 1.3, (q) => F.airship(q, 575, 590));
  flush(g);
  birds(g, 660, 960, 3); cloud(g, 830, 872, 70, 13, 0.85); cloud(g, 690, 842, 55, 19, 0.85);
}
