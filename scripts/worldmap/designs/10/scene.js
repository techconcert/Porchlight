// ---------- a round coloured-pencil planet holding nine places ----------
const CX = 962, CY = 592, PR = 486;
const vn = (() => { const T = []; for (let i = 0; i < 4096; i++) T.push(rnd()); const at2 = (x, y) => T[((x & 63) * 64 + (y & 63))]; return (x, y) => { const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); return (at2(X, Y) * (1 - sx) + at2(X + 1, Y) * sx) * (1 - sy) + (at2(X, Y + 1) * (1 - sx) + at2(X + 1, Y + 1) * sx) * sy; }; })();
const fbm = (x, y) => vn(x, y) * .6 + vn(x * 2.7, y * 2.7) * .28 + vn(x * 7, y * 7) * .12;
const spline = (pts, n = 14) => { const p = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)]; p.push(...bez(b, [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6], [c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6], c, n)); } return p; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const inPlanet = (x, y, k = 1) => (x - CX) ** 2 + (y - CY) ** 2 < (PR * k) ** 2;
const planet = () => path(ell(CX, CY, PR, PR, 220));
// objects stand on the curve: a gentle lean on the face, fully radial on the rim
function leanAt(x, y) { const dx = x - CX, dy = y - CY, d = Math.min(1, Math.hypot(dx, dy) / PR); return Math.sin(Math.atan2(dx, -dy)) * d * d * .36; }
const Qu = [];
function put(x, y, fn, z) { Qu.push({ z: z ?? y, fn: () => { const a = leanAt(x, y); g.save(); g.translate(x, y); g.rotate(a); g.translate(-x, -y); fn(x, y); g.restore(); } }); }
// rim object: deg clockwise from the top; fn draws at (0,0) standing up
function rimPut(deg, fn, inset = 3) { const t = deg * Math.PI / 180; Qu.push({ z: -1000 + (90 - Math.abs(90 - Math.abs(deg))), fn: () => { g.save(); g.translate(CX + Math.sin(t) * (PR - inset), CY - Math.cos(t) * (PR - inset)); g.rotate(t); g.scale(1.22, 1.22); fn(); g.restore(); } }); }

