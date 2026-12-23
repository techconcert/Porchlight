// The map: a loose, wet watercolour atlas placed by hand. White paper is part of the picture.
// Load order: brush.js, things.js, creatures.js, keep.js, worlds.js (later definitions win).
function waves(x, y, s = 1, col = '#2f7f9c') { curve([[x - 11 * s, y + 1], [x - 5 * s, y - 2.5 * s], [x, y + 1], [x + 6 * s, y - 2.5 * s], [x + 12 * s, y + .5]], 1.1, { color: col, alpha: .5 }); }
const sp = (pts, closed = true, step = 12) => spline(pts, closed, step);
function fadeFill(p, x0, y0, x1, y1, col, a0, a1, op = 'multiply') { g.save(); g.globalCompositeOperation = op; const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, rgba(col, a0)); q.addColorStop(1, rgba(col, a1)); trace(p); g.fillStyle = q; g.fill(); g.restore(); }
// a drifting stain: many faint ragged glazes
function stain(x, y, rx, ry, col, a, o = {}) { wet(ell(x, y, rx, ry, 12, R(-.3, .3)), col, a, { spread: Math.max(rx, ry) * .5, edge: o.edge ?? .2, ...o }); }

function cloud(x, y, rx, ry, a = 1) {
  g.save(); g.globalAlpha = a;
  const p = []; const n = Math.round(rx / 16) + 3;
  for (let i = 0; i <= n; i++) { const t = i / n, px = x - rx + 2 * rx * t, h = Math.sin(Math.PI * (t * .86 + .07)) * ry * (1 + (i % 2) * .5) * R(.8, 1.2); p.push([px, y - h]); }
  const out = []; for (let i = 0; i < n; i++) { const [ax, ay] = p[i], [bx, by] = p[i + 1]; const mx = (ax + bx) / 2, my = Math.min(ay, by) - (bx - ax) * .4; for (let t = 0; t < 1; t += .12) out.push([(1 - t) * (1 - t) * ax + 2 * t * (1 - t) * mx + t * t * bx, (1 - t) * (1 - t) * ay + 2 * t * (1 - t) * my + t * t * by]); }
  out.push(p[n], [x + rx * .7, y + ry * .4], [x + rx * .1, y + ry * .6], [x - rx * .75, y + ry * .35]);
  trace(out); g.fillStyle = PAPER; g.fill();
  g.save(); trace(out); g.clip();
  for (let i = 0; i < 4; i++) blot(x + R(-rx, rx), y + R(0, ry * .5), rx * R(.3, .55), pick(['#8fb4e0', '#b9a0d8', '#8fc4e4']), .55);
  blot(x - rx * .3, y - ry, rx * .6, '#ffe3b0', .5);
  g.restore();
  ink(out.slice(0, Math.floor(out.length * .6)), .9, { alpha: .45, color: '#6a6a9a' });
  g.restore();
}

// ---------------- sea and sky -------------------------------------------------
function background() {
  g.fillStyle = PAPER; g.fillRect(0, 0, 1920, 1080);
  seed(3);
  // the sea: big loose glazes with white paper left between them
  const spots = [[60,470,170,110],[20,760,120,190],[90,1010,200,100],[330,1085,230,80],[640,1000,130,150],[960,1090,340,80],[1270,1010,130,120],[1600,1080,330,70],[1900,930,120,190],[1910,600,90,200],[1880,400,120,80],[1380,380,190,90],[1180,370,190,60],[760,360,200,70],[640,250,90,120],[430,370,200,50],[120,380,190,60]];
  for (const [x, y, rx, ry] of spots) { stain(x, y, rx, ry, pick(['#3fb3c4', '#4a9fd0', '#58c0b0']), .62, { edge: .45 }); stain(x + R(-60, 60), y + R(-30, 30), rx * .55, ry * .55, pick(['#2a78b8', '#2f95a8', '#6a78c8']), .38); }
  for (let i = 0; i < 26; i++) bloom(R(0, 1920), pick([R(340, 420), R(1000, 1075)]), R(12, 34), '#2a78b8', .55);
  // Cloudrest's morning sky
  stain(820, 120, 190, 140, '#ffc08a', .42); stain(1010, 60, 230, 90, '#f59ab0', .3); stain(1180, 160, 170, 130, '#7fc4ee', .5); stain(900, 260, 220, 90, '#8fcdf0', .38); stain(720, 70, 120, 90, '#f7b8d0', .3); stain(1290, 60, 110, 110, '#6a86d8', .42);
}
function night() {
  seed(5);
  // the deep corner where Red Dust hangs: wet-in-wet indigo with a ragged drying edge
  const sky = sp([[1318,-60],[1375,40],[1360,120],[1420,185],[1418,280],[1490,330],[1575,318],[1640,378],[1730,340],[1820,395],[1880,352],[1990,390],[1990,-60]], true, 30);
  wet(sky, '#5a62b8', .85, { spread: 46, layers: 5 });
  wet(sp([[1400,-60],[1430,90],[1470,210],[1540,250],[1500,330],[1630,300],[1760,350],[1840,290],[1970,330],[1970,-60]], true, 30), '#3a2f86', .8, { spread: 55 });
  wet(sp([[1500,-60],[1530,40],[1620,80],[1760,60],[1830,150],[1970,200],[1970,-60]], true, 30), '#1f1a5a', .75, { spread: 55 });
  stain(1480, 110, 80, 90, '#a04a9a', .45); stain(1850, 280, 90, 80, '#b0508a', .4); stain(1760, 40, 110, 60, '#1c5a8a', .5);
  for (let i = 0; i < 7; i++) bloom(R(1430, 1900), R(20, 340), R(14, 34), '#2a1a60', .28);
  // salt crystals for stars
  for (let i = 0; i < 300; i++) { const x = R(1420, 1915), y = R(4, 330); if (Math.hypot(x - 1668, y - 232) < 134) continue; dot(x, y, R(.5, 1.7), rgba('#fffdf0', R(.5, 1))); }
  for (const [x, y, r] of [[1450,55,9],[1868,48,8],[1505,335,6],[1850,240,11],[1578,30,6],[1780,88,5]]) { blot(x, y, r * 2.4, '#fff6d0', .7); paint([[x, y - r], [x + r * .2, y - r * .2], [x + r, y], [x + r * .2, y + r * .2], [x, y + r], [x - r * .2, y + r * .2], [x - r, y], [x - r * .2, y - r * .2]], '#fff1c4', { ink: 0 }); }
}

// ---------------- land ---------------------------------------------------------
const LAND = [[24,126],[70,96],[128,118],[196,82],[262,104],[340,86],[392,108],[466,80],[528,104],[600,92],[648,120],[628,175],[668,240],[636,322],[700,372],[800,392],[905,366],[1040,380],[1150,360],[1250,388],[1350,362],[1470,392],[1590,410],[1720,398],[1850,412],[1886,475],[1846,575],[1878,665],[1852,735],[1896,820],[1868,915],[1896,985],[1812,1042],[1680,1030],[1550,1052],[1420,1036],[1318,1044],[1252,985],[1262,885],[1232,800],[1150,748],[1030,722],[930,736],[830,722],[730,760],[672,838],[682,935],[636,1010],[545,1032],[462,1036],[420,1006],[448,948],[440,890],[385,860],[280,866],[200,886],[165,950],[192,1018],[125,1040],[55,1000],[24,900],[48,795],[20,715],[58,625],[22,530],[52,440],[24,385],[30,240]];
function ground() {
  seed(17);
  const p = rough(spline(LAND, true, 7), 6, .045); window.LANDP = p;
  // shallows, then a rim of bare paper for surf
  g.save(); g.lineJoin = 'round'; trace(p); g.strokeStyle = 'rgba(90,205,195,.34)'; g.lineWidth = 54; g.stroke(); g.strokeStyle = rgba(PAPER, .96); g.lineWidth = 13; g.stroke(); g.restore();
  // a soft earth edge under southern coasts
  g.save(); g.globalCompositeOperation = 'multiply'; for (let k = 1; k <= 4; k++) { trace(p.map(([x, y]) => [x, y + k * 3.4 + noise(x * .05, k) * 4])); g.fillStyle = 'rgba(190,120,90,.16)'; g.fill(); } g.restore();
  trace(p); g.fillStyle = PAPER; g.fill();
  g.save(); trace(p); g.clip();
  // each land is laid wet into its neighbours: a wide blurred glaze, then a faint ragged one
  const zone = (pts, col, a) => { const q = sp(pts, true, 40); g.save(); g.globalCompositeOperation = 'multiply'; g.filter = 'blur(32px)'; trace(q); g.fillStyle = rgba(col, a * .92); g.fill(); g.restore(); wet(q, col, a * .22, { spread: 30, layers: 3, edge: .08 }); };
  zone([[0,385],[220,405],[470,390],[650,420],[700,560],[650,710],[380,735],[180,700],[0,720]], '#86c08e', .55);
  zone([[0,700],[200,690],[420,715],[660,690],[750,800],[690,1110],[0,1110]], '#b4cc58', .5);
  zone([[610,385],[900,360],[1200,385],[1320,480],[1300,640],[1240,745],[930,740],[660,750],[600,560]], '#e8c04e', .48);
  zone([[1250,370],[1600,355],[1960,385],[1960,740],[1700,735],[1440,730],[1230,700],[1210,500]], '#f6c060', .58);
  zone([[1480,590],[1960,520],[1960,720],[1700,730]], '#ea8a6a', .26);
  zone([[1290,665],[1960,650],[1960,750],[1300,760]], '#a2b450', .42);
  zone([[1250,768],[1380,728],[1520,748],[1680,736],[1960,724],[1960,1110],[1220,1110]], '#2f7452', .88);
  zone([[1260,764],[1450,752],[1760,760],[1960,772],[1960,900],[1780,840],[1500,830],[1300,880]], '#1d4c58', .6);
  // snow: bare paper with cold shadows
  for (const [x, y, rx, ry] of [[80,230,110,60],[300,340,190,40],[520,330,130,42],[560,190,90,40],[180,200,120,30],[430,150,80,30]]) stain(x, y, rx, ry, pick(['#8fb4ea', '#b0a4e0']), .34);
  seed(19);
  for (let i = 0; i < 34; i++) { const x = R(20, 1880), y = R(410, 1040); let col;
    if (x > 1260 && y > 710) col = pick(['#1f5a4a', '#4a7a3a', '#245a68']); else if (x > 1290 && y < 690) col = pick(['#e89a50', '#f8d070', '#e07a70']); else col = pick(['#5aa070', '#d8c040', '#8ab850', '#e8a848', '#58a898']);
    stain(x, y, R(22, 70), R(14, 40), col, R(.12, .26), { edge: .18 }); }
  for (let i = 0; i < 0; i++) { const x = R(40, 1850), y = R(420, 1020); if (x > 1250 && y > 700) continue; bloom(x, y, R(10, 28), '#6a8a30', R(.3, .6)); }
  // flicks of the brush: grass, sand, snow
  for (let i = 0; i < 250; i++) { const x = R(30, 1870), y = R(400, 1030); if (x > 1300 && y < 690) { if (rnd() < .5) curve([[x - 7, y], [x, y - 2], [x + 7, y]], .7, { color: '#c0804a', alpha: .55 }); } else tuft(x, y, x > 1270 && y > 700 ? '#173f33' : pick(['#4f7a3c', '#7a9a40', '#3f7a58'])); }
  for (let i = 0; i < 100; i++) { const x = R(20, 640), y = R(130, 350); curve([[x - 8, y], [x, y - 2.4], [x + 8, y]], .7, { color: '#8aa4d8', alpha: .55 }); }
  // splatter
  for (let i = 0; i < 110; i++) dot(R(30, 1870), R(390, 1040), R(.5, 2.2), rgba(pick(['#3a6a40', '#a86a30', '#3a5a90', '#fffaf0', '#fffaf0']), R(.25, .6)));
  trace(p); g.strokeStyle = 'rgba(70,110,70,.28)'; g.lineWidth = 7; g.stroke();
  g.restore();
  ink(p, 1.3, { closed: true, color: '#4a5a7a', alpha: .45 });
}

