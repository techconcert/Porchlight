// The near land: Lantern Valley, Palm Oasis, Hearthmoor, Porchlight Bay and Wildwood.
import { type G, type P, hash, rgba, shape, poly, line, ellipse, glow, wash, path, stone, tuft, blobPts, spline, smooth } from '../landscape/paint';
import { smoke, thatch, keep, adobe } from '../landscape/houses2d';
import * as F from '../landscape/flat';
import { oasisTheme } from '../../../src/theme/oasis';
import * as B from '../landscape/beasts';
import { sprite, build } from '../landscape/sprites';
// @ts-ignore exported at bundle time, see render.mjs
import { paddies, fern, jetty, put, flush as flushModels, lanternString } from '../landscape/worlds';
import { sd } from './land';
import { deco, flush, cluster, woods, folks, later, big, fence, arch, field, COUNTRY, type Kind } from './kit';

export function lanternValley(g: G): void {
  woods([['pine', 'deep'], ['fir', 'deep'], ['bush']], [[78, 880], [96, 850], [128, 828], [262, 832], [296, 858], [318, 890], [70, 925]], 46); flush(g);
  big(g, 184, 932, 1.15, () => paddies(g, 184, 932, 160, 100));
  path(g, [[116, 1042], [96, 1072], [130, 1085], [230, 1105], [330, 1090], [420, 1055], [505, 1040], [580, 1060]], 9);
  path(g, [[256, 1100], [229, 1096], [225, 1020], [290, 985], [320, 975]], 6);
  const house = (x: number, y: number, kind: number, s: number, k: number) => deco(y, (q) => F.minka(q, x, y, k, kind, s));
  later(322, 978, 1.3, (q) => F.pagoda(q, 322, 978, 1.05));
  // three tight groups, each round its own yard
  house(268, 968, 4, 1, 1.3); house(384, 972, 2, 2, 1.25); house(264, 1006, 1, 4, 1.2); house(386, 1012, 0, 3, 1.25);
  house(74, 1010, 1, 2, 1.25); house(138, 996, 4, 6, 1.2); house(116, 1040, 2, 5, 1.4); house(192, 1028, 0, 2, 1.15);
  house(270, 1128, 3, 1, 1.2); house(342, 1116, 1, 6, 1.25); house(304, 1162, 4, 2, 1.3); house(322, 1050, 0, 4, 1.15);
  woods([['blossom']], [[212, 968], [440, 980], [470, 958], [46, 1040], [226, 1052], [178, 1140], [430, 1140], [230, 940], [438, 1088], [360, 930]], 44);
  woods([['pine'], ['oak'], ['willow'], ['bush'], ['poplar']], [...cluster(56, 956, 16, 16, 2), ...cluster(440, 900, 46, 36, 8), ...cluster(330, 865, 60, 22, 7), ...cluster(90, 1140, 50, 30, 7), ...cluster(180, 1180, 50, 16, 5)], 42);
  woods([['fir', 'deep'], ['pine', 'deep']], [...cluster(235, 850, 46, 20, 6), ...cluster(60, 852, 22, 20, 2)], 44);
  lanternString([110, 1066], [184, 1078], 4, 1090); lanternString([354, 1058], [426, 1038], 5, 1066); flushModels(g);
  folks([[154, 1082], [250, 1096], [326, 1030], [418, 1052], [164, 1052]], 1);
  // the red bridge over the river
  deco(1062, (q) => { const x = 490, y = 1048, w = 46; ellipse(q, x, y + 9, w * 0.6, 7, 'rgba(20,50,66,0.3)'); q.beginPath(); q.moveTo(x - w, y + 2); q.quadraticCurveTo(x, y - w * 0.8, x + w, y - 3); q.lineTo(x + w, y + 9); q.lineTo(x + w * 0.56, y + 9); q.quadraticCurveTo(x, y - w * 0.45, x - w * 0.56, y + 11); q.lineTo(x - w, y + 11); q.closePath(); q.fillStyle = '#c8b498'; q.fill(); line(q, [[x - w, y - 11], [x, y - w * 0.4 - 15], [x + w, y - 16]], '#a83828', 3.6); for (let i = 0; i <= 6; i++) { const t = i / 6, px = x - w + 2 * w * t, py = y + 2 - Math.sin(t * Math.PI) * w * 0.4 - t * 5; line(q, [[px, py], [px, py - 13]], '#a83828', 2.6); } });
  flush(g);
}

