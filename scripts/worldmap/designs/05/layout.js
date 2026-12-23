// ---------- composition ----------
const W = 1920, H = 1080;
const S = (p, n = 8) => spline(p, true, n);
const items = []; const put = (y, fn) => items.push([y, fn]);
const flush = () => { items.sort((a, b) => a[0] - b[0]); for (const [, f] of items) f(); items.length = 0; };

// sea
g.fillStyle = C.teal; g.fillRect(0, 0, W, H);
{ const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, C.teal3); gr.addColorStop(.45, C.teal); gr.addColorStop(1, C.teal2); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
for (let i = 0; i < 90; i++) paint(blob(R(0, W), R(0, H), R(60, 180), R(8, 20), .2, 9), alpha(pick([C.teal3, C.teal2, C.tealL]), .2), { tex: 0, edge: 3 });
strokes([0, 0, W, H], C.teal, { n: 3000, len: 42, w: 9, a: .2, spread: .07 });
// warm evening glint in the northern bay
for (let i = 0; i < 260; i++) { const y = R(40, 440), x = 940 + R(-1, 1) * (60 + y * .5); line([[x, y], [x + R(8, 26), y]], alpha(C.gold, R(.15, .5)), R(1.4, 2.6)); }

nightSky();

// ---------- the S continent ----------
const LAND = S([[-60, -60], [300, -60], [520, 20], [588, 130], [528, 240], [560, 350], [690, 398], [860, 366], [1040, 386], [1200, 376], [1350, 345], [1500, 372], [1680, 382], [1820, 392], [1878, 480], [1838, 610], [1900, 760], [1980, 900], [1980, 1140], [1420, 1140], [1280, 1052], [1160, 960], [1150, 850], [1215, 752], [1120, 702], [980, 722], [830, 698], [690, 722], [600, 778], [612, 862], [700, 955], [668, 1045], [560, 1140], [-60, 1140], [-60, 900], [40, 790], [52, 690], [18, 600], [34, 470], [-60, 380]], 9);
const coast = rough(LAND, 3, 9);
// shallows and foam
for (const [w, c] of [[74, alpha(C.teal3, .5)], [44, alpha(C.tealL, .75)], [22, C.sand]]) { line([...coast, coast[0]], c, w); dryEdge(poly(coast), c.startsWith('#') ? c : C.tealL, w * .12); }
line([...coast, coast[0]], C.tealL, 30);
line([...coast, coast[0]], C.sand, 18);
// low cliffs along south facing shores
g.save(); g.translate(0, 13); flat(coast, C.wood); g.restore();
g.save(); g.translate(0, 7); flat(coast, C.ochre2); g.restore();
for (let i = 0; i < coast.length; i += 2) { const [x, y] = coast[i]; line([[x - R(6, 14), y + R(-14, 22)], [x + R(6, 14), y + R(-14, 22)]], alpha(pick([C.cream, C.tealL, C.teal3]), R(.3, .7)), R(1.2, 2.6)); }
const land = paint(coast, C.sage, { edge: 0, tex: 0 });
g.save(); g.clip(land);
strokes([0, 0, W, H], C.sage, { n: 3000, len: 30, w: 8, a: .2 });
const biome = (pts, color, o = {}) => {
  const p = rough(S(pts), 7, 12);
  paint(p, color, { edge: o.edge ?? 12, tex: 0 });
  g.save(); g.clip(poly(p)); const b = bbox(p); strokes(b, color, { len: o.len ?? 24, w: 6.5, a: o.a ?? .3, ang: o.ang ?? 0, spread: .25 }); g.restore();
  // feather into the neighbour with loose dabs
  for (let i = 0; i < p.length; i += 2) { const [x, y] = p[i]; if (rnd() < .5) strokes([x - 22, y - 16, 44, 32], color, { n: 1, len: R(12, 26), w: R(5, 9), a: .75 }); }
};
// Frostfjord: snow, fading through rock and pale meadow
biome([[-80, -80], [620, -80], [640, 200], [560, 300], [600, 390], [500, 420], [380, 372], [260, 410], [120, 372], [-80, 400]], '#a7b7a4');
biome([[-80, -80], [620, -80], [620, 180], [520, 270], [520, 340], [420, 360], [300, 340], [180, 372], [-80, 330]], C.snow, { a: .16 });
for (let i = 0; i < 30; i++) paint(blob(R(0, 520), R(60, 330), R(30, 80), R(8, 18), .25), alpha(C.snowS, .6), { tex: 0, edge: 5 });
// Lantern: jade
biome([[-80, 392], [160, 398], [380, 405], [530, 385], [640, 420], [600, 560], [640, 690], [480, 735], [300, 720], [140, 745], [-80, 720]], '#6f9a6a');
// Hearthmoor: warm meadow
biome([[620, 390], [860, 350], [1100, 375], [1240, 420], [1210, 560], [1260, 700], [1000, 740], [760, 730], [610, 690], [580, 560]], C.lime);
// Palm: sand
biome([[1250, 320], [1500, 320], [1990, 340], [1990, 690], [1800, 700], [1620, 672], [1420, 712], [1270, 690], [1210, 560], [1290, 450]], C.sand, { a: .2 });
// Wildwood: deep forest floor
biome([[1140, 735], [1280, 702], [1440, 728], [1640, 686], [1800, 718], [1990, 700], [1990, 1150], [1120, 1150], [1100, 900]], '#3f6b4b');
// Bay: fresh meadow
biome([[-80, 726], [180, 750], [330, 726], [500, 742], [680, 760], [720, 1000], [620, 1150], [-80, 1150]], '#97ac62');
// dunes
for (const [x, y, w] of [[1330, 420, 150], [1640, 404, 190], [1810, 460, 140], [1760, 650, 170], [1360, 668, 130], [1590, 668, 120], [1860, 590, 90]]) {
  paint(S([[x - w / 2, y + 8], [x - w * .2, y - 14], [x + w * .12, y - 26], [x + w * .22, y - 16], [x + w / 2, y + 8], [x, y + 14]]), lit(C.sand, .22), { edge: 3 });
  paint(S([[x + w * .12, y - 26], [x + w * .22, y - 16], [x + w / 2, y + 8], [x + w * .1, y + 12], [x + w * .2, y - 2]]), C.sand2, { edge: 2 });
  for (let k = 0; k < 3; k++) line([[x - w * .34 + k * 12, y + 3 + k * 4], [x - w * .1 + k * 12, y - 3 + k * 4], [x + k * 12, y - 1 + k * 4]], alpha(C.ochre2, .55), 1.4);
}
// meadow detail
for (let i = 0; i < 90; i++) { const x = R(620, 1240), y = R(400, 710), c = pick([C.moss, '#9aa04e', C.ochre2]); for (let k = 0; k < 3; k++) tuft(x + R(-12, 12), y + R(-6, 6), c); }
for (let i = 0; i < 260; i++) tuft(R(20, 600), R(420, 710), pick([C.green, C.sage]));
for (let i = 0; i < 260; i++) tuft(R(30, 640), R(760, 1070), pick([C.moss, C.green]));
for (let i = 0; i < 300; i++) tuft(R(1180, 1900), R(740, 1070), pick([C.moss, C.green2, C.sage]));
for (const [x, y] of [[660, 640], [1090, 440], [770, 420], [1160, 660], [180, 700], [560, 770], [130, 780]]) flowers(x, y, 60, 24, [C.cream, C.coral, C.gold, C.plum], 24);
g.restore();

