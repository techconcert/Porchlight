// ---- PORCHLIGHT BAY (bottom left)
reseed(8);
for (const [x, y, w, h] of [[120,786,120,32],[520,770,140,34],[640,800,100,28]]) hill(x, y, w, h, '#93b866');
for (const [x, y, r] of [[90,786,12],[112,798,15],[138,780,10],[506,752,13],[534,766,10],[640,774,14],[664,796,11],[622,752,10],[206,770,11]]) tree(x, y, r);
road([[140,900],[180,872],[260,852],[350,850],[430,860],[500,884],[520,940],[520,990]], 7);
road([[350,850],[380,800],[470,760],[600,730],[700,716],[800,720]], 5);
function bayHouse(x, y, i, w = 32, gable = false, tall = false) {
  const walls = ['#f08a6a', '#f6c65a', '#8fc3c0', '#f4a6a0', '#fbeccc', '#9bb8e0', '#c6d890'], roofs = ['#4c6c92', '#c2553f', '#6a5a7a', '#3f7f7a', '#c9704a'];
  cottage(x, y, { w, h: tall ? 26 : 17, rh: gable ? 19 : 15, wall: walls[i % 7], roof: roofs[(i * 3) % 5], gable, lit: i % 4 === 0 });
  if (tall) { windowPane(x - 10, y - 24, 7, 6); windowPane(x + 4, y - 24, 7, 6); }
}
bayHouse(168, 838, 0, 32, true, true); bayHouse(212, 830, 1, 38); bayHouse(262, 822, 2, 28, true); bayHouse(310, 828, 3, 40); bayHouse(400, 826, 4, 30, true, true); bayHouse(448, 836, 5, 38); bayHouse(498, 852, 6, 28, true);
bayHouse(136, 890, 3, 34); bayHouse(188, 912, 6, 28, true); bayHouse(146, 952, 1, 32, false, true); bayHouse(548, 892, 0, 34); bayHouse(540, 956, 2, 30, true); bayHouse(632, 880, 1, 36);
function pier(x1, y1, x2, y2, w = 13) {
  const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy), nx = -dy / d * w / 2, ny = dx / d * w / 2;
  for (let t = .1; t <= 1; t += .22) for (const s of [-1, 1]) rect(x1 + dx * t + nx * s - 2, y1 + dy * t + ny * s, 4, 9, '#6b4028', .9);
  shape([[x1 + nx, y1 + ny], [x2 + nx, y2 + ny], [x2 - nx, y2 - ny], [x1 - nx, y1 - ny]], '#c99a66', 1.3);
  for (let t = 5; t < d; t += 6) line(x1 + dx * t / d + nx, y1 + dy * t / d + ny, x1 + dx * t / d - nx, y1 + dy * t / d - ny, .8);
}
for (const [a, b, c, d] of [[252,948,266,928],[266,928,300,906],[306,900,346,890],[352,888,388,886],[396,890,420,908],[424,912,448,926]]) { const n = Math.round(Math.hypot(c - a, d - b) / 11); for (let i = 0; i < n; i++) { const x = a + (c - a) * (i + .5) / n, y = b + (d - b) * (i + .5) / n; ell(x + rnd(-1, 1), y - 2, rnd(5, 6.4), rnd(3.4, 4.2), pick(['#d9ccb4', '#c8b79c', '#e6dac2']), 1); } }
pier(300, 896, 312, 950); pier(392, 888, 370, 940); pier(452, 952, 388, 978);
function sailboat(x, y, s, hull = '#c2553f', f = 1) {
  g.save(); g.translate(x, y); g.scale(s * f, s);
  curve(-24, 9, 0, 13, 24, 9, .9, 'rgba(30,80,100,.6)'); curve(-14, 13, 0, 15, 14, 13, .9, 'rgba(30,80,100,.45)');
  line(0, 0, 0, -44, 1.8, '#6b4028');
  g.beginPath(); g.moveTo(2, -42); g.quadraticCurveTo(24, -24, 22, -5); g.quadraticCurveTo(12, -8, 2, -6); g.closePath(); fill('#fdf6e4'); ink(1.1); line(2, -30, 14, -28, .6); line(2, -18, 20, -16, .6);
  g.beginPath(); g.moveTo(-2, -36); g.quadraticCurveTo(-14, -20, -20, -7); g.quadraticCurveTo(-10, -9, -2, -7); g.closePath(); fill('#f6c65a'); ink(1.1);
  shape([[0, -44], [12, -41], [0, -38]], '#c2453a', .8);
  g.beginPath(); g.moveTo(-23, -3); g.lineTo(24, -3); g.quadraticCurveTo(18, 9, 2, 9); g.quadraticCurveTo(-18, 9, -23, -3); fill(hull); ink(1.3); line(-20, 1, 19, 1, 1.4, '#fdf6e4');
  g.restore();
}
function rowboat(x, y, col, a = 0) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(-14, 0); g.quadraticCurveTo(0, -9, 14, 0); g.quadraticCurveTo(0, 10, -14, 0); fill(col); ink(1.2); ell(0, 0, 9, 3, '#b98a5c', .8); line(-3, -3, -3, 3, 1.4); line(4, -3, 4, 3, 1.4); g.restore(); }
sailboat(352, 990, .95, '#3f6f8c'); sailboat(330, 940, .66, '#c2553f', -1); sailboat(420, 1012, .7, '#4f8f6a'); rowboat(282, 944, '#c2553f', 1.2); rowboat(420, 930, '#3f7f9a', -.5);
function lighthouse(x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  wash(0, -84, 40, 30, '255,224,120', .75, 12);
  for (const d of [-1, 1]) { const gr = g.createLinearGradient(0, 0, d * 90, 0); gr.addColorStop(0, 'rgba(255,230,130,.85)'); gr.addColorStop(1, 'rgba(255,230,130,0)'); path([[0, -86], [d * 90, -102], [d * 90, -70], [0, -82]]); g.fillStyle = gr; g.fill(); }
  shadow(8, 2, 26, 7); rock(-14, 3, 10); rock(15, 4, 8);
  const body = () => path([[-15, 0], [-10, -70], [10, -70], [15, 0]]);
  body(); fill('#fdf6e8'); clipped(body, () => { for (const yy of [-64, -40, -16]) { path([[-20, yy], [20, yy + 3], [20, yy + 15], [-20, yy + 12]]); fill('#cf4a3e'); } rect(4, -72, 14, 74, 'rgba(100,50,80,.22)', 0); }); body(); ink(1.5);
  door(0, 0, 9, 13); windowPane(-3, -55, 6, 7, true); windowPane(-3, -31, 6, 7, true);
  rect(-14, -75, 28, 6, '#5a4650', 1.2); rect(-9, -91, 18, 16, '#ffe27a', 1.3); line(-3, -91, -3, -75, .9); line(3, -91, 3, -75, .9);
  for (let k = -12; k <= 12; k += 6) line(k, -75, k, -81, .8); line(-13, -81, 13, -81, 1);
  g.beginPath(); g.moveTo(-13, -91); g.quadraticCurveTo(-8, -106, 0, -106); g.quadraticCurveTo(8, -106, 13, -91); g.closePath(); fill('#cf4a3e'); ink(1.3); line(0, -106, 0, -113, 1.4); ell(0, -113, 2, 2, '#e9b64c', .8);
  g.restore();
}
lighthouse(598, 1012, 1.02);
function stall(x, y, col) { shadow(x + 3, y, 18, 4); line(x - 13, y, x - 13, y - 17, 1.6); line(x + 13, y, x + 13, y - 17, 1.6); rect(x - 14, y - 9, 28, 7, '#b98a5c', 1.1); for (let i = -10; i <= 10; i += 5) ell(x + i, y - 10, 2.4, 2.4, pick(['#e8604a', '#f6c65a', '#8fb04a', '#9bb8e0']), .7); for (let i = 0; i < 5; i++) { path([[x - 16 + i * 6.4, y - 24], [x - 9.6 + i * 6.4, y - 24], [x - 8.6 + i * 6.8, y - 16], [x - 17 + i * 6.8, y - 16]]); fill(i % 2 ? '#fdf6e4' : col); ink(.9); } }
function garden(x, y, w) { rect(x, y, w, 20, '#a8714a', 1.1); for (let yy = y + 6; yy < y + 20; yy += 6.5) for (let xx = x + 5; xx < x + w - 3; xx += 7) { ell(xx, yy, 2.8, 2.4, rnd() < .2 ? '#e8804a' : '#8fb04a', .7); } fence([[x - 3, y + 23], [x + w + 3, y + 23]], 7); }
function washing(x, y) { line(x, y, x, y - 18, 1.4); line(x + 40, y, x + 40, y - 18, 1.4); curve(x, y - 17, x + 20, y - 11, x + 40, y - 17, .8); ['#f4a6a0', '#fdf6e4', '#9bb8e0'].forEach((c, i) => shape([[x + 6 + i * 11, y - 15], [x + 14 + i * 11, y - 15], [x + 15 + i * 11, y - 5], [x + 5 + i * 11, y - 5]], c, .8)); }
stall(318, 884, '#d2584a'); stall(360, 880, '#3f7f9a'); garden(196, 935, 40); garden(566, 790, 44); washing(98, 862); washing(556, 852);
person(338, 888, '#c2553c'); person(342, 866, '#4f7a52'); person(516, 965, '#d0953a');
for (const [x, y] of [[124,918],[222,948],[648,912],[424,806],[336,794]]) bush(x, y, rnd(7, 10));
for (const [x, y] of [[232,868],[250,884],[466,890]]) { rect(x, y - 9, 9, 9, '#b98a5c', 1); line(x, y - 9, x + 9, y, .7); }
for (const [x, y, c] of [[240,858,'#c2453a'],[338,860,'#3f6f8c'],[414,862,'#d0953a'],[516,900,'#7a5a9a'],[306,916,'#4f7a52'],[180,860,'#f4a6a0']]) person(x, y, c);
for (const [x, y, r] of [[228,790,10],[350,790,13],[372,800,9],[104,924,11],[96,956,9],[190,986,13],[214,996,9],[610,826,12],[660,930,13],[672,962,10],[544,806,11]]) tree(x, y, r, '#7ca452', '#a9c466');
flowers(220, 885, 28, 8, '#fff0a0', 14); 
for (const [x, y, s] of [[262,972,1],[284,958,.7],[470,996,.8],[500,930,.7],[640,1040,.9]]) gull(x, y, s);
for (let i = 0; i < 40; i++) tuft(rnd(100, 660), rnd(790, 990));

