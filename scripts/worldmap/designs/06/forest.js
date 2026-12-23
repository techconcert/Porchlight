// Round 2: Wildwood as a deep forest with animals half hidden in clearings.
function canopyTree(x, y, s, c, kind) {
  shadow(x + 5 * s, y, 20 * s, 6 * s, .3);
  if (kind === 2) { spruce(x, y, s * 1.35, false, c); return; }
  line([[x, y], [x, y - 24 * s]], '#6d4a39', 5.5 * s); line([[x, y - 14 * s], [x - 9 * s, y - 27 * s]], '#6d4a39', 2.6 * s); line([[x + 1, y - 17 * s], [x + 9 * s, y - 29 * s]], '#6d4a39', 2.4 * s);
  const parts = kind === 0 ? [[-13, -30, 14], [13, -32, 14], [0, -43, 18], [0, -27, 13]] : [[0, -28, 13], [-3, -43, 14], [2, -58, 11], [1, -69, 6]];
  for (const [dx, dy, r] of parts) leafBall(x + dx * s, y + dy * s, r * s, c, 30);
}
function bear(x, y, f = 1, s = 1) { // side view, mid stride
  g.save(); g.translate(x, y); g.scale(f * s, s); const c = '#8c5a3e', d = '#5f3a2c';
  shadow(0, 2, 32, 6, .3);
  const leg = (a, k, col) => { g.beginPath(); g.moveTo(a - 6, -20); g.quadraticCurveTo(a - 5 + k, -9, a - 4 + k * 1.6, 0); g.quadraticCurveTo(a + 2 + k * 1.6, 2, a + 8 + k * 1.6, 0); g.quadraticCurveTo(a + 5 + k, -9, a + 7, -20); g.closePath(); fill(col); stroke(INK, .9); };
  leg(-14, 4, d); leg(13, -3, d);
  g.beginPath(); g.moveTo(-28, -20); g.bezierCurveTo(-30, -38, -17, -41, -6, -38); g.bezierCurveTo(2, -47, 16, -44, 22, -35); g.bezierCurveTo(27, -34, 31, -31, 33, -27); g.lineTo(45, -22); g.quadraticCurveTo(46, -16, 40, -15); g.quadraticCurveTo(32, -12, 25, -15); g.bezierCurveTo(14, -10, -4, -13, -15, -12); g.bezierCurveTo(-24, -12, -28, -15, -28, -20); g.closePath(); fill(lg(-10, -45, 8, -10, '#b07a52', c, d)); stroke(INK, 1);
  leg(-21, -3, c); leg(8, 4, c);
  ell(25, -37, 3.8, 4.2, c, 0, INK, .9); ell(25, -37, 1.6, 2, '#d99a78'); ell(40, -19.5, 6, 4, '#d9b088', .25); ell(44.5, -21, 2.4, 1.9, '#241a26'); ell(33, -26.5, 1.3, 1.5, '#241a26');
  for (let i = 0; i < 22; i++) { const px = R(-24, 18), py = R(-38, -19); curve(px, py, px + 2.4, py - 1.6, px + 5, py + .6, 'rgba(228,176,124,0.55)', 1); }
  g.restore();
}
function wildwood() {
  const isl = LAND.wild;
  dabs(isl, 260, ['#1c3c2c', '#7c9a40', '#b0a848'], .28);
  for (const [x, y, s] of [[1590, 736, 2.6], [1620, 742, 2.2], [1604, 724, 2.4]]) pebble(x, y, '#93a0a6', s);
  const sp = [[1604, 736], [1576, 776], [1624, 826], [1590, 884], [1630, 934], [1606, 984], [1622, 1028]];
  // clearings where the animals are
  const clear = [[1442, 910, 72, 34], [1698, 918, 70, 34], [1530, 984, 52, 24], [1776, 950, 42, 26], [1700, 978, 40, 18]];
  for (const [x, y, rx, ry] of clear) {
    for (let i = 0; i < 46; i++) { const q = Math.pow(rnd(), .8) * 1.35, t = R(0, TAU); poly(blob(x + Math.cos(t) * q * rx, y - 4 + Math.sin(t) * q * ry, R(4, 13), R(2, 6), 6, .45), rgba(pick(['#c4cc58', '#d9d870', '#9fb844']), R(.28, .65) * (1.45 - q))); }
    for (let i = 0; i < 3; i++) { const px = x + (i - 1) * rx * .7 + R(-8, 8); poly([[px - 26, y - ry - 6], [px - 18, y - ry - 8], [px + 24, y + ry * .7], [px + 14, y + ry * .8]], 'rgba(16,46,34,0.3)'); }
    for (let i = 0; i < 5; i++) fern(x + R(-1.1, 1.1) * rx, y + R(-.2, .9) * ry, R(.6, 1), '#2f6a38');
  }
  const stm = river(sp, 3, 15);
  speckle(isl, 150, tuft('rgba(20,56,30,0.8)'));
  const L = [], add = (y, f) => L.push([y, f]);
  const free = (x, y) => !clear.some(([a, b, rx, ry]) => ((x - a) / (rx + 14)) ** 2 + ((y - b - 8) / (ry + 24)) ** 2 < 1) && !stm.some(([a, b]) => Math.abs(x - a) < 26 && y > b - 8 && y < b + 46) && ![[1476, 840], [1744, 858], [1668, 792], [1684, 868], [1650, 862]].some(([a, b]) => Math.hypot(x - a, (y - b - 14) * 1.3) < 52);
  // forest canopy: jittered rows, darker toward the back
  for (let row = 0, y = 734; y < 1022; y += 23, row++) for (let x = 1316 + (row % 2) * 22; x < 1882; x += R(32, 48)) {
    const px = x + R(-11, 11), py = y + R(-9, 9);
    if (!inPoly(isl.pts, px, py) || !inPoly(isl.pts, px, py - 6) || !free(px, py)) continue;
    const t = (py - 730) / 290, k = pick([0, 0, 0, 1, 2]), c = mix(pick(['#3f9455', '#57a352', '#2f825c', '#76a848', '#2c6a5a', '#8cac48']), '#1f4a58', Math.max(0, .4 - t * .55)), sz = R(.62, .9) + t * .14;
    add(py, () => canopyTree(px, py, sz, c, k));
  }
  add(840, () => giant(1476, 840, .9, '#479a55'));
  add(858, () => giant(1744, 858, .96, '#3d8c5e', true));
  add(792, () => giant(1668, 792, .66, '#57a352'));
  add(922, () => bear(1438, 920, 1, .9)); add(924, () => fern(1412, 926, 1.3)); add(925, () => fern(1478, 930, 1.1));
  add(916, () => deer(1690, 916, -1, .95)); add(906, () => deer(1736, 902, -1, .6, false, true)); add(918, () => fern(1738, 924, 1.2));
  add(988, () => fox(1534, 982, 1, .8)); add(990, () => fern(1502, 990, 1));
  // owl on a branch
  add(968, () => { const x = 1776, y = 932; line([[x + 34, 968], [x + 30, 906]], '#5f4236', 9); curve(x + 30, y + 6, x + 6, y - 2, x - 22, y + 2, '#70493c', 6); curve(x - 10, y + 1, x - 18, y - 8, x - 27, y - 10, '#70493c', 2.4); owl(x, y - 4, .95); for (const [a, b, r] of [[34, -34, 17], [16, -40, 12], [-27, -12, 6], [44, -14, 11]]) leafBall(x + a, y + b, r, '#3f8c52', 22); });
  add(978, () => rabbit(1690, 976, -1)); add(984, () => rabbit(1714, 986, -1));
  [[1520, 884], [1550, 940], [1650, 870], [1352, 930], [1822, 900], [1580, 1000]].forEach(([x, y]) => add(y, () => fern(x, y, R(.8, 1.2))));
  [[1412, 938, 1], [1424, 942, .7], [1760, 984, 1.1], [1500, 1000, .8]].forEach(([x, y, s]) => add(y, () => mushroom(x, y, s)));
  sorted(L);
  for (const [x, y] of [[1594, 930], [1614, 937], [1636, 932]]) { ell(x, y + 3, 9, 4, 'rgba(255,255,255,0.7)'); pebble(x, y, '#b7b4bd', 1.2); }
  speckle(isl, 18, flower);
  for (let i = 0; i < 40; i++) { const x = R(1360, 1830), y = R(800, 990); glow(x, y, 6, '#fff3a0', .75); ell(x, y, 1.2, 1.2, '#fffbd6'); }
}
