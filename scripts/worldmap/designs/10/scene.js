// ---------- a round coloured-pencil planet holding nine places ----------
const CX = 1000, CY = 500, RX = 650, RY = 345;
const rimY = (x, s = -1) => CY + s * RY * Math.sqrt(Math.max(0, 1 - ((x - CX) / RX) ** 2));
// a world is drawn in its own coordinates, then spread out on the disc: positions stretch, buildings keep their shape
let WT = null;
const W_ = (cx, cy, nx, ny, sx, sy, k = 1) => ({ cx, cy, nx, ny, sx, sy, k });
const TF = { frost: W_(780, 300, 705, 315, 1, 1), hearth: W_(1120, 320, 1140, 308, .97, .98), oasis: W_(1320, 560, 1462, 432, 1.18, .95, 1.06), kelp: W_(962, 575, 965, 512, .8, .8, .8), porch: W_(890, 900, 895, 756, 1.06, .88, .95) };
const MT = (T, x, y) => T ? [T.nx + (x - T.cx) * T.sx, T.ny + (y - T.cy) * T.sy] : [x, y];
function world(T, fn) { g.save(); planet(); g.clip(); g.transform(T.sx, 0, 0, T.sy, T.nx - T.cx * T.sx, T.ny - T.cy * T.sy); WT = T; fn(); WT = null; g.restore(); }
const vn = (() => { const T = []; for (let i = 0; i < 4096; i++) T.push(rnd()); const at2 = (x, y) => T[((x & 63) * 64 + (y & 63))]; return (x, y) => { const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); return (at2(X, Y) * (1 - sx) + at2(X + 1, Y) * sx) * (1 - sy) + (at2(X, Y + 1) * (1 - sx) + at2(X + 1, Y + 1) * sx) * sy; }; })();
const fbm = (x, y) => vn(x, y) * .6 + vn(x * 2.7, y * 2.7) * .28 + vn(x * 7, y * 7) * .12;
const spline = (pts, n = 14) => { const p = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)]; p.push(...bez(b, [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6], [c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6], c, n)); } return p; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const inPlanet = (x, y, k = 1) => ((x - CX) / RX) ** 2 + ((y - CY) / RY) ** 2 < k * k;
const planet = () => path(ell(CX, CY, RX, RY, 260));
// everything stands upright; only a gentle lean towards the upper rim
function leanAt(x, y) { return clamp((x - CX) / RX, -1, 1) * clamp((CY - y) / RY, 0, 1) * .2; }
const Qu = [];
function put(x, y, fn, z) { const T = WT, [X, Y] = MT(T, x, y); Qu.push({ z: z == null ? Y : MT(T, x, z)[1], fn: () => { g.save(); g.translate(X, Y); g.rotate(leanAt(X, Y)); if (T) g.scale(T.k, T.k); g.translate(-x, -y); fn(x, y); g.restore(); } }); }

const LANDS = [
  [700, 260, '#e2ecfa'], [620, 330, '#d8e6f8'], [800, 220, '#d5e4f6'], [580, 250, '#cfdcef'],
  [1130, 230, '#a9bf3e'], [1270, 300, '#c3b93c'], [1100, 370, '#98b83f'], [1000, 200, '#9cbb52'],
  [1420, 330, '#f0c45c'], [1480, 440, '#f4cd68'], [1570, 470, '#e8a94c'], [1380, 500, '#dcc060'],
  [1320, 660, '#1f6b52'], [1460, 640, '#24735a'], [1230, 740, '#35805a'], [1550, 600, '#195a4c'],
  [900, 790, '#86bc50'], [780, 740, '#95c255'], [1040, 780, '#6fae52'],
  [540, 560, '#5cae7e'], [440, 480, '#69b98c'], [620, 700, '#4ea376'], [480, 640, '#58a47c'], [760, 560, '#74b466'],
];
const V3 = (x, y) => { const u = (x - CX) / RX, v = (y - CY) / RY, w = Math.sqrt(Math.max(0, 1 - u * u - v * v)); return [u, v, w]; };
const LV = LANDS.map(([x, y, c]) => [V3(x, y), rgb(c)]);
let groundData;
function groundAt(x, y) { [x, y] = MT(WT, x, y); x = clamp(x, CX - RX + 2, CX + RX - 2); y = clamp(y, rimY(x) + 2, rimY(x, 1) - 2); const i = ((y | 0) * W + (x | 0)) * 4; return hex([groundData[i], groundData[i + 1], groundData[i + 2]]); }
function ground() {
  const off = document.createElement('canvas'); off.width = W; off.height = H; const o = off.getContext('2d'); const im = o.createImageData(W, H);
  for (let y = CY - RY - 1; y < CY + RY + 1; y++) for (let x = CX - RX - 1; x < CX + RX + 1; x++) {
    if (!inPlanet(x, y, 1.004)) continue;
    const wx = x + (fbm(x / 60, y / 60) - .5) * 90, wy = y + (fbm(x / 60 + 31, y / 60 + 7) - .5) * 90, n = V3(wx, wy);
    let r = 0, gg = 0, b = 0, s = 0;
    for (const [v, c] of LV) { const d = 1.0004 - (v[0] * n[0] + v[1] * n[1] + v[2] * n[2]); const k = 1 / (d * d * d * d * d); r += c[0] * k; gg += c[1] * k; b += c[2] * k; s += k; }
    const i = (y * W + x) * 4, nz = (fbm(x / 24, y / 24) - .5) * 30;
    im.data[i] = r / s + nz; im.data[i + 1] = gg / s + nz; im.data[i + 2] = b / s + nz; im.data[i + 3] = 255;
  }
  o.putImageData(im, 0, 0); groundData = im.data;
  g.save(); planet(); g.clip(); g.drawImage(off, 0, 0);
  // coloured-pencil strokes laid along the latitudes of a tilted globe
  const ax = [.34, .84, .42], al = Math.hypot(...ax), A = ax.map(v => v / al);
  const turn = (n, t) => { const c = Math.cos(t), s = Math.sin(t), d = A[0] * n[0] + A[1] * n[1] + A[2] * n[2]; return [n[0] * c + (A[1] * n[2] - A[2] * n[1]) * s + A[0] * d * (1 - c), n[1] * c + (A[2] * n[0] - A[0] * n[2]) * s + A[1] * d * (1 - c), 0]; };
  g.lineCap = 'round';
  for (let i = 0; i < 24000; i++) {
    const x = R(CX - RX, CX + RX), y = R(CY - RY, CY + RY); if (!inPlanet(x, y, .995)) continue;
    const c = groundAt(x, y), n = V3(x, y), L = R(.012, .034), dark = rnd() < .72;
    g.strokeStyle = dark ? dk(c, R(.14, .36)) : lt(c, R(.1, .28)); g.globalAlpha = dark ? R(.3, .7) : R(.3, .55); g.lineWidth = R(.9, 1.6); g.beginPath();
    for (let k = 0; k <= 4; k++) { const m = turn(n, L * k / 4); g[k ? 'lineTo' : 'moveTo'](CX + m[0] * RX, CY + m[1] * RY); }
    g.stroke();
  }
  g.globalAlpha = 1;
  // tufts, snow hollows, sand ripples
  for (let i = 0; i < 1100; i++) { const x = R(CX - RX, CX + RX), y = R(CY - RY, CY + RY); if (!inPlanet(x, y, .97)) continue; const c = groundAt(x, y), [r, gg, b] = rgb(c); if (gg > r + 8) line([[x - 3, y - 3], [x, y + 1], [x, y - 5], [x, y + 1], [x + 3, y - 3]], 1, dk(c, .45), .75); else if (b > r) line(bez([x - 8, y], [x - 3, y - 3], [x + 3, y - 3], [x + 8, y]), 1.1, '#8fa6dc', .8); else line(bez([x - 11, y], [x - 4, y - 4], [x + 4, y + 2], [x + 11, y - 2]), 1.1, dk(c, .3), .65); }
  g.restore();
}
// ----- water: tapering, meandering, banked -----
function ribbon(pts, w0, w1, extra) { const p = spline(pts, 16), L = [], Rr = []; for (let i = 0; i < p.length; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, t = i / (p.length - 1), w = Math.max(.3, (w0 + (w1 - w0) * t) / 2 * (1 + .16 * Math.sin(i * .23) + .1 * Math.sin(i * .57)) + extra * (1 - .75 * t * t)); L.push([p[i][0] + nx * w, p[i][1] + ny * w]); Rr.push([p[i][0] - nx * w, p[i][1] - ny * w]); } return { poly: [...L, ...Rr.reverse()], mid: p }; }
const SEA0 = spline([[716, 560], [748, 488], [818, 452], [880, 420], [962, 436], [1040, 424], [1120, 462], [1196, 520], [1206, 600], [1176, 668], [1108, 712], [1010, 722], [900, 712], [812, 724], [746, 672], [716, 560]]), SEA = SEA0.map(p => MT(TF.kelp, ...p));
const COVE = spline([[736, 772], [790, 748], [880, 752], [968, 746], [1062, 752], [1100, 778], [1062, 812], [990, 826], [900, 818], [810, 830], [748, 806], [736, 772]]).map(p => MT(TF.porch, ...p));
const FJORD = [[890, 462], [850, 420], [812, 396], [850, 352], [808, 310], [770, 270], [792, 222], [772, 178], [792, 140]].map(p => MT(TF.frost, ...p));
const CANAL = [[808, 580], [748, 584], [692, 606], [672, 640], [690, 672], [704, 710], [692, 742], [668, 764], [662, 800], [668, 840]];
const BROOK = [[1128, 596], [1186, 606], [1214, 648], [1196, 694], [1232, 726], [1228, 762], [1262, 790], [1270, 830], [1272, 866]];
const LINK = [[1062, 586], [1052, 614], [1020, 634], [1006, 668]];
function water() {
  g.save(); planet(); g.clip();
  const rivers = [[FJORD, 62, 6], [CANAL, 40, 26], [BROOK, 36, 24], [LINK, 34, 28]];
  const layer = (e, col) => { g.fillStyle = col; for (const [p, a, b] of rivers) { path(ribbon(p, a, b, e).poly); g.fill(); } for (const s of [SEA, COVE]) { path(s); g.fill(); g.strokeStyle = col; g.lineWidth = Math.max(0, e * 2); g.lineJoin = 'round'; if (e > 0) g.stroke(); } };
  layer(13, '#5d5a55'); layer(10, '#f0d596'); layer(3.5, '#f4fdf8'); layer(0, '#47b6c8');
  for (const [p, a, b] of rivers.slice(0, 3)) {
    const { mid } = ribbon(p, a, b, 0);
    path(ribbon(p, a * .55, b * .4, 0).poly); g.fillStyle = '#2b8fb4'; g.fill();
    for (let i = 3; i < mid.length - 6; i += 4) { const [x, y] = mid[i], w = a * (1 - i / mid.length) * .26 + 2; line([[x - w, y + R(-3, 3)], [x + w * R(.2, 1), y + R(-2, 2)]], 1.2, pick(['#dffbff', '#9fe3e8', '#14597f']), .9); }
  }
  // sea depth
  g.save(); path(SEA); g.clip();
  const gr = g.createLinearGradient(0, 390, 0, 634); gr.addColorStop(0, '#5fd0cf'); gr.addColorStop(.3, '#2497b0'); gr.addColorStop(.72, '#17608c'); gr.addColorStop(1, '#123e6c'); g.fillStyle = gr; g.fillRect(690, 360, 540, 300);
  for (let i = 0; i < 3200; i++) { const x = R(760, 1170), y = R(385, 640); g.strokeStyle = rnd() < .5 ? '#0b3563' : '#8fe8e6'; g.globalAlpha = R(.1, .36); g.lineWidth = R(.8, 1.6); g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(8, 20), y - R(1, 6)); g.stroke(); }
  g.globalAlpha = 1; 
  g.restore();
  g.save(); path(COVE); g.clip(); for (let i = 0; i < 360; i++) { const x = R(720, 1120), y = R(615, 695); g.strokeStyle = rnd() < .5 ? '#14597f' : '#bdf1ee'; g.globalAlpha = R(.3, .7); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(7, 16), y); g.stroke(); } g.globalAlpha = 1; g.restore();
  for (let i = 0; i < 26; i++) { const x = R(830, 1100), y = R(406, 424); line(bez([x - 10, y], [x - 4, y - 4], [x + 4, y - 4], [x + 10, y]), 1.6, '#eafffb', .9); }
  g.restore();
}
function road(pts, w = 8) {
  const p = spline(pts, 12), c = groundAt(...pts[pts.length >> 1]), dirt = mix('#efd29a', c, .2);
  g.save(); line(p, w + 2.6, dk(c, .34), .75); line(p, w, dirt, 1); for (let i = 2; i < p.length; i += 2) { g.fillStyle = dk(dirt, .28); g.fillRect(p[i][0] + R(-w / 3, w / 3), p[i][1] + R(-2, 2), 2, 1.5); } g.restore();
}
function square(x, y, rx, ry, col = '#e6cb9a') { P(blob(x, y, rx, ry, .08), col, { w: 1, shade: 0, tex: () => { for (let i = 0; i < rx * 1.4; i++) ink(ell(x + R(-rx, rx), y + R(-ry, ry), R(2.5, 4), R(1.6, 2.6), 7), .7, dk(col, .35)); } }); }
function field(p, col, dir) { p.forEach((a, i) => { const b = p[(i + 1) % p.length]; for (let t = 0; t < 1; t += .14) E(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 4.6, 3.8, '#4f8a38', { w: .7, shade: 0 }); }); P(p, col, { shade: 0, tex: (a, b, c, d) => { for (let t = -200; t < c - a + 100; t += 8) { line([[a + t, b], [a + t + (d - b) * dir, d]], 2.6, dk(col, .3), .85); line([[a + t + 4, b], [a + t + 4 + (d - b) * dir, d]], 1.4, lt(col, .55), .9); } } }); }

