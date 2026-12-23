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
  big(g, 120, 925, 1.25, () => paddies(g, 120, 925, 160, 100));
  path(g, [[40, 1070], [130, 1085], [230, 1105], [330, 1090], [420, 1055], [505, 1040], [580, 1060]], 9);
  path(g, [[230, 1105], [225, 1020], [290, 985], [320, 975]], 6);
  const house = (x: number, y: number, kind: number, s: number, k: number) => deco(y, (q) => F.minka(q, x, y, k, kind, s));
  later(318, 990, 1.35, (q) => F.pagoda(q, 318, 990, 1.05));
  house(205, 960, 4, 1, 1.4); house(424, 968, 2, 2, 1.35);
  house(82, 1010, 1, 4, 1.45); house(178, 1052, 2, 5, 1.4); house(400, 1030, 0, 3, 1.35);
  house(86, 1128, 4, 2, 1.3); house(302, 1064, 3, 1, 1.25); house(286, 1150, 1, 6, 1.35);
  woods([['blossom']], [[150, 970], [262, 1002], [376, 990], [470, 958], [44, 1044], [140, 1102], [356, 1112], [230, 940], [438, 1088], [360, 930]], 44);
  woods([['pine'], ['oak'], ['willow'], ['bush'], ['poplar']], [...cluster(40, 960, 20, 24, 3), ...cluster(440, 900, 46, 36, 8), ...cluster(330, 865, 60, 22, 7), ...cluster(60, 1186, 30, 26, 4), ...cluster(200, 1185, 70, 16, 6)], 42);
  woods([['fir', 'deep'], ['pine', 'deep']], [...cluster(235, 850, 46, 20, 6), ...cluster(52, 860, 26, 24, 3)], 44);
  lanternString([110, 1066], [184, 1078], 4, 1090); lanternString([354, 1058], [426, 1038], 5, 1066); flushModels(g);
  folks([[154, 1082], [250, 1096], [360, 1084], [418, 1052], [204, 1010]], 1);
  deco(1112, (q) => lanterns(q, [[462, 1020], [500, 1092], [452, 1150]]));
  // the red bridge over the river
  deco(1062, (q) => { const x = 490, y = 1048, w = 46; ellipse(q, x, y + 9, w * 0.6, 7, 'rgba(20,50,66,0.3)'); q.beginPath(); q.moveTo(x - w, y + 2); q.quadraticCurveTo(x, y - w * 0.8, x + w, y - 3); q.lineTo(x + w, y + 9); q.lineTo(x + w * 0.56, y + 9); q.quadraticCurveTo(x, y - w * 0.45, x - w * 0.56, y + 11); q.lineTo(x - w, y + 11); q.closePath(); q.fillStyle = '#c8b498'; q.fill(); line(q, [[x - w, y - 11], [x, y - w * 0.4 - 15], [x + w, y - 16]], '#a83828', 3.6); for (let i = 0; i <= 6; i++) { const t = i / 6, px = x - w + 2 * w * t, py = y + 2 - Math.sin(t * Math.PI) * w * 0.4 - t * 5; line(q, [[px, py], [px, py - 13]], '#a83828', 2.6); } });
  flush(g);
}

