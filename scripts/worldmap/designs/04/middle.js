// ---- LANTERN VALLEY (middle left)
reseed(5);
// wooded foothills, snow thinning into green
function foothill(x, y, w, h, col, snow) {
  const top = rough([[x - w / 2, y], [x - w * .3, y - h * .55], [x - w * .08, y - h], [x + w * .1, y - h * .78], [x + w * .26, y - h * .88], [x + w / 2, y]], .14, 3, false);
  const p = () => path(top, false);
  const gr = g.createLinearGradient(0, y - h, 0, y + 4); gr.addColorStop(0, col); gr.addColorStop(.6, col); gr.addColorStop(1, col + '00'); p(); g.closePath(); fill(gr);
  path(top.slice(3, -3), false); ink(1.2);
  clipped(() => path(top), () => { for (let k = 0; k < 26; k++) { const sx = x + rnd(0, w * .45), sy = y - rnd(0, h); line(sx, sy, sx + 5, sy + 9, .7, 'rgba(70,56,40,.5)'); } });
  for (let k = 0; k < w / 11; k++) { const sx = x + rnd(-w * .4, w * .4), sy = y - rnd(0, h * .45); spruce(sx, sy, rnd(11, 19), snow, snow ? '#4a7a6a' : '#4f8a58'); }
}
foothill(118, 418, 120, 44, '#c2ccb0', true); foothill(206, 410, 170, 56, '#d4ddcc', true); foothill(306, 420, 104, 30, '#a9bc88', false); foothill(548, 418, 130, 48, '#cfd8c2', true); foothill(652, 432, 160, 58, '#b4c49a', true); foothill(736, 444, 90, 34, '#a8b874', false); foothill(140, 444, 120, 30, '#8fb46c', false); foothill(590, 456, 140, 36, '#96b866', false); foothill(284, 440, 100, 26, '#9cbc6e', false);
// paddies: level steps following the hill's contour, each with an earth bank and standing water
function terraces(x, y) {
  const lv = [];
  for (let k = 0; k < 5; k++) lv.push({ cx: x - k * 11, cy: y - k * 16, rx: 98 - k * 15, ry: 31 - k * 3.6, ph: rnd(TAU) });
  const ring = (L, s = 1, dy = 0) => Array.from({ length: 28 }, (_, i) => { const a = i / 28 * TAU, w = 1 + .07 * Math.sin(a * 3 + L.ph) + .04 * Math.sin(a * 5 - L.ph); return [L.cx + Math.cos(a) * L.rx * w * s, L.cy + Math.sin(a) * L.ry * w * (s < 1 ? s - .04 : s) + dy]; });
  shadow(x + 8, y + 22, 100, 20);
  lv.forEach((L, k) => {
    // bank: the earth face below this step
    smooth(ring(L, 1, 9)); fill('#9a6a44'); ink(1.3);
    for (let i = 1; i < 26; i++) { const a = .1 + i / 26 * (Math.PI - .2), w = 1 + .07 * Math.sin(a * 3 + L.ph) + .04 * Math.sin(a * 5 - L.ph), px = L.cx + Math.cos(a) * L.rx * w, py = L.cy + Math.sin(a) * L.ry * w; line(px, py + 2, px - 1, py + 7.5, .8, 'rgba(58,34,22,.7)'); }
    // grassy bund, then the water mirror inside it
    smooth(ring(L)); fill('#8fae4e'); ink(1.2);
    const inner = () => smooth(ring(L, .9));
    inner(); fill(['#8cc4c6', '#a6d4cc', '#94cac8', '#b4dcd0', '#a0d0ca'][k]);
    clipped(inner, () => {
      smooth(ring(L, .9, -4)); ink(5, 'rgba(40,96,110,.28)');
      for (let r = 0; r < 4; r++) for (let i = 3; i < 25; i++) { const a = i / 28 * Math.PI, s = .83 - r * .15, px = L.cx + Math.cos(a) * L.rx * s + (r % 2) * 3, py = L.cy + Math.sin(a) * L.ry * s; if (k % 2 === 0 ? r < 2 : r === 0) { line(px, py, px - 1.6, py - 4, .9, '#4f7a30'); line(px, py, px + 1.6, py - 4, .9, '#4f7a30'); } }
      for (let i = 0; i < 9; i++) { const px = L.cx + rnd(-L.rx, L.rx) * .7, py = L.cy + rnd(0, L.ry) * .8; line(px - 6, py, px + 6, py, .9, 'rgba(255,252,236,.95)'); }
    });
    inner(); ink(.9);
  });
  // wooded crown on the top step and a farmer at work
  const T = lv[4];
  for (const [dx, dy, r] of [[-26, -1, 9], [-10, -5, 11], [8, -4, 9], [-18, 4, 7]]) tree(T.cx + dx, T.cy + dy, r, '#4f8a5a', '#7fae66');
  person(x + 66, y + 4, '#4f7a9a', .9); shape([[x + 60, y - 8], [x + 66, y - 14], [x + 72, y - 8]], '#e3ac42', .9);
  for (const [px, py] of [[x - 86, y + 26], [x - 40, y + 39], [x + 34, y + 40], [x + 82, y + 26]]) tuft(px, py);
}
terraces(182, 482);
// the wooded shoulder the steps are cut from: it takes up their left ends, so they open to the right
(function () {
  const S0 = [[78, 530], [80, 484], [92, 438], [112, 408], [138, 398], [152, 412], [132, 426], [138, 444], [120, 458], [126, 478], [108, 492], [112, 512], [96, 532]];
  const p = () => smooth(S0); p(); fill('#739c56'); ink(1.4);
  clipped(p, () => { wash(88, 500, 16, 40, '40,80,60', .6, 8); });
  for (const [x, y, r] of [[122,414,8],[104,428,10],[134,407,7],[96,450,10],[112,446,8],[92,474,9],[108,468,8],[90,498,10],[100,518,9]]) tree(x, y, r, '#4f8a5a', '#7fae66');
})();
hill(566, 520, 150, 76, '#6f9e5c'); for (const [x, y, r] of [[520,500,9],[540,484,11],[564,474,10],[590,486,12],[612,502,9],[532,512,8],[600,516,8]]) tree(x, y, r, '#4f8a5a', '#7fae66'); spruce(622, 522, 24, false, '#3f7858'); spruce(508, 520, 20, false, '#3f7858');
river([[636,424],[566,446],[470,470],[432,520],[470,580],[420,636],[340,660],[300,706],[244,738],[140,754],[50,746]], 2, 27);
for (const [x, y, r] of [[638,424,8],[626,430,5],[648,430,5]]) rock(x, y, r);
roads([[[[101,590],[134,602],[220,590],[300,602],[380,560],[436,548],[488,556],[500,590],[560,594],[640,594],[700,590],[800,570],[870,582],[950,590],[1030,580],[1110,560],[1190,566],[1270,580],[1350,610],[1420,650],[1520,660],[1620,636],[1680,590],[1720,570]], 7],
  [[[300,602],[290,640],[230,668],[170,686],[124,681]], 5], [[[950,590],[940,640],[980,690],[970,742]], 6]]);