// ---------- winding road linking the worlds ----------
function road(pts, w = 9) { const p = spline(pts, false, 14); line(p, alpha(C.ochre2, .6), w + 3); line(p, C.cream2, w); line(p, alpha(C.cream, .8), w * .35, [9, 7]); }
road([[466, 376], [444, 398], [428, 430], [434, 472], [448, 512], [452, 542], [474, 568], [520, 560]]);
road([[520, 560], [600, 590], [690, 570], [780, 600], [890, 610], [990, 590], [1100, 560], [1200, 590], [1300, 580], [1352, 634], [1372, 652], [1406, 656], [1421, 648], [1421, 636]]);
road([[448, 512], [436, 546], [394, 540], [352, 550], [300, 590], [240, 620], [250, 700], [214, 764], [196, 812], [196, 850]], 8);

// ========== FROSTFJORD ==========
// aurora over the peaks
g.save(); g.globalCompositeOperation = 'source-over';
paint(rough(S([[-80, -60], [640, -60], [560, 70], [360, 104], [160, 78], [-80, 120]]), 3.5, 8), C.navy, { edge: 2, tex: .16 });
g.globalCompositeOperation = 'screen';
for (const [y0, c, a, ph] of [[64, '#3fb58c', .5, 0], [44, '#6fd2a4', .34, 1.7], [86, '#7a5aa0', .4, 3]]) for (let x = -10; x < 510; x += 2.2) { const y = y0 + Math.sin(x * .013 + ph) * 16 + Math.sin(x * .041 + ph) * 5, hh = 26 + 16 * Math.sin(x * .03 + ph * 2) + R(-5, 8), f = a * (x > 380 ? Math.max(0, (510 - x) / 130) : 1); const gr = g.createLinearGradient(0, y - hh, 0, y + 6); gr.addColorStop(0, alpha(c, 0)); gr.addColorStop(.8, alpha(c, f * .7)); gr.addColorStop(1, alpha(c, 0)); g.fillStyle = gr; g.fillRect(x, y - hh, 2.4, hh + 6); }
g.globalCompositeOperation = 'source-over';
for (let i = 0; i < 60; i++) dot(R(0, 480), R(0, 60), R(.6, 1.4), C.cream);
g.restore();
mountain(70, 176, 210, 128); mountain(430, 168, 190, 112, '#8b88a0'); mountain(230, 180, 250, 150, '#77738f'); mountain(336, 186, 130, 76); mountain(530, 196, 100, 62);
mountain(498, 186, 150, 96, '#8b88a0'); mountain(556, 172, 90, 58, '#9a94a8');
for (let x = -10; x < 570; x += R(19, 30)) spruce(x, 182 + R(-6, 14) + (x > 420 ? 22 : 0), R(24, 42), rnd() < .75);
// fjord water
{ const f = S([[640, 150], [520, 208], [400, 208], [300, 232], [190, 226], [92, 262], [112, 296], [210, 280], [300, 292], [420, 268], [520, 284], [640, 270]]);
  paint(rough(f, 2.5), C.snowS, { edge: 3 }); g.save(); g.translate(2, 6); paint(rough(f, 2), C.teal2, { edge: 1.4, tex: .3 }); g.restore();
  for (let i = 0; i < 30; i++) { const x = R(140, 540), y = R(240, 266); line([[x, y], [x + R(10, 24), y]], alpha(C.tealL, .8), 1.8); } }
