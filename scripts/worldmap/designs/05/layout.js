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

// night corner for Red Dust
{
  const sky = S([[1330, -60], [1990, -60], [1990, 400], [1870, 360], [1740, 318], [1600, 342], [1480, 290], [1420, 190], [1335, 110]]);
  paint(rough(sky, 4, 8), C.navy, { edge: 3, tex: .2 });
  g.save(); g.clip(poly(sky));
  for (let i = 0; i < 26; i++) paint(blob(R(1400, 1920), R(0, 330), R(40, 130), R(12, 40), .25), alpha(pick([C.plum, C.plum2, C.navy2]), .45), { tex: 0, edge: 8 });
  for (let i = 0; i < 230; i++) dot(R(1340, 1920), R(0, 350), R(.5, 1.7), alpha(C.cream, R(.4, 1)));
  for (const [x, y, r] of [[1442, 60, 8], [1888, 250, 7], [1530, 262, 5], [1838, 40, 6], [1400, 130, 5]]) { line([[x - r, y], [x + r, y]], C.cream, 1.6); line([[x, y - r], [x, y + r]], C.cream, 1.6); dot(x, y, r * .28, C.cream); }
  dot(1438, 190, 15, C.cream2); dot(1433, 186, 3.4, C.rock); dot(1443, 195, 2.4, C.rock);
  g.restore();
}

// ---------- the S continent ----------
const LAND = S([[-60, -60], [300, -60], [520, 20], [588, 130], [528, 240], [560, 350], [690, 398], [860, 366], [1040, 386], [1200, 376], [1350, 345], [1500, 372], [1660, 362], [1820, 388], [1878, 480], [1838, 610], [1900, 760], [1980, 900], [1980, 1140], [1420, 1140], [1280, 1052], [1160, 960], [1150, 850], [1215, 752], [1120, 702], [980, 722], [830, 698], [690, 722], [600, 778], [612, 862], [700, 955], [668, 1045], [560, 1140], [-60, 1140], [-60, 900], [40, 790], [52, 690], [18, 600], [34, 470], [-60, 380]], 9);
const coast = rough(LAND, 3, 9);
// shallows and foam
for (const [w, c] of [[74, alpha(C.teal3, .5)], [44, alpha(C.tealL, .75)], [22, C.sand]]) { line([...coast, coast[0]], c, w); dryEdge(poly(coast), c.startsWith('#') ? c : C.tealL, w * .12); }
line([...coast, coast[0]], alpha(C.cream, .85), 34, [3, 0]);
line([...coast, coast[0]], C.tealL, 30);
line([...coast, coast[0]], C.sand, 18);
// low cliffs along south facing shores
g.save(); g.translate(0, 13); flat(coast, C.wood); g.restore();
g.save(); g.translate(0, 7); flat(coast, C.ochre2); g.restore();
for (let i = 0; i < coast.length; i += 2) { const [x, y] = coast[i]; line([[x - R(6, 14), y + R(-14, 22)], [x + R(6, 14), y + R(-14, 22)]], alpha(pick([C.cream, C.tealL, C.teal3]), R(.3, .7)), R(1.2, 2.6)); }
const land = paint(coast, C.sage, { edge: 3, tex: 0 });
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
road([[300, 300], [370, 352], [350, 420], [430, 470], [470, 520], [520, 560]]);
road([[520, 560], [600, 590], [690, 570], [780, 600], [890, 610], [990, 590], [1100, 560], [1200, 590], [1300, 580], [1390, 600], [1470, 640]]);
road([[1470, 640], [1520, 690], [1490, 750], [1530, 790], [1500, 850]], 8);
road([[430, 470], [340, 560], [240, 620], [250, 700], [220, 760], [290, 820], [380, 850], [500, 870], [590, 880]], 8);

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
for (let x = -10; x < 570; x += R(19, 30)) spruce(x, 182 + R(-6, 14) + (x > 420 ? 22 : 0), R(24, 42), rnd() < .75);
// fjord water
{ const f = S([[640, 150], [520, 208], [400, 208], [300, 232], [190, 226], [92, 262], [112, 296], [210, 280], [300, 292], [420, 268], [520, 284], [640, 270]]);
  paint(rough(f, 2.5), C.snowS, { edge: 3 }); g.save(); g.translate(2, 6); paint(rough(f, 2), C.teal2, { edge: 1.4, tex: .3 }); g.restore();
  for (let i = 0; i < 30; i++) { const x = R(140, 540), y = R(240, 266); line([[x, y], [x + R(10, 24), y]], alpha(C.tealL, .8), 1.8); } }