// curved tile roof: the eaves sweep up
function tileRoof(x, y, w, h, col) {
  const p = () => { g.beginPath(); g.moveTo(x - w / 2 - 9, y - 6); g.quadraticCurveTo(x - w / 2 + 2, y - 1, x - w * .26, y - h); g.lineTo(x + w * .26, y - h); g.quadraticCurveTo(x + w / 2 - 2, y - 1, x + w / 2 + 9, y - 6); g.quadraticCurveTo(x + w / 2, y + 4, x + w * .3, y + 2); g.lineTo(x - w * .3, y + 2); g.quadraticCurveTo(x - w / 2, y + 4, x - w / 2 - 9, y - 6); g.closePath(); };
  p(); fill(col);
  clipped(p, () => { for (let k = -w / 2 - 6; k <= w / 2 + 6; k += 4.6) curve(x + k * .55, y - h, x + k * .72, y - h * .35, x + k, y + 3, .9, 'rgba(190,206,224,.6)'); ell(x + w * .42, y - h * .3, w * .3, h, 'rgba(20,20,50,.3)'); });
  p(); ink(1.3);
  line(x - w * .28, y - h, x + w * .28, y - h, 3.4); for (const s of [-1, 1]) curve(x + s * w * .27, y - h, x + s * w * .33, y - h - 1, x + s * w * .33, y - h - 6, 2.4);
  line(x - w * .3, y + 2, x + w * .3, y + 2, 1.8, '#d9a14a');
}
function lantern(x, y, s = 1) { ell(x, y + 5 * s, 6.5 * s, 7 * s, 'rgba(255,208,100,.28)'); line(x, y - 2, x, y + 1, .7); ell(x, y + 5 * s, 3.6 * s, 4.4 * s, '#e0503c', 1); line(x - 2.4 * s, y + 1 * s, x + 2.4 * s, y + 1 * s, 1.4); line(x - 2.4 * s, y + 9 * s, x + 2.4 * s, y + 9 * s, 1.4); ell(x - .6, y + 5 * s, 1.1 * s, 2.6 * s, '#ffb066'); line(x, y + 9.5 * s, x, y + 13 * s, 1, '#d9a14a'); }
function hall(x, y, w, col = '#48597a', wall = '#f3e6cc', two = false) {
  shadow(x + 4, y + 2, w * .68, 6);
  rect(x - w / 2 - 3, y - 4, w + 6, 5, '#c4ab8c', 1);
  rect(x - w / 2, y - 21, w, 17, wall, 1.2);
  for (const k of [-.5, -.22, .22, .5]) line(x + k * w, y - 21, x + k * w, y - 4, 2.4, '#a8442f');
  door(x, y - 4, 8, 13, '#8c3a2a');
  for (const k of [-.36, .36]) { rect(x + k * w - 4, y - 17, 8, 8, '#6f98a0', .9); line(x + k * w, y - 17, x + k * w, y - 9, .6); line(x + k * w - 4, y - 13, x + k * w + 4, y - 13, .6); }
  tileRoof(x, y - 21, w, two ? 11 : w * .4, col);
  if (two) { const t = y - 32; rect(x - w * .28, t - 14, w * .56, 14, '#e9c9a0', 1.2); for (const k of [-.17, 0, .17]) windowPane(x + k * w - 3, t - 11, 6, 7, k === 0); line(x - w * .36, t - 1, x + w * .36, t - 1, 2, '#a8442f'); tileRoof(x, t - 14, w * .62, w * .24, col); }
  lantern(x + (rnd() < .5 ? -1 : 1) * (w * .5 + 4), y - 24, .7);
}
function pagoda(x, y) {
  shadow(x + 8, y + 2, 42, 9); rect(x - 34, y - 7, 68, 9, '#c4ab8c', 1.3);
  let by = y - 7;
  for (let i = 0; i < 4; i++) {
    const w = 46 - i * 8, h = 17 - i;
    rect(x - w / 2, by - h, w, h, '#f3e6cc', 1.2);
    for (const k of [-.5, -.18, .18, .5]) line(x + k * w, by - h, x + k * w, by, 2, '#a8442f');
    if (!i) door(x, by, 9, 13, '#8c3a2a'); else windowPane(x - 4, by - h + 4, 8, 6, true);
    tileRoof(x, by - h, w + 8, 13 - i * .5, '#3f5074'); by -= h + 11;
  }
  line(x, by + 1, x, by - 22, 2.4, '#8a6a30'); for (let k = 0; k < 3; k++) ell(x, by - 4 - k * 5, 4.5 - k, 2.2, '#e9b64c', 1); ell(x, by - 22, 3, 3, '#e9b64c', 1);
}
function blossom(x, y, r) {
  shadow(x + r * .3, y, r, r * .28);
  curve(x, y, x - r * .25, y - r * .7, x + r * .05, y - r * 1.3, r * .24, '#6e4434'); curve(x - r * .07, y - r * .7, x - r * .5, y - r, x - r * .7, y - r * 1.35, r * .12, '#6e4434'); curve(x - r * .02, y - r * .85, x + r * .4, y - r, x + r * .65, y - r * 1.4, r * .11, '#6e4434');
  for (const [dx, dy, k, c] of [[-.62,-1.42,.55,'#e98ca8'],[.6,-1.46,.52,'#e98ca8'],[0,-1.82,.66,'#f4a9bd'],[-.3,-1.42,.46,'#f4a9bd'],[.3,-1.36,.42,'#ee98b0']]) {
    const cx = x + dx * r, cy = y + dy * r, rr = k * r;
    g.beginPath(); for (let i = 0; i <= 8; i++) { const a = i / 8 * TAU, px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr * .82; if (!i) g.moveTo(px, py); else { const am = a - TAU / 16; g.quadraticCurveTo(cx + Math.cos(am) * rr * 1.32, cy + Math.sin(am) * rr * 1.08, px, py); } } fill(c); ink(.9, '#8a3f58');
    for (let i = 0; i < rr; i++) ell(cx + rnd(-rr, rr) * .7, cy + rnd(-rr, rr) * .55, 1.3, 1.3, pick(['#ffe0e8', '#fff2f4', '#cf6488']));
  }
  for (let i = 0; i < 7; i++) ell(x + rnd(-r * 1.4, r * 1.4), y + rnd(-4, 5), 1.8, 1.1, '#f4a9bd', 0, rnd(3));
}
function bamboo(x, y, n) { for (let i = 0; i < n; i++) { const bx = x + i * 6 + rnd(-2, 2), h = rnd(30, 48); curve(bx, y, bx + 2, y - h / 2, bx + 5, y - h, 2.6, '#6f9a48'); for (let k = 8; k < h; k += 10) { line(bx + 1, y - k, bx + 5, y - k - .5, .9); curve(bx + 3, y - k, bx + 10, y - k - 6, bx + 13, y - k - 1, 2, '#4f8a4a'); } } }
function archBridge(x, y, s, a) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
  shadow(2, 13, 38, 5);
  const deck = () => { g.beginPath(); g.moveTo(-42, 10); g.quadraticCurveTo(0, -30, 42, 10); g.lineTo(27, 12); g.quadraticCurveTo(0, -14, -27, 12); g.closePath(); };
  deck(); fill('#dcc4a0'); ink(1.5);
  for (let k = -32; k <= 32; k += 8) { const t = (k + 42) / 84, yy = 10 - 40 * 2 * t * (1 - t); line(k, yy, k * .9, yy + 6, .7); line(k, yy, k, yy - 11, 2, '#a8442f'); ell(k, yy - 12, 1.6, 1.6, '#e9b64c', .7); }
  curve(-42, -1, 0, -41, 42, -1, 3, '#c24a34'); g.restore();
}
bamboo(96, 560, 6); bamboo(520, 614, 5);
function pavilion(x, y, s) { shadow(x + 4, y + 2, 26 * s, 5); rect(x - 20 * s, y - 4, 40 * s, 5, '#c4ab8c', 1); for (const k of [-15, -5, 5, 15]) line(x + k * s, y - 4, x + k * s, y - 22 * s, 2.2, '#a8442f'); line(x - 16 * s, y - 9, x + 16 * s, y - 9, 1.6, '#a8442f'); tileRoof(x, y - 22 * s, 32 * s, 17 * s, '#3f6470'); ell(x, y - 41 * s, 2.6, 3.4, '#e9b64c', 1); person(x - 4, y - 4, '#4f7a9a', .8); lantern(x + 12 * s, y - 21 * s, .6); }
function store(x, y) { shadow(x + 4, y + 2, 22, 5); rect(x - 15, y - 8, 30, 8, '#8d8078', 1.2); rect(x - 14, y - 32, 28, 24, '#fbf6e8', 1.2); for (let i = x - 14; i < x + 14; i += 6) line(i, y - 8, i + 6, y - 1, .7); door(x, y - 8, 8, 12, '#4a3438'); windowPane(x - 4, y - 29, 8, 5); tileRoof(x, y - 32, 30, 13, '#48597a'); }
pagoda(358, 546);
hall(150, 582, 44, '#3f6470', '#f3e6cc', true); store(100, 590); hall(216, 570, 34, '#526486'); pavilion(268, 598, .9);
hall(172, 640, 80, '#3f5074', '#f7ead0'); store(108, 640); hall(248, 652, 36, '#526486', '#f3e6cc', true); hall(124, 684, 34, '#56687e');
hall(532, 578, 72, '#3f6470'); store(600, 584); hall(604, 650, 40, '#5a4a6a', '#f3e6cc', true); pavilion(522, 654, 1.1); hall(588, 672, 34, '#526486'); hall(398, 696, 42, '#56687e', '#f3e6cc', true);
archBridge(452, 550, 1.04, .2);
// lantern boats on the canal
for (const [x, y] of [[436,622],[352,662],[492,462]]) { rowboat(x, y, '#9a5c36', -.45); lantern(x + 9, y - 14, .7); person(x - 3, y - 1, '#4f7a9a', .8); }
for (const [x, y, r] of [[316,546,17],[404,552,14],[310,500,15],[300,660,14],[284,694,12],[376,622,16],[604,540,13],[468,646,12],[646,690,15],[554,694,12],[84,684,15]]) blossom(x, y, r);
for (const [x, y] of [[388,592],[96,658],[330,590],[636,640],[356,712],[204,690]]) tree(x, y, rnd(10, 14), '#679a52', '#8fba62');
// lantern strings
for (const [a, b, c, d] of [[152,570,236,576],[230,606,306,600],[532,590,572,620]]) { curve(a, b - 26, (a + c) / 2, (b + d) / 2 - 8, c, d - 26, .9); line(a, b, a, b - 26, 1.6); line(c, d, c, d - 26, 1.6); for (const t of [.2, .4, .6, .8]) lantern(a + (c - a) * t, (1 - t) * (b - 26) + t * (d - 26) + Math.sin(t * Math.PI) * 9, .65); }
person(318, 604, '#4f7a9a'); person(330, 601, '#c2553c'); person(216, 594, '#d09a3a'); person(546, 638, '#7a5a9a');
for (let i = 0; i < 40; i++) tuft(rnd(90, 640), rnd(460, 700));

