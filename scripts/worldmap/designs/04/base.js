// ---- paper, sea, land
reseed(1);
g.fillStyle = '#efdcae'; g.fillRect(0, 0, W, H);
mottle(960, 540, 960, 540, '190,140,70', 150, .07); mottle(960, 540, 960, 540, '255,244,210', 120, .12);
// hand-tinted pools of colour in sky and sea; the parchment shows between them
wash(900, 170, 280, 120, '128,176,196', .5, 60); wash(1190, 260, 150, 80, '224,160,128', .3, 40); wash(660, 110, 120, 60, '128,176,196', .3, 30);
// rhumb lines of an old chart
for (const [cx, cy] of [[1350, 178], [665, 1000]]) for (let i = 0; i < 32; i++) { const a = i / 32 * TAU; line(cx, cy, cx + Math.cos(a) * 1500, cy + Math.sin(a) * 1500, .6, i % 4 === 0 ? 'rgba(150,60,40,.32)' : i % 2 ? 'rgba(60,100,70,.2)' : 'rgba(90,60,40,.2)'); }
// engraved sky: ruled strokes, broken
for (let y = 56; y < 390; y += 6.5) for (let x = 640 + rnd(60); x < 1460; ) { const l = rnd(14, 90), d = 1 - Math.min(1, Math.hypot((x - 960) / 420, (y - 200) / 230)); if (rnd() < d * .95) line(x, y + rnd(-.6, .6), x + l, y + rnd(-.6, .6), .7, 'rgba(48,86,116,.42)'); x += l + rnd(8, 34); }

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
wash(470, 236, 215, 46, '46,108,150', .8, 14); wash(350, 985, 110, 85, '44,132,160', .75, 14); wash(300, 66, 190, 45, '62,64,120', .55, 30);
// hand-tinted shallows along every shore, then the engraver's water lines
g.save(); g.filter = `blur(${20 * S}px)`; coastPath(); ink(120, 'rgba(62,142,160,.62)'); g.restore();
g.save(); g.filter = `blur(${5 * S}px)`; coastPath(); ink(34, 'rgba(140,200,188,.95)'); g.restore();
ripples(coastPath, [34, 25, 18, 12, 7, 3.5], .66);
// engraved sea strokes in little swells
for (let i = 0; i < 620; i++) { const x = rnd(50, 1870), y = rnd(60, 1030); if (x > 650 && x < 1450 && y < 370 && rnd() < .8) continue; const n = 1 + Math.floor(rnd(3)); for (let k = 0; k < n; k++) { const l = rnd(10, 18), px = x + k * 5, py = y + k * 4; curve(px, py, px + l / 2, py - 4.5, px + l, py, .8, 'rgba(38,78,96,.42)'); } }

// ---- land
g.save(); g.translate(0, 7); coastPath(); fill('#a9764f'); ink(1.5); g.restore();
coastPath(); fill('#ecd8a0');
// a flat hand-laid wash with a darker dried edge
function tint(pts, rgb, a = .6) { for (let k = 0; k < 3; k++) { const P = rough(pts.map((p) => [p[0] + rnd(-22, 22), p[1] + rnd(-18, 18)]), .24, 5); path(P); fill(`rgba(${rgb},${a * [.48, .34, .28][k]})`); ink(1.6, `rgba(${rgb},${a * .3})`); } }
function stipple(x, y, rx, ry, col, n) { for (let i = 0; i < n; i++) { const a = rnd(TAU), d = Math.sqrt(rnd()); ell(x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d, rnd(.6, 1.3), rnd(.6, 1.1), col); } }
clipped(coastPath, () => {
  tint([[40,330],[300,380],[520,390],[760,400],[1000,380],[1260,420],[1230,700],[1150,790],[760,780],[720,1000],[500,1060],[40,1060]], '150,170,82', .52);
  tint([[30,40],[720,60],[700,330],[600,352],[470,380],[320,366],[180,398],[30,370]], '226,238,244', .95);
  tint([[120,200],[420,230],[660,300],[560,330],[300,350],[90,330]], '150,188,220', .4);
  tint([[60,450],[360,410],[660,440],[720,560],[640,712],[380,730],[180,720],[40,640]], '70,150,112', .5);
  tint([[748,450],[900,410],[1120,426],[1200,560],[1140,720],[960,750],[760,730],[708,590]], '226,172,50', .48);
  tint([[1196,420],[1500,416],[1880,430],[1890,690],[1760,720],[1560,690],[1380,716],[1250,660]], '232,160,70', .6);
  tint([[60,760],[300,740],[600,720],[720,830],[700,1000],[400,1060],[60,1040]], '110,168,92', .42);
  tint([[1190,800],[1300,736],[1480,716],[1640,690],[1880,720],[1890,1060],[1220,1060]], '44,108,74', .82);
  tint([[1330,790],[1620,740],[1860,790],[1870,1040],[1300,1040]], '30,78,64', .45);
  stipple(330, 392, 320, 34, 'rgba(250,252,250,.9)', 700); stipple(330, 376, 300, 30, 'rgba(90,120,100,.45)', 300);
  stipple(1225, 560, 40, 150, 'rgba(206,140,60,.6)', 500); stipple(1500, 710, 280, 34, 'rgba(46,104,70,.6)', 600); stipple(700, 600, 46, 140, 'rgba(70,130,80,.5)', 350); stipple(420, 730, 260, 24, 'rgba(60,120,70,.45)', 300);
  // engraved shore shading: short strokes all along the inside of the coast
  coastPath(); ink(15, 'rgba(140,92,52,.16)');
  for (let i = 0; i < COAST.length; i++) { const a = COAST[i], b = COAST[(i + 1) % COAST.length], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy); for (let t = 0; t < d; t += 5) { const x = a[0] + dx * t / d, y = a[1] + dy * t / d, l = rnd(5, 11); line(x, y, x - l * .5, y - l * .86 * (dx < 0 ? 1 : -1), .7, 'rgba(90,56,34,.42)'); } }
  coastPath(); ink(5, 'rgba(255,240,205,.7)');
});
coastPath(); ink(2.4);
// hatched cliffs on south-facing shores
for (let i = 0; i < COAST.length; i++) { const a = COAST[i], b = COAST[(i + 1) % COAST.length]; if (b[0] < a[0] - 1) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 0; t < d; t += 3.4) { const x = a[0] + (b[0] - a[0]) * t / d, y = a[1] + (b[1] - a[1]) * t / d; line(x, y + 1.5, x - 1, y + 7.5, .8, 'rgba(60,36,26,.75)'); } } }

