// Shared shapes for the worlds.
function floatIsle(x, y, rx, d) {
  const ry = rx * .27;
  const under = [[x - rx, y], [x - rx * .86, y + d * .34], [x - rx * .55, y + d * .46], [x - rx * .4, y + d * .72], [x - rx * .1, y + d], [x + rx * .14, y + d * .68], [x + rx * .42, y + d * .74], [x + rx * .62, y + d * .4], [x + rx * .9, y + d * .25], [x + rx, y]];
  const u = rough(spline(under, false, 5), 2.5, .12);
  paint(u, '#b48868', { ink: 1.6, shade: .48, tex: () => { for (let i = 0; i < rx * .45; i++) { const px = x + R(-rx, rx), py = y + R(5, d * .7); curve([[px, py], [px + R(-3, 3), py + 8], [px + R(-4, 4), py + R(12, 22)]], 1, { alpha: .65 }); if (rnd() < .4) line([[px + 3, py], [px + 4, py + 9]], 2, { color: '#eac59a', alpha: .65 }); } } });
  for (let i = 0; i < rx / 13; i++) { const px = x + R(-rx * .9, rx * .9), l = R(10, 30); curve([[px, y + ry * .7], [px - 3, y + ry * .7 + l * .5], [px + 2, y + ry + l]], 1, { color: '#557a36' }); for (let k = 0; k < 4; k++) dot(px + R(-3, 3), y + ry * .8 + R(2, l), 1.8, '#6d9540'); }
  const top = rough(ell(x, y, rx + 3, ry + 2, 60), 2, .1);
  paint(top, '#a9c568', { ink: 1.7, shade: .2 });
  for (let i = 0; i < rx * .7; i++) { const a = R(0, 6.28), r = Math.sqrt(rnd()); tuft(x + Math.cos(a) * rx * r * .93, y + Math.sin(a) * ry * r * .9, '#5f813c'); }
}
function waterfall(x, y, len, w = 10) {
  const p = [[x - w / 2, y], [x + w / 2, y], [x + w * .8, y + len], [x - w * .7, y + len]];
  g.save(); trace(p); const q = g.createLinearGradient(0, y, 0, y + len); q.addColorStop(0, 'rgba(110,185,205,.98)'); q.addColorStop(.7, 'rgba(195,232,235,.85)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fill(); g.restore();
  for (let k = -1; k <= 1; k++) curve([[x + k * w * .3, y + 2], [x + k * w * .4, y + len * .45], [x + k * w * .55, y + len * R(.7, .92)]], 1.2, { color: '#ffffff' });
  for (const k of [-1, 1]) curve([[x + k * w / 2, y], [x + k * w * .6, y + len * .5], [x + k * w * .72, y + len * .8]], 1.1, { color: '#3d7088' });
}
function ropeBridge(x1, y1, x2, y2, sag = 18) {
  const at = (t, off) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + Math.sin(Math.PI * t) * sag + off];
  const n = Math.floor(Math.hypot(x2 - x1, y2 - y1) / 7);
  for (let i = 0; i <= n; i++) { const t = i / n; line([at(t, 0), at(t, -10)], 1, { color: '#6b452c' }); if (i < n) paint([at(t, -1), at(t + .8 / n, -1), at(t + .8 / n, 3.5), at(t, 3.5)], '#c2925c', { ink: .7 }); }
  for (const off of [-10, 3]) ink(Array.from({ length: 25 }, (_, i) => at(i / 24, off)), 1.3, { taper: false });
  for (const [x, y] of [[x1, y1], [x2, y2]]) line([[x, y + 4], [x, y - 15]], 3.2, { color: '#6b452c', taper: false });
}
function windmill(x, y, s = 1) {
  shadow(x, y, 20 * s);
  paint(P(x, y, s, [[-14, 0], [-9, -36], [9, -36], [14, 0]]), '#f2e3c4', { ink: 1.4 });
  paint(spline(P(x, y, s, [[-11, -35], [-8, -45], [0, -49], [8, -45], [11, -35]]), false, 3), '#9a4f3c', { ink: 1.3 });
  door(x, y, 7 * s, 11 * s, '#6d4430'); windowAt(x, y - 23 * s, 5 * s, 6 * s, { round: true });
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .42, c = Math.cos(a), sn = Math.sin(a), q = (l, w) => [x + (c * l - sn * w) * s, y - 39 * s + (sn * l + c * w) * s];
    paint([q(8, 1), q(32, 1), q(32, 9), q(8, 7)], '#fbf1da', { ink: 1, tex: () => { for (let l = 12; l < 32; l += 5) line([q(l, 1), q(l, 9)], .7); line([q(8, 4.5), q(32, 5)], .6); } }); line([q(0, 0), q(33, 0)], 2, { color: '#6b452c' }); }
  dot(x, y - 39 * s, 2.8 * s, INK);
}
function airship(x, y) {
  for (const d of [-22, 0, 22]) line([[x + d, y + 18], [x + d * .7, y + 36]], 1);
  paint(spline([[x - 24, y + 35], [x + 25, y + 35], [x + 17, y + 47], [x - 17, y + 47]], true, 3), '#a8663c', { ink: 1.3 });
  for (const d of [-10, 2, 13]) windowAt(x + d, y + 40, 5, 5, { glow: false });
  for (const d of [-1, 1]) paint([[x - 52, y + d * 5], [x - 74, y + d * 22], [x - 60, y + d * 2]], '#c65340', { ink: 1.2 });
  const env = ell(x, y, 62, 24, 40);
  paint(env, '#f3dca6', { ink: 1.6, shade: .34, tex: () => { for (const k of [-.55, 0, .55]) curve([[x - 62, y], [x - 30, y + k * 26], [x + 30, y + k * 26], [x + 62, y]], 1); paint([[x - 16, y - 30], [x, y - 30], [x, y + 30], [x - 16, y + 30]], '#d9694c', { ink: .8 }); } });
  line([[x - 72, y + 40], [x - 26, y + 40]], 1); paint(ell(x - 28, y + 40, 2, 9, 10), '#8a7a70', { ink: .8 });
}
function balloon(x, y) {
  for (const d of [-9, 9]) line([[x + d * 1.3, y + 20], [x + d * .6, y + 44]], 1);
  paint(spline([[x - 7, y + 43], [x + 7, y + 43], [x + 6, y + 54], [x - 6, y + 54]], true, 2), '#a8743c', { ink: 1.2, tex: () => { for (let q = 46; q < 54; q += 3) line([[x - 7, y + q], [x + 7, y + q]], .7); } });
  person(x, y + 51, '#47678f');
  paint(spline([[x, y - 36], [x + 24, y - 28], [x + 30, y - 6], [x + 16, y + 17], [x + 6, y + 27], [x - 6, y + 27], [x - 16, y + 17], [x - 30, y - 6], [x - 24, y - 28]], true, 4), '#e2634a', { ink: 1.5, shade: .34, tex: () => { paint(spline([[x, y - 38], [x + 12, y - 6], [x + 4, y + 28], [x - 4, y + 28], [x - 12, y - 6]], true, 3), '#f6dc92', { ink: .9 }); curve([[x - 3, y - 36], [x - 25, y - 8], [x - 7, y + 26]], .9); curve([[x + 3, y - 36], [x + 25, y - 8], [x + 7, y + 26]], .9); } });
}
function cloudrest() {
  seed(37);
  for (const [x, y, rx, ry, a] of [[730,52,46,16,.85],[1085,34,64,18,.9],[885,42,38,12,.7],[1290,258,54,18,.85],[688,224,44,18,.9]]) cloud(x, y, rx, ry, a);
  // far misty isles
  for (const [x, y, r] of [[706,148,26],[1284,160,22]]) { g.save(); g.globalAlpha = .55; floatIsle(x, y, r, r * 1.4); tree(x - 6, y, .6); tree(x + 9, y + 2, .5); g.restore(); }
  // far isle with windmill
  floatIsle(975, 108, 78, 66); windmill(985, 112, .95); thatchHouseIsle(933, 110, '#c65a44'); tree(1030, 110, .9); tree(912, 100, .7);
  ropeBridge(886, 140, 920, 112, 14); ropeBridge(1040, 112, 1105, 176, 20);
  // left isle
  floatIsle(798, 168, 108, 92);
  tree(718, 160, .95); tree(737, 150, .75); gableHouse(763, 176, { w: 30, h: 17, roof: '#b9503c', timber: '#7a5234' }); longHouse(820, 160, { w: 40, h: 14, rh: 15, roof: '#4f7a86' }); tree(858, 152, .85); gableHouse(862, 183, { w: 28, h: 16, roof: '#d08a3c' }); tree(890, 172, .7);
  flowers(805, 186, 14, 26); person(806, 184); waterfall(742, 192, 98, 12);
  // right isle
  floatIsle(1170, 196, 98, 88);
  tree(1092, 190, .8); gableHouse(1128, 196, { w: 30, h: 17, roof: '#4f7a86' }); windmill(1186, 186, .85); gableHouse(1232, 204, { w: 32, h: 18, roof: '#b9503c', timber: '#7a5234' }); tree(1258, 190, .7); person(1157, 210, '#d49a3a', -1); fence([[1148,218],[1180,222],[1212,218]]); waterfall(1218, 222, 84, 11);
  ropeBridge(868, 190, 920, 262, 14); ropeBridge(1018, 265, 1098, 215, 22);
  // near isle
  floatIsle(966, 270, 74, 54); longHouse(950, 270, { w: 38, h: 14, rh: 16, roof: '#b9503c' }); tree(1005, 272, .85); tree(911, 272, .7); gableHouse(988, 285, { w: 24, h: 14, roof: '#d08a3c' }); person(922, 285, '#6e8a4a');
  airship(1282, 72); balloon(680, 92);
  for (const [x, y, s] of [[850,80,.8],[873,92,.6],[1125,90,.75],[1105,100,.55]]) gull(x, y, s);
  for (const [x, y, rx, ry] of [[738,298,70,22],[1234,316,62,31],[828,346,96,19],[1140,356,56,14]]) cloud(x, y, rx, ry, .96);
}
function thatchHouseIsle(x, y, roof) { gableHouse(x, y, { w: 28, h: 16, roof }); }