for (const [x, y, r] of [[560, 236, 15], [520, 262, 8], [142, 268, 9], [590, 170, 11], [575, 300, 12]]) { paint(blob(x, y + 4, r * 1.2, r * .5, .25, 7), C.snowS, { edge: 1 }); paint(blob(x, y, r, r * .4, .3, 6), C.snow, { edge: 1 }); }
longship(372, 256, .78, false); longship(486, 250, .55, true, C.plum);
deck(232, 302, 252, 262, 14);
for (const [x, y, w, f] of [[96, 224, 54, false], [296, 214, 86, false], [430, 196, 40, true]]) put(y, () => longhouse(x, y, w, f));
put(208, () => norseFront(178, 210, 28, 1)); put(204, () => norseFront(392, 208, 22, -1));
for (const [x, y, w, f] of [[66, 352, 62, false], [176, 334, 80, true], [330, 344, 58, false]]) put(y, () => longhouse(x, y, w, f));
put(362, () => norseFront(252, 364, 30, -1)); put(330, () => norseFront(440, 332, 34, 1)); put(378, () => norseFront(466, 376, 24, -1));
for (const [x, y, h] of [[18, 236, 46], [146, 214, 40], [246, 206, 34], [362, 202, 38], [492, 196, 36], [16, 340, 58], [114, 362, 46], [212, 374, 40], [386, 366, 44], [492, 350, 58], [524, 328, 42], [8, 388, 50]]) put(y, () => spruce(x, y, h));
for (const [x, y, r] of [[40, 300, 9], [150, 372, 7], [306, 372, 11], [470, 366, 8], [142, 200, 7], [354, 214, 8]]) put(y, () => { shadow(x, y, r); oval(x, y - r * .4, r, r * .65, C.rock, { irr: .2 }); oval(x - r * .15, y - r * .8, r * .7, r * .28, C.snow, { irr: .2 }); });
put(356, () => rack(125, 320, 36)); put(358, () => rack(385, 320, 38));
for (const [x, y] of [[212, 346], [230, 350], [300, 312], [270, 320], [96, 236], [240, 292]]) put(y, () => person(x, y));
flush();

// ========== CLOUDREST ==========
{ const halo = (x, y, rx, ry, c, a) => { g.save(); g.translate(x, y); g.scale(1, ry / rx); const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, alpha(c, a)); gr.addColorStop(.6, alpha(c, a * .75)); gr.addColorStop(1, alpha(c, 0)); dot(0, 0, rx, gr); g.restore(); };
  halo(940, 180, 420, 220, '#f6e3b4', .95); halo(830, 120, 220, 130, '#eda38f', .5); halo(1110, 260, 240, 120, '#eda38f', .4); }
for (let i = 0; i < 70; i++) { const x = R(620, 1280), y = R(40, 320); line([[x, y], [x + R(20, 60), y - R(0, 3)]], alpha(C.cream, R(.25, .6)), R(2, 5)); }
cloud(700, 300, 190, C.cream, .85); cloud(1190, 286, 180, C.cream, .85); cloud(935, 338, 280, C.cream, .9); cloud(1268, 100, 130, C.cream, .8); cloud(640, 92, 120, C.cream, .8);
skyIsle(752, 196, 84, -1); skyIsle(948, 126, 108, 0); skyIsle(1138, 208, 92, 1); skyIsle(950, 270, 70, .6);
ropeBridge(820, 188, 856, 134, 16); ropeBridge(1040, 134, 1066, 200, 16); ropeBridge(815, 210, 892, 264, 20); ropeBridge(1010, 266, 1058, 222, 18);
windmill(722, 192, .92, .35); house(790, 204, 26, { kind: 'gable', side: 1, wall: C.cream, roof: C.coral }); house(752, 216, 28, { kind: 'long', side: -1, wall: C.gold, roof: C.teal2, h: 15 }); roundTree(690, 196, 13); roundTree(822, 196, 10);
windmill(880, 122, .8, .9); house(932, 120, 26, { kind: 'gable', side: -1, wall: C.pink, roof: C.plum, h: 30 }); house(980, 126, 34, { kind: 'long', side: 1, wall: C.cream, roof: C.coral, h: 16 }); house(1022, 140, 20, { kind: 'gable', side: 1, wall: C.tealL, roof: C.teal2 }); house(946, 148, 22, { kind: 'gable', side: 1, wall: C.gold, roof: C.coral2, h: 16 }); roundTree(1042, 122, 11); roundTree(864, 140, 9, C.green); bush(912, 146, 7);
house(1114, 208, 34, { kind: 'ell', side: 1, wall: C.cream, roof: C.teal2 }); house(1164, 214, 26, { kind: 'gable', side: -1, wall: C.coral, roof: C.navy, h: 30 }); roundTree(1204, 206, 15, C.moss); roundTree(1066, 208, 10, C.green);
house(928, 274, 30, { kind: 'long', side: 1, wall: C.gold, roof: C.plum, h: 16 }); house(964, 277, 19, { kind: 'gable', side: 1, wall: C.cream, roof: C.coral, h: 17 }); roundTree(984, 272, 12); bush(904, 276, 8);
for (const [x, y] of [[960, 156], [766, 220], [1132, 222], [908, 282], [968, 146]]) person(x, y);
airship(1262, 172, .82); balloon(656, 172, .92);
for (const [x, y, s] of [[834, 62, .8], [858, 74, .6], [1068, 80, .7]]) gull(x, y, s);
cloud(828, 330, 110, C.cream, .9); cloud(1078, 326, 130, C.cream, .9);