// a river: springs thin, meanders, widens, and opens into the sea
function river(pts, w0, w1) {
  const p = [];
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)]; for (let k = 0; k < 14; k++) { const t = k / 14, f = (j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); p.push([f(0), f(1)]); } }
  p.push(pts[pts.length - 1]);
  const n = p.length, L = [], R = [], L2 = [], R2 = [];
  p.forEach((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, u = i / (n - 1), nx = -dy / d, ny = dx / d, m = Math.sin(i * .33) * 5 * Math.sin(u * Math.PI), w = (w0 + (w1 - w0) * u ** 1.3 + Math.max(0, u - .9) * w1 * 7) / 2 * (1 + .14 * Math.sin(i * .71)), x = q[0] + nx * m, y = q[1] + ny * m; L.push([x + nx * w, y + ny * w]); R.push([x - nx * w, y - ny * w]); L2.push([x + nx * (w * 1.35 + 3), y + ny * (w * 1.35 + 3)]); R2.push([x - nx * (w * 1.35 + 3), y - ny * (w * 1.35 + 3)]); });
  clipped(coastPath, () => {
    path([...L2, ...R2.slice().reverse()]); fill('rgba(214,182,116,.85)');
    path([...L, ...R.slice().reverse()]); fill('#6fb4bc'); path(L, false); ink(1.5); path(R, false); ink(.9);
    for (let i = 3; i < n - 2; i += 2) { const u = i / n, x = (L[i][0] * 2 + R[i][0]) / 3, y = (L[i][1] * 2 + R[i][1]) / 3, w = 2 + u * w1 * .3; line(x - w / 2, y, x + w / 2, y, .8, i % 4 === 1 ? 'rgba(255,252,236,.9)' : 'rgba(30,80,100,.55)'); }
    for (let i = 6; i < n - 8; i += 9) { const s = i % 2 ? L2[i] : R2[i]; tuft(s[0], s[1] + 2); if (i % 3 === 0) ell(s[0] + 4, s[1] + 3, 3, 2, '#cbb594', .8); }
  });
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
// all casings first, then all surfaces, so lanes join without caps
function roads(list) { for (const [p, w] of list) { smooth(p, false); ink(w + 2.4, '#a98556'); } for (const [p, w] of list) { smooth(p, false); ink(w, '#f4e2b4'); } }
function road(pts, w = 7) { roads([[pts, w]]); }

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
  if (o.wing) { const f = o.wing, ww = o.w || 34; cottage(x + f * ww * .6, y + 7, { ...o, wing: 0, w: ww * .5, h: (o.h || 17) * .82, rh: (o.rh || 17) * .9, gable: true, chimney: false }); cottage(x, y, { ...o, wing: 0 }); cottage(x + f * ww * .6, y + 7, { ...o, wing: 0, w: ww * .5, h: (o.h || 17) * .82, rh: (o.rh || 17) * .9, gable: true, chimney: false }); return; }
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
    const P = tex === 'thatch' ? [[x - w / 2 - 6, y - h + 3], [x - w / 2 - 2, y - h - rh * .55], [x - w / 2 + 6, y - h - rh - 2], [x - w * .18, y - h - rh + 2], [x, y - h - rh + 3], [x + w * .2, y - h - rh + 1], [x + w / 2 - 6, y - h - rh - 3], [x + w / 2 + 3, y - h - rh * .5], [x + w / 2 + 6, y - h + 3], [x + w * .25, y - h + 5], [x, y - h + 2], [x - w * .25, y - h + 5]] : [[x - w / 2 - 5, y - h + 2], [x - w / 2 + 4, y - h - rh], [x + w / 2 - 4, y - h - rh], [x + w / 2 + 5, y - h + 2]];
    shape(P, roof, 1.3); roofTexture(P, x - w / 2 - 5, y - h - rh, x + w / 2 + 5, y - h + 2, tex);
    path([[x + w / 2 - 11, y - h - rh], [x + w / 2 - 4, y - h - rh], [x + w / 2 + 5, y - h + 2], [x + w / 2 - 6, y - h + 2]]); fill('rgba(70,30,60,.2)'); path(P); ink(1.3);
    if (tex !== 'thatch') line(x - w / 2 + 3, y - h - rh, x + w / 2 - 3, y - h - rh, 2.4);
  }
  const dx = x + (w > 36 ? 0 : -w * .2);
  door(dx, y, 7.5, 12);
  if (w > 36) { windowPane(x - w * .37, y - h + 4, 7, 7, lit); windowPane(x + w * .23, y - h + 4, 7, 7, lit); }
  else windowPane(x + w * .1, y - h + 4.5, 8, 7, lit);
}
