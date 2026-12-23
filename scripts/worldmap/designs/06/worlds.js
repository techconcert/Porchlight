const LAND = {};
function defineLand() {
  LAND.frost = bounds(coast([[62,252],[104,206],[170,192],[262,172],[360,190],[470,180],[548,206],[612,240],[606,298],[566,330],[508,318],[462,292],[430,262],[400,266],[430,312],[418,352],[446,392],[404,420],[318,412],[262,432],[180,406],[132,414],[70,372],[88,330],[52,298]], 4)); LAND.frost.o = { top: '#ffffff', base: '#e6f0fc', low: '#cddcf4', spot: '#f8fbff', rock: '#8d93b4', shade: '#5a6ea8', depth: 22 };
  LAND.hearth = bounds(coast([[58,534],[104,480],[190,468],[262,436],[360,452],[440,444],[488,484],[556,514],[566,566],[520,590],[528,626],[446,664],[372,652],[300,676],[196,656],[134,662],[76,620],[40,582]], 4)); LAND.hearth.o = { top: '#c3e27a', base: '#8fca65', low: '#6bb460', spot: '#dbe282', rock: '#b58c68' };
  LAND.lantern = bounds(coast([[80,796],[134,748],[232,748],[300,712],[398,734],[478,728],[566,796],[558,840],[598,890],[562,952],[482,960],[408,1014],[306,1000],[236,1032],[148,980],[92,956],[96,904],[52,860]], 4)); LAND.lantern.o = { top: '#b4e27e', base: '#7cc870', low: '#56ae74', spot: '#c9e890', rock: '#a98a72' };
  LAND.palm = bounds(coast([[1308,496],[1348,432],[1440,424],[1500,388],[1600,406],[1688,394],[1762,428],[1840,434],[1884,498],[1850,540],[1872,596],[1794,634],[1716,628],[1650,668],[1548,648],[1470,658],[1412,618],[1336,592],[1352,540]], 4)); LAND.palm.o = { top: '#ffe6a6', base: '#f7d28a', low: '#edbc77', spot: '#fff0bd', rock: '#c8905f', shade: '#b9684c', depth: 18 };
  LAND.wild = bounds(coast([[1296,856],[1326,780],[1420,764],[1480,712],[1590,724],[1668,698],[1746,728],[1836,740],[1888,812],[1866,864],[1898,926],[1822,990],[1726,1000],[1652,1048],[1546,1020],[1452,1036],[1380,972],[1310,948],[1324,900]], 4)); LAND.wild.o = { top: '#8fd072', base: '#54a866', low: '#2f8260', spot: '#b4de74', rock: '#8e765f', shade: '#173f52', depth: 24 };
  LAND.bay = bounds(coast([[636,896],[668,842],[730,842],[790,798],[850,812],[892,838],[890,892],[938,926],[1018,930],[1072,896],[1080,832],[1134,798],[1190,820],[1250,838],[1236,884],[1268,936],[1206,972],[1188,1020],[1096,1020],[1028,1056],[930,1038],[836,1058],[756,1018],[690,1012],[680,962],[632,940]], 4)); LAND.bay.o = { top: '#b9e37c', base: '#85c96a', low: '#5cae6c', spot: '#e2e38c', rock: '#b88f6c', depth: 18 };
}
// Each world: a ground (island) and a hand-placed, y-sorted list of things.
function sorted(list) { list.sort((a, b) => a[0] - b[0]).forEach((e) => e[1]()); }

// ---------------- FROSTFJORD ----------------
function longhouse(x, y, w = 62, s = 1) {
  const h = 15 * s, rh = 27 * s, L = x - w / 2, Rr = x + w / 2, T = y - h;
  shadow(x + 6, y, w * .62, 7, .25);
  poly([[L, y], [L + 2, T], [Rr - 2, T], [Rr, y]], lg(L, T, Rr, y, '#a9714f', '#7a4b3e'), INK);
  for (let k = L + 5; k < Rr - 2; k += 5.5) line([[k, T + 1], [k, y - 2]], 'rgba(60,30,40,0.5)', 1);
  door(x - w * .08, y, 8, 13, '#5b3338'); win(x + w * .22, T + 4, 6, 6, '#d9a86a', true); win(x - w * .32, T + 4, 6, 6, '#d9a86a', true);
  // bowed ridge roof
  const roofPath = () => { g.beginPath(); g.moveTo(L - 7, T + 3); g.quadraticCurveTo(L + 1, T - rh * .6, L + 4, T - rh); g.quadraticCurveTo(x, T - rh * .55, Rr - 4, T - rh); g.quadraticCurveTo(Rr - 1, T - rh * .6, Rr + 7, T + 3); g.quadraticCurveTo(x, T + 9, L - 7, T + 3); g.closePath(); };
  roofPath(); fill(lg(x, T - rh, x, T + 8, '#8a5946', '#5d3b3e'));
  clipped(roofPath, () => { for (let r = 0, yy = T - rh + 5; yy < T + 9; yy += 4.5, r++) for (let k = L - 8 + (r % 2) * 3; k < Rr + 8; k += 6) { g.beginPath(); g.arc(k, yy, 3.1, .2, Math.PI - .2); stroke('rgba(48,24,40,0.6)', .9); }
    g.beginPath(); g.moveTo(L - 10, T - rh); g.lineTo(Rr + 10, T - rh); g.lineTo(Rr + 10, T - rh * .42);
    for (let k = Rr + 10; k > L - 10; k -= 11) g.quadraticCurveTo(k - 5, T - rh * .42 + R(1, 11), k - 11, T - rh * .42 + R(-5, 1));
    g.closePath(); fill(lg(x, T - rh, x, T, '#ffffff', '#cfe0f7')); });
  roofPath(); stroke(INK, 1.1);
  g.beginPath(); g.moveTo(L + 4, T - rh); g.quadraticCurveTo(x, T - rh * .55, Rr - 4, T - rh); stroke('#fbfdff', 4);
  // crossed, curled gable beams
  for (const [ex, d] of [[L + 4, -1], [Rr - 4, 1]]) { curve(ex, T - rh + 3, ex + d * 9, T - rh - 2, ex + d * 5, T - rh - 9, '#5a3236', 2.8); curve(ex + d * 5, T - rh - 9, ex + d * 2, T - rh - 11, ex + d * 2, T - rh - 7, '#5a3236', 2); curve(ex - d * 2, T - rh + 2, ex - d * 2, T - rh - 3, ex - d * 6, T - rh - 5, '#5a3236', 1.8); }
  for (let i = 0; i < 3; i++) ell(x + 4 + i * 5, T - rh * .9 - i * 7, 3 + i * 1.4, 3 + i, `rgba(240,246,255,${.8 - i * .2})`);
}
function longship(x, y, s = 1, sail = true, flip = 1) {
  g.save(); g.translate(x, y); g.scale(s * flip, s);
  ell(2, 6, 42, 7, 'rgba(16,60,110,0.3)');
  if (sail) { line([[0, -2], [0, -48]], '#5b3a36', 2.6); g.beginPath(); g.moveTo(-18, -44); g.quadraticCurveTo(2, -47, 19, -44); g.quadraticCurveTo(27, -29, 18, -13); g.quadraticCurveTo(0, -9, -17, -13); g.quadraticCurveTo(-9, -29, -18, -44); fill('#f6ead2');
    clipped(() => { g.beginPath(); g.moveTo(-18, -44); g.quadraticCurveTo(2, -47, 19, -44); g.quadraticCurveTo(27, -29, 18, -13); g.quadraticCurveTo(0, -9, -17, -13); g.quadraticCurveTo(-9, -29, -18, -44); }, () => { for (let k = -17; k < 26; k += 12) rrect(k, -52, 6, 46, 0, '#d2483f'); rrect(-30, -52, 34, 46, 0, 'rgba(255,255,255,0.18)'); });
    stroke(INK, .9); line([[-20, -44], [21, -44]], '#5b3a36', 2.4); poly([[0, -48], [10, -51], [0, -54]], '#d2483f'); }
  g.beginPath(); g.moveTo(-36, -8); g.quadraticCurveTo(-30, 8, 0, 8); g.quadraticCurveTo(30, 8, 36, -8); g.quadraticCurveTo(20, -1, 0, -1); g.quadraticCurveTo(-20, -1, -36, -8); fill(lg(0, -4, 0, 8, '#a56a45', '#5e3638')); stroke(INK, 1);
  curve(-30, 2, 0, 9, 30, 2, '#cf9560', 1.2);
  curve(34, -6, 41, -14, 36, -22, '#6e4038', 3.4); ell(34, -23, 3.6, 2.8, '#6e4038'); ell(33, -23.5, .8, .8, '#ffd66b'); curve(-34, -6, -42, -16, -34, -19, '#6e4038', 3);
  for (let k = -20; k <= 20; k += 8) { ell(k, -.5, 3.8, 3.8, (k / 8) % 2 ? '#e9b84a' : '#4d86a8', 0, INK, .7); ell(k, -.5, 1.2, 1.2, '#eee'); line([[k, 6], [k - 5, 14]], '#8a5a43', 1.2); }
  g.restore();
}
function jetty(x, y, len, dx = 0) {
  const x1 = x + dx, y1 = y + len, at = (t, o) => [x + (x1 - x) * t + o, y + (y1 - y) * t];
  poly([at(0, -8), at(0, 8), at(1, 10), at(1, -10)].map(([a, b]) => [a + 3, b + 7]), 'rgba(16,60,110,0.28)');
  poly([at(0, -8), at(0, 8), at(1, 10), at(1, -10)], '#c99461', INK, .9);
  for (let k = 5; k < len; k += 5) { const t = k / len; line([at(t, -8 - 2 * t), at(t, 8 + 2 * t)], 'rgba(110,65,50,0.6)', 1); }
  for (const d of [-1, 1]) { const posts = [.04, .5, .98].map((t) => at(t, d * (8 + 2 * t))); posts.forEach(([a, b]) => { line([[a, b + 5], [a, b - 8]], '#6b4440', 3); ell(a, b - 8, 2, 1.3, '#d9a875'); }); curve(posts[0][0], posts[0][1] - 6, posts[1][0], posts[1][1] - 2, posts[1][0], posts[1][1] - 6, '#8a6a50', 1); curve(posts[1][0], posts[1][1] - 6, posts[2][0], posts[2][1] - 2, posts[2][0], posts[2][1] - 6, '#8a6a50', 1); }
}
function rack(x, y) { shadow(x, y, 18, 4); for (const d of [-16, 16]) { line([[x + d - 4, y], [x + d, y - 20]], '#6b463c', 2); line([[x + d + 4, y], [x + d, y - 20]], '#6b463c', 2); } line([[x - 18, y - 19], [x + 18, y - 19]], '#6b463c', 2.2); for (let k = -12; k <= 12; k += 6) { ell(x + k, y - 13, 1.9, 5.5, '#e2a873', 0, INK, .6); poly([[x + k - 2.4, y - 6], [x + k, y - 9], [x + k + 2.4, y - 6]], '#c98a5e'); } }
function mountain(x, y, w, h, snowy = true) {
  shadow(x + w * .1, y, w * .55, h * .08, .2);
  const px = x - w * .06, py = y - h;
  const left = [[x - w / 2, y], [x - w * .3, y - h * .42], [x - w * .19, y - h * .5], [px, py]], right = [[x + w * .1, y - h * .72], [x + w * .19, y - h * .7], [x + w * .34, y - h * .3], [x + w / 2, y]];
  poly([...left, ...right], lg(x - w / 2, py, x + w / 2, y, '#a9b6d6', '#7d88b4'));
  poly([[px, py], ...right, [x + w * .06, y], [x - w * .01, y - h * .45]], 'rgba(52,56,108,0.38)');
  if (snowy) { poly([[px, py], [x + w * .1, y - h * .72], [x + w * .19, y - h * .7], [x + w * .24, y - h * .56], [x + w * .12, y - h * .6], [x + w * .08, y - h * .46], [x, y - h * .62], [x - w * .09, y - h * .47], [x - w * .12, y - h * .62], [x - w * .24, y - h * .46], [x - w * .19, y - h * .5]], '#f7fbff');
    poly([[px, py], [x + w * .1, y - h * .72], [x + w * .19, y - h * .7], [x + w * .24, y - h * .56], [x + w * .12, y - h * .6], [x + w * .08, y - h * .46], [x, y - h * .62]], 'rgba(130,160,220,0.4)'); }
  path([...left, ...right], false); stroke(rgba('#3c3f70', .55), 1.2);
  for (const [dx, k] of [[-.26, .4], [-.08, .3], [.2, .38], [.33, .2]]) { const sx = x + dx * w, sy = y - h * k; poly([[sx, sy - h * .14], [sx + w * .09, sy + h * .2], [sx + w * .02, sy + h * .16]], 'rgba(56,60,112,0.34)'); line([[sx, sy - h * .14], [sx - w * .06, sy + h * .12]], 'rgba(222,232,255,0.6)', 1.4); }
  if (snowy) for (const [dx, k, l] of [[-.08, .56, .22], [.04, .66, .28], [.15, .6, .18]]) poly([[x + dx * w - 4, y - h * k], [x + dx * w + 5, y - h * k], [x + dx * w + 1 + w * .03, y - h * (k - l)]], 'rgba(244,249,255,0.9)');
  for (let i = 0; i < 9; i++) { const sx = x + R(-.3, .3) * w, sy = y - R(.08, .34) * h; line([[sx, sy], [sx + R(3, 9), sy + R(5, 12)]], 'rgba(60,64,115,0.3)', 1.4); }
}
function frostfjord() {
  const isl = LAND.frost;
  mountain(176, 262, 150, 108); mountain(468, 250, 130, 88); mountain(284, 240, 190, 134);
  fjord();
  speckle(isl, 90, (x, y) => ell(x, y, R(1, 2.2), R(.6, 1.2), rgba('#a9c1ea', .8)));
  road([[118, 340], [190, 352], [268, 356], [322, 372], [330, 392]], 8, '#cfd9ee');
  road([[190, 352], [200, 310], [250, 286]], 7, '#cfd9ee');
  const L = [];
  const add = (y, f) => L.push([y, f]);
  [[92, 292, .9], [112, 276, 1.05], [128, 296, .8], [378, 250, 1], [548, 278, 1], [568, 290, .75], [526, 262, .8], [98, 340, .9], [404, 236, .9], [422, 244, .7], [110, 366, .7]].forEach(([x, y, s]) => add(y, () => spruce(x, y, s)));
  [[170, 304, 66], [272, 292, 78], [146, 356, 56], [238, 340, 68], [500, 290, 52], [296, 398, 60]].forEach(([x, y, w]) => add(y, () => longhouse(x, y, w, w / 68)));
  [[322, 340, 30], [206, 392, 32], [110, 322, 28], [546, 302, 28]].forEach(([x, y, w]) => add(y, () => { cottage(x, y, { w, h: 17, rh: 27, gable: true, wall: '#94604a', roof: '#dbe6fa', style: 'snow', door: '#5b3338' }); curve(x, y - 45, x - 9, y - 49, x - 5, y - 57, '#5a3236', 2.6); curve(x, y - 45, x + 9, y - 49, x + 5, y - 57, '#5a3236', 2.6); }));
  add(378, () => rack(130, 382)); add(374, () => rack(196, 376));
  [[210, 358], [262, 362], [315, 350], [344, 388], [160, 368]].forEach(([x, y]) => add(y, () => person(x, y)));
  
  sorted(L);
  jetty(316, 402, 26, 6); jetty(510, 316, 34, -4);
}

