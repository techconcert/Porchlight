// ---- composition: cloth first, then each world placed by hand ----
function sea() {
  g.fillStyle = fabric('#4c93ad', 'linen'); g.fillRect(0, 0, W, H);
  const bands = ['#5aa3b6', '#458ba9', '#64adbb', '#3f80a3', '#4f98b0', '#3b7a9f', '#57a0b3', '#35709a', '#478ca8'];
  for (let i = 0; i < bands.length; i++) {
    const y = 120 + i * 112, ph = R(0, 6);
    const top = Array.from({ length: 21 }, (_, k) => [k * 100 - 40, y + Math.sin(k * .75 + ph) * 26 + R(-8, 8)]);
    const p = smooth([...top, [2000, 1200], [-60, 1200]], false, 6);
    patch(p, bands[i], { type: 'linen', shadow: .28, fuzz: false });
    for (let r = 1; r < 5; r++) running(smooth(top.map(([a, b], k) => [a, b + r * 22 + Math.sin(k * 1.9 + r) * 4]), false), lit(bands[i], .34), 1.2, 7, 7);
  }
  // little embroidered waves
  for (let gy = 370; gy < H - 20; gy += 58) for (let gx = 20; gx < W; gx += 92) {
    const x = gx + R(-30, 30) + (gy / 58 % 2) * 40, y = gy + R(-16, 16), s = R(.7, 1.15);
    chain(smooth([[x - 16 * s, y + 3], [x - 6 * s, y - 3 * s], [x + 3 * s, y - 2], [x + 4 * s, y + 3], [x, y + 2]], false, 5), pick(['#cfeae4', '#a9d8da']), 1);
    stem(smooth([[x + 2 * s, y + 6], [x + 10 * s, y + 2], [x + 19 * s, y + 5]], false, 5), '#9fd0d6', 1);
  }
}
function skies() {
  // pale sky linen for the floating isles
  const sky = wander([[642, -30], [1310, -30], [1280, 90], [1300, 215], [1215, 345], [1050, 322], [900, 366], [760, 335], [655, 345], [628, 210], [668, 100]], 14);
  patch(sky, '#b9dfe8', { type: 'linen', shadow: .4, edge: '#f7fbff', inset: 9 });
  dye(960, -20, 420, 230, '#7fb6dc', .55); dye(1000, 330, 400, 130, '#fde9cf', .7);
  const night = wander([[1262, -30], [1960, -30], [1960, 352], [1820, 372], [1660, 344], [1500, 374], [1360, 338], [1288, 262], [1312, 150], [1264, 68]], 14);
  patch(night, '#27285a', { type: 'felt', shadow: .45, edge: '#8f8ac8', inset: 9 });
  g.save(); trace(night); g.clip(); dye(1800, 40, 260, 180, '#6c3f8e', .7); dye(1380, 300, 240, 140, '#3a5a9a', .6); dye(1600, 200, 230, 210, '#d9785a', .35);
  for (let i = 0; i < 190; i++) knot(R(1270, 1915), R(5, 365), R(.5, 1.5), pick(['#e8e6ff', '#bfc8ee', '#f4dca0']), false);
  [[1330, 50, 11], [1420, 285, 8], [1850, 90, 14], [1795, 300, 9], [1300, 185, 7], [1745, 40, 7], [1885, 225, 8], [1455, 35, 6]].forEach(([x, y, r], i) => { const c = i % 2 ? '#f2cf6d' : '#dfe4f5'; for (let k = 0; k < 8; k++) { const a = k * TAU / 8, l = k % 2 ? r * .5 : r; stitch(x + Math.cos(a) * 1.5, y + Math.sin(a) * 1.5, x + Math.cos(a) * l, y + Math.sin(a) * l, c, 1.5, .25); } knot(x, y, 2.2, '#fff6d8', false); });
  stem(smooth([[1300, 110], [1345, 92], [1385, 100], [1420, 70]], false), '#c9a85c', .8); [[1300, 110], [1345, 92], [1385, 100], [1420, 70]].forEach(([x, y]) => knot(x, y, 2.4, GOLD));
  g.restore();
}
// ---------- Frostfjord ----------
function mountain(x, y, w, h, col = '#7f88a8', foot = '#e8eef8') {
  const px = x + R(-.08, .08) * w, py = y - h;
  const jag = (ax, ay, bx, by, n) => Array.from({ length: n }, (_, i) => { const t = (i + 1) / (n + 1); return [ax + (bx - ax) * t + R(-.025, .025) * w, ay + (by - ay) * t + (i % 2 ? R(.02, .09) : -R(.0, .06)) * h]; });
  const L = [x - w / 2, y], Rr = [x + w / 2, y];
  const lr = jag(...L, px, py, 5), rr = jag(px, py, ...Rr, 5);
  const foot_ = [[x + w * .3, y + 4], [x + w * .08, y + 1], [x - w * .15, y + 6], [x - w * .32, y + 2]];
  sat([L, ...lr, [px, py], ...rr, Rr, ...foot_], col, { a: 1.1, w: 1.8, len: 10, shadow: .3, grad: .35 });
  const spine = [[px, py], [px - w * .04, py + h * .25], [px + w * .05, py + h * .45], [px - w * .01, py + h * .68], [px + w * .09, y + 2]];
  sat([...spine, [x + w * .3, y + 4], Rr, ...[...rr].reverse()], lit(col, -.24), { a: -.95, w: 1.8, len: 10, shadow: 0 });
  // secondary ridges
  [[-.2, .48], [-.3, .72], [.22, .5]].forEach(([dx, dy]) => { const a = [px + dx * w * .7, py + h * dy]; sat([a, [a[0] + w * .1, y - h * .06], [a[0] + w * .02, y - h * .16], [a[0] - w * .1, y - h * .02]], lit(col, dx < 0 ? .12 : -.34), { a: 1.3, w: 1.4, len: 7, shadow: 0 }); });
  // snow cap with drips
  const k = .46, on = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const sl = on([px, py], L, k), sr = on([px, py], Rr, k);
  const drip = Array.from({ length: 9 }, (_, i) => { const t = (i + 1) / 10; return [sr[0] + (sl[0] - sr[0]) * t, py + h * (i % 2 ? R(.52, .68) : R(.3, .42))]; });
  const cap = [sl, on([px, py], L, k * .6), [px, py], on([px, py], Rr, k * .55), sr, ...drip];
  sat(cap, '#f6f9ff', { a: 1.2, w: 1.5, len: 8, shadow: .15, grad: .15, jit: .02 });
  g.save(); trace(cap); g.clip(); sat([[px, py], [px + w, py], [px + w, y], [px + w * .05, y], [px + w * .05, py + h * .4]], '#c3d0ec', { a: -.95, w: 1.5, len: 8, shadow: 0, jit: .02 }); g.restore();
  stem(spine.slice(0, 4), lit(col, -.4), .9);
  for (let i = 0; i < 4; i++) patchless(x - w * .36 + i * w * .24 + R(-6, 6), y + 4 + R(-2, 2), w * R(.1, .2), foot);
  running(smooth([[x - w * .55, y + 8], [x - w * .15, y + 12], [x + w * .2, y + 7], [x + w * .55, y + 10]], false), lit(foot, -.18), 1, 6, 5);
}
function patchless(x, y, r, col) { sat(smooth([[x - r, y + 3], [x - r * .4, y - r * .22], [x + r * .5, y - r * .16], [x + r, y + 3], [x, y + 6]], true, 4), col, { a: .2, w: 1.4, len: 7, shadow: 0, jit: .02, grad: .15 }); }
function longship(x, y, s = 1, d = 1) {
  shade(x, y + 4, 36 * s, 7, .35);
  const P = (a, b) => [x + a * s * d, y + b * s];
  stitch(...P(0, -6), ...P(0, -42), '#6b4332', 2.4 * s);
  const sail = smooth([P(-17, -40), P(0, -41), P(17, -39), P(20, -26), P(15, -13), P(0, -12), P(-15, -13), P(-13, -26)], true, 5);
  sat(sail, CREAM, { a: 1.57, w: 1.5 });
  g.save(); trace(sail); g.clip(); [-13, -3, 7, 17].forEach(k => sat([P(k - 3, -43), P(k + 3, -43), P(k + 1, -10), P(k - 5, -10)], '#b8453e', { a: 1.57, shadow: 0, w: 1.5 })); g.restore();
  stem(sail, '#7b3a32', 1, true); stitch(...P(-19, -40), ...P(19, -39), '#6b4332', 2 * s);
  const hull = smooth([P(-30, -12), P(-22, -5), P(0, -3), P(22, -5), P(30, -14), P(27, -2), P(16, 6), P(-14, 6), P(-26, 1)], true, 5);
  sat(hull, '#8a5436', { a: 0, w: 1.6 }); stem(smooth([P(-25, -2), P(0, 1), P(25, -3)], false), '#d9a86a', 1);
  [-16, -8, 0, 8, 16].forEach((k, i) => { stitch(...P(k, 0), ...P(k - 8, 12), '#c89a6a', 1.1); knot(...P(k, -4), 3 * s, i % 2 ? '#d9b04c' : '#3f6fa8'); knot(...P(k, -4), 1, CREAM, false); });
  chain(smooth([P(29, -10), P(33, -20), P(31, -27), P(35, -30)], false), '#6b3c28', 1.6); knot(...P(36, -30), 2.3 * s, '#6b3c28'); chain(smooth([P(-28, -10), P(-33, -18), P(-29, -23), P(-25, -20)], false), '#6b3c28', 1.3);
  [-18, 2, 20].forEach(k => stem(smooth([P(k - 10, 11), P(k, 8), P(k + 10, 11)], false), '#d6f0f2', .9));
}
function frost() {
  const nsky = wander([[-30, -30], [655, -30], [668, 70], [640, 150], [560, 120], [420, 135], [300, 110], [180, 140], [60, 110], [-30, 130]], 10);
  patch(nsky, '#2c4a72', { type: 'felt', shadow: .3, edge: '#9fd8d0', inset: 8 });
  g.save(); trace(nsky); g.clip(); dye(250, 30, 380, 80, '#3fa89a', .55); for (let i = 0; i < 90; i++) knot(R(20, 650), R(16, 110), R(.5, 1.2), '#e4ecff', false);
  // aurora ribbons over the snow
  [['#7fe0b4', 30], ['#8fc8ea', 48], ['#b79ae0', 64]].forEach(([c, y0], j) => {
    for (let x = 10; x < 640; x += 4.2) { const y = y0 + Math.sin(x * .016 + j * .7) * 17 + 2, l = 18 + Math.sin(x * .05 + j) * 9 + R(-4, 4); stitch(x, y - l * .7, x + 3, y + l * .35, lit(c, R(-.08, .15)), 1.7, .12); }
  });
  g.restore();
  const land = wander([[-30, 92], [70, 74], [180, 112], [300, 78], [420, 108], [540, 72], [648, 116], [628, 205], [670, 285], [590, 355], [470, 330], [380, 372], [250, 352], [150, 386], [50, 350], [-30, 372]], 16);
  patch(land, '#e8eef8', { type: 'felt', edge: '#8fb4d6' });
  dye(120, 300, 220, 130, '#a9c4e8', .55); dye(500, 180, 200, 120, '#bfcdea', .5); dye(330, 370, 260, 70, '#9aa9b8', .5);
  // fjord
  const fj = wander([[305, 410], [262, 345], [276, 290], [232, 245], [258, 205], [325, 180], [338, 150], [356, 148], [362, 190], [312, 225], [322, 250], [372, 285], [362, 335], [420, 410]], 7);
  patch(fj, '#3f7196', { type: 'linen', shadow: .15, fuzz: false, bevel: 1 }); stem(fj, '#f4f9ff', 2, true);
  for (let i = 0; i < 26; i++) { const x = R(268, 365), y = R(215, 370); g.beginPath(); trace(fj); if (g.isPointInPath(x * SS, y * SS)) stitch(x - 7, y, x + 7, y + 1, '#8cc0d8', 1.1, 0); }
  [[65, 178, 130, 92], [150, 165, 150, 112], [250, 162, 108, 72], [430, 170, 150, 104], [525, 176, 140, 86], [600, 188, 90, 62]].forEach(m => mountain(...m));
  [[30, 196, .9], [56, 214, .75], [205, 182, .8], [228, 196, .65], [385, 186, .8], [405, 204, .9], [575, 214, .8], [603, 232, .95], [620, 262, .8], [200, 205, .9]].forEach(t => spruce(...t, true));
  stem(smooth([[78, 262], [130, 275], [178, 258], [228, 296], [262, 300]], false), '#a9b6cf', 2.2);
  stem(smooth([[386, 270], [435, 292], [500, 262], [565, 300]], false), '#a9b6cf', 2.2);
  longhouse(116, 236, 50); longhouse(183, 250, 56); longhouse(432, 248, 58); longhouse(508, 236, 50, .9); longhouse(84, 302, 56); longhouse(170, 322, 50, .95); longhouse(475, 306, 54); longhouse(556, 278, 46, .9);
  // drying racks
  const rack = (x, y) => { shade(x, y, 22, 4); [-19, 19].forEach(k => { stitch(x + k - 4, y, x + k, y - 18, '#76503a', 2); stitch(x + k + 4, y, x + k, y - 18, '#76503a', 2); }); stitch(x - 22, y - 17, x + 22, y - 17, '#8a6044', 2); for (let i = -15; i < 18; i += 6) { daisy(x + i, y - 16, 1.57 + R(-.15, .15), 10, '#b9a58c', 1); } };
  rack(232, 340); rack(405, 345);
  // fire and folk
  [-4, 4].forEach(k => stitch(127 + k, 342, 127 - k, 339, '#6b4332', 2.4)); daisy(127, 339, -1.57, 11, '#f28a30', 2); daisy(126, 339, -1.9, 7, '#f8c850', 1.2); knot(128, 334, 2, '#ffe38a', false);
  person(111, 345); person(142, 343); person(213, 268); person(446, 270); person(526, 318);
  [[40, 340, 1], [58, 352, .7], [225, 362, .8], [446, 318, .7], [520, 342, 1], [545, 330, .8], [595, 322, .9], [30, 262, .85]].forEach(t => spruce(...t, true));
  // jetty
  for (let i = 0; i < 7; i++) stitch(258 + i * 7, 316 + i * 2, 252 + i * 7, 326 + i * 2, '#8a5c3e', 3);
  longship(322, 298, .9); longship(318, 368, .62, -1);
  [[595, 370, 17], [624, 345, 10], [205, 404, 12], [60, 395, 16]].forEach(([x, y, r]) => { patch(wander([[x - r, y], [x - r * .5, y - r * .6], [x + r * .6, y - r * .5], [x + r, y + r * .1], [x, y + r * .55]], 3, 1), '#e9f2fa', { shadow: .3, bevel: 0 }); });
}
// ---------- Cloudrest ----------
function cloud(x, y, s = 1) {
  const p = []; const bumps = [[-44, 4, 14], [-24, -8, 20], [4, -15, 25], [31, -6, 19], [47, 5, 12]];
  g.save(); g.shadowColor = 'rgba(50,70,120,.35)'; g.shadowBlur = 8 * SS; g.shadowOffsetY = 4 * SS; g.fillStyle = '#f7f6f4'; g.beginPath(); bumps.forEach(([a, b, r]) => { g.moveTo(x + a * s + r * s, y + b * s); g.arc(x + a * s, y + b * s, r * s, 0, TAU); }); g.rect(x - 44 * s, y - 4 * s, 90 * s, 20 * s); g.fill(); g.fillStyle = fabric('#f7f6f4', 'felt'); g.shadowColor = 'transparent'; g.fill(); g.restore();
  bumps.forEach(([a, b, r]) => running(Array.from({ length: 9 }, (_, i) => { const t = 3.5 + i * .3; return [x + a * s + Math.cos(t) * r * s * .76, y + b * s + Math.sin(t) * r * s * .76]; }), '#b6c8e2', 1, 4, 4));
}
function island(x, y, w, deep) {
  const h = w * .2;
  const rockp = [[x - w / 2, y], [x - w * .42, y + deep * .3], [x - w * .24, y + deep * .5], [x - w * .1, y + deep], [x + w * .06, y + deep * .68], [x + w * .2, y + deep * .78], [x + w * .34, y + deep * .35], [x + w / 2, y]];
  sat(rockp, '#9a6f5c', { a: 1.4, w: 2.1, len: 12, shadow: .35, grad: .5 });
  for (let i = -3; i <= 3; i++) stem(smooth([[x + i * w * .12, y + h * .6], [x + i * w * .1 + R(-4, 4), y + deep * .35], [x + i * w * .06, y + deep * (.62 - Math.abs(i) * .06)]], false), '#6c4a48', 1);
  const top = wander([[x - w / 2 - 3, y], [x - w * .32, y - h * .8], [x, y - h], [x + w * .33, y - h * .75], [x + w / 2 + 3, y], [x + w * .25, y + h * .55], [x - w * .2, y + h * .62]], 4, 1);
  patch(top, '#8dbb55', { shadow: .2, fuzz: true }); tufts(x, y, w * .4, h * .55, '#6e9e42', w / 12);
  walk(smooth([[x - w / 2, y + 2], [x - w * .2, y + h * .65], [x + w * .25, y + h * .58], [x + w / 2, y + 2]], false), 6, (a, b) => daisy(a, b, 1.57 + R(-.4, .4), R(5, 11), '#6b9c3e', 1));
}
function falls(x, y, len, w) { w *= 1.5; x -= w * .2; const sheet = smooth([[x + 1, y], [x + w - 2, y], [x + w + 1, y + 10], [x + w + 1, y + len * .6], [x + w + 5, y + len], [x + w * .5, y + len - 3], [x - 2, y + len], [x + 2, y + len * .5], [x, y + 10]], true, 5); g.globalAlpha = .8; sat(sheet, '#b8e2f0', { a: 1.57, w: 1.6, len: 14, shadow: 0 }); g.globalAlpha = 1; for (let i = 0; i < w; i += 2.2) { const p = smooth([[x + i, y], [x + i + 3, y + 12], [x + i + 3 + R(-2, 2), y + len + R(-8, 8)]], false, 6); stem(p, pick(['#eaf8ff', '#a8dcef', '#c8ecf8']), 1.2); } for (let i = 0; i < 14; i++) knot(x + 3 + R(-8, w + 8), y + len + R(-3, 8), R(1.4, 3), '#f4fbff', false); }
function bridge(x1, y1, x2, y2, sag = 14) {
  const mid = [(x1 + x2) / 2, (y1 + y2) / 2 + sag], deck = smooth([[x1, y1], mid, [x2, y2]], false, 10);
  walk(deck, 5.5, (x, y, ux, uy) => stitch(x + uy * 4.5, y - ux * 4.5, x - uy * 4.5, y + ux * 4.5, '#b0804f', 3.2));
  const rail = smooth([[x1, y1 - 11], [mid[0], mid[1] - 9], [x2, y2 - 11]], false, 10);
  walk(deck, 14, (x, y) => stitch(x, y, x, y - 10, '#6e4a36', .9, 0)); stem(rail, '#e8d2a4', 1);
}
function windmill(x, y, s = 1, rot = .4) {
  shade(x, y, 16 * s, 4); sat(poly(x, y, s, [[-12, 0], [-8, -34], [8, -34], [12, 0]]), '#f4e5c8', { a: 1.57 }); door(x, y, 7 * s, 11 * s, '#8b4b32'); win(x, y - 18 * s, 5, 6);
  tiles(poly(x, y, s, [[-11, -33], [-6, -43], [0, -46], [6, -43], [11, -33]]), '#a8503f', 4);
  const cx = x, cy = y - 37 * s;
  for (let k = 0; k < 4; k++) { const a = rot + k * TAU / 4, c = Math.cos(a), n = Math.sin(a), P = (u, v) => [cx + (c * u - n * v) * s, cy + (n * u + c * v) * s];
    sat([P(8, 1), P(31, 1), P(31, 9), P(8, 8)], '#fbf3df', { a, w: 1.3, shadow: .3 }); for (let u = 11; u < 31; u += 5) stitch(...P(u, 1), ...P(u, 9), '#8a6044', .8, 0); stitch(...P(0, 0), ...P(32, 0), '#6e4a36', 1.8); }
  knot(cx, cy, 3 * s, GOLD);
}
function cloudrest() {
  cloud(705, 130, .8); cloud(1225, 100, .7); cloud(985, 62, .55);
  [[700, 190, 1], [1250, 250, -1], [1045, 92, 1], [770, 305, 1], [1150, 130, 1]].forEach(([x, y, d]) => running(smooth([[x - 34 * d, y], [x - 8 * d, y + 4], [x + 16 * d, y - 2], [x + 14 * d, y - 12], [x + 4 * d, y - 8]], false), '#f6fdff', 1.3, 6, 4));
  island(832, 200, 190, 90); island(995, 150, 130, 60); island(1098, 232, 160, 72); island(730, 270, 74, 42); island(1213, 180, 68, 44);
  bridge(912, 188, 945, 152, 11); bridge(1040, 160, 1070, 217, 4); bridge(766, 265, 787, 222, 12);
  falls(866, 214, 88, 12); falls(1100, 244, 70, 10); falls(975, 158, 50, 7);
  windmill(770, 193, 1, .35); cottage(832, 186, { w: 30, h: 15, roof: '#4f7c9c' }); cottage(880, 204, { w: 30, h: 16, roof: '#c4684a', smoking: true }); cottage(810, 213, { w: 27, h: 14, roof: '#8a62a0' }); oak(907, 195, .62); oak(755, 210, .5); person(852, 215); bush(775, 210, .7, '#5c9a4a', '#f3a0b8');
  cottage(968, 145, { w: 29, h: 15, roof: '#a8503f' }); windmill(1028, 150, .8, 1.1); oak(940, 152, .55); person(995, 158);
  cottage(1062, 228, { w: 30, h: 16, roof: '#c98a3c' }); cottage(1110, 215, { w: 28, h: 15, roof: '#4f7c9c' }); cottage(1140, 242, { w: 30, h: 16, roof: '#b25444' }); oak(1165, 227, .6); oak(1033, 235, .52); person(1090, 242); bush(1112, 247, .7, '#5c9a4a', '#ffe08a');
  spruce(720, 270, .8); spruce(741, 274, .6); oak(1213, 178, .75);
  // airship
  const ax = 1180, ay = 68; const bag = ell(ax, ay, 52, 24, -.06);
  sat(bag, '#e9b45a', { a: -.06, w: 2, len: 13, grad: .5 }); g.save(); trace(bag); g.clip(); [-26, 2, 30].forEach(k => sat(ell(ax + k, ay, 8, 30), '#f6e3bd', { a: 1.57, shadow: 0 })); g.restore(); stem(bag, '#8a5a2c', 1.1, true);
  sat([[ax + 40, ay - 8], [ax + 66, ay - 22], [ax + 62, ay + 1]], '#c4523f'); sat([[ax + 40, ay + 8], [ax + 64, ay + 20], [ax + 58, ay + 2]], '#a8433a');
  [-20, 18].forEach(k => stitch(ax + k, ay + 22, ax + k * .7, ay + 36, '#6b4332', .9, 0));
  sat(smooth([[ax - 22, ay + 34], [ax + 20, ay + 34], [ax + 13, ay + 47], [ax - 14, ay + 47]], true, 3), '#8a5436'); [-10, 0, 9].forEach(k => win(ax + k, ay + 42, 4, 4));
  // balloon
  const bx = 690, by = 62; const bl = smooth([[bx, by - 36], [bx + 26, by - 22], [bx + 28, by], [bx + 9, by + 26], [bx - 9, by + 26], [bx - 28, by], [bx - 26, by - 22]], true, 5);
  sat(bl, '#d8584a', { a: 1.57, w: 1.8, grad: .5 }); g.save(); trace(bl); g.clip(); [-16, 0, 16].forEach(k => sat(ell(bx + k, by - 4, 4.5 + (k ? 0 : 2), 36), k ? '#f2c65c' : '#f7ead0', { a: 1.57, shadow: 0 })); g.restore(); stem(bl, '#8a3a34', 1, true);
  [-8, 8].forEach(k => stitch(bx + k, by + 25, bx + k * .6, by + 40, '#6b4332', .9, 0)); sat([[bx - 7, by + 39], [bx + 7, by + 39], [bx + 5, by + 50], [bx - 5, by + 50]], '#a8703f', { a: 0, w: 1.3 });
  cloud(668, 312, .7); cloud(930, 300, 1.05); cloud(1010, 322, .72); cloud(1228, 300, .66); cloud(880, 46, .4);
  [[900, 90], [925, 80], [1085, 105], [1102, 98]].forEach(([x, y]) => stem([[x - 7, y - 3], [x, y], [x + 7, y - 3]], '#4a4a6a', .9));
}
// ---------- Red Dust ----------
function dome(x, y, r) {
  shade(x + 6, y, r * 1.5, r * .4, .4);
  const p = [[x - r, y], ...Array.from({ length: 13 }, (_, i) => [x - Math.cos(i / 12 * Math.PI) * r, y - 4 - Math.sin(i / 12 * Math.PI) * r])];
  p.push([x + r, y]);
  sat(p, '#cdd3e2', { a: -.5, w: 1.7, len: 8, grad: .7, sheen: .45 });
  [-.55, 0, .55].forEach(k => stem(smooth([[x, y - 4 - r], [x + k * r * 1.1, y - 4 - r * .62], [x + k * r * 1.5, y - 3]], false), '#7d86a4', .7));
  sat([[x - r - 2, y + 2], [x - r - 2, y - 5], [x + r + 2, y - 5], [x + r + 2, y + 2]], '#9aa1ba', { a: 0, w: 1.3, shadow: .1 });
  for (let i = -r * .6; i <= r * .6; i += 8) win(x + i, y - 8, 4, 5);
  knot(x, y - 5 - r, 2, '#ff9a6a');
}
function module(x, y, w = 30) { shade(x + 4, y, w * .7, 5, .4); sat(smooth([[x - w / 2, y - 1], [x - w / 2 - 1, y - 11], [x - w / 2 + 6, y - 15], [x + w / 2 - 6, y - 15], [x + w / 2 + 1, y - 11], [x + w / 2, y - 1]], true, 3), '#e4e7f0', { a: 0, grad: .5 }); [-.32, .32].forEach(k => stitch(x + w * k, y - 2, x + w * k, y - 14, '#8d95b0', 1.4, 0)); door(x, y - 1, 7, 10, '#c46a3c'); win(x - w * .16 - 4, y - 5, 4, 5); [-.4, .4].forEach(k => stitch(x + w * k, y, x + w * k, y + 3, '#565e7a', 2.4)); }
function solar(x, y, n) { for (let i = 0; i < n; i++) { const px = x + i * 19, p = [[px - 6, y - 14], [px + 10, y - 14], [px + 6, y - 3], [px - 10, y - 3]]; stitch(px, y - 6, px, y + 2, '#c8cbd8', 1.8); sat(p, '#3b4f9a', { a: -1.2, w: 1.4, shadow: .4, sheen: .5 }); stem(p, '#cdd6f0', .7, true); stitch(px + 2, y - 14, px - 2, y - 3, '#cdd6f0', .7, 0); stitch(px - 8, y - 8.5, px + 8, y - 8.5, '#cdd6f0', .7, 0); } }
function astronaut(x, y) { shade(x, y, 6, 2, .4); [-2.5, 2.5].forEach(k => stitch(x + k * .7, y - 6, x + k, y - 1, '#f0f0f6', 3)); sat([[x - 8, y - 15], [x - 4, y - 16], [x - 3, y - 6], [x - 8, y - 7]], '#8d95b0', { w: 1 }); stitch(x - 3, y - 10, x + 3, y - 10, '#f6f6fa', 7, .3); stitch(x + 4, y - 12, x + 8, y - 8, '#e4e4ee', 2.4); knot(x, y - 18, 5, '#f4f4fa'); knot(x + 1.2, y - 18, 3, '#e0a040', false); line(x - .5, y - 20, x + 2, y - 19.5, '#fff', 1); }
function redDust() {
  const cx = 1590, cy = 196, r = 140;
  const ring = a => [cx + Math.cos(a) * 196 * Math.cos(-.2) - Math.sin(a) * 40 * Math.sin(-.2), cy + Math.cos(a) * 196 * Math.sin(-.2) + Math.sin(a) * 40 * Math.cos(-.2) + 8];
  running(Array.from({ length: 41 }, (_, i) => ring(Math.PI + i / 40 * Math.PI)), '#d8bb70', 1.5, 6, 6);
  g.save(); g.shadowColor = 'rgba(240,130,90,.65)'; g.shadowBlur = 36 * SS; fill(ell(cx, cy, r, r, 0, 90), '#b9573a'); g.restore();
  const pl = wander(Array.from({ length: 22 }, (_, i) => [cx + Math.cos(i / 22 * TAU) * r, cy + Math.sin(i / 22 * TAU) * r]), 3, 2);
  patch(pl, '#c4603e', { shadow: .5, bevel: 0 });
  g.save(); trace(pl); g.clip();
  dye(cx - 60, cy - 70, 150, 150, '#ffc187', .75); dye(cx + 90, cy + 90, 200, 190, '#3c1238', .8);
  for (let i = 0; i < 7; i++) stem(smooth(Array.from({ length: 7 }, (_, k) => [cx - 170 + k * 58, cy - 108 + i * 38 + Math.sin(k + i * 2) * 8 + k * 3]), false), pick(['#9a3f30', '#de8657', '#a84a34']), 1.3);
  [[-88, -38, 19], [72, -88, 14], [104, 20, 22], [-56, 98, 16], [40, 108, 11], [-110, 30, 9], [-22, -112, 10]].forEach(([a, b, q]) => { fill(ell(cx + a, cy + b, q, q * .62), '#97412f'); dye(cx + a, cy + b + q * .2, q, q * .6, '#e79a68', .7); chain(ell(cx + a, cy + b, q, q * .62), '#dd8a5c', 1.1, true); });
  g.restore();
  g.lineWidth = 3; g.strokeStyle = 'rgba(255,190,140,.45)'; trace(pl); g.stroke();
  stem(smooth([[1500, 262], [1548, 232], [1600, 246], [1648, 214], [1690, 210]], false), '#f0b284', 3);
  stem(smooth([[1588, 246], [1575, 200], [1548, 178]], false), '#f0b284', 2.4);
  [[1470, 190], [1700, 150], [1482, 250]].forEach(([x, y]) => rock(x, y, .9, '#a4503c'));
  // connector tubes
  [[1545, 160, 1600, 172], [1600, 172, 1662, 152]].forEach(([a, b, c, d]) => { stitch(a, b, c, d, '#c7cbdc', 8, .3); walk([[a, b], [c, d]], 9, (x, y, ux, uy) => stitch(x + uy * 4, y - ux * 4, x - uy * 4, y + ux * 4, '#7d86a4', 1.6, 0)); });
  dome(1600, 176, 30); dome(1542, 164, 21); dome(1664, 156, 22);
  module(1622, 112, 34); module(1700, 196, 32); module(1516, 210, 30);
  // dish and mast
  stitch(1500, 144, 1500, 122, '#c8cbd8', 2.4); sat(ell(1496, 116, 13, 9, -.6), '#e8eaf2', { a: -.6, grad: .7 }); stitch(1496, 116, 1488, 104, '#8d95b0', 1.2); knot(1488, 104, 2, '#ff8a5a');
  stitch(1570, 118, 1570, 80, '#c8cbd8', 1.8); [86, 96].forEach(y => stitch(1563, y, 1577, y, '#c8cbd8', 1.1, 0)); knot(1570, 78, 2.6, '#ffd469');
  solar(1618, 262, 4); solar(1628, 286, 3);
  // rover
  const rx = 1550, ry = 278; shade(rx + 4, ry + 4, 30, 6, .45);
  sat([[rx - 22, ry - 8], [rx - 18, ry - 18], [rx + 6, ry - 18], [rx + 10, ry - 24], [rx + 20, ry - 22], [rx + 24, ry - 8]], '#ecd9a6', { a: 0, grad: .4 }); win(rx + 14, ry - 11, 9, 8, false); stitch(rx - 12, ry - 18, rx - 12, ry - 30, '#c8cbd8', 1.3); knot(rx - 12, ry - 31, 2.4, '#e0604a');
  [-17, 0, 18].forEach(k => { knot(rx + k, ry - 3, 7, '#3c344c'); knot(rx + k, ry - 3, 2.6, '#c8cbd8', false); });
  astronaut(1498, 280); astronaut(1662, 230); astronaut(1576, 205);
  // flag
  stitch(1462, 232, 1462, 204, '#e8eaf2', 1.4); sat([[1462, 204], [1480, 207], [1462, 214]], '#f2c65c', { shadow: .2 });
  running(Array.from({ length: 41 }, (_, i) => ring(i / 40 * Math.PI)), '#f2d488', 1.7, 6, 6);
  const [mx, my] = ring(2.5); knot(mx, my, 9, '#d9d5e8'); knot(mx - 2, my - 1, 2.5, '#a9a4c4', false);
  // shooting star in metallic thread
  for (let i = 0; i < 5; i++) stem(smooth([[1780 + i * 3, 330 - i * 4], [1830, 300 - i * 3], [1880 - i * 8, 262]], false), i % 2 ? '#f2d488' : '#fff0c0', .6); knot(1884, 258, 4.5, '#fff0b8');
}
// ---------- continent ----------
function continent() {
  const coast = wander([[92, 468], [170, 420], [262, 438], [350, 402], [448, 425], [530, 388], [640, 402], [720, 362], [812, 388], [930, 372], [1060, 388], [1170, 362], [1270, 402], [1390, 392], [1500, 418], [1640, 388], [1765, 414], [1868, 470], [1846, 548], [1890, 632], [1822, 690], [1884, 760], [1858, 868], [1896, 962], [1818, 1040], [1690, 1022], [1570, 1062], [1440, 1026], [1320, 1050], [1232, 990], [1248, 890], [1194, 802], [1218, 728], [1110, 688], [982, 712], [850, 690], [728, 718], [640, 668], [540, 702], [430, 676], [320, 714], [214, 672], [112, 660], [64, 570]], 13);
  // surf and sandy rim
  for (const [o, c, w] of [[17, '#c9ece6', 1.4], [9, '#eaf8f2', 2]]) { g.save(); g.lineJoin = 'round'; if (o > 10) { g.strokeStyle = 'rgba(150,215,215,.45)'; g.lineWidth = 46; trace(coast); g.stroke(); } g.restore(); const q = coast.map((v, i) => { const a = coast[(i - 4 + coast.length) % coast.length], b = coast[(i + 4) % coast.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [v[0] + (b[1] - a[1]) / L * o, v[1] - (b[0] - a[0]) / L * o]; }); running(q, c, w, 9, 7, true); }
  g.save(); g.lineJoin = 'round'; g.shadowColor = 'rgba(15,30,60,.5)'; g.shadowBlur = 8 * SS; g.shadowOffsetY = 7 * SS; g.strokeStyle = '#e9d09c'; g.lineWidth = 16; trace(coast); g.stroke(); g.restore();
  patch(coast, '#8fb65a', { shadow: 0, fuzz: false });
  chain(coast, '#f4e2b4', 2, true);
  g.save(); trace(coast); g.clip();
  const zone = (pts, col, stitchCol) => { const p = wander(pts, 14); patch(p, col, { shadow: .25 }); feather(p, stitchCol, 1.2, 8); return p; };
  zone([[0, 380], [250, 380], [520, 360], [632, 400], [600, 470], [668, 560], [606, 640], [640, 760], [0, 760]], '#6fa968', '#dbe8b0');   // lantern green
  zone([[636, 340], [900, 345], [1240, 345], [1286, 430], [1222, 520], [1268, 610], [1215, 760], [630, 760], [610, 642], [666, 560], [604, 470]], '#a9bd58', '#f6e7ae');          // hearth meadow
  zone([[1240, 340], [1960, 340], [1960, 700], [1810, 668], [1700, 704], [1560, 668], [1420, 712], [1300, 660], [1228, 700], [1270, 610], [1220, 520], [1290, 430]], '#edcd86', '#fff3cc');     // sand
  zone([[1222, 700], [1302, 656], [1422, 710], [1560, 664], [1702, 702], [1812, 662], [1960, 700], [1960, 1100], [1160, 1100]], '#4f8552', '#b9d68a');     // forest
  g.restore();
  dye(1225, 540, 90, 170, '#c9c26a', .5); dye(1520, 690, 340, 55, '#8fa452', .7); dye(630, 540, 70, 180, '#8cb560', .45);
  // rocky snow pass between snow and meadow
  [[590, 408, 90, 56], [648, 400, 110, 70], [712, 412, 80, 48]].forEach(m => mountain(...m, '#83829c', '#8fb65a'));
  [[555, 420, .7], [570, 430, .8], [694, 424, .7], [752, 418, .8], [772, 424, .65], [616, 425, .75]].forEach(t => spruce(...t));
}
function river(pts, w) {
  const p = smooth(pts, false, 14); g.save(); g.lineCap = g.lineJoin = 'round';
  g.shadowColor = 'rgba(30,20,50,.35)'; g.shadowBlur = 3 * SS; trace(p, false); g.strokeStyle = '#e6d29c'; g.lineWidth = w + 8; g.stroke(); g.shadowColor = 'transparent';
  g.strokeStyle = fabric('#4f9fbd', 'linen'); g.lineWidth = w; g.stroke(); g.restore();
  [-.24, .2].forEach((k, i) => running(p.map(([x, y], j) => [x + k * w * .7 + Math.sin(j * .3 + i) * 2, y + k * w * .5]), '#bfe6ea', 1.1, 8, 10));
}
// ---------- Lantern Valley ----------
function lantern(x, y) { stitch(x, y, x, y - 13, '#5f3b38', 1.3); dye(x, y - 14, 13, 13, '#ffce6a', .75); fill(ell(x, y - 13, 3.6, 4.4), '#ea5a3c'); [-1.6, 0, 1.6].forEach(k => line(x + k, y - 16.5, x + k, y - 9.5, '#ffb060', .7)); line(x - 2.5, y - 18, x + 2.5, y - 18, GOLD, 1.3); line(x - 2.5, y - 8.5, x + 2.5, y - 8.5, GOLD, 1.3); }
function lanterns() {
  // terraces of rice, each a ledge of cloth
  const terr = (cx, cy, rx, ry) => { for (let i = 0; i < 5; i++) { const k = 1 - i * .18, yy = cy - i * 11, p = wander(ell(cx + i * 3, yy, rx * k, ry * k, 0, 14), 4, 1), water = i % 2 === 1;
    patch(wander(ell(cx + i * 3, yy + 7, rx * k, ry * k, 0, 14), 3, 1), '#8a6a48', { shadow: .4, fuzz: false, bevel: 0 });
    patch(p, water ? '#63b7bc' : ['#4f8f45', '', '#76ac48', '', '#a8cc58'][i], { shadow: 0, fuzz: false, type: water ? 'linen' : 'felt' }); stem(p, '#e9d494', 1.4, true);
    g.save(); trace(p); g.clip(); for (let r = -ry * k; r < ry * k; r += 7) { const c = smooth([[cx - rx * k, yy + r], [cx, yy + r + 7], [cx + rx * k, yy + r]], false); if (water) { running(c, '#d5f4ee', .9, 6, 9); walk(c, 9, (a, b) => { stitch(a, b + 3, a - 1.5, b - 1, '#7fb84e', 1, 0); stitch(a, b + 3, a + 1.5, b - 1, '#7fb84e', 1, 0); }); } else walk(c, 5, (a, b) => stitch(a, b + 1, a + 1, b - 3, i === 4 ? '#e4e27a' : '#a8d060', 1.3, .2)); } g.restore(); } };
  terr(170, 505, 92, 52); terr(532, 612, 72, 42);
  river([[455, 370], [420, 435], [455, 485], [398, 530], [395, 580], [455, 625], [440, 735]], 24);
  stem(smooth([[130, 590], [220, 575], [300, 595], [385, 562], [440, 545], [520, 540], [600, 500]], false), '#d9c28c', 3.2);
  // arched stone bridge
  const top = smooth([[362, 566], [384, 548], [410, 540], [436, 547], [462, 562]], false, 8);
  const under = smooth([[444, 572], [430, 556], [411, 551], [392, 557], [379, 574]], false, 8);
  const arch = [...top, [465, 576], ...under, [360, 578]];
  shade(416, 582, 58, 9, .45); sat(arch, '#c9bfc4', { a: 0, w: 1.8, len: 8, shadow: .4 });
  walk(under, 8, (x, y, ux, uy) => stitch(x, y, x - uy * 8, y + ux * 8, '#857c8c', 1.1, 0));
  stem(under, '#6f6678', 1.3); walk(top, 11, (x, y) => { stitch(x, y, x, y - 10, '#9c3f37', 2.2); knot(x, y - 11, 1.8, GOLD); }); stem(top.map(([x, y]) => [x, y - 8]), '#d4584a', 1.8); stem(top, '#f2e8dc', 1.6);
  blossom(96, 478, .9); blossom(243, 448, 1); blossom(275, 462, .75); spruce(110, 548, .8); oak(128, 560, .7, '#4c8a46');
  pagoda(352, 500, 1.02);
  lhouse(171, 470, 34, 14, '#efe4cc', { two: true }); lhouse(286, 525, 40, 15, '#efe4cc', { wing: -1 }); lhouse(232, 560, 34, 14); lhouse(156, 600, 44, 16, '#efe4cc', { wing: 1 }); lhouse(318, 620, 36, 15, '#e8c9a0'); lhouse(240, 644, 30, 13, '#d8c0a0'); lhouse(486, 510, 36, 15, '#efe4cc', { two: true }); lhouse(548, 538, 32, 13, '#e8c9a0'); lhouse(522, 458, 44, 16, '#efe4cc', { wing: -1 });
  blossom(462, 455, .8); blossom(576, 470, 1); blossom(200, 528, .8); blossom(102, 612, 1.05); blossom(370, 648, .95); blossom(271, 600, .7); blossom(493, 644, .9); blossom(590, 580, .75); blossom(418, 410, .7);
  [[197, 580], [262, 578], [333, 586], [368, 570], [445, 566], [478, 540], [530, 560], [578, 527], [130, 604], [352, 524]].forEach(p => lantern(...p));
  person(205, 596); person(342, 586); person(511, 556);
  for (let i = 0; i < 80; i++) { const x = R(100, 590), y = R(440, 660); daisy(x, y, R(0, TAU), R(2, 3.6), '#f6b6c8', .6); }
  [[410, 495, 1], [421, 600, -1], [440, 672, 1]].forEach(([x, y, d]) => fish(x, y, d, .55, '#f08a3c'));
}
// ---------- Hearthmoor ----------
function field(pts, col, a) {
  const p = wander(pts, 6, 2), [x0, y0, x1, y1] = bbox(pts), c = Math.cos(a), s = Math.sin(a), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  patch(p, col, { shadow: .25, fuzz: false, bevel: 0 }); g.save(); trace(p); g.clip();
  const P = (u, v) => [cx + u * c - v * s, cy + u * s + v * c];
  const crops = [col, '#e6c054', '#a9783f', '#8fae48', '#d9a640'];
  let v = -80, k = 0;
  while (v < 80) { const bw = R(16, 28), cc = k === 0 ? col : pick(crops), bend = R(-9, 9);
    fill([P(-95, v), P(0, v + bend), P(95, v), P(95, v + bw), P(0, v + bw + bend), P(-95, v + bw)], cc);
    for (let r = v + 3; r < v + bw - 1; r += 5.5) { const row = smooth([P(-95, r), P(0, r + bend), P(95, r)], false, 10); stem(row, lit(cc, -.2), .9); walk(row, 4, (x, y) => stitch(x, y - 1, x + 1.5, y - 4.5, lit(cc, .22 + R(-.1, .1)), 1.2, .15)); }
    feather(smooth([P(-95, v), P(0, v + bend), P(95, v)], false, 10), '#7f9a3e', 1.1, 4); v += bw; k++; }
  g.restore(); stem(p, '#7f9a3e', 1.8, true); running(p, '#fff0c0', .9, 3, 5, true);
}
function wattle(pts) { walk(pts, 9, (x, y) => stitch(x, y + 2, x, y - 10, '#7a4f34', 2.2)); [-7, -4, -1].forEach((h, i) => stem(pts.map(([x, y], j) => [x, y + h + (j % 2 ? 1 : -1) * (i % 2 ? 1 : -1)]), i % 2 ? '#c09258' : '#9a6c40', 1.1)); }
function keep(x, y) {
  shade(x + 10, y, 50, 11, .45);
  const stone = (p, col) => { sat(p, col, { a: 0, w: 2, len: 8, shadow: .25 }); g.save(); trace(p); g.clip(); const [x0, y0, x1, y1] = bbox(p); let r = 0; for (let yy = y1; yy > y0; yy -= 7, r++) { line(x0, yy, x1, yy, '#6c6678', .9, .65); for (let xx = x0 + (r % 2) * 6; xx < x1; xx += 12) line(xx, yy, xx, yy - 7, '#6c6678', .9, .65); } g.restore(); };
  const crenel = (l, r, yy, col) => { for (let px = l; px < r - 3; px += 10) stone([[px, yy + 1], [px, yy - 8], [px + 6, yy - 8], [px + 6, yy + 1]], col); };
  stone([[x - 22, y], [x - 22, y - 62], [x + 22, y - 62], [x + 22, y]], '#bcb6c0'); crenel(x - 24, x + 28, y - 62, '#c9c3cc');
  stone([[x - 40, y], [x - 40, y - 42], [x - 20, y - 42], [x - 20, y]], '#aaa4b4'); crenel(x - 41, x - 17, y - 42, '#b9b3c0');
  stone([[x + 20, y], [x + 20, y - 48], [x + 40, y - 48], [x + 40, y]], '#9f98ac'); crenel(x + 19, x + 43, y - 48, '#aea7ba');
  door(x, y, 14, 21, '#6b4332'); win(x - 9, y - 36, 6, 10, true, true); win(x + 9, y - 36, 6, 10, false, true); win(x - 30, y - 18, 4, 9, false, true); win(x + 30, y - 22, 4, 9, true, true);
  stitch(x + 2, y - 70, x + 2, y - 96, '#6b4332', 1.8); sat(smooth([[x + 2, y - 96], [x + 14, y - 93], [x + 26, y - 97], [x + 24, y - 85], [x + 13, y - 82], [x + 2, y - 84]], true, 3), '#b8463c', { a: 0, w: 1.3 }); knot(x + 12, y - 89, 2.6, GOLD);
}
function hearth() {
  tufts(940, 540, 260, 140, '#86a040', 150);
  for (let i = 0; i < 90; i++) flower(R(650, 1200), R(410, 690), pick(['#fff3d0', '#f2c65c', '#e8707a', '#b9a0e0']));
  field([[668, 455], [752, 432], [778, 486], [690, 510]], '#e2b84c', .35); field([[1110, 570], [1196, 556], [1210, 618], [1124, 636]], '#e8c25a', -.5); field([[690, 605], [770, 590], [795, 648], [712, 668]], '#c9a046', 1.2); field([[1078, 420], [1170, 408], [1184, 458], [1090, 470]], '#d8b852', 1.9); field([[1040, 632], [1105, 640], [1096, 690], [1030, 680]], '#b7803f', .1);
  river([[760, 360], [800, 420], [792, 470], [830, 510], [810, 570], [850, 630], [838, 720]], 11);
  stem(smooth([[600, 498], [690, 545], [810, 540], [915, 552], [1000, 580], [1060, 540], [1150, 515], [1240, 500], [1330, 520]], false), '#d9c28c', 3.6);
  stem(smooth([[925, 505], [915, 552], [935, 620], [915, 700]], false), '#d9c28c', 2.6);
  [-12, -5, 2, 9, 16].forEach(k => stitch(800 + k, 532, 804 + k, 552, '#a8774a', 4.4));
  oak(720, 428, .9); oak(1056, 408, .8); spruce(850, 418, .9); spruce(866, 430, .7);
  keep(925, 500);
  const th = (x, y, w = 36, smoking = false) => cottage(x, y, { w, h: w * .46, kind: 'thatch', roof: pick(['#d9a842', '#e3b650', '#c99a40']), timber: true, smoking, wall: '#f4e6c6' });
  th(838, 482, 34); th(1012, 478, 40, true); th(762, 538, 38); th(868, 580, 40, true); th(1012, 545, 34); cottage(1108, 524, { w: 56, h: 17, rh: 23, kind: 'thatch', roof: '#b98a38', timber: true, wall: '#e9d4a8' }); th(985, 630, 42); cottage(742, 580, { w: 28, h: 13, wall: '#cfc7c0', kind: 'thatch', roof: '#c99a40' }); wattle([[720, 592], [775, 596], [784, 578]]); th(700, 532, 28); th(1160, 535, 32, true);
  // well
  shade(935, 540, 12, 4); sat([[926, 540], [926, 531], [944, 531], [944, 540]], '#b0aab8', { a: 0, w: 1.4 }); [928, 942].forEach(x => stitch(x, 531, x, 519, '#7a4f34', 1.8)); tiles([[922, 521], [935, 511], [948, 521]], '#c99a40', 4);
  wattle([[860, 612], [905, 604], [945, 612], [948, 650], [938, 674], [886, 678], [858, 662], [860, 612]]);
  sheep(884, 632, 1); sheep(918, 624, -1, .9); sheep(910, 657, 1, .95); sheep(880, 660, -1, .75); sheep(1060, 588, -1, .9); sheep(1085, 600, 1, .7);
  person(897, 532, '#3f6fa8'); person(952, 566); person(1040, 572); person(790, 590);
  // hay ricks
  [[1052, 488], [1072, 494], [736, 500]].forEach(([x, y]) => { shade(x, y, 12, 4); const p = smooth([[x - 11, y], [x - 9, y - 11], [x, y - 17], [x + 9, y - 11], [x + 11, y]], true, 4); sat(p, '#e0b44c', { a: 1.4, w: 1.3, len: 6 }); stem([[x - 9, y - 9], [x + 9, y - 9]], '#9a6c30', .9); });
  oak(664, 540, .9); oak(690, 564, .7); oak(1185, 500, .85); oak(1204, 486, .7); oak(780, 668, .8); oak(1140, 660, .85); oak(690, 640, .65); bush(960, 505, .9, '#6a9c42', '#fff0a8'); bush(1030, 510, .8); bush(822, 660, .9);
}
// ---------- Palm Oasis ----------
function dune(x, y, w, h) {
  const body = smooth([[x - w / 2, y + 6], [x - w * .34, y - h * .26], [x - w * .1, y - h * .62], [x + w * .08, y - h * .7], [x + w * .27, y - h * .48], [x + w * .43, y - h * .1], [x + w * .46, y + 6], [x + w * .1, y + 11], [x - w * .26, y + 10]], true, 8);
  const ridge = smooth([[x + w * .08, y - h * .7], [x + w * .01, y - h * .42], [x + w * .15, y - h * .18], [x + w * .09, y + 10]], false, 10);
  const lee = [...ridge, ...smooth([[x + w * .09, y + 10], [x + w * .46, y + 6], [x + w * .43, y - h * .1], [x + w * .27, y - h * .48], [x + w * .08, y - h * .7]], false, 8)];
  dye(x + w * .06, y + 8, w * .55, h * .28, '#b9803f', .45);
  sat(body, '#f4d794', { a: -.35, w: 1.9, len: 13, shadow: 0, grad: .28, jit: .025, sheen: .12 });
  sat(lee, '#e3b56a', { a: .9, w: 1.8, len: 10, shadow: 0, grad: .3, jit: .025 });
  for (let i = 1; i < 4; i++) running(smooth([[x - w * .4 + i * 8, y + 2], [x - w * .18, y - h * .36 + i * h * .12], [x - w * .02, y - h * .62 + i * h * .2]], false), '#fff0c2', 1, 6, 5);
  stem(smooth([[x - w * .36, y - h * .22], [x - w * .1, y - h * .62], [x + w * .08, y - h * .7]], false), '#fff6d4', 1.5); stem(ridge, '#fff2c4', 1.5);
}
function oasis() {
  dune(1700, 452, 250, 58); dune(1350, 440, 160, 40); dune(1815, 520, 160, 40); dune(1795, 640, 200, 46); dune(1318, 650, 150, 32);
  const pool = wander([[1440, 545], [1480, 518], [1545, 525], [1590, 505], [1640, 535], [1628, 575], [1568, 590], [1530, 572], [1478, 590], [1432, 575]], 6);
  patch(wander([[1400, 545], [1460, 490], [1560, 495], [1620, 470], [1690, 530], [1665, 595], [1560, 625], [1450, 620], [1395, 590]], 10), '#a4b860', { shadow: .2 });
  tufts(1545, 555, 130, 60, '#78984a', 100);
  patch(pool, '#35b2b4', { type: 'linen', shadow: 0, bevel: 1, fuzz: false }); dye(1540, 552, 80, 35, '#146e90', .7); chain(pool, '#f6e4b0', 2, true);
  for (let i = 0; i < 4; i++) stem(ell(1540 + R(-40, 45), 553 + R(-12, 16), R(9, 18), R(2.5, 4.5)).slice(2, 13), '#c2f0ea', 1);
  stem(smooth([[1300, 522], [1360, 545], [1420, 620], [1520, 650], [1630, 630], [1700, 575], [1800, 570]], false), '#d3a35c', 2.8);
  // foggara shafts
  for (let i = 0; i < 6; i++) { const x = 1662 + i * 34, y = 505 - i * 8; knot(x, y, 6, '#c99a5c'); knot(x, y - 1, 2.6, '#5a3a30', false); }
  running([[1630, 515], [1850, 462]], '#b8864e', 1.2, 4, 7);
  adobe(1362, 512, 36, 24, { awn: true }); adobe(1410, 482, 32, 30); adobe(1462, 466, 40, 24, { dome: true }); adobe(1530, 468, 30, 36); adobe(1345, 572, 34, 22); adobe(1668, 540, 36, 26, { dome: true }); adobe(1716, 576, 34, 30); adobe(1672, 610, 42, 22, { awn: true }); adobe(1383, 620, 30, 24);
  palm(1330, 505, .9, -8); palm(1438, 525, 1.05, -10); palm(1462, 516, .8, 6); palm(1596, 505, 1.1, 8); palm(1622, 520, .85, 12); palm(1420, 595, 1, -9); palm(1650, 590, .9, 9); palm(1500, 500, .7, -5); palm(1745, 545, .9, 6); palm(1325, 610, .75, -6); palm(1578, 612, .95, 7); palm(1456, 614, .7, -4);
  camel(1482, 674, 1, 1.15); camel(1550, 666, 1, 1.3); camel(1618, 678, 1, 1.02); person(1450, 674, '#3b4f9a'); person(1640, 678, '#f4ead4');
  person(1400, 530, '#f4ead4'); person(1495, 600, '#c4523f'); person(1690, 640, '#2f8d8a');
  // pots and market rug
  sat([[1588, 645], [1622, 640], [1626, 655], [1592, 661]], '#b8463c', { a: .2 }); running([[1590, 647], [1620, 643], [1623, 653], [1594, 658]], GOLD, 1, 3, 3, true);
  [[1598, 650], [1609, 646], [1617, 652], [1382, 577], [1388, 581]].forEach(([x, y]) => { fill(ell(x, y - 4, 4.5, 5.5), '#b8683c'); line(x - 2.5, y - 10, x + 2.5, y - 10, '#8a4428', 2); line(x - 2, y - 6, x - 1, y - 3, '#f0b080', 1.2); });
  [[1270, 470], [1790, 590], [1850, 555], [1310, 440]].forEach(p => rock(...p, .8, '#c99a6c'));
  for (let i = 0; i < 60; i++) { const x = R(1270, 1860), y = R(430, 690); knot(x, y, R(.8, 1.4), '#c8994f', false); }
}
// ---------- Porchlight Bay ----------
function sailboat(x, y, s = 1, d = 1, col = '#f7f0e0') { shade(x, y + 5, 24 * s, 5, .35); const P = (a, b) => [x + a * s * d, y + b * s]; stitch(...P(0, 0), ...P(0, -42), '#6b4332', 1.8 * s); sat([P(2, -41), P(12, -24), P(21, -7), P(2, -7)], col, { a: 1.2 }); sat([P(-2, -34), P(-9, -20), P(-18, -8), P(-2, -8)], lit(col, -.1), { a: -1.2 }); sat(smooth([P(-23, -4), P(0, -3), P(24, -6), P(15, 6), P(-13, 6)], true, 4), pick(['#c4523f', '#3f6fa8', '#3f8a6a', '#d99a32']), { a: 0 }); stem([P(-20, -2), P(20, -3)], CREAM, 1); sat([P(0, -43), P(10, -40), P(0, -37)], '#d8584a', { shadow: 0 }); stem(smooth([P(-24, 9), P(-6, 7), P(8, 11), P(27, 7)], false), '#d6f0f2', 1); }
function lighthouse(x, y) {
  dye(x, y - 82, 80, 60, '#ffe39a', .55);
  [[-1, -10], [-1, 8], [1, -10], [1, 8]].forEach(([d, k]) => running([[x + d * 12, y - 82], [x + d * 66, y - 82 + k]], '#ffe9a8', 1.6, 6, 5));
  rock(x - 20, y + 6, 1.4); rock(x + 18, y + 8, 1.2);
  shade(x + 8, y, 30, 9, .45);
  const body = [[x - 17, y], [x - 10, y - 70], [x + 10, y - 70], [x + 17, y]];
  sat(body, '#f8f1e4', { a: 0, w: 1.7, grad: .6 }); g.save(); trace(body); g.clip(); [[-18, -6], [-42, -30], [-70, -56]].forEach(([a, b]) => sat([[x - 24, y + b], [x - 24, y + a], [x + 24, y + a], [x + 24, y + b]], '#c8473c', { a: 0, shadow: 0, grad: .5 })); g.restore(); stem(body, '#7a3a34', .9, true);
  door(x, y, 9, 13, '#3f5f94'); win(x, y - 25, 5, 7, true, true); win(x, y - 48, 5, 7, true, true);
  sat([[x - 14, y - 70], [x - 14, y - 75], [x + 14, y - 75], [x + 14, y - 70]], '#3c3450', { w: 1.3 }); win(x, y - 75, 15, 13); tiles([[x - 11, y - 88], [x - 4, y - 97], [x, y - 99], [x + 4, y - 97], [x + 11, y - 88]], '#c8473c', 4); knot(x, y - 100, 2.4, GOLD);
}
function bay() {
  const isle = wander([[70, 800], [140, 745], [250, 752], [330, 725], [450, 742], [560, 730], [640, 790], [622, 868], [668, 940], [620, 1018], [540, 1045], [500, 1000], [520, 945], [478, 892], [410, 870], [322, 880], [282, 930], [300, 996], [262, 1040], [150, 1032], [66, 960], [88, 880]], 11);
  g.save(); g.strokeStyle = 'rgba(160,222,218,.5)'; g.lineWidth = 42; g.lineJoin = 'round'; trace(isle); g.stroke(); g.strokeStyle = '#e9d09c'; g.lineWidth = 18; trace(isle); g.stroke(); g.restore();
  patch(isle, '#98bd5e', {}); chain(isle, '#f4e2b4', 1.8, true);
  dye(390, 890, 190, 90, '#e8d090', .65);
  [[150, 790, 90, 52], [215, 784, 110, 66]].forEach(m => mountain(...m, '#8490ac', '#98bd5e'));
  [[100, 820, .8], [118, 806, .9], [262, 782, .85], [280, 796, .65], [96, 845, .65]].forEach(t => spruce(...t));
  stem(smooth([[110, 884], [190, 858], [280, 880], [330, 868], [420, 850], [520, 862], [585, 900], [575, 990]], false), '#dcc491', 3.6);
  const lane = p => stem(smooth(p, false), '#dcc491', 2.4);
  lane([[345, 866], [340, 830], [300, 815], [330, 796], [480, 805], [500, 862]]); lane([[190, 860], [186, 900], [190, 960], [215, 1005]]); lane([[420, 850], [405, 805], [420, 795]]);
  const bed = (x, y, n, col) => { patch(wander(ell(x, y + 1, 20, 11, 0, 12), 3, 1), '#7fa84c', { shadow: .2, bevel: 0 }); [-2, 5].forEach(k => running([[x - 15, y + k + 2], [x + 15, y + k + 2]], '#8a6238', 2, 5, 3)); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = x - 12 + i * 8, b = y - 3 + j * 7; daisy(a, b, -2.2, 4.5, '#5f9a40', .8); daisy(a, b, -.9, 4.5, '#6fae48', .8); knot(a, b - 2, 1.4, col, false); } };
  bed(245, 822, 4, '#f2a04c'); bed(178, 838, 4, '#e8607a'); bed(112, 955, 4, '#fff3d0'); bed(618, 955, 4, '#f2c65c'); bed(560, 820, 4, '#b080e0');
  const fence = (x1, y1, x2, y2) => { walk([[x1, y1], [x2, y2]], 7, (x, y) => stitch(x, y, x, y - 7, '#fbf3df', 1.8)); stitch(x1, y1 - 5, x2, y2 - 5, '#fbf3df', 1.1, .15); };
  fence(130, 894, 176, 896); fence(300, 848, 340, 848); fence(470, 858, 505, 860); fence(196, 924, 240, 924);
  const house = (x, y, wall, roof, w = 34) => cottage(x, y, { w, h: w * .58, wall, roof });
  house(322, 788, '#f0c35c', '#a8503f', 34); house(367, 776, '#8ec0cc', '#4a5c8a', 32); house(414, 790, '#f2a58c', '#8a4a5c', 34); cottage(470, 778, { w: 46, h: 27, wall: '#f4ead4', roof: '#c4684a', smoking: true }); house(526, 796, '#a9c98c', '#7a5140', 34);
  house(282, 838, '#e8807a', '#4a5c8a', 36); house(363, 838, '#f4ead4', '#b25444', 38); house(448, 842, '#f0c35c', '#4f7c9c', 34); house(512, 848, '#b9a0d8', '#8a4a5c', 36); house(586, 852, '#8ec0cc', '#c4684a', 32);
  house(148, 882, '#f2a58c', '#4f7c9c'); house(214, 912, '#f4ead4', '#a8503f', 36); house(154, 952, '#f0c35c', '#7a5c94'); house(222, 990, '#a9c98c', '#b25444'); house(268, 950, '#f2d8b0', '#4a5c8a', 30);
  oak(108, 915, .7); oak(100, 965, .8); oak(186, 1022, .65); oak(618, 898, .7); bush(255, 858, 1, '#5c9a4a', '#f3a0b8'); bush(408, 848, .9, '#5c9a4a', '#ffe08a'); bush(130, 1000, 1.2); bush(550, 870, .8, '#5c9a4a', '#fff');
  const pier = (x1, y1, x2, y2) => { walk([[x1, y1], [x2, y2]], 14, (x, y) => stitch(x, y, x, y + 13, '#5e3f30', 2.6)); walk([[x1, y1], [x2, y2]], 6, (x, y, ux, uy) => stitch(x + uy * 8, y - ux * 8, x - uy * 8, y + ux * 8, '#b88a58', 4.4)); };
  pier(318, 892, 368, 944); pier(478, 900, 438, 956); pier(283, 956, 340, 978);
  sailboat(380, 1000, 1, 1); sailboat(448, 1035, .85, -1); sailboat(408, 925, .62, 1, '#f4c8a0'); sailboat(46, 1040, .8, 1);
  lighthouse(578, 1014);
   oak(200, 846, .55); oak(442, 798, .5); oak(540, 878, .6); oak(250, 912, .55); person(120, 880, '#3f6fa8');
  person(335, 872); person(470, 868, '#d99a32'); person(195, 940); person(352, 926);
  [[260, 870], [398, 868], [505, 872], [180, 870]].forEach(p => lantern(...p));
  [[420, 966], [330, 1045]].forEach(([x, y]) => stem(smooth([[x - 8, y - 4], [x, y], [x + 8, y - 5]], false), '#f4f7ff', 1.3));
}
// ---------- Kelp Hollow ----------
function kelp(x, y, h, col, ph) { const p = smooth(Array.from({ length: 6 }, (_, i) => [x + Math.sin(i * 1.5 + ph) * 8, y - h * i / 5]), false, 8); chain(p, col, 1.6); walk(p, 11, (a, b, ux, uy, n) => daisy(a, b, -1.57 + (n % 2 ? 1 : -1) * 1, R(9, 14), lit(col, R(-.05, .2)), 1.1)); }
function coral(x, y, col, s = 1, kind = 0) {
  if (kind === 0) { const br = (x0, y0, a, l, d) => { const x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l; stitch(x0, y0, x1, y1, col, (d + 1.2) * 1.3 * s); if (d > 0) { br(x1, y1, a - R(.35, .7), l * .75, d - 1); br(x1, y1, a + R(.35, .7), l * .75, d - 1); } else knot(x1, y1, 2 * s, lit(col, .2), false); }; br(x, y, -1.57, 11 * s, 2); }
  else if (kind === 1) { for (let i = -5; i <= 5; i++) { const a = -1.57 + i * .2; stem(smooth([[x, y], [x + Math.cos(a) * 12 * s, y + Math.sin(a) * 14 * s], [x + Math.cos(a) * 21 * s, y + Math.sin(a) * 22 * s]], false), col, 1.3); knot(x + Math.cos(a) * 22 * s, y + Math.sin(a) * 23 * s, 2 * s, lit(col, .25)); } }
  else { for (let i = 0; i < 6; i++) { const a = R(-8, 8) * s, h = R(8, 20) * s; stitch(x + a, y, x + a * 1.3, y - h, col, 5 * s); fill(ell(x + a * 1.3, y - h, 2.6 * s, 1.4 * s), lit(col, -.45)); } }
}
function bubble(x, y, r, roof) {
  shade(x + 5, y + r * .85, r * 1.3, r * .35, .5);
  sat([[x - r * .9, y + r * .55], [x + r * .9, y + r * .55], [x + r * .7, y + r], [x - r * .7, y + r]], '#e8836a', { a: 0, w: 1.6 });
  dye(x, y, r * 1.7, r * 1.7, '#bff6ee', .5);
  fill(ell(x, y, r, r, 0, 48), 'rgba(196,240,238,.55)');
  cottage(x, y + r * .58, { w: r * .95, h: r * .46, rh: r * .42, roof, wall: '#f6e6c4' });
  bush(x - r * .55, y + r * .6, r / 70, '#4faa7c'); bush(x + r * .6, y + r * .6, r / 80, '#4faa7c', '#f7a0b8');
  g.save(); const gr = g.createRadialGradient(x - r * .3, y - r * .35, r * .2, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(150,230,240,.42)'); fill(ell(x, y, r, r, 0, 48), gr); g.restore();
  chain(ell(x, y, r, r, 0, 48), '#e4fbf8', 1.5, true);
  stem(Array.from({ length: 9 }, (_, i) => [x + Math.cos(3.4 + i * .17) * r * .78, y + Math.sin(3.4 + i * .17) * r * .78]), '#ffffff', 1.7); knot(x + r * .45, y - r * .55, 2.4, '#fff', false); knot(x, y - r, 3, '#e8836a');
}
function kelpHollow() {
  const lag = wander([[700, 800], [748, 740], [838, 752], [920, 718], [1025, 742], [1120, 718], [1190, 790], [1180, 870], [1218, 950], [1140, 1028], [1030, 1012], [930, 1052], [820, 1022], [735, 1032], [682, 950], [712, 880]], 13);
  g.save(); g.lineJoin = 'round'; g.strokeStyle = 'rgba(150,225,215,.55)'; g.lineWidth = 46; trace(lag); g.stroke(); g.strokeStyle = '#e4d29e'; g.lineWidth = 17; trace(lag); g.stroke(); g.restore();
  patch(lag, '#238ea6', { type: 'linen', shadow: 0, fuzz: false }); chain(lag, '#d8f4e6', 2, true);
  g.save(); trace(lag); g.clip(); dye(950, 900, 230, 160, '#0c3f6c', .85); dye(880, 760, 180, 90, '#8ff0d8', .5);
  for (let i = 0; i < 7; i++) { const x = 730 + i * 72 + R(-15, 15); g.globalAlpha = .1; trace([[x, 720], [x + 22, 720], [x + 90, 960], [x + 40, 960]]); g.fillStyle = '#dcfff0'; g.fill(); g.globalAlpha = 1; }
  for (let r = 0; r < 6; r++) running(smooth([[690, 780 + r * 48], [820, 766 + r * 48], [940, 790 + r * 48], [1070, 764 + r * 48], [1220, 786 + r * 48]], false), '#62bcc4', 1, 6, 8);
  patch(wander([[690, 1000], [770, 975], [860, 1000], [950, 985], [1060, 1004], [1140, 975], [1230, 990], [1220, 1080], [690, 1080]], 9), '#d8c490', { shadow: .3, fuzz: true });
  g.restore();
  [[720, 935, 90, '#3f9a5a'], [736, 980, 120, '#58ad54'], [760, 1000, 80, '#2f8668'], [1160, 955, 140, '#3f9a5a'], [1186, 930, 90, '#58ad54'], [1130, 990, 85, '#2f8668'], [718, 870, 70, '#2f8668'], [1178, 850, 70, '#58ad54'], [945, 778, 40, '#2f8668']].forEach(([x, y, h, c], i) => kelp(x, y, h, c, i));
  // glass tubes
  const hubs = [[945, 870], [822, 820], [1072, 818], [848, 948], [1056, 942]];
  [[1, 0], [2, 0], [3, 0], [4, 0], [1, 3], [2, 4]].forEach(([a, b]) => { const [x1, y1] = hubs[a], [x2, y2] = hubs[b]; line(x1, y1, x2, y2, '#154a6a', 19, .45); line(x1, y1, x2, y2, '#a8e4e8', 15, .8); walk([[x1, y1], [x2, y2]], 12, (x, y, ux, uy) => stitch(x + uy * 7, y - ux * 7, x - uy * 7, y + ux * 7, '#e8836a', 1.6, 0)); stem([[x1 + 2, y1 - 8], [x2 + 2, y2 - 8]], '#e8fcfa', 1.1); stem([[x1, y1 + 8], [x2, y2 + 8]], '#7cc0cc', 1.1); });
  bubble(822, 820, 40, '#b25444'); bubble(1072, 818, 40, '#4f7c9c'); bubble(945, 870, 56, '#8a62a0'); bubble(848, 948, 37, '#c98a3c'); bubble(1056, 942, 38, '#3f8a6a');
  [[745, 800], [888, 780], [1010, 776], [1140, 796], [745, 876], [1175, 916]].forEach(([x, y]) => { rock(x - 6, y, 1.5, '#4f7f94'); rock(x + 10, y + 2, 1, '#3f6a84'); kelp(x + 18, y, 26, '#2f8668', x); });
  [[745, 790, '#f07a78', 1, 1], [778, 1015, '#f2a04c', 1.1, 0], [806, 1005, '#d870b0', .9, 2], [910, 1018, '#f07a78', 1, 1], [950, 1015, '#f2c65c', 1, 2], [1005, 1014, '#b080e0', 1.1, 0], [1110, 1000, '#f07a78', 1.1, 0], [1140, 786, '#f2a04c', .9, 1], [888, 770, '#d870b0', .8, 0], [1010, 765, '#f2a04c', .8, 2], [745, 865, '#f2c65c', .8, 2], [1175, 905, '#d870b0', .9, 1]].forEach(([x, y, c, s, k]) => coral(x, y, c, s, k));
  [[980, 772, 1, .9, '#f2c94c'], [1000, 786, 1, .7, '#f2c94c'], [962, 790, 1, .75, '#f2c94c'], [760, 830, -1, 1, '#f08a3c'], [775, 850, -1, .7, '#f08a3c'], [1140, 872, -1, .9, '#f4f0e0'], [885, 878, 1, .7, '#e8607a'], [1000, 885, -1, .7, '#8ad0d8'], [770, 912, 1, .8, '#e8607a'], [1122, 848, 1, .7, '#8ad0d8']].forEach(f => fish(...f));
  // turtle
  const tx = 950, ty = 962;
  [[-18, -6, -34, -16], [-14, 8, -26, 17], [14, -8, 26, -20], [16, 8, 30, 15]].forEach(([a, b, c, d]) => sat(smooth([[tx + a, ty + b - 4], [tx + c, ty + d], [tx + a * .5, ty + b + 4]], true, 5), '#8fbe6a', { a: Math.atan2(d, c), w: 1.3 }));
  sat(ell(tx + 30, ty - 5, 10, 8, -.25), '#9cc874', { w: 1.3 }); knot(tx + 34, ty - 8, 1.4, INK, false);
  sat(ell(tx, ty, 26, 17, -.08), '#5f7a3c', { a: .4, grad: .5 }); [[0, 0, 8], [-13, 1, 6], [13, -1, 6], [-6, -9, 5], [7, -9, 5], [-6, 10, 5], [7, 9, 5]].forEach(([a, b, q]) => { sat(ell(tx + a, ty + b, q, q * .8, 0, 6), '#b08a44', { w: 1.1, shadow: 0 }); stem(ell(tx + a, ty + b, q, q * .8, 0, 6), '#4a5a30', .7, true); }); stem(ell(tx, ty, 26, 17, -.08), '#d9c278', 1.2, true);
  for (let i = 0; i < 26; i++) { const x = R(730, 1170), y = R(745, 990), r = R(1.4, 3.2); g.lineWidth = 1; g.strokeStyle = '#d6fbf6'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); knot(x - r * .3, y - r * .3, .8, '#fff', false); }
}
// ---------- Wildwood ----------
function giant(x, y, s = 1, col = '#3f7a42') {
  shade(x + 14, y, 70 * s, 17 * s, .5);
  const tr = smooth([[x - 30 * s, y + 5], [x - 13 * s, y - 8 * s], [x - 10 * s, y - 36 * s], [x - 20 * s, y - 62 * s], [x - 8 * s, y - 56 * s], [x, y - 68 * s], [x + 8 * s, y - 54 * s], [x + 22 * s, y - 64 * s], [x + 11 * s, y - 36 * s], [x + 14 * s, y - 9 * s], [x + 33 * s, y + 4], [x + 11 * s, y], [x, y + 8], [x - 12 * s, y]], true, 5);
  sat(tr, '#7c5038', { a: 1.52, w: 2.2, len: 11, grad: .55 });
  for (let i = -2; i <= 2; i++) stem(smooth([[x + i * 4 * s, y - 50 * s], [x + i * 3 * s + R(-3, 3), y - 26 * s], [x + i * 6 * s, y - 2]], false), i % 2 ? '#4e3026' : '#a8764c', 1.2);
  [[-34, -70, 30], [32, -73, 31], [-14, -96, 32], [20, -98, 27], [0, -73, 31], [-44, -90, 20], [46, -94, 19], [3, -116, 23]].forEach(([dx, dy, r]) => {
    const cx = x + dx * s, cy = y + dy * s; r *= s;
    g.save(); g.shadowColor = 'rgba(15,30,30,.5)'; g.shadowBlur = 7 * SS; g.shadowOffsetY = 5 * SS; fill(ell(cx, cy, r * .93, r * .82), lit(col, -.3)); g.restore();
    for (let ring = 1; ring >= .18; ring -= .2) for (let a = R(0, 1); a < TAU; a += 7 / (r * ring)) { const px = cx + Math.cos(a) * r * ring * .82, py = cy + Math.sin(a) * r * ring * .72; daisy(px, py, a + R(-.4, .4), R(6.5, 9) * s, lit(col, -(Math.cos(a) * .5 + Math.sin(a)) * ring * .2 + (1 - ring) * .08 + R(-.07, .09)), 1.1); }
    for (let i = 0; i < r * 1.1; i++) { const a = R(2.9, 5.4), q = Math.sqrt(rnd()) * r * .78; knot(cx + Math.cos(a) * q, cy + Math.sin(a) * q * .85, R(1.4, 2.4) * s, lit(col, R(.12, .3)), false); }
  });
}
function wildwood() {
  river([[1562, 690], [1540, 752], [1590, 800], [1555, 858], [1602, 915], [1568, 975], [1592, 1095]], 27);
  [[1552, 735, .6], [1580, 840, .8], [1550, 900, .6], [1612, 945, .7]].forEach(p => rock(...p));
  // back row
  [[1262, 742, .7], [1286, 760, .85], [1850, 735, .8], [1872, 758, .65], [1640, 718, .6]].forEach(t => spruce(t[0], t[1], t[2] * 1.3));
  oak(1335, 748, 1.2, '#4c8a46'); oak(1385, 736, .95, '#6a9a48'); oak(1470, 735, 1.05, '#3f7d4a'); oak(1700, 738, 1.15, '#5f9a48'); oak(1762, 750, .9, '#77a84a'); oak(1808, 728, 1, '#3f7d4a'); oak(1510, 722, .75);
  giant(1338, 868, .95, '#417c44'); giant(1462, 830, .82, '#5a8c3e'); giant(1712, 848, 1.02, '#37704a'); giant(1830, 918, .8, '#4f8a40');
  // moss, ferns and clearings
  for (let i = 0; i < 26; i++) dye(R(1270, 1850), R(740, 1030), R(35, 75), R(18, 38), pick(['#2c5c40', '#7ea24c', '#35684a']), .55);
  dye(1440, 940, 105, 58, '#b8cc66', .95); dye(1700, 945, 105, 60, '#b8cc66', .95);
  const fern = (x, y, s, c) => [-2.7, -2.2, -1.57, -.95, -.45].forEach(a => { const p = smooth([[x, y], [x + Math.cos(a) * 11 * s, y + Math.sin(a) * 13 * s], [x + Math.cos(a) * 20 * s, y + Math.sin(a) * 14 * s + 3]], false, 5); walk(p, 3.2, (px, py, ux, uy, n) => { const l = (6 - n * .7) * s + 1; stitch(px, py, px - uy * l + ux * 2, py + ux * l + uy * 2, c, 1.2, .15); stitch(px, py, px + uy * l + ux * 2, py - ux * l + uy * 2, lit(c, -.1), 1.2, .15); }); stem(p, lit(c, .2), .6); });
  for (let i = 0; i < 46; i++) { const x = R(1265, 1860), y = R(860, 1045); if (Math.hypot((x - 1440) / 1.6, y - 935) > 55 && Math.hypot((x - 1700) / 1.6, y - 940) > 55 && Math.abs(x - 1578) > 40) fern(x, y, R(.6, 1), pick(['#6aa348', '#4f9050', '#86b450'])); }
  tufts(1445, 938, 85, 45, '#8aa844', 45); tufts(1696, 940, 80, 50, '#8aa844', 45);
  for (let i = 0; i < 90; i++) { const x = R(1280, 1840), y = R(880, 1035); flower(x, y, pick(['#fff3d0', '#f2c65c', '#c9a8ee'])); }
  bear(1428, 958, 1, 1.45);
  fish(1563, 935, -1, .85, '#e89070'); stem(ell(1563, 944, 14, 4).slice(0, 15), '#e4f8fa', 1);
  deer(1672, 964, -1, 1.3); deer(1748, 948, -1, .8, false);
  fox(1668, 1028, -1, 1.35); rabbit(1505, 992, 1, 1.2); rabbit(1481, 1002, -1, .9);
  // fallen log and owl
  shade(1330, 990, 50, 8); stitch(1292, 984, 1372, 994, '#7c5038', 17, .4); walk([[1296, 979], [1368, 988]], 9, (x, y) => stitch(x, y, x + 8, y + 1, '#a8764c', 1.3, 0)); fill(ell(1372, 994, 6, 9, -.15), '#d9ae7a'); stem(ell(1372, 994, 3.5, 5.5, -.15), '#8a5c3a', .8, true);
  owl(1322, 976, 1.25);
  const toad = (x, y, s) => { stitch(x, y, x, y - 6 * s, CREAM, 3 * s); const p = [[x - 6 * s, y - 5 * s], [x - 4 * s, y - 10 * s], [x, y - 12 * s], [x + 4 * s, y - 10 * s], [x + 6 * s, y - 5 * s]]; sat(p, '#d0493c', { w: 1.1, shadow: .2 }); knot(x - 2 * s, y - 8 * s, 1.1, CREAM, false); knot(x + 2.5 * s, y - 7 * s, .9, CREAM, false); };
  toad(1282, 1003, 1.2); toad(1292, 1008, .8); toad(1790, 975, 1); toad(1502, 870, .9);
  [[1262, 920, 1.3], [1285, 938, .9], [1490, 1010, 1.2], [1530, 1035, .9], [1625, 1005, 1], [1780, 1000, 1.3], [1815, 1015, 1], [1400, 1015, 1.1], [1760, 868, 1], [1400, 868, .9], [1638, 868, .9], [1510, 885, .8]].forEach(([x, y, s]) => bush(x, y, s * 1.3, '#57914a', rnd() < .4 ? '#f7e4a0' : null));
  [[1255, 850, 1.3], [1250, 990, 1], [1868, 990, 1.4], [1842, 1012, 1], [1742, 1038, 1.1], [1228, 790, 1]].forEach(t => spruce(...t));
  [[1262, 800, .8, '#4c8a46'], [1400, 790, .8, '#6a9a48'], [1500, 790, .7, '#3f7d4a'], [1655, 782, .75, '#77a84a'], [1780, 815, .8, '#5f9a48'], [1868, 800, .75, '#4c8a46'], [1240, 955, .7, '#3f7d4a']].forEach(t => oak(...t));
  [[1408, 745, 1], [1610, 760, .9], [1520, 760, .8], [1745, 790, .8], [1290, 830, .9]].forEach(t => spruce(...t));
  oak(1356, 1040, .8, '#3f7d4a'); oak(1462, 1048, .7); oak(1885, 850, .9);
}
// ---------- between worlds, then the binding ----------
function extras() {
  const whale = (x, y) => { const p = smooth([[x - 30, y], [x - 18, y - 14], [x + 8, y - 16], [x + 28, y - 4], [x + 40, y - 14], [x + 52, y - 18], [x + 46, y - 6], [x + 52, y + 4], [x + 40, y - 2], [x + 26, y + 8], [x - 16, y + 9]], true, 5); sat(p, '#3d5f8c', { a: .1, grad: .4 }); sat(smooth([[x - 30, y + 1], [x - 8, y + 4], [x + 18, y + 4], [x + 24, y + 8], [x - 16, y + 9]], true, 4), '#cfe0e8', { a: 0, shadow: 0 }); knot(x - 18, y - 4, 1.6, '#12182c', false); [[-6, -30], [0, -34], [6, -29]].forEach(([a, b]) => { stem(smooth([[x - 8, y - 17], [x - 8 + a * .4, y + b + 3], [x - 8 + a, y + b + 6]], false), '#e4f6fa', 1.1); knot(x - 8 + a, y + b + 8, 1.6, '#f4fcff', false); }); stem(smooth([[x - 44, y + 12], [x - 8, y + 14], [x + 24, y + 11], [x + 58, y + 14]], false), '#d6f0f2', 1.2); };
  whale(46, 708); sailboat(672, 708, .7, -1); sailboat(1876, 420, .55, -1);
  [[34, 610, 1.3], [52, 626, .8], [680, 1050, 1], [1232, 1058, 1.1], [34, 455, .9], [1888, 705, 1]].forEach(p => rock(...p));
  [[1872, 1055], [680, 750], [32, 760]].forEach(([x, y]) => [-1, 1].forEach(d => stem(smooth([[x + d * 12, y - 4], [x + d * 5, y - 1], [x, y + 3]], false), '#f8f8ff', 1.4)));
}
function binding() {
  const t = 15, col = '#8a3f4e';
  g.save(); g.shadowColor = 'rgba(15,5,30,.6)'; g.shadowBlur = 9 * SS; g.beginPath(); g.rect(-30, -30, W + 60, H + 60); g.roundRect(t, t, W - 2 * t, H - 2 * t, 20); g.fillStyle = fabric(col, 'linen'); g.fill('evenodd'); g.restore();
  const rr = i => [[i + 16, i], [W - i - 16, i], [W - i, i + 16], [W - i, H - i - 16], [W - i - 16, H - i], [i + 16, H - i], [i, H - i - 16], [i, i + 16]];
  running(rr(7), '#f4d58a', 1.7, 9, 7, true); stem(rr(t + 1), '#e9bc55', 1.4, true);
}
function paint() {
  const t0 = Date.now();
  sea(); skies(); continent(); frost(); cloudrest(); redDust();
  lanterns(); hearth(); oasis(); bay(); kelpHollow(); wildwood(); extras();
  // light: warm from the top left, gentle vignette
  g.globalCompositeOperation = 'soft-light';
  const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, 'rgba(255,240,205,.42)'); gr.addColorStop(.5, 'rgba(255,240,205,.08)'); gr.addColorStop(1, 'rgba(70,40,100,.35)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'source-over';
  const v = g.createRadialGradient(W / 2, H / 2, 560, W / 2, H / 2, 1180); v.addColorStop(0, 'rgba(30,10,45,0)'); v.addColorStop(1, 'rgba(30,10,45,.3)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  binding();
  const o = document.createElement('canvas'); o.width = W; o.height = H; const x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.filter = 'contrast(1.07) saturate(1.1)'; x.drawImage(cv, 0, 0, W, H);
  console.log('painted in ms', Date.now() - t0);
  return o.toDataURL('image/png');
}