// ========== RED DUST ==========
redDust();

// ========== LANTERN VALLEY ==========
function slopeTerraces() {
  // the hillside: high against the west shore, running out into the meadow
  shadow(130, 546, 112, 14, .22);
  paint(S([[20, 424], [62, 408], [112, 418], [146, 446], [184, 478], [216, 506], [252, 540], [200, 552], [110, 556], [40, 550], [22, 500]]), C.moss, { edge: 2 });
  // nested contour steps: the widest first, each smaller one sits on it and leaves a level ring of water
  const water = ['#cfe0bd', C.tealL, '#aed3c2', '#e9d5ae', C.tealL];
  for (let i = 4; i >= 0; i--) {
    const y = [448, 470, 492, 514, 536][i], x1 = [118, 148, 178, 208, 238][i], x0 = 25, h = i ? 36 : 20, m = x0 + (x1 - x0) * .5;
    const out = spline([[x0, y - h], [x0 + 1, y - h / 2], [x0, y], [m - 20, y + 1.5], [m + 10, y], [x1 - 30, y - .5], [x1 - 8, y - 6], [x1 - 3, y - 15], [x1 - 16, y - h * .8], [x1 - 40, y - h], [m, y - h - 2], [x0 + 30, y - h]], true, 7);
    g.save(); g.translate(0, 7); paint(out, '#6b5142', { tex: .35, ang: 1.57, edge: .6 }); g.restore();
    const green = i === 2, p = paint(out, green ? '#9cb15c' : water[i], { tex: green ? .3 : .12, edge: .8 });
    g.save(); g.clip(p);
    if (green) for (let q = x0 + 5; q < x1 - 8; q += 6) tuft(q, y - 1, C.green);
    else for (let q = x0 + 8; q < x1 - 20; q += R(14, 26)) { const yy = y - R(4, 13); line([[q, yy], [q + R(7, 15), yy]], alpha(C.cream, R(.6, .95)), 1.5); line([[q + 2, y - 2], [q + 2, y - 6]], C.moss, 1.2); }
    g.restore();
    const edge = out.filter(([a, b]) => b > y - 17 && a > x0 + 1);
    line(edge, '#8da24e', 3); line(edge.map(([a, b]) => [a, b - 1.4]), alpha(C.lime, .9), 1.1);
  }
  for (const [x, y, r] of [[46, 430, 11], [68, 424, 14], [94, 428, 10]]) roundTree(x, y, r, pick([C.green, C.moss]));
}
// green hills with rice terraces
slopeTerraces();
for (const [x, y] of [[470, 690], [548, 646], [430, 706]]) flowers(x, y, 52, 18, [C.cream, C.coral, C.pink, C.gold], 22);
for (let i = 0; i < 90; i++) tuft(R(440, 600), R(600, 710), pick([C.green, C.sage, C.lime]));
garden(500, 690, 48, 26);
for (const [x, y, r] of [[560, 640, 13], [586, 676, 11], [438, 686, 10]]) roundTree(x, y, r, pick([C.green, C.moss]));
blossom(552, 694, 14); blossom(466, 708, 10); person(530, 660, C.teal2); person(486, 668, C.coral);
river([[388, 384], [356, 432], [412, 492], [396, 552], [336, 604], [386, 658], [360, 712], [304, 752], [318, 800], [306, 846], [334, 882]], 15, 40, C.moss);
for (const [x, y, s] of [[398, 486, 1], [366, 600, .9]]) { dot(x, y, 7 * s, C.moss, 4 * s); dot(x + 8, y + 9, 5 * s, C.sage, 3 * s); dot(x, y - 2, 2.4, C.pink); }
// sampan
paint(S([[368, 640], [378, 648], [392, 646], [398, 636], [382, 640]]), C.wood); line([[382, 642], [382, 624]], C.wood2, 2); dot(382, 624, 7, C.gold, 3); lantern(394, 630, 3);
for (const [x, y, r] of [[372, 388, 11], [404, 390, 13], [388, 376, 10]]) { oval(x, y, r, r * .65, C.rock, { irr: .22 }); oval(x - 2, y - r * .35, r * .65, r * .3, '#a9a0a8', { irr: .2 }); }
for (let i = -2; i <= 2; i++) line([[388 + i * 4, 382], [388 + i * 5, 398]], C.cream, 1.8);
function archBridge(x, y, w) {
  shadow(x, y + 8, w * .5, 6, .3);
  const top = []; for (let i = 0; i <= 12; i++) { const t = i / 12; top.push([x - w / 2 + w * t, y - Math.sin(t * Math.PI) * 24]); }
  const under = []; for (let i = 12; i >= 0; i--) { const t = i / 12; under.push([x - w * .28 + w * .56 * t, y + 8 - Math.sin(t * Math.PI) * 17]); }
  paint([...top, [x + w / 2, y + 9], ...under, [x - w / 2, y + 9]], C.coral, { edge: .9 });
  line(top, C.cream2, 5); line(top.map(([a, b]) => [a, b - 11]), C.coral2, 3.4);
  for (let i = 0; i <= 12; i += 2) { line([top[i], [top[i][0], top[i][1] - 13]], C.coral2, 3); dot(top[i][0], top[i][1] - 14, 2.2, C.gold); }
}
put(556, () => archBridge(394, 548, 82));
put(470, () => pagoda(288, 492, 76));
for (const [x, y, w, c] of [[182, 560, 54, C.navy], [268, 552, 46, C.teal2], [478, 462, 58, C.navy], [552, 506, 44, C.teal2], [486, 556, 48, C.navy], [100, 620, 60, C.navy], [210, 648, 48, C.plum2], [296, 672, 56, C.teal2], [468, 636, 44, C.plum2]]) put(y, () => chinaHouse(x, y, w, { roof: c, wing: { 182: -1, 478: 1, 296: 1 }[x], up: x === 100 || x === 486, wall: x === 268 || x === 552 ? C.pink : x === 210 ? C.gold : C.cream }));
for (const [x, y] of [[92, 486], [58, 524]]) put(560, () => { person(x, y, C.teal2); flat([[x - 7, y - 16], [x, y - 22], [x + 7, y - 16]], C.gold); });
for (const [x, y, r] of [[222, 440, 17], [352, 470, 14], [430, 430, 18], [566, 448, 15], [40, 580, 18], [144, 590, 13], [330, 560, 12], [430, 586, 16], [565, 572, 17], [46, 690, 19], [160, 698, 16], [420, 688, 14], [252, 500, 10]]) put(y, () => blossom(x, y, r));
put(430, () => bamboo(490, 420, 40)); put(712, () => bamboo(286, 718, 34));
put(576, () => lanternString(206, 548, 248, 540, 3)); put(668, () => lanternString(124, 626, 188, 646, 4)); put(540, () => lanternString(502, 508, 532, 514, 2));
for (const [x, y] of [[240, 590], [256, 594], [322, 626], [446, 520], [520, 590], [132, 662], [404, 540]]) put(y, () => person(x, y));
flush();