for (const [x, y, r] of [[560, 236, 15], [520, 262, 8], [142, 268, 9], [590, 170, 11], [575, 300, 12]]) { paint(blob(x, y + 4, r * 1.2, r * .5, .25, 7), C.snowS, { edge: 1 }); paint(blob(x, y, r, r * .4, .3, 6), C.snow, { edge: 1 }); }
longship(372, 256, .78, false); longship(486, 250, .55, true, C.plum);
pier(232, 298, 248, 262, 12);
for (const [x, y, w, f] of [[96, 224, 56, false], [190, 206, 44, true], [296, 212, 84, false], [424, 192, 46, true]]) put(y, () => longhouse(x, y, w, f));
for (const [x, y, w, f] of [[62, 350, 66, false], [180, 336, 76, true], [330, 340, 64, false], [440, 326, 56, true]]) put(y, () => longhouse(x, y, w, f));
for (const [x, y, h] of [[18, 236, 46], [146, 214, 40], [246, 206, 34], [362, 202, 38], [492, 196, 36], [16, 340, 58], [114, 362, 46], [256, 352, 52], [386, 366, 44], [492, 350, 58], [524, 328, 42], [8, 388, 50]]) put(y, () => spruce(x, y, h));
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
windmill(728, 194, .92, .35); cottage(786, 202, 36, { roof: C.coral }); cottage(752, 212, 28, { roof: C.teal2 }); roundTree(690, 196, 13); roundTree(818, 196, 10);
windmill(884, 126, .8, .9); cottage(932, 118, 40, { roof: C.plum, dormer: true }); cottage(984, 126, 34, { roof: C.coral }); cottage(1022, 138, 28, { roof: C.teal2 }); cottage(950, 146, 30, { roof: C.coral2 }); roundTree(1042, 122, 11); roundTree(864, 140, 9, C.green); bush(914, 144, 7);
cottage(1106, 204, 38, { roof: C.teal2 }); cottage(1158, 214, 40, { roof: C.coral, dormer: true }); roundTree(1202, 206, 15, C.moss); roundTree(1068, 208, 10, C.green);
cottage(938, 272, 34, { roof: C.plum }); roundTree(984, 272, 12); bush(906, 274, 8); 
for (const [x, y] of [[960, 156], [766, 220], [1132, 222], [908, 282], [968, 146]]) person(x, y);
airship(1262, 172, .82); balloon(656, 172, .92);
for (const [x, y, s] of [[834, 62, .8], [858, 74, .6], [1068, 80, .7]]) gull(x, y, s);
cloud(828, 330, 110, C.cream, .9); cloud(1078, 326, 130, C.cream, .9);

