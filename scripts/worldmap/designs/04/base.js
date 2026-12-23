// ---- paper, sea, land, rivers, landforms and general vegetation
reseed(1);
g.fillStyle = '#f3e2bb'; g.fillRect(0, 0, W, H);
// sea tint
g.fillStyle = 'rgba(58,152,186,.72)'; g.fillRect(0, 0, W, H);
wash(960, 140, 420, 230, '184,206,232', .85, 60); wash(1180, 300, 200, 90, '243,196,170', .5, 40);
wash(150, 1000, 300, 160, '60,125,150', .35, 60); wash(1750, 1000, 260, 140, '60,125,150', .3, 60);
mottle(960, 540, 960, 540, '30,108,160', 130, .09); mottle(960, 540, 960, 540, '238,232,200', 90, .1);

const COAST = rough([[72,108],[200,80],[330,96],[430,74],[540,104],[628,98],[668,148],[600,180],[500,166],[420,212],[330,198],[298,232],[360,264],[460,240],[545,254],[628,232],[686,262],[650,318],[706,372],[800,396],[900,372],[1010,394],[1120,374],[1230,398],[1340,424],[1470,432],[1600,420],[1742,440],[1852,484],[1822,572],[1864,642],[1800,700],[1858,782],[1832,898],[1864,968],[1788,1030],[1640,1012],[1520,1040],[1360,1008],[1256,1032],[1180,962],[1196,872],[1134,788],[1022,750],[900,766],[792,790],[728,862],[724,958],[664,1012],[562,1030],[474,1036],[424,992],[452,924],[392,886],[300,898],[248,948],[262,1014],[180,1040],[88,992],[62,900],[102,820],[68,732],[112,662],[64,580],[96,480],[58,400],[108,348],[62,270],[92,190]], .13, 3);
const coastPath = (c = g) => path(COAST, true, c);

// engraved ripple lines around every shore
function ripples(pathFn, rings, alpha = .55) {
  const r = layer();
  rings.forEach((d, i) => {
    r.globalCompositeOperation = 'source-over'; pathFn(r); ink(d * 2 + 1.5 - i * .1, `rgba(38,84,100,${alpha - i * .08})`, r);
    r.globalCompositeOperation = 'destination-out'; pathFn(r); ink(d * 2 - .6, '#000', r);
  });
  r.globalCompositeOperation = 'destination-out'; pathFn(r); r.fillStyle = '#000'; r.fill();
  g.drawImage(r.canvas, 0, 0, W, H);
}
wash(470, 236, 230, 50, '40,96,156', .8, 14); wash(350, 985, 110, 85, '34,140,178', .8, 14); wash(150, 70, 320, 90, '52,56,120', .75, 40);
// pale shallows, then ripples
g.save(); g.filter = `blur(${12 * S}px)`; coastPath(); ink(54, 'rgba(168,232,222,.95)'); g.restore();
ripples(coastPath, [28, 20, 13, 7]);
// short sea dashes
for (let i = 0; i < 520; i++) { const x = rnd(50, 1870), y = rnd(50, 1030); const l = rnd(6, 16); curve(x, y, x + l / 2, y - 3, x + l, y, .9, 'rgba(38,84,100,.3)'); if (rnd() < .5) curve(x + 6, y + 5, x + 6 + l / 3, y + 3, x + 6 + l * .6, y + 5, .8, 'rgba(38,84,100,.25)'); }

