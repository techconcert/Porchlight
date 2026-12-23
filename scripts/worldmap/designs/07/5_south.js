// ---- Porchlight Bay, Kelp Hollow, Wildwood
function pier(x0, y0, x1, y1) {
  const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 6), a = Math.atan2(y1 - y0, x1 - x0), px = -Math.sin(a) * 6, py = Math.cos(a) * 6;
  for (let i = 1; i <= n; i += 3) { const x = lerp(x0, x1, i / n), y = lerp(y0, y1, i / n); for (const s of [-1, 1]) line([[x + px * s, y + py * s], [x + px * s, y + py * s + 9]], '#4c3040', 3); }
  P([[x0 + px, y0 + py], [x1 + px, y1 + py], [x1 - px, y1 - py], [x0 - px, y0 - py]], '#b88068', 0.85);
  for (let i = 1; i < n; i++) { const x = lerp(x0, x1, i / n), y = lerp(y0, y1, i / n); line([[x + px, y + py], [x - px, y - py]], alpha('#4c2c3c', 0.6), 0.9); }
  emit(x1, y1 - 12, 3, '#ffd070'); line([[x1, y1], [x1, y1 - 9]], '#4c3040', 1.6); glow(x1, y1 - 12, 22, '#ffc766', 0.8); reflect(x1, y1 + 14, '#ffc766', 8, 5);
}
function lighthouse(x, y) {
  g.save(); g.globalCompositeOperation = 'screen';
  for (const [dx, dy] of [[-300, -46], [230, 34]]) { const gr = g.createLinearGradient(x, y - 98, x + dx, y - 98 + dy); gr.addColorStop(0, 'rgba(255,235,170,.55)'); gr.addColorStop(1, 'rgba(255,235,170,0)'); g.fillStyle = gr; poly([[x, y - 102], [x + dx, y - 98 + dy - 28], [x + dx, y - 98 + dy + 22], [x, y - 94]]); g.fill(); }
  g.restore();
  for (const [dx, dy, r] of [[-26, 2, 13], [-12, 8, 11], [18, 5, 14], [30, -2, 10], [2, 10, 12]]) S([[x + dx - r, y + dy], [x + dx - r * 0.5, y + dy - r * 0.8], [x + dx + r * 0.5, y + dy - r * 0.7], [x + dx + r, y + dy], [x + dx, y + dy + r * 0.3]], hgrad(x + dx - r, x + dx + r, '#c4a4b0', '#54486c'), 0.8);
  shadow(x, y, 28, 7);
  const body = () => poly([[x - 19, y], [x - 11, y - 86], [x + 11, y - 86], [x + 19, y]]);
  body(); paint(hgrad(x - 19, x + 19, '#fff0e4', '#8c80b0'), 0);
  g.save(); body(); g.clip(); for (const k of [14, 46, 74]) { g.fillStyle = hgrad(x - 19, x + 19, '#e85c58', '#7c2850'); g.fillRect(x - 24, y - k - 14, 48, 15); } g.restore(); body(); paint(null, 0.9, 1.2);
  door(x, y, 9, 14); windowLit(x, y - 38, 5, 8, '#ffc766', true); windowLit(x, y - 68, 4.5, 7, '#ffc766', true);
  P([[x - 16, y - 86], [x + 16, y - 86], [x + 14, y - 91], [x - 14, y - 91]], '#4c3458', 0.9);
  P([[x - 9, y - 91], [x - 9, y - 106], [x + 9, y - 106], [x + 9, y - 91]], '#fff2b0', 0.9); for (const d of [-3, 3]) line([[x + d, y - 106], [x + d, y - 91]], '#6c4458', 1); line([[x - 16, y - 93], [x + 16, y - 93]], '#3c2848', 1.2);
  P([[x - 13, y - 106], [x, y - 120], [x + 13, y - 106]], '#b03c54', 0.9); E(x, y - 122, 2, 2, '#ffd890'); glow(x, y - 98, 62, '#ffe0a0', 0.9);
}
function bunting(x0, y0, x1, y1) { const n = 14, pts = []; for (let i = 0; i <= n; i++) pts.push([lerp(x0, x1, i / n), lerp(y0, y1, i / n) + Math.sin(i / n * Math.PI) * 9]); line(pts, '#4c3048', 0.8, true); for (let i = 1; i < n; i++) { const [x, y] = pts[i]; emit(x, y + 2.4, 2.2, '#ffd878'); glow(x, y + 2, 7, '#ffc766', 0.8); } }
function bay() {
  path([[60, 970], [110, 900], [180, 880], [250, 868], [330, 880], [430, 890], [480, 935], [520, 975]], 10, '#d8b0a0');
  path([[180, 880], [170, 830], [240, 800], [330, 815], [420, 800], [470, 840], [430, 890]], 7, '#d8b0a0');
  path([[110, 900], [150, 950], [185, 975]], 7, '#d8b0a0');
  const hs = [[145, 838, 44, true, '#d87c80', '#4c5484'], [200, 815, 42, false, '#7ca8c0', '#8c4458'], [262, 808, 40, true, '#e8c080', '#54689c'], [322, 828, 48, false, '#efdcc8', '#a05058'], [388, 812, 40, true, '#8cb4a0', '#804860'], [446, 826, 42, false, '#d8949c', '#48507c'], [115, 880, 46, false, '#e8b878', '#6c4068'], [204, 862, 42, true, '#b4a0d0', '#a8545c'], [288, 868, 44, false, '#78a4bc', '#b05c50'], [384, 870, 40, true, '#e4a088', '#4c5484'], [468, 885, 40, true, '#f0d8b8', '#8c4458'], [96, 945, 42, true, '#88b0b0', '#94485c'], [163, 938, 46, false, '#d88890', '#505c8c']];
  for (const [x, y, w, front, wall, roof] of hs) at(y, () => house(x, y, { w, h: front ? 25 : 22, rh: front ? 20 : 19, front, wall, roof, dormer: !front && w > 43, timber: rnd() < 0.3 ? '#f4e4d4' : null }));
  for (const [x, y, r] of [[82, 845, 14], [62, 870, 11], [236, 842, 9], [355, 868, 10], [492, 840, 14], [515, 858, 10], [52, 918, 13], [75, 1000, 15], [105, 1020, 11], [50, 1040, 13], [430, 845, 9], [130, 985, 10]]) at(y, () => roundTree(x, y, r, pick(['#5a8c68', '#6c985c', '#48806c'])));
  for (const [x, y, h] of [[120, 810, 30], [98, 818, 24], [495, 800, 28], [350, 786, 26], [160, 792, 22]]) at(y, () => spruce(x, y, h, 0));
  at(975, () => lighthouse(545, 972));
  at(905, () => bunting(132, 896, 232, 890)); at(912, () => bunting(300, 898, 420, 902));
  at(932, () => { // market stall
    const x = 250, y = 928; shadow(x, y, 22, 5); line([[x - 16, y], [x - 16, y - 22]], '#5c3a44', 2); line([[x + 16, y], [x + 16, y - 22]], '#5c3a44', 2); P([[x - 18, y - 10], [x + 18, y - 10], [x + 18, y - 3], [x - 18, y - 3]], '#a86c5c', 0.9); for (let i = -13; i < 16; i += 6) E(x + i, y - 12, 2.6, 2.4, pick(['#e86860', '#f0c060', '#8cb868']), 0.7, 0.7); for (let i = 0; i < 6; i++) P([[x - 21 + i * 7, y - 27], [x - 14 + i * 7, y - 27], [x - 13 + i * 7, y - 19], [x - 21 + i * 7, y - 19]], i % 2 ? '#f4e0d0' : '#c85868', 0.7, 0.8); glow(x, y - 14, 30, '#ffc766', 0.6);
  });
  at(945, () => { person(228, 936, '#4c6498'); person(276, 940, '#c86058', 0.9); person(320, 888, '#5c8460'); person(450, 916, '#d09850', 1, '#4c5484'); });
  flush();
  pier(215, 952, 290, 990); pier(478, 955, 415, 978); pier(150, 985, 228, 1030);
  boat(320, 1020, 1.15, '#a84c58', '#f0dcd0'); boat(400, 1048, 0.85, '#3c6488', '#f4c890'); boat(262, 1054, 0.75, '#4c7c70', '#e89890');
  // rowing boat with a lantern
  S([[366, 962], [380, 968], [400, 962], [394, 974], [374, 974]], '#c89060', 0.9); person(383, 968, '#4c5484', 0.8); E(398, 958, 2, 2.4, '#ffe9a0'); glow(398, 958, 18, '#ffc766', 0.9); reflect(398, 978, '#ffc766', 6, 5);
  for (const [x, y] of [[300, 975], [365, 998], [215, 1040], [455, 1010], [330, 1062]]) reflect(x, y, '#ffc070', 6, 6);
}
function kelpPlant(x, y, h, col) {
  const pts = []; for (let i = 0; i <= 7; i++) pts.push([x + Math.sin(i * 1.25 + x) * 5 * (i / 7 + 0.3), y - h * i / 7]);
  line(pts, mix(col, '#0c2c44', 0.3), 2.6, true);
  for (let i = 1; i < 8; i++) { const [px, py] = pts[i], s = i % 2 ? 1 : -1; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + s * 14, py - 3, px + s * 12, py - 15); g.quadraticCurveTo(px + s * 3, py - 9, px, py); paint(mix(col, i > 4 ? '#c8f0a0' : '#184c58', 0.2), 0.45, 0.7); }
}
function coral(x, y, s, col, type) {
  E(x, y + 1, 13 * s, 3 * s, alpha('#08284c', 0.4));
  if (type === 0) { const br = (px, py, a, l, d) => { const qx = px + Math.cos(a) * l, qy = py + Math.sin(a) * l; line([[px, py], [qx, qy]], col, d * 1.5 * s); if (d > 1) { br(qx, qy, a - 0.5, l * 0.75, d - 1); br(qx, qy, a + 0.45, l * 0.75, d - 1); } else E(qx, qy, 1.6 * s, 1.6 * s, mix(col, '#ffffff', 0.4)); }; br(x, y, -Math.PI / 2, 10 * s, 3); }
  else if (type === 1) { g.beginPath(); g.moveTo(x, y); g.arc(x, y - 3 * s, 15 * s, Math.PI * 1.08, Math.PI * 1.92); g.closePath(); paint(col, 0.6, 0.9); for (let a = 1.15; a < 1.9; a += 0.09) line([[x, y], [x + Math.cos(a * Math.PI) * 14 * s, y - 3 * s + Math.sin(a * Math.PI) * 14 * s]], alpha('#4c1c5c', 0.5), 0.7); }
  else if (type === 2) { for (const [d, h] of [[-7, 13], [0, 20], [8, 11]]) { P([[x + d * s - 3 * s, y], [x + d * s - 4 * s, y - h * s], [x + d * s + 4 * s, y - h * s], [x + d * s + 3 * s, y]], col, 0.6, 0.8); E(x + d * s, y - h * s, 4 * s, 1.8 * s, '#3c2458', 0.7, 0.8); } }
  else { E(x, y - 6 * s, 11 * s, 8 * s, col, 0.6, 0.9); for (let k = -1; k <= 1; k++) line([[x - 8 * s, y - (6 - k * 4) * s], [x - 3 * s, y - (8 - k * 4) * s], [x + 2 * s, y - (5 - k * 4) * s], [x + 8 * s, y - (7 - k * 4) * s]], alpha('#4c1c5c', 0.55), 0.9, true); }
}
function fish(x, y, s, f, col) {
  g.save(); g.translate(x, y); g.scale(f * s, s);
  P([[-6, 0], [-13, -5], [-11, 0], [-13, 5]], mix(col, '#40206c', 0.25), 0.7, 0.8);
  S([[-7, 0], [-2, -5], [6, -3], [9, 0], [5, 4], [-2, 4]], col, 0.75, 0.9);
  line([[0, -3.5], [-1.5, 0], [0, 3]], alpha('#ffffff', 0.7), 1.4, true); E(5, -1, 1.2, 1.2, '#14143c'); g.restore();
}
function turtle(x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); g.rotate(-0.18);
  const skin = '#8cc89c';
  for (const [pts] of [[[[8, -8], [20, -22], [30, -22], [22, -11], [14, -4]]], [[[6, 8], [14, 20], [24, 22], [18, 10], [14, 3]]], [[[-13, -7], [-22, -15], [-27, -13], [-18, -3]]], [[[-13, 7], [-22, 14], [-27, 11], [-18, 2]]]]) S(pts, skin, 0.85, 0.9);
  S([[18, -3], [26, -7], [34, -5], [36, 0], [33, 4], [25, 5], [18, 3]], skin, 0.85, 0.9); E(31, -2.5, 1.3, 1.3, '#14143c');
  E(0, 0, 22, 15, hgrad(-22, 22, '#c8b868', '#5c7c58'), 0.9, 1.2);
  for (const [dx, dy] of [[0, 0], [11, -1], [-11, 1], [5, -9], [-6, -9], [5, 8], [-6, 9]]) { poly([0, 1, 2, 3, 4, 5].map((i) => [dx + Math.cos(i * TAU / 6) * 5.6, dy + Math.sin(i * TAU / 6) * 4.6])); paint('#8c9c5c', 0.55, 0.8); }
  g.restore();
}
// ---- Wildwood
function giantTree(x, y, h, o = {}) {
  const w = h * 0.13;
  shadow(x, y, h * 0.42, h * 0.07, 0.4);
  g.beginPath(); g.moveTo(x - w * 2.5, y + 4); g.quadraticCurveTo(x - w * 0.9, y - 4, x - w * 0.75, y - h * 0.22); g.lineTo(x - w * 0.55, y - h * 0.62); g.lineTo(x + w * 0.55, y - h * 0.62); g.lineTo(x + w * 0.75, y - h * 0.22); g.quadraticCurveTo(x + w * 0.9, y - 4, x + w * 2.5, y + 5); g.quadraticCurveTo(x + w, y, x + w * 0.8, y + 8); g.quadraticCurveTo(x + w * 0.2, y - 5, x - w * 0.3, y + 7); g.quadraticCurveTo(x - w, y - 2, x - w * 2.5, y + 4); paint(hgrad(x - w, x + w, '#a8786c', '#3c2844'), 0.85, 1.2);
  for (let i = -3; i <= 3; i++) line([[x + i * w * 0.18, y - h * 0.55], [x + i * w * 0.2 + rr(-3, 3), y - h * 0.3], [x + i * w * 0.36, y - 3]], alpha('#2c1834', 0.55), 1.3, true);
  for (const s of [-1, 1]) line([[x, y - h * 0.45], [x + s * h * 0.17, y - h * 0.6], [x + s * h * 0.27, y - h * 0.76]], '#6c4858', w * 0.45, true);
  const cl = [[-0.3, -0.72, 0.2], [0.3, -0.73, 0.19], [0, -0.68, 0.19], [-0.17, -0.9, 0.2], [0.17, -0.91, 0.19], [0, -1.04, 0.16], [-0.38, -0.86, 0.13], [0.38, -0.87, 0.13]];
  for (const [dx, dy, r] of cl) {
    const cx = x + dx * h, cy = y + dy * h, R = r * h, pts = []; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, q = i % 2 ? 1.1 : 0.9; pts.push([cx + Math.cos(a) * R * q, cy + Math.sin(a) * R * q * 0.76]); }
    const base = o.col || '#3c7c6c'; S(pts, vgrad(cy - R, cy + R, mix(base, '#c8d088', 0.25), mix(base, '#101c48', 0.45)), 0.65, 1.1);
    for (let i = 0; i < R * 3.4; i++) { const a = rr(0, TAU), d = Math.sqrt(rnd()) * R * 0.93, lx = cx + Math.cos(a) * d, ly = cy + Math.sin(a) * d * 0.74, lit = -(lx - cx) / R - (ly - cy) / R * 1.5; E(lx, ly, 3.2, 1.7, alpha(lit > 0.5 ? mix(base, '#f0e098', 0.55) : lit < -0.3 ? mix(base, '#0c1844', 0.45) : mix(base, '#80b880', 0.35), 0.8), 0, 1, rr(-0.9, 0.9)); }
  }
}
function fern(x, y, s) { for (const a of [-2.6, -2.1, -1.6, -1.05, -0.55]) { const ex = x + Math.cos(a) * 15 * s, ey = y + Math.sin(a) * 11 * s; line([[x, y], [(x + ex) / 2, (y + ey) / 2 - 4 * s], [ex, ey]], '#64a878', 1.2, true); for (let t = 0.3; t < 1; t += 0.2) { const px = lerp(x, ex, t), py = lerp(y, ey, t) - Math.sin(t * Math.PI) * 4 * s; line([[px, py - 2.5 * s], [px, py], [px + 3 * s, py + 1]], '#64a878', 0.9); } } }
function deer(x, y, s, f, antlers, head = 0) {
  g.save(); g.translate(x, y); g.scale(s * f, s); shadow(0, 0, 22, 4);
  const c = '#c87c54', d = '#7c4c48';
  for (const [a, k] of [[-10, d], [11, d]]) line([[a, -20], [a - 1.5, -10], [a + 1, 0]], k, 2.6);
  for (const a of [-14, 7]) { line([[a, -21], [a - 2.5, -11], [a - 1, 0]], c, 3); line([[a - 1.5, -1.5], [a - 0.6, 0.5]], INK, 3); }
  g.save(); if (head) { g.translate(12, -27); g.rotate(1.9); g.translate(-12, 27); }
  S([[7, -28], [14, -44], [19, -45], [18, -34], [15, -24]], c, 0.85, 1);
  S([[13, -46], [18, -50], [23, -47], [30, -42], [28, -39], [20, -40], [15, -41]], c, 0.9, 1);
  E(29, -41.5, 1.8, 1.6, INK); E(20, -45.5, 1.2, 1.4, INK);
  for (const [a, b] of [[14, -1], [17, 1]]) S([[a, -47], [a - 5 + b * 2, -56], [a - 1 + b * 2, -57], [a + 3, -49]], b < 0 ? d : c, 0.85, 0.9);
  if (antlers) for (const [o, col] of [[0, '#f0dcc0'], [5, '#c0a494']]) { line([[16 + o, -49], [13 + o, -60], [16 + o, -69], [22 + o, -73]], col, 2.2, true); line([[13 + o, -60], [7 + o, -65], [6 + o, -70]], col, 1.8, true); line([[15 + o, -66], [21 + o, -65], [24 + o, -68]], col, 1.6, true); }
  g.restore();
  S([[-18, -27], [-9, -31], [4, -29], [13, -31], [15, -23], [9, -17], [-4, -18], [-14, -18], [-19, -22]], c, 0.9, 1.1);
  E(-17, -25, 3.6, 4.6, '#f8e4d4'); E(-1, -19.5, 9, 2.6, alpha('#f8e4d4', 0.7)); for (const [dx, dy] of [[-10, -27], [-5, -29], [-1, -26], [-12, -23], [3, -27]]) E(dx, dy, 1, 0.8, '#ffe8d0');
  g.restore();
}
function fox(x, y, s, f) {
  g.save(); g.translate(x, y); g.scale(s * f, s); shadow(0, 0, 20, 3.6);
  const c = '#e87840', w = '#fcead8';
  S([[-9, -9], [-20, -14], [-33, -13], [-39, -6], [-30, -2], [-18, -3], [-8, -4]], c, 0.9, 1.1); S([[-33, -12.5], [-39, -6], [-31, -2.5], [-31, -7]], w, 0.7, 0.8);
  // sitting body
  S([[-12, 0], [-12, -10], [-4, -18], [3, -25], [11, -23], [11, -10], [9, 0], [0, 1]], c, 0.9, 1.1);
  S([[4, -23], [11, -22], [11, -8], [7, -7], [3, -14]], w, 0.6, 0.8);
  line([[6, -9], [6, -1]], '#4c2c38', 2.8); line([[10, -9], [10.5, -1]], '#4c2c38', 2.8); E(-4, -4, 7, 4.5, c, 0.7, 0.9);
  S([[0, -30], [4, -35], [11, -34], [15, -30], [23, -27], [15, -23], [6, -22], [1, -25]], c, 0.9, 1.1);
  S([[8, -27], [15, -27], [22, -27], [15, -23], [8, -23]], w, 0, 0); E(23, -27, 1.7, 1.5, INK);
  for (const [a, col] of [[1, '#b85434'], [8, c]]) { P([[a, -32], [a + 1, -44], [a + 7, -34]], col, 0.9, 1); P([[a + 1.8, -35], [a + 2, -40], [a + 4.8, -35]], '#4c2c38', 0); }
  line([[10, -30], [13, -30.5]], INK, 1.8); g.restore();
}
function bear(x, y, s, f) {
  g.save(); g.translate(x, y); g.scale(s * f, s); shadow(0, 0, 36, 6);
  const c = '#94604c', d = '#5c3844';
  const leg = (a, col) => S([[a - 6, -20], [a + 6, -20], [a + 5, -4], [a + 9, 0], [a - 5, 0], [a - 6, -8]], col, 0.85, 1.1);
  leg(-13, d); leg(15, d);
  S([[-30, -18], [-29, -34], [-16, -43], [0, -40], [10, -45], [23, -38], [28, -24], [21, -14], [0, -12], [-20, -13]], hgrad(-30, 28, '#b07c5c', c), 0.9, 1.2);
  leg(-23, c); leg(8, c);
  E(31, -43, 4.6, 4.6, d, 0.9, 1);
  S([[20, -36], [23, -46], [32, -48], [40, -41], [39, -31], [30, -27], [22, -28]], c, 0.9, 1.2);
  S([[36, -38], [45, -36], [49, -32], [46, -28], [37, -29]], '#d8a884', 0.9, 1); E(48, -33, 2.4, 2, INK); E(36, -39.5, 1.5, 1.5, INK); line([[40, -30], [45, -29.5]], INK, 0.9);
  E(24, -46, 5, 5, c, 0.9, 1); E(24.5, -45.5, 2.4, 2.4, '#d8a884');
  for (let i = 0; i < 60; i++) { const px = rr(-25, 20), py = rr(-37, -17); line([[px, py], [px - 3, py + 2]], alpha(rnd() < 0.5 ? '#e0b088' : '#4c2838', 0.5), 0.8); }
  g.restore();
}
function owl(x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  glow(0, -14, 34, '#e0f0ff', 0.45);
  line([[-26, 3], [-6, 0], [18, 1], [30, -4]], '#7c5460', 4.5, true); line([[16, 1], [24, 7]], '#7c5460', 2.2);
  P([[-4, 1], [-8, 11], [0, 8], [5, 11], [4, 1]], '#8c6058', 0.8, 0.9);
  S([[-11, -20], [-10, -5], [-3, 1], [5, 1], [11, -6], [11, -20], [0, -26]], '#b88868', 0.9, 1.1);
  E(0, -8, 6.5, 8, '#f4dcc0'); for (let i = 0; i < 9; i++) { const px = -4 + (i % 3) * 4, py = -12 + Math.floor(i / 3) * 4; line([[px - 1.5, py], [px, py + 1.5], [px + 1.5, py]], '#8c6058', 0.8); }
  for (const k of [-1, 1]) S([[k * 9, -18], [k * 13, -9], [k * 7, 0], [k * 6, -10]], '#845858', 0.8, 0.9);
  S([[-12, -25], [-12, -37], [-7, -33], [0, -34], [7, -33], [12, -37], [12, -25], [6, -18], [-6, -18]], '#c09070', 0.9, 1.1);
  for (const k of [-1, 1]) { E(k * 5, -26, 5.6, 5.8, '#f8e4cc', 0.5, 0.8); E(k * 4.8, -26, 3.4, 3.4, '#ffc840', 0.8, 0.8); E(k * 4.8, -26, 1.8, 1.9, '#14142c'); E(k * 4.8 - 1, -27, 0.7, 0.7, '#ffffff'); }
  P([[-2, -23], [2, -23], [0, -18]], '#e8a040', 0.8, 0.8);
  for (const k of [-4, 4]) for (const d of [-2, 0, 2]) line([[k, 0], [k + d, 3]], '#e8a040', 1.2);
  g.restore();
}
function rabbit(x, y, f) { g.save(); g.translate(x, y); g.scale(f, 1); shadow(0, 0, 9, 2); S([[-8, 0], [-9, -7], [-3, -11], [4, -9], [6, -1]], '#d8b4a0', 0.85, 0.9); E(-9, -5, 2.6, 2.6, '#fff0e8'); E(6, -12, 4.2, 3.8, '#d8b4a0', 0.85, 0.9); for (const [a, c] of [[3, '#b89088'], [6, '#d8b4a0']]) S([[a, -15], [a - 3, -24], [a, -25], [a + 2.5, -16]], c, 0.85, 0.8); E(7.6, -12.6, 0.9, 0.9, INK); g.restore(); }
function mushrooms(x, y) { glow(x, y - 5, 20, '#ff9c70', 0.45); for (const [d, h, r] of [[-6, 6, 4], [1, 10, 6], [8, 5, 3.5]]) { line([[x + d, y], [x + d, y - h]], '#f4e0cc', 2.4); g.beginPath(); g.arc(x + d, y - h, r, Math.PI, 0); g.closePath(); paint('#d85860', 0.85, 0.9); E(x + d - 1.5, y - h - r * 0.45, 1, 0.8, '#fff0e0'); } }
function wild() {
  // moonlit glade
  glow(1610, 935, 270, '#c8e8a0', 0.55, 0.45, 'source-over');
  wildDepth();
  river([[1606, 752], [1632, 790], [1614, 840], [1642, 900], [1632, 962], [1680, 1020], [1682, 1100]], 30);
  for (const [x, y] of [[1593, 830], [1668, 905], [1608, 958], [1660, 1012], [1632, 772]]) E(x, y, rr(6, 10), 4.5, '#9c92ac', 0.7);
  for (const [x, y, r] of [[1596, 752, 12], [1618, 746, 10], [1608, 742, 8]]) at(y, () => S([[x - r, y], [x - r * 0.5, y - r], [x + r * 0.6, y - r * 0.8], [x + r, y], [x, y + 3]], hgrad(x - r, x + r, '#a8a0c0', '#4c4870'), 0.8));
  // fallen log over the stream
  g.save(); g.translate(5, 9); P([[1596, 868], [1682, 858], [1684, 872], [1598, 882]], alpha('#101848', 0.35), 0); g.restore();
  P([[1596, 868], [1682, 858], [1684, 872], [1598, 882]], vgrad(858, 882, '#a87860', '#4c3044'), 0.9); E(1597, 875, 4, 7, '#d8ac84', 0.9); E(1597, 875, 2, 3.5, null, 0.5);
  const back = [[1318, 850, 98], [1392, 815, 108], [1474, 830, 92], [1540, 790, 80], [1690, 796, 100], [1768, 812, 122], [1852, 780, 108], [1912, 832, 122], [1345, 920, 106]];
  for (const [x, y, h] of back) at(y, () => giantTree(x, y, h, { col: pick(['#35706c', '#3f805c', '#2c646c']) }));
  at(915, () => giantTree(1843, 915, 195, { col: '#3c7c60' })); at(1010, () => giantTree(1372, 1012, 185, { col: '#34746c' }));
  at(1070, () => giantTree(1885, 1075, 150, { col: '#2c6468' })); at(1090, () => giantTree(1270, 1085, 130, { col: '#3c7c60' }));
  for (const [x, y, h] of [[1300, 830, 48], [1452, 822, 44], [1760, 830, 52], [1795, 815, 40], [1445, 1070, 56], [1800, 1060, 60], [1320, 1055, 46]]) at(y, () => spruce(x, y, h, 0));
  at(890, () => deer(1510, 912, 1.55, 1, true)); at(948, () => deer(1462, 948, 1.0, 1, false, 1));
  at(968, () => bear(1735, 975, 1.45, -1));
  at(1020, () => fox(1545, 1018, 1.45, 1));
  at(916, () => { line([[1845, 862], [1785, 850], [1748, 856]], '#6c4858', 5, true); owl(1770, 849, 1.25); });
  at(1040, () => rabbit(1460, 1038, 1)); at(1052, () => rabbit(1486, 1050, -1)); at(840, () => rabbit(1705, 842, -1));
  for (const [x, y, s] of [[1420, 930, 1.2], [1300, 930, 1], [1580, 1050, 1.3], [1740, 1035, 1.1], [1790, 990, 0.9], [1480, 940, 0.8], [1570, 790, 0.9], [1720, 850, 1], [1620, 1060, 1], [1330, 1000, 1.1], [1845, 960, 1.2]]) at(y, () => fern(x, y, s));
  at(1012, () => giantTree(1800, 1012, 150, { col: '#2c6468' }));
  for (const [x, y, r] of [[1488, 934, 17], [1512, 942, 12], [1446, 962, 14], [1668, 990, 19], [1700, 996, 14], [1590, 1026, 13], [1395, 900, 15], [1780, 1045, 22], [1330, 1070, 24]]) at(y, () => bush(x, y, r));
  at(1045, () => mushrooms(1420, 1046)); at(938, () => mushrooms(1800, 940)); at(800, () => mushrooms(1570, 806));
  flush();
  for (let i = 0; i < 130; i++) { const x = rr(1310, 1915), y = rr(740, 1060), r = rr(1, 2.2); glow(x, y, r * 7, '#e8ff70', 0.55); E(x, y, r, r, '#fcffc0'); }
}