const LANDS = [
  [790, 190, '#dfe9fa'], [700, 280, '#e6eefa'], [880, 300, '#d5e4f6'], [630, 260, '#cfdcef'],
  [1070, 220, '#a9bf3e'], [1180, 330, '#c3b93c'], [1100, 390, '#98b83f'], [985, 150, '#9cbb52'],
  [1300, 470, '#f0c45c'], [1340, 590, '#f4cd68'], [1420, 520, '#e8a94c'], [1250, 660, '#dcc060'],
  [1210, 820, '#1f6b52'], [1320, 760, '#24735a'], [1110, 900, '#35805a'], [1300, 900, '#195a4c'],
  [920, 930, '#86bc50'], [790, 880, '#95c255'], [960, 1040, '#6fae52'],
  [620, 600, '#5cae7e'], [560, 500, '#69b98c'], [610, 760, '#4ea376'], [520, 690, '#58a47c'], [700, 830, '#74b466'],
];
const V3 = (x, y) => { const u = (x - CX) / PR, v = (y - CY) / PR, w = Math.sqrt(Math.max(0, 1 - u * u - v * v)); return [u, v, w]; };
const LV = LANDS.map(([x, y, c]) => [V3(x, y), rgb(c)]);
let groundData;
function groundAt(x, y) { const i = ((y | 0) * W + (x | 0)) * 4; return hex([groundData[i], groundData[i + 1], groundData[i + 2]]); }
function ground() {
  const off = document.createElement('canvas'); off.width = W; off.height = H; const o = off.getContext('2d'); const im = o.createImageData(W, H);
  for (let y = CY - PR - 1; y < H; y++) for (let x = CX - PR - 1; x < CX + PR + 1; x++) {
    const rr = Math.hypot(x - CX, y - CY); if (rr > PR + 1) continue;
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
  for (let i = 0; i < 26000; i++) {
    const x = R(CX - PR, CX + PR), y = R(CY - PR, Math.min(H - 1, CY + PR)); if (!inPlanet(x, y, .995)) continue;
    const c = groundAt(x, y), n = V3(x, y), L = R(.014, .042);
    g.strokeStyle = rnd() < .5 ? dk(c, R(.18, .42)) : lt(c, R(.3, .7)); g.globalAlpha = R(.35, .8); g.lineWidth = R(.9, 1.7); g.beginPath();
    for (let k = 0; k <= 4; k++) { const m = turn(n, L * k / 4); g[k ? 'lineTo' : 'moveTo'](CX + m[0] * PR, CY + m[1] * PR); }
    g.stroke();
  }
  g.globalAlpha = 1;
  // tufts, snow hollows, sand ripples
  for (let i = 0; i < 1100; i++) { const x = R(CX - PR, CX + PR), y = R(CY - PR, Math.min(H - 2, CY + PR)); if (!inPlanet(x, y, .97)) continue; const c = groundAt(x, y), [r, gg, b] = rgb(c); if (gg > r + 8) line([[x - 3, y - 3], [x, y + 1], [x, y - 5], [x, y + 1], [x + 3, y - 3]], 1, dk(c, .45), .75); else if (b > r) line(bez([x - 8, y], [x - 3, y - 3], [x + 3, y - 3], [x + 8, y]), 1.1, '#8fa6dc', .8); else line(bez([x - 11, y], [x - 4, y - 4], [x + 4, y + 2], [x + 11, y - 2]), 1.1, dk(c, .3), .65); }
  g.restore();
}
// ----- water: tapering, meandering, banked -----
function ribbon(pts, w0, w1, extra) { const p = spline(pts, 16), L = [], Rr = []; for (let i = 0; i < p.length; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, t = i / (p.length - 1), w = Math.max(.3, (w0 + (w1 - w0) * t) / 2 * (1 + .16 * Math.sin(i * .23) + .1 * Math.sin(i * .57)) + extra * (1 - .75 * t * t)); L.push([p[i][0] + nx * w, p[i][1] + ny * w]); Rr.push([p[i][0] - nx * w, p[i][1] - ny * w]); } return { poly: [...L, ...Rr.reverse()], mid: p }; }
const SEA = spline([[716, 560], [748, 488], [818, 452], [880, 420], [962, 436], [1040, 424], [1120, 462], [1196, 520], [1206, 600], [1176, 668], [1108, 712], [1010, 722], [900, 712], [812, 724], [746, 672], [716, 560]]);
const COVE = spline([[736, 772], [790, 748], [880, 752], [968, 746], [1062, 752], [1100, 778], [1062, 812], [990, 826], [900, 818], [810, 830], [748, 806], [736, 772]]);
const FJORD = [[850, 456], [812, 402], [850, 352], [808, 310], [770, 270], [792, 222], [772, 178], [792, 140]];
const CANAL = [[728, 630], [668, 622], [636, 660], [662, 712], [616, 752], [560, 742], [538, 786], [562, 822]];
const BROOK = [[1082, 776], [1130, 746], [1176, 772], [1156, 826], [1196, 866], [1262, 862], [1282, 912], [1244, 944]];
const LINK = [[1140, 692], [1122, 722], [1080, 736], [1062, 766]];
function water() {
  g.save(); planet(); g.clip();
  const rivers = [[FJORD, 70, 4], [CANAL, 44, 4], [BROOK, 42, 3], [LINK, 40, 34]];
  const layer = (e, col) => { g.fillStyle = col; for (const [p, a, b] of rivers) { path(ribbon(p, a, b, e).poly); g.fill(); } for (const s of [SEA, COVE]) { path(s); g.fill(); g.strokeStyle = col; g.lineWidth = Math.max(0, e * 2); g.lineJoin = 'round'; if (e > 0) g.stroke(); } };
  layer(13, '#5d5a55'); layer(10, '#f0d596'); layer(3.5, '#f4fdf8'); layer(0, '#47b6c8');
  for (const [p, a, b] of rivers.slice(0, 3)) {
    const { mid } = ribbon(p, a, b, 0);
    path(ribbon(p, a * .55, b * .4, 0).poly); g.fillStyle = '#2b8fb4'; g.fill();
    for (let i = 3; i < mid.length - 6; i += 4) { const [x, y] = mid[i], w = a * (1 - i / mid.length) * .26 + 2; line([[x - w, y + R(-3, 3)], [x + w * R(.2, 1), y + R(-2, 2)]], 1.2, pick(['#dffbff', '#9fe3e8', '#14597f']), .9); }
  }
  // sea depth
  g.save(); path(SEA); g.clip();
  const gr = g.createLinearGradient(0, 420, 0, 725); gr.addColorStop(0, '#5fd0cf'); gr.addColorStop(.3, '#2497b0'); gr.addColorStop(.72, '#17608c'); gr.addColorStop(1, '#123e6c'); g.fillStyle = gr; g.fillRect(690, 400, 540, 340);
  for (let i = 0; i < 3200; i++) { const x = R(700, 1220), y = R(415, 730); g.strokeStyle = rnd() < .5 ? '#0b3563' : '#8fe8e6'; g.globalAlpha = R(.1, .36); g.lineWidth = R(.8, 1.6); g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(8, 20), y - R(1, 6)); g.stroke(); }
  g.globalAlpha = 1; g.fillStyle = 'rgba(200,255,245,.11)'; for (const X of [770, 868, 990, 1080, 1150]) { path([[X, 410], [X + 30, 410], [X - 20, 700], [X - 75, 700]]); g.fill(); }
  g.restore();
  g.save(); path(COVE); g.clip(); for (let i = 0; i < 360; i++) { const x = R(730, 1100), y = R(745, 830); g.strokeStyle = rnd() < .5 ? '#14597f' : '#bdf1ee'; g.globalAlpha = R(.3, .7); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(7, 16), y); g.stroke(); } g.globalAlpha = 1; g.restore();
  for (let i = 0; i < 26; i++) { const x = R(790, 1130), y = R(440, 462); line(bez([x - 10, y], [x - 4, y - 4], [x + 4, y - 4], [x + 10, y]), 1.6, '#eafffb', .9); }
  g.restore();
}
function road(pts, w = 8) {
  const p = spline(pts, 12), c = groundAt(...pts[pts.length >> 1]), dirt = mix('#efd29a', c, .2);
  g.save(); planet(); g.clip(); line(p, w + 2.6, dk(c, .34), .75); line(p, w, dirt, 1); for (let i = 2; i < p.length; i += 2) { g.fillStyle = dk(dirt, .28); g.fillRect(p[i][0] + R(-w / 3, w / 3), p[i][1] + R(-2, 2), 2, 1.5); } g.restore();
}
function square(x, y, rx, ry, col = '#e6cb9a') { P(blob(x, y, rx, ry, .08), col, { w: 1, shade: 0, tex: () => { for (let i = 0; i < rx * 1.4; i++) ink(ell(x + R(-rx, rx), y + R(-ry, ry), R(2.5, 4), R(1.6, 2.6), 7), .7, dk(col, .35)); } }); }
function field(p, col, dir) { p.forEach((a, i) => { const b = p[(i + 1) % p.length]; for (let t = 0; t < 1; t += .14) E(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 4.6, 3.8, '#4f8a38', { w: .7, shade: 0 }); }); P(p, col, { shade: 0, tex: (a, b, c, d) => { for (let t = -200; t < c - a + 100; t += 8) { line([[a + t, b], [a + t + (d - b) * dir, d]], 2.6, dk(col, .3), .85); line([[a + t + 4, b], [a + t + 4 + (d - b) * dir, d]], 1.4, lt(col, .55), .9); } } }); }

