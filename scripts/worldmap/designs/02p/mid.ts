// The near land: Lantern Valley, Palm Oasis, Hearthmoor, Porchlight Bay and Wildwood.
import { type G, type P, hash, rgba, shape, poly, line, ellipse, glow, wash, path, stone, tuft, blobPts } from '../02/paint';
import { smoke, thatch, keep, adobe, paintPoly } from '../02/houses2d';
import * as F from '../02/flat';
import { oasisTheme } from '../../../../src/theme/oasis';
import * as B from '../02/beasts';
import { sprite, build } from '../02/sprites';
// @ts-ignore exported at bundle time, see render.mjs
import { paddies, fern, jetty, put, flush as flushModels, lanternString } from '../02/worlds';
import { deco, flush, cluster, woods, folks, later, big, fence, field, lanterns, COUNTRY, type Kind } from './kit';

export function lanternValley(g: G): void {
  woods([['pine', 'deep'], ['fir', 'deep'], ['bush']], [[78, 880], [96, 850], [128, 828], [262, 832], [296, 858], [318, 890], [70, 925]], 46); flush(g);
  big(g, 184, 932, 1.15, () => paddies(g, 184, 932, 160, 100));
  path(g, [[50, 1072], [130, 1085], [230, 1105], [330, 1090], [420, 1055], [505, 1040], [580, 1060]], 9);
  path(g, [[230, 1105], [225, 1020], [290, 985], [320, 975]], 6);
  const house = (x: number, y: number, kind: number, s: number, k: number) => deco(y, (q) => F.minka(q, x, y, k, kind, s));
  later(318, 990, 1.35, (q) => F.pagoda(q, 318, 990, 1.05));
  house(205, 960, 4, 1, 1.4); house(424, 968, 2, 2, 1.35);
  house(82, 1010, 1, 4, 1.45); house(178, 1052, 2, 5, 1.4); house(400, 1030, 0, 3, 1.35);
  house(86, 1128, 4, 2, 1.3); house(302, 1064, 3, 1, 1.25); house(286, 1150, 1, 6, 1.35);
  woods([['blossom']], [[150, 970], [262, 1002], [376, 990], [470, 958], [58, 1044], [140, 1102], [356, 1112], [230, 940], [438, 1088], [360, 930]], 44);
  woods([['pine'], ['oak'], ['willow'], ['bush'], ['poplar']], [...cluster(56, 962, 16, 20, 2), ...cluster(440, 900, 46, 36, 8), ...cluster(330, 865, 60, 22, 7), ...cluster(60, 1186, 30, 26, 4), ...cluster(200, 1185, 70, 16, 6)], 42);
  woods([['fir', 'deep'], ['pine', 'deep']], [...cluster(235, 850, 46, 20, 6), ...cluster(60, 852, 22, 20, 2)], 44);
  lanternString([110, 1066], [184, 1078], 4, 1090); lanternString([354, 1058], [426, 1038], 5, 1066); flushModels(g);
  folks([[154, 1082], [250, 1096], [360, 1084], [418, 1052], [204, 1010]], 1);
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
  const mud: [number, number, number, number][] = [[628, 1008, 1.45, 1], [712, 990, 1.35, 4], [826, 980, 1.3, 3], [930, 998, 1.45, 0], [1006, 1046, 1.35, 2], [636, 1100, 1.4, 0], [702, 1156, 1.4, 4], [942, 1158, 1.45, 3], [1010, 1176, 1.1, 0]];
  mud.forEach(([x, y, k, kind], n) => deco(y, (q) => adobe(q, x, y, k, kind, n * 3 % 13)));
  flush(g);
  const palms = [1, 2, 3, 4].flatMap((seed) => { const geo = build(oasisTheme, (b) => oasisTheme.props.tree(b, 'round', 0, 0, 1, 0, seed)); return [0.1, 2.4].map((yaw) => sprite(geo, { h: 64, yaw, inner: 0.3 })); });
  ([[716, 1066], [736, 1042], [806, 1024], [932, 1054], [944, 1092], [716, 1112], [880, 1116], [612, 1052], [770, 1124], [892, 1004], [768, 1000], [1024, 1112], [578, 1012], [1020, 990]] as const).forEach(([x, y], i) => put(palms[i % palms.length]!, x, y, { shadow: 0.55, k: 0.8 + hash(x, y) * 0.35 }));
  flushModels(g);
  ([[744, 1180, 1.6], [794, 1186, 1.45]] as const).forEach(([x, y, k]) => deco(y, (q) => F.camel(q, x, y, 1, k, true)));
  folks([[690, 1184], [668, 1070], [712, 1132], [890, 1138], [774, 1016], [976, 1122]], 5);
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
  path(g, [[60, 1262], [150, 1256], [260, 1262], [330, 1256], [386, 1240]], 9);
  path(g, [[62, 1340], [130, 1350], [215, 1356], [300, 1350], [350, 1334]], 16); path(g, [[340, 1258], [352, 1345], [330, 1440]], 8); path(g, [[64, 1262], [60, 1360], [70, 1440]], 8);
  const home = (x: number, y: number, kind: number, s: number, k: number) => deco(y, (q) => F.cottage(q, x, y, k, kind, s));
  home(96, 1248, 2, 1, 1.3); home(144, 1250, 0, 2, 1.35); home(198, 1246, 3, 0, 1.3); home(254, 1250, 5, 5, 1.25); home(306, 1248, 1, 4, 1.15);
  home(92, 1318, 5, 4, 1.3); home(146, 1312, 0, 7, 1.3); home(202, 1318, 3, 2, 1.3); home(262, 1314, 4, 6, 1.2); home(318, 1318, 2, 7, 1.2);
  home(110, 1428, 4, 1, 1.35); home(164, 1430, 1, 9, 1.25); home(226, 1426, 0, 3, 1.3); home(286, 1430, 5, 8, 1.2);
  woods(COUNTRY, [...cluster(36, 1370, 10, 40, 3), [356, 1290], [350, 1396], [318, 1420]], 40);
  woods([['fir', 'deep'], ['pine', 'deep']], [...cluster(62, 1222, 30, 24, 5)], 44);
  flush(g);
  // the quay: coping, a dressed stone face and its shadow on the water
  const L = 80, R = 386, top = 1438;
  g.fillStyle = 'rgba(18,56,78,0.35)'; g.fillRect(L + 4, top + 30, R - L, 9);
  poly(g, [[L, top], [R, top], [R, top + 14], [L, top + 14]], '#dcc9a0');
  g.fillStyle = '#8f7f6a'; g.fillRect(L, top + 14, R - L, 18);
  g.fillStyle = '#f2e2bc'; g.fillRect(L, top + 12, R - L, 3);
  for (let r = 0; r < 2; r++) for (let x = L + (r ? 11 : 0); x < R; x += 22) { g.fillStyle = 'rgba(60,44,40,0.45)'; g.fillRect(x, top + 16 + r * 8, 1.5, 8); g.fillRect(L, top + 23, R - L, 0.8); }
  line(g, [[L, top + 33], [R, top + 33]], 'rgba(236,248,240,0.8)', 2.4);
  for (const x of [L, R]) { ellipse(g, x, top + 7, 9, 7, '#dcc9a0'); g.fillStyle = '#8f7f6a'; g.fillRect(x - 9, top + 9, 18, 24); ellipse(g, x, top + 33, 9, 4, '#8f7f6a'); ellipse(g, x, top + 7, 7, 5, '#f2e2bc'); }
  for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#c4b08a' : '#e4d2aa'; g.fillRect(268 + i * 3, top + 14 + i * 4, 30 - i * 3, 4); }
  // straight piers at right angles to it
  for (const [x, len] of [[132, 58], [236, 74], [340, 58]] as const) {
    const y0 = top + 30, y1 = y0 + len;
    for (const u of [-11, 11]) for (const v of [y0 + 24, y1 - 2]) { line(g, [[x + u, v], [x + u, v + 11]], '#4e3422', 4); line(g, [[x + u - 4, v + 13], [x + u + 4, v + 13]], 'rgba(230,244,236,0.7)', 1.4); }
    g.fillStyle = '#6e482a'; g.fillRect(x - 12, y0, 24, len + 5); g.fillStyle = '#b98a55'; g.fillRect(x - 12, y0, 24, len);
    for (let v = y0 + 7; v < y1; v += 7) { g.fillStyle = 'rgba(90,58,36,0.6)'; g.fillRect(x - 12, v, 24, 1.3); }
  }
  for (let x = 92; x < R; x += 36) { g.fillStyle = '#4a3a38'; g.fillRect(x - 3.5, top + 5, 7, 8); ellipse(g, x, top + 5, 5, 2.6, '#6a5650'); }
  for (const x of [186, 292]) { for (let i = 0; i < 6; i++) line(g, [[x - 16 + i * 6, top + 2], [x - 6 + i * 4, top + 12]], 'rgba(92,74,54,0.75)', 1); for (let i = 0; i < 3; i++) line(g, [[x - 17, top + 4 + i * 4], [x + 17, top + 3 + i * 4]], 'rgba(92,74,54,0.75)', 1); for (let i = 0; i < 4; i++) ellipse(g, x - 14 + i * 9, top + 2, 2.6, 2.6, '#c8503c'); }
  ([[98, 1508, 34, '#b84a3a', '#f8eeda', 1], [178, 1494, 40, '#3f6f98', '#f2d8a0', -1], [194, 1532, 34, '#d9a43c', '#e8886a', 1], [292, 1508, 44, '#b84a3a', '#f8eeda', -1], [386, 1530, 34, '#3f6f98', '#f2d8a0', 1]] as const).forEach(([x, y, w, hull, sail, f]) => F.boat(g, x, y, w, hull, sail, f));
  folks([[150, 1448], [214, 1449], [320, 1447], [186, 1358], [120, 1356]], 2);
  // the point and its lighthouse
  for (let i = 0; i < 18; i++) stone(g, 16 + hash(i, 2) * 72, 1474 + hash(2, i) * 22, 7 + hash(i, i) * 8, i + 3, '#93897c');
  later(48, 1478, 1.3, (q) => F.lighthouse(q, 48, 1478));
  flush(g);
}

