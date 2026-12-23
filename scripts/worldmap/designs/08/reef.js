// ---------- Kelp Hollow reef town ----------
const WARM = ['#fff0c4', '#f8d49a'];
function crag(x, y, rx, ry, col) { const pts = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .2, k = R(.78, 1.15); pts.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); }
  g.beginPath(); pts.forEach((p, i) => { const n = pts[(i + 1) % 9], m = [(p[0] + n[0]) / 2, (p[1] + n[1]) / 2]; i ? g.quadraticCurveTo(p[0], p[1], m[0], m[1]) : g.moveTo(m[0], m[1]); }); g.quadraticCurveTo(pts[0][0], pts[0][1], (pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2);
  fill(grad(x - rx * .5, y - ry, x + rx * .4, y + ry, [[0, shade(col, .26)], [.45, col], [1, shade(col, -.4)]]));
  for (let i = 0; i < rx / 5; i++) { const a = x + R(-.7, .6) * rx, b = y + R(-.5, .7) * ry; S(`M ${a} ${b} q ${R(3, 7)} ${R(-4, 1)} ${R(9, 15)} ${R(-1, 4)}`, R() < .5 ? shade(col, .34) : shade(col, -.42), 1.4, .7); } }
function ledge(x, y, w, h) {
  // one craggy rock stack: overhanging lip, pinched waist, spreading foot
  const side = s => { const pts = [], n = Math.max(3, Math.round(h / 16)); for (let i = 1; i <= n; i++) { const t = i / n, waist = .5 - .13 * Math.sin(t * Math.PI) + .08 * t * t; pts.push([x + s * w * waist + R(-9, 9), y + h * t + R(-4, 4)]); } return pts; };
  const L = side(-1), Rt = side(1), top = [[x - w * .53, y + 3], [x - w * .28, y - 4], [x, y - 1], [x + w * .28, y - 5], [x + w * .52, y + 4]];
  const all = [...top, ...Rt, ...L.slice().reverse()];
  const d = 'M ' + all.map((p, i) => { const q = all[(i + 1) % all.length]; return `${p[0]} ${p[1]} Q ${(p[0] + q[0]) / 2 + R(-5, 5)} ${(p[1] + q[1]) / 2 + R(-5, 5)}`; }).join(' ') + ` ${all[0][0]} ${all[0][1]} Z`;
  const p = P(d, grad(x - w * .5, y, x + w * .4, y + h, [[0, '#7290aa'], [.4, '#4e6690'], [1, '#2e4872']]));
  clip(p, () => {
    for (let yy = y + 20; yy < y + h; yy += R(17, 26)) { const k = R(-5, 5); S(`M ${x - w} ${yy} Q ${x - w * .2} ${yy - 8 + k} ${x} ${yy + k} Q ${x + w * .3} ${yy + 8} ${x + w} ${yy - 2}`, '#27406a', 3.2, .6); S(`M ${x - w} ${yy + 3} Q ${x - w * .2} ${yy - 5 + k} ${x} ${yy + 3 + k} Q ${x + w * .3} ${yy + 11} ${x + w} ${yy + 1}`, '#9ab4c4', 1.6, .5); }
    for (let i = 0; i < w / 16; i++) { const a = x + R(-.45, .45) * w, c = y + R(16, h); S(`M ${a} ${c} l ${R(-6, 6)} ${R(8, 14)} l ${R(-4, 7)} ${R(5, 11)}`, '#24365c', 1.5, .65); }
    g.fillStyle = 'rgba(22,34,76,.34)'; g.beginPath(); g.ellipse(x, y + 12, w * .56, 9, 0, 0, TAU); g.fill();
  });
  S(`M ${x - w * .52} ${y + 4} Q ${x - w * .25} ${y - 6} ${x} ${y - 1} Q ${x + w * .3} ${y - 7} ${x + w * .51} ${y + 5}`, '#a8c88c', 6, .97);
  for (let i = 0; i < w / 10; i++) { const a = x + R(-.46, .46) * w; tuft(a, y, R(.6, 1.15), pick(['#3f9a80', '#c878b8', '#ef8f74', '#7fc890'])); }
  for (let i = 0; i < w / 48; i++) coral(x + R(-.36, .36) * w, y + R(30, Math.max(34, h - 4)), R(.45, .75), pick(['#ef7f74', '#f2b05c', '#c878b8', '#7fc8b0', '#e8cf6c']), Math.floor(R(4)));
}
function legs(x, y, xs, floor) { for (const k of xs) { line([[x + k, y], [x + k * 1.18, floor]], '#34506c', 4.5); ell(x + k * 1.18, floor, 6, 2.5, '#5f7c94'); } }
// glass shell: draws warm interior clipped to the shape, then rim, frames and glints
function shell(x, y, w, h, shapeFn, inside) {
  glow(x, y - h / 2, Math.max(w, h) * .85, '#ffe0a0', .3);
  g.beginPath(); shapeFn(); g.fillStyle = grad(0, y - h, 0, y, [[0, WARM[0], .9], [1, WARM[1], .92]]); g.fill();
  clip(shapeFn, () => { inside(); g.fillStyle = grad(x - w / 2, y - h, x + w / 2, y, [[0, '#d8ffff', .22], [.5, '#a0e8f0', .04], [1, '#3090b0', .3]]); g.fillRect(x - w, y - h - 20, w * 2, h + 40); });
  g.beginPath(); shapeFn(); stroke('#4f7c94', 5); g.beginPath(); shapeFn(); stroke('#d8fbff', 2, .95);
  S(`M ${x - w * .4} ${y - h * .42} Q ${x - w * .4} ${y - h * .82} ${x - w * .14} ${y - h * .9}`, '#ffffff', 3.4, .75);
  ell(x + w * .32, y - h * .24, 4, 2.4, 'rgba(255,255,255,.7)', -.6);
}
function floorBar(x0, x1, y) { g.fillStyle = C('#a86c54'); g.fillRect(x0, y, x1 - x0, 5); line([[x0, y], [x1, y]], '#f4d0a0', 1.6); }
function lamp(x, y) { line([[x, y - 7], [x, y]], '#5c4050', 1); glow(x, y + 2, 11, '#ffc050', .8); P(`M ${x - 5} ${y + 3} Q ${x} ${y - 4} ${x + 5} ${y + 3} Z`, '#c8645f'); }
function bunk(x, y) { rr(x, y - 6, 22, 5, 1, '#4f8a96'); rr(x, y - 17, 22, 4, 1, '#c8645f'); line([[x, y], [x, y - 20]], '#6b4650', 1.8); line([[x + 22, y], [x + 22, y - 20]], '#6b4650', 1.8); ell(x + 4, y - 8, 4, 2.4, '#fff8ea'); ell(x + 4, y - 19, 4, 2.4, '#fff8ea'); }
function table(x, y, c = '#c8494f') { rr(x - 10, y - 11, 20, 3, 1, '#86593f'); line([[x - 7, y - 9], [x - 7, y]], '#86593f', 2); line([[x + 7, y - 9], [x + 7, y]], '#86593f', 2); ell(x - 3, y - 13, 2.6, 2, '#4f8a96'); ell(x + 5, y - 13, 3, 1.6, '#ffd75a'); person(x - 16, y, .95, c); person(x + 16, y, .85, '#3f6a9a'); }
function shelf(x, y) { rr(x, y - 22, 18, 22, 1, '#9a6a50'); for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { g.fillStyle = pick(['#c8494f', '#3f7a86', '#e8b450', '#7a6aa8', '#fbeed4']); g.fillRect(x + 1.5 + i * 3.1, y - 21 + r * 7 + R(0, 2), 2.4, 5); } }
function plant(x, y, s) { rr(x - 4 * s, y - 6 * s, 8 * s, 6 * s, 1.5, '#b8643f'); for (let i = 0; i < 9; i++) ell(x + R(-7, 7) * s, y - R(8, 17) * s, 3.4 * s, 2 * s, pick(['#5f9c4c', '#7ab85a', '#3f8a5c']), R(-1, 1)); }
function ladder(x, y0, y1) { line([[x - 3, y0], [x - 3, y1]], '#86593f', 1.4); line([[x + 3, y0], [x + 3, y1]], '#86593f', 1.4); for (let y = y0 + 3; y < y1; y += 5) line([[x - 3, y], [x + 3, y]], '#86593f', 1); }
function capsule(x, y, w, h) { // long pill with rooms
  legs(x, y - 6, [-w * .32, w * .32], y + 16);
  shell(x, y, w, h, () => g.roundRect(x - w / 2, y - h, w, h, h / 2), () => {
    const f = y - 12; floorBar(x - w / 2, x + w / 2, f);
    for (const k of [-w * .17, w * .18]) { line([[x + k, y - h], [x + k, f - 24]], '#8a6070', 3); }
    bunk(x - w * .42, f); shelf(x - w * .15, f); table(x + w * .06, f, '#f0b050'); plant(x + w * .25, f, 1); person(x + w * .35, f, 1.05, '#5d8a6a');
    lamp(x - w * .3, y - h + 12); lamp(x + 2, y - h + 10); lamp(x + w * .32, y - h + 12);
  });
  rr(x - w * .34, y - 5, w * .68, 9, 4, '#5f8ca4'); for (let i = -w * .3; i <= w * .3; i += 13) ell(x + i, y - .5, 2, 2, '#d8fbff');
}
function domeTower(x, y) { // landmark: three stacked domes and an observatory
  legs(x, y - 4, [-58, -20, 20, 58], y + 18);
  const tier = (yy, w, h, inside) => { shell(x, yy, w, h, () => { g.moveTo(x - w / 2, yy); g.bezierCurveTo(x - w / 2, yy - h * 1.3, x + w / 2, yy - h * 1.3, x + w / 2, yy); g.closePath(); }, inside); rr(x - w * .54, yy - 3, w * 1.08, 8, 4, '#5f8ca4'); for (let i = -w * .46; i <= w * .47; i += 12) ell(x + i, yy + 1, 1.8, 1.8, '#d8fbff'); };
  tier(y, 156, 72, () => { const f = y - 8; floorBar(x - 80, x + 80, f); table(x - 36, f); ladder(x + 4, y - 80, f); shelf(x + 18, f); person(x + 48, f, 1.1, '#f0b050'); person(x + 60, f, .8, '#c8494f'); plant(x - 66, f, 1.1); lamp(x - 30, y - 46); lamp(x + 34, y - 46); });
  tier(y - 58, 108, 52, () => { const f = y - 66; floorBar(x - 60, x + 60, f); bunk(x - 42, f); person(x - 8, f, .95, '#7a6aa8'); plant(x + 22, f, .9); plant(x + 37, f, .7); ladder(x + 9, y - 110, f); lamp(x - 16, y - 92); });
  tier(y - 100, 62, 40, () => { const f = y - 107; floorBar(x - 34, x + 34, f); person(x - 12, f, .9, '#4d6c9a'); line([[x + 4, f], [x + 9, f - 9], [x + 14, f]], '#6b4650', 1.8); line([[x + 1, f - 6], [x + 20, f - 19]], '#c9963f', 5); });
  line([[x, y - 138], [x, y - 152]], '#4f7590', 3); glow(x, y - 155, 16, '#ffe090', .9); ell(x, y - 154, 4, 4, '#fff0b0');
}
function greenhouse(x, y, r) {
  legs(x, y - 4, [-r * .6, r * .6], y + 15);
  shell(x, y, r * 2, r * 1.15, () => { g.ellipse(x, y, r, r * 1.15, 0, Math.PI, TAU); g.closePath(); }, () => {
    g.fillStyle = C('#dff2d0', .75); g.fillRect(x - r, y - r * 1.3, r * 2, r * 1.3);
    const f = y - 8; floorBar(x - r, x + r, f);
    for (let i = -r + 14; i < r - 8; i += 17) if (Math.abs(i - 6) > 8) plant(x + i, f, R(.9, 1.6));
    tree(x - r * .3, f, .8, '#6fae66'); person(x + 6, f, 1, '#d69a48'); lamp(x + r * .3, y - r * .85);
  });
  for (const k of [-.55, 0, .55]) S(`M ${x} ${y - r * 1.15} Q ${x + k * r * 1.25} ${y - r * .85} ${x + k * r * 1.35} ${y}`, '#e0fcff', 1.1, .7);
  rr(x - r * 1.05, y - 3, r * 2.1, 8, 4, '#5f8ca4');
}
function workshop(x, y, w, h) { // upright capsule, two floors, dive tanks and a bench
  legs(x, y - 6, [-w * .28, w * .28], y + 17);
  shell(x, y, w, h, () => g.roundRect(x - w / 2, y - h, w, h, [w / 2, w / 2, 16, 16]), () => {
    const f = y - 10, f2 = y - h * .5; floorBar(x - w / 2, x + w / 2, f); floorBar(x - w / 2, x + w / 2, f2);
    for (let i = 0; i < 3; i++) { rr(x - w * .4 + i * 8, f - 17, 6, 17, 3, '#e8b450'); ell(x - w * .4 + i * 8 + 3, f - 18, 2, 2, '#5c4050'); }
    rr(x + 2, f - 12, 24, 3, 1, '#6b4650'); line([[x + 5, f - 9], [x + 5, f]], '#6b4650', 2); line([[x + 23, f - 9], [x + 23, f]], '#6b4650', 2); ell(x + 11, f - 15, 4, 3, '#8a96a8'); person(x + 33, f, 1, '#c8494f');
    ladder(x - 2, f2, f); shelf(x + 10, f2); person(x - 14, f2, .9, '#3f7a86'); lamp(x - w * .2, y - h + 20); lamp(x + 14, f2 + 10);
  });
  line([[x, y - h], [x, y - h - 10]], '#4f7590', 4); ell(x, y - h - 12, 5, 4, '#e8765f');
}
function pod(x, y, r, o = {}) {
  legs(x, y + r * .7, [-r * .5, r * .5], y + r + 14);
  shell(x, y + r, r * 2, r * 2, () => { g.arc(x, y, r, 0, TAU); }, () => {
    const f = y + r * .5; floorBar(x - r, x + r, f);
    if (o.kind === 3) { // kitchen
      rr(x - 17, f - 12, 15, 12, 2, '#4f8a96'); rr(x - 14, f - 8, 9, 6, 1.5, '#2c4a5c'); rr(x - 18, f - 14, 17, 3, 1, '#86593f'); rr(x - 14, f - 21, 10, 7, [1, 1, 4, 4], '#c8494f'); line([[x - 15, f - 21], [x - 3, f - 21]], '#8a3a44', 1.6); S(`M ${x - 9} ${f - 23} q -3 -3 0 -6`, '#ffffff', 1.3);
      line([[x + 2, f - 24], [x + 15, f - 24]], '#6b4650', 1.4); for (const [a, r] of [[5, 2.8], [12, 2.2]]) { line([[x + a, f - 24], [x + a, f - 21]], '#6b4650', 1); ell(x + a, f - 19, r, r, '#b86a38'); }
      person(x + 3, f, .85, '#f4efe4'); plant(x + 14, f, .7); }
    else if (o.kind === 4) { // workshop
      rr(x - 19, f - 31, 24, 15, 2, '#d8ac7c'); line([[x - 14, f - 28], [x - 14, f - 19]], '#6b4650', 1.8); rr(x - 17, f - 29, 6, 3, 1, '#57506e'); P(`M ${x - 9} ${f - 28} L ${x - 2} ${f - 20} L ${x - 6} ${f - 19} Z`, '#8a96a8'); line([[x + 1, f - 27], [x + 1, f - 20]], '#57506e', 2); ell(x + 1, f - 27.5, 2.2, 2.2, '#57506e');
      rr(x - 20, f - 12, 25, 3.5, 1, '#86593f'); for (const a of [-17, 2]) line([[x + a, f - 9], [x + a, f]], '#6b4650', 2.2); ell(x - 11, f - 15.5, 4, 4, '#e8a840'); ell(x - 11, f - 15.5, 1.5, 1.5, '#6b4650'); rr(x - 3, f - 16, 6, 4, 1, '#4f7590');
      person(x + 10, f, .95, '#d9694e'); plant(x + 20, f, .7); }
    else if (o.kind === 1) { bunk(x - 14, f); plant(x + 14, f, .7); } else if (o.kind === 2) { table(x, f, '#c8494f'); } else { shelf(x - r * .6, f); person(x + 5, f, .95, o.shirt ?? '#5d8a6a'); plant(x + r * .55, f, .7); }
    lamp(x, y - r + 9);
  });
  rr(x - r * .5, y - r - 4, r, 7, 3, o.cap ?? '#e8765f');
}
function tube2(pts) {
  const c = spline(pts, 16);
  line(c, '#3f6884', 17); line(c, '#8cd0dc', 12); line(c.map(p => [p[0], p[1] - 3]), '#e8ffff', 3, .7);
  for (let i = 8; i < c.length - 4; i += 9) { const a = c[i - 1], b = c[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d * 8, ny = (b[0] - a[0]) / d * 8; line([[c[i][0] - nx, c[i][1] - ny], [c[i][0] + nx, c[i][1] + ny]], '#4f7c94', 2.6); }
}
// collar sits on the outside of the glass where a tube meets it
function collar(x, y, vertical = true) { const w = vertical ? 9 : 24, h = vertical ? 24 : 9; rr(x - w / 2, y - h / 2, w, h, 3, '#3f6884'); rr(x - w / 2 + 2, y - h / 2 + 2, w - 4, h - 4, 2, '#a8d8e4'); }
function sub(x, y, s) { local(x, y, s, () => {
  g.save(); g.globalCompositeOperation = 'screen'; const gr = g.createLinearGradient(40, 0, 130, 0); gr.addColorStop(0, 'rgba(255,240,170,.55)'); gr.addColorStop(1, 'rgba(255,240,170,0)'); g.fillStyle = gr; path([[40, -2], [130, -24], [130, 26], [40, 6]]); g.fill(); g.restore();
  P('M -44 2 L -56 -13 Q -48 0 -56 17 Z', '#c8494f'); rr(-44, -15, 86, 34, 17, grad(0, -15, 0, 19, [[0, '#ffe078'], [1, '#d89038']])); rr(-12, -29, 28, 17, [8, 8, 0, 0], '#e8a840'); line([[8, -29], [8, -38], [15, -38]], '#8a5a48', 2.6);
  for (const a of [-22, 0, 22]) { ell(a, 1, 8, 8, '#8a5a48'); ell(a, 1, 6, 6, '#a8e4ec'); ell(a - 2, -1, 1.8, 1.8, '#fff'); } person(22, 8, .55, '#c8494f'); line([[-34, 12], [30, 12]], '#c07c34', 1.6);
  for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(-64 - i * 10, 2 - i * 2 + R(-4, 4), 1.5 + i * .4, 0, TAU); stroke('#e0ffff', 1, .8); }
}); }
function reefTown() {
  // back layer: small pods on high pinnacles, hazed by water
  ledge(452, 962, 84, 110); ledge(692, 912, 70, 160); ledge(1208, 930, 108, 140);
  haze('#3f98ac', .28); ledge(1056, 884, 70, 170); pod(1058, 852, 22, { kind: 3, cap: '#48728e' }); haze('#000000', 0);
  // ledges for the main town
  ledge(352, 984, 130, 70); ledge(580, 996, 250, 70); ledge(806, 1002, 215, 66); ledge(978, 960, 140, 100); ledge(1130, 998, 160, 70);
  // tubes first: their ends hide under the collars
  tube2([[382, 940], [412, 956], [436, 932], [470, 934]]);
  tube2([[650, 944], [682, 954], [704, 955], [730, 950]]);
  tube2([[690, 878], [722, 862], [748, 866], [768, 884]]);
  tube2([[881, 954], [896, 962], [906, 938], [926, 932]]);
  tube2([[1030, 932], [1052, 940], [1062, 952], [1086, 944]]);
  tube2([[1160, 922], [1178, 914], [1180, 884], [1200, 885]]);
  pod(352, 936, 32, { shirt: '#f0b050' });
  capsule(562, 968, 188, 66);
  pod(694, 880, 27, { kind: 2, cap: '#e8b450' });
  greenhouse(978, 946, 56);
  workshop(1122, 968, 84, 112);
  pod(1222, 885, 28, { kind: 4 });
  domeTower(806, 966);
  for (const [a, b] of [[382, 940], [468, 934], [654, 944], [728, 950], [884, 954], [924, 932], [1032, 932], [1080, 944], [1164, 921]]) collar(a, b);
  collar(720, 869); collar(1197, 885);
  sub(968, 836, .95);
}
