// ---- Frostfjord, Cloudrest, Red Dust
function mountain(x, base, w, h) {
  const n = 9, L = [], R = [];
  const apex = [x, base - h];
  for (let i = 1; i <= n; i++) { const t = i / n; L.push([x - w / 2 * t + rr(-6, 6), base - h * (1 - Math.pow(t, 0.8)) + rr(-5, 5) * (i < n)]); R.push([x + w / 2 * t + rr(-6, 6), base - h * (1 - Math.pow(t, 0.85)) + rr(-5, 5) * (i < n)]); }
  const all = [...L.slice().reverse(), apex, ...R];
  const path = () => poly(all);
  path(); paint(vgrad(base - h, base, '#8f8fc0', '#55679a'), 0.55, 1);
  // lit west face and shadow ridge
  const ridge = [apex, [x + w * 0.04, base - h * 0.7], [x - w * 0.02, base - h * 0.48], [x + w * 0.09, base - h * 0.26], [x + w * 0.05, base]];
  P([...ridge, [x - w / 2, base], ...L.slice().reverse()], vgrad(base - h, base, '#d9aab4', '#6c77a8'), 0);
  const snow = [apex, ...R.slice(0, 4), [x + w * 0.14, base - h * 0.45], [x + w * 0.1, base - h * 0.58], [x + w * 0.03, base - h * 0.4], [x - w * 0.04, base - h * 0.6], [x - w * 0.1, base - h * 0.45], [x - w * 0.15, base - h * 0.57], ...L.slice(0, 4).reverse()];
  P(snow, hgrad(x - w * 0.3, x + w * 0.3, '#fff0e8', '#a9b4e4'), 0);
  P([apex, ...R.slice(0, 4), [x + w * 0.14, base - h * 0.45], [x + w * 0.09, base - h * 0.62], [x + w * 0.04, base - h * 0.72]], alpha('#6a70b0', 0.45), 0);
  g.save(); path(); g.clip();
  for (let i = 0; i < w * 0.7; i++) { const px = x + rr(-w / 2, w / 2), py = base - rr(0, h * 0.85), s = px < x ? -1 : 1; line([[px, py], [px + s * rr(2, 8), py + rr(6, 18)]], alpha(rnd() < 0.5 ? '#30386c' : '#eee4f4', 0.17), 1.2); }
  for (let i = 0; i < 9; i++) { const px = x + rr(-w * 0.32, w * 0.3), py = base - rr(8, h * 0.5), q = rr(8, 18); P([[px, py - q], [px + q * 0.5, py + q * 0.5], [px + q * 0.1, py + q * 0.2], [px - q * 0.3, py + q * 0.9]], alpha(px < x ? '#e8b8c0' : '#2c3468', 0.3), 0); }
  g.restore(); path(); paint(null, 0.5, 1);
}
function longhouse(x, y, w, o = {}) {
  const h = 13, rh = 23, l = x - w / 2, r = x + w / 2, top = y - h;
  shadow(x, y, w * 0.66, 7);
  glow(x, y + 3, w, '#ffb861', 0.45, 0.4);
  smoke(x + w * 0.1, top - rh + 1, 0.9, '#c8c0e0');
  P([[l, y], [l - 1, top], [r + 1, top], [r, y]], hgrad(l, r, '#a26b58', '#57405c'), 0.85);
  for (let i = l + 5; i < r - 2; i += 5.5) line([[i, top + 2], [i, y - 1]], alpha('#2e2040', 0.6), 1);
  if (o.hall) { for (const d of [-0.16, 0.14]) windowLit(x + d * w, y - 7, 5, 6); P([[x - 9, y], [x - 9, y - 17], [x, y - 25], [x + 9, y - 17], [x + 9, y]], '#8c5c50', 0.9); }
  door(x - w * 0.02, y, 8, 12, '#4a2c36'); windowLit(x - w * 0.29, y - 7, 6.5, 8); windowLit(x + w * 0.27, y - 7, 6.5, 8);
  const roof = () => { g.beginPath(); g.moveTo(l - 8, top + 4); g.quadraticCurveTo(l + 1, top - rh * 0.55, l + 3, top - rh - 5); g.quadraticCurveTo(x, top - rh + 9, r - 3, top - rh - 5); g.quadraticCurveTo(r - 1, top - rh * 0.55, r + 8, top + 4); g.quadraticCurveTo(x, top - 2, l - 8, top + 4); };
  roof(); paint(vgrad(top - rh, top, o.roof || '#8a6a72', '#4b3a5a'), 0.9, 1.2);
  g.save(); roof(); g.clip(); for (let yy = top - rh; yy < top + 4; yy += 4.4) for (let xx = l - 8; xx < r + 8; xx += 6.5) line([[xx + (yy % 3), yy], [xx - 1.5 + (yy % 3), yy + 4]], alpha('#271c3e', 0.55), 0.9);
  g.restore();
  g.beginPath(); g.moveTo(l + 3, top - rh - 5); g.quadraticCurveTo(x, top - rh + 9, r - 3, top - rh - 5); g.strokeStyle = '#eef0ff'; g.lineWidth = 4.5; g.stroke();
  moonlit([[x + w * 0.1, top - rh + 6], [r - 4, top - rh - 3], [r - 1, top - rh * 0.5], [r + 6, top + 1]], 0.75);
  line([[l - 6, top + 3], [x - w * 0.2, top]], alpha('#eef0ff', 0.85), 2.5);
  for (const s of [-1, 1]) { const ex = x + s * (w / 2 - 3), ey = top - rh - 5; line([[ex - s * 3, ey + 4], [ex + s * 3, ey - 5], [ex + s * 7, ey - 7], [ex + s * 7, ey - 4]], '#4a2c36', 2.2, true); }
}
function gableHall(x, y, w) {
  const h = 15, rh = 30, l = x - w / 2, r = x + w / 2, top = y - h;
  shadow(x, y, w * 0.7, 7); glow(x, y + 3, w * 1.3, '#ffb861', 0.55, 0.4); smoke(x + 6, top - rh * 0.6, 0.8, '#c8c0e0');
  P([[l, y], [l, top], [x, top - rh + 6], [r, top], [r, y]], hgrad(l, r, '#b87c60', '#64445c'), 0.85);
  for (let i = l + 5; i < r - 2; i += 5) line([[i, top + 2], [i, y - 1]], alpha('#2e2040', 0.55), 1);
  door(x, y, 10, 15, '#4a2c36'); windowLit(x, top - 6, 7, 7, '#ffc060', true);
  for (const s of [-1, 1]) { P([[x + s * (w / 2 + 9), top + 6], [x, top - rh], [x, top - rh + 10], [x + s * (w / 2 - 1), top + 8]], s < 0 ? '#8a6a72' : '#4b3a5a', 0.9); line([[x + s * (w / 2 + 8), top + 4], [x, top - rh - 1]], '#f0f0ff', 4); line([[x - s * 2, top - rh + 2], [x + s * 6, top - rh - 9], [x + s * 10, top - rh - 8]], '#4a2c36', 2.4, true); }
}
function longship(x, y, s, dir = 1) {
  g.save(); g.translate(x, y); g.scale(dir * s, s);
  for (let i = 0; i < 6; i++) line([[-14 + rr(-10, 4), 9 + i * 3.5], [10 + rr(-4, 12), 9 + i * 3.5]], alpha('#f0b0a0', 0.4 - i * 0.05), 1.3);
  line([[0, -4], [0, -40]], '#4a3044', 2);
  const sail = () => { g.beginPath(); g.moveTo(-16, -36); g.quadraticCurveTo(0, -39, 16, -36); g.quadraticCurveTo(22, -24, 16, -12); g.quadraticCurveTo(0, -9, -16, -12); g.quadraticCurveTo(-10, -24, -16, -36); };
  sail(); paint('#ead3c8', 0); g.save(); sail(); g.clip(); for (let i = -20; i < 24; i += 11) { g.fillStyle = '#a84858'; g.fillRect(i, -42, 5.5, 36); } g.fillStyle = 'rgba(40,36,100,.28)'; g.fillRect(4, -42, 20, 36); g.restore(); sail(); paint(null, 0.85, 1);
  for (let i = -22; i <= 18; i += 8) line([[i, 1], [i - 6, 12]], '#c89878', 1.2);
  g.beginPath(); g.moveTo(-28, -8); g.quadraticCurveTo(-24, 6, -12, 7); g.lineTo(14, 7); g.quadraticCurveTo(27, 5, 29, -10); g.quadraticCurveTo(29, -18, 35, -16); g.quadraticCurveTo(31, -23, 26, -17); g.quadraticCurveTo(23, -6, 16, -3); g.quadraticCurveTo(0, 1, -18, -3); g.quadraticCurveTo(-23, -5, -28, -8); paint(vgrad(-10, 8, '#8d5648', '#48283c'), 0.9, 1.1);
  line([[-20, 1], [20, 1]], '#d8a078', 1);
  for (let i = -15; i <= 15; i += 7.5) E(i, -1, 3.4, 3.4, i % 2 ? '#d9a35c' : '#5a7a9a', 0.85, 0.9);
  g.restore(); glow(x + 30 * dir * s, y - 14 * s, 18 * s, '#ffc766', 0.7); E(x + 30 * dir * s, y - 14 * s, 2, 2, '#ffe9a8');
}
function rack(x, y) {
  shadow(x, y, 20, 4);
  for (const dx of [-15, 15]) line([[x + dx - 4, y], [x + dx, y - 17], [x + dx + 4, y]], '#553848', 1.8);
  line([[x - 18, y - 16], [x + 18, y - 16]], '#6b4650', 2);
  for (let i = -12; i <= 12; i += 6) { E(x + i, y - 10.5, 1.8, 5, '#c7a08c', 0.7, 0.7); P([[x + i - 2.3, y - 4], [x + i + 2.3, y - 4], [x + i, y - 7]], '#c7a08c', 0.6, 0.6); }
}
function aurora() {
  glow(280, -30, 440, '#141a52', 0.7, 0.55, 'source-over');
  g.save(); g.globalCompositeOperation = 'screen'; g.filter = 'blur(2.5px)';
  for (const [y0, col, a, ph] of [[78, '#60ffb8', 1, 0], [112, '#58e8e8', 0.7, 2], [52, '#70c0ff', 0.6, 4]]) for (let x = 0; x < 600; x += 3.5) {
    const y = y0 + Math.sin(x / 75 + ph) * 24 + Math.sin(x / 31 + ph) * 8, h = 38 + 56 * noise(x / 22, ph), f = Math.sin(clamp(x / 600) * Math.PI) * (0.45 + 0.8 * noise(x / 9, ph + 4));
    const gr = g.createLinearGradient(0, y - h, 0, y + 10); gr.addColorStop(0, alpha(col, 0)); gr.addColorStop(0.82, alpha(col, clamp(a * f))); gr.addColorStop(1, alpha(col, 0));
    g.strokeStyle = gr; g.lineWidth = 4.5; g.beginPath(); g.moveTo(x, y + 10); g.lineTo(x + 6, y - h); g.stroke();
  }
  g.restore();
}
function massif(base, pts, c0, c1) { // ridge [x, height] with shoulders
  const top = pts.map(([x, h]) => [x, base - h]); const all = [[pts[0][0], base + 8], ...top, [pts[pts.length - 1][0], base + 8]];
  P(all, vgrad(base - 240, base, c0, c1), 0.6, 1.1);
  g.save(); poly(all); g.clip();
  for (let i = 1; i < top.length - 1; i++) { const [x, y] = top[i]; if (!(y < top[i - 1][1] && y < top[i + 1][1])) continue;
    const h = base - y, L = top[i - 1], R = top[i + 1];
    P([[x, y], [x + 8, y + h * 0.3], [x - 4, y + h * 0.55], [x + 22, base + 8], [x - 120, base + 8], L], alpha('#f4c4b8', 0.42), 0);
    P([[x, y], R, [x + 90, base + 8], [x + 22, base + 8], [x - 4, y + h * 0.55], [x + 8, y + h * 0.3]], alpha('#1c3468', 0.3), 0);
    const cap = Math.min(0.5, 0.2 + h / 700);
    const at2 = (Q, t) => [lerp(x, Q[0], t), lerp(y, Q[1], t)];
    const l1 = at2(L, 0.85), r1 = at2(R, 0.8);
    P([[x, y - 1], r1, [r1[0] - 10, r1[1] + h * 0.05], [x + h * 0.16, y + h * cap * 1.25], [x + h * 0.09, y + h * cap * 0.7], [x + h * 0.02, y + h * cap * 1.5], [x - h * 0.05, y + h * cap * 0.8], [x - h * 0.15, y + h * cap * 1.15], [x - h * 0.17, y + h * cap * 0.65], [l1[0] + 6, l1[1] + h * 0.1], l1], hgrad(x - h * 0.4, x + h * 0.4, '#fdf0ec', '#a8bce0'), 0);
    for (let k = 0; k < 7; k++) { const sx = x + rr(-h * 0.35, h * 0.35), sy = y + h * rr(0.4, 0.75); line([[sx, sy], [sx + (sx < x ? -1 : 1) * rr(8, 22), sy + rr(18, 44)]], alpha(rnd() < 0.5 ? '#e8ecfa' : '#22386c', 0.35), rr(1, 3)); }
  }
  g.restore(); P(all, null, 0.55, 1);
}
function frost() {
  faded(() => massif(350, [[-60, 90], [10, 150], [45, 135], [78, 178], [120, 120], [150, 132], [200, 60], [240, 20], [262, 0]], '#7c98c0', '#4c6c98'), 296, 356);
  faded(() => massif(352, [[318, 0], [330, 14], [360, 70], [395, 105], [420, 92], [470, 150], [495, 138], [540, 92], [575, 104], [625, 45], [690, 0]], '#7c98c0', '#4c6c98'), 292, 354, 560, 668);
  faded(() => massif(362, [[-60, 40], [0, 78], [40, 52], [90, 96], [150, 48], [215, 74], [285, 0]], '#8ca4c8', '#54749c'), 322, 368);
  faded(() => massif(368, [[318, 0], [368, 52], [410, 40], [455, 70], [520, 30], [560, 52], [640, 0]], '#8ca4c8', '#54749c'), 326, 372, 560, 640);
  for (const [x, y, r] of [[575, 344, 60], [625, 350, 56], [668, 354, 40], [535, 352, 50]]) glow(x, y, r, '#8cb4cc', 0.6, 0.32, 'source-over');
  // snow skirt hiding mountain feet
  for (let x = -20; x < 670; x += 11) if (x < 262 || x > 340) glow(x, 348 + rr(-6, 10) + Math.max(0, x - 600) * 0.3, rr(24, 46), '#cdd4f2', 0.8, 0.5, 'source-over');
  for (let i = 0; i < 70; i++) { const x = rr(0, 590), y = rr(362, 478), w = rr(14, 40); if (landF(x, y) < 20) continue; g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w * 0.2, y - w * 0.3, x + w, y); g.quadraticCurveTo(x, y - 2, x - w, y); g.fillStyle = 'rgba(250,240,250,.6)'; g.fill(); line([[x - w * 0.6, y + 2], [x + w, y + 1.5]], 'rgba(110,120,190,.35)', 2); }
  glow(250, 420, 260, '#60f0c0', 0.22, 0.4);
  river([[292, 296], [312, 324], [298, 354], [272, 386], [302, 420], [272, 458], [205, 490], [120, 500], [40, 510], [-40, 505]], 44, 0.01, 1.4);
  for (const [x, y, r, a] of [[292, 298, 46, 0.95], [278, 312, 30, 0.7], [320, 306, 34, 0.7], [300, 326, 28, 0.35]]) glow(x, y, r, '#b4c4e0', a, 0.55, 'source-over');
  for (const trail of [[[60, 440], [130, 425], [190, 438], [250, 428]], [[325, 430], [390, 418], [450, 440], [532, 446]]])
    for (let i = 0; i + 1 < trail.length; i++) for (let t = 0; t < 1; t += 0.09) { const x = lerp(trail[i][0], trail[i + 1][0], t), y = lerp(trail[i][1], trail[i + 1][1], t); E(x + rr(-2, 2), y + rr(-2, 2), rr(3, 5.5), rr(1.6, 2.6), alpha('#7c80b0', 0.4)); }
  const sp = [[20, 372, 44], [42, 382, 34], [8, 400, 30], [200, 372, 30], [222, 364, 38], [341, 366, 34], [358, 377, 46], [500, 375, 40], [522, 368, 30], [548, 392, 48], [570, 402, 34], [590, 428, 42], [30, 470, 36], [52, 480, 26], [345, 465, 30], [468, 478, 34], [490, 490, 46], [182, 392, 26], [612, 448, 30], [14, 500, 40]];
  for (const [x, y, h] of sp) at(y, () => spruce(x, y, h));
  const hs = [[75, 416, 56], [142, 397, 40], [212, 420, 46], [112, 462, 82, '#6c7c5c'], [198, 462, 36], [382, 406, 64], [458, 398, 42, '#6c7c5c'], [522, 440, 66], [424, 466, 48], [350, 434, 36]];
  hs.forEach(([x, y, w, roof], i) => at(y, () => i % 4 === 1 ? gableHall(x, y, w * 0.8) : longhouse(x, y, w, { roof, hall: w > 60 })));
  at(452, () => rack(38, 450)); at(470, () => rack(388, 470));
  at(446, () => { person(232, 446, '#b0525a', 1, '#3b3560'); person(243, 447, '#4f7a96', 0.75); });
  at(455, () => { person(482, 446, '#8a6aa8'); glow(482, 440, 20, '#ffc766', 0.5); });
  at(410, () => { // campfire circle
    const x = 262, y = 0; });
  at(474, () => { P([[176, 466], [188, 463], [210, 484], [199, 489]], '#8c5c50', 0.9); for (let i = 1; i < 6; i++) line([[176 + i * 4.6, 466 + i * 4.4], [188 + i * 4.4, 463 + i * 4.2]], alpha(INK, 0.5), 0.9); glow(209, 478, 18, '#ffc766', 0.9); line([[209, 486], [209, 478]], '#4a3044', 1.5); E(209, 477, 2.2, 2.6, '#ffe9a0', 0.7); });
  at(402, () => longship(293, 408, 0.72, 1)); at(484, () => longship(240, 482, 0.95, -1));
  at(550, () => { for (const [x, y, r] of [[68, 505, 8], [36, 516, 5], [225, 484, 5]]) P([[x - r * 1.6, y], [x - r, y - r * 0.8], [x + r * 0.6, y - r], [x + r * 1.7, y - 1], [x + r, y + r * 0.5], [x - r, y + r * 0.4]], '#dfe2fa', 0.45, 1); });
  flush();
  for (const [x, y] of [[286, 436], [240, 474], [296, 392]]) reflect(x, y, '#ffc08a', 5, 5);
}
function skyIsland(cx, cy, w, depth) {
  glow(cx, cy + depth + 14, w * 0.8, '#d8b8e0', 0.35, 0.4);
  const under = [[cx - w / 2, cy], [cx - w * 0.43, cy + depth * 0.35], [cx - w * 0.25, cy + depth * 0.55], [cx - w * 0.16, cy + depth * 0.85], [cx - w * 0.02, cy + depth * 1.12], [cx + w * 0.1, cy + depth * 0.72], [cx + w * 0.24, cy + depth * 0.66], [cx + w * 0.33, cy + depth * 0.35], [cx + w / 2, cy]];
  P(under, hgrad(cx - w / 2, cx + w / 2, '#c08a84', '#4a3c6c'), 0.85, 1.2);
  g.save(); poly(under); g.clip();
  for (let i = 0; i < w * 0.8; i++) { const x = cx + rr(-w / 2, w / 2), y = cy + rr(4, depth); line([[x, y], [x + rr(-3, 3), y + rr(6, 16)]], alpha(rnd() < 0.5 ? '#33285a' : '#f0c0a8', 0.4), rr(1, 2.4)); }
  g.restore();
  const top = []; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, k = 1 + rr(-0.05, 0.05); top.push([cx + Math.cos(a) * w / 2 * k, cy + Math.sin(a) * w * 0.13 * k]); }
  g.save(); g.translate(0, 5); S(top, '#4d7a62', 0.7, 1); g.restore();
  S(top, hgrad(cx - w / 2, cx + w / 2, '#b4bc74', '#517e70'), 0.7, 1);
  dabs(() => smooth(top), cx - w / 2, cy - w * 0.13, cx + w / 2, cy + w * 0.13, w * 1.3, ['#d8d488', '#3f6c68', '#94ac68'], 0.6, 4, 1.2, -1.5, 0.5);
  for (let x = cx - w * 0.45; x < cx + w * 0.45; x += 11) line([[x, cy + w * 0.11], [x + rr(-2, 2), cy + w * 0.11 + rr(7, 17)]], alpha('#5c8a68', 0.9), 1.5, true);
}
function ropeBridge(x0, y0, x1, y1, sag = 16) {
  const q = (t, o) => [lerp(x0, x1, t), lerp(y0, y1, t) + Math.sin(t * Math.PI) * sag + o];
  const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 7);
  for (let i = 0; i <= n; i++) { const t = i / n; line([q(t, -9), q(t, 0)], '#5c3e52', 0.9); line([q(t, 1), [q(t, 1)[0] + 5, q(t, 1)[1] + 1]], '#d0a078', 3); }
  for (const o of [-9, 2]) { const pts = []; for (let i = 0; i <= 12; i++) pts.push(q(i / 12, o)); line(pts, '#4c3248', 1.4, true); }
  for (const t of [0.25, 0.75]) { const p = q(t, -5); emit(p[0], p[1], 2.3, '#ffd070'); glow(p[0], p[1], 11, '#ffc766', 0.6); }
}
function waterfall(x, y, len, w) {
  for (let i = 0; i < w * 2.6; i++) { const dx = rr(-w / 2, w / 2), s = rr(0, 0.25); const gr = vgrad(y, y + len, alpha('#e8f4ff', 0.85), alpha('#b8d0f8', 0)); line([[x + dx * 0.7, y + s * len], [x + dx * 1.25 + rr(-2, 2), y + len * rr(0.6, 1)]], gr, rr(0.8, 2)); }
  E(x, y, w * 0.65, 2.6, '#dcecfa'); glow(x, y + len * 0.9, w * 2.6, '#e0d8f8', 0.55, 0.6);
}
function windmill(x, y, s, ang) {
  shadow(x, y, 15 * s, 4 * s);
  P([[x - 11 * s, y], [x - 7 * s, y - 34 * s], [x + 7 * s, y - 34 * s], [x + 11 * s, y]], hgrad(x - 11 * s, x + 11 * s, '#f0cdbc', '#77689a'), 0.85);
  for (let i = 8; i < 32; i += 7) line([[x - 9 * s, y - i * s], [x + 9 * s, y - i * s]], alpha(INK, 0.2), 0.8);
  P([[x - 10 * s, y - 33 * s], [x, y - 46 * s], [x + 10 * s, y - 33 * s]], '#8a4a66', 0.9);
  door(x, y, 7 * s, 11 * s); windowLit(x, y - 21 * s, 5 * s, 6 * s);
  for (let k = 0; k < 4; k++) {
    g.save(); g.translate(x, y - 33 * s); g.rotate(ang + k * TAU / 4);
    line([[0, 0], [31 * s, 0]], '#4c3248', 2);
    P([[8 * s, 1], [30 * s, 1], [30 * s, 9 * s], [8 * s, 7 * s]], '#f0ddd0', 0.85, 0.9);
    for (let i = 12; i < 30; i += 5) line([[i * s, 1], [i * s, 8 * s]], alpha('#4c3248', 0.6), 0.8);
    g.restore();
  }
  E(x, y - 33 * s, 2.6, 2.6, '#e8b870', 0.9);
}
function balloon(x, y, s) {
  glow(x, y + 14 * s, 50 * s, '#ffb861', 0.45);
  const env = () => { g.beginPath(); g.moveTo(x - 5 * s, y + 18 * s); g.bezierCurveTo(x - 30 * s, y - 2 * s, x - 24 * s, y - 34 * s, x, y - 34 * s); g.bezierCurveTo(x + 24 * s, y - 34 * s, x + 30 * s, y - 2 * s, x + 5 * s, y + 18 * s); g.closePath(); };
  env(); paint(hgrad(x - 24 * s, x + 24 * s, '#f4b088', '#8a4a80'), 0);
  g.save(); env(); g.clip(); for (const k of [-0.75, -0.25, 0.3]) { g.beginPath(); g.moveTo(x, y - 34 * s); g.bezierCurveTo(x + k * 34 * s, y - 26 * s, x + k * 34 * s, y, x + k * 6 * s, y + 18 * s); g.lineTo(x + (k + 0.25) * 6 * s, y + 18 * s); g.bezierCurveTo(x + (k + 0.25) * 34 * s, y, x + (k + 0.25) * 34 * s, y - 26 * s, x, y - 34 * s); g.fillStyle = 'rgba(255,238,200,.75)'; g.fill(); } g.restore();
  env(); paint(null, 0.85);
  line([[x - 5 * s, y + 18 * s], [x - 4 * s, y + 27 * s]], INK, 0.8); line([[x + 5 * s, y + 18 * s], [x + 4 * s, y + 27 * s]], INK, 0.8);
  E(x, y + 21 * s, 2.2 * s, 3.5 * s, '#ffe59a'); glow(x, y + 20 * s, 17 * s, '#ffc766', 0.8);
  P([[x - 5 * s, y + 27 * s], [x + 5 * s, y + 27 * s], [x + 4 * s, y + 35 * s], [x - 4 * s, y + 35 * s]], '#8a5a48', 0.9);
}
function airship(x, y) {
  for (let i = 0; i < 5; i++) line([[x - 80 - i * 14, y - 4 + i * 5], [x - 58 - i * 6, y - 4 + i * 5]], alpha('#f0e0f4', 0.45), 1.3);
  P([[x - 38, y - 3], [x - 62, y - 24], [x - 50, y - 1]], '#a85870', 0.9); P([[x - 38, y + 5], [x - 61, y + 20], [x - 47, y + 2]], '#8a4868', 0.9);
  const body = () => { g.beginPath(); g.ellipse(x, y, 52, 22, 0, 0, TAU); };
  body(); paint(vgrad(y - 22, y + 22, '#f4d0b0', '#7a5a8e'), 0);
  g.save(); body(); g.clip(); for (const k of [-34, -12, 12, 34]) { g.beginPath(); g.ellipse(x + k, y, 6 + Math.abs(k) * 0.1, 26, 0, 0, TAU); paint(null, 0.35, 1); } g.fillStyle = '#a85870'; g.fillRect(x - 60, y - 3, 120, 6); g.restore(); body(); paint(null, 0.85);
  for (const d of [-16, 0, 16]) line([[x + d, y + 19], [x + d * 0.7, y + 30]], INK, 0.8);
  S([[x - 18, y + 29], [x + 19, y + 29], [x + 14, y + 39], [x - 12, y + 39]], '#70465a', 0.9);
  for (const d of [-9, -1, 7]) windowLit(x + d, y + 33, 4, 4);
  E(x + 22, y + 34, 2, 7, '#c8b8d8', 0.6, 0.6);
}
function cloud(x, y, w) {
  const bumps = [[-0.36, 0, 0.18], [-0.17, -0.09, 0.22], [0.07, -0.12, 0.26], [0.3, -0.03, 0.2], [0.44, 0.02, 0.12], [0, 0.02, 0.24]];
  for (const [bx, by, br] of bumps) { const gr = vgrad(y + by * w - br * w, y + by * w + br * w * 0.8, alpha(x < 850 ? '#ffe2d0' : '#dccbee', 0.92), alpha('#7f78b0', 0)); E(x + bx * w, y + by * w, br * w, br * w * 0.62, gr); }
}
function cloudrest() {
  cloud(720, 120, 130); cloud(1170, 300, 170); cloud(770, 330, 190); cloud(1330, 95, 110);
  // west isle, windmill
  skyIsland(800, 215, 190, 70); windmill(738, 208, 1.05, 0.4);
  house(808, 215, { w: 36, h: 18, rh: 18, wall: '#e3c6b8', roof: '#8c4f6e' }); house(862, 224, { w: 30, h: 16, rh: 17, front: true, roof: '#4f6a94' });
  roundTree(778, 196, 10, '#5f9270'); roundTree(880, 209, 8, '#5f9270'); person(836, 232, '#c07050');
  // centre isle, highest
  skyIsland(990, 135, 180, 68);
  roundTree(926, 130, 12, '#6b9c6c'); house(958, 137, { w: 34, h: 19, rh: 19, front: true, roof: '#a0586a' }); house(1008, 130, { w: 42, h: 20, rh: 20, roof: '#4f6a94', dormer: true, chx: -0.3 }); roundTree(1052, 138, 11, '#c88aa0'); house(1002, 154, { w: 26, h: 13, rh: 13, roof: '#8c4f6e', chimney: false });
  waterfall(938, 150, 110, 12);
  // east isle
  skyIsland(1145, 248, 170, 62);
  windmill(1203, 240, 0.85, 0.9); house(1110, 245, { w: 36, h: 18, rh: 17, roof: '#4f6a94' }); house(1157, 254, { w: 30, h: 16, rh: 18, front: true, roof: '#a0586a' }); roundTree(1186, 263, 9, '#5f9270'); person(1133, 261, '#5a70a0');
  waterfall(1108, 268, 92, 9);
  ropeBridge(886, 211, 1072, 244, 26); ropeBridge(846, 200, 912, 142, 6); for (const [px, py] of [[886, 211], [1070, 247], [846, 200], [912, 142], [1072, 244]]) line([[px, py + 3], [px, py - 13]], '#4c3248', 3);
  waterfall(770, 236, 105, 14);
  skyIsland(668, 265, 62, 30); spruce(660, 266, 26, 0.3); spruce(682, 268, 19, 0.3);
  cloud(960, 325, 150); cloud(862, 290, 90);
  airship(1262, 62); balloon(690, 110, 1.05); balloon(1290, 215, 0.6);
  bird(875, 75, 0.9); bird(896, 63, 0.6); bird(1112, 62, 0.7);
}
function dome(x, y, r, o = {}) {
  E(x + r * 0.25, y, r * 1.2, r * 0.26, 'rgba(50,12,50,.5)');
  const p = () => { g.beginPath(); g.moveTo(x - r, y - 3); g.arc(x, y - 3, r, Math.PI, 0); g.quadraticCurveTo(x, y + r * 0.22, x - r, y - 3); };
  p(); paint(hgrad(x - r, x + r, '#f4ecf4', '#54608c'), 0.9);
  g.save(); p(); g.clip(); for (const k of [0.34, 0.72]) { g.beginPath(); g.ellipse(x, y - 3, r * k, r, 0, Math.PI, 0); paint(null, 0.4, 0.8); } for (const k of [0.45, 0.78]) { g.beginPath(); g.ellipse(x, y - 3 - r * k, r * Math.sqrt(1 - k * k), r * 0.12, 0, 0, Math.PI); paint(null, 0.4, 0.8); } g.restore();
  g.beginPath(); g.moveTo(x - r - 2, y - 3); g.quadraticCurveTo(x, y + r * 0.3, x + r + 2, y - 3); g.strokeStyle = '#8c84ac'; g.lineWidth = 3.5; g.stroke();
  for (const t of r > 14 ? [-0.55, -0.1, 0.4] : [0]) windowLit(x + t * r, y - r * 0.3 - 1, r * 0.2, r * 0.24, '#ffd890', true);
  if (o.ant) { line([[x, y - r - 3], [x, y - r - 17]], '#d8d4ec', 1.3); E(x, y - r - 18, 2, 2, '#ff8a80'); glow(x, y - r - 18, 11, '#ff6a6a', 0.9); }
}
function solar(x, y, n) { for (let i = 0; i < n; i++) { const px = x + i * 17; line([[px + 6, y], [px + 6, y - 6]], '#ccc4e0', 1.2); const q = [[px - 1, y - 5], [px + 12, y - 5], [px + 16, y - 15], [px + 3, y - 15]]; P(q, '#31407e', 0.9); for (const t of [0.33, 0.66]) line([[lerp(px - 1, px + 12, t), y - 5], [lerp(px + 3, px + 16, t), y - 15]], alpha('#9ec0ff', 0.8), 0.7); line([[px + 1, y - 10], [px + 14, y - 10]], alpha('#9ec0ff', 0.8), 0.7); } }
function astronaut(x, y, s = 1) {
  shadow(x, y, 6 * s, 1.6 * s);
  line([[x - 2 * s, y - 6 * s], [x - 3 * s, y]], '#e8e4f4', 3 * s); line([[x + 2 * s, y - 6 * s], [x + 3 * s, y]], '#e8e4f4', 3 * s);
  P([[x + 2 * s, y - 14 * s], [x + 7 * s, y - 13 * s], [x + 7 * s, y - 6 * s], [x + 2 * s, y - 5 * s]], '#a8a0c4', 0.85, 0.8);
  S([[x - 4.5 * s, y - 13 * s], [x + 4.5 * s, y - 13 * s], [x + 4 * s, y - 5 * s], [x - 4 * s, y - 5 * s]], '#efeaf8', 0.85, 0.9);
  line([[x - 4 * s, y - 12 * s], [x - 8 * s, y - 15 * s]], '#efeaf8', 2.6 * s);
  E(x, y - 17 * s, 4.8 * s, 4.8 * s, '#f6f2ff', 0.9, 0.9); E(x - 0.8 * s, y - 17 * s, 3 * s, 2.7 * s, '#41508e', 0.8, 0.7); E(x - 2 * s, y - 18 * s, 1, 1, '#ffe0a0');
}
function rover(x, y) {
  shadow(x, y, 26, 5, 0.4);
  for (const d of [-17, 0, 17]) { E(x + d, y - 5, 6.2, 6.2, '#3a3054', 0.9); E(x + d, y - 5, 2.4, 2.4, '#b8b0d0'); }
  S([[x - 23, y - 11], [x + 24, y - 11], [x + 21, y - 19], [x - 20, y - 19]], '#e8dcea', 0.9);
  P([[x + 2, y - 19], [x + 7, y - 29], [x + 18, y - 29], [x + 21, y - 19]], '#d8cce4', 0.9); windowLit(x + 12, y - 24, 9, 6);
  P([[x - 19, y - 19], [x - 17, y - 25], [x - 3, y - 25], [x - 2, y - 19]], '#c87858', 0.9);
  line([[x - 14, y - 25], [x - 16, y - 36]], '#e0d8ec', 1.2); E(x - 16, y - 37, 3.5, 2, '#e0d8ec', 0.8, 0.7);
  glow(x + 30, y - 9, 26, '#fff0c0', 0.6, 0.5); E(x + 23, y - 14, 2, 2, '#fff4c0');
}
function redDust() {
  const cx = 1655, cy = 264, R = 140;
  glow(cx, cy, R * 1.6, '#ff8a60', 0.42);
  const disc = () => { g.beginPath(); g.arc(cx, cy, R, 0, TAU); };
  disc(); const gr = g.createRadialGradient(cx - R * 0.5, cy - R * 0.65, 8, cx - R * 0.1, cy - R * 0.2, R * 1.25); gr.addColorStop(0, '#f6a878'); gr.addColorStop(0.4, '#c8604c'); gr.addColorStop(1, '#4c1c48'); g.fillStyle = gr; g.fill();
  g.save(); disc(); g.clip();
  // latitude bands of a tilted globe
  for (let k = 0; k < 9; k++) { g.beginPath(); g.ellipse(cx, cy - R * 0.62 + k * 30, R * (0.72 + 0.34 * Math.sin((k + 1) / 10 * Math.PI)), 22 + k * 4, -0.08, 0.05, Math.PI - 0.05); g.strokeStyle = alpha(k % 2 ? '#7c2c48' : '#f4a878', k % 3 ? 0.22 : 0.42); g.lineWidth = 3 + (k * 7) % 11; g.stroke(); }
  for (let i = 0; i < 900; i++) { const a = rr(0, TAU), d = Math.sqrt(rnd()), x = cx + Math.cos(a) * d * R, y = cy + Math.sin(a) * d * R; E(x, y, rr(1, 5), rr(0.6, 2) * (1 - d * 0.6), alpha(pick(['#ffc098', '#7c2848', '#d87058']), rr(0.15, 0.45)), 0, 1, a + Math.PI / 2); }
  // craters, foreshortened toward the limb
  for (const [a, d, r] of [[2.5, 0.62, 24], [3.5, 0.8, 18], [1.4, 0.45, 28], [0.7, 0.75, 20], [2.0, 0.86, 17], [0.1, 0.5, 15], [1.0, 0.92, 22], [4.1, 0.88, 13], [5.6, 0.86, 14], [3.0, 0.3, 9]]) {
    const x = cx + Math.cos(a) * d * R, y = cy + Math.sin(a) * d * R, sq = Math.sqrt(1 - d * d) * 0.9 + 0.1;
    g.save(); g.translate(x, y); g.rotate(a); g.scale(sq, 1);
    E(0, 0, r, r, '#e89068', 0.4); E(1.5, 1.5, r * 0.8, r * 0.8, '#6c2448'); E(r * 0.2, r * 0.2, r * 0.55, r * 0.55, '#944050'); g.restore();
  }
  const tube = (a, b, c) => { for (const [col, w] of [[INK, 9], ['#a8a4c8', 7], ['#f4eefa', 2]]) line([a, c, b], col, w, true); };
  tube([cx - 58, cy - 108], [cx + 6, cy - 100], [cx - 28, cy - 92]); tube([cx + 6, cy - 100], [cx + 66, cy - 102], [cx + 36, cy - 86]); tube([cx - 58, cy - 108], [cx - 70, cy - 62], [cx - 84, cy - 86]);
  line([[cx - 110, cy - 30], [cx - 50, cy - 52], [cx + 4, cy - 40], [cx + 60, cy - 58], [cx + 112, cy - 46]], alpha('#f8b890', 0.8), 6, true);
  g.restore();
  // base standing on the upper curve
  const onRim = (deg, sink, f) => { const a = deg * Math.PI / 180; g.save(); g.translate(cx + Math.cos(a) * (R - sink), cy + Math.sin(a) * (R - sink)); g.rotate((a + Math.PI / 2) * 0.9); f(); g.restore(); };
  onRim(-123, 3, () => dome(0, 0, 17)); onRim(-58, 2, () => dome(0, 0, 14, { ant: true })); onRim(-92, 4, () => dome(0, 0, 26, { ant: true }));
  onRim(-140, 2, () => { line([[0, 0], [0, -20]], '#d8d4ec', 2); g.beginPath(); g.ellipse(-2, -23, 13, 6, -0.6, 0, Math.PI); paint('#e8e4f4', 0.9); line([[-2, -23], [-9, -32]], '#d8d4ec', 1); E(-9, -32, 1.6, 1.6, '#ffd070'); });
  onRim(-38, 3, () => { line([[0, 0], [0, -30]], '#c8c4e0', 2); line([[-7, -20], [7, -20]], '#c8c4e0', 1.4); E(0, -32, 2.2, 2.2, '#70f0e0'); glow(0, -32, 14, '#70f0e0', 0.9); });
  dome(cx - 58, cy - 104, 19); dome(cx + 6, cy - 96, 22); dome(cx + 66, cy - 98, 17); dome(cx - 72, cy - 58, 14); dome(cx + 36, cy - 118, 10);
  solar(cx + 24, cy - 14, 4); solar(cx + 12, cy + 4, 5); solar(cx + 30, cy + 22, 3);
  rover(cx - 58, cy - 10); astronaut(cx - 20, cy - 56, 1.05); astronaut(cx + 100, cy - 52, 0.9); astronaut(cx - 96, cy - 22, 0.9);
  const rx = cx - 20, ry = cy + 52; E(rx, ry, 26, 7, '#8a7aa0', 0.8);
  P([[rx - 8, ry - 12], [rx - 16, ry], [rx - 7, ry - 2]], '#c85860', 0.9); P([[rx + 8, ry - 12], [rx + 16, ry], [rx + 7, ry - 2]], '#a04660', 0.9);
  S([[rx - 8, ry - 3], [rx - 8, ry - 26], [rx, ry - 42], [rx + 8, ry - 26], [rx + 8, ry - 3]], '#eee6f6', 0.9); windowLit(rx, ry - 24, 6, 6, '#ffd890', true);
  // terminator
  g.save(); disc(); g.clip(); const sh = g.createLinearGradient(cx - R * 0.6, cy - R * 0.7, cx + R * 0.75, cy + R * 0.85); sh.addColorStop(0.38, 'rgba(24,10,52,0)'); sh.addColorStop(0.66, 'rgba(24,10,52,.7)'); sh.addColorStop(1, 'rgba(14,8,40,.95)'); g.fillStyle = sh; g.fillRect(cx - R, cy - R, R * 2, R * 2); g.restore();
  g.beginPath(); g.arc(cx, cy, R - 1, Math.PI * 0.82, Math.PI * 1.6); g.strokeStyle = 'rgba(255,205,170,.9)'; g.lineWidth = 2.5; g.stroke();
}
