// ---------- shared ground ----------
function gshadow(x, y, rx, ry = 5) { g.save(); g.shadowColor = 'rgba(45,30,65,0.34)'; g.shadowBlur = 7 * S; g.fillStyle = 'rgba(45,30,65,0.2)'; g.beginPath(); g.ellipse(x + 5, y + 1.5, rx, ry, 0, 0, TAU); g.fill(); g.restore(); }
// tapered meandering water: spring at pts[0], optional flared mouth cut through the coast
function stream(pts, w0, w1, o = {}) {
  const c = spline(pts, false, 5), n = c.length - 1;
  const ph = R(0, 6);
  const widthAt = (t) => w0 + (w1 - w0) * Math.pow(t, 0.9) + (o.mouth ? Math.pow(Math.max(0, t - 0.86) / 0.14, 2) * w1 * 0.9 : 0);
  const shape = (extra, off = 0, grow = 1) => {
    const L = [], Rr = [];
    c.forEach((p, i) => {
      const a = c[Math.max(0, i - 1)], b = c[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, t = i / n;
      const hw = (widthAt(t) * grow + extra * Math.min(1, t * 4 + 0.3)) / 2 + Math.sin(i * 0.33 + ph) * widthAt(t) * 0.07;
      L.push([p[0] + nx * (hw + off), p[1] + ny * (hw + off)]); Rr.push([p[0] - nx * (hw - off), p[1] - ny * (hw - off)]);
    });
    return path(L.concat(Rr.reverse()));
  };
  g.save(); if (o.mouth) g.clip(landPath);
  piece(shape(15), o.bank ?? '#e6d5a2', { sh: 1.5, rim: 1 });
  piece(shape(7), o.lip ?? '#8f8660', { sh: 0, rim: 0 });
  g.restore();
  const water = shape(0, 0);
  const gr = g.createLinearGradient(c[0][0], c[0][1], c[n][0], c[n][1]); gr.addColorStop(0, '#8ccfd4'); gr.addColorStop(0.5, '#56a4ba'); gr.addColorStop(1, o.mouth ? '#79c3c4' : '#4e97b4');
  piece(water, gr, { sh: 0, rim: 0 });
  g.save(); g.clip(water);
  g.fillStyle = 'rgba(30,70,110,0.3)'; g.save(); g.clip(water); g.lineWidth = 7; g.strokeStyle = 'rgba(30,60,110,0.28)'; g.translate(0, 2.5); g.stroke(water); g.restore();
  for (let i = 6; i < n - 2; i += 5) { const t = i / n, [x, y] = c[i], w = widthAt(t), k = R(-0.28, 0.28) * w; const a = c[i - 3], b = c[i + 2]; line([[a[0] + k * 0.3, a[1] + k], [x + k * 0.3, y + k], [b[0] + k * 0.3, b[1] + k]], rnd() < 0.65 ? 'rgba(236,252,250,0.65)' : 'rgba(30,90,130,0.35)', R(0.8, 1.8)); }
  g.restore();
}
function spring(x, y, r, col = '#9d9aab') { // rock slot the water comes out of
  poly([[x - r * 1.6, y + 3], [x - r * 1.3, y - r * 0.7], [x - r * 0.55, y - r * 1.15], [x - r * 0.15, y - r * 0.3], [x - r * 0.3, y + 4]], col, { sh: 4, deck: 0.8 });
  poly([[x + r * 0.2, y + 4], [x + r * 0.1, y - r * 0.5], [x + r * 0.7, y - r], [x + r * 1.4, y - r * 0.45], [x + r * 1.7, y + 3]], shade(col, -0.14), { sh: 4, deck: 0.8 });
  soft([[x - r * 0.3, y - r * 0.4], [x + r * 0.15, y - r * 0.45], [x + r * 0.35, y + 5], [x - r * 0.45, y + 5]], '#cfeef1', { sh: 0 });
  for (const k of [-0.6, 0.5, 0]) ell(x + k * r, y + 6, r * 0.28, r * 0.13, '#eef9f6', { sh: 0.5, rim: 0 });
}
// a little path from every door to the nearest main lane
function spurs(list, mains, w = 6, col = '#e9d4a6') {
  const pts = mains.flatMap((m) => spline(m, false, 6));
  for (const [x, y] of list) {
    let best = null, bd = 1e9;
    for (const [px, py] of pts) { const d = Math.hypot(px - x, (py - y - 6) * (py < y ? 2.4 : 1)); if (d < bd) { bd = d; best = [px, py]; } }
    if (bd < 110) strip([[x, y - 5], [(x + best[0]) / 2 + R(-6, 6), (y + best[1]) / 2 + 3], best], w, col, { deck: 0.5, sh: 0.8 });
  }
}
const houses = (list) => list.slice().sort((a, b) => a[1] - b[1]).forEach(([x, y, fn]) => { gshadow(x, y, 27, 5.5); fn(x, y); });
// ---------- mountains, torn by hand ----------
function massif(o, snow, col) {
  const P = (pts) => pts.map(([x, y]) => [x, y]);
  poly(P(o), col, { sh: 8, deck: 2.2 });
  const top = o.reduce((a, b) => (b[1] < a[1] ? b : a)), ti = o.indexOf(top), base = o[o.length - 1];
  const right = o.slice(ti);
  poly([...right, [top[0] + (base[0] - top[0]) * 0.28, base[1]], [top[0] + 14, top[1] + (base[1] - top[1]) * 0.62], [top[0] - 6, top[1] + (base[1] - top[1]) * 0.36]], shade(col, -0.17), { sh: 0, deck: 1.4 });
  if (snow) {
    poly(snow, '#f6f5fa', { sh: 3, deck: 1.5 });
    g.save(); g.clip(path(snow)); poly([top, [top[0] + 120, top[1] + 100], [top[0] + 14, top[1] + 110], [top[0] + 4, top[1] + 44], [top[0] + 12, top[1] + 24]], '#cbd3e8', { sh: 0, deck: 1.2 }); g.restore();
  }
}
function mountains() {
  massif([[-70, 420], [-30, 300], [22, 268], [48, 228], [66, 236], [92, 200], [118, 226], [134, 270], [178, 292], [196, 330], [240, 420]], [[34, 250], [48, 228], [66, 236], [92, 200], [118, 226], [128, 254], [112, 248], [102, 272], [88, 246], [70, 266], [60, 248]], '#8494b6');
  massif([[150, 430], [196, 318], [236, 296], [262, 242], [290, 250], [306, 206], [330, 166], [346, 184], [362, 180], [392, 236], [428, 252], [446, 300], [490, 326], [530, 430]], [[284, 236], [306, 206], [330, 166], [346, 184], [362, 180], [392, 236], [404, 244], [380, 242], [372, 266], [350, 232], [336, 272], [322, 236], [300, 258], [296, 240]], '#6f80a9');
  massif([[420, 440], [458, 346], [488, 330], [512, 282], [532, 290], [548, 264], [574, 288], [590, 326], [622, 344], [668, 440]], [[505, 298], [512, 282], [532, 290], [548, 264], [574, 288], [584, 312], [566, 306], [558, 326], [544, 298], [526, 320], [520, 300]], '#8293b8');
  // shoulders in overlapping greys
  poly([[-70, 420], [-20, 338], [20, 352], [66, 312], [104, 340], [132, 334], [186, 420]], '#97a8c3', { sh: 7, deck: 2 });
  poly([[110, 430], [160, 356], [198, 362], [228, 326], [262, 352], [300, 344], [362, 430]], '#a3b0c6', { sh: 7, deck: 2 });
  poly([[300, 430], [352, 366], [388, 372], [420, 330], [446, 350], [470, 346], [520, 392], [560, 430]], '#8fa2bd', { sh: 7, deck: 2 });
  poly([[500, 445], [546, 372], [574, 382], [596, 354], [626, 386], [654, 392], [690, 445]], '#a5b4c8', { sh: 6, deck: 2 });
  for (const [a, b, c, d] of [[92, 252, 74, 300], [330, 240, 300, 304], [360, 250, 396, 312], [548, 300, 530, 340], [236, 340, 216, 376], [420, 350, 404, 384]]) line([[a, b], [(a + c) / 2 + 7, (b + d) / 2], [c, d]], 'rgba(235,240,252,0.55)', 2);
  for (const [x, y, rx] of [[50, 372, 80], [180, 384, 74], [345, 380, 66], [465, 396, 80], [580, 404, 56]]) { blob(x, y + 8, rx, 16, '#5f7f8e', { sh: 4, n: 15 }); for (let i = 0; i < rx / 6; i++) spruce(x + R(-rx, rx) * 0.9, y + R(0, 18), R(20, 36), pick(['#42686e', '#4f767a', '#3b5e68']), rnd() < 0.6); }
}
// ---------- Frostfjord ----------
function turfhouse(x, y) { gshadow(x, y, 26, 5); poly([[x - 22, y], [x - 22, y - 11], [x + 22, y - 11], [x + 22, y]], '#a9744a', { sh: 3 }); for (let k = -18; k <= 18; k += 6) line([[x + k, y - 1], [x + k, y - 10]], '#77503a', 0.9); door(x - 5, y, 8, 11, '#4f3128'); win(x + 11, y - 9, 6, 5); soft([[x - 31, y - 7, 1], [x - 20, y - 24], [x, y - 30], [x + 20, y - 24], [x + 31, y - 7, 1], [x, y - 12]], '#7f8f6a', { sh: 3 }); soft([[x - 25, y - 15], [x - 16, y - 27], [x, y - 32], [x + 16, y - 27], [x + 26, y - 15], [x + 13, y - 19], [x + 4, y - 15], [x - 8, y - 20], [x - 15, y - 14]], '#f7f9fd', { sh: 1.5 }); chimney(x + 10, y - 28, 8, true); }
function stabbur(x, y) { gshadow(x, y, 17, 4); for (const k of [-11, 9]) rect(x + k, y - 9, 4, 9, '#77503a'); rect(x - 16, y - 28, 32, 19, '#9a603d'); for (let k = -24; k < -9; k += 4.5) line([[x - 16, y + k], [x + 16, y + k]], '#6c432e', 0.9); door(x, y - 9, 8, 12, '#4f3128'); tiles([[x - 24, y - 26], [x, y - 49], [x + 24, y - 26]], '#5c433e', y - 49, y - 26, x - 24, x + 24, 5, 6); strip([[x - 23, y - 28], [x, y - 49], [x + 23, y - 28]], 4, '#f7f9fd', { sh: 1.5 }); win(x, y - 38, 5, 5, { round: true }); line([[x - 5, y - 45], [x + 4, y - 56]], '#b57c50', 2, false); line([[x + 5, y - 45], [x - 4, y - 56]], '#b57c50', 2, false); line([[x - 6, y - 1], [x + 1, y - 10]], '#8a5a40', 3); }
function boathouse(x, y) { gshadow(x, y, 28, 5); poly([[x - 24, y], [x - 24, y - 14], [x, y - 32], [x + 24, y - 14], [x + 24, y]], '#8a5a40', { sh: 3 }); const p = new Path2D(); p.moveTo(x - 14, y); p.lineTo(x - 14, y - 9); p.quadraticCurveTo(x, y - 24, x + 14, y - 9); p.lineTo(x + 14, y); piece(p, '#2f2030', { sh: 0 }); soft([[x - 11, y - 9, 1], [x, y - 6], [x + 11, y - 9, 1], [x + 7, y - 1], [x - 7, y - 1]], '#b98256', { sh: 1 }); line([[x, y - 8], [x, y - 18], [x + 4, y - 21]], '#b98256', 2); for (const s of [-1, 1]) { tiles([[x, y - 40], [x + s * 32, y - 11], [x + s * 27, y - 7], [x, y - 31]], s < 0 ? '#76584d' : '#5c433e', y - 40, y - 7, x - 32, x + 32, 7, 5); strip([[x, y - 40], [x + s * 17, y - 25], [x + s * 32, y - 11]], 4, '#f7f9fd', { sh: 1.5 }); } }
function frostGround() {
  const f = [[352, 376], [318, 392], [268, 408], [236, 440], [180, 448], [138, 478], [70, 488], [30, 512], [-30, 530]];
  stream(f, 5, 58, { mouth: true, bank: '#f3f6fb', lip: '#a9bcd2' });
  spring(354, 376, 15);
  for (const [x, y, r] of [[44, 508, 10], [108, 486, 6], [6, 528, 13]]) floe(x, y, r);
  const lanes = [[[120, 418], [170, 424], [216, 398], [260, 386]], [[60, 446], [120, 456], [170, 424]], [[390, 418], [420, 450], [480, 442], [505, 478], [560, 486]], [[234, 538], [300, 520], [352, 497], [452, 512], [505, 478]], [[352, 497], [348, 452], [390, 418]]];
  lanes.forEach((l) => lane(l, 6, '#cfd5e3'));
  spurs([[122, 414], [208, 396], [62, 442], [390, 412], [478, 438], [350, 492], [452, 507], [234, 534], [554, 484], [308, 444], [574, 528], [420, 476]], lanes, 5, '#cfd5e3');
}
function frostfjord() {
  const sp = (x, y, h) => spruce(x, y, h, pick(['#3f6b66', '#4a766c', '#386064']));
  for (const [x, y, h] of [[22, 396, 34], [46, 402, 46], [272, 372, 30], [296, 380, 38], [400, 386, 36], [426, 392, 48], [520, 406, 40], [548, 414, 28], [163, 388, 30]]) sp(x, y, h);
  hall(208, 396, 42); longhouse(122, 414, 68, false); turfhouse(308, 444); longhouse(390, 412, 60, false); longhouse(62, 442, 60, true); hall(478, 438, 54);
  for (const [x, y, h] of [[538, 438, 44], [562, 446, 34], [585, 436, 27], [15, 438, 40], [262, 462, 30]]) sp(x, y, h);
  stabbur(420, 476);
  longship(106, 486, 0.82, false); longship(226, 442, 0.46, true);
  boathouse(188, 494); 
  longhouse(350, 492, 64, false); longhouse(554, 484, 50, true); longhouse(452, 507, 54, false); turfhouse(574, 528); hall(234, 534, 46);
  rack(292, 515); rack(512, 524);
  for (const [x, y, h] of [[18, 578, 42], [42, 568, 30], [160, 560, 36], [183, 566, 26], [396, 540, 34], [600, 500, 38], [622, 514, 28], [316, 548, 24]]) sp(x, y, h);
  for (const [x, y] of [[150, 427], [278, 536], [424, 446], [368, 510], [496, 506], [170, 510]]) person(x, y);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) ell(390 + i * 8 + r * 4, 504 - r * 7, 4, 4, '#c79a6a', { sh: 1.2 });
  grow(420, 537, 1.3, () => { glow(420, 532, 34); line([[412, 538], [428, 534]], '#6b4638', 3); line([[412, 534], [428, 538]], '#6b4638', 3); soft([[415, 535], [420, 523], [423, 529], [425, 535]], '#ff9a3c', { sh: 1 }); soft([[418, 535], [420, 529], [422, 535]], '#ffe27a', { sh: 0 }); }); person(404, 542); person(437, 541);
}
// ---------- Lantern Valley ----------
const CANAL = [[622, 606], [590, 646], [522, 666], [440, 664], [362, 690], [270, 698], [180, 680], [105, 700], [40, 722], [-6, 728]];
function terraces() { // a hillside running off the left edge, stepped water mirrors
  g.save(); g.clip(landPath);
  const contour = (i) => { const rx = 238 - i * 35, ry = 106 - i * 17, cx = 8 - i * 3, cy = 578 - i * 8; return Array.from({ length: 22 }, (_, k) => { const a = k / 22 * TAU, w = 1 + Math.sin(a * 3 + i * 1.9) * 0.09 + Math.sin(a * 5 + i) * 0.04; return [cx + Math.cos(a) * rx * w, cy + Math.sin(a) * ry * w * (Math.sin(a) < 0 ? 0.5 : 1)]; }); };
  for (let i = 0; i < 6; i++) {
    const c = contour(i), cx = 8 - i * 3, cy = 578 - i * 8;
    const off = (d, dy) => c.map(([x, y]) => { const l = Math.hypot(x - cx, y - cy) || 1; return [x - (x - cx) / l * d, y - (y - cy) / l * d + dy]; });
    soft(off(0, 13), '#7d5f4c', { sh: 8, deck: 0.8 }); soft(off(1, 6), '#a07a5a', { sh: 0, deck: 0.8, rim: 0 });
    soft(off(0, 0), shade('#7fa552', i * 0.05), { sh: 1 });
    if (i === 5) break;
    const wat = path(spline(off(7, -1), true, 5));
    const gr = g.createLinearGradient(0, cy, 210, cy + 120); gr.addColorStop(0, i % 2 ? '#7fbcc8' : '#8ac7cc'); gr.addColorStop(0.5, '#c9e8e0'); gr.addColorStop(1, i % 2 ? '#86c2c0' : '#9bd0c4');
    piece(wat, gr, { sh: 0, rim: 1.2 });
    g.save(); g.clip(wat);
    for (let k = 0; k < 9; k++) { const x = R(0, 200 - i * 25), y = cy + R(20, 112 - i * 18); line([[x, y], [x + R(8, 26), y - R(0, 2)]], rnd() < 0.6 ? 'rgba(255,240,235,0.85)' : 'rgba(60,110,130,0.35)', 1.3); }
    g.restore();
    for (const d of [13, 22]) off(d, 1).forEach(([x, y], k, a) => { if (y < cy + 10 || x < 0) return; const [nx, ny] = a[(k + 1) % a.length]; for (let t = 0; t < 1; t += 0.34) { const px = x + (nx - x) * t, py = y + (ny - y) * t; if (d === 13 || i < 2) line([[px - 1.6, py - 3], [px, py], [px + 1.6, py - 3]], '#4f8a48', 1, false); } });
  }
  g.restore();
  soft([[-40, 548], [-20, 500], [18, 486], [52, 506], [78, 532], [96, 550], [60, 546], [34, 558], [6, 546], [-40, 566]], '#6f9a50', { sh: 8, deck: 1.4 });
  soft([[-30, 528], [-6, 502], [22, 500], [46, 524], [20, 536], [-8, 530]], '#86ad58', { sh: 4, deck: 1.2 });
  for (const [x, y, h] of [[6, 528, 40], [28, 520, 32], [50, 540, 28], [68, 546, 22]]) spruce(x, y, h, '#3f6f54', false);
}
function lanternGround() {
  terraces();
  stream(CANAL, 5, 34, { mouth: true });
  spring(622, 606, 14);
  const north = [[232, 668], [300, 668], [352, 662], [430, 644], [520, 638], [598, 570]], south = [[120, 776], [220, 772], [300, 752], [368, 760], [450, 746], [520, 742], [590, 720]], cross = [[365, 662], [366, 694], [372, 730], [368, 760]], up = [[300, 668], [330, 620], [430, 604], [470, 644]];
  [north, south, cross, up].forEach((l) => lane(l, 8));
  spurs([[388, 594], [448, 610], [575, 600], [218, 662], [512, 640], [420, 646], [122, 768], [478, 748], [225, 766], [296, 778], [182, 660], [552, 760]], [north, south, up], 6);
}
function teahouse(x, y) { rect(x - 24, y - 4, 48, 5, '#b9ab98'); for (const k of [-19, -7, 7, 19]) rect(x + k - 1.4, y - 20, 2.8, 17, '#a64238'); rect(x - 20, y - 10, 40, 2, '#a64238', { sh: 0.5 }); person(x - 3, y - 4, '#e0a63e'); lantern(x + 13, y - 13, 3); tileRoof(x, y - 19, 46, 14, '#3d5a64'); tileRoof(x, y - 34, 22, 9, '#3d5a64'); }
function shop(x, y) { gshadow(x, y, 17, 4); rect(x - 15, y - 34, 30, 34, '#efe0c4'); for (const k of [-14, 14]) line([[x + k, y], [x + k, y - 34]], '#8e3f36', 2.2); line([[x - 15, y - 18], [x + 15, y - 18]], '#8e3f36', 2.2); win(x - 6, y - 30, 6, 8); win(x + 6, y - 30, 6, 8); door(x - 5, y, 9, 13, '#8e3f36'); poly([[x + 1, y - 17], [x + 15, y - 17], [x + 18, y - 9], [x + 3, y - 9]], '#c4524a', { sh: 2 }); tileRoof(x, y - 33, 34, 18, '#4a4560'); lantern(x - 17, y - 12, 3); }
function kura(x, y) { rect(x - 17, y - 30, 34, 30, '#f7f3ea', { sh: 3 }); rect(x - 17, y - 9, 34, 9, '#5a5f70', { sh: 0 }); for (let k = -15; k < 17; k += 7) line([[x + k, y - 9], [x + k + 7, y]], '#d8dbe4', 0.8); door(x, y, 11, 16, '#4a3a40'); win(x, y - 27, 9, 6, { frame: '#4a4258' }); poly([[x - 24, y - 27], [x, y - 46], [x + 24, y - 27], [x + 18, y - 27], [x, y - 39], [x - 18, y - 27]], '#3d4862', { sh: 3 }); strip([[x - 23, y - 28], [x, y - 46], [x + 23, y - 28]], 4, '#2f3850', { sh: 1 }); }
function longHall(x, y) { rect(x - 34, y - 3, 68, 4, '#b9ab98'); rect(x - 31, y - 17, 62, 15, '#e8c9a0', { sh: 3 }); for (let k = -30; k <= 30; k += 10) line([[x + k, y - 3], [x + k, y - 17]], '#8e3f36', 2); for (const k of [-21, -10, 10, 21]) win(x + k, y - 14, 6, 8); door(x, y - 2, 9, 13, '#8e3f36'); tileRoof(x, y - 16, 68, 18, '#2f6a68'); for (const k of [-16, 16]) lantern(x + k, y - 12, 2.6); }
function moonGate(x, y) { rect(x - 22, y - 22, 44, 22, '#f5ead6', { sh: 3 }); ell(x, y - 11, 9.5, 9.5, '#8e3f36', { sh: 1 }); ell(x, y - 11, 7.5, 7.5, '#8fb35c', { sh: 0, rim: 0 }); tileRoof(x, y - 21, 48, 10, '#44506a'); }
function lanternValley() {
  for (const [x, y, h] of [[236, 572, 34], [258, 564, 42], [470, 558, 34], [492, 564, 27], [20, 548, 30], [42, 556, 22]]) spruce(x, y, h, '#4d7c5a', false);
  blossom(232, 610, 21); blossom(526, 598, 23);
  const L = (w, c) => (x, y) => lhouse(x, y, w, c);
  houses([[388, 592, (x, y) => longHall(x, y)], [424, 606, (x, y) => shop(x, y)], [462, 614, L(36)], [556, 604, (x, y) => teahouse(x, y)], [592, 586, (x, y) => kura(x, y)], [182, 660, L(34)], [222, 664, (x, y) => shop(x, y)], [514, 640, (x, y) => longHall(x, y)], [478, 644, L(30, '#f1dcc0')], [414, 648, (x, y) => moonGate(x, y)]]);
  grow(296, 660, 1.08, () => pagoda(296, 660));
  blossom(368, 646, 17); blossom(566, 636, 17);
  lanternString(236, 642, 268, 644, 2); lanternString(446, 620, 486, 624, 3);
  archBridge(367, 694, 70);
  houses([[112, 768, (x, y) => moonGate(x, y)], [156, 774, (x, y) => shop(x, y)], [225, 766, L(40)], [266, 754, (x, y) => kura(x, y)], [298, 778, L(36, '#f1dcc0')], [478, 748, (x, y) => longHall(x, y)], [522, 764, L(30)], [430, 768, (x, y) => teahouse(x, y)], [552, 758, (x, y) => shop(x, y)]]);
  blossom(62, 766, 20); blossom(190, 748, 16); blossom(580, 736, 20); blossom(330, 738, 16);
  lanternString(402, 724, 444, 718, 3); lanternString(250, 726, 280, 724, 1);
  for (const [x, y] of [[318, 670], [340, 753], [370, 730], [262, 772], [504, 741], [96, 778]]) person(x, y);
  soft([[228, 694, 1], [264, 696, 1], [255, 705], [236, 704]], '#8a5a40', { sh: 3 }); person(240, 697, '#4f7ca8'); lantern(261, 688, 3);
  line([[224, 708], [268, 709]], 'rgba(30,60,100,0.4)', 2);
  for (const [x, y] of [[150, 683], [432, 664], [100, 700]]) { ell(x, y, 5, 2.6, '#6f9f58', { sh: 1 }); dot(x, y - 1, 2, '#f6c6d0'); }
  for (const [x, y, r] of [[600, 690, 13], [68, 672, 11], [34, 762, 13]]) bush(x, y, r, '#63905a', '#f2b4c4');
}
// ---------- Hearthmoor ----------
function hutRound(x, y) { rect(x - 14, y - 15, 28, 15, '#ded0b4'); for (let k = -10; k <= 10; k += 5) line([[x + k, y - 1], [x + k, y - 14]], '#a98a68', 0.8); door(x - 2, y, 8, 12); const p = path(spline([[x - 22, y - 11, 1], [x - 10, y - 26], [x, y - 39, 1], [x + 10, y - 26], [x + 22, y - 11, 1], [x, y - 15]], true, 3)); piece(p, '#c8963e', { sh: 4 }); g.save(); g.clip(p); for (let i = 0; i < 70; i++) { const a = x + R(-20, 20), b = y - R(12, 38); line([[a, b], [a + (a - x) * 0.2, b + 6]], shade('#c8963e', rnd() < 0.5 ? 0.35 : -0.3), 0.9); } g.restore(); dot(x, y - 40, 2.5, '#8a5a30'); }
function longThatch(x, y) { thatch(x + 10, y - 3, 46, { smoke: false }); thatch(x - 16, y, 30, { smoke: true }); }
function wingHouse(x, y) { thatch(x - 14, y - 6, 42, { smoke: false }); grow(x + 16, y, 0.95, () => gableCot(x + 16, y, 30)); }
function keep(x, y) {
  const front = '#c4b5a2', side = '#998a84';
  const stones = (p, col, x0, y0, w, h, sk = 0) => { piece(p, col, { sh: 5 }); g.save(); g.clip(p); for (let r = 0; r * 7 < h + 24; r++) for (let px = x0 - (r % 2) * 6; px < x0 + w; px += 12) { g.fillStyle = shade(col, R(-0.13, 0.16)); g.fillRect(px + 0.7, y0 - (r + 1) * 7 + 0.7 + (px - x0) * sk, 10.6, 5.7); } g.restore(); };
  const block = (x0, w, h, d) => { // front face, receding side, battlements
    stones(path([[x0 + w, y], [x0 + w + d, y - d * 0.55], [x0 + w + d, y - h - d * 0.55], [x0 + w, y - h]]), side, x0 + w, y, d, h, -0.55);
    for (let k = 0; k < 2; k++) rect(x0 + w + d * (0.12 + k * 0.5), y - h - 8 - d * (0.1 + k * 0.27) - 2, d * 0.28, 10, side);
    poly([[x0, y - h], [x0 + d, y - h - d * 0.55], [x0 + w + d, y - h - d * 0.55], [x0 + w, y - h]], '#877876', { sh: 0 });
    stones(path([[x0, y], [x0, y - h], [x0 + w, y - h], [x0 + w, y]]), front, x0, y, w, h);
    const n = Math.round(w / 9) | 1, m = w / n; for (let i = 0; i < n; i += 2) rect(x0 + i * m, y - h - 8, m, 9, shade(front, 0.08));
    rect(x0 - 2, y - h - 1, w + 4, 4, '#dccfbc');
  };
  soft(blobPts(x + 8, y + 3, 76, 15, 11, 0.1), '#8c9a58', { sh: 4 }); gshadow(x + 12, y + 1, 62, 8);
  block(x + 8, 46, 46, 14);
  win(x + 22, y - 36, 6, 10, { arch: true, frame: '#6e625e' }); win(x + 42, y - 36, 6, 10, { arch: true, frame: '#6e625e' }); door(x + 32, y, 13, 19, '#6b4232');
  block(x - 40, 48, 104, 18);
  for (const [a, b] of [[-28, -88], [-4, -88], [-16, -62], [-16, -36]]) win(x + a, y + b, 6, 11, { arch: true, frame: '#6e625e' });
  door(x - 17, y, 14, 21, '#6b4232'); line([[x - 40, y - 72], [x + 8, y - 72]], '#dccfbc', 3, false);
  line([[x - 10, y - 112], [x - 10, y - 142]], '#6b4638', 1.8); poly([[x - 10, y - 142], [x + 17, y - 137], [x + 8, y - 133], [x + 17, y - 128], [x - 10, y - 129]], '#c4524a', { sh: 2.5 });
  for (const [a, b] of [[-42, 0], [66, -3], [2, 3]]) bush(x + a, y + b + 4, 7);
}
function hearthGround() {
  field([[672, 516], [764, 498], [786, 554], [686, 578]], '#e6c259', '#c69a3c'); field([[690, 586], [784, 564], [798, 604], [706, 632]], '#a7a94e', '#83883c');
  field([[1078, 652], [1176, 628], [1204, 682], [1108, 712]], '#eaca60', '#cb9f3e'); field([[1112, 720], [1202, 692], [1218, 728], [1136, 754]], '#b98a54', '#95683e'); field([[762, 446], [842, 436], [858, 480], [776, 492]], '#dcbb58', '#b88f38');
  const lanes = [[[648, 668], [730, 668], [820, 650], [900, 652], [958, 622]], [[900, 652], [960, 680], [1040, 662], [1110, 612], [1200, 590], [1262, 600], [1310, 612]], [[900, 652], [868, 712], [880, 756]], [[958, 622], [956, 594]], [[820, 650], [800, 590], [852, 536], [884, 500]], [[1110, 612], [1110, 540], [1060, 500], [1000, 470]]];
  lanes.forEach((l, i) => lane(l, i < 2 ? 12 : 8));
  soft(blobPts(892, 650, 36, 17, 10, 0.12), '#e9d4a6', { sh: 1 });
  spurs([[866, 502], [920, 484], [1044, 494], [1090, 510], [812, 592], [842, 614], [1096, 578], [1154, 590], [766, 652], [1022, 650], [1066, 634], [846, 706], [938, 708], [1166, 536]], lanes, 7);
}
function hearthmoor() {
  for (const [x, y, r] of [[896, 478, 17], [1010, 470, 15], [1036, 478, 19], [770, 640, 16], [1184, 560, 17], [720, 660, 13]]) tree(x, y, r);
  keep(962, 592);
  const T = (w, sm) => (x, y) => thatch(x, y, w, { smoke: sm }), G = (w) => (x, y) => gableCot(x, y, w);
  houses([[866, 502, (x, y) => longThatch(x, y)], [920, 482, G(32)], [1060, 500, T(42, false)], [1096, 516, G(34)], [1158, 530, (x, y) => hutRound(x, y)],
    [818, 588, (x, y) => wingHouse(x, y)], [852, 616, (x, y) => hutRound(x, y)],
    [1090, 574, (x, y) => wingHouse(x, y)], [1150, 596, T(34, true)],
    [756, 654, (x, y) => barn(x, y, 60)], [806, 668, G(32)], [1022, 648, G(38)], [1064, 636, T(32, false)],
    [836, 710, T(44, false)], [940, 706, (x, y) => longThatch(x, y)], [984, 690, (x, y) => hutRound(x, y)]]);
  tree(645, 590, 19, '#7aa254', { fruit: '#d8504a' }); tree(1190, 532, 18, '#83a656'); tree(712, 712, 22, '#6f9a52'); tree(1148, 650, 15, '#7aa254', { fruit: '#d8504a' });
  haystack(1100, 640); haystack(1118, 650); haystack(720, 648); well(892, 646);
  fence([[988, 708], [1040, 700], [1092, 706]]);
  sheep(1008, 730, 0.95, false, true); sheep(1042, 722, 1, true); sheep(1072, 740, 0.9, false); sheep(1052, 754, 0.8, true, true);
  fence([[988, 708], [978, 737], [990, 762], [1050, 766], [1102, 752], [1092, 706]]);
  for (const [x, y] of [[738, 674], [872, 650], [908, 660], [1036, 672], [1116, 706], [885, 730], [956, 618]]) person(x, y);
  for (const [x, y] of [[700, 690], [745, 725], [1140, 500], [790, 530], [806, 724]]) bush(x, y, 10, '#6f9a52', '#fbf4e4');
}
// ---------- Palm Oasis ----------
function windTower(x, y) { adobe(x + 8, y, 36, 22, {}); gshadow(x - 16, y, 11, 3); rect(x - 24, y - 56, 18, 56, '#dfae7a', { sh: 4 }); rect(x - 26, y - 60, 22, 6, '#f6e0ba'); for (const k of [-21, -16, -11]) rect(x + k, y - 52, 3, 14, '#6e4634', { sh: 0 }); for (const k of [-32, -28]) line([[x - 27, y + k], [x - 3, y + k]], '#a9744a', 1.6); door(x - 15, y, 8, 12, '#4f8a9a'); }
function vault(x, y) { const p = new Path2D(); p.moveTo(x - 25, y - 17); p.bezierCurveTo(x - 23, y - 42, x + 23, y - 42, x + 25, y - 17); p.closePath(); piece(p, '#f8ecd4', { sh: 4 }); for (const k of [-13, 0, 13]) line([[x + k, y - 18], [x + k * 0.8, y - 34]], '#d8c09a', 1.2); rect(x - 24, y - 20, 48, 20, '#eccb98', { sh: 3 }); rect(x - 26, y - 22, 52, 4, '#f6e0ba'); door(x - 9, y, 10, 15, '#8a5a3c'); win(x + 10, y - 15, 7, 9, { arch: true, frame: '#8a5a3c' }); }
function oasisGround() {
  dune(1360, 500, 250, 46, '#edc983'); dune(1780, 508, 270, 66, '#e9c079'); dune(1600, 468, 230, 36, '#f2d597');
  dune(1855, 606, 190, 48, '#ecc47c'); dune(1316, 746, 180, 32, '#efcd86');
  soft(blobPts(1592, 628, 130, 60, 12, 0.14), '#a8c065', { sh: 4, deck: 1 });
  soft(blobPts(1594, 630, 108, 46, 11, 0.14), '#f6e4b4', { sh: 2 }); soft(blobPts(1594, 632, 96, 38, 11, 0.13), '#8fd8cc', { sh: 1 });
  blob(1598, 636, 72, 26, '#52bcc0', { sh: 2 }); blob(1606, 640, 44, 15, '#379eb0', { sh: 2 });
  for (const [a, b] of [[1547, 625], [1620, 620], [1572, 650], [1642, 640]]) line([[a, b], [a + 10, b - 2], [a + 22, b]], '#eafff8', 1.3);
  stream([[1668, 650], [1702, 676], [1698, 706], [1718, 742], [1760, 752], [1812, 742], [1850, 748]], 11, 3, { bank: '#c9b070', lip: '#8fa45c' });
  const lanes = [[[1286, 606], [1370, 618], [1430, 664], [1490, 684], [1570, 690], [1650, 718], [1740, 700], [1790, 668], [1800, 630]], [[1430, 664], [1420, 580], [1490, 546], [1580, 552], [1680, 566], [1750, 602], [1800, 630]], [[1490, 684], [1480, 750]]];
  lanes.forEach((l) => lane(l, 8, '#dcb46c'));
  spurs([[1446, 536], [1508, 524], [1562, 542], [1388, 602], [1430, 650], [1706, 572], [1766, 592], [1760, 662], [1816, 644], [1430, 726], [1524, 722], [1590, 732], [1660, 724]], lanes, 6, '#dcb46c');
  for (const [x, y] of [[1780, 718], [1822, 712]]) { rect(x - 18, y - 2, 36, 22, '#c99a63', { sh: 2.5 }); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) bush(x - 11 + i * 7.5, y + 5 + j * 6.5, 3, '#6f9f4c'); }
}
function palmOasis() {
  camel(1668, 486, 0.62, true, true); camel(1712, 484, 0.6, true); camel(1756, 486, 0.62, true); person(1640, 488, '#f5ead6');
  const A = (w, h, o) => (x, y) => adobe(x, y, w, h, o);
  houses([[1446, 536, A(40, 26, { upper: -1 })], [1476, 548, A(30, 20, {})], [1520, 524, (x, y) => windTower(x, y)], [1566, 542, (x, y) => vault(x, y)],
    [1384, 596, A(38, 26, { dome: true })], [1414, 610, A(30, 20, { awning: '#e2a046' })], [1426, 652, (x, y) => windTower(x, y)],
    [1704, 570, A(44, 28, { upper: 1, awning: '#4f8a9a' })], [1768, 594, A(36, 24, { dome: true })], [1798, 604, A(28, 36, {})],
    [1758, 662, A(44, 28, { upper: -1, awning: '#c4524a' })], [1816, 644, (x, y) => vault(x, y)],
    [1516, 722, (x, y) => vault(x, y)], [1552, 734, A(32, 22, { awning: '#4f8a9a' })], [1610, 730, A(36, 36, { dome: true })], [1666, 724, A(44, 28, { upper: 1 })]]);
  palm(1478, 632, 62, -0.2); palm(1506, 604, 46, 0.12); palm(1674, 594, 72, 0.22); palm(1646, 584, 50, -0.1);
  palm(1726, 722, 62, 0.18); palm(1348, 668, 62, -0.2); palm(1548, 596, 42, -0.1); palm(1838, 582, 50, 0.2); palm(1466, 724, 48, -0.15);
  for (const [x, y] of [[1540, 670], [1650, 672], [1662, 667], [1700, 656]]) tuft(x, y, '#739a4c');
  for (const [x, y] of [[1470, 660], [1480, 665], [1736, 612], [1448, 655], [1638, 732], [1792, 668]]) jar(x, y);
  for (const [x, y] of [[1470, 684], [1586, 578], [1724, 628], [1632, 716]]) person(x, y, pick(['#f5ead6', '#4f7ca8', '#c4524a']));
  for (const [x, y, c] of [[1400, 708, '#c4524a'], [1444, 718, '#3f7a8a']]) { gshadow(x, y, 16, 3); rect(x - 13, y - 9, 26, 9, '#a9744a'); for (let k = 0; k < 4; k++) dot(x - 8 + k * 5.4, y - 10, 2.6, pick(['#e8a23c', '#b9533f', '#8fae4e'])); for (const k of [-12, 12]) line([[x + k, y], [x + k, y - 26]], '#7a5040', 1.6); poly([[x - 17, y - 25], [x - 10, y - 34], [x + 10, y - 34], [x + 17, y - 25]], c, { sh: 3 }); for (let k = -8; k < 12; k += 8) line([[x + k * 0.8, y - 33], [x + k * 1.4, y - 26]], '#fbf1dc', 2); person(x + 18, y, '#f5ead6'); }
  camel(1356, 716, 0.7, false);  camel(1530, 694, 0.56, false);
  for (const [x, y] of [[1526, 668], [1552, 674], [1684, 632]]) bush(x, y, 9, '#7fa558', '#e8858e');
}
// ---------- Porchlight Bay ----------
function tallHouse(x, y, wall, roof) { rect(x - 13, y - 42, 26, 42, wall, { sh: 3 }); for (const k of [-34, -22]) { win(x - 6, y + k, 5.5, 7); win(x + 6, y + k, 5.5, 7); line([[x - 13, y + k + 10], [x + 13, y + k + 10]], shade(wall, -0.18), 1); } door(x - 4, y, 8, 12, '#3f6a84'); tiles([[x - 17, y - 40], [x, y - 60], [x + 17, y - 40]], roof, y - 60, y - 40, x - 17, x + 17, 5, 5); win(x, y - 48, 5, 5, { round: true }); }
function gambrel(x, y, wall, roof) { rect(x - 20, y - 18, 40, 18, wall, { sh: 3 }); const top = [[x - 25, y - 15], [x - 18, y - 32], [x - 7, y - 41], [x + 7, y - 41], [x + 18, y - 32], [x + 25, y - 15]]; poly([[x - 17, y - 18], [x - 14, y - 31], [x - 6, y - 37], [x + 6, y - 37], [x + 14, y - 31], [x + 17, y - 18]], wall, { sh: 1 }); strip(top, 6, roof, { sh: 2.5 }); win(x, y - 32, 7, 8, { arch: true }); door(x - 8, y, 8, 13, '#9a3f3a'); win(x + 9, y - 14, 8, 9, { shutter: '#6c8f5a' }); }
function shopHouse(x, y, wall, roof) { rect(x - 19, y - 30, 38, 30, wall, { sh: 3 }); win(x - 8, y - 26, 7, 8, { sill: true, flowers: true }); win(x + 8, y - 26, 7, 8, { sill: true }); door(x + 9, y, 8, 12); win(x - 7, y - 12, 13, 9); for (let k = 0; k < 6; k++) poly([[x - 20 + k * 6.6, y - 16], [x - 13.4 + k * 6.6, y - 16], [x - 14 + k * 7, y - 10], [x - 21 + k * 7, y - 10]], k % 2 ? '#fbf1dc' : '#c4524a', { sh: 1 }); tiles([[x - 24, y - 28], [x - 15, y - 45], [x + 15, y - 45], [x + 24, y - 28]], roof, y - 45, y - 28, x - 24, x + 24, 4, 5.5); }
function pier(x, y, len, dir = 1, ang = 0) {
  g.save(); g.translate(x, y); g.rotate(ang);
  for (let i = 12; i <= len; i += 19) for (const s of [-1, 1]) { line([[i + 3, s * 9 + 3], [i + 9, s * 11 + 4]], 'rgba(20,40,80,0.35)', 4); ell(i, s * 10, 3.6, 3.6, '#6b4638', { sh: 3 }); dot(i - 1, s * 10 - 1, 1.6, '#b98a5e'); }
  rect(0, -8, len, 16, '#c39468', { sh: 4 });
  for (let i = 5; i < len; i += 5.5) line([[i, -7.5], [i + R(-0.6, 0.6), 7.5]], '#8a6244', 1);
  for (const s of [-7, 7]) line([[1, s], [len - 1, s]], '#8a6244', 1.2);
  g.restore();
}
function lighthouseSite(x, y) { gshadow(x, y + 6, 46, 10); lighthouse(x, y); }
function bayGround() {
  soft([[74, 978], [200, 962], [346, 956], [450, 964], [548, 986], [528, 1012], [430, 984], [330, 978], [225, 990], [132, 1040], [70, 1016]], '#f1dca6', { sh: 2.5, deck: 1 });
  const lanes = [[[60, 896], [130, 876], [220, 886], [320, 876], [420, 890], [520, 878], [600, 930]], [[90, 952], [180, 944], [280, 952], [370, 940], [470, 952], [570, 965]], [[320, 876], [322, 920], [330, 952], [346, 990]], [[420, 890], [520, 812], [620, 792], [690, 796]]];
  lanes.forEach((l) => lane(l, 11));
  soft(blobPts(322, 916, 38, 17, 11, 0.12), '#e9d4a6', { sh: 1 });
  spurs([[108, 866], [172, 868], [222, 866], [268, 872], [386, 874], [436, 878], [524, 858], [128, 936], [196, 934], [240, 942], [396, 932], [450, 938], [490, 942]], lanes, 7);
  pier(232, 982, 76, 1, Math.PI / 2 - 0.1); pier(346, 978, 88, 1, Math.PI / 2); pier(456, 986, 66, 1, Math.PI / 2 + 0.13);
}
function bay() {
  for (const [x, y, r] of [[80, 838, 19], [106, 828, 15], [318, 826, 17], [468, 832, 16], [556, 838, 14]]) tree(x, y, r, '#7ba356');
  const C = (o) => (x, y) => grow(x, y, 1.12, () => cottage(x, y, { shutter: pick(['#4f7ca8', '#b9534a', '#6c8f5a']), door: pick(['#7a4a36', '#3f6a84', '#9a3f3a']), ...o }));
  houses([[108, 866, C({ gable: true, wall: '#f6e2b8', roof: '#b9534a', chim: true, smoke: true })], [172, 868, (x, y) => tallHouse(x, y, '#a8cdd8', '#4f6f94')], [222, 864, C({ w: 42, wall: '#f2b8a0', roof: '#5d7f6a', dormer: true, chim: true })], [268, 874, (x, y) => gambrel(x, y, '#f4d479', '#c96a44')],
    [386, 872, (x, y) => shopHouse(x, y, '#c9dcae', '#7a5a86')], [430, 878, C({ gable: true, w: 30, rh: 22, wall: '#ee9e82', roof: '#4f6f94' })], [524, 856, C({ w: 38, wall: '#f7efe0', roof: '#b9534a', chim: true, smoke: true, flowers: true })],
    [128, 936, C({ w: 46, h: 23, wall: '#f7efe0', roof: '#4f6f94', dormer: true, chim: true })], [172, 940, C({ gable: true, w: 28, wall: '#e9c2d4', roof: '#c96a44' })], [240, 940, (x, y) => shopHouse(x, y, '#8fb8cc', '#b9534a')],
    [396, 932, (x, y) => gambrel(x, y, '#a8cdd8', '#5d7f6a')], [444, 940, (x, y) => tallHouse(x, y, '#f4d479', '#b9534a')], [496, 942, C({ gable: true, w: 40, wall: '#f2b8a0', roof: '#7a5a86', timber: true })]]);
  for (const [x, y] of [[64, 934], [290, 836], [60, 870], [590, 858], [96, 964], [545, 958]]) bush(x, y, 11, '#6f9a52', pick(['#e8606a', '#fbf4e4', '#f6d04e']));
  fence([[560, 898], [580, 890], [600, 898]], '#f4ead8');
  gshadow(312, 920, 18, 4); rect(294, 908, 30, 10, '#a9744a'); for (let k = 0; k < 5; k++) dot(299 + k * 5.4, 907, 2.6, pick(['#e8a23c', '#c4524a', '#8fae4e'])); for (const k of [295, 323]) line([[k, 918], [k, 890]], '#7a5040', 1.8); for (let k = 0; k < 6; k++) poly([[292 + k * 5.7, 884], [297.7 + k * 5.7, 884], [298.5 + k * 6, 896], [291 + k * 6, 896]], k % 2 ? '#fbf1dc' : '#c4524a', { sh: 1.5 });
  lighthouseSite(618, 978);
  sailboat(288, 1052, 0.9, false); sailboat(408, 1056, 0.78, true, '#f6c6a0', '#3f6a84'); sailboat(160, 1064, 0.62, true, '#fbf1dc', '#5d7f6a');
  soft([[360, 1010, 1], [392, 1012, 1], [385, 1022], [366, 1021]], '#4f7ca8', { sh: 3 }); person(376, 1014, '#e0a63e');
  for (const [x, y] of [[206, 956], [300, 920], [346, 1036], [233, 1040], [498, 962], [336, 912], [278, 958]]) person(x, y);
  for (const [x, y] of [[308, 972], [370, 968], [382, 972]]) { rect(x - 5, y - 8, 10, 9, '#a9744a'); line([[x - 5, y - 4], [x + 5, y - 4]], '#7a5236', 1); }
  bird(70, 1000, 0.7); bird(98, 986, 0.5); bird(540, 1052, 0.6);
}
// ---------- between the lands ----------
function extrasGround() {
  stream([[614, 408], [652, 448], [618, 500], [668, 556], [628, 622], [662, 684], [700, 718], [704, 764], [740, 808]], 4, 30, { mouth: true });
  spring(614, 408, 14);
}
// ---------- Kelp Hollow: a deep cut lagoon holding a reef town ----------
const LAGOON = [[688, 806], [742, 770], [848, 778], [934, 756], [1036, 772], [1134, 764], [1214, 808], [1238, 878], [1214, 944], [1252, 1012], [1208, 1074], [1074, 1100], [958, 1078], [846, 1098], [734, 1074], [668, 1006], [692, 928], [664, 866]];
function diver(x, y, col, flip) { at(x, y, 1, flip, () => { line([[-8, 2], [-15, 6]], '#2f3850', 3); line([[-8, 0], [-16, -2]], '#2f3850', 3); soft([[-9, -3], [3, -5], [6, 0], [-8, 3]], col, { sh: 2 }); ell(8, -3, 4.5, 4.5, '#f0c29a'); ell(9.5, -3, 3, 2.6, '#bfeef4', { sh: 0 }); rect(-5, -8, 9, 4, '#e8b64c'); }); }
function lamp(x, y) { line([[x, y - 8], [x, y]], '#6b4638', 1); glow(x, y, 16, '255,205,110', 0.75); soft([[x - 4, y], [x - 2, y - 3], [x + 2, y - 3], [x + 4, y]], '#e8a23c', { sh: 0.5 }); }
function bed(x, y) { rect(x - 10, y - 6, 20, 6, '#8a5a40'); rect(x - 9, y - 9, 18, 4, '#c4524a', { sh: 0.5 }); ell(x - 6, y - 10, 4, 2.5, '#fbf3e4'); }
function table(x, y) { rect(x - 7, y - 8, 14, 2.5, '#9c6b42'); line([[x, y - 6], [x, y]], '#7a5040', 2); dot(x - 3, y - 10, 2, '#5f93b4'); dot(x + 3, y - 10, 1.8, '#e8606a'); person(x - 11, y); person(x + 11, y); }
function shelf(x, y) { rect(x - 8, y - 18, 16, 18, '#9c6b42'); for (const k of [-12, -6]) { line([[x - 8, y + k], [x + 8, y + k]], '#6b4638', 1); for (let i = -6; i <= 5; i += 3) rect(x + i, y + k - 5, 2, 5, pick(['#c4524a', '#4f7ca8', '#e2b44a', '#6c8f5a']), { sh: 0, rim: 0 }); } }
function potPlant(x, y) { rect(x - 4, y - 6, 8, 6, '#b9633f'); for (let i = 0; i < 6; i++) leaf(x + R(-4, 4), y - R(7, 16), 4, R(-1.4, 1.4), '#5f9a55'); }
// glass shell around an interior painted by fn; brass base below
function glass(p, x, y, w, h, fn, depth = 0) {
  g.save(); g.shadowColor = 'rgba(5,20,55,0.55)'; g.shadowBlur = 22; g.shadowOffsetY = 12; g.shadowOffsetX = 5; g.fillStyle = '#bfe6e0'; g.fill(p); g.restore();
  g.save(); g.clip(p);
  const gr = g.createLinearGradient(x, y - h, x, y); gr.addColorStop(0, '#9fd8dc'); gr.addColorStop(0.55, '#f3e6bd'); gr.addColorStop(1, '#f7d99a'); g.fillStyle = gr; g.fillRect(x - w, y - h - 20, w * 2, h + 40);
  fn();
  if (depth) { g.fillStyle = `rgba(35,100,140,${depth})`; g.fillRect(x - w, y - h - 20, w * 2, h + 40); }
  const sh = g.createLinearGradient(x - w / 2, y - h, x + w / 2, y); sh.addColorStop(0, 'rgba(255,255,255,0.28)'); sh.addColorStop(0.3, 'rgba(255,255,255,0)'); sh.addColorStop(0.75, 'rgba(30,90,140,0)'); sh.addColorStop(1, 'rgba(30,90,140,0.4)'); g.fillStyle = sh; g.fillRect(x - w, y - h - 20, w * 2, h + 40);
  g.restore();
  g.strokeStyle = '#eefdfb'; g.lineWidth = 2.6; g.stroke(p);
}
function glint(x, y, rx, ry) { g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, rx, ry, 0, Math.PI * 1.1, Math.PI * 1.4); g.stroke(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, Math.PI * 1.46, Math.PI * 1.52); g.stroke(); }
function collar(x, y, w) { rect(x - w / 2 - 3, y - 2, w + 6, 8, '#c59a55', { sh: 4 }); for (let k = -w / 2 + 3; k < w / 2; k += 9) dot(x + k, y + 2, 1.4, '#7a5a30'); }
function floorBoards(x, y, w) { rect(x - w, y - 1, w * 2, 16, '#b98a5e', { sh: 0 }); line([[x - w, y - 1], [x + w, y - 1]], '#8a6244', 2); }
function domeHab(x, y, r, fn, depth, squash = 1) {
  const p = new Path2D(); p.ellipse(x, y, r, r * squash, 0, Math.PI, 0); p.closePath();
  glass(p, x, y, r * 2, r * squash, () => { floorBoards(x, y, r); fn(); for (const k of [0.45]) { g.strokeStyle = 'rgba(240,255,252,0.5)'; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, r * k, r * squash, 0, Math.PI, 0); g.stroke(); } }, depth);
  glint(x, y, r * 0.84, r * squash * 0.84); collar(x, y, r * 2); ell(x, y - r * squash, 4.5, 3, '#c59a55');
}
function capsule(x, y, w, h, fn) {
  const p = new Path2D(); p.roundRect(x - w / 2, y - h, w, h, h / 2);
  for (const k of [-0.28, 0.28]) rect(x + k * w - 3, y - 3, 6, 18, '#a8804a');
  glass(p, x, y, w, h, () => { floorBoards(x, y - 9, w); fn(); });
  for (const k of [-0.17, 0.18]) line([[x + k * w, y - h + 1], [x + k * w, y - 1]], '#c59a55', 3);
  glint(x - w * 0.22, y - h * 0.5, w * 0.24, h * 0.34); collar(x, y - 3, w * 0.55);
}
function pod(x, y, r, depth = 0) {
  strip([[x + R(-6, 6), y + r * 2.6], [x + 4, y + r * 1.6], [x, y + r - 2]], 5, '#a8804a', { sh: 3 });
  const p = new Path2D(); p.arc(x, y, r, 0, TAU);
  glass(p, x, y + r, r * 2, r * 2, () => { floorBoards(x, y + r * 0.55, r); if (r > 20) { person(x - 5, y + r * 0.55); lamp(x + 8, y - r * 0.3); potPlant(x + 11, y + r * 0.55); } else { person(x, y + r * 0.55); lamp(x + 5, y - r * 0.45); } }, depth);
  glint(x, y, r * 0.78, r * 0.78); collar(x, y + r - 3, r * 0.9);
}
function walkway(pts, walker) { strip(pts, 17, '#b9d8d6', { sh: 6 }); strip(pts, 13, '#9fdcda', { sh: 0, rim: 0 }); line(spline(pts, false, 6).map(([x, y]) => [x, y + 4]), 'rgba(255,235,180,0.6)', 3, false); const c = spline(pts, false, 13); c.slice(1, -1).forEach((q, i) => { const a = c[i], b = c[i + 2], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * 8, ny = (b[0] - a[0]) / l * 8; if (i % 2 === 0) line([[q[0] + nx, q[1] + ny], [q[0] - nx, q[1] - ny]], 'rgba(197,154,85,0.85)', 1.6); }); line(c.map(([x, y]) => [x, y - 4]), 'rgba(255,255,255,0.85)', 1.5); if (walker !== undefined) { const q = c[Math.floor(c.length * walker)]; person(q[0], q[1] + 6, '#c4524a'); } }
function ledge(x, y, w, d = 26, col = '#6d7d9c') {
  const pts = [[x - w / 2, y], [x - w * 0.3, y - 7], [x + w * 0.1, y - 4], [x + w * 0.36, y - 8], [x + w / 2, y + 2], [x + w * 0.4, y + d * 0.7], [x + w * 0.16, y + d * 0.55], [x - w * 0.08, y + d], [x - w * 0.32, y + d * 0.6], [x - w * 0.46, y + d * 0.66]];
  poly(pts, col, { sh: 9, deck: 1.6 });
  poly([[x - w / 2, y], [x - w * 0.3, y - 7], [x + w * 0.1, y - 4], [x + w * 0.36, y - 8], [x + w / 2, y + 2], [x + w * 0.2, y + 8], [x - w * 0.2, y + 7]], '#d9c692', { sh: 1.5, deck: 1 });
}
function sub(x, y, flip) { at(x, y, 1, flip, () => { poly([[-24, -2], [-34, -11], [-32, 0], [-34, 11]], '#c4524a', { sh: 2 }); soft([[-27, 0], [-18, -12], [6, -14], [24, -9], [30, 0], [23, 9], [5, 13], [-17, 10]], '#f2bc3e', { sh: 6 }); rect(-8, -23, 17, 11, '#e2a632'); line([[3, -23], [3, -31], [10, -31]], '#8a6a30', 2.6, false); for (const k of [-12, 2, 16]) win(k, -5, 7, 7, { round: true, frame: '#9a6a30' }); line([[-22, 5], [22, 5]], '#c9872a', 1.6); glow(34, 0, 26, '255,240,170', 0.6); for (let i = 0; i < 4; i++) { g.strokeStyle = '#e4fbf8'; g.lineWidth = 1; g.beginPath(); g.arc(-40 - i * 8, -3 - i * 5, 1.5 + i * 0.7, 0, TAU); g.stroke(); } }); }
function kelpHollow() {
  const cx = 955, cy = 925;
  const k = (s, dy) => LAGOON.map(([x, y]) => [cx + (x - cx) * s + R(-6, 6), cy + dy + (y - cy) * s + R(-6, 6)]);
  soft(k(1.075, -2), '#f0dca4', { sh: 6, deck: 1.8 }); soft(k(1.025, -1), '#f6f6e6', { sh: 3, deck: 2 });
  const rimP = k(0.99, 0); soft(rimP, '#8fd8cb', { sh: 5, deck: 1.6 });
  g.save(); g.clip(path(spline(rimP, true, 5)));
  [[0.93, 12, '#68c2bd'], [0.87, 22, '#48a6b0'], [0.8, 32, '#34889f'], [0.72, 40, '#2b6f8e'], [0.62, 48, '#265a7e']].forEach(([s, dy, col], i) => soft(k(s, dy), col, { sh: 11, deck: 2.6, sa: 0.45 }));
  // far kelp forest and far habitats
  for (const [x, y, h] of [[740, 1000, 150], [762, 1030, 185], [792, 992, 120], [1150, 1015, 170], [1180, 992, 188], [1206, 1030, 130], [884, 900, 76], [1038, 896, 92], [1062, 884, 60]]) kelp(x, y, h, pick(['#3f7a66', '#4a8a60', '#356b62']));
  domeHab(905, 852, 30, () => { person(895, 851); shelf(918, 851); lamp(900, 832); }, 0.3);
  pod(1052, 832, 19, 0.22);
  walkway([[760, 872], [830, 868], [880, 838], [905, 848]]);
  walkway([[930, 848], [990, 862], [1052, 846], [1100, 868]]);
  // ledges, upper
  ledge(775, 888, 176, 36); ledge(1140, 872, 140, 34);
  walkway([[838, 868], [866, 912], [912, 940], [920, 990]], 0.35);
  walkway([[1105, 862], [1070, 896], [1024, 932], [992, 948]], 0.6);
  capsule(775, 884, 144, 52, () => { bed(722, 875); lamp(742, 844); table(776, 875); line([[752, 832], [752, 875]], '#b98a5e', 3); line([[802, 832], [802, 875]], '#b98a5e', 3); shelf(820, 875); potPlant(836, 875); lamp(788, 846); });
  domeHab(1140, 868, 48, () => { tree(1124, 867, 17, '#6ea45a', { fruit: '#e8606a' }); tree(1166, 866, 12, '#83b45e'); person(1142, 866); person(1154, 866, '#e0a63e'); lamp(1142, 832); for (let i = 1104; i < 1180; i += 9) flower(i, 866, pick(['#fbf4e4', '#f3c34c', '#e8858e'])); });
  // the big stacked dome
  ledge(948, 1014, 206, 40, '#62718f');
  domeHab(948, 1008, 72, () => { rect(876, 966, 144, 5, '#9c6b42'); line([[948, 1008], [948, 971]], '#9c6b42', 4); shelf(900, 1007); table(924, 1007); bed(978, 1007); potPlant(1004, 1007); lamp(924, 980); lamp(984, 981); for (let i = 0; i < 6; i++) line([[960 + i * 3, 1008 - i * 6], [970 + i * 3, 1008 - i * 6]], '#7a5040', 2); }, 0, 0.92);
  domeHab(948, 943, 42, () => { table(940, 942); potPlant(976, 942); lamp(948, 916); }, 0, 1.05);
  // lower ledges
  ledge(766, 1036, 122, 30); ledge(1150, 1020, 134, 34);
  walkway([[800, 1022], [838, 1036], [878, 1006]], 0.55);
  walkway([[1018, 1004], [1062, 1030], [1112, 1006]], 0.4);
  domeHab(766, 1030, 44, () => { bed(748, 1029); shelf(784, 1029); person(768, 1029); lamp(762, 998); }, 0, 0.95);
  pod(1128, 988, 27); pod(1182, 966, 18);
  domeHab(1166, 1016, 22, () => { person(1160, 1015); potPlant(1176, 1015); lamp(1166, 1002); }, 0);
  // coral gardens, kelp in front of the glass
  for (const [x, y, s, c] of [[710, 1052, 1.3, '#ee7a70'], [838, 1064, 1.2, '#f2a04e'], [870, 1056, 0.8, '#c97ab8'], [1030, 1060, 1.1, '#f6c25a'], [1086, 1056, 1.4, '#ee7a70'], [1204, 1050, 1.1, '#c97ab8'], [700, 960, 0.8, '#f2a04e'], [852, 920, 0.7, '#c97ab8']]) coral(x, y, s, c);
  fanCoral(935, 1068, 30, '#c46aa8'); fanCoral(975, 1064, 20, '#ee7a70'); fanCoral(1178, 1062, 27, '#f2a04e'); fanCoral(748, 1064, 24, '#b88ad8'); fanCoral(1060, 868, 16, '#ee7a70');
  anemone(905, 1066, '#ee8ab0'); anemone(1010, 1072, '#b88ad8'); anemone(806, 1066, '#f2a04e'); anemone(1140, 1070, '#ee8ab0');
  for (const [x, y, h, c] of [[702, 1040, 104, '#7fa850'], [718, 1070, 76, '#5f9a50'], [868, 1080, 66, '#8aac4e'], [1056, 1082, 74, '#6f9a48'], [1214, 1058, 112, '#8aac4e'], [1102, 1040, 58, '#5f9a50']]) kelp(x, y, h, c);
  rock(858, 1074, 17, '#5c6a8a'); rock(1052, 1078, 22, '#5c6a8a'); rock(720, 1072, 18, '#6d7d9c');
  sub(1055, 918, true);
  turtle(1180, 822, 0.8, true);
  for (const [x, y, s, f, c] of [[712, 824, 0.8, false, '#f6b13e'], [732, 836, 0.65, false, '#f6b13e'], [714, 846, 0.55, false, '#f6b13e'], [996, 808, 0.85, true, '#ee7a70'], [1020, 820, 0.62, true, '#ee7a70'], [980, 824, 0.55, true, '#ee7a70'], [870, 972, 0.7, false, '#f4dc5a'], [1076, 968, 0.65, true, '#f4dc5a'], [848, 1000, 0.55, false, '#e8e2f4']]) fish(x, y, s, f, c);
  diver(1012, 892, '#4f7ca8', true); diver(860, 806, '#c4524a', false);
  for (const [x, y] of [[700, 812], [704, 798], [878, 796], [1070, 942], [858, 950], [1040, 990], [1198, 930]]) { g.strokeStyle = '#d4f6f4'; g.lineWidth = 1.1; g.beginPath(); g.arc(x, y, R(2, 4.5), 0, TAU); g.stroke(); }
  g.globalCompositeOperation = 'screen'; for (const [x, w] of [[760, 30], [840, 14], [960, 40], [1100, 20]]) { const gr = g.createLinearGradient(0, 770, 0, 1050); gr.addColorStop(0, 'rgba(200,255,230,0.26)'); gr.addColorStop(1, 'rgba(200,255,230,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x, 750); g.lineTo(x + w, 750); g.lineTo(x + w * 2 - 70, 1060); g.lineTo(x - 90, 1060); g.fill(); }
  g.restore();
  for (const [x, y, r] of [[680, 848, 11], [690, 1040, 15], [1216, 790, 12], [1244, 1000, 11], [800, 762, 8]]) rock(x, y, r);
  line([[760, 800], [774, 796], [790, 800], [804, 797]], 'rgba(235,255,250,0.8)', 1.6); line([[1096, 790], [1110, 786], [1126, 790]], 'rgba(235,255,250,0.8)', 1.6);
}
// ---------- Wildwood: layered forest ----------
function treeline(y, col, rMin, rMax, x0, x1, amp, depth = 58) { // one cut layer of crowns, rounded ends, scalloped foot
  const crowns = [];
  for (let x = x0; x < x1; x += R(rMin * 0.9, rMax * 1.15)) { const r = R(rMin, rMax), cy = y + Math.sin(x / 90 + y) * amp + R(-12, 12); crowns.push([x, cy, r]); }
  const a = x0 - crowns[0][2], b = crowns[crowns.length - 1][0] + crowns[crowns.length - 1][2], top = [], bot = [];
  for (let px = a; px <= b; px += 3) {
    let m = y + 16; for (const [cx, cy, r] of crowns) if (Math.abs(px - cx) < r) m = Math.min(m, cy - Math.sqrt(r * r - (px - cx) ** 2) * 1.05);
    const e = Math.min(1, Math.min(px - a, b - px) / 70), k = Math.sqrt(Math.max(0, e));
    top.push([px, m + Math.sin(px * 0.9) * 2.2 + R(-1.2, 1.2)]); bot.push([px, y + 8 + depth * k + Math.abs(Math.sin(px / 17 + y)) * 11 * k]);
  }
  piece(path(top.concat(bot.reverse())), col, { sh: 9, sa: 0.45 });
  for (const [cx, cy, r] of crowns) for (let j = 0; j < r * 0.8; j++) leaf(cx + R(-0.8, 0.8) * r, cy + R(-0.8, 1.2) * r, R(3, 5.5), R(-1.2, 0.3), shade(col, rnd() < 0.55 ? R(0.1, 0.24) : -0.16));
}
function trunks(list, col) { for (const [x, y, h, w] of list) { poly([[x - w, y], [x - w * 0.55, y - h * 0.3], [x - w * 0.45, y - h], [x + w * 0.45, y - h], [x + w * 0.6, y - h * 0.3], [x + w * 1.1, y]], col, { sh: 5, deck: 0.6 }); line([[x, y - h * 0.55], [x + w * 1.7, y - h * 0.82]], col, w * 0.45); line([[x - w * 0.1, y - 6], [x, y - h * 0.8]], shade(col, -0.3), 1.4); } }
function woodGround() {
  const deep = (pts, col, sh) => soft(pts, col, { sh, deck: 2 });
  g.save(); g.clip(landPath);
  deep([[1232, 852], [1290, 806], [1350, 816], [1420, 786], [1490, 808], [1530, 780], [1610, 800], [1690, 774], [1760, 802], [1850, 772], [1990, 790], [1990, 1150], [1232, 1150]], '#4c7a48', 8);
  g.restore();
  stream([[1530, 764], [1570, 804], [1530, 858], [1566, 904], [1602, 940], [1588, 996], [1548, 1036], [1578, 1100]], 5, 46, { bank: '#b9b27c', lip: '#44603f' });
  spring(1530, 762, 13, '#8d8c96');
}
function wildwood() {
  const G = (x, y, s, c, h) => oak(x, y, s, c, h);
  // depth behind, both banks
  treeline(808, '#2b4e47', 15, 28, 1282, 1492, 10); treeline(796, '#2b4e47', 15, 30, 1634, 1910, 10);
  trunks([[1306, 880, 52, 6], [1392, 866, 46, 5], [1468, 872, 50, 6], [1668, 866, 54, 6], [1786, 858, 56, 7], [1900, 866, 50, 6]], '#47332f');
  treeline(848, '#366444', 16, 29, 1262, 1474, 9, 50); treeline(840, '#366444', 16, 30, 1652, 1960, 9, 50);
  for (const [x, y, h] of [[1490, 884, 72], [1466, 896, 50], [1622, 864, 60], [1648, 884, 78], [1880, 884, 74], [1262, 898, 66]]) spruce(x, y, h, '#2c5646', false);
  // pale clearing with soft edges
  soft(blobPts(1694, 960, 132, 66, 15, 0.2), '#6f9c50', { sh: 2, deck: 2.4 }); soft(blobPts(1698, 956, 98, 48, 13, 0.22), '#8db35c', { sh: 1, deck: 2.4 }); glow(1695, 935, 120, '255,240,170', 0.35);
  soft(blobPts(1420, 1012, 90, 40, 13, 0.24), '#659348', { sh: 2, deck: 2.4 });
  trunks([[1436, 938, 82, 8], [1500, 928, 60, 6], [1812, 944, 86, 9], [1930, 936, 70, 7]], '#5e4438');
  treeline(866, '#46794a', 14, 24, 1400, 1468, 5, 26); treeline(862, '#46794a', 15, 26, 1776, 1960, 6, 30);
  deer(1452, 918, 0.6, true, false); // peering out between trunks
  trunks([[1466, 936, 56, 5]], '#573e33');
  G(1348, 960, 0.74, '#5a9452', true); G(1872, 944, 0.7, '#679a4c', false);
  owl(1350, 921, 0.62);
  bush(1304, 964, 18, '#4f8246'); bush(1420, 944, 15, '#4f8246', '#d8504a');
  deer(1666, 966, 1.05, true); deer(1724, 950, 0.55, true, false);
  bear(1806, 988, 0.92, true); trunks([[1832, 1000, 108, 9]], '#6a4a39'); bush(1838, 1004, 20, '#4f8246', '#8a6ad0');
  bear(1748, 1024, 0.48, true); bush(1776, 1030, 12, '#5a8c48');
  fox(1446, 1020, 1.12, false); bush(1392, 1022, 21, '#4f8246'); bush(1494, 1036, 12, '#5a8c48', '#d8504a');
  G(1954, 1070, 0.84, '#3f7a4c', false);
  treeline(1074, '#2a5240', 16, 28, 1270, 1390, 5, 40);
  // log, rocks, stepping stones
  strip([[1636, 1052], [1744, 1040]], 21, '#8a5e44', { sh: 6 }); ell(1636, 1052, 7, 10.5, '#d9ad7c', { sh: 2 }); g.strokeStyle = '#a8784e'; g.lineWidth = 0.9; for (const r of [3, 6]) { g.beginPath(); g.ellipse(1636, 1052, r * 0.6, r, 0, 0, TAU); g.stroke(); } line([[1652, 1047], [1696, 1043]], '#62402f', 1.2); blob(1708, 1033, 16, 4, '#7fa850', { sh: 1 }); mushroom(1688, 1036, 0.8);
  for (const [x, y, r] of [[1556, 900, 8], [1622, 962, 11], [1566, 1012, 9], [1532, 1056, 13], [1600, 1046, 8]]) rock(x, y, r);
  for (const [x, y] of [[1560, 964], [1582, 970], [1604, 966]]) ell(x, y, 10, 5, '#c9c2c4', { sh: 3 });
  for (const [x, y, f] of [[1772, 1056, true], [1800, 1066, false]]) at(x, y, 1, f, () => { soft([[-9, -2], [-9, -11], [0, -13], [7, -9], [7, 0], [-4, 1]], '#c7a78a', { sh: 2.5 }); ell(8, -14, 5.5, 5, '#c7a78a'); ell(6, -23, 2, 7, '#c7a78a', { rot: -0.2 }); ell(11, -22, 2, 7, '#b8967a', { rot: 0.3 }); dot(10, -15, 1.1, '#2d1f24'); ell(-10, -7, 3.6, 3.6, '#fbf4e8'); });
  // fox kit and hedgehog tucked away
  fox(1372, 1056, 0.6, false);
  // foreground: ferns and leaves cut large
  for (const [x, y, s, c] of [[1268, 1010, 1.8, '#2f5c40'], [1296, 1078, 2.4, '#3f7246'], [1350, 1085, 1.7, '#2f5c40'], [1430, 1082, 1.4, '#4f8246'], [1500, 1088, 1.9, '#3f7246'], [1650, 1090, 1.6, '#2f5c40'], [1712, 1092, 2.2, '#3f7246'], [1850, 1082, 2.5, '#2f5c40'], [1908, 1090, 1.8, '#4f8246'], [1884, 1012, 1.5, '#3f7246'], [1480, 996, 0.9, '#5a8c48'], [1802, 1012, 1, '#3f7246']]) fern(x, y, s, c);
  for (const [x, y, s] of [[1300, 990, 1.1], [1312, 996, 0.8], [1408, 1040, 1], [1832, 1036, 1.2], [1819, 1040, 0.8], [1668, 1006, 0.8]]) mushroom(x, y, s);
  for (let i = 0; i < 34; i++) { const x = R(1620, 1770), y = R(930, 990); if (rnd() < 0.4) flower(x, y, pick(['#fbf4e4', '#b79ad8', '#f3c34c'])); else tuft(x, y, '#5f8a44'); }
  bird(1610, 806, 0.7, '#f0b84e'); bird(1766, 872, 0.55, '#f8f2e6');
  for (const [x, y] of [[1425, 900], [1500, 940], [1650, 915], [1780, 900], [1640, 1022], [1310, 1010], [1530, 830], [1890, 970]]) { glow(x, y, 11, '255,230,120', 0.8); dot(x, y, 1.8, '#fff2a8'); }
}
// ---------- Red Dust: a little planet ----------
const RD = { x: 1642, y: 286, r: 152 };
function onRim(deg, inset, fn) { const a = deg * Math.PI / 180; g.save(); g.translate(RD.x + Math.cos(a) * (RD.r - inset), RD.y + Math.sin(a) * (RD.r - inset)); g.rotate(a + Math.PI / 2); fn(); g.restore(); }
function crater(dx, dy, a) { const x = RD.x + dx, y = RD.y + dy, d = Math.min(0.97, Math.hypot(dx, dy) / RD.r), rot = Math.atan2(dy, dx), m = a * Math.sqrt(1 - d * d); ell(x, y, m, a, '#f0a472', { rot, sh: 2 }); ell(x, y, m * 0.78, a * 0.78, '#8e3c38', { rot, sh: 0, rim: 0 }); ell(x + Math.cos(rot) * -m * 0.18 + 1, y + Math.sin(rot) * -m * 0.18 + 2, m * 0.6, a * 0.66, '#b25240', { rot, sh: 0 }); }
function redDust() {
  const { x: cx, y: cy, r } = RD;
  for (const [x, y, rr] of [[1300, 40, 4], [1345, 126, 3], [1390, 55, 7], [1420, 200, 4], [1474, 34, 3], [1872, 48, 8], [1880, 176, 4], [1862, 350, 5], [1382, 300, 3], [1800, 28, 3], [1300, 222, 2.5], [1904, 266, 3], [1830, 408, 3], [1340, 262, 4], [1560, 22, 3], [1712, 40, 2.5]]) star(x, y, rr * 1.4);
  for (let i = 0; i < 100; i++) dot(R(1270, 1915), R(10, 390), R(0.6, 1.5), 'rgba(255,244,214,0.85)');
  ell(1852, 100, 27, 27, '#e8dcc8', { sh: 7 }); for (const [a, b, c] of [[1844, 93, 6], [1862, 106, 4.5], [1848, 113, 3.5]]) ell(a, b, c, c, '#cbbcab', { sh: 1 });
  glow(cx, cy, r * 1.5, '255,140,110', 0.45);
  const p = new Path2D(); p.arc(cx, cy, r, 0, TAU); piece(p, '#c8674a', { sh: 12, rim: 0 });
  g.save(); g.clip(p);
  // latitude bands bend like a globe
  [[-108, '#d87a50'], [-62, '#e8955c'], [-8, '#d2714a'], [48, '#e08553'], [96, '#b95a42'], [128, '#a54c40']].forEach(([dy, col]) => { const half = Math.sqrt(Math.max(400, r * r - dy * dy)), pts = []; for (let i = 0; i <= 14; i++) { const t = -1 + i / 7; pts.push([cx + t * half * 1.03, cy + dy + (1 - t * t) * 34 - 16 + R(-4, 4)]); } pts.push([cx + r + 30, cy + dy - 16], [cx + r + 30, cy + r + 40], [cx - r - 30, cy + r + 40], [cx - r - 30, cy + dy - 16]); soft(pts, col, { sh: 5, deck: 1.4 }); });
  for (const [a, b, s] of [[-108, -30, 24], [-70, 58, 30], [30, 84, 22], [104, 30, 25], [-10, 128, 24], [118, -52, 17], [62, 118, 20], [-126, 38, 18], [10, 20, 12]]) crater(a, b, s);
  const lit = g.createRadialGradient(cx - 72, cy - 84, 10, cx - 40, cy - 46, r * 1.5); lit.addColorStop(0, 'rgba(255,228,185,0.42)'); lit.addColorStop(0.42, 'rgba(255,200,160,0)'); g.fillStyle = lit; g.fill(p);
  const night = new Path2D(); night.rect(cx - r - 10, cy - r - 10, r * 2 + 20, r * 2 + 20); night.arc(cx - 66, cy - 58, r * 1.16, 0, TAU);
  g.save(); g.clip(night, 'evenodd'); g.filter = `blur(${5 * S}px)`; g.fillStyle = 'rgba(48,14,72,0.55)'; g.fill(night, 'evenodd'); g.filter = 'none'; g.restore();
  g.restore();
  g.strokeStyle = 'rgba(255,190,150,0.8)'; g.lineWidth = 2.2; g.beginPath(); g.arc(cx, cy, r - 1, Math.PI * 0.8, Math.PI * 1.72); g.stroke();
  const tubeW = (pts) => { strip(pts, 8, '#c9cede', { sh: 4 }); line(pts, '#f4f6fb', 1.6); };
  lane([[1532, 248], [1580, 224], [1640, 232], [1704, 220], [1752, 248]], 7, '#f3b98a');
  lane([[1640, 232], [1622, 284], [1660, 320], [1724, 312]], 6, '#f3b98a');
  // base standing on the rim
  onRim(-151, 3, () => { dome(0, 0, 14); });
  onRim(-131, 3, () => { module_(0, 2, 40); });
  onRim(-108, 4, () => { dome(0, 0, 26); });
  onRim(-90, 2, () => { line([[0, 0], [0, -26]], '#6a7290', 2.4); line([[-6, -16], [6, -16]], '#6a7290', 1.4); dot(0, -28, 3, '#ffd477'); glow(0, -28, 12); });
  onRim(-76, 4, () => { module_(0, 2, 34); });
  onRim(-59, 2, () => { line([[0, 0], [0, -18]], '#6a7290', 3); ell(-2, -24, 13, 8, '#e6e8ee', { rot: -0.6 }); line([[-2, -24], [-12, -36]], '#6a7290', 1.3); dot(-12, -36, 2.4, '#ffd477'); });
  onRim(-42, 3, () => { dome(0, 0, 17); });
  astronaut(1668, 188); astronaut(1602, 190);
  // surface town
  tubeW([[1560, 224], [1590, 214], [1622, 222]]); tubeW([[1662, 220], [1690, 208], [1716, 214]]);
  module_(1546, 232, 36); dome(1640, 226, 34); dome(1730, 224, 19); module_(1692, 252, 38); dome(1582, 196, 15);
  solar(1668, 308, 3); solar(1678, 334, 3); solar(1540, 274, 2);
  rover(1584, 312); astronaut(1618, 278); astronaut(1598, 240); astronaut(1760, 276);
  // rocket on its pad
  g.save(); g.translate(1620, 366); g.translate(-1592, -348); ell(1592, 348, 24, 7, '#9aa2b8'); poly([[1583, 340], [1577, 348], [1586, 346]], '#d8615a'); poly([[1601, 340], [1607, 348], [1598, 346]], '#d8615a'); soft([[1592, 306, 1], [1601, 321], [1601, 345, 1], [1583, 345, 1], [1583, 321]], '#eef0f5', { sh: 3 }); win(1592, 322, 7, 7, { round: true, frame: '#d8615a' }); g.restore();
}