export function oasis(g: G): void {
  g.save(); g.translate(12, -64);
  const dune = (x: number, y: number, w: number, h: number) => {
    const top = y - h, lit = g.createLinearGradient(0, top, 0, y + h * 0.5);
    lit.addColorStop(0, '#fbdc9c'); lit.addColorStop(0.45, 'rgba(250,222,160,0.8)'); lit.addColorStop(0.82, 'rgba(246,214,148,0)');
    g.beginPath(); g.moveTo(x - w * 0.6, y + h * 0.1); g.bezierCurveTo(x - w * 0.25, y, x - w * 0.15, top, x + w * 0.08, top); g.bezierCurveTo(x + w * 0.22, top + h * 0.4, x + w * 0.35, y, x + w * 0.6, y + h * 0.1); g.quadraticCurveTo(x, y + h * 0.7, x - w * 0.6, y + h * 0.1); g.fillStyle = lit; g.fill();
    const sh = g.createLinearGradient(0, top, 0, y + h * 0.5); sh.addColorStop(0, 'rgba(196,134,72,0.9)'); sh.addColorStop(0.82, 'rgba(214,160,90,0)');
    g.beginPath(); g.moveTo(x + w * 0.08, top); g.bezierCurveTo(x - w * 0.02, top + h * 0.6, x + w * 0.16, y, x + w * 0.1, y + h * 0.45); g.quadraticCurveTo(x + w * 0.4, y + h * 0.4, x + w * 0.6, y + h * 0.1); g.bezierCurveTo(x + w * 0.35, y, x + w * 0.22, top + h * 0.4, x + w * 0.08, top); g.fillStyle = sh; g.fill();
    line(g, [[x - w * 0.3, y - h * 0.3], [x - w * 0.12, y - h * 0.84], [x + w * 0.08, top]], rgba('#a86c34', 0.7), 2);
  };
  dune(650, 985, 150, 30); dune(960, 1000, 180, 34); dune(955, 1140, 100, 32); dune(600, 1100, 120, 26);
  path(g, [[580, 1060], [650, 1075], [690, 1120], [800, 1150], [920, 1140], [990, 1100], [1040, 1095]], 9, '#f4dca6');
  path(g, [[690, 1120], [670, 1040], [750, 1000], [880, 995], [960, 1040], [990, 1100]], 6, '#f4dca6');
  g.save(); g.translate(825, 1073); g.scale(1.14, 1.14); g.translate(-1562, -530);
  g.save(); g.translate(1562, 530); g.scale(1, 0.52); glow(g, 0, 0, 150, '#7c943c', 0.9); g.restore();
  for (let i = 0; i < 260; i++) { const a = hash(i, 41) * 6.283, r = 0.55 + hash(41, i) * 0.55; tuft(g, 1562 + Math.cos(a) * r * 112, 533 + Math.sin(a) * r * 56, i % 3 ? 'rgba(96,120,48,0.75)' : 'rgba(170,168,72,0.8)'); }
  const run = (pts: P[], w0: number, w1: number, col: string, extra = 0) => { const d = spline(pts, 14), n = d.length; const side = (k: number) => d.map((p, i): P => { const a = d[Math.max(0, i - 1)]!, b = d[Math.min(n - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = (w0 + (w1 - w0) * (i / (n - 1))) / 2 + extra; return [p[0] - ((b[1] - a[1]) / l) * w * k, p[1] + ((b[0] - a[0]) / l) * w * k]; }); poly(g, [...side(1), ...side(-1).reverse()], col); };
  const stream: P[] = [[1560, 556], [1557, 576], [1568, 598], [1566, 622], [1562, 640]], ditches: P[][] = [[[1562, 640], [1530, 646], [1500, 644], [1482, 650]], [[1562, 638], [1596, 642], [1628, 650], [1644, 648]], [[1562, 640], [1566, 660], [1558, 678]]];
  const plot = (pts: P[], col: string, row: string, sp: number) => { poly(g, pts.map(([u, v]): P => [u, v + 3]), 'rgba(110,70,36,0.4)'); poly(g, pts, col); g.save(); g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.clip(); for (let v = 618; v < 690; v += 6) for (let u = 1476; u < 1656; u += sp) tuft(g, u + (v % 4), v + hash(u, v) * 2, row); g.restore(); };
  // banks first, then one water for pool, stream and ditches, so the pool's bank is open where the stream leaves
  const squash = (draw: () => void) => { g.save(); g.translate(1562, 558); g.scale(1, 0.68); g.translate(-1562, -558); draw(); g.restore(); };
  squash(() => {
  plot([[1500, 620], [1552, 614], [1556, 636], [1530, 639], [1494, 635]], '#a8a44c', '#5c7428', 6);
  plot([[1574, 618], [1618, 622], [1634, 640], [1598, 636], [1572, 632]], '#d8b450', '#8a6a24', 7);
  plot([[1486, 656], [1500, 651], [1530, 653], [1553, 648], [1551, 672], [1520, 678], [1490, 672]], '#8a9a40', '#46682c', 9);
  plot([[1574, 648], [1596, 650], [1634, 657], [1642, 668], [1610, 676], [1572, 670]], '#b8944c', '#62802e', 5);
  });
  shape(g, blobPts(1562, 531, 88, 40, 5, 0.26, 18), '#c8a468');
  squash(() => { run(stream, 17, 7, '#b8905c', 3.4); ditches.forEach((d) => run(d, 5, 1.5, '#b8905c', 2)); });
  const gr = g.createLinearGradient(0, 500, 0, 556); gr.addColorStop(0, '#1d8c96'); gr.addColorStop(1, '#52b4aa');
  shape(g, blobPts(1562, 530, 81, 35, 5, 0.26, 18), gr);
  squash(() => {
  run(stream, 17, 7, '#52b4aa'); ditches.forEach((d) => run(d, 5, 1.2, '#52b4aa'));
  line(g, stream.slice(1), 'rgba(226,252,240,0.75)', 1.3, [7, 12]);
  for (let i = 0; i < 12; i++) { const x = 1505 + hash(i, 40) * 105, y = 514 + hash(40, i) * 32; line(g, [[x, y], [x + 8, y]], i % 3 ? 'rgba(235,250,240,0.75)' : 'rgba(250,208,140,0.8)', 1.2); }
  for (const [u, v] of [[1530, 566], [1590, 564], [1548, 604], [1586, 608], [1544, 648], [1580, 682]] as const) tuft(g, u, v, '#5c7428');
  ellipse(g, 1568, 602, 17, 4, 'rgba(60,30,30,0.25)'); poly(g, [[1550, 592], [1584, 589], [1585, 599], [1551, 602]], '#b98a55'); for (let u = 1555; u < 1584; u += 6) line(g, [[u, 591], [u + 1, 600]], '#7a5330', 1);
  });
  g.restore();
  // two households of flat roofs and stepped towers
  const mud: [number, number, number, number][] = [
    [640, 1094, 1.35, 3], [688, 1088, 1.3, 0], [622, 1128, 1.3, 1], [672, 1122, 1.45, 4], [720, 1132, 1.2, 0], [652, 1162, 1.3, 0], [704, 1168, 1.25, 1],
    [910, 988, 1.25, 0], [954, 980, 1.4, 3], [996, 998, 1.2, 1], [920, 1022, 1.35, 4], [972, 1032, 1.3, 0], [1004, 1052, 1.05, 3]];
  mud.forEach(([x, y, k, kind], n) => deco(y, (q) => adobe(q, x, y, k, kind, n * 3 % 13)));
  // the market: striped awnings and heaped goods
  ([[914, 1156, '#b8503c'], [962, 1140, '#3f7890'], [1004, 1166, '#cc8a2c']] as const).forEach(([x, y, c]) => deco(y - 30, (q) => {
    for (const dx of [-18, 18]) line(q, [[x + dx, y], [x + dx, y - 26]], '#7a5330', 2.6);
    for (let i = 0; i < 6; i++) poly(q, [[x - 21 + i * 7, y - 35], [x - 14 + i * 7, y - 35], [x - 12 + i * 7, y - 22], [x - 19 + i * 7, y - 22]], i % 2 ? '#f8e8c8' : c);
    poly(q, [[x - 17, y - 9], [x + 17, y - 9], [x + 17, y], [x - 17, y]], '#9a6c40');
    for (let i = 0; i < 6; i++) ellipse(q, x - 13 + i * 5.4, y - 11, 3.4, 3.4, ['#c8703c', '#8c4228', '#d8a840'][i % 3]!);
  }));
  flush(g);
  const palms = [1, 2, 3, 4].flatMap((seed) => { const geo = build(oasisTheme, (b) => oasisTheme.props.tree(b, 'round', 0, 0, 1, 0, seed)); return [0.1, 2.4].map((yaw) => sprite(geo, { h: 64, yaw, inner: 0.3 })); });
  ([[716, 1066], [736, 1042], [806, 1024], [932, 1066], [944, 1092], [714, 1074], [906, 1110], [590, 1068], [892, 1004], [768, 1000], [578, 1012], [890, 1036]] as const).forEach(([x, y], i) => put(palms[i % palms.length]!, x, y, { shadow: 0.55, k: 0.8 + hash(x, y) * 0.35 }));
  flushModels(g);
  ([[938, 1114, 1.6], [1000, 1108, 1.45]] as const).forEach(([x, y, k]) => deco(y, (q) => F.camel(q, x, y, -1, k, true)));
  folks([[874, 1150], [996, 1180], [668, 1188], [748, 1140], [890, 1128], [1040, 1124]], 5);
  flush(g);
  g.restore();
}

export function hearth(g: G): void {
  wash(g, 610, 1275, 200, 130, '#b9ae50', 0.55, 21);
  field(g, 434, 1150, 74, 46, -10, 4); field(g, 696, 1136, 84, 50, -12, 5); field(g, 424, 1352, 70, 48, 10, 4); field(g, 660, 1408, 100, 40, 14, 5);
  wash(g, 606, 1272, 110, 44, '#8c9a48', 0.9, 11);
  path(g, [[424, 1222], [470, 1235], [540, 1266], [615, 1240], [700, 1268], [790, 1278], [850, 1300]], 10);
  path(g, [[540, 1266], [556, 1300], [640, 1304], [700, 1268], [746, 1262]], 8); path(g, [[598, 1206], [606, 1228], [636, 1246]], 8); path(g, [[500, 1253], [540, 1266], [558, 1304], [545, 1385], [490, 1422], [446, 1428]], 8); path(g, [[388, 1432], [330, 1428], [290, 1412]], 8); path(g, [[700, 1268], [728, 1195], [690, 1140], [590, 1080]], 6);
  g.save(); g.translate(636, 1275); g.scale(1.1, 1.1); g.translate(-974, -541);
  shape(g, blobPts(974, 541, 34, 14, 8, 0.25, 14), '#6e7a38'); shape(g, blobPts(974, 540, 29, 11.5, 8, 0.25, 14), '#cbb27a'); shape(g, blobPts(974, 541, 25, 9, 8, 0.25, 14), '#4f929a'); line(g, [[958, 544], [968, 545]], 'rgba(226,246,236,0.7)', 1.2);
  for (const [u, v] of [[947, 541], [952, 547], [999, 536], [994, 531], [1001, 544]] as const) for (let j = -1; j <= 1; j++) { line(g, [[u + j * 2.4, v], [u + j * 4, v - 10 - (j ? 0 : 4)]], '#5c7a2c', 1.3); if (!j) ellipse(g, u, v - 14, 1.4, 3, '#7a4a28'); }
  for (const [u, v, f] of [[970, 539, 1], [985, 543, -1]] as const) { line(g, [[u - 7, v + 3], [u + 7, v + 3]], 'rgba(226,246,236,0.7)', 1); ellipse(g, u, v, 5.4, 3, '#f8f0dc'); ellipse(g, u + f * 4.4, v - 3.4, 2.4, 2.4, f > 0 ? '#3f6a4a' : '#f8f0dc'); poly(g, [[u + f * 6, v - 4], [u + f * 9.4, v - 3], [u + f * 6, v - 2]], '#e09030'); }
  g.restore();
  later(596, 1204, 1.45, (q) => keep(q, 596, 1204));
  const cots: [number, number, number, number][] = [[480, 1196, 1.25, 2], [506, 1232, 1.15, 0], [718, 1208, 1.3, 0], [752, 1256, 1.15, 3], [462, 1290, 1.3, 1], [744, 1320, 1.15, 3], [506, 1408, 1.2, 1], [618, 1420, 1.15, 3], [782, 1208, 1, 2]];
  cots.forEach(([x, y, k, kind], n) => { deco(y, (q) => thatch(q, x, y, k * 1.18, kind, n * 7 % 11 + kind)); if (n % 3 === 1) deco(y + 1, (q) => smoke(q, x + 12, y - 54 * k, n)); });
  fence([[674, 1350], [764, 1340], [778, 1384], [688, 1394], [674, 1350]]);
  ([[700, 1368], [730, 1360], [756, 1374], [720, 1386]] as const).forEach(([x, y], i) => deco(y, (q) => F.sheep(q, x, y, i + 1, 1.45)));
  woods(COUNTRY, [...cluster(446, 1244, 14, 24, 3), ...cluster(680, 1180, 14, 14, 2), ...cluster(440, 1400, 18, 20, 3), ...cluster(570, 1438, 30, 6, 2), ...cluster(690, 1438, 40, 6, 3), ...cluster(530, 1150, 14, 20, 2)], 42);
  folks([[598, 1252], [668, 1278], [548, 1272], [560, 1392], [553, 1296]], 0);
  deco(1246, (q) => { big(q, 590, 1246, 1.4, () => { F.hen(q, 590, 1246); F.hen(q, 600, 1250, '#b06838', -1); }); });
  flush(g);
}

export function bay(g: G): void {
  path(g, [[134, 1374], [140, 1352], [200, 1350], [262, 1356], [350, 1334]], 12); path(g, [[140, 1352], [120, 1270], [100, 1246]], 8); path(g, [[262, 1356], [282, 1286], [350, 1250], [376, 1240]], 8); path(g, [[200, 1350], [204, 1452]], 9);
  g.save(); g.translate(200, 1350); g.scale(1, 0.45); ellipse(g, 0, 0, 54, 54, '#d8c494'); g.restore();
  const home = (x: number, y: number, kind: number, s: number, k: number) => deco(y, (q) => F.cottage(q, x, y, k, kind, s));
  home(98, 1244, 2, 1, 1.25); home(142, 1238, 0, 2, 1.35); home(188, 1252, 3, 0, 1.25); home(122, 1276, 5, 5, 1.2); home(168, 1282, 1, 4, 1.15);
  home(246, 1286, 5, 4, 1.25); home(290, 1278, 0, 7, 1.35); home(336, 1292, 3, 2, 1.2); home(268, 1318, 4, 6, 1.2); home(316, 1324, 2, 7, 1.2);
  home(134, 1372, 4, 1, 1.3); home(174, 1392, 1, 9, 1.3); home(132, 1426, 0, 3, 1.2); home(176, 1428, 5, 8, 1.15); home(286, 1410, 2, 3, 1.3); home(328, 1402, 1, 5, 1.2);
  woods(COUNTRY, [...cluster(40, 1330, 14, 30, 3), [350, 1360], [236, 1392], [218, 1230], [240, 1224]], 40);
  woods([['fir', 'deep'], ['pine', 'deep']], [...cluster(104, 1212, 24, 14, 4)], 44);
  flush(g);
  // the quay: the landscape's stone, following the little bay and curving back into the sand before the river
  const Q: P[] = spline([[70, 1450], [118, 1451], [172, 1464], [232, 1464], [294, 1450], [334, 1446], [358, 1434], [368, 1418]], 14), n = Q.length;
  const hi = (i: number) => 24 * smooth(n - 1, n - 26, i);
  const face = (dy: number, k = 1) => Q.map(([u, v], i): P => [u, v + 7 * smooth(n - 1, n - 20, i) * k + hi(i) * dy]);
  poly(g, [...face(1), ...face(1.45).reverse()], 'rgba(18,56,78,0.35)');
  poly(g, [...face(0), ...face(1).reverse()], '#77685a');
  for (let i = 2; i < n - 6; i += 3) { const [x, y] = face(0)[i]!, h = hi(i); line(g, [[x, y + 3], [x, y + h * 0.55]], 'rgba(48,36,32,0.55)', 1.3); const [u, v] = face(0)[i + 1]!; line(g, [[u + 3, v + h * 0.55], [u + 3, v + h]], 'rgba(48,36,32,0.55)', 1.3); }
  line(g, face(0.55), 'rgba(48,36,32,0.4)', 1.2); line(g, face(1.08), 'rgba(232,246,240,0.7)', 1.8, [14, 5]);
  line(g, Q, '#d8c6a0', 13); line(g, Q.map(([u, v]): P => [u, v - 5]), '#f4e6c4', 2.4); line(g, Q.map(([u, v]): P => [u, v + 6]), '#a8987c', 1.6);
  g.save(); g.setLineDash([1.3, 12]); g.beginPath(); Q.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.lineCap = 'butt'; g.strokeStyle = 'rgba(96,74,52,0.65)'; g.lineWidth = 11.5; g.stroke(); g.restore();
  for (const [x, y, r] of [[368, 1418, 9], [380, 1424, 6.5], [362, 1438, 8], [374, 1440, 4.5], [352, 1448, 5.5]] as const) stone(g, x, y, r, x + y, '#cdbc98');
  const qy = (x: number) => (Q.find((p) => p[0] >= x) ?? Q[n - 1]!)[1];
  // three straight timber piers: the deck starts on the quay's top and stands out over the water on posts
  for (const x of [124, 214, 302]) {
    const y0 = qy(x) - 4, y1 = y0 + 72, edge = y0 + 32, post = (u: number, v: number) => { line(g, [[u, v], [u, v + 14]], '#4e3422', 4.4); line(g, [[u - 1.2, v], [u - 1.2, v + 13]], '#8a6238', 1.2); line(g, [[u - 5, v + 15], [u + 5, v + 15]], 'rgba(230,244,236,0.8)', 1.4); };
    poly(g, [[x + 11, edge], [x + 24, edge + 8], [x + 24, y1 + 14], [x + 12, y1 + 6]], 'rgba(14,46,70,0.3)');
    for (const v of [edge + 6, edge + 22, y1 - 1]) { post(x - 10, v); post(x + 10, v); }
    poly(g, [[x - 9, y0], [x + 9, y0], [x + 13, y1], [x - 13, y1]], '#b98a55');
    poly(g, [[x - 13, y1], [x + 13, y1], [x + 13, y1 + 5], [x - 13, y1 + 5]], '#6e482a');
    line(g, [[x - 9, y0], [x - 13, y1]], '#e0b478', 1.6); line(g, [[x + 9, y0], [x + 13, y1]], '#6e482a', 2.2);
    for (let v = y0 + 6; v < y1; v += 6.5) { const w = 9 + (4 * (v - y0)) / 72; line(g, [[x - w + 1, v], [x + w - 1, v]], 'rgba(90,58,36,0.6)', 1.2); }
    for (const u of [-11, 11]) { line(g, [[x + u, y1 + 1], [x + u, y1 - 9]], '#4e3422', 4.4); ellipse(g, x + u, y1 - 9, 3, 1.7, '#8a6a4a'); }
  }
  for (const i of [3, 17, 43, 72]) { const [x, y] = Q[Math.min(n - 1, i)]!; g.fillStyle = '#4c3a34'; g.fillRect(x - 3, y - 8, 6, 8); ellipse(g, x, y - 8, 4.2, 2.4, '#7a6458'); }
  // boats moored alongside, each tied to its pier
  for (const [x, y, w, hull, sail, f, px] of [[157, 1514, 38, '#3f6f98', '#f2d8a0', -1, 124], [248, 1520, 40, '#b84a3a', '#f8eeda', -1, 214], [336, 1504, 34, '#d9a43c', '#e8886a', 1, 302]] as const) { line(g, [[x - w * 0.45, y - 5], [(x - w * 0.45 + px + 11) / 2, y], [px + 11, y - 12]], '#e8dcc0', 1.2); F.boat(g, x, y, w, hull, sail, f); }
  // a net hung to dry and crates
  line(g, [[250, 1446], [250, 1424]], '#6a4426', 2.4); line(g, [[272, 1442], [272, 1422]], '#6a4426', 2.4); poly(g, [[250, 1426], [272, 1423], [270, 1440], [261, 1445], [252, 1439]], 'rgba(72,92,84,0.55)'); for (let i = 1; i < 6; i++) line(g, [[250 + i * 3.7, 1426], [251 + i * 3.4, 1442]], 'rgba(40,52,48,0.7)', 0.8); for (const u of [252, 261, 270]) ellipse(g, u, 1425, 1.8, 2.4, '#d8583c');
  for (const [u, v] of [[148, 1456], [159, 1458], [154, 1449]] as const) { g.fillStyle = '#b0804c'; g.fillRect(u - 5, v - 9, 10, 9); g.strokeStyle = '#6a4426'; g.lineWidth = 1; g.strokeRect(u - 5, v - 9, 10, 9); }
  folks([[102, 1452], [190, 1467], [282, 1455], [216, 1352], [270, 1360]], 2);
  // where the river must be crossed
  flush(g); arch(g, [384, 1433], [452, 1428], 13, 15); arch(g, [370, 1241], [430, 1222], 11, 12);
  // the point and its lighthouse
  for (let i = 0; i < 18; i++) stone(g, 42 + hash(i, 2) * 70, 1474 + hash(2, i) * 22, 7 + hash(i, i) * 8, i + 3, '#93897c');
  later(78, 1478, 1.3, (q) => F.lighthouse(q, 78, 1478));
  flush(g);
}

const WOOD: Kind[] = [['oak', 'deep'], ['fir', 'deep'], ['fir', 'deep'], ['pine', 'deep'], ['birch'], ['poplar', 'deep'], ['oak', 'autumn'], ['oak'], ['willow', 'deep']];
export function wild(g: G): void {
  {
    // the dark floor of the wood stops at the land
    const c = document.createElement('canvas'); c.width = 400; c.height = 420; const q = c.getContext('2d')!; q.translate(-740, -1100);
    q.filter = 'blur(20px)'; shape(q, [[815, 1190], [920, 1150], [1040, 1190], [1090, 1300], [1060, 1460], [960, 1465], [830, 1445], [782, 1360], [806, 1270]], 'rgba(36,58,34,0.94)');
    const mk = document.createElement('canvas'); mk.width = 400; mk.height = 420; const mq = mk.getContext('2d')!, img = mq.createImageData(400, 420);
    for (let y = 0; y < 420; y++) for (let x = 0; x < 400; x++) img.data[(y * 400 + x) * 4 + 3] = 255 * smooth(6, 20, sd(x + 740, y + 1100));
    mq.putImageData(img, 0, 0); q.setTransform(1, 0, 0, 1, 0, 0); q.filter = 'none'; q.globalCompositeOperation = 'destination-in'; q.drawImage(mk, 0, 0); g.drawImage(c, 740, 1100);
  }
  const tree = (x: number, y: number, h: number, kind: F.Tree, tone: 'green' | 'autumn' | 'deep' = 'deep') => deco(y, (q) => F.tree(q, x, y, h, kind, Math.floor(hash(x, y) * 997), tone, x < 1000 || y < 1380));
  const mist = (x: number, y: number, w: number) => deco(y, (q) => { q.save(); q.translate(x, y); q.scale(1, 0.22); glow(q, 0, 0, w, '#a8c8a8', 0.34); q.restore(); });
  const clearing = (x: number, y: number, rx: number) => { g.save(); g.translate(x, y); g.scale(1, 0.34); glow(g, 0, 0, rx, '#c4b450', 0.75); g.restore(); for (let i = 0; i < 24; i++) tuft(g, x + (hash(i, x) - 0.5) * rx * 1.4, y + (hash(x, i) - 0.5) * rx * 0.4, i % 3 ? 'rgba(206,196,96,0.7)' : 'rgba(62,86,36,0.7)'); };
  clearing(905, 1282, 90); clearing(880, 1352, 100); clearing(940, 1424, 130); clearing(940, 1424, 90);
  // the far wood, small and hazed, then two nearer rows with glades between
  const inland = (p: P[]) => p.filter(([x, y]) => sd(x, y) > 34 || x < 900);
  woods(WOOD, inland(cluster(945, 1192, 120, 22, 30, 12)), 46); flush(g);
  g.save(); g.translate(940, 1192); g.scale(1, 0.3); glow(g, 0, 0, 170, '#9ab8b0', 0.55); g.restore();
  woods(WOOD, inland(cluster(950, 1226, 115, 14, 16, 18)), 60);
  mist(910, 1250, 110);
  deco(1279, (q) => B.deer(q, 884, 1282, 54, 1, 'stag'));
  deco(1283, (q) => B.deer(q, 934, 1286, 28, -1, 'fawn'));
  tree(830, 1278, 92, 'oak', 'autumn'); tree(808, 1300, 74, 'fir'); tree(990, 1278, 104, 'fir'); tree(1004, 1268, 92, 'pine'); tree(968, 1296, 66, 'birch', 'green'); tree(862, 1292, 46, 'bush');
  mist(920, 1318, 110);
  deco(1352, (q) => B.bear(q, 846, 1356, 45, 1));
  deco(1346, (q) => B.deer(q, 915, 1348, 38, -1));
  tree(808, 1372, 92, 'fir'); tree(826, 1350, 62, 'birch', 'green'); tree(966, 1372, 112, 'oak'); tree(1008, 1358, 92, 'willow'); tree(1018, 1318, 76, 'oak', 'autumn'); tree(806, 1392, 36, 'bush', 'autumn');
  deco(1374, (q) => { line(q, [[966, 1338], [978, 1322], [1006, 1318]], '#5c412c', 7); line(q, [[966, 1338], [940, 1322], [912, 1320]], '#5c412c', 6); line(q, [[968, 1319], [1004, 1315]], '#a07c52', 2); for (const [u, v] of [[1008, 1316], [1000, 1310], [912, 1318]] as const) ellipse(q, u, v, 7, 4, '#6a8440', u); B.owl(q, 984, 1319, 30); });
  deco(1442, (q) => B.fox(q, 874, 1444, 31, -1));
  deco(1440, (q) => B.rabbit(q, 926, 1442, 20, -1)); deco(1436, (q) => B.rabbit(q, 944, 1436, 16, 1));
  deco(1437, (q) => B.badger(q, 988, 1438, 21, -1));
  deco(1405, (q) => { q.save(); q.translate(962, 1400); q.scale(1, 0.3); glow(q, 0, 0, 56, '#d8c060', 0.8); q.restore(); B.boar(q, 960, 1403, 30, -1); });
  tree(806, 1446, 88, 'oak', 'autumn'); tree(1004, 1436, 96, 'fir'); tree(1006, 1452, 34, 'bush');
  tree(786, 1322, 66, 'fir'); tree(778, 1424, 62, 'oak', 'autumn'); tree(996, 1224, 70, 'pine'); tree(1012, 1398, 76, 'fir');
  flush(g);
  for (const [x, y, r] of [[858, 1452, 16], [900, 1458, 13], [996, 1448, 15], [800, 1420, 14], [1016, 1426, 12], [870, 1362, 11], [950, 1290, 10]] as const) { fern(g, x, y, r, x % 2 ? '#56753a' : '#7c9040'); }
  for (const [x, y] of [[850, 1440], [892, 1356], [982, 1452]] as const) { line(g, [[x, y], [x, y - 8]], '#f4ead8', 3); ellipse(g, x, y - 9, 6, 4, '#c84a38'); ellipse(g, x - 2, y - 10, 1.3, 1, '#fff'); }
  const edge: P[] = [];
  for (let y = 1200; y < 1445; y += 17) { let x = 1120; while (x > 900 && sd(x, y) < 6) x -= 2; edge.push([x, y]); }
  for (let x = 800; x < 1040; x += 17) { let y = 1500; while (y > 1380 && sd(x, y) < 6) y -= 2; edge.push([x, y]); }
  // a natural shore: bare sand with a few stones and roots, three clumps of reed at the water and one leaning tree
  edge.forEach(([px, py], i) => {
    if (py < 1225) return;
    const x = px + (hash(i, 92) - 0.5) * 10, y = py + (hash(92, i) - 0.5) * 6, r = hash(i, 93);
    if (i % 3 === 0) { stone(g, x - 2, y - 1, 3.5 + r * 6, i, i % 2 ? '#8a8678' : '#a49c8c'); if (r > 0.5) stone(g, x + 7, y + 3, 2.5 + r * 2, i + 9, '#6e6c66'); }
    else if (i % 7 === 4) for (const d of [-1, 0.1, 0.9]) line(g, [[x - 6, y - 9], [x + d * 6, y - 3], [x + d * 12 + 2, y + 2 + r * 4]], '#5c4430', 3 - Math.abs(d) * 1.2);
  });
  const reeds = (x: number, y: number, k: number, n: number, seed: number) => { for (let j = 0; j < n; j++) { const u = x + (j - (n - 1) / 2) * 3.4 * k + (hash(seed, j) - 0.5) * 3, v = y + (hash(j, seed) - 0.5) * 5, hh = (11 + hash(seed, j + 4) * 13) * k, d = (j - (n - 1) / 2) * 1.1; line(g, [[u, v], [u + d * 0.5, v - hh * 0.6], [u + d * 1.3, v - hh]], j % 2 ? '#a8a84c' : '#6e8a38', 1.6); if (j % 3 === 0) ellipse(g, u + d * 1.3, v - hh, 1.6 * k, 3.8 * k, '#7a4a28'); } };
  for (const [at, k, n] of [[2, 1.15, 9], [8, 0.75, 5], [20, 1, 7]] as const) { const p = edge[Math.min(edge.length - 1, at)]!; reeds(p[0] - 2, p[1] + 2, k, n, at); }
  { const [x, y] = edge[11]!; g.save(); g.translate(x - 8, y); g.rotate(0.55); F.tree(g, 0, 0, 56, 'pine', 4, 'deep'); g.restore(); stone(g, x - 10, y + 1, 7, 3, '#8a8678'); stone(g, x - 1, y + 4, 4, 5, '#6e6c66'); }
  for (let i = 0; i < 46; i++) ellipse(g, 815 + hash(i, 33) * 230, 1260 + hash(33, i) * 170, 1.5, 1.5, 'rgba(255,230,150,0.85)');
}
export { poly, stone };