// stone arch bridge crossing the canal, seen front-on and tilted across the water
function archBridge(x, y, L, rot) {
  g.save(); g.translate(x, y); g.rotate(rot);
  const h = L / 2;
  paint([...spline([[-h - 6, 4], [-h * .55, -13], [0, -21], [h * .55, -13], [h + 6, 4]], false, 4), [h + 6, 16], [h * .52, 16], ...spline([[h * .46, 16], [h * .28, 1], [0, -5], [-h * .28, 1], [-h * .46, 16]], false, 4), [-h - 6, 16]], '#cbbca6', { ink: 1.6, tex: stoneTex });
  curve([[-h * .5, 15], [-h * .3, -2], [0, -9], [h * .3, -2], [h * .5, 15]], 3, { color: '#9c8b78' });
  const rail = spline([[-h - 4, -2], [-h * .55, -19], [0, -27], [h * .55, -19], [h + 4, -2]], false, 4);
  for (let i = 0; i < rail.length; i += Math.floor(rail.length / 9)) line([[rail[i][0], rail[i][1] + 10], [rail[i][0], rail[i][1] - 1]], 2.6, { color: '#8a2f26', taper: false });
  ink(rail, 4.6, { taper: false }); ink(rail, 2.6, { taper: false, color: '#c2493a', alpha: 1 });
  g.restore();
}
function haystack(x, y, s = 1) { shadow(x, y, 13 * s); paint(spline(P(x, y, s, [[-13, 0], [-11, -13], [-4, -21], [0, -23], [5, -20], [11, -12], [13, 0], [0, 2]]), true, 3), '#e3b650', { ink: 1.2, tex: thatch('#e3b650') }); line([[x, y - 22 * s], [x, y - 28 * s]], 1.4); }
function dune(x, y, w, h) {
  const k = rnd() < .5 ? 1 : -1, peak = R(-.08, .12) * w * k;
  const crest = spline([[x - w * .5, y + R(2, 7)], [x - w * .36, y - h * R(.2, .35)], [x - w * .18, y - h * R(.55, .7)], [x + peak, y - h], [x + peak + w * .12, y - h * .74], [x + w * .34, y - h * R(.22, .4)], [x + w * .5, y + R(0, 6)]], false, 4);
  const fade = (col, y0, y1) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, rgba(col, .95)); q.addColorStop(1, rgba(col, 0)); return q; };
  trace([...crest, [x + w * .4, y + 16], [x - w * .4, y + 18]]); g.fillStyle = fade('#f8dc9a', y - h, y + 18); g.fill();
  const i0 = crest.findIndex((p) => p[1] <= y - h + 1.5); const side = k > 0 ? crest.slice(i0) : crest.slice(0, i0 + 1).reverse();
  const e = side[side.length - 1];
  trace([...side, ...spline([[e[0], e[1] + 4], [x + peak + k * w * .12, y - h * .3], [x + peak - k * w * .02, y - h * .55], [x + peak, y - h]], false, 4)]); g.fillStyle = fade('#d5975a', y - h, y + 14); g.fill();
  ink(crest, 1.5, { alpha: .75 }); curve([[x + peak, y - h], [x + peak + k * w * .04, y - h * .66], [x + peak - k * w * .05, y - h * .3], [x + peak + k * w * .02, y]], 1, { alpha: .55 });
  for (let i = 1; i < 4; i++) { const ox = -k * w * R(.1, .3); curve([[x + ox - 16, y - h * .5 + i * 8], [x + ox, y - h * .62 + i * 9], [x + ox + 18, y - h * .46 + i * 9]], .8, { color: '#b77b43', alpha: .6 }); }
}
function oasis() {
  seed(53);
  for (const [x, y, w, h] of [[1400,420,150,34],[1545,408,200,30],[1770,440,190,66],[1650,418,150,24],[1810,548,80,30],[1380,510,100,26],[1780,716,160,30],[1356,672,100,20]]) dune(x, y, w, h);
  wash(spline([[1452,562],[1520,500],[1650,505],[1735,562],[1680,628],[1548,632]], true, 8), '#9cb45a', { alpha: .75, spread: 8 });
  const pool = rough(spline([[1492,558],[1530,528],[1590,540],[1650,526],[1696,556],[1668,594],[1600,602],[1532,596]], true, 6), 3, .09);
  water(pool, '#198a98', '#6fd0c4', 10);
  for (let i = 0; i < 9; i++) waves(R(1525, 1665), R(554, 586), .55);
  duck(1622, 574, -1);
  for (let i = 0; i < 70; i++) { const a = R(0, 6.28); tuft(1594 + Math.cos(a) * R(112, 130), 566 + Math.sin(a) * R(46, 62), '#4f7a34'); }
  const wallRun = (x1, x2, y) => { paint([[x1, y], [x1, y - 11], [x2, y - 11], [x2, y]], '#e6c492', { ink: 1.2 }); for (let q = x1 + 3; q < x2 - 2; q += 8) paint([[q, y - 11], [q + 2.5, y - 15], [q + 5, y - 11]], '#eed3a4', { ink: .8 }); };
  road([[1446,556],[1456,610],[1520,656],[1590,648],[1668,658]], 8); road([[1484,498],[1540,488],[1606,500],[1664,486],[1724,512],[1746,560]], 7);
  const tower = (x, y) => put(y, () => { adobe(x, y, { w: 22, h: 46, col: '#eebf88' }); windowAt(x, y - 34, 6, 9, { round: true }); for (let q = -9; q <= 9; q += 6) paint([[x + q - 2, y - 49], [x + q, y - 56], [x + q + 2, y - 49]], '#f4d8a8'); });
  const court = (x, y) => put(y, () => { adobe(x, y, { w: 58, h: 20, col: '#f2d6a2' }); adobe(x - 17, y - 19, { w: 22, h: 14, col: '#e8b888' }); paint(spline([[x + 4, y - 24], [x + 7, y - 34], [x + 15, y - 38], [x + 23, y - 34], [x + 26, y - 24]], false, 3), '#3f9a98'); line([[x + 15, y - 38], [x + 15, y - 45]], 1.4); });
  tower(1474, 468); tower(1712, 494); tower(1700, 640); court(1452, 512); court(1610, 476); court(1530, 690); court(1762, 610);
  put(474, () => wallRun(1482, 1520, 470)); put(470, () => wallRun(1672, 1706, 474)); put(656, () => wallRun(1486, 1520, 658));
  for (const [x, y, w, o] of [[1462,482,38,{ upper: true, col: '#efd4a6' }],[1502,470,30,{ dome: true }],[1538,482,28,{ h: 20 }],[1646,478,42,{ upper: true, awning: '#3f7f86' }],[1688,488,30,{ h: 34 }],[1726,498,34,{ dome: true }],[1746,546,30,{ h: 22 }],[1430,546,34,{ awning: '#b4473c' }],[1420,590,26,{ h: 20 }],[1462,640,42,{ upper: true }],[1500,668,30,{ dome: true }],[1726,626,44,{ upper: true, awning: '#d49a3a' }],[1688,652,30,{ h: 34 }],[1572,682,38,{}],[1788,596,28,{ dome: true }]]) put(y, () => adobe(x, y, { w, ...o }));
  for (const [x, y, s] of [[1502,520,1],[1482,528,.8],[1566,512,1.1],[1622,505,.85],[1688,540,1.15],[1708,566,.8],[1500,610,.95],[1656,628,1.05],[1570,636,.75],[1412,500,.85],[1814,624,.95],[1418,612,.9]]) put(y, () => palm(x, y, s));
  // market stall, well and jars
  put(652, () => { const x = 1668, y = 678; shadow(x, y, 22); for (const d of [-18, 18]) line([[x + d, y], [x + d, y - 24]], 2, { color: '#7a5230' }); paint([[x - 17, y - 10], [x + 17, y - 10], [x + 17, y - 2], [x - 17, y - 2]], '#b98552', { ink: 1.1 }); for (let i = 0; i < 9; i++) dot(x - 13 + i * 3.3, y - 12 - (i % 2), 2.6, pick(['#e8842e', '#c6483a', '#8aa83e'])); paint(spline([[x - 23, y - 22], [x - 18, y - 30], [x + 18, y - 30], [x + 23, y - 22], [x + 12, y - 20], [x, y - 23], [x - 12, y - 20]], true, 3), '#d9684a', { ink: 1.2, tex: (a, b, c, d) => { for (let q = a; q < c; q += 10) { g.fillStyle = rgba('#fff0d0', .7); g.fillRect(q, b, 5, d - b); } } }); });
  for (const [x, y] of [[1492,648],[1501,652],[1750,626],[1452,478]]) put(y + 4, () => { paint(spline([[x - 3, y], [x - 5, y - 6], [x - 2, y - 10], [x - 3, y - 12], [x + 3, y - 12], [x + 2, y - 10], [x + 5, y - 6], [x + 3, y]], true, 2), '#b9693a', { ink: 1 }); });
  put(596, () => person(1480, 596, '#47678f')); put(660, () => person(1640, 678, '#f4efe0', 1)); put(615, () => person(1693, 606, '#b8493c', -1));
  flush();
  camel(1775, 700, 1, -1); camel(1826, 692, .9, -1); camel(1733, 694, .75, -1); person(1698, 692, '#f4efe0', -1); curve([[1701,682],[1708,668],[1714,676]], .8);
  camel(1362, 612, .85, 1);
  for (let i = 0; i < 12; i++) dot(1845 + i * 3 - (i > 6 ? 0 : 0), 700 + (i % 2) * 4, 1.3, rgba('#8a5a30', .7));
  for (const [x, y] of [[1400,440],[1610,420],[1330,452],[1832,570]]) { rock(x, y, 7, '#c29a78'); tuft(x + 12, y + 2, '#8a8a42'); tuft(x + 18, y - 1, '#8a8a42'); }
}