// ---------------- HEARTHMOOR ----------------
function keep(x, y) {
  shadow(x + 10, y, 46, 9, .3);
  const stone = (L, T, w, h) => { rrect(L, T, w, h, 2, lg(L, T, L + w, T, '#e3dbd3', '#b9b0bd', '#8d86a2'), INK, 1); clipped(() => rrect(L, T, w, h, 2), () => { for (let r = 0, yy = T + 3; yy < T + h; yy += 6, r++) { line([[L, yy + 6], [L + w, yy + 6]], 'rgba(70,58,90,0.28)', .8); for (let k = L + (r % 2) * 5; k < L + w; k += 10) { line([[k, yy], [k, yy + 6]], 'rgba(70,58,90,0.28)', .8); if (rnd() < .2) rrect(k + 1, yy + 1, 8, 4, 1, 'rgba(255,248,230,0.35)'); } } }); };
  const merlons = (L, T, w, n) => { rrect(L - 3, T - 2, w + 6, 6, 1, '#c9c1c4', INK, .8); const s = (w + 6) / (n * 2 - 1); for (let i = 0; i < n; i++) stone(L - 3 + i * s * 2, T - 11, s, 10); };
  stone(x - 46, y - 52, 22, 52); merlons(x - 46, y - 52, 22, 3); stone(x + 24, y - 52, 22, 52); merlons(x + 24, y - 52, 22, 3);
  stone(x - 26, y - 86, 52, 86); merlons(x - 26, y - 86, 52, 4);
  door(x, y, 16, 22, '#6a4238'); for (const [a, b] of [[-12, -66], [12, -66], [-12, -46], [12, -46], [-35, -36], [35, -36]]) win(x + a, y + b, 5, 9, '#d8cfc4');
  line([[x, y - 97], [x, y - 126]], '#5a4350', 2); g.beginPath(); g.moveTo(x, y - 126); g.quadraticCurveTo(x + 14, y - 130, x + 28, y - 122); g.quadraticCurveTo(x + 14, y - 119, x, y - 114); fill('#d8473f'); stroke(INK, .8); ell(x + 9, y - 121, 2.6, 2.6, '#ffd35c');
}
function thatch(x, y, w = 42, gable = false) { cottage(x, y, { w, h: 22, rh: gable ? 22 : 24, gable, roof: pick(['#e6b047', '#d99d3c', '#efbf57']), style: 'thatch', hip: true, timber: true, wall: '#fbeccb', chimney: rnd() < .45, shutters: rnd() < .4 ? '#5f8b62' : null }); }
function sheep(x, y, f = 1) { shadow(x, y, 9, 3); for (const d of [-5, -2, 3, 6]) line([[x + d, y - 5], [x + d, y]], '#453a4c', 1.8); for (const [a, b, r] of [[-5, -8, 5], [0, -10, 6], [5, -8, 5], [0, -7, 6], [-2, -12, 3.6]]) ell(x + a, y + b, r, r * .85, '#fdf6e8', 0, 'rgba(120,100,120,0.35)', .7); ell(x + 9 * f, y - 10, 3.6, 4.2, '#4c3f50', .4 * f); ell(x + 6.6 * f, y - 12.5, 2.2, 1.2, '#4c3f50', -.5 * f); ell(x + 10 * f, y - 11, .7, .7, '#fff'); }
function strip(pts, base, row, kind) {
  poly(pts, base); clipped(() => path(pts), () => { const [a, b, c, d] = pts; for (let t = .06; t < 1; t += .11) { const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], q = [d[0] + (c[0] - d[0]) * t, d[1] + (c[1] - d[1]) * t]; line([p, q], row, 2.6); for (let u = .04; u < 1; u += .075) { const x = p[0] + (q[0] - p[0]) * u, y = p[1] + (q[1] - p[1]) * u; if (kind === 'wheat') { line([[x, y], [x + 1, y - 4]], '#ffe49a', 1.1); ell(x + 1, y - 4.5, 1.1, 1.8, '#f3b93e', .3); } else ell(x, y - 1.5, 2.3, 1.8, pick(['#5da54b', '#76bb52'])); } } });
  path(pts); stroke('rgba(110,75,60,0.5)', 1.2);
}
function haystack(x, y, s = 1) { shadow(x, y, 12 * s, 3.5); g.beginPath(); g.moveTo(x - 11 * s, y); g.quadraticCurveTo(x - 9 * s, y - 20 * s, x, y - 22 * s); g.quadraticCurveTo(x + 9 * s, y - 20 * s, x + 11 * s, y); g.closePath(); fill(lg(x - 11, y - 20, x + 11, y, '#ffdd78', '#c98a35')); stroke(INK, .8); for (let i = 0; i < 14; i++) { const px = x + R(-8, 8) * s; line([[px, y - R(2, 16) * s], [px + R(-1, 1), y - 1]], 'rgba(150,95,30,0.55)', .8); } }
function hearthmoor() {
  const isl = LAND.hearth;
  strip([[78, 548], [132, 520], [172, 556], [112, 590]], '#e9b84c', '#c08a35', 'wheat');
  strip([[116, 595], [176, 560], [214, 592], [156, 632]], '#a8744e', '#85583f', 'crop');
  strip([[424, 486], [478, 504], [454, 544], [398, 524]], '#f0c456', '#c99338', 'wheat');
  road([[210, 668], [232, 624], [288, 598], [300, 558], [380, 540], [462, 566], [560, 556]], 10);
  road([[288, 598], [218, 540], [228, 490]], 7);
  speckle(isl, 110, tuft('rgba(62,128,70,0.7)'));
  const L = [], add = (y, f) => L.push([y, f]);
  add(546, () => keep(326, 546));
  [[232, 522, 42, true], [186, 500, 40, false], [404, 588, 44, false], [240, 578, 40, false], [346, 612, 42, true], [268, 640, 46, false], [454, 586, 40, true], [262, 482, 36, false], [390, 500, 34, true]].forEach(([x, y, w, ga]) => add(y, () => thatch(x, y, w, ga)));
  [[104, 512, .9], [126, 494, 1.1], [150, 488, .85], [420, 468, 1], [446, 476, .8], [510, 540, .9], [72, 572, .7], [532, 556, .75], [376, 462, .9], [296, 466, .7]].forEach(([x, y, s]) => add(y, () => tree(x, y, s, pick(['#4f9e54', '#68ad4e', '#3f9160']))));
  add(600, () => haystack(206, 530, .9)); add(532, () => haystack(188, 540, .75));
  add(640, () => { fence([[372, 618], [420, 604], [492, 602]]); });
  [[402, 630, 1], [428, 618, -1], [456, 634, 1], [478, 620, -1], [420, 646, -1]].forEach(([x, y, f]) => add(y, () => sheep(x, y, f)));
  add(656, () => fence([[370, 620], [380, 656], [440, 652], [494, 630], [492, 602]]));
  [[292, 574], [316, 604], [368, 552], [206, 610], [382, 634]].forEach(([x, y]) => add(y, () => person(x, y)));
  add(566, () => { shadow(268, 566, 9, 3); rrect(260, 556, 16, 10, 3, '#b9b0bd', INK, .8); ell(268, 556, 8, 3, '#4b6c8c', 0, INK, .7); line([[261, 556], [261, 543]], '#7a4a3a', 2); line([[275, 556], [275, 543]], '#7a4a3a', 2); poly([[256, 545], [268, 536], [280, 545]], '#b5533f', INK, .8); });
  sorted(L);
  speckle(isl, 14, (x, y) => { if (y > 640 || x < 90) flower(x, y); });
}

