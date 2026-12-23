// ---------- small parts ----------
function win(x, y, w, h, o = {}) { // glowing cut-out window, centre x, top y
  const fr = o.frame ?? '#6a4438';
  if (o.round) { ell(x, y + h / 2, w / 2 + 1.2, h / 2 + 1.2, fr, { sh: 0.6, tex: 0 }); ell(x, y + h / 2, w / 2, h / 2, '#ffd477', { sh: 0, rim: 0 }); }
  else {
    const arch = (ww, yy, hh) => { const p = new Path2D(); p.moveTo(x - ww / 2, yy + hh); p.lineTo(x - ww / 2, yy + ww * 0.35); p.quadraticCurveTo(x, yy - ww * 0.3, x + ww / 2, yy + ww * 0.35); p.lineTo(x + ww / 2, yy + hh); p.closePath(); return p; };
    if (o.arch) { piece(arch(w + 2.2, y - 1, h + 2), fr, { sh: 0.6, rim: 0 }); piece(arch(w, y, h), '#ffd477', { sh: 0, rim: 0 }); }
    else { rect(x - w / 2 - 1.1, y - 1.1, w + 2.2, h + 2.2, fr, { sh: 0.6, rim: 0 }); rect(x - w / 2, y, w, h, '#ffd477', { sh: 0, rim: 0, tex: 0.4 }); }
  }
  g.fillStyle = 'rgba(255,246,200,0.8)'; g.fillRect(x - w / 2 + 0.6, y + h * 0.45, w - 1.2, h * 0.5);
  line([[x, y + 0.5], [x, y + h]], fr, 0.8); line([[x - w / 2, y + h * 0.48], [x + w / 2, y + h * 0.48]], fr, 0.8);
  if (o.shutter) for (const s of [-1, 1]) rect(x + s * (w / 2 + 3) - 1.8, y, 3.6, h, o.shutter, { sh: 0.8, rim: 0.8 });
  if (o.sill) { rect(x - w / 2 - 2, y + h + 0.6, w + 4, 2.4, '#efe2c8', { sh: 0.8 }); if (o.flowers) for (let i = 0; i < 4; i++) dot(x - w / 2 + i * w / 3, y + h + 0.4, 1.5, pick(['#e8606a', '#f6d04e', '#f2a0b8'])); }
  glow(x, y + h / 2, w * 2, '255,180,70', 0.32);
}
function door(x, yb, w, h, col = '#7a4a36') { // centre x, bottom y
  const p = new Path2D(); p.moveTo(x - w / 2, yb); p.lineTo(x - w / 2, yb - h + w / 2); p.arc(x, yb - h + w / 2, w / 2, Math.PI, 0); p.lineTo(x + w / 2, yb); p.closePath();
  piece(p, col, { sh: 1, rim: 1 }); line([[x, yb - h + 1], [x, yb - 1]], shade(col, -0.3), 0.7); dot(x + w * 0.22, yb - h * 0.42, 1, '#ffd477');
  rect(x - w / 2 - 2, yb - 0.5, w + 4, 2.6, '#cbb9a2', { sh: 0.8 });
}
// rows of shingles/tiles clipped to a roof shape
function tiles(pts, col, y0, y1, x0, x1, rows = 5, tw = 6) {
  const p = path(pts); piece(p, col, { sh: 3 });
  g.save(); g.clip(p);
  const rh = (y1 - y0) / rows;
  for (let r = rows - 1; r >= 0; r--) {
    const y = y0 + r * rh;
    for (let x = x0 - (r % 2) * tw / 2; x < x1 + tw; x += tw) {
      const s = new Path2D(); s.moveTo(x, y - rh * 0.3); s.lineTo(x + tw - 0.5, y - rh * 0.3); s.lineTo(x + tw - 0.5, y + rh * 0.55); s.quadraticCurveTo(x + tw / 2, y + rh * 1.35, x, y + rh * 0.55); s.closePath();
      g.fillStyle = shade(col, R(-0.1, 0.14)); g.fill(s); g.strokeStyle = shade(col, -0.32); g.lineWidth = 0.7; g.stroke(s);
    }
  }
  g.globalAlpha = 0.7; g.fillStyle = pat; g.fill(p); g.restore();
}
function chimney(x, y, h, smoke = true) {
  rect(x - 3.5, y - h, 7, h, '#a96a58'); rect(x - 4.8, y - h - 2.5, 9.6, 3.4, '#7d4a44');
  line([[x - 3.5, y - h * 0.55], [x + 3.5, y - h * 0.55]], '#80473f', 0.7);
  if (smoke) { const d = pick([-1, 1]), y0 = y - h - 7; g.save(); g.globalAlpha = 0.82; [[0, 0, 2.4], [d * 3, -6, 3.2], [d * 8, -12, 4]].forEach(([a, b, r]) => blob(x + a, y0 + b, r, r * 0.85, '#f7f0e6', { sh: 1.5, sa: 0.2, n: 7, deck: 0.2, rim: 0 })); g.restore(); }
}
// scale a drawing about its ground point
function grow(x, y, s, fn) { g.save(); g.translate(x, y); g.scale(s, s); g.translate(-x, -y); fn(); g.restore(); }
// ---------- cottage, gable front or long roof ----------
function cottage(x, y, o = {}) { // x centre, y ground
  const w = o.w ?? 34, h = o.h ?? 20, rh = o.rh ?? 18, wall = o.wall ?? '#f3e4c6', roof = o.roof ?? '#56708c';
  ell(x + 4, y + 1, w * 0.62, 4.5, '#5d5a4a', { sh: 0, tex: 0, rim: 0, sa: 0 }), 0;
  if (o.gable) {
    poly([[x - w / 2, y], [x - w / 2, y - h], [x, y - h - rh], [x + w / 2, y - h], [x + w / 2, y]], wall, { sh: 3 });
    if (o.chim) chimney(x + w * 0.27, y - h - rh * 0.3, rh * 0.6 + 4, o.smoke);
    if (o.timber) { const t = '#8a5236'; for (const s of [-1, 1]) line([[x + s * (w / 2 - 1.5), y], [x + s * (w / 2 - 1.5), y - h]], t, 2); line([[x - w / 2, y - h], [x + w / 2, y - h]], t, 2); line([[x - w / 2 + 1, y - h], [x - w / 4, y - h * 0.45]], t, 1.4); line([[x + w / 2 - 1, y - h], [x + w / 4, y - h * 0.45]], t, 1.4); }
    for (const s of [-1, 1]) {
      const e = [x + s * (w / 2 + 5), y - h + 3];
      tiles([[x, y - h - rh - 6], [e[0], e[1] - 4], [e[0] - s * 2, e[1] + 3], [x, y - h - rh + 2]], s < 0 ? shade(roof, 0.08) : shade(roof, -0.1), y - h - rh - 4, e[1] + 3, x - w / 2 - 6, x + w / 2 + 6, 6, 5);
      strip([[x, y - h - rh - 6], [e[0], e[1] - 4]], 2.6, shade(roof, 0.3), { sh: 1 });
    }
    win(x, y - h - rh * 0.42, 6, 7, { round: true });
    door(x - w * 0.2, y, 8, 13, o.door); win(x + w * 0.2, y - h * 0.72, 8, 9, { shutter: o.shutter, sill: true, flowers: o.flowers });
  } else {
    rect(x - w / 2, y - h, w, h, wall, { sh: 3 });
    g.fillStyle = 'rgba(60,30,60,0.2)'; g.fillRect(x - w / 2, y - h, w, 3.5);
    if (o.timber) { const t = '#8a5236'; for (const k of [-0.47, -0.12, 0.47]) line([[x + w * k, y], [x + w * k, y - h]], t, 1.8); line([[x - w * 0.47, y - h * 0.55], [x - w * 0.12, y - h]], t, 1.3); }
    if (o.chim) chimney(x + w * 0.26, y - h - rh * 0.45, rh * 0.55 + 6, o.smoke);
    tiles([[x - w / 2 - 5, y - h + 2], [x - w / 2 + 3, y - h - rh], [x + w / 2 - 3, y - h - rh], [x + w / 2 + 5, y - h + 2]], roof, y - h - rh, y - h + 1, x - w / 2 - 6, x + w / 2 + 6, Math.round(rh / 4), 5.5);
    strip([[x - w / 2 + 2, y - h - rh], [x + w / 2 - 2, y - h - rh]], 3.2, shade(roof, -0.18), { sh: 1 });
    const flip = rnd() < 0.5 ? -1 : 1;
    door(x - flip * w * 0.22, y, 8.5, 14, o.door);
    win(x + flip * w * 0.2, y - h * 0.76, w > 36 ? 10 : 8, 9, { shutter: o.shutter, sill: true, flowers: o.flowers });
    if (o.dormer) { const dx = x - w * 0.18, dy = y - h - rh * 0.25; rect(dx - 5.5, dy - 9, 11, 10, wall); poly([[dx - 8, dy - 8], [dx, dy - 16], [dx + 8, dy - 8]], shade(roof, -0.15), { sh: 2 }); win(dx, dy - 8, 5.5, 6.5); }
  }
}
// ---------- vegetation ----------
function bush(x, y, r, col = '#6f9a58', fl) {
  for (let i = 0; i < 3; i++) blob(x + (i - 1) * r * 0.75, y - r * 0.5 - (i === 1 ? r * 0.35 : 0), r * 0.75, r * 0.65, shade(col, (i === 1 ? 0.1 : -0.06)), { sh: 2, n: 9 });
  if (fl) for (let i = 0; i < 6; i++) dot(x + R(-r, r), y - R(r * 0.2, r * 1.2), 1.5, fl);
}
function tree(x, y, r, col = '#72a058', o = {}) { // broadleaf; y ground
  const t = o.trunk ?? '#7a5040';
  poly([[x - r * 0.16, y], [x - r * 0.08, y - r * 0.9], [x + r * 0.08, y - r * 0.9], [x + r * 0.18, y]], t, { sh: 2 });
  line([[x, y - r * 0.6], [x - r * 0.4, y - r * 1.1]], t, r * 0.09); line([[x, y - r * 0.7], [x + r * 0.4, y - r * 1.15]], t, r * 0.08);
  const cy = y - r * 1.45;
  const lobes = [[-0.5, 0.2, 0.62], [0.52, 0.15, 0.6], [0, -0.35, 0.72], [-0.12, 0.22, 0.6]];
  lobes.forEach(([dx, dy, k], i) => {
    const c = shade(col, [-0.16, -0.08, 0.02, 0.14][i]);
    blob(x + dx * r, cy + dy * r, r * k, r * k * 0.88, c, { sh: 2.5, n: 13, j: 0.1, deck: 0.8 });
    for (let j = 0; j < Math.min(14, r * 0.45); j++) { const a = R(0, TAU), q = R(0.2, 0.8); const lx = x + dx * r + Math.cos(a) * r * k * q, ly = cy + dy * r + Math.sin(a) * r * k * q * 0.8; leaf(lx, ly, Math.max(2, r * 0.11), R(-1.2, 0.2), shade(c, rnd() < 0.6 ? 0.2 : -0.18)); }
  });
  if (o.fruit) for (let j = 0; j < 9; j++) dot(x + R(-0.8, 0.8) * r, cy + R(-0.7, 0.5) * r, Math.max(1.4, r * 0.07), o.fruit);
}
function leaf(x, y, l, a, col) { const c = Math.cos(a), s = Math.sin(a); g.fillStyle = col; g.beginPath(); g.moveTo(x - c * l, y - s * l); g.quadraticCurveTo(x - s * l * 0.8, y + c * l * 0.8, x + c * l, y + s * l); g.quadraticCurveTo(x + s * l * 0.8, y - c * l * 0.8, x - c * l, y - s * l); g.fill(); }
function spruce(x, y, h, col = '#3f6b64', snow = true) {
  const w = h * 0.52;
  rect(x - h * 0.04, y - h * 0.18, h * 0.08, h * 0.18, '#6b4638');
  const n = 4;
  for (let i = 0; i < n; i++) {
    const by = y - h * 0.13 - i * h * 0.19, ww = w * (1 - i * 0.19), top = by - h * 0.34;
    const pts = [[x, top], [x + ww * 0.22, by - h * 0.15], [x + ww / 2, by + 1]];
    for (let k = 1; k <= 5; k++) pts.push([x + ww / 2 - ww * k / 6, by + (k % 2 ? -h * 0.045 : h * 0.02)]);
    pts.push([x - ww / 2, by + 1], [x - ww * 0.22, by - h * 0.15]);
    poly(pts, shade(col, i * 0.05 - 0.04), { sh: 2 });
    if (snow) poly([[x, top], [x + ww * 0.24, by - h * 0.13], [x + ww * 0.1, by - h * 0.15], [x, by - h * 0.09], [x - ww * 0.11, by - h * 0.16], [x - ww * 0.25, by - h * 0.12]], '#f4f6fb', { sh: 0.7, rim: 0.7 });
  }
}
function palm(x, y, h, lean = 0.2) {
  const tx = x + h * lean, ty = y - h;
  const c = spline([[x, y], [x + h * lean * 0.25, y - h * 0.5], [tx, ty]], false, h / 9);
  for (let i = 0; i < c.length - 1; i++) { const a = c[i], b = c[i + 1], wd = h * 0.055 * (1 - i / c.length * 0.45); poly([[a[0] - wd * 0.8, a[1]], [b[0] - wd * 1.1, b[1] - 1], [b[0] + wd * 1.1, b[1] - 1], [a[0] + wd * 0.8, a[1]]], i % 2 ? '#a4714a' : '#8d5e40', { sh: 1.2, rim: 0.8 }); }
  const fronds = [[-2.9, 0.62], [-2.35, 0.55], [-1.75, 0.42], [-1.1, 0.5], [-0.35, 0.6], [0.35, 0.5], [2.8, 0.52]];
  fronds.forEach(([a, len], i) => {
    const L = h * len * R(0.85, 1.1), ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * 0.55 + L * 0.3;
    const mx = tx + Math.cos(a) * L * 0.55, my = ty + Math.sin(a) * L * 0.55 - L * 0.16;
    const spine = spline([[tx, ty], [mx, my], [ex, ey]], false, 4), up = [], dn = [];
    spine.forEach((p, j) => { const t = j / (spine.length - 1), wd = Math.sin(Math.PI * Math.min(0.97, t * 0.9 + 0.08)) * L * 0.17 * (j % 2 ? 1 : 0.35); up.push([p[0] + 1, p[1] - wd * 0.6]); dn.push([p[0] - 1, p[1] + wd]); });
    poly(up.concat(dn.reverse()), pick(['#4f8a5a', '#649b55', '#3f7a58', '#79a957']), { sh: 2.5, rim: 0.7 });
    line(spine, '#c3d488', 0.9, false);
  });
  for (const [dx, dy] of [[-3, 3], [3, 4], [0, 6]]) ell(tx + dx, ty + dy, 3.2, 3.6, '#b9732f', { sh: 1 });
}
function tuft(x, y, col) { for (let i = -2; i <= 2; i++) line([[x + i * 1.6, y], [x + i * 2.8, y - R(3, 7)]], col, 1.1); }
function flower(x, y, col) { line([[x, y], [x, y - 4]], '#5d8248', 0.8); dot(x, y - 5, 2.2, col); dot(x, y - 5, 0.8, '#ffe58a'); }
function rock(x, y, r, col = '#a9a3ad') { poly([[x - r, y], [x - r * 0.7, y - r * 0.7], [x - r * 0.1, y - r], [x + r * 0.7, y - r * 0.6], [x + r, y]], col, { sh: 2 }); poly([[x - r * 0.1, y - r], [x + r * 0.7, y - r * 0.6], [x + r * 0.2, y - r * 0.25]], shade(col, 0.22), { sh: 0.6 }); }
function fence(pts, col = '#9c6b42') { // wattle
  const c = spline(pts, false, 7);
  for (const dy of [-7, -3.5]) line(c.map((p, i) => [p[0], p[1] + dy + (i % 2 ? 1.2 : -1.2)]), shade(col, 0.15), 1.6, false);
  c.forEach((p, i) => { if (i % 2 === 0) rect(p[0] - 1.1, p[1] - 10, 2.2, 11, col, { sh: 1, rim: 0.6 }); });
}
// ---------- people ----------
function person(x, y, col = pick(['#c5564e', '#4f7ca8', '#e0a63e', '#6c8f5a', '#8a6aa0', '#d8785a'])) {
  poly([[x - 2.6, y - 2], [x - 1.8, y - 9], [x + 1.8, y - 9], [x + 2.6, y - 2]], col, { sh: 1.5, rim: 0.7 });
  line([[x - 1.2, y - 2], [x - 1.5, y + 1]], '#4b3a45', 1.4); line([[x + 1.2, y - 2], [x + 1.8, y + 1]], '#4b3a45', 1.4);
  ell(x, y - 11.6, 2.8, 2.8, '#f0c29a', { sh: 1 });
  g.fillStyle = pick(['#5a3b32', '#33262c', '#b4722f']); g.beginPath(); g.arc(x, y - 12.2, 3, Math.PI * 0.95, TAU * 1.02); g.fill();
}
// ---------- animals (local coords, facing right, feet at y=0) ----------
function legQ(x, top, col, w, bend = 0, len) { strip([[x, top], [x + bend, top * 0.5], [x + bend * 0.3, -1]], w, col, { w2: w * 0.45, sh: 1.2, rim: 0.6 }); ell(x + bend * 0.3 + 0.8, -1.2, w * 0.36, 1.5, '#453238', { sh: 0, rim: 0 }); }
function deer(x, y, s, flip, antlers = true) {
  at(x, y, s, flip, () => {
    const c = '#b97845', d = '#94593a';
    legQ(-17, -26, d, 6, -5); legQ(11, -26, d, 5, 1);
    soft([[-24, -34], [-10, -38], [8, -36], [17, -38], [19, -28], [10, -21], [-6, -22], [-19, -20], [-26, -26]], c, { sh: 3 });
    soft([[8, -35], [16, -46], [20, -55], [27, -54], [25, -44], [21, -30], [14, -26]], c, { sh: 2 });
    legQ(-21, -27, c, 7, -4); legQ(15, -27, c, 5.5, 2);
    soft([[-20, -23], [-4, -25], [12, -25], [8, -22], [-8, -21]], '#e8c99c', { sh: 0, rim: 0 });
    soft([[-27, -36], [-22, -34], [-24, -27], [-29, -31]], '#f6ead2', { sh: 1 });
    soft([[18, -58], [25, -61], [31, -57], [37, -53], [36, -50], [29, -50], [21, -50]], c, { sh: 2 });
    soft([[21, -59], [13, -65], [15, -58], [20, -55]], c, { sh: 1.5 }); poly([[20, -58], [15, -63], [17, -58]], '#f0d0a8', { sh: 0 });
    dot(27, -56, 1.5, '#2d1f24'); dot(36, -52, 1.8, '#3a2529');
    if (antlers) for (const [ox, col] of [[0, '#8a6248'], [5, '#e3c394']]) { line([[22 + ox, -60], [19 + ox, -69], [21 + ox, -78]], col, 2.4); line([[19.5 + ox, -67], [13 + ox, -73]], col, 1.9); line([[20 + ox, -72], [26 + ox, -77]], col, 1.8); }
    for (const [px, py] of [[-14, -33], [-7, -34], [-10, -29], [0, -33]]) dot(px, py, 1.3, '#f2ddba');
  });
}
function fox(x, y, s, flip) {
  at(x, y, s, flip, () => {
    const c = '#e2702f', d = '#4a2c2c', wh = '#fbf0dc';
    soft([[-13, -15], [-24, -24], [-37, -26], [-45, -19, 1], [-37, -10], [-25, -8], [-14, -10]], c, { sh: 3 });
    soft([[-45, -19, 1], [-37, -25], [-34, -18], [-37, -10]], wh, { sh: 1 });
    legQ(-10, -12, d, 4.5, -3); legQ(8, -12, d, 4, 1);
    soft([[-16, -17], [-6, -23], [8, -21], [15, -24], [17, -13], [8, -8], [-7, -9], [-16, -10]], c, { sh: 2.5 });
    legQ(-13, -12, '#b85428', 4.5, -2); legQ(12, -13, d, 4, 1.5);
    soft([[8, -17], [16, -15], [15, -9], [9, -10]], wh, { sh: 0.8 });
    soft([[9, -28], [16, -33], [23, -30], [27, -25], [35, -22, 1], [27, -19], [19, -16], [11, -19]], c, { sh: 2.5 });
    soft([[16, -22], [25, -23], [35, -22, 1], [27, -18], [19, -16]], wh, { sh: 0.6 });
    poly([[10, -27], [9, -40], [18, -31]], c, { sh: 1.5 }); poly([[18, -31], [24, -40], [25, -28]], c, { sh: 1.5 });
    poly([[11.5, -30], [11, -36], [15, -31]], d, { sh: 0 }); poly([[21, -31], [23, -36], [23.5, -30]], d, { sh: 0 });
    dot(22, -26, 1.4, '#2a1b1f'); dot(34.5, -22.3, 1.7, '#2a1b1f');
  });
}
function bear(x, y, s, flip) {
  at(x, y, s, flip, () => {
    const c = '#87543a', d = '#6a402f';
    legQ(-18, -20, d, 12, -3); legQ(13, -20, d, 11, 2);
    soft([[-33, -23], [-28, -40], [-13, -46], [1, -48], [13, -43], [22, -36], [20, -20], [9, -12], [-9, -13], [-24, -12], [-32, -15]], c, { sh: 4 });
    legQ(-24, -20, c, 14, -2); legQ(19, -24, c, 12, 3);
    ell(27, -46, 4.2, 4.5, d); ell(27, -46, 2, 2.2, '#b98262', { sh: 0 });
    soft([[14, -37], [18, -45], [27, -48], [35, -43], [38, -36], [46, -33], [46, -27], [38, -25], [27, -24], [17, -28]], c, { sh: 3 });
    ell(39, -45, 4.2, 4.5, c); ell(39.3, -45, 2, 2.2, '#c08c68', { sh: 0 });
    soft([[36, -35], [46, -33], [47, -28], [39, -26], [34, -29]], '#d3a57c', { sh: 1 });
    ell(46, -32, 2.6, 2.2, '#35211f', { sh: 0 }); dot(34, -37, 1.7, '#22161a'); line([[39, -28], [44, -28]], '#5a3628', 0.9);
  });
}
function owl(x, y, s) {
  at(x, y, s, false, () => {
    soft([[-10, -4], [-13, -18], [-12, -30, 1], [-5, -26], [0, -27], [5, -26], [12, -30, 1], [13, -18], [10, -4], [0, 0]], '#a9764c', { sh: 3 });
    soft([[-7, -15], [0, -17], [7, -15], [6, -4], [0, -2], [-6, -4]], '#efd7ae', { sh: 1 });
    for (const [a, b] of [[-3, -11], [3, -11], [0, -8], [-3, -5], [3, -5]]) line([[a - 1.6, b - 1], [a, b + 0.5], [a + 1.6, b - 1]], '#a9764c', 0.9, false);
    for (const k of [-1, 1]) { soft([[k * 8, -18], [k * 14, -10], [k * 11, -1], [k * 8, -6]], '#80553c', { sh: 1.5 }); ell(k * 4.8, -20, 5.2, 5.2, '#f6e6c4', { sh: 1 }); dot(k * 4.4, -20, 3, '#f2a93a'); dot(k * 4.4, -20, 1.8, '#231519'); dot(k * 4.4 + 0.8, -20.8, 0.7, '#fff'); line([[k * 2.6, -1], [k * 2.6, 2]], '#e8a23c', 1.8); }
    poly([[-2.4, -17], [2.4, -17], [0, -12]], '#e8a23c', { sh: 1 });
  });
}
function sheep(x, y, s, flip, graze) {
  at(x, y, s, flip, () => {
    for (const lx of [-8, -4, 5, 9]) line([[lx, -8], [lx, 0]], '#4a3a40', 2.2);
    for (const [a, b, r] of [[-9, -12, 6], [-3, -16, 7], [5, -16, 6.5], [9, -11, 6], [0, -10, 8]]) blob(a, b, r, r * 0.9, '#f6efe0', { sh: 2, n: 9 });
    const hx = 14, hy = graze ? -7 : -18;
    soft([[hx - 4, hy - 4], [hx + 2, hy - 4], [hx + 5, hy + 2], [hx + 2, hy + 5], [hx - 3, hy + 1]], '#55424a', { sh: 1.5 });
    ell(hx - 4, hy - 2, 3.4, 1.8, '#55424a', { rot: 0.5, sh: 1 }); blob(hx - 2, hy - 5, 3.5, 2.8, '#fbf5e8', { sh: 1, n: 7 }); dot(hx + 1.5, hy - 0.5, 0.9, '#fff');
  });
}
function camel(x, y, s, flip, rider) {
  at(x, y, s, flip, () => {
    const c = '#c58a4e', d = '#a06c40';
    const leg = (lx, col, kn) => { strip([[lx, -28], [lx + kn, -14], [lx, -1]], 5, col, { w2: 3, sh: 1, rim: 0.6 }); ell(lx + 1.5, -1, 3.4, 1.8, '#7a5236', { sh: 0 }); };
    leg(-13, d, -4); leg(10, d, 3);
    soft([[-22, -34], [-17, -42], [-10, -45], [-4, -56], [4, -55], [8, -44], [15, -40], [18, -32], [10, -25], [-8, -24], [-20, -27]], c, { sh: 3 });
    strip([[13, -33], [23, -32], [27, -42], [27, -55]], 10, c, { w2: 6, sh: 2 });
    leg(-17, c, -3); leg(14, c, 2);
    soft([[22, -58], [27, -63], [33, -61], [40, -55], [39, -51], [33, -51], [26, -52]], c, { sh: 2 });
    poly([[25, -61], [23, -68], [29, -63]], d, { sh: 1 }); dot(31, -58, 1.3, '#32202a'); line([[35, -52.5], [39, -53]], '#7a4c30', 0.9);
    line([[-21, -34], [-26, -26], [-25, -19]], d, 2.2);
    poly([[-9, -44], [-3, -51], [6, -46], [8, -31], [-10, -31]], '#c4524a', { sh: 2 }); line([[-10, -35], [8, -35]], '#f0c254', 2); for (let i = -9; i < 9; i += 3.5) line([[i, -31], [i, -27]], '#f0c254', 1);
    line([[38, -52], [30, -40], [10, -38]], '#8a3f3a', 1);
    if (rider) { poly([[-6, -54], [-3, -68], [4, -68], [7, -54]], '#4f7ca8', { sh: 2 }); ell(0.5, -72, 4, 4, '#e8b68a'); poly([[-4, -73], [0, -78], [5, -74], [-1, -72], [-7, -68]], '#f5ead6', { sh: 1 }); }
  });
}
function fish(x, y, s, flip, col) {
  at(x, y, s, flip, () => {
    poly([[-7, 0], [-14, -6], [-12, 0], [-14, 6]], shade(col, -0.15), { sh: 2, rim: 0.7 });
    soft([[11, 0, 1], [4, -6], [-4, -4], [-9, 0, 1], [-4, 4], [4, 6]], col, { sh: 2.5 });
    poly([[-3, -5], [2, -10], [4, -6]], shade(col, -0.1), { sh: 1 });
    line([[1, -4], [-1, 0], [1, 4]], shade(col, 0.4), 1.3); dot(6, -1.3, 1.5, '#fff'); dot(6.4, -1.3, 0.9, '#1d2436');
  });
}
function turtle(x, y, s, flip) {
  at(x, y, s, flip, () => {
    const sk = '#8fbf7a';
    soft([[10, -4], [24, -18], [38, -22], [30, -10], [18, 0]], sk, { sh: 4 });
    soft([[-18, -1], [-30, -8], [-34, -2], [-22, 6]], sk, { sh: 3 });
    soft([[10, 6], [20, 16], [16, 20], [4, 10]], shade(sk, -0.1), { sh: 2 });
    soft([[22, -4], [30, -11], [39, -7], [39, -1], [31, 3], [23, 3]], sk, { sh: 3 });
    dot(33, -5, 1.6, '#1d2436'); dot(33.5, -5.5, 0.6, '#fff');
    soft([[-24, 2], [-18, -13], [0, -19], [18, -12], [25, 2], [12, 9], [-10, 9]], '#4d7c52', { sh: 5 });
    for (const [a, b, r] of [[0, -7, 8], [-13, -3, 6], [13, -3, 6], [-6, 3, 4.5], [7, 3, 4.5]]) poly(Array.from({ length: 6 }, (_, i) => [a + Math.cos(i * TAU / 6) * r, b + Math.sin(i * TAU / 6) * r * 0.75]), '#b7a04e', { sh: 1.2 });
  });
}
function bird(x, y, s, col = '#f8f2e6') { at(x, y, s, false, () => soft([[-11, -1, 1], [-5, -6], [0, -1], [5, -6], [11, -2, 1], [5, -3], [1, 2], [-1, 2], [-5, -3]], col, { sh: 2 })); }
// ---------- boats ----------
function sailboat(x, y, s, flip, sail = '#fbf1dc', hull = '#b4524a') {
  at(x, y, s, flip, () => {
    for (const k of [0, 1]) line([[-28 - k * 6, 5 + k * 4], [-12, 7 + k * 4], [2, 5 + k * 4]], 'rgba(255,255,255,0.6)', 1.2);
    rect(-0.9, -46, 1.8, 42, '#6b4638');
    soft([[2, -45, 1], [15, -28], [21, -8, 1], [2, -8, 1]], sail, { sh: 3 }); soft([[-2, -38, 1], [-11, -22], [-19, -8, 1], [-2, -8, 1]], shade(sail, -0.08), { sh: 2 });
    line([[3, -24], [15, -22]], shade(sail, -0.25), 0.8); line([[3, -16], [19, -13]], shade(sail, -0.25), 0.8);
    poly([[-1, -46], [-10, -43], [-1, -40]], '#e8a23c', { sh: 1 });
    soft([[-23, -6, 1], [25, -7, 1], [16, 5], [-15, 5]], hull, { sh: 3 }); line([[-20, -2], [20, -3]], '#f6e3c0', 1.6);
  });
}
function longship(x, y, s, flip) {
  at(x, y, s, flip, () => {
    for (let i = -26; i <= 22; i += 8) line([[i, -2], [i - 8, 11]], '#8a6248', 1.6);
    rect(-1.2, -52, 2.4, 48, '#5e3d31'); rect(-19, -48, 38, 2.6, '#5e3d31');
    const sail = [[-18, -46], [18, -46], [22, -28], [17, -13], [-17, -13], [-14, -29]];
    const p = path(spline(sail, true, 4)); piece(p, '#f6ead0', { sh: 3 });
    g.save(); g.clip(p); g.fillStyle = '#bd4b43'; for (let i = -18; i < 24; i += 12) g.fillRect(i, -50, 6, 40); g.globalAlpha = 0.8; g.fillStyle = pat; g.fill(p); g.restore();
    soft([[-38, -10], [-34, -12], [-26, -6], [26, -6], [36, -14], [37, -26], [44, -27], [47, -22, 1], [41, -21], [40, -10], [30, 4], [14, 7], [-18, 7], [-32, 1]], '#7b4a35', { sh: 3 });
    line([[-32, -2], [0, 0], [32, -3]], '#b98256', 1.2); line([[-26, 3], [26, 3]], '#5a3528', 1);
    soft([[-37, -8], [-42, -20], [-36, -25], [-33, -20], [-37, -19], [-33, -10]], '#7b4a35', { sh: 2 });
    dot(42.5, -24.5, 1, '#ffd477');
    for (let i = -24, k = 0; i <= 22; i += 9.2, k++) { ell(i, -4, 4.4, 4.4, k % 2 ? '#e2b44a' : '#4f7ca8', { sh: 1.5 }); dot(i, -4, 1.3, '#e9e0d0'); }
  });
}