// ========== HEARTHMOOR ==========
field([[640, 436], [722, 414], [750, 480], [662, 502]], C.gold, C.ochre2);
field([[1094, 406], [1180, 420], [1166, 482], [1078, 468]], '#c99b4a', C.wood);
field([[656, 634], [766, 620], [788, 690], [674, 700]], C.gold, C.ochre2);
field([[790, 642], [850, 638], [868, 694], [808, 700]], C.moss, C.green);
field([[1082, 628], [1190, 612], [1206, 684], [1100, 694]], C.gold, C.ochre2);
put(544, () => keep(936, 540));
put(452, () => house(1046, 446, 58, { kind: 'long', wall: C.coral2, roof: C.ochre, thatch: true, side: 1, h: 30 }));
for (const [x1, y1, x2, y2] of [[636, 512, 752, 490], [654, 708, 790, 696], [1090, 700, 1212, 692], [1084, 396, 1186, 410]]) for (let t = 0; t <= 1; t += .085) { const x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t; put(y, () => bush(x, y, R(5, 8), pick([C.moss, C.green, '#8c9a48']))); }
for (const [x, y] of [[716, 650], [740, 678], [1130, 652], [1160, 676], [690, 470]]) put(y, () => haystack(x, y, 6));
for (const [x, y, w, kind, side, wall] of [[688, 540, 46, 'ell', 1, C.cream], [756, 562, 28, 'gable', -1, '#e3b9a0'], [796, 502, 40, 'long', -1, '#eed0a8'], [848, 462, 30, 'gable', 1, C.cream], [1022, 486, 30, 'gable', -1, '#eed0a8'], [1096, 540, 44, 'ell', -1, C.cream], [1150, 578, 28, 'gable', 1, C.pink], [1046, 566, 40, 'long', 1, C.cream], [800, 578, 30, 'gable', 1, C.cream], [882, 678, 46, 'long', -1, '#e3b9a0'], [986, 668, 42, 'ell', 1, C.cream], [1044, 684, 26, 'gable', -1, '#eed0a8']])
  put(y, () => house(x, y, w, { kind, side, wall, thatch: true, roof: C.ochre, h: kind === 'gable' ? w * .72 : undefined }));

for (const [x, y, r] of [[622, 470, 17], [780, 436, 15], [982, 430, 16], [1010, 424, 12], [1194, 522, 18], [1222, 632, 16], [620, 574, 15], [746, 588, 11], [1074, 660, 12], [914, 428, 13]]) put(y, () => roundTree(x, y, r, pick([C.moss, '#8c9a48', C.green])));
put(588, () => well(864, 586)); put(504, () => haystack(760, 500, 13)); put(692, () => haystack(930, 690, 12)); put(698, () => haystack(948, 696, 9));
put(664, () => wattle([[1012, 678], [1008, 698], [1066, 710]]));
put(520, () => wattle([[1060, 486], [1146, 500]])); put(622, () => wattle([[668, 604], [760, 598]]));
for (const [x, y, f] of [[1040, 626, false], [1062, 610, true], [1008, 618, false], [682, 594, false], [720, 586, true], [1094, 508, false]]) put(y, () => sheep(x, y, .95, f));
for (const [x, y] of [[922, 566], [952, 574], [846, 592], [730, 564], [1002, 494], [704, 664], [1130, 654]]) put(y, () => person(x, y));
flush();

