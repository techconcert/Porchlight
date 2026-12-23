// ---------- the planet and its nine places ----------
const PX = 955, PY = 655, PRX = 850, PRY = 415;
const vn = (() => { const T = []; for (let i = 0; i < 4096; i++) T.push(rnd()); const at2 = (x, y) => T[((x & 63) * 64 + (y & 63))]; return (x, y) => { const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); return (at2(X, Y) * (1 - sx) + at2(X + 1, Y) * sx) * (1 - sy) + (at2(X, Y + 1) * (1 - sx) + at2(X + 1, Y + 1) * sx) * sy; }; })();
const fbm = (x, y) => vn(x, y) * .6 + vn(x * 2.7, y * 2.7) * .28 + vn(x * 7, y * 7) * .12;
const LANDS = [
  [430, 380, '#eef1f8'], [280, 470, '#e6ecf6'], [540, 470, '#e9eef6'], [690, 350, '#b4c4a0'],
  [930, 370, '#a6c75c'], [1175, 485, '#adc660'], [1100, 410, '#b9c95f'], [1270, 440, '#e3cd78'], [1470, 430, '#f4d690'], [1660, 520, '#f0c97f'], [1290, 320, '#ecd283'],
  [330, 700, '#8cc48c'], [190, 620, '#a9c9a8'], [480, 850, '#8ec577'],
  [800, 940, '#a3cc68'], [1070, 950, '#a8cc66'],
  [1330, 800, '#6ea855'], [1540, 720, '#5b9450'], [1500, 920, '#649e52'], [1700, 690, '#6a9f55'],
].map(([x, y, c]) => [x, y, rgb(c)]);
function landColor(x, y) {
  const wx = x + (fbm(x / 70, y / 70) - .5) * 120, wy = y + (fbm(x / 70 + 31, y / 70 + 7) - .5) * 120;
  let r = 0, gg = 0, b = 0, s = 0;
  for (const [X, Y, c] of LANDS) { const d = (wx - X) ** 2 + ((wy - Y) * 1.25) ** 2 + 400, w = 1 / (d * d * d * d); r += c[0] * w; gg += c[1] * w; b += c[2] * w; s += w; }
  return [r / s, gg / s, b / s];
}
const inPlanet = (x, y, k = 1) => ((x - PX) / (PRX * k)) ** 2 + ((y - PY) / (PRY * k)) ** 2 < 1;
const planetPath = () => path(ell(PX, PY, PRX, PRY, 180));
function rim(th, inset = 6) { const t = th * Math.PI / 180, s = Math.sin(t), c = Math.cos(t); const lean = Math.atan2(s / PRX, c / PRY); return [PX + s * PRX - Math.sin(lean) * inset, PY - c * PRY + Math.cos(lean) * inset, lean]; }
const clamp = (a, m) => Math.max(-m, Math.min(m, a));