// ---------------- water ----------------------------------------------------------
// taper + meander: ribbon along a spline, width varies with noise
function ribbon(s, w0, w1, extra = 0) { const A = [], B = []; s.forEach(([x, y], i) => { const a = s[Math.max(0, i - 1)], b = s[Math.min(s.length - 1, i + 1)]; let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; const t = i / (s.length - 1); const w = (w0 + (w1 - w0) * Math.pow(t, 1.3)) / 2, ea = extra * Math.min(1, t * 4); A.push([x + nx * (w * (.7 + noise(i * .16, w1) * .65) + ea), y + ny * (w * (.7 + noise(i * .16, w1) * .65) + ea)]); B.push([x - nx * (w * (.7 + noise(i * .16, w1 + 9) * .65) + ea), y - ny * (w * (.7 + noise(i * .16, w1 + 9) * .65) + ea)]); }); return [A, B]; }
const RIVERS = [];
function river(pts, w0, w1, bank = 'rgba(214,186,120,.55)') {
  const s = spline(pts, false, 7).map(([x, y], i) => [x + (noise(i * .09, w1) - .5) * 7, y + (noise(i * .09, w0 + 3) - .5) * 7]); RIVERS.push(s);
  // banks flare apart where the river meets the sea
  const flare = (q) => q.map(([x, y], i) => { const t = i / (q.length - 1), k = Math.pow(Math.max(0, (t - .82) / .18), 2) * w1 * .7; const c = s[i]; const dx = x - c[0], dy = y - c[1], l = Math.hypot(dx, dy) || 1; return [x + dx / l * k, y + dy / l * k]; });
  const [BA, BB] = ribbon(s, w0, w1, 6).map(flare); const [A, B] = ribbon(s, w0, w1).map(flare); const p = [...A, ...B.slice().reverse()];
  const end = s[s.length - 1];
  g.save(); trace(window.LANDP); g.clip();
  trace([...BA, ...BB.slice().reverse()]); g.fillStyle = bank; g.fill();
  g.save(); trace(p); g.fillStyle = PAPER; g.fill(); g.fillStyle = 'rgba(80,185,200,.78)'; g.fill(); g.clip();
  for (let i = 3; i < s.length; i += 7) blot(s[i][0] + R(-6, 6), s[i][1] + R(-6, 6), R(10, 26), pick(['#1f6aa0', '#2f9a90', '#fdfaf2']), .5);
  g.globalCompositeOperation = 'multiply'; g.lineWidth = 8; g.strokeStyle = 'rgba(50,110,90,.4)'; g.beginPath(); A.forEach(([x, y], i) => i ? g.lineTo(x, y + 2) : g.moveTo(x, y + 2)); g.stroke(); g.restore();
  ink(A, 1.2, { alpha: .7 }); ink(B, 1, { alpha: .55 });
  g.restore();
  // the mouth: fresh water spreading softly into the sea
  // wash the surf line away where the channel crosses it
  let m = s.length - 1; while (m > 0 && !(trace(window.LANDP), g.isPointInPath(s[m][0], s[m][1]))) m--;
  const lo = Math.max(0, m - 3), hi = Math.min(s.length, m + 7), mouth = [...A.slice(lo, hi), ...B.slice(lo, hi).reverse()];
  g.save(); g.filter = 'blur(3px)'; trace(mouth); g.fillStyle = '#74c2cc'; g.fill(); g.restore();
  blot(s[m][0], s[m][1], w1 * .9, '#62bccc', .7); blot(end[0], end[1], w1 * 1.3, '#62bccc', .5);
  for (let i = 3; i < s.length - 3; i += 5) { const [x, y] = s[i]; line([[x - R(3, 9), y + R(-3, 4)], [x + R(3, 9), y + R(-2, 4)]], 1.3, { color: PAPER, alpha: .95 }); }
}
function lake(p, deep, shallow) {
  const [a, b, c, d] = bbox(p);
  g.save(); trace(p); g.strokeStyle = 'rgba(200,160,110,.45)'; g.lineWidth = 12; g.stroke(); g.fillStyle = PAPER; g.fill(); g.clip();
  wet(p, shallow, .75, { spread: 6 });
  stain((a + c) / 2, (b + d) / 2 + (d - b) * .1, (c - a) * .36, (d - b) * .3, deep, .75);
  for (let i = 0; i < (c - a) / 22; i++) { const x = R(a, c), y = R(b, d); line([[x - R(4, 12), y], [x + R(4, 12), y]], 1.2, { color: PAPER }); }
  g.translate(0, 7); trace(p); g.strokeStyle = 'rgba(40,80,90,.3)'; g.lineWidth = 9; g.stroke();
  g.restore(); ink(p, 1.5, { closed: true });
}
function road(pts, w = 11) {
  const s = spline(pts, false, 6).map(([x, y], i) => [x + (noise(i * .2, x * .01) - .5) * 4, y + (noise(i * .2 + 7, 1) - .5) * 4]);
  const [A, B] = ribbon(s, w * .8, w); const p = [...A, ...B.slice().reverse()];
  trace(p); g.fillStyle = 'rgba(253,244,218,.94)'; g.fill();
  g.save(); trace(p); g.clip(); g.globalCompositeOperation = 'multiply'; for (let i = 2; i < s.length; i += 6) blot(s[i][0], s[i][1], R(6, 14), '#e8c488', .5); g.restore();
  ink(A, .8, { alpha: .55 }); ink(B, .8, { alpha: .4 });
}
// plank bridges wherever a road meets a river
function bridges(rd) {
  const s = spline(rd, false, 6); const done = [];
  for (let i = 1; i < s.length; i++) for (const r of RIVERS) for (let j = 1; j < r.length; j++) {
    const [a, b, c, d] = [s[i - 1], s[i], r[j - 1], r[j]];
    const den = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]); if (!den) continue;
    const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / den, u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / den;
    if (t < 0 || t > 1 || u < 0 || u > 1) continue;
    const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
    if (done.some(([px, py]) => Math.hypot(px - x, py - y) < 40) || Math.hypot(x - 521, y - 538) < 60) continue; done.push([x, y]);
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    g.save(); g.translate(x, y); g.rotate(ang);
    blot(0, 8, 24, '#204a70', .35);
    paint([[-24, -8], [24, -8], [24, 8], [-24, 8]], '#c08a50', { tex: () => { for (let q = -20; q < 24; q += 6) line([[q, -8], [q, 8]], .8); } });
    for (const e of [-9, 8]) { curve([[-25, e], [0, e - 6], [25, e]], 2.4, { color: '#7a4a2c' }); for (const q of [-23, -8, 8, 23]) line([[q, e + 1], [q, e - 7]], 2.2, { color: '#7a4a2c' }); }
    g.restore();
  }
}

// ---------------- mountains -----------------------------------------------------------
function peak(x, y, w, h) {
  const lean = R(-.14, .14);
  const pts = [[x - w * .55, y], [x - w * R(.3, .42), y - h * R(.22, .4)], [x - w * R(.2, .28), y - h * R(.42, .55)], [x - w * R(.08, .15), y - h * R(.66, .86)], [x + w * lean, y - h], [x + w * (lean + .09), y - h * R(.74, .86)], [x + w * (lean + .17), y - h * R(.68, .8)], [x + w * R(.28, .36), y - h * R(.34, .5)], [x + w * .56, y]];
  const top = rough(spline(pts, false, 5), 2.4, .12), tx = x + w * lean;
  const p = [...top, [x + w * .4, y + 14], [x - w * .4, y + 14]];
  { const q = g.createLinearGradient(0, y - h * .25, 0, y + 14); q.addColorStop(0, PAPER); q.addColorStop(1, rgba(PAPER, 0)); trace(p); g.fillStyle = q; g.fill(); }
  g.save(); trace(p); g.clip();
  fadeFill(p, x, y - h, x, y + 10, '#7a96d8', .42, 0);
  const shade = [[tx, y - h], [tx - w * .02, y - h * .66], [tx + w * .1, y - h * .45], [tx + w * .02, y - h * .22], [tx + w * .14, y + 16], [x + w, y + 16], [x + w, y - h]];
  fadeFill(shade, tx, y - h, tx + w * .3, y + 14, '#4a4aa0', .72, .08);
  for (let i = 0; i < 3; i++) stain(x + R(-w * .35, w * .35), y - h * R(.05, .45), w * .14, h * .1, pick(['#6a8ac8', '#4a96d0', '#9888c8']), .2, { edge: .5 });
  for (let i = 0; i < w * .2; i++) { const px = x + R(-w * .4, w * .4), py = y - R(4, h * .6), s = px < tx ? -1 : 1; line([[px, py], [px + s * R(3, 9), py + R(6, 15)]], .7, { color: '#3a3a70', alpha: .55 }); }
  g.restore();
  ink(top.slice(2, -2), 1.5); curve([[tx, y - h], [tx - w * .02, y - h * .68], [tx + w * .09, y - h * .46], [tx + w * .03, y - h * .24]], 1.1);
}