// ---- land
g.save(); g.translate(0, 7); coastPath(); fill('#a9764f'); ink(1.5); g.restore();
coastPath(); fill('#ead9a2');
clipped(coastPath, () => {
  // hand tints, one per land, melting together
  wash(960, 640, 1000, 420, '170,190,100', .55, 50);
  wash(330, 180, 390, 215, '228,242,255', 1, 34); wash(250, 140, 200, 130, '250,252,255', 1, 30); wash(440, 310, 230, 70, '160,198,240', .85, 24); wash(330, 250, 260, 110, '232,246,255', .95, 24);
  wash(340, 545, 330, 165, '92,170,112', .72, 36); wash(270, 500, 110, 80, '240,160,170', .16, 30);
  wash(930, 535, 300, 165, '222,180,70', .55, 34); wash(880, 440, 240, 60, '150,176,84', .6, 26);
  wash(1550, 540, 340, 180, '244,192,112', 1, 32); wash(1640, 480, 240, 90, '250,206,128', .95, 24);
  wash(350, 850, 320, 150, '130,182,100', .7, 36);
  wash(1530, 880, 360, 190, '56,128,84', .85, 36); wash(1710, 780, 160, 90, '40,104,80', .55, 30);
  wash(960, 735, 200, 34, '244,214,150', .9, 14);
  mottle(930, 600, 800, 330, '120,140,60', 120, .07); mottle(930, 600, 800, 330, '250,226,150', 100, .12);
  // inner engraved shore shading
  coastPath(); ink(17, 'rgba(120,84,52,.14)'); coastPath(); ink(8, 'rgba(255,240,205,.75)');
});
coastPath(); ink(2.4);
// coastal hatching on south-facing edges
for (let i = 0; i < COAST.length; i += 2) { const a = COAST[i], b = COAST[(i + 1) % COAST.length]; if (b[0] < a[0] - 1) line(a[0], a[1] + 1.5, a[0] - 1.5, a[1] + 7, .9, 'rgba(60,36,26,.8)'); }

function river(pts, w0, w1) {
  const p = rough(pts, .1, 3, false), n = p.length, L = [], R = [];
  p.forEach((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * i / n) / 2; L.push([q[0] - dy / d * w, q[1] + dx / d * w]); R.push([q[0] + dy / d * w, q[1] - dx / d * w]); });
  shape([...L, ...R.slice().reverse()], '#62b4cc', 0); path(L, false); ink(1.4); path(R, false); ink(1.4);
  for (let i = 4; i < n - 4; i += 3) { const q = p[i]; line(q[0] - 3, q[1], q[0] + 3, q[1] + rnd(-1, 1), .8, 'rgba(38,84,100,.55)'); }
}