// ========== RED DUST ==========
{
  const cx = 1660, cy = 176, r = 138;
  const gr = g.createRadialGradient(cx, cy, r * .9, cx, cy, r * 1.3); gr.addColorStop(0, 'rgba(232,130,90,.55)'); gr.addColorStop(1, 'rgba(232,130,90,0)'); dot(cx, cy, r * 1.3, gr);
  const pl = blob(cx, cy, r, r, .012, 24);
  paint(pl, '#c8623f', { edge: 2.4, tex: .26 });
  g.save(); g.clip(poly(pl));
  paint(blob(cx - 36, cy - 50, 120, 90, .1), '#d9774a', { edge: 6 });
  g.globalCompositeOperation = 'multiply';
  paint(S([[cx + r, cy - 90], [cx + 80, cy - 10], [cx + 60, cy + 80], [cx - 20, cy + 130], [cx - 100, cy + 120], [cx, cy + 170], [cx + r + 20, cy + 60]]), alpha(C.plum, .55), { edge: 10, tex: 0 });
  g.globalCompositeOperation = 'source-over';
  for (const [dx, dy, a] of [[-100, -30, 14], [88, 44, 12], [-20, 106, 17], [40, -106, 10], [-70, 76, 9], [112, -34, 8], [-58, -88, 7]]) { dot(cx + dx, cy + dy, a, '#94412f', a * .5); dot(cx + dx, cy + dy + a * .12, a * .76, '#b45438', a * .32); g.strokeStyle = '#e79263'; g.lineWidth = 1.8; g.beginPath(); g.ellipse(cx + dx, cy + dy, a, a * .5, 0, 0, Math.PI); g.stroke(); }
  for (let i = 0; i < 90; i++) { const a = R(0, TAU), q = Math.sqrt(rnd()) * r; dot(cx + Math.cos(a) * q, cy + Math.sin(a) * q, R(1, 2.4), pick(['#94412f', '#e79263', '#a84a35']), 1.4); }
  line(spline([[cx - 140, cy + 30], [cx - 70, cy + 18], [cx - 10, cy + 34], [cx + 50, cy + 16], [cx + 30, cy - 30], [cx - 6, cy - 56]], false), alpha(C.gold, .8), 7);
  g.restore();
  tube([[cx - 58, cy - 36], [cx - 16, cy - 50], [cx + 6, cy - 46]]); tube([[cx - 12, cy - 52], [cx + 30, cy - 70], [cx + 58, cy - 46]]);
  dome(cx - 12, cy - 40, 34); dome(cx - 74, cy - 26, 23); dome(cx + 68, cy - 34, 24); dome(cx + 22, cy - 80, 17);
  habModule(cx - 66, cy + 20, 58); habModule(cx + 80, cy + 8, 50);
  solar(cx - 18, cy + 62, 4); solar(cx - 34, cy + 86, 4);
  rover(cx - 74, cy + 58);
  astronaut(cx + 18, cy + 8); astronaut(cx - 102, cy + 48, .85); astronaut(cx + 76, cy + 52, .9);
  line([[cx - 58, cy - 92], [cx - 58, cy - 66]], C.cream, 2); dot(cx - 58, cy - 96, 11, C.cream, 6); line([[cx - 58, cy - 96], [cx - 52, cy - 107]], C.cream2, 1.4);
}

