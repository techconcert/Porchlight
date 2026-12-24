// The near land: Lantern Valley, Palm Oasis, Hearthmoor, Porchlight Bay and Wildwood.
import { type G, type P, hash, rgba, shape, poly, line, ellipse, glow, wash, path, stone, tuft, blobPts, spline, smooth } from '../02/paint';
import { smoke, thatch, keep, adobe, paintPoly } from '../02/houses2d';
import * as F from '../02/flat';
import { oasisTheme } from '../../../../src/theme/oasis';
import * as B from '../02/beasts';
import { sprite, build } from '../02/sprites';
// @ts-ignore exported at bundle time, see render.mjs
import { paddies, fern, jetty, put, flush as flushModels, lanternString } from '../02/worlds';
import { sd } from './land';
import { deco, flush, cluster, woods, folks, later, big, fence, field, lanterns, COUNTRY, type Kind } from './kit';

export function lanternValley(g: G): void {
  woods([['pine', 'deep'], ['fir', 'deep'], ['bush']], [[78, 880], [96, 850], [128, 828], [262, 832], [296, 858], [318, 890], [70, 925]], 46); flush(g);
  big(g, 184, 932, 1.15, () => paddies(g, 184, 932, 160, 100));
  path(g, [[50, 1072], [130, 1085], [230, 1105], [330, 1090], [420, 1055], [505, 1040], [580, 1060]], 9);
  path(g, [[230, 1105], [225, 1020], [290, 985], [320, 975]], 6);
  const house = (x: number, y: number, kind: number, s: number, k: number) => deco(y, (q) => F.minka(q, x, y, k, kind, s));
  later(322, 978, 1.3, (q) => F.pagoda(q, 322, 978, 1.05));
  // three tight groups, each round its own yard
  house(268, 968, 4, 1, 1.3); house(384, 972, 2, 2, 1.25); house(264, 1006, 1, 4, 1.2); house(386, 1012, 0, 3, 1.25);
  house(74, 1010, 1, 2, 1.25); house(138, 996, 4, 6, 1.2); house(116, 1040, 2, 5, 1.4); house(192, 1028, 0, 2, 1.15);
  house(270, 1128, 3, 1, 1.2); house(342, 1116, 1, 6, 1.25); house(304, 1162, 4, 2, 1.3); house(382, 1150, 0, 4, 1.15);
  woods([['blossom']], [[212, 968], [440, 980], [470, 958], [46, 1040], [226, 1052], [236, 1150], [430, 1140], [230, 940], [438, 1088], [360, 930]], 44);
  woods([['pine'], ['oak'], ['willow'], ['bush'], ['poplar']], [...cluster(56, 956, 16, 16, 2), ...cluster(440, 900, 46, 36, 8), ...cluster(330, 865, 60, 22, 7), ...cluster(90, 1140, 50, 30, 7), ...cluster(180, 1180, 50, 16, 5)], 42);
  woods([['fir', 'deep'], ['pine', 'deep']], [...cluster(235, 850, 46, 20, 6), ...cluster(60, 852, 22, 20, 2)], 44);
  lanternString([110, 1066], [184, 1078], 4, 1090); lanternString([354, 1058], [426, 1038], 5, 1066); flushModels(g);
  folks([[154, 1082], [250, 1096], [326, 1030], [418, 1052], [164, 1052]], 1);
  deco(1112, (q) => lanterns(q, [[462, 1020], [500, 1092], [452, 1150]]));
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
  dune(650, 985, 150, 30); dune(960, 1000, 180, 34); dune(1010, 1140, 130, 40); dune(600, 1100, 120, 26);
  path(g, [[580, 1060], [650, 1075], [690, 1120], [800, 1150], [920, 1140], [990, 1100], [1040, 1095]], 9, '#f4dca6');
  path(g, [[690, 1120], [670, 1040], [750, 1000], [880, 995], [960, 1040], [990, 1100]], 6, '#f4dca6');
  const px = 825, py = 1073;
  g.save(); g.translate(px, py); g.scale(1, 0.52); glow(g, 0, 0, 175, '#7c943c', 0.9); g.restore();
  for (let i = 0; i < 240; i++) { const a = hash(i, 41) * 6.283, r = 0.55 + hash(41, i) * 0.55; tuft(g, px + Math.cos(a) * r * 140, py + Math.sin(a) * r * 70, i % 3 ? 'rgba(96,120,48,0.75)' : 'rgba(170,168,72,0.8)'); }
  shape(g, blobPts(px, py + 1, 108, 50, 5, 0.26, 18), '#c8a468');
  const gr = g.createRadialGradient(px - 14, py - 5, 10, px, py, 100); gr.addColorStop(0, '#1d8c96'); gr.addColorStop(0.7, '#3fb0a8'); gr.addColorStop(1, '#a4dcc0');
  shape(g, blobPts(px, py, 97, 42, 5, 0.26, 18), gr);
  for (let i = 0; i < 13; i++) { const x = px - 70 + hash(i, 40) * 130, y = py - 20 + hash(40, i) * 40; line(g, [[x, y], [x + 11, y]], i % 3 ? 'rgba(235,250,240,0.75)' : 'rgba(250,208,140,0.8)', 1.6); }
  // the channel leaves the pool through a gap and waters four plots
  const water = (pts: P[], w: number, bank = true) => { if (bank) line(g, pts, '#a07c46', w + 4); line(g, pts, '#35a0a4', w); };
  water([[822, 1104], [818, 1124], [821, 1146]], 6); water([[768, 1150], [821, 1146], [878, 1142]], 4); water([[821, 1146], [824, 1190]], 4); water([[822, 1094], [822, 1112]], 8, false);
  for (const [x, y, w, h, c] of [[766, 1154, 48, 18, '#6e8c38'], [830, 1152, 44, 20, '#9a9c40'], [772, 1176, 42, 14, '#b4a044'], [832, 1176, 36, 14, '#5c8444']] as const) { poly(g, [[x, y], [x + w, y - 3], [x + w + 4, y + h], [x + 3, y + h + 2]], '#a87c48'); for (let v = 4; v < h; v += 6) for (let u = 5; u < w; u += 7) tuft(g, x + u, y + v, c); }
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
  ([[716, 1066], [736, 1042], [806, 1024], [932, 1066], [944, 1092], [714, 1074], [884, 1110], [590, 1068], [892, 1004], [768, 1000], [578, 1012], [890, 1036]] as const).forEach(([x, y], i) => put(palms[i % palms.length]!, x, y, { shadow: 0.55, k: 0.8 + hash(x, y) * 0.35 }));
  flushModels(g);
  ([[938, 1114, 1.6], [1000, 1108, 1.45]] as const).forEach(([x, y, k]) => deco(y, (q) => F.camel(q, x, y, -1, k, true)));
  folks([[916, 1186], [976, 1176], [668, 1188], [748, 1140], [890, 1128], [1040, 1124]], 5);
  flush(g);
  g.restore();
}