// ========== PALM OASIS ==========
{ const pool = S([[1452, 512], [1508, 486], [1570, 500], [1628, 494], [1660, 532], [1620, 564], [1550, 558], [1488, 572], [1440, 548]]);
  paint(blob(1550, 530, 136, 62, .1, 13), C.moss, { edge: 5 });
  paint(rough(pool, 1.5), C.cream, { edge: 2 }); g.save(); g.clip(poly(pool)); g.translate(0, 5); paint(pool, '#3fb0a8', { edge: 0 }); paint(blob(1556, 536, 68, 20, .2), C.teal, { edge: 4 }); g.restore();
  for (let i = 0; i < 16; i++) { const x = R(1462, 1610), y = R(510, 552); line([[x, y], [x + R(10, 22), y]], alpha(C.cream, .85), 1.6); }
  for (let i = 0; i < 40; i++) { const a = R(0, TAU); tuft(1548 + Math.cos(a) * R(108, 124), 530 + Math.sin(a) * R(40, 52), C.green); } }
for (const [x, y, w, h, o] of [[1352, 456, 40, 44, { side: -1 }], [1392, 470, 48, 30, { dome: true, side: 1 }], [1326, 488, 44, 28, { side: -1 }], [1448, 436, 36, 34, { c: '#dfae7c', dome: true, side: -1 }], [1662, 444, 46, 30, { up: -.16, side: 1 }], [1706, 462, 34, 46, { dome: true, side: 1 }], [1742, 488, 44, 28, { side: 1, awn: true }], [1768, 564, 46, 30, { up: .18, side: 1 }], [1724, 592, 52, 34, { awn: true, side: -1 }], [1330, 592, 46, 30, { side: -1 }], [1420, 634, 40, 26, { dome: true, side: -1 }]]) put(y, () => mudHouse(x, y, w, h, o));
for (const [x, y, h, l] of [[1426, 512, 72, -12], [1454, 484, 58, 8], [1522, 478, 66, -10], [1586, 482, 56, 10], [1640, 508, 78, 16], [1668, 560, 60, -6], [1420, 566, 66, -16], [1520, 604, 56, 8], [1300, 540, 52, -8], [1788, 476, 62, 10], [1812, 596, 54, 12], [1372, 536, 46, 6]]) put(y, () => palm(x, y, h, l));
for (const [x, y, s] of [[1366, 488, 1], [1378, 492, .75], [1686, 452, .9], [1738, 590, 1], [1752, 592, .8], [1362, 594, .9]]) put(y, () => pot(x, y, s));
for (const [x, y] of [[1330, 530], [1748, 626], [1340, 440]]) put(y, () => { rect(x - 22, y - 14, 44, 22, C.wood, {}); for (let i = 0; i < 4; i++) { rect(x - 19 + i * 10, y - 11, 8, 16, C.green, { tex: .3 }); for (let j = 0; j < 3; j++) dot(x - 15 + i * 10, y - 8 + j * 5, 1.8, C.sage); } });
for (const [x, y, c] of [[1696, 626, C.coral], [1480, 452, C.teal2]]) put(y, () => { line([[x - 20, y - 22], [x + 20, y - 20]], C.wood2, 1.6); for (const k of [-20, 20]) line([[x + k, y - 22], [x + k, y]], C.wood2, 2); rect(x - 15, y - 21, 13, 18, c); rect(x + 2, y - 20, 13, 16, C.ochre); line([[x - 15, y - 13], [x - 2, y - 13]], C.cream, 2); line([[x + 2, y - 12], [x + 15, y - 12]], C.plum, 2); });
for (const [x, y, s, r] of [[1470, 682, .95, C.coral], [1556, 670, .9, C.teal], [1638, 656, .82, C.plum]]) put(y, () => camel(x, y, s, false, r));
for (const [x, y] of [[1510, 674], [1372, 640], [1610, 594], [1686, 500], [1474, 582], [1346, 500]]) put(y, () => person(x, y, pick([C.cream, C.teal2, C.coral, C.plum])));
put(470, () => { mudHouse(1566, 462, 30, 74, { c: '#e8c08a', dome: true }); window_(1558, 402, 7, 10, C.wood2, true); window_(1570, 424, 7, 10, C.wood2, false); });
put(466, () => mudHouse(1612, 462, 44, 30, { c: '#f4dfb4' }));
put(622, () => { mudHouse(1372, 620, 34, 44, { c: '#f4dfb4', up: -.3 }); paint([[1318, 624], [1318, 610], [1356, 610], [1356, 624]], '#dfae7c', { ang: 1.57 }); line([[1317, 610], [1357, 610]], '#f4dfb4', 4); });
flush();

