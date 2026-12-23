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
function floe(x, y, r) { soft(blobPts(x, y + 4, r, r * 0.42, 7, 0.25), '#a9cfdc', { sh: 3 }); soft(blobPts(x, y, r, r * 0.42, 7, 0.2), '#f7f9fc', { sh: 2 }); }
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
  lane([[837, 246], [866, 254], [906, 250], [940, 258], [1000, 270], [1038, 252], [1056, 243]], 5); spurs([[882, 268], [906, 238], [958, 234], [993, 270], [935, 276], [1028, 244]], [[[837, 246], [866, 254], [906, 250], [940, 258], [1000, 270], [1038, 252], [1056, 243]]], 4);
  windmill(905, 89, 0.82, 0.35); tree(960, 92, 12, '#7fae5e'); bush(978, 96, 8); canvasHouse(946, 94, 0.62, '#5f93b4');
  tree(708, 210, 17, '#78a85a'); barrelHouse(746, 214, 1, '#d8615a'); grow(770, 210, 0.7, () => tallHouse(770, 212, '#a8cdd8', '#b9534a')); canvasHouse(785, 222, 0.78, '#e2a046'); bush(716, 222, 7, '#6f9a58', '#f2a0b8'); person(765, 225);
  tree(862, 232, 21, '#6f9f58'); windmill(1028, 242, 1.05, 0.8); grow(893, 238, 0.82, () => cottage(893, 238, { gable: true, wall: '#f6e2b8', roof: '#5d7f6a', timber: true })); grow(976, 262, 0.8, () => tallHouse(976, 244, '#f2b8a0', '#4f6f94')); canvasHouse(906, 236, 1.02, '#5f93b4'); barrelHouse(958, 232, 0.9, '#d8615a'); canvasHouse(882, 266, 0.9, '#e2a046'); barrelHouse(993, 268, 0.95, '#5f93b4'); canvasHouse(935, 274, 0.8, '#6c9a6a');
 for (const [x, y] of [[925, 254], [956, 264], [1012, 258]]) person(x, y);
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
  const v = lv++ % 3, roof = ['#44506a', '#2f6a68', '#5a6274', '#7a4a52', '#3d5a74'][(lv * 2) % 5];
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
function archBridge(x, y, w) { const p = new Path2D(); p.moveTo(x - w / 2, y + 6); p.quadraticCurveTo(x, y - 30, x + w / 2, y + 6); p.lineTo(x + w / 2 - 9, y + 8); p.quadraticCurveTo(x, y - 12, x - w / 2 + 9, y + 8); p.closePath(); piece(p, '#b9aa9a', { sh: 4 }); for (let i = 1; i < 8; i++) { const t = i / 8, px = x - w / 2 + w * t, py = y + 6 - 36 * 2 * t * (1 - t); line([[px, py + 1], [px, py + 7]], '#8d7e78', 1); line([[px, py - 8], [px, py]], '#a64238', 1.8); } line(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [x - w / 2 + w * t, y - 2 - 72 * t * (1 - t)]; }), '#a64238', 2.6); }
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
function haystack(x, y) { const p = path(spline([[x - 13, y, 1], [x - 10, y - 12], [x, y - 20], [x + 10, y - 12], [x + 13, y, 1]], true, 3)); piece(p, '#e2b857', { sh: 3 }); g.save(); g.clip(p); for (let i = 0; i < 40; i++) { const a = x + R(-12, 12), b = y - R(0, 19); line([[a, b], [a + (a - x) * 0.15, b + 5]], rnd() < 0.5 ? '#f5d888' : '#b9872f', 0.8); } g.restore(); }
function well(x, y) { rect(x - 8, y - 9, 16, 9, '#b3aab4'); line([[x - 8, y - 4], [x + 8, y - 4]], '#8d8494', 0.8); for (const k of [-7, 7]) line([[x + k, y - 9], [x + k, y - 22]], '#7a5040', 1.8); tiles([[x - 12, y - 20], [x, y - 30], [x + 12, y - 20]], '#8a5a44', y - 30, y - 20, x - 12, x + 12, 3, 4); }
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
// ---------- Kelp Hollow ----------
function kelp(x, y, h, col) { const ph = R(0, 6), pts = []; for (let i = 0; i <= 5; i++) pts.push([x + Math.sin(i * 1.4 + ph) * 8 * (i / 5), y - h * i / 5]); strip(pts, 4, shade(col, -0.2), { w2: 1.5, sh: 2 }); for (let i = 1; i <= 5; i++) { const [a, b] = pts[i], s = i % 2 ? 1 : -1; soft([[a, b + 4, 1], [a + s * 9, b - 1], [a + s * 16, b - 12, 1], [a + s * 5, b - 9]], col, { sh: 2, rim: 0.7 }); } }
function coral(x, y, s, col) { at(x, y, s, false, () => { const br = (x0, y0, a, l, w) => { const x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l; line([[x0, y0], [x1, y1]], col, w); if (w > 3) { br(x1, y1, a - R(0.35, 0.7), l * 0.75, w - 1.6); br(x1, y1, a + R(0.35, 0.7), l * 0.75, w - 1.6); } else dot(x1, y1, w * 0.8, shade(col, 0.25)); }; g.shadowColor = 'rgba(20,20,70,0.4)'; g.shadowBlur = 8; g.shadowOffsetY = 4; br(-5, 0, -1.9, 12, 6); br(6, 0, -1.2, 13, 6); }); }
function fanCoral(x, y, r, col) { const pts = [[x, y]]; for (let i = 0; i <= 10; i++) { const a = Math.PI * (1.1 + i * 0.08); pts.push([x + Math.cos(a) * r * (i % 2 ? 1.08 : 0.95), y + Math.sin(a) * r * (i % 2 ? 1.08 : 0.95)]); } poly(pts, col, { sh: 3 }); for (let i = 0; i < 7; i++) { const a = Math.PI * (1.18 + i * 0.11); line([[x, y], [x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85]], shade(col, 0.3), 1); } }
function anemone(x, y, col) { for (let i = -4; i <= 4; i++) { line([[x + i * 1.5, y], [x + i * 3.6, y - 12 + Math.abs(i)]], col, 2.4); dot(x + i * 3.6, y - 12 + Math.abs(i), 1.7, shade(col, 0.4)); } ell(x, y, 9, 4, shade(col, -0.2), { sh: 1 }); }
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
// ---------- between the lands ----------
function extras() {
  archBridge(660, 662, 60);
  // transitions
  for (const [x, y, h] of [[618, 466, 34], [678, 462, 28], [703, 478, 38], [730, 466, 25], [588, 545, 32], [606, 560, 24]]) spruce(x, y, h, '#48765e', false);
  for (const [x, y, r] of [[620, 552, 10], [690, 500, 8], [573, 532, 9], [1180, 462, 11], [1215, 478, 8]]) rock(x, y, r);
  for (const [x, y, r] of [[1215, 660, 12], [1245, 690, 9], [1262, 540, 10], [1285, 745, 11]]) bush(x, y, r, '#a3a85a');
  for (const [x, y, r] of [[668, 770, 17], [1140, 768, 15], [1180, 775, 19], [1215, 790, 16]]) tree(x, y, r, '#6f9c54');
  // sea life and boats
  sailboat(52, 800, 0.72, false); sailboat(1897, 648, 0.55, true, '#f6e0b0', '#7a5a86'); sailboat(705, 392, 0.34, false); 
  for (const [x, y, r] of [[28, 640, 11], [1905, 560, 9], [20, 1050, 16], [1215, 1066, 13]]) { ell(x, y + 5, r * 1.8, r * 0.6, '#d6eee8', { sh: 1 }); rock(x, y + 4, r); }
  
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
  step(11, sky); step(12, aurora); step(15, sea); step(16, land); step(13, mountains); step(14, () => { g.save(); g.translate(RD.x, 251); g.scale(0.9, 0.9); g.translate(-RD.x, -RD.y); redDust(); g.restore(); }); step(17, tufts);
  step(40, frostGround); step(42, lanternGround); step(43, hearthGround); step(44, oasisGround); step(45, bayGround); step(46, woodGround);
  step(20, frostfjord); step(21, extras); step(22, lanternValley); step(23, hearthmoor); step(24, palmOasis); step(25, () => { g.save(); g.translate(0, 24); cloudrest(); g.restore(); });
  step(26, bay); step(27, kelpHollow); step(28, wildwood); step(29, finish);
  const o = document.createElement('canvas'); o.width = W; o.height = H; const x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.filter = 'saturate(1.14) contrast(1.09) brightness(0.99)'; x.drawImage(cv, 0, 0, W, H);
  console.log('painted ms', Date.now() - t0);
  return o.toDataURL('image/png');
}
