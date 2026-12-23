// ---- Wildwood depth, the night grade and the reef town
function bush(x, y, r) {
  E(x, y, r * 1.3, r * 0.3, 'rgba(10,20,50,.4)');
  for (const [dx, dy, q] of [[-0.7, -0.3, 0.6], [0.7, -0.3, 0.58], [0, -0.55, 0.75], [-0.2, -0.15, 0.55], [0.35, -0.2, 0.55]]) E(x + dx * r, y + dy * r, q * r, q * r * 0.8, dy < -0.4 ? '#3f7c64' : '#2e625c', 0.55, 0.9);
  for (let i = 0; i < r * 3; i++) { const a = rr(0, TAU), d = Math.sqrt(rnd()), px = x + Math.cos(a) * d * r * 1.2, py = y - r * 0.45 + Math.sin(a) * d * r * 0.6; E(px, py, 2.6, 1.3, py < y - r * 0.55 ? '#78ac74' : '#1f4c54', 0, 1, rr(-0.9, 0.9)); }
}
function wildDepth() {
  for (let row = 0; row < 4; row++) {
    for (let x = 1300 + row * 13 + Math.max(0, 2 - row) * 22; x < 1940; x += rr(24, 42)) {
      const y = 752 + row * 30 + rr(-9, 9) + Math.max(0, 1420 - x) * 0.25, r = rr(17, 26) + row * 2, c = ['#52789c', '#426c92', '#345e86', '#2a5078'][row];
      line([[x, y + r * 0.5], [x + rr(-2, 2), y + r + 6]], '#2c2c4c', 3.5);
      const pts = []; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, q = i % 2 ? 1.14 : 0.9; pts.push([x + Math.cos(a) * r * q, y + Math.sin(a) * r * q * 0.92]); }
      S(pts, vgrad(y - r, y + r, mix(c, '#a8d0c0', 0.3), mix(c, '#101c44', 0.45)), 0.4, 0.9);
      for (let i = 0; i < r * 1.6; i++) E(x + rr(-r, r) * 0.75, y + rr(-r, r * 0.4) * 0.75, 2.4, 1.3, alpha(mix(c, rnd() < 0.5 ? '#c0e0b0' : '#0c1c40', 0.5), 0.75), 0, 1, rr(-0.8, 0.8));
    }
    for (let x = 1330; x < 1940; x += 60) glow(x, 790 + row * 30, 62, '#8cc8d0', 0.16, 0.3);
  }
}
function seaLife() {
  const wx = 1420, wy = 388; for (const [dx, dy, l] of [[-17, 5, 9], [15, 4, 11], [-4, 9, 13], [20, 10, 6], [-24, 11, 5]]) line([[wx + dx - l, wy + dy], [wx + dx, wy + dy - 2], [wx + dx + l, wy + dy]], alpha('#d8f0f8', 0.65), 1.5, true); g.beginPath(); g.moveTo(wx - 5, wy + 3); g.quadraticCurveTo(wx - 3, wy - 14, wx - 24, wy - 24); g.quadraticCurveTo(wx - 8, wy - 28, wx, wy - 18); g.quadraticCurveTo(wx + 8, wy - 28, wx + 24, wy - 24); g.quadraticCurveTo(wx + 3, wy - 14, wx + 5, wy + 3); g.closePath(); paint('#34548c', 0.9);
  boat(905, 336, 0.6, '#4c4474', '#f4d0c0'); boat(1240, 332, 0.5, '#5c4068', '#f0c8a0'); boat(704, 360, 0.5, '#4c4474', '#e8c8d8');
}
function nightfall() {
  const before = g.getImageData(0, 0, W, H).data;
  const off = document.createElement('canvas'); off.width = W; off.height = H; const o = off.getContext('2d');
  const base = o.createLinearGradient(0, 0, W, 0); base.addColorStop(0, '#aac8d2'); base.addColorStop(0.4, '#84acc4'); base.addColorStop(1, '#7096b4'); o.fillStyle = base; o.fillRect(0, 0, W, H);
  const lift = (x, y, rx, ry, col, a) => { o.save(); o.translate(x, y); o.scale(1, ry / rx); const gr = o.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, alpha(col, a)); gr.addColorStop(0.55, alpha(col, a * 0.7)); gr.addColorStop(1, alpha(col, 0)); o.fillStyle = gr; o.beginPath(); o.arc(0, 0, rx, 0, TAU); o.fill(); o.restore(); };
  // towns keep their warmth; open land falls quiet
  lift(930, 850, 330, 190, '#ffd8b0', 0.92); lift(925, 540, 250, 150, '#ffd0a0', 0.7); lift(250, 610, 260, 120, '#ffc4a0', 0.65); lift(240, 420, 280, 110, '#d8e0ff', 0.6); lift(1590, 578, 340, 160, '#ffd0b0', 0.95); lift(990, 190, 330, 160, '#ffd8c0', 0.75); lift(1600, 945, 300, 170, '#d0fff0', 0.85); lift(1735, 965, 110, 80, '#e8fff0', 0.8); lift(1505, 900, 110, 80, '#e8fff0', 0.8);
  lift(100, 40, 700, 280, '#d0f0f0', 0.5);
  g.save(); g.globalCompositeOperation = 'multiply'; g.drawImage(off, 0, 0); g.restore();
  // big soft pools of lamp light on the ground
  for (const [x, y, r, a] of [[930, 850, 260, 0.34], [925, 550, 220, 0.26], [240, 620, 230, 0.24], [240, 430, 220, 0.14], [1590, 595, 280, 0.36], [1420, 560, 130, 0.3], [1800, 590, 130, 0.32], [1620, 520, 150, 0.22], [120, 440, 140, 0.34], [430, 440, 160, 0.34]]) glow(x, y, r, '#ff9838', a, 0.45);
  const vis = lights.filter(([x, y, w, h]) => { if (x < 0 || y < 0 || x >= W - 4 || y >= H - 4) return false; const i = (Math.round(y - h / 4) * W + Math.round(x + w / 4)) * 4; return before[i] > 205 && before[i + 2] < 225; });
  for (const [x, y, w, h, col, kind] of vis) glow(x, y + (kind === 'orb' ? 16 : h * 1.7), Math.max(w, h) * (kind === 'orb' ? 3.4 : 4.2), '#ffa040', 0.4, 0.38);
  for (const [x, y, w, h, col, kind] of vis) {
    glow(x, y, Math.max(w, h) * 2.2, col, 0.5);
    if (kind === 'orb') E(x, y, w / 2, h / 2, mix(col, '#fff4c0', 0.45), 0.5, 0.7);
    else { g.beginPath(); if (kind) { g.moveTo(x - w / 2, y + h / 2); g.lineTo(x - w / 2, y - h / 2 + w / 2); g.arc(x, y - h / 2 + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w / 2, y + h / 2); g.closePath(); } else g.rect(x - w / 2, y - h / 2, w, h);
      paint(vgrad(y - h / 2, y + h / 2, '#fff6c8', '#ffb850'), 0.8, 0.9); if (w > 3.6) line([[x, y - h / 2 + 1], [x, y + h / 2]], 'rgba(122,74,58,.8)', 0.8); }
  }
  // the oasis pool keeps its turquoise; fires in the Frostfjord yard and the desert camp
  glow(1600, 585, 115, '#30e0d0', 0.5, 0.42);
  for (const [x, y] of [[324, 462], [1833, 633]]) { glow(x, y, 95, '#ff8830', 0.75, 0.45); glow(x, y - 8, 26, '#ffc060', 0.95); S([[x - 6, y], [x - 4, y - 11], [x - 1, y - 6], [x + 2, y - 17], [x + 7, y]], '#ffa030', 0); E(x + 1, y - 4, 2.6, 4, '#fff4b0'); line([[x - 9, y + 2], [x + 9, y - 1]], '#3c2430', 3); line([[x - 9, y - 1], [x + 9, y + 2]], '#3c2430', 3); }
  resident(307, 468, '#8c4c60'); resident(342, 466, '#3c6480', 0.85);
  for (const [x, y] of [[75, 420], [112, 466], [212, 424], [198, 466], [382, 410], [522, 444], [424, 470], [458, 402]]) glow(x, y + 3, 40, '#ff9838', 0.6, 0.4);
  // lamplight lying on the water, the harbour first
  const wet = (x, y) => y > 352 && landF(x, y) < -6 && !(Math.hypot((x - 325) / 345, (y - 940) / 200) < 1.05);
  const streak = (x, y0, n, w, a, col = '#ffc468') => { for (let i = 0; i < n; i++) { const y = y0 + i * 4.6 + rr(-2, 2); if (!wet(x, y) || rnd() < 0.2) continue; const ww = w * rr(0.2, 1.4) * (1 - i / n * 0.3), dx = rr(-6, 6); line([[x + dx - ww, y], [x + dx, y - 1], [x + dx + ww, y]], alpha(col, a * (1 - i / n) * rr(0.6, 1)), rr(1, 2), true); } glow(x, y0 + n * 2, n * 4, col, wet(x, y0 + 8) ? a * 0.35 : 0); };
  for (const [x, y, w] of vis) { if (x < 650 && y > 745) continue; for (let dy = 12; dy < 90; dy += 6) if (wet(x, y + dy)) { streak(x, y + dy + 2, y > 700 ? 14 : 7, y > 700 ? 5 : 4, y > 700 ? 0.6 : 0.6); break; } }
  for (const [x, y, n] of [[945, 900, 22], [985, 905, 30], [1022, 898, 24], [1060, 910, 18], [915, 935, 20]]) streak(x, y, n - 6, 6, 0.55);
  // the lighthouse beam, feathered, sweeping down over the harbour
  g.save(); g.globalCompositeOperation = 'screen'; g.filter = 'blur(9px)'; const lx = 1195, ly = 819;
  for (const [k, al] of [[1, 0.3], [0.45, 0.28]]) { const gr = g.createLinearGradient(lx, ly, 900, 985); gr.addColorStop(0, `rgba(255,232,160,${al * 1.6})`); gr.addColorStop(0.55, `rgba(255,232,160,${al * 0.6})`); gr.addColorStop(1, 'rgba(255,232,160,0)'); g.fillStyle = gr; poly([[lx + 2, ly - 4], [900 + 40 * k, 985 - 76 * k], [900 - 34 * k, 985 + 62 * k], [lx - 3, ly + 5]]); g.fill(); }
  g.restore(); glow(lx, ly, 62, '#ffe0a0', 0.9); E(lx, ly, 6, 8, '#fff8d0');
  // fireflies over the glade
  for (let i = 0; i < 26; i++) { const x = rr(1320, 1900), y = rr(760, 1055), r = rr(0.8, 1.9); glow(x, y, r * 8, '#d8ff70', 0.6); E(x, y, r, r, '#fcffc0'); }
}
// ---- Kelp Hollow: a lamp-lit reef town
function ledge(x, y, w, h) {
  E(x, y + h * 0.9, w * 0.56, h * 0.3, 'rgba(2,14,34,.55)');
  const pts = [[x - w / 2, y], [x - w * 0.3, y - 5], [x + w * 0.1, y - 3], [x + w * 0.38, y - 6], [x + w / 2, y + 1], [x + w * 0.4, y + h * 0.5], [x + w * 0.18, y + h * 0.95], [x - w * 0.12, y + h * 0.75], [x - w * 0.36, y + h * 0.85], [x - w * 0.47, y + h * 0.4]];
  S(pts, vgrad(y - 5, y + h, '#4c8088', '#112c4c'), 0.85, 1.2);
  g.save(); smooth(pts); g.clip(); for (let i = 0; i < w * 0.22; i++) { const px = x + rr(-w / 2, w / 2), py = y + rr(0, h); line([[px, py], [px + rr(-4, 4), py + rr(3, 10)]], alpha(rnd() < 0.5 ? '#88c0b0' : '#06182e', 0.45), rr(1, 2.2)); } g.restore();
  line([[x - w * 0.42, y - 1], [x - w * 0.1, y - 4], [x + w * 0.4, y - 3]], 'rgba(255,200,130,.75)', 2.4, true);
}
function resident(x, y, col, s = 1) { line([[x - 1.5 * s, y - 4 * s], [x - 1.5 * s, y]], '#201c3c', 1.6 * s); line([[x + 1.5 * s, y - 4 * s], [x + 1.5 * s, y]], '#201c3c', 1.6 * s); P([[x - 2.6 * s, y - 11 * s], [x + 2.6 * s, y - 11 * s], [x + 3.4 * s, y - 3 * s], [x - 3.4 * s, y - 3 * s]], col, 0.8, 0.8); E(x, y - 13.8 * s, 2.8 * s, 2.8 * s, '#f0bc98', 0.7, 0.7); E(x, y - 15.6 * s, 2.8 * s, 1.5 * s, '#442838'); }
function room(x0, x1, floor, hgt, kind, wall) { // one lit room
  P([[x0, floor - hgt], [x1, floor - hgt], [x1, floor], [x0, floor]], vgrad(floor - hgt, floor, mix(wall, '#fff0b8', 0.35), mix(wall, '#5c2c40', 0.3)), 0);
  const cx = (x0 + x1) / 2, w = x1 - x0;
  glow(cx, floor - hgt + 4, w * 0.6, '#fff0b0', 0.8); E(cx, floor - hgt + 3, 3, 2.2, '#fffbe0', 0.5, 0.7);
  if (kind === 0) { line([[cx - 7, floor - 8], [cx + 7, floor - 8]], '#6c3c3c', 2.6); line([[cx, floor - 8], [cx, floor]], '#6c3c3c', 2); resident(cx - 10, floor, '#3c7c9c'); resident(cx + 10, floor, '#b0485c', 0.85); }
  else if (kind === 1) { P([[x0 + 4, floor], [x0 + 4, floor - 9], [x0 + 20, floor - 9], [x0 + 20, floor]], '#4c6ca0', 0.8, 0.8); E(x0 + 8, floor - 11, 3.5, 2.5, '#f8ece0', 0.6, 0.7); resident(x1 - 9, floor, '#5c8c58'); }
  else if (kind === 2) { for (let i = 0; i < 3; i++) { line([[x0 + 5, floor - 6 - i * 7], [x0 + 19, floor - 6 - i * 7]], '#6c3c3c', 1.6); for (let k = 0; k < 4; k++) line([[x0 + 7 + k * 3.4, floor - 7 - i * 7], [x0 + 7 + k * 3.4, floor - 11 - i * 7]], pick(['#c85868', '#4c8ca0', '#e8b050']), 2); } resident(cx + 7, floor, '#8c5ca0'); }
  else if ((Math.round(x0) % 3) === 0) { for (const d of [-8, 2, 10]) { const hh = 9 + (d + 8) % 7; P([[cx + d - 3, floor], [cx + d - 4, floor - 5], [cx + d + 4, floor - 5], [cx + d + 3, floor]], '#a85848', 0.7, 0.7); for (const q of [-4, 0, 4]) line([[cx + d, floor - 5], [cx + d + q, floor - hh - Math.abs(q) * 0.3]], '#3c9460', 1.8, true); E(cx + d, floor - hh - 1, 1.8, 1.8, '#ff98a0'); } resident(x0 + 6, floor, '#d89040', 0.9); }
  else if ((Math.round(x0) % 3) === 1) { P([[x0 + 5, floor], [x0 + 5, floor - 22], [x0 + 17, floor - 22], [x0 + 17, floor]], '#5c88a0', 0.8, 0.8); line([[x0 + 5, floor - 11], [x0 + 17, floor - 11]], '#2c3c60', 1.2); line([[x0 + 5, floor - 22], [x0 + 17, floor - 22]], '#f0d0b0', 2); resident(cx + 6, floor, '#c86850'); E(x1 - 8, floor - hgt * 0.55, 4.5, 4.5, '#70d0e0', 0.8, 1); }
  else { E(cx - 6, floor - 7, 8, 3, '#8c4c50', 0.8, 0.8); line([[cx - 6, floor - 6], [cx - 6, floor]], '#6c3c3c', 2); resident(cx - 17, floor, '#c09040', 0.8); resident(cx + 6, floor, '#4c7490'); resident(cx + 15, floor, '#a05080', 0.75); }
}
function glassHome(path, box, floors, ribs) {
  const [x0, y0, x1, y1] = box, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = x1 - x0, h = y1 - y0;
  glow(cx, cy, w * 0.85, '#ffb860', 0.5, h / w + 0.15);
  path(); paint('#1c5c70', 0);
  g.save(); path(); g.clip();
  const fh = h / floors;
  for (let f = 0; f < floors; f++) {
    const floor = y1 - f * fh - 6, n = Math.max(1, Math.round(w / 48));
    for (let i = 0; i < n; i++) { room(x0 + i * w / n, x0 + (i + 1) * w / n, floor, fh - 5, (i + f * 2 + Math.round(x0)) % 4, ['#f0b068', '#e8986c', '#f0c478'][(i + f) % 3]); if (i) line([[x0 + i * w / n, floor], [x0 + i * w / n, floor - fh + 5]], '#4c3850', 2.4); }
    P([[x0, floor], [x1, floor], [x1, floor + 5], [x0, floor + 5]], '#46586c', 0.8, 1);
  }
  g.fillStyle = hgrad(x0, x1, 'rgba(160,255,240,.2)', 'rgba(20,60,110,.35)'); g.fillRect(x0, y0, w, h + 8);
  for (const k of ribs) { g.beginPath(); g.ellipse(cx, cy + h * 0.5, Math.abs(k) * w / 2, h, 0, Math.PI, 0); g.strokeStyle = 'rgba(190,250,250,.4)'; g.lineWidth = 1.4; g.stroke(); }
  g.restore();
  path(); g.strokeStyle = 'rgba(10,30,60,.9)'; g.lineWidth = 4.5; g.stroke(); path(); g.strokeStyle = '#a8f4ec'; g.lineWidth = 2; g.stroke();
  g.beginPath(); g.ellipse(cx - w * 0.08, cy, w * 0.33, h * 0.37, 0, Math.PI * 1.08, Math.PI * 1.4); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3; g.lineCap = 'round'; g.stroke();
}
function collar(x, y, w) { P([[x - w / 2, y - 4], [x + w / 2, y - 4], [x + w / 2 - 4, y + 5], [x - w / 2 + 4, y + 5]], hgrad(x - w / 2, x + w / 2, '#9cb0b8', '#34486c'), 0.9); for (let i = x - w / 2 + 6; i < x + w / 2 - 3; i += 9) E(i, y, 1.4, 1.4, '#fff0a0'); }
const domeP = (x, y, r, k = 1) => () => { g.beginPath(); g.moveTo(x - r, y); g.bezierCurveTo(x - r, y - r * 1.33 * k, x + r, y - r * 1.33 * k, x + r, y); g.closePath(); };
function dome3(x, y, r, floors = 1, k = 1) { glassHome(domeP(x, y, r, k), [x - r, y - r * k, x + r, y], floors, [0.45, 0.82]); collar(x, y, r * 2 + 8); }
function capsule(x, y, w, h) { const l = x - w / 2, r = x + w / 2, t = y - h; const p = () => { g.beginPath(); g.moveTo(l + h / 2, t); g.lineTo(r - h / 2, t); g.arc(r - h / 2, t + h / 2, h / 2, -Math.PI / 2, Math.PI / 2); g.lineTo(l + h / 2, y); g.arc(l + h / 2, t + h / 2, h / 2, Math.PI / 2, Math.PI * 1.5); g.closePath(); }; glassHome(p, [l, t, r, y], 1, [0.3, 0.62]); collar(x - w * 0.27, y, 22); collar(x + w * 0.27, y, 22); E(x, t - 2, 9, 4, '#8ca4b0', 0.9); }
function pod(x, y, r, stalk) { line([[x, y + r], [x + 3, y + r + stalk]], '#1c3c5c', 5); line([[x, y + r], [x + 3, y + r + stalk]], '#7ca4ac', 2.5); const p = () => { g.beginPath(); g.ellipse(x, y, r, r * 0.92, 0, 0, TAU); }; glassHome(p, [x - r, y - r, x + r, y + r * 0.8], 1, [0.6]); }
function tube2(a, c1, c2, b) {
  const p = () => { g.beginPath(); g.moveTo(...a); g.bezierCurveTo(...c1, ...c2, ...b); g.lineCap = 'round'; };
  for (const [col, w] of [['rgba(6,26,50,.95)', 13], ['#4c9ca8', 9.5], ['rgba(255,208,130,.75)', 4]]) { p(); g.strokeStyle = col; g.lineWidth = w; g.stroke(); }
  for (let i = 1; i < 8; i++) { const t = i / 8, u = 1 - t, q = (j) => u * u * u * a[j] + 3 * u * u * t * c1[j] + 3 * u * t * t * c2[j] + t * t * t * b[j]; E(q(0), q(1), 3, 6, null, 0.8, 1.6, Math.atan2(b[1] - a[1], b[0] - a[0]) * 0.5); }
}
function sub(x, y) {
  g.save(); g.globalCompositeOperation = 'screen'; g.filter = 'blur(5px)'; const gr = g.createLinearGradient(x - 30, y, x - 150, y + 40); gr.addColorStop(0, 'rgba(255,240,170,.75)'); gr.addColorStop(1, 'rgba(255,240,170,0)'); g.fillStyle = gr; poly([[x - 28, y - 3], [x - 150, y + 14], [x - 138, y + 66], [x - 28, y + 5]]); g.fill(); g.restore();
  S([[x + 24, y], [x + 40, y - 13], [x + 38, y + 1], [x + 41, y + 13]], '#c87838', 0.9);
  E(x, y, 32, 17, vgrad(y - 17, y + 17, '#ffd060', '#a85c38'), 0.95, 1.4);
  P([[x - 8, y - 15], [x - 5, y - 27], [x + 10, y - 27], [x + 13, y - 15]], '#e8a840', 0.9); line([[x + 3, y - 27], [x + 3, y - 36], [x - 4, y - 36]], '#b8c8d0', 2.4);
  for (const [dx, r] of [[-17, 7], [0, 5.5], [15, 5]]) { E(x + dx, y - 1, r + 1.6, r + 1.6, '#8c5838', 0.9); E(x + dx, y - 1, r, r, '#c8f4f0'); }
  resident(x - 17, y + 9, '#3c6c9c', 0.65); E(x + 44, y - 4, 2.5, 2.5, null, 0.6); E(x + 54, y - 12, 1.8, 1.8, null, 0.6); glow(x - 30, y, 22, '#fff0a0', 0.9);
}
function kelp() {
  const pts = []; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, c = Math.cos(a), s = Math.sin(a); let k = 1.3; const at0 = () => [325 + c * 345 * k, 940 + s * 200 * k]; while (k > 0.5 && landF(...at0()) > -5) k -= 0.015; const p = at0(); pts.push([Math.max(-30, p[0]), Math.min(1110, p[1])]); }
  g.save(); smooth(pts); g.clip();
  const gr = g.createRadialGradient(320, 930, 30, 325, 940, 370); gr.addColorStop(0, '#17606c'); gr.addColorStop(0.6, '#104458'); gr.addColorStop(1, '#1a5866'); g.fillStyle = gr; g.fillRect(-40, 710, 760, 400);
  for (const x of [90, 220, 390, 500]) { const sh = g.createLinearGradient(x, 745, x + 60, 1050); sh.addColorStop(0, 'rgba(170,240,220,.2)'); sh.addColorStop(1, 'rgba(170,240,220,0)'); g.fillStyle = sh; g.filter = 'blur(12px)'; poly([[x, 740], [x + 30, 740], [x + 110, 1080], [x + 30, 1080]]); g.fill(); g.filter = 'none'; }
  // far reef silhouettes
  for (let x = 0; x < 660; x += 22) { const y = 800 + rr(-14, 18) + Math.pow((x - 320) / 320, 2) * 60; S([[x - 26, y + 30], [x - 12, y - rr(4, 22)], [x + 6, y - rr(0, 30)], [x + 28, y + 30]], 'rgba(8,40,62,.5)', 0); if (rnd() < 0.5) kelpPlant(x, y + 8, rr(30, 55), '#1c5c64'); }
  for (let i = 0; i < 240; i++) { const x = rr(0, 660), y = rr(770, 1085); line([[x, y], [x + rr(6, 14), y + rr(-4, 2)], [x + rr(18, 30), y]], 'rgba(140,230,220,.12)', 1.4, true); }
  for (const [x, y, h] of [[34, 1010, 190], [62, 960, 130], [608, 1010, 170], [640, 960, 120], [335, 880, 90], [195, 960, 100], [500, 955, 120]]) kelpPlant(x, y, h, '#3c8c64');
  // rock ledges at three depths
  ledge(178, 838, 120, 38); ledge(318, 850, 80, 34); ledge(548, 912, 96, 44); ledge(455, 912, 190, 56); ledge(195, 928, 210, 52); ledge(112, 1012, 140, 60); ledge(380, 1012, 180, 58); ledge(560, 1000, 90, 50);
  for (const [x, y, r] of [[196, 932, 120], [455, 920, 110], [108, 1014, 80], [385, 1016, 100], [178, 842, 60], [318, 852, 45], [552, 908, 50], [562, 1002, 50]]) glow(x, y, r, '#ffac50', 0.42, 0.34);
  tube2([178, 826], [230, 790], [260, 850], [296, 826]); tube2([340, 826], [385, 810], [390, 880], [410, 885]); tube2([265, 895], [300, 940], [345, 860], [385, 890]); tube2([150, 920], [100, 930], [70, 960], [100, 990]); tube2([140, 1005], [220, 1070], [260, 930], [335, 990]); tube2([500, 890], [560, 850], [520, 940], [548, 900]); tube2([470, 900], [520, 940], [430, 950], [430, 985]); tube2([435, 1000], [490, 1040], [520, 960], [556, 980]);
  pod(150, 808, 23, 14); pod(196, 815, 17, 10); pod(318, 820, 27, 6);
  dome3(455, 908, 68, 2, 0.92); dome3(455, 846, 36, 1, 1); pod(455, 796, 13, 8);
  capsule(196, 922, 172, 52); pod(548, 882, 27, 8);
  dome3(108, 1006, 54, 2, 1.1); capsule(385, 1008, 128, 46); dome3(562, 996, 31, 1);
  for (const [x, y, s, t, c] of [[252, 838, 1, 0, '#e87890'], [125, 842, 0.8, 1, '#c880d0'], [358, 852, 0.9, 3, '#f0a060'], [284, 930, 1.3, 1, '#e86c80'], [526, 918, 1.1, 2, '#f0b050'], [368, 916, 0.9, 0, '#e890b0'], [42, 1030, 1.4, 0, '#f07870'], [178, 1018, 1.3, 2, '#a878d8'], [218, 1036, 1.5, 1, '#f09060'], [292, 1044, 1.2, 3, '#e87898'], [472, 1040, 1.5, 0, '#f0b868'], [524, 1052, 1.2, 1, '#c878c8'], [590, 1040, 1.3, 2, '#e86870'], [330, 1066, 1.4, 1, '#f0d070'], [130, 1055, 1.2, 0, '#e870a0'], [420, 1062, 1.1, 3, '#78c8b0']]) { coral(x, y, s, c, t); glow(x, y - 8, 30 * s, '#ffb070', 0.22, 0.7); }
  sub(566, 808);
  turtle(268, 990, 0.95);
  for (const [x, y, n, f, c] of [[238, 776, 7, 1, '#ffc060'], [362, 760, 5, -1, '#f08898'], [30, 900, 4, 1, '#c8e0ff'], [200, 966, 3, -1, '#ffd878'], [505, 955, 5, -1, '#90e0d0']]) for (let i = 0; i < n; i++) fish(x + i * 16 + rr(-4, 4), y + rr(-10, 10), rr(0.6, 0.9), f, c);
  for (const [x, y, r] of [[60, 840, 11], [600, 885, 9], [315, 935, 7]]) { glow(x, y, r * 3.5, '#d8b0ff', 0.7); g.beginPath(); g.arc(x, y, r, Math.PI, 0); g.quadraticCurveTo(x, y + r * 0.4, x - r, y); paint('rgba(230,190,255,.85)', 0.5, 0.9); for (let k = -2; k <= 2; k++) line([[x + k * r * 0.35, y + 2], [x + k * r * 0.35 + 3, y + r], [x + k * r * 0.4 - 2, y + r * 2.2]], 'rgba(230,190,255,.8)', 1, true); }
  for (const [x, y, h] of [[14, 1100, 150], [75, 1105, 90], [255, 1105, 74], [458, 1108, 64], [628, 1100, 140], [575, 1105, 80]]) kelpPlant(x, y, h, '#54a468');
  for (let i = 0; i < 90; i++) { const x = rr(20, 640), y = rr(755, 1070); E(x, y, rr(1, 2.6), rr(1, 2.6), null, 0); g.strokeStyle = 'rgba(200,250,255,.5)'; g.lineWidth = 0.8; g.stroke(); }
  g.restore();
  smooth(pts); g.strokeStyle = 'rgba(150,226,230,.55)'; g.lineWidth = 2.6; g.stroke();
}
function skyLife() {
  for (let i = 0; i < 420; i++) { const x = W * (1 - Math.pow(rnd(), 1.7) * 0.85), y = Math.pow(rnd(), 1.3) * 250; if (Math.hypot(x - 1655, y - 244) < 138 || (x > 640 && x < 1300 && y > 80) || y > 240) continue; const a = clamp((x - 400) / 900) * (1 - y / 400); E(x, y, rr(0.5, 1.4), rr(0.5, 1.4), alpha('#fff4dc', a * rr(0.5, 1))); if (rnd() < 0.04) { line([[x - 5, y], [x + 5, y]], alpha('#fff4dc', a * 0.7), 0.7); line([[x, y - 5], [x, y + 5]], alpha('#fff4dc', a * 0.7), 0.7); } }
  glow(1455, 120, 70, '#d8f0ff', 0.55); E(1455, 120, 17, 17, '#f4ecd8'); E(1461, 115, 4, 4, 'rgba(150,160,190,.55)'); E(1449, 126, 3, 3, 'rgba(150,160,190,.5)');
  line([[1810, 60], [1884, 94]], hgrad(1810, 1884, 'rgba(255,255,255,0)', '#fff4d8'), 2);
  for (const [x, y, s] of [[668, 318, 0.9], [640, 270, 0.6], [690, 236, 0.45], [1335, 330, 0.8], [1380, 280, 0.55], [1318, 246, 0.4], [455, 120, 0.4], [1178, 395, 0.55]]) { glow(x, y, 28 * s, '#ffb060', 0.9); S([[x - 5 * s, y - 7 * s], [x + 5 * s, y - 7 * s], [x + 3.5 * s, y + 7 * s], [x - 3.5 * s, y + 7 * s]], '#ffc878', 0.5, 0.8); }
  const v = g.createRadialGradient(930, 640, 480, 960, 560, 1180); v.addColorStop(0, 'rgba(4,16,40,0)'); v.addColorStop(1, 'rgba(4,16,40,.42)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
}