// ---- HEARTHMOOR (centre)
reseed(6);
for (const [x, y, w, h] of [[812,444,120,30],[1080,450,150,34],[1180,470,100,26]]) hill(x, y, w, h, '#b4bc5e');
for (const [x, y, r] of [[760,430,13],[786,446,11],[1020,434,12],[1044,446,15],[1150,442,12],[872,426,10],[1130,462,10]]) tree(x, y, r, '#8a9e48', '#c0bc54');
function field(P, col, ang, gap, crop) {
  shape(P, col, 1.3);
  const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]);
  hatch(() => path(P), Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), gap, ang, crop, 1.3);
  path(P); ink(1.3);
}
// open strip fields: curved furlongs that share their edges and follow the lie of the land
function furlong(tl, tr, br, bl, n, bend, across) {
  const L = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  // u runs over the strips, v along them
  const P = (u, v) => { const p = across ? L(L(tl, bl, u), L(tr, br, u), v) : L(L(tl, tr, u), L(bl, br, u), v), s = Math.sin(v * Math.PI) * bend + Math.sin(v * TAU) * bend * .25; return across ? [p[0], p[1] - s] : [p[0] + s, p[1]]; };
  const run = (u) => Array.from({ length: 17 }, (_, i) => P(u, i / 16));
  const FC = [['#eec350', 'rgba(150,96,20,.75)'], ['#a8b857', 'rgba(70,100,30,.75)'], ['#c99a62', 'rgba(100,60,30,.75)'], ['#f2d476', 'rgba(170,110,20,.7)']];
  for (let i = 0; i < n; i++) {
    const c = FC[(i + (across ? 1 : 0)) % 4];
    path([...run(i / n), ...run((i + 1) / n).reverse()]); fill(c[0]); ink(1);
    for (const f of [.3, .7]) { g.setLineDash(i % 2 ? [5, 2.5] : [2, 3]); path(run((i + f) / n), false); ink(1.2, c[1]); g.setLineDash([]); }
  }
  const edge = [...run(0), ...[...Array(9)].map((_, i) => P(i / 8, 1)), ...run(1).reverse(), ...[...Array(9)].map((_, i) => P(1 - i / 8, 0))];
  path(edge); ink(1.8);
  return P;
}
const F1 = furlong([766, 634], [856, 628], [838, 708], [742, 706], 6, 9, false);
const F2 = furlong([1048, 610], [1122, 602], [1126, 668], [1050, 680], 5, 6, true);
for (const [F, u, v] of [[F1, -.04, .2], [F1, -.02, .75], [F2, 1.02, -.02]]) { const [px, py] = F(u, v); tree(px, py, rnd(8, 10), '#7f9c46', '#b4be58'); }
river([[1106,430],[1132,478],[1200,522],[1186,600],[1214,668],[1266,716],[1330,776],[1304,850],[1384,920],[1430,980],[1466,1056]], 2, 25);
for (const [x, y, r] of [[1104,430,9],[1092,436,6],[1118,434,5]]) rock(x, y, r);
function keep(x, y) {
  shadow(x + 10, y + 2, 54, 11);
  const stone = (bx, by, w, h) => { rect(bx, by, w, h, '#cdbfa8', 1.4); for (let yy = by + 6, k = 0; yy < by + h; yy += 6, k++) { line(bx, yy, bx + w, yy, .6, 'rgba(75,46,37,.4)'); for (let xx = bx + 4 + (k % 2) * 5; xx < bx + w - 2; xx += 11) line(xx, yy - 6, xx, yy, .6, 'rgba(75,46,37,.4)'); } rect(bx + w * .68, by, w * .32, h, 'rgba(90,60,90,.2)', 0); };
  const crown = (bx, by, w) => { rect(bx - 3, by - 5, w + 6, 7, '#d8ccb6', 1.3); const n = Math.round(w / 10); for (let i = 0; i < n; i++) rect(bx - 3 + i * (w + 6 - 7) / (n - 1), by - 12, 7, 7, '#d8ccb6', 1.2); };
  stone(x - 25, y - 70, 50, 70); crown(x - 25, y - 70, 50);
  for (const s of [-1, 1]) { const tx = x + s * 31 - 10; stone(tx, y - 52, 20, 52); crown(tx, y - 52, 20); rect(tx + 8, y - 42, 4, 11, '#3e2a30', .8); }
  door(x, y, 16, 22, '#7a4a2c'); for (const k of [-10, 6]) { g.beginPath(); g.roundRect(x + k, y - 58, 5, 13, [3, 3, 0, 0]); fill('#3e2a30'); ink(.9); }
  windowPane(x - 4, y - 41, 8, 8, true);
  line(x, y - 82, x, y - 112, 1.8); g.beginPath(); g.moveTo(x, y - 112); g.quadraticCurveTo(x + 14, y - 116, x + 26, y - 108); g.quadraticCurveTo(x + 13, y - 106, x, y - 101); g.closePath(); fill('#c2453a'); ink(1.1);
}
function thatch(x, y, w, gable = false) { cottage(x, y, { w, h: 14, rh: gable ? 22 : 19, roof: pick(['#e3ac42', '#d99a38', '#ecbc50']), wall: pick(['#f7e9c8', '#f2dcb4']), tex: 'thatch', gable, timber: true, chimney: rnd() < .5 }); }
function barn(x, y) { shadow(x + 5, y + 2, 40, 6); rect(x - 28, y - 16, 56, 16, '#b07c50', 1.3); for (let i = x - 22; i < x + 28; i += 6) line(i, y - 16, i, y, .7); rect(x - 9, y - 13, 18, 13, '#6b4028', 1.1); line(x - 9, y - 13, x + 9, y, 1); line(x + 9, y - 13, x - 9, y, 1); const P = [[x - 36, y - 12], [x - 24, y - 36], [x - 10, y - 44], [x + 14, y - 43], [x + 27, y - 34], [x + 36, y - 12], [x + 12, y - 16], [x, y - 21], [x - 12, y - 16]]; shape(P, '#d99a38', 1.3); roofTexture(P, x - 36, y - 44, x + 36, y - 12, 'thatch'); path(P); ink(1.3); }
function watermill(x, y) { cottage(x, y, { w: 36, h: 22, rh: 17, roof: '#8d7a68', wall: '#cdbfa8', gable: true, tex: 'shingle' }); const wx = x + 25, wy = y - 9; ell(wx, wy, 15, 15, null, 3.6); ell(wx, wy, 15, 15, null, 1.6, 0, '#a57344'); for (let a = 0; a < TAU; a += TAU / 10) { line(wx, wy, wx + Math.cos(a) * 19, wy + Math.sin(a) * 19, 2, '#6b4028'); } ell(wx, wy, 3, 3, '#e9b64c', 1); for (let i = 0; i < 9; i++) ell(wx + rnd(-14, 14), wy + rnd(14, 20), rnd(2, 4), 2, '#f2fbf6', .7); }
const th = (x, y, o) => cottage(x, y, { h: 14, rh: 19, tex: 'thatch', timber: true, roof: pick(['#e3ac42', '#d99a38', '#ecbc50', '#c98a34']), wall: pick(['#f7e9c8', '#f2dcb4']), ...o });
keep(950, 528);
barn(830, 524); th(784, 558, { w: 28, gable: true, rh: 22 }); th(842, 572, { w: 34, wing: 1 });
th(1052, 516, { w: 48 }); th(1112, 540, { w: 28, gable: true, rh: 24, h: 18 }); th(1052, 562, { w: 30, chimney: false });
th(788, 616, { w: 30, h: 18, rh: 24, gable: true }); th(872, 626, { w: 56, rh: 21 }); barn(1002, 644); th(906, 682, { w: 36, wing: -1 }); th(1030, 696, { w: 30, gable: true }); watermill(1152, 652);
// sheepfold
function sheep(x, y, s = 1, f = 1) { g.save(); g.translate(x, y); g.scale(s * f, s); shadow(0, 0, 10, 2.6); for (const k of [-5, -2, 3, 6]) line(k, -5, k, 0, 1.7); g.beginPath(); for (let i = 0; i <= 9; i++) { const a = i / 9 * TAU, px = Math.cos(a) * 9, py = -9 + Math.sin(a) * 6; if (!i) g.moveTo(px, py); else g.quadraticCurveTo(Math.cos(a - .35) * 12, -9 + Math.sin(a - .35) * 8.5, px, py); } fill('#fdf7e8'); ink(1); ell(9.5, -11, 3.6, 4.2, '#4e3a38', .9, -.4); line(8, -14.5, 5.5, -13.5, 1.6); ell(10.5, -12, .7, .7, '#fff'); curve(-4, -10, -2, -7, 1, -9, .7); g.restore(); }
fence([[1068,708],[1100,698],[1170,694],[1182,734],[1150,746],[1072,742],[1068,708]], 9);
sheep(1092,724); sheep(1122,714,.9,-1); sheep(1150,730); sheep(1114,736,.8); sheep(1158,710,.75,-1); sheep(1036,592,.9,-1); 
fence([[1086,576],[1130,578],[1140,560]], 8); 
function haystack(x, y) { shadow(x + 3, y, 13, 3); g.beginPath(); g.moveTo(x - 11, y); g.quadraticCurveTo(x - 12, y - 17, x, y - 21); g.quadraticCurveTo(x + 12, y - 17, x + 11, y); g.closePath(); fill('#e8b84a'); ink(1.1); for (let i = -8; i <= 8; i += 3.5) curve(x, y - 20, x + i, y - 12, x + i * 1.1, y - 1, .6, 'rgba(115,74,24,.7)'); line(x, y - 20, x, y - 26, 1.4); }
haystack(750, 626); haystack(1012, 664); haystack(898, 558);
// well
rect(930, 604, 20, 11, '#cdbfa8', 1.2); line(933, 604, 933, 589, 1.8); line(947, 604, 947, 589, 1.8); shape([[926, 591], [940, 580], [954, 591]], '#b8503e', 1.2);
for (const [x, y, r] of [[746,512,13],[764,500,10],[1006,530,12],[1176,544,13],[980,556,10],[1010,724,12]]) tree(x, y, r, '#7f9c46', '#b4be58');
person(964, 586, '#b8463c'); person(892, 590, '#3f6f8c'); person(953, 622, '#d0953a'); person(1066, 596, '#7a5a3a');
for (let i = 0; i < 46; i++) tuft(rnd(740, 1180), rnd(470, 740));
// a field gate where the lane meets the furlongs
fence([[766,713],[786,712]], 11); fence([[806,712],[828,714]], 11);