// ---- KELP HOLLOW (bottom centre): a clear lagoon
reseed(9);
const LAG = rough([[744,820],[802,776],[900,758],[1000,752],[1102,776],[1164,838],[1188,908],[1164,976],[1096,1018],[960,1028],[834,1022],[760,988],[728,912]], .1, 3);
const lag = (c = g) => path(LAG, true, c);
g.save(); g.filter = `blur(${7 * S}px)`; lag(); ink(30, '#f2dca0'); g.restore();
lag(); fill('#4ab2bc');
clipped(lag, () => {
  wash(955, 920, 200, 100, '24,104,140', .9, 30); wash(950, 790, 190, 40, '170,234,214', .9, 16);
  for (let i = 0; i < 4; i++) { const x = 800 + i * 100; path([[x, 750], [x + 22, 750], [x - 40, 1060], [x - 90, 1060]]); fill('rgba(220,255,236,.1)'); }
  for (let i = 0; i < 100; i++) { const x = rnd(730, 1190), y = rnd(760, 1050); curve(x, y, x + 8, y - 4, x + 16, y, .9, 'rgba(222,255,244,.35)'); }
  lag(); ink(22, 'rgba(10,70,96,.24)'); lag(); ink(6, 'rgba(230,252,236,.8)');
  wash(960, 1040, 190, 26, '230,212,156', .9, 10);
});
lag(); ink(2.4);
function kelp(x, y, h, col = '#5c8a3a') { const ph = rnd(TAU); g.beginPath(); g.moveTo(x, y); for (let t = 0; t <= 1; t += .1) g.lineTo(x + Math.sin(t * 7 + ph) * 6 * t, y - h * t); ink(3, '#37602c'); for (let t = .14; t < 1; t += .12) { const px = x + Math.sin(t * 7 + ph) * 6 * t, py = y - h * t, s = (Math.round(t * 8) % 2) ? 1 : -1; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + s * 12, py - 2, px + s * 13, py - 13); g.quadraticCurveTo(px + s * 3, py - 9, px, py); fill(col); ink(.8, '#2c4a26'); } }
function coral(x, y, s, col) { const br = (px, py, a, l, w) => { const qx = px + Math.cos(a) * l, qy = py + Math.sin(a) * l; line(px, py, qx, qy, w + 1.8, '#5a2a3a'); line(px, py, qx, qy, w, col); if (l > 6) { br(qx, qy, a - rnd(.35, .7), l * .72, w * .72); br(qx, qy, a + rnd(.35, .7), l * .72, w * .72); } else ell(qx, qy, w * .7, w * .7, col); }; br(x, y, -Math.PI / 2, 11 * s, 4.6 * s); br(x - 4 * s, y, -2.1, 8 * s, 3.6 * s); br(x + 4 * s, y, -1, 8 * s, 3.6 * s); }
function brain(x, y, r, col) { g.beginPath(); g.arc(x, y, r, Math.PI, 0); g.closePath(); fill(col); ink(1.1); for (let k = -r * .6; k < r; k += r * .45) curve(x + k, y, x + k - 3, y - r * .5, x + k + 3, y - r * .7, .8); }
function fan(x, y, r, col) { g.beginPath(); g.moveTo(x, y); g.arc(x, y - 3, r, Math.PI * 1.12, Math.PI * 1.88); g.closePath(); fill(col); ink(1); for (let a = 1.18; a < 1.86; a += .11) line(x, y, x + Math.cos(a * Math.PI) * r * .94, y - 3 + Math.sin(a * Math.PI) * r * .94, .7, 'rgba(90,30,60,.7)'); }
function fish(x, y, s, col, f = 1) { g.save(); g.translate(x, y); g.scale(s * f, s); shape([[-7, 0], [-13, -6], [-11, 0], [-13, 6]], col, .9); g.beginPath(); g.moveTo(-8, 0); g.quadraticCurveTo(0, -9, 10, 0); g.quadraticCurveTo(0, 9, -8, 0); fill(col); ink(1); curve(1, -4, -2, 0, 1, 4, .7); line(-3, -3.6, -3, 3.6, 1.6, '#fff4d8'); ell(5.5, -1.5, 1.4, 1.4, INK); shape([[-2, -5], [2, -8], [4, -4]], col, .7); g.restore(); }
for (const [x, y, h] of [[758,930,104],[776,956,76],[746,892,60],[1150,952,110],[1132,978,70],[1166,912,74],[790,1014,56],[1100,1010,58]]) kelp(x, y, h);
function tube(a, b) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 12]; for (const [w, c] of [[17, INK], [14, '#bfeee6'], [6, 'rgba(70,160,176,.55)']]) curve(a[0], a[1], m[0], m[1], b[0], b[1], w, c); curve(a[0], a[1] - 4, m[0], m[1] - 4, b[0], b[1] - 4, 1.6, '#fff'); for (const t of [.35, .65]) { const x = (1 - t) ** 2 * a[0] + 2 * (1 - t) * t * m[0] + t * t * b[0], y = (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * m[1] + t * t * b[1]; ell(x, y, 3, 8.6, null, 1.6, Math.atan2(b[1] - a[1], b[0] - a[0]), '#c98a4a'); } }
function bubble(x, y, r, roof, kind = 0) {
  wash(x, y, r * 1.25, r, '255,230,150', .45, 10);
  ell(x + 4, y + r * .9, r * 1.05, r * .3, 'rgba(6,50,74,.4)');
  ell(x, y, r, r, 'rgba(186,240,232,.55)');
  clipped(() => { g.beginPath(); g.arc(x, y, r, 0, TAU); }, () => {
    ell(x, y + r * .95, r * 1.2, r * .55, '#8fba5c', 1.1);
    const s = r / 32;
    const by = y + r * .54;
    if (kind === 0) cottage(x - 2 * s, by, { w: 28 * s, h: 14 * s, rh: 14 * s, roof, gable: true, lit: true, chimney: false });
    if (kind === 1) cottage(x, by, { w: 36 * s, h: 15 * s, rh: 14 * s, roof, lit: true, chimney: false });
    if (kind === 2) { rect(x - 9 * s, by - 34 * s, 18 * s, 34 * s, '#f6e6c4', 1.2); door(x, by, 7 * s, 11 * s); windowPane(x - 3.5 * s, by - 28 * s, 7 * s, 7 * s, true); windowPane(x - 3.5 * s, by - 18 * s, 7 * s, 5 * s); shape([[x - 13 * s, by - 33 * s], [x, by - 50 * s], [x + 13 * s, by - 33 * s]], roof, 1.3); bush(x - 17 * s, by, 7 * s); }
    if (kind === 3) { tree(x + 4 * s, by, 12 * s); cottage(x - 13 * s, by + 1, { w: 18 * s, h: 11 * s, rh: 10 * s, roof, gable: true, lit: true, chimney: false }); person(x + 19 * s, by + 1, '#c2553c', .8); }
    if (kind === 4) { g.beginPath(); g.arc(x, by, 19 * s, Math.PI, 0); g.closePath(); fill(roof); ink(1.3); for (const k of [-10, 0, 10]) curve(x + k * s, by - 1, x + k * s, by - 15 * s, x, by - 19 * s, .7); door(x, by, 9 * s, 12 * s); ell(x - 10 * s, by - 7 * s, 3.4 * s, 3.4 * s, '#ffd46b', .9); ell(x + 10 * s, by - 7 * s, 3.4 * s, 3.4 * s, '#ffd46b', .9); }
    bush(x + r * .66, y + r * .6, 5 * s); coral(x - r * .68, y + r * .64, .42 * s, '#ee7a6a');
    g.beginPath(); g.arc(x, y, r - 4, -.2, 1.5); ink(5, 'rgba(230,255,250,.35)');
  });
  ell(x, y, r, r, null, 1.8, 0, '#24505e'); ell(x, y, r - 2, r - 2, null, 1.2, 0, 'rgba(255,255,255,.75)');
  g.beginPath(); g.arc(x, y, r * .8, Math.PI * 1.08, Math.PI * 1.42); ink(3.6, '#fff'); ell(x - r * .2, y - r * .72, 2, 2, '#fff');
  g.beginPath(); g.moveTo(x - r * .82, y + r * .58); g.quadraticCurveTo(x, y + r * 1.22, x + r * .82, y + r * .58); ink(5.5); g.beginPath(); g.moveTo(x - r * .82, y + r * .58); g.quadraticCurveTo(x, y + r * 1.22, x + r * .82, y + r * .58); ink(3, '#d9a14a');
}
const B = [[838,846,33],[950,824,37],[1064,848,31],[892,938,34],[1022,932,40],[966,1000,25]];
for (const [i, j] of [[0,1],[1,2],[0,3],[1,4],[2,4],[3,4],[3,5],[4,5]]) tube([B[i][0], B[i][1] + 8], [B[j][0], B[j][1] + 8]);
const RF = ['#d2604e', '#e0a23c', '#5a7ab0', '#8a6aa8', '#c2704a', '#4f8f7a'];
B.forEach(([x, y, r], i) => bubble(x, y, r, RF[i], [1, 0, 2, 4, 3, 0][i]));
function jelly(x, y, s, col) { for (let k = -2; k <= 2; k++) curve(x + k * 3 * s, y, x + k * 3 * s + 5 * s, y + 8 * s, x + k * 4 * s, y + (18 - Math.abs(k) * 3) * s, 1.1, col); g.beginPath(); g.moveTo(x - 10 * s, y); g.bezierCurveTo(x - 10 * s, y - 15 * s, x + 10 * s, y - 15 * s, x + 10 * s, y); g.quadraticCurveTo(x, y - 4 * s, x - 10 * s, y); fill(col); ink(1, '#5a2a5a'); ell(x - 3 * s, y - 7 * s, 2.4 * s, 1.6 * s, '#fff'); }
jelly(892, 876, .9, '#f4aed0'); jelly(1112, 912, .75, '#d6b0f0'); jelly(912, 778, .65, '#f4aed0');
g.save(); g.translate(1086, 972); shadow(0, 16, 24, 5); g.beginPath(); g.ellipse(0, 0, 24, 13, 0, 0, TAU); fill('#f2b83c'); ink(1.4); rect(-7, -21, 14, 10, '#f2b83c', 1.3); line(3, -21, 3, -29, 2); line(3, -29, 9, -29, 2); for (const k of [-10, 1, 12]) ell(k, -1, 4, 4, '#9fe0ea', 1.2); shape([[-23, -2], [-34, -11], [-34, 9]], '#d2604e', 1.1); curve(-20, 6, 0, 11, 20, 6, .8); g.restore();
for (const [x, y] of [[1044,968],[1036,960],[1030,950]]) ell(x, y, 3, 3, 'rgba(230,255,248,.5)', .9, 0, '#e8fff8');
for (const [x, y, s, c] of [[778,1012,1.2,'#f0776a'],[830,1032,1,'#f2a63c'],[1076,1022,1.25,'#e070a0'],[1126,1000,.9,'#f0776a'],[880,1036,.7,'#c28ae0'],[1046,1036,.8,'#f2a63c'],[760,850,.8,'#e070a0'],[1150,872,.8,'#f2a63c']]) coral(x, y, s, c);
brain(808, 1026, 11, '#d8b85a'); brain(1102, 1032, 14, '#b06ab0'); brain(914, 1042, 9, '#e58a5a'); fan(1138, 1018, 22, '#c2558a'); fan(748, 968, 19, '#e58a4a'); fan(1016, 1042, 17, '#d8605a');
for (const [x, y, s, c, f] of [[782,880,1,'#ffb03c',1],[800,894,.8,'#ffb03c',1],[768,900,.7,'#ffb03c',1],[1120,890,1,'#ff8066',-1],[1140,874,.75,'#ff8066',-1],[1000,776,.8,'#ffd84a',1],[1020,786,.65,'#ffd84a',1],[882,780,.75,'#f4a0c0',-1],[1118,934,.8,'#8ad0f0',-1]]) fish(x, y, s, c, f);
function turtle(x, y, s) {
  g.save(); g.translate(x, y); g.rotate(-.2); g.scale(s, s);
  for (const [a, b, rx, ry, r] of [[13, -13, 14, 5, -.9], [13, 13, 14, 5, .9], [-17, -10, 8, 4.4, .7], [-17, 10, 8, 4.4, -.7]]) { ell(a, b, rx, ry, '#9cc06a', 1.1, r); ell(a, b, 1.3, 1.3, '#5d7a35'); }
  ell(27, 0, 8.5, 6.6, '#9cc06a', 1.2); ell(30, -2.6, 1.2, 1.2, INK); ell(30, 2.6, 1.2, 1.2, INK);
  ell(0, 0, 21, 15.5, '#c09a48', 1.4); ell(0, 0, 16, 11, '#7f8f46', 1); path([[-7, -5], [0, -8], [7, -5], [7, 5], [0, 8], [-7, 5]]); fill('#97a552'); ink(1);
  for (const [a, b, c, d] of [[-7,-5,-13,-8],[0,-8,0,-11],[7,-5,13,-8],[7,5,13,8],[0,8,0,11],[-7,5,-13,8]]) line(a, b, c, d, .9);
  g.restore();
}
turtle(808, 964, 1.05);
for (const [x, y] of [[860,900],[864,886],[857,875],[1074,900],[1070,886],[932,772],[1118,818]]) ell(x, y, rnd(2, 4), rnd(2, 4), 'rgba(230,255,248,.4)', .9, 0, '#e8fff8');
for (const [x, y, r] of [[746,800,9],[764,784,6],[1160,796,10],[1180,818,6],[1186,1014,9]]) rock(x, y, r);