// ========== LANTERN VALLEY ==========
// green hills with rice terraces
paddyHill(118, 520, 104, 100); paddyHill(522, 686, 92, 76);
for (const [cx, cy, rx] of [[118, 522, 100], [522, 688, 88]]) for (let t = -1; t <= 1; t += .2) bush(cx + t * rx, cy + 14 - t * t * 8 + R(-3, 3), R(6, 10), pick([C.moss, C.green, '#8c9a48']));
{ // canal
  const c = spline([[388, 388], [366, 440], [404, 500], [394, 560], [348, 606], [380, 662], [350, 708], [322, 752], [312, 800], [320, 850], [330, 874]], false, 14);
  line(c, C.cream2, 46); line(c, C.rock, 38); line(c, C.teal2, 30); line(c.map(([x, y]) => [x - 5, y]), alpha(C.tealL, .8), 3, [14, 18]);
}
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
for (const [x, y] of [[132, 500], [96, 476], [540, 668]]) put(560, () => { person(x, y, C.teal2); flat([[x - 7, y - 16], [x, y - 22], [x + 7, y - 16]], C.gold); });
for (const [x, y, r] of [[222, 440, 17], [352, 470, 14], [430, 430, 18], [566, 448, 15], [40, 580, 18], [144, 590, 13], [330, 560, 12], [430, 586, 16], [565, 572, 17], [46, 690, 19], [160, 698, 16], [420, 688, 14], [252, 500, 10]]) put(y, () => blossom(x, y, r));
put(430, () => bamboo(490, 420, 40)); put(712, () => bamboo(236, 706, 34));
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
put(452, () => cottage(1052, 442, 64, { wall: C.coral2, roof: C.ochre2, h: 30, doorx: .42 }));
for (const [x1, y1, x2, y2] of [[636, 512, 752, 490], [654, 708, 790, 696], [1090, 700, 1212, 692], [1084, 396, 1186, 410]]) for (let t = 0; t <= 1; t += .085) { const x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t; put(y, () => bush(x, y, R(5, 8), pick([C.moss, C.green, '#8c9a48']))); }
for (const [x, y] of [[716, 650], [740, 678], [1130, 652], [1160, 676], [690, 470]]) put(y, () => haystack(x, y, 6));
for (const [x, y, w] of [[702, 548, 60], [790, 496, 44], [852, 448, 40], [1024, 476, 46], [1108, 540, 64], [794, 574, 46], [1040, 572, 40], [894, 672, 50], [990, 660, 62], [1156, 582, 36]]) put(y, () => { if (x === 702 || x === 990 || x === 1108) thatch(x + (x === 990 ? -34 : 33), y - 5, w * .55); thatch(x, y, w); });
put(520, () => { paint(blob(700, 448, 32, 13, .12, 9), C.cream2, {}); paint(blob(700, 450, 27, 10, .12, 9), C.teal3, {}); for (const [a, b] of [[690, 448], [708, 452]]) { dot(a, b, 4, C.cream, 2.6); dot(a + 3.5, b - 3, 2, C.cream); dot(a + 6, b - 3, 1.2, C.coral); } });
for (const [x, y, r] of [[622, 470, 17], [780, 436, 15], [982, 430, 16], [1010, 424, 12], [1194, 522, 18], [1222, 632, 16], [620, 574, 15], [746, 588, 11], [1074, 660, 12], [914, 428, 13]]) put(y, () => roundTree(x, y, r, pick([C.moss, '#8c9a48', C.green])));
put(588, () => well(864, 586)); put(504, () => haystack(760, 500, 13)); put(694, () => haystack(1052, 690, 12)); put(694, () => haystack(1076, 700, 9));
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
for (const [x, y, w, h, o] of [[1334, 484, 54, 36, { up: .14 }], [1398, 452, 46, 30, { dome: true }], [1446, 430, 40, 40, { c: '#dfae7c', dome: true }], [1656, 448, 58, 34, { up: -.16, awn: true }], [1724, 490, 48, 40, { dome: true }], [1770, 548, 52, 32, { up: .18 }], [1702, 584, 60, 36, { awn: true }], [1330, 590, 52, 34, {}], [1400, 626, 46, 30, { dome: true }]]) put(y, () => mudHouse(x, y, w, h, o));
for (const [x, y, h, l] of [[1426, 512, 72, -12], [1454, 484, 58, 8], [1522, 478, 66, -10], [1586, 482, 56, 10], [1640, 508, 78, 16], [1668, 560, 60, -6], [1420, 566, 66, -16], [1520, 604, 56, 8], [1300, 540, 52, -8], [1788, 476, 62, 10], [1812, 596, 54, 12], [1372, 536, 46, 6]]) put(y, () => palm(x, y, h, l));
for (const [x, y, s] of [[1366, 488, 1], [1378, 492, .75], [1686, 452, .9], [1738, 590, 1], [1752, 592, .8], [1362, 594, .9]]) put(y, () => pot(x, y, s));
for (const [x, y] of [[1330, 530], [1748, 626], [1340, 440]]) put(y, () => { rect(x - 22, y - 14, 44, 22, C.wood, {}); for (let i = 0; i < 4; i++) { rect(x - 19 + i * 10, y - 11, 8, 16, C.green, { tex: .3 }); for (let j = 0; j < 3; j++) dot(x - 15 + i * 10, y - 8 + j * 5, 1.8, C.sage); } });
for (const [x, y, c] of [[1696, 626, C.coral], [1480, 452, C.teal2]]) put(y, () => { line([[x - 20, y - 22], [x + 20, y - 20]], C.wood2, 1.6); for (const k of [-20, 20]) line([[x + k, y - 22], [x + k, y]], C.wood2, 2); rect(x - 15, y - 21, 13, 18, c); rect(x + 2, y - 20, 13, 16, C.ochre); line([[x - 15, y - 13], [x - 2, y - 13]], C.cream, 2); line([[x + 2, y - 12], [x + 15, y - 12]], C.plum, 2); });
for (const [x, y, s, r] of [[1470, 682, .95, C.coral], [1556, 670, .9, C.teal], [1638, 656, .82, C.plum]]) put(y, () => camel(x, y, s, false, r));
for (const [x, y] of [[1510, 674], [1372, 640], [1610, 594], [1686, 500], [1474, 582], [1346, 500]]) put(y, () => person(x, y, pick([C.cream, C.teal2, C.coral, C.plum])));
flush();

