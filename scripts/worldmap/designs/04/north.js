// ---- FROSTFJORD (top left)
reseed(2);
function aurora() {
  for (const [rgb, y0, x0, x1, ph] of [['110,240,180', 58, 90, 640, 0], ['120,200,255', 76, 140, 560, 2], ['214,150,240', 46, 220, 660, 4]]) {
    for (let x = x0; x < x1; x += 3) { const a = Math.sin((x - x0) / (x1 - x0) * Math.PI) * (.6 + .4 * Math.sin(x / 9 + ph)), y = y0 + Math.sin(x / 62 + ph) * 15 + Math.sin(x / 27) * 4; const gr = g.createLinearGradient(0, y - 30, 0, y + 14); gr.addColorStop(0, `rgba(${rgb},0)`); gr.addColorStop(.75, `rgba(${rgb},${.7 * a})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(x, y - 30, 3.2, 44); }
  }
}
wash(330, 90, 300, 40, '60,70,140', .55, 30);
aurora();
for (const [x, y, w, h] of [[150,172,112,82],[232,158,128,98],[322,166,104,70],[408,150,108,80],[496,160,94,64],[96,218,84,58]]) mountain(x, y, w, h, .58, '#93a6c8');
function longhouse(x, y, w, roof = '#8b5a3e') {
  const h = 13, rh = w * .34;
  shadow(x + 5, y + 2, w * .62, 6);
  rect(x - w / 2, y - h, w, h, '#b67e52', 1.3);
  for (let i = x - w / 2 + 6; i < x + w / 2; i += 6) line(i, y - h, i, y, .8, 'rgba(75,40,25,.6)');
  const L = x - w / 2 - 5, R = x + w / 2 + 5, top = y - h - rh;
  const p = () => { g.beginPath(); g.moveTo(L, y - h + 3); g.quadraticCurveTo(x - w * .36, top + rh * .3, x - w * .34, top); g.quadraticCurveTo(x, top + rh * .34, x + w * .34, top); g.quadraticCurveTo(x + w * .36, top + rh * .3, R, y - h + 3); g.quadraticCurveTo(x, y - h - 4, L, y - h + 3); g.closePath(); };
  p(); fill(roof);
  clipped(p, () => { for (let k = 1; k < 7; k++) { const yy = top + k * rh / 6; curve(L, yy - 3, x, yy + rh * .28 - 3, R, yy - 3, .8, 'rgba(50,24,20,.6)'); for (let xx = L + (k % 2) * 4; xx < R; xx += 8) line(xx, yy, xx + 1, yy + 5, .7, 'rgba(50,24,20,.45)'); } });
  p(); ink(1.3);
  // snow along ridge
  g.beginPath(); g.moveTo(x - w * .34, top); g.quadraticCurveTo(x, top + rh * .34, x + w * .34, top); g.lineTo(x + w * .35, top + 6); for (let k = 5; k >= 0; k--) { const xx = x - w * .35 + k * w * .7 / 6; g.quadraticCurveTo(xx + w * .09, top + rh * .2 + 14 - Math.abs(k - 2.5) * 2, xx, top + 7 + (k % 5 ? rh * .17 : 0)); } g.closePath(); fill('#fbfdff'); ink(1);
  // crossed, carved gable ends
  for (const s of [-1, 1]) { const ex = x + s * w * .34; line(ex - s * 4, top + 9, ex + s * 5, top - 9, 2.2, '#5b3424'); line(ex + s * 3, top + 8, ex - s * 5, top - 7, 1.8, '#5b3424'); curve(ex + s * 5, top - 9, ex + s * 9, top - 12, ex + s * 7, top - 6, 1.6, '#5b3424'); }
  door(x, y, 9, 12, '#5f3624'); windowPane(x - w * .34, y - h + 4, 6, 5, true); windowPane(x + w * .27, y - h + 4, 6, 5, true);
}
function longship(x, y, s, stripe = '#c2453a', flip = 1) {
  g.save(); g.translate(x, y); g.scale(s * flip, s);
  for (let i = 0; i < 3; i++) curve(-38 + i * 8, 12 + i * 3, 0, 17 + i * 3, 34 - i * 8, 12 + i * 3, .9, 'rgba(38,84,100,.55)');
  line(0, -2, 0, -46, 2.4, '#6b4028');
  const sail = () => { g.beginPath(); g.moveTo(-20, -42); g.quadraticCurveTo(0, -46, 20, -42); g.quadraticCurveTo(28, -28, 19, -12); g.quadraticCurveTo(0, -8, -19, -12); g.quadraticCurveTo(-13, -28, -20, -42); };
  sail(); fill('#f8efd8'); clipped(sail, () => { for (let i = -18; i < 24; i += 12) { g.beginPath(); g.moveTo(i, -48); g.quadraticCurveTo(i + 6, -28, i, -6); g.lineTo(i + 6, -6); g.quadraticCurveTo(i + 12, -28, i + 6, -48); fill(stripe); } }); sail(); ink(1.2); line(-23, -42.5, 23, -42.5, 2, '#6b4028');
  g.beginPath(); g.moveTo(-34, -13); g.quadraticCurveTo(-30, 8, 0, 9); g.quadraticCurveTo(30, 8, 34, -12); g.quadraticCurveTo(22, -1, 0, -1); g.quadraticCurveTo(-24, -1, -34, -13); fill('#8a5532'); ink(1.3);
  curve(-30, -4, 0, 9, 30, -4, .9);
  curve(34, -12, 40, -24, 33, -25, 3, '#5b3424'); ell(33, -24, 3.4, 2.6, '#8a5532', .9); curve(-34, -13, -39, -22, -33, -22, 2.4, '#5b3424');
  for (let i = -20; i <= 20; i += 10) ell(i, -1 + (Math.abs(i) > 15 ? -1 : 0), 4.2, 4.2, i % 20 ? '#e9b64c' : '#4f7f8f', .9), ell(i, -1, 1.2, 1.2, INK);
  g.restore();
}
function rack(x, y, w) {
  line(x, y, x + 5, y - 22, 1.8, '#6b4028'); line(x + 10, y, x + 5, y - 22, 1.8, '#6b4028'); line(x + w - 10, y, x + w - 5, y - 22, 1.8, '#6b4028'); line(x + w, y, x + w - 5, y - 22, 1.8, '#6b4028'); line(x + 3, y - 21, x + w - 3, y - 21, 1.8, '#6b4028');
  for (let i = x + 10; i < x + w - 6; i += 7) { line(i, y - 21, i, y - 17, .7); ell(i, y - 12, 2, 5, '#d9b184', .8); path([[i - 2.5, y - 5], [i, y - 8], [i + 2.5, y - 5]]); fill('#d9b184'); ink(.7); }
}
for (const [x, y, h] of [[82,292,46],[104,308,58],[128,286,38],[80,338,42],[558,158,40],[580,166,50],[602,152,34],[622,318,42],[598,336,54],[548,152,30]]) spruce(x, y, h, true);
road([[150,330],[230,318],[300,330],[390,310],[470,322],[560,300]], 6);
road([[230,318],[220,270],[190,238],[230,200]], 5);
longhouse(178, 236, 60); longhouse(262, 188, 52, '#7c4c3a'); longhouse(352, 176, 56); longhouse(444, 182, 48, '#995f3c'); 
longhouse(158, 296, 56, '#995f3c'); longhouse(272, 314, 68); longhouse(372, 298, 50, '#7c4c3a'); longhouse(470, 306, 62); longhouse(548, 290, 46, '#995f3c');
function meadHall(x, y, w) {
  const h = 16, rh = w * .62; shadow(x + 5, y + 2, w * .7, 6);
  shape([[x - w / 2, y], [x - w / 2, y - h], [x, y - h - rh], [x + w / 2, y - h], [x + w / 2, y]], '#a96f46', 1.3);
  for (let i = x - w / 2 + 6; i < x + w / 2; i += 6) line(i, y - h - (1 - Math.abs(i - x) / (w / 2)) * rh, i, y, .8, 'rgba(75,40,25,.6)');
  for (const s of [-1, 1]) { shape([[x + s * (w / 2 + 9), y - 5], [x + s * (w / 2 + 1), y - h - 4], [x, y - h - rh - 3], [x, y - h - rh + 6], [x + s * (w / 2 - 3), y - h + 3]], '#fbfdff', 1.2); curve(x + s * (w / 2 + 9), y - 5, x + s * w * .2, y - h - rh * .5, x - s * 8, y - h - rh - 11, 2.6, '#5b3424'); curve(x - s * 8, y - h - rh - 11, x - s * 14, y - h - rh - 14, x - s * 11, y - h - rh - 7, 2, '#5b3424'); }
  door(x, y, 12, 17, '#5f3624'); ell(x, y - h - rh * .36, 4, 4, '#ffd46b', 1); windowPane(x - w * .36, y - 13, 6, 6, true); windowPane(x + w * .24, y - 13, 6, 6, true);
}
meadHall(268, 254, 40); meadHall(122, 328, 34); rack(190, 268, 46); rack(510, 340, 40);
for (const [x, y, h] of [[208,204,32],[305,170,28],[400,168,34],[490,186,30],[124,258,34],[322,330,40],[338,342,28],[420,340,36],[92,372,40],[218,346,34]]) spruce(x, y, h, true);
smoke(166, 190, .9); smoke(284, 265, .9); smoke(486, 260, .9);
// jetties into the fjord
function jetty(x, y, len, down = 1) { for (let i = 0; i < len; i += 7) rect(x - 8, y + i * down, 16, 6, '#b98a5c', 1); for (const s of [-9, 9]) for (let i = 4; i < len; i += 14) rect(x + s - 2, y + i * down - 2, 4, 8, '#6b4028', .9); }
jetty(392, 264, 22, -1);
longship(470, 224, .84); longship(566, 208, .68, '#3f6f8c', -1); longship(392, 236, .62, '#c2453a', -1);
for (const [x, y, r] of [[636,196,11],[662,214,7],[610,208,6],[340,232,6],[690,120,13],[712,140,7]]) { shape([[x - r, y], [x - r * .5, y - r * .6], [x + r * .3, y - r * .75], [x + r, y - r * .1], [x + r * .5, y + r * .25], [x - r * .6, y + r * .2]], '#f7fbff', 1); line(x - r * .6, y + 2, x + r * .5, y + 2, .8, '#7fa9c4'); }
person(212, 320, '#b8463c'); person(224, 320, '#3f6f8c'); person(420, 318, '#d0953a'); person(330, 312, '#4f7a52');
for (let i = 0; i < 70; i++) { const x = rnd(110, 610), y = rnd(190, 345); ell(x, y, rnd(1, 2), 1, 'rgba(130,160,200,.55)'); }

// ---- CLOUDREST (top centre): floating islands
reseed(3);
function cloud(x, y, s, a = 1) {
  const p = () => { const k = 1 + .35 * Math.sin(x * .13); g.beginPath(); g.moveTo(x - 50 * s * k, y); if (Math.sin(x * .7) > 0) { g.bezierCurveTo(x - 66 * s * k, y - 24 * s, x - 22 * s, y - 34 * s, x - 10 * s, y - 20 * s); g.bezierCurveTo(x, y - 33 * s * k, x + 28 * s, y - 28 * s, x + 26 * s, y - 13 * s); g.bezierCurveTo(x + 56 * s * k, y - 19 * s, x + 66 * s * k, y - 3 * s, x + 50 * s * k, y); } else { g.bezierCurveTo(x - 62 * s, y - 15 * s, x - 38 * s, y - 27 * s, x - 24 * s, y - 17 * s); g.bezierCurveTo(x - 20 * s, y - 40 * s, x + 18 * s, y - 40 * s, x + 22 * s, y - 18 * s); g.bezierCurveTo(x + 36 * s, y - 29 * s, x + 58 * s, y - 16 * s, x + 50 * s * k, y); } g.quadraticCurveTo(x, y + 9 * s, x - 50 * s * k, y); };
  g.save(); g.globalAlpha = a; p(); fill('#fdf6e6'); clipped(p, () => ell(x + 8 * s, y + 6 * s, 56 * s, 12 * s, 'rgba(150,170,220,.4)')); p(); ink(1.1, 'rgba(92,80,116,.75)');
  if (false) curve(x - 24 * s, y - 17 * s, x - 14 * s, y - 20 * s, x - 10 * s, y - 13 * s, .9, 'rgba(92,80,116,.6)'); curve(x + 22 * s, y - 8 * s, x + 4 * s, y - 2 * s, x - 14 * s, y - 7 * s, .9, 'rgba(92,80,116,.45)'); if (false) curve(x + 22 * s, y - 18 * s, x + 14 * s, y - 18 * s, x + 12 * s, y - 10 * s, .9, 'rgba(92,80,116,.6)'); g.restore();
}
function isle(x, y, rx, ry, depth) {
  const under = rough([[x - rx, y], [x - rx * .72, y + depth * .45], [x - rx * .3, y + depth * .62], [x - rx * .05, y + depth], [x + rx * .22, y + depth * .6], [x + rx * .7, y + depth * .38], [x + rx, y]], .11, 3, false);
  const P = () => path(under);
  P(); fill('#bd8a68');
  clipped(P, () => { path([[x + rx * .1, y], [x + rx, y], [x + rx * .6, y + depth], [x - rx * .05, y + depth]]); fill('rgba(80,46,80,.35)'); for (let i = -rx; i < rx; i += 8) curve(x + i, y + ry * .5, x + i * .8 + rnd(-6, 6), y + depth * .5, x + i * .45, y + depth * rnd(.6, 1), .9, 'rgba(70,40,36,.55)'); for (let k = 1; k < 3; k++) curve(x - rx, y + k * depth * .2, x, y + k * depth * .3 + 8, x + rx, y + k * depth * .2, .8, 'rgba(255,224,180,.6)'); });
  P(); ink(1.5);
  const top = []; for (let i = 0; i < 16; i++) { const t = i / 16 * TAU; top.push([x + Math.cos(t) * rx * rnd(1, 1.06), y + Math.sin(t) * ry * rnd(.95, 1.1)]); }
  shape(top, '#a8c566', 1.5, true);
  clipped(() => smooth(top), () => ell(x - rx * .2, y - ry * .3, rx * .7, ry * .6, 'rgba(236,226,120,.5)'));
  for (let i = -rx * .9; i < rx * .9; i += 9) { const by = y + ry * Math.sqrt(1 - (i / rx) ** 2); curve(x + i - 4, by - 2, x + i, by + rnd(4, 11), x + i + 4, by - 2, 1, '#4f6f2e'); }
  for (let i = 0; i < 6; i++) tuft(x + rnd(-rx * .8, rx * .8), y + rnd(-ry * .5, ry * .7));
}
function fall(x, y, len, w = 9) {
  const gr = g.createLinearGradient(0, y, 0, y + len); gr.addColorStop(0, '#8ecbd8'); gr.addColorStop(.7, 'rgba(226,246,248,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  path([[x - w / 2, y], [x + w / 2, y], [x + w * .75, y + len], [x - w * .75, y + len]]); g.fillStyle = gr; g.fill();
  for (let i = -w / 2; i <= w / 2; i += 3) line(x + i, y + rnd(3), x + i * 1.4, y + len * rnd(.6, .95), .8, 'rgba(46,100,130,.55)');
  for (let i = 0; i < 6; i++) ell(x + rnd(-w, w), y + len + rnd(-6, 4), rnd(3, 6), rnd(2, 4), 'rgba(255,252,240,.85)', .6, 0, 'rgba(92,80,116,.4)');
}
function ropeBridge(x1, y1, x2, y2, sag = 18) {
  const P = (t, o) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * sag + o];
  for (let t = .02; t < 1; t += 5 / Math.hypot(x2 - x1, y2 - y1)) { const a = P(t, 0); rect(a[0] - 2, a[1] - 1.5, 4, 4, '#c79762', .8); line(a[0], a[1], a[0], a[1] - 9, .6); }
  for (const o of [-10, 3]) { curve(x1, y1 + o, (x1 + x2) / 2, (y1 + y2) / 2 + sag * 2 + o, x2, y2 + o, 1.3, '#5b3a24'); }
  for (const [x, y] of [[x1, y1], [x2, y2]]) rect(x - 2, y - 14, 4, 18, '#7a4e32', 1);
}
function windmill(x, y, s, a) {
  g.save(); g.translate(x, y); g.scale(s, s); shadow(4, 0, 18, 5);
  shape([[-13, 0], [-8, -38], [8, -38], [13, 0]], '#f3dfbd', 1.4); path([[3, -38], [8, -38], [13, 0], [5, 0]]); fill('rgba(100,56,70,.22)');
  for (let k = -30; k < 0; k += 8) line(-12, k, -6, k, .7); door(0, 0, 8, 12); windowPane(-3, -27, 6, 7);
  shape([[-11, -37], [-7, -49], [0, -53], [7, -49], [11, -37]], '#b8503e', 1.4); curve(-8, -44, 0, -41, 8, -44, .8);
  g.translate(0, -42); g.rotate(a);
  for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); line(0, 0, 34, 0, 1.8, '#6b4028'); rect(10, 1, 23, 8, '#fbf1d6', .9); for (let k = 14; k < 32; k += 5) line(k, 1, k, 9, .6); line(10, 5, 33, 5, .6); }
  ell(0, 0, 3, 3, '#6b4028', .9); g.restore();
}
function airship(x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const [a, b] of [[-22, -10], [-6, -4], [10, 6], [24, 14]]) line(a, 14, b, 30, .7);
  const p = () => { g.beginPath(); g.ellipse(0, 0, 44, 20, 0, 0, TAU); };
  shape([[-36, -4], [-56, -18], [-50, 0], [-56, 16], [-36, 6]], '#c2453a', 1.2);
  p(); fill('#f4dca4'); clipped(p, () => { for (const k of [-28, -10, 10, 28]) { g.beginPath(); g.ellipse(0, 0, Math.abs(k) + 3, 21, 0, 0, TAU); ink(1, 'rgba(120,70,40,.7)'); } ell(0, 15, 50, 14, 'rgba(120,60,80,.25)'); line(-44, 0, 44, 0, 6, '#d9774e'); }); p(); ink(1.5);
  shape([[-16, 28], [18, 28], [12, 40], [-12, 40]], '#9a6038', 1.3); for (let i = -9; i < 12; i += 7) ell(i, 33, 2, 2, '#ffd46b', .8);
  line(-16, 34, -24, 34, 1.2); ell(-25, 34, 2, 8, '#c9a066', .9);
  g.restore();
}
function balloon(x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const p = () => { g.beginPath(); g.moveTo(-7, 22); g.bezierCurveTo(-34, 2, -30, -34, 0, -34); g.bezierCurveTo(30, -34, 34, 2, 7, 22); g.closePath(); };
  p(); fill('#fbe7b8'); clipped(p, () => { for (const [rx, col] of [[24, '#d2584a'], [15, '#f0b24a'], [6, '#4f8f98']]) ell(0, -6, rx, 34, col, 1); ell(20, 0, 14, 34, 'rgba(100,40,70,.2)'); }); p(); ink(1.4);
  line(-6, 22, -4, 32, .8); line(6, 22, 4, 32, .8); line(0, 22, 0, 32, .8); rect(-6, 31, 12, 9, '#a6713f', 1.2); line(-6, 35, 6, 35, .7); g.restore();
}
wash(960, 250, 300, 140, '255,236,214', .7, 40);
cloud(730, 130, .9); cloud(1350, 120, 1.0); cloud(1180, 76, .7);
for (const [x, y, s] of [[790,352,.95],[1100,356,1.1],[950,372,.7]]) cloud(x, y, s);
ropeBridge(842, 232, 892, 208, 14); ropeBridge(1070, 206, 1150, 252, 18); 
isle(790, 232, 66, 20, 72);
isle(982, 200, 104, 32, 108);
isle(1198, 256, 72, 22, 76);
fall(742, 244, 84); fall(940, 228, 112, 12); fall(1232, 272, 74);
windmill(948, 192, .92, .4); windmill(1226, 250, .76, 1.1);
cottage(756, 232, { w: 30, h: 14, rh: 14, roof: '#4f8f98', gable: true, chimney: false });
cottage(806, 224, { w: 34, roof: '#d2734a', h: 14, rh: 14 }); tree(838, 232, 10, '#d89a4a', '#f0c46a'); tree(734, 228, 9);
cottage(996, 186, { w: 38, roof: '#c2554a' }); cottage(1042, 200, { w: 28, h: 14, rh: 14, roof: '#4f8f98', gable: true }); cottage(910, 212, { w: 28, h: 13, rh: 13, roof: '#d2934a', gable: true }); cottage(974, 220, { w: 32, h: 14, rh: 13, roof: '#8a6aa0' });
tree(1070, 204, 11); tree(894, 198, 10, '#d89a4a', '#f0c46a'); tree(1022, 178, 9);
cottage(1178, 254, { w: 32, h: 14, rh: 14, roof: '#d2934a', gable: true }); tree(1154, 256, 10); tree(1256, 260, 9, '#d89a4a', '#f0c46a');
person(1012, 218, '#c2453a', .9); person(786, 242, '#3f6f8c', .9);
airship(1120, 112, 1.05); balloon(846, 116, 1.05);
cloud(866, 326, .55, .96); cloud(1040, 318, .8, .96); cloud(1270, 330, .65, .96); cloud(718, 316, .45);
for (const [x, y] of [[905,98],[924,86],[1032,104],[1290,210],[702,196]]) gull(x, y, .8);

// ---- RED DUST: a celestial inset
reseed(4);
const IX = 1440, IY = 56, IW = 424, IH = 342;
g.save(); g.shadowColor = 'rgba(40,20,30,.5)'; g.shadowBlur = 24; g.shadowOffsetY = 12; rect(IX, IY, IW, IH, '#2d2a58', 0); g.restore();
clipped(() => path([[IX, IY], [IX + IW, IY], [IX + IW, IY + IH], [IX, IY + IH]]), () => {
  wash(IX + 90, IY + 270, 150, 80, '150,74,140', .7, 30); wash(IX + 340, IY + 70, 130, 90, '64,110,170', .75, 30); wash(1660, 240, 170, 150, '236,130,90', .38, 30);
  for (let i = 0; i < 260; i++) ell(IX + rnd(IW), IY + rnd(IH), rnd(.3, 1.3), rnd(.3, 1.3), `rgba(255,240,200,${rnd(.4, 1)})`);
  for (let i = 0; i < 11; i++) { const x = IX + rnd(24, IW - 24), y = IY + rnd(24, IH - 24), r = rnd(3, 8); path([[x, y - r], [x + r * .22, y - r * .22], [x + r, y], [x + r * .22, y + r * .22], [x, y + r], [x - r * .22, y + r * .22], [x - r, y], [x - r * .22, y - r * .22]]); fill('#ffe6a4'); }
  g.setLineDash([2, 5]); for (const [rx, ry] of [[200, 62], [250, 98]]) ell(1658, 250, rx, ry, null, 1.1, -.22, 'rgba(255,224,160,.75)'); g.setLineDash([]);
  // constellation
  const K = [[1466,92],[1494,82],[1518,104],[1548,90],[1540,126]]; path(K, false); ink(.8, 'rgba(255,230,180,.6)'); K.forEach((p) => ell(p[0], p[1], 2.6, 2.6, '#fff0c0'));
  // moons
  for (const [x, y, r, col] of [[1486,330,17,'#d8cfc0'],[1832,190,10,'#e2a47c']]) { ell(x, y, r, r, col, 1.2); clipped(() => { g.beginPath(); g.arc(x, y, r, 0, TAU); }, () => { ell(x + r * .5, y + r * .4, r, r, 'rgba(60,40,90,.35)'); ell(x - r * .3, y - r * .2, r * .2, r * .16, 'rgba(90,60,60,.45)'); ell(x + r * .2, y + r * .35, r * .14, r * .11, 'rgba(90,60,60,.45)'); }); }
});
const PX = 1656, PY = 270, PR = 112;
const planet = () => { g.beginPath(); g.arc(PX, PY, PR, 0, TAU); };
planet(); fill('#d9764a');
clipped(planet, () => {
  wash(PX - 30, PY - 50, 90, 60, '250,176,104', .9, 14); wash(PX + 55, PY + 65, 90, 60, '128,50,70', .75, 16);
  mottle(PX, PY, PR, PR, '150,62,40', 26, .16);
  for (let k = 0; k < 5; k++) curve(PX - PR, PY - 40 + k * 32, PX, PY - 14 + k * 34, PX + PR, PY - 52 + k * 32, .9, 'rgba(100,40,34,.45)');
  for (const [x, y, r] of [[-64,28,13],[62,-20,9],[-22,76,17],[48,64,10],[-80,-22,7],[20,30,6]]) { ell(PX + x, PY + y, r, r * .55, '#b25a3c', 1.1); g.beginPath(); g.ellipse(PX + x, PY + y + 1.5, r * .8, r * .38, 0, 0, Math.PI); ink(1.2, '#f6b684'); }
  hatch(() => { g.beginPath(); g.arc(PX, PY, PR, -.7, 2.4); g.quadraticCurveTo(PX + 70, PY + 50, PX + Math.cos(-.7) * PR, PY + Math.sin(-.7) * PR); }, PX - PR, PY - PR, PX + PR, PY + PR, 5, -.8, 'rgba(90,30,50,.45)', .9);
  road([[PX - 90, PY + 6], [PX - 45, PY - 8], [PX - 5, PY + 14], [PX + 34, PY + 2], [PX + 100, PY + 24]], 5);
});
planet(); ink(2.2); ell(PX, PY, PR + 6, PR + 6, null, 1, 0, 'rgba(255,200,150,.6)');
function dome(x, y, r) {
  shadow(x + 4, y + 2, r * 1.2, r * .28);
  rect(x - r * 1.05, y - 5, r * 2.1, 7, '#a9b2c2', 1.1);
  const p = () => { g.beginPath(); g.arc(x, y - 5, r, Math.PI, 0); g.closePath(); };
  p(); fill('#e9edf4'); clipped(p, () => { ell(x + r * .7, y - 5, r * .7, r * 1.3, 'rgba(80,90,150,.3)'); for (const k of [.35, .7]) ell(x, y - 5, r * k, r, null, .8, 0, 'rgba(60,60,100,.65)'); curve(x - r, y - 5 - r * .45, x, y - 5 - r * .3, x + r, y - 5 - r * .45, .8, 'rgba(60,60,100,.65)'); }); p(); ink(1.3);
  curve(x - r * .7, y - 5 - r * .45, x - r * .5, y - 5 - r * .78, x - r * .15, y - 5 - r * .86, 2, '#fff');
  door(x, y + 2, 7, 10, '#5a6a90'); ell(x - r * .55, y - 9, 2.4, 2.4, '#ffd46b', .8); ell(x + r * .55, y - 9, 2.4, 2.4, '#ffd46b', .8);
}
function module(x, y, w) { shadow(x + 3, y + 2, w * .6, 5); g.beginPath(); g.roundRect(x - w / 2, y - 18, w, 16, 8); fill('#dfe4ee'); ink(1.3); for (let i = x - w / 2 + 8; i < x + w / 2 - 4; i += 9) ell(i, y - 11, 2.6, 2.6, '#ffd46b', .9); line(x - w / 2 + 2, y - 5.5, x + w / 2 - 2, y - 5.5, 1.6, '#c2553c'); line(x - w * .3, y - 2, x - w * .34, y + 2, 1.8); line(x + w * .3, y - 2, x + w * .34, y + 2, 1.8); }
function solar(x, y) { line(x, y, x, y - 7, 1.4); shape([[x - 13, y - 6], [x - 8, y - 17], [x + 15, y - 17], [x + 10, y - 6]], '#3d5ea8', 1.1); for (const k of [.33, .66]) line(x - 13 + k * 23, y - 6, x - 8 + k * 23, y - 17, .7, '#cfe0ff'); line(x - 10.5, y - 11.5, x + 12.5, y - 11.5, .7, '#cfe0ff'); }
function rover(x, y) { shadow(x, y + 1, 22, 4); shape([[x - 17, y - 8], [x - 13, y - 17], [x + 10, y - 17], [x + 18, y - 8]], '#f0ead8', 1.3); rect(x - 8, y - 15, 8, 6, '#6fa4c4', .9); rect(x - 18, y - 9, 36, 4, '#d0873a', 1.1); for (const k of [-13, 0, 13]) { ell(x + k, y - 2, 5.5, 5.5, '#4a4258', 1.2); ell(x + k, y - 2, 2, 2, '#c9c4d0'); } line(x + 8, y - 17, x + 13, y - 29, 1.2); ell(x + 13, y - 30, 3, 2, '#f0ead8', .9); }
function astronaut(x, y, s = 1) { g.save(); g.translate(x, y); g.scale(s, s); shadow(1, 0, 8, 2.5); rect(-7, -15, 4, 10, '#b8bfd0', .9); line(-2.5, -6, -3.5, 0, 3.6, INK); line(2.5, -6, 3.5, 0, 3.6, INK); line(-2.5, -6, -3.5, -.5, 2.2, '#fff'); line(2.5, -6, 3.5, -.5, 2.2, '#fff'); ell(0, -10, 5, 6, '#fbfbff', 1); line(4, -12, 9, -16, 2.6, INK); line(4, -12, 8.6, -15.6, 1.3, '#fff'); ell(0, -18.5, 5.2, 5.2, '#fbfbff', 1); ell(.8, -18.3, 3.4, 3, '#3f6f9c', .7); ell(2, -19.4, 1, .8, '#fff'); g.restore(); }
for (const [a, b, c, d] of [[1599,208,1650,198],[1650,198,1706,212]]) { line(a, b, c, d, 9, INK); line(a, b, c, d, 6.4, '#c3ccdc'); line(a, b - 1.5, c, d - 1.5, 1.4, '#fff'); }
dome(1650, 204, 30); dome(1599, 214, 19); dome(1706, 218, 22); module(1590, 256, 44); module(1700, 266, 36);
for (const [x, y] of [[1618,304],[1649,310],[1680,306],[1634,330],[1667,334]]) solar(x, y);
rover(1724, 318); astronaut(1634, 262); astronaut(1576, 300, .9);
line(1746, 232, 1746, 196, 1.6, '#e9edf4'); g.beginPath(); g.ellipse(1742, 192, 13, 7, -.6, 0, Math.PI); g.closePath(); fill('#e9edf4'); ink(1.2); line(1742, 193, 1736, 184, 1.1, '#e9edf4'); ell(1746, 236, 8, 3, '#a9b2c2', 1);
dome(1754, 262, 14);
// a tiny ringed rocket on its way
g.save(); g.translate(1800, 110); g.rotate(.7); shape([[-7, 16], [-13, 22], [-12, 6], [-6, 2]], '#c2453a', 1); shape([[7, 16], [13, 22], [12, 6], [6, 2]], '#c2453a', 1); g.beginPath(); g.moveTo(0, -20); g.quadraticCurveTo(11, -4, 6, 17); g.lineTo(-6, 17); g.quadraticCurveTo(-11, -4, 0, -20); fill('#f4f1ea'); ink(1.3); ell(0, -4, 3.6, 3.6, '#6fa4c4', 1); shape([[-4, 18], [0, 34], [4, 18]], '#ffc04a', .8); g.restore();
// gilt double frame with corner stars
for (const [o, w, c] of [[0, 3, INK], [5, 5, '#d8a94c'], [9, 1.4, INK], [-6, 1.2, '#f0d188']]) { g.beginPath(); g.rect(IX - o, IY - o, IW + o * 2, IH + o * 2); ink(w, c); }
for (const x of [IX - 5, IX + IW + 5]) for (const y of [IY - 5, IY + IH + 5]) { ell(x, y, 9, 9, '#d8a94c', 1.6); ell(x, y, 3.4, 3.4, '#2d2a58', 1); }