// ---------------- LANTERN VALLEY ----------------
function curvedRoof(x, y, w, h, c = '#48567e') {
  const L = x - w / 2, Rr = x + w / 2;
  const p = () => { g.beginPath(); g.moveTo(L - 4, y - 5); g.quadraticCurveTo(L + w * .12, y - 2, L + w * .24, y - h); g.lineTo(Rr - w * .24, y - h); g.quadraticCurveTo(Rr - w * .12, y - 2, Rr + 4, y - 5); g.quadraticCurveTo(Rr, y + 2, Rr - 8, y + 2); g.quadraticCurveTo(x, y + 6, L + 8, y + 2); g.quadraticCurveTo(L, y + 2, L - 4, y - 5); g.closePath(); };
  p(); fill(lg(L, y - h, Rr, y, lit(c, .2), c, dim(c, .3)));
  clipped(p, () => { for (let k = -w / 2; k <= w / 2 + 2; k += 4.4) { curve(x + k * .5, y - h, x + k * .7, y - h * .3, x + k * 1.08, y + 5, 'rgba(22,26,60,0.6)', 1.5); curve(x + k * .5 + 1.6, y - h, x + k * .7 + 1.8, y - h * .3, x + k * 1.08 + 1.8, y + 5, 'rgba(180,200,255,0.35)', 1); } });
  p(); stroke(INK, 1);
  g.beginPath(); g.moveTo(L - 4, y - 4); g.quadraticCurveTo(L, y + 2, L + 8, y + 2); g.quadraticCurveTo(x, y + 6, Rr - 8, y + 2); g.quadraticCurveTo(Rr, y + 2, Rr + 4, y - 4); stroke('#d9c6a0', 1.5);
  rrect(x - w * .27, y - h - 3, w * .54, 4, 2, '#2f3558'); ell(x - w * .27, y - h - 2, 2.4, 3.2, '#2f3558'); ell(x + w * .27, y - h - 2, 2.4, 3.2, '#2f3558');
}
function villa(x, y, w = 46, wall = '#fdf1d8') {
  shadow(x + 5, y, w * .66, 6, .26); const h = 22, T = y - h;
  rrect(x - w / 2 - 3, y - 4, w + 6, 5, 1.5, '#b4a8a6', INK, .6);
  rrect(x - w / 2, T, w, h - 3, 1, lg(x - w / 2, T, x + w / 2, y, lit(wall, .2), dim(wall, .12)), INK, .9);
  for (let k = -w / 2 + 2; k <= w / 2 - 1; k += (w - 4) / 4) line([[x + k, T], [x + k, y - 4]], '#8c3f3c', 2.2);
  door(x, y - 3, 8, 14, '#9c3f39'); for (const d of [-w * .33, w * .33]) win(x + d, T + 7, 7, 7, '#7a3c3a');
  curvedRoof(x, T + 2, w + 12, 20, pick(['#46547c', '#3f5f70', '#56507a']));
}
function pagoda(x, y) {
  shadow(x + 8, y, 36, 8, .3); rrect(x - 30, y - 8, 60, 9, 2, '#c3b6b0', INK, .8);
  let by = y - 8;
  [[40, 22], [33, 18], [27, 17], [21, 15]].forEach(([w, h], i) => {
    rrect(x - w / 2, by - h, w, h + 2, 1, lg(x - w / 2, by, x + w / 2, by, '#e0664c', '#9e3c42'), INK, .9);
    if (i === 0) door(x, by, 9, 14, '#5c2f38'); else { win(x - w * .22, by - h + 6, 5, 6, '#ffe3b0'); win(x + w * .22, by - h + 6, 5, 6, '#ffe3b0'); }
    by -= h; curvedRoof(x, by + 2, w + 22, 11, '#41507a'); by -= 9;
  });
  line([[x, by - 2], [x, by - 24]], '#e8a93c', 2.6); for (let i = 0; i < 3; i++) ell(x, by - 8 - i * 5, 4 - i, 1.8, '#ffc94f', 0, INK, .6); ell(x, by - 25, 2.4, 2.8, '#ffd766');
}
function archBridge(x, y, w, c = '#c9584a', s = 1) {
  ell(x, y + 7 * s, w * .42, 4, 'rgba(20,60,100,0.28)');
  const deck = (dy) => { g.beginPath(); g.moveTo(x - w / 2, y + dy); g.quadraticCurveTo(x, y - 22 * s + dy, x + w / 2, y + dy); };
  g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(x, y - 22 * s, x + w / 2, y); g.lineTo(x + w / 2 - 6, y + 7 * s); g.quadraticCurveTo(x, y - 9 * s, x - w / 2 + 6, y + 7 * s); g.closePath(); fill('#cdbcae'); stroke(INK, .9);
  deck(-1); stroke('#eadbc4', 3); deck(-10 * s); stroke(c, 2.6);
  for (let t = .06; t <= .95; t += .148) { const px = x - w / 2 + w * t, py = y - 44 * s * t * (1 - t); line([[px, py], [px, py - 11 * s]], c, 2.2); ell(px, py - 12 * s, 1.6, 1.6, '#f4c255'); }
}
function terrace(cx, cy, rx, ry) { for (let i = 0; i < 4; i++) { const k = 1 - i * .22, y = cy - i * 9; ell(cx, y + 7, rx * k, ry * k, '#a98260'); ell(cx, y, rx * k, ry * k, i % 2 ? '#8fd6bb' : '#a9d86c', 0, '#5c9a54', 2); clipped(() => { g.beginPath(); g.ellipse(cx, y, rx * k - 2, ry * k - 2, 0, 0, TAU); }, () => { for (let q = -ry; q < ry; q += 6) for (let p = -rx; p < rx; p += 7) { const a = cx + p + (q % 12) * .3, b = y + q; if (i % 2) line([[a, b], [a, b - 3]], '#3f9a64', 1.1); else ell(a, b, 1.6, 1.1, '#6fae4a'); } }); } }
function lantern_valley() {
  const isl = LAND.lantern;
  karst(152, 812, 30, 92); karst(196, 794, 26, 70); karst(116, 822, 20, 52);
  terrace(486, 848, 70, 34);
  stream([[262, 718], [296, 790], [276, 848], [318, 900], [318, 950], [290, 1016]], 22);
  road([[108, 898], [184, 912], [262, 902], [318, 892], [388, 902], [452, 920], [524, 912]], 9);
  road([[388, 902], [396, 830], [350, 780]], 8); road([[184, 912], [178, 850]], 7);
  speckle(isl, 90, tuft('rgba(46,120,82,0.65)'));
  const L = [], add = (y, f) => L.push([y, f]);
  add(826, () => pagoda(390, 832));
  [[190, 854, 50], [126, 892, 44], [228, 888, 40], [160, 962, 48], [238, 950, 44], [382, 952, 50], [462, 946, 42], [350, 784, 38]].forEach(([x, y, w]) => add(y, () => villa(x, y, w)));
  [[106, 850, 1], [246, 836, .85], [334, 862, .9], [448, 884, 1.05], [100, 940, .9], [202, 996, .8], [424, 982, .85], [520, 930, .95], [312, 758, .8], [436, 794, .85], [545, 876, .8]].forEach(([x, y, s]) => add(y, () => blossom(x, y, s)));
  [[220, 754, .9], [120, 832, .7], [446, 764, .8], [68, 880, .7]].forEach(([x, y, s]) => add(y, () => tree(x, y, s, '#3f8f68')));
  add(893, () => archBridge(318, 892, 66));
  add(918, () => lanternString(176, 898, 260, 882, 5)); add(975, () => lanternString(340, 972, 436, 966, 6));
  [[150, 912], [276, 906], [366, 908], [420, 916], [318, 874], [208, 972]].forEach(([x, y]) => add(y, () => person(x, y)));
  sorted(L);
  // little boat on the canal
  const bx = 305, by = 960; g.beginPath(); g.moveTo(bx - 11, by); g.quadraticCurveTo(bx, by + 11, bx + 13, by - 1); g.closePath(); fill('#8c5440'); stroke(INK, .8); person(bx - 2, by + 2, '#e9a23b', .8); lantern(bx + 11, by - 8, .6);
}

// ---------------- CLOUDREST ----------------
function cloud(x, y, s = 1, a = 1, shade = '#c4d8f6') {
  const b = [[-42, 4, 15], [-22, -6, 22], [6, -14, 27], [32, -4, 20], [50, 5, 13], [-4, 6, 20], [24, 8, 18], [-28, 8, 15]];
  g.save(); g.globalAlpha = a;
  const p = (dy, k) => { g.beginPath(); b.forEach(([dx, ey, r]) => { g.moveTo(x + (dx + r * k) * s, y + (ey + dy) * s); g.arc(x + dx * s, y + (ey + dy) * s, r * k * s, 0, TAU); }); };
  p(0, 1); fill(shade); clipped(() => p(0, 1), () => { p(-6, .96); fill(lg(x, y - 40 * s, x, y + 20 * s, '#ffffff', '#eaf3ff')); for (const [dx, dy, r] of [[-20, 2, 15], [8, -4, 19], [32, 8, 13]]) { g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 3.5, 5.6); stroke('rgba(150,186,232,0.55)', 2.2 * s + .4); } });
  g.restore();
}
function skyRock(cx, cy, rx, ry, depth) {
  const under = [[cx - rx, cy], [cx - rx * .82, cy + depth * .38], [cx - rx * .55, cy + depth * .45], [cx - rx * .34, cy + depth * .86], [cx - rx * .08, cy + depth * .7], [cx + rx * .08, cy + depth * 1.08], [cx + rx * .3, cy + depth * .64], [cx + rx * .58, cy + depth * .66], [cx + rx * .8, cy + depth * .3], [cx + rx, cy]];
  poly(under, lg(cx - rx, cy, cx + rx, cy + depth, '#c99a7c', '#8f6b78', '#5b4a70'), INK, 1);
  clipped(() => path(under), () => { for (let i = 0; i < 14; i++) { const x = cx + R(-.85, .85) * rx, y = cy + R(.1, .7) * depth; poly([[x, y], [x + R(6, 16), y + R(2, 8)], [x + R(-4, 6), y + R(14, 30)]], rgba(pick(['#e8bd96', '#5d4a70']), .45)); } });
  for (let i = 0; i < 6; i++) { const x = cx + R(-.8, .8) * rx; curve(x, cy + 6, x + R(-7, 7), cy + 18, x + R(-5, 5), cy + R(24, 40), '#4f8f58', 1.4); }
  const top = coast([[cx - rx - 3, cy], [cx - rx * .7, cy - ry * .8], [cx, cy - ry], [cx + rx * .72, cy - ry * .75], [cx + rx + 3, cy], [cx + rx * .66, cy + ry * .75], [cx, cy + ry], [cx - rx * .7, cy + ry * .7]], 2);
  path(shift(top, 0, 7)); fill('#5f9a55'); poly(top, lg(cx - rx, cy - ry, cx + rx, cy + ry, '#cdea86', '#8fca66', '#63ae64')); path(top); stroke('rgba(240,255,200,0.85)', 1.8);
  for (let i = 0; i < rx / 3; i++) { const x = cx + R(-.75, .75) * rx, y = cy + R(-.4, .65) * ry; tuft('rgba(56,128,66,0.7)')(x, y); }
}
function fall(x, y, len, w = 9) {
  g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x + w / 2, y); g.lineTo(x + w * .9, y + len); g.lineTo(x - w * .9, y + len); g.closePath(); fill(lg(x, y, x, y + len, 'rgba(120,214,240,1)', 'rgba(190,236,255,0.9)', 'rgba(255,255,255,0)')); for (const d of [-1, 1]) line([[x + d * w / 2, y + 2], [x + d * w * .7, y + len * .55]], lg(x, y, x, y + len * .55, 'rgba(40,120,170,0.5)', 'rgba(40,120,170,0)'), 1.1);
  for (let i = 0; i < 9; i++) { const fx = x + R(-.4, .4) * w, fy = y + R(0, len * .6); line([[fx, fy], [fx + R(-1, 1), fy + R(8, 22)]], 'rgba(255,255,255,0.85)', 1.1); }
}
function ropeBridge(x0, y0, x1, y1, sag = 16) {
  const q = (t, dy) => { const u = 1 - t; return [u * u * x0 + 2 * u * t * (x0 + x1) / 2 + t * t * x1, u * u * y0 + 2 * u * t * ((y0 + y1) / 2 + sag * 2) + t * t * y1 + dy]; };
  const n = Math.floor(Math.hypot(x1 - x0, y1 - y0) / 6.5);
  for (let i = 0; i <= n; i++) { const t = i / n, a = q(t, 0); line([[a[0] - 2.6, a[1]], [a[0] + 2.6, a[1] + (y1 - y0) / n]], '#8b5a40', 3.4); if (i % 2 === 0) line([a, q(t, -10)], '#7a5247', .9); }
  line(Array.from({ length: 21 }, (_, i) => q(i / 20, -10)), '#6b4740', 1.5); line(Array.from({ length: 21 }, (_, i) => q(i / 20, 3)), '#5a3b3a', 1.2);
}
function windmill(x, y, s = 1, rot = .5) {
  shadow(x, y, 17 * s); poly([[x - 14 * s, y], [x - 9 * s, y - 40 * s], [x + 9 * s, y - 40 * s], [x + 14 * s, y]], lg(x - 14 * s, y, x + 14 * s, y, '#fdf2dc', '#c9b3b0'), INK, 1);
  door(x, y, 7 * s, 11 * s); win(x, y - 28 * s, 5, 6);
  roofFill([[x - 12 * s, y - 38 * s], [x, y - 54 * s], [x + 12 * s, y - 38 * s]], '#c6574d');
  g.save(); g.translate(x, y - 40 * s); g.rotate(rot); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); line([[0, 0], [32 * s, 0]], '#6d4a43', 2); rrect(9 * s, 1, 23 * s, 8 * s, 1, '#fff4d8', INK, .8); for (let k = 13; k < 32; k += 5) line([[k * s, 1], [k * s, 8 * s]], '#a8805c', .8); line([[9 * s, 5 * s], [32 * s, 5 * s]], '#a8805c', .8); } ell(0, 0, 3.4 * s, 3.4 * s, '#f0b84a', 0, INK, .8); g.restore();
}
function airship(x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  poly([[-48, -4], [-66, -20], [-58, 0], [-66, 18], [-46, 6]], '#d0564a', INK, .9);
  const hull = () => { g.beginPath(); g.ellipse(0, 0, 54, 23, 0, 0, TAU); };
  hull(); fill(rg(-14, -12, 80, '#fff4d2', '#f2c56b', '#b97b4d'));
  clipped(hull, () => { for (const k of [.28, .62, .92]) { g.beginPath(); g.ellipse(0, 0, 54 * k, 23, 0, 0, TAU); stroke('rgba(140,80,60,0.45)', 1.2); } rrect(-60, -3, 120, 7, 0, '#d0564a'); });
  hull(); stroke(INK, 1); for (const d of [-16, 0, 16]) line([[d, 20], [d * .7, 30]], '#5d4040', .9);
  rrect(-18, 29, 36, 12, [2, 2, 8, 8], '#8c5640', INK, .9); for (const d of [-11, -2, 7]) rrect(d, 32, 5, 5, 1, '#ffe29a');
  line([[18, 35], [26, 35]], '#5d4040', 1.5); ell(27, 35, 2, 8, 'rgba(90,60,70,0.7)'); g.restore();
}
function balloon(x, y, s = 1) {
  const p = () => { g.beginPath(); g.moveTo(x, y + 26 * s); g.bezierCurveTo(x - 10 * s, y + 18 * s, x - 27 * s, y + 6 * s, x - 25 * s, y - 10 * s); g.bezierCurveTo(x - 22 * s, y - 38 * s, x + 22 * s, y - 38 * s, x + 25 * s, y - 10 * s); g.bezierCurveTo(x + 27 * s, y + 6 * s, x + 10 * s, y + 18 * s, x, y + 26 * s); };
  p(); fill('#f8ead0'); clipped(p, () => { ell(x, y - 6 * s, 17 * s, 36 * s, '#e45c4c'); ell(x, y - 6 * s, 8 * s, 36 * s, '#f6c04f'); ell(x + 18 * s, y, 18 * s, 40 * s, 'rgba(60,40,100,0.22)'); ell(x - 12 * s, y - 20 * s, 7 * s, 11 * s, 'rgba(255,255,255,0.35)', .5); });
  p(); stroke(INK, 1); line([[x - 7 * s, y + 21 * s], [x - 5 * s, y + 36 * s]], '#5d4040', .9); line([[x + 7 * s, y + 21 * s], [x + 5 * s, y + 36 * s]], '#5d4040', .9); rrect(x - 7 * s, y + 35 * s, 14 * s, 9 * s, 2, '#a86f47', INK, .9); line([[x - 6 * s, y + 39 * s], [x + 6 * s, y + 39 * s]], '#6d4030', 1); person(x, y + 36 * s, '#3f79c4', .6 * s);
}
function cloudrest() {
  for (const [x, y, rx] of [[736, 408, 74], [968, 414, 104], [1196, 410, 66]]) { g.filter = 'blur(6px)'; ell(x + 14, y, rx, rx * .17, 'rgba(14,78,122,0.34)'); g.filter = 'none'; }
  cloud(720, 372, 1.25, .95); cloud(1190, 356, 1.1, .95); cloud(955, 392, 1.5, .9);
  // waterfalls reach down into the clouds
  skyRock(736, 262, 92, 30, 76); skyRock(968, 214, 120, 40, 108); skyRock(1196, 270, 84, 28, 72); skyRock(930, 352, 58, 19, 46);
  fall(682, 272, 108, 8); fall(1010, 248, 138, 11); fall(1234, 278, 82, 7);
  ropeBridge(806, 252, 866, 224, 8); ropeBridge(1070, 222, 1130, 262, 8); ropeBridge(884, 248, 906, 344, 2);
  stream([[972, 196], [984, 222], [1010, 250]], 6);
  const L = [], add = (y, f) => L.push([y, f]);
  const hut = (x, y, w, gable, roof) => add(y, () => cottage(x, y, { w, h: 19, gable, roof: roof || pick(['#d8604c', '#3f8a96', '#e08a3c']), wall: '#fdf0d6', timber: true, style: 'shingle', chimney: rnd() < .4 }));
  add(212, () => windmill(1028, 214, 1.05, .35)); add(258, () => windmill(702, 258, .8, 1.0));
  hut(908, 206, 36, true); hut(950, 196, 34, false); hut(900, 236, 34, false); hut(948, 238, 36, true);
  hut(756, 260, 34, false); hut(720, 280, 30, true); hut(1176, 268, 36, true); hut(1218, 270, 30, false); hut(1184, 290, 30, false);
  hut(926, 354, 34, true);
  [[870, 214, .7], [992, 186, .8], [1062, 228, .7], [790, 262, .75], [682, 262, .6], [1238, 256, .7], [1150, 262, .65], [894, 352, .65], [964, 346, .6]].forEach(([x, y, s]) => add(y, () => tree(x, y, s)));
  [[922, 250], [1004, 236], [776, 282], [1206, 290], [956, 362]].forEach(([x, y]) => add(y, () => person(x, y)));
  sorted(L);
  airship(814, 150, .92); balloon(1150, 156, .95);
  cloud(652, 302, .5); cloud(862, 318, .42); cloud(1112, 336, .55); cloud(1035, 376, .8); cloud(838, 396, .7, .9); cloud(1256, 312, .45);
}