// ========== PORCHLIGHT BAY ==========
{ const cove = S([[690, 850], [520, 862], [420, 846], [320, 860], [262, 910], [292, 966], [390, 984], [500, 972], [560, 1000], [600, 990], [640, 940], [700, 920]]);
  const c2 = rough(cove, 2);
  line([...c2, c2[0]], C.ochre2, 34); line([...c2, c2[0]], C.sand, 26); line([...c2, c2[0]], C.rock, 12);
  paint(c2, C.teal, { edge: 2, tex: .25 });
  g.save(); g.clip(poly(c2)); g.translate(0, 9); line([...c2, c2[0]], alpha(C.teal3, .8), 26); line([...c2, c2[0]], alpha(C.tealL, .9), 9); g.restore();
  for (let i = 0; i < 60; i++) { const x = R(280, 660), y = R(862, 978); line([[x, y], [x + R(8, 20), y]], alpha(pick([C.tealL, C.cream, C.gold, C.coral]), .65), 1.7); }
}
road([[250, 700], [200, 770], [215, 850], [215, 930], [260, 990], [360, 1010], [470, 1000], [540, 1030]], 8);
road([[215, 850], [320, 836], [450, 826], [560, 836], [600, 828]], 8);
{ const bx = 313, by = 834; paint([[bx - 30, by + 8], [bx - 22, by - 8], [bx, by - 13], [bx + 22, by - 8], [bx + 30, by + 8], [bx + 14, by + 8], [bx + 9, by - 1], [bx, by - 3], [bx - 9, by - 1], [bx - 14, by + 8]], '#b7a9a2', {}); line(spline([[bx - 28, by - 2], [bx - 16, by - 15], [bx, by - 19], [bx + 16, by - 15], [bx + 28, by - 2]], false), C.cream2, 4); }
pier(352, 878, 420, 896, 11); pier(462, 972, 470, 924, 11); pier(596, 860, 700, 842, 12);
sailboat(462, 908, .72, false, C.coral); sailboat(530, 930, .85, true, C.teal2); sailboat(360, 950, .55, false, C.ochre); sailboat(712, 806, .72, false, C.teal2); sailboat(744, 908, .9, true);
const bayH = (x, y, w, wall, roof, extra = {}) => put(y, () => { if (extra.wing) cottage(x + w * .58 * extra.wing, y - 3, w * .56, { wall: dim(wall, .12), roof, doorx: .42, h: w * .34 }); cottage(x, y, w, { wall, roof, ...extra }); });
// back row on the hill, then the quay front of tall narrow houses
bayH(110, 794, 48, C.tealL, C.plum, { wing: -1 }); bayH(196, 770, 40, C.cream, C.coral2); bayH(254, 786, 54, C.gold, C.teal2, { dormer: true });
bayH(364, 816, 38, C.coral, C.navy, { h: 34 }); bayH(404, 806, 36, C.cream, C.teal2, { h: 42 }); bayH(442, 812, 40, C.gold, C.coral2, { h: 30 }); bayH(484, 804, 36, C.teal3, C.plum, { h: 40 }); bayH(526, 816, 40, C.pink, C.teal2, { h: 32, dormer: true });
bayH(108, 884, 54, C.coral, C.teal2, { dormer: true }); bayH(170, 920, 42, C.cream, C.plum); bayH(122, 990, 56, C.pink, C.coral2, { wing: 1 });
bayH(268, 1044, 48, C.gold, C.navy, { dormer: true }); bayH(346, 1050, 42, C.tealL, C.coral); bayH(432, 1046, 54, C.cream, C.teal2, { wing: -1 }); bayH(36, 862, 40, C.gold, C.coral);
for (const [x, y, r] of [[60, 778, 18], [34, 930, 20], [60, 1010, 15], [190, 1046, 17], [40, 1062, 18], [236, 824, 10], [152, 840, 13], [570, 782, 13], [516, 1052, 14], [200, 966, 12], [74, 1050, 14], [160, 750, 11], [236, 748, 9]]) put(y, () => roundTree(x, y, r, pick([C.moss, C.green, '#8c9a48'])));
for (const [x, y] of [[180, 1018], [70, 926], [310, 1016]]) put(y, () => { wattle([[x - 18, y], [x + 16, y + 3]]); flowers(x - 16, y - 10, 30, 8, [C.coral, C.cream, C.plum], 12); });
put(990, () => garden(40, 946, 46, 26)); put(880, () => garden(160, 848, 34, 22));
// quay stalls, nets, barrels, people
function stall(x, y, c) { shadow(x, y, 14); line([[x - 11, y], [x - 11, y - 20]], C.wood2, 1.8); line([[x + 11, y], [x + 11, y - 20]], C.wood2, 1.8); rect(x - 13, y - 10, 26, 8, C.wood); paint([[x - 16, y - 18], [x - 11, y - 28], [x + 11, y - 28], [x + 16, y - 18]], c, {}); for (const k of [-7, 3]) line([[x + k, y - 27], [x + k * 1.4, y - 19]], C.cream, 3); for (let i = -9; i <= 9; i += 4.5) dot(x + i, y - 11, 2.2, pick([C.coral, C.gold, C.sage])); }
put(848, () => stall(250, 850, C.coral)); put(856, () => stall(286, 846, C.teal2)); put(1012, () => stall(418, 1006, C.plum));
for (const [x, y] of [[548, 848], [560, 854], [604, 870], [330, 1004]]) put(y, () => { shadow(x, y, 6); rect(x - 5, y - 11, 10, 11, C.wood); line([[x - 5, y - 8], [x + 5, y - 8]], C.wood2, 1.4); line([[x - 5, y - 3], [x + 5, y - 3]], C.wood2, 1.4); });
for (const [x, y] of [[234, 854], [268, 856], [330, 846], [408, 836], [500, 838], [216, 940], [244, 988], [400, 1004], [470, 1000], [640, 850], [660, 964], [344, 886]]) put(y, () => person(x, y));
flush();
paint(S([[662, 1000], [690, 980], [730, 996], [700, 1018]]), C.rock2, { edge: 1 });
lighthouse(682, 1006, 128);
for (const [x, y, s] of [[706, 758, .9], [738, 772, .65], [536, 748, .7], [756, 1040, 1], [50, 738, .7], [452, 872, .6]]) gull(x, y, s);

