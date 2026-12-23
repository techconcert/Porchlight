// ---- LANTERN VALLEY (middle left)
reseed(5);
// the northern range that turns snow into green
for (const [x, y, w, h, s, t] of [[108,404,104,62,.46,'#b7a8a0'],[186,400,128,78,.5,'#bba696'],[262,412,100,56,.4,'#c2a98c'],[548,404,118,72,.46,'#bba696'],[628,420,142,92,.52,'#b7a8a0'],[712,436,110,66,.4,'#c2a98c']]) mountain(x, y, w, h, s, t);
for (const [x, y, w, h, c] of [[140,432,130,38,'#8fb46c'],[590,452,150,40,'#96b866'],[282,430,100,30,'#9cbc6e'],[700,462,110,30,'#a6bc64']]) hill(x, y, w, h, c);
for (const [x, y, h] of [[92,436,30],[112,444,38],[240,428,28],[610,444,34],[632,458,28],[668,470,36],[310,422,24]]) spruce(x, y, h, false, '#4f8a64');
// rice terraces
function terraces(x, y, w, h, n) {
  const crest = () => { g.beginPath(); g.moveTo(x - w * .58, y + 4); g.bezierCurveTo(x - w * .4, y - h * .2, x - w * .32, y - h * 1.06, x - w * .06, y - h); g.bezierCurveTo(x + w * .14, y - h * .98, x + w * .1, y - h * .7, x + w * .28, y - h * .64); g.bezierCurveTo(x + w * .48, y - h * .56, x + w * .44, y - h * .14, x + w * .62, y + 2); g.quadraticCurveTo(x, y + h * .22, x - w * .58, y + 4); g.closePath(); };
  shadow(x + 6, y + 3, w * .52, 9); crest(); fill('#8fbe62');
  clipped(crest, () => {
    for (let i = 0; i < n; i++) {
      const yy = y - h + i * (h * 1.1 / n), sag = 6 + i * 2.2, ph = rnd(TAU);
      const edge = (o) => { const P = []; for (let k = 0; k <= 16; k++) { const t = k / 16; P.push([x - w * .56 + t * w * 1.12, yy + o + Math.sin(t * Math.PI) * sag + Math.sin(t * 9 + ph) * 2.4]); } return P; };
      const top = edge(0), low = edge(h * 1.1 / n * .66);
      const band = [...top, ...low.slice().reverse()];
      path(band); fill(['#a8d8c4', '#c3d766', '#8fcfc6', '#e0cf62'][i % 4]);
      clipped(() => path(band), () => { for (let a = x - w * .55; a < x + w * .55; a += 7) for (let b = yy; b < yy + h * .5; b += 5) { if (i % 2) line(a, b + sag * .5, a + 1, b + sag * .5 - 3.4, .9, '#5d7f2c'); else if (rnd() < .35) line(a, b + sag * .5, a + 7, b + sag * .5, .9, 'rgba(255,255,245,.85)'); } });
      path([...low, ...edge(h * 1.1 / n * .66 + 5).reverse()]); fill('#a2714a'); path(top, false); ink(1.1); path(low, false); ink(1);
    }
  });
  crest(); ink(1.5);
}
terraces(168, 522, 176, 92, 5); terraces(566, 540, 140, 68, 4);
tree(158, 436, 9, '#4f8a5a', '#7fae66'); tree(176, 442, 7, '#4f8a5a', '#7fae66'); spruce(216, 472, 24, false, '#3f7858'); tree(556, 476, 8, '#4f8a5a', '#7fae66'); spruce(596, 498, 22, false, '#3f7858');
river([[640,414],[566,446],[470,470],[432,520],[470,580],[420,636],[340,660],[300,706],[244,738],[140,754],[66,748]], 8, 30);
road([[120,600],[220,586],[300,600],[380,560],[436,548],[490,540],[600,590],[700,590],[800,570]], 7);
road([[300,600],[290,640],[220,668],[140,660]], 5);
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
pagoda(358, 546);
hall(128, 566, 46, '#3f6470', '#f3e6cc', true); hall(206, 556, 40, '#526486'); hall(262, 588, 52, '#3f5074'); hall(178, 640, 58, '#3f5074', '#f7ead0', true); hall(100, 620, 38, '#56687e'); hall(272, 648, 42, '#526486');
hall(520, 576, 48, '#3f6470'); hall(588, 624, 44, '#5a4a6a', '#f3e6cc', true); hall(512, 660, 52, '#526486'); hall(398, 690, 34, '#56687e');
archBridge(456, 556, 1.04, .2);
// lantern boats on the canal
for (const [x, y] of [[436,622],[352,662],[492,462]]) { rowboat(x, y, '#9a5c36', -.45); lantern(x + 9, y - 14, .7); person(x - 3, y - 1, '#4f7a9a', .8); }
for (const [x, y, r] of [[316,546,17],[404,552,14],[100,516,13],[224,506,11],[310,500,15],[154,604,15],[232,634,13],[376,622,16],[560,570,15],[468,646,12],[616,672,16],[554,694,12],[84,684,15]]) blossom(x, y, r);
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
// open strip fields
const FC = [['#eec350','rgba(150,96,20,.7)'],['#a8b857','rgba(70,100,30,.7)'],['#c99a62','rgba(100,60,30,.7)'],['#f2d476','rgba(170,110,20,.65)']];
for (let i = 0; i < 6; i++) { const x = 744 + i * 19, c = FC[i % 4]; field([[x + 22, 640], [x + 40, 638], [x + 22, 716], [x + 3, 718]], c[0], 1.8 , 4.2, c[1]); }
for (let i = 0; i < 5; i++) { const y = 610 + i * 16, c = FC[(i + 1) % 4]; field([[1040, y + 4], [1150, y - 8], [1154, y + 6], [1044, y + 18]], c[0], -.11, 4.6, c[1]); }
road([[800,570],[870,582],[950,590],[1030,580],[1110,560],[1190,566],[1270,580]], 7);
road([[950,590],[940,640],[980,690],[970,742]], 6);
river([[1098,400],[1132,468],[1200,520],[1186,600],[1214,668],[1266,716],[1330,776],[1304,850],[1384,920],[1430,980],[1462,1050]], 6, 26);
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
keep(950, 528);
thatch(842, 528, 44); thatch(794, 566, 34, true); thatch(1058, 522, 46); thatch(1110, 552, 34, true); thatch(874, 622, 48); thatch(800, 620, 36, true); thatch(1000, 634, 42); thatch(918, 682, 34, true); thatch(1036, 694, 38);
// sheepfold
function sheep(x, y, s = 1, f = 1) { g.save(); g.translate(x, y); g.scale(s * f, s); shadow(0, 0, 10, 2.6); for (const k of [-5, -2, 3, 6]) line(k, -5, k, 0, 1.7); g.beginPath(); for (let i = 0; i <= 9; i++) { const a = i / 9 * TAU, px = Math.cos(a) * 9, py = -9 + Math.sin(a) * 6; if (!i) g.moveTo(px, py); else g.quadraticCurveTo(Math.cos(a - .35) * 12, -9 + Math.sin(a - .35) * 8.5, px, py); } fill('#fdf7e8'); ink(1); ell(9.5, -11, 3.6, 4.2, '#4e3a38', .9, -.4); line(8, -14.5, 5.5, -13.5, 1.6); ell(10.5, -12, .7, .7, '#fff'); curve(-4, -10, -2, -7, 1, -9, .7); g.restore(); }
fence([[1068,708],[1100,698],[1170,694],[1182,734],[1150,746],[1072,742],[1068,708]], 9);
sheep(1092,724); sheep(1122,714,.9,-1); sheep(1150,730); sheep(1114,736,.8); sheep(1158,710,.75,-1); sheep(1036,592,.9,-1); sheep(764,598,.85);
fence([[742,590],[776,594]], 8); fence([[1086,576],[1130,578],[1140,560]], 8); fence([[826,646],[892,650]], 8);
function haystack(x, y) { shadow(x + 3, y, 13, 3); g.beginPath(); g.moveTo(x - 11, y); g.quadraticCurveTo(x - 12, y - 17, x, y - 21); g.quadraticCurveTo(x + 12, y - 17, x + 11, y); g.closePath(); fill('#e8b84a'); ink(1.1); for (let i = -8; i <= 8; i += 3.5) curve(x, y - 20, x + i, y - 12, x + i * 1.1, y - 1, .6, 'rgba(115,74,24,.7)'); line(x, y - 20, x, y - 26, 1.4); }
haystack(760, 642); haystack(1012, 664); haystack(898, 558);
// well
rect(930, 604, 20, 11, '#cdbfa8', 1.2); line(933, 604, 933, 589, 1.8); line(947, 604, 947, 589, 1.8); shape([[926, 591], [940, 580], [954, 591]], '#b8503e', 1.2);
for (const [x, y, r] of [[746,512,13],[764,500,10],[860,562,11],[1006,530,12],[1176,544,13],[980,556,10],[830,706,13],[862,716,10],[1010,724,12],[760,696,12]]) tree(x, y, r, '#7f9c46', '#b4be58');
person(964, 586, '#b8463c'); person(892, 590, '#3f6f8c'); person(953, 622, '#d0953a'); person(1066, 596, '#7a5a3a');
for (let i = 0; i < 46; i++) tuft(rnd(740, 1180), rnd(470, 740));
flowers(866, 668, 24, 9, '#e8604a', 14); flowers(1010, 490, 30, 9, '#fff2c0', 14);

