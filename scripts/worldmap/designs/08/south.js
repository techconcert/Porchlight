const SEA = 848;
const smooth = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const surf = x => 848 - 68 * smooth((x - 500) / 230) + 56 * smooth((x - 1262) / 130) + Math.sin(x / 37) * 2.6 + Math.sin(x / 13) * 1.1;
// ---------- Porchlight Bay ----------
function lighthouse(x, y) {
  shadow(x, y, 34, 5);
  const W = t => 21 - 8 * t, H = 128;
  for (let i = 0; i < 6; i++) { const a = i / 6, b = (i + 1) / 6; const c = i % 2 ? '#fbf1e2' : '#c8494f'; poly([[x - W(a), y - H * a], [x + W(a), y - H * a], [x + W(b), y - H * b], [x - W(b), y - H * b]], grad(x - 20, 0, x + 20, 0, [[0, shade(c, .2)], [.55, c], [1, shade(c, -.34)]])); }
  rr(x - 6, y - 17, 12, 17, [6, 6, 0, 0], '#5a3550'); for (const h of [46, 82]) { rr(x - 4, y - h - 9, 8, 11, [4, 4, 0, 0], '#fbf1e2'); rr(x - 2.5, y - h - 7, 5, 8, [2.5, 2.5, 0, 0], '#4a5688'); }
  rr(x - 19, y - H - 5, 38, 6, 2, '#4a3550'); for (let i = -17; i <= 17; i += 5.6) line([[x + i, y - H - 5], [x + i, y - H - 13]], '#4a3550', 1.2); line([[x - 18, y - H - 13], [x + 18, y - H - 13]], '#4a3550', 1.6);
  glow(x, y - H - 18, 80, '#ffe29a', .8); g.fillStyle = '#ffe9a0'; g.fillRect(x - 10, y - H - 26, 20, 21); for (const i of [-4, 4]) line([[x + i, y - H - 26], [x + i, y - H - 6]], '#8a5a50', 1.2);
  P(`M ${x - 15} ${y - H - 25} Q ${x - 9} ${y - H - 42} ${x} ${y - H - 43} Q ${x + 9} ${y - H - 42} ${x + 15} ${y - H - 25} Z`, '#c8494f'); line([[x, y - H - 43], [x, y - H - 52]], '#4a3550', 1.6); ell(x, y - H - 53, 2.2, 2.2, '#4a3550');
  g.save(); g.globalCompositeOperation = 'screen'; for (const [dx, dy] of [[210, -52], [-90, 4]]) { const gr = g.createLinearGradient(x, 0, x + dx, 0); gr.addColorStop(0, 'rgba(255,225,150,.45)'); gr.addColorStop(1, 'rgba(255,225,150,0)'); g.fillStyle = gr; path([[x, y - H - 19], [x + dx, y - H - 19 + dy - 17], [x + dx, y - H - 19 + dy + 19], [x, y - H - 13]]); g.fill(); } g.restore();
}
function sailboat(x, y, s, o = {}) { local(x, y, s, () => {
  line([[-30, 6], [30, 6]], '#e8fbff', 1.6, .6); line([[0, -2], [0, -58]], '#6b4650', 2.2);
  P('M 2 -55 Q 26 -30 26 -10 L 2 -10 Z', grad(2, 0, 26, 0, [[0, '#fffaf0'], [1, '#d9bdb8']])); P('M -2 -48 Q -12 -26 -24 -10 L -2 -10 Z', o.col ?? '#e8765f'); for (const h of [-22, -36]) line([[2, h], [2 + (58 + h) * .48, h + 1]], '#c9a8a8', .9);
  P('M -28 -8 L 30 -8 Q 24 6 12 6 L -14 6 Q -24 4 -28 -8 Z', o.hull ?? '#3f6a8a'); line([[-28, -8], [30, -8]], '#fbf1e2', 2.4); P('M 0 -58 L -13 -55 L 0 -52 Z', '#c8494f');
}, o.flip ?? 1); }
function rowboat(x, y, s, col) { local(x, y, s, () => { P('M -18 -5 L 19 -5 Q 14 5 6 5 L -8 5 Q -16 3 -18 -5 Z', col); line([[-18, -5], [19, -5]], '#fbf1e2', 2); line([[-4, -4], [-14, 6]], '#8a5a44', 1.4); }); }
function pier(x0, x1, y) { for (let x = x0 + 6; x < x1; x += 22) { line([[x, y], [x, SEA + 14]], '#5c3c44', 4.5); line([[x - 4, SEA + 2], [x + 4, SEA + 2]], '#d8f4f4', 1.4); } rr(x0, y - 5, x1 - x0, 7, 2, '#a8745a'); for (let x = x0 + 4; x < x1; x += 7) line([[x, y - 4], [x, y + 1]], '#6f4a44', 1); line([[x0, y - 5], [x1, y - 5]], '#e3b48a', 1.4); for (let x = x0 + 16; x < x1; x += 34) { line([[x, y - 5], [x, y - 16]], '#6b4650', 2.6); } }
function gull(x, y) { ell(x, y - 4, 5, 3.2, '#fdf8f0'); ell(x + 4, y - 7, 2.6, 2.4, '#fdf8f0'); P(`M ${x + 6} ${y - 7} l 5 1 l -5 1.6 Z`, '#eaa040'); P(`M ${x - 3} ${y - 5} l -8 -1 l 6 4 Z`, '#8d93ae'); line([[x, y - 1], [x, y + 3]], '#eaa040', 1); }
function bay() {
  reseed(10); haze('#000000', 0);
  const f = ridge([[-20, 690], [60, 682], [130, 700], [190, 668], [270, 632], [350, 650], [420, 700], [480, 772], [530, 826], [570, 880]]);
  { const main = g, off = document.createElement('canvas'); off.width = main.canvas.width; off.height = main.canvas.height; g = off.getContext('2d'); g.setTransform(main.getTransform());
    land(f, SEA + 4, '#9cbc5e', '#4c7c58', 180, 0); line(f.pts().filter(p => p[0] < 440), '#cfe08a', 2.2, .4);
    flecks(f, 0, 520, 6, 150, 500, '#cfd874', 5, .5); flecks(f, 0, 520, 20, 160, 300, '#3b684e', 5, .5);
    g.globalCompositeOperation = 'destination-out'; g.filter = `blur(${16 * main.getTransform().a}px)`; g.beginPath(); g.moveTo(446, 1000); g.lineTo(430, 790); g.lineTo(456, 756); g.lineTo(486, 736); g.lineTo(640, 690); g.lineTo(640, 1000); g.closePath(); g.fillStyle = '#000'; g.fill();
    g = main; main.save(); main.setTransform(1, 0, 0, 1, 0, 0); main.drawImage(off, 0, 0); main.restore(); }
  for (const [x, d, s] of [[182, 14, 1], [206, 4, 1.25], [372, 8, 1.2], [396, 26, .95], [334, 4, .8], [150, 24, .8]]) tree(x, f(x) + d, s, pick(['#578a54', '#6d9a48', '#4a7a58']));
  for (const [x, h] of [[232, 36], [246, 28], [356, 34]]) cypress(x, f(x) + 12, h);
  // paths
  S('M 318 685 C 318 702 290 700 296 716 C 304 732 330 736 280 752 C 240 772 300 780 300 810 M 280 752 Q 200 770 140 760', '#ecd2a2', 6);
  const W = (x, y, w, h, wall, roof, o = {}) => house(x, y, w, h, { wall, roof, boxes: R() < .5, ...o });
  W(268, 678, 40, 30, '#f6e3c4', '#c0604f', { smoke: true }); W(318, 686, 36, 36, '#9fc4c8', '#6a4a70'); W(226, 706, 42, 28, '#f2b98a', '#48728e', { gable: false, dormer: true });
  W(176, 728, 36, 34, '#e98d7f', '#584a70'); W(344, 728, 46, 30, '#f7d27a', '#a8505a', { gable: false }); W(396, 748, 38, 34, '#b9d0a0', '#b0604a', { timber: '#7a4a48' });
  W(236, 750, 34, 38, '#8fb0d8', '#c0604f'); 
  // quay wall
  const q = 'M -20 800 L 440 800 Q 470 802 478 822 L 484 ' + (SEA + 8) + ' L -20 ' + (SEA + 8) + ' Z'; P(q, '#a99aa8');
  clip(new Path2D(q), () => { let row = 0; for (let y = 812; y < SEA + 8; y += 11, row++) for (let x = -20 - (row % 2) * 10; x < 490; x += 22) rr(x + 1, y, R(18, 21), 9.5, 3, shade('#a99aa8', R(-.2, .2))); });
  rr(-20, 797, 466, 9, 4, '#e8d0b8');
  W(122, 798, 46, 38, '#f6e3c4', '#3f7a86', { timber: '#7a4a48' }); W(178, 798, 40, 46, '#f2a6a0', '#7b4a5e'); W(228, 798, 50, 34, '#f7d27a', '#48728e', { gable: false, dormer: true, smoke: true }); W(284, 798, 38, 42, '#a8cbd4', '#c0604f'); W(336, 798, 48, 32, '#fbeed4', '#b65562', { gable: false }); W(392, 798, 40, 40, '#e59a6c', '#584a70');
  // boathouse with a slipway door, and a round turret house
  { const x = 448, y = 752; shadow(x, y, 30, 4); g.fillStyle = grad(x - 24, 0, x + 24, 0, [[0, '#6fa8b0'], [1, '#3f7084']]); g.fillRect(x - 24, y - 20, 48, 20); for (let i = -20; i < 24; i += 5) line([[x + i, y - 19], [x + i, y - 1]], '#35586c', 1); rr(x - 11, y - 17, 22, 17, [11, 11, 0, 0], '#fbeed4'); rr(x - 8.5, y - 14.5, 17, 14.5, [8.5, 8.5, 0, 0], '#5a3550'); P(`M ${x - 9} ${y - 2} L ${x + 9} ${y - 2} L ${x + 4} ${y - 9} L ${x - 6} ${y - 7} Z`, '#c8494f'); P(`M ${x - 30} ${y - 19} Q ${x - 14} ${y - 36} ${x} ${y - 37} Q ${x + 14} ${y - 36} ${x + 30} ${y - 19} Z`, '#c0604f'); line([[x - 29, y - 20], [x + 29, y - 20]], '#fbeed4', 2.4); }
  { const x = 138, y = 694; shadow(x, y, 17, 3); g.fillStyle = grad(x - 13, 0, x + 13, 0, [[0, '#fff4dc'], [1, '#c8a898']]); g.fillRect(x - 13, y - 44, 26, 44); rr(x - 5, y - 13, 10, 13, [5, 5, 0, 0], '#4f7c90'); for (const h of [26, 37]) rr(x - 3.5, y - h - 4, 7, 9, [3.5, 3.5, 0, 0], '#55618c'); P(`M ${x - 17} ${y - 43} Q ${x - 5} ${y - 52} ${x} ${y - 72} Q ${x + 5} ${y - 52} ${x + 17} ${y - 43} Z`, '#48728e'); line([[x, y - 72], [x, y - 80]], '#4a3550', 1.4); P(`M ${x} ${y - 80} l 10 3 l -10 3 Z`, '#c8494f'); }
  // awning stall, barrels, lamps, folks
  for (let i = 0; i < 5; i++) P(`M ${414 + i * 7} 778 l 7 0 l 1 8 q -4 4 -8 0 Z`, i % 2 ? '#fbeed4' : '#c8494f'); line([[416, 786], [416, 798]], '#6b4650', 2); line([[447, 786], [447, 798]], '#6b4650', 2); for (let i = 0; i < 4; i++) ell(421 + i * 7, 793, 3, 3, pick(['#ffb35c', '#e8667a', '#86a84c']));
  for (const x of [150, 258, 364]) { line([[x, 798], [x, 772]], '#3f3250', 2.4); glow(x, 770, 18, '#ffc860', .8); ell(x, 770, 3.4, 4, '#ffe29a'); P(`M ${x - 5} 767 L ${x} 762 L ${x + 5} 767 Z`, '#3f3250'); }
  for (const x of [200, 209]) { rr(x - 4, 786, 9, 12, 3, '#96604a'); line([[x - 4, 790], [x + 5, 790]], '#4a3040', 1.2); }
  person(138, 799, 1.15, '#3f6a9a'); person(308, 800, 1.1, '#c8494f'); person(318, 800, .8, '#f0b050'); person(368, 800, 1.1, '#5d8a6a'); person(456, 802, 1.1, '#7a6aa8');
  // lighthouse headland
  P(`M -20 ${SEA + 8} L -20 728 Q 20 716 52 722 Q 96 728 104 770 Q 112 800 122 ${SEA + 8} Z`, grad(0, 720, 0, SEA, [[0, '#8d7f9a'], [1, '#5c5074']]));
  clip(new Path2D(`M -20 ${SEA + 8} L -20 728 Q 20 716 52 722 Q 96 728 104 770 Q 112 800 122 ${SEA + 8} Z`), () => {
    for (let k = 0; k < 11; k++) { const x = -14 + k * 13 + R(-4, 4), y = 736 + R(0, 26); poly([[x, y], [x + R(8, 16), y + R(6, 18)], [x + R(10, 18), SEA + 10], [x - R(2, 8), SEA + 10], [x - R(4, 9), y + R(20, 44)]], k % 2 ? 'rgba(190,172,200,.45)' : 'rgba(58,42,86,.35)'); line([[x, y], [x - R(3, 8), y + R(20, 44)], [x - R(2, 6), SEA]], '#c9b8d0', 1.3, .55); }
    for (let y = 764; y < SEA; y += 17) for (let x = -10; x < 110; x += R(18, 34)) line([[x, y + R(-4, 4)], [x + R(8, 18), y + R(-3, 5)]], '#3f3060', 1.4, .6);
  });
  for (const [a, b, s] of [[4, 846, 1.3], [34, 848, .8], [96, 846, 1.5], [118, 850, .8]]) rock(a, b, s, '#938aa6');
  P('M -20 734 Q 20 712 60 722 Q 96 732 100 756 Q 70 742 46 750 Q 14 738 -20 756 Z', '#86ac58');
  lighthouse(52, 730); tuft(20, 732, 1.4, '#557f48'); tuft(84, 736, 1.2, '#557f48'); gull(92, 742); gull(20, 795);
  pier(446, 566, 826); pier(114, 168, 832);
  for (let i = 0; i < 6; i++) { const x = 167 + i * 6, t = 827 - i * 5; g.fillStyle = C('#bfaab2'); g.fillRect(x, t, 6.5, 835 - t); line([[x, t], [x + 6.5, t]], '#f0dcc6', 2.2); line([[x + 6, t + 2], [x + 6, 834]], '#8d7c92', 1); }
  person(530, 821, 1, '#f0b050'); line([[534, 812], [556, 800]], '#6b4650', 1.2); line([[556, 800], [556, SEA]], '#efe6dc', .7); gull(470, 807);
}
// ---------- water: surface band + cut-away ----------
function seaBack() {
  haze('#000000', 0);
  // distant water from the fjord eastwards, under the hills
  g.fillStyle = grad(0, 640, 0, SEA, [[0, '#5b88aa'], [1, '#2f86a0']]); g.fillRect(640, 640, 760, SEA - 638);
  reseed(11); for (let i = 0; i < 520; i++) { const x = R(0, 1400), y = R(560, SEA - 2); if (y < 640 || (x < 600 && y < 660)) continue; line([[x, y], [x + R(8, 30), y]], pick(['#b6dce0', '#76aebc', '#2b6284', '#f6d9b8']), R(1, 2), .55); }
}
function kelp(x, y, h, col, sway) {
  const q = t => [x + Math.sin(t * 5 + sway) * 10 * t + sway * t * 3, y - h * t];
  g.beginPath(); for (let i = 0; i <= 20; i++) { const [a, b] = q(i / 20); i ? g.lineTo(a, b) : g.moveTo(a, b); } stroke(shade(col, -.2), 3);
  for (let i = 1; i < h / 11; i++) { const t = i / (h / 11), [a, b] = q(t), s = i % 2 ? 1 : -1, l = 17 * (1 - t * .5); P(`M ${a} ${b} q ${s * l * .9} ${-l * .1} ${s * l} ${-l * .85} q ${-s * l * .75} ${l * .1} ${-s * l} ${l * .85} Z`, s < 0 ? shade(col, .15) : col); ell(a + s * 2.5, b - 2, 2.2, 2.6, '#c9c060'); }
}
function coral(x, y, s, col, kind) {
  if (kind === 0) { const br = (a, b, ang, l, w) => { const c = a + Math.cos(ang) * l, d = b + Math.sin(ang) * l; line([[a, b], [c, d]], col, w); if (l > 7 * s) { br(c, d, ang - R(.35, .65), l * .72, w * .72); br(c, d, ang + R(.35, .65), l * .72, w * .72); } else ell(c, d, w * .7, w * .7, shade(col, .4)); }; br(x, y, -1.57, 15 * s, 5.5 * s); }
  else if (kind === 1) { for (let i = -3; i <= 3; i++) { const h = (26 - Math.abs(i) * 4 + R(-3, 5)) * s, a = x + i * 7 * s; rr(a - 3.5 * s, y - h, 7 * s, h, [3.5 * s, 3.5 * s, 0, 0], i % 2 ? col : shade(col, -.15)); ell(a, y - h + 2 * s, 2.6 * s, 1.4 * s, shade(col, -.45)); } }
  else if (kind === 2) { P(`M ${x} ${y} C ${x - 30 * s} ${y - 8 * s} ${x - 24 * s} ${y - 34 * s} ${x} ${y - 36 * s} C ${x + 24 * s} ${y - 34 * s} ${x + 30 * s} ${y - 8 * s} ${x} ${y} Z`, col); for (let a = -1.1; a <= 1.11; a += .275) { g.beginPath(); g.moveTo(x, y - 2); g.quadraticCurveTo(x + Math.sin(a) * 14 * s, y - 16 * s, x + Math.sin(a) * 25 * s, y - Math.cos(a) * 33 * s); stroke(shade(col, -.3), 1.2); } for (const k of [15, 25]) { g.beginPath(); g.arc(x, y, k * s, -2.4, -.75); stroke(shade(col, .3), 1); } }
  else { ell(x, y, 17 * s, 14 * s, col, 0, Math.PI, TAU); for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(x + i * 6 * s, y); g.bezierCurveTo(x + i * 8 * s - 4, y - 4 * s, x + i * 5 * s + 4, y - 8 * s, x + i * 4 * s, y - 12 * s + Math.abs(i) * 2 * s); stroke(shade(col, -.3), 1.4); } }
}
function fish(x, y, s, col, flip = 1) { local(x, y, s, () => { P('M -8 0 Q -2 -8 7 -4 Q 12 -1 12 0 Q 12 2 7 4 Q -2 8 -8 0 Z', col); P('M -7 0 L -15 -6 Q -12 0 -15 6 Z', shade(col, -.2)); P('M -2 -5 Q 1 -10 5 -5 Z', shade(col, -.2)); S('M 1 -5 Q -1 0 1 5', shade(col, .6), 1.6); ell(7, -1.4, 1.5, 1.5, '#fff'); ell(7.4, -1.4, .8, .8, '#1c2440'); }, flip); }
function turtle(x, y, s) { local(x, y, s, () => {
  P('M -12 2 Q -30 6 -34 18 Q -20 16 -6 7 Z', '#4f8a68'); P('M 10 4 Q 14 22 2 32 Q -2 20 0 6 Z', '#5f9c74'); P('M 14 0 Q 30 4 40 -8 Q 28 -12 16 -8 Z', '#4f8a68');
  ell(30, -10, 10, 8, '#7fb884', -.2); ell(33, -12, 1.8, 2, '#1c2440'); S('M 35 -6 q 3 0 5 -2', '#3f6a58', 1); P('M -24 -1 L -32 2 L -23 4 Z', '#7fb884');
  P('M -25 1 C -22 -24 18 -26 24 -2 Q 0 10 -25 1 Z', grad(0, -22, 0, 6, [[0, '#c9a860'], [1, '#6f6a48']])); S('M -12 -16 L -5 -8 L -9 1 M -5 -8 L 9 -8 L 15 -17 M 9 -8 L 14 2 M -12 -16 L -20 -7 M 2 -19 L -5 -8', '#4f4a38', 1.6); S('M -25 1 Q 0 10 24 -2', '#efdca0', 2.6);
}); }
function underwater() {
  reseed(12); haze('#000000', 0);
  const wave = surf;
  const region = () => { g.moveTo(0, SEA); for (let x = 0; x <= 1480; x += 6) g.lineTo(x, wave(x)); g.lineTo(1480, 1080); g.lineTo(0, 1080); g.closePath(); };
  g.beginPath(); region(); g.fillStyle = grad(0, SEA, 0, 1080, [[0, '#6fd0c8'], [.3, '#2f97ac'], [1, '#14406e']]); g.fill();
  clip(region, () => {
    g.save(); g.globalCompositeOperation = 'screen'; for (let i = 0; i < 14; i++) { const x = i * 112 + R(-30, 30), w = R(20, 60); const gr = g.createLinearGradient(0, SEA, 0, 1060); gr.addColorStop(0, 'rgba(190,255,230,0)'); gr.addColorStop(.3, 'rgba(190,255,230,.15)'); gr.addColorStop(1, 'rgba(190,255,230,0)'); g.fillStyle = gr; path([[x, SEA], [x + w, SEA], [x + w - 90, 1070], [x - 130, 1070]]); g.fill(); } g.restore();
    // far reef silhouettes
    P('M 0 960 Q 80 890 160 950 Q 230 990 300 930 Q 380 880 440 960 Q 560 990 640 900 Q 720 840 800 930 Q 870 900 960 950 Q 1040 860 1130 910 Q 1200 940 1290 890 Q 1360 920 1420 960 L 1420 1080 L 0 1080 Z', 'rgba(28,88,124,.5)');
    for (let i = 0; i < 46; i++) kelp(R(0, 1420), 1062, R(50, 150), '#22707c', R(-3, 3));
    // seabed
    const bed = 'M 0 1038 Q 120 1012 250 1040 Q 380 1062 520 1044 Q 700 1026 860 1046 Q 1020 1062 1180 1036 Q 1300 1022 1420 1040 L 1480 1080 L 0 1080 Z'; P(bed, grad(0, 1020, 0, 1080, [[0, '#dcc094'], [1, '#86708a']]));
    for (let i = 0; i < 400; i++) ell(R(0, 1420), R(1044, 1080), R(1, 2.4), R(.7, 1.4), R() < .5 ? '#f0d8b0' : '#7a6080');
    // tall kelp groves framing the hollow
    for (const [x, h, sw] of [[24, 170, 2], [48, 130, -1], [72, 185, 1], [110, 105, -2], [300, 120, 2], [322, 90, -2], [480, 150, 2], [504, 105, -2], [1248, 172, -2], [1274, 130, 2], [1300, 180, -1], [1330, 115, 1]]) kelp(x, 1052, h, pick(['#5f9c4c', '#7aa848', '#3f8a5c']), sw);
    reefTown();
    // coral gardens
    const reef = [[150, 1044, 1.2, '#ef7f74', 0], [182, 1050, 1, '#f2b05c', 1], [218, 1046, 1.1, '#c878b8', 2], [262, 1056, 1.3, '#e8cf6c', 3], [318, 1060, .9, '#ef7f74', 1], [356, 1062, 1.2, '#7fc8b0', 0], [400, 1056, .9, '#f49a8a', 2], [470, 1064, .8, '#c878b8', 1], [770, 1064, 1, '#7fc8b0', 0], [820, 1058, 1.1, '#e8cf6c', 2], [990, 1066, .9, '#f49a8a', 1], [540, 1056, 1, '#f2b05c', 0], [690, 1052, 1.1, '#c878b8', 1], [712, 1062, .8, '#ef7f74', 3], [880, 1058, 1, '#ef7f74', 2], [908, 1066, .8, '#e8cf6c', 1], [1050, 1060, 1.2, '#f49a8a', 0], [1180, 1048, 1.1, '#c878b8', 3], [1210, 1056, .9, '#f2b05c', 2], [1340, 1046, 1.1, '#ef7f74', 0], [1368, 1052, .9, '#7fc8b0', 1]];
    for (const [x, y, s, c, k] of reef) coral(x, y, s, c, k);
    for (let i = 0; i < 40; i++) tuft(R(0, 1400), R(1052, 1078), R(.8, 1.6), pick(['#3f8a7c', '#5fae8c']));
    // fish schools
    for (let i = 0; i < 9; i++) fish(270 + i % 3 * 24 + i * 7, 884 + (i % 4) * 11 + R(-3, 3), .8, '#ffb85c'); for (let i = 0; i < 7; i++) fish(540 + i * 17 + R(-3, 3), 850 + Math.sin(i) * 9, .65, '#e8f4a0', -1); for (let i = 0; i < 5; i++) fish(1150 + i * 15, 815 + (i % 2) * 10, .55, '#9fe0f0');
    fish(150, 1000, 1.3, '#f2786a'); fish(372, 1004, 1.1, '#c890e0', -1); fish(1322, 960, 1.2, '#ffd36a', -1); fish(668, 1026, .8, '#f2786a', -1);
    turtle(196, 930, 1.3);
    // jellyfish
    for (const [x, y, s] of [[96, 952, .9], [122, 984, .65], [1360, 905, .9]]) { glow(x, y, 24 * s, '#ffc0e0', .45); ell(x, y, 11 * s, 10 * s, 'rgba(255,200,230,.85)', 0, Math.PI, TAU); for (let i = -8; i <= 8; i += 4) S(`M ${x + i * s} ${y} q ${4 * s} ${8 * s} 0 ${14 * s} q ${-3 * s} ${6 * s} ${1 * s} ${11 * s}`, '#f6b8dc', 1, .8); }
    for (let i = 0; i < 90; i++) { const x = R(0, 1400), y = R(866, 1040), r = R(1, 3); g.beginPath(); g.arc(x, y, r, 0, TAU); stroke('#d8fbff', .9, .55); }
    // diver
    local(455, 892, 1, () => { line([[-16, 4], [-28, 8]], '#24405f', 5); line([[-28, 8], [-38, 5]], '#f0b050', 4); rr(-18, -3, 26, 11, 5, '#e8765f'); rr(-12, -9, 17, 6, 3, '#f0c060'); ell(13, 1, 6.5, 6.5, '#eab894'); ell(15, 1, 4, 3.4, '#9fe0f0'); line([[4, 6], [20, 13]], '#e8765f', 3.6); });
  });
  // bright surface line and foam
  g.beginPath(); for (let x = 0; x <= 1480; x += 3) !x || (x > 842 && x < 944) ? g.moveTo(x, wave(x)) : g.lineTo(x, wave(x)); stroke('#f2fff8', 3, .95);
  for (const [x, d] of [[842, 1], [944, -1]]) S(`M ${x} ${wave(x)} q ${d * 6} 1 ${d * 9} -7`, '#f2fff8', 2.4, .9);
  for (let i = 0; i < 170; i++) { const x = R(0, 1400); line([[x, wave(x) + R(4, 15)], [x + R(6, 22), wave(x) + R(4, 15)]], '#c8fff0', 1.3, .45); }
}
// ---------- Wildwood ----------
function giantTree(x, y, h, w, col, o = {}) {
  shadow(x, y, w * 1.9, 10, .34);
  const top = y - h;
  // canopy back
  for (const [a, b, r] of [[-1.7, .28, 1.1], [1.7, .24, 1.1], [0, .02, 1.45], [-.9, .1, 1.25], [1, .08, 1.2]]) blob(x + a * w * 1.15, top + h * b - 6, r * w, shade(col, -.32));
  const trunk = `M ${x - w * 1.25} ${y + 6} Q ${x - w * .5} ${y - 8} ${x - w * .42} ${y - h * .3} Q ${x - w * .3} ${y - h * .55} ${x - w * .34} ${top + h * .25} L ${x + w * .3} ${top + h * .25} Q ${x + w * .24} ${y - h * .55} ${x + w * .44} ${y - h * .28} Q ${x + w * .55} ${y - 10} ${x + w * 1.3} ${y + 7} Q ${x + w * .6} ${y - 2} ${x + w * .36} ${y + 9} Q ${x + w * .1} ${y - 4} ${x - w * .3} ${y + 8} Q ${x - w * .55} ${y - 3} ${x - w * 1.25} ${y + 6} Z`;
  const p = P(trunk, grad(x - w * .6, 0, x + w * .6, 0, [[0, '#b07c5c'], [.45, '#82544a'], [1, '#4e3244']]));
  clip(p, () => { for (let i = 0; i < 90; i++) { const a = x + R(-w, w), b = y - R(0, h * .75); S(`M ${a} ${b} q ${R(-5, 5)} ${R(8, 14)} ${R(-3, 3)} ${R(20, 34)}`, R() < .4 ? '#c8946c' : '#3f2838', R(1, 2.4), .7); } });
  for (const [s, t] of [[-1, .5], [1, .58], [-1, .66], [1, .42]]) S(`M ${x + s * w * .2} ${y - h * t} Q ${x + s * w * .9} ${y - h * (t + .08)} ${x + s * w * 1.45} ${y - h * (t + .22)}`, '#73495a', w * .17);
  if (o.hollow) { ell(x, y - h * .3, w * .24, w * .34, '#c29068'); ell(x, y - h * .3, w * .18, w * .28, '#2c1c30'); }
  for (const [a, b, r] of [[-1.55, .34, .78], [1.6, .3, .82], [-.85, .2, .95], [.9, .17, 1], [-.1, .1, 1.1], [-1.2, .08, .7], [1.3, .06, .65], [.2, -.06, .8], [-.45, .3, .85], [.55, .29, .8]]) blob(x + a * w, top + h * b, r * w, shade(col, b < .1 ? .1 : R(-.08, .08)));
}
function deer(x, y, s, flip = 1, o = {}) { local(x, y, s, () => {
  const c = '#c4804e', dk = '#8c5238', lt = '#f4dcc0';
  shadow(0, 0, 26, 4, .3);
  const leg = (a, k, col) => { S(`M ${a} -28 L ${a + k} -15 L ${a + k * .3} -2`, col, 3.4); line([[a + k * .3, -2], [a + k * .3 + 1, 0]], '#3f2830', 4); };
  leg(-14, -5, dk); leg(14, 2, dk);
  P('M -22 -36 C -24 -46 -8 -44 2 -43 C 10 -42 13 -46 17 -54 L 23 -66 L 31 -63 C 28 -54 28 -46 25 -36 C 22 -26 12 -25 4 -26 C -6 -26 -20 -24 -22 -36 Z', grad(0, -60, 0, -26, [[0, '#d8965e'], [1, c]]));
  P('M -19 -30 Q -4 -23 12 -27 Q 0 -31 -19 -30 Z', lt); P('M -21 -42 q -7 -1 -8 7 q 5 1 8 -2 Z', lt);
  leg(-10, -3, c); leg(19, -1, c);
  // head
  P('M 21 -65 C 21 -74 31 -75 34 -70 L 43 -63 Q 45 -59 40 -59 Q 32 -58 27 -60 Q 21 -60 21 -65 Z', c); ell(42, -61.5, 2.4, 2.2, '#3f2830'); ell(31, -67.5, 1.6, 1.8, '#2c1c24'); ell(31.5, -68, .5, .5, '#fff');
  P('M 23 -70 Q 12 -78 11 -72 Q 16 -66 23 -66 Z', c); P('M 21 -70 Q 15 -74 14 -72 Q 17 -68 22 -68 Z', '#e8b4a0'); P('M 24 -60 Q 28 -52 26 -42 Q 22 -52 21 -60 Z', lt);
  if (o.antler !== false) S('M 26 -73 C 22 -84 16 -84 14 -94 M 21 -82 L 25 -91 M 17 -87 L 10 -89 M 29 -73 C 33 -82 40 -84 39 -94 M 35 -82 L 44 -88', '#f0dcb8', 2.4);
  for (const [a, b] of [[-14, -38], [-8, -40], [-2, -37], [-11, -34], [4, -39]]) ell(a, b, 1.5, 1.2, lt);
}, flip); }
function fox(x, y, s, flip = 1) { local(x, y, s, () => {
  const c = '#e8763a', lt = '#fff0dc', dk = '#46283a';
  shadow(0, 0, 24, 3.5, .3);
  P('M -14 -16 C -30 -10 -48 -12 -50 -30 C -51 -40 -42 -42 -38 -34 C -32 -24 -24 -28 -12 -24 Z', c); P('M -50 -30 C -51 -40 -42 -42 -38 -34 L -42 -30 L -44 -33 L -46 -28 Z', lt);
  for (const a of [-10, 14]) line([[a, -12], [a - 1, -1]], dk, 3.6);
  P('M -16 -18 C -16 -30 2 -30 12 -26 L 16 -30 L 26 -26 C 24 -14 16 -10 6 -10 C -6 -9 -16 -9 -16 -18 Z', c);
  for (const a of [-5, 19]) line([[a, -12], [a + 1, -1]], dk, 3.8);
  P('M 14 -26 Q 16 -16 22 -13 Q 26 -20 27 -28 Z', lt);
  P('M 13 -31 C 14 -42 26 -43 31 -36 L 42 -28 Q 34 -23 27 -23 Q 16 -22 13 -31 Z', c); P('M 24 -28 L 42 -28 Q 34 -22 25 -23 Z', lt); ell(42, -28.5, 2, 1.9, '#2c1c24'); ell(29, -33, 1.5, 1.7, '#2c1c24'); ell(29.5, -33.5, .5, .5, '#fff');
  P('M 14 -35 L 13 -50 L 23 -40 Z', c); P('M 22 -40 L 28 -51 L 30 -37 Z', c); P('M 15 -39 L 15 -46 L 20 -41 Z', dk); P('M 24 -40 L 27.5 -47 L 28.5 -39 Z', dk);
}, flip); }
function bear(x, y, s, flip = 1) { local(x, y, s, () => {
  const c = '#8a5640', dk = '#5c3634', lt = '#d8a87c';
  shadow(0, 0, 36, 5, .32);
  const leg = (a, col) => { P(`M ${a - 8} -28 Q ${a - 9} -10 ${a - 7} -1 Q ${a + 2} 2 ${a + 10} -1 Q ${a + 10} -7 ${a + 6} -8 Q ${a + 8} -18 ${a + 8} -28 Z`, col); for (const k of [3, 6, 9]) line([[a + k, -1.6], [a + k + 1.5, 0]], '#f0dcc0', 1); };
  leg(-22, dk); leg(15, dk);
  P('M -36 -30 C -38 -54 -18 -62 -4 -56 C 8 -62 22 -60 30 -46 C 36 -36 28 -20 14 -20 C 0 -14 -34 -12 -36 -30 Z', grad(0, -60, 0, -18, [[0, '#a86c4c'], [1, dk]]));
  leg(-27, c); leg(9, c);
  ell(-37, -38, 4, 4.4, c);
  ell(34, -40, 14, 13, c, .25); ell(26, -52, 5, 5.4, c); ell(26, -52, 2.6, 2.8, lt); ell(40, -51, 4.6, 5, c); ell(40.4, -51, 2.3, 2.5, lt);
  P('M 38 -42 Q 46 -41 51 -36 Q 52 -30 44 -30 Q 36 -30 36 -36 Z', lt); ell(50, -36, 3, 2.5, '#2c1c24'); ell(38.5, -43, 1.6, 1.8, '#2c1c24'); ell(39, -43.6, .5, .5, '#fff'); S('M 49 -33 q -3 3 -7 1', dk, 1.2);
  for (let i = 0; i < 40; i++) { const a = R(-30, 24), b = R(-52, -28); line([[a, b], [a - 3, b + 4]], R() < .5 ? '#c08860' : '#5c3634', 1, .6); }
}, flip); }
function owl(x, y, s) { local(x, y, s, () => {
  P('M -11 -30 C -15 -16 -11 -1 0 0 C 11 -1 15 -16 11 -30 Z', grad(-12, -30, 12, 0, [[0, '#c4946c'], [1, '#7c5048']]));
  ell(0, -12, 7, 10, '#f0dcc0'); for (let r = 0; r < 3; r++) for (let i = -1; i <= 1; i++) { const a = i * 4 + (r % 2) * 2 - 1, b = -17 + r * 5; S(`M ${a - 1.5} ${b} L ${a} ${b + 1.8} L ${a + 1.5} ${b}`, '#8c5a48', 1); }
  P('M -11 -24 C -17 -14 -13 -5 -6 -3 C -9 -12 -8 -18 -6 -23 Z', '#7c5048'); P('M 11 -24 C 17 -14 13 -5 6 -3 C 9 -12 8 -18 6 -23 Z', '#7c5048');
  ell(0, -33, 12, 10, '#b8845c'); P('M -11 -37 L -12 -46 L -4 -42 Z', '#8c5a48'); P('M 11 -37 L 12 -46 L 4 -42 Z', '#8c5a48');
  for (const k of [-1, 1]) { ell(k * 4.8, -33, 5.2, 5.6, '#f4e4c8'); ell(k * 4.6, -33, 3, 3.2, '#ffc23a'); ell(k * 4.4, -33, 1.6, 1.8, '#24141c'); ell(k * 4.4 - .6, -33.8, .6, .6, '#fff'); }
  P('M -2 -30 L 2 -30 L 0 -25.5 Z', '#e8943c'); for (const k of [-4, 4]) line([[k, -1], [k, 2.5]], '#e8943c', 2.4);
}); }
function bush(x, y, r, col) { shadow(x, y, r * 1.3, r * .3, .3); blob(x - r * .75, y - r * .45, r * .65, shade(col, -.14)); blob(x + r * .8, y - r * .4, r * .6, shade(col, -.06)); blob(x, y - r * .68, r * .9, col); }
function tallGrass(x, y, w, h, col) { for (let i = 0; i < w / 2.4; i++) { const a = x + R(-w / 2, w / 2), l = h * R(.5, 1) * (1 - Math.abs(a - x) / w), lean = R(-9, 9); g.beginPath(); g.moveTo(a, y + R(-2, 4)); g.quadraticCurveTo(a, y - l * .6, a + lean, y - l); stroke(shade(col, R(-.2, .3)), R(1.2, 2.4)); } }
function trunkTree(x, y, h, w, col) { // forest tree, mid distance
  const p = P(`M ${x - w * 1.2} ${y + 3} Q ${x - w * .45} ${y - 5} ${x - w * .4} ${y - h * .4} L ${x - w * .3} ${y - h * .8} L ${x + w * .3} ${y - h * .8} L ${x + w * .42} ${y - h * .4} Q ${x + w * .5} ${y - 5} ${x + w * 1.3} ${y + 4} Q ${x} ${y - 2} ${x - w * 1.2} ${y + 3} Z`, grad(x - w * .5, 0, x + w * .5, 0, [[0, '#c8946c'], [.45, '#84584c'], [1, '#4c3444']]));
  clip(p, () => { for (let i = 0; i < h / 4; i++) { const a = x + R(-w, w), b = y - R(0, h * .8); line([[a, b], [a + R(-2, 2), b + R(6, 16)]], R() < .4 ? '#d4a478' : '#3c2838', 1.2, .7); } });
  S(`M ${x} ${y - h * .55} q ${-w * 1.2} ${-h * .1} ${-w * 1.9} ${-h * .3} M ${x} ${y - h * .62} q ${w * 1.2} ${-h * .08} ${w * 1.8} ${-h * .28}`, '#73495a', w * .28);
  for (const [a, b, r] of [[-1.8, .82, 1.5], [1.8, .84, 1.4], [-.8, 1.0, 1.7], [.9, 1.02, 1.6], [0, .84, 1.5], [.1, 1.16, 1.3]]) blob(x + a * w * 1.3, y - h * b, r * w * 1.35, shade(col, R(-.12, .1)));
}
function fern(x, y, s, col) { for (const a of [-2.6, -2.1, -1.55, -1.05, -.55]) { const ex = x + Math.cos(a) * 24 * s, ey = y + Math.sin(a) * 20 * s, mx = x + Math.cos(a) * 9 * s, my = y - 24 * s; const q = t => [(1 - t) ** 2 * x + 2 * t * (1 - t) * mx + t * t * ex, (1 - t) ** 2 * y + 2 * t * (1 - t) * my + t * t * ey]; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(mx, my, ex, ey); stroke(col, 1.5 * s); for (let t = .2; t < 1; t += .13) { const [u, v] = q(t), l = 6 * s * (1 - t * .7); ell(u - l * .5, v + 1, l * .7, l * .25, col, .5); ell(u + l * .5, v + 1, l * .7, l * .25, shade(col, .2), -.5); } } }
function mush(x, y, s) { rr(x - 2 * s, y - 8 * s, 4 * s, 8 * s, 2, '#f4e6cc'); ell(x, y - 8 * s, 7 * s, 6 * s, '#d8564c', 0, Math.PI, TAU); for (const [a, b] of [[-3, -11], [2, -12], [3.5, -9.5]]) ell(x + a * s, y + b * s, 1.2 * s, 1 * s, '#fff4e0'); }
function wildwood() {
  reseed(13); haze('#000000', 0);
  // deep forest wall
  const b = ridge([[1310, 866], [1400, 774], [1480, 740], [1570, 748], [1660, 722], [1760, 732], [1850, 706], [1930, 710]]);
  haze('#7a86a8', .28); for (let x = 1400; x < 1930; x += 24) { const y = b(x) + R(-4, 14); if (R() < .45) spruce(x, y + 26, R(55, 78), false, '#335a58'); else blob(x, y, R(20, 30), pick(['#42705a', '#4f7c54', '#38645c'])); }
  haze('#000000', 0);
  land(ridge(b.pts().filter((p, i) => i % 12 === 0).map(p => [p[0], p[1] + 34]).concat([[1930, 716]])), 884, '#4d7854', '#2c4c50', 170, .25);
  // soil cross-section bank + forest floor
  const fl = ridge([[1240, 900], [1300, 852], [1370, 838], [1450, 870], [1560, 892], [1660, 880], [1760, 912], [1850, 900], [1930, 890]]);
  const soil = 'M 1240 900 C 1310 930 1300 990 1360 1010 C 1390 1030 1380 1060 1400 1080 L 1220 1080 Z';
  P(`M 1262 884 C 1330 910 1330 980 1400 1000 C 1450 1020 1450 1060 1470 1080 L 1930 1080 L 1930 852 C 1860 824 1800 868 1720 850 C 1640 830 1580 872 1500 846 C 1430 818 1350 836 1300 862 Z`, grad(0, 860, 0, 1080, [[0, '#4a7450'], [.5, '#3a6248'], [1, '#243c44']]));
  S('M 1262 888 C 1330 914 1330 982 1400 1004 C 1450 1024 1450 1062 1470 1084', '#8d6a6c', 16); S('M 1256 894 C 1318 920 1318 990 1388 1012 C 1436 1032 1436 1062 1454 1082', '#c9a080', 5);
  S('M 1268 882 C 1334 906 1340 974 1406 996 C 1456 1016 1458 1056 1478 1082', '#6f9a58', 10);
  for (const [x, y, s_] of [[1266, 896, 1.6], [1300, 912, 1], [1326, 944, 2.1], [1334, 978, 1.2], [1366, 1000, .8], [1398, 1014, 2.4], [1438, 1036, 1.1], [1446, 1064, 1.9], [1466, 1088, 1.4]]) rock(x, y, s_, pick(['#a89098', '#8c7c94', '#b8a0a0']));
  for (const [x, y, r] of [[1286, 884, 19], [1312, 894, 13], [1362, 986, 22], [1386, 996, 15], [1462, 1038, 17]]) blob(x, y, r, pick(['#4f7c54', '#5f8c50', '#42705a']));
  for (const [x, y, s_] of [[1340, 918, 1.3], [1352, 952, .8], [1424, 1006, 1], [1480, 1066, 1.4]]) fern(x, y, s_, '#88ac54');
  spruce(1306, 884, 46, false, '#335f54'); spruce(1326, 896, 32, false, '#3f7058');
  flecks(fl, 1420, 1920, 10, 170, 700, '#7fa858', 7, .6); flecks(fl, 1420, 1920, 20, 180, 400, '#223c40', 7, .6);
  // back ranks of trunks
  haze('#8fb0a0', .3); for (const [x, y, h, w] of [[1452, 828, 66, 9], [1540, 800, 70, 10], [1640, 780, 62, 8], [1728, 784, 74, 10], [1820, 778, 72, 11], [1904, 790, 80, 12]]) trunkTree(x, y, h, w, pick(['#4f7c5c', '#628c54', '#44706a']));
  haze('#8fb0a0', .12);
  // stream
  const st = river([[1700, 778], [1682, 804], [1690, 832], [1668, 860], [1634, 888], [1628, 920], [1650, 950], [1672, 984], [1664, 1022], [1642, 1056], [1638, 1095]], 8, 98, ['#dff4e4', '#5fb0b4', '#2f7494'], { bank: ['#2c4c44', '#557c48'] });
  for (let k = 5; k < st.c.length - 6; k += 7) for (const s of [-1, 1]) {
    const a = st.c[k - 2], b = st.c[k + 2], t = k / (st.c.length - 1), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, r = st.rad(t, k) + 3, x = st.c[k][0] - s * (b[1] - a[1]) / d * r, y = st.c[k][1] + s * (b[0] - a[0]) / d * r, z = .35 + t;
    // skip spots that fall in the water of another reach
    if (st.c.some((p, j) => Math.hypot(p[0] - x, p[1] - y) < st.rad(j / (st.c.length - 1), j) - 1)) continue;
    const u = R();
    if (u < .22) rock(x, y + 2, z * R(.6, .95), pick(['#7f8a86', '#97909e', '#6f8478']));
    else if (u < .42) { fern(x - s * 2, y + 3, z * .55, pick(['#6f9c48', '#88ac54', '#4f8450'])); }
    else { ell(x, y, 7 * z, 4 * z, pick(['#4a7444', '#628c48', '#3f6440']), R(-.5, .5)); tuft(x, y + 1, z * R(.6, .9), pick(['#6c9c50', '#88ac54'])); }
  }
  for (const [x, y, k] of [[1700, 776, 1.3], [1716, 783, 1]]) rock(x, y, k, '#97909e');
  trunkTree(1568, 852, 108, 13, '#7a9a48'); trunkTree(1764, 858, 120, 15, '#a8983f'); trunkTree(1906, 880, 110, 14, '#4f8450');
  haze('#000000', 0);
  // old hollow oak with the deer half hidden behind it
  deer(1478, 944, .8, -1, { antler: false });
  deer(1546, 946, 1.15, 1);
  giantTree(1484, 958, 196, 30, '#54864c', { hollow: true });
  bush(1446, 964, 22, '#5c8c4c'); tallGrass(1548, 952, 70, 20, '#6c9c50');
  // bear coming out from behind the great tree
  bear(1796, 962, 1.2, -1);
  giantTree(1862, 982, 214, 38, '#46784e');
  bush(1826, 972, 19, '#6a9450'); tallGrass(1776, 968, 70, 17, '#6c9c50');
  // owl on a low bough, squirrel on the oak
  S('M 1846 872 Q 1810 882 1742 864', '#6c4452', 8); owl(1766, 866, 1.05); for (const [a, c] of [[1740, 862], [1750, 878], [1804, 880]]) blob(a, c, 9, '#6d9a48');
  local(1508, 892, 1, () => { P('M -2 6 C -18 8 -22 -14 -8 -18 C -2 -18 -4 -10 -9 -11 C -14 -6 -8 -1 0 -1 Z', '#d8743c'); ell(2, 0, 5, 7, '#c8642c', .3); ell(6, -8, 4.4, 4, '#c8642c'); P('M 4 -11 L 5 -17 L 8 -11 Z', '#c8642c'); ell(7.6, -9, 1, 1.1, '#2c1c24'); });
  // fox stalking through the ferns
  fox(1540, 1030, 1.15, 1); tallGrass(1520, 1036, 96, 24, '#5c8c48'); fern(1490, 1036, 1.3, '#7aa850');
  // fallen log with rabbit
  P('M 1726 1040 L 1844 1022 Q 1860 1032 1848 1050 L 1730 1068 Z', '#82544a'); ell(1728, 1054, 9, 14, '#d8ac7c'); for (const r of [6, 3]) { g.beginPath(); g.ellipse(1728, 1054, r, r * 1.4, 0, 0, TAU); stroke('#9a6a50', 1); } for (let i = 0; i < 10; i++) line([[1746 + i * 10, 1040 - i * 1.4], [1760 + i * 10, 1038 - i * 1.4]], '#4e3244', 1.4);
  S('M 1740 1037 Q 1780 1024 1836 1022', '#7aa050', 6);
  local(1790, 1030, 1.1, () => { ell(0, -8, 10, 8, '#cbb0a0'); ell(8, -16, 6, 5.5, '#cbb0a0'); ell(6, -25, 2.2, 7, '#cbb0a0', -.2); ell(10, -25, 2.2, 7, '#e0c8b8', .25); ell(10, -17, 1.1, 1.3, '#2c1c24'); ell(-10, -9, 3.6, 3.6, '#fff4e8'); ell(2, -2, 8, 2.6, '#a8908c'); });
  for (const [x, y] of [[1424, 978], [1440, 986], [1760, 996], [1872, 1010]]) mush(x, y, x === 1440 ? .8 : 1.15);
  flowers(1444, 996, 60, 40, 22, ['#fff4e0', '#c8a0f0', '#ffd75a']); flowers(1730, 990, 110, 24, 18, ['#fff4e0', '#f2a0b0']);
  // foreground undergrowth
  for (const [x, y, r] of [[1420, 1084, 40], [1520, 1096, 34], [1722, 1100, 36], [1812, 1090, 30], [1900, 1074, 48]]) bush(x, y, r, pick(['#3f6c4c', '#4a7a48', '#35605a']));
  for (const [x, y, s_] of [[1470, 1070, 2], [1568, 1076, 1.5], [1700, 1072, 1.7], [1866, 1062, 2.2], [1402, 930, 1.1], [1900, 992, 1.7]]) fern(x, y, s_, pick(['#6fa058', '#5a8c52', '#88ac54']));
  // morning shafts between the trunks
  g.save(); g.globalCompositeOperation = 'screen'; g.filter = `blur(${9 * g.getTransform().a}px)`; for (const [x, w] of [[1500, 34], [1590, 18], [1690, 44], [1800, 22]]) { const gr = g.createLinearGradient(x, 726, x + 110, 1010); gr.addColorStop(0, 'rgba(255,226,140,0)'); gr.addColorStop(.3, 'rgba(255,226,140,.26)'); gr.addColorStop(1, 'rgba(255,226,140,0)'); g.fillStyle = gr; path([[x, 726], [x + w, 726], [x + w + 140, 1020], [x + 90, 1020]]); g.fill(); } g.restore();
  for (let i = 0; i < 46; i++) { const x = R(1400, 1900), y = R(770, 1000); glow(x, y, R(5, 9), '#fff2a0', .6); ell(x, y, 1.2, 1.2, '#fffbd0'); }
}
