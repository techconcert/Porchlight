// ---------- Wildwood: a deep forest, back to front ----------
function crown(x, y, r, tone) {
  oval(x, y, r, r * .86, dim(tone, .2), { irr: .16, pn: 13, tex: .1, edge: 2 });
  oval(x - r * .12, y - r * .16, r * .8, r * .66, tone, { irr: .18, pn: 12, tex: .12 });
  for (let i = 0; i < r * 1.3; i++) { const a = R(0, TAU), q = Math.sqrt(rnd()), px = x + Math.cos(a) * r * q, py = y + Math.sin(a) * r * .8 * q, up = Math.sin(a) < -.1; flat([[px - 3.5, py + 1], [px, py - 2.4], [px + 4, py], [px, py + 2]], alpha(up ? lit(tone, R(.1, .34)) : dim(tone, R(.1, .25)), .85)); }
}
function birch(x, y, h) {
  shadow(x, y, h * .2);
  for (const [dx, k] of [[0, 1], [11, .8]]) {
    line([[x + dx, y], [x + dx + 3, y - h * k]], '#e7dfc6', 5.4); line([[x + dx + 1.6, y], [x + dx + 4.4, y - h * k]], alpha(C.plum, .3), 2);
    for (let t = .1; t < .7 * k; t += .11) line([[x + dx + 3 * t - 3, y - h * t], [x + dx + 3 * t + 1, y - h * t - 1]], C.plum2, 1.5);
  }
  for (const [dx, dy, r] of [[-8, -.82, 17], [14, -.9, 19], [2, -1.08, 18], [20, -.68, 13]]) crown(x + dx, y + dy * h, r, pick(['#a9ab50', '#c2a84a', '#8fa452']));
}
function glade(cx, cy, rx, ry) {
  for (let i = 0; i < 520; i++) { const a = R(0, TAU), q = Math.pow(rnd(), .7) * (1 + .25 * Math.sin(a * 5 + cx) + .18 * Math.sin(a * 3)), x = cx + Math.cos(a) * rx * q, y = cy + Math.sin(a) * ry * q; dot(x, y, R(5, 15), alpha(mix('#8da855', '#d8bd62', Math.max(0, 1 - q * 1.2)), .2 + .25 * Math.max(0, 1 - q)), R(2.5, 5)); }
  for (let i = 0; i < 110; i++) tuft(cx + R(-1, 1) * rx, cy + R(-1, 1) * ry, pick([C.sage, C.lime, C.moss]));
  for (let i = 0; i < 34; i++) { const x = cx + R(-.9, .9) * rx, y = cy + R(-.8, .9) * ry; dot(x, y, R(1.3, 2.3), pick([C.cream, C.pink, C.gold])); }
}
function wildwood() {
  river([[1453, 704], [1418, 754], [1478, 806], [1446, 866], [1508, 918], [1476, 978], [1546, 1032], [1530, 1100]], 13, 58, C.sage);
  for (const [x, y, r] of [[1434, 706, 13], [1474, 704, 11], [1454, 692, 14]]) { oval(x, y, r, r * .65, C.rock, { irr: .22 }); oval(x - 2, y - r * .35, r * .65, r * .3, C.moss, { irr: .2 }); }
  for (let i = -2; i <= 2; i++) line([[1453 + i * 4, 698], [1452 + i * 5, 720]], C.cream, 1.8);
  glade(1336, 946, 112, 50); glade(1650, 928, 140, 58);
  // far wall of crowns, paler the further back
  for (const [y0, haze, r0, step] of [[722, .42, 19, 31], [750, .24, 22, 38], [778, .1, 25, 47]]) for (let x = 1160 + R(0, 20); x < 1960; x += step * R(.8, 1.2)) {
    const y = y0 + R(-9, 9) + (x > 1220 && x < 1380 ? -6 : 0); if (Math.abs(x - 1455) < 46 || (y0 === 778 && x > 1290 && x < 1400) || (y0 === 778 && x > 1570 && x < 1690)) continue;
    const tone = mix(pick([C.green, '#3f7048', '#5b7c42', C.teal2]), '#d9c58c', haze);
    put(y, () => { if (rnd() < .28) spruce(x, y + r0, r0 * 2.8, false, tone); else { line([[x, y + r0 * 1.3], [x, y]], mix(C.wood2, '#d9c58c', haze), 4); crown(x, y, r0 * R(.85, 1.15), tone); } });
  }
  for (const [x, y, s, t] of [[1212, 884, .9, C.green], [1262, 836, .62, '#4e7a45'], [1400, 830, .7, '#456f48'], [1566, 826, .72, '#4e7a45'], [1738, 868, .95, C.green], [1876, 856, .9, '#456f48'], [1404, 1062, .66, '#4e7a45']]) put(y, () => giantTree(x, y, s, t));
  for (const [x, y, h] of [[1330, 848, 76], [1512, 862, 66], [1812, 826, 82], [1150, 790, 64], [1662, 806, 62], [1140, 960, 90]]) put(y, () => spruce(x, y, h, false, C.green2));
  for (const [x, y, h] of [[1372, 884, 78], [1794, 930, 92], [1590, 1062, 66]]) put(y, () => birch(x, y, h));
  put(906, () => deer(1588, 908, 1.2, false)); put(926, () => deer(1660, 932, .8, true, false));
  put(908, () => deer(1838, 910, .85, true)); // half behind the big trunk
  put(958, () => bear(1308, 962, 1.25, false));
  put(976, () => { fern(1270, 980, 1.3, C.moss); fern(1356, 978, .9, C.sage); });
  put(1028, () => fox(1672, 1030, 1.3, false));
  put(1042, () => { fern(1622, 1048, 1.5, C.moss); fern(1730, 1046, 1.1, C.sage); });
  put(984, () => rabbit(1580, 986, 1.15, false)); put(1012, () => rabbit(1390, 1014, 1, true));
  put(912, () => { for (let i = 0; i < 1; i++) fern(1612, 916, .8, C.moss); });
  // near trees frame the glades and hide part of what lives there
  put(1096, () => giantTree(1228, 1100, 1.05, '#3c6344')); put(1100, () => giantTree(1872, 1098, 1.3, '#3c6344'));
  put(1086, () => giantTree(1756, 1112, .85, C.green)); put(1090, () => giantTree(1346, 1120, .82, C.green));
  for (const [x, y, s] of [[1262, 1062, 1.3], [1430, 1060, 1.1], [1466, 1084, 1.4], [1610, 1076, 1.2], [1690, 1070, 1], [1800, 990, 1.2], [1878, 960, 1.1], [1168, 1000, 1.2], [1214, 910, .9], [1762, 886, .8], [1530, 872, .8]]) put(y, () => fern(x, y, s, pick([C.sage, C.moss])));
  for (const [x, y, s] of [[1256, 1010, 1.1], [1270, 1018, .7], [1762, 1000, 1.1], [1776, 1008, .75], [1414, 930, .9]]) put(y, () => mushroom(x, y, s));
  put(900, () => { shadow(1440, 898, 14); });
  flush();
  line([[1228, 800], [1268, 794], [1304, 800]], C.wood2, 7); owl(1286, 797, 1.3);
  g.save(); g.globalCompositeOperation = 'screen';
  for (const [x, w] of [[1300, 60], [1610, 80]]) { const l = g.createLinearGradient(x - 90, 740, x + 20, 940); l.addColorStop(0, 'rgba(255,224,150,.0)'); l.addColorStop(.5, 'rgba(255,224,150,.2)'); l.addColorStop(1, 'rgba(255,224,150,0)'); g.fillStyle = l; g.fill(poly([[x - 110, 720], [x - 110 + w * .6, 720], [x + w, 950], [x - w, 950]])); }
  for (const [x, y] of [[1388, 900], [1560, 880], [1640, 850], [1720, 958], [1500, 800]]) { dot(x, y, 4, 'rgba(255,220,120,.3)'); dot(x, y, 1.5, C.glow); }
  g.restore();
}