// ---------------- RED DUST ----------------
function dome(x, y, r, lights = true) {
  shadow(x + 3, y, r * 1.2, r * .28, .35);
  rrect(x - r - 2, y - 5, r * 2 + 4, 7, 2, lg(x - r, y, x + r, y, '#d8dcec', '#6f7396'), INK, .8);
  const p = () => { g.beginPath(); g.arc(x, y - 4, r, Math.PI, 0); g.closePath(); };
  p(); fill(rg(x - r * .4, y - r * .75, r * 1.7, '#ffffff', '#c7cfe4', '#6f749c'));
  clipped(p, () => { for (const k of [.38, .75]) { g.beginPath(); g.ellipse(x, y - 4, r * k, r, 0, Math.PI, 0); stroke('rgba(70,70,120,0.5)', 1); } line([[x - r, y - 4 - r * .45], [x + r, y - 4 - r * .45]], 'rgba(70,70,120,0.4)', 1); });
  p(); stroke(INK, 1); if (lights) for (let i = -1; i <= 1; i++) rrect(x + i * r * .52 - 2.6, y - r * .36 - 4, 5.2, 4.6, 2, '#ffd978', INK, .5);
  line([[x, y - 4 - r], [x, y - r - 11]], '#dfe3f2', 1.2); ell(x, y - r - 11, 1.6, 1.6, '#ff6a58');
}
function solar(x, y, n = 3) { for (let i = 0; i < n; i++) { const px = x + i * 17; line([[px + 6, y], [px + 6, y - 7]], '#9aa0bd', 2); poly([[px - 1, y - 5], [px + 3, y - 14], [px + 17, y - 14], [px + 13, y - 5]], lg(px, y - 14, px + 14, y - 5, '#79b4f0', '#28427c'), '#dfe6fb', 1); line([[px + 8, y - 14], [px + 5, y - 5]], '#bcd2fa', .7); line([[px + 1, y - 9.5], [px + 15, y - 9.5]], '#bcd2fa', .7); } }
function rover(x, y) { shadow(x, y + 2, 22, 5, .35); poly([[x - 17, y - 6], [x - 14, y - 16], [x + 5, y - 16], [x + 15, y - 9], [x + 15, y - 6]], '#f1ede6', INK, 1); rrect(x - 12, y - 14, 8, 6, 2, '#5aa9d6', INK, .7); rrect(x - 2, y - 14, 7, 6, 2, '#5aa9d6', INK, .7); rrect(x - 17, y - 8, 32, 3, 1, '#e8883c'); for (const d of [-13, 0, 12]) { ell(x + d, y - 2, 5.4, 5.4, '#3a3450', 0, INK, .8); ell(x + d, y - 2, 2, 2, '#b9bdd4'); } line([[x + 8, y - 14], [x + 12, y - 26]], '#dfe3f2', 1.2); ell(x + 12, y - 27, 3.6, 2.2, '#e9ecf8', -.5, INK, .6); }
function astronaut(x, y, s = 1) { shadow(x, y, 5 * s, 2, .35); line([[x - 2 * s, y - 5 * s], [x - 2.6 * s, y]], '#dfe2f0', 2.8 * s); line([[x + 2 * s, y - 5 * s], [x + 2.6 * s, y]], '#dfe2f0', 2.8 * s); rrect(x - 5.6 * s, y - 13 * s, 3 * s, 7 * s, 1, '#9da2c0'); rrect(x - 4 * s, y - 13 * s, 8 * s, 9 * s, 3, '#f6f6fb', INK, .7); line([[x + 3 * s, y - 11 * s], [x + 7 * s, y - 14 * s]], '#f6f6fb', 2.4 * s); ell(x, y - 16.6 * s, 4.6 * s, 4.4 * s, '#f6f6fb', 0, INK, .7); ell(x + .7 * s, y - 16.6 * s, 3 * s, 2.6 * s, '#f0a53e'); ell(x - .3 * s, y - 17.6 * s, 1 * s, .8 * s, '#fff'); }
function red_dust() {
  const cx = 1668, cy = 176, r = 150;
  glow(cx, cy, r * 1.55, '#ff8a5c', .5);
  const disc = () => { g.beginPath(); g.arc(cx, cy, r, 0, TAU); };
  disc(); fill(rg(cx - 55, cy - 70, r * 1.9, '#ffb178', '#e06f48', '#a04348', '#5e2c50'));
  clipped(disc, () => {
    for (let i = 0; i < 95; i++) { const an = R(0, TAU), q = Math.sqrt(rnd()), x = cx + Math.cos(an) * q * r, y = cy + Math.sin(an) * q * r, sz = R(2, 13), f = Math.max(.18, Math.sqrt(1 - q * q * .96)); ell(x - Math.cos(an) * 1.6, y - Math.sin(an) * 1.6, sz * f, sz, rgba('#ffc08a', .4), an); ell(x, y, sz * f * .9, sz * .9, rgba('#8d3742', R(.25, .55)), an); }
    for (const k of [-.72, -.3, .25, .7]) { g.beginPath(); g.ellipse(cx, cy + k * r, r * Math.sqrt(1 - k * k), r * .16 * Math.sqrt(1 - k * k), 0, 0, Math.PI); stroke(rgba(k < 0 ? '#ffcf9e' : '#8d3742', .28), 11); }
    // mesas
    for (const [x, y, w, h] of [[cx - 112, cy - 38, 46, 30], [cx + 108, cy - 24, 40, 40], [cx - 38, cy - 112, 34, 18]]) { poly([[x - w / 2, y], [x - w * .32, y - h], [x + w * .3, y - h], [x + w / 2, y]], lg(x - w / 2, y, x + w / 2, y, '#e8885a', '#8c3a47'), INK, .9); ell(x - w * .01, y - h, w * .31, 3.4, '#ffb47c'); for (const k of [.3, .62]) line([[x - w * .44 + k * 6, y - h * k], [x + w * .42 - k * 6, y - h * k]], 'rgba(90,30,60,0.45)', 1.2); }
    road([[cx - 140, cy + 36], [cx - 62, cy + 20], [cx - 8, cy + 48], [cx + 56, cy + 30], [cx + 148, cy + 48]], 7, '#f3b183');
    road([[cx - 8, cy + 48], [cx + 4, cy - 8], [cx - 18, cy - 50]], 6, '#f3b183');
    g.filter = 'blur(14px)'; g.beginPath(); g.arc(cx - 34, cy - 40, r + 26, 0, TAU); stroke('rgba(60,16,70,0.6)', 42); g.filter = 'none';
  });
  disc(); stroke('rgba(255,200,170,0.9)', 2.5);
  for (const [d, a, w] of [[5, .35, 5], [12, .16, 8]]) { g.beginPath(); g.arc(cx, cy, r + d, 0, TAU); stroke(`rgba(255,170,140,${a})`, w); }
  g.beginPath(); g.arc(cx, cy, r - 5, 3.4, 4.7); stroke('rgba(255,236,210,0.65)', 5);
  // tubes between modules
  for (const [a, b] of [[[cx - 24, cy - 12], [cx - 72, cy + 4]], [[cx - 24, cy - 12], [cx + 42, cy - 2]], [[cx - 24, cy - 12], [cx - 6, cy - 68]]]) { line([a, b], '#565a84', 9); line([a, b], '#d5daee', 6); line([[a[0], a[1] - 1.5], [b[0], b[1] - 1.5]], '#fff', 1.6); }
  dome(cx - 4, cy - 66, 20); dome(cx - 74, cy + 6, 22); dome(cx + 44, cy, 24); dome(cx - 24, cy - 8, 34);
  dome(cx + 86, cy - 54, 14); dome(cx - 82, cy - 68, 15);
  for (const [x, y] of [[cx - 52, cy - 62], [cx + 26, cy - 46]]) { shadow(x, y, 18, 4, .35); rrect(x - 16, y - 18, 32, 18, [9, 9, 2, 2], lg(x, y - 18, x, y, '#f4f5fc', '#8f94b8'), INK, .9); for (const d of [-8, 2]) rrect(x + d, y - 12, 6, 5, 2, '#ffd978', INK, .5); line([[x - 16, y - 5], [x + 16, y - 5]], '#e8883c', 2); }
  // dish
  line([[cx + 72, cy - 82], [cx + 72, cy - 96]], '#dfe3f2', 2); ell(cx + 71, cy - 100, 12, 8, '#e9ecf8', -.6, INK, .9); line([[cx + 70, cy - 100], [cx + 64, cy - 109]], '#8d91b0', 1.2);
  // landing pad and rocket
  ell(cx + 88, cy + 80, 30, 10, '#8d86a8', 0, INK, 1); ell(cx + 88, cy + 80, 20, 6.5, null, 0, '#ffd34f', 1.6);
  poly([[cx + 78, cy + 78], [cx + 80, cy + 58], [cx + 88, cy + 40], [cx + 96, cy + 58], [cx + 98, cy + 78]], lg(cx + 78, cy, cx + 98, cy, '#fff', '#a7abc8'), INK, 1); ell(cx + 88, cy + 58, 4, 4, '#5aa9d6', 0, INK, .8); for (const d of [-1, 1]) poly([[cx + 88 + d * 9, cy + 66], [cx + 88 + d * 17, cy + 80], [cx + 88 + d * 9, cy + 78]], '#e8604c', INK, .8);
  solar(cx - 104, cy + 76, 4); solar(cx - 82, cy + 100, 4);
  rover(cx + 16, cy + 68); astronaut(cx - 46, cy + 36, 1.05); astronaut(cx - 30, cy + 44); astronaut(cx + 62, cy + 98);
}

