// ---------- layout ----------
function offset(pts, d) { // outward offset of a closed control polygon (clockwise on screen)
  return pts.map((p, i) => { const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length]; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [p[0] + dy / l * d, p[1] - dx / l * d]; });
}
function wave(y, amp, len, col, sh = 5, fill) {
  const pts = [[-40, H + 40]], ph = R(0, 9);
  for (let x = -40; x <= W + 40; x += 12) pts.push([x, y + Math.sin(x / len + ph) * amp + Math.sin(x / (len * 0.37) + ph * 2) * amp * 0.45 + R(-0.7, 0.7)]);
  pts.push([W + 40, H + 40]);
  piece(path(pts), col, { sh, grad: fill, sa: 0.3 });
}
const hgrad = (stops) => { const gr = g.createLinearGradient(0, 0, W, 0); stops.forEach(([p, c]) => gr.addColorStop(p, c)); return gr; };
function sky() {
  g.fillStyle = '#22305a'; g.fillRect(0, 0, W, H);
  const rows = [['#2c4a72', '#6f9fc4', '#34315f'], ['#3b6488', '#84b4d2', '#3b3567'], ['#528aa6', '#9cc8dc', '#4a3d70'], ['#77acbf', '#b8dae2', '#6a4c7a'], ['#a3cdd4', '#d6e8e4', '#a8708a'], ['#cfe4e2', '#f6e6cf', '#e0a48c']];
  rows.forEach((r, i) => wave(26 + i * 52, 13, 120, r[0], 7, hgrad([[0, r[0]], [0.3, r[0]], [0.45, r[1]], [0.62, r[1]], [0.78, r[2]], [1, r[2]]])));
}
function star(x, y, r) { poly([[x, y - r], [x + r * 0.25, y - r * 0.25], [x + r, y], [x + r * 0.25, y + r * 0.25], [x, y + r], [x - r * 0.25, y + r * 0.25], [x - r, y], [x - r * 0.25, y - r * 0.25]], '#fff1c4', { sh: 1, rim: 0 }); glow(x, y, r * 2.4, '255,235,180', 0.4); }
function aurora() {
  g.save();
  [['#6fd9b0', 62, 0.75], ['#8fe6c4', 92, 0.55], ['#a48ad6', 36, 0.65]].forEach(([c, y, a], k) => {
    g.globalAlpha = a;
    const top = [], bot = [];
    for (let x = -30; x <= 620; x += 26) { const b = y + Math.sin(x / 95 + k * 1.3) * 26 - x * 0.02; const fade = Math.sin(Math.PI * (x + 30) / 650); top.push([x, b - 10 * fade - 3]); bot.push([x, b + 22 * fade + 3 + ((x / 26) % 2 ? 16 * fade : 0)]); }
    const ap = path(spline(top.concat(bot.slice().reverse()), true, 5)); piece(ap, c, { sh: 5, sa: 0.25 });
    g.save(); g.clip(ap); for (let x = -30; x < 620; x += R(6, 13)) { const b = y + Math.sin(x / 95 + k * 1.3) * 26 - x * 0.02; line([[x, b - 16], [x + 7, b + 40]], rnd() < 0.6 ? 'rgba(235,255,240,0.45)' : 'rgba(40,50,110,0.3)', R(1.5, 4)); } g.restore();
  });
  g.restore();
}
function cloud(x, y, w, h, col = '#fdf6ea', sh = 6) {
  const cs = [];
  const n = Math.max(3, Math.round(w / h));
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; const r = h * (0.45 + 0.5 * Math.sin(Math.PI * t)) * R(0.8, 1.1); cs.push([x - w / 2 + t * w, y - r * 0.25, r]); }
  const top = [], x0 = cs[0][0] - cs[0][2], x1 = cs[n - 1][0] + cs[n - 1][2];
  for (let px = x0; px <= x1; px += 2) { let m = y; for (const [cx, cy, r] of cs) if (Math.abs(px - cx) < r) m = Math.min(m, cy - Math.sqrt(r * r - (px - cx) ** 2) * 0.85); top.push([px, m]); }
  top.push([x1 - 8, y + h * 0.22], [(x0 + x1) / 2, y + h * 0.3], [x0 + 8, y + h * 0.22]);
  piece(path(top.map(([a, b]) => [x + (a - x) * 1.07, b + 7])), shade(col, -0.13), { sh, sa: 0.28 });
  piece(path(top), col, { sh: 4, sa: 0.28 });
  for (const [cx, cy, r] of cs) { g.strokeStyle = 'rgba(150,150,190,0.35)'; g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cy + 3, r * 0.55, Math.PI * 1.1, Math.PI * 1.75); g.stroke(); }
}
// ---------- mountains ----------
function peak(x, y, w, h, col, snow = '#f6f5fa') {
  const L = [x - w / 2, y], Rr = [x + w / 2, y], T = [x + R(-8, 8), y - h];
  const lerp = (a, b, t, j = 0) => [a[0] + (b[0] - a[0]) * t + j, a[1] + (b[1] - a[1]) * t + R(-3, 3)];
  const l1 = lerp(L, T, 0.33, -6), l2 = lerp(L, T, 0.67, 5), r1 = lerp(Rr, T, 0.67, -4), r2 = lerp(Rr, T, 0.33, 7);
  poly([L, l1, l2, T, r1, r2, Rr], col, { sh: 7, deck: 0.9 });
  poly([T, r1, r2, Rr, [x + w * 0.12, y], lerp(T, [x + w * 0.02, y], 0.55, 10)], shade(col, -0.16), { sh: 0, deck: 0.8 });
  g.save(); g.clip(path([L, l1, l2, T, r1, r2, Rr]));
  for (const [f, k] of [[0.42, -0.07], [0.24, -0.14]]) { const pts = []; for (let i = 0; i <= 10; i++) pts.push([x - w / 2 + w * i / 10, y - h * f + (i % 2 ? -h * 0.06 : h * 0.04) + R(-4, 4)]); pts.push([x + w / 2 + 4, y + 8], [x - w / 2 - 4, y + 8]); poly(pts, shade(col, k), { sh: 4, deck: 1 }); }
  for (const a of [-0.22, -0.08, 0.2, 0.3]) line([[x + a * w * 0.4, y - h * 0.55], [x + a * w * 0.8, y - h * 0.34], [x + a * w * 1.15, y - h * 0.12]], shade(col, a < 0 ? 0.3 : -0.3), 1.6);
  g.restore();
  const sl = lerp(L, T, 0.6, 3), sr = lerp(Rr, T, 0.58, -2), my = y - h * 0.6;
  poly([sl, l2[1] < sl[1] ? l2 : sl, T, r1, sr, [x + w * 0.11, my - 8], [x + w * 0.04, my + h * 0.12], [x - w * 0.03, my - 4], [x - w * 0.09, my + h * 0.08], [x - w * 0.14, my - 6]], snow, { sh: 2.5, deck: 0.8 });
  poly([T, r1, sr, [x + w * 0.11, my - 8], [x + w * 0.05, my + h * 0.07]], '#cdd4e8', { sh: 0, deck: 0.5 });
  for (const [a, b] of [[-0.26, 0.34], [-0.12, 0.22], [0.24, 0.3], [-0.33, 0.14], [0.08, 0.16]]) { const px = x + a * w, py = y - b * h; poly([[px - w * 0.05, py + h * 0.14], [px, py], [px + w * 0.025, py + h * 0.06], [px + w * 0.06, py + h * 0.15]], shade(col, a < 0 ? 0.14 : -0.26), { sh: 1.5, deck: 0.7 }); }
}
function mountains() {
  peak(70, 345, 270, 185, '#7d8fb4'); peak(330, 340, 300, 215, '#7284ab'); peak(545, 385, 230, 155, '#7f93b6');
  peak(-20, 385, 210, 120, '#8fa4c2'); peak(195, 368, 220, 125, '#8da2c1'); peak(455, 392, 200, 110, '#93a9c6');
  for (const [x, y, rx] of [[40, 318, 90], [190, 322, 100], [360, 330, 80], [500, 348, 90], [560, 372, 45]]) { blob(x, y, rx, 20, '#5f7f8e', { sh: 4, n: 15 }); for (let i = 0; i < rx / 7; i++) spruce(x + R(-rx, rx) * 0.85, y + R(-6, 10), R(20, 34), pick(['#42686e', '#4f767a']), rnd() < 0.6); }
}
function sea() {
  [['#8cc7c9', 318], ['#77bac4', 372], ['#65acbd', 452], ['#549db5', 548], ['#478dab', 660], ['#3d7ea1', 776], ['#357096', 892], ['#2e628a', 998]].forEach(([c, y], i) => wave(y, 6 + i, 80 + i * 6, c, 7));
}
const COAST = [[-60, 345], [150, 322], [360, 334], [520, 376], [640, 436], [770, 434], [930, 404], [1110, 434], [1250, 454], [1420, 442], [1600, 420], [1785, 442], [1868, 520], [1885, 630], [1850, 715], [1975, 760], [1975, 1140], [1400, 1140], [1300, 1064], [1238, 962], [1270, 860], [1215, 790], [1070, 752], [900, 752], [720, 780], [662, 845], [682, 940], [658, 1035], [590, 1062], [520, 1008], [430, 985], [330, 978], [225, 990], [130, 1045], [30, 1010], [22, 880], [85, 788], [30, 705], [55, 600], [10, 540], [-60, 520]];
let landPath;
function land() {
  soft(offset(COAST, 38), '#79c3c4', { sh: 5, deck: 1.4 });
  soft(offset(COAST, 23), '#9dd8cd', { sh: 4, deck: 1.4 });
  soft(offset(COAST, 11), '#f4f3e4', { sh: 3, deck: 1.8 });
  soft(offset(COAST, 4).map(([x, y]) => [x, y + 10]), '#9b6b55', { sh: 4, deck: 1.2 });
  soft(offset(COAST, 4).map(([x, y]) => [x, y + 4]), '#ba8a66', { sh: 2, deck: 1.2 });
  landPath = path(deckle(spline(COAST, true, 5), 0.9));
  piece(landPath, '#a9c66e', { sh: 3 });
  g.save(); g.clip(landPath);
  const reg = (pts, col, sh = 4) => soft(pts, col, { sh, deck: 1.3 });
  // snow -> rock -> sage
  reg([[-80, 290], [700, 380], [700, 470], [640, 520], [520, 575], [330, 548], [160, 580], [-80, 560]], '#a7bc92');
  reg([[-80, 290], [640, 370], [680, 450], [590, 500], [480, 548], [320, 522], [150, 552], [-80, 535]], '#c3cbc6');
  reg([[-80, 290], [600, 360], [640, 440], [555, 478], [450, 525], [300, 496], [140, 528], [-80, 510]], '#e6e9f0');
  reg([[-80, 300], [520, 350], [580, 420], [440, 492], [280, 470], [120, 505], [-80, 490]], '#f4f5f8', 3);
  // meadow -> straw -> sand
  reg([[1130, 390], [1990, 390], [1990, 850], [1560, 800], [1350, 780], [1230, 700], [1275, 590], [1180, 510]], '#c6c873');
  reg([[1180, 390], [1990, 390], [1990, 820], [1590, 780], [1380, 755], [1270, 680], [1315, 580], [1215, 500]], '#e0c67a');
  reg([[1245, 390], [1990, 390], [1990, 800], [1620, 755], [1420, 730], [1320, 660], [1360, 570], [1270, 490]], '#f0d492');
  // lantern valley greens
  reg([[-20, 570], [110, 530], [270, 555], [440, 545], [600, 525], [655, 610], [615, 725], [500, 792], [300, 772], [120, 760], [-10, 690]], '#8db466');
  reg([[30, 590], [160, 556], [300, 590], [455, 570], [585, 560], [612, 640], [560, 725], [420, 760], [250, 735], [90, 725]], '#9fc271', 3);
  // bay
  reg([[20, 800], [190, 752], [420, 775], [610, 790], [720, 830], [720, 1090], [-20, 1090]], '#bcd07c');
  // wildwood forest floor
  reg([[1210, 800], [1320, 732], [1470, 772], [1640, 738], [1790, 778], [1990, 722], [1990, 1150], [1200, 1150]], '#8aaa5c');
  reg([[1235, 835], [1340, 772], [1480, 810], [1640, 775], [1800, 818], [1990, 765], [1990, 1150], [1230, 1150]], '#628c4f');
  reg([[1270, 900], [1420, 842], [1590, 872], [1760, 850], [1990, 858], [1990, 1150], [1290, 1150]], '#537e49');
  g.restore();
}
function tufts() { // fine meadow detail
  const spots = [[760, 500], [830, 700], [1120, 690], [1160, 540], [700, 620], [1010, 725], [760, 735], [1180, 620], [880, 455], [1060, 470], [140, 565], [560, 750], [130, 735], [70, 860], [600, 830], [650, 560], [1210, 740], [720, 460]];
  for (const [x, y] of spots) for (let i = 0; i < 7; i++) { const px = x + R(-45, 45), py = y + R(-18, 18); if (rnd() < 0.65) tuft(px, py, '#6f9450'); else flower(px, py, pick(['#fbf4e4', '#f3c34c', '#e8858e', '#b79ad8'])); }
}
const river = (pts, w, w2) => { strip(pts, w + 12, '#e3d3a0', { w2: w2 + 14, deck: 0.8, sh: 2 }); strip(pts, w + 4, '#eaf4ee', { w2: w2 + 5, sh: 1.5 }); strip(pts, w, '#62afc0', { w2, sh: 1 }); line(pts.map(([x, y]) => [x - w * 0.12, y]), 'rgba(235,250,248,0.55)', 1.4); line(pts.map(([x, y]) => [x + w * 0.18, y + 3]), 'rgba(40,100,140,0.35)', 1.2); };
const lane = (pts, w = 9, col = '#e9d4a6') => strip(pts, w, col, { deck: 0.7, sh: 1.2 });
// ---------- Frostfjord ----------
function longhouse(...a) { grow(a[0], a[1], 1.06, () => longhouse_(...a)); }
function longhouse_(x, y, w, flip) {
  at(x, y, w / 80, flip, () => {
    ell(4, 2, 46, 6, '#c2cbdc', { sh: 0, tex: 0, rim: 0 });
    poly([[-36, 0], [-34, -17], [34, -17], [36, 0]], '#8a5a40', { sh: 3 });
    for (let i = -28; i <= 30; i += 7) line([[i, -1], [i, -16]], '#66402f', 0.9);
    door(-6, 0, 9, 14, '#4f3128'); win(-22, -11, 6, 6); win(11, -11, 6, 6); win(24, -11, 6, 6);
    const roof = spline([[-45, -13, 1], [-37, -28], [-31, -46, 1], [-12, -38], [10, -38], [31, -46, 1], [37, -28], [45, -13, 1], [20, -17], [-20, -17]], true, 4);
    tiles(roof, '#6d5149', -46, -13, -46, 46, 7, 6);
    soft([[-33, -46, 1], [-12, -40], [10, -40], [33, -46, 1], [30, -37], [20, -33], [12, -35], [3, -30], [-7, -34], [-16, -31], [-25, -36], [-31, -35]], '#fafbff', { sh: 2 });
    for (const s of [-1, 1]) { line([[s * 44, -13], [s * 31, -46], [s * 25, -55], [s * 29, -59]], '#a8714a', 2.8, false); line([[s * 23, -40], [s * 35, -54]], '#a8714a', 2.2); dot(s * 30, -59, 1.8, '#a8714a'); }
    soft([[-46, -12], [-30, -17], [-18, -16], [-30, -12]], '#f4f6fb', { sh: 1 }); soft([[46, -12], [30, -17], [18, -16], [30, -12]], '#f4f6fb', { sh: 1 });
    soft([[-46, 1], [-38, -5], [-30, 1]], '#f8f9fd', { sh: 1 }); soft([[28, 1], [37, -6], [47, 2]], '#f8f9fd', { sh: 1 });
  });
}
function hall(x, y, w) {
  at(x, y, w / 50, false, () => {
    ell(3, 2, 32, 5, '#c2cbdc', { sh: 0, tex: 0, rim: 0 });
    poly([[-19, 0], [-19, -18], [0, -36], [19, -18], [19, 0]], '#96633f', { sh: 3 });
    for (let i = -14; i <= 15; i += 5.6) line([[i, -1], [i, -18 - (19 - Math.abs(i)) * 0.8]], '#6c432e', 0.9);
    door(0, 0, 10, 15, '#4f3128'); win(-12, -12, 5, 6); win(12, -12, 5, 6); win(0, -26, 5, 5, { round: true });
    for (const s of [-1, 1]) { tiles([[0, -46], [s * 27, -13], [s * 23, -8], [0, -36]], s < 0 ? '#76584d' : '#5c433e', -46, -8, -28, 28, 8, 5); strip([[0, -46], [s * 13, -31], [s * 27, -13]], 4.5, '#f7f9fd', { sh: 2 }); line([[s * 22, -13], [-s * 6, -52], [-s * 11, -54]], '#b57c50', 2.6, false); }
    soft([[-28, 2], [-20, -5], [-11, 2]], '#f8f9fd', { sh: 1 }); soft([[12, 2], [21, -4], [30, 3]], '#f8f9fd', { sh: 1 });
  });
}
function rack(x, y) { for (const dx of [-16, 16]) { line([[x + dx - 4, y], [x + dx, y - 20]], '#7a5040', 2); line([[x + dx + 4, y], [x + dx, y - 20]], '#7a5040', 2); } line([[x - 18, y - 19], [x + 18, y - 19]], '#7a5040', 2); for (let i = -11; i <= 11; i += 5.5) soft([[x + i, y - 19], [x + i + 2.4, y - 13], [x + i, y - 8], [x + i + 1.8, y - 5], [x + i - 1.8, y - 5], [x + i, y - 8], [x + i - 2.4, y - 13]], '#c9a882', { sh: 1, rim: 0.6 }); }
function pier(x, y, len, dir = 1, ang = 0) { g.save(); g.translate(x, y); g.rotate(ang); for (let i = 6; i < len; i += 14) rect(i - 2, 0, 4, 12, '#6b4638'); rect(0, -5, len, 9, '#b98a5e'); for (let i = 7; i < len; i += 7) line([[i, -5], [i, 4]], '#8a6244', 0.9); g.restore(); }
function floe(x, y, r) { soft(blobPts(x, y + 4, r, r * 0.42, 7, 0.25), '#a9cfdc', { sh: 3 }); soft(blobPts(x, y, r, r * 0.42, 7, 0.2), '#f7f9fc', { sh: 2 }); }
function frostfjord() {
  const f = [[-60, 505], [70, 492], [170, 462], [255, 432], [262, 395], [318, 360], [335, 322]];
  strip(f, 96, '#dfe8f2', { w2: 18, deck: 1.4, sh: 3 }); strip(f, 80, '#86b6cc', { w2: 12, deck: 1, sh: 3 }); strip(f, 56, '#5f98b8', { w2: 5, deck: 1, sh: 2.5 }); strip(f, 30, '#467ea6', { w2: 2, deck: 1, sh: 2.5 });
  for (const [x, y, r] of [[36, 478, 13], [145, 492, 9], [221, 425, 7], [300, 385, 5], [100, 520, 10]]) floe(x, y, r);
  const sp = (x, y, h) => spruce(x, y, h, pick(['#3f6b66', '#4a766c', '#386064']));
  for (const [x, y, h] of [[22, 372, 36], [46, 380, 48], [72, 370, 33], [386, 352, 34], [410, 362, 46], [437, 355, 31], [498, 378, 40], [524, 386, 30], [180, 345, 27], [204, 352, 36]]) sp(x, y, h);
  longhouse(122, 412, 70, false); hall(208, 394, 42); longhouse(62, 440, 62, true); longhouse(390, 410, 62, false); hall(478, 436, 56);
  lane([[130, 415], [160, 430], [130, 442], [70, 444]], 6, '#cfd5e3'); lane([[390, 414], [420, 444], [480, 436], [505, 470], [560, 480]], 6, '#cfd5e3');
  for (const [x, y, h] of [[258, 362, 28], [346, 398, 32], [538, 438, 44], [562, 446, 34], [585, 436, 27], [15, 432, 40]]) sp(x, y, h);
  pier(152, 522, 36, 1, -1.4);
  longship(122, 492, 0.95, false); longship(292, 442, 0.62, true);
  longhouse(350, 490, 66, false); longhouse(452, 505, 56, false); hall(234, 532, 48); longhouse(554, 482, 52, true);
  rack(292, 512); rack(516, 520);
  for (const [x, y, h] of [[18, 565, 46], [42, 555, 34], [160, 552, 38], [183, 560, 28], [396, 532, 36], [590, 508, 40], [612, 520, 30], [315, 540, 26]]) sp(x, y, h);
  for (const [x, y] of [[150, 425], [278, 536], [424, 446], [368, 508], [496, 504]]) person(x, y);
  // woodpile and fire
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) ell(390 + i * 8 + r * 4, 500 - r * 7, 4, 4, '#c79a6a', { sh: 1.2 });
  grow(430, 530, 1.3, () => { glow(430, 525, 34); line([[422, 531], [438, 527]], '#6b4638', 3); line([[422, 527], [438, 531]], '#6b4638', 3); soft([[425, 528], [430, 516], [433, 522], [435, 528]], '#ff9a3c', { sh: 1 }); soft([[428, 528], [430, 522], [432, 528]], '#ffe27a', { sh: 0 }); }); person(415, 535); person(447, 533);
}
// ---------- Cloudrest ----------
function island(x, y, w, d) {
  const under = (k, dk, col, sh) => poly([[x - w / 2 * k, y + 6], [x - w * 0.38 * k, y + d * 0.35 * dk], [x - w * 0.24 * k, y + d * 0.45 * dk], [x - w * 0.12 * k, y + d * 0.85 * dk], [x + w * 0.02, y + d * dk], [x + w * 0.1 * k, y + d * 0.62 * dk], [x + w * 0.26 * k, y + d * 0.68 * dk], [x + w * 0.34 * k, y + d * 0.3 * dk], [x + w / 2 * k, y + 6]], col, { sh, deck: 1 });
  under(1, 1, '#7a5a68', 9); under(0.92, 0.68, '#9a6f66', 4); under(0.96, 0.4, '#bb8a68', 3);
  ell(x, y + 7, w / 2 + 3, w * 0.1 + 3, '#6f9250', { sh: 3 });
  blob(x, y, w / 2 + 4, w * 0.11 + 3, '#9cc264', { sh: 3, n: 16, j: 0.07 });
  blob(x - w * 0.03, y - 2, w / 2 - 11, w * 0.075, '#b2d274', { sh: 1.5, n: 13, j: 0.1 });
  for (let i = 0; i < w / 14; i++) { const px = x + R(-0.46, 0.46) * w; line([[px, y + 8], [px + R(-3, 3), y + 15 + R(0, 12)]], '#6f9250', 1.6); }
}
function fall(x, y, len, w) { strip([[x, y], [x + 3, y + len * 0.45], [x + 1, y + len]], w, '#bfe6ee', { w2: w * 1.5, sh: 2.5 }); for (const k of [-0.25, 0.15, 0.35]) line([[x + k * w, y + 4], [x + k * w + 3, y + len * 0.5], [x + k * w * 1.4, y + len - 4]], '#fbffff', 1.4); cloud(x + 2, y + len + 4, w * 4.6, w * 0.9, '#fdf7ee', 3); }
function bridge(x0, y0, x1, y1, sag = 16) {
  const P = (t, up) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(Math.PI * t) * sag - up];
  const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 7);
  line(Array.from({ length: 13 }, (_, i) => P(i / 12, 13)), '#8a6248', 1.3);
  for (let i = 0; i <= n; i++) { const a = P(i / n, 0); line([a, P(i / n, 13)], '#8a6248', 0.8); rect(a[0] - 2.8, a[1] - 1.5, 5.6, 4, i % 2 ? '#c59566' : '#ae8056', { sh: 1, rim: 0.6 }); }
}
function windmill(x, y, s, rot) {
  at(x, y, s, false, () => {
    poly([[-13, 0], [-8, -40], [8, -40], [13, 0]], '#f4e7cd', { sh: 3 }); line([[-11, -12], [11, -12]], '#b9855a', 1.4); line([[-9.5, -28], [9.5, -28]], '#b9855a', 1.4);
    door(0, 0, 8, 12); win(0, -25, 6, 7, { arch: true });
    tiles([[-12, -38], [-6, -50], [0, -54], [6, -50], [12, -38]], '#b4574c', -54, -38, -12, 12, 4, 5);
    g.save(); g.translate(0, -43); g.rotate(rot);
    for (let i = 0; i < 4; i++) { g.rotate(TAU / 4); line([[0, 0], [34, 0]], '#7a5040', 1.8); rect(9, 1, 25, 8, '#fbf3df', { sh: 2.5 }); for (let k = 14; k < 34; k += 5) line([[k, 1], [k, 9]], '#c9a882', 0.8); line([[9, 5], [34, 5]], '#c9a882', 0.8); }
    g.restore(); dot(0, -43, 3, '#5a3a30');
  });
}
function barrelHouse(x, y, s, col) {
  at(x, y, s, false, () => {
    rect(-17, -15, 34, 15, '#c99a6c'); for (const k of [-16, -5, 5, 16]) line([[k, 0], [k, -15]], '#7a5040', 1.6);
    door(0, 0, 8, 12, '#6b4232'); win(-11, -11, 6, 6); win(11, -11, 6, 6);
    const p = path(spline([[-21, -13, 1], [-17, -26], [0, -33], [17, -26], [21, -13, 1], [0, -16]], true, 3)); piece(p, '#f8efda', { sh: 3 });
    g.save(); g.clip(p); for (const k of [-11, 0, 11]) { line([[k * 1.3, -12], [k, -34]], col, 3.4); } g.globalAlpha = 0.8; g.fillStyle = pat; g.fill(p); g.restore();
    line([[-20, -14], [0, -17], [20, -14]], '#7a5040', 2);
  });
}
function canvasHouse(x, y, s, col) {
  at(x, y, s, false, () => {
    rect(-14, -15, 28, 15, '#e9cfa4'); for (const k of [-13, -5, 5, 13]) line([[k, 0], [k, -15]], '#9a6b48', 1.5);
    door(-4, 0, 7, 11); win(8.5, -11, 6, 6);
    const roof = spline([[-19, -13, 1], [-9, -21], [0, -34, 1], [9, -21], [19, -13, 1], [0, -17]], true, 3);
    const p = path(roof); piece(p, '#f8efda', { sh: 3 }); g.save(); g.clip(p); g.strokeStyle = col; g.lineWidth = 4.5; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(0, -36); g.lineTo(i * 8, -10); if (i % 2) g.stroke(); } g.globalAlpha = 0.8; g.fillStyle = pat; g.fill(p); g.restore();
    line([[0, -34], [0, -41]], '#7a5040', 1.2); poly([[0, -41], [9, -39], [0, -36]], col, { sh: 1 });
  });
}
function airship(x, y, s) {
  at(x, y, s, false, () => {
    poly([[-48, -5], [-70, -24], [-62, 0], [-70, 22], [-48, 8]], '#c4574a', { sh: 3 });
    const p = path(spline([[-60, 0], [-38, -23], [0, -30], [38, -23], [62, 0], [38, 21], [0, 27], [-38, 21]], true, 4)); piece(p, '#f2ddb0', { sh: 7 });
    g.save(); g.clip(p); g.strokeStyle = '#d9804f'; g.lineWidth = 9; for (const rx of [14, 40]) { g.beginPath(); g.ellipse(0, -1, rx, 32, 0, 0, TAU); g.stroke(); } g.fillStyle = 'rgba(120,60,70,0.18)'; g.fillRect(-70, 8, 140, 30); g.fillStyle = pat; g.fill(p); g.restore();
    for (const k of [-16, 16]) line([[k, 24], [k * 0.7, 36]], '#6b4638', 1);
    soft([[-22, 34, 1], [24, 34, 1], [17, 46], [-14, 46]], '#9a6344', { sh: 3 }); for (const k of [-11, 0, 11]) win(k, 36.5, 5, 5, { round: true });
  });
}
function balloon(x, y, s) {
  at(x, y, s, false, () => {
    const p = path(spline([[0, -42], [28, -30], [33, -6], [18, 16], [7, 26], [-7, 26], [-18, 16], [-33, -6], [-28, -30]], true, 4)); piece(p, '#f7ead0', { sh: 6 });
    g.save(); g.clip(p); [['#d8615a', 30], ['#f0b84e', 18], ['#5f93b4', 7]].forEach(([c, rx]) => { g.fillStyle = c; g.beginPath(); g.ellipse(0, -8, rx, 37, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(70,30,50,0.3)'; g.lineWidth = 0.8; g.stroke(); }); g.fillStyle = pat; g.fill(p); g.restore();
    for (const k of [-6, 6]) line([[k, 25], [k * 0.8, 38]], '#6b4638', 1); rect(-7, 38, 14, 10, '#a9744a'); for (let k = -4; k < 7; k += 3.5) line([[k, 38], [k, 48]], '#7a5236', 0.8);
  });
}
function cloudrest() {
  cloud(720, 150, 190, 27, '#e8f1f4'); cloud(1180, 112, 170, 24, '#eef2f4'); cloud(690, 318, 200, 28); cloud(1010, 362, 300, 30, '#f3f0ea'); cloud(1215, 318, 170, 27);
  island(745, 215, 138, 92); island(945, 250, 235, 122); island(1150, 190, 145, 94); island(930, 92, 118, 62);
  bridge(806, 218, 836, 246, 12); bridge(1055, 244, 1087, 196, 13); bridge(982, 100, 1104, 186, 18);
  windmill(905, 89, 0.82, 0.35); tree(960, 92, 12, '#7fae5e'); bush(978, 96, 8); canvasHouse(946, 94, 0.62, '#5f93b4');
  tree(708, 210, 17, '#78a85a'); barrelHouse(746, 214, 1, '#d8615a'); canvasHouse(785, 222, 0.78, '#e2a046'); bush(716, 222, 7, '#6f9a58', '#f2a0b8'); person(765, 225);
  tree(862, 232, 21, '#6f9f58'); windmill(1028, 242, 1.05, 0.8); canvasHouse(906, 236, 1.02, '#5f93b4'); barrelHouse(958, 232, 0.9, '#d8615a'); canvasHouse(882, 266, 0.9, '#e2a046'); barrelHouse(993, 268, 0.95, '#5f93b4'); canvasHouse(935, 274, 0.8, '#6c9a6a');
  lane([[842, 254], [906, 250], [940, 258], [1000, 270], [1040, 250]], 5); for (const [x, y] of [[925, 254], [956, 264], [1012, 258]]) person(x, y);
  bush(855, 262, 8); bush(1048, 256, 9, '#6f9a58', '#fbf4e4'); bush(960, 282, 7);
  tree(1196, 188, 18, '#74a458'); barrelHouse(1132, 188, 0.86, '#6c9a6a'); canvasHouse(1168, 196, 0.8, '#d8615a'); spruce(1098, 190, 30, '#4a7a62', false); person(1149, 201);
  fall(848, 262, 84, 11); fall(1062, 256, 72, 9); fall(1192, 200, 80, 8); fall(702, 225, 70, 7);
  airship(772, 92, 0.85); balloon(1085, 72, 0.82);
  bird(860, 150, 0.8); bird(884, 138, 0.6); bird(1232, 250, 0.7); bird(660, 250, 0.6);
}
// ---------- Red Dust ----------
function dome(x, y, r) {
  ell(x, y + 1, r + 5, r * 0.3, '#8e4a42', { sh: 2 });
  const p = new Path2D(); p.arc(x, y, r, Math.PI, 0); p.closePath(); piece(p, '#dfe3ea', { sh: 4 });
  g.save(); g.clip(p); g.fillStyle = '#aeb6c8'; g.beginPath(); g.arc(x + r * 0.55, y, r * 0.9, 0, TAU); g.fill(); g.strokeStyle = '#8891a8'; g.lineWidth = 0.8;
  for (const k of [0.35, 0.72]) { g.beginPath(); g.ellipse(x, y, r * k, r, 0, Math.PI, 0); g.stroke(); } g.beginPath(); g.ellipse(x, y - r * 0.5, r * 0.87, r * 0.12, 0, 0, Math.PI); g.stroke(); g.restore();
  line([[x - r * 0.7, y - r * 0.45], [x - r * 0.35, y - r * 0.82]], '#fff', 2);
  rect(x - r, y - 2, r * 2, 4, '#8891a8'); door(x, y + 1, Math.max(6, r * 0.32), r * 0.48, '#6a7290'); for (const s of [-1, 1]) if (r > 15) win(x + s * r * 0.52, y - r * 0.42, r * 0.2, r * 0.2, { round: true, frame: '#70798f' });
}
function module_(x, y, w) { for (const s of [-1, 1]) rect(x + s * w * 0.3 - 2, y - 5, 4, 6, '#6a7290'); const p = new Path2D(); p.roundRect(x - w / 2, y - 19, w, 15, 7); piece(p, '#e6e8ee', { sh: 3 }); line([[x - w * 0.27, y - 19], [x - w * 0.27, y - 4]], '#9aa2b8', 1); line([[x + w * 0.27, y - 19], [x + w * 0.27, y - 4]], '#9aa2b8', 1); rect(x - w / 2 + 2, y - 8, w - 4, 2.5, '#d9804f', { sh: 0 }); for (const k of [-0.1, 0.1]) win(x + k * w, y - 15, 4.5, 5, { round: true, frame: '#70798f' }); }
function solar(x, y, n) { for (let i = 0; i < n; i++) { const px = x + i * 24; line([[px + 9, y], [px + 9, y - 7]], '#6a7290', 2); poly([[px, y - 6], [px + 5, y - 17], [px + 24, y - 17], [px + 19, y - 6]], '#3f5ba0', { sh: 2.5 }); line([[px + 2.5, y - 11.5], [px + 21.5, y - 11.5]], '#a8c4ee', 0.8); for (const k of [6, 12]) line([[px + k, y - 6], [px + k + 5, y - 17]], '#a8c4ee', 0.8); } }
function rover(x, y) { line([[x - 17, y - 6], [x, y - 12], [x + 17, y - 6]], '#5a5468', 2.4, false); rect(x - 17, y - 21, 32, 10, '#e9e3d6'); rect(x - 4, y - 28, 15, 8, '#d9d3c8'); win(x + 3, y - 26.5, 8, 5, { frame: '#70798f' }); line([[x - 12, y - 21], [x - 14, y - 33]], '#5a5468', 1.3); ell(x - 14, y - 34, 3.5, 3.5, '#d8615a'); for (const k of [-17, 0, 17]) { ell(x + k, y - 3, 6, 6, '#4a4258', { sh: 2 }); ell(x + k, y - 3, 2.3, 2.3, '#c9c4d0', { sh: 0 }); } }
function astronaut(x, y) { rect(x - 6.5, y - 15, 4, 9, '#b9bfce'); for (const s of [-2, 2]) line([[x + s, y - 6], [x + s * 1.5, y]], '#e9ecf2', 3.2); const p = new Path2D(); p.roundRect(x - 4.5, y - 15, 9, 10, 3); piece(p, '#f4f5f9', { sh: 2 }); line([[x + 3, y - 12], [x + 8, y - 17]], '#e9ecf2', 2.8); ell(x, y - 19, 5.2, 5.2, '#f4f5f9'); ell(x + 1, y - 19, 3.5, 3, '#e8a84a', { sh: 0 }); dot(x + 2.3, y - 20.3, 0.9, '#fff'); }
function redDust() {
  g.save(); g.translate(1640, 188); g.scale(0.9, 0.9); g.translate(-1630, -208); redDust_(); g.restore();
}
function redDust_() {
  const cx = 1630, cy = 208, r = 180;
  for (const [x, y, rr] of [[1300, 30, 4], [1345, 110, 3], [1390, 45, 7], [1420, 190, 4], [1470, 20, 3], [1860, 40, 8], [1890, 150, 4], [1862, 330, 5], [1372, 285, 3], [1792, 18, 3], [1290, 205, 2.5], [1905, 255, 3], [1838, 392, 3], [1340, 250, 4], [1270, 75, 3]]) star(x, y, rr * 1.4);
  for (let i = 0; i < 90; i++) dot(R(1270, 1915), R(8, 370), R(0.6, 1.5), 'rgba(255,244,214,0.85)');
  ell(1855, 90, 30, 30, '#e8dcc8', { sh: 7 }); for (const [a, b, c] of [[1846, 82, 7], [1866, 96, 5], [1850, 104, 4]]) ell(a, b, c, c, '#cbbcab', { sh: 1 });
  glow(cx, cy, r * 1.55, '255,140,110', 0.38);
  glow(cx, cy, r * 1.18, '255,160,130', 0.6);
  const p = path(deckle(spline(Array.from({ length: 34 }, (_, i) => { const a = i / 34 * TAU, q = r + R(-2.5, 4); return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]; }), true, 6), 0.8)); piece(p, '#c8674a', { sh: 12 });
  g.save(); g.clip(p);
  const lat = (y0, bend, col) => { const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push([cx - r - 20 + t * (2 * r + 40), y0 + Math.sin(Math.PI * t) * bend + R(-6, 6)]); } pts.push([cx + r + 30, cy + r + 30], [cx - r - 30, cy + r + 30]); soft(pts, col, { sh: 7, deck: 1.4 }); };
  lat(cy - 135, 40, '#b9563d'); lat(cy - 82, 46, '#d0704b'); lat(cy - 20, 50, '#e18a58'); lat(cy + 52, 48, '#d8784f'); lat(cy + 112, 36, '#bd5c44');
  for (const [x, y, a] of [[1492, 176, 15], [1760, 192, 11], [1600, 368, 19], [1712, 62, 13], [1560, 58, 9], [1785, 300, 14], [1475, 285, 9]]) { ell(x, y, a, a * 0.5, '#efa574', { sh: 2 }); ell(x + 1, y + 1.5, a * 0.72, a * 0.33, '#a4503f', { sh: 0 }); }
  const sh = g.createRadialGradient(cx - 70, cy - 80, 40, cx, cy, r); sh.addColorStop(0, 'rgba(255,235,200,0.3)'); sh.addColorStop(0.55, 'rgba(90,20,60,0)'); sh.addColorStop(0.85, 'rgba(70,15,70,0.35)'); sh.addColorStop(1, 'rgba(50,10,70,0.65)'); g.fillStyle = sh; g.fill(p);
  g.restore();
  lane([[1525, 160], [1590, 150], [1625, 190], [1700, 180], [1720, 235], [1640, 265], [1560, 262], [1545, 300]], 9, '#f0b183');
  // rocks behind town
  for (const [x, y, w, h] of [[1500, 120, 26, 42], [1528, 122, 20, 27], [1752, 135, 24, 36]]) poly([[x - w / 2, y], [x - w * 0.3, y - h * 0.8], [x, y - h], [x + w * 0.35, y - h * 0.75], [x + w / 2, y]], '#a04c3c', { sh: 3, deck: 1 });
  dome(1605, 130, 31); module_(1678, 132, 48); dome(1722, 148, 18); dome(1548, 158, 19);
  module_(1530, 218, 44); dome(1662, 222, 38); dome(1748, 236, 21); module_(1612, 258, 38);
  strip([[1548, 210], [1588, 222], [1630, 220]], 7, '#c9cede', { sh: 3 }); strip([[1690, 224], [1715, 236], [1735, 232]], 7, '#c9cede', { sh: 3 }); strip([[1625, 126], [1650, 127], [1662, 128]], 6, '#c9cede', { sh: 2 });
  // dish + mast
  line([[1765, 165], [1765, 143]], '#6a7290', 3); ell(1763, 137, 14, 9, '#e6e8ee', { rot: -0.6 }); line([[1763, 137], [1753, 124]], '#6a7290', 1.3); dot(1753, 124, 2.5, '#ffd477'); glow(1753, 124, 10);
  solar(1652, 292, 4); solar(1640, 318, 4); solar(1500, 253, 2);
  rover(1548, 310); astronaut(1592, 292); astronaut(1688, 262); astronaut(1583, 180);
  // small rocket on pad
  ell(1592, 348, 24, 7, '#9aa2b8'); poly([[1583, 340], [1577, 348], [1586, 346]], '#d8615a'); poly([[1601, 340], [1607, 348], [1598, 346]], '#d8615a');
  soft([[1592, 306, 1], [1601, 321], [1601, 345, 1], [1583, 345, 1], [1583, 321]], '#eef0f5', { sh: 3 }); win(1592, 322, 7, 7, { round: true, frame: '#d8615a' });
}
// ---------- Lantern Valley ----------
function tileRoof(x, y, w, h, col = '#44506a') { // curved, upturned eaves; y = eave line
  const top = w * 0.26;
  const pts = spline([[x - w / 2 - 7, y - 6, 1], [x - w * 0.32, y - h * 0.3], [x - top, y - h, 1], [x + top, y - h, 1], [x + w * 0.32, y - h * 0.3], [x + w / 2 + 7, y - 6, 1], [x + w * 0.3, y + 1], [x, y + 2], [x - w * 0.3, y + 1]], true, 3);
  const p = path(pts); piece(p, col, { sh: 3 });
  g.save(); g.clip(p); for (let i = -w; i <= w; i += 4.4) { line([[x + i * 0.45, y - h], [x + i * 0.62, y]], shade(col, 0.24), 1.6); line([[x + i * 0.45 + 2, y - h], [x + i * 0.62 + 2.4, y]], shade(col, -0.3), 1); } g.globalAlpha = 0.6; g.fillStyle = pat; g.fill(p); g.restore();
  line([[x - w / 2 - 6, y - 5], [x - w * 0.3, y], [x, y + 1], [x + w * 0.3, y], [x + w / 2 + 6, y - 5]], '#8b97ad', 1.6);
  strip([[x - top - 3, y - h - 1.5], [x + top + 3, y - h - 1.5]], 3.4, '#2f3850', { sh: 1 });
  for (const s of [-1, 1]) line([[x + s * (top + 1), y - h - 1], [x + s * (top + 6), y - h - 6]], '#2f3850', 2.2);
}
function lhouse(...a) { grow(a[0], a[1], 1.16, () => lhouse_(...a)); }
function lhouse_(x, y, w = 40, wall = '#f5ead6') {
  const v = lv++ % 3, roof = ['#44506a', '#3d5a64', '#525d74', '#4a4560'][lv % 4];
  rect(x - w / 2 - 3, y - 3, w + 6, 4, '#b9ab98');
  if (v === 1) { // two storeys
    rect(x - w * 0.34, y - 38, w * 0.68, 16, wall); for (const k of [-0.33, 0, 0.33]) line([[x + w * k, y - 22], [x + w * k, y - 37]], '#8e3f36', 1.8); win(x - w * 0.17, y - 34, 6, 7); win(x + w * 0.17, y - 34, 6, 7); tileRoof(x, y - 37, w * 0.78, 14, roof);
  }
  rect(x - w / 2, y - 20, w, 18, wall);
  for (const k of [-0.48, -0.18, 0.18, 0.48]) line([[x + w * k, y - 3], [x + w * k, y - 20]], '#8e3f36', 2);
  if (v === 2) { door(x - w * 0.2, y - 2, 9, 13, '#8e3f36'); win(x + w * 0.18, y - 15, 11, 9, { round: true, frame: '#8e3f36' }); win(x - w * 0.39, y - 15, 5, 7); }
  else { door(x, y - 2, 9, 13, '#8e3f36'); win(x - w * 0.33, y - 15, 7, 7); win(x + w * 0.33, y - 15, 7, 7); }
  tileRoof(x, y - 19, w + 4, v === 1 ? 9 : 17, roof);
}
let lv = 0;
function pagoda(x, y) {
  rect(x - 34, y - 7, 68, 8, '#c4b6a2'); rect(x - 28, y - 12, 56, 6, '#d6c9b4');
  let by = y - 12;
  [[46, 24], [36, 20], [28, 18], [21, 16]].forEach(([w, h], i) => {
    rect(x - w / 2, by - h, w, h, '#f4e2c4'); for (const k of [-0.47, -0.17, 0.17, 0.47]) line([[x + w * k, by], [x + w * k, by - h]], '#a64238', 2.2);
    if (i === 0) door(x, by, 10, 15, '#a64238'); else win(x, by - h + 6, 6, 8, { arch: true });
    win(x - w * 0.32, by - h + 6, 5, 7); win(x + w * 0.32, by - h + 6, 5, 7);
    tileRoof(x, by - h + 1, w + 17 - i, 13 - i, '#3d4862'); by -= h + 8 - i;
  });
  line([[x, by - 3], [x, by - 20]], '#d9a441', 2); for (const k of [6, 11, 16]) ell(x, by - k, 4 - k / 8, 2, '#e8b64c', { sh: 1 });
}
function blossom(x, y, r) {
  line([[x, y], [x - r * 0.12, y - r * 0.7], [x + r * 0.05, y - r * 1.2]], '#6e463e', r * 0.18); line([[x - r * 0.1, y - r * 0.7], [x - r * 0.6, y - r * 1.15]], '#6e463e', r * 0.11); line([[x, y - r * 0.9], [x + r * 0.55, y - r * 1.3]], '#6e463e', r * 0.11);
  [[-0.58, -1.2, 0.52, '#e58fa8'], [0.55, -1.35, 0.55, '#eba0b4'], [0, -1.72, 0.66, '#f2b4c4'], [-0.1, -1.25, 0.46, '#f6c6d0']].forEach(([a, b, k, c]) => { blob(x + a * r, y + b * r, r * k, r * k * 0.8, c, { sh: 2.5, n: 13, j: 0.16 }); for (let i = 0; i < 9; i++) { const px = x + a * r + R(-k, k) * r * 0.8, py = y + b * r + R(-k, k) * r * 0.6; dot(px, py, R(1, 2), pick(['#fde6ea', '#fff6f4', '#d9728f'])); } });
  for (let i = 0; i < 6; i++) leaf(x + R(-r, r), y + R(-4, 3), 2, R(-1, 1), '#f2b4c4');
}
function lantern(x, y, r = 4) { line([[x, y - r - 3], [x, y - r]], '#5a3a30', 0.8); glow(x, y, r * 4.5, '255,150,60', 0.5); ell(x, y, r, r * 1.2, '#e8523c', { sh: 1.5 }); g.strokeStyle = '#ffcf6a'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(x, y, r * 0.45, r * 1.15, 0, 0, TAU); g.stroke(); rect(x - r * 0.55, y - r * 1.35, r * 1.1, 2, '#e8b64c', { sh: 0 }); line([[x, y + r * 1.2], [x, y + r * 1.9]], '#e8b64c', 1); }
function lanternString(x0, y0, x1, y1, n) { for (const [x, y] of [[x0, y0], [x1, y1]]) line([[x, y], [x, y + 30]], '#6e463e', 2); const pts = [[x0, y0], [(x0 + x1) / 2, (y0 + y1) / 2 + 12], [x1, y1]]; line(pts, '#5a3a30', 0.9); const c = spline(pts, false, 3); for (let i = 1; i <= n; i++) { const p = c[Math.floor(i / (n + 1) * (c.length - 1))]; lantern(p[0], p[1] + 7, 3.6); } }
function paddies(x, y) { // rice terraces climbing a hill: wall, green bund, flooded paddy
  [[104, 52, 0], [86, 42, -12], [67, 33, -23], [48, 24, -33], [27, 15, -42]].forEach(([rx, ry, dy], i) => {
    const cx = x - i * 4, cy = y + dy, pts = blobPts(cx, cy, rx, ry, 12, 0.09);
    const inner = (q) => pts.map(([a, b]) => [cx + (a - cx) * q, cy - 2 + (b - cy) * q]);
    soft(pts.map(([a, b]) => [a, b + 6]), '#8d6c52', { sh: 5 }); soft(pts, shade('#86ad58', i * 0.07), { sh: 1.5 });
    soft(inner(0.86), i % 2 ? '#a5d3c8' : '#8cc4bd', { sh: 1, deck: 0.5 });
    for (let row = -ry * 0.7; row < ry * 0.75; row += 7) for (let px = -rx * 0.75; px < rx * 0.75; px += 7.5) if ((px / rx) ** 2 + (row / ry) ** 2 < 0.55) line([[cx + px - 1.8, cy + row - 4], [cx + px, cy + row - 1], [cx + px + 1.8, cy + row - 4]], '#4f8a48', 1.1, false);
  });
  person(x - 70, y + 14, '#4f7ca8'); ell(x - 70, y + 1, 6, 2.6, '#e8c46a', { sh: 1 });
}
function archBridge(x, y, w) { const p = new Path2D(); p.moveTo(x - w / 2, y + 6); p.quadraticCurveTo(x, y - 30, x + w / 2, y + 6); p.lineTo(x + w / 2 - 9, y + 8); p.quadraticCurveTo(x, y - 12, x - w / 2 + 9, y + 8); p.closePath(); piece(p, '#b9aa9a', { sh: 4 }); for (let i = 1; i < 8; i++) { const t = i / 8, px = x - w / 2 + w * t, py = y + 6 - 36 * 2 * t * (1 - t); line([[px, py + 1], [px, py + 7]], '#8d7e78', 1); line([[px, py - 8], [px, py]], '#a64238', 1.8); } line(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [x - w / 2 + w * t, y - 2 - 72 * t * (1 - t)]; }), '#a64238', 2.6); }
function lanternValley() {
  river([[640, 640], [560, 668], [470, 672], [395, 705], [300, 725], [200, 700], [120, 720], [20, 725]], 24, 40);
  paddies(126, 642);
  for (const [x, y, h] of [[222, 578, 30], [244, 571, 38], [470, 560, 34], [492, 566, 27]]) spruce(x, y, h, '#4d7c5a', false);
  lane([[190, 690], [260, 668], [330, 660], [420, 640], [520, 632], [590, 600]], 8); lane([[355, 662], [362, 712], [372, 750], [460, 755]], 8);
  blossom(212, 610, 22); lhouse(388, 590, 44); lhouse(448, 612, 38); blossom(526, 602, 23); lhouse(575, 604, 36, '#f1dcc0');
  grow(296, 657, 1.08, () => pagoda(296, 657));
  lhouse(218, 670, 40); lhouse(512, 650, 46); lhouse(420, 650, 34, '#f1dcc0'); blossom(368, 652, 19); blossom(578, 650, 18);
  lanternString(236, 640, 272, 642, 2); lanternString(446, 626, 486, 628, 3);
  archBridge(365, 710, 78);
  blossom(55, 700, 20); lhouse(122, 686, 36); lhouse(478, 732, 42); lhouse(225, 756, 40); lhouse(294, 764, 34, '#f1dcc0'); blossom(165, 750, 21); blossom(548, 737, 20);
  lanternString(402, 728, 444, 728, 3); lanternString(250, 734, 278, 736, 1);
  for (const [x, y] of [[318, 664], [340, 700], [392, 702], [262, 762], [502, 746]]) person(x, y);
  // boat on canal
  soft([[228, 708, 1], [262, 708, 1], [254, 718], [236, 718]], '#8a5a40', { sh: 3 }); person(240, 711, '#4f7ca8'); lantern(259, 701, 3);
  for (const [x, y] of [[150, 713], [430, 690], [98, 720]]) { ell(x, y, 5, 2.6, '#6f9f58', { sh: 1 }); dot(x, y - 1, 2, '#f6c6d0'); }
  for (const [x, y, r] of [[558, 692, 15], [585, 708, 12], [66, 752, 13]]) bush(x, y, r, '#63905a', '#f2b4c4');
}
// ---------- Hearthmoor ----------
function field(pts, col, furrow) { const p = path(deckle(spline(pts.map((q) => [q[0], q[1], 1]), true, 6), 1)); piece(p, col, { sh: 2.5 }); g.save(); g.clip(p); const [a, b, c, d] = pts; for (let i = 0.08; i < 1; i += 0.12) { const s = [a[0] + (b[0] - a[0]) * i, a[1] + (b[1] - a[1]) * i], e = [d[0] + (c[0] - d[0]) * i, d[1] + (c[1] - d[1]) * i]; line([s, e], furrow, 2.6); const L = Math.hypot(e[0] - s[0], e[1] - s[1]); for (let k = 4; k < L; k += 5.5) { const x = s[0] + (e[0] - s[0]) * k / L + 4, y = s[1] + (e[1] - s[1]) * k / L; line([[x, y + 2], [x + R(-1, 1), y - 2.5]], shade(col, rnd() < 0.5 ? 0.3 : -0.2), 1.2); } } g.restore(); }
function thatch(...a) { grow(a[0], a[1], 1.12, () => thatch_(...a)); }
function thatch_(x, y, w = 42, o = {}) {
  const h = 17, rh = w * 0.55, flip = rnd() < 0.5 ? -1 : 1, col = pick(['#d9a84a', '#cf9a42', '#e2b655']);
  ell(x + 4, y + 1, w * 0.6, 4, '#7d8f50', { sh: 0, rim: 0, tex: 0 });
  rect(x - w / 2, y - h, w, h, pick(['#f2e3c2', '#ebd8b4', '#f6ead2']), { sh: 3 });
  const t = '#7c4a32'; for (const k of [-0.47, -0.1, 0.47]) line([[x + w * k, y], [x + w * k, y - h]], t, 1.8); line([[x + w * 0.47 * flip, y - h * 0.3], [x + w * 0.22 * flip, y - h]], t, 1.2);
  chimney(x + flip * w * 0.24, y - h - rh * 0.5, rh * 0.5 + 6, o.smoke);
  const pts = spline([[x - w / 2 - 7, y - h + 4], [x - w * 0.42, y - h - rh * 0.55], [x - w * 0.24, y - h - rh, 1], [x + w * 0.24, y - h - rh, 1], [x + w * 0.42, y - h - rh * 0.55], [x + w / 2 + 7, y - h + 4], [x + w * 0.2, y - h + 1], [x, y - h - 2], [x - w * 0.2, y - h + 1]], true, 3);
  const p = path(pts); piece(p, col, { sh: 4 });
  g.save(); g.clip(p);
  for (let i = 0; i < w * 3.2; i++) { const px = x + R(-w * 0.65, w * 0.65), py = y - h - R(-4, rh); line([[px, py], [px + (px - x) * 0.09, py + R(4, 8)]], shade(col, rnd() < 0.5 ? R(0.1, 0.4) : -R(0.1, 0.35)), 0.9); }
  line([[x - w * 0.55, y - h - rh * 0.3], [x, y - h - rh * 0.42], [x + w * 0.55, y - h - rh * 0.3]], shade(col, -0.35), 1.2);
  g.restore();
  strip([[x - w * 0.27, y - h - rh + 1], [x + w * 0.27, y - h - rh + 1]], 5, '#b5802f', { sh: 1 }); for (let k = -0.22; k <= 0.23; k += 0.09) line([[x + w * k, y - h - rh - 1.5], [x + w * k + 3, y - h - rh + 3.5]], '#f0cf7c', 0.8);
  door(x - flip * w * 0.2, y, 8, 13); win(x + flip * w * 0.2, y - 13, 8, 8, { sill: true, flowers: rnd() < 0.5 });
}
function gableCot(x, y, w = 36) {
  ell(x + 4, y + 1, w * 0.6, 4, '#7d8f50', { sh: 0, rim: 0, tex: 0 });
  poly([[x - w / 2, y], [x - w / 2, y - 18], [x, y - 36], [x + w / 2, y - 18], [x + w / 2, y]], '#f4e6c8', { sh: 3 });
  const t = '#7c4a32'; for (const k of [-0.47, 0.47]) line([[x + w * k, y], [x + w * k, y - 18]], t, 1.8); line([[x - w / 2, y - 18], [x + w / 2, y - 18]], t, 1.8);
  door(x - w * 0.18, y, 9, 14); win(x + w * 0.22, y - 13, 7, 8); win(x, y - 30, 6, 7, { round: true });
  for (const d of [-1, 1]) { const col = d < 0 ? '#e0ae4c' : '#c48e38', p = path(spline([[x, y - 46, 1], [x + d * w * 0.4, y - 34], [x + d * (w / 2 + 9), y - 15, 1], [x + d * (w / 2 + 2), y - 10, 1], [x + d * w * 0.24, y - 27], [x, y - 36, 1]], true, 3)); piece(p, col, { sh: 3 }); g.save(); g.clip(p); for (let i = 0; i < 46; i++) { const a = x + d * R(0, w * 0.75), b = y - R(8, 48); line([[a, b], [a + d * 4, b + 5]], shade(col, rnd() < 0.5 ? 0.35 : -0.28), 0.9); } g.restore(); }
  dot(x, y - 47, 2.4, '#a8752c');
}
function barn(x, y, w) {
  rect(x - w / 2, y - 16, w, 16, '#a9744a', { sh: 3 }); for (let i = -w / 2 + 6; i < w / 2; i += 7) line([[x + i, y - 1], [x + i, y - 15]], '#7a5036', 1);
  door(x - 4, y, 16, 15, '#6b4232'); line([[x - 4, y - 14], [x - 4, y]], '#3f2820', 1.2);
  const p = path(spline([[x - w / 2 - 7, y - 12, 1], [x - w * 0.4, y - 34], [x - w * 0.3, y - 40, 1], [x + w * 0.3, y - 40, 1], [x + w * 0.4, y - 34], [x + w / 2 + 7, y - 12, 1], [x, y - 17]], true, 3)); piece(p, '#c3923f', { sh: 4 });
  g.save(); g.clip(p); for (let i = 0; i < 210; i++) { const a = x + R(-w * 0.6, w * 0.6), b = y - R(10, 42); line([[a, b], [a + (a - x) * 0.07, b + 6]], shade('#c3923f', rnd() < 0.5 ? 0.3 : -0.25), 0.9); } g.restore();
  strip([[x - w * 0.32, y - 39], [x + w * 0.32, y - 39]], 4.5, '#9a6c2c', { sh: 1 });
}
function keep(x, y) {
  const stone = '#b3aab4';
  const wall = (x0, w, h, col) => { const pts = [[x0, y], [x0, y - h]]; const n = Math.max(3, Math.round(w / 9) | 1), m = w / n; for (let i = 0; i < n; i++) { const a = x0 + i * m; if (i % 2 === 0) pts.push([a, y - h - 7], [a + m, y - h - 7], [a + m, y - h]); else pts.push([a + m, y - h]); } pts.push([x0 + w, y]); const p = path(pts); piece(p, col, { sh: 4 }); g.save(); g.clip(p); for (let r = 0; r * 6.5 < h + 8; r++) for (let px = x0 - (r % 2) * 5; px < x0 + w; px += 11) { g.fillStyle = shade(col, R(-0.12, 0.14)); g.fillRect(px + 0.6, y - (r + 1) * 6.5 + 0.6, 9.8, 5.4); } g.restore(); };
  ell(x, y + 2, 66, 13, '#7d8f50', { sh: 4 });
  wall(x - 62, 124, 30, '#968ca0');
  wall(x - 29, 58, 80, stone);
  wall(x - 55, 28, 98, '#c8bfc2'); wall(x + 27, 28, 98, '#948aa2'); for (const k of [-41, 41]) { win(x + k, y - 82, 5, 11, { arch: true, frame: '#5e566a' }); line([[x + k - 14, y - 90], [x + k + 14, y - 90]], '#6e6678', 2.5); }
  door(x, y, 18, 25, '#6b4232'); for (const k of [-5, 0, 5]) line([[x + k, y - 18], [x + k, y - 1]], '#4a2d24', 0.8);
  for (const [a, b] of [[-14, -68], [8, -68], [-3, -48], [-41, -44], [40, -44]]) win(x + a, y + b, 6, 10, { arch: true, frame: '#6e6678' });
  line([[x + 2, y - 89], [x + 2, y - 116]], '#6b4638', 1.8); poly([[x + 2, y - 116], [x + 26, y - 111], [x + 18, y - 107], [x + 26, y - 102], [x + 2, y - 103]], '#c4524a', { sh: 2.5 });
  for (const [a, b] of [[-48, -4], [50, -6], [-30, -2]]) bush(x + a, y + b + 4, 7);
}
function haystack(x, y) { const p = path(spline([[x - 13, y, 1], [x - 10, y - 12], [x, y - 20], [x + 10, y - 12], [x + 13, y, 1]], true, 3)); piece(p, '#e2b857', { sh: 3 }); g.save(); g.clip(p); for (let i = 0; i < 40; i++) { const a = x + R(-12, 12), b = y - R(0, 19); line([[a, b], [a + (a - x) * 0.15, b + 5]], rnd() < 0.5 ? '#f5d888' : '#b9872f', 0.8); } g.restore(); }
function well(x, y) { rect(x - 8, y - 9, 16, 9, '#b3aab4'); line([[x - 8, y - 4], [x + 8, y - 4]], '#8d8494', 0.8); for (const k of [-7, 7]) line([[x + k, y - 9], [x + k, y - 22]], '#7a5040', 1.8); tiles([[x - 12, y - 20], [x, y - 30], [x + 12, y - 20]], '#8a5a44', y - 30, y - 20, x - 12, x + 12, 3, 4); }
function hearthmoor() {
  field([[668, 520], [762, 502], [782, 556], [684, 580]], '#e6c259', '#c69a3c'); field([[686, 586], [782, 562], [798, 606], [704, 634]], '#a7a94e', '#83883c');
  field([[1070, 650], [1172, 626], [1200, 682], [1100, 712]], '#eaca60', '#cb9f3e'); field([[1104, 718], [1198, 690], [1214, 726], [1128, 752]], '#b98a54', '#95683e'); field([[790, 450], [870, 438], [884, 482], [802, 496]], '#dcbb58', '#b88f38');
  lane([[660, 655], [730, 660], [830, 645], [920, 650], [958, 612]], 12); lane([[920, 650], [990, 680], [1060, 630], [1130, 590], [1230, 585], [1300, 610]], 11); lane([[900, 650], [860, 710], [890, 752]], 9); lane([[1060, 630], [1070, 530], [1010, 480], [900, 500], [860, 645]], 7);
  for (const [x, y, r] of [[898, 500, 17], [1028, 478, 15], [1056, 488, 19]]) tree(x, y, r);
  thatch(942, 478, 40, { smoke: false }); grow(1096, 512, 1.12, () => gableCot(1096, 512, 38)); thatch(826, 535, 42, { smoke: true });
  keep(970, 590);
  thatch(836, 608, 52); thatch(1096, 582, 46, { smoke: true }); thatch(1166, 560, 36); barn(752, 634, 62);
  grow(766, 684, 1.1, () => gableCot(766, 684, 36)); barn(1150, 508, 40); thatch(848, 696, 34); grow(1014, 666, 1.15, () => gableCot(1014, 666, 40)); thatch(944, 708, 40, { smoke: true });
  tree(645, 590, 19, '#7aa254', { fruit: '#d8504a' }); tree(1190, 535, 20, '#83a656'); tree(712, 712, 22, '#6f9a52'); tree(1148, 556 + 70, 15, '#7aa254', { fruit: '#d8504a' });
  haystack(1046, 626); haystack(1064, 636); haystack(796, 648); well(892, 640);
  fence([[988, 702], [1040, 694], [1092, 700]]);
  sheep(1005, 728, 0.95, false, true); sheep(1040, 718, 1, true); sheep(1072, 738, 0.9, false); sheep(1052, 752, 0.8, true, true);
  fence([[988, 702], [978, 735], [990, 760], [1050, 766], [1102, 752], [1092, 700]]);
  for (const [x, y] of [[738, 662], [908, 660], [928, 652], [1036, 646], [1116, 700], [885, 725]]) person(x, y);
  for (const [x, y] of [[700, 690], [745, 725], [1140, 500], [720, 495], [812, 725]]) bush(x, y, 10, '#6f9a52', '#fbf4e4');
}
// ---------- Palm Oasis ----------
function dune(x, y, w, h, col) {
  soft([[x - w * 0.56, y + 3, 1], [x - w * 0.3, y - h * 0.4], [x - w * 0.04, y - h * 0.9], [x + w * 0.1, y - h], [x + w * 0.27, y - h * 0.52], [x + w * 0.54, y + 2, 1], [x + w * 0.15, y + h * 0.2], [x - w * 0.25, y + h * 0.16]], col, { sh: 7, deck: 0.8 });
  soft([[x + w * 0.1, y - h, 1], [x + w * 0.27, y - h * 0.52], [x + w * 0.54, y + 2, 1], [x + w * 0.22, y + 2], [x + w * 0.19, y - h * 0.38], [x + w * 0.04, y - h * 0.68]], shade(col, -0.12), { sh: 2, deck: 0.6 });
  for (const k of [0.25, 0.5, 0.72]) line([[x - w * 0.38 + k * 40, y - h * k * 0.5 + 4], [x - w * 0.12, y - h * k + 3], [x + w * 0.04, y - h * k]], 'rgba(255,248,220,0.7)', 1.2);
}
function adobe(...a) { grow(a[0], a[1], 1.22, () => adobe_(...a)); }
function adobe_(x, y, w = 40, h = 26, o = {}) {
  const col = pick(['#eccb98', '#dfae7a', '#f6e0ba', '#d79c70']);
  ell(x + 6, y + 1, w * 0.64, 4.5, '#d3aa66', { sh: 0, tex: 0, rim: 0 });
  const box = (bx, by, bw, bh, c) => { const p = new Path2D(); p.roundRect(bx - bw / 2, by - bh, bw, bh, [4, 4, 0, 0]); piece(p, c, { sh: 4 }); g.fillStyle = 'rgba(150,80,50,0.14)'; g.fillRect(bx + bw * 0.22, by - bh + 2, bw * 0.28, bh - 2); const pp = [[bx - bw / 2 - 1.5, by - bh + 2], [bx - bw / 2 - 1.5, by - bh - 4]]; for (let i = 0; i < 4; i++) { const a = bx - bw / 2 + bw / 4 * i; pp.push([a + bw / 8, by - bh - 2], [a + bw / 4, by - bh - 4]); } pp.push([bx + bw / 2 + 1.5, by - bh + 2]); poly(pp, shade(c, 0.25), { sh: 2 }); for (let a = bx - bw / 2 + 6; a < bx + bw / 2 - 3; a += 8.5) { dot(a, by - bh + 6.5, 1.5, '#8a5a3c'); line([[a, by - bh + 7], [a + 2, by - bh + 10]], 'rgba(120,70,50,0.3)', 1.2); } };
  if (o.upper) box(x + w * o.upper * 0.18, y - h + 2, w * 0.56, h * 0.75, shade(col, -0.05));
  if (o.dome) { const p = new Path2D(); p.arc(x - w * 0.2, y - h - 2, w * 0.23, Math.PI, 0); piece(p, '#f8ecd4', { sh: 3 }); line([[x - w * 0.2, y - h - 2 - w * 0.23], [x - w * 0.2, y - h - 8 - w * 0.23]], '#a9744a', 1.5); }
  box(x, y, w, h, col);
  if (o.upper) win(x + w * o.upper * 0.18, y - h - h * 0.45, 6, 8, { arch: true, frame: '#8a5a3c' });
  const f = rnd() < 0.5 ? -1 : 1;
  door(x - f * w * 0.18, y, 9, 14, pick(['#4f8a9a', '#8a5a3c', '#3f7a8a'])); win(x + f * w * 0.24, y - h * 0.6, 6, 8, { arch: true, frame: '#8a5a3c' });
  if (o.awning) { const ax = x + f * w * 0.24; poly([[ax - 8, y - h * 0.62], [ax + 8, y - h * 0.62], [ax + 11, y - h * 0.4], [ax - 11, y - h * 0.4]], o.awning, { sh: 2.5 }); for (let k = -6; k < 9; k += 5) line([[ax + k * 0.8, y - h * 0.62], [ax + k * 1.15, y - h * 0.4]], '#fbf1dc', 1.6); }
}
function jar(x, y, c = '#b9633f') { soft([[x - 2, y - 9], [x + 2, y - 9], [x + 2, y - 7], [x + 4.5, y - 4], [x + 2.5, y], [x - 2.5, y], [x - 4.5, y - 4], [x - 2, y - 7]], c, { sh: 1.5, rim: 0.7 }); }
function palmOasis() {
  dune(1360, 500, 250, 46, '#edc983'); dune(1780, 508, 270, 66, '#e9c079'); dune(1600, 470, 230, 40, '#f2d597');
  dune(1850, 612, 200, 52, '#ecc47c'); dune(1320, 738, 190, 34, '#efcd86');
  // caravan on the back ridge
  camel(1678, 484, 0.62, true, true); camel(1722, 482, 0.6, true); camel(1765, 484, 0.62, true); person(1648, 486, '#f5ead6');
  adobe(1448, 535, 42, 26, { upper: -1 }); adobe(1506, 522, 36, 24, { dome: true }); adobe(1562, 540, 44, 30, { awning: '#c4524a' });
  soft(blobPts(1590, 628, 138, 62, 12, 0.14), '#a8c065', { sh: 4, deck: 1 });
  soft(blobPts(1592, 630, 112, 46, 11, 0.14), '#f6e4b4', { sh: 2 }); const pool = blobPts(1592, 632, 100, 38, 11, 0.13); soft(pool, '#8fd8cc', { sh: 1 });
  blob(1596, 636, 74, 26, '#52bcc0', { sh: 2 }); blob(1604, 640, 45, 15, '#379eb0', { sh: 2 });
  for (const [a, b] of [[1545, 625], [1618, 620], [1570, 650], [1640, 640]]) line([[a, b], [a + 10, b - 2], [a + 22, b]], '#eafff8', 1.3);
  strip([[1668, 642], [1704, 668], [1716, 690], [1760, 700], [1830, 692]], 9, '#e8cfa0', { sh: 2 }); strip([[1668, 642], [1704, 668], [1716, 690], [1760, 700], [1830, 692]], 4.5, '#52bcc0', { sh: 1 });
  palm(1478, 632, 62, -0.2); palm(1508, 606, 46, 0.12); palm(1668, 590, 70, 0.22); palm(1643, 582, 50, -0.1);
  adobe(1704, 566, 46, 28, { upper: 1, awning: '#4f8a9a' }); adobe(1765, 590, 38, 24, { dome: true }); adobe(1387, 594, 40, 28, { awning: '#e2a046' });
  adobe(1425, 652, 46, 30, { upper: 1 }); adobe(1750, 660, 46, 28, { upper: -1, awning: '#c4524a' }); adobe(1806, 638, 34, 24);
  adobe(1520, 712, 42, 28, { dome: true, awning: '#4f8a9a' }); adobe(1586, 722, 36, 24); adobe(1672, 706, 46, 30, { upper: 1 });
  for (const [x, y] of [[1770, 708], [1808, 706]]) { rect(x - 17, y - 3, 34, 22, '#c99a63', { sh: 2.5 }); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) bush(x - 11 + i * 7.5, y + 4 + j * 6.5, 3, '#6f9f4c'); }
  lane([[1300, 610], [1390, 610], [1470, 668], [1560, 690], [1670, 720], [1760, 680], [1730, 600], [1705, 578]], 7, '#dcb46c');
  palm(1735, 718, 66, 0.18); palm(1352, 666, 62, -0.2); palm(1548, 604, 42, -0.1); palm(1810, 574, 50, 0.2);
  for (const [x, y] of [[1545, 672], [1650, 674], [1662, 668]]) tuft(x, y, '#739a4c');
  for (const [x, y] of [[1484, 650], [1492, 654], [1700, 612], [1452, 655], [1610, 722], [1776, 662]]) jar(x, y);
  for (const [x, y] of [[1470, 670], [1586, 586], [1712, 634], [1634, 716]]) person(x, y, pick(['#f5ead6', '#4f7ca8', '#c4524a']));
  camel(1494, 648, 0.66, false);
  for (const [x, y, c] of [[1420, 706, '#c4524a'], [1462, 716, '#3f7a8a']]) { rect(x - 13, y - 9, 26, 9, '#a9744a'); for (let k = 0; k < 4; k++) dot(x - 8 + k * 5.4, y - 10, 2.6, pick(['#e8a23c', '#b9533f', '#8fae4e'])); for (const k of [-12, 12]) line([[x + k, y], [x + k, y - 26]], '#7a5040', 1.6); poly([[x - 17, y - 25], [x - 10, y - 34], [x + 10, y - 34], [x + 17, y - 25]], c, { sh: 3 }); for (let k = -8; k < 12; k += 8) line([[x + k * 0.8, y - 33], [x + k * 1.4, y - 26]], '#fbf1dc', 2); person(x + 18, y, '#f5ead6'); } camel(1372, 710, 0.7, false, false);
  for (const [x, y] of [[1530, 668], [1556, 674], [1678, 640]]) bush(x, y, 9, '#7fa558', '#e8858e');
}
// ---------- Porchlight Bay ----------
function lighthouse(x, y) {
  soft([[x - 38, y + 6], [x - 26, y - 10], [x - 4, y - 16], [x + 24, y - 11], [x + 40, y + 8], [x + 6, y + 16]], '#a49aa6', { sh: 5, deck: 1 });
  rock(x - 30, y + 12, 12); rock(x + 32, y + 14, 14); rock(x + 12, y + 18, 8);
  const p = path([[x - 19, y - 8], [x - 11, y - 104], [x + 11, y - 104], [x + 19, y - 8]]); piece(p, '#fbf3e4', { sh: 5 });
  g.save(); g.clip(p); g.fillStyle = '#cf4d46'; for (const [a, h] of [[-96, 18], [-60, 19], [-24, 17]]) { g.beginPath(); g.moveTo(x - 22, y + a); g.quadraticCurveTo(x, y + a + 6, x + 22, y + a); g.lineTo(x + 22, y + a + h); g.quadraticCurveTo(x, y + a + h + 6, x - 22, y + a + h); g.fill(); } g.fillStyle = 'rgba(70,40,80,0.2)'; g.fillRect(x + 4, y - 110, 20, 110); g.fillStyle = pat; g.fill(p); g.restore();
  door(x, y - 7, 10, 15); win(x - 1, y - 52, 6, 9, { arch: true }); win(x, y - 87, 5, 8, { arch: true });
  rect(x - 16, y - 108, 32, 5, '#4a4258'); rect(x - 9, y - 124, 18, 16, '#ffe08a', { sh: 1 }); for (const k of [-9, -3, 3, 9]) line([[x + k, y - 124], [x + k, y - 108]], '#4a4258', 1.2); line([[x - 16, y - 113], [x + 16, y - 113]], '#4a4258', 1); for (let k = -15; k <= 15; k += 6) line([[x + k, y - 113], [x + k, y - 108]], '#4a4258', 0.8);
  tiles([[x - 14, y - 123], [x - 7, y - 134], [x, y - 139], [x + 7, y - 134], [x + 14, y - 123]], '#b4443f', y - 139, y - 123, x - 14, x + 14, 4, 5); dot(x, y - 142, 2.5, '#e8b64c');
  glow(x, y - 116, 75, '255,215,130', 0.6);
}
function bay() {
  const walls = ['#f6e2b8', '#f2b8a0', '#a8cdd8', '#f4d479', '#c9dcae', '#e9c2d4', '#f7efe0', '#8fb8cc', '#ee9e82'], roofs = ['#b9534a', '#4f6f94', '#c96a44', '#5d7f6a', '#7a5a86'];
  soft([[90, 990], [220, 960], [340, 946], [450, 956], [545, 992], [530, 1018], [430, 990], [330, 982], [225, 994], [150, 1036]], '#f1dca6', { sh: 2.5, deck: 1 });
  lane([[75, 905], [180, 870], [300, 852], [430, 866], [560, 900], [612, 960]], 11); lane([[130, 965], [250, 938], [360, 928], [470, 940], [560, 965]], 11); lane([[300, 852], [320, 928], [330, 970]], 8); lane([[430, 866], [520, 800], [640, 788], [700, 800]], 8);
  let i = 0; const c = (x, y, o) => { grow(x, y, 1.17, () => cottage(x, y, { wall: walls[i % walls.length], roof: roofs[(i * 2 + 1) % roofs.length], shutter: pick(['#4f7ca8', '#b9534a', '#6c8f5a']), door: pick(['#7a4a36', '#3f6a84', '#9a3f3a']), ...o })); i++; };
  for (const [x, y, r] of [[112, 825, 19], [141, 816, 15], [236, 812, 17], [520, 828, 16]]) tree(x, y, r, '#7ba356');
  c(186, 838, { gable: true, chim: true, smoke: true }); c(285, 824, { w: 42, dormer: true, chim: true }); c(360, 832, { gable: true, w: 30, rh: 22 }); c(440, 838, { w: 40, chim: true, smoke: true }); c(100, 884, { w: 38, flowers: true });
  c(184, 912, { gable: true, flowers: true, timber: true }); c(268, 898, { w: 44, h: 23, dormer: true, chim: true }); c(375, 902, { gable: true, w: 36, chim: true, smoke: true }); c(468, 908, { w: 36, flowers: true }); c(552, 874, { gable: true, w: 32 }); c(112, 956, { gable: true, chim: true }); c(525, 952, { w: 34 });
  for (const [x, y] of [[64, 934], [226, 862], [420, 892], [330, 888], [70, 846], [590, 846]]) bush(x, y, 11, '#6f9a52', pick(['#e8606a', '#fbf4e4', '#f6d04e']));
  fence([[400, 912], [430, 920], [444, 910]], '#f4ead8');
  // market stall
  rect(214, 944, 30, 10, '#a9744a'); for (let k = 0; k < 5; k++) dot(219 + k * 5.4, 943, 2.6, pick(['#e8a23c', '#c4524a', '#8fae4e'])); for (const k of [215, 243]) line([[k, 954], [k, 926]], '#7a5040', 1.8); for (let k = 0; k < 6; k++) poly([[212 + k * 5.7, 920], [217.7 + k * 5.7, 920], [218.5 + k * 6, 932], [211 + k * 6, 932]], k % 2 ? '#fbf1dc' : '#c4524a', { sh: 1.5 });
  pier(232, 986, 72, 1, Math.PI / 2 - 0.12); pier(346, 982, 82, 1, Math.PI / 2); pier(452, 992, 62, 1, Math.PI / 2 + 0.15);
  lighthouse(622, 1018);
  sailboat(290, 1048, 0.9, false); sailboat(408, 1056, 0.78, true, '#f6c6a0', '#3f6a84'); sailboat(160, 1062, 0.62, true, '#fbf1dc', '#5d7f6a');
  soft([[356, 1008, 1], [388, 1010, 1], [381, 1020], [362, 1019]], '#4f7ca8', { sh: 3 }); person(372, 1012, '#e0a63e');
  for (const [x, y] of [[245, 952], [300, 936], [346, 1030], [234, 1032], [490, 944], [396, 860]]) person(x, y);
  for (const [x, y] of [[308, 978], [386, 974], [398, 978]]) { rect(x - 5, y - 8, 10, 9, '#a9744a'); line([[x - 5, y - 4], [x + 5, y - 4]], '#7a5236', 1); }
  bird(100, 1000, 0.7); bird(128, 986, 0.5); bird(530, 1052, 0.6);
}
// ---------- Kelp Hollow ----------
function kelp(x, y, h, col) { const ph = R(0, 6), pts = []; for (let i = 0; i <= 5; i++) pts.push([x + Math.sin(i * 1.4 + ph) * 8 * (i / 5), y - h * i / 5]); strip(pts, 4, shade(col, -0.2), { w2: 1.5, sh: 2 }); for (let i = 1; i <= 5; i++) { const [a, b] = pts[i], s = i % 2 ? 1 : -1; soft([[a, b + 4, 1], [a + s * 9, b - 1], [a + s * 16, b - 12, 1], [a + s * 5, b - 9]], col, { sh: 2, rim: 0.7 }); } }
function coral(x, y, s, col) { at(x, y, s, false, () => { const br = (x0, y0, a, l, w) => { const x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l; line([[x0, y0], [x1, y1]], col, w); if (w > 3) { br(x1, y1, a - R(0.35, 0.7), l * 0.75, w - 1.6); br(x1, y1, a + R(0.35, 0.7), l * 0.75, w - 1.6); } else dot(x1, y1, w * 0.8, shade(col, 0.25)); }; g.shadowColor = 'rgba(20,20,70,0.4)'; g.shadowBlur = 8; g.shadowOffsetY = 4; br(-5, 0, -1.9, 12, 6); br(6, 0, -1.2, 13, 6); }); }
function fanCoral(x, y, r, col) { const pts = [[x, y]]; for (let i = 0; i <= 10; i++) { const a = Math.PI * (1.1 + i * 0.08); pts.push([x + Math.cos(a) * r * (i % 2 ? 1.08 : 0.95), y + Math.sin(a) * r * (i % 2 ? 1.08 : 0.95)]); } poly(pts, col, { sh: 3 }); for (let i = 0; i < 7; i++) { const a = Math.PI * (1.18 + i * 0.11); line([[x, y], [x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85]], shade(col, 0.3), 1); } }
function anemone(x, y, col) { for (let i = -4; i <= 4; i++) { line([[x + i * 1.5, y], [x + i * 3.6, y - 12 + Math.abs(i)]], col, 2.4); dot(x + i * 3.6, y - 12 + Math.abs(i), 1.7, shade(col, 0.4)); } ell(x, y, 9, 4, shade(col, -0.2), { sh: 1 }); }
function tube(a, b) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 9]; strip([a, m, b], 17, '#c9a266', { sh: 4 }); strip([a, m, b], 11, '#a8e0e4', { sh: 0 }); const c = spline([a, m, b], false, 17); c.slice(1, -1).forEach(([x, y]) => { line([[x, y - 6], [x, y + 6]], '#c9a266', 1.8); }); line([[a[0], a[1] - 3], [m[0], m[1] - 3], [b[0], b[1] - 3]], '#f4ffff', 1.4); }
function bubble(x, y, r, o = {}) {
  ell(x, y + r * 0.82, r * 0.9, r * 0.24, '#b98a62', { sh: 5 }); ell(x, y + r * 0.76, r * 0.9, r * 0.2, '#e0b878', { sh: 1 });
  glow(x, y, r * 1.7, '255,200,120', 0.35);
  const p = new Path2D(); p.arc(x, y, r, 0, TAU); g.save(); g.shadowColor = 'rgba(10,30,70,0.45)'; g.shadowBlur = 14; g.shadowOffsetY = 8; g.fillStyle = '#a5dcd8'; g.fill(p); g.restore();
  g.save(); g.clip(p);
  const gr = g.createRadialGradient(x, y + r * 0.2, r * 0.1, x, y, r); gr.addColorStop(0, '#fdf0c6'); gr.addColorStop(0.65, '#bfe6d8'); gr.addColorStop(1, '#6fc2c8'); g.fillStyle = gr; g.fill(p);
  ell(x, y + r * 0.8, r * 1.1, r * 0.35, '#8fbd74', { sh: 2 });
  if (o.garden) { tree(x - r * 0.3, y + r * 0.62, r * 0.3, '#6ea45a'); tree(x + r * 0.35, y + r * 0.66, r * 0.25, '#83b45e', { fruit: '#e8606a' }); person(x + 2, y + r * 0.72); }
  else { cottage(x - (o.two ? r * 0.2 : 0), y + r * 0.62, { w: r * 0.82, h: r * 0.42, rh: r * 0.38, gable: o.gable, wall: o.wall, roof: o.roof }); if (r > 36) cottage(x + r * 0.52, y + r * 0.66, { w: r * 0.4, h: r * 0.24, rh: r * 0.22, gable: true, wall: '#f7efe0', roof: '#c96a44' }); bush(x - r * 0.62, y + r * 0.68, r * 0.12); }
  g.restore();
  g.strokeStyle = '#f2fdfb'; g.lineWidth = 2.4; g.stroke(p); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 3.5; g.beginPath(); g.arc(x, y, r * 0.82, Math.PI * 1.08, Math.PI * 1.42); g.stroke(); dot(x + r * 0.62, y - r * 0.42, r * 0.07, '#fff');
}
function kelpHollow() {
  const cx = 955, cy = 915;
  const L = blobPts(cx, cy, 282, 150, 16, 0.07);
  const k = (s, dy = 0) => L.map(([x, y]) => [cx + (x - cx) * s, cy + dy + (y - cy) * s]);
  soft(k(1.1), '#f0dca4', { sh: 5, deck: 1.4 }); soft(k(1.03), '#f6f6e6', { sh: 2.5, deck: 1.8 }); soft(k(0.985), '#82d2c8', { sh: 4, deck: 1 });
  soft(k(0.9, 5), '#4fb3bc', { sh: 7, deck: 1 }); soft(k(0.79, 10), '#34909f', { sh: 8, deck: 1 }); soft(k(0.66, 16), '#2a7490', { sh: 9, deck: 1 });
  for (const [x, y] of [[760, 832], [858, 808], [1085, 842], [1140, 932], [735, 935], [960, 800]]) line([[x, y], [x + 11, y - 4], [x + 24, y], [x + 36, y - 3]], 'rgba(235,255,250,0.7)', 1.6);
  for (const [x, y, h] of [[738, 965, 90], [756, 985, 118], [778, 1000, 76], [1140, 975, 100], [1163, 955, 122], [1182, 935, 70], [878, 868, 58], [1040, 862, 66], [1022, 1048, 62]]) kelp(x, y, h, pick(['#6f9a48', '#8aac4e', '#4f8a5a']));
  tube([830, 882], [955, 928]); tube([955, 928], [1086, 874]); tube([826, 878], [762, 938]); tube([1088, 870], [1152, 928]); tube([955, 928], [862, 1006]); tube([955, 928], [1070, 1004]); tube([1086, 874], [1070, 1004]); tube([830, 882], [862, 1006]);
  bubble(826, 878, 43, { gable: true, wall: '#f6e2b8', roof: '#c96a44' }); bubble(1088, 870, 43, { wall: '#f2b8a0', roof: '#4f6f94' }); bubble(955, 922, 58, { garden: true });
  bubble(858, 1006, 39, { wall: '#f7efe0', roof: '#7a5a86' }); bubble(1072, 1004, 41, { gable: true, wall: '#c9dcae', roof: '#b9534a' });
  bubble(762, 938, 30, { gable: true, wall: '#a8cdd8', roof: '#b9534a' }); bubble(1152, 928, 31, { wall: '#f4d479', roof: '#5d7f6a' });
  for (const [x, y, s, c] of [[790, 1004, 1.1, '#ee7a70'], [1122, 1002, 1.2, '#f2a04e'], [818, 1030, 0.8, '#c97ab8'], [960, 1042, 1, '#ee7a70'], [1092, 1030, 0.7, '#f6c25a'], [752, 900, 0.7, '#c97ab8']]) coral(x, y, s, c);
  fanCoral(930, 1045, 26, '#c46aa8'); fanCoral(1160, 978, 24, '#ee7a70'); fanCoral(762, 1000, 21, '#f2a04e');
  anemone(995, 1050, '#ee8ab0'); anemone(820, 962, '#f2a04e'); anemone(1115, 945, '#b88ad8');
  rock(838, 1042, 16, '#7f8aa8'); rock(1070, 1048, 20, '#7f8aa8'); rock(915, 1055, 11, '#8f9ab4');
  g.save(); g.globalCompositeOperation = 'screen'; g.clip(path(spline(k(0.97), true, 6))); for (const [x, w] of [[800, 26], [868, 14], [990, 34], [1090, 18]]) { const gr = g.createLinearGradient(0, 780, 0, 1010); gr.addColorStop(0, 'rgba(220,255,230,0.3)'); gr.addColorStop(1, 'rgba(220,255,230,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x, 770); g.lineTo(x + w, 770); g.lineTo(x + w * 2 - 60, 1030); g.lineTo(x - 70, 1030); g.fill(); } g.restore();
  turtle(1128, 842, 0.95, true);
  for (const [x, y, s, f, c] of [[762, 870, 0.95, false, '#f6b13e'], [786, 884, 0.75, false, '#f6b13e'], [766, 896, 0.6, false, '#f6b13e'], [950, 838, 0.9, true, '#ee7a70'], [978, 850, 0.65, true, '#ee7a70'], [1125, 900, 0.8, true, '#f4dc5a'], [962, 1018, 0.7, false, '#f4dc5a'], [792, 940, 0.8, false, '#e8e2f4']]) fish(x, y, s, f, c);
  for (const [x, y] of [[905, 860], [912, 846], [1000, 880], [1006, 866], [800, 990], [1118, 866], [1010, 970]]) { g.strokeStyle = '#e4fbf8'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, R(2, 4.5), 0, TAU); g.stroke(); }
  for (const [x, y, r] of [[690, 860, 10], [705, 1030, 15], [1192, 830, 12], [1225, 1010, 10]]) rock(x, y, r);
}
// ---------- Wildwood ----------
function oak(x, y, s, col = '#4f8a50', hollow = false) { // giant old tree
  const t = '#80563f';
  at(x, y, s, false, () => {
    ell(8, 2, 74, 12, '#3f6a42', { sh: 0 });
    soft([[-60, 6, 1], [-32, -6], [-20, -30], [-18, -70], [-26, -110], [-56, -146], [-42, -148], [-10, -122], [-6, -158, 1], [8, -158, 1], [10, -120], [44, -150], [56, -144], [24, -106], [18, -70], [22, -28], [36, -6], [66, 7, 1], [34, 2], [16, 10, 1], [2, -4], [-14, 8, 1], [-30, 1]], t, { sh: 5, deck: 0.8 });
    for (const [a, b] of [[-10, -4], [-1, -3], [9, -1]]) line([[a, b], [a + 4, -40], [a - 2, -75], [a + 2, -110]], '#5e3d30', 1.8);
    for (const [a, b] of [[-15, -30], [15, -55]]) line([[a, b], [a + 2, b - 30]], '#a9785a', 2);
    if (hollow) { ell(2, -62, 11, 15, '#a9785a', { sh: 1 }); ell(3, -61, 8, 12, '#2f2030', { sh: 0 }); } else { blob(-10, -20, 6, 8, '#6f9a48', { sh: 1 }); ell(8, -76, 4, 7, '#5e3d30', { sh: 0 }); }
    const lobes = [[-70, -158, 44, -0.2], [68, -162, 46, -0.18], [-30, -198, 52, -0.06], [34, -204, 50, -0.02], [-58, -176, 36, 0.06], [50, -182, 38, 0.08], [0, -172, 48, 0.02], [-6, -222, 40, 0.14]];
    for (const [a, b, r, k] of lobes) {
      const c = shade(col, k); blob(a, b, r, r * 0.74, c, { sh: 5, n: 17, j: 0.09, deck: 1 });
      for (let j = 0; j < r * 0.9; j++) { const an = R(0, TAU), q = R(0.25, 0.92); leaf(a + Math.cos(an) * r * q, b + Math.sin(an) * r * 0.72 * q, R(3, 5.5), R(-1.3, 0.3), shade(c, Math.sin(an) < 0 ? R(0.12, 0.32) : -R(0.1, 0.25))); }
    }
  });
}
function mushroom(x, y, s) { rect(x - 2 * s, y - 7 * s, 4 * s, 7 * s, '#f4e8d4'); const p = new Path2D(); p.ellipse(x, y - 7 * s, 7 * s, 6 * s, 0, Math.PI, 0); p.closePath(); piece(p, '#cf5546', { sh: 1.5 }); dot(x - 3 * s, y - 9 * s, 1.2 * s, '#fff5e4'); dot(x + 2 * s, y - 11 * s, 1 * s, '#fff5e4'); dot(x + 4 * s, y - 8.5 * s, 0.8 * s, '#fff5e4'); }
function fern(x, y, s, col) { for (const a of [-2.7, -2.1, -1.57, -1.0, -0.45]) { const ex = x + Math.cos(a) * 24 * s, ey = y + Math.sin(a) * 20 * s; const mx = (x + ex) / 2, my = Math.min(y, ey) - 7 * s; line([[x, y], [mx, my], [ex, ey]], col, 1.3); const c = spline([[x, y], [mx, my], [ex, ey]], false, 4 * s); c.forEach(([p, q], i) => { if (i) { leaf(p - 2 * s, q + 1, 3 * s, 0.7, col); leaf(p + 2 * s, q + 1, 3 * s, -0.7, shade(col, 0.2)); } }); } }
function wildwood() {
  for (const [x, y, r] of [[1262, 812, 24], [1300, 792, 30], [1345, 800, 24], [1430, 790, 27], [1478, 806, 32], [1530, 792, 23], [1668, 790, 29], [1712, 778, 24], [1752, 800, 30], [1892, 778, 31], [1925, 800, 36]]) tree(x, y, r, pick(['#5f9254', '#71a058', '#4d8456', '#86a952', '#c59a48']));
  for (const [x, y, h] of [[1396, 808, 62], [1415, 815, 46], [1560, 812, 58], [1692, 815, 50], [1838, 792, 66]]) spruce(x, y, h, '#3f7254', false);
  river([[1520, 748], [1575, 800], [1545, 870], [1620, 920], [1625, 985], [1560, 1035], [1575, 1100]], 16, 56);
  oak(1352, 955, 0.93, '#4f8a50', true); oak(1722, 925, 0.82, '#679a4c'); oak(1880, 1000, 0.98, '#467f54');
  for (const [x, y, r] of [[1600, 900, 8], [1650, 975, 11], [1590, 1010, 9], [1543, 1062, 13], [1607, 1050, 8]]) rock(x, y, r);
  // stepping stones
  for (const [x, y] of [[1600, 962], [1622, 966], [1645, 960]]) ell(x, y, 10, 5, '#c9c2c4', { sh: 3 });
  owl(1388, 815, 0.9);
  strip([[1340, 822], [1380, 819], [1418, 808]], 7, '#80563f', { w2: 3 }); owl(1389, 813, 1.05);
  deer(1463, 990, 1.12, false); deer(1540, 942, 0.68, true, false);
  bear(1726, 1014, 1.22, true);
  fox(1494, 1062, 1.2, false);
  bear(1800, 985, 0.62, true); bush(1352, 1034, 11, '#5a8c48', '#d8504a'); bush(1795, 900, 12, '#5a8c48', '#8a6ad0');
  for (const [x, y] of [[1310, 850], [1284, 878], [1430, 860], [1765, 845], [1905, 905]]) strip([[x, y], [x + 5, y + 18], [x - 2, y + 34], [x + 2, y + 48]], 2.6, '#7c9a46', { w2: 1.2, sh: 2, rim: 0, tex: 0 });
  bird(1610, 800, 0.8, '#f0b84e'); bird(1785, 870, 0.6, '#f8f2e6');
  // fallen log
  strip([[1668, 1055], [1772, 1045]], 22, '#8a5e44', { sh: 5 }); ell(1668, 1055, 7, 11, '#d9ad7c', { sh: 2 }); g.strokeStyle = '#a8784e'; g.lineWidth = 0.9; for (const r of [3, 6]) { g.beginPath(); g.ellipse(1668, 1055, r * 0.6, r, 0, 0, TAU); g.stroke(); } line([[1684, 1050], [1726, 1046]], '#62402f', 1.2); line([[1700, 1060], [1756, 1054]], '#62402f', 1.2); blob(1735, 1038, 16, 4, '#7fa850', { sh: 1 }); mushroom(1716, 1040, 0.8);
  // rabbits
  for (const [x, y, f] of [[1784, 1052, true], [1814, 1064, false]]) at(x, y, 1, f, () => { soft([[-9, -2], [-9, -11], [0, -13], [7, -9], [7, 0], [-4, 1]], '#c7a78a', { sh: 2.5 }); ell(8, -14, 5.5, 5, '#c7a78a'); ell(6, -23, 2, 7, '#c7a78a', { rot: -0.2 }); ell(11, -22, 2, 7, '#b8967a', { rot: 0.3 }); dot(10, -15, 1.1, '#2d1f24'); ell(-10, -7, 3.6, 3.6, '#fbf4e8'); });
  for (const [x, y, s] of [[1270, 1000, 1.3], [1302, 1052, 1.1], [1420, 1040, 1.3], [1640, 1070, 1], [1850, 1048, 1.4], [1455, 870, 0.8], [1782, 920, 0.9], [1660, 880, 0.8]]) fern(x, y, s, pick(['#3f7246', '#5a8c48', '#7aa050']));
  for (const [x, y, s] of [[1290, 990, 1.1], [1302, 996, 0.8], [1415, 995, 1], [1845, 1022, 1.2], [1832, 1026, 0.8], [1448, 1066, 0.9], [1668, 890, 0.8]]) mushroom(x, y, s);
  for (let i = 0; i < 42; i++) { const x = R(1290, 1900), y = R(880, 1070); if (rnd() < 0.5) flower(x, y, pick(['#fbf4e4', '#b79ad8', '#f3c34c'])); else tuft(x, y, '#3d6a3e'); }
  for (const [x, y] of [[1425, 900], [1500, 930], [1668, 920], [1855, 940], [1640, 1030], [1310, 1010], [1560, 850], [1810, 870], [1450, 1035], [1690, 965]]) { glow(x, y, 11, '255,230,120', 0.8); dot(x, y, 1.8, '#fff2a8'); }
}
// ---------- between the lands ----------
function extras() {
  river([[610, 392], [640, 440], [622, 505], [662, 570], [640, 640], [668, 700], [715, 752], [762, 784], [800, 820]], 10, 26);
  archBridge(668, 706, 58);
  // transitions
  for (const [x, y, h] of [[618, 466, 34], [678, 462, 28], [703, 478, 38], [730, 466, 25], [588, 545, 32], [606, 560, 24]]) spruce(x, y, h, '#48765e', false);
  for (const [x, y, r] of [[620, 552, 10], [690, 500, 8], [573, 532, 9], [1180, 462, 11], [1215, 478, 8]]) rock(x, y, r);
  for (const [x, y, r] of [[1215, 660, 12], [1245, 690, 9], [1262, 540, 10], [1285, 745, 11]]) bush(x, y, r, '#a3a85a');
  for (const [x, y, r] of [[668, 770, 17], [1140, 768, 15], [1180, 775, 19], [1215, 790, 16]]) tree(x, y, r, '#6f9c54');
  // sea life and boats
  sailboat(52, 800, 0.72, false); sailboat(1888, 690, 0.55, true, '#f6e0b0', '#7a5a86'); sailboat(705, 392, 0.34, false); longship(575, 368, 0.001, false);
  for (const [x, y, r] of [[28, 640, 11], [1905, 560, 9], [20, 1050, 16], [1215, 1066, 13]]) { ell(x, y + 5, r * 1.8, r * 0.6, '#d6eee8', { sh: 1 }); rock(x, y + 4, r); }
  floe(30, 565, 15); floe(58, 582, 9);
  // whale
  soft([[1188, 1052], [1200, 1032], [1226, 1029], [1240, 1042], [1252, 1038], [1258, 1026], [1262, 1042], [1272, 1040], [1256, 1054], [1220, 1060]], '#3f5f8c', { sh: 4 }); dot(1201, 1044, 1.5, '#10182c'); line([[1192, 1051], [1215, 1055]], '#cfe0ee', 1.2); line([[1207, 1029], [1204, 1017], [1197, 1014]], '#eafaff', 1.6); line([[1207, 1029], [1211, 1017], [1218, 1014]], '#eafaff', 1.6);
  for (const [x, y] of [[42, 760], [1880, 500], [1875, 745], [700, 1062], [1230, 930], [60, 1065], [680, 380], [1872, 430]]) line([[x - 14, y], [x - 5, y - 4], [x + 4, y], [x + 14, y - 3]], 'rgba(240,255,252,0.65)', 1.5);
  bird(1240, 420, 0.7); bird(1262, 408, 0.5); bird(560, 300, 0.7); bird(586, 290, 0.5); bird(72, 610, 0.6);
}
function finish() {
  g.save(); g.globalCompositeOperation = 'soft-light';
  const l = g.createLinearGradient(0, 0, W, H); l.addColorStop(0, 'rgba(255,215,160,0.4)'); l.addColorStop(0.5, 'rgba(255,240,220,0)'); l.addColorStop(1, 'rgba(60,30,110,0.35)'); g.fillStyle = l; g.fillRect(0, 0, W, H); g.restore();
  const v = g.createRadialGradient(W / 2, H / 2, H * 0.55, W / 2, H / 2, W * 0.62); v.addColorStop(0, 'rgba(30,15,60,0)'); v.addColorStop(1, 'rgba(30,15,60,0.28)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  g.globalAlpha = 0.1; g.fillStyle = pat; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
}
function paint() {
  const t0 = Date.now();
  const step = (s, fn) => { seed = s; fn(); };
  step(11, sky); step(12, aurora); step(15, sea); step(16, land); step(13, () => { g.save(); g.translate(0, 26); mountains(); g.restore(); }); step(14, redDust); step(17, tufts);
  step(20, frostfjord); step(21, extras); step(22, lanternValley); step(23, hearthmoor); step(24, palmOasis); step(25, cloudrest);
  step(26, bay); step(27, kelpHollow); step(28, wildwood); step(29, finish);
  const o = document.createElement('canvas'); o.width = W; o.height = H; const x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.filter = 'saturate(1.14) contrast(1.09) brightness(0.99)'; x.drawImage(cv, 0, 0, W, H);
  console.log('painted ms', Date.now() - t0);
  return o.toDataURL('image/png');
}