function coral(x, y, s, col) {
  const kind = Math.floor(rnd() * 3);
  if (kind === 0) { const br = (px, py, a, l, w) => { const ex = px + Math.cos(a) * l, ey = py + Math.sin(a) * l; line([[px, py], [ex, ey]], w + 1.6, { taper: false }); line([[px, py], [ex, ey]], w, { color: col, taper: false, alpha: 1 }); if (l > 6 * s) { br(ex, ey, a - R(.35, .7), l * .72, w * .75); br(ex, ey, a + R(.35, .7), l * .72, w * .75); } else dot(ex, ey, w * .6, lit(col, .4)); }; br(x, y, -1.57, 11 * s, 4.2 * s); }
  else if (kind === 1) for (const [d, h, w] of [[-7, 15, 4], [0, 23, 5], [8, 17, 4.4]]) { paint([[x + d * s - w * s * .7, y], [x + d * s - w * s, y - h * s], [x + d * s + w * s, y - h * s], [x + d * s + w * s * .7, y]], col, { ink: 1 }); paint(ell(x + d * s, y - h * s, w * s, 2.2 * s, 12), dk(col, .45), { ink: .9 }); }
  else paint(scallop(x, y - 8 * s, 13 * s, 10 * s, 9, .1), col, { ink: 1.1, tex: () => { for (let k = -2; k <= 2; k++) curve([[x + k * 4 * s, y + 2], [x + k * 7 * s, y - 8 * s], [x + k * 3 * s, y - 19 * s]], .9, { color: dk(col, .4) }); } });
}
function kelp(x, y, h, col = '#4d7f4a') { const sw = R(-9, 9); const s = spline([[x, y], [x + sw, y - h * .33], [x - sw * .6, y - h * .68], [x + sw * .5, y - h]], false, 5); ink(s, 3, { color: dk(col, .3), alpha: 1 }); for (let i = 3; i < s.length; i += 2) { const [px, py] = s[i], d = i % 4 < 2 ? 1 : -1; paint(spline([[px, py], [px + d * 6, py - 7], [px + d * 12, py - 9], [px + d * 8, py - 2], [px + d * 3, py + 2]], true, 2), i % 6 < 3 ? col : lit(col, .2), { ink: .7 }); } }
function fern(x, y, s = 1) { for (const a of [-2.7, -2.2, -1.6, -1, -.45]) { const l = R(13, 20) * s, e = [x + Math.cos(a) * l, y + Math.sin(a) * l * .8]; const sp = spline([[x, y], [(x + e[0]) / 2, Math.min(y, e[1]) - 4 * s], e], false, 3); ink(sp, 1, { color: '#3f6b36' }); sp.forEach(([px, py], i) => { if (i % 2 === 0) for (const d of [-1, 1]) line([[px, py], [px + d * 3.5 * s, py + 2 * s]], 1.3, { color: '#57884a' }); }); } }
function mushroom(x, y, s = 1) { paint([[x - 2 * s, y], [x - 1.4 * s, y - 6 * s], [x + 1.4 * s, y - 6 * s], [x + 2 * s, y]], '#f4ead2', { ink: .8 }); paint(spline([[x - 6 * s, y - 5 * s], [x - 4 * s, y - 10 * s], [x, y - 12 * s], [x + 4 * s, y - 10 * s], [x + 6 * s, y - 5 * s]], true, 3), '#c9483a', { ink: .9 }); dot(x - 2 * s, y - 8.5 * s, 1.1 * s, '#fff5e4'); dot(x + 2.4 * s, y - 7.5 * s, .9 * s, '#fff5e4'); }
