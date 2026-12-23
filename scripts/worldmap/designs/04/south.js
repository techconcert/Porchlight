// ---- PORCHLIGHT BAY (bottom left)
reseed(8);
for (const [x, y, w, h] of [[120,786,120,32],[520,770,140,34],[640,800,100,28]]) hill(x, y, w, h, '#93b866');
for (const [x, y, r] of [[90,786,12],[112,798,15],[138,780,10],[506,752,13],[534,766,10],[640,774,14],[664,796,11],[622,752,10],[206,770,11]]) tree(x, y, r);
roads([[[[136,893],[176,872],[260,852],[350,850],[430,860],[492,884],[520,922],[542,958]], 7], [[[350,850],[380,800],[470,760],[600,730],[700,716],[756,722],[796,712],[797,705]], 5]]);
function bayHouse(x, y, i, w = 32, gable = false, tall = false) {
  const walls = ['#f08a6a', '#f6c65a', '#8fc3c0', '#f4a6a0', '#fbeccc', '#9bb8e0', '#c6d890'], roofs = ['#4c6c92', '#c2553f', '#6a5a7a', '#3f7f7a', '#c9704a'];
  cottage(x, y, { w, h: tall ? 26 : 17, rh: gable ? 19 : 15, wall: walls[i % 7], roof: roofs[(i * 3) % 5], gable, lit: i % 4 === 0 });
  if (tall) { windowPane(x - 10, y - 24, 7, 6); windowPane(x + 4, y - 24, 7, 6); }
}
function harbourRow(x, y) { const C = [['#f6c65a', 40], ['#f08a6a', 48], ['#8fc3c0', 36], ['#fbeccc', 44]]; shadow(x + 40, y + 2, 46, 6); C.forEach(([c, h], i) => { const xx = x + i * 19; rect(xx, y - h, 19, h, c, 1.2); const P = [[xx - 2, y - h], [xx + 9.5, y - h - 15], [xx + 21, y - h]]; shape(P, ['#4c6c92', '#6a5a7a', '#c2553f', '#3f7f7a'][i], 1.2); ell(xx + 9.5, y - h - 5, 2.4, 2.4, '#ffd46b', .8); for (let yy = y - h + 5; yy < y - 16; yy += 11) windowPane(xx + 5.5, yy, 8, 6, (i + yy) % 3 < 1); door(xx + 9.5, y, 7, 11); }); }
function chapel(x, y) { cottage(x + 8, y, { w: 40, h: 19, rh: 19, roof: '#6a5a7a', wall: '#fbf3e0', chimney: false }); rect(x - 22, y - 42, 16, 42, '#fbf3e0', 1.3); shape([[x - 25, y - 42], [x - 14, y - 66], [x - 3, y - 42]], '#4c6c92', 1.3); line(x - 14, y - 66, x - 14, y - 74, 1.4); ell(x - 14, y - 75, 2, 2, '#e9b64c', .8); ell(x - 14, y - 32, 3.4, 3.4, '#ffd46b', 1); door(x - 14, y, 8, 12); }
function boatShed(x, y) { shadow(x + 4, y + 2, 26, 5); rect(x - 20, y - 18, 40, 18, '#8fb0b0', 1.2); for (let i = x - 16; i < x + 20; i += 5) line(i, y - 18, i, y, .7); g.beginPath(); g.moveTo(x - 11, y); g.lineTo(x - 11, y - 10); g.quadraticCurveTo(x, y - 18, x + 11, y - 10); g.lineTo(x + 11, y); g.closePath(); fill('#3e2a30'); ink(1); g.beginPath(); g.moveTo(x - 8, y - 2); g.quadraticCurveTo(x, y + 7, x + 8, y - 2); g.closePath(); fill('#f6c65a'); ink(.9); shape([[x - 25, y - 16], [x, y - 33], [x + 25, y - 16]], '#c2553f', 1.3); roofTexture([[x - 25, y - 16], [x, y - 33], [x + 25, y - 16]], x - 25, y - 33, x + 25, y - 16, 'tile'); }
// three deep round the harbour wall: back lane, main street, quayside
const yard = [];
harbourRow(150, 820); chapel(302, 812); bayHouse(368, 816, 4, 30, true, true); cottage(424, 814, { w: 36, wing: 1, wall: '#c6d890', roof: '#c2553f' });
bayHouse(130, 850, 2, 30, true); bayHouse(196, 846, 3, 38); bayHouse(244, 838, 6, 28, true); bayHouse(284, 848, 1, 30, false, true); bayHouse(350, 842, 5, 34); bayHouse(394, 848, 0, 28, true); bayHouse(462, 846, 2, 34, true); bayHouse(500, 866, 0, 36);
boatShed(154, 956); bayHouse(146, 892, 5, 34); cottage(192, 890, { w: 30, wing: -1, wall: '#f4a6a0', roof: '#4c6c92' }); bayHouse(236, 908, 1, 30, true); bayHouse(466, 900, 4, 30); bayHouse(486, 930, 3, 28, true); boatShed(542, 960);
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
stall(316, 884, '#d2584a'); stall(358, 880, '#3f7f9a'); stall(404, 886, '#4f8f6a'); garden(196, 935, 40);
// nets drying and crates on the quay
for (const x of [268, 436]) { line(x - 16, 886, x - 16, 866, 1.6); line(x + 16, 890, x + 16, 870, 1.6); clipped(() => path([[x - 16, 868], [x + 16, 872], [x + 13, 887], [x - 13, 884]]), () => { for (let i = -30; i < 30; i += 5) { line(x + i, 864, x + i + 18, 892, .7); line(x + i + 18, 864, x + i, 892, .7); } }); curve(x - 16, 867, x, 874, x + 16, 871, 1.1); for (const k of [-8, 2, 11]) ell(x + k, 871, 1.8, 2, '#e9b64c', .7); }
person(338, 890, '#c2553c'); person(424, 880, '#4f7a52'); person(520, 968, '#d0953a');
for (const [x, y] of [[124,918],[222,948],[648,912]]) bush(x, y, rnd(7, 10));
for (const [x, y] of [[282,882],[294,882],[288,873],[426,906]]) { rect(x, y - 9, 9, 9, '#b98a5c', 1); line(x, y - 9, x + 9, y, .7); }
for (const [x, y, c] of [[240,862,'#c2453a'],[338,862,'#3f6f8c'],[382,864,'#d0953a'],[512,900,'#7a5a9a'],[168,918,'#4f7a52'],[180,870,'#f4a6a0']]) person(x, y, c);
for (const [x, y, r] of [[228,790,10],[346,780,11],[118,826,11],[104,924,11],[96,956,9],[190,986,13],[214,996,9],[660,930,13],[672,962,10]]) tree(x, y, r, '#7ca452', '#a9c466');
flowers(220, 885, 28, 8, '#fff0a0', 14); 
for (const [x, y, s] of [[262,972,1],[284,958,.7],[470,996,.8],[500,930,.7],[640,1040,.9]]) gull(x, y, s);
for (let i = 0; i < 10; i++) tuft(rnd(560, 690), rnd(760, 870));

