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
  if (o.part !== 'water') { piece(shape(15), o.bank ?? '#e6d5a2', { sh: 1.5, rim: 1 });
  piece(shape(7), o.lip ?? '#8f8660', { sh: 0, rim: 0 }); }
  g.restore();
  if (o.part === 'bank') return;
  const water = shape(0, 0);
  const gr = g.createLinearGradient(c[0][0], c[0][1], c[n][0], c[n][1]); gr.addColorStop(0, '#8ccfd4'); gr.addColorStop(0.5, '#56a4ba'); gr.addColorStop(1, o.mouth ? '#79c3c4' : '#4e97b4');
  g.save(); if (o.sea) g.clip(path(spline(offset(COAST, 13), true, 5)));
  piece(water, gr, { sh: 0, rim: 0 });
  g.save(); g.clip(water);
  g.fillStyle = 'rgba(30,70,110,0.3)'; g.save(); g.clip(water); g.lineWidth = 7; g.strokeStyle = 'rgba(30,60,110,0.28)'; g.translate(0, 2.5); g.stroke(water); g.restore();
  for (let i = 6; i < n - 2; i += 5) { const t = i / n, [x, y] = c[i], w = widthAt(t), k = R(-0.28, 0.28) * w; const a = c[i - 3], b = c[i + 2]; line([[a[0] + k * 0.3, a[1] + k], [x + k * 0.3, y + k], [b[0] + k * 0.3, b[1] + k]], rnd() < 0.65 ? 'rgba(236,252,250,0.65)' : 'rgba(30,90,130,0.35)', R(0.8, 1.8)); }
  g.restore(); g.restore();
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
  soft([[308, 384], [322, 368], [344, 362], [356, 352], [378, 364], [400, 370], [412, 388], [384, 392], [366, 386], [350, 394], [336, 384]], '#e3e8f2', { sh: 4, deck: 1 });
  soft([[318, 378], [340, 366], [358, 362], [386, 374], [398, 383], [372, 382], [356, 378], [342, 386]], '#fbfcff', { sh: 2 });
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
const CANAL = [[634, 596], [600, 642], [522, 666], [440, 664], [362, 690], [270, 698], [180, 680], [105, 700], [40, 722], [-6, 728]];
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
  // canal leaves the main river: both banks first, then both waters, so the junction is open
  const RIVER = [[608, 398], [636, 436], [646, 482], [630, 532], [626, 586], [642, 634], [674, 682], [694, 728], [716, 770], [744, 808]];
  for (const part of ['bank', 'water']) { seed = 411; stream(RIVER, 4, 30, { mouth: true, part }); seed = 412; stream(CANAL, 13, 34, { mouth: true, part }); }
  // the river comes out from behind a snowy shoulder of rock
  soft([[566, 428], [578, 400], [596, 388], [610, 372], [628, 388], [648, 398], [660, 424], [636, 414], [612, 418], [590, 410]], '#97a8c3', { sh: 6, deck: 1 });
  soft([[586, 396], [598, 386], [610, 372], [624, 385], [634, 394], [620, 392], [612, 399], [602, 391]], '#f6f7fb', { sh: 2 });
  const north = [[232, 668], [300, 668], [352, 662], [430, 644], [520, 638], [598, 570]], south = [[120, 776], [220, 772], [300, 752], [368, 760], [450, 746], [520, 742], [548, 762]], cross = [[365, 662], [366, 694], [372, 730], [368, 760]], up = [[300, 668], [330, 620], [430, 604], [470, 644]];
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
  houses([[388, 592, (x, y) => longHall(x, y)], [424, 606, (x, y) => shop(x, y)], [462, 614, L(36)], [556, 604, (x, y) => teahouse(x, y)], [584, 580, (x, y) => kura(x, y)], [182, 660, L(34)], [222, 664, (x, y) => shop(x, y)], [514, 640, (x, y) => longHall(x, y)], [478, 644, L(30, '#f1dcc0')], [414, 648, (x, y) => moonGate(x, y)]]);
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
  const lanes = [[[648, 668], [730, 668], [820, 650], [900, 652], [958, 622]], [[900, 652], [960, 680], [1040, 662], [1110, 612], [1200, 590], [1262, 600], [1310, 612]], [[900, 652], [868, 712], [880, 756]], [[958, 622], [956, 594]], [[820, 650], [800, 590], [852, 536], [884, 500]], [[1110, 612], [1110, 540], [1096, 518]]];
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
  tree(682, 590, 19, '#7aa254', { fruit: '#d8504a' }); tree(1190, 532, 18, '#83a656'); tree(712, 712, 22, '#6f9a52'); tree(1148, 650, 15, '#7aa254', { fruit: '#d8504a' });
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
  stream([[1668, 650], [1700, 676], [1704, 708], [1724, 738], [1766, 752], [1812, 744], [1846, 722], [1870, 702], [1896, 692]], 7, 17, { bank: '#c9b070', lip: '#8fa45c', mouth: true, sea: true });
  const lanes = [[[1286, 606], [1370, 618], [1430, 664], [1490, 684], [1570, 690], [1650, 718], [1740, 700], [1790, 668], [1800, 630]], [[1430, 664], [1420, 580], [1490, 546], [1580, 552], [1680, 566], [1750, 602], [1800, 630]]];
  lanes.forEach((l) => lane(l, 8, '#dcb46c'));
  spurs([[1446, 536], [1508, 524], [1562, 542], [1388, 602], [1430, 650], [1706, 572], [1766, 592], [1760, 662], [1816, 644], [1430, 726], [1524, 722], [1590, 732], [1660, 724]], lanes, 6, '#dcb46c');
  { g.save(); g.translate(1712, 706); g.rotate(-0.25); rect(-12, -7, 24, 13, '#b98a5a', { sh: 3 }); for (let k = -8; k < 12; k += 4.8) line([[k, -6], [k, 5]], '#7a5236', 1); for (const s of [-8, 7]) line([[-12, s], [12, s]], '#7a5040', 1.8); g.restore(); }
  for (const [x, y] of [[1760, 706], [1802, 700]]) { rect(x - 18, y - 2, 36, 22, '#c99a63', { sh: 2.5 }); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) bush(x - 11 + i * 7.5, y + 5 + j * 6.5, 3, '#6f9f4c'); }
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
  camel(1356, 716, 0.7, false);  camel(1500, 660, 0.58, false);
  for (const [x, y] of [[1684, 632]]) bush(x, y, 9, '#7fa558', '#e8858e');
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
// ---------- Porchlight Bay ----------
const QUAY_TOP = [[62, 946], [110, 938], [168, 942], [214, 934], [262, 940], [296, 932], [352, 938], [402, 932], [446, 942], [486, 936], [540, 948], [566, 962]];
const QUAY_FRONT = [[558, 984], [500, 990], [430, 978], [330, 972], [232, 984], [170, 1000], [112, 996], [66, 984]];
function bayGround() {
  // the hill behind the street, with two dry-stone walls
  soft([[40, 940, 1], [48, 880], [86, 838], [134, 822], [196, 830], [244, 862], [290, 892], [352, 896], [398, 866], [446, 826], [506, 808], [556, 822], [584, 868], [590, 950, 1]], '#a9c468', { sh: 7, deck: 1.2 });
  soft([[52, 940, 1], [62, 896], [110, 872], [180, 870], [250, 894], [322, 906], [390, 898], [450, 876], [520, 872], [570, 896], [580, 950, 1]], '#bcd07c', { sh: 5, deck: 1 });
  for (const w of [[[70, 884], [112, 874], [176, 871], [238, 888]], [[408, 892], [452, 877], [516, 873], [566, 890]]]) { strip(w, 7, '#b8a999', { sh: 3 }); const c = spline(w, false, 9); c.forEach(([x, y], i) => ell(x, y + (i % 2), 4.2, 3, shade('#b8a999', R(-0.14, 0.2)), { sh: 0.6, rim: 0.6 })); }
  // way up from the square to Lantern Valley, and lanes on the hill
  lane([[322, 940], [330, 908], [312, 872], [330, 836], [318, 800], [300, 754]], 9);
  lane([[118, 870], [164, 866], [214, 874], [262, 894], [322, 908]], 7);
  lane([[322, 904], [388, 894], [436, 866], [488, 866], [542, 866]], 7);
  // cobbled quay
  const q = path(deckle(spline(QUAY_TOP.concat(QUAY_FRONT), true, 6), 0.7));
  piece(path(spline(QUAY_TOP.concat(QUAY_FRONT).map(([x, y]) => [x, y + (y > 965 ? 9 : 0)]), true, 6)), '#7f6a66', { sh: 6 });
  piece(q, '#d3bfa4', { sh: 2 });
  g.save(); g.clip(q); for (let r = 0; r < 12; r++) for (let x = 56 + (r % 2) * 6; x < 575; x += 12.5) ell(x + R(-1.5, 1.5), 934 + r * 6.4 + R(-1, 1), R(4.6, 5.8), 2.6, shade('#cdb89c', R(-0.14, 0.18)), { sh: 0, rim: 0.6, tex: 0 }); g.restore();
  line(QUAY_FRONT, '#efe2cc', 3);
  lane([[552, 964], [578, 970], [606, 973]], 9);
  // small shingle beach at the west end
  soft([[58, 992], [112, 1002], [170, 1005], [208, 996], [190, 1014], [144, 1032], [98, 1024], [66, 1010]], '#f1dca6', { sh: 2.5, deck: 1 });
  pier(232, 981, 76, 1, Math.PI / 2 - 0.1); pier(346, 971, 92, 1, Math.PI / 2); pier(456, 978, 70, 1, Math.PI / 2 + 0.13);
}
function crate(x, y, s = 1) { rect(x - 6 * s, y - 10 * s, 12 * s, 10 * s, '#b98a5a', { sh: 2 }); line([[x - 6 * s, y - 10 * s], [x + 6 * s, y]], '#7a5236', 1); line([[x - 6 * s, y - 5 * s], [x + 6 * s, y - 5 * s]], '#7a5236', 0.8); }
function barrel(x, y) { soft([[x - 4.5, y - 12], [x + 4.5, y - 12], [x + 6, y - 6], [x + 4.5, y], [x - 4.5, y], [x - 6, y - 6]], '#9a6844', { sh: 2 }); for (const k of [-9, -3]) line([[x - 5.4, y + k], [x + 5.4, y + k]], '#4f3a3a', 1.3); ell(x, y - 12, 4.5, 1.8, '#c99a6c', { sh: 0 }); }
function netRack(x, y, w) {
  for (const k of [-w / 2, w / 2]) line([[x + k, y], [x + k, y - 22]], '#6b4638', 2.2);
  const top = [[x - w / 2, y - 21], [x, y - 17], [x + w / 2, y - 21]], bot = [[x + w / 2 - 2, y - 4], [x + w * 0.2, y - 8], [x - w * 0.15, y - 2], [x - w / 2 + 2, y - 5]];
  const p = path(spline(top.concat(bot), true, 4)); g.save(); g.fillStyle = 'rgba(70,110,120,0.22)'; g.fill(p); g.clip(p);
  for (let k = -w; k < w; k += 5) { line([[x + k, y - 24], [x + k + 22, y]], '#4f6f74', 0.8); line([[x + k + 22, y - 24], [x + k, y]], '#4f6f74', 0.8); } g.restore();
  line(top, '#6b4638', 1.4); for (let k = -w / 2 + 5; k < w / 2 - 2; k += 9) ell(x + k, y - 19 + Math.cos(k / w * 3) * 2, 2.2, 2.2, '#d8615a', { sh: 1 });
}
function stall(x, y, col) { gshadow(x, y, 16, 3); for (const k of [-13, 13]) line([[x + k, y], [x + k, y - 28]], '#7a5040', 1.8); person(x, y - 7); rect(x - 15, y - 10, 30, 10, '#a9744a', { sh: 2 }); for (let k = 0; k < 4; k++) soft([[x - 11 + k * 6.5, y - 12, 1], [x - 7 + k * 6.5, y - 14], [x - 4 + k * 6.5, y - 12, 1], [x - 7 + k * 6.5, y - 10]], '#9fc0d4', { sh: 0.8, rim: 0.6 }); for (let k = 0; k < 6; k++) poly([[x - 17 + k * 5.7, y - 36], [x - 11.3 + k * 5.7, y - 36], [x - 10.5 + k * 6, y - 26], [x - 18 + k * 6, y - 26]], k % 2 ? '#fbf1dc' : col, { sh: 1.5 }); }
function upturned(x, y) { gshadow(x, y, 22, 4); soft([[x - 24, y, 1], [x - 17, y - 9], [x, y - 13], [x + 16, y - 9], [x + 25, y - 1, 1]], '#5f8f9c', { sh: 3 }); line([[x - 19, y - 6], [x, y - 10], [x + 19, y - 6]], '#f3e4c6', 1.4); line([[x - 22, y - 2], [x + 22, y - 3]], '#3f5f70', 1); }
function bay() {
  for (const [x, y, r] of [[78, 872, 17], [98, 856, 13], [248, 872, 16], [272, 890, 12], [386, 866, 13], [404, 846, 17], [562, 882, 14]]) tree(x, y, r, '#739c50');
  const C = (o) => (x, y) => cottage(x, y, { shutter: pick(['#4f7ca8', '#b9534a', '#6c8f5a']), door: pick(['#7a4a36', '#3f6a84', '#9a3f3a']), ...o });
  const at_ = (s, fn) => (x, y) => grow(x, y, s, () => fn(x, y));
  // houses climbing the slope
  houses([[122, 866, at_(0.94, C({ gable: true, w: 32, wall: '#f7efe0', roof: '#5d7f6a', chim: true, smoke: true }))], [170, 858, at_(1, C({ w: 40, wall: '#ee9e82', roof: '#4f6f94' }))], [214, 872, at_(0.9, (x, y) => tallHouse(x, y, '#c9dcae', '#b9534a'))],
    [438, 862, at_(0.92, (x, y) => gambrel(x, y, '#f4d479', '#4f6f94'))], [490, 846, at_(1, C({ w: 36, wall: '#a8cdd8', roof: '#b9534a', chim: true, smoke: true }))], [534, 866, at_(0.95, C({ gable: true, w: 30, rh: 20, wall: '#f2b8a0', roof: '#7a5a86' }))]]);
  // one joined, uneven street along the quay
  houses([[88, 946, at_(1.05, C({ gable: true, w: 34, wall: '#f6e2b8', roof: '#b9534a', chim: true, smoke: true }))], [124, 937, at_(1.02, (x, y) => tallHouse(x, y, '#a8cdd8', '#4f6f94'))], [168, 944, at_(1.08, C({ w: 42, wall: '#f2b8a0', roof: '#5d7f6a', dormer: true }))],
    [214, 934, at_(1.04, (x, y) => gambrel(x, y, '#f4d479', '#c96a44'))], [256, 942, at_(1.06, (x, y) => shopHouse(x, y, '#c9dcae', '#7a5a86'))], [292, 931, at_(0.92, (x, y) => tallHouse(x, y, '#e9c2d4', '#5d7f6a'))],
    [362, 939, at_(1.1, C({ gable: true, w: 40, wall: '#f7efe0', roof: '#4f6f94', timber: true, chim: true }))], [402, 932, at_(1.1, (x, y) => tallHouse(x, y, '#f4d479', '#b9534a'))], [442, 943, at_(1.04, (x, y) => shopHouse(x, y, '#8fb8cc', '#b9534a'))],
    [486, 935, at_(1.02, (x, y) => gambrel(x, y, '#ee9e82', '#5d7f6a'))], [530, 949, at_(1.05, C({ w: 38, wall: '#f7efe0', roof: '#c96a44', dormer: true, flowers: true }))]]);
  for (const [x, y] of [[60, 904], [150, 884], [280, 918], [368, 896], [568, 930]]) bush(x, y, 9, '#6f9a52', pick(['#e8606a', '#fbf4e4', '#f6d04e']));
  lighthouseSite(618, 978);
  // life on the quay
  netRack(112, 975, 40); stall(322, 956, '#c4524a'); stall(510, 978, '#3f7a8a');
  for (const [x, y, s] of [[176, 968, 1], [188, 970, 0.85], [181, 959, 0.8], [386, 964, 1], [398, 967, 0.8], [148, 972, 0.7]]) crate(x, y, s);
  for (const [x, y] of [[266, 966], [277, 970], [420, 966], [544, 978]]) barrel(x, y);
  netRack(296, 970, 26);
  for (const [x, y] of [[208, 980], [254, 976], [372, 969], [430, 973], [480, 984]]) { rect(x - 2.5, y - 6, 5, 6, '#4f4250', { sh: 2 }); ell(x, y - 6, 3.5, 1.8, '#6b5a68', { sh: 0 }); }
  g.strokeStyle = '#c9a060'; g.lineWidth = 1.6; for (const r of [7, 4.5, 2]) { g.beginPath(); g.ellipse(360, 968, r, r * 0.45, 0, 0, TAU); g.stroke(); }
  upturned(116, 1022); netRack(166, 1016, 30);
  for (const [x, y] of [[154, 958], [235, 968], [306, 966], [340, 962], [411, 958], [466, 971], [526, 966], [322, 878], [233, 1040], [346, 1036]]) person(x, y);
  sailboat(288, 1052, 0.9, false); sailboat(408, 1056, 0.78, true, '#f6c6a0', '#3f6a84'); sailboat(160, 1066, 0.6, true, '#fbf1dc', '#5d7f6a');
  soft([[360, 1010, 1], [392, 1012, 1], [385, 1022], [366, 1021]], '#4f7ca8', { sh: 3 }); person(376, 1014, '#e0a63e');
  bird(70, 1000, 0.7); bird(98, 986, 0.5); bird(540, 1052, 0.6);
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
  walkway([[760, 872], [830, 868], [880, 838], [905, 848]]);
  walkway([[930, 848], [990, 862], [1052, 846], [1100, 868]]);
  domeHab(905, 852, 30, () => { person(895, 851); shelf(918, 851); lamp(900, 832); }, 0.3);
  pod(1052, 832, 19, 0.22);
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
  for (const [x, y, s, c] of [[710, 1052, 1.3, '#ee7a70'], [838, 1064, 1.2, '#f2a04e'], [870, 1056, 0.8, '#c97ab8'], [1030, 1060, 1.1, '#f6c25a'], [1086, 1056, 1.4, '#ee7a70'], [1204, 1050, 1.1, '#c97ab8']]) coral(x, y, s, c);
  fanCoral(935, 1068, 30, '#c46aa8'); fanCoral(975, 1064, 20, '#ee7a70'); fanCoral(1178, 1062, 27, '#f2a04e'); fanCoral(748, 1064, 24, '#b88ad8'); 
  anemone(905, 1066, '#ee8ab0'); anemone(1010, 1072, '#b88ad8'); anemone(806, 1066, '#f2a04e'); anemone(1140, 1070, '#ee8ab0');
  for (const [x, y, h, c] of [[702, 1040, 104, '#7fa850'], [718, 1070, 76, '#5f9a50'], [868, 1080, 66, '#8aac4e'], [1056, 1082, 74, '#6f9a48'], [1214, 1058, 112, '#8aac4e'], [1102, 1040, 58, '#5f9a50']]) kelp(x, y, h, c);
  rock(858, 1074, 17, '#5c6a8a'); rock(1052, 1078, 22, '#5c6a8a'); rock(720, 1072, 18, '#6d7d9c');
  sub(1162, 934, true);
  turtle(1108, 795, 0.8, true);
  for (const [x, y, s, f, c] of [[712, 824, 0.8, false, '#f6b13e'], [732, 836, 0.65, false, '#f6b13e'], [714, 846, 0.55, false, '#f6b13e'], [996, 808, 0.85, true, '#ee7a70'], [1020, 820, 0.62, true, '#ee7a70'], [980, 824, 0.55, true, '#ee7a70'], [870, 972, 0.7, false, '#f4dc5a'], [1076, 968, 0.65, true, '#f4dc5a'], [848, 1000, 0.55, false, '#e8e2f4']]) fish(x, y, s, f, c);
  diver(1012, 892, '#4f7ca8', true); diver(860, 806, '#c4524a', false);
  for (const [x, y] of [[700, 812], [704, 798], [878, 796], [1070, 942], [858, 950], [1040, 990]]) { g.strokeStyle = '#d4f6f4'; g.lineWidth = 1.1; g.beginPath(); g.arc(x, y, R(2, 4.5), 0, TAU); g.stroke(); }
  g.globalCompositeOperation = 'screen'; for (const [x, w] of [[760, 30], [840, 14], [960, 40], [1100, 20]]) { const gr = g.createLinearGradient(0, 770, 0, 1050); gr.addColorStop(0, 'rgba(200,255,230,0.26)'); gr.addColorStop(1, 'rgba(200,255,230,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x, 750); g.lineTo(x + w, 750); g.lineTo(x + w * 2 - 70, 1060); g.lineTo(x - 90, 1060); g.fill(); }
  g.restore();
  for (const [x, y, r] of [[680, 848, 11], [690, 1040, 15], [1216, 790, 12], [1244, 1000, 11], [800, 762, 8]]) rock(x, y, r);
  line([[760, 800], [774, 796], [790, 800], [804, 797]], 'rgba(235,255,250,0.8)', 1.6); line([[1096, 790], [1110, 786], [1126, 790]], 'rgba(235,255,250,0.8)', 1.6);
}
// ---------- Wildwood: three layers of whole trees ----------
const shadowOval = (x, y, rx) => { g.fillStyle = 'rgba(18,30,45,0.28)'; g.beginPath(); g.ellipse(x + rx * 0.35, y + 1, rx, rx * 0.22, 0, 0, TAU); g.fill(); };
function broad(x, y, h, col, trunk = '#533b33') { // trunk, boughs and a lobed crown cut as one piece
  const r = h * 0.3, cy = y - h * 0.66, w = h * 0.045 + 1;
  shadowOval(x, y, r * 0.8);
  poly([[x - w * 1.8, y], [x - w, y - h * 0.16], [x - w * 0.7, cy], [x + w * 0.7, cy], [x + w, y - h * 0.16], [x + w * 1.9, y]], trunk, { sh: 3 });
  line([[x, y - h * 0.36], [x - r * 0.55, cy + r * 0.2]], trunk, w * 0.8); line([[x, y - h * 0.44], [x + r * 0.55, cy + r * 0.1]], trunk, w * 0.7);
  const lobes = [[-0.62, 0.22, 0.56], [0.64, 0.18, 0.54], [-0.4, -0.42, 0.6], [0.42, -0.4, 0.58], [0, -0.7, 0.56], [0, 0.08, 0.8]];
  const n = 40, pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * TAU; let far = r * 0.5; for (const [a0, b0, k] of lobes) { const ox = a0 * r, oy = b0 * r, rr = k * r, d = Math.cos(a) * ox + Math.sin(a) * oy, q = d * d - (ox * ox + oy * oy - rr * rr); if (q > 0) far = Math.max(far, d + Math.sqrt(q)); } far *= i % 2 ? 0.95 : 1.02; pts.push([x + Math.cos(a) * far, cy + Math.sin(a) * far]); }
  const p = path(spline(pts, true, 4)); piece(p, col, { sh: 6, sa: 0.45 });
  g.save(); g.clip(p);
  blob(x - r * 0.3, cy - r * 0.45, r * 0.78, r * 0.6, shade(col, 0.11), { sh: 3, n: 13, j: 0.12 });
  blob(x + r * 0.45, cy + r * 0.55, r * 0.9, r * 0.45, shade(col, -0.18), { sh: 2, n: 11 });
  g.restore();
  for (let j = 0; j < r * 1.1; j++) { const a = R(0, TAU), q = Math.sqrt(rnd()) * 0.95, ly = Math.sin(a) * r * q; leaf(x + Math.cos(a) * r * q * 1.05, cy + ly, R(2.6, 4.6), R(-1.3, 0.3), shade(col, ly < 0 ? R(0.14, 0.3) : -R(0.1, 0.22))); }
}
function birch(x, y, h, col) { // tall pale trunk, small high crown: animals show between them
  const w = h * 0.028 + 1.4;
  shadowOval(x, y, h * 0.14);
  poly([[x - w * 1.4, y], [x - w * 0.8, y - h * 0.75], [x + w * 0.8, y - h * 0.75], [x + w * 1.4, y]], '#d9d3c4', { sh: 4 });
  for (let k = 8; k < h * 0.7; k += R(7, 13)) line([[x - w * R(0.2, 1), y - k], [x + w * R(0, 0.7), y - k - 1]], '#4a3d44', 1.4);
  const cy = y - h * 0.8;
  line([[x, y - h * 0.6], [x - h * 0.13, cy]], '#d9d3c4', w * 0.6);
  for (const [a, b, k, s] of [[-0.12, 0.04, 0.13, -0.08], [0.13, 0.02, 0.12, -0.02], [0, -0.09, 0.15, 0.1]]) { blob(x + a * h, cy + b * h, k * h, k * h * 0.85, shade(col, s), { sh: 4, n: 15, j: 0.12 }); for (let j = 0; j < k * h * 0.7; j++) leaf(x + a * h + R(-0.8, 0.8) * k * h, cy + b * h + R(-0.7, 0.7) * k * h, R(2.2, 3.8), R(-1.3, 0.3), shade(col, rnd() < 0.55 ? R(0.18, 0.34) : -0.16)); }
}
function fir(x, y, h, col) { shadowOval(x, y, h * 0.22); spruce(x, y, h, col, false); }
function woodGround() {
  g.save(); g.clip(landPath);
  soft([[1232, 852], [1290, 806], [1350, 816], [1420, 786], [1490, 808], [1530, 780], [1610, 800], [1690, 774], [1760, 802], [1850, 772], [1990, 790], [1990, 1150], [1232, 1150]], '#4c7a48', { sh: 8, deck: 2 });
  soft([[1240, 958], [1320, 918], [1420, 930], [1500, 960], [1640, 912], [1740, 900], [1850, 930], [1990, 920], [1990, 1150], [1232, 1150]], '#578349', { sh: 5, deck: 2 });
  g.restore();
  stream([[1530, 800], [1546, 846], [1556, 884], [1574, 920], [1590, 958], [1584, 1002], [1564, 1048], [1560, 1100]], 9, 46, { bank: '#b9b27c', lip: '#44603f' });
}
function wildwood() {
  const G = (x, y, s, c, h) => oak(x, y, s, c, h);
  // layer 1: far and dark, hides where the stream comes from
  const far = [['#27483f', '#2d5047', '#234139']];
  for (const [x, y, h, k] of [[1296, 846, 52, 0], [1324, 832, 62, 1], [1352, 848, 56, 0], [1380, 830, 58, 1], [1406, 842, 66, 0], [1436, 828, 54, 1], [1462, 846, 60, 1], [1492, 832, 64, 0], [1518, 850, 56, 1], [1546, 836, 62, 0], [1574, 848, 54, 1], [1600, 828, 60, 0], [1630, 842, 68, 1], [1660, 826, 54, 0], [1690, 844, 58, 1], [1718, 826, 64, 0], [1746, 846, 56, 0], [1776, 832, 66, 1], [1806, 848, 54, 0], [1834, 826, 62, 1], [1864, 842, 66, 0], [1894, 828, 58, 1], [1924, 846, 62, 0], [1950, 830, 60, 1]])
    if (k) fir(x, y, h, pick(far[0])); else broad(x, y + 2, h * 0.95, pick(far[0]), '#2f2a30');
  // layer 2: mid wood
  const mid = ['#376545', '#3f6f46', '#315c48'];
  for (const [x, y, h, k] of [[1278, 912, 92, 1], [1316, 888, 80, 0], [1500, 884, 76, 1], [1472, 900, 90, 0], [1610, 886, 82, 1], [1642, 904, 88, 0], [1686, 878, 70, 1], [1768, 886, 84, 0], [1812, 870, 90, 1], [1924, 900, 100, 0], [1850, 900, 72, 1]])
    if (k) fir(x, y, h, pick(mid)); else broad(x, y, h, pick(mid));
  broad(1392, 890, 84, '#487a47');
  broad(1523, 838, 58, '#2d5047', '#2f2a30');
  // broken light on the floor, with shadows laid across it
  for (const [cx, cy, rx, ry, n] of [[1700, 966, 120, 50, 46], [1432, 1008, 82, 34, 22]]) for (let i = 0; i < n; i++) { const a = R(0, TAU), q = Math.sqrt(rnd()); leaf(cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q, R(4, 11), R(-0.5, 0.2), `rgba(206,224,120,${R(0.18, 0.42)})`); }
  for (const [a, b, c, d] of [[1640, 930, 1760, 990], [1676, 918, 1796, 976], [1380, 992, 1470, 1030]]) line([[a, b], [c, d]], 'rgba(24,50,48,0.2)', 7);
  for (let i = 0; i < 260; i++) { const x = R(1260, 1910), y = R(900, 1070); if (Math.abs(x - 1578) < 45) continue; if (rnd() < 0.6) tuft(x, y, pick(['#6f9a4c', '#3d663c', '#7fa650'])); else leaf(x, y, R(2, 3.5), R(-1.5, 1.5), pick(['#c99a45', '#9ab455', '#b9743f'])); }
  // animals, half among the trunks
  deer(1442, 930, 0.66, true, false);
  birch(1464, 944, 120, '#8aae54');
  G(1346, 964, 0.74, '#5a9452', true); owl(1348, 925, 0.64);
  bush(1304, 968, 18, '#4f8246'); bush(1414, 950, 15, '#4f8246', '#d8504a');
  deer(1664, 966, 1.08, true); deer(1726, 952, 0.58, true, false);
  birch(1622, 950, 96, '#9ab85a');
  G(1874, 958, 0.72, '#679a4c', false);
  bear(1800, 996, 0.96, true); birch(1836, 1008, 134, '#86a850'); bush(1840, 1012, 20, '#4f8246', '#8a6ad0');
  bear(1736, 1030, 0.5, true); bush(1766, 1036, 12, '#5a8c48');
  fox(1446, 1022, 1.14, false); bush(1390, 1024, 21, '#4f8246'); bush(1496, 1038, 12, '#5a8c48', '#d8504a');
  // layer 3: near trees framing the corner
  broad(1270, 1044, 110, '#33603f'); fir(1304, 1052, 78, '#2c5646'); broad(1906, 1062, 128, '#35643f'); fir(1864, 1068, 82, '#2c5646');
  // log, rocks, stepping stones
  strip([[1636, 1052], [1744, 1040]], 21, '#8a5e44', { sh: 6 }); ell(1636, 1052, 7, 10.5, '#d9ad7c', { sh: 2 }); g.strokeStyle = '#a8784e'; g.lineWidth = 0.9; for (const r of [3, 6]) { g.beginPath(); g.ellipse(1636, 1052, r * 0.6, r, 0, 0, TAU); g.stroke(); } line([[1652, 1047], [1696, 1043]], '#62402f', 1.2); blob(1708, 1033, 16, 4, '#7fa850', { sh: 1 }); mushroom(1688, 1036, 0.8);
  for (const [x, y, r] of [[1545, 884, 7], [1617, 966, 11], [1556, 1014, 9], [1530, 1060, 13], [1596, 1046, 8]]) rock(x, y, r);
  for (const [x, y] of [[1564, 961], [1585, 967], [1606, 962]]) ell(x, y, 10, 5, '#c9c2c4', { sh: 3 });
  for (const [x, y, f] of [[1772, 1056, true], [1800, 1066, false]]) at(x, y, 1, f, () => { soft([[-9, -2], [-9, -11], [0, -13], [7, -9], [7, 0], [-4, 1]], '#c7a78a', { sh: 2.5 }); ell(8, -14, 5.5, 5, '#c7a78a'); ell(6, -23, 2, 7, '#c7a78a', { rot: -0.2 }); ell(11, -22, 2, 7, '#b8967a', { rot: 0.3 }); dot(10, -15, 1.1, '#2d1f24'); ell(-10, -7, 3.6, 3.6, '#fbf4e8'); });
  fox(1372, 1058, 0.6, false);
  for (const [x, y, s, c] of [[1268, 1076, 2.2, '#2f5c40'], [1340, 1088, 1.7, '#3f7246'], [1430, 1086, 1.3, '#4f8246'], [1500, 1090, 1.8, '#3f7246'], [1650, 1092, 1.6, '#2f5c40'], [1712, 1094, 2.0, '#3f7246'], [1826, 1090, 1.8, '#2f5c40'], [1802, 1016, 1, '#3f7246']]) fern(x, y, s, c);
  for (const [x, y, s] of [[1312, 1000, 1.1], [1324, 1006, 0.8], [1408, 1042, 1], [1820, 1040, 1.1], [1668, 1006, 0.8]]) mushroom(x, y, s);
  bird(1608, 800, 0.7, '#f0b84e'); bird(1760, 786, 0.55, '#f8f2e6');
  for (const [x, y] of [[1425, 900], [1506, 946], [1650, 915], [1756, 912], [1640, 1022], [1310, 1010], [1890, 975]]) { glow(x, y, 11, '255,230,120', 0.8); dot(x, y, 1.8, '#fff2a8'); }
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
