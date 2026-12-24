// The far half: Frostfjord, Red Dust and Cloudrest.
import { type G, type P, hash, rgba, shape, poly, line, ellipse, glow, wash, vnoise, cloud, path, tuft, stone, blobPts, INK } from '../landscape/paint';
import { smoke, longhouse, longship } from '../landscape/houses2d';
import * as F from '../landscape/flat';
import { redDust } from './planet';
import { range } from '../landscape/range';
import { deco, flush, cluster, woods, folks, later, birds } from './kit';

export function frost(g: G): void {
  // one connected range; where it runs out over the sea it stands on a low rocky shore
  range(g, -268, 510, 562, 215, 3);
  // the last slope runs on down into the snowfield, so the range has no cut edge
  { const gr = g.createLinearGradient(0, 510, 0, 590); gr.addColorStop(0, '#e6edf7'); gr.addColorStop(1, '#eef0f5'); g.beginPath(); g.moveTo(486, 512); g.bezierCurveTo(502, 528, 512, 552, 532, 570); g.lineTo(520, 580); g.lineTo(504, 576); g.lineTo(486, 586); g.lineTo(452, 582); g.quadraticCurveTo(478, 560, 486, 512); g.fillStyle = gr; g.fill(); }
  // it meets the sea in a few rocks and one thin line of foam
  for (const [x, y, r] of [[528, 573, 7], [516, 580, 5.5], [538, 578, 4], [502, 580, 6]] as const) stone(g, x, y, r, x + y, '#9aa2ba');
  for (const [x, y, r] of [[512, 572, 12], [492, 580, 14], [470, 582, 16]] as const) shape(g, blobPts(x, y, r, r * 0.4, x, 0.4, 12), '#eef0f5');
  line(g, [[492, 590], [506, 587], [520, 587], [534, 584], [545, 578]], 'rgba(250,254,248,0.85)', 2.2, [14, 5]);
  const shore: P[] = Array.from({ length: 16 }, (_, i): P => [-274 + i * 11.5, 570 + vnoise(i * 0.8, 4) * 10 + (i < 2 ? -6 : 0)]);
  line(g, shore.map(([u, v]): P => [u, v + 7]), 'rgba(250,254,248,0.85)', 2.4, [18, 6]); line(g, shore.map(([u, v]): P => [u + 3, v + 14]), 'rgba(240,250,244,0.5)', 2, [16, 9]);
  poly(g, [...shore.map(([u, v]): P => [u, v - 11]), ...shore.slice().reverse().map(([u, v]): P => [u, v + 3])], '#6d7590');
  for (let i = 0; i < 16; i += 2) shape(g, blobPts(shore[i]![0] + hash(i, 8) * 8, shore[i]![1] - 9 - hash(8, i) * 5, 13 + hash(i, 9) * 12, 5 + hash(9, i) * 3, i, 0.4, 12), '#e6ebf4');
  for (let i = 0; i < 12; i++) stone(g, -262 + i * 14 + hash(i, 3) * 8, 569 + hash(3, i) * 9, 4 + hash(i, i) * 6, i, i % 2 ? '#7d849e' : '#9aa2ba');
  // drifted snow takes the foot of the range into the snowfield
  for (let i = 0; i < 46; i++) { const x = -120 + i * 13.4 + hash(i, 12) * 8, y = 570 + hash(12, i) * 9; shape(g, blobPts(x, y, 14 + hash(i, 13) * 18, 5 + hash(13, i) * 6, i + 2, 0.4, 12), i % 4 === 1 ? '#e4e9f2' : '#eef0f5'); }
  // its right end stands on a rocky foot: crags with shaded faces and snow on their heads
  poly(g, [[412, 592], [424, 568], [436, 572], [450, 544], [462, 558], [474, 548], [490, 572], [504, 568], [522, 584], [506, 594], [470, 590], [440, 596]], '#8c92ac');
  for (const f of [[[450, 544], [462, 558], [466, 590], [452, 592], [455, 566]], [[474, 548], [490, 572], [496, 592], [478, 590], [479, 568]], [[504, 568], [522, 584], [506, 594], [501, 580]], [[424, 568], [436, 572], [440, 596], [428, 592]]] as P[][]) poly(g, f, '#616686');
  for (const c of [[[443, 558], [450, 544], [459, 554], [453, 556], [449, 553]], [[468, 556], [474, 548], [482, 560], [476, 559], [473, 563]], [[419, 576], [424, 568], [433, 573], [426, 575]], [[498, 572], [504, 568], [513, 576], [505, 575]]] as P[][]) poly(g, c, '#fbfdff');
  woods([['fir', 'deep'], ['fir']], [[30, 576], [128, 570], [146, 574], [262, 572], [354, 578], [446, 586]], 30);
  for (const [x, y, r] of [[40, 690, 10], [70, 722, 7], [296, 686, 8], [180, 712, 6]] as const) shape(g, blobPts(x, y, r, r * 0.45, x, 0.3, 9), '#f4fbff');
  path(g, [[78, 616], [120, 640], [220, 660], [330, 640], [420, 610]], 7, '#c6d0e0');
  path(g, [[82, 770], [130, 776], [250, 790], [360, 750], [424, 724]], 7, '#c6d0e0');
  const bowed = (x: number, y: number, w: number, s: number) => { deco(y, (q) => longhouse(q, x, y, w, s)); if (s % 3 === 1) deco(y + 1, (q) => smoke(q, x + w * 0.08, y - w * 0.42, s)); };
  const hall = (x: number, y: number, k: number, kind: number, s: number) => deco(y, (q) => F.nordic(q, x, y, k, kind, s));
  hall(76, 612, 1.35, 1, 2); bowed(162, 634, 118, 1); hall(300, 608, 1.45, 3, 0); hall(384, 626, 1.3, 2, 5); deco(627, (q) => smoke(q, 400, 578, 2));
  hall(80, 768, 1.55, 3, 3); bowed(200, 778, 132, 4); hall(330, 758, 1.5, 1, 1); hall(424, 720, 1.2, 4, 0);
  woods([['fir', 'deep'], ['fir', 'deep'], ['fir'], ['pine', 'deep']], [...cluster(30, 588, 24, 22, 4, 13), ...cluster(466, 600, 30, 30, 7, 14), ...cluster(440, 780, 34, 24, 6, 14), ...cluster(28, 800, 26, 20, 4, 14), ...cluster(268, 800, 24, 10, 3, 14), ...cluster(150, 590, 14, 6, 2, 14)], 46);
  for (const [x, y] of [[138, 796], [396, 778]] as const) later(x, y, 1.4, (q) => { line(q, [[x - 14, y], [x - 9, y - 17], [x - 4, y]], '#6a4426', 1.8); line(q, [[x + 4, y], [x + 9, y - 17], [x + 14, y]], '#6a4426', 1.8); line(q, [[x - 11, y - 15], [x + 11, y - 15]], '#6a4426', 1.8); for (let i = -3; i <= 3; i++) ellipse(q, x + i * 2.8, y - 10, 1.2, 4, '#d9d2bc'); });
  // a spring between stones, where the valley's river begins
  for (const [x, y, r] of [[441, 748, 7], [458, 746, 8.5], [450, 739, 6], [436, 757, 4.5], [463, 757, 5]] as const) stone(g, x, y, r, x, '#9aa2ba');
  // a plank bridge takes the snow path over the stream
  { const a: P = [212, 659], b: P = [280, 655];
    line(g, [[a[0], a[1] + 9], [b[0], b[1] + 9]], 'rgba(20,50,70,0.3)', 6);
    poly(g, [[a[0], a[1] - 6], [b[0], b[1] - 6], [b[0], b[1] + 5], [a[0], a[1] + 5]], '#b98a55');
    for (let u = a[0] + 4; u < b[0]; u += 5) line(g, [[u, a[1] - 6], [u, a[1] + 4]], 'rgba(90,58,36,0.65)', 1.2);
    line(g, [[a[0], a[1] + 5], [b[0], b[1] + 5]], '#6e482a', 2.4);
    for (const u of [a[0] + 1, (a[0] + b[0]) / 2, b[0] - 1]) line(g, [[u, a[1] - 5], [u, a[1] - 13]], '#5e3f24', 2);
    line(g, [[a[0], a[1] - 12], [b[0], b[1] - 12]], '#8a6238', 1.6); }
  folks([[130, 645], [264, 655], [336, 646]], 7); folks([[268, 768], [384, 750]], 11);
  deco(692, (q) => longship(q, 112, 706, 82, '#a83a30'));
  deco(706, (q) => longship(q, 252, 712, 66, '#3f5f86', -1));
  birds(g, 300, 400, 3, '#dfeaf8');
  flush(g);
}