export function hearth(g: G): void {
  wash(g, 610, 1275, 200, 130, '#b9ae50', 0.55, 21);
  field(g, 434, 1150, 74, 46, -10, 4); field(g, 696, 1136, 84, 50, -12, 5); field(g, 424, 1352, 70, 48, 10, 4); field(g, 660, 1408, 100, 40, 14, 5);
  wash(g, 606, 1272, 110, 44, '#8c9a48', 0.9, 11);
  path(g, [[398, 1205], [470, 1235], [540, 1266], [615, 1240], [700, 1268], [790, 1278], [850, 1300]], 10);
  path(g, [[540, 1266], [555, 1300], [640, 1304], [700, 1268]], 8); path(g, [[615, 1240], [620, 1205]], 8); path(g, [[555, 1300], [545, 1385], [490, 1420], [380, 1432], [300, 1432]], 8); path(g, [[700, 1268], [728, 1195], [690, 1140], [590, 1080]], 6);
  shape(g, blobPts(636, 1274, 34, 13, 8, 0.25, 12), '#5a8a8a'); line(g, [[620, 1273], [640, 1273]], 'rgba(240,226,190,0.8)', 1.8);
  later(596, 1204, 1.45, (q) => keep(q, 596, 1204));
  const cots: [number, number, number, number][] = [[480, 1196, 1.25, 2], [506, 1232, 1.15, 0], [718, 1208, 1.3, 0], [752, 1256, 1.15, 3], [462, 1290, 1.3, 1], [744, 1320, 1.15, 3], [506, 1408, 1.2, 1], [618, 1420, 1.15, 3], [782, 1208, 1, 2]];
  cots.forEach(([x, y, k, kind], n) => { deco(y, (q) => thatch(q, x, y, k * 1.18, kind, n * 7 % 11 + kind)); if (n % 3 === 1) deco(y + 1, (q) => smoke(q, x + 12, y - 54 * k, n)); });
  fence([[674, 1350], [764, 1340], [778, 1384], [688, 1394], [674, 1350]]);
  ([[700, 1368], [730, 1360], [756, 1374], [720, 1386]] as const).forEach(([x, y], i) => deco(y, (q) => F.sheep(q, x, y, i + 1, 1.45)));
  woods(COUNTRY, [...cluster(446, 1244, 14, 24, 3), ...cluster(680, 1180, 14, 14, 2), ...cluster(440, 1400, 18, 20, 3), ...cluster(570, 1438, 30, 6, 2), ...cluster(690, 1438, 40, 6, 3), ...cluster(530, 1150, 14, 20, 2)], 42);
  folks([[598, 1252], [668, 1278], [548, 1272], [560, 1392], [470, 1244]], 0);
  deco(1246, (q) => { big(q, 590, 1246, 1.4, () => { F.hen(q, 590, 1246); F.hen(q, 600, 1250, '#b06838', -1); }); });
  flush(g);
}

