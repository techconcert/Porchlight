// ---- sky, sea and the single continent, painted per pixel
const HOR = 270;
function sky() {
  const gr = g.createLinearGradient(0, 0, W, 0);
  [[0, '#f6c6a4'], [0.2, '#d9a9b4'], [0.42, '#9c8cbc'], [0.62, '#655f9e'], [0.82, '#3b3a78'], [1, '#282a62']].forEach(([s, c]) => gr.addColorStop(s, c));
  g.fillStyle = gr; g.fillRect(0, 0, W, HOR + 10);
  const v = g.createLinearGradient(0, 0, 0, HOR);
  v.addColorStop(0, 'rgba(38,36,96,.55)'); v.addColorStop(0.55, 'rgba(80,60,130,.12)'); v.addColorStop(1, 'rgba(255,205,165,.38)');
  g.fillStyle = v; g.fillRect(0, 0, W, HOR + 10);
  glow(40, HOR, 420, '#ffd9a0', 0.75, 0.55);
  glow(1560, 190, 340, '#7a4aa8', 0.45);
  for (let i = 0; i < 520; i++) {
    const x = W * (1 - Math.pow(rnd(), 1.9) * 0.82), y = Math.pow(rnd(), 1.25) * (HOR - 8), a = clamp((x - 500) / 1100) * (1 - y / HOR * 0.6);
    E(x, y, rr(0.5, 1.5), rr(0.5, 1.5), alpha('#fff4dc', a * rr(0.4, 1)));
    if (rnd() < 0.045 && x > 900) { line([[x - 5, y], [x + 5, y]], alpha('#fff4dc', a * 0.7), 0.7); line([[x, y - 5], [x, y + 5]], alpha('#fff4dc', a * 0.7), 0.7); glow(x, y, 9, '#ffffff', a * 0.5); }
  }
  // thin painted cloud streaks
  for (let i = 0; i < 46; i++) { const x = rr(0, 1300), y = rr(40, 250); glow(x, y, rr(50, 150), x < 600 ? '#ffd2b8' : '#b9a0d8', rr(0.12, 0.3), rr(0.07, 0.13)); }
}
// coast: smooth union of ellipses, warped by noise. >0 is land
const blobs = [
  [150, 430, 300, 150], [420, 420, 200, 115], [330, 600, 340, 175], [620, 530, 240, 160], [920, 540, 330, 175], [1250, 560, 270, 160], [1590, 575, 370, 170], [1880, 540, 200, 180],
  [1620, 880, 360, 205], [1870, 960, 260, 210], [1330, 830, 200, 140], [920, 700, 300, 90], [300, 885, 330, 140], [150, 1000, 260, 130], [500, 790, 150, 120], [1160, 700, 200, 110],
];
const holes = [[960, 925, 300, 185], [345, 1035, 150, 112], [40, 760, 190, 56], [-20, 505, 110, 36], [415, 748, 120, 26], [680, 1085, 110, 120], [1205, 1090, 110, 100]]; // kelp lagoon, bay cove
function landF(x, y) {
  const soft = (a, b) => noise(a, b) * 0.72 + noise(a * 2.3, b * 2.3) * 0.28;
  const wx = x + (soft(x / 70, y / 70) - 0.5) * 66, wy = y + (soft(x / 70 + 9, y / 70 + 3) - 0.5) * 66;
  let d = -9;
  for (const [cx, cy, rx, ry] of blobs) d = Math.max(d, (1 - Math.hypot((wx - cx) / rx, (wy - cy) / ry)) * Math.min(rx, ry));
  for (const [cx, cy, rx, ry] of holes) d = Math.min(d, (Math.hypot((wx - cx) / rx, (wy - cy) / ry) - 1) * Math.min(rx, ry));
  if (y < 345) d = Math.min(d, y - 300 + (fbm(x / 40, 5) - 0.5) * 30 - (x > 640 ? Math.min(60, (x - 640) * 0.5) : 0));
  return d; // approx pixels
}
const zones = [ // x, y, rx, ry, colour
  [230, 400, 340, 140, '#c3cdf0'], [330, 610, 300, 150, '#5f9a84'], [900, 540, 320, 180, '#86a866'], [1570, 570, 330, 160, '#f6c684'], [1850, 520, 250, 180, '#eab47c'],
  [320, 900, 330, 160, '#6c9f7e'], [1620, 900, 380, 200, '#356f70'], [960, 730, 330, 90, '#8fa872'], [620, 470, 130, 90, '#8f9cb8'], [1250, 760, 160, 100, '#6c9a70'],
];
function ground() {
  const off = document.createElement('canvas'); off.width = W; off.height = H;
  const o = off.getContext('2d'), img = o.createImageData(W, H), D = img.data;
  const zc = zones.map((z) => rgb(z[4]));
  const sea = [[HOR, '#d8a9ae'], [HOR + 60, '#8791bb'], [500, '#4f7fae'], [780, '#3c6e9e'], [1080, '#31548a']].map(([y, c]) => [y, rgb(c)]);
  for (let y = HOR; y < H; y++) {
    let k = 0; while (k < sea.length - 2 && y > sea[k + 1][0]) k++;
    const t = clamp((y - sea[k][0]) / (sea[k + 1][0] - sea[k][0]));
    for (let x = 0; x < W; x++) {
      const d = landF(x, y), n = fbm(x / 34, y / 34), fine = noise(x / 3.2, y / 3.2) - 0.5;
      let col = [0, 1, 2].map((i) => lerp(sea[k][1][i], sea[k + 1][1][i], t));
      const warm = clamp(1 - x / 900) * clamp(1 - (y - HOR) / 520);
      col = [col[0] + warm * 55, col[1] + warm * 14, col[2] - warm * 14];
      const east = clamp((x - 1100) / 800); col = [col[0] - east * 8, col[1] - east * 14, col[2] - east * 2];
      // shallows
      const sh = clamp(1 + d / 55); if (d <= 0) col = col.map((c, i) => lerp(c, [104, 178, 188][i] + (fine * 10), sh * sh * 0.75));
      const sw = fbm(x / 90, y / 14); col = col.map((c) => c + (sw - 0.5) * 22);
      if (d <= 0 && d > -7 && n > 0.36) col = col.map((c, i) => lerp(c, [226, 226, 240][i], (1 + d / 7) * 0.75));
      if (d <= -14 && d > -18 && n > 0.55) col = col.map((c, i) => lerp(c, [180, 208, 226][i], 0.45));
      if (d > 0) {
        const wx = x + (fbm(x / 55 + 2, y / 55) - 0.5) * 130, wy = y + (fbm(x / 55, y / 55 + 7) - 0.5) * 130;
        let acc = [0, 0, 0], tw = 0;
        zones.forEach((z, j) => { const q = Math.hypot((wx - z[0]) / z[2], (wy - z[1]) / z[3]); const w = Math.pow(Math.max(0.0001, 1.45 - q), 5) + 1e-7; tw += w; for (let i = 0; i < 3; i++) acc[i] += zc[j][i] * w; });
        let lc = acc.map((c) => c / tw + (n - 0.5) * 30 + fine * 9);
        const snowy = lc[2] > 200;
        const sandy = lc[0] > 190 && lc[2] < 170; lc = lc.map((c, i) => c * (sandy ? [0.95, 0.89, 0.86] : snowy ? [0.9, 0.92, 1] : [0.74, 0.78, 0.94])[i]);
        const beach = snowy ? 5 : 11;
        if (d < beach) lc = (snowy ? [226, 228, 248] : [222, 180, 156]).map((c) => c + fine * 14);
        if (d < 3) lc = lc.map((c) => c * lerp(0.7, 1, clamp(d - 1.8)));
        col = d < 1.6 ? col.map((c, i) => lerp(c, lc[i], clamp(d / 1.6))) : lc;
      }
      const p = (y * W + x) * 4; D[p] = col[0]; D[p + 1] = col[1]; D[p + 2] = col[2]; D[p + 3] = y < HOR + 14 && d <= 0 ? clamp((y - HOR) / 14) * 255 : 255;
    }
  }
  o.putImageData(img, 0, 0);
  // cliffs under south shores
  const cl = document.createElement('canvas'); cl.width = W; cl.height = H; const q = cl.getContext('2d'), ci = q.createImageData(W, H);
  for (let x = 0; x < W; x++) for (let y = HOR + 40; y < H - 20; y++) {
    if (landF(x, y) > 0 && landF(x, y + 3) <= 0) {
      const hgt = 8 + noise(x / 26, y / 60) * 9 + noise(x / 9, y / 20) * 3;
      for (let k = 2; k < hgt; k++) { const p = ((y + k) * W + x) * 4; const s = noise(x / 4, (y + k) / 9); const c = x < 560 && y < 520 ? [150, 156, 190] : (() => { const face = noise(x / 11, 3) - 0.5, band = (k % 6 < 1.2 ? -16 : 0) + face * 52 + (k < 4 ? 30 : 0); return [136 - k * 2.2 + s * 18 + band, 104 - k * 1.6 + s * 14 + band * 0.9, 120 + s * 10 + band * 0.6]; })(); ci.data[p] = c[0]; ci.data[p + 1] = c[1]; ci.data[p + 2] = c[2]; ci.data[p + 3] = k > hgt - 2 ? 150 : 255; }
    }
  }
  q.putImageData(ci, 0, 0); o.drawImage(cl, 0, 0);
  g.drawImage(off, 0, 0);
  for (let x = 4; x < W; x += 9) for (let y = HOR + 60; y < H - 30; y++) if (landF(x, y) > 0 && landF(x, y + 3) <= 0) {
    const base = y + 8 + noise(x / 26, y / 60) * 9 + noise(x / 9, y / 20) * 3;
    line([[x - rr(3, 8), base + rr(0, 3)], [x + rr(3, 8), base + rr(0, 3)]], alpha('#e4eefc', rr(0.45, 0.8)), 1.8);
    if (rnd() < 0.16) { const r = rr(3, 7); S([[x - r, base + 2], [x - r * 0.5, base - r * 0.8], [x + r * 0.6, base - r * 0.6], [x + r, base + 2]], hgrad(x - r, x + r, '#c0a0a8', '#4c446c'), 0.7, 0.9); }
  }
  // warm light spilling from each town onto land and water
  for (const [x, y, r, c, a] of [[250, 450, 250, '#ffb060', 0.4], [300, 625, 280, '#ff7a50', 0.42], [935, 565, 300, '#ffc060', 0.42], [1590, 590, 300, '#ffbc68', 0.3], [280, 880, 260, '#ffb468', 0.44], [960, 925, 270, '#40e8f0', 0.25]]) glow(x, y, r, c, a, 0.55, 'soft-light'), glow(x, y, r * 0.85, c, a * 0.45, 0.5);
  // water strokes, grass tufts, flowers
  for (let i = 0; i < 2600; i++) { const x = rr(0, W), y = HOR + 20 + Math.pow(rnd(), 0.9) * (H - HOR - 20); if (landF(x, y) < -10) { const l = rr(5, 17) * (0.5 + (y - HOR) / 900); line([[x - l, y], [x, y - 1.6], [x + l, y]], alpha(rnd() < 0.62 ? (x < 700 && y < 620 ? '#ffd4b8' : '#a9d4e4') : '#24407a', rr(0.18, 0.42)), 1.2, true); } }
  for (let i = 0; i < 5200; i++) {
    const x = rr(0, W), y = rr(HOR + 30, H); if (landF(x, y) < 14) continue;
    const px = g.getImageData(x, y, 1, 1).data, base = '#' + [px[0], px[1], px[2]].map((v) => v.toString(16).padStart(2, '0')).join('');
    if (px[2] > 200) { line([[x - 4, y], [x + 4, y - 0.5]], alpha(rnd() < 0.5 ? '#f4e4ee' : '#98a6da', 0.6), 1.4); continue; }
    if (px[0] > 190 && px[1] < 200) { line([[x - 5, y], [x, y - 1.5], [x + 5, y]], alpha(rnd() < 0.5 ? '#ffdcae' : '#b57c74', 0.45), 1, true); continue; }
    const c = mix(base, rnd() < 0.5 ? '#f0e0a0' : '#1d3a58', 0.35);
    line([[x - 2.5, y - 3], [x, y], [x, y - 4.5], [x, y], [x + 2.8, y - 2.8]], alpha(c, 0.75), 1);
    if (rnd() < 0.035) for (let k = 0; k < 5; k++) E(x + rr(-7, 7), y + rr(-4, 4), 1.3, 1.1, alpha(pick(['#ffd9e4', '#ffe39a', '#c8b8ff']), 0.9));
  }
}
function path(pts, w = 7, col = '#d3a98e') { line(pts, alpha('#4a3458', 0.3), w + 2.5, true); line(pts, col, w, true); line(pts, alpha('#f2d2b4', 0.55), w * 0.35, true); }
function river(pts, w, w0 = 0.35, w1 = 1.35) {
  const s = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < 14; k++) { const t = k / 14; s.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); } }
  s.push(pts[pts.length - 1]);
  const bank = (extra, k = 1) => { const L = [], R = []; s.forEach((p, i) => { const q = s[Math.min(s.length - 1, i + 1)], o = s[Math.max(0, i - 1)], a = Math.atan2(q[1] - o[1], q[0] - o[0]) + Math.PI / 2, h = (w / 2) * lerp(w0, w1, i / s.length) * k * (0.75 + fbm(i / 9, w) * 0.55) + extra; L.push([p[0] + Math.cos(a) * h, p[1] + Math.sin(a) * h]); R.push([p[0] - Math.cos(a) * h, p[1] - Math.sin(a) * h]); }); return L.concat(R.reverse()); };
  P(bank(5), alpha('#d8b4ac', 0.9), 0); P(bank(2), '#54547c', 0); P(bank(0), '#3c789e', 0); P(bank(0, 0.6), '#5a9cb6', 0);
  for (let i = 4; i < s.length - 3; i += 2) { const x = s[i][0] + rr(-w / 4, w / 4), y = s[i][1] + rr(-3, 3); line([[x - rr(2, 6), y], [x + rr(2, 6), y]], alpha(rnd() < 0.3 ? '#ffd8c0' : '#d6ecf2', 0.55), 1); }
}
function reflect(x, y, col = '#ffc766', n = 8, w = 6) { for (let i = 0; i < n; i++) { const ww = w * rr(0.4, 1.2) * (1 - i / n * 0.4); line([[x - ww + rr(-2, 2), y + i * 3.6], [x + ww + rr(-2, 2), y + i * 3.6]], alpha(col, 0.6 * (1 - i / n)), 1.5); } }