export async function planet(g: G): Promise<void> {
  g.save(); g.translate(822, 402); g.scale(1.1, 1.1); g.translate(-1668, -250); await redDust(g); g.restore();
}

export function cloudrest(g: G): void {
  cloud(g, 505, 800, 130, 3, 0.95); cloud(g, 1045, 752, 110, 5, 0.95); cloud(g, 790, 815, 150, 9, 0.9); cloud(g, 536, 562, 90, 2, 1);
  const isle = (x: number, y: number, r: number, s: number, fall: number) => {
    const d = r * 1.05;
    const water = () => { if (fall) {
      const fx = x - r * 0.42, sheet = () => { g.beginPath(); g.moveTo(fx - 6, y + 4); g.quadraticCurveTo(fx - 7, y + fall * 0.5, fx - 12, y + fall); g.lineTo(fx + 12, y + fall); g.quadraticCurveTo(fx + 7, y + fall * 0.5, fx + 6, y + 4); g.closePath(); };
      const gr = g.createLinearGradient(0, y, 0, y + fall); gr.addColorStop(0, '#e4f8ff'); gr.addColorStop(0.3, '#86c8ea'); gr.addColorStop(1, 'rgba(190,228,248,0)');
      sheet(); g.fillStyle = gr; g.fill();
      for (let i = 0; i < 6; i++) { const u = (i / 5 - 0.5) * 9, v = y + 6 + hash(i, s) * 10, len = fall * (0.45 + hash(s, i) * 0.4); const sg = g.createLinearGradient(0, v, 0, v + len); sg.addColorStop(0, 'rgba(255,255,255,0.95)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); g.beginPath(); g.moveTo(fx + u, v); g.quadraticCurveTo(fx + u * 1.2, v + len * 0.5, fx + u * 1.9, v + len); g.strokeStyle = sg; g.lineWidth = 1.2 + (i % 3) * 0.5; g.stroke(); }
      for (let i = -2; i <= 2; i++) glow(g, fx + i * 8, y + fall - 2 + (i % 2) * 4, 12, '#ffffff', 0.8);
    } };
    const rock: P[] = [[x - r, y], [x - r * 0.93, y + d * 0.22], [x - r * 0.62, y + d * 0.38], [x - r * 0.5, y + d * 0.68], [x - r * 0.2, y + d * 0.62], [x + r * 0.02, y + d], [x + r * 0.22, y + d * 0.6], [x + r * 0.55, y + d * 0.66], [x + r * 0.66, y + d * 0.34], [x + r * 0.94, y + d * 0.2], [x + r, y]];
    poly(g, rock, '#b8957a', rgba(INK, 0.95), 1);
    poly(g, [[x + r * 0.1, y + 4], ...rock.slice(5)], '#97755f');
    g.save(); g.beginPath(); rock.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.clip();
    for (let j = 1; j < 6; j++) { const yy = y + d * j * 0.16; line(g, [[x - r, yy + 3], [x - r * 0.5, yy - 2 + hash(j, s) * 6], [x, yy + 4], [x + r * 0.5, yy - 3 + hash(s, j) * 6], [x + r, yy + 2]], j % 2 ? 'rgba(92,60,56,0.55)' : 'rgba(240,206,170,0.55)', j % 2 ? 1.3 : 2.4); }
    for (let i = 0; i < 12; i++) { const u = x + (hash(i, s + 9) - 0.5) * r * 1.7, v = y + d * (0.12 + hash(s + 9, i) * 0.65); poly(g, [[u - 5, v], [u - 1, v - 5], [u + 5, v - 2], [u + 3, v + 4]], i % 2 ? 'rgba(210,172,140,0.75)' : 'rgba(128,96,84,0.6)', rgba(INK, 0.45), 0.8); }
    for (const [t, hh, c] of [[0.24, 0.07, 'rgba(236,196,152,0.8)'], [0.46, 0.09, 'rgba(116,80,78,0.7)'], [0.7, 0.06, 'rgba(230,206,178,0.6)']] as const) { const band: P[] = Array.from({ length: 9 }, (_, i): P => [x - r + (r * 2 * i) / 8, y + d * t + (hash(i, s + t * 90) - 0.5) * 9]); poly(g, [...band, ...band.slice().reverse().map(([u, v]): P => [u, v + d * hh])], c); line(g, band, 'rgba(70,40,44,0.6)', 1.2); }
    for (let i = 0; i < 6; i++) { const u = x + (hash(i, s + 3) - 0.5) * r * 1.5, v = y + d * (0.1 + hash(s + 3, i) * 0.3); line(g, [[u, v], [u + (i % 2 ? 4 : -4), v + d * 0.14], [u + (i % 2 ? 1 : -1), v + d * 0.28]], 'rgba(60,36,40,0.55)', 1.5); }
    g.restore();
    // long roots hang free below the rock
    for (let i = 0; i < 7; i++) { const u = x + (i / 6 - 0.5) * r * 1.5, v = y + d * (0.3 + (1 - Math.abs(i / 6 - 0.5) * 2) * 0.4), len = r * (0.14 + hash(i, s + 5) * 0.22); const pts: P[] = [[u, v], [u + (hash(s, i + 2) - 0.5) * 12, v + len * 0.5], [u + (hash(i + 2, s) - 0.5) * 16, v + len]]; line(g, pts, '#7a5a44', 1.2); line(g, [pts[1]!, [pts[1]![0] + 7, pts[1]![1] + len * 0.3]], '#6a4a36', 1); if (i % 2) ellipse(g, pts[2]![0], pts[2]![1], 2.4, 3.4, '#6e8c3a'); }
    for (let i = 0; i < 9; i++) { const u = x + (i / 8 - 0.5) * r * 1.6, len = d * (0.18 + hash(s, i) * 0.3) * (1 - Math.abs(i / 8 - 0.5)); line(g, [[u, y + r * 0.12], [u + (hash(i, s) - 0.5) * 9, y + r * 0.14 + len * 0.6], [u + 2, y + r * 0.14 + len]], rgba('#5a3a30', 0.55), 1.4); }
    for (let i = 0; i < 4; i++) { const u = x - r * 0.6 + i * r * 0.4; line(g, [[u, y + r * 0.18], [u + 3, y + r * 0.34], [u - 1, y + r * 0.5 + hash(i, s) * 10]], '#5f8a40', 1.3); }
    shape(g, blobPts(x, y + 3, r * 1.04, r * 0.34, s, 0.08, 22), '#66742e', rgba(INK, 0.8), 1.5);
    shape(g, blobPts(x, y - 2, r, r * 0.3, s, 0.08, 22), '#a8ac52');
    wash(g, x - r * 0.2, y - 4, r * 0.6, r * 0.18, '#d6c468', 0.8, s);
    // knolls, rim boulders and bushes: the top is land, not a plate
    for (const [dx, w, hh] of [[-0.42, 0.34, 0.2], [0.34, 0.42, 0.25], [0.02, 0.26, 0.16]] as const) {
      const u = x + dx * r, v = y - r * 0.08;
      g.beginPath(); g.moveTo(u - r * w, v + 3); g.bezierCurveTo(u - r * w * 0.5, v - r * hh * 1.3, u + r * w * 0.4, v - r * hh * 1.4, u + r * w, v + 3); g.quadraticCurveTo(u, v + 9, u - r * w, v + 3); g.fillStyle = '#93a446'; g.fill();
      line(g, [[u - r * w * 0.7, v - r * hh * 0.4], [u - r * w * 0.15, v - r * hh], [u + r * w * 0.2, v - r * hh * 0.95]], '#d2cc6c', 2.4);
    }
    for (let i = 0; i < 9; i++) { const a = -0.3 + (i / 8) * (Math.PI + 0.6), u = x + Math.cos(a) * r * 0.97, v = y - 2 + Math.sin(a) * r * 0.29; if (i % 3 === 0) stone(g, u, v, 3 + r * 0.04, i + s, '#b8a48c'); else { ellipse(g, u, v + 1, 6 + r * 0.03, 4, '#5c7c34'); ellipse(g, u - 2, v - 1, 4, 2.4, '#8ca84a'); } }
    if (fall) { ellipse(g, x - r * 0.42, y + 3, 13, 4, '#e8dcb0'); ellipse(g, x - r * 0.42, y + 3.4, 10.5, 2.9, '#6fb8dc'); }
    water();
    for (let i = 0; i < 8; i++) tuft(g, x + (hash(i, s + 1) - 0.5) * r * 1.5, y + (hash(s + 1, i) - 0.5) * r * 0.36, '#6e9a40');
  };
  const bridge = (a: P, b: P, sag: number) => {
    const at = (t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * sag];
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 11), all = [a, at(0.25), at(0.5), at(0.75), b];
    line(g, all, '#5e3f28', 10);
    for (let i = 0; i < n; i++) line(g, [at((i + 0.15) / n), at((i + 0.85) / n)], '#d0a066', 6.5);
    for (let i = 0; i <= n; i += 2) line(g, [at(i / n), [at(i / n)[0], at(i / n)[1] - 16]], '#6a4a30', 2);
    line(g, all.map(([u, v]): P => [u, v - 16]), '#7a5634', 2.2);
  };
  isle(590, 592, 44, 15, 46); isle(990, 588, 38, 12, 0);
  isle(632, 704, 88, 3, 112); isle(944, 688, 84, 9, 118); isle(789, 724, 52, 6, 72);
  bridge([710, 708], [748, 724], 7); bridge([832, 722], [872, 694], 7);
  const homes: [number, number, number, number][] = [[588, 602, 5, 0.66], [990, 596, 0, 0.56], [578, 712, 1, 1], [640, 694, 2, 0.95], [686, 718, 0, 0.95], [772, 732, 4, 0.82], [814, 730, 5, 0.82], [892, 700, 3, 0.95], [996, 706, 0, 0.9], [948, 714, 4, 0.9]];
  homes.forEach(([x, y, kind, k], n) => deco(y, (q) => F.cottage(q, x, y, k, kind, n + 2)));
  later(942, 684, 1.3, (q) => F.windmill(q, 942, 684));
  woods([['oak'], ['bush'], ['poplar'], ['oak', 'autumn']], [[556, 704], [612, 720], [706, 700], [806, 712], [878, 712], [1020, 690], [918, 682], [610, 682], [574, 590], [1008, 586]], 30);
  woods([['fir', 'deep']], [[608, 678], [664, 674], [976, 682], [758, 724]], 32);
  flush(g);
  folks([[610, 726], [668, 730], [794, 735], [916, 718], [970, 722]], 3, 17);
  flush(g);
  later(520, 660, 1, (q) => F.balloon(q, 515, 668, 22, '#c8503c', '#f8e8c4'));
  later(1020, 480, 1, (q) => F.balloon(q, 1015, 482, 18, '#3f7a6c', '#f2d28a'));
  later(585, 500, 1.2, (q) => F.airship(q, 585, 500));
  flush(g);
  birds(g, 660, 960, 3); cloud(g, 880, 800, 64, 13, 0.85); cloud(g, 724, 790, 52, 19, 0.85);
}
