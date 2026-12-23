// ---- appliqued objects; (x,y) is always the foot of the thing ----
const INK = '#3a2740', CREAM = '#f7ead0', GOLD = '#e9bc55';
const shade = (x, y, rx, ry = rx * .28, a = .3) => dye(x + rx * .2, y + 1, rx, ry, '#1d0f35', a);
const fill = (p, col) => { trace(p); g.fillStyle = col; g.fill(); };
const poly = (x, y, s, pts) => pts.map(q => [x + q[0] * s, y + q[1] * s]);
const sat = (p, col, o = {}) => satin(p, col, { w: 1.7, len: 9, shadow: .25, ...o });

function win(x, y, w = 5, h = 6, lamp = true, arch = false) {
  const p = arch ? [[x - w / 2, y], [x - w / 2, y - h * .7], [x - w / 4, y - h], [x + w / 4, y - h], [x + w / 2, y - h * .7], [x + w / 2, y]] : [[x - w / 2, y], [x - w / 2, y - h], [x + w / 2, y - h], [x + w / 2, y]];
  fill(p, lamp ? '#ffd469' : '#4d5f86'); line(x - w * .25, y - h * .65, x - w * .1, y - h * .85, '#fff6cf', 1);
  g.lineWidth = 1.2; g.strokeStyle = '#5b3a32'; trace(p); g.stroke();
  line(x, y - h, x, y, '#5b3a32', .8); line(x - w / 2, y - h / 2, x + w / 2, y - h / 2, '#5b3a32', .8);
  line(x - w * .7, y + 1, x + w * .7, y + 1, CREAM, 1.6);
}
function door(x, y, w, h, col) {
  const p = [[x - w / 2, y], [x - w / 2, y - h * .65], [x - w * .28, y - h], [x + w * .28, y - h], [x + w / 2, y - h * .65], [x + w / 2, y]];
  sat(p, col, { a: Math.PI / 2, w: 1.3, shadow: 0 }); stem(p, lit(col, -.4), .8); knot(x + w * .2, y - h * .42, 1, GOLD, false);
}
// rows of stitched scallop tiles inside any roof outline
function tiles(p, col, t = 4.6) {
  g.save(); g.shadowColor = 'rgba(30,12,50,.4)'; g.shadowBlur = 4 * SS; g.shadowOffsetY = 3 * SS; fill(p, lit(col, -.2)); g.restore();
  g.save(); trace(p); g.clip(); const [x0, y0, x1, y1] = bbox(p);
  let row = 0;
  for (let y = y0 - 1; y < y1 + t; y += t * .7, row++) for (let x = x0 - t + (row % 2) * t / 2; x < x1 + t; x += t) {
    const k = R(-.14, .12) + .14 - (x - x0) / (x1 - x0 + 1) * .24, c = lit(col, k);
    g.beginPath(); g.moveTo(x - t / 2, y - t * .5); g.lineTo(x - t / 2, y); g.quadraticCurveTo(x, y + t * .75, x + t / 2, y); g.lineTo(x + t / 2, y - t * .5); g.fillStyle = c; g.fill();
    g.lineWidth = .9; g.strokeStyle = lit(col, -.4); g.beginPath(); g.moveTo(x - t / 2, y); g.quadraticCurveTo(x, y + t * .75, x + t / 2, y); g.stroke();
    line(x - t * .18, y - t * .3, x - t * .18, y + t * .1, lit(c, .35), .8, .8);
  }
  g.restore(); g.lineWidth = .8; g.strokeStyle = lit(col, -.45); trace(p); g.stroke();
}
function smoke(x, y) { stem(smooth([[x, y], [x + 4, y - 6], [x - 1, y - 12], [x + 5, y - 19], [x + 12, y - 22]], false, 6), '#f4efe6', 1.1); knot(x + 15, y - 24, 1.8, '#fbf7ef', false); }