// ========== KELP HOLLOW (southern bay, seen through clear water) ==========
{ const hole = S([[772, 832], [850, 764], [968, 752], [1070, 772], [1140, 846], [1132, 942], [1190, 1022], [1150, 1100], [960, 1110], [790, 1096], [736, 1010], [792, 944]]);
  paint(rough(hole, 7, 10), '#57b3a4', { edge: 12, tex: .2 });
  paint(rough(S([[806, 852], [872, 796], [976, 786], [1064, 804], [1110, 866], [1104, 950], [1150, 1024], [1100, 1070], [960, 1080], [820, 1064], [778, 1008], [826, 936]]), 7, 10), '#2b8a88', { edge: 14, tex: .2 });
  g.save(); g.globalCompositeOperation = 'screen'; for (let i = 0; i < 9; i++) { const x = 790 + i * 40 + R(-10, 10); flat([[x, 760], [x + R(10, 24), 760], [x - 40, 1080], [x - 76, 1080]], 'rgba(190,240,200,.07)'); } g.restore();
  for (let i = 0; i < 70; i++) { const x = R(790, 1130), y = R(790, 1070); line([[x, y], [x + 7, y - 3], [x + 15, y]], alpha(C.tealL, .5), 1.4); }
  for (const [x, y, r] of [[790, 1054, 26], [840, 1076, 34], [1110, 1068, 32], [1060, 1082, 26], [960, 1084, 30], [784, 870, 18], [1126, 900, 20]]) oval(x, y, r * 1.2, r * .55, pick([C.plum, C.rock2, C.teal2]), { irr: .2 });
}
for (const [x, y, h] of [[774, 1000, 110], [794, 960, 80], [760, 1040, 90], [1128, 1000, 120], [1148, 940, 90], [1108, 920, 70], [800, 850, 60], [1106, 852, 74], [1166, 1056, 100], [908, 1074, 56], [1010, 1078, 64]]) kelp(x, y, h, pick([C.green, C.moss, '#7d8a3c']));
tube([[872, 876], [920, 856], [952, 858]]); tube([[988, 858], [1030, 874], [1058, 886]]); tube([[862, 912], [870, 960], [894, 984]]); tube([[1064, 920], [1056, 964], [1032, 990]]); tube([[920, 1006], [960, 1020], [1004, 1008]]);
tube([[966, 892], [958, 930]]); tube([[884, 908], [936, 940]]); tube([[1038, 916], [988, 942]]);
bubble(962, 946, 34, C.gold, 'garden'); bubble(966, 846, 50, C.coral, 'tower'); bubble(848, 890, 42, C.plum); bubble(1076, 902, 42, C.ochre, 'pair'); bubble(898, 1004, 42, C.teal, 'pair'); bubble(1030, 998, 37, C.coral2);
function diver(x, y, s, flip) { at(x, y, s, () => { line([[-8, 0], [-19, -4]], C.navy, 3.4); line([[-8, 1], [-19, 6]], C.navy, 3.4); flat([[-19, -7], [-28, -6], [-20, -2]], C.coral); flat([[-19, 4], [-28, 10], [-18, 9]], C.coral); line([[-8, 0], [6, -1]], C.navy, 7); line([[2, 0], [12, 6]], C.navy, 2.8); rect(-7, -8, 12, 4, C.gold, { tex: 0 }); dot(10, -3, 5, '#e8b490'); dot(12, -3, 3, C.tealL); for (let i = 0; i < 3; i++) dot(14 + i * 4, -11 - i * 6, 1.4 + i * .5, alpha(C.cream, .85)); }, flip); }
diver(820, 952, .9, false); diver(1100, 978, .8, true);
for (const [x, y, s, c] of [[804, 1040, 1.2, C.coral], [836, 1052, .9, C.pink], [1094, 1038, 1.3, C.coral], [1066, 1054, .9, C.gold], [960, 1070, 1, C.pink], [790, 918, .8, C.gold], [1130, 874, .8, C.pink], [868, 1064, .7, C.coral2]]) coral(x, y, s, c);
for (const [x, y, r, c] of [[768, 1068, 17, C.ochre], [974, 1076, 14, C.pink], [1126, 1060, 18, C.plum], [1046, 1076, 10, C.ochre]]) brain(x, y, r, c);
for (const [x, y, s, c, f] of [[806, 802, 1, C.coral, false], [826, 814, .75, C.coral, false], [794, 820, .65, C.coral, false], [1056, 794, .9, C.gold, true], [1078, 806, .7, C.gold, true], [968, 934, .8, C.cream2, false], [944, 946, .6, C.cream2, false], [860, 1032, .8, C.gold, false], [1124, 964, .85, C.coral, true]]) fish(x, y, s, c, f);
turtle(958, 772, .9, false);
for (let i = 0; i < 40; i++) { const x = R(770, 1140), y = R(780, 1060), r = R(1.2, 3); g.strokeStyle = alpha(C.cream, .75); g.lineWidth = 1; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); }