// ---------------- Frostfjord --------------------------------------------------
function aurora() {
  seed(29);
  { const q = g.createLinearGradient(0, 40, 0, 184); q.addColorStop(0, 'rgba(60,78,160,.95)'); q.addColorStop(.55, 'rgba(96,128,200,.62)'); q.addColorStop(1, 'rgba(150,180,230,0)'); g.save(); g.filter = 'blur(10px)'; trace(deform(sp([[-60,-60],[690,-60],[650,80],[600,150],[520,185],[300,200],[100,185],[-60,200]], true, 30), 26)); g.fillStyle = q; g.fill(); g.restore(); }
  wet(sp([[-40,-40],[660,-40],[560,30],[420,58],[260,40],[120,72],[-40,56]], true, 30), '#2c3078', .6, { spread: 36 });
  for (let i = 0; i < 9; i++) bloom(R(0, 620), R(8, 90), R(14, 30), '#3a4a98', .22);
  g.save(); g.filter = 'blur(5px)';
  for (const [y0, col] of [[62, '#3fd8a0'], [44, '#40c0d0'], [78, '#b080e0']]) for (let x = 10; x < 590; x += 5) { const y = y0 + Math.sin(x * .017 + y0) * 18 + noise(x * .03, y0) * 14, h = 18 + noise(x * .08, y0) * 44, a = .34 * Math.sin(Math.PI * x / 600) * (.4 + noise(x * .05, 2));
    const q = g.createLinearGradient(0, y - h, 0, y + 8); q.addColorStop(0, rgba(col, 0)); q.addColorStop(.8, rgba(col, a)); q.addColorStop(1, rgba(col, 0)); g.strokeStyle = q; g.lineWidth = 7; g.beginPath(); g.moveTo(x - 6, y - h); g.lineTo(x, y + 8); g.stroke(); }
  g.restore();
  for (let i = 0; i < 80; i++) dot(R(0, 590), R(2, 66), R(.5, 1.6), '#fffdf0');
}
function frostfjord() {
  seed(31);
  for (const [x, y, w, h] of [[64,192,150,82],[232,182,120,58],[360,196,190,100],[510,190,126,66],[156,206,170,90],[586,188,84,44],[450,204,96,42]]) peak(x, y, w, h);
  for (let i = 0; i < 44; i++) { const x = 30 + i * 14 + R(-6, 6); if (rnd() < .25) continue; spruce(x, 204 + Math.sin(i * .5) * 9 + R(-4, 8), R(.34, .66), true, pick(['#2f6a68', '#3a5a80', '#457a6a'])); }
  // the fjord: narrow arm winding inland from the eastern sea
  const fj = rough(spline([[682,232],[600,218],[540,232],[470,224],[420,206],[370,214],[318,206],[296,220],[330,240],[390,248],[440,268],[510,272],[566,262],[610,282],[672,300],[700,264]], true, 7), 4, .07);
  lake(fj, '#1f5a98', '#58a8d0');
  put(244, () => longship(392, 240, .62, -1)); put(268, () => longship(500, 260, .86, 1)); put(252, () => longship(608, 254, .6, 1));
  put(285, () => pier(452, 292, 462, 268, 9));
  const lh = (x, y, w, r) => put(y, () => { blot(x + 5, y, w * .7, '#6a7ac8', .3); longhouseViking(x, y, { w, roof: r }); });
  // village in two knots round a fire, along the shore
  lh(118,260,62,'#8a5a40'); lh(196,246,46,'#705048'); lh(72,294,50,'#7a4a38'); lh(160,306,74,'#8f6244'); lh(232,282,42,'#6a4a50');
  lh(362,304,58,'#84583c'); lh(430,330,50,'#70503f'); lh(330,340,44,'#7d4f3a'); lh(540,318,54,'#8a5a40'); lh(600,336,38,'#705048'); lh(100,344,42,'#705048');
  const gb = (x, y, w, h, rh) => put(y, () => { blot(x + 5, y, w * .7, '#6a7ac8', .3); gableHouse(x, y, { w, h, rh, wall: '#9a6440', roof: '#6a4a48', plank: true, snow: true, door: '#4a2c1e', smoke: true }); for (const d of [-1, 1]) curve([[x + d * 5, y - h - rh + 3], [x - d * 2, y - h - rh - 8], [x - d * 8, y - h - rh - 10]], 2.2, { color: '#5a3622' }); });
  gb(96, 270, 30, 24, 26); gb(214, 310, 34, 18, 24); gb(400, 322, 24, 14, 18); gb(572, 328, 28, 20, 22);
  for (const [x, y] of [[268,242],[290,356]]) put(y, () => { shadow(x, y, 26); for (const d of [-22, 0, 22]) { line([[x + d - 5, y], [x + d, y - 22]], 2, { color: '#6b452c' }); line([[x + d + 5, y], [x + d, y - 22]], 2, { color: '#6b452c' }); } line([[x - 24, y - 20], [x + 24, y - 20]], 2, { color: '#6b452c' }); for (let q = -19; q <= 19; q += 6) paint([[x + q, y - 20], [x + q + 2.6, y - 14], [x + q + 1, y - 9], [x + q + 3, y - 6], [x + q - 3, y - 6], [x + q - 1, y - 9], [x + q - 2.6, y - 14]], '#d9b67a', { ink: .7 }); });
  road([[76,300],[126,276],[200,296],[268,318],[350,320],[430,344],[520,336],[600,350]], 7); road([[200,296],[206,252]], 5);
  put(322, () => { blot(268, 312, 42, '#ff9a30', .75); for (let q = 0; q < 6; q++) dot(268 + Math.cos(q) * 7, 318 + Math.sin(q) * 3, 2.2, '#77727e'); paint(spline([[263,317],[264,308],[267,312],[269,300],[272,311],[275,307],[273,317]], true, 2), '#f26a1e', { ink: .9 }); paint([[266,317],[269,308],[271,317]], '#ffd850', { ink: 0 }); });
  put(322, () => person(250, 324, '#c0443a', 1)); put(320, () => person(288, 322, '#2f5f96', -1)); put(364, () => person(384, 362, '#4f8a4a', 1));
  for (const [x, y, s] of [[34,250,1],[48,330,.8],[36,366,1.1],[68,378,.75],[134,372,.9],[190,352,.7],[212,368,1],[250,378,.65],[398,366,.9],[470,368,1],[494,356,.65],[572,366,.85],[620,362,.6],[610,122,.8],[632,150,.6],[650,372,.55],[36,188,.8],[296,296,.55],[470,306,.7],[292,268,.5]]) put(y, () => spruce(x, y, s, true, pick(['#2f6a68', '#457a6a', '#3a5a80'])));
  flush();
}
function foothills() {
  seed(33);
  // wooded foothills, white with frost above and green below
  for (const [x, y, rx, ry] of [[70,416,90,34],[210,408,110,30],[350,420,86,36],[470,410,100,28],[590,422,82,34]]) {
    const top = spline([[x - rx * 1.2, y + 8], [x - rx * .6, y - ry * .6], [x - rx * .1, y - ry * R(.85, 1.1)], [x + rx * .4, y - ry * .65], [x + rx * 1.2, y + 8]], false, 6);
    fadeFill([...top, [x, y + 20]], x, y - ry, x, y + 18, '#3f9a80', .25, .0);
    fadeFill([...top, [x, y + 20]], x, y - ry * .2, x, y + 18, '#4f9a50', .5, 0);
    ink(top, 1.1, { alpha: .6 });
    for (let i = 0; i < 17; i++) { const px = x + R(-rx, rx), py = y - R(-10, ry * .75) * (1 - Math.abs(px - x) / rx * .6); put(py, () => spruce(px, py, R(.3, .55), rnd() < .3, pick(['#2f6a58', '#4a7a48', '#5a8a50']))); }
  }
  flush();
}

// ---------------- Lantern Valley -----------------------------------------------
function terraces() {
  seed(44);
  const hill = sp([[34,604],[46,540],[78,486],[118,460],[158,452],[196,474],[222,520],[262,566],[282,600],[232,610],[170,603],[104,611],[60,606]], true, 6);
  wet(hill, '#6a9a48', .55, { spread: 9 });
  g.save(); trace(hill); g.clip();
  // contour terraces: each pool fills the step between two curving banks
  const lev = [456, 474, 488, 505, 521, 540, 560, 583, 610];
  const contour = (i) => { const y = lev[i], out = []; for (let k = 0; k <= 12; k++) { const x = 20 + k * 23; out.push([x, y + Math.pow((x - 150) / 135, 2) * (16 + i * 2) + Math.sin(x * .045 + i * 1.7) * 4.5 + noise(x * .05, i) * 5 - 6]); } return spline(out, false, 6); };
  for (let i = 0; i < lev.length - 1; i++) {
    const a = contour(i), b = contour(i + 1), band = [...a, ...b.slice().reverse()];
    trace(band); g.fillStyle = PAPER; g.fill();
    fadeFill(band, 0, lev[i] - 4, 0, lev[i + 1] + 8, i % 3 === 2 ? '#8cc048' : '#48aee0', .25, .8);
    g.save(); trace(band); g.clip();
    for (let k = 0; k < 4; k++) stain(R(40, 270), lev[i] + R(4, 20), R(14, 34), 6, pick(['#f4a0b8', '#f8cc70', '#3a80c0', '#60c098']), .5);
    for (let k = 0; k < 7; k++) { const x = R(40, 270), y = lev[i] + R(2, 26); line([[x - R(4, 11), y], [x + R(4, 11), y]], 1.3, { color: PAPER }); }
    for (let x = 30 + i * 3; x < 280; x += 8) if (noise(x * .045, i * 3) > .52) { const y = b[Math.floor((x - 20) / 276 * (b.length - 1))][1] - 6; for (const d of [-2, 0, 2]) line([[x, y + 2], [x + d, y - 4]], .9, { color: '#2f7a30' }); }
    g.restore();
    const wall = [...b, ...b.map(([u, v]) => [u, v + 4.5]).reverse()]; trace(wall); g.fillStyle = '#8aa848'; g.fill(); fadeFill(wall, 0, lev[i + 1] - 8, 0, lev[i + 1] + 14, '#7a5a40', .15, .55);
    ink(b, 1.3, { alpha: .8 }); curve(b.filter((_, k) => k % 4 === 0).map(([u, v]) => [u, v - 1.5]), 1.6, { color: '#d8e880' });
    for (let k = 0; k < 2; k++) { const j = Math.floor(R(8, b.length - 8)); line([b[j], [b[j][0] + R(-6, 6), lev[i] + Math.pow((b[j][0] - 150) / 135, 2) * (16 + i * 2) - 4]], 2.6, { color: '#7a8a40' }); }
  }
  g.restore();
  ink(hill.slice(0, Math.floor(hill.length * .6)), .8, { alpha: .5 });
  for (const [x, y, r] of [[52,556,11],[66,520,9],[40,594,13],[200,480,9],[226,522,11],[250,554,9],[272,596,12],[96,470,8]]) bush(x, y, r, pick(['#4f8a40', '#6a9a48', '#8aab40']));
  tree(128, 464, .75, '#5f9a45'); tree(150, 462, .6, '#83a845'); tree(46, 600, .9, '#6a9a4a');
  paint([[144,495],[150,487],[156,495]], '#e3b650', { ink: .9 }); person(150, 510, '#2f6f9a'); person(206, 568, '#c0443a', -1); paint([[200,551],[206,543],[212,551]], '#e3b650', { ink: .9 });
}
function lanternValley() {
  seed(43);
  stain(360, 500, 130, 70, '#f49ab8', .26);
  terraces();
  const house = (x, y, w, roof, o = {}) => put(y, () => asiaHouse(x, y, { w, roof, ...o }));
  const two = (x, y, w, roof, wall) => put(y, () => { asiaHouse(x, y, { w, roof, h: 16, rh: 12, wall }); asiaHouse(x, y - 25, { w: w * .66, roof, h: 13, rh: 13, wall }); });
  const pav = (x, y) => put(y, () => { shadow(x, y, 24); paint([[x - 24, y], [x - 20, y - 6], [x + 20, y - 6], [x + 24, y]], '#c4b0a0'); for (const q of [-15, -5, 5, 15]) line([[x + q, y - 6], [x + q, y - 24]], 2.4, { color: '#b4452f' }); line([[x - 16, y - 12], [x + 16, y - 12]], 1.4, { color: '#8a3b2c' }); tileRoof(x, y - 23, 40, 17, '#3a5a68'); dot(x, y - 42, 2.4, '#e3b04b'); });
  // temple quarter
  put(536, () => pagoda(330, 536));
  house(268,520,34,'#2f6a78'); two(392,528,38,'#35506a','#f0cfa8'); house(428,490,30,'#7a3a50',{ wall: '#e8b098' }); house(374,558,52,'#44405e',{ h: 17 }); pav(280,566);
  house(236,480,28,'#3a5a68');
  // canal quarter, houses crowding the south bank
  two(92,698,40,'#3f4a58'); house(136,692,32,'#8a4448',{ wall: '#e8b098' }); house(178,708,50,'#3f4a68'); house(222,684,30,'#2a7468',{ wall: '#f0cfa8' });
  two(392,672,44,'#35506a','#e8c9a0'); house(346,664,34,'#2f6a78'); house(436,660,40,'#6a3a58',{ wall: '#d9a58a' }); house(460,688,54,'#44607a',{ h: 17 }); house(500,664,30,'#3f4a68');
  // across the arched bridge
  two(588,582,34,'#44405e','#f0cfa8'); house(556,628,44,'#2a7468'); house(606,646,32,'#4a4058',{ wall: '#e8b098' }); pav(566,678);
  for (const [x, y, s] of [[240,540,.9],[302,568,.65],[456,468,.95],[470,505,.7],[254,586,.7],[66,668,.95],[262,672,.9],[312,684,.6],[528,664,.85],[628,600,.8],[418,568,.75],[628,676,.6],[214,455,.7]]) put(y, () => blossom(x, y, s));
  for (const [x, y] of [[622,562],[638,630]]) put(y, () => { for (let i = 0; i < 7; i++) { const px = x + R(-11, 11), h = R(30, 50); line([[px, y], [px + R(-3, 3), y - h]], 2.2, { color: '#5a9438' }); for (let k = 0; k < 4; k++) curve([[px, y - h + k * 5], [px + (k % 2 ? 7 : -7), y - h + k * 5 - 2], [px + (k % 2 ? 11 : -11), y - h + k * 5 + 3]], 1.6, { color: '#6aa742' }); } });
  flush();
  archBridge(521, 538, 74, 0);
  rowboat(268, 618, '#8a5a3a'); person(268, 614, '#2f6f9a'); line([[273,604],[294,624]], 1.4);
  lanternString(92, 718, 152, 720, 3); lanternString(360, 682, 430, 678, 4); lanternString(292, 574, 350, 570, 3); lanternString(534, 640, 582, 650, 2);
  for (const [x, y] of [[308,548],[356,548],[474,672],[316,512]]) lantern(x, y - 12);
  person(300, 660, '#8a5a8c'); person(516, 658, '#c0443a', -1); person(424, 700, '#d49a3a'); duck(336, 607, 1); duck(358, 603, 1);
}