// ----- sky -----
function sky() {
  const gr = g.createRadialGradient(CX, CY, PR - 40, CX, CY, 1120);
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
  for (const [r0, col, al] of [[PR + 36, '70,240,160', .55], [PR + 70, '60,200,240', .36], [PR + 96, '190,110,250', .26]]) for (let a = -74; a < 4; a += .45) { const t = (a + 74) / 78, th = a * Math.PI / 180, r = r0 + Math.sin(t * 9 + r0) * 12, h = 20 + 42 * vn(a / 3.1, r0), x = CX + Math.sin(th) * r, y = CY - Math.cos(th) * r, x2 = CX + Math.sin(th) * (r + h), y2 = CY - Math.cos(th) * (r + h); const lg = g.createLinearGradient(x, y, x2, y2); lg.addColorStop(0, `rgba(${col},${al * Math.sin(Math.PI * t)})`); lg.addColorStop(1, `rgba(${col},0)`); g.strokeStyle = lg; g.lineWidth = 4.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); }
  g.restore();
  for (const [k, al] of [[1.075, .09], [1.045, .13], [1.018, .24]]) { g.fillStyle = `rgba(170,240,240,${al})`; path(ell(CX, CY, PR * k, PR * k, 180)); g.fill(); }
}
function skyThings() {
  // a sleeping crescent moon
  { const x = 196, y = 880; glow(x, y, 150, '255,235,170', .4); const moon = [...ell(x, y, 66, 66, 30, .72, 5.15), ...bez([x + 28, y - 60], [x - 34, y - 36], [x - 26, y + 40], [x + 50, y + 44])]; P(moon, '#f7dc8a', { ang: -.7, sp: 3 }); line(bez([x - 44, y - 8], [x - 39, y - 3], [x - 32, y - 3], [x - 27, y - 8]), 2.2); line(bez([x - 32, y + 24], [x - 24, y + 31], [x - 16, y + 30], [x - 13, y + 26]), 2); E(x - 45, y + 12, 7, 5, '#f0a07a', { w: 0 }); }
  // rocket on its way to the red planet
  for (let i = 0; i < 9; i++) cloud(1552 + i * 18 - i * i * .2, 730 - i * 18 - i * i * .6, 46 - i * 4, 20 - i * 1.6, .85 - i * .03, '#e8e4f6');
  at(1712, 516, .62, 1.05, () => { for (const s of [-1, 1]) P([[s * 11, 2], [s * 23, 22], [s * 10, 16]], '#d0463c'); P([...bez([0, -40], [17, -24], [15, 4], [10, 18]), ...bez([-10, 18], [-15, 4], [-17, -24], [0, -40])], '#f2eef6'); P([...bez([0, -40], [7, -34], [10, -27], [11, -23]), ...bez([-11, -23], [-10, -27], [-7, -34], [0, -40])], '#d0463c', { w: .9 }); E(0, -10, 6.5, 6.5, '#69c3dc', { w: 2 }); P([[-7, 19], [7, 19], [2, 34], [0, 28], [-2, 36]], '#ffb23e', { w: .8 }); glow(0, 28, 30, '255,160,60', .8); });
  for (const [x, y, w] of [[1640, 880, 190], [1790, 925, 140], [395, 990, 170], [110, 700, 150]]) cloud(x, y, w, w * .2, .5, '#8d86c4');
}
// ----- Red Dust: a real little sphere -----
function redDust() {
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
  for (let i = 0; i < 16; i++) line([[x + 30 - i * 4 + 2, y - 26 + i * 2.4], [x + 30 - i * 4 - 1, y - 24 + i * 2.4]], 2.4, '#8f3a2a', .9);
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
  for (const [x, y, w, a] of [[150, 310, 150, .75], [400, 190, 120, .65], [200, 600, 190, .7], [455, 405, 120, .55], [80, 500, 120, .5]]) cloud(x, y, w, w * .24, a, '#c9c4ec');
  isle(272, 268, 246, .56);
  isle(98, 446, 140); isle(350, 478, 164); isle(208, 640, 108);
  fall(322, 284, 122, 11); fall(72, 458, 70, 7); fall(398, 492, 92, 8);
  ropeBridge([158, 280], [116, 434]); ropeBridge([346, 290], [356, 463]); ropeBridge([162, 448], [274, 474]); ropeBridge([322, 494], [236, 634]);
  ropeBridge([424, 478], [500, 424]);
  // the high village
  leafTree(172, 264, 15, '#7fae4a'); towerHouse(206, 262); windmill(276, 254, 1.3); cottage(340, 266, { w: 32, h: 20, roof: '#4d6f96', gable: false }); leafTree(381, 272, 13, '#a7b844');
  cottage(232, 284, { w: 28, h: 19, roof: '#d9604c', gable: true }); tent(308, 289); cottage(189, 281, { w: 22, h: 15, roof: '#e0983c' });
  fence(250, 298, 296, 297); person(262, 290, .95); person(347, 286, .9);
  cottage(92, 444, { w: 34, h: 20, roof: '#e0983c', gable: false }); towerHouse(52, 448, '#c4533f'); leafTree(142, 448, 14, '#6f9c3f'); person(120, 462, .9);
  windmill(318, 470, .95); cottage(372, 478, { w: 30, h: 19, roof: '#5a7f78', gable: true }); tent(408, 486, '#c4533f'); leafTree(288, 481, 12, '#8cac45'); sheep(342, 496, .8); person(392, 498, .85);
  cottage(206, 638, { w: 26, h: 17, roof: '#7a62a8', gable: true }); leafTree(174, 640, 12, '#6f9c3f'); leafTree(242, 644, 9, '#a7b844');
  balloon(112, 190, 1.5); airship(392, 130, 1.05);
  for (const [x, y, w] of [[245, 420, 100], [72, 545, 90], [420, 575, 110], [200, 716, 90]]) cloud(x, y, w, 24, .92);
  for (const [x, y, s] of [[200, 170, 1.2], [232, 154, .9], [420, 330, 1], [60, 350, .9]]) line(bez([x - 9 * s, y], [x - 5 * s, y - 6 * s], [x - 2 * s, y - 4 * s], [x, y]).concat(bez([x, y], [x + 2 * s, y - 4 * s], [x + 5 * s, y - 6 * s], [x + 9 * s, y])), 1.8, '#f3f0ff', .95);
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
const tree = (r, col) => () => leafTree(0, 0, r, col);
function rimLife() {
  // north-west: Frostfjord peaks and spruces
  for (const [a, w, h] of [[-43, 84, 62], [-33, 100, 80], [-22, 82, 58]]) rimPut(a, () => peak(w, h), 9);
  for (const [a, h] of [[-52, 46], [-49, 34], [-40, 30], [-28, 36], [-16, 44], [-13, 32], [-8, 26], [-56, 30]]) rimPut(a, () => spruce(0, 0, h, true), 6);
  // north-east: Hearthmoor orchard, mill and a shepherd
  rimPut(4, tree(17, '#6f9c3f')); rimPut(8, tree(13, '#a7b844')); rimPut(20, () => windmill(0, 0, 1.25)); rimPut(14, () => { fence(-28, 0, 14, 0); }, 4); rimPut(27, tree(19, '#7fa63f')); rimPut(31, tree(13, '#d0a83a')); rimPut(35, () => sheep(0, 0, 1.2)); rimPut(42, () => { person(0, 0, 1.6); line([[5, 0], [8, -24]], 1.6, '#7a4a30'); }); rimPut(-2, () => thatch(0, 0, 34));
  // east: dunes, camels on the horizon, mesa, palms
  rimPut(49, () => domeHouse(0, 0, 28), 3); rimPut(64, () => { rock(-7, -6, 11, '#d9964c'); fern(8, 0, 11, '#4f8f45'); }, 3); rimPut(91, () => mudhouse(0, 0, 26, 19, true), 3);
  rimPut(103, () => { for (const [X, rr, c] of [[-10, 17, '#d9904e'], [9, 13, '#c87c48'], [1, 9, '#eaa862']]) rock(X, -rr * .5, rr, c); }, 5);
  rimPut(54, () => palm(0, 0, 66, 12), 8); rimPut(58, () => palm(0, 0, 44, -12), 8);
  rimPut(70, () => camel(0, 0, 1.25, 1, true), 2); rimPut(78, () => camel(0, 0, 1.15, 1, true), 2); rimPut(84, () => person(0, 0, 1.6, '#f3ead8'), 2);
  rimPut(97, () => palm(0, 0, 58, -10), 6);
  // south-east: Wildwood giants fanning out
  for (const [a, s, c] of [[109, .52, '#5a9c48'], [123, .66, '#3f9268'], [136, .48, '#7aac44'], [148, .56, '#4a9a58']]) rimPut(a, () => giantTree(0, 0, s, 0, c), 12);
  for (const a of [115, 129, 142, 156]) rimPut(a, () => spruce(0, 0, R(34, 52), false), 6);
  // south: meadow trees and the little wanderers below
  for (const [a, r] of [[165, 17], [171, 13], [-168, 15], [-160, 18], [-153, 13]]) rimPut(a, tree(r, pick(['#6f9c3f', '#5d8c42', '#8cac45'])));
  rimPut(180, () => { person(0, 0, 1.6); line([[2, -14], [16, -30], [22, -6]], 1.2, '#f3ead8'); }, 3);
  // south-west and west: Lantern Valley groves and karst
  for (const [a, r] of [[-142, 18], [-133, 15], [-117, 19], [-84, 17], [-64, 15]]) rimPut(a, () => blossom(0, 0, r));
  for (const [a, w, h] of [[-105, 44, 78], [-97, 32, 54], [-126, 34, 56]]) rimPut(a, () => karst(0, 0, w, h), 6);
  for (const [a, h] of [[-137, 48], [-112, 38], [-76, 40], [-70, 30]]) rimPut(a, () => spruce(0, 0, h, false), 6);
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
  put(718, 232, (x, y) => hall(x, y, 76)); put(872, 222, (x, y) => turfHut(x, y, 38));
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
  for (const [x, y, w] of [[1262, 452, 86], [1412, 578, 66], [1300, 682, 90], [1392, 452, 60]]) { const p = bez([x - w / 2, y], [x - w * .15, y - 20], [x + w * .1, y - 22], [x + w / 2, y + 4]); g.save(); path([...p, [x, y + 16]]); g.clip(); hatch(x - 6, y - 18, x + w / 2, y + 16, 1.2, 3, '#c4823c', .75, 1.3); g.restore(); line(p, 2, '#b8803e', .95); }
  road([[1270, 470], [1300, 505], [1270, 545], [1286, 610], [1346, 628], [1390, 600], [1400, 545]], 8);
  P(blob(1340, 562, 86, 52, .1), '#7fae4a', { w: 1 }); const pool = blob(1340, 562, 66, 37, .13);
  P(blob(1340, 562, 72, 42, .12), '#f4e2b4', { w: 1, shade: 0 }); P(pool, '#2fc0c4', { ang: 0, sp: 4, tex: () => { g.fillStyle = 'rgba(16,90,150,.45)'; path(blob(1348, 570, 40, 19, .1)); g.fill(); for (let i = 0; i < 16; i++) { const x = R(1284, 1392), y = R(532, 592); line([[x, y], [x + R(6, 15), y]], 1.3, '#dffcf4', .95); } } });
  put(1262, 448, (x, y) => mudhouse(x, y, 30, 22, true)); put(1330, 470, (x, y) => domeHouse(x, y, 38)); put(1394, 494, (x, y) => windTower(x, y));
  put(1222, 530, (x, y) => mudhouse(x, y, 32, 24)); put(1420, 590, (x, y) => mudhouse(x, y, 28, 30, true));
  put(1220, 612, (x, y) => domeHouse(x, y, 32)); put(1284, 664, (x, y) => arcade(x, y, 66)); put(1368, 662, (x, y) => mudhouse(x, y, 34, 24, true));
  for (const [X, Y, h, l] of [[1278, 562, 62, -16], [1400, 548, 72, 14], [1372, 524, 50, 8], [1292, 610, 48, -10], [1388, 612, 56, 18], [1228, 484, 50, -12], [1322, 522, 40, -4]]) put(X, Y, (x, y) => palm(x, y, h, l));
  for (const [x, y] of [[1288, 590], [1384, 586], [1330, 606], [1270, 540]]) put(x, y, () => fern(x, y, 12, '#3f8f45'));
  put(1326, 642, (x, y) => { line([[x - 22, y], [x - 22, y - 18]], 1.8); line([[x + 22, y], [x + 22, y - 18]], 1.8); P([[x - 28, y - 17], [x - 18, y - 30], [x + 18, y - 30], [x + 28, y - 17]], '#d0553f', { w: 1, tex: () => { for (let X = x - 24; X < x + 26; X += 11) line([[X, y - 31], [X, y - 16]], 4, '#fbe9c4'); } }); for (let i = 0; i < 4; i++) E(x - 14 + i * 10, y - 4, 4.6, 5, pick(['#b3662c', '#c98f56', '#3f8a94'])); });
  put(1236, 660, (x, y) => camel(x, y, 1, -1)); 
  for (const [X, Y] of [[1296, 520], [1312, 656], [1352, 640], [1262, 476], [1400, 556], [1242, 548]]) put(X, Y, (x, y) => person(x, y, 1.05));
}
function kelpHollow() {
  g.save(); path(SEA); g.clip();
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
  // one hillside of stepped pools, each a shelf with its own riser
  P(spline([[544, 884], [562, 818], [588, 782], [618, 764], [650, 772], [684, 808], [716, 872], [690, 906], [610, 916], [544, 884]]), '#4f9a62', { sp: 3, w: 0 });
  bush(604, 776, 11, '#2f7a48'); bush(626, 768, 14, '#3f8a54'); bush(648, 778, 9, '#2f7a48');
  [[624, 792, 32, 10, -.03], [612, 812, 50, 13, .06], [646, 832, 56, 14, -.08], [606, 852, 66, 15, .03], [652, 872, 60, 15, .08], [620, 894, 74, 16, -.04]].forEach(([x, y, rx, ry, tilt], i) => {
    const top = blob(x, y, rx, ry, .13, 34).map(([X, Y]) => [X, Y + (X - x) * tilt]);
    const low = top.map(([X, Y]) => [X, Y + 11]);
    P(low, '#9a6a4c', { ang: 1.57, w: 1 }); P(top, '#8cc456', { w: 1 });
    const water = top.map(([X, Y]) => [x + (X - x) * .87, y + (Y - y) * .74 - 1]);
    P(water, pick(['#bfe4f4', '#a6d8ec', '#cdd8f6']), { w: .9, shade: 0 });
    g.save(); path(water); g.clip(); for (let k = 0; k < 7; k++) { const X = x + R(-rx, rx), Y = y + R(-ry, ry); line([[X, Y], [X + R(8, 18), Y]], 1.4, pick(['#ffffff', '#eac6ee', '#5fa9c8']), .95); } E(x + rx * R(-.4, .4), y - ry * .15, rx * .28, ry * .2, '#f4f7ff', { w: 0, shade: 0 }); for (let k = 0; k < rx / 7; k++) { const X = x + R(-.7, .7) * rx, Y = y + R(-.2, .45) * ry + (X - x) * tilt; line([[X - 2, Y - 3], [X, Y], [X + 1.5, Y - 4]], 1, '#3f8a44'); } g.restore();
    if (i % 2) line([[x + rx * .5, y + ry - 1], [x + rx * .46, y + ry + 12]], 2.6, '#cdeefb', .95);
  });
  put(668, 852, (x, y) => person(x, y, 1), 900); put(590, 872, (x, y) => person(x, y, 1), 900);
}
function lantern() {
  road([[516, 560], [556, 578], [610, 566], [668, 580], [710, 600]], 8); road([[610, 566], [596, 640], [580, 690], [604, 720], [648, 708]], 8); road([[604, 720], [640, 768], [706, 786], [716, 836]], 8);
  square(606, 640, 34, 20, '#c9bfae');
  terraces();
  put(590, 510, (x, y) => pagoda(x, y));
  put(522, 556, (x, y) => valleyHouse(x, y, 40)); put(662, 500, (x, y) => twoStorey(x, y, 40)); put(682, 560, (x, y) => valleyHouse(x, y, 34));
  put(534, 626, (x, y) => twoStorey(x, y, 36)); put(652, 602, (x, y) => wallGate(x, y));
  put(526, 694, (x, y) => valleyHouse(x, y, 36)); put(592, 706, (x, y) => teaHall(x, y, 62)); put(696, 690, (x, y) => pavilion(x, y));
  put(712, 746, (x, y) => valleyHouse(x, y, 40)); put(634, 784, (x, y) => twoStorey(x, y, 34));

  put(650, 682, (x, y) => archBridge(x, y, 66, '#c4523d', -.5), 700);
  for (const [x, y, r] of [[562, 470, 17], [630, 462, 13], [486, 612, 17], [648, 640, 14], [500, 752, 17], [682, 640, 13], [728, 814, 14], [560, 748, 13], [590, 588, 12]]) put(x, y, () => blossom(x, y, r));
  for (const [x, y, h] of [[540, 478, 36], [520, 496, 26], [486, 664, 30], [492, 640, 22]]) put(x, y, () => spruce(x, y, h, false));
  for (const [a, b] of [[[560, 668], [630, 656]], [[540, 576], [600, 560]]]) put(a[0], a[1], () => { line([a, [a[0], a[1] - 24]], 1.8, '#5a3a28', 1); line([b, [b[0], b[1] - 24]], 1.8, '#5a3a28', 1); const s = bez([a[0], a[1] - 23], [a[0] + 24, a[1] - 12], [b[0] - 24, b[1] - 12], [b[0], b[1] - 23]); line(s, 1, INK); for (let i = 3; i < 16; i += 3) lanternBall(s[i][0], s[i][1] + 4, 2.8); });
  for (const [X, Y] of [[556, 582], [622, 570], [596, 648], [618, 640], [560, 722], [650, 724], [690, 800]]) put(X, Y, (x, y) => person(x, y, 1.05));
  put(662, 716, (x, y) => { P([...bez([x - 17, y - 5], [x - 6, y + 4], [x + 8, y + 4], [x + 18, y - 7]), [x + 4, y - 3], [x - 5, y - 2]], '#8a5434'); person(x, y - 5, .75); });
}
function wildwood() {
  const floor = (x, y, rx, ry, c, al) => { g.save(); g.globalAlpha = al; path(blob(x, y, rx, ry, .16)); g.fillStyle = c; g.fill(); g.restore(); };
  // one lit clearing
  floor(1180, 884, 62, 38, '#c9d868', .75); floor(1180, 886, 40, 24, '#f0e68a', .65); flowers(1184, 896, 40, 18, 30);
  // back wall of the forest
  for (const [x, y, r] of [[1130, 726, 17], [1158, 708, 21], [1190, 722, 18], [1222, 700, 22], [1256, 718, 19], [1290, 704, 23], [1326, 722, 20], [1362, 710, 19], [1388, 740, 17], [1110, 748, 13], [1240, 742, 17], [1316, 752, 18], [1352, 758, 20]]) put(x, y, () => leafTree(x, y, r, pick(['#1f5a4c', '#2a6650', '#184c46'])), y);
  put(1222, 812, (x, y) => giantTree(x, y, .86, -.04, '#2f7a50'));
  put(1348, 824, (x, y) => giantTree(x, y, .74, .1, '#247060'));
  put(1150, 844, (x, y) => giantTree(x, y, .56, -.08, '#3d8a4c'));
  put(1306, 912, (x, y) => giantTree(x, y, .82, .02, '#3a7f44'));
  put(1134, 972, (x, y) => giantTree(x, y, .58, -.06, '#2f7a54'));
  put(1222, 1000, (x, y) => giantTree(x, y, .5, .08, '#479048'));
  // animals half hidden
  put(1188, 884, (x, y) => deer(x, y, 1.25, -1), 884); put(1152, 894, (x, y) => deer(x, y, .72, 1, false), 894);
  put(1264, 908, (x, y) => bear(x, y, 1.05, -1), 908);
  put(1096, 906, (x, y) => fox(x, y, 1, 1), 906);
  put(1246, 764, (x, y) => owl(x, y, 1.15), 814);
  put(1234, 768, (x, y) => line([[x - 8, y + 2], [x + 30, y - 4]], 4, '#6a4430', 1), 813);
  put(1350, 868, (x, y) => deer(x, y, .9, -1), 868);
  put(1388, 872, (x, y) => giantTree(x, y, .42, .16, '#1f6058'), 872);
  put(1176, 946, (x, y) => { P([[x - 36, y - 2], [x + 30, y - 14], [x + 34, y - 1], [x - 32, y + 11]], '#8a5a3a', { ang: .1 }); E(x + 32, y - 8, 5, 8, '#d9b280'); ink(ell(x + 32, y - 8, 2.5, 4, 8), .9); mushroom(x - 8, y - 6, 4); mushroom(x + 2, y - 9, 3); });
  for (const [x, y, r] of [[1088, 912, 13], [1122, 914, 9], [1296, 912, 11], [1150, 990, 13], [1262, 954, 15], [1340, 942, 14], [1086, 870, 11], [1376, 902, 13], [1200, 834, 9], [1066, 940, 10]]) put(x, y, () => bush(x, y, r, pick(['#2f7a48', '#3f8a44', '#256a4c'])));
  for (const [x, y, r] of [[1096, 918, 17], [1280, 922, 15], [1150, 838, 13], [1232, 930, 14], [1062, 884, 14], [1318, 862, 12], [1196, 968, 16], [1090, 1000, 14]]) put(x, y, () => fern(x, y, r, pick(['#6fb054', '#4f9a50'])));
  for (const [x, y, r, c] of [[1214, 890, 15, '#3f8a44'], [1300, 908, 18, '#256a4c'], [1076, 908, 12, '#2f7a48']]) put(x, y, () => { bush(x, y, r, c); fern(x + 8, y + 6, r, '#6fb054'); }, y + 8);
  for (const [x, y] of [[1140, 866], [1254, 868], [1292, 968], [1074, 962]]) put(x, y, () => { mushroom(x, y, 5); mushroom(x + 9, y + 3, 3.4); });
  for (let i = 0; i < 46; i++) Qu.push({ z: 2000, fn: () => { const x = R(1070, 1380), y = R(720, 990); glow(x, y, 9, '255,240,140', .75); g.fillStyle = '#fff9c8'; g.beginPath(); g.arc(x, y, 1.5, 0, TAU); g.fill(); } });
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
  for (const [X, Y] of [[894, 920], [966, 924], [950, 898], [820, 862], [1012, 868], [880, 852], [920, 958], [1060, 966]]) put(X, Y, (x, y) => person(x, y, 1.05));
  for (const [x, y] of [[872, 902], [982, 934], [790, 862], [1040, 860]]) put(x, y, () => lamp(x, y));
  for (const [x, y, r] of [[730, 920, 16], [712, 896, 11], [1058, 920, 13], [1042, 1002, 15], [746, 980, 14], [870, 1030, 14], [1000, 1040, 12], [760, 1010, 10]]) put(x, y, () => leafTree(x, y, r, pick(['#6f9c3f', '#8cac45', '#5d8c42'])));
  for (const [X, Y] of [[880, 964], [1000, 950]]) put(X, Y, (x, y) => { fence(x - 18, y, x + 18, y); flowers(x, y - 5, 16, 5, 12); });
}
function seams() {
  road([[896, 372], [930, 392], [968, 410], [1010, 402], [1040, 360]], 7); road([[690, 250], [640, 330], [646, 430], [640, 470], [590, 488], [556, 578]], 7); road([[1270, 470], [1262, 420]], 7); road([[1284, 664], [1240, 700], [1190, 712], [1150, 736]], 7); road([[716, 836], [716, 862]], 7);
  for (const [x, y, h] of [[566, 392, 32], [586, 420, 26], [610, 436, 34], [682, 452, 24], [540, 420, 26], [708, 462, 20]]) put(x, y, () => spruce(x, y, h, y < 430));
  for (const [x, y, r, c] of [[960, 404, 12, '#8cac45'], [936, 424, 9, '#6f9c3f'], [1180, 494, 11, '#c9b23c'], [1190, 712, 12, '#a7a93f'], [1212, 726, 14, '#6f9c3f'], [712, 868, 1, '#6f9c3f'], [700, 872, 13, '#6f9c3f'], [672, 848, 15, '#5d8c42'], [520, 800, 13, '#5d8c42'], [1052, 738, 10, '#6f9c3f']]) if (r > 1) put(x, y, () => leafTree(x, y, r, c));
  for (const [x, y, r] of [[1232, 505, 9], [1176, 455, 10], [690, 468, 9], [1010, 440, 8], [714, 720, 9]]) put(x, y, () => bush(x, y, r, pick(['#8fae4a', '#6f9c3f'])));
  for (const [x, y, r] of [[470, 560, 9], [650, 862, 11], [1430, 640, 10], [1240, 240, 9]]) put(x, y, () => rock(x, y, r));
  put(960, 396, (x, y) => person(x, y, 1.05)); put(646, 468, (x, y) => person(x, y, 1.05));
}
function globe() {
  // light from the upper left, the far side falling into blue shadow
  g.save(); planet(); g.clip(); g.globalCompositeOperation = 'multiply';
  const gr = g.createRadialGradient(CX - 150, CY - 170, PR * .45, CX - 90, CY - 110, PR * 1.34); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.5, '#ffffff'); gr.addColorStop(.8, '#ded6ee'); gr.addColorStop(1, '#8f8cc8'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'screen'; const hl = g.createRadialGradient(CX - 210, CY - 250, 10, CX - 210, CY - 250, 420); hl.addColorStop(0, 'rgba(255,225,150,.2)'); hl.addColorStop(1, 'rgba(255,225,150,0)'); g.fillStyle = hl; g.fillRect(0, 0, W, H);
  g.restore();
  line(ell(CX, CY, PR - 5, PR - 5, 90, 3.3, 5.1), 3.5, '#eafff4', .7); line(ell(CX, CY, PR - 2, PR - 2, 60, .2, 1.4), 4, '#ff9e8a', .55);
}
function paper() {
  const im = g.getImageData(0, 0, W, H), d = im.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, tooth = vn(x / 1.7, y / 1.7), grain = vn(x / 2.2 + 40, y / 2.2), broad = fbm(x / 130, y / 130) - .5;
    const k = 1 + (grain - .5) * .1 + broad * .06, hole = Math.max(0, tooth - .66) * .55;
    for (let c = 0; c < 3; c++) { let v = d[i + c] * k; v += ([250, 238, 214][c] - v) * hole * .45; d[i + c] = v; }
  }
  g.putImageData(im, 0, 0);
}
function outline() { ink(ell(CX, CY, PR, PR, 220), 2.4, '#16313f'); for (let i = 0; i < 900; i++) { const a = R(0, TAU), x = CX + Math.cos(a) * (PR - 1), y = CY + Math.sin(a) * (PR - 1); if (y > H) continue; const c = groundAt(CX + Math.cos(a) * (PR - 5), Math.min(H - 1, CY + Math.sin(a) * (PR - 5))), L = R(4, 9); line([[x, y], [x + Math.cos(a + R(-.5, .5)) * L, y + Math.sin(a + R(-.5, .5)) * L]], 1.3, dk(c, .25), .9); } }

sky(); skyThings(); redDust(); cloudrest();
rimLife(); Qu.sort((a, b) => a.z - b.z); const rimQ = Qu.splice(0);
ground(); water(); outline();
globe();
for (const q of rimQ) q.fn();
seams(); hearthmoor(); frostfjord(); oasis(); lantern(); porchlight(); wildwood();
kelpHollow();
Qu.sort((a, b) => a.z - b.z); for (const q of Qu) q.fn();
paper();
