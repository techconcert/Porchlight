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
function terraces(x, y, w, n, step) {
  for (let i = 0; i < n; i++) { const yy = y + i * step, ww = w * (.62 + i * .13), wob = i % 2 ? 6 : -5;
    P(`M ${x - ww / 2} ${yy + 5} Q ${x - ww * .2} ${yy - 6 + wob * .3} ${x + wob} ${yy - 1} Q ${x + ww * .3} ${yy - 7} ${x + ww / 2} ${yy + 6} Q ${x + ww * .2} ${yy + step * .9} ${x} ${yy + step * .72} Q ${x - ww * .3} ${yy + step * .9} ${x - ww / 2} ${yy + 5} Z`, '#8fb85c');
    P(`M ${x - ww * .43} ${yy + 5} Q ${x - ww * .2} ${yy - 2 + wob * .3} ${x + wob} ${yy + 2} Q ${x + ww * .25} ${yy - 2} ${x + ww * .43} ${yy + 6} Q ${x + ww * .15} ${yy + step * .62} ${x} ${yy + step * .5} Q ${x - ww * .25} ${yy + step * .65} ${x - ww * .43} ${yy + 5} Z`, grad(x - ww / 2, yy, x + ww / 2, yy + step, [[0, '#bfe0d6'], [1, '#5f9aa6']]));
    line([[x - ww * .22, yy + 5], [x - ww * .04, yy + 4]], '#f0fff8', 1.3, .7);
    for (let k = -ww * .36; k < ww * .38; k += 8) { const px = x + k, py = yy + step * .34 + R(-2, 2); line([[px, py], [px - 2, py - 4]], '#4f8a4c', 1.1); line([[px, py], [px + 2, py - 4]], '#6fa85a', 1.1); }
    S(`M ${x - ww / 2} ${yy + 5} Q ${x - ww * .3} ${yy + step * .9} ${x} ${yy + step * .72} Q ${x + ww * .2} ${yy + step * .9} ${x + ww / 2} ${yy + 6}`, '#5d8248', 3);
  }
}
function northPass() {
  reseed(17); haze('#d8c4d4', .06);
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
  reseed(7); haze('#e8c4c6', .14);
  const f = ridge([[330, 668], [410, 590], [500, 540], [575, 556], [660, 530], [742, 478], [830, 492], [900, 548], [990, 610], [1060, 660]]);
  land(f, 900, '#a9c46c', '#4f805c', 190);
  flecks(f, 390, 990, 8, 150, 700, '#d2dc80', 5, .45); flecks(f, 390, 990, 20, 170, 400, '#3f6d54', 5, .45);
  // grove behind the village
  for (const [x, d, s] of [[470, 14, 1], [492, 18, .8], [868, 10, 1.1], [894, 22, .85], [848, 0, .7], [928, 16, .9]]) tree(x, f(x) + d, s, '#557f5c');
  for (const [x, d, h] of [[514, 8, 38], [528, 18, 30], [794, 2, 40], [955, 14, 34]]) cypress(x, f(x) + d, h);
  pagoda(728, 556, .98);
  eastHouse(554, 590, 46, 27); eastHouse(618, 573, 40, 25, { roof: '#4a3f5e' }); eastHouse(822, 556, 44, 26); eastHouse(882, 594, 40, 25, { roof: '#35566a' }); eastHouse(650, 606, 34, 22, { roof: '#35566a', lanterns: false });
  blossom(512, 601, .95); blossom(664, 556, .75, '#f6b7c2'); blossom(788, 566, 1.05); blossom(930, 604, .85, '#f6b7c2');
  terraces(462, 612, 128, 4, 19);
  // canal
  const canal = 'M 802 574 C 770 596 800 612 760 624 C 700 640 640 628 588 652 C 556 668 570 690 548 720 L 612 720 C 614 690 612 672 650 660 C 720 640 790 652 806 620 C 814 604 794 592 816 576 Z';
  P(canal, grad(0, 574, 0, 710, [[0, '#d5e8e4'], [1, '#5a93aa']])); S(canal, '#8a8398', 2.4);
  for (let i = 0; i < 22; i++) { const t = R(), x = 800 - t * 215 + R(-8, 8), y = 590 + t * 100; line([[x, y], [x + R(6, 14), y - 1]], '#f4fffc', 1.2, .6); }
  for (const [x, y, k] of [[794, 572, 1.2], [822, 576, 1], [808, 566, .9]]) rock(x, y, k, '#8f8a9c'); tree(786, 570, .6, '#557f5c'); blossom(838, 578, .55);
  // arched bridge
  P('M 660 656 Q 708 596 756 640 L 756 652 Q 744 652 737 653 Q 708 620 680 662 Z', grad(0, 615, 0, 660, [[0, '#d9707a'], [1, '#8c3c50']]));
  S('M 660 656 Q 708 596 756 640', '#f2b9a0', 2.4); S('M 660 642 Q 708 582 756 626', '#a8434a', 2.6); for (let t = 0; t <= 1.001; t += .125) { const x = 660 + 96 * t, y = (1 - t) ** 2 * 656 + 2 * t * (1 - t) * 596 + t * t * 640; line([[x, y], [x, y - 15]], '#a8434a', 2); ell(x, y - 16, 1.8, 1.8, '#e3b556'); }
  person(696, 628, .9, '#4d6c9a'); person(718, 624, .85, '#c96a8a');
  // sampan
  P('M 590 674 Q 610 686 640 672 L 634 670 Q 612 676 596 672 Z', '#6b4650'); P('M 606 673 Q 614 658 626 671 Z', '#d9a85c'); person(634, 672, .7, '#5d8a6a'); line([[638, 662], [650, 678]], '#6b4650', 1.2);
  eastHouse(824, 640, 52, 30, { roof: '#3f4666' }); eastHouse(520, 646, 34, 21, { roof: '#4a3f5e', lanterns: false });
  blossom(884, 656, 1.15); blossom(790, 668, .8); blossom(394, 652, .9, '#f6b7c2');
  lanternString(846, 604, 874, 622, 1); lanternString(574, 560, 602, 552, 1);
  lanternString(762, 640, 798, 612, 2); lanternString(850, 616, 922, 646, 4);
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
function palmOasis() {
  reseed(8); haze('#f0c8b8', .2);
  const back = ridge([[1280, 640], [1370, 560], [1470, 500], [1560, 525], [1650, 488], [1750, 520], [1830, 478], [1930, 500]]);
  dune(back, '#f5cf94', '#d99a6c', '#fff0c8');
  P(`M 1470 500 Q 1500 520 1488 540 Q 1520 560 1500 590 L 1570 570 Q 1560 520 1470 500 Z`, 'rgba(160,80,90,.22)'); P(`M 1830 478 Q 1850 510 1840 530 Q 1870 545 1860 580 L 1930 575 L 1930 500 Z`, 'rgba(160,80,90,.22)');
  // camel caravan on the far crest
  for (const [x, s] of [[1712, .42], [1740, .46], [1768, .42]]) camel(x, back(x) + 2, s, { flip: -1 }); person(1690, back(1690) + 2, .7, '#3f6a9a');
  haze('#f0c8b8', .06);
  const f = ridge([[1300, 690], [1390, 614], [1480, 578], [1600, 566], [1720, 578], [1840, 558], [1930, 566]]);
  dune(f, '#f0bf7c', '#c9805a', '#a8664c');
  mud(1482, 590, 46, 40); mud(1536, 580, 40, 58, { col: '#eab186', dome: true }); mud(1590, 574, 52, 34, { col: '#fff0d4' }); mud(1668, 576, 44, 70, { dx: 0 }); mud(1718, 584, 50, 42, { col: '#eab186', dome: true }); mud(1780, 572, 40, 52, { col: '#fff0d4' }); mud(1838, 576, 56, 36, { col: '#eab186' });
  palm(1452, 602, 74, -12); palm(1632, 580, 88, 10); palm(1876, 586, 82, 8);
  mud(1500, 632, 56, 36, { col: '#fff0d4', awning: '#c0525a' }); mud(1796, 626, 60, 40, { awning: '#3f8a8e', dx: .15 });
  // pool
  P('M 1536 640 C 1540 612 1600 610 1640 616 C 1690 602 1756 618 1748 640 C 1754 664 1700 674 1652 668 C 1600 678 1530 668 1536 640 Z', '#8a9a54');
  const pool = 'M 1548 640 C 1552 620 1604 620 1642 625 C 1688 612 1742 624 1736 640 C 1740 657 1696 664 1650 659 C 1604 666 1544 660 1548 640 Z';
  P(pool, grad(0, 618, 0, 664, [[0, '#2e8f98'], [1, '#86dccc']])); S(pool, '#fff2c8', 2.6);
  for (let i = 0; i < 24; i++) { const x = R(1566, 1710), y = R(630, 654); line([[x, y], [x + R(5, 16), y]], '#e4fff4', 1.2, .7); }
  for (let i = 0; i < 46; i++) { const a = R(TAU), x = 1643 + Math.cos(a) * R(96, 110), y = 641 + Math.sin(a) * R(22, 30); tuft(x, y, R(.7, 1.2), pick(['#5f8a48', '#86a84c', '#3f7a54'])); }
  palm(1546, 632, 68, -16); palm(1574, 628, 50, 6); palm(1742, 640, 72, 14); palm(1722, 626, 48, -6);
  camel(1610, 690, .9); camel(1664, 696, .72, { pack: false, col: '#d8a268' }); person(1578, 692, 1.05, '#3f6a9a', { hair: '#f4ead8' });
  person(1760, 650, .9, '#c0525a'); person(1520, 648, .85, '#f4ead8'); person(1700, 598, .7, '#8c4a70');
  for (const [x, y] of [[1456, 634], [1466, 638], [1839, 640]]) { P(`M ${x - 5} ${y} q -3 -7 2 -11 l -1 -3 l 8 0 l -1 3 q 5 4 2 11 Z`, '#b8643f'); line([[x - 2, y - 8], [x - 2, y - 3]], '#e8a070', 1.4); }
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
function stones(x, y, w, h, col) { g.fillStyle = grad(x, 0, x + w, 0, [[0, shade(col, .24)], [1, shade(col, -.24)]]); g.fillRect(x, y, w, h); let row = 0; for (let yy = y; yy < y + h; yy += 7, row++) for (let xx = x - (row % 2) * 6; xx < x + w; xx += 12) { const a = Math.max(x, xx), b = Math.min(x + w, xx + R(9, 11)); if (b - a > 2) rr(a + .5, yy + .5, b - a - 1, 5.5, 2, shade(col, R(-.14, .2) - (xx - x) / w * .15)); } }
function keep(x, y) {
  shadow(x + 6, y, 62, 9, .3);
  const col = '#b4a6ae';
  const merlons = (a, b, top) => { for (let i = a; i < b - 4; i += 12) stones(i, top - 8, 7.5, 9, col); };
  const tower = (tx, w, h) => { stones(tx, y - h, w, h, col); g.fillStyle = C('#8a7a92'); g.fillRect(tx - 3, y - h - 2, w + 6, 5); merlons(tx - 2, tx + w + 6, y - h - 2); };
  tower(x - 36, 72, 98);
  g.fillStyle = 'rgba(70,45,90,.18)'; g.fillRect(x + 12, y - 98, 24, 98);
  tower(x - 52, 26, 118); tower(x + 30, 24, 84);
  const slit = (a, b) => { rr(a - 2.5, b, 5, 13, [2.5, 2.5, 0, 0], '#4a3552'); };
  slit(x - 39, y - 96); slit(x - 39, y - 60); slit(x + 42, y - 62);
  for (const a of [-12, 12]) { rr(x + a - 5, y - 76, 10, 15, [5, 5, 0, 0], '#4a3552'); g.fillStyle = '#ffcd70'; g.fillRect(x + a - 3, y - 71, 6, 9); }
  g.beginPath(); g.roundRect(x - 16, y - 40, 32, 40, [16, 16, 0, 0]); fill('#d9ccc8'); g.beginPath(); g.roundRect(x - 12, y - 35, 24, 35, [12, 12, 0, 0]); fill('#6d4450'); for (let i = -7; i < 10; i += 7) line([[x + i, y - 28], [x + i, y - 2]], '#4a2c40', 1.4); line([[x - 11, y - 14], [x + 11, y - 14]], '#3f3248', 2);
  line([[x - 39, y - 126], [x - 39, y - 158]], '#5a3a44', 2); P(`M ${x - 38} ${y - 158} q 12 -5 22 1 q 6 3 12 -1 l -2 13 q -10 5 -18 0 q -8 -4 -14 0 Z`, '#c0525a'); ell(x - 29, y - 151, 3, 3, '#f4cf6a');
  for (let i = 0; i < 30; i++) ell(x - 50 + R(0, 16), y - R(0, 34), R(2, 3.5), R(1.8, 3), pick(['#5f8a48', '#76a050', '#4a7448']));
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
  keep(1184, 632);
  thatch(1046, 634, 48, 24); thatch(1102, 610, 40, 22, { col: '#d89c44' }); thatch(1272, 628, 46, 25, { smoke: true }); thatch(1320, 670, 42, 22, { col: '#ecbc58' });
  thatch(1000, 680, 46, 24, { smoke: true, col: '#ecbc58' }); thatch(1076, 690, 58, 30); thatch(1270, 694, 54, 28, { col: '#d89c44' });
  // green, well
  P('M 1184 634 C 1200 660 1150 672 1166 700 C 1184 726 1130 744 1140 790 L 1168 790 C 1166 748 1212 728 1194 698 C 1182 676 1228 660 1198 634 Z', '#e9c890');
  S('M 1176 694 Q 1120 710 1046 690 M 1190 680 Q 1230 700 1330 684', '#e9c890', 6);
  shadow(1226, 706, 15, 3); stones(1214, 692, 24, 14, '#b4a6ae'); line([[1216, 692], [1216, 672]], '#66433c', 2.4); line([[1236, 692], [1236, 672]], '#66433c', 2.4); P('M 1208 674 L 1226 662 L 1244 674 Z', '#b0563f'); line([[1226, 675], [1226, 688]], '#4a3040', 1); rr(1222, 686, 8, 6, 2, '#86593f');
  for (const [x, y, c] of [[1150, 670, '#c0525a'], [1206, 712, '#4d6c9a'], [1128, 710, '#7a6aa8'], [1246, 712, '#d69a48'], [1158, 748, '#5d8a6a']]) person(x, y, 1.05, c);
  // strip fields
  strip([[958, 716], [1024, 710], [1000, 786], [916, 788]], '#e9b94e', '#b9822f'); strip([[1032, 710], [1076, 712], [1066, 786], [1008, 786]], '#9bb052', '#687c38'); strip([[1084, 712], [1126, 720], [1136, 786], [1074, 786]], '#c98f52', '#8c5a38');
  sheaf(976, 786); sheaf(995, 790); sheaf(940, 790);
  // fold with sheep
  P('M 1224 728 L 1352 720 L 1384 774 L 1218 786 Z', 'rgba(230,224,120,.45)');
  wattle([[1224, 730], [1352, 722], [1384, 772]]);
  for (const [x, y, s, fl] of [[1250, 752, 1, 1], [1290, 744, .95, -1], [1330, 756, 1.05, 1], [1270, 772, 1.1, 1], [1352, 772, .85, -1], [1310, 776, .7, 1]]) sheep(x, y, s, fl);
  wattle([[1224, 730], [1214, 784], [1300, 784]]); wattle([[1332, 782], [1384, 772]]);
  person(1316, 796, 1.1, '#86593f'); line([[1322, 796], [1328, 768]], '#66433c', 1.6);
  // haystack and cart
  P('M 1360 706 Q 1360 678 1376 672 Q 1394 678 1394 706 Z', '#e8b450'); for (let i = 0; i < 26; i++) { const a = R(1363, 1390), b = R(682, 702); line([[a, b], [a + R(-2, 2), b + 5]], '#a8702f', 1); }
  for (const [x, y] of [[906, 760], [1400, 746], [1196, 778]]) tree(x, y, 1.05, '#6d9a48');
  flowers(1136, 792, 270, 26, 30, ['#fff4e0', '#f2a0b0', '#ffd75a']);
}