// ---- PALM OASIS (middle right)
reseed(7);
function dune(x, y, w, h, lean = .15) {
  const cx = x + w * lean, cy = y - h * .82;
  const body = () => { g.beginPath(); g.moveTo(x - w / 2, y); g.bezierCurveTo(x - w * .24, y - h * .25, cx - w * .14, cy, cx, cy); g.bezierCurveTo(cx + w * .1, cy, x + w * .3, y - h * .3, x + w / 2, y); g.quadraticCurveTo(x, y + h * .14, x - w / 2, y); };
  const gr = g.createLinearGradient(0, cy, 0, y); gr.addColorStop(0, '#ffdc94'); gr.addColorStop(1, 'rgba(250,204,124,0)'); body(); fill(gr);
  const crest = () => { g.moveTo(cx, cy); g.bezierCurveTo(cx - w * .02, cy + h * .3, cx + w * .12, cy + h * .5, cx + w * .02, y); };
  const side = () => { g.beginPath(); crest(); g.lineTo(x + w / 2, y); g.bezierCurveTo(x + w * .3, y - h * .3, cx + w * .1, cy, cx, cy); };
  const sg = g.createLinearGradient(0, cy, 0, y); sg.addColorStop(0, 'rgba(214,116,62,.8)'); sg.addColorStop(1, 'rgba(214,116,62,0)'); side(); fill(sg);
  g.beginPath(); crest(); ink(1.3, 'rgba(120,62,34,.8)');
  g.beginPath(); g.moveTo(x - w * .34, y - h * .2); g.bezierCurveTo(x - w * .2, y - h * .34, cx - w * .14, cy, cx, cy); g.bezierCurveTo(cx + w * .1, cy, x + w * .24, y - h * .42, x + w * .34, y - h * .24); ink(1.3);
  for (let k = 1; k < 4; k++) curve(x - w * .3 + k * 8, y - k * h * .12, x - w * .1, y - k * h * .16 - 4, cx - 8, cy + k * h * .22, .8, 'rgba(160,92,48,.55)');
}
for (const [x, y, w, h, l] of [[1300,478,170,44,.18],[1420,466,150,34,.1],[1700,490,190,52,.14],[1786,530,130,38,-.05],[1590,470,120,28,.2],[1760,660,160,36,.12],[1290,672,120,24,.2]]) dune(x, y, w, h, l);
for (let i = 0; i < 60; i++) { const x = rnd(1250, 1800), y = rnd(470, 710); curve(x, y, x + 8, y - 3, x + 17, y, .8, 'rgba(160,96,50,.45)'); }
function palm(x, y, h, lean = 8) {
  shadow(x + h * .22, y + 1, h * .3, h * .08);
  const tx = x + lean, ty = y - h;
  g.beginPath(); g.moveTo(x - 3.4, y); g.quadraticCurveTo(x - 2 + lean * .1, y - h * .6, tx - 2, ty); g.lineTo(tx + 2, ty); g.quadraticCurveTo(x + 3 + lean * .1, y - h * .6, x + 3.4, y); g.closePath(); fill('#b07c48'); ink(1.1);
  for (let k = .1; k < .92; k += .11) { const px = x + lean * k * k, py = y - h * k; curve(px - 3, py - 1, px, py + 2, px + 3, py - 1, .8); }
  const L = h * .62;
  for (const [dx, dy, c] of [[-.7,-.45,'#4c8a4a'],[.62,-.52,'#4c8a4a'],[-.05,-.72,'#5d9a48'],[-1,.08,'#5d9a48'],[1,.02,'#5d9a48'],[-.62,.5,'#74ac4c'],[.66,.52,'#74ac4c']]) {
    const ex = tx + dx * L, ey = ty + dy * L, mx = tx + dx * L * .55, my = ty + dy * L * .5 - L * .4;
    g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(mx, my - 6, ex, ey);
    for (let t = .85; t > .1; t -= .15) { const qx = (1 - t) ** 2 * tx + 2 * (1 - t) * t * mx + t * t * ex, qy = (1 - t) ** 2 * ty + 2 * (1 - t) * t * (my + 7) + t * t * ey; g.lineTo(qx + dx * 3, qy + 7); g.lineTo(qx - dx * 1, qy + 1); }
    g.closePath(); fill(c); ink(.9, '#2e4a28'); curve(tx, ty, mx, my - 1, ex, ey, .8, '#2e4a28');
  }
  for (const [dx, dy] of [[-4, 3], [3, 4], [0, 7]]) ell(tx + dx, ty + dy, 2.2, 3.4, '#e89a34', .8);
}
// pool
const POOL = [[1430,580],[1478,552],[1548,560],[1596,546],[1644,572],[1630,612],[1566,628],[1520,612],[1466,630],[1424,610]];
smooth(POOL.map((p) => [1534 + (p[0] - 1534) * 1.2, 588 + (p[1] - 588) * 1.3])); fill('#a9c25c'); ink(1.1, 'rgba(90,100,40,.7)');
smooth(POOL); fill('#4fbcb8'); ink(1.8);
clipped(() => smooth(POOL), () => { wash(1530, 570, 90, 24, '190,240,226', .95, 8); smooth(POOL); ink(10, 'rgba(30,110,130,.3)'); for (let i = 0; i < 16; i++) { const x = rnd(1440, 1620), y = rnd(560, 622); line(x, y, x + rnd(7, 15), y, .9, 'rgba(255,255,246,.85)'); } });
for (let i = 0; i < 40; i++) { const a = rnd(TAU); tuft(1534 + Math.cos(a) * 120 * rnd(.96, 1.1), 590 + Math.sin(a) * 48 * rnd(1, 1.15)); }
function mud(x, y, w, h, o = {}) {
  const col = o.col || pick(['#f6dcac', '#e9b98a', '#fdeecb', '#efcb94']);
  shadow(x + 7, y + 1, w * .68, 6);
  const block = (bx, by, bw, bh) => {
    g.beginPath(); g.moveTo(bx - bw / 2 - 1.5, by); g.lineTo(bx - bw / 2 + 1, by - bh); g.quadraticCurveTo(bx - bw / 2 + 2, by - bh - 8, bx - bw / 2 + 5, by - bh - 3); g.quadraticCurveTo(bx, by - bh - 1, bx + bw / 2 - 5, by - bh - 3); g.quadraticCurveTo(bx + bw / 2 - 2, by - bh - 8, bx + bw / 2 - 1, by - bh); g.lineTo(bx + bw / 2 + 1.5, by); g.closePath(); fill(col); ink(1.3);
    rect(bx + bw / 2 - bw * .2, by - bh, bw * .2, bh - 1, 'rgba(160,80,60,.22)', 0); line(bx - bw / 2 + 2, by - bh + 2, bx + bw / 2 - 2, by - bh + 2, 2.2, '#c98a5c');
    for (let i = bx - bw / 2 + 5; i < bx + bw / 2 - 3; i += 7) { ell(i, by - bh + 6, 1.4, 1.4, '#6b4028', .7); line(i, by - bh + 7, i + 2, by - bh + 11, .7, 'rgba(100,60,40,.45)'); }
  };
  if (o.up) { block(x + w * .16 * o.up, y - h + 2, w * .52, 15); g.beginPath(); g.roundRect(x + w * .16 * o.up - 3, y - h - 8, 6, 8, [3, 3, 0, 0]); fill('#5a3a40'); ink(.9); }
  if (o.dome) { g.beginPath(); g.arc(x + w * .16, y - h, w * .22, Math.PI, 0); fill('#fdf3dc'); ink(1.3); line(x + w * .16, y - h - w * .22, x + w * .16, y - h - w * .22 - 5, 1.4); }
  block(x, y, w, h);
  door(x - w * .14, y, 8.5, 13, o.door || pick(['#3f8a96', '#a8543a', '#3f6fa0']));
  for (const k of [.14, .32]) { if (w < 33 && k > .2) break; g.beginPath(); g.roundRect(x + k * w - 2.5, y - h + 12, 5, 8, [3, 3, 0, 0]); fill('#5a3a40'); ink(.9); }
  if (o.awn) { shape([[x + 2, y - 15], [x + w / 2 + 2, y - 15], [x + w / 2 + 8, y - 8], [x + 6, y - 8]], o.awn, 1); line(x + w / 2 + 7, y - 8, x + w / 2 + 7, y, 1); for (let i = x + 10; i < x + w / 2; i += 8) line(i - 3, y - 15, i + 1, y - 8, 2, '#fbf1d6'); }
  for (const k of [0, 1]) if (rnd() < .6) ell(x + w / 2 + 5 + k * 6, y - 3, 2.8, 3.6, '#c2704a', .9);
}
mud(1346, 540, 38, 26, { up: -1 }); mud(1388, 556, 32, 22, { awn: '#c2553c' }); mud(1326, 586, 44, 24, { dome: 1 }); mud(1516, 526, 46, 27, { awn: '#3f8a96' }); mud(1564, 512, 34, 34, { up: 1 }); mud(1608, 530, 40, 22); mud(1688, 556, 46, 24, { up: -1 }); mud(1724, 582, 34, 22, { awn: '#d0913a' }); mud(1668, 618, 40, 22, { dome: 1 }); mud(1376, 636, 42, 22, { up: 1, awn: '#4f8f6a' }); mud(1432, 682, 34, 22);
// wind tower and market tent
rect(1634, 484, 20, 46, '#e9b98a', 1.3); rect(1631, 478, 26, 8, '#f6dcac', 1.2); for (const k of [1638, 1643, 1648]) rect(k, 488, 3, 14, '#5a3a40', .6); mud(1644, 532, 36, 18);
shadow(1578, 668, 30, 5); line(1556, 668, 1556, 646, 2); line(1600, 668, 1600, 646, 2); shape([[1548, 650], [1566, 632], [1592, 634], [1608, 650], [1594, 646], [1580, 652], [1566, 646]], '#c2553c', 1.2); rect(1560, 658, 36, 8, '#b98a5c', 1); for (let i = 1564; i < 1594; i += 8) ell(i, 657, 3, 3.6, '#c2704a', .8);
// domed well house
g.beginPath(); g.arc(1302, 618, 15, Math.PI, 0); fill('#fae6bc'); ink(1.3); mud(1302, 640, 30, 20);
for (const [x, y, h, l] of [[1298,540,46,-6],[1420,536,52,9],[1452,548,38,-7],[1476,536,56,5],[1762,556,48,8],[1458,506,36,-5],[1420,628,44,-10],[1722,668,46,9],[1304,676,34,-6],[1744,620,44,7],[1280,600,34,-6]]) palm(x, y, h, l);
function camel(x, y, s, f = 1) {
  g.save(); g.translate(x, y); g.scale(s * f, s); shadow(2, 0, 22, 4);
  for (const [a, b, c] of [[-11, -13, '#a8703c'], [10, 12, '#a8703c'], [-15, -16, '#c88c4c'], [6, 7, '#c88c4c']]) { g.beginPath(); g.moveTo(a, -17); g.lineTo(a - 1, -8); g.lineTo(b, 0); ink(3.8); g.beginPath(); g.moveTo(a, -17); g.lineTo(a - 1, -8); g.lineTo(b, 0); ink(2.2, c); }
  g.beginPath(); g.moveTo(-18, -20); g.bezierCurveTo(-19, -28, -12, -29, -8, -29); g.bezierCurveTo(-6, -41, 6, -41, 8, -28); g.quadraticCurveTo(12, -26, 15, -28); g.quadraticCurveTo(19, -34, 19, -40); g.quadraticCurveTo(21, -45, 25, -43); g.lineTo(31, -40); g.quadraticCurveTo(31, -36, 26, -36); g.lineTo(23, -36); g.quadraticCurveTo(24, -22, 14, -17); g.quadraticCurveTo(2, -12, -12, -15); g.quadraticCurveTo(-17, -16, -18, -20); g.closePath(); fill('#d69c58'); ink(1.2);
  curve(-18, -21, -23, -18, -21, -11, 1.3); ell(25, -40, .9, .9, INK); shape([[20, -43], [20, -48], [23.5, -43.5]], '#d69c58', .9);
  shape([[-8, -30], [-2, -36], [5, -30], [6, -20], [-9, -20]], '#c2453a', 1); line(-9, -23, 6, -23, 1.4, '#ffd46b');
  g.restore();
}
camel(1500, 692, .95); camel(1550, 696, .84); camel(1594, 690, .7); person(1460, 694, '#3f6fa0', 1.1); curve(1463, 683, 1472, 674, 1481, 662, .7);
person(1470, 648, '#fbf1d6'); person(1656, 648, '#c2553c'); person(1352, 612, '#3f8a96');
for (const [x, y, r] of [[1254,626,6],[1748,694,9],[1726,698,5],[1680,472,6]]) rock(x, y, r, '#dba874');