// ---- WILDWOOD (bottom right): no people, no houses
reseed(10);
for (const [x, y, w, h] of [[1280,752,140,36],[1600,742,190,44],[1760,760,130,34]]) hill(x, y, w, h, '#5e9458');
for (const [x, y, r] of [[1236,772,15],[1262,760,19],[1292,776,13],[1364,748,14],[1650,742,17],[1682,730,20],[1716,744,16],[1752,728,14],[1786,752,19],[1814,772,15],[1210,798,12]]) tree(x, y, r, '#4d8250', '#77a858');
for (const [x, y, h] of [[1322,766,46],[1340,778,34],[1620,754,42],[1804,812,54],[1822,830,40],[1234,834,48],[1214,850,36]]) spruce(x, y, h, false, '#3c7458');
function giant(x, y, s, c1 = '#3f7d4a', c2 = '#6aa24e') {
  g.save(); g.translate(x, y); g.scale(s, s);
  ell(14, 2, 70, 15, 'rgba(20,50,40,.32)');
  g.beginPath(); g.moveTo(-38, 6); g.quadraticCurveTo(-14, -2, -14, -30); g.quadraticCurveTo(-16, -62, -30, -82); g.lineTo(-16, -84); g.quadraticCurveTo(-4, -70, -2, -88); g.lineTo(10, -90); g.quadraticCurveTo(8, -70, 26, -84); g.lineTo(36, -78); g.quadraticCurveTo(14, -58, 14, -30); g.quadraticCurveTo(16, -4, 42, 5); g.quadraticCurveTo(22, 0, 14, 8); g.quadraticCurveTo(6, -1, -4, 8); g.quadraticCurveTo(-14, 0, -38, 6); g.closePath(); fill('#8a5a3e'); ink(1.6);
  for (const [a, b, c, d] of [[-9,2,-7,-66],[-2,0,-3,-58],[5,3,4,-68],[10,-4,9,-44]]) curve(a, b, a + rnd(-5, 5), (b + d) / 2, c, d, 1, 'rgba(50,26,18,.75)');
  ell(3, -34, 4.5, 7, '#3a241c', 1.2);
  const clumps = [[-44,-92,30],[46,-94,31],[-22,-124,34],[28,-126,33],[2,-96,32],[0,-146,28],[-58,-112,21],[60,-116,20]];
  for (const [cx, cy, r] of clumps) {
    const n = 11, P = []; for (let i = 0; i < n; i++) { const t = i / n * TAU; P.push([cx + Math.cos(t) * r * rnd(.88, 1.04), cy + Math.sin(t) * r * .84 * rnd(.88, 1.04)]); }
    const p = () => { g.beginPath(); g.moveTo(...P[0]); for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; g.quadraticCurveTo(mx + (mx - cx) * .34, my + (my - cy) * .34, b[0], b[1]); } };
    p(); fill(c1); clipped(p, () => { ell(cx - r * .25, cy - r * .35, r * .8, r * .55, c2); ell(cx + r * .2, cy + r * .72, r * 1.2, r * .5, 'rgba(14,44,46,.34)'); });
    for (let i = 0; i < r * 1.3; i++) { const a = rnd(TAU), d = Math.sqrt(rnd()) * r * .85, px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d * .82; curve(px - 3.5, py, px, py + 4, px + 3.5, py, .8, py < cy - r * .2 ? 'rgba(212,232,130,.85)' : 'rgba(20,50,30,.6)'); }
    p(); ink(1.2);
  }
  g.restore();
}
// animals, drawn facing right, feet at y=0
function deer(x, y, s, f = 1, antlers = true, graze = false) {
  g.save(); g.translate(x, y); g.scale(s * f, s); shadow(2, 0, 20, 4);
  const leg = (a, b, c) => { for (const [w, col] of [[3.8, INK], [2.1, c]]) { g.beginPath(); g.moveTo(a, -19); g.lineTo(b, -9); g.lineTo(a + (b - a) * .4, 0); ink(w, col); } };
  leg(-12, -16, '#9c6030'); leg(9, 11, '#9c6030'); leg(-8, -12, '#c4833f'); leg(13, 15, '#c4833f');
  g.beginPath(); g.moveTo(-17, -26); g.quadraticCurveTo(-12, -32, 2, -28); g.quadraticCurveTo(10, -28, 12, -30);
  if (graze) { g.quadraticCurveTo(22, -24, 26, -12); g.lineTo(32, -6); g.quadraticCurveTo(30, -2, 24, -5); g.quadraticCurveTo(20, -14, 15, -17); }
  else { g.quadraticCurveTo(15, -38, 17, -45); g.quadraticCurveTo(22, -50, 26, -45); g.lineTo(32, -42); g.quadraticCurveTo(32, -38, 26, -38); g.quadraticCurveTo(21, -36, 19, -22); }
  g.quadraticCurveTo(16, -15, 4, -16); g.quadraticCurveTo(-8, -15, -15, -19); g.closePath(); fill('#c4833f'); ink(1.2);
  curve(-11, -18, 2, -14, 14, -19, 2.4, '#f2d5a4'); shape([[-17, -27], [-22, -28], [-17, -21]], '#fbf1dc', 1);
  if (!graze) { shape([[18, -46], [12, -53], [21, -49]], '#c4833f', 1); ell(25, -43.5, 1.1, 1.2, INK); ell(32, -41, 1.4, 1.2, INK); if (antlers) { for (const d of [0, 5]) { curve(20 + d, -48, 14 + d, -58, 18 + d, -66, 1.7, '#6b4028'); line(17 + d, -55, 23 + d, -60, 1.4, '#6b4028'); line(16.5 + d, -60, 12 + d, -65, 1.4, '#6b4028'); } } else shape([[21, -48], [20, -56], [25, -49]], '#c4833f', 1); }
  else { shape([[24, -13], [19, -20], [28, -16]], '#c4833f', 1); ell(27, -9, 1, 1, INK); }
  for (const [a, b] of [[-8, -25], [-2, -24], [4, -25], [-5, -21]]) ell(a, b, 1.2, 1, '#fbf1dc');
  g.restore();
}
function fox(x, y, s, f = 1) {
  g.save(); g.translate(x, y); g.scale(s * f, s); shadow(-4, 0, 22, 4);
  g.beginPath(); g.moveTo(-9, -5); g.bezierCurveTo(-22, 4, -38, -2, -34, -18); g.bezierCurveTo(-30, -10, -20, -16, -8, -13); g.closePath(); fill('#e2702c'); ink(1.2);
  g.beginPath(); g.moveTo(-34, -18); g.bezierCurveTo(-38, -7, -32, -1, -25, -1); g.quadraticCurveTo(-28, -7, -26, -10); g.quadraticCurveTo(-31, -11, -34, -18); fill('#fdf3e0'); ink(1);
  // sitting body
  g.beginPath(); g.moveTo(-10, 0); g.quadraticCurveTo(-16, -18, 0, -24); g.lineTo(5, -30); g.lineTo(15, -26); g.quadraticCurveTo(16, -12, 11, 0); g.closePath(); fill('#e2702c'); ink(1.2);
  g.beginPath(); g.moveTo(14, -24); g.quadraticCurveTo(15, -12, 10, -2); g.quadraticCurveTo(4, -14, 8, -25); g.closePath(); fill('#fdf3e0');
  curve(-2, -1, -10, -10, 1, -13, 1.1); for (const a of [6, 11]) { line(a, -14, a, -1, 3.6); line(a, -13, a, -2, 2, '#c85c20'); ell(a + 1, -.8, 3, 1.8, '#4a2a24'); }
  // head
  shape([[2, -38], [3, -52], [11, -43]], '#e2702c', 1.2); shape([[13, -43], [20, -52], [21, -38]], '#e2702c', 1.2); shape([[4.5, -43], [4.5, -48], [8, -43]], '#4a2a24', 0); shape([[16, -43], [19, -48], [19, -41]], '#4a2a24', 0);
  g.beginPath(); g.moveTo(1, -37); g.quadraticCurveTo(3, -45, 12, -45); g.quadraticCurveTo(21, -45, 22, -37); g.lineTo(29, -30); g.quadraticCurveTo(20, -25, 12, -26); g.quadraticCurveTo(3, -28, 1, -37); g.closePath(); fill('#e2702c'); ink(1.2);
  g.beginPath(); g.moveTo(3, -33); g.quadraticCurveTo(12, -36, 20, -31); g.lineTo(28, -30); g.quadraticCurveTo(14, -23, 3, -33); fill('#fdf3e0');
  ell(10, -37, 1.4, 1.7, INK); ell(18, -37, 1.4, 1.7, INK); ell(29, -30.4, 2, 1.6, INK);
  g.restore();
}
function bear(x, y, s, f = 1) {
  g.save(); g.translate(x, y); g.scale(s * f, s); shadow(2, 0, 32, 6);
  const leg = (a, col) => { g.beginPath(); g.moveTo(a - 7, -20); g.quadraticCurveTo(a - 8, -6, a - 5, 0); g.lineTo(a + 8, 0); g.quadraticCurveTo(a + 8, -5, a + 4, -6); g.lineTo(a + 7, -20); fill(col); ink(1.3); for (const k of [2, 5]) line(a + k, -2.5, a + k + 1, 0, .8, '#f0dcc0'); };
  leg(-19, '#6c4330'); leg(12, '#6c4330');
  g.beginPath(); g.moveTo(-30, -18); g.bezierCurveTo(-36, -48, -4, -54, 10, -44); g.bezierCurveTo(16, -49, 24, -46, 27, -40); g.quadraticCurveTo(30, -24, 20, -16); g.quadraticCurveTo(0, -8, -22, -12); g.closePath(); fill('#8a5638'); ink(1.4);
  leg(-10, '#8a5638'); leg(21, '#8a5638');
  for (const [a, b] of [[-20,-38],[-10,-43],[0,-40],[-24,-26],[-4,-24],[8,-34]]) curve(a, b, a + 3, b + 3, a + 7, b + 2, .8, 'rgba(50,28,18,.7)');
  ell(22, -46, 5.5, 5.5, '#8a5638', 1.3); ell(22.5, -46, 2.4, 2.4, '#c99470'); ell(39, -45, 5.5, 5.5, '#8a5638', 1.3); ell(39, -45, 2.4, 2.4, '#c99470');
  ell(31, -33, 13, 12, '#8a5638', 1.4); ell(38.5, -28, 8, 6, '#d5a57a', 1.1, .25); ell(43, -30.5, 3.2, 2.4, INK); curve(43, -28, 41, -24, 36, -25, .9); ell(29, -36, 1.6, 1.8, INK); ell(38, -37, 1.6, 1.8, INK); ell(-30, -30, 4, 4, '#8a5638', 1.2);
  g.restore();
}
function owl(x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.moveTo(-11, -20); g.quadraticCurveTo(-15, -2, 0, 0); g.quadraticCurveTo(15, -2, 11, -20); g.lineTo(13, -31); g.lineTo(6, -28); g.quadraticCurveTo(0, -30, -6, -28); g.lineTo(-13, -31); g.closePath(); fill('#a8743f'); ink(1.3);
  ell(0, -9, 7, 8, '#f2dcb0'); for (const [a, b] of [[-3,-11],[3,-11],[0,-7],[-4,-5],[4,-5]]) curve(a - 2, b, a, b + 2.4, a + 2, b, .8);
  for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 11, -18); g.quadraticCurveTo(d * 16, -4, d * 5, -1); g.quadraticCurveTo(d * 9, -9, d * 11, -18); fill('#7c5030'); ink(1); ell(d * 5, -21, 5.4, 5.4, '#fbecc8', 1.1); ell(d * 4.6, -21, 2.8, 2.8, '#f2a81c', .7); ell(d * 4.4, -21, 1.4, 1.4, INK); line(d * 3, -1, d * 3, 2, 1.8, '#d98a2a'); }
  shape([[-2.2, -18], [2.2, -18], [0, -13]], '#e2902c', .9);
  g.restore();
}
function rabbit(x, y, s, f = 1) { g.save(); g.translate(x, y); g.scale(s * f, s); shadow(0, 0, 9, 2.5); ell(-2, -6, 8, 6.5, '#c9ab8c', 1.1); ell(-9.5, -6, 2.8, 2.8, '#fdf6e8', .9); ell(6, -18, 2, 7, '#c9ab8c', 1, .1); ell(2.5, -17, 2, 6.5, '#c9ab8c', 1, -.35); ell(5, -10, 5, 4.6, '#c9ab8c', 1.1); ell(7, -11, .9, 1, INK); ell(0, -2, 5, 2, '#d8bea0', .8); line(4, -5, 6, 0, 2); g.restore(); }
function log(x, y, w) { shadow(x + 3, y + 1, w * .55, 4); g.beginPath(); g.roundRect(x - w / 2, y - 12, w, 12, 5); fill('#8a5a3e'); ink(1.2); for (let i = x - w / 2 + 8; i < x + w / 2 - 6; i += 11) line(i, y - 8, i + 6, y - 8, .8); ell(x + w / 2, y - 6, 4, 6, '#d9ab78', 1.1); ell(x + w / 2, y - 6, 1.8, 3, null, .8); ell(x - w * .15, y - 12, 8, 3.5, '#7fa846', .9); }
function mushroom(x, y, s) { rect(x - 1.8 * s, y - 6 * s, 3.6 * s, 6 * s, '#fbeed0', .9); g.beginPath(); g.ellipse(x, y - 6 * s, 6 * s, 5 * s, 0, Math.PI, 0); g.closePath(); fill('#d0483a'); ink(1); ell(x - 2 * s, y - 8.5 * s, 1.2 * s, s, '#fff'); ell(x + 2.4 * s, y - 7.5 * s, s, .8 * s, '#fff'); }
function fern(x, y, s) { for (const a of [-2.7, -2.2, -1.57, -.95, -.45]) { const ex = x + Math.cos(a) * 17 * s, ey = y + Math.sin(a) * 15 * s; curve(x, y, (x + ex) / 2, ey - 5 * s, ex, ey + 3 * s, 1.4, '#86b24e'); for (let t = .3; t < .95; t += .2) { const px = x + (ex - x) * t, py = y + (ey - y) * t - 4 * s * Math.sin(t * 3); line(px, py, px - 3, py - 3, 1.1, '#86b24e'); line(px, py, px + 3, py - 3, 1.1, '#86b24e'); } } }
// glades
wash(1490, 880, 80, 36, '206,214,110', .8, 12); wash(1690, 930, 110, 44, '206,214,110', .8, 12);
giant(1268, 930, .84); giant(1540, 868, .88, '#47854a', '#7fae50'); giant(1786, 910, .92, '#35704e', '#5c984e'); giant(1414, 838, .64, '#4e8244', '#88ac4a');
for (const [x, y, r] of [[1232,962,14],[1258,988,11],[1620,800,17],[1662,808,13],[1826,972,17],[1798,998,13],[1356,800,12],[1700,798,15]]) tree(x, y, r, '#4a8450', '#74a854');
deer(1452, 896, 1.12); deer(1512, 906, .9, -1, false, true);
bear(1680, 950, 1.14, -1);
fox(1368, 978, 1.12); rabbit(1570, 970, 1.05); rabbit(1598, 980, .85, -1);
// owl on a bough
curve(1300, 868, 1326, 862, 1346, 872, 6, INK); curve(1300, 868, 1326, 862, 1346, 872, 3.6, '#8a5a3e'); owl(1330, 863, 1.06);
log(1534, 1004, 70); mushroom(1500, 1012, 1.1); mushroom(1510, 1014, .8); mushroom(1244, 1010, 1); mushroom(1748, 978, 1); mushroom(1308, 950, .8);
for (const [x, y] of [[1226,990],[1330,996],[1412,1000],[1610,1004],[1660,988],[1730,996],[1774,968],[1350,900],[1636,884],[1590,906],[1486,956]]) fern(x, y, rnd(.8, 1.15));
for (const [x, y, r] of [[1392,1012,7],[1340,796,8],[1424,996,6],[1640,996,9],[1716,880,6]]) rock(x, y, r, '#a9ab94');
for (const [x, y] of [[1400,880,],[1490,942],[1640,940],[1720,960],[1550,930],[1310,980],[1390,860]]) { tuft(x, y); tuft(x + 14, y + 6); }
flowers(1580, 890, 26, 12, '#fff2a8', 14); flowers(1492, 968, 24, 9, '#e9e0ff', 14); flowers(1724, 1000, 30, 8, '#ffb0a0', 10);
for (const [x, y] of [[1466,818],[1610,860],[1244,880],[1700,840]]) { ell(x - 3, y, 3.4, 2.6, '#f6c65a', .8, .5); ell(x + 3, y, 3.4, 2.6, '#f6c65a', .8, -.5); line(x, y - 2, x, y + 3, 1.2); }