// ---- KELP HOLLOW (bottom centre): a reef town under clear water
reseed(9);
g.save(); g.translate(0, 742); g.scale(1, .944); g.translate(0, -742); // keeps the reef's foot inside the frame
const LAG = rough([[730,820],[790,766],[880,748],[1000,742],[1100,756],[1172,812],[1200,896],[1180,984],[1100,1030],[960,1040],[830,1036],[752,1000],[716,912]], .12, 4);
const lag = (c = g) => path(LAG, true, c);
g.save(); g.filter = `blur(${7 * S}px)`; lag(); ink(30, '#f2dca0'); g.restore();
lag(); fill('#8fd4c8');
function kelp(x, y, h, col = '#6a8c34') { const ph = rnd(TAU), sw = (t) => x + Math.sin(t * 6 + ph) * 7 * t; g.beginPath(); g.moveTo(x, y); for (let t = 0; t <= 1; t += .1) g.lineTo(sw(t), y - h * t); ink(3, '#3a5a26'); for (let t = .1; t < 1; t += .085) { const px = sw(t), py = y - h * t, s = (Math.round(t * 11) % 2) ? 1 : -1; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + s * 12, py - 1, px + s * 12, py - 15); g.quadraticCurveTo(px + s * 2, py - 10, px, py); fill(col); ink(.7, '#2c4a26'); curve(px, py, px + s * 7, py - 5, px + s * 10, py - 12, .5, '#2c4a26'); ell(px + s * 2, py - 2, 1.6, 2, '#c8b45a', .5); } }
function coral(x, y, s, col) { const br = (px, py, a, l, w) => { const qx = px + Math.cos(a) * l, qy = py + Math.sin(a) * l; line(px, py, qx, qy, w + 1.8, '#5a2a3a'); line(px, py, qx, qy, w, col); if (l > 6) { br(qx, qy, a - rnd(.35, .7), l * .72, w * .72); br(qx, qy, a + rnd(.35, .7), l * .72, w * .72); } else ell(qx, qy, w * .7, w * .7, col); }; br(x, y, -Math.PI / 2, 11 * s, 4.6 * s); br(x - 4 * s, y, -2.1, 8 * s, 3.6 * s); br(x + 4 * s, y, -1, 8 * s, 3.6 * s); }
function brain(x, y, r, col) { g.beginPath(); g.arc(x, y, r, Math.PI, 0); g.closePath(); fill(col); ink(1.1); for (let k = -r * .6; k < r; k += r * .45) curve(x + k, y, x + k - 3, y - r * .5, x + k + 3, y - r * .7, .8); }
function fan(x, y, r, col) { g.beginPath(); g.moveTo(x, y); g.arc(x, y - 3, r, Math.PI * 1.12, Math.PI * 1.88); g.closePath(); fill(col); ink(1); for (let a = 1.18; a < 1.86; a += .09) line(x, y, x + Math.cos(a * Math.PI) * r * .94, y - 3 + Math.sin(a * Math.PI) * r * .94, .7, 'rgba(90,30,60,.7)'); }
function tubes(x, y, n, col) { for (let i = 0; i < n; i++) { const tx = x + i * 6, h = rnd(10, 22); g.beginPath(); g.roundRect(tx - 3, y - h, 6, h, 3); fill(col); ink(.9); ell(tx, y - h + 1, 3, 1.6, '#5a2a3a', .7); } }
function fish(x, y, s, col, f = 1) { g.save(); g.translate(x, y); g.scale(s * f, s); shape([[-7, 0], [-13, -6], [-11, 0], [-13, 6]], col, .9); g.beginPath(); g.moveTo(-8, 0); g.quadraticCurveTo(0, -9, 10, 0); g.quadraticCurveTo(0, 9, -8, 0); fill(col); ink(1); curve(1, -4, -2, 0, 1, 4, .7); line(-3, -3.6, -3, 3.6, 1.6, '#fff4d8'); ell(5.5, -1.5, 1.4, 1.4, INK); g.restore(); }
// a rock shelf with a lit top and hatched face
function ledge(x, y, w, h) {
  const bot = 1060, lean = rnd(-14, 14);
  const top = rough([[x - w / 2, y + 4], [x - w * .28, y - 3], [x + w * .1, y + 1], [x + w / 2, y - 1]], .1, 2, false);
  const side = rough([[x + w / 2, y - 1], [x + w * .5, y + 14], [x + w * .24, y + 30], [x + w * .34 + lean, y + 66], [x + w * .5 + lean, bot]], .2, 3, false);
  const left = rough([[x - w * .5 + lean, bot], [x - w * .3 + lean, y + 70], [x - w * .42, y + 38], [x - w * .54, y + 20], [x - w / 2, y + 4]], .2, 3, false);
  const p = () => path([...top, ...side, ...left]);
  const gr = g.createLinearGradient(0, y, 0, y + 110); gr.addColorStop(0, '#b0a084'); gr.addColorStop(.35, '#6f7484'); gr.addColorStop(1, '#2c4468'); p(); fill(gr);
  clipped(p, () => { wash(x + w * .4, y + 50, w * .25, 60, '30,30,72', .6, 8); for (let k = 0; k < 16; k++) { const rx = x + rnd(-w / 2, w / 2), ry = y + rnd(10, 90), r = rnd(6, 16); curve(rx - r, ry, rx - r * .2, ry - r * .8, rx + r, ry + 2, 1, 'rgba(30,26,54,.7)'); for (let j = 0; j < 4; j++) line(rx + j * 3.4, ry + 2, rx + j * 3.4 - 3, ry + 9, .7, 'rgba(30,26,54,.5)'); } });
  p(); ink(1.3); path(top, false); ink(6, '#ead8a8'); path(top, false); ink(1);
  for (let k = 0; k < 6; k++) { const rx = x + rnd(-w * .48, w * .48); ell(rx, y + rnd(2, 8), rnd(3, 7), rnd(2.5, 4.5), pick(['#d8605a', '#8ab45a', '#c28ac0', '#e8a84a']), .8); }
}
// glass habitat: any silhouette, warm rooms inside
function glass(shapeFn, x0, x1, floors, base, top) {
  g.save(); shapeFn(); g.fillStyle = 'rgba(255,236,170,.55)'; g.shadowColor = 'rgba(255,226,140,.9)'; g.shadowBlur = 16 * S; g.fill(); g.restore();
  shapeFn(); fill('#f8e6b4');
  clipped(shapeFn, () => {
    for (const fy of floors) { rect(x0, fy, x1 - x0, 4, '#9a6a48', .9); }
    const all = [base, ...floors];
    all.forEach((fy, k) => { for (let x = x0 + 10 + rnd(4); x < x1 - 8; x += rnd(15, 21)) { const what = Math.floor(rnd(5));
      if (what === 0) person(x, fy, pick(['#c2553c', '#3f6f8c', '#d09a3a', '#7a5a9a']), .95);
      else if (what === 1) { rect(x - 7, fy - 8, 14, 3, '#8a5a3e', .8); line(x - 5, fy - 5, x - 5, fy, 1.2); line(x + 5, fy - 5, x + 5, fy, 1.2); ell(x, fy - 11, 3, 3, '#6fa4c4', .7); }
      else if (what === 2) { rect(x - 4, fy - 6, 8, 6, '#c2704a', .8); ell(x - 3, fy - 10, 3.4, 4.4, '#6a9a44', .7); ell(x + 3, fy - 11, 3.4, 5, '#88b450', .7); }
      else if (what === 3) { rect(x - 6, fy - 19, 12, 11, '#3f7f8a', .9); ell(x, fy - 13.5, 3, 2, '#ffd46b'); rect(x - 7, fy - 6, 14, 6, '#c2604e', .8); }
      else { line(x, fy - 26, x, fy - 19, .7); ell(x, fy - 17, 3.4, 2.8, '#ffc24a', .8); person(x + 4, fy, '#4f7a52', .85); } } });
    rect(x0, base, x1 - x0, 30, '#8a6a58', 1);
    g.fillStyle = 'rgba(130,220,226,.2)'; g.fillRect(x0, top, x1 - x0, base - top + 30);
    g.fillStyle = 'rgba(40,110,140,.22)'; g.fillRect(x1 - (x1 - x0) * .2, top, (x1 - x0) * .2, base - top);
  });
  shapeFn(); ink(2.4, '#24505e'); g.save(); g.translate(0, 0); shapeFn(); ink(.9, 'rgba(255,255,255,.85)'); g.restore();
}
const collar = (x, y, w) => { g.beginPath(); g.roundRect(x - w / 2 - 3, y - 3, w + 6, 9, 3); fill('#d9a14a'); ink(1.3); for (let i = x - w / 2 + 3; i < x + w / 2; i += 9) ell(i, y + 1.5, 1.2, 1.2, INK); };
function gdome(x, y, r, h = 1) { const f = () => { g.beginPath(); g.ellipse(x, y, r, r * h, 0, Math.PI, 0); g.closePath(); }; glass(f, x - r, x + r, r > 34 ? [y - r * h * .45] : [], y - 2, y - r * h); clipped(f, () => { for (const k of [.45, .8]) ell(x, y, r * k, r * h, null, .8, 0, 'rgba(36,80,94,.6)'); }); g.beginPath(); g.ellipse(x, y, r * .82, r * h * .82, 0, 3.5, 4.3); ink(3, '#fff'); collar(x, y, r * 2 - 4); ell(x, y - r * h - 3, 4, 3, '#d9a14a', 1); }
function capsule(x, y, w, h) { const f = () => { g.beginPath(); g.roundRect(x - w / 2, y - h, w, h, h / 2); }; glass(f, x - w / 2, x + w / 2, [], y - 7, y - h); for (const k of [-.24, .08, .34]) curve(x + k * w, y - h, x + k * w + 6, y - h / 2, x + k * w, y, 1.2, 'rgba(36,80,94,.75)'); curve(x - w * .42, y - h * .7, x - w * .3, y - h * .96, x, y - h * .9, 3, '#fff'); collar(x - w * .26, y - 1, 12); collar(x + w * .26, y - 1, 12); }
function stack(x, y, r) { gdome(x, y, r, .86); rect(x - 7, y - r * .86 - 12, 14, 14, '#9fd8d4', 1.3); gdome(x, y - r * .86 - 10, r * .62, .95); line(x, y - r * .86 - 10 - r * .59, x, y - r * .86 - 30 - r * .59, 1.6); ell(x, y - r * .86 - 32 - r * .59, 3, 3, '#ffd46b', 1); }
function pod(x, y, r) { line(x - r * .6, y + r * .5, x - r, y + r * 1.5, 2.4); line(x + r * .6, y + r * .5, x + r, y + r * 1.5, 2.4); const f = () => { g.beginPath(); g.arc(x, y, r, 0, TAU); }; glass(f, x - r, x + r, [], y + r * .5, y - r); g.beginPath(); g.arc(x, y, r * .76, 3.5, 4.4); ink(2.4, '#fff'); collar(x, y + r - 3, r * .8); }
function tube(a, m, b) { for (const [w, c] of [[14, INK], [11.4, '#bfeee6'], [4.5, 'rgba(70,150,176,.6)']]) curve(a[0], a[1], m[0], m[1], b[0], b[1], w, c); curve(a[0], a[1] - 3, m[0], m[1] - 3, b[0], b[1] - 3, 1.3, '#fff'); for (const t of [.2, .4, .6, .8]) { const q = (k) => (1 - t) ** 2 * a[k] + 2 * (1 - t) * t * m[k] + t * t * b[k], d = (k) => 2 * (1 - t) * (m[k] - a[k]) + 2 * t * (b[k] - m[k]); ell(q(0), q(1), 2.2, 7, null, 1.5, Math.atan2(d(1), d(0)), '#b47a3a'); } }
clipped(lag, () => {
  const gr = g.createLinearGradient(0, 750, 0, 1040); gr.addColorStop(0, 'rgba(120,200,190,.1)'); gr.addColorStop(.35, 'rgba(52,142,160,.75)'); gr.addColorStop(1, 'rgba(28,66,110,.97)'); g.fillStyle = gr; g.fillRect(690, 730, 540, 330);
  for (let i = 0; i < 5; i++) { const x = 790 + i * 90; path([[x, 744], [x + 20, 744], [x - 36, 1050], [x - 80, 1050]]); fill('rgba(220,255,236,.1)'); }
  for (let i = 0; i < 150; i++) { const x = rnd(720, 1200), y = rnd(750, 1040); curve(x, y, x + 7, y - 3.5, x + 14, y, .8, 'rgba(222,255,244,.32)'); }
  // distant reef walls
  for (const [x, y, w, h] of [[742,880,70,190],[1178,872,74,200],[862,952,90,60],[1052,972,100,50]]) { const P = rough([[x - w / 2, y + h], [x - w * .4, y + 20], [x, y], [x + w * .36, y + 30], [x + w / 2, y + h]], .2, 3); path(P); fill('rgba(40,70,110,.6)'); ink(1, 'rgba(20,30,60,.6)'); }
  for (const [x, y, h] of [[750,960,150],[768,1000,110],[1160,976,170],[1180,930,120],[1136,1030,100],[920,900,120],[1066,850,74],[734,900,90]]) kelp(x, y, h);
  // upper shelf
  ledge(806, 846, 104, 40); ledge(1086, 842, 116, 36); ledge(948, 872, 126, 40);
  tube([834, 838], [866, 892], [908, 852]); tube([968, 850], [1004, 890], [1040, 834]); tube([908, 860], [852, 910], [842, 950]); tube([1096, 846], [1150, 880], [1108, 932]); tube([1006, 964], [1046, 990], [1072, 950]); tube([868, 966], [896, 990], [934, 970]);
  capsule(806, 846, 94, 48); stack(946, 864, 42); pod(1046, 816, 24); gdome(1110, 842, 33, .92);
  // lower shelves
  ledge(838, 978, 124, 44); ledge(1096, 956, 108, 46); ledge(972, 982, 120, 30);
  tube([920, 950], [932, 984], [950, 962]);
  gdome(840, 978, 54, .86); pod(903, 946, 19); capsule(975, 982, 104, 44); stack(1096, 954, 34);
  // coral gardens
  for (const [x, y, s, c] of [[764,1022,1.4,'#f0776a'],[794,1032,1,'#f2a63c'],[902,1034,1.1,'#e070a0'],[1046,1028,1.25,'#f0776a'],[1130,1012,1,'#c28ae0'],[762,850,.9,'#e070a0'],[1154,860,.9,'#f2a63c'],[1002,862,.7,'#f0776a'],[872,842,.65,'#f2a63c'],[1150,958,.7,'#f2a63c']]) coral(x, y, s, c);
  brain(822, 1038, 13, '#d8b85a'); brain(1086, 1028, 15, '#b06ab0'); brain(1030, 1040, 9, '#e58a5a'); fan(1152, 1024, 24, '#c2558a'); fan(742, 978, 21, '#e58a4a'); fan(902, 1016, 16, '#d8605a'); fan(1018, 976, 17, '#c2558a');
  tubes(872, 1040, 4, '#e0c050'); tubes(1110, 1036, 3, '#8ad0c0'); tubes(764, 942, 3, '#c28ae0');
  lag(); ink(20, 'rgba(10,60,90,.2)'); lag(); ink(6, 'rgba(230,252,236,.8)');
});
lag(); ink(2.4);
for (const [x, y, s, c, f] of [[762,812,.9,'#ffb03c',1],[782,824,.7,'#ffb03c',1],[748,828,.65,'#ffb03c',1],[1134,896,.95,'#ff8066',-1],[1154,884,.7,'#ff8066',-1],[1000,780,.8,'#ffd84a',1],[1020,790,.65,'#ffd84a',1],[880,776,.75,'#f4a0c0',-1],[1036,906,.8,'#8ad0f0',-1],[1052,916,.6,'#8ad0f0',-1],[788,884,.7,'#ffd84a',1]]) fish(x, y, s, c, f);
function turtle(x, y, s) {
  g.save(); g.translate(x, y); g.rotate(-.2); g.scale(s, s);
  for (const [a, b, rx, ry, r] of [[13, -13, 14, 5, -.9], [13, 13, 14, 5, .9], [-17, -10, 8, 4.4, .7], [-17, 10, 8, 4.4, -.7]]) { ell(a, b, rx, ry, '#9cc06a', 1.1, r); ell(a, b, 1.3, 1.3, '#5d7a35'); }
  ell(27, 0, 8.5, 6.6, '#9cc06a', 1.2); ell(30, -2.6, 1.2, 1.2, INK); ell(30, 2.6, 1.2, 1.2, INK);
  ell(0, 0, 21, 15.5, '#c09a48', 1.4); ell(0, 0, 16, 11, '#7f8f46', 1); path([[-7, -5], [0, -8], [7, -5], [7, 5], [0, 8], [-7, 5]]); fill('#97a552'); ink(1);
  for (const [a, b, c, d] of [[-7,-5,-13,-8],[0,-8,0,-11],[7,-5,13,-8],[7,5,13,8],[0,8,0,11],[-7,5,-13,8]]) line(a, b, c, d, .9);
  g.restore();
}
turtle(786, 926, 1.05);
// the little reef submarine
g.save(); g.translate(1030, 784); ell(0, 0, 25, 13, '#f2b83c', 1.5); rect(-7, -21, 14, 10, '#f2b83c', 1.3); line(3, -21, 3, -28, 2); line(3, -28, 9, -28, 2); for (const k of [-10, 1, 12]) ell(k, -1, 4, 4, '#9fe0ea', 1.2); shape([[-23, -2], [-34, -11], [-34, 9]], '#d2604e', 1.1); curve(-20, 6, 0, 11, 20, 6, .8); g.restore();
for (const [x, y] of [[990,786],[980,778],[972,767],[862,900],[868,888],[1064,788],[1126,830],[1140,816]]) ell(x, y, rnd(2, 4), rnd(2, 4), 'rgba(230,255,248,.4)', .9, 0, '#e8fff8');
for (const [x, y, r] of [[736,796,9],[756,778,6],[1164,790,10],[1186,812,6],[1188,1020,9]]) rock(x, y, r);