// gabled cottage; kind sets the roof
function cottage(x, y, o = {}) {
  const { w = 34, h = 19, wall = '#f2dfba', roof = '#b25444', kind = 'tile', timber = false, smoking = false, flip = rnd() < .5, rh = h * .95 } = o;
  shade(x, y, w * .75, 7, .38);
  const d = flip ? -1 : 1, l = x - w / 2, r = x + w / 2;
  const chim = x + d * w * .24;
  sat([[chim - 3.5, y - h - 3], [chim - 3.5, y - h - rh * .9], [chim + 3.5, y - h - rh * .9], [chim + 3.5, y - h - 3]], '#a8705c', { w: 1.4, len: 4, shadow: 0 });
  sat([[l, y], [l, y - h], [r, y - h], [r, y]], wall, { a: Math.PI / 2, w: 1.6, len: 8 });
  if (timber) { const c = '#7a4a34'; [l + 1, x - w * .14, x + w * .2, r - 1].forEach(q => stitch(q, y - 1, q, y - h, c, 1.7, 0)); stitch(l, y - h * .55, r, y - h * .55, c, 1.6, 0); stitch(l + 1, y - h * .55, x - w * .14, y - h, c, 1.4, 0); stitch(r - 1, y - h * .55, x + w * .2, y - h, c, 1.4, 0); }
  door(x - d * w * .2, y, w * .2, h * .66, pick(['#6b4a86', '#3f7a70', '#9a4a3c', '#3f5f94']));
  win(x + d * w * .18, y - h * .25, w * .17, h * .36); if (w > 33) win(x + d * w * .38, y - h * .25, w * .12, h * .32);
  const top = y - h - rh;
  const rp = kind === 'thatch'
    ? smooth([[l - 6, y - h + 4], [l - 1, y - h - rh * .55], [l + w * .2, top], [r - w * .2, top + 1], [r + 1, y - h - rh * .55], [r + 6, y - h + 4], [x + w * .18, y - h + 1], [x, y - h + 3], [x - w * .2, y - h + 1]], true, 5)
    : [[l - 5, y - h + 3], [l + w * .17, top], [r - w * .17, top], [r + 5, y - h + 3]];
  if (kind === 'thatch') {
    g.save(); g.shadowColor = 'rgba(30,12,50,.4)'; g.shadowBlur = 4 * SS; g.shadowOffsetY = 3 * SS; fill(rp, lit(roof, -.2)); g.restore();
    g.save(); trace(rp); g.clip();
    for (let i = 0; i < w * 5; i++) { const px = R(l - 6, r + 6), py = R(top - 3, y - h), lean = (px - x) * .14, c = lit(roof, R(-.2, .3) - (px - x) / w * .25); line(px, py, px + lean, py + R(5, 9), c, R(.9, 1.6)); }
    g.restore();
    [y - h - rh * .28, y - h - rh * .72].forEach(q => walk([[l - 2, q], [r + 2, q]], 5, px => { stitch(px - 2, q - 2, px + 2, q + 2, '#8a5a2c', .9, 0); stitch(px + 2, q - 2, px - 2, q + 2, '#8a5a2c', .9, 0); }));
    stem(smooth([[l + w * .18, top + 1], [x, top - 1], [r - w * .18, top + 1]], false), lit(roof, -.25), 1.8);
    walk([[l - 5, y - h + 3], [r + 5, y - h + 3]], 2.4, (px, py) => line(px, py - 1, px + R(-1, 1), py + R(1, 3), lit(roof, R(-.1, .25)), .9));
  } else { tiles(rp, roof, Math.max(4.2, w / 8)); stem([[l + w * .17, top], [r - w * .17, top]], lit(roof, .35), 1.4); stem([[l - 5, y - h + 3], [r + 5, y - h + 3]], lit(roof, -.3), 1.1); }
  if (w > 36 && kind !== 'thatch') { const dx = x + d * w * .1, dy = y - h - rh * .2; sat([[dx - 5, dy], [dx - 5, dy - 6], [dx + 5, dy - 6], [dx + 5, dy]], wall, { shadow: .2 }); win(dx, dy, 5, 5); tiles([[dx - 8, dy - 5], [dx, dy - 12], [dx + 8, dy - 5]], roof, 3.5); }
  if (smoking) smoke(chim, y - h - rh * .9 - 2);
}
// curved dark-tile roof
function croof(x, y, w, h, col = '#39415e') {
  const p = smooth([[x - w / 2 - 5, y - 5], [x - w * .36, y], [x, y + 1], [x + w * .36, y], [x + w / 2 + 5, y - 5], [x + w * .3, y - h * .42], [x + w * .2, y - h], [x - w * .2, y - h], [x - w * .3, y - h * .42]], true, 4);
  tiles(p, col, 4);
  g.save(); trace(p); g.clip(); for (let i = -3; i <= 3; i++) line(x + i * w * .06, y - h, x + i * w * .17, y, lit(col, -.3), 1.2); g.restore();
  stem(smooth([[x - w * .24, y - h - 2], [x - w * .1, y - h], [x + w * .1, y - h], [x + w * .24, y - h - 2]], false), '#8b93b4', 1.5);
  stem(smooth([[x - w / 2 - 6, y - 7], [x - w * .34, y], [x, y + 1], [x + w * .34, y], [x + w / 2 + 6, y - 7]], false), '#c9a25a', 1);
}
function lhouse(x, y, w = 34, h = 15, wall = '#efe4cc', o = {}) {
  const roof = o.roof || pick(['#39415e', '#2f5560', '#4a3f5c', '#33495c']);
  if (o.wing) { const wx = x + o.wing * w * .66; lhouse(wx, y - 1, w * .55, h * .72, '#e8d4b0', { roof }); }
  if (o.two) { sat([[x - w * .34, y - h - 6], [x - w * .34, y - h * 2 - 8], [x + w * .34, y - h * 2 - 8], [x + w * .34, y - h - 6]], wall, { a: Math.PI / 2 }); }
  shade(x, y, w * .75, 6, .38);
  sat([[x - w / 2 - 3, y], [x - w / 2 - 3, y - 4], [x + w / 2 + 3, y - 4], [x + w / 2 + 3, y]], '#a9a7b4', { w: 1.3, shadow: .15 });
  sat([[x - w / 2, y - 4], [x - w / 2, y - 4 - h], [x + w / 2, y - 4 - h], [x + w / 2, y - 4]], wall, { a: Math.PI / 2 });
  [-.5, -.17, .17, .5].forEach(k => stitch(x + k * w, y - 4, x + k * w, y - 4 - h, '#9c3f37', 1.8, 0));
  door(x, y - 4, w * .2, h * .8, '#8a3a34'); win(x - w * .33, y - 8, w * .16, h * .42); win(x + w * .33, y - 8, w * .16, h * .42);
  croof(x, y - 3 - h, w + 8, h * (o.two ? .8 : 1.05), roof);
  if (o.two) { sat([[x - w * .3, y - h * 1.75], [x - w * .3, y - h * 2.45], [x + w * .3, y - h * 2.45], [x + w * .3, y - h * 1.75]], wall, { a: Math.PI / 2, shadow: .1 }); [-.16, .16].forEach(k => win(x + k * w, y - h * 1.85, w * .14, h * .5, true, true)); stem([[x - w * .34, y - h * 1.78], [x + w * .34, y - h * 1.78]], '#9c3f37', 1.3); croof(x, y - h * 2.4, w * .82, h, roof); }
}
function pagoda(x, y, s = 1) {
  shade(x, y, 36 * s, 9, .4);
  sat(poly(x, y, s, [[-30, 0], [-26, -8], [26, -8], [30, 0]]), '#b9b2bd', { w: 1.5 });
  let yy = y - 8 * s;
  [44, 36, 28, 21].forEach((w, i) => { const ww = w * s * .72, h = 13 * s;
    sat([[x - ww / 2, yy], [x - ww / 2, yy - h], [x + ww / 2, yy - h], [x + ww / 2, yy]], '#b8463c', { a: Math.PI / 2, shadow: .15 });
    win(x - ww * .2, yy - 2, 5 * s, 8 * s, true, true); win(x + ww * .2, yy - 2, 5 * s, 8 * s, true, true);
    croof(x, yy - h + 2, w * s, 10 * s); yy -= h + 6 * s; });
  stitch(x, yy + 4, x, yy - 18 * s, GOLD, 2.4); [0, 5, 10].forEach(k => knot(x, yy - k * s - 3, (3.4 - k * .16) * s, GOLD)); knot(x, yy - 19 * s, 2.2 * s, GOLD);
}
function adobe(x, y, w = 34, h = 22, o = {}) {
  const col = o.col || pick(['#f1d7a8', '#f6e3bd', '#e8c492', '#efd0a0']);
  shade(x + 6, y, w * .85, 7, .4);
  sat([[x + w / 2, y], [x + w / 2 + 8, y - 6], [x + w / 2 + 8, y - h - 5], [x + w / 2, y - h]], lit(col, -.2), { a: 1.2, shadow: .15 });
  sat([[x - w / 2, y - h], [x - w / 2 + 8, y - h - 6], [x + w / 2 + 8, y - h - 5], [x + w / 2, y - h]], lit(col, -.07), { a: -.2, shadow: 0 });
  sat([[x - w / 2, y], [x - w / 2 + 1, y - h - 2], [x + w / 2, y - h - 2], [x + w / 2, y]], col, { a: 0, w: 1.8, len: 11, shadow: .1, jit: .03, sheen: .1 });
  for (let px = x - w / 2; px < x + w / 2 - 2; px += 7) sat([[px, y - h - 1], [px, y - h - 6], [px + 4, y - h - 6], [px + 4, y - h - 1]], lit(col, .1), { shadow: .15, w: 1.2 });
  for (let px = x - w / 2 + 5; px < x + w / 2 - 3; px += 12) { line(px + 1, y - h + 6, px + 3, y - h + 9, 'rgba(60,30,30,.4)', 2.2); knot(px, y - h + 5, 1.2, '#7b4a34', false); }
  door(x - w * .16, y, w * .22, h * .55, pick(['#2f8d8a', '#3b6fa0', '#8b4b32']));
  win(x + w * .23, y - h * .2, 8, 11, rnd() < .5, true); if (h > 25) { win(x - w * .2, y - h * .62, 6, 7, false, true); win(x + w * .2, y - h * .62, 6, 7, true, true); }
  if (o.dome) { const p = [[x - 3, y - h - 5], ...Array.from({ length: 9 }, (_, i) => [x + 7 - Math.cos(i / 8 * Math.PI) * 11, y - h - 7 - Math.sin(i / 8 * Math.PI) * 12]), [x + 18, y - h - 5]]; sat(p, '#f8ead0', { a: 1.3 }); knot(x + 7, y - h - 20, 1.8, GOLD); }
  if (o.awn) { for (let i = 0; i < 5; i++) sat([[x - w / 2 - 2 + i * 5, y - h * .58], [x - w / 2 + 3 + i * 5, y - h * .58], [x - w / 2 + 2 + i * 5, y - h * .4], [x - w / 2 - 3 + i * 5, y - h * .4]], i % 2 ? CREAM : '#c4523f', { shadow: .1, a: 1.57, w: 1.2 }); }
}
// Viking longhouse: bowed snow roof, carved ends
function longhouse(x, y, w = 52, s = 1) {
  s *= 1.08; w *= 1.16; const h = 12 * s, rh = 24 * s;
  shade(x + 4, y, w * .7, 8, .4);
  sat([[x - w / 2, y], [x - w / 2 + 2, y - h], [x + w / 2 - 2, y - h], [x + w / 2, y]], '#8b5a3c', { a: 0, w: 1.6, len: 12 });
  for (let px = x - w / 2 + 3; px < x + w / 2; px += 6) stitch(px, y - 1, px, y - h + 1, '#5e3a2a', 1.2, 0);
  door(x - w * .08, y, 8 * s, h, '#5a3428'); win(x + w * .2, y - 2, 5, 6); win(x - w * .32, y - 2, 5, 6);
  const top = smooth([[x - w / 2 - 6, y - h + 2], [x - w * .36, y - h - rh * .62], [x - w * .3, y - h - rh], [x, y - h - rh * .72], [x + w * .3, y - h - rh], [x + w * .36, y - h - rh * .62], [x + w / 2 + 6, y - h + 2], [x, y - h - 3]], true, 5);
  tiles(top, '#7a5140', 4.2);
  const snow = smooth([[x - w * .42, y - h - rh * .42], [x - w * .3, y - h - rh - 1], [x, y - h - rh * .72 - 1], [x + w * .3, y - h - rh - 1], [x + w * .42, y - h - rh * .42], [x + w * .24, y - h - rh * .5], [x + w * .1, y - h - rh * .3], [x - w * .08, y - h - rh * .44], [x - w * .25, y - h - rh * .32]], true, 4);
  sat(snow, '#f3f6fb', { a: -.25, shadow: .2, jit: .02, grad: .25 });
  [-1, 1].forEach(d => { const bx = x + d * w * .3, by = y - h - rh; chain(smooth([[bx - d * 3, by + 3], [bx + d * 1, by - 2], [bx + d * 4, by - 6], [bx + d * 8, by - 5]], false), '#5e3726', 1.4); knot(bx + d * 8, by - 5, 2, '#5e3726'); });
  stem(smooth([[x - w / 2 - 6, y - h + 2], [x, y - h - 3], [x + w / 2 + 6, y - h + 2]], false), '#4d2e22', 1.3);
  if (rnd() < .7) smoke(x + 2, y - h - rh * .75);
}
// ---- trees ----
function spruce(x, y, s = 1, snow = false) {
  shade(x + 2, y, 11 * s, 4, .35); stitch(x, y, x, y - 6 * s, '#6b4630', 3 * s);
  const col = pick(['#2f6b5c', '#25584f', '#3b7a63', '#2e6350']);
  for (let t = 0; t < 5; t++) {
    const yy = y - (5 + t * 6.2) * s, hw = (13 - t * 2.1) * s;
    for (let i = -hw; i <= hw; i += 2.1) { const k = i / hw; stitch(x + i * .18, yy - 8 * s, x + i, yy + (1 - Math.abs(k)) * 2 - 1 + R(-1, 1), lit(col, .14 - k * .2 + R(-.06, .06)), 1.7 * s, .22); }
    if (snow) for (let i = -hw * .7; i <= hw * .4; i += 3) knot(x + i, yy - 4.5 * s + Math.abs(i) * .25, R(1, 1.8) * s, '#f2f6fc', false);
  }
  knot(x, y - 38 * s, 1.5 * s, snow ? '#fff' : lit(col, .3), false);
}
function oak(x, y, s = 1, col = pick(['#5f9a48', '#4c8a46', '#77a84a', '#3f7d4a'])) {
  shade(x + 4, y, 17 * s, 6, .38);
  stitch(x - 1, y, x, y - 13 * s, '#7a4d32', 4.2 * s); stitch(x, y - 8 * s, x - 6 * s, y - 16 * s, '#7a4d32', 2 * s); stitch(x, y - 9 * s, x + 6 * s, y - 17 * s, '#6b422c', 2 * s);
  const cl = [[0, -28, 12], [-10, -20, 10], [10, -21, 10], [0, -18, 9]];
  cl.forEach(([dx, dy, r]) => { const cx = x + dx * s, cy = y + dy * s; fill(ell(cx, cy, r * s, r * .88 * s), lit(col, -.28));
    for (let i = 0; i < r * 2.6; i++) { const a = R(0, TAU), q = Math.sqrt(rnd()) * r * s * .95, px = cx + Math.cos(a) * q, py = cy + Math.sin(a) * q * .88; daisy(px, py, Math.atan2(py - cy, px - cx) + R(-.6, .6), 5.2 * s, lit(col, -((px - cx) + (py - cy) * 1.6) / (r * s) * .14 + R(-.08, .08)), 1); } });
}
function blossom(x, y, s = 1) {
  shade(x + 3, y, 16 * s, 5, .32);
  stem(smooth([[x, y], [x - 2 * s, y - 9 * s], [x + 2 * s, y - 16 * s]], false), '#5f3b38', 2.6 * s);
  stem([[x - s, y - 10 * s], [x - 9 * s, y - 18 * s]], '#5f3b38', 1.5 * s); stem([[x, y - 12 * s], [x + 10 * s, y - 20 * s]], '#5f3b38', 1.5 * s);
  const col = pick(['#ef9ab5', '#f4aec4', '#e8859f']);
  [[0, -24, 11], [-10, -19, 8], [10, -20, 9]].forEach(([dx, dy, r]) => { for (let i = 0; i < r * 4; i++) { const a = R(0, TAU), q = Math.sqrt(rnd()) * r * s, px = x + dx * s + Math.cos(a) * q, py = y + dy * s + Math.sin(a) * q * .75; knot(px, py, R(1.5, 2.5) * s, lit(col, -(q * Math.sin(a)) / r / s * -.0 + (-Math.sin(a) * q / (r * s)) * .3 + R(-.05, .12)), i < r * 2); } });
  for (let i = 0; i < 7; i++) knot(x + R(-18, 20) * s, y + R(-3, 5), 1.1, '#f7c3d2', false);
}
function palm(x, y, s = 1, lean = R(-9, 9)) {
  shade(x + 8 * s, y, 18 * s, 5, .34);
  const trunk = smooth([[x, y], [x + lean * .25 * s, y - 16 * s], [x + lean * s, y - 36 * s]], false, 8);
  walk(trunk, 3.3, (px, py, ux, uy, n) => { const w = (4.4 - n * .14) * s; stitch(px - w * .8, py - 1, px + w * .2, py + 1.4, '#a8703f', 1.8 * s, .2); stitch(px + w * .8, py - 1, px - w * .2, py + 1.4, '#7d4e32', 1.8 * s, .2); });
  const [tx, ty] = trunk[trunk.length - 1];
  [-2.9, -2.3, -1.6, -.9, -.25, .35, 2.75].forEach((a, i) => {
    const L = R(19, 25) * s, sp = smooth([[tx, ty], [tx + Math.cos(a) * L * .55, ty + Math.sin(a) * L * .5 - 4 * s], [tx + Math.cos(a) * L, ty + Math.sin(a) * L * .45 + 7 * s]], false, 8);
    const col = pick(['#3f8f4c', '#57a352', '#2f7a48']);
    walk(sp, 2.1, (px, py, ux, uy, n) => { const l = Math.sin(Math.min(1, (n + 2) / 14) * Math.PI * .9) * 7.5 * s + 1.5; stitch(px, py, px + (ux * .8 - uy * .7) * l, py + (uy * .8 + ux * .7) * l + 1, lit(col, .1), 1.3, .15); stitch(px, py, px + (ux * .8 + uy * .7) * l, py + (uy * .8 - ux * .7) * l + 1, lit(col, -.08), 1.3, .15); });
    stem(sp, '#a9bf5a', .8);
  });
  [[-3, 2], [3, 3], [0, 5]].forEach(([a, b]) => knot(tx + a * s, ty + b * s, 2.6 * s, '#b86b2c'));
}
function bush(x, y, s = 1, col = '#5c9a4a', flowers) { shade(x, y, 9 * s, 3, .3); for (let i = 0; i < 16; i++) { const dx = R(-7, 7) * s, dy = -R(1, 8) * s * (1 - Math.abs(dx) / 11 / s); knot(x + dx, y + dy, R(2, 3) * s, lit(col, -dy / 30 - dx / 40 - .06), false); } if (flowers) for (let i = 0; i < 4; i++) knot(x + R(-6, 6) * s, y - R(2, 8) * s, 1.3, flowers); }
function flower(x, y, col) { stitch(x, y, x, y - 4, '#5d8f3e', 1, 0); for (let i = 0; i < 5; i++) daisy(x, y - 5, i * TAU / 5, 3, col, .7); knot(x, y - 5, 1, GOLD, false); }
function rock(x, y, s = 1, col = '#9a94a6') { shade(x + 2, y, 10 * s, 3.5, .35); const p = smooth([[x - 9 * s, y], [x - 6 * s, y - 7 * s], [x, y - 9 * s], [x + 7 * s, y - 5 * s], [x + 9 * s, y]], true, 5); sat(p, col, { a: -.6, w: 1.6, len: 6, grad: .35 }); stem(smooth([[x - 2 * s, y - 8 * s], [x, y - 4 * s], [x + 3 * s, y - 2 * s]], false), lit(col, -.3), .8); }
// ---- people and animals ----
function person(x, y, col = pick(['#c4523f', '#3f6fa8', '#7b5a9c', '#d99a32', '#3f8a6a'])) {
  shade(x, y, 4, 1.6, .4); stitch(x - 1.3, y - 3, x - 2, y, INK, 1.5, 0); stitch(x + 1.3, y - 3, x + 2, y, INK, 1.5, 0);
  fill([[x - 3.6, y - 2.6], [x - 2, y - 9], [x + 2, y - 9], [x + 3.6, y - 2.6]], col); line(x - 1, y - 8, x - 2.2, y - 3.5, lit(col, .4), .9);
  knot(x, y - 11, 2.4, '#efc199', false); fill([[x - 2.8, y - 11.5], [x - 1.5, y - 14], [x + 1.5, y - 14], [x + 2.8, y - 11.5]], lit(col, -.3));
}
const blob = (x, y, s, d, pts, col, a = 0, o = {}) => sat(smooth(pts.map(q => [x + q[0] * s * d, y + q[1] * s]), true, 5), col, { a: a * d, w: 1.3, len: 5, ...o });
function sheep(x, y, d = 1, s = 1) {
  shade(x, y, 11 * s, 3.5, .35); [-6, -3, 4, 7].forEach(k => stitch(x + k * s * d, y - 5 * s, x + k * s * d, y, '#4a3540', 1.7 * s, 0));
  fill(ell(x, y - 9 * s, 10 * s, 6.5 * s), '#ddd2c0');
  for (let i = 0; i < 26; i++) { const a = R(0, TAU), q = Math.sqrt(rnd()); knot(x + Math.cos(a) * q * 9.5 * s, y - 9 * s + Math.sin(a) * q * 6 * s, 2.5 * s, lit('#f6f0e2', Math.sin(a) * q * -.14), false); }
  fill(ell(x + 11 * s * d, y - 11 * s, 3.6 * s, 4.2 * s, -.5 * d), '#4a3540'); daisy(x + 9.5 * s * d, y - 14 * s, d > 0 ? 3.4 : -.3, 4.5 * s, '#4a3540', 1); knot(x + 9 * s * d, y - 14.5 * s, 2.2 * s, '#f6f0e2', false); knot(x + 12 * s * d, y - 12 * s, .7, '#fff', false);
}
function camel(x, y, d = 1, s = 1) {
  const col = '#c68a4c'; shade(x, y, 19 * s, 4.5, .36);
  [[-10, -13, -12], [-6, -13, -5], [7, -13, 6], [11, -13, 13]].forEach(([a, b, c], i) => { stem(smooth([[x + a * s * d, y + b * s], [x + (a + c) / 2 * s * d, y - 7 * s], [x + c * s * d, y - 1]], false), i % 2 ? col : lit(col, -.22), 1.9 * s); knot(x + c * s * d, y, 1.6 * s, '#6e4730', false); });
  blob(x, y, s, d, [[-15, -17], [-10, -24], [-6, -23], [-2, -31], [3, -30], [7, -22], [13, -22], [15, -16], [8, -11], [-8, -11]], col, .3);
  blob(x, y, s, d, [[9, -20], [14, -22], [18, -30], [18, -37], [23, -39], [30, -35], [29, -32], [23, -31], [22, -24], [17, -16], [11, -14]], col, -1);
  daisy(x + 19 * s * d, y - 37 * s, d > 0 ? -2.1 : -1, 4 * s, '#a86f3c', 1); knot(x + 23 * s * d, y - 36 * s, .9, INK, false);
  stem(smooth([[x - 14 * s * d, y - 18 * s], [x - 18 * s * d, y - 13 * s], [x - 17 * s * d, y - 8 * s]], false), '#8a5a34', 1.1);
  const sad = smooth([[x - 8 * s * d, y - 23 * s], [x + 6 * s * d, y - 23 * s], [x + 7 * s * d, y - 13 * s], [x - 8 * s * d, y - 13 * s]], true, 4); sat(sad, '#b8463c', { a: 1.57, w: 1.2 }); running(sad, GOLD, 1, 3, 2, true);
}
function deer(x, y, d = 1, s = 1, antlers = true) {
  const col = '#bd7a45'; shade(x, y, 20 * s, 5, .36);
  [[-11, -9], [-7, -12], [8, 6], [12, 13]].forEach(([a, c], i) => { stem(smooth([[x + a * s * d, y - 17 * s], [x + (a + c) / 2 * s * d - d, y - 8 * s], [x + c * s * d, y - 1]], false), i % 2 ? col : lit(col, -.25), 1.7 * s); knot(x + c * s * d, y, 1.5 * s, INK, false); });
  blob(x, y, s, d, [[-16, -22], [-9, -27], [4, -25], [11, -28], [15, -20], [9, -13], [-6, -14], [-14, -16]], col, .2);
  blob(x, y, s, d, [[8, -24], [13, -37], [17, -41], [21, -38], [18, -32], [15, -19]], col, -1.1);
  blob(x, y, s, d, [[15, -42], [20, -44], [28, -36], [26, -34], [18, -35]], col, .6);
  blob(x, y, s, d, [[-12, -16], [-4, -15], [6, -15], [8, -18], [-10, -20]], '#efd6ad', 0, { shadow: 0 });
  blob(x, y, s, d, [[-16, -23], [-19, -27], [-14, -25], [-13, -21]], '#f7ead0', 1, { shadow: .1 });
  daisy(x + 15 * s * d, y - 42 * s, d > 0 ? -2.4 : -.7, 8 * s, col, 1.2); knot(x + 21 * s * d, y - 40 * s, 1.1 * s, INK, false); knot(x + 27.5 * s * d, y - 35.5 * s, 1.5 * s, INK, false);
  if (antlers) { const c = '#f0d9a8', P = (a, b) => [x + a * s * d, y + b * s]; stem(smooth([P(17, -44), P(14, -53), P(18, -61), P(24, -63)], false), c, 1.3 * s); stem([P(15, -51), P(9, -57)], c, 1.1 * s); stem([P(16, -57), P(12, -64)], c, 1.1 * s); stem([P(14.5, -50), P(21, -54)], c, 1 * s); }
  else for (let i = 0; i < 9; i++) knot(x + R(-11, 7) * s * d, y - R(19, 25) * s, 1.1, CREAM, false);
}
function fox(x, y, d = 1, s = 1) {
  const col = '#dd7030'; shade(x, y, 20 * s, 4, .36);
  [-7, -2, 6, 10].forEach((k, i) => { stitch(x + k * s * d, y - 8 * s, x + k * s * d, y - 1, i % 2 ? '#4b2b2a' : '#6a3a2a', 2.4 * s, 0); });
  blob(x, y, s, d, [[-8, -12], [-16, -20], [-26, -19], [-33, -10], [-24, -9], [-15, -8], [-9, -7]], col, .5);
  blob(x, y, s, d, [[-33, -10], [-28, -16], [-23, -14], [-25, -9]], CREAM, .5, { shadow: .1 });
  blob(x, y, s, d, [[-11, -12], [-4, -17], [8, -16], [13, -12], [8, -6], [-7, -6]], col, .15);
  blob(x, y, s, d, [[6, -14], [8, -24], [11, -20], [15, -21], [19, -26], [19, -18], [27, -12], [18, -10], [10, -9]], col, -.5);
  blob(x, y, s, d, [[11, -11], [19, -13], [26, -12], [18, -9], [11, -6]], CREAM, 0, { shadow: 0 });
  knot(x + 17 * s * d, y - 16 * s, 1.1 * s, INK, false); knot(x + 27 * s * d, y - 12 * s, 1.5 * s, INK, false); daisy(x + 9 * s * d, y - 21 * s, -1.75, 3.5 * s, '#4b2b2a', .8);
}
function bear(x, y, d = 1, s = 1) {
  const col = '#7b4c34'; shade(x, y, 28 * s, 7, .42);
  blob(x, y, s, d, [[-14, -16], [-7, -14], [-9, 0], [-17, 0]], lit(col, -.25), 1.5); blob(x, y, s, d, [[8, -16], [15, -15], [14, 0], [6, 0]], lit(col, -.25), 1.5);
  blob(x, y, s, d, [[-25, -20], [-20, -32], [-8, -35], [2, -31], [10, -34], [19, -27], [18, -13], [8, -9], [-15, -9], [-24, -10]], col, .5, { len: 6 });
  blob(x, y, s, d, [[-23, -18], [-14, -17], [-16, 0], [-25, 0]], col, 1.3); blob(x, y, s, d, [[12, -20], [21, -19], [22, 0], [13, 0]], col, 1.6);
  blob(x, y, s, d, [[15, -32], [22, -37], [30, -34], [32, -27], [39, -23], [37, -18], [28, -18], [18, -18]], lit(col, .07), -.4);
  blob(x, y, s, d, [[30, -26], [39, -23], [37, -19], [29, -19]], '#d3a878', 0, { shadow: 0 });
  [[19, -36], [28, -35]].forEach(([a, b]) => { knot(x + a * s * d, y + b * s, 3.6 * s, col); knot(x + a * s * d, y + b * s, 1.6 * s, '#c78f6c', false); });
  knot(x + 28 * s * d, y - 28 * s, 1.3 * s, '#160c14', false); knot(x + 38.5 * s * d, y - 22.5 * s, 2 * s, '#160c14', false);
}
function rabbit(x, y, d = 1, s = 1) {
  const col = '#c9b09a'; shade(x, y, 10 * s, 3, .35);
  blob(x, y, s, d, [[-9, -3], [-7, -11], [0, -12], [6, -8], [6, -1], [-6, 0]], col, .3);
  [[3, -1.75], [6, -1.25]].forEach(([a, r]) => daisy(x + a * s * d, y - 13 * s, d > 0 ? r : -Math.PI - r, 9 * s, col, 1.2));
  knot(x + 6 * s * d, y - 11 * s, 4.6 * s, col); knot(x + 8 * s * d, y - 12 * s, .9 * s, INK, false); knot(x - 9 * s * d, y - 5 * s, 3 * s, '#fbf4e8');
}
function owl(x, y, s = 1) {
  blob(x, y, s, 1, [[-9, -18], [-10, -28], [-5, -26], [0, -27], [5, -26], [10, -28], [9, -18], [7, -5], [0, -2], [-7, -5]], '#a87a50', 1.57);
  blob(x, y, s, 1, [[-5, -13], [0, -15], [5, -13], [4, -5], [0, -3], [-4, -5]], '#ecd9b4', 1.57, { shadow: 0 });
  for (let i = 0; i < 8; i++) { const a = x + R(-3, 3) * s, b = y - R(5, 12) * s; stitch(a - 1.5, b - 1, a, b + 1, '#8a5f3e', .8, 0); stitch(a + 1.5, b - 1, a, b + 1, '#8a5f3e', .8, 0); }
  [-1, 1].forEach(k => { fill(ell(x + k * 3.8 * s, y - 20 * s, 4.2 * s, 4.2 * s), CREAM); knot(x + k * 3.8 * s, y - 20 * s, 2.7 * s, '#f0a82c', false); knot(x + k * 3.6 * s, y - 20 * s, 1.5 * s, '#1a0e18', false); blob(x + k * 8 * s, y, s, k, [[-1, -17], [3, -11], [1, -3], [-2, -8]], '#7a5238', 1.3); });
  fill([[x - 1.6 * s, y - 18 * s], [x + 1.6 * s, y - 18 * s], [x, y - 14 * s]], '#e8a030');
}
function fish(x, y, d = 1, s = 1, col = pick(['#f08a3c', '#f2c94c', '#e8607a', '#8ad0d8', '#f4f0e0'])) {
  blob(x, y, s, d, [[-6, 0], [-12, -5], [-10, 0], [-12, 5]], lit(col, -.12), .5, { shadow: .2 });
  blob(x, y, s, d, [[-7, 0], [-1, -5], [6, -3], [9, 0], [6, 3], [-1, 5]], col, 1.2, { shadow: .25 });
  stitch(x - 1 * s * d, y - 3 * s, x - 1 * s * d, y + 3 * s, CREAM, 1.2, 0); knot(x + 5 * s * d, y - 1, 1.1 * s, INK, false);
}