// ========== WILDWOOD ==========
{ const s = spline([[1452, 708], [1420, 760], [1468, 812], [1452, 870], [1508, 924], [1496, 992], [1548, 1100]], false, 14);
  line(s, C.sage, 50); line(s, C.rock2, 38); line(s, C.teal, 29); line(s.map(([x, y]) => [x - 5, y]), alpha(C.tealL, .9), 3, [12, 16]); line(s.map(([x, y]) => [x + 6, y]), alpha(C.cream, .6), 1.6, [6, 22]);
  for (let i = 4; i < s.length; i += 5) { const [x, y] = s[i]; oval(x + (i % 2 ? 19 : -19), y, R(4, 9), R(3, 5), pick([C.rock, '#a89d9a']), {}); } }
for (const [x, y, r] of [[1436, 706, 13], [1470, 702, 11], [1454, 694, 14]]) { oval(x, y, r, r * .65, C.rock, { irr: .22 }); oval(x - 2, y - r * .35, r * .65, r * .3, C.moss, { irr: .2 }); }
for (let i = -2; i <= 2; i++) line([[1453 + i * 4, 700], [1451 + i * 5, 716]], C.cream, 1.8);
for (const [x, y] of [[1430, 722], [1478, 718]]) fern(x, y, .8);
// sunlit clearing
paint(blob(1610, 930, 130, 62, .14, 12), '#7f9a55', { edge: 9 }); paint(blob(1320, 950, 110, 52, .16, 11), '#6f8f52', { edge: 8 });
for (let i = 0; i < 90; i++) tuft(R(1510, 1710), R(890, 975), pick([C.sage, C.lime]));
flowers(1540, 955, 150, 30, [C.cream, C.pink, C.gold], 30); flowers(1270, 980, 100, 20, [C.cream, C.coral], 16);
for (const [x, y, s, t] of [[1216, 846, .84, C.green], [1346, 814, .72, '#4e7a45'], [1570, 830, .9, '#456f48'], [1726, 850, 1.12, C.green], [1866, 812, .8, '#4e7a45'], [1850, 1014, 1.05, '#456f48'], [1752, 1074, .8, C.green], [1202, 1020, .74, '#4e7a45']]) put(y, () => giantTree(x, y, s, t));
for (const [x, y, h] of [[1150, 800, 50], [1280, 750, 44], [1502, 752, 52], [1642, 746, 46], [1668, 770, 60], [1810, 744, 52], [1900, 900, 70], [1284, 1074, 62], [1388, 1080, 54], [1660, 1070, 58]]) put(y, () => spruce(x, y, h, false, C.green2));
for (const [x, y, s] of [[1160, 890, 1], [1272, 858, .8], [1390, 862, .9], [1630, 866, 1], [1800, 920, 1.1], [1690, 1000, .9], [1356, 1042, 1], [1560, 1040, 1.1], [1430, 940, .7], [1880, 1062, .9]]) put(y, () => fern(x, y, s, pick([C.sage, C.moss])));
for (const [x, y, s] of [[1300, 888, 1], [1312, 894, .7], [1656, 1012, 1.1], [1670, 1018, .75], [1810, 878, .9]]) put(y, () => mushroom(x, y, s));
put(924, () => deer(1596, 924, 1.15, false)); put(942, () => deer(1668, 946, .82, true, false));
put(968, () => bear(1330, 962, 1.08, false));
put(1032, () => fox(1614, 1022, 1.05, false));
put(985, () => rabbit(1556, 978, 1.05, false)); put(1045, () => rabbit(1252, 1040, .9, true));
flush();
// owl on a low branch of the western giant
line([[1232, 782], [1270, 776], [1300, 782]], C.wood2, 7); owl(1290, 779, 1.15);
for (const [x, y] of [[1530, 790], [1580, 890], [1390, 920], [1640, 800], [1300, 830], [1720, 930]]) { g.save(); g.globalCompositeOperation = 'screen'; dot(x, y, 7, 'rgba(255,220,120,.25)'); g.restore(); dot(x, y, 1.8, C.glow); }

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
islet(636, 244, 20); islet(1294, 318, 18); islet(1310, 24, 16); islet(728, 738, 12); islet(1100, 736, 10);
palm(1294, 318, 34, 6); spruce(636, 241, 28, true);
longship(640, 58, .46, false, C.coral); sailboat(1330, 270, .72, true); 
function whale(x, y, s) { at(x, y, s, () => { shape('M-40 4 C-36 -18 16 -24 34 -4 C44 -2 46 -12 44 -18 C50 -14 52 -14 58 -20 C58 -10 52 0 42 6 C24 14 -20 16 -40 4Z', C.navy, [-40, -22, 100, 36], { n: 40 }); shape('M-40 4 C-20 16 24 14 42 6 C20 8 -16 8 -40 4Z', C.tealL, [-40, 0, 84, 16], { n: 6 }); dot(-24, -2, 1.8, C.cream); line([[-22, -18], [-24, -30], [-32, -34]], C.cream, 2.2); line([[-24, -30], [-16, -35]], C.cream, 2.2); line([[-52, 10], [58, 10]], alpha(C.cream, .7), 2, [14, 6]); }); }
whale(1240, 66, .75);
for (const [x, y] of [[600, 40], [1180, 30], [1300, 250], [640, 350], [1180, 340], [760, 748]]) for (let i = 0; i < 3; i++) { const px = x + R(-30, 30), py = y + i * 9; line([[px - 10, py], [px - 3, py - 4], [px + 5, py]], alpha(C.cream, .7), 1.8); }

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