// ========== PORCHLIGHT BAY ==========
{ const shore = spline([[612, 782], [618, 836], [560, 856], [450, 848], [352, 856], [288, 888], [262, 928], [296, 962], [380, 978], [470, 966], [548, 950], [612, 958], [672, 972], [700, 1004], [668, 1040], [668, 1100], [820, 1010], [800, 830], [680, 770]], false, 10);
  const c2 = rough(shore, 1.6, 8);
  const open = shore.slice(0, 101);
  g.save(); g.beginPath(); g.rect(0, 0, 668, 1080); g.clip(); line(open, C.ochre2, 30); line(open, C.sand, 23); line(open, C.rock, 11); g.restore();
  const wp = poly(c2);
  g.fillStyle = C.teal; g.fill(wp);
  g.save(); g.clip(wp);
  strokes([250, 840, 560, 180], C.teal, { n: 420, len: 30, w: 7, a: .3, spread: .06 });
  g.save(); g.beginPath(); g.rect(0, 0, 690, 1080); g.clip(); g.translate(0, 7); line(open, alpha(C.teal2, .8), 18); line(open, alpha(C.tealL, .9), 6); g.restore();
  for (let i = 0; i < 70; i++) { const x = R(280, 750), y = R(866, 996); line([[x, y], [x + R(8, 22), y]], alpha(pick([C.tealL, C.cream, C.gold, C.coral]), .7), 1.7); }
  g.restore();
}
road([[196, 850], [180, 920], [216, 990], [300, 1010], [420, 1006], [520, 996], [590, 992], [622, 986], [640, 972]], 8);
road([[196, 850], [280, 838], [360, 834], [450, 828], [560, 838], [590, 852]], 8);
{ const bx = 318, by = 838;
  const arch = (dy, k) => Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [bx - 36 + 72 * t, by + dy - Math.sin(t * Math.PI) * k]; });
  const p = paint([...arch(-4, 10), ...arch(14, 3).reverse()], '#c6ab90', { edge: .8, tex: .25 });
  g.save(); g.clip(p); dot(bx, by + 15, 16, C.teal2, 13); g.restore();
  line(arch(-4, 10), C.cream2, 8); line(arch(-10, 10), '#a58b7c', 4); for (let i = 1; i < 12; i += 2) { const [a, b] = arch(-10, 10)[i]; dot(a, b - 1, 2.2, '#d8c0a0'); } }
deck(392, 848, 414, 906); deck(520, 964, 500, 918); deck(590, 854, 620, 898, 13);
sailboat(462, 912, .72, false, C.coral); sailboat(568, 930, .85, true, C.teal2); sailboat(352, 946, .55, false, C.ochre);
const bay = (x, y, w, kind, side, wall, roof, o = {}) => put(y, () => house(x, y, w, { kind, side, wall, roof, ...o }));
// hill cluster above the harbour
bay(92, 782, 32, 'gable', 1, C.cream, C.coral2, { h: 30 }); bay(148, 772, 42, 'long', -1, C.tealL, C.plum); bay(238, 790, 40, 'ell', 1, C.gold, C.teal2); bay(132, 818, 26, 'gable', -1, C.pink, C.navy, { h: 26 });
// tall narrow fronts along the north quay, staggered
bay(368, 822, 27, 'gable', -1, C.coral, C.navy, { h: 40 }); bay(398, 826, 29, 'gable', -1, C.cream, C.teal2, { h: 52 }); bay(430, 822, 25, 'gable', 1, C.gold, C.coral2, { h: 34 }); bay(470, 812, 34, 'long', 1, C.pink, C.plum, { h: 30, rh: 20 }); bay(528, 824, 27, 'gable', 1, C.teal3, C.coral2, { h: 48 }); bay(560, 830, 26, 'gable', 1, C.cream, C.navy, { h: 30 });
// a little square on the west side
bay(92, 880, 48, 'ell', -1, C.coral, C.teal2); bay(150, 872, 26, 'gable', 1, C.cream, C.plum, { h: 36 }); bay(232, 912, 28, 'gable', -1, C.gold, C.coral2, { h: 40 }); bay(228, 958, 34, 'long', -1, C.tealL, C.navy, { h: 22 }); bay(92, 962, 30, 'gable', 1, C.pink, C.coral2, { h: 38 }); bay(132, 1000, 40, 'long', 1, C.cream, C.teal2, { h: 24 });
// south quay
bay(276, 1046, 30, 'gable', 1, C.gold, C.navy, { h: 36 }); bay(344, 1052, 44, 'long', -1, C.tealL, C.coral, { h: 24 }); bay(420, 1044, 27, 'gable', 1, C.coral, C.plum, { h: 44 }); bay(496, 1052, 44, 'ell', -1, C.cream, C.teal2);
put(938, () => { shadow(164, 938, 17); rect(148, 928, 32, 10, '#a89d9a'); dot(164, 928, 16, C.tealL, 4.5); line([[164, 928], [164, 910]], C.cream2, 4); dot(164, 910, 6, C.cream2, 2.6); for (const k of [-6, 6]) line(spline([[164, 908], [164 + k, 912], [164 + k * 1.6, 926]], false), C.cream, 1.5); });
for (const [x, y, r] of [[50, 776, 17], [36, 920, 19], [46, 1012, 17], [190, 1046, 17], [72, 1050, 14], [196, 800, 11], [290, 792, 13], [586, 800, 13], [570, 1046, 14], [42, 850, 13], [176, 752, 11]]) put(y, () => roundTree(x, y, r, pick([C.moss, C.green, '#8c9a48'])));
for (const [x, y] of [[62, 1028], [316, 1012]]) put(y, () => { wattle([[x - 18, y], [x + 16, y + 3]]); flowers(x - 16, y - 10, 30, 8, [C.coral, C.cream, C.plum], 12); });
put(1000, () => garden(40, 976, 46, 26)); put(860, () => garden(172, 832, 30, 20));
function stall(x, y, c) { shadow(x, y, 14); line([[x - 11, y], [x - 11, y - 20]], C.wood2, 1.8); line([[x + 11, y], [x + 11, y - 20]], C.wood2, 1.8); rect(x - 13, y - 10, 26, 8, C.wood); paint([[x - 16, y - 18], [x - 11, y - 28], [x + 11, y - 28], [x + 16, y - 18]], c, {}); for (const k of [-7, 3]) line([[x + k, y - 27], [x + k * 1.4, y - 19]], C.cream, 3); for (let i = -9; i <= 9; i += 4.5) dot(x + i, y - 11, 2.2, pick([C.coral, C.gold, C.sage])); }
put(848, () => stall(244, 858, C.coral)); put(996, () => stall(442, 996, C.teal2)); put(1008, () => stall(378, 1004, C.plum));
for (const [x, y] of [[492, 850], [504, 856], [628, 852], [324, 1000]]) put(y, () => { shadow(x, y, 6); rect(x - 5, y - 11, 10, 11, C.wood); line([[x - 5, y - 8], [x + 5, y - 8]], C.wood2, 1.4); line([[x - 5, y - 3], [x + 5, y - 3]], C.wood2, 1.4); });
for (const [x, y] of [[212, 866], [268, 858], [340, 850], [446, 846], [184, 940], [146, 948], [236, 994], [400, 1000], [470, 992], [618, 990], [404, 884], [510, 938], [180, 926]]) put(y, () => person(x, y));
flush();
for (const [x, y, rx] of [[560, 1010, 15], [580, 1002, 17], [598, 994, 15], [612, 986, 18]]) { oval(x, y + 3, rx * 1.2, rx * .5, C.tealL, { irr: .2 }); oval(x, y - 3, rx, rx * .55, C.rock2, { irr: .2 }); oval(x - 3, y - 8, rx * .65, rx * .3, '#a99bab', { irr: .2 }); }
paint(S([[596, 966], [630, 950], [668, 962], [690, 990], [640, 1000]]), C.rock2, { edge: 1 });
lighthouse(640, 970, 124);
for (const [x, y, s] of [[706, 758, .9], [738, 772, .65], [536, 748, .7], [716, 1040, 1], [50, 738, .7], [452, 874, .6]]) gull(x, y, s);