// ---------------- PALM OASIS ----------------
function mudhouse(x, y, w = 40, h = 30, upper = false) {
  w *= 1.1; h *= 1.08; shadow(x + 7, y, w * .66, 7, .24);
  const wall = pick(['#f2d5a4', '#f8e0b2', '#e9c592', '#fbe8c4']);
  const block = (cx, base, bw, bh) => {
    const L = cx - bw / 2, T = base - bh;
    poly([[L - 1.5, base], [L + 1, T + 2], [L + bw - 1, T + 2], [L + bw + 1.5, base]], lg(L, T, L + bw, base, lit(wall, .25), wall, dim(wall, .16)), INK, 1);
    poly([[L + bw, T + 2], [L + bw + 7, T - 3], [L + bw + 7, base - 6], [L + bw + 1.5, base]], dim(wall, .28), INK, 1);
    poly([[L, T + 1], [L + 7, T - 4], [L + bw + 7, T - 3], [L + bw, T + 2]], lit(wall, .42), INK, 1);
    for (let k = L + 1; k < L + bw - 3; k += 9) rrect(k, T - 2.5, 5, 5, [2.5, 2.5, 0, 0], lit(wall, .2), INK, .7);
    for (let k = L + 6; k < L + bw - 3; k += 8) { line([[k, T + 8], [k + 2.4, T + 10.5]], '#7b5040', 2.2); ell(k, T + 8, 1.4, 1.4, '#a6704a'); }
  };
  if (upper) block(x + w * .14, y - h + 4, w * .55, 22);
  block(x, y, w, h);
  door(x - w * .18, y, 8, 13, pick(['#2f8f98', '#3f6fae', '#b56a3a']));
  for (const d of [.14, .34]) win(x + w * d, y - h * .6, 4.6, 7, '#2f8f98', rnd() < .3);
  if (upper) win(x + w * .14, y - h - 12, 5, 7, '#c2773f', false);
  if (rnd() < .5) { const ax = x - w * .18, c = pick(['#d9544a', '#2f8f98', '#e8a33c']); poly([[ax - 8, y - 17], [ax + 8, y - 17], [ax + 11, y - 12], [ax - 11, y - 12]], c, INK, .7); for (let k = -9; k < 9; k += 5) line([[ax + k * .8, y - 17], [ax + k, y - 12]], '#fff3d6', 1.5); }
  for (let i = 0; i < 2; i++) { const px = x + w * .42 + i * 6; ell(px, y - 2, 2.6, 3.4, i ? '#c2703f' : '#a9563c', 0, INK, .6); rrect(px - 1.4, y - 7, 2.8, 2, .5, '#8a4432'); }
}
function camel(x, y, f = 1, s = 1, load = false) {
  g.save(); g.translate(x, y); g.scale(f * s, s); const c = '#c98d52', d = '#96603c';
  shadow(0, 0, 18, 4);
  for (const [a, col] of [[-9, d], [7, d], [-13, c], [11, c]]) line([[a, -16], [a + 1.4, -8], [a, 0]], col, 2.8);
  g.beginPath(); g.moveTo(-16, -17); g.quadraticCurveTo(-16, -25, -8, -24); g.quadraticCurveTo(-2, -38, 5, -25); g.quadraticCurveTo(11, -24, 15, -22); g.quadraticCurveTo(20, -26, 21, -37); g.lineTo(27, -38); g.quadraticCurveTo(26, -20, 14, -13); g.quadraticCurveTo(0, -9, -13, -13); g.closePath(); fill(lg(0, -36, 0, -10, lit(c, .2), c, dim(c, .12))); stroke(INK, .9);
  g.beginPath(); g.ellipse(27, -39, 7, 4.2, .25, 0, TAU); fill(c); stroke(INK, .8); ell(22.5, -43.5, 1.6, 3, d, -.5); ell(28, -40, 1, 1, '#2e2430');
  curve(-16, -19, -21, -16, -19, -9, d, 1.6);
  if (load) { rrect(-9, -30, 16, 11, 3, '#c94f46', INK, .8); line([[-9, -25], [7, -25]], '#ffd36b', 2); person(-1, -26, '#3f6fae', .75); }
  g.restore();
}
function dune(x, y, w, h) {
  g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(x - w * .22, y - h * .25, x + w * .05, y - h); g.quadraticCurveTo(x + w * .2, y - h * .45, x + w / 2, y); g.quadraticCurveTo(x, y + h * .2, x - w / 2, y); fill(lg(x, y - h, x, y + 4, '#ffeab0', '#f3cd84'));
  g.beginPath(); g.moveTo(x + w * .05, y - h); g.quadraticCurveTo(x + w * .2, y - h * .45, x + w / 2, y); g.quadraticCurveTo(x + w * .18, y + 3, x - w * .04, y + 2); g.quadraticCurveTo(x + w * .16, y - h * .45, x + w * .05, y - h); fill('rgba(198,128,82,0.45)');
  curve(x - w / 2, y, x - w * .22, y - h * .25, x + w * .05, y - h, '#fff6d4', 2);
  for (let i = 1; i < 4; i++) curve(x - w * .34 + i * 8, y - i * 1, x - w * .14, y - h * .12 * i, x - w * .02 + i * 4, y - h * .2 * i, 'rgba(204,146,88,0.35)', 1);
}
function palm_oasis() {
  const isl = LAND.palm;
  dune(1420, 462, 150, 46); dune(1800, 494, 130, 40); dune(1732, 444, 150, 40); dune(1786, 596, 130, 26);
  speckle(isl, 90, (x, y) => curve(x - 7, y, x, y - 3, x + 7, y, 'rgba(196,134,84,0.4)', 1.1));
  for (const [x, y, rx] of [[1490, 478, 62], [1630, 472, 66], [1440, 552, 46], [1730, 556, 52], [1510, 622, 66], [1668, 626, 66]]) ell(x, y, rx, rx * .34, rg(x, y, rx, 'rgba(196,128,80,0.55)', 'rgba(206,142,90,0.3)', 'rgba(220,160,100,0)'));
  for (const [x, y] of [[1452, 604], [1686, 556]]) { rrect(x - 22, y - 9, 44, 18, 4, '#b4875a', INK, .8); for (let r = 0; r < 2; r++) for (let k = -16; k <= 16; k += 8) { ell(x + k, y - 3 + r * 8, 3.6, 3, '#4f9c4c'); ell(x + k - 1, y - 4 + r * 8, 1.6, 1.3, '#a6d65e'); } }
  // pool
  const pool = coast([[1500, 530], [1546, 505], [1610, 512], [1668, 508], [1690, 536], [1650, 566], [1580, 570], [1522, 560]], 2);
  path(pool); stroke('#8fc25e', 24); path(pool); stroke('#e9d08e', 9); poly(pool, rg(1592, 540, 100, '#3fb8c6', '#63d8d0', '#bdf2df'));
  clipped(() => path(pool), () => { path(shift(pool, 0, 7)); stroke('rgba(30,100,130,0.35)', 9); for (let i = 0; i < 22; i++) { const x = R(1505, 1685), y = R(515, 565); line([[x - 5, y], [x + 5, y]], 'rgba(255,255,255,0.7)', 1.2); } });
  path(pool); stroke('#f6fff4', 1.6);
  road([[1318, 562], [1420, 574], [1474, 600], [1566, 604], [1688, 590], [1726, 540], [1800, 540], [1870, 530]], 8, '#e6b877');
  const L = [], add = (y, f) => L.push([y, f]);
  add(474, () => { const x = 1572, y = 466; shadow(x + 8, y, 40, 8, .28);
    const tower = (tx, w, h) => { poly([[tx - w / 2 - 2, y], [tx - w / 2 + 1, y - h], [tx + w / 2 - 1, y - h], [tx + w / 2 + 2, y]], lg(tx - w / 2, y - h, tx + w / 2, y, '#f8ddaa', '#e3b77c', '#b98258'), INK, 1); for (let k = -w / 2 + 1; k < w / 2 - 3; k += 6) poly([[tx + k, y - h], [tx + k + 2.4, y - h - 7], [tx + k + 4.8, y - h]], '#f8ddaa', INK, .7); for (let k = -w / 2 + 3; k < w / 2 - 2; k += 5) poly([[tx + k, y - h + 9], [tx + k + 2, y - h + 5], [tx + k + 4, y - h + 9]], '#8f5a42'); win(tx, y - h + 16, 4.5, 8, '#2f8f98', false); };
    rrect(x - 24, y - 34, 48, 34, 2, lg(x - 24, y - 34, x + 24, y, '#fbe6bc', '#e6bd84'), INK, 1); for (let k = -22; k < 22; k += 8) rrect(x + k, y - 39, 5, 6, [2.5, 2.5, 0, 0], '#fbe6bc', INK, .7);
    tower(x - 27, 19, 58); tower(x + 27, 19, 58); door(x, y, 14, 22, '#2f8f98'); for (const d of [-9, 9]) win(x + d, y - 31, 4.5, 6, '#2f8f98'); });
  [[1452, 618, '#d9544a'], [1578, 640, '#2f8f98'], [1776, 610, '#e8a33c']].forEach(([x, y, c]) => add(y, () => { shadow(x, y, 17, 4); for (const d of [-13, 13]) line([[x + d, y], [x + d, y - 20]], '#7b5040', 2); rrect(x - 14, y - 9, 28, 8, 1.5, '#b4825a', INK, .7); for (let k = -10; k <= 10; k += 5) ell(x + k, y - 10, 2.6, 2.4, pick(['#e2604f', '#f2b03a', '#8fbf4a'])); poly([[x - 18, y - 18], [x - 11, y - 28], [x + 11, y - 28], [x + 18, y - 18]], c, INK, .9); for (const d of [-6, 4]) poly([[x + d * .7, y - 28], [x + d * .7 + 4, y - 28], [x + d * 1.4 + 6, y - 18], [x + d * 1.4, y - 18]], '#fff3d6'); person(x - 4, y - 1, '#8a5bb8', .85); }));
  add(567, () => { for (const i of [3, 6, 9, 24, 27, 46, 49, 52, 70, 73, 90]) { const p = pool[i % pool.length]; for (const d of [-3, 0, 3]) curve(p[0] + d, p[1] + 3, p[0] + d, p[1] - 4, p[0] + d * 2.2, p[1] - R(6, 11), '#3f8f4a', 1.3); } });
  [[1476, 490, 42, 30, true], [1510, 462, 34, 26], [1636, 468, 38, 28, true], [1676, 480, 36, 26], [1436, 530, 40, 28], [1734, 534, 40, 30, true], [1430, 586, 34, 26], [1736, 588, 44, 28], [1520, 634, 38, 26, true], [1636, 632, 42, 28], [1786, 566, 30, 24]].forEach(([x, y, w, h, u]) => add(y, () => mudhouse(x, y, w, h, u)));
  [[1500, 512, .9, -10], [1516, 502, .7, 8], [1654, 508, 1, 10], [1688, 524, .8, 12], [1494, 572, 1.05, -12], [1672, 572, .95, 6], [1388, 540, .9, -8], [1800, 520, .85, 8], [1540, 492, .7, -6], [1704, 464, .7, 6], [1394, 598, .7, -6], [1696, 632, .8, 10]].forEach(([x, y, s, l]) => add(y, () => palm(x, y, s, l)));
  [[1462, 560], [1600, 592], [1700, 556], [1560, 640], [1486, 540], [1768, 604]].forEach(([x, y]) => add(y, () => person(x, y, pick(['#ffffff', '#3f6fae', '#d9544a']))));
  add(578, () => { for (let k = 0; k < 4; k++) { const x = 1578 + k * 18; ell(x, 582 + k, 4.5, 2.2, '#8a6a50'); } });
  add(428, () => camel(1398, 432, 1, .62)); add(424, () => camel(1366, 436, 1, .56, true));
  add(626, () => camel(1366, 566, 1, .85, true)); add(610, () => camel(1808, 612, -1, .9)); add(618, () => camel(1843, 590, -1, .7));
  sorted(L);
}