// ---- PALM OASIS (middle right)
reseed(7);
function dune(x, y, w, h, lean = .15) {
  const cx = x + w * lean, cy = y - h * .82;
  const body = () => { g.beginPath(); g.moveTo(x - w / 2, y); g.bezierCurveTo(x - w * .24, y - h * .25, cx - w * .14, cy, cx, cy); g.bezierCurveTo(cx + w * .1, cy, x + w * .3, y - h * .3, x + w / 2, y); g.quadraticCurveTo(x, y + h * .14, x - w / 2, y); };
  const gr = g.createLinearGradient(0, cy, 0, y); gr.addColorStop(0, '#ffdc94'); gr.addColorStop(1, 'rgba(250,204,124,0)'); body(); fill(gr);
  const crest = () => { g.moveTo(cx, cy); g.bezierCurveTo(cx - w * .12, cy + h * .34, cx + w * .12, cy + h * .46, cx - w * .04, y); };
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
road([[1270,580],[1350,610],[1420,650],[1520,660],[1620,636],[1680,590],[1720,570]], 6);
mud(1346, 540, 38, 26, { up: -1 }); mud(1388, 556, 32, 22, { awn: '#c2553c' }); mud(1326, 586, 44, 24, { dome: 1 }); mud(1516, 526, 46, 27, { awn: '#3f8a96' }); mud(1564, 512, 34, 34, { up: 1 }); mud(1608, 530, 40, 22); mud(1688, 556, 46, 24, { up: -1 }); mud(1724, 582, 34, 22, { awn: '#d0913a' }); mud(1668, 618, 40, 22, { dome: 1 }); mud(1376, 636, 42, 22, { up: 1, awn: '#4f8f6a' }); mud(1432, 682, 34, 22);
// domed well house
g.beginPath(); g.arc(1302, 618, 15, Math.PI, 0); fill('#fae6bc'); ink(1.3); mud(1302, 640, 30, 20);
for (const [x, y, h, l] of [[1298,540,46,-6],[1420,536,52,9],[1452,548,38,-7],[1476,536,56,5],[1646,556,50,10],[1630,540,36,-5],[1420,628,44,-10],[1590,652,50,9],[1612,662,34,-6],[1744,620,44,7],[1280,600,34,-6]]) palm(x, y, h, l);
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