function sky() {
  const gr = g.createRadialGradient(PX, PY, 300, PX, PY, 1150);
  gr.addColorStop(0, '#a9b7de'); gr.addColorStop(.42, '#7a86bd'); gr.addColorStop(.66, '#424a82'); gr.addColorStop(1, '#1e2148');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // warm dusk behind the west, violet dust around the red moon
  glow(120, 520, 620, '255,170,130', .28); glow(1748, 174, 330, '190,90,150', .5); glow(1500, 40, 300, '110,80,170', .35);
  // pencil strokes that circle the world
  for (let i = 0; i < 9000; i++) { const x = R(0, W), y = R(0, H); if (inPlanet(x, y)) continue; const a = Math.atan2((y - PY) / PRY, (x - PX) / PRX) + Math.PI / 2; const L = R(8, 30); g.strokeStyle = rnd() < .5 ? '#c9d2f5' : '#171a3e'; g.globalAlpha = R(.05, .17); g.lineWidth = R(.7, 1.3); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L * .6); g.stroke(); }
  g.globalAlpha = 1;
  for (let i = 0; i < 420; i++) { const x = R(0, W), y = R(0, H); if (inPlanet(x, y, 1.12)) continue; g.globalAlpha = R(.35, .95); g.fillStyle = '#fff3cd'; g.beginPath(); g.arc(x, y, R(.5, 1.7), 0, TAU); g.fill(); }
  g.globalAlpha = 1;
  for (let i = 0; i < 38; i++) { const x = R(20, W - 20), y = R(20, 360); if (!inPlanet(x, y, 1.15)) star(x, y, R(4, 9), R(.6, 1)); }
  // aurora over the fjord
  g.save(); g.globalCompositeOperation = 'screen';
  for (const [y0, col, al, amp] of [[235, '80,235,170', .5, 34], [190, '90,200,235', .34, 26], [150, '170,120,240', .28, 22]]) {
    for (let x = 30; x < 610; x += 4) { const t = (x - 30) / 580, y = y0 - Math.sin(t * 3.4 + y0) * amp - t * 70, h = 55 + 45 * fbm(x / 23, y0); const lg = g.createLinearGradient(0, y - h, 0, y + 14); lg.addColorStop(0, `rgba(${col},0)`); lg.addColorStop(.8, `rgba(${col},${al * Math.sin(Math.PI * t) * (.55 + .7 * vn(x / 11, y0))})`); lg.addColorStop(1, `rgba(${col},0)`); g.fillStyle = lg; g.fillRect(x, y - h, 4.4, h + 14); }
  }
  g.restore();
  // shooting star
  const lg = g.createLinearGradient(1330, 20, 1440, 62); lg.addColorStop(0, 'rgba(255,240,200,0)'); lg.addColorStop(1, 'rgba(255,240,200,.95)'); g.strokeStyle = lg; g.lineWidth = 2.4; g.beginPath(); g.moveTo(1330, 20); g.lineTo(1440, 62); g.stroke(); star(1442, 63, 8);
  // atmosphere halo
  for (const [k, al] of [[1.085, .12], [1.05, .17], [1.022, .26]]) { g.fillStyle = `rgba(215,235,255,${al})`; path(ell(PX, PY, PRX * k, PRY * k, 160)); g.fill(); }
  for (let i = 0; i < 700; i++) { const a = R(0, TAU), k = R(1.01, 1.11); line(ell(PX, PY, PRX * k, PRY * k, 5, a, a + R(.02, .06)), 1, '#e8f2ff', R(.15, .5)); }
}
function ground() {
  const off = document.createElement('canvas'); off.width = W; off.height = H; const o = off.getContext('2d'); const im = o.createImageData(W, H);
  for (let y = 230; y < H; y++) for (let x = 95; x < 1815; x++) {
    if (!inPlanet(x, y)) continue;
    const c = landColor(x, y), i = (y * W + x) * 4, n = (fbm(x / 26, y / 26) - .5) * 26;
    // globe shading: warm upper left, violet toward the lower right limb
    const u = (x - PX) / PRX, v = (y - PY) / PRY, rr = u * u + v * v, sh = Math.max(0, rr - .5) * .55 * Math.max(0, .55 + u * .5 + v * .6), hi = Math.max(0, .5 - ((u + .35) ** 2 + (v + .45) ** 2)) * .25;
    const tgt = [70, 55, 120];
    for (let k = 0; k < 3; k++) { let val = c[k] + n; val += (tgt[k] - val) * sh; val += (255 - val) * hi * [1, .9, .55][k]; im.data[i + k] = val; }
    im.data[i + 3] = 255;
  }
  o.putImageData(im, 0, 0);
  g.drawImage(off, 0, 0);
  g.save(); planetPath(); g.clip();
  // pencil grain that follows the curve of the world
  for (let i = 0; i < 17000; i++) {
    const x = R(100, 1810), y = R(235, 1075); if (!inPlanet(x, y)) continue;
    const c = hex(landColor(x, y)), a = (x - PX) / PRX * .7 - .15 + R(-.12, .12), L = R(5, 14);
    g.strokeStyle = rnd() < .55 ? dk(c, .26) : lt(c, .55); g.globalAlpha = R(.25, .6); g.lineWidth = R(.7, 1.2); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * L / 2, y + Math.sin(a) * L / 2 - 1.5, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 5200; i++) { const a = R(0, TAU), k = 1 - Math.pow(rnd(), 2.4) * .2, x = PX + Math.cos(a) * PRX * k, y = PY + Math.sin(a) * PRY * k; const t = a + Math.PI / 2 + .55, L = R(8, 18), dx = Math.cos(t) * PRX, dy = Math.sin(t) * PRY, n = Math.hypot(dx, dy); g.strokeStyle = '#3b3274'; g.globalAlpha = (k - .8) * 2.1 * R(.4, 1); g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx / n * L, y + dy / n * L); g.stroke(); }
  g.globalAlpha = 1;
  // tufts and pebbles
  for (let i = 0; i < 900; i++) { const x = R(130, 1780), y = R(260, 1060); if (!inPlanet(x, y, .98)) continue; const c = hex(landColor(x, y)), [r, gg, b] = rgb(c); if (gg > r + 8) line([[x - 3, y - 3], [x, y + 1], [x, y - 5], [x, y + 1], [x + 3, y - 3]], .9, dk(c, .45), .7); else if (b > r) line(bez([x - 8, y], [x - 3, y - 3], [x + 3, y - 3], [x + 8, y]), .9, '#9fb0d8', .8); else { g.fillStyle = dk(c, .3); g.globalAlpha = .5; g.fillRect(x, y, 2, 1.5); g.globalAlpha = 1; } }
  g.restore();
}
// rounded hill drawn on the ground
function hill(x, y, rx, ry) { const c = hex(landColor(x, y)); const p = [...bez([x - rx, y], [x - rx * .55, y - ry * 1.35], [x + rx * .5, y - ry * 1.35], [x + rx, y])]; g.save(); path(p, false); const gr = g.createLinearGradient(0, y - ry, 0, y + 4); gr.addColorStop(0, lt(c, .28)); gr.addColorStop(1, c + '00'); g.fillStyle = gr; g.fill(); g.clip(); hatch(x, y - ry, x + rx, y, 1.1, 3.4, dk(c, .35), .45); g.restore(); line(p, 1, dk(c, .5), .6); }
function road(pts, w = 9) {
  const p = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)]; p.push(...bez(b, [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6], [c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6], c, 12)); }
  const c = hex(landColor(...pts[pts.length >> 1])), dirt = mix('#e9cc96', c, .18);
  line(p, w + 2.5, dk(c, .3), .7); line(p, w, dirt, 1); for (let i = 2; i < p.length; i += 3) { g.fillStyle = dk(dirt, .25); g.fillRect(p[i][0] + R(-w / 3, w / 3), p[i][1] + R(-2, 2), 2, 1.4); }
}
const spline = pts => { const p = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)]; p.push(...bez(b, [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6], [c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6], c, 14)); } return p; };
const BAY = spline([[700, 640], [722, 575], [800, 522], [900, 505], [1010, 512], [1110, 540], [1185, 595], [1196, 660], [1160, 725], [1090, 768], [1010, 782], [930, 772], [850, 790], [770, 765], [715, 710], [700, 640]]);
function taper(pts, w0, w1, extra, col) { const p = spline(pts); g.strokeStyle = col; g.lineCap = 'round'; for (let i = 1; i < p.length; i++) { g.lineWidth = w0 + (w1 - w0) * i / p.length + extra; g.beginPath(); g.moveTo(...p[i - 1]); g.lineTo(...p[i]); g.stroke(); } }
const FJORD = [[760, 590], [660, 535], [560, 505], [500, 440], [430, 415], [400, 350], [352, 330]];
const CANAL = [[730, 690], [640, 690], [570, 725], [505, 760], [470, 830], [395, 870], [350, 935], [330, 1000]];
const BROOK = [[1170, 655], [1260, 690], [1340, 755], [1455, 790], [1480, 865], [1440, 935], [1465, 1000], [1450, 1050]];
function water() {
  g.save(); planetPath(); g.clip();
  const all = (extra, col) => { taper(FJORD, 92, 20, extra, col); taper(CANAL, 46, 22, extra, col); taper(BROOK, 42, 18, extra, col); g.lineWidth = extra; g.strokeStyle = col; path(BAY); if (extra > 0) g.stroke(); };
  all(26, '#7d6a68'); all(22, '#f1dcaa'); all(8, '#eafaf6');
  all(2, '#66c4d2');
  path(BAY); g.fillStyle = '#66c4d2'; g.fill();
  taper(FJORD, 62, 10, 0, '#4fa3c6'); taper(CANAL, 24, 10, 0, '#4fb0c6'); taper(BROOK, 20, 8, 0, '#55b4c8');
  // the clear deep heart of the bay
  g.save(); path(BAY); g.clip();
  const gr = g.createRadialGradient(945, 660, 20, 945, 650, 270); gr.addColorStop(0, '#1d6e93'); gr.addColorStop(.62, '#2e92ab'); gr.addColorStop(.88, '#55bec5'); gr.addColorStop(1, '#a6e3d5'); g.fillStyle = gr; g.fillRect(690, 500, 520, 300);
  g.fillStyle = 'rgba(190,245,240,.09)'; for (const X of [790, 900, 1040, 1120]) { path([[X, 500], [X + 40, 500], [X - 30, 800], [X - 110, 800]]); g.fill(); }
  for (let i = 0; i < 1500; i++) { const x = R(700, 1200), y = R(505, 790); g.strokeStyle = rnd() < .5 ? '#0f4e77' : '#b4f0ec'; g.globalAlpha = R(.1, .34); g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(6, 18), y - R(2, 7)); g.stroke(); }
  g.globalAlpha = 1; g.restore();
  // surface ripples
  for (let i = 0; i < 90; i++) { const a = R(0, TAU), k = R(.86, .95), x = 945 + Math.cos(a) * 248 * k, y = 648 + Math.sin(a) * 140 * k; line(bez([x - 9, y], [x - 4, y - 3], [x + 4, y - 3], [x + 9, y]), 1.3, '#e9fdfa', .8); }
  for (const pts of [FJORD, CANAL, BROOK]) { const p = spline(pts); for (let i = 6; i < p.length; i += 6) { const [x, y] = p[i]; line([[x - 7 + R(-4, 4), y], [x + 5, y + 1]], 1.3, '#e9fdfa', .85); } }
  g.restore();
}
function limb() {
  // cliffs and surf along the underside, so the world reads as a globe
  const top = ell(PX, PY, PRX, PRY, 120, .12, Math.PI - .12), bot = top.map(([x, y], i) => [x, y + 26 * Math.sin(Math.PI * i / 120) + 4 + 7 * vn(i / 3, 5)]).reverse();
  P([...top, ...bot], '#9c7270', { ang: 1.5, tex: () => { for (let i = 1; i < 120; i += 2) { const [x, y] = top[i]; line([[x, y + 3], [x + R(-4, 4), y + R(10, 34)]], 1, '#5c3f55', .7); } } });
  line(top, 4, '#7fae55', .95);
  for (let i = 4; i < 118; i += 3) { const [x, y] = bot[i]; cloud(x, y + 12, R(36, 74), R(11, 20), .9, pick(['#cfd4f0', '#e4def0'])); }
  ink(ell(PX, PY, PRX, PRY, 180), 1.8);
}
function edgeFalls() {
  for (const [x, w] of [[372, 30], [1452, 28]]) {
    const y = PY + PRY * Math.sqrt(1 - ((x - PX) / PRX) ** 2) - 6;
    const p = [...bez([x - w / 2, y - 6], [x - w / 2 - 6, y + 10], [x - w * .8, y + 40], [x - w, y + 90]), ...bez([x + w, y + 90], [x + w * .8, y + 40], [x + w / 2 + 6, y + 10], [x + w / 2, y - 6])];
    const gr = g.createLinearGradient(0, y, 0, y + 90); gr.addColorStop(0, '#7fd0e0'); gr.addColorStop(1, 'rgba(225,240,255,.15)'); g.fillStyle = gr; path(p); g.fill();
    for (let i = -w / 2; i <= w / 2; i += 5) line(bez([x + i, y - 4], [x + i * 1.1, y + 20], [x + i * 1.5, y + 40], [x + i * 1.8, y + R(50, 88)], 8), 1.2, '#ffffff', .85);
    cloud(x - 8, y + 78, w * 2.6, 22, .95);
  }
}
function rimLife() {
  // Frostfjord peaks standing on the north-west horizon
  for (const [th, w, h, s] of [[-66, 96, 74], [-55, 150, 122], [-43, 118, 92], [-31, 140, 108], [-19, 90, 62]]) { const [x, y, a] = rim(th, 16); mountain(x, y, w, h, clamp(a, .75)); }
  for (const th of [-77, -73, -61, -59, -49, -37, -35, -25, -23, -14]) { const [x, y, a] = rim(th + R(-1, 1), R(4, 18)); spruce(x, y, R(30, 52), true, clamp(a, .85)); }
  // Hearthmoor woods
  for (const th of [-10, -8, -5, 6, 8.5, 11, 15, 19]) { const [x, y, a] = rim(th, R(4, 12)); leafTree(x, y, R(13, 19), pick(['#6f9c3f', '#8cac45', '#5d8c42', '#a7a93f']), a); }
  { const [x, y, a] = rim(14, 10); thatch(x, y, 30, a); }
  // dunes and palms of the east
  for (const [th, w, h] of [[34, 150, 30], [47, 180, 40], [60, 140, 32], [68, 90, 24]]) { const [x, y, a] = rim(th, 16); at(x, y, a, 1, () => {
    const crest = bez([-w / 2, 8], [-w * .2, -h * .2], [-w * .05, -h], [w * .14, -h]);
    const lee = bez([w * .14, -h], [w * .24, -h * .9], [w * .34, -h * .1], [w / 2, 8]);
    const base = bez([w / 2, 8], [w * .2, 20], [-w * .2, 20], [-w / 2, 8]);
    P([...crest, ...lee, ...base], '#f4d189', { w: 0, ang: .35 });
    g.save(); path([...lee, ...bez([w / 2, 8], [w * .2, 12], [w * .06, -h * .4], [w * .14, -h])]); g.fillStyle = 'rgba(196,130,70,.55)'; g.fill(); g.restore();
    line([...crest, ...lee], 1.2); line(bez([w * .14, -h], [w * .06, -h * .5], [w * .22, -h * .2], [w * .14, 6]), .9);
  }); }
  for (const [th, h] of [[26, 52], [37, 66], [40, 48], [51, 60], [63, 70], [70, 52]]) { const [x, y, a] = rim(th, 10); palm(x, y, h, R(-14, 14), clamp(a * .9, .8)); }
  { const [x, y, a] = rim(54, 24); mudhouse(x, y, 30, 22, false, clamp(a, .7)); }
  // Wildwood crowns fanning out in the south-east
  for (const [th, s] of [[84, .5], [95, .66], [108, .56]]) { const [x, y, a] = rim(th, 30); giantTree(x, y, s, clamp(a * .5, .6), pick(['#4a8440', '#3f7a45', '#5b9138'])); }
  for (const th of [76, 80, 89, 102, 115, 121, 128, 135]) { const [x, y, a] = rim(th, 8); leafTree(x, y, R(16, 22), pick(['#4a8440', '#35704a', '#6c9a3a']), clamp(a * .6, .75)); }
  // Lantern Valley's western ridges
  for (const th of [-101]) { const [x, y, a] = rim(th, 12); if (th % 2) spruce(x, y, 44, false, clamp(a * .5, .5)); else blossom(x, y, R(17, 22), clamp(a * .5, .6)); }
}