// ---------------- WILDWOOD ----------------
function giant(x, y, s = 1, c = '#3f8f55', face = false) {
  shadow(x + 6 * s, y, 46 * s, 11 * s, .3);
  g.beginPath(); g.moveTo(x - 30 * s, y + 4); g.quadraticCurveTo(x - 11 * s, y - 6 * s, x - 11 * s, y - 40 * s); g.quadraticCurveTo(x - 12 * s, y - 54 * s, x - 26 * s, y - 70 * s); g.lineTo(x - 17 * s, y - 72 * s); g.quadraticCurveTo(x - 6 * s, y - 60 * s, x, y - 72 * s); g.quadraticCurveTo(x + 6 * s, y - 58 * s, x + 20 * s, y - 76 * s); g.lineTo(x + 28 * s, y - 70 * s); g.quadraticCurveTo(x + 11 * s, y - 52 * s, x + 12 * s, y - 36 * s); g.quadraticCurveTo(x + 13 * s, y - 6 * s, x + 32 * s, y + 3); g.quadraticCurveTo(x + 16 * s, y - 1, x + 9 * s, y + 7); g.quadraticCurveTo(x + 2 * s, y - 2, x - 7 * s, y + 8); g.quadraticCurveTo(x - 14 * s, y - 1, x - 30 * s, y + 4); fill(lg(x - 14 * s, y, x + 16 * s, y, '#b07a54', '#86573f', '#5a3a3d')); stroke(INK, 1);
  for (const k of [-7, -2, 4, 8]) curve(x + k * s, y - 2, x + (k * .5) * s, y - 25 * s, x + k * .9 * s, y - 52 * s, 'rgba(56,30,38,0.45)', 1.3);
  if (face) { ell(x, y - 24 * s, 5.5 * s, 7 * s, '#3b2535', 0, '#c29066', 1.4); ell(x - 2 * s, y - 25 * s, 1.3, 1.5, '#ffd35c'); ell(x + 2 * s, y - 25 * s, 1.3, 1.5, '#ffd35c'); }
  for (const [dx, dy, r, t] of [[-38, -76, 24, -1], [38, -80, 24, -1], [-18, -104, 28, 0], [22, -108, 27, 0], [2, -84, 27, 0], [3, -126, 24, 1], [-44, -94, 17, 1], [44, -98, 17, 0]]) leafBall(x + dx * s, y + dy * s, r * s, t < 0 ? dim(c, .12) : t > 0 ? lit(c, .12) : c, 46);
  for (let i = 0; i < 6; i++) { const px = x + R(-50, 50) * s, py = y - R(66, 82) * s; curve(px, py, px + R(-3, 3), py + 9 * s, px + R(-3, 3), py + R(14, 24) * s, '#5f9c50', 1.2); }
}
function eyes(x, y, r = 2.6) { for (const d of [-1, 1]) { ell(x + d * r * 1.5, y, r * .6, r * .75, '#2c2030'); ell(x + d * r * 1.5 - .4, y - .6, r * .2, r * .2, '#fff'); } }
function deer(x, y, f = 1, s = 1, antlers = true, graze = false) {
  g.save(); g.translate(x, y); g.scale(f * s, s); const c = '#c9804a', d = '#90552f';
  shadow(0, 0, 22, 5, .25);
  for (const [a, col] of [[-9, d], [11, d], [-15, c], [6, c]]) { line([[a, -20], [a - 1, -10], [a, 0]], col, 3); ell(a, 0, 1.9, 1.4, '#4a2f2a'); }
  ell(-2, -23, 18, 10, lg(0, -33, 0, -14, lit(c, .18), c, dim(c, .1)), 0, INK, 1);
  ell(-19, -27, 3.4, 4.4, '#fff1da', .5, INK, .7); ell(0, -17, 11, 3.4, '#f7dcb4');
  for (let i = 0; i < 7; i++) ell(R(-13, 6), R(-30, -24), 1.2, 1, '#fff0d6');
  const hx = graze ? 24 : 18, hy = graze ? -10 : -44;
  poly([[9, -28], [hx - 3, hy + 1], [hx + 4, hy + 3], [15, -20]], c); line([[9, -29], [hx - 3, hy]], INK, 1);
  ell(hx - 4, hy - 7, 2.6, 6, c, -.8, INK, .8); ell(hx - 4, hy - 7, 1.1, 3.6, '#f2b9a0', -.8);
  ell(hx + 3, hy, 8, 6, c, graze ? .5 : .15, INK, 1); ell(hx + 9, hy + 1.6, 3.6, 3, '#f7dcb4', .2); ell(hx + 11.6, hy + 1, 1.7, 1.4, '#2c2030');
  ell(hx + 3, hy - 1.5, 1.3, 1.6, '#2c2030'); ell(hx + 2.6, hy - 2, .5, .5, '#fff');
  if (antlers) for (const [o, col] of [[0, '#8a6448'], [5, '#b08a62']]) { curve(hx + o - 1, hy - 5, hx + o - 9, hy - 13, hx + o - 5, hy - 22, col, 2.2); curve(hx + o - 5, hy - 12, hx + o, hy - 15, hx + o + 1, hy - 20, col, 1.7); curve(hx + o - 6, hy - 16, hx + o - 10, hy - 18, hx + o - 12, hy - 22, col, 1.5); }
  g.restore();
}
function fox(x, y, f = 1, s = 1) {
  g.save(); g.translate(x, y); g.scale(f * s, s); const c = '#ee7a2e';
  shadow(-4, 0, 22, 5, .25);
  g.beginPath(); g.moveTo(-8, -6); g.bezierCurveTo(-18, 2, -38, -4, -34, -24); g.bezierCurveTo(-26, -14, -16, -18, -8, -12); g.closePath(); fill(c); stroke(INK, 1);
  g.beginPath(); g.moveTo(-34, -24); g.quadraticCurveTo(-37, -14, -30, -8); g.quadraticCurveTo(-30, -16, -26, -17); fill('#fff4e2');
  g.beginPath(); g.moveTo(-12, 0); g.quadraticCurveTo(-14, -20, 2, -22); g.quadraticCurveTo(13, -20, 12, 0); g.closePath(); fill(lg(-12, -20, 12, 0, '#ff9648', c, '#c85a24')); stroke(INK, 1);
  ell(5, -9, 5, 9, '#fff4e2');
  for (const a of [3, 10]) { line([[a, -9], [a, 0]], '#4c2c2c', 3); }
  ell(-7, -4, 6, 4.6, c, 0, INK, .7);
  poly([[-3, -33], [-1, -47], [6, -37]], c, INK, 1); poly([[10, -37], [17, -46], [17, -31]], c, INK, 1); poly([[0, -37], [0, -43], [4, -37]], '#4c2c2c'); poly([[12, -37], [15.5, -42], [15.5, -34]], '#4c2c2c');
  g.beginPath(); g.moveTo(-4, -31); g.quadraticCurveTo(-1, -41, 8, -40); g.quadraticCurveTo(18, -39, 19, -30); g.lineTo(27, -24); g.quadraticCurveTo(16, -18, 8, -18); g.quadraticCurveTo(-2, -20, -7, -25); g.closePath(); fill(c); stroke(INK, 1);
  g.beginPath(); g.moveTo(-6, -25); g.quadraticCurveTo(3, -26, 10, -28); g.quadraticCurveTo(18, -26, 27, -24); g.quadraticCurveTo(16, -18.5, 8, -18.5); g.quadraticCurveTo(-1, -20, -6, -25); fill('#fff4e2');
  ell(26.5, -24.5, 1.9, 1.6, '#2c2030'); ell(6, -30.5, 1.5, 1.8, '#2c2030'); ell(15, -30, 1.3, 1.6, '#2c2030'); g.restore();
}
function bear(x, y, f = 1, s = 1) {
  g.save(); g.translate(x, y); g.scale(f * s, s); const c = '#8c5a3e', d = '#65402f';
  shadow(0, 0, 30, 7, .28);
  for (const a of [-13, 15]) rrect(a - 6, -18, 11, 18, [4, 4, 5, 5], d, INK, 1);
  g.beginPath(); g.moveTo(-28, -18); g.bezierCurveTo(-32, -44, -8, -50, 4, -42); g.bezierCurveTo(14, -44, 22, -36, 22, -24); g.bezierCurveTo(22, -10, 4, -8, -10, -9); g.bezierCurveTo(-22, -9, -27, -12, -28, -18); fill(lg(-20, -46, 10, -8, '#ad7650', c, d)); stroke(INK, 1.1);
  for (const a of [-23, 4]) { rrect(a - 1, -18, 12, 18, [5, 5, 5, 5], c, INK, 1); ell(a + 6, -1.4, 6.4, 2.8, d); for (let k = 2; k < 11; k += 3.4) line([[a + k, -.8], [a + k + .6, 1.4]], '#f1dfc4', 1); }
  for (const a of [13, 31]) { ell(a, -45, 5.4, 5.4, c, 0, INK, 1); ell(a, -45, 2.6, 2.6, '#d99a78'); }
  ell(22, -32, 13.5, 12.5, rg(17, -38, 24, '#b07a52', c, d), 0, INK, 1.1);
  ell(27, -28, 7.4, 5.6, '#e0ba90', 0, INK, .7); ell(29, -30.5, 3, 2.2, '#2c2030'); curve(27, -26, 28.5, -23.5, 31, -25.5, '#2c2030', 1); line([[28.6, -29], [28.4, -25.6]], '#2c2030', .9);
  ell(18.5, -35, 1.6, 2, '#2c2030'); ell(28.5, -36, 1.5, 1.9, '#2c2030'); ell(18, -35.6, .5, .5, '#fff'); ell(28, -36.6, .5, .5, '#fff');
  for (let i = 0; i < 14; i++) { const px = R(-22, 2), py = R(-41, -28); curve(px, py, px + 2, py - 2, px + 4, py, 'rgba(225,170,120,0.6)', 1); }
  g.restore();
}
function owl(x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s); const c = '#a4724e';
  poly([[-9, -20], [-11, -31], [-3, -24]], c, INK, 1); poly([[9, -20], [11, -31], [3, -24]], c, INK, 1);
  ell(0, -12, 11, 14, lg(-11, -24, 11, 2, '#c79468', c, '#6e4838'), 0, INK, 1.1);
  ell(0, -7, 6.6, 8.4, '#f3ddb8'); for (let r = 0; r < 3; r++) for (let k = -1; k <= 1; k++) curve(k * 3.6 - 1.5, -9 + r * 3.4, k * 3.6, -7 + r * 3.4, k * 3.6 + 1.5, -9 + r * 3.4, '#a4724e', .9);
  for (const d of [-1, 1]) { ell(d * 4.6, -18, 4.8, 4.8, '#fbeacb', 0, INK, .7); ell(d * 4.4, -18, 2.9, 2.9, '#ffbe3d'); ell(d * 4.2, -18, 1.6, 1.6, '#21172c'); ell(d * 4.2 - .6, -18.7, .6, .6, '#fff'); ell(d * 10, -9, 3.4, 9, '#855840', d * -.22, INK, .8); }
  poly([[-2, -15], [2, -15], [0, -10]], '#f09c33', INK, .6); line([[-4, 2], [-4, 5]], '#e8a040', 2); line([[4, 2], [4, 5]], '#e8a040', 2); g.restore();
}
function rabbit(x, y, f = 1) { shadow(x, y, 8, 2.6); ell(x, y - 6, 8, 6, '#d9c4b0', 0, INK, .8); ell(x - 8 * f, y - 7, 2.8, 2.8, '#fff', 0, INK, .5); for (const d of [0, 4]) { ell(x + (4 + d) * f, y - 19, 1.9, 6.5, '#d9c4b0', .2 * f + d * .04 * f, INK, .7); } ell(x + 6 * f, y - 11, 5, 4.6, '#e3d0bd', 0, INK, .8); ell(x + 8 * f, y - 12, 1, 1.2, '#2c2030'); }
function mushroom(x, y, s = 1) { rrect(x - 2 * s, y - 7 * s, 4 * s, 7 * s, 1.5, '#fbeed8', INK, .6); g.beginPath(); g.ellipse(x, y - 7 * s, 6.5 * s, 5.5 * s, 0, Math.PI, 0); g.closePath(); fill('#e6524a'); stroke(INK, .7); ell(x - 2 * s, y - 9.5 * s, 1.3 * s, 1.1 * s, '#fff'); ell(x + 2.4 * s, y - 8.4 * s, 1 * s, .9 * s, '#fff'); }
function fern(x, y, s = 1, c = '#3e9457') { for (const a of [-2.7, -2.2, -1.6, -1, -.45]) { const ex = x + Math.cos(a) * 16 * s, ey = y + Math.sin(a) * 13 * s + 3; curve(x, y, x + Math.cos(a) * 8 * s, y + Math.sin(a) * 15 * s, ex, ey, c, 1.6); for (let t = .3; t < 1; t += .2) { const px = x + (ex - x) * t, py = y + (ey - y) * t - 4 * s * (1 - t); ell(px, py, 2.4 * s * (1.1 - t), 1.2 * s, lit(c, .2), a); } } }
function wildwood() {
  const isl = LAND.wild;
  speckle(isl, 40, (x, y) => leafBall(x, y, R(5, 9), '#47955a', 8));
  for (const [x, y, s] of [[1588, 738, 2.6], [1618, 742, 2.2], [1604, 728, 2.4]]) pebble(x, y, '#93a0a6', s);
  stream([[1602, 748], [1580, 772], [1622, 826], [1596, 896], [1632, 956], [1612, 1038]], 20);
  speckle(isl, 130, tuft('rgba(30,96,70,0.7)'));
  const L = [], add = (y, f) => L.push([y, f]);
  // back grove
  [[1372, 804, .8], [1406, 776, 1], [1530, 748, .85], [1668, 750, .9], [1784, 770, .75], [1846, 826, 1], [1724, 744, .7], [1470, 740, .7]].forEach(([x, y, s]) => add(y, () => spruce(x, y, s * 1.15, false, pick(['#2c6a5a', '#37785a']))));
  [[1350, 826, 7], [1366, 838, 9], [1548, 790, 8], [1562, 800, 10], [1794, 866, 9], [1810, 874, 7], [1330, 908, 8], [1452, 1004, 10], [1470, 1012, 7], [1738, 1014, 9], [1860, 866, 8], [1560, 902, 7], [1668, 822, 8]].forEach(([x, y, r]) => add(y, () => { shadow(x, y, r * 1.2); leafBall(x, y - r * .6, r, pick(['#3f9455', '#56a852', '#2f7d5c']), 20); for (let i = 0; i < 4; i++) ell(x + R(-r, r) * .7, y - R(2, r * 1.4), 1.3, 1.3, pick(['#ff6f7d', '#ffd9ef', '#c9a8ff'])); }));
  add(868, () => { shadow(1372, 868, 30, 5); line([[1352, 862], [1396, 870]], '#70493c', 13); line([[1352, 860], [1396, 868]], '#9a6c4a', 9); ell(1398, 870, 5, 6.5, '#e8bf88', 0, INK, 1); ell(1398, 870, 2, 3, null, 0, '#b3825a', 1); for (let i = 0; i < 6; i++) ell(1356 + i * 6, 857 + i * 1.2, 4, 2, '#77b450'); });
  add(1022, () => { const x = 1566, y = 1016; shadow(x, y, 14, 4); ell(x - 13, y - 2, 9, 4, '#5a3d38', .3, INK, .8); ell(x, y - 9, 11, 10, '#96603f', 0, INK, .9); ell(x + 9, y - 16, 7.5, 7, '#a86f48', 0, INK, .9); ell(x + 5, y - 22, 2.4, 2.4, '#96603f', 0, INK, .6); ell(x + 11, y - 18, 1.3, 1.5, '#221a30'); ell(x + 15, y - 14, 2.6, 2, '#4a2f2a'); rrect(x + 12, y - 12, 4, 4, .5, '#fff', INK, .5); line([[x + 6, y - 7], [x + 24, y - 9]], '#c99461', 4.4); });
  add(1014, () => { const x = 1746, y = 1006; shadow(x, y, 12, 3); g.beginPath(); g.ellipse(x, y - 3, 12, 11, 0, Math.PI, 0); g.closePath(); fill('#6e4c42'); for (let i = 0; i < 26; i++) { const a = R(Math.PI * 1.02, Math.PI * 1.8), q = R(.5, 1); line([[x + Math.cos(a) * 12 * q, y - 3 + Math.sin(a) * 11 * q], [x + Math.cos(a - .15) * 15 * q, y - 3 + Math.sin(a - .15) * 14 * q]], pick(['#4c3330', '#c2a084']), 1.1); } ell(x + 10, y - 5, 6, 4.6, '#e6c39a', .2, INK, .7); ell(x + 15.5, y - 4.4, 1.6, 1.4, '#221a30'); ell(x + 11, y - 7, 1, 1.2, '#221a30'); });
  add(838, () => giant(1474, 838, .98, '#479a55'));
  add(852, () => giant(1742, 858, 1.02, '#3d8c5e', true));
  [[1332, 866, 1.15], [1356, 938, 1], [1854, 920, 1.2], [1808, 968, .9], [1418, 988, .9], [1700, 1010, 1]].forEach(([x, y, s]) => add(y, () => tree(x, y, s * 1.3, pick(['#3f9455', '#55a84f', '#2f825c']))));
  add(784, () => giant(1668, 790, .6, '#57a352')); add(912, () => bear(1438, 918, 1, 1.18)); add(906, () => deer(1682, 912, -1, 1.15)); add(902, () => deer(1732, 896, -1, .7, false, true));
  add(986, () => fox(1540, 978, 1, 1.12));
  add(972, () => { shadow(1776, 940, 24, 6); rrect(1756, 918, 40, 22, [5, 5, 3, 3], lg(1756, 918, 1796, 940, '#b27d56', '#70493c'), INK, 1); ell(1776, 919, 20, 6, '#e8bf88', 0, INK, 1); ell(1776, 919, 12, 3.6, null, 0, '#b3825a', 1); ell(1776, 919, 5, 1.6, null, 0, '#b3825a', 1); owl(1776, 917, 1.25); });
  add(960, () => rabbit(1688, 964, -1)); add(974, () => rabbit(1712, 976, -1)); add(1000, () => rabbit(1490, 1002, 1));
  [[1394, 908], [1500, 956], [1558, 858], [1658, 958], [1814, 884], [1470, 870], [1664, 866], [1746, 1000], [1580, 1006], [1380, 960]].forEach(([x, y]) => add(y, () => fern(x, y, R(.8, 1.3))));
  [[1520, 884, 1], [1532, 890, .7], [1390, 926, .9], [1754, 976, 1.1], [1766, 980, .7], [1544, 1008, .8]].forEach(([x, y, s]) => add(y, () => mushroom(x, y, s)));
  add(942, () => { // fallen log with stepping stones
    for (const [x, y] of [[1596, 934], [1612, 940], [1630, 937]]) { ell(x, y + 2, 8, 4, 'rgba(255,255,255,0.7)'); pebble(x, y, '#b7b4bd', 1.2); } });
  sorted(L);
  speckle(isl, 24, flower);
  for (let i = 0; i < 34; i++) { const x = R(1350, 1830), y = R(790, 990); glow(x, y, 6, '#fff3a0', .75); ell(x, y, 1.2, 1.2, '#fffbd6'); }
}

