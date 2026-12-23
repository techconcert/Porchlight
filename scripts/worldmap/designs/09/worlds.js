// ---------- the crazy quilt: nine uneven blocks, Wildwood in the middle ----------
const BLOCKS = {
  frost: [[-20, -20], [610, -20], [572, 150], [642, 300], [556, 425], [335, 388], [165, 448], [-20, 408]],
  cloud: [[610, -20], [1272, -20], [1232, 180], [1290, 345], [1040, 388], [820, 342], [642, 300], [572, 150]],
  red: [[1272, -20], [1940, -20], [1940, 428], [1680, 388], [1475, 446], [1290, 345], [1232, 180]],
  lantern: [[-20, 408], [165, 448], [335, 388], [556, 425], [612, 560], [545, 732], [335, 702], [-20, 748]],
  wild: [[556, 425], [642, 300], [820, 342], [1040, 388], [1290, 345], [1348, 520], [1270, 738], [1005, 768], [780, 720], [545, 732], [612, 560]],
  oasis: [[1290, 345], [1475, 446], [1680, 388], [1940, 428], [1940, 732], [1690, 695], [1480, 757], [1270, 738], [1348, 520]],
  hearth: [[-20, 748], [335, 702], [545, 732], [780, 720], [705, 885], [748, 1100], [-20, 1100]],
  bay: [[780, 720], [1005, 768], [1270, 738], [1338, 882], [1278, 1100], [748, 1100], [705, 885]],
  kelp: [[1270, 738], [1480, 757], [1690, 695], [1940, 732], [1940, 1100], [1278, 1100], [1338, 882]],
};
const CLOTH = { frost: '#e4eaf4', cloud: '#a9d3e0', red: '#2b2858', lantern: '#8ba67c', wild: '#47714c', oasis: '#e6c683', hearth: '#b9ac58', bay: '#a5b878', kelp: '#1f6f86' };
const EDGES = {};
function block(name) {
  const e = EDGES[name] || (EDGES[name] = smooth(BLOCKS[name].flatMap((a, i, p) => { const b = p[(i + 1) % p.length], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; return [a, [(a[0] * 3 + b[0]) / 4, (a[1] * 3 + b[1]) / 4], [mx, my], [(a[0] + b[0] * 3) / 4, (a[1] + b[1] * 3) / 4]]; }), true, 6));
  patch(e, CLOTH[name], { shadow: .7, type: name === 'kelp' || name === 'cloud' ? 'linen' : 'felt', bevel: 1 });
  return e;
}
const inside = (p, fn) => { g.save(); trace(p); g.clip(); fn(); g.restore(); };
const arc = (cx, cy, rx, ry, a0, a1, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
const lane = (p, w = 3) => { stem(smooth(p, false), '#e2cb98', w); };
function mountain(x, y, w, h) {
  const px = x + R(-.08, .08) * w, py = y - h, L = [x - w / 2, y], Rr = [x + w / 2, y];
  const at = (a, b, t, j) => [a[0] + (b[0] - a[0]) * t + R(-j, j), a[1] + (b[1] - a[1]) * t + R(-j, j)];
  const l = [.3, .55, .8].map(t => at(L, [px, py], t, 5)), r = [.25, .5, .75].map(t => at([px, py], Rr, t, 5));
  sat([L, ...l, [px, py], ...r, Rr, [x, y + 5]], '#8089ac', { a: 1.15, w: 2.6, len: 14, grad: .4 });
  sat([[px, py], ...r, Rr, [x + w * .06, y + 4], [px + w * .08, py + h * .55]], '#5d6490', { a: -1.0, w: 2.6, len: 14, shadow: 0 });
  const s1 = at(L, [px, py], .55, 0), s2 = at([px, py], Rr, .45, 0);
  const cap = [s1, l[2], [px, py], r[0], s2, [px + w * .1, py + h * .38], [px + w * .03, py + h * .6], [px - w * .05, py + h * .36], [px - w * .12, py + h * .55]];
  sat(cap, '#f8fbff', { a: 1.1, w: 2.2, len: 11, grad: .12, jit: .02 });
  running([s1, [px - w * .12, py + h * .55], [px - w * .05, py + h * .36], [px + w * .03, py + h * .6], [px + w * .1, py + h * .38], s2], '#9fb4d8', 1.2, 4, 4);
}
// ---------- Frostfjord ----------
function longship(x, y, s = 1, d = 1) {
  shade(x, y + 4, 38 * s, 8, .35);
  const P = (a, b) => [x + a * s * d, y + b * s];
  stitch(...P(0, -6), ...P(0, -46), '#6b4332', 2.6 * s);
  const sail = smooth([P(-19, -43), P(0, -44), P(19, -42), P(23, -28), P(16, -13), P(0, -12), P(-17, -13), P(-14, -28)], true, 5);
  sat(sail, CREAM, { a: 1.57, w: 1.7 });
  inside(sail, () => [-14, -3, 8, 19].forEach(k => sat([P(k - 3, -46), P(k + 3, -46), P(k + 1, -9), P(k - 5, -9)], '#b8453e', { a: 1.57, shadow: 0 })));
  stem(sail, '#7b3a32', 1, true); stitch(...P(-21, -43), ...P(21, -42), '#6b4332', 2 * s);
  sat(smooth([P(-32, -13), P(-23, -5), P(0, -3), P(23, -5), P(32, -15), P(28, -2), P(17, 7), P(-15, 7), P(-28, 1)], true, 5), '#8a5436', { a: 0, w: 1.7 });
  [-18, -9, 0, 9, 18].forEach((k, i) => { stitch(...P(k, 2), ...P(k - 8, 13), '#c89a6a', 1.2); bead(...P(k, -3), 3.6 * s, i % 2 ? '#d9b04c' : '#3f6fa8'); });
  chain(smooth([P(31, -11), P(35, -22), P(33, -29), P(38, -32)], false), '#6b3c28', 1.7); bead(...P(39, -32), 2.6 * s, '#6b3c28'); chain(smooth([P(-30, -11), P(-35, -20), P(-31, -25), P(-27, -21)], false), '#6b3c28', 1.4);
}
function boathouse(x, y, s = 1) { // gable-end hall seen from the front
  shade(x + 5, y, 34 * s, 8, .4);
  const P = (a, b) => [x + a * s, y + b * s];
  sat([P(-20, 0), P(-20, -18), P(0, -38), P(20, -18), P(20, 0)], '#8b5a3c', { a: 1.57, w: 1.8 });
  door(x, y, 12 * s, 19 * s, '#54301f'); win(x - 12 * s, y - 7 * s, 5, 6); win(x + 12 * s, y - 7 * s, 5, 6);
  [-1, 1].forEach(d => { const roof = [P(d * 28, -10), P(d * 31, -17), P(0, -46), P(0, -35)]; sat(roof, '#eef3fb', { a: d * .75, w: 2, len: 10, grad: .15 }); stem([P(d * 30, -12), P(0, -37)], '#6b4030', 2); chain(smooth([P(0, -41), P(-d * 7, -50), P(-d * 13, -51), P(-d * 14, -47)], false), '#5e3726', 1.6); });
}
function frost(e) {
  inside(e, () => {
    const night = wander([[-30, -30], [640, -30], [590, 80], [480, 105], [350, 90], [230, 122], [100, 92], [-30, 118]], 8);
    patch(night, '#29446c', { shadow: .3 });
    [['#7fe0b4', 30], ['#8fc8ea', 50], ['#b79ae0', 70]].forEach(([c, y0], j) => { for (let x = 16; x < 590; x += 5) { const y = y0 + Math.sin(x * .017 + j * .7) * 18, l = 22 + Math.sin(x * .05 + j) * 10 + R(-4, 4); stitch(x, y - l * .65, x + 4, y + l * .35, lit(c, R(-.08, .2)), 2.4, .1); } });
    for (let i = 0; i < 40; i++) bead(R(20, 580), R(20, 105), R(1.2, 2.6), '#cfe0ff');
    for (let k = 0; k < 5; k++) quilt(smooth([[-20, 215 + k * 48], [130, 196 + k * 50], [290, 224 + k * 46], [430, 198 + k * 50], [640, 228 + k * 46]], false), '#9fb8de', .9);
  });
  [[68, 186, 140, 74], [168, 172, 170, 92], [262, 178, 120, 72], [378, 168, 104, 60], [455, 180, 150, 82], [530, 190, 110, 64]].forEach(m => mountain(...m));
  [[268, 188, .85], [284, 200, .65], [358, 188, .9], [378, 202, .7], [575, 215, .85], [28, 208, .9]].forEach(t => spruce(...t, true));
  for (let i = 0; i < 70; i++) bead(R(10, 600), R(195, 405), R(.9, 1.8), '#e8f2ff');
  ribbon([[327, 150, .5], [323, 172, 6], [312, 198, 14], [292, 224, 24], [254, 262, 36], [262, 300, 48], [190, 330, 60], [90, 322, 72], [-30, 352, 96]], '#3d7198', { bank: '#f6f9ff' });
  // village on the eastern shore, and a second one under the fjord
  lane([[396, 318], [432, 330], [478, 312], [520, 322], [548, 352]]); lane([[432, 330], [420, 362], [380, 384], [335, 376], [312, 350]]); lane([[62, 410], [112, 397], [165, 408], [205, 394], [260, 386], [312, 350]]);
  [[316, 262, .6], [360, 262, .55], [588, 250, .8], [572, 228, .7], [342, 280, .7]].forEach(t => spruce(...t, true));
  boathouse(432, 278, 1.05); longhouse(492, 272, 52, .95); longhouse(384, 298, 46, .9); boathouse(540, 300, .85);
  longhouse(455, 312, 56, 1); longhouse(524, 342, 46, .9); boathouse(408, 344, .8);
  boathouse(96, 388, .72); longhouse(146, 384, 44, .8); longhouse(66, 408, 40, .75); boathouse(188, 396, .75); longhouse(128, 414, 46, .8);
  const rack = (x, y) => { shade(x, y, 22, 4); [-19, 19].forEach(k => { stitch(x + k - 4, y, x + k, y - 19, '#76503a', 2.2); stitch(x + k + 4, y, x + k, y - 19, '#76503a', 2.2); }); stitch(x - 22, y - 18, x + 22, y - 18, '#8a6044', 2.2); for (let i = -15; i < 18; i += 6) daisy(x + i, y - 17, 1.57 + R(-.15, .15), 11, '#b9a58c', 1); };
  rack(488, 368); rack(262, 398);
  { // jetty: posts, planked deck from the bank into the water, rails both sides
    const a = [312, 346], b = [250, 320], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, P = (t, k) => [a[0] + ux * t - uy * k, a[1] + uy * t + ux * k];
    for (let t = 6; t <= L; t += 17) [-9, 9].forEach(k => { const [x, y] = P(t, k); stitch(x, y, x, y + 9, '#4e3326', 3.2); });
    fill([P(-4, -9), P(L, -9), P(L, 9), P(-4, 9)], '#8a5c3e');
    for (let t = -2; t < L; t += 5) stitch(...P(t, -9), ...P(t, 9), pick(['#b88a58', '#a87848', '#c2955f']), 4.2, 0);
    [-10, 10].forEach(k => { for (let t = 2; t <= L; t += 14) { const [x, y] = P(t, k); stitch(x, y, x, y - 8, '#5e3f30', 2); } stitch(P(2, k)[0], P(2, k)[1] - 8, P(L - 2, k)[0], P(L - 2, k)[1] - 8, '#d8b888', 1.8, .3); });
  }
  longship(212, 335, .76, 1); longship(94, 325, .72, -1);
  [-4, 4].forEach(k => stitch(230 + k, 414, 230 - k, 411, '#6b4332', 2.4)); daisy(230, 411, -1.57, 13, '#f28a30', 2.2); daisy(229, 411, -1.9, 8, '#f8c850', 1.4); bead(231, 405, 2.4, '#ffd060');
  [[214, 414], [248, 402], [445, 338], [338, 366], [482, 344]].forEach(p => person(...p));
  [[30, 385, .9], [34, 420, .7], [590, 330, .9], [575, 372, 1], [296, 400, .65], [596, 265, .7], [560, 378, .75], [28, 376, .6]].forEach(t => spruce(...t, true));
}
// ---------- Cloudrest ----------
function cloud(x, y, s = 1) {
  const bumps = [[-44, 4, 14], [-24, -8, 20], [4, -15, 25], [31, -6, 19], [47, 5, 12]];
  const path = () => { g.beginPath(); bumps.forEach(([a, b, r]) => { g.moveTo(x + a * s + r * s, y + b * s); g.arc(x + a * s, y + b * s, r * s, 0, TAU); }); g.rect(x - 44 * s, y - 4 * s, 90 * s, 20 * s); };
  g.save(); g.shadowColor = 'rgba(40,60,110,.45)'; g.shadowBlur = 9 * SS; g.shadowOffsetY = 6 * SS; g.fillStyle = '#f8f7f5'; path(); g.fill(); g.shadowColor = 'transparent'; g.fillStyle = fabric('#f8f7f5', 'felt'); g.fill(); g.restore();
  bumps.forEach(([a, b, r]) => quilt(arc(x + a * s, y + b * s, r * s * .7, r * s * .7, 3.5, 5.8, 8), '#cdd9ee', .45, false));
}
function island(x, y, w, deep) {
  const h = w * .2;
  const rockp = [[x - w / 2, y], [x - w * .42, y + deep * .3], [x - w * .24, y + deep * .5], [x - w * .1, y + deep], [x + w * .06, y + deep * .68], [x + w * .2, y + deep * .8], [x + w * .34, y + deep * .35], [x + w / 2, y]];
  sat(rockp, '#a0725c', { a: 1.45, w: 2.6, len: 14, shadow: .4, grad: .55 });
  for (let i = -3; i <= 3; i++) stem(smooth([[x + i * w * .12, y + h * .6], [x + i * w * .1 + R(-4, 4), y + deep * .35], [x + i * w * .06, y + deep * (.62 - Math.abs(i) * .06)]], false), '#6c4a48', 1.2);
  const top = wander([[x - w / 2 - 3, y], [x - w * .32, y - h * .8], [x, y - h], [x + w * .33, y - h * .75], [x + w / 2 + 3, y], [x + w * .25, y + h * .55], [x - w * .2, y + h * .62]], 4, 1);
  patch(top, '#93b466', { shadow: .2 }); tufts(x, y, w * .4, h * .55, '#6e9e42', w / 12);
  walk(smooth([[x - w / 2, y + 2], [x - w * .2, y + h * .65], [x + w * .25, y + h * .58], [x + w / 2, y + 2]], false), 7, (a, b) => daisy(a, b, 1.57 + R(-.4, .4), R(6, 13), '#6b9c3e', 1.1));
}
function falls(x, y, len, w) { const sheet = smooth([[x, y], [x + w, y], [x + w + 2, y + len * .6], [x + w + 6, y + len], [x + w * .5, y + len - 3], [x - 4, y + len], [x + 1, y + len * .5]], true, 5); g.globalAlpha = .85; sat(sheet, '#bfe6f4', { a: 1.57, w: 1.8, len: 18, shadow: 0, sheen: .5 }); g.globalAlpha = 1; for (let i = 1; i < w; i += 3.2) stem(smooth([[x + i, y], [x + i + 2, y + 14], [x + i + 2 + R(-2, 2), y + len + R(-8, 6)]], false, 6), pick(['#f2fcff', '#a8dcef', '#d0f0fa']), 1.1); for (let i = 0; i < 16; i++) bead(x + R(-8, w + 8), y + len + R(-3, 12), R(1.4, 3.2), '#e8f8ff'); }
function bridge(x1, y1, x2, y2, sag = 14) {
  const mid = [(x1 + x2) / 2, (y1 + y2) / 2 + sag], deck = smooth([[x1, y1], mid, [x2, y2]], false, 10);
  walk(deck, 6, (x, y, ux, uy) => stitch(x + uy * 5, y - ux * 5, x - uy * 5, y + ux * 5, '#b0804f', 3.6));
  walk(deck, 15, (x, y) => stitch(x, y, x, y - 11, '#6e4a36', 1.1, 0)); stem(smooth([[x1, y1 - 12], [mid[0], mid[1] - 10], [x2, y2 - 12]], false, 10), '#f0dcae', 1.2);
}
function windmill(x, y, s = 1, rot = .4) {
  shade(x, y, 16 * s, 4); sat(poly(x, y, s, [[-12, 0], [-8, -34], [8, -34], [12, 0]]), '#f4e5c8', { a: 1.57 }); door(x, y, 7 * s, 11 * s, '#8b4b32'); win(x, y - 18 * s, 5, 6);
  tiles(poly(x, y, s, [[-11, -33], [-6, -43], [0, -46], [6, -43], [11, -33]]), '#a8503f', 4);
  const cx = x, cy = y - 37 * s;
  for (let k = 0; k < 4; k++) { const a = rot + k * TAU / 4, c = Math.cos(a), n = Math.sin(a), P = (u, v) => [cx + (c * u - n * v) * s, cy + (n * u + c * v) * s];
    sat([P(8, 1), P(33, 1), P(33, 10), P(8, 9)], '#fbf3df', { a, w: 1.3, shadow: .3 }); for (let u = 12; u < 33; u += 5) stitch(...P(u, 1), ...P(u, 9), '#8a6044', .9, 0); stitch(...P(0, 0), ...P(34, 0), '#6e4a36', 2); }
  button(cx, cy, 4.5 * s, GOLD, '#6e4a36');
}
function tallhouse(x, y, w, roof, wall = '#f4e6c8') { // narrow gable-front house
  shade(x + 4, y, w, 6, .38); const h = w * 1.2;
  sat([[x - w / 2, y], [x - w / 2, y - h], [x, y - h - w * .6], [x + w / 2, y - h], [x + w / 2, y]], wall, { a: Math.PI / 2 });
  door(x - w * .12, y, w * .3, w * .46, '#3f6f68'); win(x + w * .25, y - w * .18, w * .2, w * .28); win(x - w * .2, y - h * .62, w * .22, w * .3); win(x + w * .22, y - h * .62, w * .22, w * .3);
  [-1, 1].forEach(d => { tiles([[x + d * (w / 2 + 7), y - h + 4], [x + d * (w / 2 + 5), y - h - 5], [x, y - h - w * .6 - 9], [x, y - h - w * .6 + 1]], lit(roof, d < 0 ? .1 : -.12), 4); });
}
function cloudrest(e) {
  inside(e, () => {
    dye(940, 0, 420, 250, '#5f9fce', .6); dye(1000, 330, 420, 150, '#fde6c8', .8);
    silk(e, '#a9d3e0', -.35, { a: .4 });
    for (let y = 40; y < 420; y += 52) for (let x = 600; x < 1320; x += 130) quilt(arc(x + (y / 52 % 2) * 65, y, 62, 34, .15, 2.99, 20), '#eaf6ff', .8);
  });
  cloud(668, 120, .8); cloud(1190, 150, .75); cloud(985, 100, .55);
  island(835, 228, 215, 82); island(1010, 160, 135, 58); island(1100, 268, 180, 62); island(690, 250, 80, 46); island(1196, 200, 54, 36);
  bridge(938, 222, 950, 164, 16); bridge(1060, 170, 1082, 250, 2); bridge(725, 248, 735, 228, 12);
  falls(880, 250, 82, 17); falls(1125, 290, 55, 14); falls(985, 172, 52, 8);
  windmill(760, 224, 1.1, .35); tallhouse(806, 217, 20, '#4f7c9c'); cottage(844, 216, { w: 36, h: 17, roof: '#c4684a', smoking: true }); cottage(895, 232, { w: 24, h: 13, roof: '#8a62a0' }); cottage(822, 244, { w: 42, h: 13, roof: '#a8503f', wall: '#dfe8c8' }); cottage(866, 246, { w: 22, h: 20, roof: '#c98a3c', wall: '#f0c0a0' });
  oak(925, 225, .65); oak(742, 240, .5); person(793, 242); bush(906, 244, .7, '#5c9a4a', '#f3a0b8');
  cottage(985, 156, { w: 32, h: 16, roof: '#a8503f' }); windmill(1042, 160, .8, 1.1); tallhouse(1012, 150, 16, '#8a62a0'); oak(956, 160, .5);
  cottage(1060, 262, { w: 36, h: 18, roof: '#c98a3c' }); tallhouse(1102, 254, 21, '#b25444'); cottage(1142, 272, { w: 34, h: 15, roof: '#4f7c9c', smoking: true }); cottage(1096, 282, { w: 24, h: 12, roof: '#6a8a4a' }); oak(1172, 266, .6); oak(1030, 270, .5); person(1122, 282);
  spruce(678, 250, .8); spruce(701, 255, .6); oak(1199, 197, .65);
  // airship
  const ax = 1160, ay = 78; const bag = ell(ax, ay, 58, 27, -.06);
  sat(bag, '#e9b45a', { a: -.06, w: 2.4, len: 15, grad: .5, sheen: .5 }); inside(bag, () => [-30, 2, 34].forEach(k => sat(ell(ax + k, ay, 9, 34), '#f6e3bd', { a: 1.57, shadow: 0 }))); running(bag, '#8a5a2c', 1.3, 5, 4, true);
  sat([[ax + 46, ay - 8], [ax + 74, ay - 25], [ax + 70, ay + 1]], '#c4523f'); sat([[ax + 46, ay + 9], [ax + 72, ay + 23], [ax + 65, ay + 2]], '#a8433a');
  [-22, 20].forEach(k => stitch(ax + k, ay + 25, ax + k * .7, ay + 40, '#6b4332', 1, 0));
  sat(smooth([[ax - 24, ay + 38], [ax + 22, ay + 38], [ax + 15, ay + 52], [ax - 16, ay + 52]], true, 3), '#8a5436'); [-11, 0, 10].forEach(k => bead(ax + k, ay + 45, 3, '#ffd469'));
  // balloon
  const bx = 690, by = 58; const bl = smooth([[bx, by - 38], [bx + 28, by - 23], [bx + 30, by], [bx + 10, by + 28], [bx - 10, by + 28], [bx - 30, by], [bx - 28, by - 23]], true, 5);
  sat(bl, '#d8584a', { a: 1.57, w: 2, grad: .5, sheen: .4 }); inside(bl, () => [-17, 0, 17].forEach(k => sat(ell(bx + k, by - 4, 5 + (k ? 0 : 2), 40), k ? '#f2c65c' : '#f7ead0', { a: 1.57, shadow: 0 }))); running(bl, '#8a3a34', 1.2, 5, 4, true);
  [-9, 9].forEach(k => stitch(bx + k, by + 27, bx + k * .6, by + 43, '#6b4332', 1, 0)); sat([[bx - 8, by + 42], [bx + 8, by + 42], [bx + 6, by + 55], [bx - 6, by + 55]], '#a8703f', { a: 0 });
  cloud(708, 296, .72); cloud(994, 310, .95); cloud(930, 322, .65); cloud(1225, 318, .65); cloud(870, 70, .4);
  [[900, 110], [925, 98], [1075, 75], [1092, 66]].forEach(([x, y]) => stem([[x - 8, y - 3], [x, y], [x + 8, y - 3]], '#4a4a6a', 1));
}
// ---------- Red Dust: the upper half of a padded planet ----------
function dome(x, y, r) {
  shade(x + 8, y, r * 1.5, r * .4, .45);
  const p = [[x - r, y], ...Array.from({ length: 13 }, (_, i) => [x - Math.cos(i / 12 * Math.PI) * r, y - 4 - Math.sin(i / 12 * Math.PI) * r])]; p.push([x + r, y]);
  sat(p, '#cdd3e2', { a: -.5, w: 2, len: 10, grad: .7, sheen: .5 });
  [-.55, 0, .55].forEach(k => quilt(smooth([[x, y - 4 - r], [x + k * r * 1.1, y - 4 - r * .62], [x + k * r * 1.5, y - 3]], false), '#7d86a4', .8));
  sat([[x - r - 2, y + 2], [x - r - 2, y - 6], [x + r + 2, y - 6], [x + r + 2, y + 2]], '#9aa1ba', { a: 0, w: 1.4, shadow: .1 });
  for (let i = -r * .62; i <= r * .62; i += 9) win(x + i, y - 9, 5, 6);
  bead(x, y - 6 - r, 3, '#ff9a6a');
}
function module(x, y, w = 30) { shade(x + 5, y, w * .7, 6, .45); sat(smooth([[x - w / 2, y - 1], [x - w / 2 - 1, y - 12], [x - w / 2 + 7, y - 17], [x + w / 2 - 7, y - 17], [x + w / 2 + 1, y - 12], [x + w / 2, y - 1]], true, 3), '#e4e7f0', { a: 0, grad: .5 }); [-.32, .32].forEach(k => stitch(x + w * k, y - 2, x + w * k, y - 16, '#8d95b0', 1.5, 0)); door(x, y - 1, 8, 12, '#c46a3c'); win(x - w * .17 - 4, y - 6, 5, 5); [-.4, .4].forEach(k => stitch(x + w * k, y, x + w * k, y + 3, '#565e7a', 2.6)); }
function solar(x, y, n, s = 1) { for (let i = 0; i < n; i++) { const px = x + i * 21 * s, yy = y + i * 3, p = [[px - 6, yy - 15], [px + 12, yy - 13], [px + 7, yy - 2], [px - 11, yy - 4]]; stitch(px, yy - 7, px, yy + 3, '#c8cbd8', 2); sat(p, '#3b4f9a', { a: -1.2, w: 1.6, shadow: .45, sheen: .6 }); running(p, '#cdd6f0', .9, 4, 2, true); stitch(px + 2, yy - 14, px - 3, yy - 3, '#cdd6f0', .8, 0); } }
function astronaut(x, y, s = 1) { shade(x, y, 7 * s, 2.5, .45); [-3, 3].forEach(k => stitch(x + k * .7 * s, y - 7 * s, x + k * s, y - 1, '#f0f0f6', 3.6 * s)); sat([[x - 10 * s, y - 18 * s], [x - 5 * s, y - 19 * s], [x - 4 * s, y - 7 * s], [x - 10 * s, y - 8 * s]], '#8d95b0', { w: 1 }); stitch(x - 3 * s, y - 12 * s, x + 3 * s, y - 12 * s, '#f6f6fa', 9 * s, .3); stitch(x + 5 * s, y - 14 * s, x + 10 * s, y - 9 * s, '#e4e4ee', 2.8 * s); bead(x, y - 21 * s, 6.2 * s, '#f0f0f8'); bead(x + 1.6 * s, y - 21 * s, 3.8 * s, '#e0a040'); }
function redDust(e) {
  const cx = 1610, cy = 535, r = 390;
  inside(e, () => {
    dye(1850, 40, 300, 200, '#6c3f8e', .75); dye(1300, 300, 260, 220, '#3a5a9a', .65);
    for (let k = 1; k < 7; k++) quilt(arc(cx, cy, r + 26 + k * 34, r + 26 + k * 34, 3.5, 5.9, 60), '#7d78c0', .8);
    for (let i = 0; i < 130; i++) bead(R(1250, 1915), R(20, 360), R(.8, 2), pick(['#e8e6ff', '#bfc8ee', '#f4dca0']));
    [[1300, 120, 13], [1372, 52, 9], [1880, 70, 16], [1862, 200, 8], [1560, 45, 8]].forEach(([x, y, q], i) => { const c = i % 2 ? '#f2cf6d' : '#dfe4f5'; for (let k = 0; k < 8; k++) { const a = k * TAU / 8, l = k % 2 ? q * .5 : q; stitch(x + Math.cos(a) * 2, y + Math.sin(a) * 2, x + Math.cos(a) * l, y + Math.sin(a) * l, c, 1.8, .25); } bead(x, y, 3.2, '#fff0c0'); });
    button(1762, 72, 27, '#d9d5e8', '#8d88b0');
    const ball = ell(cx, cy, r, r, 0, 130);
    g.save(); g.shadowColor = 'rgba(255,150,100,.8)'; g.shadowBlur = 40 * SS; fill(ball, '#c4603e'); g.restore();
    patch(ball, '#c4603e', { shadow: .2, bevel: 0 });
    inside(ball, () => {
      dye(1470, 210, 300, 260, '#ffc58a', .9);
      for (let k = -4; k <= 4; k++) quilt(arc(cx, cy, r * Math.abs(Math.sin(k * .34 + .02)) + 1, r, k < 0 ? Math.PI : 0, k < 0 ? TAU - .02 : -Math.PI, 60).map(([x, y]) => [x, Math.min(y, 560)]), '#f0a070', .9);
      [.86, .6].forEach(k => quilt(arc(cx, cy - r * k * .25, r * Math.sqrt(1 - k * k * .5), r * .2, .1, 3.04, 50).map(([x, y]) => [x, y - r * k * .55]), '#f0a070', .9));
      // craters, squashed toward the limb
      [[-.62, -.55, 30], [-.2, -.9, 34], [.34, -.82, 22], [.62, -.55, 34], [-.8, -.36, 22], [-.1, -.42, 16], [.46, -.34, 14], [.8, -.3, 26]].forEach(([a, b, q]) => {
        const x = cx + a * r, y = cy + b * r, rot = Math.atan2(b, a) + Math.PI / 2, sq = Math.max(.24, Math.sqrt(Math.max(0, 1 - a * a - b * b))) * .8;
        fill(ell(x, y, q, q * sq, rot), '#8e3a2e'); fill(ell(x + 2, y + q * sq * .28, q * .8, q * sq * .62, rot), '#c96a44'); chain(ell(x, y, q, q * sq, rot), '#eda070', 1.6, true); });
      // terminator
      const gr = g.createRadialGradient(cx - 200, cy - 330, 150, cx - 130, cy - 240, 560); gr.addColorStop(0, 'rgba(40,8,50,0)'); gr.addColorStop(.42, 'rgba(40,8,50,.18)'); gr.addColorStop(.8, 'rgba(36,6,58,.8)'); gr.addColorStop(1, 'rgba(30,6,56,.92)'); g.fillStyle = gr; g.fillRect(1100, 0, 900, 700);
    });
    running(ell(cx, cy, r - 6, r - 6, 0, 160), '#ffd0a8', 1.6, 9, 7, true);
    walk(ell(cx, cy, r, r, 0, 160), 2.4, (x, y, ux, uy) => line(x, y, x + uy * R(2, 7), y - ux * R(2, 7), pick(['#e8906a', '#c4603e', '#ffb088']), .9, .8), true);
  });
  const surf = x => cy - Math.sqrt(r * r - (x - cx) ** 2);
  stem(smooth([[1400, 310], [1470, 290], [1530, 215], [1608, 196], [1690, 232], [1760, 300], [1850, 335]], false), '#f0b284', 3.4); stem(smooth([[1530, 215], [1590, 310], [1660, 345]], false), '#f0b284', 2.6);
  // on the rim: dome, mast, dish
  dome(1478, surf(1478) + 10, 26);
  stitch(1702, surf(1702) + 8, 1702, 102, '#c8cbd8', 2.6); [118, 132].forEach(y => stitch(1692, y, 1712, y, '#c8cbd8', 1.4, 0)); bead(1702, 100, 4.5, '#ffd469');
  const dx = 1552, dy = surf(1552) + 6; stitch(dx, dy, dx, dy - 24, '#c8cbd8', 3); sat(ell(dx - 5, dy - 31, 17, 12, -.6), '#e8eaf2', { a: -.6, grad: .7 }); stitch(dx - 5, dy - 31, dx - 17, dy - 46, '#8d95b0', 1.4); bead(dx - 17, dy - 46, 3, '#ff8a5a');
  const tube = (a, b, c, d) => { stitch(a, b, c, d, '#c7cbdc', 10, .35); walk([[a, b], [c, d]], 9, (x, y, ux, uy) => stitch(x + uy * 5, y - ux * 5, x - uy * 5, y + ux * 5, '#7d86a4', 1.8, 0)); };
  tube(1560, 222, 1615, 224); tube(1615, 224, 1686, 236); tube(1512, 260, 1565, 224);
  dome(1618, 232, 38); dome(1688, 242, 24); module(1556, 232, 32); dome(1508, 268, 22);
  module(1744, 296, 38); module(1668, 356, 34); dome(1420, 318, 17); module(1836, 345, 30);
  solar(1372, 356, 5); solar(1392, 381, 4); solar(1750, 232, 3, .9);
  const rx = 1570, ry = 352; shade(rx + 4, ry + 4, 34, 7, .45);
  sat([[rx - 26, ry - 9], [rx - 21, ry - 22], [rx + 6, ry - 22], [rx + 11, ry - 29], [rx + 23, ry - 27], [rx + 28, ry - 9]], '#ecd9a6', { a: 0, grad: .4 }); win(rx + 16, ry - 13, 10, 10, false); stitch(rx - 14, ry - 22, rx - 14, ry - 37, '#c8cbd8', 1.5); bead(rx - 14, ry - 38, 3.2, '#e0604a');
  [-20, 0, 21].forEach(k => button(rx + k, ry - 3, 8.5, '#453c56', '#c8cbd8'));
  running(smooth([[1420, 400], [1490, 368], [1542, 352]], false), '#8e3a2e', 2.4, 3, 4);
  astronaut(1515, 345, 1.1); astronaut(1642, 292); astronaut(1728, 345, 1.1); astronaut(1595, 260, .9);
  stitch(1462, 345, 1462, 310, '#e8eaf2', 1.6); sat([[1462, 310], [1482, 314], [1462, 322]], '#f2c65c', { shadow: .2 });
}
// ---------- Lantern Valley ----------
function lantern(x, y) { stitch(x, y, x, y - 13, '#5f3b38', 1.4); dye(x, y - 15, 17, 17, '#ffce6a', .8); bead(x, y - 15, 5, '#ea5a3c'); line(x - 3, y - 20, x + 3, y - 20, GOLD, 1.6); line(x, y - 10, x, y - 6, GOLD, 1.4); }
function terraces() { // level felt steps widening downhill: stone-brown riser, flat paddy of satin water or rice
  const steps = [[96, 488, 72, 30], [116, 512, 118, 36], [108, 541, 134, 36], [136, 572, 170, 42], [118, 607, 174, 42], [134, 646, 200, 48]];
  steps.forEach(([cx, cy, w, h], i) => {
    const hw = w / 2, hh = h / 2, top = smooth([[cx - hw, cy], [cx - hw * .82, cy - hh * .85], [cx - hw * .3, cy - hh], [cx + hw * .35, cy - hh * .88], [cx + hw * .86, cy - hh * .7], [cx + hw, cy + 2], [cx + hw * .7, cy + hh * .78], [cx + hw * .15, cy + hh * .95], [cx - hw * .45, cy + hh * .85], [cx - hw * .88, cy + hh * .6]].map(([x, y], k) => [x + Math.sin(k * 2.3 + i * 1.9) * 7, y + Math.sin(k * 1.7 + i * 2.6) * 4]), true, 6);
    g.save(); g.shadowColor = 'rgba(30,15,45,.55)'; g.shadowBlur = 6 * SS; g.shadowOffsetY = 5 * SS; fill(top.map(([x, y]) => [x, y + 11]), '#7d5a40'); g.restore();
    for (let k = 2; k <= 10; k += 2) fill(top.map(([x, y]) => [x, y + k]), '#8f6a48');
    walk(top, 6, (x, y) => { if (y > cy + 3) stitch(x, y + 2, x, y + 10, '#b08a60', 1.6, 0); });
    fill(top, '#7ba64c');
    const inner = top.map(([x, y]) => [cx + (x - cx) * (1 - 9 / hw), cy + (y - cy) * (1 - 6 / hh)]);
    const water = i % 2 === 0;
    sat(inner, water ? '#6fc0cc' : '#a9c455', { a: 0, w: 2, len: 14, shadow: 0, sheen: water ? .6 : .2, grad: .25, jit: water ? .03 : .08 });
    inside(inner, () => { for (let y = cy - hh + 8; y < cy + hh; y += 9) for (let x = cx - hw + ((y | 0) % 7); x < cx + hw; x += water ? 16 : 7) { if (water) { stitch(x, y + 1, x, y - 4, '#4f8a3c', 1.2, 0); stitch(x, y + 1, x + 2, y - 3, '#8fc054', 1.2, 0); } else stitch(x, y + 2, x + 1, y - 4, lit('#c2d264', R(-.1, .2)), 1.5, .2); } if (water) [-.4, .25].forEach(k => stitch(cx + k * hw, cy - hh * .2, cx + k * hw + 16, cy - hh * .2, '#e4fbff', 1.4, 0)); });
    stem(inner, '#e8dca0', 1.1, true);
    if (!i) { spruce(cx - 12, cy + 2, .7); spruce(cx + 6, cy - 3, .9); blossom(cx + 24, cy + 6, .55); }
  });
}
function lanternValley(e) {
  inside(e, () => { for (let k = 0; k < 8; k++) quilt(arc(100, 800, 210 + k * 52, 150 + k * 44, 4.3, 6.2), '#cfe0b0', .8); });
  for (let i = 0; i < 45; i++) { const x = R(240, 590), y = R(460, 715); daisy(x, y, R(0, TAU), R(2.4, 4), '#f6b6c8', .7); }
  terraces();
  blossom(58, 484, .8); blossom(186, 492, .7);
  lane([[180, 690], [230, 640], [318, 606], [372, 582], [440, 580], [520, 600], [580, 570]], 3.4); lane([[255, 636], [262, 540], [330, 490], [420, 470]]);
  blossom(236, 462, 1.1); blossom(160, 455, .8); blossom(568, 455, .9); spruce(286, 452, .9); spruce(268, 462, .7);
  pagoda(478, 552, 1.14);
  lhouse(300, 512, 36, 14, '#efe4cc', { two: true }); lhouse(386, 488, 46, 14, '#e8c9a0', { wing: 1 }); lhouse(555, 508, 30, 13, '#d8c0a0'); lhouse(268, 556, 28, 12); lhouse(560, 556, 30, 13, '#efe4cc');
  lhouse(296, 678, 52, 17, '#efe4cc', { wing: 1 }); lhouse(208, 692, 26, 22, '#e8c9a0'); lhouse(408, 690, 38, 14, '#d8c0a0'); lhouse(516, 692, 34, 14, '#efe4cc', { two: true }); lhouse(96, 700, 46, 16, '#e8c9a0', { wing: -1 });
  blossom(338, 540, .75); blossom(150, 706, .9); blossom(466, 704, .7); blossom(34, 704, 1);
  [[232, 650], [282, 626], [345, 604], [448, 590], [520, 606], [566, 584], [292, 566], [348, 497], [180, 698], [252, 702]].forEach(p => lantern(...p));
  [[250, 668, '#c4523f'], [350, 610, '#3f6fa8'], [500, 618, '#7b5a9c']].forEach(p => person(...p));
}
function arched(x, y) { // bridge over the canal
  const top = smooth([[x - 54, y + 8], [x - 30, y - 12], [x, y - 20], [x + 30, y - 12], [x + 54, y + 8]], false, 8), under = smooth([[x + 34, y + 18], [x + 20, y], [x, y - 7], [x - 20, y], [x - 34, y + 18]], false, 8);
  sat([...top, [x + 56, y + 20], ...under, [x - 56, y + 20]], '#c9bfc4', { a: 0, w: 1.8, len: 8, shadow: .45 });
  walk(under, 8, (a, b, ux, uy) => stitch(a, b, a - uy * 9, b + ux * 9, '#857c8c', 1.2, 0)); walk(top, 13, (a, b) => { stitch(a, b, a, b - 11, '#9c3f37', 2.4); bead(a, b - 12, 2.6, GOLD); }); stem(top.map(([a, b]) => [a, b - 9]), '#d4584a', 2);
}
// ---------- Wildwood, the heart of the quilt ----------
function giant(x, y, s = 1, col = '#3f7a42') {
  shade(x + 14, y, 64 * s, 16 * s, .55);
  sat(smooth([[x - 28 * s, y + 5], [x - 12 * s, y - 8 * s], [x - 9 * s, y - 40 * s], [x - 20 * s, y - 68 * s], [x - 8 * s, y - 62 * s], [x, y - 74 * s], [x + 8 * s, y - 60 * s], [x + 22 * s, y - 70 * s], [x + 10 * s, y - 40 * s], [x + 13 * s, y - 9 * s], [x + 31 * s, y + 4], [x + 10 * s, y], [x, y + 8], [x - 12 * s, y]], true, 5), '#86563a', { a: 1.52, w: 2.6, len: 13, grad: .55 });
  for (let i = -2; i <= 2; i++) stem(smooth([[x + i * 4 * s, y - 55 * s], [x + i * 3 * s + R(-3, 3), y - 28 * s], [x + i * 6 * s, y - 2]], false), i % 2 ? '#4e3026' : '#b4845a', 1.3);
  [[-34, -74, 30], [32, -77, 31], [-14, -100, 32], [20, -102, 27], [0, -77, 31], [-44, -94, 20], [46, -98, 19], [3, -119, 23]].forEach(([dx, dy, r]) => {
    const cx = x + dx * s, cy = y + dy * s; r *= s;
    g.save(); g.shadowColor = 'rgba(10,25,25,.6)'; g.shadowBlur = 8 * SS; g.shadowOffsetY = 6 * SS; fill(ell(cx, cy, r * .93, r * .82), lit(col, -.3)); g.restore();
    for (let ring = 1; ring >= .18; ring -= .2) for (let a = R(0, 1); a < TAU; a += 8 / (r * ring)) { const px = cx + Math.cos(a) * r * ring * .82, py = cy + Math.sin(a) * r * ring * .72; daisy(px, py, a + R(-.4, .4), R(8, 11) * s, lit(col, -(Math.cos(a) * .5 + Math.sin(a)) * ring * .24 + (1 - ring) * .08 + R(-.07, .09)), 1.3); }
    for (let i = 0; i < r * .8; i++) { const a = R(2.9, 5.4), q = Math.sqrt(rnd()) * r * .78; knot(cx + Math.cos(a) * q, cy + Math.sin(a) * q * .85, R(1.8, 3) * s, lit(col, R(.14, .34)), false); }
  });
}
const fern = (x, y, s, c) => [-2.7, -2.2, -1.57, -.95, -.45].forEach(a => { const p = smooth([[x, y], [x + Math.cos(a) * 12 * s, y + Math.sin(a) * 14 * s], [x + Math.cos(a) * 22 * s, y + Math.sin(a) * 15 * s + 3]], false, 5); walk(p, 3.4, (px, py, ux, uy, n) => { const l = (6 - n * .7) * s + 1; stitch(px, py, px - uy * l + ux * 2, py + ux * l + uy * 2, c, 1.4, .15); stitch(px, py, px + uy * l + ux * 2, py - ux * l + uy * 2, lit(c, -.1), 1.4, .15); }); stem(p, lit(c, .2), .6); });
function toad(x, y, s) { stitch(x, y, x, y - 6 * s, CREAM, 3 * s); sat([[x - 7 * s, y - 5 * s], [x - 4 * s, y - 11 * s], [x, y - 13 * s], [x + 4 * s, y - 11 * s], [x + 7 * s, y - 5 * s]], '#d0493c', { w: 1.1, shadow: .2 }); bead(x - 2 * s, y - 9 * s, 1.4 * s, CREAM); bead(x + 3 * s, y - 7 * s, 1.1 * s, CREAM); }
function wildwood(e) {
  inside(e, () => {
    for (let i = 0; i < 40; i++) dye(R(580, 1320), R(340, 740), R(45, 90), R(25, 50), pick(['#24503c', '#7ea24c', '#2f604a']), .6);
    for (let k = 0; k < 8; k++) quilt(wander(ell(950, 615, 120 + k * 52, 60 + k * 36, 0, 18), 9, 1).concat([[950 + 120 + k * 52, 615]]), '#86ae6a', .65);
    for (let i = 0; i < 34; i++) spruce(600 + i * 21 + R(-8, 8), 398 + R(-14, 26) + (i > 8 && i < 22 ? -12 : 14), R(.75, 1.15));
  });
  [[655, 458, .8], [728, 436, 1], [820, 422, .85], [900, 448, 1.05], [990, 432, .9], [1065, 458, 1.1], [1150, 428, .9], [1232, 448, 1.05], [1296, 500, .9], [960, 470, .8]].forEach(([x, y, s]) => oak(x, y, s * 1.25, pick(['#3f7d4a', '#4c8a46', '#356e48'])));
  giant(716, 568, .86, '#417c44'); giant(1228, 578, .96, '#37704a'); giant(874, 540, .74, '#5f8e3e');
  [[610, 520, 1], [668, 552, .9], [800, 505, 1.05], [925, 500, 1.1], [990, 525, .95], [1110, 505, 1.15], [1160, 540, .9], [1300, 560, 1], [850, 565, .8], [1062, 575, .85]].forEach(([x, y, t]) => oak(x, y, t * 1.3, pick(['#3f7d4a', '#4c8a46', '#356e48', '#5f9a48'])));
  [[765, 520, 1.3], [640, 620, 1.2], [1070, 545, 1.25], [1292, 640, 1.1], [590, 560, 1]].forEach(t => spruce(...t));
  for (let row = 0; row < 3; row++) for (let i = 0; i < 17; i++) { const x = 592 + i * 43 + row * 19 + R(-10, 10), y = 462 + row * 34 + R(-12, 12); if (x > 850 && x < 1150 && row === 2) continue; rnd() < .35 ? spruce(x, y, R(.95, 1.3)) : oak(x, y, R(1.05, 1.35), pick(['#3f7d4a', '#4c8a46', '#356e48', '#5f9a48', '#2f6346'])); }
  giant(652, 640, .8, '#3a7044'); giant(1285, 668, .72, '#4f8a40'); giant(880, 530, .7, '#2f6346');
  // clearings where the animals stand
  [[945, 580, 80, 42], [1105, 632, 90, 40], [780, 662, 80, 34]].forEach(([x, y, a, b]) => { dye(x, y, a * 1.3, b * 1.3, '#c4cc6a', .9); tufts(x, y, a * .8, b * .7, '#94ac48', 36); });
  for (let i = 0; i < 70; i++) flower(R(600, 1300), R(600, 735), pick(['#fff3d0', '#f2c65c', '#c9a8ee']));
  deer(1092, 632, -1, 1.45); deer(1168, 612, -1, .85, false);
  spruce(1030, 590, 1.3); giant(1040, 510, .66, '#4c8a46');
  bear(948, 594, 1, 1.55);
  oak(868, 610, 1.15, '#3f7d4a'); spruce(1275, 660, 1.3); oak(618, 590, 1.1, '#4c8a46');
  fern(908, 602, 1.3, '#5f9a48'); fern(1000, 606, 1, '#86b450'); oak(862, 622, 1.2, '#4c8a46'); spruce(1030, 604, 1.15); fern(1125, 640, 1, '#6aa348');
  bush(912, 602, 1.7, '#4f8a46'); bush(1120, 638, 1.3, '#57914a', '#f7e4a0'); spruce(1205, 640, 1.2);
  // owl on a bough of the right-hand giant
  chain(smooth([[1226, 540], [1190, 533], [1155, 540], [1128, 532]], false), '#86563a', 4.6); chain(smooth([[1160, 539], [1145, 552], [1132, 554]], false), '#86563a', 2); owl(1160, 540, 1.5); [[1128, 530], [1122, 540], [1136, 556]].forEach(([x, y]) => daisy(x, y, R(2, 4), 12, '#6a9a48', 1.4));
  for (let i = 0; i < 80; i++) { const x = R(590, 1300), y = R(560, 735); if ((x - 780) ** 2 / 4 + (y - 645) ** 2 > 1600 && (x - 1105) ** 2 / 4 + (y - 625) ** 2 > 2400 && !(x > 860 && x < 1045 && y < 640)) fern(x, y, R(.55, .95), pick(['#6aa348', '#4f9050', '#86b450'])); }
  fox(778, 668, 1, 1.45); rabbit(1012, 632, -1, 1.25); rabbit(986, 642, 1, .9);
  shade(1200, 682, 50, 8); stitch(1162, 676, 1240, 690, '#86563a', 18, .4); walk([[1166, 671], [1236, 684]], 9, (x, y) => stitch(x, y, x + 8, y + 1.5, '#b4845a', 1.5, 0)); fill(ell(1242, 690, 6, 10, -.18), '#d9ae7a'); stem(ell(1242, 690, 3.5, 6, -.18), '#8a5c3a', .9, true);
  [[1178, 674, 1.1], [1190, 668, .7], [665, 700, 1.2], [680, 706, .8], [1005, 700, 1], [900, 636, .9]].forEach(t => toad(...t));
  [[598, 665, 1], [640, 682, 1.2], [860, 712, 1], [1150, 715, 1.1], [1300, 605, 1.2], [1040, 722, .9]].forEach(([x, y, s]) => bush(x, y, s * 1.3, '#57914a', '#f7e4a0'));
  oak(1085, 730, .95, '#3f7d4a'); spruce(1255, 718, 1.1); oak(590, 700, .9, '#356e48');
  for (let i = 0; i < 40; i++) bead(R(620, 1290), R(470, 690), R(1, 2), '#ffe58a');
}
// ---------- Palm Oasis ----------
function dune(x, y, w, h) {
  const body = smooth([[x - w / 2, y + 6], [x - w * .34, y - h * .26], [x - w * .1, y - h * .62], [x + w * .08, y - h * .7], [x + w * .27, y - h * .48], [x + w * .43, y - h * .1], [x + w * .46, y + 6], [x, y + 11]], true, 8);
  const ridge = smooth([[x + w * .08, y - h * .7], [x + w * .01, y - h * .42], [x + w * .15, y - h * .18], [x + w * .09, y + 10]], false, 10);
  sat(body, '#f4d794', { a: -.35, w: 2.4, len: 16, shadow: .2, grad: .28, jit: .025, sheen: .3 });
  sat([...ridge, ...smooth([[x + w * .09, y + 10], [x + w * .46, y + 6], [x + w * .43, y - h * .1], [x + w * .27, y - h * .48], [x + w * .08, y - h * .7]], false, 8)], '#dca862', { a: .9, w: 2.2, len: 12, shadow: 0, grad: .3, jit: .025 });
  stem(ridge, '#fff2c4', 1.8);
}
function mud(x, y, w, h, o = {}) { dye(x + 8, y + 2, w * 1.1, 12, '#6a3416', .55); adobe(x, y, w * 1.16, h * 1.14, { col: pick(['#d9985c', '#e6b477', '#c9835a', '#f1d2a0', '#f7e6c6']), ...o }); }
function oasis(e) {
  inside(e, () => { [[1810, 470], [1370, 700]].forEach(([x, y]) => { for (let k = 0; k < 9; k++) quilt(arc(x, y, 30 + k * 34, 20 + k * 22, 0, TAU, 60), '#fff0c4', .9); }); for (let k = 0; k < 6; k++) quilt(smooth([[1300, 450 + k * 56], [1450, 430 + k * 58], [1620, 470 + k * 54], [1760, 440 + k * 57], [1940, 468 + k * 55]], false), '#b98c4c', .7, false); });
  for (let i = 0; i < 110; i++) bead(R(1330, 1910), R(460, 710), R(.8, 1.5), pick(['#f8e4b0', '#d9a85c']));
  dune(1810, 478, 220, 52); dune(1395, 474, 150, 38); dune(1850, 640, 170, 46);
  const pool = wander([[1500, 560], [1542, 530], [1610, 540], [1668, 522], [1712, 552], [1700, 596], [1638, 612], [1590, 590], [1535, 604], [1492, 590]], 6);
  patch(wander([[1455, 562], [1515, 500], [1620, 510], [1690, 488], [1760, 548], [1736, 622], [1625, 646], [1510, 638], [1448, 600]], 10), '#9fae64', { shadow: .25 }); tufts(1605, 570, 140, 65, '#78984a', 100);
  patch(pool, '#35aeb4', { type: 'linen', shadow: 0, fuzz: false }); silk(pool, '#35aeb4', .06, { a: .85 }); dye(1605, 568, 75, 32, '#146e90', .55); chain(pool, '#f6e4b0', 2.4, true);
  [[1555, 565], [1650, 558], [1615, 588], [1530, 584]].forEach(([x, y]) => stem(arc(x, y, 15, 4, .2, 2.9, 10), '#d2f6f0', 1.1));
  lane([[1300, 610], [1400, 650], [1470, 672], [1560, 668], [1680, 660], [1760, 620], [1780, 540], [1720, 480], [1600, 478], [1500, 500], [1450, 540]], 3);
  mud(1398, 540, 36, 24, { awn: true }); mud(1442, 516, 26, 40); mud(1510, 490, 44, 24, { dome: true }); mud(1558, 478, 24, 18); mud(1632, 482, 34, 32); mud(1676, 470, 22, 20, { dome: true });
  mud(1760, 540, 38, 26, { dome: true }); mud(1814, 562, 28, 38); mud(1786, 600, 46, 20, { awn: true }); mud(1405, 612, 30, 24); mud(1366, 586, 22, 16);
  palm(1482, 572, 1.05, -9); palm(1520, 540, .8, 6); palm(1676, 528, 1.25, 8); palm(1716, 550, .95, 12); palm(1462, 620, 1.05, -10); palm(1724, 615, 1.1, 9); palm(1588, 522, .8, -5); palm(1346, 545, .9, -6); palm(1864, 540, 1, 7); palm(1660, 645, .85, 7); palm(1515, 640, .75, -4);
  camel(1598, 694, 1, 1.25); camel(1672, 682, 1, 1.45); camel(1748, 690, 1, 1.1); person(1562, 692, '#3b4f9a'); person(1782, 690, '#f4ead4');
  person(1432, 560, '#f4ead4'); person(1548, 645, '#c4523f'); person(1745, 650, '#2f8d8a');
  sat([[1830, 655], [1872, 648], [1878, 668], [1836, 675]], '#b8463c', { a: .2 }); running([[1833, 658], [1869, 652], [1874, 665], [1838, 671]], GOLD, 1.2, 3, 3, true);
  [[1842, 663], [1854, 658], [1864, 666], [1424, 618], [1432, 624]].forEach(([x, y]) => bead(x, y - 5, 6, '#b8683c'));
}
// ---------- Hearthmoor ----------
function field(pts, col, a) {
  const p = wander(pts, 6, 2), [x0, y0, x1, y1] = bbox(pts), c = Math.cos(a), s = Math.sin(a), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  patch(p, col, { shadow: .35, fuzz: false, bevel: 1 }); inside(p, () => {
    for (let v = -110; v < 110; v += 9) { const P = u => [cx + u * c - v * s, cy + u * s + v * c], row = [P(-130), P(130)]; quilt(row, lit(col, .2), .7, false); walk(row, 4.5, (x, y) => stitch(x, y - 1, x + 2, y - 6, lit(col, .25 + R(-.12, .12)), 1.7, .2)); } });
  running(p, '#fff0c0', 1.5, 6, 5, true);
}
function wattle(pts) { walk(pts, 9, (x, y) => stitch(x, y + 2, x, y - 11, '#7a4f34', 2.4)); [-8, -5, -2].forEach((h, i) => stem(pts.map(([x, y], j) => [x, y + h + (j % 2 ? 1 : -1) * (i % 2 ? 1 : -1)]), i % 2 ? '#c09258' : '#9a6c40', 1.2)); }
function keep(x, y) {
  shade(x + 10, y, 54, 12, .5);
  const stone = (p, col) => { sat(p, col, { a: 0, w: 2.2, len: 9, shadow: .3 }); inside(p, () => { const [x0, y0, x1, y1] = bbox(p); let r = 0; for (let yy = y1; yy > y0; yy -= 8, r++) { line(x0, yy, x1, yy, '#6c6678', 1, .7); for (let xx = x0 + (r % 2) * 7; xx < x1; xx += 14) line(xx, yy, xx, yy - 8, '#6c6678', 1, .7); } }); };
  const crenel = (l, r, yy, col) => { for (let px = l; px < r - 3; px += 11) stone([[px, yy + 1], [px, yy - 9], [px + 7, yy - 9], [px + 7, yy + 1]], col); };
  stone([[x - 23, y], [x - 23, y - 72], [x + 23, y - 72], [x + 23, y]], '#bcb6c0'); crenel(x - 25, x + 29, y - 72, '#c9c3cc');
  stone([[x - 44, y], [x - 44, y - 48], [x - 21, y - 48], [x - 21, y]], '#aaa4b4'); crenel(x - 45, x - 18, y - 48, '#b9b3c0');
  stone([[x + 21, y], [x + 21, y - 55], [x + 44, y - 55], [x + 44, y]], '#9f98ac'); crenel(x + 20, x + 48, y - 55, '#aea7ba');
  door(x, y, 15, 23, '#6b4332'); win(x - 9, y - 42, 6, 11, true, true); win(x + 9, y - 42, 6, 11, false, true); win(x - 33, y - 22, 5, 10, false, true); win(x + 33, y - 28, 5, 10, true, true);
  stitch(x + 2, y - 80, x + 2, y - 108, '#6b4332', 2); sat(smooth([[x + 2, y - 108], [x + 15, y - 105], [x + 29, y - 109], [x + 27, y - 96], [x + 14, y - 93], [x + 2, y - 95]], true, 3), '#b8463c', { a: 0 }); bead(x + 13, y - 101, 3.4, GOLD);
}
function hearth(e) {
  inside(e, () => { for (let k = 0; k < 7; k++) quilt(arc(345, 870, 90 + k * 62, 62 + k * 44, 0, TAU, 70), '#e8e0a0', .9); });
  field([[24, 772], [138, 752], [164, 838], [40, 862]], '#e2b84c', .3); field([[28, 884], [142, 868], [166, 952], [44, 968]], '#a9783f', -.35); field([[568, 758], [684, 750], [674, 818], [562, 830]], '#d9a640', 1.3); field([[590, 852], [690, 842], [682, 920], [596, 928]], '#8a9a48', .1);
  for (let i = 0; i < 34; i++) flower(R(190, 450), R(962, 1048), pick(['#fff3d0', '#f2c65c', '#e8707a', '#b9a0e0']));
  for (let i = 0; i < 12; i++) flower(R(186, 260), R(760, 960), pick(['#fff3d0', '#f2c65c', '#b9a0e0']));
  lane([[-10, 878], [110, 866], [178, 900], [238, 922], [330, 920], [420, 940], [466, 970], [494, 1006], [498, 1042], [488, 1085]], 3.8); lane([[760, 926], [690, 938], [654, 956], [638, 978]], 3.4); lane([[330, 920], [320, 888]], 3); lane([[420, 940], [470, 895], [500, 830], [526, 745]], 3);
  oak(196, 790, .95); spruce(234, 782, 1); spruce(250, 796, .7); oak(400, 772, .8); spruce(548, 790, .75);
  const th = (x, y, w, h = w * .46, o = {}) => cottage(x, y, { w, h, kind: 'thatch', roof: pick(['#d9a842', '#e3b650', '#c99a40', '#b98a38']), timber: true, wall: pick(['#f4e6c6', '#e9d4a8', '#efe0c0']), ...o });
  // hamlet under the keep
  th(256, 842, 38); tallhouse(402, 842, 23, '#c99a40', '#efe0c0'); th(446, 846, 44, 22, { smoking: true });
  keep(320, 882);
  th(246, 888, 46, 18, { smoking: true }); th(424, 882, 52, 19, { rh: 23 }); th(378, 898, 34); th(274, 910, 30, 15); th(456, 910, 30, 24);
  // hamlet by the lower lane
  th(540, 962, 40, 18); th(590, 958, 34, 26, { smoking: true }); th(636, 976, 48, 19, { rh: 22 }); tallhouse(508, 1000, 24, '#b98a38', '#f4e6c6'); th(558, 1000, 52, 20, { smoking: true }); th(604, 1014, 32); th(662, 1022, 34, 20); th(540, 1040, 38, 17); th(624, 1046, 46, 16);
  shade(470, 1008, 12, 4); sat([[460, 1008], [460, 997], [480, 997], [480, 1008]], '#b0aab8', { a: 0 }); [462, 478].forEach(x => stitch(x, 997, x, 982, '#7a4f34', 2)); tiles([[454, 985], [470, 972], [486, 985]], '#c99a40', 4);
  wattle([[48, 1000], [104, 988], [186, 996], [200, 1036], [172, 1048], [86, 1046], [44, 1028], [48, 1000]]);
  [[80, 1018, 1, 1.1], [124, 1006, -1, 1], [164, 1024, 1, 1.1], [114, 1036, -1, .85], [160, 1004, -1, .75]].forEach(t => sheep(...t));
  [[322, 918, '#3f6fa8'], [405, 930], [480, 940], [186, 892], [704, 948]].forEach(p => person(...p));
  [[492, 764], [520, 778], [190, 838]].forEach(([x, y]) => { shade(x, y, 13, 4); const p = smooth([[x - 13, y], [x - 10, y - 13], [x, y - 20], [x + 10, y - 13], [x + 13, y]], true, 4); sat(p, '#e0b44c', { a: 1.4, len: 7 }); stem([[x - 10, y - 10], [x + 10, y - 10]], '#9a6c30', 1); });
  oak(550, 884, 1); oak(214, 958, .8); oak(700, 782, .75); oak(700, 968, .8); oak(200, 862, .6); bush(530, 906, 1, '#6a9c42', '#fff0a8'); bush(232, 1052, 1.2, '#6a9c42', '#fff'); oak(478, 1052, .7);
}
// ---------- Porchlight Bay ----------
function sailboat(x, y, s = 1, d = 1, col = '#f7f0e0') { shade(x, y + 5, 24 * s, 5, .35); const P = (a, b) => [x + a * s * d, y + b * s]; stitch(...P(0, 0), ...P(0, -44), '#6b4332', 2 * s); sat([P(2, -43), P(13, -25), P(23, -7), P(2, -7)], col, { a: 1.2 }); sat([P(-2, -35), P(-10, -21), P(-19, -8), P(-2, -8)], lit(col, -.1), { a: -1.2 }); sat(smooth([P(-25, -4), P(0, -3), P(26, -6), P(16, 7), P(-14, 7)], true, 4), pick(['#c4523f', '#3f6fa8', '#3f8a6a', '#d99a32']), { a: 0 }); stem([P(-21, -2), P(22, -3)], CREAM, 1); bead(...P(0, -45), 2.6 * s, '#d8584a'); stem(smooth([P(-28, 10), P(-7, 8), P(9, 12), P(30, 8)], false), '#d6f0f2', 1.1); }
function lighthouse(x, y) {
  dye(x, y - 94, 95, 70, '#ffe39a', .65);
  [[-1, -13], [-1, 9], [1, -13], [1, 9]].forEach(([d, k]) => running([[x + d * 14, y - 94], [x + d * 78, y - 94 + k]], '#ffe9a8', 2, 7, 5));
  rock(x - 22, y + 6, 1.5); rock(x + 20, y + 8, 1.3); shade(x + 8, y, 34, 10, .5);
  const body = [[x - 19, y], [x - 11, y - 80], [x + 11, y - 80], [x + 19, y]];
  sat(body, '#f8f1e4', { a: 0, w: 2, grad: .6 }); inside(body, () => [[-20, -7], [-48, -34], [-80, -64]].forEach(([a, b]) => sat([[x - 26, y + b], [x - 26, y + a], [x + 26, y + a], [x + 26, y + b]], '#c8473c', { a: 0, shadow: 0, grad: .5 }))); stem(body, '#7a3a34', 1, true);
  door(x, y, 10, 15, '#3f5f94'); win(x, y - 28, 6, 8, true, true); win(x, y - 55, 6, 8, true, true);
  sat([[x - 16, y - 80], [x - 16, y - 86], [x + 16, y - 86], [x + 16, y - 80]], '#3c3450'); win(x, y - 86, 17, 15); tiles([[x - 13, y - 101], [x - 5, y - 111], [x, y - 113], [x + 5, y - 111], [x + 13, y - 101]], '#c8473c', 4); bead(x, y - 115, 4, GOLD);
}
function bay(e, river) {
  inside(e, () => { for (let k = 0; k < 7; k++) quilt(arc(1010, 1100, 150 + k * 52, 130 + k * 46, 3.14, 6.28, 60), '#e2e8b4', .9); });
  const water = wander([[884, 930], [930, 876], [1000, 868], [1075, 884], [1130, 940], [1148, 1010], [1200, 1110], [850, 1110], [878, 1015]], 8);
  patch(wander([[862, 930], [920, 854], [1005, 842], [1090, 864], [1152, 932], [1172, 1006], [1232, 1110], [822, 1110], [852, 1015]], 8), '#e6cd94', { shadow: .3, bevel: 0 });
  patch(water, '#3a86a5', { type: 'linen', shadow: 0, fuzz: false }); silk(water, '#3a86a5', -.05, { a: .9 });
  river();
  g.save(); g.beginPath(); g.rect(0, 0, W, H); g.rect(896, 846, 104, 70); g.clip('evenodd'); running(water, '#eafaf4', 1.8, 8, 6, true); g.restore();
  for (let i = 0; i < 26; i++) { const x = R(905, 1115), y = R(900, 1050); stem(arc(x, y, R(8, 15), 4, 3.5, 5.9, 10), '#c2e8ea', 1); }
  lane([[718, 890], [790, 870], [860, 868], [935, 852], [1050, 850], [1140, 892], [1185, 960]], 3.6); lane([[1050, 850], [1110, 818], [1180, 826]]); lane([[790, 870], [800, 960], [846, 1010]]); lane([[860, 872], [858, 826], [804, 812]]);
  const house = (x, y, wall, roof, w, h = w * .58) => cottage(x, y, { w, h, wall, roof });
  house(798, 808, '#f0c35c', '#a8503f', 34); tallhouse(844, 812, 24, '#4a5c8a', '#f2a58c'); house(960, 834, '#8ec0cc', '#4a5c8a', 30, 24); cottage(1012, 834, { w: 50, h: 23, wall: '#f4ead4', roof: '#c4684a', smoking: true }); tallhouse(1066, 838, 20, '#3f7a70', '#f0c35c');
  house(1126, 808, '#a9c98c', '#7a5140', 38, 18); house(1180, 820, '#f2a58c', '#8a4a5c', 26); tallhouse(1224, 850, 26, '#8a62a0', '#8ec0cc');
  house(760, 868, '#e8807a', '#4a5c8a', 42, 17); house(826, 864, '#f4ead4', '#b25444', 28, 24); house(886, 862, '#b9a0d8', '#8a4a5c', 36);
  tallhouse(752, 958, 23, '#b25444', '#f4ead4'); house(805, 948, '#f0c35c', '#4f7c9c', 34); house(782, 1010, '#a9c98c', '#b25444', 46, 20); house(840, 988, '#f2d8b0', '#7a5c94', 24);
  oak(872, 796, .65); oak(735, 818, .8); oak(1096, 792, .55); oak(752, 1042, .75); oak(1150, 850, .7); bush(862, 888, .9, '#5c9a4a', '#f3a0b8'); bush(1095, 866, .9, '#5c9a4a', '#ffe08a'); bush(830, 1035, 1.1, '#5c9a4a', '#fff');
  const pier = (x1, y1, x2, y2) => { walk([[x1, y1], [x2, y2]], 14, (x, y) => stitch(x, y, x, y + 15, '#5e3f30', 3)); walk([[x1, y1], [x2, y2]], 6, (x, y, ux, uy) => stitch(x + uy * 9, y - ux * 9, x - uy * 9, y + ux * 9, '#b88a58', 4.8)); [-10, 10].forEach(k => stem([[x1, y1 + k * .9 - 3], [x2, y2 + k * .9 - 3]], '#8a6040', 1.2)); bead(x2, y2 - 6, 3.6, '#c4523f'); };
  pier(884, 930, 952, 950); pier(1122, 930, 1064, 958); pier(882, 1000, 934, 1000);
  sailboat(978, 935, .8, 1, '#f4c8a0'); sailboat(1060, 1012, 1.05, -1); sailboat(958, 1045, .95, 1);
  lighthouse(1210, 990);
  [[870, 905], [1015, 852, '#d99a32'], [790, 905], [1155, 935], [930, 950, '#3f6fa8']].forEach(p => person(...p));
  [[866, 892], [1085, 880], [1160, 915], [842, 920]].forEach(p => lantern(...p));
}
// ---------- Kelp Hollow: a reef town on ledges ----------
function kelp(x, y, h, col, ph) { const p = smooth(Array.from({ length: 6 }, (_, i) => [x + Math.sin(i * 1.5 + ph) * 9, y - h * i / 5]), false, 8); chain(p, col, 2); walk(p, 12, (a, b, ux, uy, n) => daisy(a, b, -1.57 + (n % 2 ? 1 : -1), R(12, 18), lit(col, R(-.05, .25)), 1.4)); }
function coral(x, y, col, s = 1, kind = 0) {
  if (kind === 0) { const br = (x0, y0, a, l, d) => { const x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l; stitch(x0, y0, x1, y1, col, (d + 1.2) * 1.4 * s); if (d > 0) { br(x1, y1, a - R(.35, .7), l * .75, d - 1); br(x1, y1, a + R(.35, .7), l * .75, d - 1); } else bead(x1, y1, 2.6 * s, lit(col, .2)); }; br(x, y, -1.57, 12 * s, 2); }
  else if (kind === 1) { for (let i = -5; i <= 5; i++) { const a = -1.57 + i * .2; stem(smooth([[x, y], [x + Math.cos(a) * 13 * s, y + Math.sin(a) * 15 * s], [x + Math.cos(a) * 23 * s, y + Math.sin(a) * 24 * s]], false), col, 1.5); bead(x + Math.cos(a) * 24 * s, y + Math.sin(a) * 25 * s, 2.4 * s, lit(col, .25)); } }
  else for (let i = 0; i < 9; i++) knot(x + R(-13, 13) * s, y - R(0, 11) * s, R(4, 6.5) * s, lit(col, R(-.1, .2)));
}
function ledge(x, y, w, d = 30) { const p = wander([[x - w / 2, y], [x - w * .2, y - 5], [x + w * .25, y - 3], [x + w / 2, y + 2], [x + w * .32, y + d * .7], [x + w * .05, y + d], [x - w * .34, y + d * .65]], 5, 2); patch(p, '#54788a', { shadow: .55, bevel: 1 }); for (let k = 1; k < 3; k++) quilt(smooth([[x - w * .4, y + k * d * .26], [x, y + k * d * .26 + 3], [x + w * .38, y + k * d * .24]], false), '#9cc0c4', .9); stem(smooth([[x - w / 2, y], [x - w * .2, y - 5], [x + w * .25, y - 3], [x + w / 2, y + 2]], false), '#8fc4a0', 2.6); }
const box = (x0, y0, x1, y1, col, o = {}) => sat([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], col, { w: 1.2, len: 6, shadow: .15, ...o });
const sprout = (x, y, s = 1) => { [-2.4, -1.57, -.75].forEach(a => daisy(x, y, a, 8 * s, '#5fae52', 1.2)); };
function room(x, y, w, kind) {
  line(x - w / 2, y, x + w / 2, y, '#b07a4a', 3); const l = x - w / 2;
  if (kind === 'garden') { box(x - 24, y - 7, x - 2, y - 1, '#a8603c'); [-20, -13, -6].forEach((k, i) => { sprout(x + k, y - 7, 1.1); bead(x + k + 1, y - 14 + i % 2 * 3, 2, ['#e8607a', '#f2c94c', '#f08a3c'][i]); }); stitch(x + 14, y - 1, x + 14, y - 16, '#7a4d32', 2.6); [[14, -22, 7], [9, -17, 5], [19, -17, 5]].forEach(([a, b, r]) => knot(x + a, y + b, r, '#4c9a4a')); person(x + 3, y - 1, '#d99a32'); }
  else if (kind === 'bunks') { [-16, 16].forEach(k => stitch(x + k, y, x + k, y - 28, '#7a4d32', 2.4, 0)); [-6, -21].forEach((h, i) => { box(x - 16, y + h - 2, x + 16, y + h + 3, i ? '#3f7a9a' : '#c4523f'); box(x - 15, y + h - 6, x - 7, y + h - 2, '#f7ead0'); knot(x - 10, y + h - 7, 3, '#efc199', false); }); [20, 26].forEach(k => stitch(x + k, y, x + k, y - 24, '#a8784a', 1.4, 0)); for (let h = 4; h < 24; h += 6) stitch(x + 20, y - h, x + 26, y - h, '#a8784a', 1.4, 0); }
  else if (kind === 'workshop') { box(x - 22, y - 12, x + 4, y - 9, '#a8784a'); [-20, 2].forEach(k => stitch(x + k, y - 9, x + k, y - 1, '#7a4d32', 2, 0)); button(x - 13, y - 17, 5, '#d9b04c', '#6a4a20'); stitch(x - 3, y - 14, x + 2, y - 20, '#565e7a', 2); box(x - 22, y - 34, x + 8, y - 24, '#c9a06a'); [-17, -8, 1].forEach((k, i) => { stitch(x + k, y - 32, x + k, y - 25, '#4a4a66', 1.6, 0); stitch(x + k - 3, y - 32, x + k + 3, y - 32 + i % 2 * 2, '#4a4a66', 2.4, 0); }); person(x + 14, y - 1, '#3f6fa8'); }
  else if (kind === 'kitchen') { box(x - 18, y - 13, x - 2, y - 1, '#e8e4f0'); line(x - 14, y - 7, x - 6, y - 7, '#565e7a', 2); box(x - 15, y - 20, x - 5, y - 13, '#c4523f'); stem(smooth([[x - 10, y - 22], [x - 7, y - 26], [x - 11, y - 30]], false), '#ffffff', .9); line(x, y - 25, x + 22, y - 25, '#7a4d32', 2); [4, 11, 18].forEach((k, i) => box(x + k - 2, y - 31, x + k + 3, y - 25, ['#f2c65c', '#8ad0d8', '#e8836a'][i])); person(x + 8, y - 1, '#7b5a9c'); }
  else if (kind === 'dining') { stitch(x, y, x, y - 9, '#7a4d32', 3, 0); box(x - 11, y - 12, x + 11, y - 9, '#f7ead0'); bead(x - 4, y - 14, 2.4, '#e8607a'); bead(x + 4, y - 14, 2.4, '#f2c94c'); person(x - 17, y - 1, '#c4523f'); person(x + 17, y - 1, '#3f8a6a'); stitch(x, y - 34, x, y - 27, '#565e7a', 1); bead(x, y - 25, 3.4, '#ffd469'); }
  else if (kind === 'library') { box(x - 28, y - 25, x - 4, y - 1, '#8a5a36'); [y - 14, y - 3].forEach(yy => { line(x - 28, yy, x - 4, yy, '#5a3424', 1.5); for (let k = -26; k < -5; k += 3.6) stitch(x + k, yy - 2, x + k + R(-.5, .5), yy - R(7, 9), pick(['#c4523f', '#3f6fa8', '#f2c65c', '#4c9a6a', '#f7ead0']), 2.6, 0); }); box(x + 6, y - 11, x + 22, y - 4, '#4f7c9c'); box(x + 18, y - 21, x + 24, y - 4, '#4f7c9c'); person(x + 12, y - 3, '#d99a32'); box(x + 8, y - 11, x + 17, y - 9, '#f7ead0', { shadow: 0 }); }
  else if (kind === 'lookout') { [-6, 6].forEach(k => stitch(x + 5, y - 9, x + 5 + k, y - 1, '#7a4d32', 1.6, 0)); stitch(x + 1, y - 9, x + 12, y - 15, '#e9bc55', 3.6); person(x - 7, y - 1, '#c4523f'); }
  else if (kind === 'helm') { box(x - 24, y - 24, x - 4, y - 11, '#2f4a6a'); stem(arc(x - 14, y - 17, 5, 5, 0, TAU, 16), '#8cf0b0', .9); bead(x - 12, y - 19, 1.4, '#c8ffd8'); box(x - 26, y - 10, x - 2, y - 1, '#a9b0c8'); [-21, -14, -7].forEach((k, i) => bead(x + k, y - 6, 2, ['#ea5a3c', '#f2c65c', '#4cd08a'][i])); button(x + 17, y - 16, 7, '#a8703f', '#f7ead0'); person(x + 6, y - 1, '#f4ead4'); }
  else if (kind === 'sapling') { box(x - 7, y - 7, x + 7, y - 1, '#c4684a'); stitch(x, y - 7, x, y - 15, '#7a4d32', 2); [[0, -20, 6], [-5, -15, 4], [5, -16, 4]].forEach(([a, b, r]) => knot(x + a, y + b, r, '#57a352')); }
  else if (kind === 'bed') { box(x - 14, y - 7, x + 8, y - 1, '#8a62a0'); box(x - 14, y - 11, x - 7, y - 7, '#f7ead0'); knot(x - 9, y - 11, 3, '#efc199', false); stitch(x + 14, y - 1, x + 14, y - 14, '#565e7a', 1.4, 0); dye(x + 14, y - 16, 10, 10, '#ffe08a', .9); bead(x + 14, y - 16, 3.6, '#ffd469'); }
  else { box(x - 11, y - 19, x + 11, y - 7, '#3a9ac0', { sheen: .6 }); fish(x - 2, y - 13, 1, .55, '#f08a3c'); sprout(x + 7, y - 8, .7); box(x - 9, y - 7, x + 9, y - 1, '#8a5a36'); }
}
// sheer organza shell with a stitched frame
function glass(p, ribs = []) {
  g.save(); g.shadowColor = 'rgba(180,250,245,.75)'; g.shadowBlur = 14 * SS; fill(p, 'rgba(188,240,236,.34)'); g.restore();
  inside(p, () => { const [x0, y0, x1, y1] = bbox(p); for (let d = x0 - (y1 - y0); d < x1; d += 6) { line(d, y1, d + (y1 - y0), y0, '#eafffc', .6, .2); line(d, y0, d + (y1 - y0), y1, '#eafffc', .6, .2); } });
}
function glassTop(p, ribs = []) { ribs.forEach(r => stem(r, '#f4a890', 1.3)); chain(p, '#eafdf9', 2, true); const [x0, y0, x1, y1] = bbox(p), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; stem(arc(cx, cy, (x1 - x0) * .36, (y1 - y0) * .36, 3.45, 4.5, 14), '#ffffff', 2); bead(cx + (x1 - x0) * .27, cy - (y1 - y0) * .22, 3, '#ffffff'); }
const domeShape = (x, y, r, h) => [...arc(x, y, r, h, Math.PI, TAU, 30), [x + r * .86, y + 8], [x - r * .86, y + 8]];
function base(x, y, r) { sat([[x - r - 3, y + 2], [x + r + 3, y + 2], [x + r * .8, y + 16], [x - r * .8, y + 16]], '#d9785f', { a: 0 }); for (let i = -r * .7; i <= r * .7; i += 14) bead(x + i, y + 9, 3, '#ffe39a'); }
function tube(pts, hulls) {
  const p = smooth(pts, false, 40), within = (x, y) => hulls.some(h => { trace(h); return g.isPointInPath(x * SS, y * SS); });
  g.save(); hulls.forEach(h => { g.beginPath(); g.rect(0, 0, W, H); h.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.clip('evenodd'); });
  g.lineCap = g.lineJoin = 'round'; trace(p, false); g.strokeStyle = 'rgba(20,70,100,.6)'; g.lineWidth = 20; g.stroke(); g.strokeStyle = 'rgba(178,232,232,.85)'; g.lineWidth = 15; g.stroke(); walk(p, 13, (x, y, ux, uy) => stitch(x + uy * 8, y - ux * 8, x - uy * 8, y + ux * 8, '#e8836a', 2, 0)); stem(p.map(([x, y]) => [x, y - 4]), '#f0fffc', 1); g.restore();
  const ends = [];
  for (let i = 1; i < p.length; i++) { const a = within(...p[i - 1]), b = within(...p[i]); if (a !== b) { const q = p[a ? i : i - 1], o = p[Math.max(0, Math.min(p.length - 1, a ? i + 6 : i - 7))], d = Math.hypot(o[0] - q[0], o[1] - q[1]) || 1; ends.push([q, (o[0] - q[0]) / d, (o[1] - q[1]) / d]); } }
  return () => ends.forEach(([[x, y], ux, uy]) => { const P = (t, k) => [x + ux * t - uy * k, y + uy * t + ux * k]; sat([P(-2, -12), P(7, -12), P(7, 12), P(-2, 12)], '#c4604a', { a: Math.atan2(ux, -uy), w: 1.4, len: 6, shadow: .35 }); [-8, 0, 8].forEach(k => bead(...P(2.5, k), 2, '#ffe39a')); });
}
function kelpHollow(e) {
  inside(e, () => {
    dye(1780, 1060, 420, 240, '#0c3560', .9); dye(1420, 730, 300, 130, '#7fe4cc', .6); silk(e, '#1f6f86', .12, { a: .35 });
    for (let i = 0; i < 6; i++) { g.globalAlpha = .12; trace([[1350 + i * 105, 690], [1380 + i * 105, 690], [1490 + i * 105, 990], [1420 + i * 105, 990]]); g.fillStyle = '#dcfff0'; g.fill(); g.globalAlpha = 1; }
    for (let y = 740; y < 1100; y += 40) quilt(Array.from({ length: 80 }, (_, i) => [1260 + i * 9, y + Math.sin(i * .28 + y) * 9]), '#7cc8cc', .8);
    patch(wander([[1270, 1030], [1420, 1000], [1560, 1035], [1700, 1005], [1830, 1040], [1940, 1010], [1940, 1110], [1270, 1110]], 9), '#d8c490', { shadow: .35 });
  });
  [[1348, 985, 190, '#3f9a5a'], [1372, 1030, 120, '#58ad54'], [1892, 1030, 250, '#3f9a5a'], [1864, 1045, 150, '#58ad54'], [1700, 830, 90, '#2f8668'], [1522, 850, 80, '#2f8668'], [1912, 900, 120, '#2f8668'], [1665, 1040, 90, '#58ad54']].forEach(([x, y, h, c], i) => kelp(x, y, h, c, i));
  for (let i = 0; i < 70; i++) bead(R(1340, 1900), R(740, 1010), R(1.2, 3), '#cdf6f2');
  ledge(1440, 872, 170, 44); ledge(1600, 1000, 230, 48); ledge(1800, 912, 170, 52); ledge(1665, 806, 90, 26); ledge(1400, 975, 90, 30);
  // long capsule habitat
  const cap = [...arc(1388 + 16, 838, 32, 32, Math.PI / 2, Math.PI * 1.5, 16), ...arc(1484, 838, 32, 32, -Math.PI / 2, Math.PI / 2, 16)];
  const d1 = domeShape(1598, 990, 70, 52), d2 = domeShape(1598, 938, 46, 40), d3 = domeShape(1598, 898, 25, 25);
  const tall = [...arc(1800, 850, 40, 46, Math.PI, TAU, 24), ...arc(1800, 878, 40, 26, 0, Math.PI, 20)];
  const pods = [[1668, 778, 25, 'sapling'], [1400, 948, 27, 'bed'], [1864, 898, 22, 'tank']];
  const hulls = [cap, d1, d2, d3, tall, ...pods.map(([x, y, r]) => ell(x, y, r, r, 0, 36))];
  const collars = [[[1466, 850], [1530, 896], [1522, 958], [1570, 978]], [[1640, 975], [1718, 962], [1712, 915], [1790, 878]], [[1446, 830], [1540, 786], [1668, 790]], [[1404, 948], [1376, 912], [1418, 852]]].map(p => tube(p, hulls));
  glass(cap); room(1424, 862, 52, 'kitchen'); room(1478, 862, 40, 'dining'); glassTop(cap, [[[1452, 807], [1452, 869]]]); base(1444, 866, 46);
  // stacked domes, the town hall
  glass(d1); room(1566, 990, 58, 'workshop'); room(1632, 990, 52, 'garden'); glassTop(d1, [[[1598, 940], [1598, 996]]]); glass(d2); room(1600, 936, 62, 'library'); glassTop(d2); glass(d3); room(1598, 896, 34, 'lookout'); glassTop(d3); base(1598, 992, 66); bead(1598, 868, 6, '#ff9a6a');
  // tall pod and small pods
  glass(tall); room(1800, 847, 66, 'bunks'); room(1800, 884, 58, 'helm'); glassTop(tall, [[[1762, 848], [1838, 848]]]); base(1800, 892, 34);
  pods.forEach(([x, y, r, kind]) => { const p = ell(x, y, r, r, 0, 36); glass(p); room(x, y + r * .55, r * 1.4, kind); glassTop(p); base(x, y + r - 6, r * .7); });
  collars.forEach(f => f());
  // little yellow submarine
  const sx = 1762, sy = 772; sat(ell(sx, sy, 38, 19), '#f2c24c', { a: 0, grad: .55, sheen: .5 }); sat([[sx - 8, sy - 16], [sx - 5, sy - 31], [sx + 14, sy - 31], [sx + 17, sy - 16]], '#e8a83c'); stitch(sx + 4, sy - 31, sx + 4, sy - 40, '#8a6a30', 2.4); stitch(sx + 4, sy - 40, sx - 6, sy - 40, '#8a6a30', 2.4); [-17, 1, 19].forEach(k => button(sx + k, sy, 7, '#8fd0dc', '#2f6a80')); sat([[sx + 34, sy - 3], [sx + 50, sy - 16], [sx + 48, sy + 14], [sx + 34, sy + 4]], '#c4523f');
  for (let i = 0; i < 8; i++) bead(sx + 56 + i * 9 + R(-3, 3), sy + R(-9, 9) - i * 2, R(1.5, 4), '#d6fbf6');
  [[1345, 1040, '#f07a78', 1.3, 0], [1425, 1040, '#f2a04c', 1.2, 1], [1462, 1048, '#d870b0', 1.1, 2], [1530, 1046, '#f2c65c', 1.1, 0], [1710, 1040, '#f07a78', 1.2, 1], [1765, 1045, '#b080e0', 1.3, 0], [1830, 1050, '#f2a04c', 1.2, 2], [1350, 882, '#f2a04c', .9, 1], [1848, 952, '#b080e0', .9, 1], [1500, 1000, '#f07a78', .9, 2]].forEach(c => coral(...c));
  // turtle
  const tx = 1745, ty = 986;
  [[-18, -6, -34, -16], [-14, 8, -26, 17], [14, -8, 26, -20], [16, 8, 30, 15]].forEach(([a, b, c, d]) => sat(smooth([[tx + a, ty + b - 4], [tx + c, ty + d], [tx + a * .5, ty + b + 4]], true, 5), '#8fbe6a', { a: Math.atan2(d, c) }));
  sat(ell(tx - 30, ty - 5, 11, 9, .25), '#9cc874'); knot(tx - 34, ty - 8, 1.6, INK, false);
  sat(ell(tx, ty, 29, 19, .08), '#5f7a3c', { a: .4, grad: .5 }); [[0, 0, 9], [-14, -1, 7], [14, 1, 7], [-6, -10, 5], [7, -9, 5], [-6, 11, 5], [8, 10, 5]].forEach(([a, b, q]) => button(tx + a, ty + b, q * .85, '#b08a44', '#5a5a30'));
  [[1560, 758, 1, 1.2, '#f2c94c'], [1590, 770, 1, .9, '#f2c94c'], [1538, 778, 1, 1, '#f2c94c'], [1350, 800, 1, 1.2, '#f08a3c'], [1372, 782, 1, .8, '#f08a3c'], [1870, 800, -1, 1.1, '#f4f0e0'], [1690, 878, 1, .9, '#e8607a'], [1500, 935, -1, .9, '#8ad0d8'], [1745, 860, -1, .8, '#e8607a'], [1850, 975, -1, 1, '#8ad0d8']].forEach(f => fish(...f));
}
// ---------- seams, needle and binding ----------
function seams() {
  const nameList = Object.keys(BLOCKS);
  // padding: each block swells in the middle and sinks into its seams
  nameList.forEach(n => { const p = EDGES[n]; inside(p, () => { g.lineJoin = g.lineCap = 'round';
    const rim = (dx, dy, col, w) => { g.save(); g.filter = `blur(${7 * SS}px)`; g.translate(dx, dy); trace(p); g.strokeStyle = col; g.lineWidth = w; g.stroke(); g.restore(); };
    rim(0, 0, 'rgba(35,15,55,.42)', 30); rim(11, 14, 'rgba(255,248,220,.3)', 12); rim(-8, -11, 'rgba(35,15,55,.22)', 16); }); });
  nameList.forEach(n => {
    const p = EDGES[n];
  });
  // embroidered seams: a different decorative stitch on each, in coloured floss
  const SEW = ['#f3d58a', '#e98a7a', '#f7ead0', '#9fd0c8', '#f0b860', '#c9a8e0'];
  const done = [];
  nameList.forEach((n, k) => { const p = EDGES[n], col = SEW[k % SEW.length];
    walk(p, 11, (x, y, ux, uy, i) => { if (x < 26 || x > W - 26 || y < 26 || y > H - 26) return;
      if (done.some(([a, b, m]) => m !== k && (a - x) ** 2 + (b - y) ** 2 < 130)) return; done.push([x, y, k]);
      const nx = -uy, ny = ux, s = 7, q = i % 2 ? 1 : -1;
      if (k % 3 === 0) { stitch(x, y, x + ux * 9 + nx * s * q, y + uy * 9 + ny * s * q, col, 2.4, .35); stitch(x + ux * 4 + nx * s * q * .4, y + uy * 4 + ny * s * q * .4, x + nx * s * q * 1.2, y + ny * s * q * 1.2, col, 2, .3); if (i % 6 === 0) knot(x - nx * s * q, y - ny * s * q, 2.6, col); }
      else if (k % 3 === 1) { if (i % 2) return; stitch(x - nx * 5 - ux * 4, y - ny * 5 - uy * 4, x + nx * 5 + ux * 4, y + ny * 5 + uy * 4, col, 2.4, .35); stitch(x + nx * 5 - ux * 4, y + ny * 5 - uy * 4, x - nx * 5 + ux * 4, y - ny * 5 + uy * 4, col, 2.4, .35); }
      else { stitch(x, y, x + ux * 12, y + uy * 12, col, 2.4, .35); if (i % 2) stitch(x, y, x + nx * s * 1.3, y + ny * s * 1.3, col, 2.2, .3); }
    }, true); });
  // a French knot or bead where blocks meet
  [[575, 150], [642, 300], [556, 425], [545, 732], [780, 720], [1270, 738], [1348, 520], [1290, 345], [335, 702]].forEach(([x, y], i) => button(x, y, 12 + i % 3 * 3, pick(['#c4684a', '#e9bc55', '#6fa0a8', '#8a62a0', '#f0dfba'])));
}
function needle() {
  stem(smooth([[640, 302], [668, 340], [640, 372], [604, 392], [610, 430], [640, 432]], false), '#e8607a', 1.6);
  g.save(); g.shadowColor = 'rgba(20,8,40,.6)'; g.shadowBlur = 5 * SS; g.shadowOffsetY = 7 * SS; line(636, 431, 700, 384, '#b8bcd0', 5); g.restore(); line(636, 430, 700, 383, '#f4f6ff', 2); line(641, 427, 650, 420, '#565e7a', 1.6);
}
function binding() {
  const t = 16, col = '#8a3f4e';
  g.save(); g.shadowColor = 'rgba(15,5,30,.65)'; g.shadowBlur = 10 * SS; g.beginPath(); g.rect(-30, -30, W + 60, H + 60); g.roundRect(t, t, W - 2 * t, H - 2 * t, 22); g.fillStyle = fabric(col, 'linen'); g.fill('evenodd'); g.restore();
  const rr = i => [[i + 16, i], [W - i - 16, i], [W - i, i + 16], [W - i, H - i - 16], [W - i - 16, H - i], [i + 16, H - i], [i, H - i - 16], [i, i + 16]];
  running(rr(7), '#f4d58a', 2, 10, 7, true); stem(rr(t + 1), '#e9bc55', 1.6, true);
}
function paint() {
  const t0 = Date.now();
  g.fillStyle = fabric('#c9b48c', 'linen'); g.fillRect(0, 0, W, H);
  const E = {}; Object.keys(BLOCKS).forEach(n => { E[n] = block(n); });
  // each block's contents, back to front; nearer blocks may spill over the seam behind them
  frost(E.frost); cloudrest(E.cloud); redDust(E.red);
  wildwood(E.wild); lanternValley(E.lantern); oasis(E.oasis); hearth(E.hearth); kelpHollow(E.kelp);
  // the river: spring above the pagoda town, through the forest, into the harbour
  const river = () => ribbon([[338, 432, 5], [352, 478, 13], [336, 530, 19], [372, 578, 23], [456, 624, 25], [560, 648, 27], [672, 642, 29], [740, 700, 30], [842, 706, 31], [884, 750, 33], [920, 790, 36], [924, 828, 42], [936, 862, 52], [948, 888, 76]], '#3a86a5');
  bay(E.bay, river);
  rock(326, 434, 1.6); rock(352, 430, 1.1); bush(314, 440, 1, '#5c9a4a', '#fff');
  arched(362, 564);
  [[560, 648], [700, 668]].forEach(([x, y]) => fish(x, y, 1, .8, '#f08a3c'));
  bush(560, 672, 1.1, '#57914a'); lantern(410, 586); rock(800, 718, 1); rock(868, 752, .8);
  seams();
  needle();
  g.globalCompositeOperation = 'soft-light';
  const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, 'rgba(255,240,205,.5)'); gr.addColorStop(.5, 'rgba(255,240,205,.08)'); gr.addColorStop(1, 'rgba(70,40,100,.35)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'source-over';
  const v = g.createRadialGradient(W / 2, H / 2, 600, W / 2, H / 2, 1200); v.addColorStop(0, 'rgba(30,10,45,0)'); v.addColorStop(1, 'rgba(30,10,45,.28)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  binding();
  const o = document.createElement('canvas'); o.width = W; o.height = H; const x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.filter = 'contrast(1.07) saturate(1.08)'; x.drawImage(cv, 0, 0, W, H);
  console.log('painted in ms', Date.now() - t0);
  return o.toDataURL('image/png');
}