g.restore();
// ---- WILDWOOD (bottom right): a deep old wood, no people, no houses
reseed(10);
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

function trunk(x, y, w, h, col, lean = 0) { g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w * .45, y - h * .2, x - w * .4 + lean, y - h); g.lineTo(x + w * .4 + lean, y - h); g.quadraticCurveTo(x + w * .45, y - h * .2, x + w, y); g.quadraticCurveTo(x, y - 5, x - w, y); fill(col); ink(1); for (const k of [-.18, .12, .3]) curve(x + k * w * 1.4, y - 3, x + k * w + lean * .5, y - h * .5, x + k * w + lean, y - h, .7, 'rgba(30,18,14,.65)'); }
function birch(x, y, h) { trunk(x, y, h * .07, h * .75, '#e8e2d0', 4); for (let yy = y - 8; yy > y - h * .7; yy -= 9) line(x - 2 + rnd(2), yy, x + 2 + rnd(2), yy, 1.3, '#4a3a34'); for (const [dx, dy, r] of [[-9,-.72,13],[12,-.78,12],[3,-.95,14]]) { const cx = x + dx, cy = y + dy * h; for (let i = 0; i < 46; i++) { const a = rnd(TAU), d = Math.sqrt(rnd()) * r; ell(cx + Math.cos(a) * d, cy + Math.sin(a) * d * .8, 3.4, 2.4, pick(['#c8c455', '#a4b84e', '#e0c860', '#88a848']), .5, rnd(3), 'rgba(50,60,20,.6)'); } } }
// forest floor: dark, hatched, with a small lit glade
clipped(coastPath, () => {
  for (let i = 0; i < 1500; i++) { const x = rnd(1215, 1850), y = rnd(745, 1035); const l = rnd(4, 9); line(x, y, x + l * .6, y - l * .5, .8, rnd() < .75 ? 'rgba(14,44,36,.55)' : 'rgba(206,220,130,.55)'); }
  wash(1500, 940, 90, 34, '214,206,110', .85, 14); wash(1700, 956, 70, 30, '214,206,110', .75, 14);
});
// back of the wood: ranks of dim crowns and trunks, nearer ranks greener
function rank(y, x0, x1, cols, r0, r1, gap) { for (let x = x0; x < x1; x += rnd(gap * .7, gap * 1.3)) { const yy = y + rnd(-10, 10), r = rnd(r0, r1), k = Math.floor(rnd(4)); if (k === 0) spruce(x, yy, r * 3.2, false, cols[0]); else { trunk(x + rnd(-3, 3), yy, r * .22, r * 1.4, '#5e4436', rnd(-4, 4)); tree(x, yy, r, cols[1 + Math.floor(rnd(cols.length - 1))], k === 1 ? '#6f9a52' : '#5c8a50'); } } }
rank(752, 1270, 1720, ['#2c5c4e', '#2f604a', '#3a6c48', '#35684e'], 12, 17, 17);
rank(778, 1240, 1830, ['#2e6248', '#3c7448', '#4a7c42', '#587e3a'], 13, 20, 24);
rank(808, 1215, 1430, ['#356a46', '#4a8048', '#688a3c'], 13, 19, 30); rank(806, 1640, 1850, ['#356a46', '#4a8048', '#9a8a38'], 13, 19, 30);
// stream winding through, a small fall over rocks