export function bay(g: G): void {
  path(g, [[62, 1330], [140, 1352], [200, 1350], [262, 1356], [350, 1334]], 12); path(g, [[140, 1352], [120, 1270], [60, 1262]], 8); path(g, [[262, 1356], [282, 1286], [350, 1252], [386, 1240]], 8); path(g, [[200, 1350], [204, 1452]], 9);
  g.save(); g.translate(200, 1350); g.scale(1, 0.45); ellipse(g, 0, 0, 54, 54, '#d8c494'); g.restore();
  const home = (x: number, y: number, kind: number, s: number, k: number) => deco(y, (q) => F.cottage(q, x, y, k, kind, s));
  home(98, 1244, 2, 1, 1.25); home(142, 1238, 0, 2, 1.35); home(188, 1252, 3, 0, 1.25); home(122, 1276, 5, 5, 1.2); home(168, 1282, 1, 4, 1.15);
  home(246, 1286, 5, 4, 1.25); home(290, 1278, 0, 7, 1.35); home(336, 1292, 3, 2, 1.2); home(268, 1318, 4, 6, 1.2); home(316, 1324, 2, 7, 1.2);
  home(134, 1372, 4, 1, 1.3); home(174, 1392, 1, 9, 1.3); home(132, 1426, 0, 3, 1.2); home(176, 1428, 5, 8, 1.15); home(286, 1410, 2, 3, 1.3); home(328, 1402, 1, 5, 1.2);
  woods(COUNTRY, [...cluster(40, 1330, 14, 30, 3), [350, 1360], [236, 1392], [218, 1230], [240, 1224]], 40);
  woods([['fir', 'deep'], ['pine', 'deep']], [...cluster(62, 1214, 30, 16, 4)], 44);
  flush(g);
  // the quay follows the curve of the little bay and ends on land before the river
  const Q: P[] = spline([[70, 1452], [118, 1452], [172, 1466], [232, 1466], [296, 1450], [352, 1438]], 14);
  const off = (dy: number) => Q.map(([u, v]): P => [u, v + dy]);
  poly(g, [...off(26), ...off(36).reverse()], 'rgba(18,56,78,0.35)');
  poly(g, [...off(10), ...off(28).reverse()], '#8f7f6a'); poly(g, [...off(-3), ...off(11).reverse()], '#dcc9a0'); line(g, off(10), '#f2e2bc', 3); line(g, off(29), 'rgba(236,248,240,0.8)', 2.4);
  for (let i = 2; i < Q.length - 1; i += 4) line(g, [[Q[i]![0], Q[i]![1] + 12], [Q[i]![0], Q[i]![1] + 27]], 'rgba(60,44,40,0.45)', 1.5);
  line(g, off(19), 'rgba(60,44,40,0.35)', 1);
  // three piers alike, each on its posts
  for (const [x, y0] of [[128, 1474], [224, 1484], [318, 1462]] as const) {
    const y1 = y0 + 32;
    for (const u of [-9, 9]) for (const v of [y0 + 14, y1]) { line(g, [[x + u, v], [x + u, v + 10]], '#4e3422', 4); line(g, [[x + u - 4, v + 12], [x + u + 4, v + 12]], 'rgba(230,244,236,0.7)', 1.4); }
    g.fillStyle = '#6e482a'; g.fillRect(x - 11, y0 - 2, 22, y1 - y0 + 7); g.fillStyle = '#b98a55'; g.fillRect(x - 11, y0 - 2, 22, y1 - y0 + 2);
    for (let v = y0 + 5; v < y1; v += 7) { g.fillStyle = 'rgba(90,58,36,0.6)'; g.fillRect(x - 11, v, 22, 1.3); }
  }
  for (let i = 3; i < Q.length; i += 8) { const [x, y] = Q[i]!; g.fillStyle = '#4a3a38'; g.fillRect(x - 3.5, y - 4, 7, 8); ellipse(g, x, y - 4, 5, 2.6, '#6a5650'); }
  ([[176, 1506, 36, '#3f6f98', '#f2d8a0', -1], [272, 1508, 40, '#b84a3a', '#f8eeda', -1], [364, 1494, 32, '#d9a43c', '#e8886a', 1]] as const).forEach(([x, y, w, hull, sail, f]) => F.boat(g, x, y, w, hull, sail, f));
  folks([[104, 1456], [196, 1470], [270, 1462], [186, 1352], [220, 1366]], 2);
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
  const tree = (x: number, y: number, h: number, kind: F.Tree, tone: 'green' | 'autumn' | 'deep' = 'deep') => deco(y, (q) => F.tree(q, x, y, h, kind, Math.floor(hash(x, y) * 997), tone));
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
  tree(806, 1446, 88, 'oak', 'autumn'); tree(830, 1462, 34, 'bush'); tree(1004, 1436, 96, 'fir'); tree(1006, 1452, 34, 'bush');
  tree(786, 1322, 66, 'fir'); tree(778, 1424, 62, 'oak', 'autumn'); tree(996, 1224, 70, 'pine'); tree(1012, 1398, 76, 'fir');
  flush(g);
  for (const [x, y, r] of [[858, 1452, 16], [900, 1458, 13], [996, 1448, 15], [800, 1420, 14], [1016, 1426, 12], [870, 1362, 11], [950, 1290, 10]] as const) { fern(g, x, y, r, x % 2 ? '#56753a' : '#7c9040'); }
  for (const [x, y] of [[850, 1440], [892, 1356], [982, 1452]] as const) { line(g, [[x, y], [x, y - 8]], '#f4ead8', 3); ellipse(g, x, y - 9, 6, 4, '#c84a38'); ellipse(g, x - 2, y - 10, 1.3, 1, '#fff'); }
  const edge: P[] = [];
  for (let y = 1200; y < 1445; y += 17) { let x = 1120; while (x > 900 && sd(x, y) < 6) x -= 2; edge.push([x, y]); }
  for (let x = 800; x < 1040; x += 17) { let y = 1500; while (y > 1380 && sd(x, y) < 6) y -= 2; edge.push([x, y]); }
  edge.forEach(([px, py], i) => {
    if (hash(i, 91) < 0.16) return;
    const x = px + (hash(i, 92) - 0.5) * 10, y = py + (hash(92, i) - 0.5) * 8;
    shape(g, blobPts(x, y - 2, 9 + hash(i, 93) * 10, 6, i, 0.35, 10), '#5c4430'); shape(g, blobPts(x - 1, y - 7, 11, 4.5, i + 3, 0.35, 10), '#5a7030');
    if (i % 3 === 0) for (const d of [-1, 0.2, 1]) line(g, [[x, y - 8], [x + d * 7, y - 1], [x + d * 11 + 2, y + 9]], '#4a3224', 2.6 - Math.abs(d));
    if (i % 3 === 1) { stone(g, x, y + 3, 6 + hash(i, 5) * 4, i, '#8a8678'); stone(g, x + 8, y + 7, 3.4, i + 9, '#6e6c66'); }
    if (i % 3 === 2) for (let j = -3; j <= 3; j++) { const u = x + j * 3, hh = 12 + hash(i, j + 4) * 10; line(g, [[u, y + 5], [u + j * 0.8, y + 5 - hh * 0.6], [u + j * 1.8, y + 5 - hh]], j % 2 ? '#a8a84c' : '#6e8a38', 1.5); if (j % 2 === 0) ellipse(g, u + j * 1.8, y + 5 - hh, 1.5, 3.6, '#7a4a28'); }
  });
  for (let i = 0; i < 46; i++) ellipse(g, 815 + hash(i, 33) * 230, 1260 + hash(33, i) * 170, 1.5, 1.5, 'rgba(255,230,150,0.85)');
}
export { poly, stone };