// ---- landforms
function mountain(x, y, w, h, snow = .45, tint = '#c9a98a') {
  const tx = x + rnd(-w * .08, w * .08);
  const L = rough([[x - w / 2, y], [x - w * .26, y - h * .5], [tx, y - h]], .12, 3, false), R = rough([[tx, y - h], [x + w * .22, y - h * .56], [x + w / 2, y]], .12, 3, false);
  const foot = []; for (let i = 7; i > 0; i--) foot.push([x - w / 2 + i * w / 8, y + (i % 2 ? rnd(3, 8) : rnd(-3, 1))]);
  const all = () => path([...L, ...R, ...foot]);
  all(); fill(tint);
  const ridge = rough([[tx, y - h], [tx + w * .06, y - h * .65], [tx - w * .02, y - h * .35], [tx + w * .1, y]], .14, 3, false);
  const dark = () => path([...ridge, ...R.slice().reverse()]);
  dark(); fill('rgba(88,62,96,.36)');
  hatch(dark, tx - 4, y - h, x + w / 2, y, 4.2, 1.15, 'rgba(70,42,50,.5)');
  if (snow) clipped(all, () => {
    const sy = y - h * (1 - snow); const cap = [[x - w, y - h - 10], [x + w, y - h - 10], [x + w, sy]];
    for (let i = 8; i >= -8; i--) cap.push([tx + i * w / 17, sy + (i % 2 ? -h * .1 : h * .07) + rnd(-3, 3)]);
    cap.push([x - w, sy]); path(cap); fill('#fbfaf3'); ink(1);
    clipped(() => path(cap), () => { dark(); fill('rgba(110,140,200,.34)'); });
  });
  all(); ink(1.5); path(ridge, false); ink(1);
  for (let i = 0; i < 4; i++) { const sx = x - w * .3 + i * w * .11, sy = y - h * rnd(.08, .3); line(sx, sy, sx - w * .045, sy + h * .11, .8, 'rgba(75,46,37,.55)'); }
}
function hill(x, y, w, h, col) {
  const p = () => { g.beginPath(); g.moveTo(x - w / 2, y); g.bezierCurveTo(x - w * .28, y - h * 1.25, x + w * .18, y - h * 1.35, x + w / 2, y); };
  const hg = g.createLinearGradient(0, y - h, 0, y); hg.addColorStop(0, col); hg.addColorStop(.55, col); hg.addColorStop(1, col + '00');
  p(); fill(hg);
  clipped(p, () => { for (let k = 0; k < 9; k++) { const sx = x + w * .06 + k * w * .045; curve(sx, y - h * .95 + k * h * .09, sx + w * .08, y - h * .6 + k * h * .05, sx + w * .06, y - h * .22, .8, 'rgba(70,50,30,.42)'); } });
  g.beginPath(); g.moveTo(x - w * .42, y - h * .33); g.bezierCurveTo(x - w * .24, y - h * 1.15, x + w * .17, y - h * 1.25, x + w * .43, y - h * .33); ink(1.3);
}
// round leafy tree: scalloped canopy, trunk, shade hatching
function tree(x, y, r, col = '#7da350', light = '#a9c466') {
  shadow(x + r * .3, y, r * .95, r * .28);
  shape([[x - r * .14, y], [x - r * .09, y - r * .8], [x + r * .09, y - r * .8], [x + r * .16, y]], '#8a5a3c', 1);
  const cy = y - r * 1.35, n = 9, pts = [];
  for (let i = 0; i < n; i++) { const t = i / n * TAU; pts.push([x + Math.cos(t) * r * rnd(.82, 1), cy + Math.sin(t) * r * rnd(.82, 1)]); }
  const cr = () => { g.beginPath(); g.moveTo(...pts[0]); for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; g.quadraticCurveTo(mx + (mx - x) * .42, my + (my - cy) * .42, b[0], b[1]); } };
  cr(); fill(col);
  clipped(cr, () => { ell(x - r * .3, cy - r * .35, r * .75, r * .66, light); ell(x + r * .5, cy + r * .55, r * .95, r * .7, 'rgba(40,60,50,.28)'); });
  for (let i = 0; i < r * .8; i++) { const a = rnd(TAU), d = rnd(r * .75), px = x + Math.cos(a) * d, py = cy + Math.sin(a) * d; g.beginPath(); g.arc(px, py, r * .14, .2, 2.6); ink(.7, 'rgba(58,44,26,.55)'); }
  cr(); ink(1.2);
}
function bush(x, y, r, col = '#7b9e52') { shadow(x, y, r, r * .3); for (const [dx, dy, k] of [[-.55,-.4,.55],[.55,-.4,.55],[0,-.7,.7]]) ell(x + dx * r, y + dy * r, k * r, k * r * .85, col, .9); ell(x - r * .15, y - r * .85, r * .25, r * .18, 'rgba(220,235,140,.7)'); }
function spruce(x, y, h, snow = false, col = '#3f7868') {
  const w = h * .5; shadow(x + w * .2, y, w * .6, h * .07);
  rect(x - h * .04, y - h * .16, h * .08, h * .16, '#7a4e36', .9);
  for (let i = 0; i < 4; i++) {
    const by = y - h * .12 - i * h * .2, ww = w * (1 - i * .19) / 1.25, ty = by - h * (i === 3 ? .28 : .34);
    const P = [[x, ty], [x + ww * .55, by - h * .1], [x + ww, by], [x + ww * .5, by - h * .045], [x + ww * .2, by + h * .025], [x - ww * .15, by - h * .035], [x - ww * .55, by + h * .02], [x - ww, by], [x - ww * .55, by - h * .1]];
    shape(P, col, 1);
    path([[x, ty], [x + ww * .55, by - h * .1], [x + ww, by], [x + ww * .2, by - h * .02]]); fill('rgba(20,40,50,.28)');
    if (snow) { shape([[x, ty], [x + ww * .5, by - h * .12], [x + ww * .22, by - h * .1], [x + ww * .02, by - h * .14], [x - ww * .25, by - h * .08], [x - ww * .55, by - h * .12]], '#f8fbff', .7); }
    else line(x - ww * .5, by - h * .06, x - ww * .72, by - h * .02, .7);
  }
}
function tuft(x, y) { for (let i = -1; i <= 1; i++) curve(x + i * 3, y, x + i * 4, y - 4, x + i * 6, y - 6 + Math.abs(i) * 2, .75, 'rgba(70,84,36,.7)'); }
function flowers(x, y, rx, ry, col, n) { for (let i = 0; i < n; i++) { const px = x + rnd(-rx, rx), py = y + rnd(-ry, ry); line(px, py, px, py + 3, .7, '#5d7a35'); ell(px, py, 1.9, 1.7, col, .5); } }
function rock(x, y, r, col = '#c2ad94') { shadow(x, y, r * 1.1, r * .35); const P = [[x - r, y], [x - r * .7, y - r * .7], [x - r * .1, y - r], [x + r * .6, y - r * .75], [x + r, y]]; shape(P, col, 1.1); path([[x - r * .1, y - r], [x + r * .6, y - r * .75], [x + r, y], [x + r * .15, y]]); fill('rgba(70,45,70,.3)'); line(x - r * .1, y - r, x + r * .15, y, .8); }
function person(x, y, col, s = 1) { shadow(x, y, 4 * s, 1.5 * s); line(x - 1.5 * s, y, x - 1 * s, y - 4 * s, 1.4 * s); line(x + 1.5 * s, y, x + 1 * s, y - 4 * s, 1.4 * s); shape([[x - 3.4 * s, y - 3.5 * s], [x - 2 * s, y - 10 * s], [x + 2 * s, y - 10 * s], [x + 3.4 * s, y - 3.5 * s]], col, .9); ell(x, y - 12.5 * s, 2.8 * s, 2.8 * s, '#f0c9a0', .9); g.beginPath(); g.arc(x, y - 13 * s, 2.8 * s, Math.PI * 1.05, Math.PI * 2.05); ink(1.8 * s, '#6b3f2a'); }
function smoke(x, y, s = 1) { let px = x, py = y; for (let i = 0; i < 4; i++) { const r = (3 + i * 1.8) * s; ell(px, py, r, r * .8, `rgba(255,250,236,${.9 - i * .14})`, .8, 0, 'rgba(75,46,37,.5)'); px += r * .8; py -= r * 1.1; } }
function gull(x, y, s = 1) { curve(x - 7 * s, y, x - 3 * s, y - 5 * s, x, y, 1.4); curve(x, y, x + 3 * s, y - 5 * s, x + 7 * s, y - 1 * s, 1.4); }
function fence(pts, h = 9) { for (let i = 0; i < pts.length - 1; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / 9)); line(a, b - h * .35, c, d - h * .35, 1.6, '#8a5c36'); line(a, b - h * .7, c, d - h * .7, 1.6, '#a57344'); for (let k = 0; k <= n; k++) { const x = a + (c - a) * k / n, y = b + (d - b) * k / n; line(x, y, x, y - h, 2, '#5b3a24'); } } }
function road(pts, w = 7) { smooth(pts, false); ink(w + 2.4, 'rgba(122,84,48,.75)'); smooth(pts, false); ink(w, '#f4e2b4'); }