const WOOD: Kind[] = [['oak', 'deep'], ['fir', 'deep'], ['fir', 'deep'], ['pine', 'deep'], ['birch'], ['poplar', 'deep'], ['oak', 'autumn'], ['oak'], ['willow', 'deep']];
export function wild(g: G): void {
  g.save(); g.filter = 'blur(24px)'; shape(g, [[815, 1180], [920, 1140], [1060, 1160], [1078, 1300], [1070, 1450], [960, 1465], [830, 1445], [782, 1360], [806, 1270]], 'rgba(36,58,34,0.94)'); g.restore();
  const tree = (x: number, y: number, h: number, kind: F.Tree, tone: 'green' | 'autumn' | 'deep' = 'deep') => deco(y, (q) => F.tree(q, x, y, h, kind, Math.floor(hash(x, y) * 997), tone));
  const mist = (x: number, y: number, w: number) => deco(y, (q) => { q.save(); q.translate(x, y); q.scale(1, 0.22); glow(q, 0, 0, w, '#a8c8a8', 0.34); q.restore(); });
  const clearing = (x: number, y: number, rx: number) => { g.save(); g.translate(x, y); g.scale(1, 0.34); glow(g, 0, 0, rx, '#c4b450', 0.75); g.restore(); for (let i = 0; i < 24; i++) tuft(g, x + (hash(i, x) - 0.5) * rx * 1.4, y + (hash(x, i) - 0.5) * rx * 0.4, i % 3 ? 'rgba(206,196,96,0.7)' : 'rgba(62,86,36,0.7)'); };
  clearing(905, 1282, 90); clearing(880, 1352, 100); clearing(940, 1424, 130); clearing(940, 1424, 90);
  // the far wood, small and hazed, then two nearer rows with glades between
  woods(WOOD, cluster(945, 1180, 120, 24, 26, 12), 46); flush(g);
  g.save(); g.translate(940, 1192); g.scale(1, 0.3); glow(g, 0, 0, 170, '#9ab8b0', 0.55); g.restore();
  woods(WOOD, [...cluster(950, 1222, 115, 14, 14, 18)], 60);
  mist(910, 1250, 110);
  deco(1279, (q) => B.deer(q, 884, 1282, 54, 1, 'stag'));
  deco(1283, (q) => B.deer(q, 934, 1286, 28, -1, 'fawn'));
  tree(830, 1278, 92, 'oak', 'autumn'); tree(808, 1300, 74, 'fir'); tree(990, 1278, 104, 'fir'); tree(1042, 1262, 96, 'pine'); tree(968, 1296, 66, 'birch', 'green'); tree(862, 1292, 46, 'bush');
  mist(920, 1318, 110);
  deco(1352, (q) => B.bear(q, 846, 1356, 45, 1));
  deco(1346, (q) => B.deer(q, 915, 1348, 38, -1));
  tree(808, 1372, 92, 'fir'); tree(826, 1350, 62, 'birch', 'green'); tree(966, 1372, 112, 'oak'); tree(1044, 1358, 96, 'willow'); tree(1062, 1314, 80, 'oak', 'autumn'); tree(806, 1392, 36, 'bush', 'autumn');
  deco(1374, (q) => B.owl(q, 978, 1318, 27));
  deco(1442, (q) => B.fox(q, 874, 1444, 31, -1));
  deco(1440, (q) => B.rabbit(q, 926, 1442, 20, -1)); deco(1436, (q) => B.rabbit(q, 944, 1436, 16, 1));
  deco(1437, (q) => B.badger(q, 988, 1438, 21, -1));
  deco(1418, (q) => B.boar(q, 1040, 1420, 23, -1));
  tree(806, 1446, 88, 'oak', 'autumn'); tree(830, 1462, 34, 'bush'); tree(1056, 1452, 108, 'fir'); tree(1056, 1466, 36, 'bush');
  tree(786, 1322, 66, 'fir'); tree(778, 1424, 62, 'oak', 'autumn'); tree(1074, 1240, 70, 'pine'); tree(1076, 1400, 82, 'fir');
  flush(g);
  for (const [x, y, r] of [[858, 1452, 16], [900, 1458, 13], [996, 1448, 15], [800, 1420, 14], [1016, 1426, 12], [870, 1362, 11], [950, 1290, 10]] as const) { fern(g, x, y, r, x % 2 ? '#56753a' : '#7c9040'); }
  for (const [x, y] of [[850, 1440], [892, 1356], [982, 1452]] as const) { line(g, [[x, y], [x, y - 8]], '#f4ead8', 3); ellipse(g, x, y - 9, 6, 4, '#c84a38'); ellipse(g, x - 2, y - 10, 1.3, 1, '#fff'); }
  for (let i = 0; i < 46; i++) ellipse(g, 815 + hash(i, 33) * 230, 1260 + hash(33, i) * 170, 1.5, 1.5, 'rgba(255,230,150,0.85)');
}
export { poly, stone };