// ---------------- PORCHLIGHT BAY ----------------
function sailboat(x, y, s = 1, sc = '#fff6e4', hc = '#d9534a', f = 1) {
  g.save(); g.translate(x, y); g.scale(s * f, s);
  ell(2, 6, 24, 5, 'rgba(16,60,110,0.28)'); line([[-30, 8], [-42, 9]], 'rgba(255,255,255,0.8)', 1.6); line([[26, 8], [36, 9]], 'rgba(255,255,255,0.8)', 1.6);
  line([[0, 0], [0, -38]], '#6b4640', 1.8);
  g.beginPath(); g.moveTo(2, -37); g.quadraticCurveTo(22, -20, 20, -6); g.quadraticCurveTo(10, -4, 2, -5); g.closePath(); fill(sc); stroke(INK, .8);
  g.beginPath(); g.moveTo(-2, -31); g.quadraticCurveTo(-13, -18, -17, -6); g.lineTo(-2, -6); g.closePath(); fill(mix(sc, '#ffb24a', .3)); stroke(INK, .8);
  curve(3, -20, 12, -18, 19, -13, hc, 2.4);
  g.beginPath(); g.moveTo(-22, -3); g.lineTo(23, -3); g.quadraticCurveTo(17, 8, 6, 8); g.lineTo(-12, 8); g.quadraticCurveTo(-20, 5, -22, -3); fill(hc); stroke(INK, .9); line([[-20, 0], [20, 0]], '#fff3d6', 1.3); poly([[0, -38], [9, -36], [0, -33]], hc);
  g.restore();
}
function lighthouse(x, y) {
  for (const [dx, dy, s] of [[-26, 4, 2.6], [20, 7, 2.2], [-4, 9, 2.4], [34, 0, 1.5], [-38, -2, 1.4]]) pebble(x + dx, y + dy, '#a59aac', s);
  glow(x, y - 98, 46, '#ffe28a', .75);
  poly([[x + 8, y - 102], [x + 96, y - 122], [x + 96, y - 82], [x + 8, y - 95]], lg(x, y, x + 96, y, 'rgba(255,238,150,0.6)', 'rgba(255,238,150,0)'));
  const p = [[x - 19, y], [x - 12, y - 86], [x + 12, y - 86], [x + 19, y]];
  poly(p, lg(x - 19, y, x + 19, y, '#ffffff', '#efe6e6', '#b9abc4'));
  clipped(() => path(p), () => { for (const [a, h] of [[-86, 14], [-54, 16], [-22, 16]]) rrect(x - 22, y + a, 44, h, 0, lg(x - 19, y, x + 19, y, '#f0604e', '#cf443f', '#8e2f4a')); });
  path(p); stroke(INK, 1.1); door(x, y - 1, 9, 15, '#3d7a83'); win(x, y - 46, 5, 8); win(x, y - 70, 4, 6);
  rrect(x - 17, y - 91, 34, 6, 1.5, '#4a4464', INK, .8); rrect(x - 9, y - 106, 18, 15, 2, '#ffe27a', INK, 1); for (const d of [-3, 3]) line([[x + d, y - 106], [x + d, y - 91]], '#8d6a50', 1);
  for (let k = -15; k <= 15; k += 6) line([[x + k, y - 91], [x + k, y - 97]], '#4a4464', 1); line([[x - 16, y - 97], [x + 16, y - 97]], '#4a4464', 1.2);
  g.beginPath(); g.moveTo(x - 13, y - 106); g.quadraticCurveTo(x, y - 128, x + 13, y - 106); g.closePath(); fill('#d9483f'); stroke(INK, 1); line([[x, y - 117], [x, y - 126]], '#4a4464', 1.4); ell(x, y - 127, 1.8, 1.8, '#ffd35c');
}
function harbourHouse(x, y, wall, roof, w = 38, h = 30) { cottage(x, y, { w, h, rh: 22, gable: true, wall, roof, shutters: rnd() < .5 ? '#3d7a83' : null, chimney: rnd() < .5 }); }
function porchlight_bay() {
  const isl = LAND.bay;
  // beach round the harbour
  const beach = [[870, 840], [884, 900], [936, 940], [1020, 944], [1082, 908], [1092, 842]];
  clipped(() => path(isl.pts), () => { ribbon(beach, 30, '#ffe3a4', 'rgba(255,240,200,0.6)'); });
  const quay = spline([[886, 836], [890, 894], [938, 930], [1018, 934], [1074, 898], [1082, 836]], 12, false);
  line(quay.map(([x, y]) => [x, y + 6]), '#7d6f86', 9); line(quay, '#d8cbc2', 9); line(quay, '#f2e8da', 3);
  quay.forEach(([x, y], i) => { if (i % 3 === 0) line([[x, y + 2], [x, y + 9]], 'rgba(60,45,80,0.45)', 1); if (i % 9 === 4) { rrect(x - 2, y - 7, 4, 7, 1.5, '#5a4660'); ell(x, y - 7, 2.6, 1.6, '#f2b63a'); } });
  road([[668, 930], [730, 940], [830, 948], [920, 976], [1020, 980], [1100, 952], [1122, 884], [1190, 872]], 10);
  road([[730, 940], [746, 880], [836, 848]], 7);
  speckle(isl, 80, tuft('rgba(56,126,66,0.7)'));
  const L = [], add = (y, f) => L.push([y, f]);
  const cols = ['#ffd98a', '#f7a48e', '#a9d8d0', '#fbeccc', '#b9c9f0', '#f6c1cf'], roofs = ['#c9503f', '#3f6d9c', '#d9763a', '#3f8a7c'];
  [[696, 900], [748, 866], [798, 840], [852, 836], [706, 980], [762, 1006], [822, 990], [884, 1018], [956, 1028], [1032, 1022], [1150, 852], [1108, 1000]].forEach(([x, y], i) => add(y, () => i % 3 === 1 ? cottage(x, y, { w: 46, h: 25, wall: cols[(i * 5) % 6], roof: roofs[(i * 3 + 1) % 4], dormer: true, chimney: true }) : harbourHouse(x, y, cols[(i * 5) % 6], roofs[(i * 3 + (i >> 2)) % 4], i === 3 ? 30 : 34 + (i * 7) % 11, i === 3 ? 46 : 25 + (i * 5) % 9)));
  [[666, 882, .8], [690, 848, .9], [774, 814, .7], [660, 960, .85], [800, 910, .9], [830, 912, .7], [1120, 832, .8], [1090, 1022, .7], [912, 1004, .65], [732, 920, .7]].forEach(([x, y, s]) => add(y, () => tree(x, y, s)));
  add(940, () => lighthouse(1208, 938));
  [[768, 942], [860, 960], [946, 978], [1060, 964], [1140, 910]].forEach(([x, y]) => add(y, () => person(x, y)));
  add(906, () => { for (const [x, y, c] of [[764, 902, '#e2604f'], [780, 906, '#f2b03a']]) { rrect(x - 7, y - 9, 14, 9, 1, '#a8774f', INK, .7); poly([[x - 10, y - 14], [x + 10, y - 14], [x + 8, y - 19], [x - 8, y - 19]], c, INK, .7); line([[x - 8, y - 14], [x - 8, y - 8]], '#6d4a43', 1); line([[x + 8, y - 14], [x + 8, y - 8]], '#6d4a43', 1); } });
  add(958, () => fence([[880, 958], [930, 966], [988, 964]], '#f4e6cc', 6));
  add(964, () => lanternString(1010, 960, 1084, 944, 5));
  sorted(L);
  jetty(918, 878, 48, -10); jetty(1040, 872, 52, 8); jetty(982, 908, 30, 0);
  sailboat(960, 868, .9); sailboat(1018, 908, .6, '#ffe6b8', '#3f79a4', -1); for (const [x, y, c] of [[922, 912, '#e8a33c'], [1052, 882, '#35a58c'], [908, 862, '#d9534a']]) { ell(x + 1, y + 3, 13, 3, 'rgba(16,60,110,0.3)'); g.beginPath(); g.moveTo(x - 13, y - 3); g.lineTo(x + 13, y - 3); g.quadraticCurveTo(x + 8, y + 5, x, y + 4); g.quadraticCurveTo(x - 9, y + 5, x - 13, y - 3); fill(c); stroke(INK, .8); ell(x, y - 3, 10, 2.4, '#8a5a43'); }
}