function frostfjord() {
  // cliffs of the fjord
  for (const [x, y, r] of [[388, 318, 12], [465, 385, 13], [545, 448, 10], [350, 400, 9], [455, 478, 12], [590, 545, 10], [650, 500, 9]]) rock(x, y, r, '#aeb3cc');
  road([[250, 500], [300, 455], [372, 425], [360, 370]], 6); road([[575, 370], [630, 395], [615, 440], [700, 470]], 6);
  for (const [x, y, h] of [[255, 405, 46], [280, 390, 36], [232, 432, 34], [500, 330, 44], [522, 345, 34], [478, 312, 32], [690, 395, 46], [712, 420, 36], [668, 372, 34], [218, 505, 40], [244, 525, 30]]) spruce(x, y, h);
  longhouse(322, 382, 54); longhouse(560, 368, 58); longhouse(645, 440, 56); longhouse(306, 448, 64); longhouse(576, 428, 62);
  longhouse(392, 478, 60); longhouse(276, 520, 52); longhouse(462, 540, 62); longhouse(358, 556, 54);
  // drying racks
  for (const [x, y] of [[420, 376], [520, 572]]) { for (const X of [-22, 0, 22]) line([[x + X - 4, y], [x + X, y - 20], [x + X + 4, y]], 1.8, '#6e4a30', 1); line([[x - 26, y - 19], [x + 26, y - 19]], 2.2, '#6e4a30', 1); for (let X = -18; X <= 18; X += 7) P([[x + X - 2, y - 18], [x + X + 2, y - 18], [x + X + 1, y - 7], [x + X - 2, y - 10]], '#c9ab8a', { w: .7 }); }
  for (const [x, y] of [[300, 566], [330, 473], [604, 388]]) { glow(x, y - 5, 22, '255,150,50', .7); for (const d of [-5, 0, 5]) line([[x - d, y], [x + d, y - 5]], 2.4, '#5a3a28', 1); P([[x - 5, y - 3], [x - 1, y - 14], [x + 1, y - 8], [x + 4, y - 12], [x + 5, y - 3]], '#ff9a2e', { w: .7 }); }
  longship(495, 462, .9, -1); longship(648, 540, 1.05, 1);
  for (const [x, y] of [[372, 338], [415, 402], [530, 478], [480, 425], [590, 515], [700, 566]]) P([[x - 8, y], [x - 3, y - 6], [x + 6, y - 4], [x + 9, y + 1], [x, y + 3]], '#f2f7ff', { w: .7 });
  for (const [x, y] of [[345, 455], [412, 492], [296, 462], [590, 450], [628, 444], [500, 550]]) person(x, y);
  for (const [x, y, h] of [[240, 570, 38], [265, 582, 28], [415, 540, 30], [662, 468, 28], [530, 392, 30], [222, 475, 30]]) spruce(x, y, h);
}
function hearthmoor() {
  hill(800, 325, 80, 40); hill(1180, 345, 90, 46); hill(1010, 290, 100, 36);
  const field = (p, col, ang) => P(p, col, { shade: 0, tex: (a, b, c, d) => { for (let t = -200; t < c - a + 100; t += 8) line([[a + t, b], [a + t + (d - b) * ang, d]], 2.4, dk(col, .28), .8); for (let t = -196; t < c - a + 100; t += 8) line([[a + t, b], [a + t + (d - b) * ang, d]], 1.2, lt(col, .5), .9); } });
  field([[812, 318], [872, 300], [896, 330], [834, 350]], '#e9bd45', .5); field([[876, 299], [912, 289], [930, 316], [899, 328]], '#a8793f', .5);
  field([[1142, 432], [1215, 425], [1236, 468], [1160, 478]], '#eac14a', -.4); field([[1220, 424], [1256, 421], [1282, 462], [1241, 467]], '#86ab45', -.4);
  road([[760, 420], [850, 395], [920, 410], [975, 385], [1060, 405], [1140, 385], [1250, 395], [1330, 440]], 11); road([[975, 385], [965, 430], [1000, 480], [990, 505]], 9); road([[850, 395], [870, 350], [850, 300]], 7);
  for (const [x, y, r] of [[1085, 302, 15], [1062, 292, 12], [878, 290, 12], [1235, 350, 16], [1258, 368, 12]]) leafTree(x, y, r, pick(['#6f9c3f', '#8cac45', '#a7a93f']));
  thatch(906, 345, 38); thatch(1048, 338, 36); keep(978, 380); thatch(792, 385, 40); thatch(1125, 372, 40);
  thatch(856, 440, 44); thatch(1045, 447, 42); thatch(920, 482, 40); thatch(1110, 452, 38); thatch(765, 455, 36);
  // well
  Q(988, 432, 16, 10, '#b9b0aa', { w: .9 }); line([[990, 432], [990, 415]], 1.6); line([[1002, 432], [1002, 415]], 1.6); P([[985, 417], [996, 407], [1007, 417]], '#b07f2c', { w: .9 });
  fence(1150, 505, 1248, 498); fence(1150, 505, 1138, 482); fence(1248, 498, 1262, 484);
  sheep(1165, 494, .9); sheep(1198, 488, .85, -1); sheep(1228, 494, .9); sheep(1186, 512, 1); 
  fence(770, 500, 850, 493); for (const [x, y] of [[902, 392], [955, 418], [1020, 402], [1088, 420], [830, 462], [940, 500]]) person(x, y);
  // hay cart
  Q(878, 388, 26, 10, '#a9763f'); P(scallop(891, 384, 14, 7, 7, .2), '#e9bd45', { w: .9 }); E(883, 401, 5, 5, '#7a5236'); E(899, 401, 5, 5, '#7a5236');
  for (const [x, y] of [[745, 395], [722, 415], [1182, 420], [818, 500]]) bush(x, y, 10, '#6f9c3f');
  flowers(800, 418, 22, 9, 18); flowers(1090, 492, 20, 10, 14); flowers(1010, 470, 16, 7, 10);
}
function oasis() {
  for (const [x, y, w] of [[1310, 372, 90], [1600, 405, 110], [1665, 575, 90], [1290, 572, 70]]) { line(bez([x - w / 2, y], [x - w * .15, y - 22], [x + w * .1, y - 24], [x + w / 2, y + 4]), 1.6, '#b88a4e', .9); g.save(); path([...bez([x - w / 2, y], [x - w * .15, y - 22], [x + w * .1, y - 24], [x + w / 2, y + 4]), [x, y + 16]]); g.clip(); hatch(x - 6, y - 20, x + w / 2, y + 16, 1.2, 3, '#c48f50', .6); g.restore(); }
  road([[1250, 430], [1330, 470], [1360, 535], [1470, 548], [1600, 530], [1665, 540]], 8);
  mudhouse(1398, 405, 40, 28, true); mudhouse(1462, 388, 36, 26); mudhouse(1526, 404, 44, 30, true); mudhouse(1588, 448, 36, 24);
  palm(1365, 432, 62, -12); palm(1562, 436, 56, 16); palm(1430, 420, 46, -8);
  const pool = blob(1474, 468, 92, 34, .13);
  P(blob(1474, 470, 108, 43, .13), '#9dbb5a', { w: .9 }); P(pool, '#38bcc0', { ang: 0, sp: 4, tex: () => { g.fillStyle = 'rgba(25,100,140,.35)'; path(blob(1480, 474, 56, 18, .1)); g.fill(); for (let i = 0; i < 14; i++) { const x = R(1400, 1545), y = R(448, 490); line([[x, y], [x + R(6, 14), y]], 1.2, '#dffcf4', .9); } } });
  for (const [x, y] of [[1392, 484], [1552, 476], [1420, 500], [1500, 505]]) fern(x, y, 11, '#4f8f45');
  mudhouse(1336, 470, 40, 28); mudhouse(1330, 522, 32, 22); mudhouse(1406, 533, 42, 28, true); mudhouse(1600, 508, 44, 28, true); mudhouse(1655, 470, 30, 22);
  palm(1368, 500, 64, -20); palm(1582, 482, 74, 18); palm(1545, 505, 50, 12); palm(1672, 525, 58, 14); palm(1300, 450, 48, -8);
  camel(1248, 556, 1.05, 1, true); camel(1300, 562, 1.1, 1, true); camel(1352, 566, .95, 1); person(1385, 568, 1.2, '#f3ead8');
  // well and market awning
  P([[1466, 525], [1476, 512], [1512, 512], [1522, 525]], '#d0604a', { w: .9, tex: (a, b, c, d) => { for (let X = a + 6; X < c; X += 11) line([[X, b], [X, d]], 4, '#fbe9c4'); } }); line([[1470, 525], [1470, 540]], 1.6); line([[1518, 525], [1518, 540]], 1.6);
  for (let i = 0; i < 4; i++) E(1478 + i * 11, 537, 4.5, 5, pick(['#b3662c', '#c98f56', '#3f8a94']), { w: .8 });
  for (const [x, y] of [[1380, 455], [1455, 420], [1520, 540], [1630, 520], [1365, 545]]) person(x, y);
}
function karst(x, y, w, h) {
  const p = [...bez([x - w * .72, y], [x - w * .42, y - h * .12], [x - w * .62, y - h], [x - w * .04, y - h]), ...bez([x - w * .04, y - h], [x + w * .58, y - h * .98], [x + w * .34, y - h * .16], [x + w * .72, y])];
  shadow(x, y, w * .8, 9);
  P(p, '#a29c9a', { w: 1.6, ang: 1.45, sp: 3, tex: () => { for (let i = 0; i < 11; i++) { const X = x + R(-.3, .3) * w, Y = y - R(.2, .75) * h; line(bez([X, Y], [X + 2, Y + 8], [X - 2, Y + 14], [X + R(-3, 3), Y + R(18, 30)]), 1, '#514c63', .9); } } });
  P(scallop(x - 1, y - h + 7, w * .34, 12, 8, .3), '#5f9a5a', { w: .9 }); bush(x + w * .26, y - h * .34, 8, '#548f55');
  line([[x + 2, y - h - 2], [x + 6, y - h - 16]], 2, '#5a3a28', 1); P(scallop(x + 8, y - h - 18, 13, 6, 6, .3), '#3f7a50', { w: .9 });
  for (const dx of [-w * .5, -w * .1, w * .35]) bush(x + dx, y - 3, R(10, 14), pick(['#6aa862', '#7fb56a', '#548f55']));
}
function lantern() {
  karst(168, 650, 56, 112); karst(216, 618, 40, 74); karst(132, 690, 42, 76);
  hill(250, 640, 80, 48); hill(440, 615, 90, 40);
  // stepped rice paddies: a little terraced hill
  shadow(314, 866, 84, 30, .22);
  [[318, 862, 86, 36], [306, 846, 64, 27], [298, 831, 44, 19], [292, 817, 26, 12]].forEach(([x, y, rx, ry], i) => {
    const top = blob(x, y, rx, ry, .07, 40);
    P(top.map(([X, Y]) => [X, Y + 11]), '#b59a78', { w: 1.1, ang: 1.5 });
    P(top, i % 2 ? '#9fce68' : '#b4d870', { w: 1.1, sp: 3.5 });
    P(blob(x, y - 1, rx - 8, ry - 5, .07, 40), i % 2 ? '#8fd0c8' : '#a3dbc4', { w: .8, ang: 0, sp: 4 });
    for (let Y = y - ry + 9; Y < y + ry - 6; Y += 7) for (let X = x - rx + 14; X < x + rx - 14; X += 8) { if (((X - x) / (rx - 12)) ** 2 + ((Y - y) / (ry - 7)) ** 2 < 1) line([[X - 2, Y - 3], [X, Y], [X + 2, Y - 3.5]], 1, '#3f7a40', .9); }
  });
  person(370, 874, 1); person(262, 860, .9);
  road([[190, 690], [260, 715], [340, 705], [430, 725], [470, 750], [560, 790], [640, 850], [720, 900]], 9); road([[260, 715], [290, 800], [385, 815], [430, 790]], 7);
  blossom(215, 612, 19); blossom(375, 600, 17); spruce(400, 615, 44, false); spruce(420, 628, 34, false);
  valleyHouse(208, 670, 36); valleyHouse(398, 658, 42); pagoda(300, 692); valleyHouse(482, 672, 40); valleyHouse(560, 648, 36);
  blossom(528, 685, 18); blossom(182, 720, 17);
  valleyHouse(228, 752, 44); valleyHouse(345, 768, 48); valleyHouse(430, 718, 38); valleyHouse(590, 786, 40); valleyHouse(545, 850, 44); valleyHouse(435, 920, 44);
  archBridge(505, 764, 78);
  // lantern strings
  for (const [a, b] of [[[185, 725], [285, 732]], [[360, 724], [450, 748]], [[505, 815], [615, 822]]]) { for (const [x, y] of [a, b]) line([[x, y], [x, y - 34]], 2, '#5a3a28', 1); const p = bez([a[0], a[1] - 34], [a[0] + 30, a[1] - 18], [b[0] - 30, b[1] - 18], [b[0], b[1] - 34], 10); line(p, .9); for (let i = 2; i < 10; i += 2) lanternBall(p[i][0], p[i][1] + 4, 3.2); }
  blossom(175, 795, 22); blossom(160, 818, 18); blossom(410, 800, 17); blossom(610, 735, 19); blossom(650, 790, 15); blossom(485, 935, 18); blossom(540, 905, 14); blossom(232, 850, 15);
  for (const [x, y] of [[275, 718], [322, 710], [380, 722], [445, 735], [300, 790], [590, 812], [560, 880]]) person(x, y);
  // sampan on the canal
  P([[558, 726], [592, 718], [584, 732], [566, 736]], '#8a5434'); P([...ell(575, 724, 9, 8, 8, Math.PI, TAU)], '#d9b36a', { w: .8 });
}
function wildwood() {
  for (const [x, y, r] of [[1232, 610, 16], [1270, 628, 20], [1318, 618, 15], [1665, 605, 20], [1700, 630, 18], [1235, 728, 17], [1210, 765, 14], [1712, 775, 24], [1668, 930, 20], [1250, 790, 20], [1620, 590, 18]]) leafTree(x, y, r, pick(['#4a8440', '#35704a', '#6c9a3a', '#88a43c']));
  for (const [x, y, h] of [[1285, 665, 50], [1680, 660, 56], [1230, 800, 46], [1700, 850, 52], [1352, 645, 40]]) spruce(x, y, h, false);
  giantTree(1405, 735, 1.02, 0, '#4f8a3c'); giantTree(1565, 712, .92, 0, '#3f7c48'); giantTree(1645, 815, 1.0, 0, '#5d9238');
  for (const [x, y] of [[1330, 670], [1480, 690], [1505, 735], [1300, 750], [1575, 740], [1620, 850], [1280, 880], [1580, 960], [1350, 985]]) { fern(x, y, R(12, 18)); if (rnd() < .6) for (let i = 0; i < 3; i++) mushroom(x + R(10, 26), y + R(-4, 6), R(3.5, 6)); }
  // sunlit clearings
  glow(1350, 835, 90, '255,240,160', .5); glow(1575, 905, 90, '255,240,160', .45);
  flowers(1330, 855, 50, 14, 26); flowers(1570, 935, 60, 16, 26);
  // fallen log and stepping stones
  P([[1258, 885], [1308, 872], [1312, 890], [1262, 903]], '#8a5a3a', { ang: .2 }); E(1260, 894, 6, 10, '#d9b27c', { w: 1 }); ink(ell(1260, 894, 3, 5), .8);
  for (const [x, y] of [[1445, 802], [1462, 790], [1480, 781]]) E(x, y, 9, 4.5, '#b9b6ae', { w: .9 });
  deer(1352, 848, 1.5, 1); deer(1418, 872, .9, -1, false);
  bear(1370, 955, 1.4, 1); fox(1560, 915, 1.35, -1);
  // owl on a low bough
  line([[1668, 778], [1600, 800]], 7, INK, 1); line([[1668, 778], [1600, 800]], 5, '#8a5a3a', 1); owl(1615, 795, 1.25);
  giantTree(1672, 935, .62, .06, '#4a8440'); leafTree(1548, 1003, 22, '#6c9a3a'); leafTree(1300, 1012, 20, '#4a8440'); leafTree(1262, 978, 16, '#88a43c'); leafTree(1612, 990, 18, '#35704a');
  for (let i = 0; i < 12; i++) { const x = R(1260, 1680), y = R(740, 960); glow(x, y, 7, '255,245,150', .9); g.fillStyle = '#fffbd0'; g.fillRect(x, y, 2, 2); }
  // rabbits
  for (const [x, y] of [[1525, 962], [1548, 970]]) { E(x, y - 6, 8, 6, '#d9c2a4', { w: .9 }); E(x + 7, y - 12, 4.5, 4.5, '#d9c2a4', { w: .9 }); E(x + 5, y - 20, 1.8, 6, '#d9c2a4', { w: .8 }); E(x + 9, y - 19, 1.8, 6, '#d9c2a4', { w: .8 }); g.fillStyle = INK; g.fillRect(x + 8, y - 13, 1.5, 1.5); E(x - 8, y - 6, 2.6, 2.6, '#fff', { w: .6 }); }
}
function porchlight() {
  hill(760, 1010, 80, 34); hill(1180, 990, 80, 36);
  road([[690, 830], [760, 842], [850, 838], [940, 830], [1040, 832], [1125, 815], [1190, 860]], 12); road([[760, 842], [790, 920], [880, 945], [990, 935], [1080, 940], [1150, 900], [1190, 860]], 9); road([[940, 830], [930, 890], [935, 944]], 8);
  // quay wall
  line(spline([[735, 770], [790, 790], [850, 800], [930, 786], [1010, 794], [1085, 783]]), 9, INK, 1); line(spline([[735, 770], [790, 790], [850, 800], [930, 786], [1010, 794], [1085, 783]]), 6.5, '#c9b7a6', 1);
  for (const [x0, y0, x1, y1] of [[800, 798, 778, 742], [920, 794, 930, 740], [1055, 795, 1085, 746]]) pier(x0, y0, x1, y1, 13);
  sailboat(742, 752, .8); sailboat(872, 778, .85, '#fff6e4', '#3f6c9a'); sailboat(988, 774, .75, '#f6d0b0', '#5a7f58'); sailboat(1135, 748, .85, '#fff6e4', '#b5563c');
  at(742, 862, 0, 1.14, () => harbourHouse(0, 0)); at(802, 874, 0, 1.14, () => harbourHouse(0, 0)); at(865, 870, 0, 1.14, () => harbourHouse(0, 0)); at(990, 870, 0, 1.14, () => harbourHouse(0, 0)); at(1052, 868, 0, 1.14, () => harbourHouse(0, 0));
  at(720, 918, 0, 1.14, () => harbourHouse(0, 0)); at(838, 925, 0, 1.14, () => harbourHouse(0, 0, 0, { gable: false, w: 46 })); at(1112, 882, 0, 1.14, () => harbourHouse(0, 0));
  at(773, 978, 0, 1.14, () => harbourHouse(0, 0)); at(890, 1000, 0, 1.14, () => harbourHouse(0, 0, 0, { gable: true })); at(985, 995, 0, 1.14, () => harbourHouse(0, 0, 0, { gable: false, w: 46 })); at(1072, 985, 0, 1.14, () => harbourHouse(0, 0)); at(1138, 955, 0, 1.14, () => harbourHouse(0, 0));
  // square with a clock-less bell post and market stall
  E(938, 935, 34, 12, '#e4d3b4', { w: .9 }); lamp(938, 936); 
  for (const [x, c] of [[1015, '#d0463c'], [1052, '#3f7fa8']]) { Q(x - 14, 928, 28, 10, '#a9763f'); line([[x - 13, 928], [x - 13, 912]], 1.6); line([[x + 13, 928], [x + 13, 912]], 1.6); P([[x - 18, 915], [x - 12, 904], [x + 12, 904], [x + 18, 915]], c, { w: .9, tex: (a, b, cc, d) => { for (let X = a + 6; X < cc; X += 12) line([[X, b], [X, d]], 5, '#fff3dc'); } }); }
  for (const [x, y] of [[718, 842], [835, 842], [905, 836], [1020, 840], [1100, 828], [800, 945]]) lamp(x, y);
  for (const [x, y] of [[782, 838], [925, 845], [930, 741], [1002, 838], [920, 930], [956, 940], [1040, 950], [875, 945], [1140, 855]]) person(x, y);
  // headland and lighthouse
  P(blob(1205, 865, 52, 20, .2), '#b9b2ab', { ang: 1.4 }); lighthouse(1206, 862);
  for (const [x, y, r] of [[690, 985, 16], [668, 952, 13], [830, 1028, 15], [1030, 1035, 14], [1178, 962, 17], [1200, 935, 12], [655, 905, 15], [940, 1040, 12]]) leafTree(x, y, r, pick(['#6f9c3f', '#5d8c42', '#8cac45']));
  const plot = (x, y) => { P([[x - 17, y - 13], [x + 15, y - 13], [x + 19, y + 3], [x - 20, y + 3]], '#a77c52', { w: .9 }); for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) E(x - 13 + i * 5.4 + j * .5, y - 9 + j * 4.6, 2.2, 1.8, j === 1 ? '#8fb84a' : '#5f9a45', { w: .5, shade: 0 }); fence(x - 21, y + 5, x + 20, y + 5); };
  plot(720, 1008); plot(826, 970); plot(1032, 978); plot(1102, 930);
  for (const [x, y] of [[772, 866], [834, 878], [897, 870], [962, 874], [1083, 866], [695, 925], [868, 932], [797, 982], [925, 1002], [1015, 1000], [1100, 990], [1168, 956]]) { bush(x, y - 3, R(6, 9), pick(['#5f9a45', '#7fae4a'])); flowers(x + 4, y, 7, 3, 5); }
  // washing line
  line([[922, 973], [922, 952]], 1.6); line([[962, 975], [962, 954]], 1.6); line(bez([922, 953], [935, 959], [950, 960], [962, 955]), .9); for (const [x, c] of [[930, '#fff6e4'], [940, '#d0604a'], [951, '#6c8fc0']]) Q(x - 3, 957, 7, 10, c, { w: .8 });
  // upturned dinghy and crates by the quay
  P([...bez([700, 802], [706, 786], [734, 786], [742, 800]), [700, 802]], '#3f7fa8'); for (const [x, y] of [[1108, 806], [1120, 808], [1114, 798]]) Q(x - 6, y - 6, 11, 10, '#c4935c', { w: .9 });
}
function kelpHollow() {
  g.save(); path(BAY); g.clip();
  for (const [x, y, rx] of [[800, 735, 60], [945, 745, 80], [1095, 720, 60], [760, 620, 42], [1130, 590, 44], [950, 560, 60]]) { g.fillStyle = 'rgba(226,205,150,.62)'; path(blob(x, y, rx, rx * .26, .2)); g.fill(); hatch(x - rx, y - rx * .25, x + rx, y + rx * .25, .2, 4, '#b49a6a', .4); }
  for (const [x, y, h] of [[730, 690, 92], [748, 705, 68], [765, 600, 60], [890, 565, 40], [1005, 558, 46], [1160, 690, 96], [1142, 708, 66], [1175, 660, 60], [715, 640, 55], [950, 765, 46], [1110, 740, 50], [785, 735, 52]]) kelp(x, y, h);
  for (const [x, y, r] of [[768, 672, 22], [780, 728, 26], [810, 748, 16], [905, 748, 22], [978, 752, 18], [1105, 690, 24], [1128, 725, 17], [748, 640, 14], [1150, 620, 18], [905, 552, 15], [990, 540, 13], [1070, 748, 20], [755, 708, 14]]) coral(x, y, r);
  tube([848, 605], [915, 632], 8); tube([1045, 598], [975, 632], 8); tube([868, 695], [915, 660], -6); tube([1025, 697], [975, 662], -6); tube([830, 620], [856, 682]); tube([1063, 620], [1046, 678]);
  bubbleHome(832, 598, 40, '#f7e3b0'); bubbleHome(1062, 594, 41, '#f4c7b0'); bubbleHome(945, 640, 58, '#fdf3dc'); bubbleHome(857, 706, 40, '#cfe3bd'); bubbleHome(1040, 708, 43, '#bcd8e4');
  turtle(1135, 650, 1.15, -1);
  for (const [x, y, n, d] of [[910, 562, 5, 1], [755, 655, 4, 1], [950, 725, 5, -1], [1125, 560, 3, -1]]) for (let i = 0; i < n; i++) fish(x + i * 17 * d + R(-4, 4), y + R(-12, 12), R(.75, 1), d);
  for (let i = 0; i < 55; i++) { const x = R(730, 1170), y = R(530, 750), r = R(1.2, 3.2); ink(ell(x, y, r, r, 8), .9, '#d8fbff', true, .8); }
  g.restore();
}
function cloudrest() {
  for (const [x, y, w, h, a] of [[640, 205, 150, 34, .75], [850, 222, 130, 28, .8], [1105, 216, 120, 30, .8], [1250, 228, 130, 30, .7], [760, 90, 100, 26, .45], [1075, 62, 120, 30, .45], [420, 92, 110, 26, .35], [1490, 220, 120, 28, .5]]) cloud(x, y, w, h, a);
  skyIsle(1170, 112, 138); skyIsle(722, 130, 144); skyIsle(1372, 160, 82); skyIsle(578, 92, 80, false); skyIsle(945, 122, 196);
  ropeBridge([790, 128], [852, 122]); ropeBridge([1038, 121], [1108, 112]);
  // main island village
  leafTree(866, 115, 13, '#7fae4a'); cottage(900, 114, { w: 26, h: 17, roof: '#d9604c', chim: false }); windmill(950, 112, 1.05); cottage(998, 118, { w: 28, h: 18, roof: '#4d6f96' }); leafTree(1028, 120, 12, '#8cac45'); cottage(928, 130, { w: 25, h: 16, roof: '#e0983c', gable: true }); cottage(976, 133, { w: 24, h: 15, roof: '#5a7f78' });
  person(905, 134, .8); person(954, 128, .8); fence(1000, 134, 1030, 128); sheep(880, 128, .55);
  cottage(699, 124, { w: 26, h: 17, roof: '#5a7f78' }); cottage(740, 130, { w: 24, h: 16, roof: '#d9604c', gable: true }); leafTree(672, 126, 12, '#6f9c3f'); leafTree(770, 126, 10, '#8cac45'); person(719, 138, .75);
  cottage(1153, 108, { w: 28, h: 18, roof: '#e0983c' }); windmill(1206, 108, .72); leafTree(1120, 112, 11, '#7fae4a'); person(1178, 118, .75);
  cottage(1372, 158, { w: 22, h: 14, roof: '#d9604c' }); leafTree(1348, 157, 9, '#6f9c3f');
  leafTree(566, 90, 11, '#8cac45'); leafTree(590, 92, 14, '#6f9c3f');
  airship(610, 178, .85); balloon(1296, 76, 1);
  for (const [x, y, w] of [[852, 188, 66], [1052, 184, 70], [668, 202, 56], [1230, 180, 62]]) cloud(x, y, w, 18, .93);
  for (const [x, y, s] of [[555, 160, 1], [580, 148, .8], [1372, 98, .9], [1398, 112, .7], [862, 52, .7]]) line(bez([x - 9 * s, y - 3 * s], [x - 3 * s, y - 7 * s], [x, y], [x, y]).concat(bez([x, y], [x, y], [x + 3 * s, y - 7 * s], [x + 9 * s, y - 3 * s])), 1.6, '#f3f0ff', .95);
}
function redDust() {
  const x = 1748, y = 174, r = 122;
  glow(x, y, r * 1.6, '255,120,80', .45);
  P(ell(x, y, r, r, 90), '#d2643f', { w: 1.8, sp: 3.4, tex: () => {
    for (const [X, Y, R2] of [[-60, -20, 16], [30, 70, 22], [78, 10, 12], [-30, 88, 11], [64, -66, 14], [-92, 34, 9], [10, -92, 8]]) { E(x + X, y + Y, R2, R2 * .62, '#b04c35', { w: 1, shade: 0, lc: '#6d2c2c' }); line(ell(x + X, y + Y + 1.5, R2 * .8, R2 * .42, 14, .2, Math.PI - .2), 1.6, '#e58a5c', .9); }
    line(spline([[x - 100, y - 4], [x - 50, y + 24], [x + 4, y + 16], [x + 40, y + 36], [x + 112, y + 28]]), 8, '#eaa06c', .95);
    const gr = g.createRadialGradient(x - 45, y - 50, 20, x, y, r); gr.addColorStop(0, 'rgba(255,210,150,.3)'); gr.addColorStop(.6, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(60,20,80,.6)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  } });
  // buildings stand on the crown and the face
  const mr = (th, inset) => { const t = th * Math.PI / 180; return [x + Math.sin(t) * (r - inset), y - Math.cos(t) * (r - inset), t]; };
  { const [a, b, t] = mr(-28, 5); at(a, b, t, 1, () => { line([[0, 0], [0, -18]], 2); P(ell(0, -20, 11, 6, 14, 0, Math.PI), '#e8e4ee', { w: .9 }); line([[0, -20], [5, -29]], 1); E(5, -30, 1.8, 1.8, '#ff6a5a', { w: .5 }); }); }
  tubeM([x - 30, y - 62], [x + 28, y - 66]); dome(x - 40, y - 56, 24); dome(x + 34, y - 60, 19); dome(x - 2, y - 72, 14); dome(x + 62, y - 22, 17);
  { const [a, b, t] = mr(12, 2); at(a, b, t, 1, () => { Q(-7, -30, 14, 24, '#eeeaf4'); P([[-7, -30], [0, -44], [7, -30]], '#d0463c'); E(0, -20, 3.5, 3.5, '#3f5f9a'); for (const s of [-1, 1]) P([[s * 7, -16], [s * 14, -2], [s * 7, -6]], '#d0463c', { w: .9 }); line([[0, -6], [0, 0]], 2); }); }
  for (const [a, b] of [[-78, -4], [-52, 2], [-70, 22], [-44, 28]]) solar(x + a, y + b);
  rover(x + 26, y + 34, .08, 1.05); astronaut(x - 6, y + 62, 0, 1.15); astronaut(x + 56, y + 24, .15, .9);
  line([[x + 2, y + 62], [x + 2, y + 36]], 1.4); P([[x + 2, y + 36], [x + 18, y + 40], [x + 2, y + 46]], '#f2d25c', { w: .8 });
  for (let i = 0; i < 40; i++) { const a = R(0, TAU), k = R(1.08, 1.35); g.fillStyle = '#e59a72'; g.globalAlpha = R(.3, .8); g.beginPath(); g.arc(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k, R(.8, 2.4), 0, TAU); g.fill(); } g.globalAlpha = 1;
}
function tubeM(a, b) { line([a, b], 9, INK, .9); line([a, b], 7, '#c9cede', 1); }
function seams() {
  // little stories in the borderlands
  for (const [x, y, h] of [[716, 302, 34], [738, 330, 26], [696, 320, 28], [160, 560, 34], [190, 548, 26]]) spruce(x, y, h, x < 500);
  mountain(718, 318, 66, 50, 0, '#8f93a8', .42);
  for (const [x, y, r] of [[1262, 505, 9], [1240, 540, 11], [690, 470, 10], [1205, 510, 8]]) bush(x, y, r, pick(['#8fae4a', '#a7a93f', '#6f9c3f']));
  for (const [x, y, r] of [[655, 610, 17], [632, 640, 13], [668, 575, 12], [1218, 560, 13], [600, 990, 17], [625, 952, 14], [1215, 1010, 18], [640, 560, 11]]) leafTree(x, y, r, pick(['#6f9c3f', '#5d8c42', '#8cac45']));
  for (const [x, y, r] of [[150, 660, 9], [662, 862, 10], [690, 800, 8], [1215, 705, 11], [1650, 578, 9]]) rock(x, y, r);
  road([[700, 470], [760, 420]], 8); road([[1190, 860], [1250, 905], [1300, 895]], 7); road([[610, 640], [655, 700]], 6);
  // a traveller's balloon-kite between meadow and bay
  person(652, 530, 1.1); line([[653, 519], [628, 470]], .8); P([[628, 448], [640, 466], [628, 482], [616, 466]], '#e8503a', { w: .9 });
  flowers(640, 600, 24, 14, 20); flowers(1222, 500, 24, 10, 16); flowers(640, 975, 26, 14, 18);
}
function paper() {
  const off = document.createElement('canvas'); off.width = W; off.height = H; const o = off.getContext('2d'), im = g.getImageData(0, 0, W, H), d = im.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, tooth = vn(x / 2.1, y / 2.1) - .5, broad = fbm(x / 130, y / 130) - .5, fibre = vn(x / 9, y / 1.7) - .5;
    const k = 1 + tooth * .13 + broad * .07 + fibre * .045, u = x / W - .5, v = y / H - .5, vg = 1 - Math.max(0, u * u + v * v - .2) * .45;
    d[i] = d[i] * k * vg * 1.012 + 3; d[i + 1] = d[i + 1] * k * vg + 2; d[i + 2] = d[i + 2] * k * vg * .975 + 2;
  }
  g.putImageData(im, 0, 0);
}
sky(); redDust(); ground(); water(); limb(); edgeFalls(); rimLife();
seams(); frostfjord(); hearthmoor(); oasis(); kelpHollow(); lantern(); wildwood(); porchlight();
cloudrest();
paper();
