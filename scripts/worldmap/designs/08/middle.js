// ---------- Lantern Valley ----------
function curvedRoof(x, y, w, h, col = '#3f4666') {
  const d = `M ${x - w / 2 - 6} ${y - 5} Q ${x - w * .42} ${y + 1} ${x - w * .27} ${y - h * .45} Q ${x - w * .2} ${y - h * .85} ${x - w * .17} ${y - h} L ${x + w * .17} ${y - h} Q ${x + w * .2} ${y - h * .85} ${x + w * .27} ${y - h * .45} Q ${x + w * .42} ${y + 1} ${x + w / 2 + 6} ${y - 5} Q ${x + w * .44} ${y + 5} ${x + w * .3} ${y + 3} L ${x - w * .3} ${y + 3} Q ${x - w * .44} ${y + 5} ${x - w / 2 - 6} ${y - 5} Z`;
  const p = P(d, grad(0, y - h, 0, y, [[0, shade(col, .12)], [1, shade(col, -.2)]]));
  clip(p, () => { for (let i = -w / 2; i <= w / 2; i += 5) { g.beginPath(); g.moveTo(x + i * .35, y - h); g.quadraticCurveTo(x + i * .55, y - h * .25, x + i * 1.08, y + 4); stroke(i < 0 ? '#8f98bd' : '#232847', 1.2, .75); } });
  line([[x - w * .19, y - h], [x + w * .19, y - h]], '#242945', 3.4); ell(x - w * .2, y - h - 1, 2, 3, '#242945'); ell(x + w * .2, y - h - 1, 2, 3, '#242945');
  g.beginPath(); g.moveTo(x - w / 2 - 6, y - 5); g.quadraticCurveTo(x - w * .44, y + 5, x - w * .3, y + 3); g.lineTo(x + w * .3, y + 3); g.quadraticCurveTo(x + w * .44, y + 5, x + w / 2 + 6, y - 5); stroke('#b9bfd8', 1.2, .8);
}
function lantern(x, y, s = 1) { glow(x, y, 13 * s, '#ffb050', .55); line([[x, y - 6 * s], [x, y - 3 * s]], '#4a3040', 1); ell(x, y, 3.2 * s, 3.8 * s, '#ef6a45'); ell(x - .8 * s, y, 1.4 * s, 2.6 * s, '#ffc06a'); line([[x - 2 * s, y - 3.6 * s], [x + 2 * s, y - 3.6 * s]], '#4a3040', 1.4); line([[x - 2 * s, y + 3.6 * s], [x + 2 * s, y + 3.6 * s]], '#4a3040', 1.4); line([[x, y + 4 * s], [x, y + 7 * s]], '#d9a04c', 1); }
function lanternString(x0, y0, x1, y1, n) { const pt = t => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + 30 * t * (1 - t)]; g.beginPath(); for (let i = 0; i <= 20; i++) { const [a, b] = pt(i / 20); i ? g.lineTo(a, b) : g.moveTo(a, b); } stroke('#5a3a50', 1); for (let i = 1; i <= n; i++) { const [a, b] = pt(i / (n + 1)); lantern(a, b + 6, .85); } }
function eastHouse(x, y, w, h, o = {}) {
  shadow(x, y, w * .65, w * .08, .26);
  rr(x - w / 2 - 2, y - 5, w + 4, 5, 1, '#8c8499');
  g.fillStyle = grad(x - w / 2, 0, x + w / 2, 0, [[0, '#fbf0dc'], [1, o.wall ?? '#cfb4ac']]); g.fillRect(x - w / 2, y - h, w, h - 4);
  const tc = o.wood ?? '#7a3f42'; for (const k of [-.49, -.17, .17, .49]) line([[x + w * k, y - 5], [x + w * k, y - h]], tc, 2.2); line([[x - w / 2, y - h + 5], [x + w / 2, y - h + 5]], tc, 2);
  g.fillStyle = C('#5a3048'); g.fillRect(x - w * .13, y - h * .7, w * .26, h * .7 - 5); g.fillStyle = '#ffcd78'; g.fillRect(x - w * .1, y - h * .64, w * .2, h * .64 - 6); line([[x, y - h * .64], [x, y - 6]], '#8a4a48', 1.4);
  for (const k of [-.33, .33]) { g.fillStyle = '#ffd88c'; g.fillRect(x + w * k - 4.5, y - h * .66, 9, 8); for (let i = -1.5; i <= 1.5; i += 3) line([[x + w * k + i, y - h * .66], [x + w * k + i, y - h * .66 + 8]], tc, .9); line([[x + w * k - 4.5, y - h * .66 + 4], [x + w * k + 4.5, y - h * .66 + 4]], tc, .9); }
  curvedRoof(x, y - h, w * 1.22, w * .34, o.roof);
  if (o.lanterns !== false) { lantern(x - w * .46, y - h + 11, .8); lantern(x + w * .46, y - h + 11, .8); }
}
function teahouse(x, y) { // two storeys with a balcony
  eastHouse(x, y, 46, 26, { roof: '#4a3f5e', lanterns: false });
  g.fillStyle = grad(x - 15, 0, x + 15, 0, [[0, '#fbf0dc'], [1, '#d0aca4']]); g.fillRect(x - 15, y - 55, 30, 18); for (const k of [-10, 0, 10]) { g.fillStyle = '#ffd88c'; g.fillRect(x + k - 3.5, y - 51, 7, 9); line([[x + k, y - 51], [x + k, y - 42]], '#7a3f42', 1); }
  line([[x - 20, y - 43], [x + 20, y - 43]], '#a8434a', 1.8); for (let k = -20; k <= 20; k += 5) line([[x + k, y - 43], [x + k, y - 37]], '#a8434a', 1);
  curvedRoof(x, y - 55, 46, 17, '#3f4666'); lantern(x - 25, y - 24, .9); lantern(x + 25, y - 24, .9);
}
function longHall(x, y, w) { // low hall with moon door and two ridges
  shadow(x, y, w * .6, w * .07); rr(x - w / 2 - 3, y - 6, w + 6, 6, 1, '#8c8499');
  g.fillStyle = grad(x - w / 2, 0, x + w / 2, 0, [[0, '#fffaf0'], [1, '#d4c4bc']]); g.fillRect(x - w / 2, y - 25, w, 19);
  ell(x, y - 15, 9, 9, '#7a3f42'); ell(x, y - 15, 7, 7, '#ffcd78'); line([[x, y - 22], [x, y - 8]], '#7a3f42', 1.2);
  for (const k of [-.36, -.23, .23, .36]) { g.fillStyle = '#5c4050'; g.fillRect(x + w * k - 3, y - 20, 6, 8); line([[x + w * k, y - 20], [x + w * k, y - 12]], '#ffd88c', 1.2); }
  curvedRoof(x, y - 25, w * 1.08, 15, '#35566a'); curvedRoof(x, y - 40, w * .5, 10, '#35566a');
}
function stiltHouse(x, y) { for (const k of [-20, -7, 7, 20]) line([[x + k, y], [x + k, y + 13]], '#6b4650', 3); line([[x - 26, y + 14], [x + 26, y + 14]], '#d8f4f0', 1.4, .8); rr(x - 28, y - 3, 56, 5, 1, '#96604a'); eastHouse(x, y - 3, 40, 22, { roof: '#6a4a58' }); }
function shop(x, y) { eastHouse(x, y, 36, 24, { roof: '#4a5670', lanterns: false }); for (let i = 0; i < 6; i++) P(`M ${x - 21 + i * 7} ${y - 19} l 7 0 l 1 7 q -4 4 -8 0 Z`, i % 2 ? '#fbeed4' : '#c8494f'); for (let i = 0; i < 4; i++) ell(x - 12 + i * 8, y - 5, 3.4, 3.4, pick(['#ffb35c', '#e8667a', '#86a84c', '#e8d060'])); person(x + 25, y, .8, '#3f6a9a'); }
function pagoda(x, y, s) {
  shadow(x, y, 46 * s, 6 * s, .3);
  P(`M ${x - 36 * s} ${y} L ${x - 31 * s} ${y - 10 * s} L ${x + 31 * s} ${y - 10 * s} L ${x + 36 * s} ${y} Z`, '#948a9e'); for (let i = -28; i < 30; i += 9) line([[x + i * s, y - 9 * s], [x + i * s, y - 1]], '#6f6684', 1);
  let base = y - 10 * s;
  for (let i = 0; i < 4; i++) {
    const w = (48 - i * 7) * s, h = (22 - i * 2) * s;
    g.fillStyle = grad(x - w / 2, 0, x + w / 2, 0, [[0, '#f8e6cc'], [1, '#c49c98']]); g.fillRect(x - w / 2, base - h, w, h);
    for (const k of [-.48, -.18, .18, .48]) line([[x + w * k, base], [x + w * k, base - h]], '#a8434a', 2.4 * s);
    g.fillStyle = '#ffcd78'; g.fillRect(x - w * .11, base - h * .72, w * .22, h * .72); for (const k of [-.33, .33]) g.fillRect(x + w * k - 3 * s, base - h * .66, 6 * s, 7 * s);
    if (i) { line([[x - w * .65, base - 7 * s], [x + w * .65, base - 7 * s]], '#a8434a', 1.6); for (let k = -.6; k <= .61; k += .2) line([[x + w * k, base - 7 * s], [x + w * k, base]], '#a8434a', 1); }
    curvedRoof(x, base - h, w * 1.62, 13 * s); base -= h + 12 * s;
    if (i < 2) { lantern(x - w * .78, base + 18 * s, .75 * s); lantern(x + w * .78, base + 18 * s, .75 * s); }
  }
  line([[x, base], [x, base - 26 * s]], '#c9963f', 2.4 * s); for (let k = 5; k < 22; k += 5) ell(x, base - k * s, (6 - k * .18) * s, 1.6 * s, '#e3b556'); ell(x, base - 27 * s, 2.6 * s, 3.4 * s, '#ffd980');
}
function blossom(x, y, s, col = '#f0a3b8') {
  shadow(x, y, 15 * s, 3.5 * s);
  S(`M ${x} ${y} C ${x - 3 * s} ${y - 10 * s} ${x + 5 * s} ${y - 14 * s} ${x} ${y - 24 * s} M ${x} ${y - 14 * s} Q ${x - 8 * s} ${y - 17 * s} ${x - 12 * s} ${y - 26 * s} M ${x + 1 * s} ${y - 17 * s} Q ${x + 9 * s} ${y - 19 * s} ${x + 13 * s} ${y - 27 * s}`, '#6d4450', 3.2 * s);
  blob(x - 11 * s, y - 27 * s, 10 * s, shade(col, -.08), false); blob(x + 12 * s, y - 28 * s, 10 * s, col, false); blob(x, y - 34 * s, 12.5 * s, shade(col, .1), false);
  for (let i = 0; i < 55; i++) { const a = R(TAU), d = Math.sqrt(R()), px = x + Math.cos(a) * d * 21 * s, py = y - 31 * s + Math.sin(a) * d * 12 * s; ell(px, py, 1.8 * s, 1.6 * s, pick(['#ffd9e2', '#ffeef0', '#d9748f', '#fbc0ce'])); }
  for (let i = 0; i < 5; i++) ell(x + R(-24, 28) * s, y + R(-6, 3), 2, 1.1, '#f7bccb', R(3));
}
function terraces() {
  // contour walls stepping down the west flank; each holds a water mirror
  const L = [[[388, 646], [424, 624], [452, 612], [486, 618], [506, 610]], [[380, 668], [418, 646], [456, 634], [498, 642], [528, 630]], [[386, 692], [424, 668], [466, 658], [508, 668], [544, 652]], [[400, 716], [440, 692], [482, 682], [522, 694], [548, 678]], [[420, 740], [456, 718], [496, 708], [526, 718], [540, 706]]];
  for (let i = 0; i < L.length - 1; i++) {
    const a = spline(L[i]), b = spline(L[i + 1]).reverse(), sh = [...a, ...b];
    poly(sh, grad(380, 0, 540, 0, [[0, '#d8ecd4'], [.5, mix('#a8d4c4', '#6aa4a8', i / 4)], [1, '#8cc0b4']]));
    clip(() => path(sh), () => { line(a.map(p => [p[0], p[1] + 5]), '#4f7c68', 6, .45); for (let k = 3; k < a.length - 3; k += 3) { const [x, y] = a[k]; for (let r = 0; r < 2; r++) { const px = x + R(-5, 5), py = y + 10 + r * 7 + R(-1, 1); line([[px, py], [px - 2, py - 4]], '#4f8a4c', 1.1); line([[px, py], [px + 2, py - 4]], '#80b05a', 1.1); } } line([[a[12][0], a[12][1] + 14], [a[22][0], a[22][1] + 12]], '#ffffff', 1.4, .8); });
  }
  for (const l of L) { const a = spline(l); line(a.map(p => [p[0], p[1] + 3]), '#6c5a40', 4.5, .8); line(a, '#9cbc5c', 4.5); line(a.map(p => [p[0], p[1] - 1.5]), '#d4e488', 1.4); }
  person(470, 668, .8, '#4d6c9a'); P('M 463 655 L 470 649 L 477 655 Z', '#e8c070');
}
function northPass() {
  reseed(17); haze('#f0dcb0', .04);
  const f = ridge([[372, 700], [430, 590], [490, 494], [545, 470], [610, 492], [690, 522], [780, 580], [860, 700]]);
  const pts = f.pts(); poly([...pts, [f.x1, 900], [f.x0, 900]], grad(380, 0, 760, 0, [[0, '#eef2ff'], [.3, '#c4d0e4'], [.48, '#7f9a82'], [1, '#86a764']]));
  line(pts, '#ffffff', 2.4, .6);
  clip(() => path([...pts, [f.x1, 900], [f.x0, 900]]), () => { for (const [d, col] of [[34, 'rgba(70,90,140,.18)'], [74, 'rgba(50,80,100,.16)'], [118, 'rgba(40,80,70,.18)']]) { g.beginPath(); g.moveTo(380, f(380) + d); for (let x = 380; x <= 860; x += 12) g.lineTo(x, f(x) + d + Math.sin(x / 23 + d) * 9); g.lineTo(860, 900); g.lineTo(380, 900); fill(col); } });
  for (let i = 0; i < 420; i++) { const x = R(400, 760), y = f(x) + R(6, 150); line([[x, y], [x + R(-2, 2), y - 5]], x < 520 ? '#8f9cc0' : x < 600 ? '#6f8a80' : '#4f7a50', 1.3, .6); }
  for (let i = 0; i < 34; i++) { const x = 440 + i * 8.5 + R(-5, 5), y = f(x) + R(4, 70); spruce(x, y, R(18, 34), x < 590, x < 560 ? '#3f6272' : '#3f7058'); }
  for (let i = 0; i < 70; i++) { const x = R(400, 570), y = f(x) + R(8, 90) * (1 - (x - 400) / 260), l = R(8, 22) * (1 - (x - 400) / 300); line([[x, y], [x + l * .5, y - 2], [x + l, y + 1]], '#f4f6ff', R(1.5, 3.5), .85); }
  rock(470, f(470) + 40, 1.6); rock(500, f(500) + 80, 1.1, '#b7b4c8'); rock(596, f(596) + 30, 1.3); rock(568, f(568) + 16, .9);
}
function lanternValley() {
  reseed(7); haze('#f0dcb0', .1);
  const f = ridge([[330, 668], [410, 590], [500, 540], [575, 556], [660, 530], [742, 478], [830, 492], [900, 548], [990, 610], [1060, 660]]);
  land(f, 900, '#a9c46c', '#4f805c', 190);
  flecks(f, 390, 990, 8, 150, 700, '#d2dc80', 5, .45); flecks(f, 390, 990, 20, 170, 400, '#3f6d54', 5, .45);
  // grove behind the village
  for (const [x, d, s] of [[470, 14, 1], [492, 18, .8], [868, 10, 1.1], [894, 22, .85], [848, 0, .7], [928, 16, .9]]) tree(x, f(x) + d, s, '#557f5c');
  for (const [x, d, h] of [[514, 8, 38], [528, 18, 30], [794, 2, 40], [955, 14, 34]]) cypress(x, f(x) + d, h);
  pagoda(728, 556, .98);
  eastHouse(590, 572, 34, 21, { roof: '#4a3f5e' }); longHall(548, 594, 72); teahouse(822, 560); eastHouse(882, 594, 40, 25, { roof: '#35566a' }); eastHouse(652, 604, 32, 20, { roof: '#35566a', lanterns: false }); shop(624, 610);
  blossom(512, 601, .95); blossom(664, 556, .75, '#f6b7c2'); blossom(788, 566, 1.05); blossom(930, 604, .85, '#f6b7c2');
  terraces();
  // canal
  river([[808, 574], [786, 596], [794, 616], [744, 630], [680, 634], [622, 646], [578, 662], [566, 690], [584, 720], [566, 752]], 10, 48);
  for (const [x, y, k] of [[794, 572, 1.2], [822, 576, 1], [808, 566, .9]]) rock(x, y, k, '#8f8a9c'); tree(786, 570, .6, '#557f5c'); blossom(838, 578, .55);
  // reflections under the bridge
  for (const [dx, dy] of [[-30, 12], [-6, 6], [18, 10]]) line([[708 + dx, 654 + dy], [708 + dx + 16, 653 + dy]], '#c4606c', 2.6, .45);
  // arched bridge
  P('M 660 656 Q 708 596 756 640 L 756 652 Q 744 652 737 653 Q 708 620 680 662 Z', grad(0, 615, 0, 660, [[0, '#d9707a'], [1, '#8c3c50']]));
  S('M 660 656 Q 708 596 756 640', '#f2b9a0', 2.4); S('M 660 642 Q 708 582 756 626', '#a8434a', 2.6); for (let t = 0; t <= 1.001; t += .125) { const x = 660 + 96 * t, y = (1 - t) ** 2 * 656 + 2 * t * (1 - t) * 596 + t * t * 640; line([[x, y], [x, y - 15]], '#a8434a', 2); ell(x, y - 16, 1.8, 1.8, '#e3b556'); }
  person(696, 628, .9, '#4d6c9a'); person(718, 624, .85, '#c96a8a');
  // sampan
  P('M 590 674 Q 610 686 640 672 L 634 670 Q 612 676 596 672 Z', '#6b4650'); P('M 606 673 Q 614 658 626 671 Z', '#d9a85c'); person(634, 672, .7, '#5d8a6a'); line([[638, 662], [650, 678]], '#6b4650', 1.2);
  eastHouse(824, 640, 52, 30, { roof: '#3f4666' }); eastHouse(862, 636, 28, 19, { roof: '#6a4a58', lanterns: false }); stiltHouse(596, 640); eastHouse(520, 640, 30, 19, { roof: '#4a3f5e', lanterns: false });
  blossom(884, 656, 1.15); blossom(790, 668, .8); blossom(394, 652, .9, '#f6b7c2');
  lanternString(846, 604, 874, 622, 1); lanternString(574, 560, 602, 552, 1);
  lanternString(762, 640, 798, 612, 2); lanternString(850, 616, 922, 646, 4);
  for (const [x, y, h] of [[762, 640, 1], [922, 672, 26]]) { line([[x, y + (h > 1 ? 0 : 22)], [x, y - (h > 1 ? 26 : 0)]], '#5a3a44', 2.2); ell(x, y - (h > 1 ? 27 : 1), 2, 2, '#e3b556'); }
  for (const [x, y] of [[760, 682], [852, 668], [680, 690]]) { line([[x, y], [x, y - 20]], '#5a3a44', 2); lantern(x, y - 20, 1); }
  person(770, 668, .9, '#c0525a'); person(850, 690, .8, '#d69a48');
}
// ---------- Palm Oasis ----------
function palm(x, y, h, lean) {
  shadow(x, y, h * .2, 3);
  const tx = x + lean, ty = y - h;
  g.beginPath(); g.moveTo(x - 4, y); g.quadraticCurveTo(x + lean * .1 - 2, y - h * .55, tx - 2, ty); g.lineTo(tx + 2.5, ty); g.quadraticCurveTo(x + lean * .1 + 4, y - h * .55, x + 4, y); fill('#9a6b4c');
  for (let t = .06; t < .95; t += .075) { const px = x + (2 * (1 - t) * t * lean * .1 + t * t * lean), py = y - h * t; line([[px - 3.6 + t, py], [px + 3.6 - t, py - 2]], '#6c4740', 1.3); }
  const frond = (ang, len, col) => { const ex = tx + Math.cos(ang) * len, ey = ty + Math.sin(ang) * len * .55 + len * .3, mx = tx + Math.cos(ang) * len * .55, my = ty + Math.sin(ang) * len * .7 - len * .22;
    const q = t => [(1 - t) ** 2 * tx + 2 * t * (1 - t) * mx + t * t * ex, (1 - t) ** 2 * ty + 2 * t * (1 - t) * my + t * t * ey];
    for (let t = .08; t < .98; t += .065) { const [a, b] = q(t), [c, d] = q(t + .05), dx = c - a, dy = d - b, n = Math.hypot(dx, dy) || 1, l = len * .24 * Math.sin(t * 2.8 + .25); for (const s of [-1, 1]) line([[a, b], [a + dx / n * l * .8 - s * dy / n * l * .55, b + dy / n * l * .8 + s * dx / n * l * .55 + l * .2]], s < 0 ? shade(col, .15) : shade(col, -.15), 2); }
    g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(mx, my, ex, ey); stroke('#c4cc6a', 1.3); };
  const L = h * .46;
  for (const [a, k, c] of [[-2.7, 1, '#3f7a54'], [-.45, 1, '#3f7a54'], [-1.9, .75, '#4f8c56'], [-1.15, .8, '#4f8c56'], [3.0, .95, '#5f9c58'], [.15, .95, '#4f8c56'], [-2.25, .9, '#6fa85a'], [-.85, .9, '#5f9c58']]) frond(a + R(-.12, .12), L * k * R(.9, 1.1), c);
  for (const [a, b] of [[-3, 3], [3, 4], [0, 6]]) ell(tx + a, ty + b, 3, 3.3, '#b86a38');
}
function mud(x, y, w, h, o = {}) {
  w *= 1.12; h *= 1.12; const col = o.col ?? '#fbe6c2'; shadow(x + w * .1, y, w * .7, w * .1, .42);
  const L = x - w / 2, Rr = x + w / 2;
  P(`M ${L} ${y} L ${L + 2} ${y - h + 3} Q ${L + 2} ${y - h} ${L + 6} ${y - h} L ${Rr - 6} ${y - h} Q ${Rr - 2} ${y - h} ${Rr - 2} ${y - h + 3} L ${Rr} ${y} Z`, grad(L, 0, Rr, 0, [[0, shade(col, .2)], [.68, col], [.7, shade(col, -.34)], [1, shade(col, -.44)]]));
  line([[L + 4, y - h], [Rr - 5, y - h]], '#fff6e0', 2); line([[L, y - 1], [Rr, y - 1]], '#9a5c4c', 2.4);
  for (let i = L + 3; i < Rr - 6; i += 10) rr(i, y - h - 4, 6, 6, [3, 3, 0, 0], shade(col, i < x + w * .2 ? .12 : -.18));
  line([[L + 3, y - h + 7], [Rr - 3, y - h + 7]], shade(col, -.2), 1.2); for (let i = L + 7; i < Rr - 5; i += 9) { ell(i, y - h + 11, 1.7, 1.7, '#7a4e44'); line([[i, y - h + 11], [i + 3, y - h + 15]], shade(col, -.2), 1); }
  const dw = Math.max(8, w * .2), dx = x + (o.dx ?? -.15) * w; g.beginPath(); g.roundRect(dx - dw / 2 - 2, y - dw * 1.7 - 2, dw + 4, dw * 1.7 + 2, [dw / 2 + 2, dw / 2 + 2, 0, 0]); fill(shade(col, .35)); g.beginPath(); g.roundRect(dx - dw / 2, y - dw * 1.7, dw, dw * 1.7, [dw / 2, dw / 2, 0, 0]); fill(o.door ?? '#3f8a8e'); line([[dx, y - dw * 1.6], [dx, y - 1]], '#2c5e6c', 1);
  for (let yy = y - h * .62; yy > y - h + 14; yy -= 18) for (const k of [-.28, .24]) if (!(yy > y - dw * 1.9 && Math.abs(x + w * k - dx) < dw)) { g.beginPath(); g.roundRect(x + w * k - 3, yy - 4, 6, 9, [3, 3, 0, 0]); g.fillStyle = R() < .3 ? '#ffc968' : C('#5c3c4c'); g.fill(); line([[x + w * k - 4.5, yy + 6], [x + w * k + 4.5, yy + 6]], shade(col, .35), 1.6); }
  for (let i = 0; i < 16; i++) { const a = R(L + 3, Rr - 4), b = R(y - h + 14, y - 3); line([[a, b], [a + 4, b]], shade(col, -.14), 1); }
  if (o.awning) { const ax = dx - dw, ay = y - dw * 2.1; for (let i = 0; i < 5; i++) P(`M ${ax + i * dw * .4} ${ay} l ${dw * .4} 0 l 0 6 q ${-dw * .2} 4 ${-dw * .4} 0 Z`, i % 2 ? '#f6e3c4' : o.awning); }
  if (o.dome) { g.beginPath(); g.ellipse(x + w * .15, y - h - 1, w * .24, w * .22, 0, Math.PI, TAU); fill(grad(x - w * .1, 0, x + w * .4, 0, [[0, '#fff0d4'], [1, '#c99a84']])); line([[x + w * .15, y - h - w * .22], [x + w * .15, y - h - w * .22 - 7]], '#a8763f', 1.6); }
}
function camel(x, y, s, o = {}) {
  local(x, y, s, () => {
    const c = o.col ?? '#c58a54', dk = shade(c, -.25);
    shadow(0, 0, 25, 4, .25);
    const leg = (a, k, col) => S(`M ${a} -24 L ${a + k} -13 L ${a + k * .4} -1`, col, 3.6);
    leg(-13, -3, dk); leg(11, 3, dk);
    P('M -21 -28 C -22 -38 -14 -38 -10 -40 C -6 -54 6 -54 10 -40 C 15 -36 18 -37 21 -40 C 25 -46 24 -55 29 -58 C 33 -61 41 -59 42 -55 C 43 -52 39 -51 35 -52 C 31 -52 32 -46 31 -41 C 29 -30 22 -25 14 -24 C 4 -20 -8 -20 -15 -23 C -19 -23 -21 -25 -21 -28 Z', grad(0, -52, 0, -20, [[0, shade(c, .2)], [1, dk]]));
    S('M -20 -31 Q -27 -26 -25 -18', dk, 1.8); ell(-25, -17, 2, 3, '#6b4440');
    leg(-9, 2, c); leg(15, -2, c);
    P('M 29 -58 l -2 -5 l 5 3 Z', dk); ell(36, -56.5, 1.1, 1.1, '#3a2430'); S('M 40 -53 l 2 0', dk, 1);
    if (o.pack !== false) { P('M -11 -40 Q -2 -46 11 -39 L 12 -28 Q 0 -24 -12 -29 Z', '#b9484c'); S('M -11 -34 Q 0 -30 12 -33', '#f0c060', 2); for (let i = -9; i < 12; i += 5) line([[i, -27], [i, -23]], '#f0c060', 1); rr(-9, -48, 9, 8, 3, '#4f8a96'); }
  }, o.flip ?? 1);
}
function dune(f, c0, c1, ripple) {
  land(f, 920, c0, c1, 130, .7);
  const pts = f.pts(); clip(() => path([...pts, [f.x1, 900], [f.x0, 900]]), () => {
    for (let i = 8; i < 170; i += 11) { g.beginPath(); for (let x = f.x0; x <= f.x1; x += 8) { const y = f(x) + i + Math.sin(x / 31 + i) * 3; x === f.x0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.setLineDash([R(20, 50), R(14, 40)]); stroke(ripple, 1.1, .5); g.setLineDash([]); }
  });
}
function crest(pts) { const a = spline(pts, 8); poly([...a, ...a.map((p, i) => [p[0] + 14, p[1] + 34 * Math.sin(Math.PI * i / (a.length - 1))]).reverse()], 'rgba(176,112,76,.34)'); for (let i = 1; i < a.length; i++) line([a[i - 1], a[i]], '#fff4cc', .3 + 2.2 * Math.min(1, 2.2 * Math.sin(Math.PI * i / a.length)), .95); }
function windcatcher(x, y) { g.fillStyle = grad(x - 8, 0, x + 8, 0, [[0, '#fff0d0'], [1, '#c89878']]); g.fillRect(x - 8, y - 18, 16, 20); for (const k of [-4, 0, 4]) line([[x + k, y - 15], [x + k, y - 5]], '#6c4448', 2); rr(x - 10, y - 21, 20, 4, 2, '#e8c49c'); }
function stair(x, y, w, h) { for (let i = 0; i < 6; i++) { g.fillStyle = C(i % 2 ? '#e8c094' : '#dcac84'); g.fillRect(x + i * w / 6, y - h + i * h / 6, w / 6 + .5, h - i * h / 6); line([[x + i * w / 6, y - h + i * h / 6], [x + (i + 1) * w / 6, y - h + i * h / 6]], '#fff4d8', 1.4); } }
function palmOasis() {
  reseed(8); haze('#fce6c0', .18);
  const back = ridge([[1280, 640], [1370, 560], [1470, 500], [1560, 522], [1650, 512], [1720, 511], [1790, 507], [1860, 488], [1930, 500]]);
  dune(back, '#fbe2a8', '#e8bc80', '#fff6d0'); crest(back.pts().filter((p, i) => i % 6 === 0));
  P(`M 1470 500 Q 1500 520 1488 540 Q 1520 560 1500 590 L 1570 570 Q 1560 520 1470 500 Z`, 'rgba(160,80,90,.22)'); P(`M 1830 501 Q 1850 515 1840 530 Q 1870 545 1860 580 L 1930 575 L 1930 500 Z`, 'rgba(160,80,90,.22)');
  // camel caravan on the far crest
  for (const [x, s] of [[1755, .42], [1783, .46], [1811, .42]]) camel(x, back(x) + 3, s, { flip: -1 }); person(1733, back(1733) + 2, .7, '#3f6a9a');
  haze('#fce6c0', .02);
  const f = ridge([[1300, 690], [1390, 614], [1480, 578], [1600, 566], [1720, 578], [1840, 558], [1930, 566]]);
  dune(f, '#fadc9c', '#e4b074', '#c08c60');
  crest([[1330, 668], [1420, 634], [1470, 640], [1530, 612]]); crest([[1760, 610], [1830, 584], [1880, 596], [1930, 578]]); crest([[1350, 706], [1430, 684], [1500, 704]]);
  // back of the pool
  mud(1530, 590, 34, 30, { col: '#fff4dc' }); mud(1558, 598, 28, 20, { col: '#eab892', dx: 0 });
  mud(1610, 584, 26, 70, { dx: 0, col: '#f4d4ac' }); windcatcher(1622, 514);
  mud(1664, 590, 48, 30, { dome: true }); mud(1700, 598, 30, 22, { col: '#eab892' });
  mud(1762, 588, 34, 46, { col: '#fff4dc', awning: '#3f8a8e' }); stair(1780, 588, 24, 30);
  palm(1484, 606, 76, -12); palm(1644, 588, 73, 10); palm(1876, 592, 82, 8);
  // sides
  mud(1478, 648, 50, 30, { col: '#eab892', awning: '#c0525a', dx: .1 }); mud(1504, 660, 24, 22, { col: '#fff4dc', dome: true, dx: 0 });
  mud(1830, 634, 58, 34, { dx: .18 }); mud(1812, 612, 30, 30, { col: '#fff0d4' }); windcatcher(1806, 576);
  // pool
  const pool = 'M 1530 644 C 1536 612 1600 608 1650 614 C 1714 596 1786 622 1770 650 C 1780 684 1718 694 1664 686 C 1606 700 1520 682 1530 644 Z';
  S(pool, '#96b060', 18, .95); P(pool, grad(0, 610, 0, 694, [[0, '#2e909c'], [1, '#8ce4d0']])); S(pool, '#fff4d0', 3);
  for (let i = 0; i < 34; i++) { const x = R(1552, 1738), y = R(628, 678); line([[x, y], [x + R(5, 18), y]], '#e4fff4', 1.2, .7); }
  for (const [x, h] of [[1600, 30], [1716, 24]]) for (let k = 0; k < 5; k++) line([[x - 10 + R(-4, 4), 620 + k * 5], [x + 10 + R(-4, 4), 620 + k * 5]], '#1f6c74', 2, .5 - k * .08);
  for (let i = 0; i < 60; i++) { const a = R(TAU), x = 1650 + Math.cos(a) * R(124, 138), y = 649 + Math.sin(a) * R(40, 50); if (y < 696) tuft(x, y, R(.7, 1.2), pick(['#5f8a48', '#86a84c', '#3f7a54'])); }
  palm(1522, 634, 68, -16); palm(1556, 608, 46, 6); palm(1794, 662, 72, 14); palm(1734, 601, 46, -6);
  mud(1426, 694, 42, 26, { col: '#fff4dc' }); 
  camel(1616, 716, .9); camel(1672, 720, .72, { pack: false, col: '#d8a268' }); person(1584, 716, 1.05, '#3f6a9a', { hair: '#f4ead8' });
  person(1794, 668, .9, '#c0525a'); person(1516, 682, .85, '#f4ead8'); person(1726, 602, .7, '#8c4a70');
  for (const [x, y] of [[1448, 700], [1459, 704], [1856, 640]]) { P(`M ${x - 5} ${y} q -3 -7 2 -11 l -1 -3 l 8 0 l -1 3 q 5 4 2 11 Z`, '#b8643f'); line([[x - 2, y - 8], [x - 2, y - 3]], '#e8a070', 1.4); }
}
// ---------- Hearthmoor ----------
function thatch(x, y, w, h, o = {}) {
  const rh = w * (o.rh ?? .55), T = y - h, col = o.col ?? '#e2ac4c';
  shadow(x, y, w * .68, w * .09, .26);
  g.fillStyle = grad(x - w / 2, 0, x + w / 2, 0, [[0, '#fbeacb'], [1, o.wall ?? '#cba58c']]); g.fillRect(x - w / 2, T, w, h);
  const tc = '#70474a'; line([[x - w / 2 + 1, y], [x - w / 2 + 1, T]], tc, 2.4); line([[x + w / 2 - 1, y], [x + w / 2 - 1, T]], tc, 2.4); line([[x - w * .14, y], [x - w * .14, T]], tc, 1.6); line([[x + w * .12, T], [x + w * .12, y]], tc, 1.6); line([[x + w * .13, T + 2], [x + w * .48, y - 3]], tc, 1.4); line([[x - w / 2, y - 2], [x + w / 2, y - 2]], '#8a7480', 3.5);
  g.beginPath(); g.roundRect(x - w * .11, y - h * .72, w * .2, h * .72, [6, 6, 0, 0]); fill('#5e3a46');
  for (const k of [-.33, .31]) { g.fillStyle = R() < .6 ? '#ffcd70' : C('#566090'); g.fillRect(x + w * k - 3.5, T + h * .3, 7, 7); line([[x + w * k, T + h * .3], [x + w * k, T + h * .3 + 7]], tc, 1); line([[x + w * k - 3.5, T + h * .3 + 3.5], [x + w * k + 3.5, T + h * .3 + 3.5]], tc, 1); }
  const d = `M ${x - w * .66} ${T + 6} Q ${x - w * .5} ${T - rh * .55} ${x - w * .3} ${T - rh * .92} Q ${x} ${T - rh * 1.12} ${x + w * .3} ${T - rh * .92} Q ${x + w * .5} ${T - rh * .55} ${x + w * .66} ${T + 6} Q ${x + w * .3} ${T + 1} ${x + w * .14} ${T + 3} Q ${x} ${T - 3} ${x - w * .2} ${T + 4} Q ${x - w * .45} ${T + 1} ${x - w * .66} ${T + 6} Z`;
  const p = P(d, grad(x - w * .5, T - rh, x + w * .5, T + 6, [[0, shade(col, .3)], [.55, col], [1, shade(col, -.34)]]));
  clip(p, () => { for (let i = 0; i < w * 2.6; i++) { const a = x + R(-.66, .66) * w, b = T + R(-1.05, .1) * rh; line([[a, b], [a + (a - x) * .1, b + R(5, 10)]], R() < .5 ? shade(col, .45) : shade(col, -.4), 1, .75); } for (const k of [.12, .55]) { g.beginPath(); g.moveTo(x - w * .66, T - rh * k + 6); g.quadraticCurveTo(x, T - rh * k - 6, x + w * .66, T - rh * k + 6); stroke(shade(col, -.4), 2, .7); } });
  S(`M ${x - w * .29} ${T - rh * .92} Q ${x} ${T - rh * 1.12} ${x + w * .29} ${T - rh * .92}`, '#a8702f', 4);
  for (let i = -2; i <= 2; i++) line([[x + i * w * .09 - 3, T - rh * 1.04 + i * i + 4], [x + i * w * .09 + 3, T - rh * .96 + i * i - 2]], '#70474a', 1);
  if (o.smoke) { g.fillStyle = C('#8a6a78'); g.fillRect(x + w * .2, T - rh * 1.15, 6, rh * .3); smoke(x + w * .23, T - rh * 1.25, .75); }
}
function stones(x, y, w, h, col) {
  g.fillStyle = grad(x, 0, x + w, 0, [[0, shade(col, .1)], [1, shade(col, -.3)]]); g.fillRect(x, y, w, h);
  for (let yy = y; yy < y + h - 1;) { const rh = Math.min(R(4.5, 8), y + h - yy); for (let xx = x - R(0, 8); xx < x + w;) { const bw = R(5, 13), a = Math.max(x, xx), b = Math.min(x + w, xx + bw); if (b - a > 2) rr(a + .5, yy + .5, b - a - 1, rh - 1.2, R(1.5, 3), shade(mix(col, pick(['#c8b89c', '#9c9cac', '#b4a494']), .5), R(-.1, .24) - (xx - x) / w * .24)); xx += bw; } yy += rh; }
}
function keep(x, y) {
  shadow(x + 6, y, 48, 7, .3);
  const col = '#b8aca4';
  const merlons = (a, b, top) => { for (let i = a; i < b - 3; i += 9) stones(i, top - 6, 5.5, 7, col); };
  const tower = (tx, ty, w, h) => { stones(tx, ty - h, w, h, col); g.fillStyle = C('#8a7a80'); g.fillRect(tx - 2.5, ty - h - 2, w + 5, 4); merlons(tx - 2, tx + w + 5, ty - h - 2); };
  stones(x + 18, y - 34, 40, 34, col); merlons(x + 18, x + 58, y - 34);
  tower(x - 24, y, 44, 80);
  g.fillStyle = 'rgba(50,60,90,.2)'; g.fillRect(x + 8, y - 80, 12, 80);
  tower(x - 36, y, 17, 104); tower(x + 16, y, 14, 62);
  const slit = (a, b) => rr(a - 2, b, 4, 11, [2, 2, 0, 0], '#453650');
  slit(x - 27.5, y - 86); slit(x - 27.5, y - 56); slit(x + 23, y - 46); slit(x + 44, y - 22);
  for (const a of [-10, 8]) { rr(x + a - 4, y - 62, 8, 12, [4, 4, 0, 0], '#453650'); g.fillStyle = '#ffcd70'; g.fillRect(x + a - 2.5, y - 58, 5, 7); }
  g.beginPath(); g.roundRect(x - 13, y - 31, 25, 31, [13, 13, 0, 0]); fill('#dcd0c4'); g.beginPath(); g.roundRect(x - 9.5, y - 27, 18, 27, [9, 9, 0, 0]); fill('#6d4448'); for (let i = -6; i < 8; i += 6) line([[x + i, y - 21], [x + i, y - 2]], '#4a2c38', 1.2);
  line([[x - 27.5, y - 112], [x - 27.5, y - 138]], '#5a3a44', 1.8); P(`M ${x - 27} ${y - 138} q 10 -4 18 1 q 5 3 10 -1 l -2 11 q -8 4 -14 0 q -7 -3 -12 0 Z`, '#c0525a');
  for (let i = 0; i < 30; i++) ell(x - 36 + R(0, 13), y - R(0, 34), R(1.8, 3), R(1.6, 2.6), pick(['#5f8a48', '#76a050', '#4a7448']));
}
// long barn, side on
function barn(x, y, w, col = '#d89c44') {
  const h = w * .22, T = y - h; shadow(x, y, w * .58, w * .06);
  g.fillStyle = grad(x - w / 2, 0, x + w / 2, 0, [[0, '#d8a878'], [1, '#9c6c5c']]); g.fillRect(x - w / 2, T, w, h);
  for (let i = -w / 2; i <= w / 2; i += 7) line([[x + i, T], [x + i, y]], '#70474a', 1.2);
  rr(x - w * .1, y - h * .92, w * .2, h * .92, [3, 3, 0, 0], '#4e303c'); line([[x, y - h * .9], [x, y]], '#9c6c5c', 1.2);
  const p = P(`M ${x - w * .6} ${T + 5} Q ${x - w * .46} ${T - w * .24} ${x - w * .34} ${T - w * .29} Q ${x} ${T - w * .24} ${x + w * .36} ${T - w * .3} Q ${x + w * .5} ${T - w * .2} ${x + w * .6} ${T + 5} Q ${x} ${T - 4} ${x - w * .6} ${T + 5} Z`, grad(0, T - w * .3, 0, T + 5, [[0, shade(col, .28)], [1, shade(col, -.2)]]));
  clip(p, () => { for (let i = 0; i < w * 2.6; i++) { const a = x + R(-.6, .6) * w, b = T + R(-.32, .02) * w; line([[a, b], [a + (a - x) * .06, b + R(4, 9)]], R() < .5 ? shade(col, .45) : shade(col, -.38), 1, .75); } });
  S(`M ${x - w * .34} ${T - w * .29} Q ${x} ${T - w * .24} ${x + w * .36} ${T - w * .3}`, '#a8702f', 3.4);
}
// round wattle hut with conical thatch
function roundHut(x, y, r) {
  shadow(x, y, r * 1.25, r * .2); g.fillStyle = grad(x - r, 0, x + r, 0, [[0, '#f0d4a8'], [1, '#a87860']]); g.beginPath(); g.roundRect(x - r, y - r * .9, r * 2, r * .9, [0, 0, r * .4, r * .4]); g.fill();
  for (let i = -r + 3; i < r; i += 5) line([[x + i, y - r * .85], [x + i, y - 3]], '#8a5c48', 1, .6);
  rr(x - r * .24, y - r * .72, r * .48, r * .72, [r * .24, r * .24, 0, 0], '#4e303c');
  const p = P(`M ${x - r * 1.35} ${y - r * .72} Q ${x - r * .5} ${y - r * 1.5} ${x} ${y - r * 2.45} Q ${x + r * .5} ${y - r * 1.5} ${x + r * 1.35} ${y - r * .72} Q ${x} ${y - r * 1.05} ${x - r * 1.35} ${y - r * .72} Z`, grad(x - r, 0, x + r, 0, [[0, '#fcd880'], [.55, '#dca44c'], [1, '#8c5c34']]));
  clip(p, () => { for (let i = 0; i < r * 7; i++) { const t = R(), a = x + R(-1.3, 1.3) * r * t, b = y - r * 2.4 + t * r * 1.6; line([[a, b], [a + (a - x) * .12, b + 6]], R() < .5 ? '#ffe8a0' : '#7c5030', 1, .7); } });
  line([[x, y - r * 2.4], [x, y - r * 2.75]], '#70474a', 2);
}
function sheep(x, y, s, flip = 1) { local(x, y, s, () => { shadow(0, 0, 11, 2.4, .22); for (const a of [-6, -2, 4, 8]) line([[a, -6], [a, 0]], '#4a3a4c', 2); for (const [a, b, r] of [[-6, -10, 5.5], [-1, -13, 6], [5, -12, 5.6], [7, -8, 4.6], [-3, -8, 6], [3, -8, 6], [-9, -8, 3.6]]) ell(a, b, r, r * .92, '#f6eee0'); for (const [a, b] of [[-5, -11], [1, -14], [3, -9], [-2, -7]]) { g.beginPath(); g.arc(a, b, 2.2, .2, 2.6); stroke('#cdbfc0', 1); } ell(12, -13, 3.8, 4.8, '#4a3a4c', -.5); ell(8.6, -16, 3, 1.4, '#4a3a4c', -.3); ell(13, -14.4, .7, .7, '#fff'); ell(9, -17, 3.4, 2.6, '#f6eee0'); }, flip); }
function wattle(pts) { for (let k = 0; k < pts.length - 1; k++) { const [a, b] = pts[k], [c, d] = pts[k + 1], n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / 12)); for (let r = 0; r < 3; r++) { g.beginPath(); g.moveTo(a, b - 3 - r * 4); for (let i = 1; i <= n; i++) g.quadraticCurveTo(a + (c - a) * (i - .5) / n, b + (d - b) * (i - .5) / n - 3 - r * 4 + ((i + r) % 2 ? 3 : -3), a + (c - a) * i / n, b + (d - b) * i / n - 3 - r * 4); stroke(r % 2 ? '#a87650' : '#86593f', 1.8); } for (let i = 0; i <= n; i++) line([[a + (c - a) * i / n, b + (d - b) * i / n + 1], [a + (c - a) * i / n, b + (d - b) * i / n - 15]], '#66433c', 2.2); } }
function strip(quad, col, furrow) {
  poly(quad, col); clip(() => path(quad), () => { const [a, b, c, d] = quad; for (let i = 0; i <= 14; i++) { const t = i / 14, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], q = [d[0] + (c[0] - d[0]) * t, d[1] + (c[1] - d[1]) * t]; line([p, q], furrow, 1.6, .8); const n = 12; for (let k = 0; k < n; k++) { const u = (k + R()) / n, x = p[0] + (q[0] - p[0]) * u + 3, y = p[1] + (q[1] - p[1]) * u; line([[x, y], [x + 1.5, y - 4]], shade(col, .45), 1.1, .8); } } });
  line([...quad, quad[0]], '#7c8a48', 2, .8);
}
function sheaf(x, y) { shadow(x, y, 7, 2); P(`M ${x - 7} ${y} L ${x - 2} ${y - 9} L ${x - 6} ${y - 15} Q ${x} ${y - 20} ${x + 6} ${y - 15} L ${x + 2} ${y - 9} L ${x + 7} ${y} Z`, '#e8b450'); for (let i = -4; i <= 4; i += 2) line([[x + i * .4, y - 9], [x + i * 1.3, y - 17]], '#a8702f', 1); line([[x - 3, y - 9], [x + 3, y - 9]], '#8a5030', 2); }
function hearthmoor() {
  reseed(9); haze('#f4d0b0', .03);
  const f = ridge([[850, 800], [930, 668], [1000, 604], [1080, 566], [1170, 552], [1260, 580], [1340, 634], [1420, 700], [1520, 790]]);
  land(f, 900, '#c3cc68', '#6a9250', 220);
  flecks(f, 910, 1460, 8, 220, 900, '#e6e07c', 5, .5); flecks(f, 910, 1460, 20, 230, 500, '#4f7c48', 5, .5);
  for (const [x, d, s] of [[958, 18, 1.1], [982, 8, .85], [1330, 8, 1], [1356, 24, 1.15], [1386, 30, .8], [1056, 8, .9]]) tree(x, f(x) + d, s, pick(['#6d9a48', '#5f8a4a', '#a8a444']));
  keep(1186, 606);
  roundHut(1112, 604, 15);
  thatch(1062, 622, 40, 21, { col: '#d89c44' }); barn(1032, 650, 66); 
  thatch(1284, 612, 34, 20, { col: '#d89c44', rh: .7 }); thatch(1262, 640, 50, 26, { smoke: true }); thatch(1346, 670, 36, 20, { col: '#ecbc58' }); roundHut(1322, 684, 14);
  thatch(1002, 690, 44, 24, { smoke: true, col: '#ecbc58', rh: .68 }); thatch(1050, 676, 30, 17, { col: '#c89040' }); barn(1098, 700, 74, '#e2ac4c'); thatch(1262, 698, 54, 28, { col: '#d89c44' }); thatch(1294, 704, 30, 17, { col: '#ecbc58', rh: .7 });
  // green, well
  trail([[1176, 708], [1140, 714], [1112, 707], [1097, 703], [1072, 706], [1040, 704], [1014, 698], [1001, 691]], 8, 6);
  trail([[1176, 712], [1200, 718], [1226, 713], [1246, 706], [1264, 701], [1282, 708], [1297, 710], [1314, 702], [1322, 686]], 8, 5);
  trail([[1185.5, 608], [1191, 628], [1175, 652], [1184, 680], [1178, 706], [1162, 736], [1154, 760]], 8, 20);
  shadow(1226, 706, 15, 3); stones(1214, 692, 24, 14, '#b4a6ae'); line([[1216, 692], [1216, 672]], '#66433c', 2.4); line([[1236, 692], [1236, 672]], '#66433c', 2.4); P('M 1208 674 L 1226 662 L 1244 674 Z', '#b0563f'); line([[1226, 675], [1226, 688]], '#4a3040', 1); rr(1222, 686, 8, 6, 2, '#86593f');
  for (const [x, y, c] of [[1150, 670, '#c0525a'], [1206, 712, '#4d6c9a'], [1128, 710, '#7a6aa8'], [1246, 712, '#d69a48'], [1134, 736, '#5d8a6a']]) person(x, y, 1.05, c);
  // strip fields
  strip([[958, 716], [1024, 710], [1000, 786], [916, 788]], '#e9b94e', '#b9822f'); strip([[1032, 710], [1076, 712], [1066, 786], [1008, 786]], '#9bb052', '#687c38'); strip([[1084, 712], [1126, 720], [1136, 786], [1074, 786]], '#c98f52', '#8c5a38');
  sheaf(962, 728); sheaf(978, 732);
  // fold with sheep
  P('M 1224 728 L 1352 722 L 1382 768 L 1216 776 Z', 'rgba(230,224,120,.45)');
  wattle([[1224, 730], [1352, 724], [1382, 768]]);
  for (const [x, y, s, fl] of [[1250, 750, 1, 1], [1290, 743, .95, -1], [1330, 752, 1.05, 1], [1270, 766, 1.1, 1], [1352, 767, .85, -1], [1310, 768, .7, 1]]) sheep(x, y, s, fl);
  wattle([[1224, 730], [1216, 776], [1300, 778], [1382, 768]]);
  person(1204, 772, 1.05, '#86593f'); line([[1210, 772], [1214, 750]], '#66433c', 1.6); S('M 1214 750 q 1 -5 6 -2', '#66433c', 1.6);
  // haystack and cart
  P('M 1360 706 Q 1360 678 1376 672 Q 1394 678 1394 706 Z', '#e8b450'); for (let i = 0; i < 26; i++) { const a = R(1363, 1390), b = R(682, 702); line([[a, b], [a + R(-2, 2), b + 5]], '#a8702f', 1); }
  for (const [x, y] of [[906, 760], [1402, 748]]) tree(x, y, 1.05, '#6d9a48');
  flowers(1136, 792, 270, 26, 30, ['#fff4e0', '#f2a0b0', '#ffd75a']);
}
