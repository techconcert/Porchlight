// ---- Lantern Valley, Hearthmoor, Palm Oasis
function lantern1(x, y, s = 1) {
  glow(x, y, 17 * s, '#ff6a48', 0.75); glow(x, y + 20 * s, 14 * s, '#ff7a50', 0.35, 0.4);
  emit(x, y, 3.1 * s, '#ff6a40'); line([[x - 1.8 * s, y - 3.6 * s], [x + 1.8 * s, y - 3.6 * s]], INK, 1.2); line([[x, y + 3.6 * s], [x, y + 6 * s]], '#ffc060', 1);
}
function lanternString(x0, y0, x1, y1, n, sag = 10) {
  const q = (t) => [lerp(x0, x1, t), lerp(y0, y1, t) + Math.sin(t * Math.PI) * sag];
  for (const [x, y] of [[x0, y0], [x1, y1]]) line([[x, y], [x, y + 24]], '#4c3040', 2);
  const pts = []; for (let i = 0; i <= 12; i++) pts.push(q(i / 12)); line(pts, '#3c2840', 0.9, true);
  for (let i = 1; i <= n; i++) { const [x, y] = q(i / (n + 1)); lantern1(x, y + 4, 0.85); }
}
function tileRoof(x, y, w, rh, col = '#3c3f66') { // curved hip roof with upturned eaves, y = eave line
  const hw = w / 2, p = () => { g.beginPath(); g.moveTo(x - hw - 9, y - 6); g.quadraticCurveTo(x - hw, y + 3, x - hw + 8, y + 2); g.quadraticCurveTo(x, y - 1, x + hw - 8, y + 2); g.quadraticCurveTo(x + hw, y + 3, x + hw + 9, y - 6); g.quadraticCurveTo(x + hw * 0.55, y - rh * 0.35, x + hw * 0.42, y - rh); g.lineTo(x - hw * 0.42, y - rh); g.quadraticCurveTo(x - hw * 0.55, y - rh * 0.35, x - hw - 9, y - 6); g.closePath(); };
  p(); paint(hgrad(x - hw, x + hw, mix(col, '#d89890', 0.3), mix(col, '#181838', 0.35)), 0.9, 1.2);
  g.save(); p(); g.clip(); for (let i = -10; i <= 10; i++) { line([[x + i * hw * 0.085, y - rh], [x + i * hw * 0.14, y - rh * 0.4], [x + i * hw * 0.15, y + 3]], alpha('#141436', 0.6), 1.1, true); line([[x + i * hw * 0.085 + 1.6, y - rh], [x + i * hw * 0.14 + 2, y - rh * 0.4], [x + i * hw * 0.15 + 2, y + 3]], alpha('#c8b8e0', 0.3), 0.8, true); } g.restore();
  moonlit([[x + hw * 0.44, y - rh + 1], [x + hw * 0.62, y - rh * 0.34], [x + hw + 8, y - 6]], 0.8);
  line([[x - hw * 0.46, y - rh - 1], [x + hw * 0.46, y - rh - 1]], '#242444', 3.2);
  for (const s of [-1, 1]) line([[x + s * hw * 0.42, y - rh - 1], [x + s * hw * 0.52, y - rh - 3], [x + s * hw * 0.53, y - rh - 7]], '#242444', 2.4, true);
  line([[x - hw + 6, y + 2], [x, y - 0.5], [x + hw - 6, y + 2]], alpha('#e8a878', 0.8), 1, true);
}
function eastHouse(x, y, w, o = {}) {
  const h = o.h || 19, l = x - w / 2, r = x + w / 2;
  shadow(x, y, w * 0.7, w * 0.15); glow(x, y + 3, w * 1.1, '#ff9a58', 0.42, 0.4);
  P([[l - 3, y], [l - 3, y - 4], [r + 3, y - 4], [r + 3, y]], '#8e82a0', 0.8);
  P([[l, y - 4], [l, y - h], [r, y - h], [r, y - 4]], hgrad(l, r, o.wall || '#f0d0bc', '#8a6c90'), 0.85);
  for (const t of [0.02, 0.33, 0.67, 0.98]) line([[l + w * t, y - h], [l + w * t, y - 4]], '#7a3440', 2);
  P([[x - 5, y - 4], [x - 5, y - h + 4], [x + 5, y - h + 4], [x + 5, y - 4]], '#8a3a42', 0.9); line([[x, y - h + 5], [x, y - 4]], '#ffc070', 1);
  for (const d of [-0.33, 0.33]) windowLit(x + d * w, y - h * 0.6, w * 0.16, 7, '#ffb058');
  tileRoof(x, y - h, w + 2, o.rh || 17, o.roof);
  if (o.two) { const t = y - h - (o.rh || 17) + 3, uw = w * 0.56; P([[x - uw / 2, t], [x - uw / 2, t - 15], [x + uw / 2, t - 15], [x + uw / 2, t]], hgrad(x - uw / 2, x + uw / 2, o.wall || '#f0d0bc', '#8a6c90'), 0.85); for (const d of [-0.24, 0.24]) windowLit(x + d * uw, t - 8, 6, 7, '#ffb058'); line([[x - uw / 2 - 3, t - 1], [x + uw / 2 + 3, t - 1]], '#7a3440', 2); tileRoof(x, t - 15, uw + 8, 12, o.roof); }
  lantern1(l - 3, y - h + 6, 0.8); lantern1(r + 3, y - h + 6, 0.8);
}
function pagoda(x, y) {
  shadow(x, y, 44, 9); glow(x, y - 40, 90, '#ff8a58', 0.3);
  P([[x - 34, y], [x - 30, y - 8], [x + 30, y - 8], [x + 34, y]], '#9a8aa8', 0.85);
  let by = y - 8;
  for (const [w, h] of [[42, 21], [33, 17], [25, 15]]) {
    P([[x - w / 2, by], [x - w / 2, by - h], [x + w / 2, by - h], [x + w / 2, by]], hgrad(x - w / 2, x + w / 2, '#d0605a', '#6c2c4c'), 0.85);
    for (const t of [-0.3, 0, 0.3]) windowLit(x + t * w, by - h * 0.42, w * 0.15, h * 0.52, '#ffb860', true);
    line([[x - w / 2 - 3, by - 1], [x + w / 2 + 3, by - 1]], '#5a2840', 2);
    tileRoof(x, by - h, w + 14, 13); by -= h + 11;
  }
  line([[x, by - 1], [x, by - 18]], '#d8a860', 2); for (let i = 0; i < 3; i++) E(x, by - 4 - i * 4.5, 3.6 - i * 0.6, 1.6, '#e8b868', 0.7, 0.7); glow(x, by - 18, 12, '#ffd080', 0.8);
}
function blossom(x, y, r) {
  shadow(x, y, r, r * 0.28);
  line([[x, y], [x - 1.5, y - r * 0.6], [x + 2, y - r]], '#4c2c3c', 3.2, true); line([[x - 1, y - r * 0.6], [x - r * 0.6, y - r * 1.15]], '#4c2c3c', 1.8); line([[x + 1, y - r * 0.8], [x + r * 0.6, y - r * 1.3]], '#4c2c3c', 1.6);
  for (let i = 0; i < r * 9; i++) { const a = rr(0, TAU), d = Math.sqrt(rnd()), px = x + Math.cos(a) * d * r * 1.15, py = y - r * 1.35 + Math.sin(a) * d * r * 0.72; const lit = (px - x) / r + (py - y + r * 1.35) / r * 1.6; E(px, py, rr(1.6, 3.2), rr(1.4, 2.6), lit < -0.3 ? pick(['#ffdce0', '#fcc4d2']) : lit < 0.5 ? pick(['#eea0c0', '#f4b4cc']) : pick(['#b0689c', '#c878a8'])); }
  for (let i = 0; i < 6; i++) E(x + rr(-r, r * 1.4), y + rr(-3, 5), 1.6, 1, alpha('#ffc8d8', 0.85));
}
function archBridge(x, y, w) {
  g.beginPath(); g.moveTo(x - w / 2, y + 4); g.quadraticCurveTo(x, y - w * 0.42, x + w / 2, y + 4); g.lineTo(x + w / 2 - 8, y + 9); g.quadraticCurveTo(x, y - w * 0.2, x - w / 2 + 8, y + 9); g.closePath(); paint('#b8545a', 0.9, 1.2);
  const q = (t) => [x - w / 2 + w * t, y + 4 - 2 * t * (1 - t) * (w * 0.42 + 4)];
  for (let i = 1; i < 9; i++) { const [px, py] = q(i / 9); line([[px, py], [px, py - 8]], '#6c2c40', 1.6); }
  const rail = []; for (let i = 0; i <= 10; i++) { const [px, py] = q(i / 10); rail.push([px, py - 9]); } line(rail, '#e07868', 2.2, true);
  lantern1(x - w / 2 + 2, y - 11, 0.8); lantern1(x + w / 2 - 2, y - 11, 0.8);
}
function paddies() {
  const hill = [[-40, 646], [-30, 540], [20, 500], [92, 476], [150, 494], [192, 538], [222, 590], [238, 628], [160, 640], [60, 648]];
  shadow(100, 640, 150, 14); S(hill, '#54806c', 0.7, 1.2);
  g.save(); smooth(hill); g.clip();
  const lip = (k, x) => 492 + k * 23 + Math.pow((x - 96) / 140, 2) * (26 + k * 2) + Math.sin(x / 37 + k * 2.1) * 5;
  for (let k = 0; k < 7; k++) {
    const top = [], bot = []; for (let x = -50; x <= 260; x += 10) { top.push([x, lip(k, x) + 5]); bot.unshift([x, lip(k + 1, x) - 2]); }
    P([...top, ...bot], vgrad(495 + k * 23, 525 + k * 23, '#f0c0a8', '#3a94a0'), 0);
    line(top, '#24344c', 3, true); line(top.map((p) => [p[0], p[1] - 4]), '#a8c884', 4.5, true);
    for (let x = -30 + (k * 37) % 61; x < 250; x += 61 + (k % 3) * 9) line([[x, lip(k, x) + 4], [x + 9, lip(k + 1, x + 9) - 1]], '#8cac74', 4);
    for (let i = 0; i < 16; i++) { const x = rr(-30, 240), y = lip(k, x) + rr(9, 17); line([[x, y], [x + rr(4, 13), y]], alpha('#fff0e0', 0.7), 1.1); }
    for (let x = -20 + (k % 2) * 70; x < 240; x += 140) for (let i = 0; i < 6; i++) { const u = x + i * 7, y = lip(k, u) + 16; line([[u - 2.5, y - 4], [u, y], [u + 2.5, y - 5]], '#a8d478', 1.2); }
  }
  g.restore(); smooth(hill); paint(null, 0.6);
  for (const [x, y] of [[62, 494], [84, 484], [108, 483], [130, 492]]) roundTree(x, y, 10, '#4e8c74');
}
function lantern() {
  g.save(); g.translate(-10, 488); g.scale(0.92, 0.77); g.translate(0, -488); paddies(); g.restore();
  river([[590, 494], [520, 508], [450, 500], [385, 522], [350, 558], [380, 604], [356, 652], [282, 690], [218, 704], [184, 730], [176, 778]], 28, 0.15, 1.7);
  for (const [x, y, l] of [[166, 742, 9], [190, 748, 8], [178, 753, 12]]) line([[x - l, y + 2], [x, y - 1], [x + l, y + 2]], alpha('#d4f0f4', 0.5), 1.6, true);
  at(503, () => { for (const [x, y, rx, ry] of [[606, 498, 17, 13], [585, 503, 12, 9], [621, 506, 11, 8], [597, 509, 9, 6]]) { shadow(x, y + 2, rx, 4); S([[x - rx, y + 2], [x - rx * 0.7, y - ry * 0.7], [x, y - ry], [x + rx * 0.8, y - ry * 0.6], [x + rx, y + 2], [x, y + 4]], vgrad(y - ry, y + 4, '#a8b4cc', '#4c5c7c'), 0.8, 1); S([[x - rx * 0.6, y - ry * 0.6], [x, y - ry * 0.98], [x + rx * 0.6, y - ry * 0.65], [x, y - ry * 0.45]], '#6c9c7c', 0); moonlit([[x, y - ry], [x + rx * 0.75, y - ry * 0.6]], 0.7, 1.4); } glow(590, 496, 22, '#d0e8ff', 0.8, 0.5); });
  path([[95, 650], [180, 635], [270, 650], [330, 630], [372, 612], [430, 598], [500, 620], [600, 600], [700, 590]], 6);
  path([[180, 635], [215, 595], [265, 565]], 5); path([[430, 598], [455, 560], [460, 540]], 5);
  for (const [x, y, r] of [[30, 600, 13], [48, 628, 11], [618, 645, 14], [636, 626, 10], [85, 690, 12]]) at(y, () => roundTree(x, y, r, '#4e8c74'));
  at(565, () => pagoda(462, 563));
  for (const [x, y] of [[252, 614], [226, 600]]) at(596, () => { person(x, y, '#4c6498', 0.85, '#e4c070'); line([[x - 7, y + 1], [x + 8, y + 1]], alpha('#d8f0f8', 0.8), 1.2); });
  for (const [x, y, w, roof, two] of [[262, 568, 54, undefined, 1], [172, 628, 58, '#46365e'], [100, 648, 38], [262, 646, 42, '#315066', 1], [305, 600, 32], [520, 615, 62, '#46365e'], [588, 594, 36, '#315066'], [442, 648, 40, undefined, 1], [534, 666, 36, '#315066'], [200, 556, 34, '#46365e']]) at(y, () => eastHouse(x, y, w, { roof, two, wall: ['#f0d0bc', '#f8e4c8', '#e0b0a0'][(x + y) % 3], rh: 13 + w % 9 }));
  for (const [x, y, r] of [[62, 578, 17], [146, 546, 15], [300, 536, 17], [220, 668, 15], [415, 540, 13], [512, 553, 16], [602, 670, 18], [340, 680, 13], [140, 680, 14]]) at(y, () => blossom(x, y, r));
  at(616, () => archBridge(380, 608, 68));
  at(668, () => lanternString(160, 645, 232, 650, 4, 9)); at(682, () => lanternString(462, 655, 510, 672, 3, 7));
  at(650, () => { person(208, 649, '#c85860', 1); person(412, 603, '#5a78a8', 1, '#d8b070'); });
  flush();
  for (const [x, y] of [[352, 556], [376, 604], [356, 650], [286, 690], [180, 704]]) { reflect(x, y, '#ff8858', 5, 5); lantern1(x + 9, y - 2, 0.5); }
}
function sheep(x, y, f = 1) {
  shadow(x, y, 9, 2.4);
  for (const d of [-5, -2, 3, 6]) line([[x + d, y - 4], [x + d, y]], '#3a2c48', 1.6);
  for (const [dx, dy, r] of [[-5, -8, 4.6], [0, -10, 5.4], [5, -8, 4.6], [0, -6.5, 5], [-7, -7, 3]]) E(x + dx, y + dy, r, r, '#f2e2dc', 0.45, 0.8);
  for (const [dx, dy, r] of [[-3, -8, 4], [2, -9, 4]]) E(x + dx, y + dy, r, r, '#f8ece4');
  E(x + f * 9.5, y - 9.5, 3.4, 4, '#4a3850', 0.8, 0.7, f * 0.3); E(x + f * 7.4, y - 12.3, 2.4, 1.2, '#4a3850', 0, 1, -f * 0.5); E(x + f * 10.5, y - 10.5, 0.7, 0.7, '#ffe0c0');
}
function field(pts, a, b, ang) {
  const c = [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length], round = [];
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; round.push([lerp(p[0], q[0], 0.12), lerp(p[1], q[1], 0.12)], [(p[0] + q[0]) / 2 + rr(-3, 3), (p[1] + q[1]) / 2 + rr(-3, 3)], [lerp(p[0], q[0], 0.88), lerp(p[1], q[1], 0.88)]); });
  g.save(); g.translate(0, 3); S(round, alpha('#2c3c50', 0.4), 0); g.restore(); S(round, a, 0.45);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  g.save(); smooth(round); g.clip();
  for (let y = y0 - 10, row = 0; y < y1 + 14; y += 6.5, row++) { const f = (x) => y + (x - c[0]) * ang / 120 + Math.sin((x - x0) / 38) * 2; line([[x0, f(x0)], [c[0], f(c[0]) - 3], [x1, f(x1)]], alpha(b, 0.85), 2.4, true); for (let x = x0 + (row % 2) * 3; x < x1; x += 5.5) line([[x, f(x) - 1], [x + rr(-1, 1.5), f(x) - 5]], alpha('#ffeca8', rr(0.4, 0.8)), 1.1); }
  g.restore();
  for (let i = 0; i < round.length; i += 1) { const p = round[i], q = round[(i + 1) % round.length]; for (let t = 0; t < 1; t += 0.34) if (rnd() < 0.7) E(lerp(p[0], q[0], t), lerp(p[1], q[1], t), rr(2.5, 4), rr(2, 3), pick(['#4c7858', '#5c8858']), 0.4, 0.7); }
}
function fence(pts) {
  for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9);
    for (const o of [-4, -8]) { const w = []; for (let k = 0; k <= n * 2; k++) { const t = k / (n * 2); w.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t) + o + (k % 2 ? 1.4 : -1.4)]); } line(w, '#8a5c50', 1.5); }
    for (let k = 0; k <= n; k++) { const x = lerp(a[0], b[0], k / n), y = lerp(a[1], b[1], k / n); line([[x, y], [x, y - 11]], '#5c3a44', 2); } }
}
function hay(x, y) { shadow(x, y, 12, 3); g.beginPath(); g.moveTo(x - 11, y); g.bezierCurveTo(x - 12, y - 14, x - 3, y - 18, x, y - 19); g.bezierCurveTo(x + 3, y - 18, x + 12, y - 14, x + 11, y); g.closePath(); paint(hgrad(x - 11, x + 11, '#f0c470', '#8a6050'), 0.8); for (let i = -8; i <= 8; i += 3.5) line([[x + i * 0.3, y - 16], [x + i, y - 2]], alpha('#6c4438', 0.5), 0.8); }
function keep(x, y) {
  shadow(x, y, 52, 11); glow(x, y, 90, '#ffb861', 0.35, 0.45);
  const tower = (tx, ty, w, h) => {
    P([[tx - w / 2 - 2, ty], [tx - w / 2, ty - h], [tx + w / 2, ty - h], [tx + w / 2 + 2, ty]], hgrad(tx - w / 2, tx + w / 2, '#d8b8b4', '#5c567e'), 0.9, 1.2);
    for (let r = 0; r * 6 < h - 4; r++) for (let c = tx - w / 2 + (r % 2) * 5; c < tx + w / 2 - 6; c += 10) if (rnd() < 0.7) { g.beginPath(); g.rect(c + 1, ty - r * 6 - 6, 8, 4.6); paint(rnd() < 0.3 ? alpha('#fff0e0', 0.18) : null, 0.28, 0.7); }
    P([[tx - w / 2 - 4, ty - h + 2], [tx - w / 2 - 4, ty - h - 5], [tx + w / 2 + 4, ty - h - 5], [tx + w / 2 + 4, ty - h + 2]], hgrad(tx - w / 2, tx + w / 2, '#e4c4bc', '#665e86'), 0.9);
    const m = (w + 8) / (Math.round((w + 8) / 11) * 2 - 1);
    for (let mx = tx - w / 2 - 4; mx < tx + w / 2; mx += m * 2) P([[mx, ty - h - 5], [mx, ty - h - 12], [mx + m, ty - h - 12], [mx + m, ty - h - 5]], mx < tx ? '#d8b8b4' : '#8a7a9c', 0.9);
  };
  tower(x, y - 6, 46, 66); tower(x - 31, y, 20, 46); tower(x + 31, y, 20, 46);
  door(x, y - 6, 15, 21); for (const d of [-12, 0, 12]) windowLit(x + d, y - 52, 5, 11, '#ffc060', true); windowLit(x - 31, y - 29, 4.5, 9, '#ffc060', true); windowLit(x + 31, y - 29, 4.5, 9, '#ffc060', true);
  line([[x + 2, y - 84], [x + 2, y - 108]], '#4a3044', 1.8); S([[x + 3, y - 108], [x + 16, y - 105], [x + 29, y - 108], [x + 27, y - 98], [x + 16, y - 97], [x + 3, y - 99]], '#c05060', 0.85);
  for (const s of [-1, 1]) { line([[x + s * 12, y - 6], [x + s * 12, y - 18]], '#4a3044', 1.5); emit(x + s * 12, y - 20, 2.6, '#ffc050'); glow(x + s * 12, y - 20, 18, '#ffb040', 0.9); }
}
function hearth() {
  field([[1090, 455], [1190, 470], [1175, 515], [1078, 500]], '#c8b060', '#8a7c48', -10);
  field([[1110, 630], [1215, 610], [1235, 660], [1128, 684]], '#e0b864', '#b07c4c', 12);
  field([[700, 450], [785, 436], [800, 478], [712, 494]], '#8ca860', '#55784c', 8);
  path([[708, 608], [748, 578], [790, 560], [860, 575], [930, 560], [1010, 578], [1090, 560], [1180, 570], [1240, 586], [1310, 608], [1400, 628], [1480, 653]], 9, hgrad(1180, 1400, '#d3a98e', '#f4d0a8'));
  path([[930, 560], [925, 520], [935, 500]], 7); path([[860, 575], [885, 625], [860, 680], [870, 720], [890, 748], [903, 766]], 7);
  at(512, () => keep(938, 510));
  const hs = [[842, 530, 38, false, 17], [804, 560, 54, false, 21], [868, 574, 40, true, 22], [826, 596, 46, false, 17], [1008, 540, 52, false, 20], [1052, 558, 36, true, 24], [996, 596, 34, false, 15], [1040, 610, 50, false, 19], [1086, 590, 34, true, 17], [812, 660, 40, true, 20], [1062, 480, 32, false, 16]];
  hs.forEach(([x, y, w, front, h], i) => at(y, () => house(x, y, { w, h, rh: front ? h + 5 : h + 4, front, tex: 'thatch', chx: i % 2 ? -0.24 : 0.24, roof: ['#d8a454', '#b88448', '#e4b864', '#c89858'][i % 4], wall: ['#e8ccb4', '#d8bca8', '#efd8c0'][i % 3], timber: i % 3 ? '#6c4048' : null })));
  path([[802, 566], [860, 600], [918, 590], [978, 604], [1012, 619], [1038, 612]], 6);
  for (const [x, y, r] of [[700, 535, 15], [730, 522, 11], [878, 466, 16], [1002, 466, 14], [1028, 458, 11], [1195, 535, 14], [1012, 716, 14], [1090, 680, 12], [690, 690, 13], [755, 608, 10]]) at(y, () => roundTree(x, y, r, pick(['#5e8c58', '#6c9858', '#4c8060'])));
  at(682, () => { house(1048, 682, { w: 76, h: 22, rh: 27, tex: 'thatch', roof: '#c08c4c', wall: '#d8b8a0', timber: '#6c4048', doorx: 0.02, dormer: false, chimney: false }); P([[1038, 682], [1038, 664], [1060, 664], [1060, 682]], '#6c4048', 0.9); line([[1038, 664], [1060, 682]], '#a87860', 1.6); line([[1060, 664], [1038, 682]], '#a87860', 1.6); });
  at(668, () => fence([[905, 650], [885, 700], [965, 716]])); at(652, () => fence([[905, 650], [958, 652]])); at(715, () => fence([[965, 716], [990, 678]]));
  for (const [x, y, f] of [[915, 678, 1], [942, 668, -1], [950, 698, 1], [912, 701, 1]]) at(y, () => sheep(x, y, f));
  at(645, () => hay(1088, 645)); at(655, () => hay(1108, 652)); at(676, () => hay(795, 668));
  at(588, () => { shadow(975, 588, 12, 3); P([[965, 588], [965, 578], [985, 578], [985, 588]], '#b8a0b0', 0.9); E(975, 578, 10, 3.4, '#3a3460', 0.9); line([[967, 578], [967, 563]], '#5c3a44', 2); line([[983, 578], [983, 563]], '#5c3a44', 2); P([[961, 565], [975, 556], [989, 565]], '#8a5058', 0.9); });
  at(578, () => { person(888, 575, '#5c7a54', 1, '#c8985c'); person(1100, 568, '#a85860'); person(1113, 570, '#d0a060', 0.72); });
}
function palmTree(x, y, h, lean) {
  shadow(x + 6, y, h * 0.35, h * 0.08);
  const tx = x + lean, ty = y - h;
  const q = (t) => [x + lean * t * t, y - h * t];
  for (let i = 0; i < 9; i++) { const a = q(i / 9), b = q((i + 1) / 9), w = 3.4 - i * 0.18; P([[a[0] - w, a[1]], [b[0] - w * 0.75, b[1]], [b[0] + w * 0.75, b[1]], [a[0] + w, a[1]]], i % 2 ? '#8c5c4c' : '#a87058', 0.6, 0.8); }
  for (const a of [-2.9, -2.35, -1.7, -1.05, -0.35, 0.25, 2.9]) {
    const len = h * rr(0.45, 0.58), ex = tx + Math.cos(a) * len, ey = ty + Math.sin(a) * len * 0.62 + len * 0.28, mx = tx + Math.cos(a) * len * 0.55, my = ty + Math.sin(a) * len * 0.55 - 8, col = a < -1.6 ? '#62906a' : '#3e6c64';
    g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(mx, my - 4, ex, ey); g.quadraticCurveTo(mx, my + 6, tx, ty); paint(col, 0.6, 0.8);
    for (let t = 0.2; t < 0.95; t += 0.11) { const px = (1 - t) * (1 - t) * tx + 2 * t * (1 - t) * mx + t * t * ex, py = (1 - t) * (1 - t) * ty + 2 * t * (1 - t) * my + t * t * ey; for (const s of [-1, 1]) line([[px, py], [px + Math.cos(a + s * 0.9) * 7 * (1 - t * 0.4), py + 5 + s * 2]], col, 1.5); }
    line([[tx, ty], [mx, my + 1], [ex, ey]], alpha('#c8c880', 0.6), 0.9, true);
  }
  for (const d of [-3, 2, 0]) E(tx + d, ty + 3 + Math.abs(d), 2.6, 3, '#b86c44', 0.6, 0.7);
}
function mud(x, y, w, h, o = {}) {
  const top = y - h, col = o.col || '#dca890';
  shadow(x + 6, y, w * 0.7, w * 0.15, 0.35); glow(x, y + 3, w * 1.2, '#ffa850', 0.5, 0.4);
  if (o.dome) { const dx = x - w * 0.08, r = w * 0.3; g.beginPath(); g.moveTo(dx - r, top - 2); g.bezierCurveTo(dx - r, top - r * 1.4, dx - r * 0.2, top - r * 1.3, dx, top - r * 1.6); g.bezierCurveTo(dx + r * 0.2, top - r * 1.3, dx + r, top - r * 1.4, dx + r, top - 2); g.closePath(); paint(hgrad(dx - r, dx + r, '#ffe4bc', '#a86468'), 0.9); line([[dx, top - r * 1.6], [dx, top - r * 1.6 - 6]], '#7c4448', 1.4); }
  if (o.tower) { const tx = x + w * 0.42; mudBox(tx, y - 1, w * 0.34, h + 20, mix(col, '#b06858', 0.3)); windowLit(tx, y - h - 10, 4.5, 8, '#ffc860', true); windowLit(tx, y - h + 6, 4, 5, '#ffc860'); }
  if (o.up) { const uw = w * 0.56, ux = x - w * 0.16; mudBox(ux, top + 1, uw, 18, mix(col, '#ffe0b0', 0.35)); windowLit(ux - 4, top - 8, 6, 9, '#ffc050', true); windowLit(ux + 8, top - 8, 4, 6, '#ffc050'); }
  mudBox(x, y, w, h, col);
  door(x + w * (o.doorx || -0.15), y, 10, Math.min(16, h - 4), pick(['#3c6c78', '#8c3c4c', '#5c3450']));
  windowLit(x + w * 0.22, y - h * 0.52, 6.5, 9, '#ffc050', true); if (w > 40) windowLit(x - w * 0.37, y - h * 0.58, 4.5, 6, '#ffc050', true);
  for (let i = x - w / 2 + 6; i < x + w / 2 - 4; i += 8) { line([[i, top + 4], [i + 3, top + 7.5]], alpha('#6c3440', 0.55), 1.6); E(i, top + 4, 1.5, 1.5, '#7c4440'); }
  if (o.awn) { const ax = x - w * 0.15; P([[ax - 11, y - 18], [ax + 11, y - 18], [ax + 14, y - 11], [ax - 14, y - 11]], '#c05060', 0.9); for (let i = -7; i < 10; i += 6) line([[ax + i, y - 17], [ax + i * 1.2, y - 12]], '#f8d498', 2.2); }
  if (o.wall) { const wx = x - w / 2; mudBox(wx - 10, y + 2, 22, 10, mix(col, '#c07860', 0.3)); }
}
function mudBox(x, y, w, h, col) {
  const l = x - w / 2, r = x + w / 2, top = y - h;
  S([[l - 1, y], [l + 1, top + 3], [l + 4, top], [r - 4, top], [r - 1, top + 3], [r + 1, y], [x, y + 0.5]], hgrad(l, r, mix(col, '#ffe0a0', 0.35), mix(col, '#843c48', 0.45)), 0.85);
  P([[l + 2, top + 1], [l + 7, top - 5], [r - 7, top - 5], [r - 2, top + 1]], mix(col, '#a87080', 0.25), 0.7, 0.9);
  for (const i of [l + 2, x - 3, r - 8]) P([[i, top + 1], [i + 3, top - 5], [i + 6, top + 1]], mix(col, '#ffe8c0', 0.2), 0.75, 0.8);
  line([[l + 2, top + 2], [r - 2, top + 2]], mix(col, '#fff0c8', 0.55), 1.6);
  for (let i = 0; i < w * 0.5; i++) line([[rr(l + 3, r - 6), rr(top + 5, y - 3)]].flatMap((p) => [p, [p[0] + 3, p[1]]]), alpha('#8a5060', 0.25), 1);
}
function camel(x, y, s = 1, f = 1, rider = false) {
  g.save(); g.translate(x, y); g.scale(s * f, s);
  shadow(0, 0, 18, 3.5);
  const c = '#c08058', d = '#8c5650';
  for (const [a, col] of [[-10, d], [10, d]]) line([[a, -16], [a + 2.5, -8], [a + 1.5, 0]], col, 2.6);
  for (const a of [-13, 7]) line([[a, -16], [a - 1.5, -8], [a, 0]], c, 3);
  g.beginPath(); g.moveTo(-16, -17); g.bezierCurveTo(-17, -25, -10, -24, -8, -26); g.bezierCurveTo(-4, -37, 3, -36, 6, -26); g.bezierCurveTo(9, -22, 12, -23, 14, -28); g.bezierCurveTo(15, -35, 17, -39, 22, -39); g.lineTo(29, -36); g.quadraticCurveTo(29, -32, 24, -33); g.lineTo(21, -33); g.bezierCurveTo(19, -28, 21, -18, 11, -14); g.quadraticCurveTo(-2, -11, -11, -13); g.quadraticCurveTo(-16, -14, -16, -17); paint(c, 0.85, 1.1);
  line([[-16, -20], [-19, -13], [-18, -10]], d, 1.6, true); line([[20, -39], [19, -43], [22, -39]], c, 2); E(23.5, -36.5, 0.9, 0.9, INK);
  S([[-8, -27], [5, -27], [7, -17], [-10, -17]], '#b04860', 0.85); line([[-9, -21], [6, -21]], '#f0c070', 1.4);
  if (rider) { P([[-5, -30], [3, -30], [1, -45], [-3, -45]], '#4c6498', 0.85); E(-1, -48, 3.6, 3.6, '#e0a880', 0.8, 0.8); S([[-5, -48], [-2, -53], [3, -50], [1, -48]], '#f0e0d0', 0.8, 0.8); }
  g.restore();
}
function dune(x, y, w, h) {
  g.beginPath(); g.moveTo(x + w * 0.06, y - h); g.quadraticCurveTo(x + w * 0.3, y - h * 0.2, x + w * 0.95, y + h * 0.3); g.quadraticCurveTo(x + w * 0.3, y + h * 0.35, x - w * 0.05, y + 2); g.quadraticCurveTo(x + w * 0.16, y - h * 0.5, x + w * 0.06, y - h); paint(hgrad(x, x + w * 0.95, 'rgba(96,70,110,.55)', 'rgba(96,70,110,0)'), 0);
  g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(x - w * 0.14, y - h * 0.35, x + w * 0.06, y - h); g.quadraticCurveTo(x + w * 0.16, y - h * 0.5, x - w * 0.05, y + 2); g.quadraticCurveTo(x - w * 0.3, y + 4, x - w / 2, y); paint(vgrad(y - h, y + 4, 'rgba(255,196,150,.9)', 'rgba(216,148,132,0)'), 0);
  line([[x - w * 0.32, y - h * 0.16], [x - w * 0.1, y - h * 0.5], [x + w * 0.06, y - h]], 'rgba(255,224,190,.9)', 1.7, true);
}
function palm() {
  dune(1400, 492, 200, 46); dune(1560, 477, 180, 40); dune(1720, 502, 260, 62); dune(1870, 477, 200, 48); dune(1845, 590, 210, 46); dune(1760, 692, 200, 40); dune(1870, 655, 150, 34); dune(1690, 470, 130, 30);
  const pool = [[1500, 578], [1545, 550], [1612, 556], [1668, 545], [1702, 575], [1672, 610], [1610, 618], [1560, 606], [1515, 608]];
  S(pool, null, 0); g.save(); g.lineWidth = 22; g.strokeStyle = '#7c9c68'; g.stroke(); g.restore();
  S(pool, vgrad(545, 618, '#d8a8b0', '#2ca8ac'), 0.7, 1.5);
  g.save(); smooth(pool); g.clip(); for (let i = 0; i < 80; i++) { const x = rr(1500, 1700), y = rr(550, 615); line([[x, y], [x + rr(5, 15), y]], alpha(rnd() < 0.5 ? '#d8fff0' : '#1c6890', 0.6), 1.2); } g.restore();
  for (const x of [1532, 1588, 1642, 1682]) reflect(x, 562 + rr(0, 8), '#ffd080', 10, 6);
  path([[1470, 635], [1560, 645], [1650, 640], [1730, 620], [1800, 640]], 8, '#f4d0a8');
  for (const [x, y, w, h, o] of [[1424, 566, 52, 27, { up: true }], [1366, 604, 40, 23, { dome: true }], [1458, 610, 34, 22, { col: '#e4bca0', wall: true }], [1420, 522, 36, 22, { col: '#c08478' }], [1738, 548, 50, 28, { up: true, col: '#e8b898' }], [1800, 588, 44, 25, { awn: true }], [1748, 610, 36, 21, { col: '#c08478', dome: true }], [1848, 548, 38, 24, { tower: true }], [1562, 522, 42, 24, { col: '#e4bca0', dome: true }], [1622, 514, 48, 30, { up: true, tower: true }], [1682, 528, 32, 20, { col: '#c08478' }], [1394, 648, 46, 24, { awn: true, col: '#e8b898' }], [1342, 556, 30, 20, { col: '#e4bca0' }]]) at(y, () => mud(x, y, w, h, o));
  for (const [x, y, h, l] of [[1488, 556, 62, -12], [1508, 570, 48, -18], [1520, 532, 55, 10], [1702, 560, 68, 14], [1720, 578, 50, 22], [1660, 540, 52, -6], [1500, 625, 45, -10], [1688, 622, 58, 16], [1350, 545, 50, -8], [1868, 600, 55, 10], [1595, 548, 42, 6]]) at(y, () => palmTree(x, y, h, l));
  at(668, () => camel(1530, 678, 0.95, -1, true)); at(670, () => camel(1582, 675, 0.9, -1)); at(664, () => camel(1628, 668, 0.72, -1)); at(560, () => camel(1323, 576, 0.7, 1));
  at(662, () => person(1494, 672, '#e8d8c8', 1, '#b04860'));
  at(640, () => { person(1462, 634, '#4c6498'); person(1765, 622, '#a85878'); });
  at(682, () => { const x = 1820, y = 630; glow(x, y - 5, 50, '#ff9848', 0.75); P([[x - 30, y + 3], [x - 17, y - 22], [x - 4, y + 3]], '#a85060', 0.9); P([[x - 17, y - 22], [x - 4, y + 3], [x + 6, y - 2]], '#7c3c58', 0.9); P([[x - 22, y + 3], [x - 17, y - 9], [x - 12, y + 3]], '#3c2440', 0.6); E(x + 16, y + 2, 7, 2.4, '#5c3840', 0.8); S([[x + 12, y + 1], [x + 14, y - 7], [x + 16, y - 4], [x + 18, y - 11], [x + 21, y + 1]], '#ffb040', 0); E(x + 16.5, y - 2, 2, 3, '#fff0a0'); person(x + 30, y + 4, '#5c7a8a', 0.85); });
}
function crag(x, y, w, h) { const pts = [[x - w / 2, y], [x - w * 0.28, y - h * 0.65], [x - w * 0.12, y - h * 0.55], [x + w * 0.04, y - h], [x + w * 0.22, y - h * 0.6], [x + w * 0.32, y - h * 0.68], [x + w / 2, y]]; shadow(x, y, w * 0.55, h * 0.12); P(pts, hgrad(x - w / 2, x + w / 2, '#c4a8bc', '#4e5480'), 0.8); P([pts[3], pts[4], [x + w * 0.14, y], [x + w * 0.02, y - h * 0.55]], alpha('#343a6a', 0.45), 0); P([pts[3], [x + w * 0.16, y - h * 0.72], [x + w * 0.05, y - h * 0.76], [x - w * 0.02, y - h * 0.66], [x - w * 0.09, y - h * 0.6]], '#e8e4f8', 0); }
function between() {
  // spruce foothills step down from the range into the meadow
  const hill = (x, y, w, h) => { g.beginPath(); g.moveTo(x - w, y); g.bezierCurveTo(x - w * 0.5, y - h * 1.3, x + w * 0.4, y - h * 1.3, x + w, y); g.quadraticCurveTo(x, y + h * 0.35, x - w, y); paint(vgrad(y - h, y + h * 0.2, 'rgba(150,196,176,.75)', 'rgba(72,128,112,0)'), 0); moonlit([[x, y - h * 0.97], [x + w * 0.35, y - h * 0.8], [x + w * 0.66, y - h * 0.45]], 0.3, 1.6); };
  for (const [x, y, w, h] of [[655, 450, 66, 40], [596, 492, 62, 34], [690, 500, 50, 26], [560, 530, 44, 20]]) at(y - h, () => hill(x, y, w, h));
  for (const [x, y, h] of [[628, 428, 32], [645, 417, 42], [664, 426, 34], [682, 440, 26], [568, 470, 30], [585, 462, 40], [604, 474, 28], [672, 484, 24], [700, 490, 34], [716, 500, 22], [712, 440, 30], [730, 452, 20], [545, 520, 26]]) at(y, () => spruce(x, y, h, h > 32 ? 0.35 : 0));
  for (const [x, y, h, s] of [[540, 500, 34, 0.7], [556, 512, 26, 0.5], [640, 490, 36, 0.6], [606, 528, 30, 0.3], [660, 540, 24, 0], [752, 408, 30, 0], [773, 414, 22, 0], [1150, 420, 30, 0], [1172, 432, 40, 0], [640, 700, 34, 0], [662, 715, 25, 0]]) at(y, () => spruce(x, y, h, s));
  // meadow edge into sand
  for (let i = 0; i < 240; i++) { const x = rr(1185, 1350), y = rr(430, 700); if (landF(x, y) < 12 || (x < 1250 && y > 440)) continue; const c = mix('#7c9c60', '#c8a870', clamp((x - 1200) / 140)); at(y, () => line([[x - 4, y - 5], [x, y], [x, y - 7], [x, y], [x + 4, y - 5]], c, 1.3)); }
  for (const [x, y, r] of [[1228, 470, 12], [1255, 485, 9], [1238, 640, 13], [1262, 658, 9], [1210, 520, 11]]) at(y, () => roundTree(x, y, r, '#8c9c58'));
}