// ----- sky -----
function sky() {
  const gr = g.createRadialGradient(CX, CY, 440, CX, CY, 1120);
  gr.addColorStop(0, '#3f9aa6'); gr.addColorStop(.16, '#1f6482'); gr.addColorStop(.45, '#133a63'); gr.addColorStop(1, '#0b1236');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  glow(230, 920, 620, '196,70,130', .34); glow(1700, 930, 600, '230,130,70', .2); glow(260, 330, 420, '90,190,200', .2);
  // pencil strokes eddying round the little world
  const eddies = [[300, 130, 1], [1500, 640, -1], [560, 960, -1], [1420, 90, 1], [110, 760, 1], [1800, 840, 1], [700, 60, -1], [70, 330, 1], [430, 760, -1], [120, 80, -1], [1560, 420, 1], [1850, 560, -1]];
  const flow = (x, y) => { let a = Math.atan2(y - CY, x - CX) + Math.PI / 2 + (fbm(x / 170 + 9, y / 170) - .5) * 2.6, vx = Math.cos(a), vy = Math.sin(a); for (const [X, Y, d] of eddies) { const q = Math.hypot(x - X, y - Y), k = 3.2 * Math.exp(-q * q / 17000), t = Math.atan2(y - Y, x - X) + d * Math.PI / 2; vx += Math.cos(t) * k; vy += Math.sin(t) * k; } return Math.atan2(vy, vx); };
  g.lineCap = 'round';
  for (let i = 0; i < 9500; i++) { let x = R(-20, W + 20), y = R(-20, H + 20); if (inPlanet(x, y)) continue; const band = fbm(x / 150, y / 150); g.strokeStyle = band > .52 ? pick(['#63c4bd', '#4f8fd0', '#8f6fc4']) : pick(['#070b28', '#0d1c46', '#2a5a86']); g.globalAlpha = R(.12, .42); g.lineWidth = R(1, 2.3); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { const a = flow(x, y); x += Math.cos(a) * 7; y += Math.sin(a) * 7; g.lineTo(x, y); } g.stroke(); }
  g.globalAlpha = 1;
  for (let i = 0; i < 520; i++) { const x = R(0, W), y = R(0, H); if (inPlanet(x, y, 1.08)) continue; g.globalAlpha = R(.35, .95); g.fillStyle = pick(['#fff3cd', '#ffe1a0', '#d8f6ff']); g.beginPath(); g.arc(x, y, R(.6, 1.9), 0, TAU); g.fill(); }
  g.globalAlpha = 1;
  for (let i = 0; i < 46; i++) { const x = R(20, W - 20), y = R(20, H - 20); if (!inPlanet(x, y, 1.22)) star(x, y, R(5, 11), R(.6, 1)); }
  // aurora: curtains that bend with the horizon over the fjord
  g.save(); g.globalCompositeOperation = 'screen'; g.lineCap = 'round';
  for (const [r0, col, al] of [[24, '70,240,160', .55], [52, '60,200,240', .36], [76, '190,110,250', .26]]) for (let a = -70; a < 0; a += .4) { const t = (a + 70) / 70, th = a * Math.PI / 180, o = r0 + Math.sin(t * 9 + r0) * 10, h = 18 + 40 * vn(a / 3.1, r0), x = CX + Math.sin(th) * (RX + o), y = CY - Math.cos(th) * (RY + o), x2 = x + Math.sin(th) * h * .5, y2 = y - h; const lg = g.createLinearGradient(x, y, x2, y2); lg.addColorStop(0, `rgba(${col},${al * Math.sin(Math.PI * t)})`); lg.addColorStop(1, `rgba(${col},0)`); g.strokeStyle = lg; g.lineWidth = 4.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); }
  g.restore();
  glow(CX, CY + 80, 800, '90,200,210', .16);
}
function skyThings() {
  // a sleeping crescent moon
  { const x = 196, y = 880; glow(x, y, 150, '255,235,170', .4); const moon = [...ell(x, y, 66, 66, 30, .72, 5.15), ...bez([x + 28, y - 60], [x - 34, y - 36], [x - 26, y + 40], [x + 50, y + 44])]; P(moon, '#f7dc8a', { ang: -.7, sp: 3 }); line(bez([x - 44, y - 8], [x - 39, y - 3], [x - 32, y - 3], [x - 27, y - 8]), 2.2); line(bez([x - 32, y + 24], [x - 24, y + 31], [x - 16, y + 30], [x - 13, y + 26]), 2); E(x - 45, y + 12, 7, 5, '#f0a07a', { w: 0 }); }
  // rocket on its way to the red planet
  for (let i = 0; i < 9; i++) cloud(1700 + i * 12 - i * i * .1, 770 - i * 17 - i * i * .5, 42 - i * 3.6, 18 - i * 1.4, .85 - i * .03, '#e8e4f6');
  at(1822, 566, .62, 1.05, () => { for (const s of [-1, 1]) P([[s * 11, 2], [s * 23, 22], [s * 10, 16]], '#d0463c'); P([...bez([0, -40], [17, -24], [15, 4], [10, 18]), ...bez([-10, 18], [-15, 4], [-17, -24], [0, -40])], '#f2eef6'); P([...bez([0, -40], [7, -34], [10, -27], [11, -23]), ...bez([-11, -23], [-10, -27], [-7, -34], [0, -40])], '#d0463c', { w: .9 }); E(0, -10, 6.5, 6.5, '#69c3dc', { w: 2 }); P([[-7, 19], [7, 19], [2, 34], [0, 28], [-2, 36]], '#ffb23e', { w: .8 }); glow(0, 28, 30, '255,160,60', .8); });
  for (const [x, y, w] of [[1650, 900, 190], [1800, 955, 140], [420, 960, 170], [120, 790, 150]]) cloud(x, y, w, w * .2, .5, '#8d86c4');
}
// ----- Red Dust: a real little sphere -----
function redDust() {
  g.save(); g.translate(1776, 232); g.scale(.83, .83); g.translate(-1672, -284);
  const x = 1672, y = 284, r = 148;
  glow(x, y, r * 1.55, '255,120,80', .4);
  P(ell(x, y, r, r, 120), '#d96a3e', { w: 0, shade: 0 });
  g.save(); path(ell(x, y, r, r, 120)); g.clip();
  // strata bands bend round the ball
  for (let i = 0; i < 7; i++) line(bez([x - r, y - 80 + i * 36], [x - r * .5, y - 40 + i * 38], [x + r * .5, y - 40 + i * 38], [x + r, y - 80 + i * 36], 30), R(5, 12), pick(['#e98a52', '#b84e33', '#ef9a5c']), .7);
  for (let i = 0; i < 2600; i++) { const a = R(0, TAU), k = Math.sqrt(rnd()) * r, px = x + Math.cos(a) * k, py = y + Math.sin(a) * k, L = R(6, 15), t = (px - x) / r * .55; g.strokeStyle = pick(['#8f3224', '#f8ac6e', '#b9482e', '#ffc58a']); g.globalAlpha = R(.3, .7); g.lineWidth = R(.9, 1.6); g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(t) * L, py + Math.sin(t) * L); g.stroke(); }
  g.globalAlpha = 1;
  // craters foreshorten toward the limb
  for (const [th, k, s] of [[3.5, .8, 24], [2.3, .68, 26], [.6, .84, 25], [1.4, .36, 14], [2.9, .9, 20], [-.1, .7, 15], [1.9, .9, 17], [3.1, .28, 10]]) {
    const px = x + Math.cos(th) * r * k, py = y + Math.sin(th) * r * k, f = Math.sqrt(1 - k * k) * .85 + .15;
    at(px, py, th, 1, () => { P(ell(0, 0, s * f, s), '#a8432c', { w: 1.1, shade: 0 }); P(ell(s * f * .22, 0, s * f * .72, s * .78), '#8a3226', { w: 0, shade: 0 }); line(ell(0, 0, s * f * 1.14, s * 1.12, 20, 1.9, 4.4), 3, '#ffbd82', .95); });
  }
  const tg = g.createRadialGradient(x - 75, y - 85, 40, x - 25, y - 30, r * 1.55); tg.addColorStop(0, 'rgba(255,220,160,.28)'); tg.addColorStop(.45, 'rgba(0,0,0,0)'); tg.addColorStop(.68, 'rgba(62,18,74,.55)'); tg.addColorStop(.9, 'rgba(22,8,52,.92)'); tg.addColorStop(1, 'rgba(14,6,40,.96)'); g.fillStyle = tg; g.fillRect(x - r, y - r, r * 2, r * 2);
  g.restore();
  ink(ell(x, y, r, r, 120), 1.6, '#5a1f2c'); line(ell(x, y, r - 3, r - 3, 40, 3.4, 4.9), 3, '#ffc89a', .9);
  const on = (deg, inset, fn) => { const t = deg * Math.PI / 180; at(x + Math.sin(t) * (r - inset), y - Math.cos(t) * (r - inset), t, 1, fn); };
  // base on the upper surface and rim
  on(-52, 2, () => { line([[0, 0], [0, -26]], 2.6, '#c9cede', 1); P([...ell(0, -30, 17, 9, 16, 0, Math.PI)], '#eceaf4'); line([[0, -28], [8, -42]], 1.4, '#c9cede', 1); E(8, -43, 2.6, 2.6, '#ff6a5a', { w: .5 }); });
  on(-27, 6, () => dome(0, 0, 23));
  on(0, 5, () => dome(0, 0, 36));
  on(27, 4, () => { P(rect(-17, -22, 34, 22), '#d5d9e8'); P([...ell(-17, -11, 7, 11, 10, Math.PI * .5, Math.PI * 1.5)], '#b9bed4'); for (const X of [-9, 3]) Q(X, -17, 8, 9, '#ffd36e', { w: .8, shade: 0 }); line([[11, -22], [11, -34]], 1.6, '#c9cede', 1); E(11, -36, 3, 3, '#69c3dc'); });
  on(47, 3, () => dome(0, 0, 17));
  on(68, 2, () => { Q(-6, -34, 12, 30, '#eeeaf4'); P([[-6, -34], [0, -47], [6, -34]], '#d0463c'); E(0, -24, 3, 3, '#3f5f9a'); for (const s of [-1, 1]) P([[s * 6, -16], [s * 13, 0], [s * 6, -5]], '#d0463c', { w: .9 }); });
  line(spline([[x, y - r + 20], [x - 26, y - 100], [x + 4, y - 80], [x + 34, y - 58], [x + 28, y - 42]]), 7, '#f2a872', .95);
  { const t = ell(x, y, r - 13, r - 13, 30, Math.PI * 1.22, Math.PI * 1.78); line(t, 10, '#5f5a78', 1); line(t, 7, '#d5d9e8', 1); for (let i = 2; i < 30; i += 4) E(t[i][0], t[i][1], 1.8, 1.8, '#ffd36e', { w: .5, shade: 0 }); }
  for (const [X, Y, k] of [[50, 36, 1.3], [-38, 64, .9], [20, 84, .7]]) {
    const q = pts => pts.map(([u, v]) => [x + X + u * k, y + Y + v * k]);
    E(x + X + 14 * k, y + Y + 3, 22 * k, 6 * k, '#8a3226', { w: 0, shade: 0 });
    P(q([[-22, 4], [-15, -5], [-13, -16], [-8, -17], [-6, -25], [1, -22], [5, -27], [10, -16], [15, -13], [23, 4], [6, 7], [-8, 3]]), '#b94f35', { ang: 1.55 });
    P(q([[-13, -16], [-8, -17], [-6, -25], [1, -22], [-2, -8], [-7, 0], [-15, -5]]), '#e98a55', { w: 0, ang: 1.5 });
    line(q([[-18, -2], [-4, -6], [12, -3], [19, -1]]), 1.6, '#f4b27c', .9);
  }
  for (let i = 0; i < 40; i++) { const a = R(0, TAU), k = Math.sqrt(rnd()) * r * .92; E(x + Math.cos(a) * k, y + Math.sin(a) * k, R(1.6, 3.6), R(1.2, 2.6), '#a8432c', { w: .7, shade: 0 }); }
  for (const [a, b] of [[-96, -40], [-66, -30], [-84, -6], [-52, 2]]) solar(x + a, y + b, -.35);
  rover(x + 24, y - 40, .14, 1.25); astronaut(x - 12, y - 18, -.05, 1.3); astronaut(x + 70, y - 34, .42, 1.05);
  line([[x - 30, y - 14], [x - 30, y - 50]], 1.6, '#e8e4ee', 1); P([[x - 30, y - 50], [x - 12, y - 46], [x - 30, y - 40]], '#f2d25c', { w: .9 });
  g.restore();
}
// ----- Cloudrest: rooted islands drifting beside the planet -----
function isle(x, y, w, deep = .55) {
  const d = w * deep;
  const under = [[x - w / 2, y], [x - w * .43, y + d * .34], [x - w * .3, y + d * .4], [x - w * .2, y + d * .76], [x - w * .03, y + d], [x + w * .09, y + d * .66], [x + w * .24, y + d * .7], [x + w * .35, y + d * .33], [x + w / 2, y]];
  P(under, '#a8705c', { ang: 1.45, tex: () => { for (const k of [.22, .45, .68]) line(bez([x - w / 2, y + d * k], [x - w * .2, y + d * k + 9], [x + w * .2, y + d * k - 5], [x + w / 2, y + d * k + 3]), 2.4, '#d89c74', .85); for (let i = 0; i < 12; i++) { const X = x + R(-.4, .4) * w, Y = y + R(4, d * .5); line([[X, Y], [X + R(-3, 3), Y + R(12, 30)]], 1, '#5c3440', .8); } } });
  P(blob(x, y, w / 2 + 4, w * .13, .06), '#8cc456', { w: 1.3 });
  line(ell(x, y + 3, w / 2, w * .13, 30, .2, Math.PI - .2), 3.4, '#5a9240', .95);
  for (let i = 0; i < w / 14; i++) { const X = x + R(-.45, .45) * w; line(bez([X, y + w * .1], [X + 2, y + w * .1 + 8], [X - 3, y + w * .1 + 14], [X + R(-3, 3), y + w * .1 + R(16, 30)]), 1.4, '#5a9240', .95); }
}
function fall(x, y, len, w = 9) {
  const gr = g.createLinearGradient(0, y, 0, y + len); gr.addColorStop(0, 'rgba(220,248,255,.95)'); gr.addColorStop(1, 'rgba(190,230,255,0)');
  path([[x - w / 2, y], [x + w / 2, y], [x + w, y + len], [x - w, y + len]]); g.fillStyle = gr; g.fill();
  for (let i = 0; i < 9; i++) { const X = x + R(-w / 2, w / 2), a = y + R(2, len * .5); line([[X, a], [X + (X - x) * .5, a + R(10, len * .45)]], 1.1, '#ffffff', .85); }
  line([[x - w / 2 - 1, y], [x + w / 2 + 1, y]], 3.4, '#8fd2ee', 1);
  for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(230,248,255,.6)'; g.beginPath(); g.arc(x + R(-w * 2.4, w * 2.4), y + len + R(-18, 10), R(.8, 2.2), 0, TAU); g.fill(); }
}
function cloudrest() {
  const grp = (dx, dy, fn) => { g.save(); g.translate(dx, dy); fn(); g.restore(); };
  for (const [x, y, w, a] of [[120, 300, 140, .75], [270, 190, 110, .65], [70, 560, 160, .7], [290, 420, 110, .55], [260, 700, 120, .5]]) cloud(x, y, w, w * .24, a, '#c9c4ec');
  // bridges first so the islands' houses stand in front of the posts
  plankBridge([92, 272], [34, 442], 44);
  plankBridge([136, 452], [222, 506], 44);
  plankBridge([240, 516], [130, 690], 52);
  plankBridge([334, 500], [392, 508], 20);
  grp(-76, -10, () => {
    isle(272, 268, 232, .52); fall(322, 284, 96, 10);
    leafTree(172, 264, 15, '#7fae4a'); towerHouse(206, 262); windmill(276, 254, 1.3); cottage(340, 266, { w: 32, h: 20, roof: '#4d6f96', gable: false }); leafTree(381, 272, 13, '#a7b844');
    cottage(232, 284, { w: 28, h: 19, roof: '#d9604c', gable: true }); tent(308, 289); cottage(189, 281, { w: 22, h: 15, roof: '#e0983c' });
    fence(250, 298, 296, 297); person(262, 290, .95); person(347, 286, .9);
  });
  grp(-13, -2, () => { isle(98, 446, 128); fall(70, 458, 80, 7); cottage(92, 444, { w: 34, h: 20, roof: '#e0983c', gable: false }); towerHouse(52, 448, '#c4533f'); leafTree(142, 448, 14, '#6f9c3f'); person(120, 462, .9); });
  grp(-74, 20, () => { isle(350, 478, 146); fall(394, 492, 96, 8); windmill(318, 470, .95); cottage(372, 478, { w: 30, h: 19, roof: '#5a7f78', gable: true }); tent(402, 486, '#c4533f'); leafTree(290, 481, 12, '#8cac45'); sheep(342, 496, .8); person(386, 498, .85); });
  grp(-114, 56, () => { isle(208, 640, 124); fall(236, 652, 80, 7); cottage(206, 638, { w: 26, h: 17, roof: '#7a62a8', gable: true }); leafTree(174, 640, 12, '#6f9c3f'); leafTree(242, 644, 10, '#a7b844'); });
  balloon(64, 150, 1.45); airship(292, 112, 1);
  for (const [x, y, w] of [[130, 400, 80], [66, 570, 90], [290, 630, 110], [130, 800, 110]]) cloud(x, y, w, 24, .92);
  for (const [x, y, s] of [[150, 110, 1.2], [182, 96, .9], [300, 350, 1], [40, 350, .9]]) line(bez([x - 9 * s, y], [x - 5 * s, y - 6 * s], [x - 2 * s, y - 4 * s], [x, y]).concat(bez([x, y], [x + 2 * s, y - 4 * s], [x + 5 * s, y - 6 * s], [x + 9 * s, y])), 1.8, '#f3f0ff', .95);
}
// a hanging plank bridge: sagging deck of separate boards, two hand ropes, posts at both ends
function plankBridge(a, b, sag) {
  const at2 = (t, up = 0) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + sag * 4 * t * (1 - t) - up];
  const N = Math.max(12, Math.hypot(b[0] - a[0], b[1] - a[1] ) / 8 | 0), far = [], near = [];
  for (let i = 0; i <= N; i++) { far.push([at2(i / N)[0] + 5, at2(i / N)[1] - 6]); near.push([at2(i / N)[0] - 5, at2(i / N)[1] + 3]); }
  const rail = p => p.map(([x, y], i) => [x, y - 14 + 3 * Math.sin(Math.PI * i / N)]);
  line(rail(far), 1.8, '#c9a46a', 1); for (let i = 0; i <= N; i += 2) line([far[i], rail(far)[i]], 1, '#c9a46a', 1);
  line(far, 2.4, '#5a3822', 1); line(near, 2.4, '#5a3822', 1);
  for (let i = 0; i < N; i++) P([far[i], far[i + 1].map((v, k) => v - (v - far[i][k]) * .22), near[i + 1].map((v, k) => v - (v - near[i][k]) * .22), near[i]], pick(['#d9a86a', '#c08c52', '#e4bb7e']), { w: .8, shade: 0 });
  for (let i = 0; i <= N; i += 2) line([near[i], rail(near)[i]], 1.2, '#e9cf9a', 1);
  line(rail(near), 2.2, '#e9cf9a', 1);
  for (const p of [far[0], near[0], far[N], near[N]]) line([[p[0], p[1] + 3], [p[0], p[1] - 18]], 3.4, '#6e4428', 1);
}
// ----- the rim: everything rooted and standing outward -----
let peakN = 0;
function peak(w, h) {
  const v = peakN++ % 3;
  const top = [[[-.06, .86], [.02, 1], [.14, .7], [.23, .66]], [[-.2, .8], [-.1, .9], [-.02, .72], [.12, .98], [.22, .74]], [[-.14, .92], [.04, .9], [.1, 1], [.2, .62], [.34, .5]]][v].map(([u, k]) => [u * w, -h * k]);
  const L = [[-w / 2, 8], [-w * .32, -h * .34], [-w * .22, -h * .42], ...top, [w / 2, 8], [w * .2, 14], [-w * .2, 14]];
  P(L, ['#7f8cc0', '#8b93c6', '#7482b8'][v], { ang: -1.1 });
  const hi = top.reduce((a, b) => b[1] < a[1] ? b : a);
  P([hi, ...top.filter(p => p[0] > hi[0]), [w / 2, 8], [w * .1, 8], [w * .04, -h * .4], [hi[0] + w * .05, -h * .6]], '#56649a', { w: .8, ang: 1.1 });
  const sn = top.filter(p => p[1] < -h * .6), l = sn[0], r = sn[sn.length - 1];
  P([...sn, [r[0] + w * .04, r[1] + h * .16], [r[0] - w * .06, r[1] + h * .1], [hi[0], -h * .56], [hi[0] - w * .08, -h * .68], [l[0] + w * .02, l[1] + h * .24], [l[0] - w * .08, l[1] + h * .28]], '#f7f9ff', { ang: -1, sp: 4 });
}
const onRim = (x, inset, fn) => put(x, rimY(x) + inset, fn, rimY(x) + inset);
function rimLife() {
  for (const [x, w, h] of [[706, 104, 84], [798, 86, 62]]) onRim(x, 24, (X, Y) => { g.translate(X, Y); peak(w, h); g.translate(-X, -Y); });
  for (const [x, h, k] of [[560, 34, 30], [584, 46, 22], [662, 36, 16], [756, 40, 12], [850, 44, 20], [872, 30, 10], [896, 36, 24]]) onRim(x, k, (X, Y) => spruce(X, Y, h, true));
  for (const [x, r, c, k] of [[955, 16, '#6f9c3f', 18], [982, 12, '#a7b844', 12], [1030, 14, '#8cac45', 16], [1236, 18, '#7fa63f', 24], [1262, 13, '#d0a83a', 18], [1340, 14, '#a7a93f', 22]]) onRim(x, k, (X, Y) => leafTree(X, Y, r, c));
  onRim(1205, 40, (X, Y) => windmill(X, Y, 1.2));
  onRim(1064, 14, (X, Y) => fence(X - 24, Y, X + 22, Y + 2));
  onRim(1300, 26, (X, Y) => sheep(X, Y, 1.2));
  for (const [x, h, l, k] of [[1388, 62, -10, 20], [1412, 44, 12, 28], [1606, 50, -8, 56]]) onRim(x, k, (X, Y) => palm(X, Y, h, l));
  for (const [x, r, k] of [[1575, 14, 26]]) onRim(x, k, (X, Y) => rock(X, Y, r, '#d9964c'));
}
function karst(x, y, w, h) {
  const p = [...bez([x - w * .72, y + 6], [x - w * .42, y - h * .12], [x - w * .62, y - h], [x - w * .04, y - h]), ...bez([x - w * .04, y - h], [x + w * .58, y - h * .98], [x + w * .34, y - h * .16], [x + w * .72, y + 6])];
  P(p, '#8f9aaa', { ang: 1.45, tex: () => { for (let i = 0; i < 9; i++) { const X = x + R(-.3, .3) * w, Y = y - R(.2, .75) * h; line(bez([X, Y], [X + 2, Y + 8], [X - 2, Y + 12], [X + R(-3, 3), Y + R(16, 26)]), 1.1, '#3f4668', .9); } } });
  P(scallop(x - 1, y - h + 6, w * .4, 11, 8, .3), '#4f9a66', { w: 1 }); bush(x + w * .24, y - h * .36, 7, '#418a5a'); bush(x - w * .3, y - 2, 11, '#4f9a66'); bush(x + w * .32, y, 9, '#5faa6a');
}
// ----- places -----
function frostfjord() {
  road([[690, 250], [722, 300], [738, 340], [770, 372], [800, 390]], 7); road([[860, 210], [850, 262], [876, 310], [896, 372]], 7);
  for (const [x, y, h] of [[642, 268, 40], [662, 254, 30], [622, 296, 28], [700, 182, 34], [722, 170, 26], [860, 150, 32], [884, 164, 42], [906, 150, 26], [930, 186, 34], [622, 346, 34], [646, 366, 26], [930, 334, 30], [950, 354, 38], [906, 414, 26], [710, 400, 30], [692, 384, 22]]) put(x, y, () => spruce(x, y, h));
  put(716, 246, (x, y) => hall(x, y, 72)); put(872, 222, (x, y) => turfHut(x, y, 38));
  put(694, 312, (x, y) => turfHut(x, y, 36)); put(886, 286, (x, y) => hall(x, y, 92));
  put(700, 362, (x, y) => hall(x, y, 84)); put(760, 340, (x, y) => stabbur(x, y));
  put(906, 372, (x, y) => turfHut(x, y, 46)); put(742, 428, (x, y) => hall(x, y, 62)); put(644, 410, (x, y) => stabbur(x, y));
  for (const [X, Y] of [[668, 340], [898, 402]]) put(X, Y, (x, y) => { for (const d of [-20, 0, 20]) line([[x + d - 5, y], [x + d, y - 22], [x + d + 5, y]], 2, '#6e4a30', 1); line([[x - 25, y - 21], [x + 25, y - 21]], 2.4, '#6e4a30', 1); for (let d = -17; d <= 17; d += 7) P([[x + d - 2, y - 20], [x + d + 2, y - 20], [x + d + 1, y - 8], [x + d - 2, y - 11]], '#d8b48c', { w: .7 }); });
  put(746, 298, (x, y) => { glow(x, y - 6, 34, '255,150,50', .8); for (const d of [-6, 0, 6]) line([[x - d, y], [x + d, y - 5]], 2.6, '#5a3a28', 1); P([[x - 6, y - 3], [x - 2, y - 17], [x + 1, y - 9], [x + 4, y - 14], [x + 6, y - 3]], '#ff9a2e', { w: .8 }); smoke(x + 2, y - 24, .8); });
  for (const [X, Y] of [[730, 302], [762, 304], [782, 410], [858, 236], [690, 438], [850, 308]]) put(X, Y, (x, y) => person(x, y, 1.05));
  put(826, 398, (x, y) => longship(x, y, .8, -1)); put(808, 316, (x, y) => longship(x, y - 6, .62, 1));
  for (const [x, y] of [[856, 430], [832, 372], [790, 252], [796, 180]]) P([[x - 7, y], [x - 2, y - 5], [x + 5, y - 3], [x + 8, y + 1], [x, y + 3]], '#f4f8ff', { w: .8 });
}
function hearthmoor() {
  // strip fields first, then lanes to the green
  field([[1148, 214], [1200, 232], [1178, 282], [1128, 262]], '#edbb3c', .5); field([[1204, 234], [1250, 264], [1222, 308], [1182, 284]], '#8fae3c', .5); field([[1262, 362], [1318, 366], [1330, 412], [1272, 410]], '#e9c247', -.4); field([[956, 360], [1000, 350], [1012, 396], [968, 408]], '#b9853c', .3);
  road([[962, 210], [1010, 250], [1060, 300], [1130, 330], [1210, 360], [1258, 420], [1270, 470]], 10); road([[1060, 300], [1040, 360], [1070, 420], [1130, 446]], 8); road([[1130, 330], [1140, 262], [1080, 226]], 7);
  square(1090, 322, 44, 20, '#b4c85a');
  put(1062, 232, (x, y) => keep(x, y));
  put(988, 232, (x, y) => thatch(x, y, 38)); put(1140, 196, (x, y) => thatch(x, y, 34)); put(1000, 280, (x, y) => dovecote(x, y));
  put(1028, 318, (x, y) => thatch(x, y, 48)); put(1158, 318, (x, y) => barn(x, y, 66));
  put(980, 340, (x, y) => { thatch(x + 16, y - 5, 34); thatch(x - 8, y + 4, 27); });
  put(1086, 378, (x, y) => thatch(x, y, 42)); put(1206, 402, (x, y) => thatch(x, y, 36)); put(1150, 408, (x, y) => dovecote(x, y)); put(1026, 418, (x, y) => barn(x, y, 50));
  put(1092, 322, (x, y) => { E(x, y - 3, 11, 5, '#b9b0aa'); Q(x - 11, y - 9, 22, 6, '#b9b0aa', { w: .9 }); line([[x - 8, y - 9], [x - 8, y - 24]], 1.8); line([[x + 8, y - 9], [x + 8, y - 24]], 1.8); P([[x - 13, y - 22], [x, y - 33], [x + 13, y - 22]], '#b07f2c'); });
  for (const [x, y, r, c] of [[1232, 322, 17, '#6f9c3f'], [1258, 340, 13, '#d0a83a'], [968, 288, 15, '#8cac45'], [950, 262, 11, '#6f9c3f'], [1110, 180, 13, '#a7b844'], [1294, 344, 11, '#7fa63f']]) put(x, y, () => leafTree(x, y, r, c));
  put(1160, 458, (x, y) => { fence(x - 50, y, x + 52, y - 4); fence(x - 50, y, x - 62, y - 24); fence(x + 52, y - 4, x + 66, y - 26); });
  for (const [X, Y, d] of [[1130, 446, 1], [1162, 438, -1], [1192, 448, 1], [1158, 456, 1]]) put(X, Y, (x, y) => sheep(x, y, 1.15, d));
  for (const [X, Y] of [[1066, 318], [1118, 330], [1072, 250], [1190, 344], [998, 372], [1120, 392], [1236, 386]]) put(X, Y, (x, y) => person(x, y, 1.05));
  put(1246, 440, (x, y) => { Q(x - 15, y - 17, 32, 11, '#a9763f'); P(scallop(x + 1, y - 21, 17, 9, 8, .2), '#e9bd45', { w: .9 }); E(x - 8, y - 5, 6, 6, '#7a5236'); E(x + 10, y - 5, 6, 6, '#7a5236'); });
  flowers(1085, 326, 34, 14, 26); flowers(970, 312, 20, 12, 14); flowers(1110, 420, 24, 10, 14);
}
function oasis() {
  for (const [x, y, w] of [[1282, 436, 74], [1398, 440, 70], [1236, 700, 80], [1408, 640, 60]]) { const top = bez([x - w / 2, y], [x - w * .15, y - 17], [x + w * .08, y - 19], [x + w / 2, y + 3]); g.save(); g.globalAlpha = .6; path([...top, ...bez([x + w / 2, y + 3], [x + w * .2, y - 1], [x, y - 2], [x + w * .06, y - 12])]); g.fillStyle = '#cf8f44'; g.fill(); g.restore(); }
  road([[1270, 470], [1300, 505], [1270, 545], [1286, 610], [1346, 628], [1390, 600], [1400, 545]], 8);
  P(blob(1340, 562, 86, 52, .1), '#7fae4a', { w: 1 }); const pool = blob(1340, 562, 66, 37, .13);
  P(blob(1340, 562, 72, 42, .12), '#f4e2b4', { w: 1, shade: 0 }); P(pool, '#2fc0c4', { ang: 0, sp: 4, tex: () => { g.fillStyle = 'rgba(16,90,150,.45)'; path(blob(1348, 570, 40, 19, .1)); g.fill(); for (let i = 0; i < 16; i++) { const x = R(1284, 1392), y = R(532, 592); line([[x, y], [x + R(6, 15), y]], 1.3, '#dffcf4', .95); } } });
  put(1262, 456, (x, y) => mudhouse(x, y, 30, 22, true)); put(1334, 474, (x, y) => domeHouse(x, y, 38)); put(1404, 484, (x, y) => windTower(x, y));
  put(1222, 532, (x, y) => mudhouse(x, y, 32, 24)); put(1426, 584, (x, y) => mudhouse(x, y, 28, 30, true));
  put(1220, 612, (x, y) => domeHouse(x, y, 32)); put(1288, 664, (x, y) => arcade(x, y, 66)); put(1370, 658, (x, y) => mudhouse(x, y, 34, 24, true));
  for (const [X, Y, h, l] of [[1270, 556, 56, -16], [1420, 530, 62, 14], [1300, 610, 46, -10], [1394, 618, 52, 18], [1372, 498, 40, 8]]) put(X, Y, (x, y) => palm(x, y, h, l));
  for (const [x, y] of [[1288, 590], [1384, 586], [1330, 606], [1270, 540]]) put(x, y, () => fern(x, y, 12, '#3f8f45'));
  put(1326, 642, (x, y) => { line([[x - 22, y], [x - 22, y - 18]], 1.8); line([[x + 22, y], [x + 22, y - 18]], 1.8); P([[x - 28, y - 17], [x - 18, y - 30], [x + 18, y - 30], [x + 28, y - 17]], '#d0553f', { w: 1, tex: () => { for (let X = x - 24; X < x + 26; X += 11) line([[X, y - 31], [X, y - 16]], 4, '#fbe9c4'); } }); for (let i = 0; i < 4; i++) E(x - 14 + i * 10, y - 4, 4.6, 5, pick(['#b3662c', '#c98f56', '#3f8a94'])); });
  for (const [X, Y, k] of [[1180, 640, 1], [1304, 424, .82], [1350, 428, .9]]) put(X, Y, (x, y) => camel(x, y, k, -1, true));
  put(1376, 432, (x, y) => person(x, y, 1, '#f3ead8'));
  for (const [X, Y] of [[1296, 520], [1312, 656], [1352, 640], [1262, 476], [1400, 556], [1242, 548]]) put(X, Y, (x, y) => person(x, y, 1.05));
}
function kelpHollow() {
  g.save(); path(SEA0); g.clip();
  // reef walls rising from the deep
  for (const [p, c] of [[[[700, 540], [742, 556], [756, 600], [796, 628], [792, 668], [840, 690], [860, 730], [700, 730]], '#2f4c72'], [[[1220, 520], [1176, 552], [1186, 596], [1140, 628], [1146, 668], [1086, 692], [1064, 730], [1220, 730]], '#2c466c'], [[[840, 730], [878, 694], [938, 702], [968, 676], [1022, 690], [1070, 730]], '#263d63']]) { P(p, c, { ang: 1.2, sp: 3.4 }); line(p.slice(0, -2), 2.4, '#6f9ab0', .8); }
  for (const [x, y, h] of [[728, 636, 140], [744, 650, 108], [762, 670, 72], [1188, 646, 150], [1170, 668, 112], [1152, 686, 80], [748, 560, 70], [884, 696, 66], [1052, 702, 92], [1068, 712, 62], [782, 704, 58], [930, 488, 40]]) kelp(x, y, h);
  ledge(838, 536, 160); ledge(1100, 674, 124); ledge(862, 668, 110); ledge(1126, 518, 74); ledge(990, 700, 62);
  pipe([896, 516], [956, 500], [944, 556], [988, 566]); pipe([1026, 554], [1046, 530], [1060, 492], [1106, 490]); pipe([1012, 586], [1030, 628], [1044, 622], [1060, 646]); pipe([802, 546], [756, 590], [800, 620], [828, 636]); pipe([892, 650], [930, 646], [940, 690], [970, 678]);
  capsule(838, 505, 156, 62);
  stack(1100, 650, 62);
  pod(1006, 570, 27, 2, 80);
  pod(1126, 486, 26, 0, 6);
  // the big garden dome
  { const shp = ell(862, 660, 58, 54, 30, Math.PI, TAU); room(shp, () => { Q(800, 648, 124, 16, '#6f9c4a'); leafTree(836, 650, 13, '#4f9a45'); table(872, 649); resident(890, 649); resident(858, 649, .7); pot(906, 649); }); glass(shp, [ell(862, 660, 46, 43, 12, Math.PI * 1.1, Math.PI * 1.36)]); line([[802, 660], [922, 660]], 5, '#e0906a', 1); }
  pod(990, 678, 21, 1, 2);
  sub(952, 470);
  turtle(1032, 468, 1.05, -1);
  for (const [x, y, n, d] of [[896, 578, 5, 1], [1150, 556, 4, -1], [760, 600, 3, 1], [940, 626, 3, -1], [890, 458, 3, 1]]) { const c = pick(['#ffb23e', '#ff7f5c', '#ffe066', '#e86fa4']); for (let i = 0; i < n; i++) fish(x + i * 15 - n * 7 + R(-3, 3), y + R(-9, 9), .8, d, c); }
  for (const [x, y, r] of [[746, 672, 24], [772, 692, 17], [830, 704, 20], [868, 712, 14], [916, 712, 24], [950, 718, 15], [1006, 712, 22], [1038, 718, 14], [1110, 700, 23], [1140, 690, 16], [1166, 628, 14], [748, 602, 13]]) coral(x, y, r);
  for (const [x, y, r] of [[826, 678, 17], [900, 672, 13], [1060, 690, 18], [1142, 672, 15], [990, 716, 12]]) { kelp(x + 14, y + 16, r * 2.2); coral(x, y + 6, r); }
  for (let i = 0; i < 46; i++) ink(ell(R(752, 1170), R(456, 690), R(1.4, 3.4), R(1.4, 3.4), 8), 1, '#dffaff', true, .8);
  g.restore();
}
function terraces() {
  // one hillside: each pool follows a contour, with the earth wall of the step below it
  const hx = 532, hy = 606;
  const contour = (i, a0 = -.04, a1 = 1.04) => { const rx = 42 + i * 12.5, ry = 15 + i * 17, p = []; for (let k = 0; k <= 40; k++) { const u = a0 + (a1 - a0) * k / 40, a = Math.PI * (1 - u), w = 1 + .075 * Math.sin(u * 11 + i * 1.3) + .04 * Math.sin(u * 23 + i * 2.1); p.push([hx + Math.cos(a) * rx * w + i * 6, hy + Math.sin(Math.max(.04, Math.min(Math.PI - .04, a))) * ry * w]); } return p; };
  P([...contour(6, 0, 1), [hx + 112, hy - 8], [hx + 62, hy - 26], [hx - 30, hy - 24], [hx - 70, hy - 6]], '#5a9a56', { w: 0, sp: 3 });
  const waters = ['#cfe6f6', '#a9d6ee', '#bcdcf2', '#98cde6', '#c6e0f4', '#a2d2ea'];
  for (let i = 5; i >= 0; i--) {
    const out = contour(i + 1), inn = contour(i);
    P([...out.map(([X, Y]) => [X, Y + 7]), ...out.slice().reverse()], '#8c5c40', { w: .8, shade: 0, tex: (a, b, c, d) => { for (let X = a; X < c; X += 7) line([[X, b], [X + 1, d]], .7, '#6a4030', .5); } });
    const pool = [...out.map(([X, Y]) => [X, Y - 2]), ...inn.slice().reverse().map(([X, Y]) => [X, Y + 8])];
    P(pool, waters[i], { w: .9, shade: 0 });
    g.save(); path(pool); g.clip();
    // the mirror: the bank above and the sky lie on the water
    line(inn.map(([X, Y]) => [X, Y + 12]), 6, '#4f8f78', .55);
    for (let k = 0; k < 12; k++) { const [X, Y] = out[2 + (rnd() * 36 | 0)]; line([[X - R(4, 9), Y - R(4, 8)], [X + R(4, 9), Y - R(4, 8)]], 1.3, pick(['#ffffff', '#f2c8ea', '#ffffff']), .95); }
    g.restore();
    line(out.map(([X, Y]) => [X, Y - 1]), 3.4, '#8cc456', 1); line(out.map(([X, Y]) => [X, Y - 3]), 1, '#4f8a38', .9);
    for (let k = 5 + i * 2; k < 38; k += 9) { const [X, Y] = out[k], [X2, Y2] = inn[k]; line([[X, Y - 1], [X2, Y2 + 8]], 3, '#8cc456', 1); }
    for (let k = 3; k < 38; k += 2) if ((k + i * 7) % 13 < 5) { const [X, Y] = out[k]; line([[X - 2, Y - 10], [X, Y - 6], [X + 1.5, Y - 11]], 1.1, '#3f8a44', 1); }
    if (i % 2) { const [X, Y] = out[14 + i * 3]; line([[X, Y - 2], [X + 1, Y + 8]], 3, '#e6fbff', .95); }
  }
  P(blob(hx, hy + 1, 50, 17, .12), '#7fb45a', { w: 1 });
  bush(hx - 26, hy - 4, 12, '#2f7a48'); bush(hx + 24, hy - 2, 10, '#3f8a54'); blossom(hx, hy + 4, 13);
  put(hx - 60, hy + 68, (x, y) => person(x, y, 1), 900); put(hx + 56, hy + 92, (x, y) => person(x, y, 1), 900);
}
function lantern() {
  g.save(); planet(); g.clip();
  road([[394, 512], [446, 536], [520, 516], [590, 540], [650, 530], [712, 536]], 8); road([[590, 540], [584, 572], [600, 622], [624, 664], [650, 669]], 8); road([[714, 650], [736, 656], [748, 682]], 7); road([[446, 536], [452, 596], [430, 610]], 7);
  square(600, 566, 34, 18, '#c9bfae');
  terraces();
  g.restore();
  put(486, 506, (x, y) => pagoda(x, y));
  put(424, 540, (x, y) => valleyHouse(x, y, 36)); put(562, 492, (x, y) => valleyHouse(x, y, 34)); put(636, 488, (x, y) => twoStorey(x, y, 38)); put(712, 522, (x, y) => valleyHouse(x, y, 38));
  put(546, 560, (x, y) => twoStorey(x, y, 34)); put(668, 570, (x, y) => wallGate(x, y));
  put(444, 594, (x, y) => valleyHouse(x, y, 34)); put(622, 616, (x, y) => teaHall(x, y, 62)); put(734, 634, (x, y) => pavilion(x, y));
  put(750, 684, (x, y) => valleyHouse(x, y, 34));
  put(682, 660, (x, y) => archBridge(x, y, 68, '#c4523d', -.28), 690);
  for (const [x, y, r] of [[402, 494, 15], [526, 474, 14], [596, 466, 12], [398, 572, 15], [588, 586, 13], [710, 610, 12], [634, 752, 14], [744, 718, 13], [700, 566, 12]]) put(x, y, () => blossom(x, y, r));
  for (const [x, y, h] of [[444, 470, 34], [424, 458, 26], [384, 530, 30], [378, 506, 22], [452, 440, 26]]) put(x, y, () => spruce(x, y, h, false));
  for (const [x, y, w, h] of [[388, 578, 36, 62]]) put(x, y, () => karst(x, y, w, h));
  for (const [a, b] of [[[584, 600], [634, 590]], [[480, 546], [540, 536]]]) put(a[0], a[1], () => { line([a, [a[0], a[1] - 24]], 1.8, '#5a3a28', 1); line([b, [b[0], b[1] - 24]], 1.8, '#5a3a28', 1); const q = bez([a[0], a[1] - 23], [a[0] + 18, a[1] - 12], [b[0] - 18, b[1] - 12], [b[0], b[1] - 23]); line(q, 1, INK); for (let i = 3; i < 16; i += 3) lanternBall(q[i][0], q[i][1] + 4, 2.8); });
  for (const [X, Y] of [[470, 534], [604, 570], [584, 560], [620, 542], [598, 626], [732, 664]]) put(X, Y, (x, y) => person(x, y, 1.05));
  put(697, 716, (x, y) => { P([...bez([x - 17, y - 5], [x - 6, y + 4], [x + 8, y + 4], [x + 18, y - 7]), [x + 4, y - 3], [x - 5, y - 2]], '#8a5434'); person(x, y - 5, .75); });
}
function wildwood() {
  g.save(); planet(); g.clip();
  // dappled light in one open clearing, broken by leaf shadow
  for (const [x, y, rx, ry, c, al] of [[1364, 690, 92, 44, '#6fae58', .75], [1330, 682, 38, 16, '#c9d868', .6], [1400, 706, 34, 14, '#c9d868', .5], [1352, 726, 30, 12, '#e4e884', .45], [1290, 712, 22, 9, '#c9d868', .45]]) { g.globalAlpha = al; path(blob(x, y, rx, ry, .3)); g.fillStyle = c; g.fill(); }
  g.globalAlpha = .5; for (let i = 0; i < 90; i++) { const x = R(1270, 1460), y = R(650, 740); line(bez([x, y], [x + 3, y - 5], [x + 7, y - 5], [x + 9, y - 1]), 1.6, '#24633f', .8); } g.globalAlpha = 1;
  g.restore();
  flowers(1330, 716, 62, 18, 24);
  // back wall of the forest
  for (const [x, y, r] of [[1252, 600, 17], [1284, 582, 21], [1320, 594, 18], [1352, 574, 22], [1390, 590, 19], [1424, 572, 23], [1462, 588, 20], [1500, 566, 19], [1530, 590, 17], [1562, 570, 16], [1230, 626, 13], [1376, 610, 16], [1444, 608, 18], [1586, 592, 13]]) put(x, y, () => leafTree(x, y, r, pick(['#1f5a4c', '#2a6650', '#184c46'])), y);
  put(1246, 678, (x, y) => giantTree(x, y, .6, -.04, '#2f7a50'));
  put(1530, 650, (x, y) => giantTree(x, y, .66, .06, '#247060'));
  put(1158, 700, (x, y) => giantTree(x, y, .44, -.04, '#3d8a4c'));
  put(1500, 778, (x, y) => giantTree(x, y, .6, .02, '#3a7f44'));
  put(1206, 796, (x, y) => giantTree(x, y, .46, -.03, '#2f7a54'));
  put(1566, 684, (x, y) => giantTree(x, y, .36, .05, '#1f6058'));
  // animals, each in its own patch of the clearing
  put(1326, 670, (x, y) => deer(x, y, 1.3, 1)); put(1270, 756, (x, y) => deer(x, y, .76, 1, false));
  put(1448, 694, (x, y) => bear(x, y, 1.08, -1));
  put(1378, 760, (x, y) => fox(x, y, 1.02, 1));
  put(1549, 628, (x, y) => { line([[x - 32, y + 2], [x + 14, y - 1]], 6, '#6a4430', 1); owl(x, y, 1.25); }, 700);
  put(1284, 782, (x, y) => { P([[x - 26, y - 2], [x + 20, y - 10], [x + 23, y + 1], [x - 23, y + 9]], '#8a5a3a', { ang: .1 }); E(x + 22, y - 5, 4.5, 7, '#d9b280'); ink(ell(x + 22, y - 5, 2.2, 3.6, 8), .9); mushroom(x - 8, y - 5, 4); mushroom(x + 2, y - 7, 3); });
  for (const [x, y, r] of [[1232, 702, 11], [1258, 682, 10], [1500, 672, 13], [1540, 706, 11], [1420, 782, 12], [1238, 766, 12], [1544, 674, 9], [1170, 742, 11], [1130, 712, 10]]) put(x, y, () => bush(x, y, r, pick(['#2f7a48', '#3f8a44', '#256a4c'])));
  for (const [x, y, r] of [[1248, 706, 14], [1478, 706, 12], [1410, 764, 13], [1160, 762, 12], [1334, 800, 14], [1516, 738, 13]]) put(x, y, () => fern(x, y, r, pick(['#6fb054', '#4f9a50'])));
  for (const [x, y] of [[1452, 736], [1486, 690], [1140, 732]]) put(x, y, () => { mushroom(x, y, 5); mushroom(x + 9, y + 3, 3.4); });
  for (let i = 0; i < 40; i++) Qu.push({ z: 2000, fn: () => { const x = R(1170, 1580), y = R(560, 790); if (!inPlanet(x, y, .96)) return; glow(x, y, 9, '255,240,140', .75); g.fillStyle = '#fff9c8'; g.beginPath(); g.arc(x, y, 1.5, 0, TAU); g.fill(); } });
}
function porchlight() {
  road([[716, 862], [780, 852], [852, 868], [930, 856], [1000, 870], [1046, 846], [1066, 830]], 10); road([[852, 868], [842, 920], [880, 962], [960, 972], [1010, 930], [1000, 870]], 8); road([[720, 862], [706, 846], [714, 836]], 7);
  square(926, 914, 50, 24);
  // quay
  const q = spline([[752, 826], [820, 838], [900, 828], [990, 836], [1052, 816]]); line(q, 9, '#6d6472', 1); line(q.map(([x, y]) => [x, y - 3]), 4, '#cfc4bc', 1); for (let i = 3; i < q.length; i += 5) line([[q[i][0], q[i][1]], [q[i][0], q[i][1] + 5]], 1.6, '#3f3850');
  pier(812, 838, 800, 786, 12); pier(908, 828, 920, 776, 12); pier(1000, 836, 988, 796, 11);
  sailboat(858, 800, .9); sailboat(958, 782, .7, '#f7c04c', '#3f6a8a'); sailboat(770, 792, .65, '#f4f0e8', '#3f8a74'); sailboat(1046, 784, .6, '#ee8f6a');
  put(752, 878, (x, y) => boatShed(x, y));
  put(804, 882, (x, y) => tallHouse(x, y, '#f6d46c', '#8a3f3a')); put(832, 888, (x, y) => tallHouse(x, y, '#8fc4d8', '#44567e', 24));
  put(890, 882, (x, y) => shop(x, y, '#f7efe0', '#d0463c'));
  put(968, 896, (x, y) => lHouse(x, y, '#f4a890', '#4d6f96'));
  put(778, 938, (x, y) => cottage(x, y, { w: 38, h: 26, wall: '#cfe6b8', roof: '#c4533f', gable: true }));
  put(846, 956, (x, y) => cottage(x, y, { w: 46, h: 24, wall: '#f7efe0', roof: '#5a7f78', gable: false }));
  put(904, 978, (x, y) => tallHouse(x, y, '#ee8f76', '#44567e', 26));
  put(970, 980, (x, y) => cottage(x, y, { w: 34, h: 24, wall: '#f6dd8c', roof: '#a6453c', gable: true }));
  put(1026, 958, (x, y) => shop(x, y, '#bcd8e4', '#3f7f8a'));
  put(806, 976, (x, y) => cottage(x, y, { w: 30, h: 20, wall: '#d8c4ea', roof: '#c65a45', gable: false }));
  put(1062, 872, (x, y) => lighthouse(x, y), 940);
  put(930, 918, (x, y) => { E(x, y - 3, 12, 5, '#b9b0aa'); line([[x, y - 4], [x, y - 18]], 3, '#8a8090', 1); E(x, y - 19, 7, 2.5, '#b9b0aa'); for (const s of [-1, 1]) line(bez([x, y - 24], [x + s * 6, y - 27], [x + s * 9, y - 18], [x + s * 9, y - 8]), 1.3, '#bdf1f8'); });
  for (const [X, Y] of [[894, 920], [966, 924], [950, 898], [820, 862], [1012, 868], [880, 852], [920, 958]]) put(X, Y, (x, y) => person(x, y, 1.05));
  for (const [x, y] of [[872, 902], [982, 934], [790, 862], [1040, 860]]) put(x, y, () => lamp(x, y));
  for (const [x, y, r] of [[736, 926, 14], [1058, 920, 13], [1040, 984, 12], [756, 968, 12], [870, 1000, 11]]) put(x, y, () => leafTree(x, y, r, pick(['#6f9c3f', '#8cac45', '#5d8c42'])));
  for (const [X, Y] of [[880, 964], [1000, 950]]) put(X, Y, (x, y) => { fence(x - 18, y, x + 18, y); flowers(x, y - 5, 16, 5, 12); });
}
function seams() {
  g.save(); planet(); g.clip();
  road([[812, 400], [862, 366], [920, 352], [975, 340], [1016, 322]], 7); road([[620, 372], [590, 420], [574, 462], [590, 540]], 7); road([[1332, 380], [1360, 396], [1384, 410]], 7); road([[1284, 444], [1286, 456], [1304, 498], [1350, 524], [1412, 530]], 8); road([[748, 682], [762, 720], [792, 746]], 7);
  g.restore();
  for (const [x, y, h] of [[548, 392, 30], [524, 414, 24], [640, 446, 30], [668, 460, 22], [500, 388, 26], [716, 450, 20]]) put(x, y, () => spruce(x, y, h, y < 420));
  for (const [x, y, r, c] of [[900, 340, 12, '#8cac45'], [940, 376, 10, '#6f9c3f'], [1150, 470, 12, '#c9b23c'], [1190, 500, 14, '#8cac45'], [1224, 530, 12, '#6f9c3f'], [1260, 512, 10, '#a7a93f'], [722, 790, 13, '#6f9c3f'], [1100, 700, 13, '#5d8c42'], [1122, 768, 12, '#6f9c3f'], [760, 530, 11, '#5d8c42']]) put(x, y, () => leafTree(x, y, r, c));
  for (const [x, y, r] of [[1160, 530, 9], [1296, 520, 10], [756, 470, 9], [1180, 448, 8], [1080, 732, 9]]) put(x, y, () => bush(x, y, r, pick(['#8fae4a', '#6f9c3f'])));
  for (const [x, y, r] of [[470, 706, 9], [588, 776, 11], [1606, 520, 10], [1290, 540, 9]]) put(x, y, () => rock(x, y, r));
  put(940, 350, (x, y) => person(x, y, 1.05)); put(574, 452, (x, y) => person(x, y, 1.05));
}
function globe() {
  // light from the upper left, the far side falling into blue shadow
  g.save(); planet(); g.clip(); g.translate(CX, CY); g.scale(1, RY / RX); g.globalCompositeOperation = 'multiply';
  const gr = g.createRadialGradient(-180, -220, RX * .45, -100, -140, RX * 1.34); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.55, '#ffffff'); gr.addColorStop(.82, '#e4deef'); gr.addColorStop(1, '#a6a2d4'); g.fillStyle = gr; g.fillRect(-RX, -RX, RX * 2, RX * 2);
  g.globalCompositeOperation = 'screen'; glow(-260, -340, 460, '255,225,150', .16);
  g.restore();
}
function paper() {
  const im = g.getImageData(0, 0, W, H), d = im.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, tooth = vn(x / 1.7, y / 1.7), grain = vn(x / 2.2 + 40, y / 2.2), broad = fbm(x / 130, y / 130) - .5;
    const k = 1 + (grain - .5) * .1 + broad * .06, hole = Math.max(0, tooth - .7) * .25;
    for (let c = 0; c < 3; c++) { let v = d[i + c] * k; v += ([250, 238, 214][c] - v) * hole * .45; d[i + c] = v; }
  }
  g.putImageData(im, 0, 0);
}
// the underside: soil lip, curved rock layers, hanging roots, little caves, stalactites
const UNDER = [[1648, 535], [1630, 600], [1636, 634], [1592, 672], [1570, 726], [1542, 730], [1520, 790], [1492, 842], [1466, 806], [1424, 822], [1388, 858], [1362, 912], [1340, 866], [1282, 884], [1238, 912], [1196, 902], [1166, 958], [1136, 920], [1066, 932], [1020, 956], [992, 978], [960, 940], [884, 936], [846, 966], [822, 920], [766, 928], [716, 892], [676, 930], [650, 878], [590, 862], [560, 872], [532, 812], [474, 788], [458, 734], [424, 724], [404, 662], [372, 640], [378, 596], [352, 532]].flatMap((p, i, a) => { const q = a[i + 1]; if (!q) return [p]; const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; return [p, [mx + Math.sin(i * 7.3) * 7, Math.min(978, my + Math.sin(i * 4.1) * 9)]]; });
function underside() {
  const low = x => CY + RY * Math.sqrt(Math.max(0, 1 - ((x - CX) / RX) ** 2));
  const arc = (dy, a0 = 0, a1 = Math.PI) => ell(CX, CY + dy, RX - dy * .12, RY, 120, a0, a1);
  const body = [...ell(CX, CY, RX, RY, 120, Math.PI, 0).filter(p => false), ...UNDER.slice().reverse(), ...ell(CX, CY, RX, RY, 120, 0, Math.PI)];
  glow(CX, CY + 340, 520, '20,10,40', .5);
  g.save(); path(body); g.fillStyle = '#8a5a56'; g.fill(); g.clip();
  const band = (d0, d1, col) => { const a = arc(d0), b = arc(d1).reverse(); P([...a.map(([x, y]) => [x, y + 7 * Math.sin(x / 47)]), ...b.map(([x, y]) => [x, y + 7 * Math.sin(x / 61 + 2)])], col, { w: 1, shade: 0, tex: (p, q, r, t) => { hatch(p, q, r, t, 1.45, 5, dk(col, .35), .35, 1.2); } }); };
  band(-20, 24, '#7a4a3c'); band(24, 52, '#b4745a'); band(52, 78, '#8f5a5e'); band(78, 112, '#a8705c'); band(112, 150, '#6f4a62'); band(150, 260, '#594064');
  // stones set into the layers
  for (let i = 0; i < 150; i++) { const x = R(380, 1630), y = low(x) + R(20, 160); const r = R(4, 11); P(blob(x, y, r * 1.4, r * .8, .2, 10), pick(['#c99478', '#8d6a7c', '#5c3f58', '#b9846a']), { w: .8, shade: 0 }); line([[x - r, y - r * .35], [x + r * .5, y - r * .55]], 1.2, '#e8b896', .7); }
  // cracks running down between the crags
  for (let i = 3; i < UNDER.length - 1; i += 6) { const [x, y] = UNDER[i]; line(spline([[x + R(-8, 8), y - R(70, 110)], [x + R(-14, 14), y - R(40, 60)], [x, y]]), 2.2, '#46283e', .8); }
  const lg = g.createLinearGradient(380, 0, 1660, 0); lg.addColorStop(0, 'rgba(255,200,140,.2)'); lg.addColorStop(.45, 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(30,16,66,.55)'); g.fillStyle = lg; g.fillRect(340, 480, 1340, 520);
  const vg = g.createLinearGradient(0, 780, 0, 980); vg.addColorStop(0, 'rgba(34,20,70,0)'); vg.addColorStop(1, 'rgba(34,20,70,.55)'); g.fillStyle = vg; g.fillRect(340, 780, 1340, 220);
  g.restore();
  ink(body, 1.8, '#2c1a38');
  // caves with a warm lamp, a ledge and a ladder
  for (const [x, dy, w] of [[560, 56, 30], [868, 76, 40], [1140, 70, 34], [1440, 50, 26]]) { const y = low(x) + dy; P([[x - w / 2, y], ...ell(x, y - w * .3, w / 2, w * .5, 14, Math.PI, TAU), [x + w / 2, y]], '#2a1730', { w: 2, shade: 0 }); glow(x + 3, y - w * .3, w, '255,180,80', .8); Q(x - 2, y - w * .45, 6, 7, '#ffd36e', { w: .8, shade: 0 }); P([[x - w * .75, y], [x + w * .75, y], [x + w * .6, y + 6], [x - w * .6, y + 6]], '#c99a62', { w: .9, shade: 0 }); for (const s of [-4, 4]) line([[x + w * .35 + s, y + 5], [x + w * .35 + s, y + 34]], 1.4, '#d9a86a', 1); for (let k = 11; k < 34; k += 6) line([[x + w * .35 - 4, y + k], [x + w * .35 + 4, y + k]], 1.3, '#d9a86a', 1); if (w > 30) person(x - w * .4, y, 1.05); }
  // crystals
  for (const [x, dy] of [[700, 96], [1010, 100], [1310, 74]]) { const y = low(x) + dy; glow(x, y - 8, 30, '120,230,255', .6); for (const [a, L] of [[-.5, 18], [0, 26], [.55, 15]]) at(x + a * 10, y, a, 1, () => P([[-4, 0], [-4, -L * .7], [0, -L], [4, -L * .7], [4, 0]], '#8fe0f0', { w: 1, shade: 0 })); }
  // roots trailing from the soil
  for (let x = 396; x < 1620; x += R(30, 58)) { const y = low(x) + 2, L = R(24, 70); const p = spline([[x, y], [x + R(-10, 10), y + L * .4], [x + R(-14, 14), y + L * .7], [x + R(-12, 12), y + L]], 8); line(p, 2.6, '#4f3028', .95); line(p.slice(0, 14), 1.2, '#d9a06c', .9); line([p[10], [p[10][0] + R(-13, 13), p[10][1] + R(8, 18)]], 1.3, '#4f3028', .95); }
}
function lip() {
  // grass, snow and sand curl over the edge all round the front
  const n = 520, edge = [], hang = [];
  for (let i = 0; i <= n; i++) { const a = Math.PI * i / n, x = CX + Math.cos(a) * RX, y = CY + Math.sin(a) * RY; edge.push([x, y - 4]); hang.push([x, y + 3 + 9 * vn(i / 3.3, 7) + 6 * vn(i / 11, 19)]); }
  for (let i = 0; i < n; i += 10) { const top = edge.slice(i, i + 11), bot = hang.slice(i, i + 11).reverse(), c = groundAt(edge[i + 5][0], edge[i + 5][1] - 5); P([...top, ...bot], c, { w: 0, shade: 0 }); }
  line(hang, 1.2, '#2f3a30', .85);
  for (let i = 3; i < n; i += 5) { const [x, y] = edge[i], c = groundAt(x, y - 6); line([[x - 2, y], [x + R(-2, 2), y + R(6, 13)]], 1.3, dk(c, .3), .9); }
  ink(ell(CX, CY, RX, RY, 200, Math.PI, TAU), 1.8, '#16313f', false);
}
// rivers leave the edge as waterfalls
function spill() { for (const [x, len, w] of [[666, 150, 22], [1271, 130, 20]]) { const y = rimY(x, 1) - 6; P([[x - w / 2, y], [x + w / 2, y], [x + w * .65, y + 22], [x - w * .65, y + 22]], '#47b6c8', { w: 0, shade: 0 }); fall(x, y + 4, len, w * 1.15); cloud(x, y + len + 12, 84, 20, .85, '#d9e6fa'); } }

sky(); skyThings(); redDust(); underside();
ground(); water(); lip();
globe();
spill(); cloudrest();
rimLife(); seams(); world(TF.hearth, hearthmoor); world(TF.frost, frostfjord); world(TF.oasis, oasis); lantern(); world(TF.porch, porchlight); wildwood();
world(TF.kelp, kelpHollow);
Qu.sort((a, b) => a.z - b.z); for (const q of Qu) q.fn();
paper();