// ========== KELP HOLLOW ==========
kelpHollow();
sailboat(690, 800, .7, false, C.teal2); sailboat(718, 920, .85, true);

// ========== WILDWOOD ==========
wildwood();

// ---------- between the lands ----------
hill(596, 512, 92, 46, '#86a75f'); hill(622, 540, 74, 34, '#9bb060'); for (const [x, y] of [[578, 488], [604, 478], [624, 518]]) roundTree(x, y, 9, C.green);
hill(1216, 446, 80, 36, '#b7ad62'); hill(1244, 482, 60, 24, '#c8b76a');
copse(60, 728, 6); copse(160, 724, 5); copse(624, 746, 5);
function ridge(x, y, k) { mountain(x, y, 70 * k, 46 * k, C.rock, C.snow); }
ridge(534, 402, 1.05); ridge(578, 418, .8); ridge(500, 396, .7);
for (const [x, y, h] of [[470, 396, 30], [556, 420, 28], [606, 424, 34], [624, 440, 24], [40, 418, 34], [66, 430, 26], [582, 448, 22]]) spruce(x, y, h, y < 405);
for (const [x, y, r] of [[596, 648, 14], [580, 680, 11], [610, 708, 13], [556, 716, 10], [40, 748, 14], [74, 752, 10], [1232, 700, 14], [1196, 718, 17], [1250, 724, 11], [690, 420, 11]]) roundTree(x, y, r, pick([C.green, C.moss]));
for (const [x, y, r] of [[1238, 420, 11], [1262, 446, 8], [1222, 466, 13], [1262, 640, 8]]) bush(x, y, r, '#8c9a48');
// islets and sea life
function islet(x, y, r) { oval(x, y + 5, r * 1.5, r * .6, C.tealL, { irr: .15 }); oval(x, y, r, r * .42, C.sand, {}); oval(x - r * .2, y - r * .2, r * .55, r * .35, C.rock, { irr: .25 }); }
islet(1100, 736, 10);
for (const [x, y] of [[600, 40], [1180, 30], [640, 350], [1180, 340], [760, 748]]) for (let i = 0; i < 3; i++) { const px = x + R(-30, 30), py = y + i * 9; line([[px - 10, py], [px - 3, py - 4], [px + 5, py]], alpha(C.cream, .7), 1.8); }

// ---------- light and paper ----------
{ g.save(); g.globalCompositeOperation = 'soft-light';
  let gr = g.createRadialGradient(200, -100, 80, 500, 200, 1900); gr.addColorStop(0, 'rgba(255,196,96,.85)'); gr.addColorStop(.55, 'rgba(255,170,100,.28)'); gr.addColorStop(1, 'rgba(70,40,110,.5)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.restore();
  g.save(); g.globalCompositeOperation = 'multiply'; gr = g.createRadialGradient(960, 520, 600, 960, 540, 1250); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(196,166,170,1)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore();
  // paper tooth: per pixel grain plus soft mottling and bristle drag
  const low = document.createElement('canvas'); low.width = 480; low.height = 270; const lg = low.getContext('2d'); const li = lg.createImageData(480, 270);
  for (let i = 0; i < li.data.length; i += 4) { const v = 128 + (rnd() - .5) * 90; li.data[i] = li.data[i + 1] = li.data[i + 2] = v; li.data[i + 3] = 255; }
  lg.putImageData(li, 0, 0); g.save(); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = .32; g.drawImage(low, 0, 0, W, H); g.restore();
  const im = g.getImageData(0, 0, W, H), d = im.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, n = (rnd() - .5) * 13 + (((x * 7 + y * 13) % 11 === 0) ? 4 : 0); d[i] += n + 1; d[i + 1] += n; d[i + 2] += n - 2; }
  g.putImageData(im, 0, 0);
}