// ---- the common cottage: front elevation seen a little from above
function windowPane(x, y, w, h, lit = false) { rect(x, y, w, h, lit ? '#ffd46b' : '#7fa9b4', .9); line(x + w / 2, y, x + w / 2, y + h, .7); line(x, y + h / 2, x + w, y + h / 2, .7); line(x - 1, y + h + 1.2, x + w + 1, y + h + 1.2, 1.3); }
function door(x, y, w, h, col = '#8c5232') { g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x - w / 2, y - h + w / 2); g.arc(x, y - h + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w / 2, y); g.closePath(); fill(col); ink(1); line(x, y - h + 1, x, y, .6); ell(x + w * .22, y - h * .42, .8, .8, '#ffd46b'); }
function roofTexture(P, x0, y0, x1, y1, kind, col = 'rgba(75,35,30,.5)') {
  clipped(() => path(P), () => {
    if (kind === 'shingle') for (let y = y0 + 4.5, k = 0; y < y1 + 4; y += 4.6, k++) { line(x0, y, x1, y, .7, col); for (let x = x0 + (k % 2) * 3; x < x1; x += 6) line(x, y - 4.4, x, y, .6, col); }
    if (kind === 'tile') for (let x = x0 + 2; x < x1; x += 4.6) line(x, y0, x, y1, .8, col);
    if (kind === 'thatch') { for (let i = 0; i < (x1 - x0) * (y1 - y0) / 14; i++) { const x = rnd(x0, x1), y = rnd(y0, y1); line(x, y, x + rnd(-1.5, 1.5), y + rnd(3, 7), .7, rnd() < .35 ? 'rgba(255,240,170,.85)' : 'rgba(115,74,24,.65)'); } }
  });
}
// kind: side (ridge parallel to view) or gable (triangle faces us)
function cottage(x, y, o = {}) {
  const { w = 34, h = 17, rh = 17, roof = '#c8604a', wall = '#f6e6c4', gable = false, tex = 'shingle', chimney = true, timber = false, lit = false } = o;
  shadow(x + 4, y + 1, w * .66, 6);
  if (chimney && !gable) { rect(x + w * .2, y - h - rh - 3, 6, 12, '#b0745a', 1); rect(x + w * .2 - 1, y - h - rh - 5, 8, 3, '#d9b39a', .9); }
  rect(x - w / 2, y - h, w, h, wall, 1.3);
  path([[x + w / 2 - w * .17, y - h], [x + w / 2, y - h], [x + w / 2, y], [x + w / 2 - w * .17, y]]); fill('rgba(110,60,70,.16)');
  if (timber) { line(x - w / 2 + 2, y - h, x - w / 2 + 2, y, 1.4, '#8a5236'); line(x + w / 2 - 2, y - h, x + w / 2 - 2, y, 1.4, '#8a5236'); line(x - w / 2, y - h * .5, x - w * .24, y - h, 1.2, '#8a5236'); line(x + w / 2, y - h * .5, x + w * .24, y - h, 1.2, '#8a5236'); }
  line(x - w / 2, y - 2.5, x + w / 2, y - 2.5, .8);
  if (gable) {
    const top = y - h - rh;
    shape([[x - w / 2, y - h], [x, top + 3], [x + w / 2, y - h]], wall, 1.2);
    const P = [[x - w / 2 - 6, y - h + 3], [x, top - 3], [x + w / 2 + 6, y - h + 3], [x + w / 2 + 1, y - h + 6], [x, top + 6], [x - w / 2 - 1, y - h + 6]];
    shape(P, roof, 1.3); roofTexture(P, x - w / 2 - 6, top - 3, x + w / 2 + 6, y - h + 6, tex);
    path([[x, top - 3], [x + w / 2 + 6, y - h + 3], [x + w / 2 + 1, y - h + 6], [x, top + 6]]); fill('rgba(70,30,60,.22)'); path(P); ink(1.3);
    ell(x, y - h - rh * .28, 3.2, 3.2, lit ? '#ffd46b' : '#7fa9b4', .9);
  } else {
    const P = [[x - w / 2 - 5, y - h + 2], [x - w / 2 + 4, y - h - rh], [x + w / 2 - 4, y - h - rh], [x + w / 2 + 5, y - h + 2]];
    shape(P, roof, 1.3); roofTexture(P, x - w / 2 - 5, y - h - rh, x + w / 2 + 5, y - h + 2, tex);
    path([[x + w / 2 - 11, y - h - rh], [x + w / 2 - 4, y - h - rh], [x + w / 2 + 5, y - h + 2], [x + w / 2 - 6, y - h + 2]]); fill('rgba(70,30,60,.2)'); path(P); ink(1.3);
    line(x - w / 2 + 3, y - h - rh, x + w / 2 - 3, y - h - rh, 2.4);
  }
  const dx = x + (w > 36 ? 0 : -w * .2);
  door(dx, y, 7.5, 12);
  if (w > 36) { windowPane(x - w * .37, y - h + 4, 7, 7, lit); windowPane(x + w * .23, y - h + 4, 7, 7, lit); }
  else windowPane(x + w * .1, y - h + 4.5, 8, 7, lit);
}