export function oasis(g: G): void {
  g.save(); g.translate(0, -22);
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
  const mud: [number, number, number, number][] = [[628, 1008, 1.45, 1], [712, 990, 1.35, 4], [826, 980, 1.3, 3], [930, 998, 1.45, 0], [1006, 1046, 1.35, 2], [636, 1100, 1.4, 0], [702, 1156, 1.4, 4], [838, 1178, 1.35, 1], [942, 1158, 1.45, 3], [1010, 1176, 1.1, 0]];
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
  field(g, 344, 1110, 84, 56, -14, 5); field(g, 640, 1100, 90, 50, -12, 5); field(g, 300, 1210, 70, 46, 10, 4); field(g, 726, 1224, 96, 56, 16, 6); field(g, 420, 1300, 76, 46, 14, 4);
  wash(g, 600, 1262, 110, 44, '#8c9a48', 0.9, 11);
  path(g, [[370, 1184], [430, 1220], [520, 1258], [590, 1235], [700, 1260], [790, 1300], [870, 1300]], 10);
  path(g, [[520, 1258], [560, 1295], [650, 1290], [700, 1260]], 8); path(g, [[620, 1235], [628, 1190]], 8); path(g, [[560, 1295], [540, 1370], [470, 1400], [380, 1420]], 8); path(g, [[700, 1260], [720, 1190], [690, 1140], [580, 1070]], 6);
  shape(g, blobPts(626, 1267, 32, 13, 8, 0.25, 12), '#5a8a8a'); line(g, [[610, 1266], [630, 1266]], 'rgba(240,226,190,0.8)', 1.8);
  later(586, 1190, 1.45, (q) => keep(q, 586, 1190));
  const cots: [number, number, number, number][] = [[498, 1170, 1.3, 2], [540, 1208, 1.25, 0], [736, 1180, 1.35, 0], [712, 1220, 1.15, 3], [452, 1262, 1.3, 1], [490, 1322, 1.2, 3], [620, 1340, 1.25, 1], [492, 1116, 1, 3], [660, 1180, 1.15, 2]];
  cots.forEach(([x, y, k, kind], n) => { deco(y, (q) => thatch(q, x, y, k * 1.18, kind, n * 7 % 11 + kind)); if (n % 3 === 1) deco(y + 1, (q) => smoke(q, x + 12, y - 54 * k, n)); });
  fence([[742, 1318], [832, 1308], [856, 1350], [764, 1366], [742, 1318]]);
  ([[768, 1338], [800, 1328], [828, 1346], [792, 1356]] as const).forEach(([x, y], i) => deco(y, (q) => F.sheep(q, x, y, i + 1, 1.45)));
  woods(COUNTRY, [...cluster(470, 1122, 36, 22, 5), ...cluster(690, 1122, 40, 18, 5), ...cluster(786, 1194, 20, 26, 3), ...cluster(412, 1240, 22, 30, 4), ...cluster(790, 1262, 26, 14, 3), ...cluster(560, 1380, 40, 18, 4), ...cluster(430, 1356, 24, 14, 3)], 44);
  folks([[598, 1250], [668, 1276], [548, 1270], [632, 1300], [478, 1244]], 0);
  deco(1232, (q) => { big(q, 590, 1230, 1.4, () => { F.hen(q, 590, 1230); F.hen(q, 600, 1234, '#b06838', -1); }); });
  flush(g);
}

export function bay(g: G): void {
  path(g, [[60, 1330], [150, 1350], [260, 1345], [380, 1420], [430, 1430], [490, 1395], [566, 1405], [620, 1455]], 10);
  path(g, [[60, 1440], [170, 1450], [280, 1440], [360, 1465], [420, 1450]], 9); path(g, [[260, 1345], [290, 1440], [270, 1500]], 8);
  const home = (x: number, y: number, kind: number, s: number, k: number) => deco(y, (q) => F.cottage(q, x, y, k, kind, s));
  home(86, 1318, 2, 1, 1.4); home(134, 1324, 0, 2, 1.45); home(188, 1318, 3, 0, 1.4); home(244, 1328, 5, 5, 1.35); home(304, 1348, 1, 4, 1.3);
  home(96, 1420, 5, 4, 1.45); home(156, 1412, 0, 7, 1.45); home(216, 1426, 3, 2, 1.4); home(334, 1430, 2, 7, 1.3);
  home(92, 1500, 4, 1, 1.45); home(166, 1508, 1, 9, 1.35); home(232, 1496, 0, 3, 1.4); home(334, 1510, 5, 8, 1.3);
  // harbour: a stone quay, jetties, boats and the lighthouse on the point
  big(g, 450, 1500, 1.4, () => jetty(g, [444, 1494], [492, 1500]));
  later(408, 1508, 1.25, (q) => F.lighthouse(q, 408, 1508));
  deco(1502, (q) => { for (let i = 0; i < 10; i++) stone(q, 388 + i * 5 + hash(i, 2) * 7, 1508 + hash(2, i) * 10, 4 + hash(i, i) * 5, i + 3, '#93897c'); });
  for (const [x, y, w, f, hull, sail] of [[540, 1482, 50, 1, '#b84a3a', '#f8eeda'], [606, 1532, 46, -1, '#3f6f98', '#f2d8a0'], [478, 1540, 36, 1, '#d9a43c', '#e8886a']] as const) deco(y, (q) => F.boat(q, x, y, w, hull, sail, f));
  woods(COUNTRY, [...cluster(40, 1370, 14, 44, 4), ...cluster(200, 1250, 110, 20, 10), ...cluster(360, 1330, 30, 30, 3), ...cluster(282, 1390, 18, 14, 2), [44, 1470], [290, 1500], [384, 1436]], 40);
  woods([['fir', 'deep'], ['pine', 'deep']], [...cluster(70, 1236, 46, 30, 7)], 44);
  folks([[124, 1348], [248, 1358], [310, 1452], [132, 1446], [400, 1466]], 2);
  flush(g);
}