giant(1256, 922, .8); giant(1446, 862, .7, '#4e8244', '#88ac4a'); giant(1668, 866, .86, '#47854a', '#7fae50');
rank(838, 1300, 1420, ['#2c5c4e', '#3f7446', '#5a843c'], 15, 21, 38); rank(832, 1560, 1640, ['#2c5c4e', '#3f7446', '#8a8a38'], 15, 20, 34);
birch(1592, 902, 66);
deer(1464, 928, 1.14);
giant(1628, 928, .5, '#4e8244', '#88ac4a'); fern(1612, 932, 1); fern(1648, 934, 1);
deer(1563, 956, .94, -1, false);
// bear half hidden behind a great hollow trunk
bear(1730, 962, 1.14, -1);
giant(1800, 960, .98, '#2f6450', '#528a50');
trunk(1756, 968, 14, 108, '#7a4e36', 8); ell(1760, 934, 5, 9, '#2e1c14', 1.2);
fox(1474, 994, 1.12);
rabbit(1600, 988, 1.05); rabbit(1626, 996, .85, -1);
// owl on a bough that grows out of the great left tree
path([[1262, 884], [1290, 880], [1318, 882], [1340, 874], [1341, 879], [1320, 890], [1292, 892], [1262, 900]]); fill('#8a5a3e'); ink(1.4); curve(1270, 891, 1296, 886, 1322, 886, .8, 'rgba(50,26,18,.7)');
for (const [a, b, r] of [[1340, 876, 7], [1348, 872, 5]]) ell(a, b, r, r * .7, '#5c984e', 1);
owl(1308, 881, 1.06);
log(1534, 1004, 70); mushroom(1586, 1010, 1.1); mushroom(1596, 1012, .8); mushroom(1244, 1010, 1); mushroom(1748, 978, 1); mushroom(1308, 950, .8);
for (const [x, y] of [[1226,990],[1330,996],[1412,1000],[1610,1004],[1660,988],[1730,996],[1774,968],[1350,900],[1636,884],[1590,906],[1530,902]]) fern(x, y, rnd(.8, 1.15));
for (const [x, y, r] of [[1392,1012,7],[1340,796,8],[1424,996,6],[1640,996,9],[1716,880,6]]) rock(x, y, r, '#a9ab94');
for (const [x, y] of [[1400,880],[1640,940],[1720,960],[1550,930],[1310,980],[1390,860]]) { tuft(x, y); tuft(x + 14, y + 6); }
flowers(1682, 1012, 22, 7, '#fff2a8', 10); flowers(1724, 1000, 30, 8, '#ffb0a0', 10);
for (const [x, y] of [[1466,818],[1610,860],[1244,880],[1700,840]]) { ell(x - 3, y, 3.4, 2.6, '#f6c65a', .8, .5); ell(x + 3, y, 3.4, 2.6, '#f6c65a', .8, -.5); line(x, y - 2, x, y + 3, 1.2); }
for (const [x, y, r] of [[1356,996,9],[1418,996,8],[1652,978,13],[1736,978,10],[1830,1010,14],[1300,990,9]]) bush(x, y, r, '#3f7446');
for (const [x, y, s] of [[1300,972,1.2],[1680,974,1.2],[1704,982,1],[1640,968,.9],[1556,996,1.2],[1788,1006,1.2],[1346,980,.9]]) fern(x, y, s);
// near boughs framing the wood
for (const [x, y, r] of [[1236,1016,26],[1262,1030,20],[1676,1040,24],[1712,1046,20],[1840,996,26],[1216,900,18]]) tree(x, y, r, '#2c5c46', '#4a7c48');