function strips(x, y, w, h, skew, cols) {
  cols.forEach((c, i) => {
    const x0 = x + i * w, L = [], Rr = [];
    for (let k = 0; k <= 6; k++) { const t = k / 6, bend = Math.sin(t * Math.PI) * skew * .45; L.push([x0 + skew * t + bend + R(-1, 1), y + h * t + i * 1.5]); Rr.push([x0 + w - 2.5 + skew * t + bend + R(-1, 1), y + h * t + i * 1.5 + R(-2, 2)]); }
    const p = [...L, ...Rr.slice().reverse()];
    wet(p, c, .85, { spread: 3.5, edge: .5 });
    for (const q of [.28, .68]) curve(L.map(([u, v]) => [u + w * q, v]), .8, { color: dk(c, .45), alpha: .7 });
    for (let k = 1; k < 12; k++) { const t = k / 12, u = x0 + skew * t + Math.sin(t * Math.PI) * skew * .45 + w * .48, v = y + h * t + i * 1.5; line([[u, v + 1], [u + R(-1.5, 1.5), v - 3.5]], 1, { color: dk(c, .3), alpha: .8 }); }
  });
}
// ---------------- Hearthmoor -------------------------------------------------------
function knoll(x, y, rx, ry, col) { g.save(); g.filter = 'blur(7px)'; const top = sp([[x - rx * 1.2, y + 6], [x - rx * .7, y - ry * .55], [x - rx * .2, y - ry], [x + rx * .35, y - ry * .9], [x + rx * .8, y - ry * .45], [x + rx * 1.2, y + 6]], false, 6); fadeFill([...top, [x + rx * .5, y + 26], [x - rx * .5, y + 28]], x, y - ry, x, y + 28, col, .6, 0); g.restore(); ink(top, 1.2, { alpha: .65 }); }
function hearth() {
  seed(47);
  strips(1086, 602, 19, 58, -15, ['#f2b830', '#a9bd48', '#e08a38', '#f8d050', '#b07c4c']);
  strips(672, 432, 16, 46, 12, ['#e8a830', '#9fb645', '#f2c848']);
  strips(726, 660, 18, 40, -10, ['#f8d050', '#b57f48', '#c9c04a', '#e8a038', '#a8b848']);
  knoll(912, 556, 96, 44, '#8ab040');
  put(438, () => fence([[1085,455],[1120,434],[1175,432],[1225,450]], { wattle: true }));
  for (const [x, y, d, gz] of [[1115,462,1,false],[1150,452,-1,true],[1186,470,1,true],[1208,455,-1,false],[1136,484,1,false],[1176,494,-1,true]]) put(y, () => sheep(x, y, 1.1, d, gz));
  put(505, () => fence([[1085,455],[1090,485],[1105,500],[1150,508],[1215,498],[1228,472],[1225,450]].slice(0, 6), { wattle: true }));
  put(532, () => keep(912, 530));
  const t = (x, y, w, gb) => put(y, () => thatchCottage(x, y, { w, gable: gb }));
  const barn = (x, y, w, h, rh) => put(y, () => longHouse(x, y, { w, h, rh, thatch: true, roof: '#d8a032', timber: '#6b452c', wall: '#f4e0b4', bow: 4, sag: 6 }));
  // west of the green
  t(770,500,44,0); t(810,486,40,1); barn(748,540,62,18,26); t(806,558,46,0); t(842,540,36,1);
  // east lane
  t(990,492,38,1); t(1026,518,50,0); t(994,558,42,1); barn(1060,560,48,16,22); t(1030,586,36,0);
  // south lane
  t(790,628,42,0); t(832,644,48,1); barn(980,650,60,17,24); t(1028,664,38,0); t(946,684,34,1);
  put(590, () => { const x = 900, y = 592; shadow(x, y, 14); paint([[x - 11, y - 11], [x + 11, y - 11], [x + 10, y], [x - 10, y]], '#b9b0a4', { tex: stoneTex }); paint(ell(x, y - 11, 11, 3.5, 16), '#3f5a90'); for (const d of [-9, 9]) line([[x + d, y - 11], [x + d, y - 28]], 2, { color: '#6b452c' }); paint([[x - 15, y - 26], [x, y - 37], [x + 15, y - 26]], '#d89828', { tex: thatch('#d89828') }); });
  put(600, () => person(920, 600, '#8a5a8c', -1)); put(575, () => person(878, 576, '#c0443a'));
  for (let i = 0; i < 12; i++) flowers(R(700, 1210), R(580, 710), 5, 9, ['#f8c830', '#ef6a60', '#fff6e8', '#9a7ad8']);
  put(618, () => { const x = 900, y = 622; shadow(x, y, 18); paint([[x - 16, y - 12], [x + 14, y - 12], [x + 11, y - 3], [x - 13, y - 3]], '#b8743c'); paint(spline([[x - 14, y - 12], [x - 6, y - 22], [x + 5, y - 20], [x + 13, y - 12]], true, 3), '#f0c040', { tex: thatch('#f0c040') }); paint(ell(x - 2, y - 2, 6, 6, 14), '#7a5230'); line([[x + 14, y - 10], [x + 30, y - 4]], 1.6); person(x + 36, y + 2, '#4f8a4a'); });
  for (const [x, y, s] of [[690,520,1.15],[708,498,.8],[702,590,1],[730,608,.75],[866,456,.95],[962,452,1.1],[984,464,.75],[1100,536,.9],[1232,530,1],[1210,565,.8],[898,690,.9],[874,704,1],[1088,690,.85],[776,440,.8],[740,430,.6],[1046,460,.75],[1010,450,.9]]) put(y, () => tree(x, y, s, pick(['#5f9a3a', '#8ab040', '#d8a030', '#4a8a58'])));
  for (const [x, y] of [[760,656],[1092,690],[1116,698]]) put(y, () => haystack(x, y, .95));
  put(515, () => fence([[716,552],[722,575],[760,590]], { wattle: true })); put(704, () => fence([[1055,690],[1100,702],[1170,686]], { wattle: true }));
  put(548, () => person(960, 546, '#2f6f9a', -1)); put(642, () => person(880, 660, '#d49a3a'));
  flush();
}