const WOOD: Kind[] = [['oak', 'deep'], ['fir', 'deep'], ['fir', 'deep'], ['pine', 'deep'], ['birch'], ['poplar', 'deep'], ['oak', 'autumn'], ['oak'], ['willow', 'deep']];
export function wild(g: G): void {
  g.save(); g.filter = 'blur(28px)'; shape(g, [[700, 1360], [780, 1322], [900, 1300], [1040, 1320], [1050, 1490], [960, 1525], [840, 1500], [740, 1515], [686, 1470]], 'rgba(36,58,34,0.92)'); g.restore();
  for (let i = 0; i < 240; i++) { const a = hash(i, 81) * 6.283, r = Math.sqrt(hash(81, i)), x = 780 + Math.cos(a) * r * 150, y = 1430 + Math.sin(a) * r * 76; glow(g, x, y, 9 + hash(i, 82) * 22, ['#a89a3c', '#c4ac48', '#ecd066', '#7c8a3a'][i % 4]!, 0.5 * (1.1 - r)); tuft(g, x, y, i % 3 ? 'rgba(206,196,96,0.7)' : 'rgba(62,86,36,0.7)'); }
  const clear = (x: number, y: number) => Math.hypot((x - 778) / 150, (y - 1436) / 84) > 1 && Math.hypot((x - 994) / 52, (y - 1420) / 44) > 1 && Math.hypot((x - 790) / 110, (y - 1510) / 50) > 1;
  woods(WOOD, [...cluster(862, 1334, 180, 32, 50, 15), ...cluster(712, 1370, 34, 40, 8, 17), ...cluster(1012, 1392, 56, 68, 18, 17), ...cluster(1020, 1500, 50, 30, 9, 17), ...cluster(918, 1376, 90, 30, 16, 18), ...cluster(960, 1510, 90, 22, 10, 22)].filter(([x, y]) => clear(x, y)), 62);
  woods([['bush', 'deep'], ['bush'], ['bush', 'autumn']], cluster(850, 1420, 190, 100, 30, 26).filter(([x, y]) => clear(x, y)), 48);
  flush(g);
  deco(1420, (q) => B.deer(q, 760, 1430, 84, 1, 'stag'));
  deco(1440, (q) => B.deer(q, 812, 1440, 42, 1, 'fawn'));
  deco(1398, (q) => B.deer(q, 862, 1416, 58, -1));
  deco(1488, (q) => B.bear(q, 730, 1492, 68, 1));
  deco(1490, (q) => B.fox(q, 852, 1490, 48, -1));
  deco(1478, (q) => B.rabbit(q, 778, 1478, 30, 1)); deco(1490, (q) => B.rabbit(q, 808, 1490, 25, -1));
  deco(1410, (q) => B.owl(q, 996, 1410, 40));
  deco(1466, (q) => B.badger(q, 978, 1466, 28, 1));
  deco(1470, (q) => B.boar(q, 1036, 1470, 36, -1));
  deco(1432, (q) => paintPoly(q, [[983, 1432], [989, 1424], [991, 1408], [1001, 1408], [1003, 1424], [1010, 1432]], '#4e3a28', 3, 6, 1.6));
  flush(g);
  for (const [x, y, r] of [[700, 1498, 24], [762, 1512, 20], [838, 1508, 18], [884, 1470, 16], [700, 1420, 18], [960, 1476, 18], [1040, 1440, 20]] as const) deco(y + 1, (q) => { fern(q, x, y, r, x % 2 ? '#56753a' : '#7c9040'); fern(q, x + 10, y + 4, r * 0.65, '#90a048'); });
  deco(1500, (q) => { for (const [x, y] of [[660, 1488], [672, 1494], [870, 1502]] as const) { line(q, [[x, y], [x, y - 8]], '#f4ead8', 3); ellipse(q, x, y - 9, 6, 4, '#c84a38'); ellipse(q, x - 2, y - 10, 1.3, 1, '#fff'); } });
  deco(1600, (q) => { for (let i = 0; i < 50; i++) { const x = 650 + hash(i, 33) * 300, y = 1360 + hash(33, i) * 130; ellipse(q, x, y, 1.6, 1.6, 'rgba(255,230,150,0.85)'); } glow(q, 760, 1390, 90, '#ffd880', 0.16); });
  flush(g);
}
export { poly, stone };