// ---------------- KELP HOLLOW ----------------
function kelp(x, y, h, s = 1, c = '#3c9a62') {
  const pts = []; const ph = R(0, 6);
  for (let i = 0; i <= 8; i++) pts.push([x + Math.sin(ph + i * .9) * 6 * s * (i / 8 + .3), y - h * i / 8]);
  const sp = spline(pts, 5, false); line(sp, dim(c, .25), 2.6 * s);
  for (let i = 3; i < sp.length; i += 4) { const [px, py] = sp[i], d = (i % 8 < 4) ? 1 : -1; ell(px + d * 6 * s, py - 3 * s, 7 * s, 2.6 * s, d > 0 ? lit(c, .18) : c, -d * .6); }
}
function coral(x, y, s = 1, c = '#ff7f8e', kind = 0) {
  if (kind === 0) { const br = (px, py, a, l, w) => { const ex = px + Math.cos(a) * l, ey = py + Math.sin(a) * l; line([[px, py], [ex, ey]], c, w); if (l > 6 * s) { br(ex, ey, a - .55, l * .7, w * .72); br(ex, ey, a + .5, l * .72, w * .72); } else ell(ex, ey, w * .7, w * .7, lit(c, .4)); }; br(x, y, -1.9, 11 * s, 4 * s); br(x, y, -1.25, 10 * s, 4 * s); }
  else if (kind === 1) { for (const [dx, h] of [[-8, 18], [0, 27], [8, 14]]) { rrect(x + dx * s - 3.6 * s, y - h * s, 7.2 * s, h * s, 3.6 * s, lg(x + (dx - 4) * s, y, x + (dx + 4) * s, y, lit(c, .3), c, dim(c, .25)), INK, .6); ell(x + dx * s, y - h * s + 1.6, 3 * s, 1.5 * s, dim(c, .45)); } }
  else if (kind === 2) { ell(x, y - 6 * s, 12 * s, 8 * s, rg(x - 4 * s, y - 10 * s, 18 * s, lit(c, .35), c, dim(c, .25)), 0, INK, .6); for (let k = -8; k <= 8; k += 4) curve(x + k * s, y - 12 * s, x + (k + 3) * s, y - 7 * s, x + k * s, y - 1, dim(c, .3), 1); }
  else { g.beginPath(); g.moveTo(x, y); g.arc(x, y - 4 * s, 16 * s, Math.PI * 1.08, Math.PI * 1.92); g.closePath(); fill(rgba(c, .85)); for (let a = 1.12; a < 1.92; a += .1) line([[x, y], [x + Math.cos(a * Math.PI) * 16 * s, y - 4 * s + Math.sin(a * Math.PI) * 16 * s]], lit(c, .45), 1); }
}
function fish(x, y, s = 1, c = '#ffb23e', f = 1) { g.save(); g.translate(x, y); g.scale(s * f, s); poly([[-7, 0], [-13, -5], [-11, 0], [-13, 5]], c, INK, .6); ell(0, 0, 9, 5.4, c, 0, INK, .7); ell(-1, 1.6, 6, 2, lit(c, .5)); line([[-1, -5], [-2, 5]], '#fff8ea', 1.8); ell(4.6, -1.2, 1.4, 1.4, '#221a30'); ell(4.2, -1.6, .5, .5, '#fff'); g.restore(); }
function turtle(x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s); g.rotate(-.12); const skin = '#9fd06a';
  for (const [px, py, rx, ry, a] of [[11, 10, 14, 5, .8], [-17, 9, 9, 4, -.5], [13, -10, 13, 4.6, -.8], [-17, -8, 8, 3.6, .5]]) ell(px, py, rx, ry, skin, a, INK, 1);
  ell(27, -2, 9, 7, skin, -.1, INK, 1); ell(30, -4, 1.6, 1.8, '#221a30'); curve(30, 1, 33, 2, 35, 0, '#44602f', 1); poly([[-22, -2], [-30, 0], [-22, 3]], skin, INK, .8);
  ell(0, 0, 24, 16, rg(-7, -7, 36, '#d9b45c', '#8d8a3e', '#4d6140'), 0, INK, 1.2); ell(0, 0, 20, 12.6, null, 0, '#f0d98a', 1.2);
  const hexa = [[-8, -5], [1, -8], [9, -4], [8, 5], [-1, 8], [-9, 4]]; poly(hexa, 'rgba(255,224,130,0.3)', '#4f5c33', 1.2); for (const [a, b] of hexa) line([[a, b], [a * 2.3, b * 1.95]], '#4f5c33', 1.1); g.restore();
}
function bubble(x, y, r, kind = 0) {
  shadow(x, y + r * .62, r * 1.15, r * .3, .35);
  ell(x, y + r * .58, r * .96, r * .3, lg(x - r, y, x + r, y, '#ffc18a', '#c26160'), 0, INK, 1);
  const p = () => { g.beginPath(); g.arc(x, y, r, 0, TAU); };
  glow(x, y + r * .2, r * 1.7, '#ffe9a0', .4);
  p(); fill(rg(x, y + r * .3, r * 1.3, 'rgba(255,240,190,0.8)', 'rgba(150,235,232,0.45)', 'rgba(120,200,240,0.7)'));
  clipped(p, () => {
    ell(x, y + r * .56, r, r * .36, '#8fce7c'); ell(x, y + r * .48, r * .8, r * .22, '#c3e58c');
    const k = r / 38, b = y + r * .48, roof = () => pick(['#e4604f', '#8a5bb8', '#e89a3a', '#3f79a4']);
    const hut = (dx, w, h, gable, c = roof()) => cottage(x + dx * k, b, { w: w * k, h: h * k, rh: 13 * k, gable, roof: c, wall: '#fff0d4', dw: 5.5 * k });
    if (kind === 0) { hut(-13, 21, 17, true, '#e4604f'); hut(9, 17, 29, true, '#3f79a4'); tree(x + 24 * k, b + 1, .5 * k, '#3fa070'); person(x - 1 * k, y + r * .66, undefined, .8 * k); person(x + 17 * k, y + r * .66, undefined, .7 * k); }
    else if (kind === 1) { hut(-7, 26, 17, false, '#8a5bb8'); tree(x + 18 * k, b, .7 * k, '#3fa070'); person(x + 10 * k, y + r * .64, undefined, .85 * k); }
    else if (kind === 2) { for (let j = -20; j <= 20; j += 8) for (let q = 0; q < 2; q++) { const px = x + j * k, py = b - 2 + q * 6 * k; line([[px, py], [px, py - 7 * k]], '#4f9c4c', 1.6); ell(px, py - 8 * k, 3 * k, 3 * k, pick(['#ff6f61', '#ffd25c', '#ff9fb6', '#9fd45a'])); } person(x + 4 * k, y + r * .66, '#e9a23b', .85 * k); tree(x - 2 * k, b - 8 * k, .55 * k, '#3fa070'); }
    else if (kind === 3) { windmill(x - 4 * k, b, .55 * k, .5); tree(x + 17 * k, b, .55 * k, '#3fa070'); person(x - 19 * k, y + r * .62, undefined, .8 * k); }
    else { hut(-10, 22, 16, true, '#e89a3a'); lantern(x + 14 * k, b - 16 * k, k); line([[x + 14 * k, b], [x + 14 * k, b - 10 * k]], '#6b4640', 1.6); tree(x + 23 * k, b, .45 * k, '#3fa070'); person(x + 7 * k, y + r * .66, undefined, .8 * k); }
  });
  p(); stroke('rgba(232,255,255,0.95)', 2.4); g.beginPath(); g.arc(x, y, r - 5, 3.5, 4.55); stroke('rgba(255,255,255,0.9)', 4); g.beginPath(); g.arc(x, y, r - 5, .3, .85); stroke('rgba(255,255,255,0.55)', 2.4); ell(x - r * .25, y - r * .66, 3, 2.2, '#fff');
  rrect(x - 6, y - r - 4, 12, 6, 2, '#e8896a', INK, .7);
}
function tube(a, b, sag = 6) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + sag;
  curve(a[0], a[1], mx, my, b[0], b[1], 'rgba(46,96,130,0.75)', 17); curve(a[0], a[1], mx, my, b[0], b[1], 'rgba(178,244,238,0.92)', 13); curve(a[0], a[1] - 3.6, mx, my - 3.6, b[0], b[1] - 3.6, 'rgba(255,255,255,0.9)', 2);
  for (let i = 1; i < 6; i++) { const t = i / 6, u = 1 - t, x = u * u * a[0] + 2 * u * t * mx + t * t * b[0], y = u * u * a[1] + 2 * u * t * my + t * t * b[1]; ell(x, y, 2.4, 7.4, null, 0, 'rgba(232,137,106,0.95)', 2); }
}
function kelp_hollow() {
  const cx = 955, cy = 582;
  const rim = coast([[668, 586], [712, 492], [830, 446], [960, 454], [1090, 438], [1212, 494], [1244, 590], [1196, 682], [1078, 724], [950, 712], [820, 728], [708, 678]], 3);
  g.save(); for (const [w, a] of [[80, .12], [52, .16], [28, .25]]) { path(rim); stroke(`rgba(186,255,226,${a})`, w); }
  path(rim); fill(rg(cx, cy - 30, 330, '#54c9c6', '#2596ad', '#19628f')); g.restore();
  clipped(() => path(rim), () => {
    // sandy bed
    for (const [x, y, rx, ry] of [[955, 650, 220, 70], [800, 610, 110, 52], [1110, 620, 110, 52], [955, 545, 150, 46]]) ell(x, y, rx, ry, rg(x, y, rx, 'rgba(244,232,170,0.75)', 'rgba(150,222,180,0.3)', 'rgba(80,180,180,0)'));
    for (let i = 0; i < 6; i++) { const x = 720 + i * 92; poly([[x, 430], [x + 34, 430], [x - 40, 730], [x - 110, 730]], 'rgba(210,255,240,0.08)'); }
    for (let i = 0; i < 150; i++) { const x = R(690, 1220), y = R(470, 710); curve(x, y, x + R(4, 10), y - R(2, 6), x + R(12, 22), y + R(-2, 2), 'rgba(210,255,235,0.28)', 1.2); }
    g.filter = 'blur(12px)'; path(shift(rim, 0, 16)); stroke('rgba(8,34,86,0.6)', 30); g.filter = 'none';
    for (const [x, y, h] of [[700, 624, 104], [718, 646, 130], [738, 668, 86], [1204, 628, 122], [1184, 654, 96], [1220, 596, 90], [816, 540, 62], [1096, 532, 70], [1112, 544, 52], [800, 552, 46], [868, 714, 58], [1056, 718, 66]]) kelp(x, y, h, 1.1, pick(['#3f9e5c', '#5cae4c', '#2f8a70']));
    for (const [x, y, s] of [[762, 690, 1.6], [1160, 690, 1.4], [700, 590, 1], [900, 706, 1], [1010, 710, 1.1], [1216, 560, 1]]) pebble(x, y, '#5d8aa0', s * 2);
  });
  const hubs = [[955, 586, 62], [808, 530, 37], [830, 650, 40], [1096, 520, 36], [1094, 650, 42]];
  tube([955, 605], [808, 540]); tube([955, 610], [830, 660]); tube([955, 604], [1096, 532]); tube([955, 612], [1094, 660]); tube([808, 545], [830, 645], 2); tube([1096, 535], [1094, 640], 2);
  [1, 3, 0, 2, 4].forEach((i) => bubble(...hubs[i], i));
  [[752, 690, 1, '#ff7f8e', 0], [792, 706, 1, '#ffb347', 1], [896, 694, 1.1, '#c884e8', 3], [925, 706, .9, '#ff9bb0', 2], [995, 694, 1, '#ffd25c', 0], [1026, 706, .9, '#ff7f8e', 1], [1160, 700, 1.1, '#c884e8', 0], [1188, 682, 1, '#ff9b52', 3], [716, 562, .8, '#ff9bb0', 2], [1190, 540, .8, '#ffb347', 1], [876, 500, .7, '#ff7f8e', 0], [1036, 492, .75, '#c884e8', 2], [736, 602, .9, '#ffd25c', 3], [1176, 604, .8, '#ff7f8e', 2]].forEach(([x, y, s, c, k]) => coral(x, y, s, c, k));
  turtle(893, 489, 1.15);
  for (const [x, y, f, c] of [[1020, 498, -1, '#ffb23e'], [1040, 510, -1, '#ffb23e'], [1050, 490, -1, '#ffc95c']]) fish(x, y, 1, c, f);
  for (const [x, y] of [[752, 560], [770, 572], [754, 582]]) fish(x, y, .95, '#ff7d6b', 1);
  for (const [x, y] of [[1160, 576], [1180, 588]]) fish(x, y, .9, '#8fd8ff', -1);
  fish(892, 650, .9, '#f2e25c', 1); fish(1025, 650, .8, '#ff9bd0', -1); fish(952, 690, .9, '#ff7d6b', -1);
  for (let i = 0; i < 46; i++) { const x = R(720, 1190), y = R(470, 690), r = R(1.2, 3.4); ell(x, y, r, r, null, 0, 'rgba(235,255,255,0.8)', 1); }
  // surface: rim, ripples, lily of light
  path(rim); stroke('rgba(225,255,246,0.9)', 3); path(rim); g.setLineDash([26, 14, 6, 18]); stroke('rgba(255,255,255,0.6)', 7); g.setLineDash([]);
  for (const [x, y] of [[680, 540], [1228, 644], [1180, 470], [714, 694], [900, 440]]) { pebble(x, y, '#c9b7a4', 2); pebble(x + 15, y + 4, '#b5a3a8', 1.2); }
}

function fjord() {
  const w = coast([[318, 232], [350, 250], [372, 286], [414, 318], [452, 350], [488, 392], [470, 430], [420, 436], [398, 396], [384, 362], [348, 330], [338, 288], [308, 244]], 2);
  path(w); stroke('#ffffff', 9); path(w); stroke('#98a6cc', 4);
  poly(w, lg(320, 240, 450, 420, '#1d4f86', '#2b78a8', '#4fb8d4'));
  clipped(() => path(w), () => { path(shift(w, 9, 3)); g.filter = 'blur(5px)'; stroke('rgba(12,30,80,0.55)', 16); g.filter = 'none'; for (let i = 0; i < 24; i++) { const x = R(320, 480), y = R(250, 420); line([[x - 6, y], [x + 6, y]], 'rgba(255,255,255,0.55)', 1.2); } });
  // cliffs of the fjord mouth
  for (const [x, y, s] of [[352, 250, 1.4], [330, 274, 1.1], [370, 342, 1.2], [392, 374, 1], [426, 310, 1.3], [462, 348, 1.5]]) pebble(x, y, '#8c95ba', s * 1.5);
  longship(402, 372, .62, true); longship(352, 280, .42, false, -1);
}
function karst(x, y, w, h) {
  shadow(x + 6, y, w * 1.3, 8, .2);
  const p = () => { g.beginPath(); g.moveTo(x - w, y); g.bezierCurveTo(x - w * .6, y - h * .25, x - w * .8, y - h, x - w * .1, y - h); g.bezierCurveTo(x + w * .75, y - h * 1.02, x + w * .5, y - h * .3, x + w * 1.05, y); g.closePath(); };
  p(); fill(lg(x - w, y - h, x + w, y, '#b9d3bc', '#6f9c9c', '#4d6f92'));
  clipped(p, () => { for (let i = 0; i < 16; i++) { const px = x + R(-.6, .6) * w, py = y - R(.1, .9) * h; curve(px, py, px + R(-2, 4), py + 8, px + R(-1, 3), py + R(10, 22), 'rgba(48,66,110,0.45)', 1.3); } for (let i = 0; i < 9; i++) leafBall(x + R(-.7, .7) * w, y - R(.1, .8) * h, R(4, 7), '#4c8f6c', 8); });
  p(); stroke(INK, .9);
  leafBall(x - w * .25, y - h, 8, '#3f8862', 14); leafBall(x + w * .2, y - h + 2, 7, '#4f9a68', 12);
  for (let i = 0; i < 3; i++) ell(x + R(-w, w), y - R(2, 14), R(20, 34), 5, 'rgba(236,250,255,0.55)');
}