// ---------------- Kelp Hollow: a reef town ------------------------------------
function ledge(pts, col = '#8a7a9a') {
  const p = rough(spline(pts, true, 6), 4, .09); const [a, b, c, d] = bbox(p);
  trace(p); g.fillStyle = PAPER; g.fill(); wet(p, col, .85, { spread: 5, op: 'multiply' });
  g.save(); trace(p); g.clip(); fadeFill(p, a, b, c, d, '#283070', 0, .5); blot(a + (c - a) * .3, b, (c - a) * .4, '#fdf4d8', .7); for (let i = 0; i < 26; i++) stain(R(a, c), b + R(0, 22), R(7, 16), R(4, 8), pick(['#70d0a0', '#f890a8', '#f8c070', '#c8e070', '#d898e8']), .38); for (let i = 0; i < (c - a) * (d - b) / 500; i++) dot(R(a, c), R(b, d), R(.8, 2.4), pick(['#fdf4e0', '#f090a0', '#584880']));
  for (let i = 0; i < 5; i++) stain(R(a, c), R(b, d), 14, 9, pick(['#e8809a', '#58b890', '#f0b860', '#9880c8']), .4);
  for (let i = 0; i < (c - a) / 9; i++) { const x = R(a, c), y = R(b + 6, d); curve([[x, y], [x + R(4, 12), y + R(-2, 5)], [x + R(10, 22), y + R(0, 8)]], .9, { alpha: .6 }); }
  g.restore(); ink(p, 1.5, { closed: true });
}
function tube(a, b, sag = 14, up = 0) { tubeRun(a, b, sag, up); const m = [(a[0] + b[0]) / 2 + up, (a[1] + b[1]) / 2 + sag]; for (const e of [a, b]) collar(e[0], e[1], 10, Math.atan2(m[1] - e[1], m[0] - e[0])); }
function tubeRun(a, b, sag, up) { const m = [(a[0] + b[0]) / 2 + up, (a[1] + b[1]) / 2 + sag]; const p = spline([a, m, b], false, 4); ink(p, 15, { taper: false, color: '#2a3a6a', alpha: .9 }); ink(p, 12, { taper: false, color: '#b8ece6', alpha: 1 }); ink(p.map(([x, y]) => [x, y + 3]), 3, { taper: false, color: '#62b8c0' }); ink(p.map(([x, y]) => [x, y - 3]), 2.2, { taper: false, color: '#ffffff' }); for (let i = 5; i < p.length - 4; i += 6) line([[p[i][0] - 1, p[i][1] - 7], [p[i][0] + 1, p[i][1] + 7]], 2.4, { color: '#c87a50' }); }
function collar(x, y, r, rot) { paint(ell(x, y, r * .5, r, 16, rot), '#d89060', { ink: 1.4 }); ink(ell(x, y, r * .2, r * .62, 12, rot), .9, { closed: true, color: '#7a4430' }); }
// one glass room: warm light, floor, furniture, people
function room(x, y, w, h, kind) {
  blot(x, y - h * .4, Math.max(w, h) * .7, '#ffd060', .75);
  line([[x - w / 2, y], [x + w / 2, y]], 2.6, { color: '#8a5a3a' });
  if (kind === 0) { paint([[x - w * .4, y - 2], [x - w * .4, y - 10], [x - w * .05, y - 10], [x - w * .05, y - 2]], '#d86a6a'); paint(ell(x - w * .34, y - 12, 4, 3, 10), '#fdf4e8'); windowAt(x + w * .22, y - h * .55, 8, 8, { round: true, glow: false, col: '#7fc8e0' }); person(x + w * .16, y - 1, '#3f7f56'); }
  else if (kind === 1) { line([[x - w * .1, y], [x - w * .1, y - 9]], 2); paint(ell(x - w * .1, y - 10, 10, 3, 14), '#b87a48'); dot(x - w * .1 - 3, y - 13, 2.4, '#e8503a'); person(x - w * .34, y - 1, '#b84a8a'); person(x + w * .2, y - 1, '#2f6f9a', -1); line([[x, y - h], [x, y - h * .75]], 1); paint([[x - 6, y - h * .65], [x, y - h * .8], [x + 6, y - h * .65]], '#e89030'); }
  else if (kind === 2) { for (let q = 0; q < 3; q++) paint([[x - w * .42, y - 8 - q * 8], [x - w * .1, y - 8 - q * 8], [x - w * .1, y - 5 - q * 8], [x - w * .42, y - 5 - q * 8]], '#a8743c', { ink: .7 }); for (let q = 0; q < 9; q++) dot(x - w * .4 + (q % 3) * 6, y - 11 - Math.floor(q / 3) * 8, 2.4, pick(['#e8503a', '#3f8a5a', '#4a6ab8', '#e8b030'])); person(x + w * .18, y - 1, '#d49a3a', -1); }
  else { for (const [q, r] of [[-.3, 8], [-.02, 11], [.28, 7]]) { paint([[x + w * q - 5, y - 7], [x + w * q + 5, y - 7], [x + w * q + 3, y - 1], [x + w * q - 3, y - 1]], '#b9603a', { ink: .7 }); bush(x + w * q, y - 5, r * .8, '#4f9a4a'); } person(x + w * .42, y - 1, '#c0443a', -1); }
}
function glassShell(p, hx, hy, r) {
  const [a, b, c, d] = bbox(p);
  g.save(); trace(p); g.clip(); const q = g.createRadialGradient((a + c) / 2 - (c - a) * .15, (b + d) / 2 - (d - b) * .2, Math.min(c - a, d - b) * .2, (a + c) / 2, (b + d) / 2, Math.max(c - a, d - b) * .7); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.7, 'rgba(120,225,230,.14)'); q.addColorStop(1, 'rgba(225,255,250,.7)'); g.fillStyle = q; g.fillRect(a, b, c - a, d - b); g.restore();
  ink(p, 2.6, { closed: true, color: '#1f3a6a', alpha: .95 });
  curve([[hx - r * .86, hy + r * .05], [hx - r * .72, hy - r * .5], [hx - r * .3, hy - r * .82]], 4.4, { color: '#ffffff' }); dot(hx - r * .82, hy + r * .3, 2.4, '#fff');
}
function plinth(x, y, w) { paint([[x - w / 2, y - 4], [x + w / 2, y - 4], [x + w / 2 - 5, y + 9], [x - w / 2 + 5, y + 9]], '#c87a58', { tex: () => { for (let q = x - w / 2 + 8; q < x + w / 2; q += 14) dot(q, y + 2, 2.2, '#ffe9a0'); } }); for (const q of [-.36, .36]) line([[x + w * q, y + 8], [x + w * q * 1.18, y + 22]], 4, { color: '#5a4a6a' }); }
function shellBg(p) { trace(p); g.fillStyle = 'rgba(253,246,226,.9)'; g.fill(); g.save(); trace(p); g.clip(); const [a, b, c, d] = bbox(p); fadeFill(p, a, b, c, d, '#40a8c0', .1, .45); g.restore(); }
const domePath = (x, y, rx, ry) => [...spline([[x - rx, y], [x - rx * .96, y - ry * .55], [x - rx * .65, y - ry * .9], [x, y - ry], [x + rx * .65, y - ry * .9], [x + rx * .96, y - ry * .55], [x + rx, y]], false, 4)];
function dome(x, y, rx, ry, kind, floor2) { const p = domePath(x, y, rx, ry); shellBg(p); room(x, y - 3, rx * 1.7, ry * .7, kind); if (floor2 != null) room(x, y - ry * .48, rx * 1.1, ry * .4, floor2); glassShell(p, x, y - ry * .4, Math.min(rx, ry)); for (const m of [-.55, .55]) curve([[x + m * rx, y - 3], [x + m * rx * .9, y - ry * .65], [x, y - ry]], .9, { color: '#e8fffa', alpha: .8 }); paint(ell(x, y - ry, 7, 4, 12), '#d89060'); plinth(x, y, rx * 2.1); }
function capsule(x, y, w, h, rooms, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot);
  const r = h / 2, p = [];
  for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + Math.PI * i / 12; p.push([w / 2 - r + Math.cos(a) * r, -r + Math.sin(a) * r]); }
  for (let i = 0; i <= 12; i++) { const a = Math.PI / 2 + Math.PI * i / 12; p.push([-w / 2 + r + Math.cos(a) * r, -r + Math.sin(a) * r]); }
  for (let i = 1; i < 16; i++) p.push([-w / 2 + r + (w - 2 * r) * i / 16, -h]);
  shellBg(p);
  const n = rooms.length, rw = (w - r * .8) / n;
  rooms.forEach((k, i) => room(-(w - r * .8) / 2 + rw * (i + .5), -5, rw * .95, h * .7, k));
  glassShell(p, -w / 2 + r, -r, r);
  for (let i = 1; i < n; i++) { const q = -(w - r * .8) / 2 + rw * i; line([[q, -h + 1], [q, -1]], 4.4, { color: '#c87a58' }); }
  line([[-w / 2 + r + 8, -h - 3], [w / 2 - r - 8, -h - 3]], 3, { color: '#c87a58' });
  plinth(0, 0, w * .8); g.restore();
}
function sub(x, y) {
  blot(x - 70, y - 2, 60, '#fff6b0', .55);
  paint(spline([[x - 40, y - 4], [x - 28, y - 20], [x + 12, y - 22], [x + 38, y - 10], [x + 30, y + 6], [x, y + 10], [x - 30, y + 7]], true, 4), '#f8c020', { ink: 1.6 });
  paint([[x - 10, y - 21], [x - 6, y - 34], [x + 12, y - 34], [x + 15, y - 21]], '#f09820'); line([[x + 3, y - 34], [x + 3, y - 44], [x - 6, y - 44]].slice(0, 2), 2.4); line([[x + 3, y - 44], [x - 6, y - 44]], 2.4);
  for (const d of [-22, -2, 18]) { paint(ell(x + d, y - 6, 6.4, 6.4, 14), '#8fe0f0', { ink: 1.4 }); dot(x + d - 2, y - 8, 1.6, '#fff'); }
  for (const d of [-1, 1]) paint(ell(x + 45, y - 5 + d * 8, 4, 8, 10, d * .4), '#d86a40');
  for (let i = 0; i < 3; i++) { g.strokeStyle = 'rgba(240,255,250,.9)'; g.lineWidth = 1.1; g.beginPath(); g.arc(x + 56 + i * 9, y - 6 - i * 4, 2 + i * .5, 0, 7); g.stroke(); }
}
function kelpHollow() {
  seed(61);
  const sea = sp([[668,850],[716,772],[800,736],[905,752],[1000,726],[1100,742],[1196,776],[1246,860],[1258,960],[1290,1040],[1300,1100],[640,1100],[662,1000],[646,920]], true, 14);
  const lag = rough(sea, 7, .05);
  g.save(); g.lineJoin = 'round'; trace(lag); g.strokeStyle = 'rgba(235,205,140,.8)'; g.lineWidth = 30; g.stroke(); g.strokeStyle = PAPER; g.lineWidth = 13; g.stroke(); g.fillStyle = PAPER; g.fill(); g.restore();
  g.save(); trace(lag); g.clip();
  fadeFill(lag, 0, 735, 0, 1075, '#1f7ac0', .2, .98, 'source-over');
  stain(820, 790, 130, 60, '#38d8c0', .55); stain(1110, 800, 120, 70, '#40c8d8', .5); stain(960, 960, 240, 100, '#2838a0', .7); stain(720, 960, 90, 140, '#102c78', .6); stain(1230, 960, 90, 140, '#102c78', .6); stain(960, 1070, 320, 60, '#1a1a68', .75); stain(900, 870, 100, 80, '#8a48b0', .3);
  for (let i = 0; i < 12; i++) bloom(R(700, 1220), R(780, 1050), R(14, 36), '#104888', .3);
  // shafts of light from the surface
  for (let i = 0; i < 7; i++) { const x = 740 + i * 76 + R(-20, 20); const q = g.createLinearGradient(0, 730, -60, 1000); q.addColorStop(0, 'rgba(235,255,230,.25)'); q.addColorStop(1, 'rgba(235,255,230,0)'); g.fillStyle = q; trace([[x, 730], [x + R(12, 30), 730], [x - 40, 1040], [x - 96, 1040]]); g.filter = 'blur(6px)'; g.fill(); g.filter = 'none'; }
  g.restore();
  g.save(); g.globalAlpha = .55; for (let i = 0; i < 26; i++) kelp(pick([R(668, 760), R(1185, 1250), R(860, 1060)]), R(960, 1080), R(60, 170), pick(['#1f6a68', '#2a5a78'])); g.restore();
  // ledges at different depths, with open water between them
  ledge([[640,872],[708,860],[752,866],[730,892],[690,906],[668,950],[630,950]], '#c89098');
  ledge([[1275,858],[1215,862],[1170,856],[1188,884],[1225,894],[1238,930],[1280,930]], '#a890b0');
  ledge([[650,1022],[730,996],[820,1000],[856,1014],[826,1038],[850,1095],[640,1095]], '#c08090');
  ledge([[1070,1050],[1110,1014],[1180,1012],[1275,1000],[1290,1090],[1075,1095]], '#b08098');
  for (const [x, y, h] of [[676,872,76],[700,866,50],[1232,860,86],[1244,998,100],[668,1016,110],[696,1004,76],[1040,1070,56]]) kelp(x, y, h, pick(['#5a9a48', '#8aa838', '#2f8a68']));
  const stack = (x, y, w) => ledge([[x - w * .5, y], [x + w * .5, y - 2], [x + w * .22, y + 24], [x + w * .28, y + 62], [x + w * .42, 1095], [x - w * .42, 1095], [x - w * .24, y + 66], [x - w * .34, y + 26]], '#b488a0');
  stack(790, 932, 66); stack(972, 938, 74); stack(1128, 856, 48); stack(846, 818, 28);
  for (const [x, y] of [[768,944],[944,952],[1002,954],[1140,872]]) coral(x, y, R(.6, .85), pick(['#f06a88', '#f8a030', '#b070d0', '#f8c040']));
  capsule(790, 912, 150, 64, [0, 3]);
  dome(846, 798, 34, 40, 2);
  dome(972, 918, 64, 92, 1, 0); dome(974, 826, 30, 34, 3);
  capsule(1128, 836, 118, 54, [2, 1]);
  dome(898, 997, 35, 38, 0);
  capsule(1112, 1000, 140, 66, [3, 0, 2]);
  // every tube runs from one collar to another
  tube([864, 878], [912, 876], 12); tube([877, 788], [927, 852], -8, 8); tube([1027, 862], [1076, 820], 6, -6); tube([924, 915], [903, 960], 2, -12); tube([1028, 900], [1062, 938], -10, 8);
  // water drifting in front of the lower homes
  wet(sp([[660,1000],[760,975],[880,1002],[1000,985],[1130,1010],[1290,975],[1290,1090],[650,1090]], true, 20), '#2a50b0', .3, { spread: 18 });
  for (const [x, y, s, c] of [[722,1006,1.4,'#f06a88'],[752,1016,1,'#f8a030'],[692,874,1,'#f87050'],[985,1062,1.2,'#f05848'],[1200,1024,1.3,'#b070d0'],[1232,1014,1,'#f8a030'],[1216,860,1.1,'#f07898'],[804,1050,.9,'#e85888']]) coral(x, y, s, c);
  for (let i = 0; i < 16; i++) { const [x0, x1, y] = pick([[660, 740, 866], [1190, 1260, 862], [670, 820, 1012], [1100, 1260, 1020]]); coral(R(x0, x1), y + R(0, 20), R(.4, .65), pick(['#f06a88', '#f8a030', '#b070d0', '#f8c040', '#48b888'])); }
  sub(1150, 918);
  turtle(736, 800, 1.2, 1);
  const school = (x, y, d, c, n) => { for (let i = 0; i < n; i++) fish(x + R(-26, 26), y + R(-13, 13), R(.7, 1.1), d, c); };
  school(905, 772, 1, '#f8913d', 6); school(1076, 786, -1, '#f8d35e', 5); school(718, 940, 1, '#f06890', 4); school(1054, 940, -1, '#f8a04a', 4); school(1210, 950, -1, '#f8d35e', 3);
  for (let i = 0; i < 70; i++) { const x = R(690, 1240), y = R(760, 1050), r = R(1, 3.4); g.strokeStyle = 'rgba(235,255,250,.75)'; g.lineWidth = .9; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
  for (const [x, y] of [[760,768],[858,748],[960,748],[1045,738],[1140,764],[1205,800]]) { waves(x, y + 8, 1, '#fdfaf2'); waves(x + 26, y + 16, .7, '#fdfaf2'); }
  rowboat(1040, 744, '#d8503f'); person(1037, 740, '#2f6f9a'); line([[1042,730],[1060,748]], 1.2);
  palm(694, 800, .6); palm(722, 778, .46);
}

// ---------------- Wildwood -------------------------------------------------------
function oldTree(x, y, s, lean, girth, col) {
  shadow(x + 10, y + 3, 56 * s, 13 * s, .5);
  const L = (dy) => lean * Math.pow(Math.max(0, -dy / 100), 1.3);
  const T = (pts) => pts.map(([a, b]) => [x + (a * girth + L(b)) * s, y + b * s]);
  const trunk = spline(T([[-38,6],[-19,-5],[-13,-24],[-11,-52],[-18,-76],[-34,-96],[-12,-84],[-4,-104],[6,-82],[30,-98],[16,-72],[11,-46],[13,-20],[22,-5],[40,5],[18,2],[10,10],[2,1],[-10,10],[-18,1]]), true, 3);
  paint(trunk, '#9a6a4a', { ink: 1.7, shade: .55, tex: () => { for (let i = -9; i <= 9; i += 3.6) curve(T([[i * 1.2, -78], [i + R(-3, 3), -50], [i + R(-3, 3), -24], [i * 2.2, 3]]), 1, { alpha: .7 }); stain(x - 8 * s, y - 20 * s, 7 * s, 20 * s, '#5a8a3a', .7); if (girth > 1) paint(ell(x + (2 + L(-34)) * s, y - 34 * s, 4 * s, 7 * s, 14), '#3c2618'); } });
  const cl = [[-46,-102,26],[44,-106,28],[-24,-128,30],[26,-134,29],[2,-116,32],[-2,-148,25],[-56,-124,18],[58,-128,17]];
  cl.forEach(([dx, dy, r], i) => leafClump(x + (dx + lean + R(-5, 5)) * s, y + (dy + R(-4, 4)) * s, r * s, r * .8 * s, mix(col, i < 2 ? '#143c4a' : dy < -125 ? '#c8d850' : '#1f5a48', R(.12, .42)), { ink: 1.2 }));
}
function log(x, y, len, rot) { g.save(); g.translate(x, y); g.rotate(rot); shadow(len / 2, 10, len * .55); paint([[0, -9], [len, -7], [len + 3, 6], [2, 10]], '#9a6a48', { tex: () => { for (let q = -5; q < 8; q += 4) curve([[3, q], [len / 2, q - 2], [len, q]], .9); stain(len * .6, -6, len * .3, 4, '#5a9a3a', .8); } }); paint(ell(1, .5, 6, 10, 16), '#e0b480'); ink(ell(1, .5, 3, 5, 12), .8, { closed: true }); g.restore(); }
function wildwood() {
  seed(67);
  // back of the wood: dim trunks under a closed, dark canopy
  for (let x = 1266; x < 1900; x += R(13, 24)) if (x > 1360 && offStream(x, 800, 34)) line([[x, R(805, 832)], [x + R(-5, 5), R(752, 768)]], R(3, 7), { color: pick(['#2a3a48', '#3a3a48']), alpha: .85 });
  for (let row = 0; row < 3; row++) for (let x = 1262 + row * 17; x < 1910; x += R(26, 40)) { const y = 740 + row * 21 + R(-12, 12) + Math.sin(x * .013) * 10; if (row === 2 && x > 1480 && x < 1720) continue; if (!offStream(x, y, 50)) continue; put(y + 40, () => leafClump(x, y, R(24, 38), R(19, 29), mix(pick(['#2f8a50', '#1f7068', '#5a9a38', '#8aa830']), '#102850', (2 - row) * .14 + R(0, .14)), { ink: .8 })); }
  for (let i = 0; i < 22; i++) { const x = pick([R(1400, 1470), R(1740, 1895), R(1400, 1890)]), y = R(812, 832); put(y, () => spruce(x, y, R(.7, 1.15), false, pick(['#1f4a50', '#2f5a44']))); }
  flush();
  // sunlight broken by the leaves: many small soft patches, crossed by trunk shadows
  blot(1650, 915, 150, '#d8d860', .38);
  for (let i = 0; i < 90; i++) { const a = R(0, 6.28), r = Math.sqrt(rnd()), x = 1645 + Math.cos(a) * r * 185, y = 928 + Math.sin(a) * r * 82; g.save(); g.translate(x, y); g.scale(1, R(.3, .55)); blot(0, 0, R(7, 24), pick(['#fdf6a8', '#fffbe0', '#cfe070']), R(.3, .75) * (1.1 - r * .6)); g.restore(); }
  g.save(); g.globalCompositeOperation = 'multiply'; g.filter = 'blur(5px)';
  for (const [x, y, ex, ey, w] of [[1520,842,1640,958,13],[1712,832,1600,900,11],[1816,908,1682,1000,19],[1440,884,1570,990,16],[1700,850,1760,1020,9]]) { trace([[x - w / 2, y], [x + w / 2, y], [ex + w, ey], [ex - w * .3, ey + 4]]); g.fillStyle = 'rgba(24,62,60,.34)'; g.fill(); }
  for (let i = 0; i < 40; i++) { const x = R(1490, 1800), y = R(870, 1020); trace(deform(ell(x, y, R(8, 20), R(2, 6), 8, R(-.5, .5)), 5, 2)); g.fillStyle = 'rgba(30,80,50,.2)'; g.fill(); }
  g.restore();
  for (let i = 0; i < 110; i++) { const x = R(1480, 1800), y = R(870, 1020); tuft(x, y, pick(['#2f6438', '#4a7a3a', '#1f5040'])); }
  for (let i = 0; i < 16; i++) flowers(R(1570, 1740), R(905, 1000), 3, 8, ['#fffdf0', '#f8d85e', '#c7a0e8']);
  for (const [x, y, r] of [[1300,846,6],[1378,915,8],[1482,1030,8],[1404,1010,6]]) put(y, () => rock(x, y, r, '#8a9aa8'));
  put(880, () => oldTree(1438, 880, .9, -8, 1.3, '#4a8a44'));
  put(952, () => oldTree(1478, 952, .72, -6, .95, '#2f6a48'));
  put(994, () => oldTree(1826, 994, .68, 8, 1, '#35704a'));
  put(838, () => oldTree(1520, 838, .72, 16, .7, '#6a9a40'));
  put(826, () => oldTree(1712, 828, .7, -14, .85, '#4a8a58'));
  put(906, () => oldTree(1816, 906, 1.12, 12, 1.2, '#3f7a48'));
  // deer in the light
  put(940, () => deer(1644, 938, 1.3, -1, { antlers: true })); put(962, () => deer(1700, 962, .82, -1, { spots: true }));
  // bear ambling out between the trunks, fox peeping from the ferns
  put(942, () => bear(1488, 942, 1, 1)); put(958, () => { fern(1464, 958, 1.5); fern(1500, 958, 1); });
  put(990, () => fox(1796, 980, 1.15, -1));
  put(984, () => { fern(1826, 998, 1.7); fern(1846, 994, 1.3); });
  put(890, () => { curve([[1439,842],[1470,846],[1504,834]], 7, { color: '#6b4530' }); leafClump(1508, 830, 9, 7, '#6a9a40'); owl(1482, 843, 1.15); });
  put(1010, () => log(1628, 1006, 104, -.1));
  put(1012, () => { mushroom(1612, 1012, 1.2); mushroom(1600, 1017, .8); mushroom(1750, 1000, 1); });
  put(1032, () => { rabbit(1576, 1030, 1.05, -1); rabbit(1598, 1022, .75, -1); });
  for (const [x, y, s] of [[1276,900,1.5],[1290,1000,1.4],[1330,1036,1.6],[1386,1030,1.3],[1500,952,.9],[1548,1040,1.4],[1680,1040,1.5],[1730,1030,1.2],[1770,1038,1.7],[1860,1000,1.6],[1872,930,1.4],[1760,890,1],[1560,862,.9],[1620,850,.8],[1470,890,1]]) put(y, () => fern(x, y, s));
  for (const [x, y, r] of [[1852,946,16]]) put(y, () => bush(x, y, r, pick(['#2a5a44', '#3a6a3a', '#1f4a4a'])));
  flush();
  for (let i = 0; i < 24; i++) { const x = R(1480, 1860), y = R(810, 940); blot(x, y, R(3, 6), '#fff6a0', .8); dot(x, y, 1, '#fffef0'); }
}

// ---------------- Red Dust: a real little sphere ----------------------------------
function redDust() {
  seed(41);
  const cx = 1668, cy = 232, r = 128;
  blot(cx, cy, r * 1.4, '#ffb080', .6);
  const pl = ell(cx, cy, r, r, 160);
  trace(pl); g.fillStyle = PAPER; g.fill();
  g.save(); trace(pl); g.clip();
  wet(pl, '#f8803c', .82, { spread: 4 });
  for (let i = 0; i < 15; i++) stain(cx + R(-r, r), cy + R(-r, r), R(24, 60), R(7, 16), pick(['#d0483a', '#f8b848', '#b84860', '#f87038']), R(.25, .45), { edge: .4 });
  for (let i = 0; i < 7; i++) bloom(cx + R(-r, r) * .8, cy + R(-r, r) * .8, R(10, 26), '#c04030', .5);
  // latitude strata curving with the ball
  for (const k of [-.45, -.1, .25, .58]) curve([[cx - r, cy + r * k - 14], [cx - r * .5, cy + r * k + 8], [cx, cy + r * k + 16], [cx + r * .5, cy + r * k + 8], [cx + r, cy + r * k - 14]], 1.6, { color: '#8a2a38', alpha: .5 });
  // craters squashed towards the limb
  const crater = (ang, d, s) => { const x = cx + Math.cos(ang) * d * r, y = cy + Math.sin(ang) * d * r, f = Math.sqrt(1 - d * d); g.save(); g.translate(x, y); g.rotate(ang); g.scale(f * .9 + .1, 1); paint(ell(0, 0, s, s, 24), '#c04830', { ink: 0, light: 0, shade: 0 }); g.fillStyle = 'rgba(100,25,60,.6)'; g.beginPath(); g.arc(0, 0, s, Math.PI * .6, Math.PI * 1.4); g.quadraticCurveTo(s * .1, 0, Math.cos(Math.PI * .6) * s, Math.sin(Math.PI * .6) * s); g.fill(); curve([[s * .1, -s], [s, 0], [s * .1, s]], 3, { color: '#ffd0a0' }); ink(ell(0, 0, s, s, 24), 1.1, { closed: true }); g.restore(); };
  for (const [a, d, s] of [[.3,.74,20],[1.45,.7,22],[-2.7,.84,15],[2,.86,13],[1.1,.32,10],[-.4,.86,15],[.9,.86,12]]) crater(a, d, s);
  // terminator
  g.globalCompositeOperation = 'multiply';
  const sh = new Path2D(); sh.arc(cx, cy, r + 4, -Math.PI * .3, Math.PI * .8); sh.bezierCurveTo(cx - r * .1, cy + r * .62, cx + r * .72, cy - r * .02, cx + r * .6, cy - r * .82); g.fillStyle = 'rgba(120,60,140,.5)'; g.fill(sh);
  const q = g.createRadialGradient(cx - 46, cy - 62, 30, cx, cy, r); q.addColorStop(.55, 'rgba(120,50,110,0)'); q.addColorStop(1, 'rgba(130,40,110,.3)'); g.fillStyle = q; g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  g.globalCompositeOperation = 'source-over'; blot(cx - 62, cy - 58, 58, '#ffe8c0', .45);
  g.restore();
  ink(pl, 2.2, { closed: true, color: '#5a2038' });
  // the colony stands on the upper curve, each thing upright to the surface
  const on = (a, depth, fn) => { g.save(); g.translate(cx + Math.cos(a) * (r - depth), cy + Math.sin(a) * (r - depth)); g.rotate((a + Math.PI / 2) * .92); fn(); g.restore(); };
  const bubble = (s) => { shadow(0, 2, s * 1.2); paint([[-s - 3, -5], [s + 3, -5], [s + 2, 4], [-s - 2, 4]], '#9aa0c0'); const p = spline([[-s, -5], [-s * .86, -s * .78], [-s * .45, -s * 1.1], [0, -s * 1.2], [s * .45, -s * 1.1], [s * .86, -s * .78], [s, -5]], false, 3); paint(p, '#cfe4f4', { light: .8 }); for (const k of [-.55, 0, .55]) curve([[k * s, -5], [k * s * .8, -s * .85], [0, -s * 1.2]], .7, { alpha: .6 }); for (const k of [-.45, .08, .58]) windowAt(k * s, -s * .3, s * .22, s * .26, { round: true }); curve([[-s * .66, -s * .65], [-s * .5, -s * .9], [-s * .18, -s * 1.05]], 2.6, { color: '#fff' }); line([[0, -s * 1.2], [0, -s * 1.55]], 1.2); dot(0, -s * 1.55, 2.2, '#ff5a3a'); };
  const module = (w, h) => { shadow(0, 2, w * .6); paint(spline([[-w / 2, 0], [-w / 2, -h * .6], [-w * .34, -h], [w * .34, -h], [w / 2, -h * .6], [w / 2, 0]], false, 3), '#eceae6'); line([[-w / 2, -5], [w / 2, -5]], 2.6, { color: '#e8702f' }); for (let k = -w * .28; k <= w * .3; k += w * .28) windowAt(k, -h * .62, 6, 6, { round: true }); };
  const tube = (a, b, d) => { const p = []; for (let i = 0; i <= 12; i++) { const t = a + (b - a) * i / 12; p.push([cx + Math.cos(t) * (r - d), cy + Math.sin(t) * (r - d)]); } ink(p, 9, { taper: false }); ink(p, 6.4, { taper: false, color: '#dfe2ee', alpha: 1 }); };
  const crag = (w, h) => paint(rough(spline([[-w, 7], [-w * .75, -h * .35], [-w * .4, -h * .5], [-w * .2, -h], [w * .15, -h * .7], [w * .35, -h * .85], [w * .65, -h * .3], [w, 7]], false, 3), 1.8, .2), '#d85030', { shade: .6, tex: () => { for (let k = -2; k < 3; k++) curve([[k * w * .25, -h * .6], [k * w * .3, -h * .2], [k * w * .33, 4]], .9, { color: '#7a2040' }); } });
  tube(-2.2, -1.8, 9); tube(-1.7, -1.3, 9);
  on(-2.6, 11, () => { for (const d of [-9, 0, 9]) line([[d, 0], [0, -17]], 2.4); paint(spline([[-17, -31], [-9, -18], [6, -15], [18, -20], [1, -23]], true, 3), '#eceaf4'); line([[0, -18], [1, -23]], 2); line([[1, -23], [9, -38]], 1.2); dot(9, -38, 2.2, '#ff5a3a'); });
  on(-2.23, 7, () => module(40, 22)); on(-1.76, 6, () => bubble(34)); on(-1.29, 7, () => bubble(22)); on(-.93, 8, () => module(34, 19));
  on(-.6, 7, () => { line([[0, 0], [0, -36]], 1.6); paint([[0, -36], [18, -32], [0, -25]], '#f0c030'); });
  // on the face of the world: greenhouse, solar rows, rover, astronauts
  for (const [px, py] of [[26,-22],[34,2]]) for (let i = 0; i < 4; i++) { const x = cx + px + i * 17 - py * .2, y = cy + py + i * i * 1.3; line([[x + 4, y], [x + 4, y + 8]], 1.6); paint([[x - 4, y - 9], [x + 11, y - 9 + i * 1.2], [x + 13, y + 1 + i * 1.4], [x - 2, y + 1]], '#2f5ab8', { light: .6, tex: () => { line([[x + 3, y - 9], [x + 5, y + 2]], .8, { color: '#cfe0f8' }); line([[x - 3, y - 4], [x + 12, y - 3 + i]], .8, { color: '#cfe0f8' }); } }); }
  { const x = cx - 50, y = cy - 38; shadow(x, y, 30); paint(spline([[x - 28, y], [x - 23, y - 15], [x, y - 21], [x + 23, y - 15], [x + 28, y]], false, 3), '#bff0d8', { light: .7, tex: () => { for (let q = -18; q <= 18; q += 9) { bush(x + q, y, 6, '#4f9a40'); dot(x + q + 1, y - 6, 1.6, '#e8503a'); curve([[x + q, y], [x + q * .8, y - 14], [x + q * .4, y - 21]], .9, { color: '#f4fffc' }); } } }); line([[x - 30, y], [x + 30, y]], 3); }
  { const rx = cx - 32, ry = cy + 30; shadow(rx, ry + 5, 30);
    paint([[rx - 23, ry - 6], [rx - 21, ry - 16], [rx + 12, ry - 16], [rx + 21, ry - 6]], '#f4f2ee'); paint(spline([[rx - 2, ry - 16], [rx + 1, ry - 27], [rx + 10, ry - 26], [rx + 15, ry - 16]], false, 3), '#7fd8ec'); line([[rx - 14, ry - 16], [rx - 17, ry - 31]], 1.2); paint(ell(rx - 17, ry - 32, 4.8, 2.6, 10, -.5), '#f0a030');
    for (const d of [-15, 0, 15]) { paint(ell(rx + d, ry - 2, 6.6, 6.6, 14), '#4a4260'); dot(rx + d, ry - 2, 2.2, '#d9d4e0'); } }
  const astro = (x, y) => { g.save(); g.translate(x, y); g.scale(.9, .9); g.translate(-x, -y); shadow(x, y, 7); for (const d of [-1, 1]) { line([[x + d * 2.5, y - 6], [x + d * 3.5, y]], 4.6); line([[x + d * 2.5, y - 6], [x + d * 3.5, y - .5]], 2.8, { color: '#fdfaf2' }); } paint(spline([[x - 5.5, y - 5], [x - 5, y - 14], [x + 5, y - 14], [x + 5.5, y - 5]], true, 2), '#f8f6f2'); line([[x + 4, y - 12], [x + 10, y - 16]], 3); paint(ell(x, y - 18.5, 5.8, 5.6, 16), '#fdfbf6'); paint(ell(x + 1.2, y - 18.5, 3.6, 3.2, 14), '#f0a030', { light: .8 }); g.restore(); };
  astro(cx - 76, cy + 62); astro(cx + 46, cy + 60);
  // rocket heading home, small moon
  const kx = 1470, ky = 168;
  for (let i = 1; i < 7; i++) { blot(kx - i * 9, ky + i * 13, 6 + i * 2.4, '#fff4ee', .85 - i * .1); }
  const rp = (pts) => pts.map(([a, b]) => { const c = Math.cos(.6), s = Math.sin(.6); return [kx + a * c - b * s, ky + a * s + b * c]; });
  paint(rp([[-4, 3], [0, 17], [4, 3]]), '#ffa020'); for (const d of [-1, 1]) paint(rp([[d * 6, -4], [d * 13, 8], [d * 6, 5]]), '#e0402c');
  paint(spline(rp([[0, -24], [7, -13], [7, 2], [4, 6], [-4, 6], [-7, 2], [-7, -13]]), true, 3), '#f8f4ec'); paint(ell(...rp([[0, -9]])[0], 3.6, 3.6, 12), '#6fc8e0');
  paint(ell(1838, 118, 19, 19, 30), '#d8cce8', { shade: .7 }); for (const [a, b, q] of [[-6,-4,4],[6,3,3],[-2,9,2.6]]) paint(ell(1838 + a, 118 + b, q, q * .8, 10), '#a898c0', { ink: .7 });
}

// ---------------- assembly -------------------------------------------------------
// one unbroken stream: spring, desert edge, a gap through the wood, the sea
const STREAM = [[1262,412],[1290,458],[1250,520],[1282,580],[1256,640],[1274,694],[1318,742],[1346,800],[1322,866],[1350,928],[1412,978],[1446,1026],[1456,1062],[1462,1100]];
function offStream(x, y, m) { return spline(STREAM, false, 9).every(([u, v]) => Math.hypot(u - x, v - y) > m); }
function paths() {
  seed(23);
  // fjord outlet: rises in the mountains' shadow, meanders through the valley to the western sea
  river([[640,300],[604,352],[640,394],[590,440],[528,494],[514,545],[474,604],[392,592],[300,610],[232,624],[160,621],[100,624],[52,632],[14,644],[-28,656]], 7, 34);
  // the eastern stream: from a spring between straw and sand down into the wood
  river(STREAM, 3, 40);
  rock(1262, 410, 11, '#8a9aa8'); rock(1248, 418, 7, '#8a9aa8');
  const rds = [[[[304,838],[286,806],[258,752],[268,704],[338,628],[420,570],[478,540],[566,540],[640,520],[720,524],[810,590],[890,576]], 10],
    [[[890,576],[980,620],[1080,585],[1200,545],[1340,555],[1440,610],[1530,655]], 10],
    [[[890,576],[890,650],[912,686],[946,686]], 8],
    [[[268,704],[228,718],[180,712]], 7]];
  for (const [p, w] of rds) road(p, w);
  for (const [p] of rds) bridges(p);
}
function ranges() { foothills(); seed(34); for (const [x, y, rx, ry] of [[700,424,56,30],[800,414,62,34],[1220,424,66,38],[560,734,70,26],[120,734,80,28]]) { knoll(x, y, rx, ry, '#6aa050'); for (let i = 0; i < 4; i++) tree(x + R(-rx * .7, rx * .7), y - R(0, ry * .5), R(.45, .65)); } }
function bayTown() {
  seed(59);
  stain(300, 960, 130, 70, '#3fb8d0', .75); stain(330, 1010, 110, 50, '#2a68b0', .6);
  const cove = spline([[165,950],[200,886],[280,866],[385,860],[440,890],[448,948]], false, 6);
  ink(cove, 16, { color: '#f2d898', taper: false, alpha: 1 }); ink(cove.map(([x, y]) => [x, y - 8]), 1.2, { alpha: .6 }); ink(cove.map(([x, y]) => [x, y + 8]), 1.8, { taper: false });
  road([[95,932],[84,898],[112,874],[160,862],[260,846],[390,842],[476,872],[504,920],[520,968]], 9);
  const h = (x, y, w, ht, wall, roof, o = {}) => put(y, () => gableHouse(x, y, { w, h: ht, rh: o.rh, wall, roof, shutter: o.sh, door: o.door || '#7a3a3a', timber: o.t, round: o.round }));
  const l = (x, y, w, ht, wall, roof, o = {}) => put(y, () => longHouse(x, y, { w, h: ht, rh: o.rh || 17, wall, roof, shutter: o.sh, door: o.door || '#3f5f8a' }));
  // back row on the rise
  h(112,790,30,22,'#f8d870','#c4503f'); l(150,800,46,18,'#f6f0e0','#4a6aa0'); h(194,788,26,32,'#f4a888','#6a5a80', { rh: 16 }); h(332,800,28,30,'#a8d4e0','#b5503c', { rh: 18 }); l(370,808,52,22,'#f8d870','#8a4a54'); h(408,798,26,24,'#c8dca0','#c86a3a'); h(478,806,32,18,'#f6f0e0','#c4503f', { t: '#7a5234' });
  // quay front, tall narrow harbour houses shoulder to shoulder
  h(92,862,34,20,'#d8c0e8','#4a6aa0'); l(132,854,44,26,'#f8d870','#b5503c', { sh: '#3f6f8f' }); h(166,838,24,32,'#a8d4e0','#c4503f', { rh: 19 });
  h(216,836,28,26,'#f4a888','#4a6aa0', { sh: '#3f6f8f' }); h(240,834,22,38,'#f6f0e0','#c4503f', { rh: 18 }); h(304,834,26,30,'#f8d870','#6a5a80'); l(346,838,50,20,'#c8dca0','#b5503c'); h(384,830,24,36,'#f4a888','#3f6a78', { rh: 16 }); h(434,852,30,24,'#a8d4e0','#c86a3a');
  l(496,858,56,20,'#f6f0e0','#c4503f', { sh: '#3f6f8f' }); h(528,852,26,32,'#f8d870','#4a6aa0'); h(560,880,34,20,'#d8c0e8','#b5503c'); h(94,930,30,22,'#f4a888','#6a5a80'); h(122,954,26,18,'#f6f0e0','#b5503c');
  for (const [x, y, s] of [[60,800,.9],[52,852,.75],[76,776,.65],[218,790,.55],[446,790,.8],[506,790,.65],[592,852,.9],[614,905,1],[598,945,.75],[52,958,.8],[560,942,.65],[62,748,.6],[356,768,.7],[388,776,.6],[590,806,.75],[642,880,.6]]) put(y, () => tree(x, y, s, pick(['#5f9a3a', '#8ab040', '#4a8a58'])));
  put(877, () => { for (const [a, b] of [[0,0],[10,0],[5,-9]]) paint([[132 + a, 884 + b], [141 + a, 884 + b], [141 + a, 875 + b], [132 + a, 875 + b]], '#c08a52', { ink: 1 }); });
  put(848, () => person(280, 848, '#2f5f96')); put(866, () => person(206, 870, '#c0443a', -1)); put(846, () => person(412, 846, '#d49a3a')); put(890, () => person(530, 892, '#4f8a4a'));
  flush();
  pier(236, 870, 250, 928, 12); pier(352, 862, 342, 914, 11); pier(250, 928, 282, 932, 10);
  sailboat(206, 958, .9, '#fbf3e0', '#2f6f9f'); sailboat(374, 966, 1.15, '#f9d870', '#c0503c'); sailboat(308, 910, .62, '#fbf3e0', '#3f8a55'); rowboat(402, 914); rowboat(198, 904, '#3f7fa6'); sailboat(304, 1012, 1, '#fbf3e0', '#77569e');
  person(262, 928, '#c9473f'); line([[267,918],[287,906]], 1.2); line([[287,906],[290,934]], .6);
  blot(522, 884, 70, '#ffe890', .6); lighthouse(522, 970);
  for (const [x, y] of [[180,912],[296,852],[438,874],[456,930]]) { line([[x, y], [x, y - 17]], 2, { color: '#3a3050', taper: false }); blot(x, y - 20, 15, '#ffc040', .75); paint([[x - 3.2, y - 17], [x - 4, y - 23], [x + 4, y - 23], [x + 3.2, y - 17]], '#ffe389', { ink: 1 }); paint([[x - 5, y - 23], [x, y - 27], [x + 5, y - 23]], '#4a4560', { ink: .8 }); }
  for (const [x, y, s] of [[250,990,.8],[282,968,.6],[432,1052,.7],[138,985,.65]]) gull(x, y, s);
  rock(470,992,10); rock(560,986,12); rock(585,996,7); waves(330,975,.8); waves(250,1055); waves(400,1045);
}
function seaLife() {
  seed(71);
  sailboat(668, 290, .5); sailboat(12, 520, .5);
  const wx = 1340, wy = 336;
  paint(spline([[wx - 26, wy + 4], [wx - 18, wy - 10], [wx, wy - 14], [wx + 18, wy - 7], [wx + 26, wy - 12], [wx + 35, wy - 20], [wx + 34, wy - 11], [wx + 41, wy - 6], [wx + 31, wy - 5], [wx + 22, wy + 4]], true, 3), '#4a7ac0');
  dot(wx - 16, wy - 3, 1.4, INK); for (const d of [-1, 1]) curve([[wx - 6, wy - 16], [wx - 6 + d * 3, wy - 28], [wx - 6 + d * 11, wy - 24]], 1.6, { color: '#2f6a9a' }); wake(wx + 6, wy + 4, 56);
  for (const [x, y, r] of [[1906,512,13],[1904,948,10],[8,760,12]]) rock(x, y, r);
  for (const [x, y, s] of [[1890,420,.8],[1866,436,.6],[20,605,.7],[725,385,.7],[1215,345,.6]]) gull(x, y, s);
  for (let i = 0; i < 90; i++) { const x = pick([R(4, 18), R(1902, 1916), R(650, 1300)]), y = pick([R(380, 1070), R(345, 372)]), k = R(.4, .8); trace(window.LANDP); if (![-16, 0, 16].some((d) => g.isPointInPath(x + d, y) || g.isPointInPath(x, y + d))) waves(x, y, k); }
}
function cloudWorld() {
  g.save(); g.translate(0, 34); cloudrest();
  for (const [x, y, c] of [[716,140,'#d8503c'],[1106,168,'#3f7a96'],[1014,92,'#e09a2a']]) { line([[x, y + 14], [x, y - 16]], 1.6); paint([[x, y - 16], [x + 16, y - 12], [x, y - 7]], c, { ink: .9 }); }
  g.restore();
}

window.renderMap = function () {
  for (const f of [background, night, ground, aurora, paths, frostfjord, ranges, hearth, lanternValley, oasis, bayTown, kelpHollow, wildwood, seaLife, cloudWorld, redDust]) f();
  g.save(); g.globalCompositeOperation = 'multiply';
  const paper = texCanvas(512, (i, j) => { const n = tnoise(i, j, 2, 512) * .3 + tnoise(i, j, 4, 512) * .45 + tnoise(i, j, 128, 512) * .25; const v = 255 - Math.max(0, n - .45) * 22; return [v, v - 1, v - 5, 255]; });
  g.fillStyle = g.createPattern(paper, 'repeat'); g.fillRect(0, 0, 1920, 1080); g.restore();
};
const water = (p, deep, shallow) => lake(p, deep, shallow);
