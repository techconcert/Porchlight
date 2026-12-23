// Buildings, plants, boats, props. All front-on, slightly from above, lit from upper left.
const P = (x, y, s, pts) => pts.map(([a, b]) => [x + a * s, y + b * s]);

function windowAt(x, y, w, h, o = {}) {
  const p = o.round ? [[x - w / 2, y + h / 2], [x - w / 2, y - h * .15], [x - w * .3, y - h * .45], [x, y - h / 2], [x + w * .3, y - h * .45], [x + w / 2, y - h * .15], [x + w / 2, y + h / 2]] : [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]];
  if (o.glow !== false) blot(x, y, w * 1.5, '#ffd36a', .28);
  paint(p, o.col || '#f7c35c', { ink: .9, light: .5, edge: 1, gran: .1 });
  line([[x, y - h / 2], [x, y + h / 2]], .7); line([[x - w / 2, y], [x + w / 2, y]], .7);
  line([[x - w / 2 - 1, y + h / 2 + 1], [x + w / 2 + 1, y + h / 2 + 1]], 1.3);
  if (o.shutter) for (const s of [-1, 1]) paint([[x + s * (w / 2 + .5), y - h / 2], [x + s * (w / 2 + 3.5), y - h / 2], [x + s * (w / 2 + 3.5), y + h / 2], [x + s * (w / 2 + .5), y + h / 2]], o.shutter, { ink: .7, edge: 1 });
}
function door(x, y, w, h, col) { const p = [[x - w / 2, y], [x - w / 2, y - h * .7], [x - w * .3, y - h * .94], [x, y - h], [x + w * .3, y - h * .94], [x + w / 2, y - h * .7], [x + w / 2, y]]; paint(p, col, { ink: 1, edge: 1.5 }); line([[x, y - h * .96], [x, y]], .5, { alpha: .6 }); dot(x + w * .22, y - h * .4, .9, '#ffe08a'); }
function chimney(x, y, col = '#a9604a', smoke = true) {
  paint([[x - 3.5, y - 12], [x + 3.5, y - 12], [x + 3.5, y + 3], [x - 3.5, y + 3]], col, { ink: 1 });
  paint([[x - 4.5, y - 14.5], [x + 4.5, y - 14.5], [x + 4.5, y - 11.5], [x - 4.5, y - 11.5]], dk(col, .25), { ink: .8 });
  if (smoke) { let sx = x, sy = y - 18; for (let i = 0; i < 4; i++) { const r = 2.6 + i * 1.5; wash(scallop(sx + r * .4, sy, r * 1.25, r, 5, .2), '#fdf8f0', { alpha: .75 - i * .13, spread: 1, edge: 2, edgeA: .25 }); sx += r * .9; sy -= r * 1.25; } }
}
function shingles(col, rowH = 4.2, tw = 6) { return (a, b, c, d) => { let r = 0; for (let y = b + rowH; y < d + rowH; y += rowH, r++) { for (let x = a - tw + (r % 2) * tw / 2; x < c + tw; x += tw) { const h = rnd(); if (h < .35) { g.fillStyle = rgba(h < .17 ? '#fff0d0' : '#2a1640', .2); g.fillRect(x, y - rowH, tw - .5, rowH); } curve([[x, y - 1], [x + tw * .5, y + .9], [x + tw, y - 1]], .75, { alpha: .65, color: dk(col, .6), taper: false }); } } }; }
function thatch(col) { return (a, b, c, d) => { const n = (c - a) * (d - b) / 13; for (let i = 0; i < n; i++) { const x = R(a, c), y = R(b - 3, d), l = R(3, 8), s = (x - (a + c) / 2) / (c - a); line([[x, y], [x + s * l * 1.1, y + l]], .8, { color: rnd() < .5 ? dk(col, .45) : lit(col, .5), alpha: .7 }); } }; }

// gabled cottage, gable end facing viewer
function gableHouse(x, y, o = {}) {
  const w = o.w || 34, h = o.h || 20, rh = o.rh || w * .55, wall = o.wall || '#f1e2c2', roof = o.roof || '#b5533c';
  shadow(x, y, w * .72);
  const body = [[x - w / 2, y], [x - w / 2, y - h], [x, y - h - rh * .82], [x + w / 2, y - h], [x + w / 2, y]];
  if (o.chim !== false) chimney(x + w * .27, y - h - rh * .42, '#a9604a', o.smoke ?? rnd() < .6);
  paint(body, wall, { ink: 1.5 });
  if (o.timber) { const t = o.timber; line([[x - w / 2, y - h], [x + w / 2, y - h]], 2, { color: t }); line([[x - w * .25, y - h], [x - w * .25, y]], 1.7, { color: t }); line([[x + w * .25, y - h], [x + w * .25, y]], 1.7, { color: t }); line([[x - w / 2, y - h * .1], [x - w * .25, y - h]], 1.3, { color: t }); line([[x + w / 2, y - h * .1], [x + w * .25, y - h]], 1.3, { color: t }); }
  if (o.plank) for (let px = x - w / 2 + 4; px < x + w / 2 - 2; px += 4.5) line([[px, y - h - (1 - Math.abs(px - x) / (w / 2)) * rh * .6], [px, y - 1]], .6, { alpha: .5 });
  paint([[x - w / 2 - 1, y - 3], [x + w / 2 + 1, y - 3], [x + w / 2 + 1, y + 1], [x - w / 2 - 1, y + 1]], o.plinth || '#a99b8c', { ink: .9, tex: (a, b, c) => { for (let q = a; q < c; q += 5) line([[q, b], [q + 1, b + 4]], .6); } });
  door(x - (o.dx ?? w * .18), y, w * .2, h * .66, o.door || '#7a4a2e');
  windowAt(x + w * .2, y - h * .46, w * .19, h * .34, { shutter: o.shutter, round: o.round });
  windowAt(x, y - h - rh * .28, w * .15, w * .15, { glow: false, round: true });
  // roof: two thick sagging slopes
  for (const s of [-1, 1]) {
    const sl = spline([[x, y - h - rh - 2], [x + s * w * .3, y - h - rh * .42], [x + s * (w / 2 + 6), y - h + 4]], false, 3);
    const lo = spline([[x + s * (w / 2 + 1), y - h + 7], [x + s * w * .25, y - h - rh * .28], [x, y - h - rh * .78]], false, 3);
    paint([...sl, ...lo], s < 0 ? roof : dk(roof, .18), { ink: 1.4, tex: shingles(roof) });
  }
  if (o.snow) for (const s of [-1, 1]) paint([...spline([[x, y - h - rh - 4], [x + s * w * .3, y - h - rh * .46], [x + s * (w / 2 + 5), y - h + 1]], false, 3), ...rough(spline([[x + s * (w / 2 + 2), y - h + 3], [x + s * w * .25, y - h - rh * .36], [x, y - h - rh * .9]], false, 3), 2.4, .3)], s < 0 ? '#f6f8fc' : '#cfdcec', { ink: .9, light: .7, shade: .15 });
}
// long house seen from the side: ridge horizontal
function longHouse(x, y, o = {}) {
  const w = o.w || 50, h = o.h || 17, rh = o.rh || 20, wall = o.wall || '#f1e2c2', roof = o.roof || '#8c5a44';
  shadow(x, y, w * .66);
  paint([[x - w / 2, y], [x - w / 2, y - h], [x + w / 2, y - h], [x + w / 2, y]], wall, { ink: 1.5 });
  if (o.timber) { for (let px = x - w / 2; px <= x + w / 2 + 1; px += w / 5) line([[px, y - h], [px, y]], 1.6, { color: o.timber }); line([[x - w / 2, y - h], [x - w * .3, y]], 1.2, { color: o.timber }); line([[x + w / 2, y - h], [x + w * .3, y]], 1.2, { color: o.timber }); }
  door(x + (o.dx ?? 0), y, 8, h * .75, o.door || '#6d4430');
  windowAt(x - w * .28, y - h * .5, 7, 7, { shutter: o.shutter }); windowAt(x + w * .29, y - h * .5, 7, 7, { shutter: o.shutter });
  if (o.chim !== false) chimney(x + w * .22, y - h - rh * .75, '#9a6a55', o.smoke ?? rnd() < .5);
  const sag = o.sag ?? 3;
  const top = spline([[x - w / 2 + 3, y - h - rh], [x, y - h - rh + sag], [x + w / 2 - 3, y - h - rh]], false, 4);
  const eave = spline([[x + w / 2 + 6, y - h + 2], [x, y - h + 2 + (o.bow || 0)], [x - w / 2 - 6, y - h + 2]], false, 4);
  paint([...top, ...eave], roof, { ink: 1.6, tex: o.thatch ? thatch(roof) : shingles(roof) });
  curve([[x - w / 2 + 2, y - h - rh], [x, y - h - rh + sag], [x + w / 2 - 2, y - h - rh]], 3.4, { color: dk(roof, .35) });
  curve([[x - w / 2 + 2, y - h - rh - 1], [x, y - h - rh + sag - 1], [x + w / 2 - 2, y - h - rh - 1]], 1, { color: lit(roof, .4) });
  return { top: y - h - rh };
}
function longhouseViking(x, y, o = {}) {
  const w = o.w || 56, s = w / 56;
  shadow(x, y, w * .65);
  paint(P(x, y, s, [[-27, 0], [-25, -13], [25, -13], [27, 0]]), '#8a5a3a', { ink: 1.4, tex: (a, b, c, d) => { for (let q = a; q < c; q += 4.5) line([[q, b], [q, d]], .8, { alpha: .6 }); } });
  door(x - 2 * s, y, 8 * s, 11 * s, '#4a2c1e'); windowAt(x - 16 * s, y - 6 * s, 5 * s, 5 * s); windowAt(x + 13 * s, y - 6 * s, 5 * s, 5 * s);
  const roof = spline(P(x, y, s, [[-33, -9], [-28, -21], [-22, -36], [-8, -29], [8, -29], [22, -36], [28, -21], [33, -9], [16, -13.5], [0, -15], [-16, -13.5]]), true, 3);
  paint(roof, o.roof || '#71503c', { ink: 1.5, tex: shingles('#71503c', 4, 5.5) });
  paint([...spline(P(x, y, s, [[-23, -37], [-8, -31], [8, -31], [22, -37]]), false, 3), ...rough(spline(P(x, y, s, [[27, -23], [16, -23], [5, -20], [-6, -22], [-17, -21], [-27, -24]]), false, 3), 1.8, .35)], '#f4f7fc', { ink: 1, shade: .2, light: .7 });
  for (const d of [-1, 1]) { curve(P(x, y, s, [[d * 17, -28], [d * 23, -38], [d * 27, -45], [d * 31, -43]]), 2.4, { color: '#5a3622' }); curve(P(x, y, s, [[d * 27, -28], [d * 22, -38], [d * 18, -44]]), 1.8, { color: '#5a3622' }); }
  if (rnd() < .6) chimney(x + 6 * s, y - 31 * s, '#7d6a62', true);
}
// curved tile roof with upturned tips
function tileRoof(x, y, w, h, col = '#3f4a58') {
  const p = [...spline([[x - w * .3, y - h], [x, y - h + 1.5], [x + w * .3, y - h]], false, 3), ...spline([[x + w * .34, y - h + 1], [x + w * .43, y - h * .35], [x + w * .58, y - 4], [x + w * .5, y], [x + w * .25, y + 1], [x, y + 1.5], [x - w * .25, y + 1], [x - w * .5, y], [x - w * .58, y - 4], [x - w * .43, y - h * .35], [x - w * .34, y - h + 1]], false, 3)];
  paint(p, col, { ink: 1.3, tex: (a, b, c, d) => { for (let i = -w * .5; i <= w * .5; i += 4) { curve([[x + i * .58, y - h], [x + i * .8, y - h * .5], [x + i, y + 1]], .9, { color: lit(col, .35), alpha: .8 }); curve([[x + i * .58 + 1.6, y - h], [x + i * .8 + 1.8, y - h * .5], [x + i + 2, y + 1]], .8, { alpha: .7 }); } } });
  curve([[x - w * .34, y - h - 2.5], [x - w * .28, y - h], [x, y - h + 1], [x + w * .28, y - h], [x + w * .34, y - h - 2.5]], 3, { color: '#2a3040' });
  for (let i = -w * .48; i <= w * .5; i += 4) dot(x + i, y + 1.6, 1, '#c9a46a');
}
function asiaHouse(x, y, o = {}) {
  const w = o.w || 36, h = o.h || 16;
  shadow(x, y, w * .7);
  paint([[x - w / 2 - 3, y], [x - w / 2 - 3, y - 3], [x + w / 2 + 3, y - 3], [x + w / 2 + 3, y]], '#b9ad9a', { ink: 1 });
  paint([[x - w / 2, y - 3], [x - w / 2, y - h - 3], [x + w / 2, y - h - 3], [x + w / 2, y - 3]], o.wall || '#f4e9d4', { ink: 1.3 });
  for (const q of [-.5, -.17, .17, .5]) line([[x + q * w, y - 3], [x + q * w, y - h - 3]], 1.8, { color: '#8a3b2c' });
  door(x, y - 3, 8, h * .75, '#6b3527');
  for (const s of [-1, 1]) { windowAt(x + s * w * .33, y - h * .5 - 3, 7, 7, {}); }
  tileRoof(x, y - h - 2, w * 1.1, o.rh || 15, o.roof);
}
function pagoda(x, y) {
  shadow(x, y, 40);
  paint([[x - 30, y], [x - 26, y - 8], [x + 26, y - 8], [x + 30, y]], '#c4b8a4', { ink: 1.3 });
  let yy = y - 8;
  [[36, 19], [29, 15], [22, 14]].forEach(([w, h], i) => {
    paint([[x - w / 2, yy], [x - w / 2, yy - h], [x + w / 2, yy - h], [x + w / 2, yy]], '#b4452f', { ink: 1.3 });
    paint([[x - w * .38, yy - 2], [x - w * .38, yy - h + 3], [x + w * .38, yy - h + 3], [x + w * .38, yy - 2]], '#f3e3c2', { ink: .8 });
    for (const q of [-.2, 0, .2]) line([[x + q * w, yy - 2], [x + q * w, yy - h + 3]], .9, { color: '#8a3b2c' });
    if (i === 0) door(x, yy, 9, 13, '#5b2c20'); else windowAt(x, yy - h * .48, 7, 7);
    tileRoof(x, yy - h + 1, w * 1.55, 13, '#37485a'); yy -= h + 9;
  });
  line([[x, yy + 1], [x, yy - 18]], 2.2); for (const [d, r] of [[5, 3.4], [10, 2.6], [15, 2]]) paint(ell(x, yy - d, r, 1.8, 10), '#e3b04b', { ink: .7 });
}
function thatchCottage(x, y, o = {}) {
  const w = o.w || 44, gold = o.roof || pick(['#d9a441', '#cf9838', '#e0b152']);
  if (o.gable) return gableHouse(x, y, { w: w * .8, h: 18, roof: gold, timber: '#6b452c', door: '#7a4a2e' }), void thatchCap(x, y - 18, w * .8, gold);
  shadow(x, y, w * .66);
  paint([[x - w / 2 + 3, y], [x - w / 2 + 3, y - 15], [x + w / 2 - 3, y - 15], [x + w / 2 - 3, y]], '#efdcb4', { ink: 1.4 });
  for (const q of [-.3, .02, .32]) line([[x + q * w, y - 15], [x + q * w, y]], 1.6, { color: '#6b452c' });
  door(x - w * .14, y, 8, 12, '#6d4430'); windowAt(x + w * .18, y - 7, 7, 6, { shutter: '#5f7d4e' });
  if (o.chim !== false) chimney(x + w * .2, y - 31, '#9b8f86', rnd() < .7);
  const roof = spline([[x - w / 2 - 5, y - 12], [x - w * .42, y - 25], [x - w * .28, y - 36], [x, y - 33.5], [x + w * .28, y - 36], [x + w * .42, y - 25], [x + w / 2 + 5, y - 12], [x + w * .2, y - 14], [x - w * .04, y - 18], [x - w * .25, y - 13]], true, 3);
  paint(roof, gold, { ink: 1.5, tex: thatch(gold) });
  curve([[x - w * .3, y - 35], [x, y - 32], [x + w * .3, y - 35]], 4, { color: '#a8702c' });
  for (let q = -.24; q < .26; q += .09) line([[x + q * w - 2, y - 35], [x + q * w + 2, y - 30]], .8);
}
function thatchCap(x, y, w, col) { const rh = w * .55; for (const s of [-1, 1]) paint([...spline([[x, y - rh - 5], [x + s * w * .34, y - rh * .48], [x + s * (w / 2 + 6), y + 5]], false, 3), ...rough(spline([[x + s * (w / 2 - 1), y + 8], [x + s * w * .24, y - rh * .2], [x, y - rh * .7]], false, 3), 1.6, .4)], s < 0 ? col : dk(col, .15), { ink: 1.4, tex: thatch(col) }); }
function stoneTex(a, b, c, d) { let r = 0; for (let y = b; y < d; y += 6, r++) { line([[a, y], [c, y]], .6, { alpha: .45 }); for (let x = a + (r % 2) * 5; x < c; x += R(8, 12)) { line([[x, y], [x, y + 6]], .6, { alpha: .45 }); if (rnd() < .25) { g.fillStyle = rgba(rnd() < .5 ? '#fff0d8' : '#4a3a55', .18); g.fillRect(x, y, 8, 6); } } } }
function merlons(x, y, w, col) { const n = Math.floor(w / 8); const step = (w + 3.5) / n; for (let i = 0; i < n; i++) { const l = x - w / 2 - 1 + i * step; paint([[l, y + 1], [l, y - 7], [l + step - 4, y - 7], [l + step - 4, y + 1]], col, { ink: 1 }); } }
function keep(x, y) {
  shadow(x, y, 56);
  const col = '#b9b0a4';
  for (const [dx, w, h] of [[-34, 24, 52], [34, 24, 52]]) { paint([[x + dx - w / 2, y - 3], [x + dx - w / 2 + 2, y - h], [x + dx + w / 2 - 2, y - h], [x + dx + w / 2, y - 3]], dk(col, .08), { ink: 1.4, tex: stoneTex }); merlons(x + dx, y - h, w - 2, col); windowAt(x + dx, y - h * .55, 4.5, 10, { round: true, glow: false }); }
  paint([[x - 26, y], [x - 24, y - 72], [x + 24, y - 72], [x + 26, y]], col, { ink: 1.6, tex: stoneTex });
  paint([[x - 27, y - 70], [x + 27, y - 70], [x + 27, y - 76], [x - 27, y - 76]], lit(col, .1), { ink: 1.2 }); merlons(x, y - 76, 52, col);
  door(x, y, 17, 25, '#6d4430'); for (let q = -5; q <= 5; q += 5) line([[x + q, y - 20], [x + q, y]], .8);
  for (const d of [-12, 12]) { windowAt(x + d, y - 46, 7, 12, { round: true }); }
  windowAt(x, y - 62, 6, 9, { round: true, glow: false });
  line([[x, y - 82], [x, y - 108]], 1.8); paint(spline([[x + 1, y - 108], [x + 11, y - 105], [x + 23, y - 108], [x + 19, y - 101], [x + 23, y - 95], [x + 11, y - 93], [x + 1, y - 95]], true, 3), '#b8423a', { ink: 1.1 });
}
function adobe(x, y, o = {}) {
  const w = o.w || 34, h = o.h || 26, col = o.col || pick(['#efd4a6', '#e8c596', '#f4dfb8', '#e2b98a']);
  const box = (bx, by, bw, bh) => {
    paint([[bx - bw / 2, by], [bx - bw / 2 + 1.5, by - bh], [bx + bw / 2 - 1.5, by - bh], [bx + bw / 2, by]], col, { ink: 1.4, shade: .3 });
    paint([[bx + bw * .28, by], [bx + bw * .28, by - bh], [bx + bw / 2 - 1.5, by - bh], [bx + bw / 2, by]], dk(col, .18), { ink: .6 });
    paint(spline([[bx - bw / 2, by - bh - 3], [bx - bw / 4, by - bh - 1.5], [bx, by - bh - 3], [bx + bw / 4, by - bh - 1.5], [bx + bw / 2, by - bh - 3], [bx + bw / 2, by - bh + 2], [bx - bw / 2, by - bh + 2]], true, 4), lit(col, .25), { ink: 1.1 });
    for (let q = bx - bw / 2 + 5; q < bx + bw / 2 - 3; q += 6.5) { line([[q, by - bh + 5.5], [q + 2.5, by - bh + 8.5]], 1.8, { color: '#6b4328' }); dot(q, by - bh + 5.5, 1.3, '#7d5232'); }
  };
  shadow(x + 6, y, w * .75);
  if (o.upper) box(x + w * .12, y - h + 2, w * .6, h * .65);
  box(x, y, w, h);
  door(x - w * .17, y, 7.5, 13, o.door || pick(['#3f7f86', '#8a5232', '#47678f']));
  windowAt(x + w * .17, y - h * .45, 5.5, 8, { round: true });
  if (o.upper) windowAt(x + w * .1, y - h - h * .25, 5, 7, { round: true });
  if (o.dome) { paint(spline([[x - w * .38, y - h - 2], [x - w * .34, y - h - 9], [x - w * .24, y - h - 13], [x - w * .14, y - h - 9], [x - w * .1, y - h - 2]], false, 3), '#f6e8cc', { ink: 1.1 }); }
  if (o.awning) { const c = o.awning; paint([[x - w * .45, y - 17], [x + w * .1, y - 17], [x + w * .16, y - 11], [x - w * .51, y - 11]], c, { ink: 1, tex: (a, b, cc, d) => { for (let q = a; q < cc; q += 6) { g.fillStyle = rgba('#fff2d8', .6); g.fillRect(q, b, 3, d - b); } } }); }
}
// plants
function leafClump(x, y, rx, ry, col, o = {}) {
  paint(scallop(x, y, rx, ry, Math.max(6, Math.round(rx / 3.4)), .13, rnd() * 6), col, { ink: o.ink ?? 1.1, light: .5, shade: .38, tex: () => {
    for (let i = 0; i < rx * ry / 17; i++) { const a = R(0, 6.28), r = Math.sqrt(rnd()), px = x + Math.cos(a) * rx * r, py = y + Math.sin(a) * ry * r; const hi = (px - x) / rx + (py - y) / ry < -.2; curve([[px - 2.6, py], [px - .3, py + 2], [px + 2.4, py + .2]], .8, { color: hi ? lit(col, .5) : dk(col, .5), alpha: .75 }); }
  } });
}
function tree(x, y, s = 1, col = pick(['#6f9a45', '#83a845', '#5e8c4c', '#94ad43'])) {
  shadow(x, y, 13 * s);
  paint(P(x, y, s, [[-3, 0], [-1.8, -8], [-2.2, -15], [2.2, -15], [1.8, -8], [3.4, 0]]), '#8a5c3b', { ink: 1 });
  const k = rnd() < .5 ? 1 : -1;
  leafClump(x + 7 * s * k, y - 19 * s, 9 * s, 8.5 * s, dk(col, .12)); leafClump(x - 6 * s * k, y - 20 * s, 9.5 * s, 9 * s, col); leafClump(x + 1 * s, y - 28 * s, 11 * s, 10 * s, lit(col, .08));
}
function blossom(x, y, s = 1) {
  shadow(x, y, 14 * s);
  curve(P(x, y, s, [[0, 0], [2, -10], [-2, -18], [-7, -24]]), 4 * s, { color: '#5e3a30', taper: false }); curve(P(x, y, s, [[0, -13], [7, -20], [10, -26]]), 2.6 * s, { color: '#5e3a30' });
  for (const [dx, dy, r] of [[10, -24, 9], [-10, -25, 10], [1, -33, 11], [-2, -23, 8]]) leafClump(x + dx * s, y + dy * s, r * s, r * .82 * s, pick(['#f0a3b8', '#f6b9c6', '#e98fab']), { ink: .9 });
  for (let i = 0; i < 26; i++) dot(x + R(-18, 18) * s, y + R(-42, -16) * s, R(.6, 1.4), '#fff0f2');
  for (let i = 0; i < 5; i++) paint(ell(x + R(-24, 28) * s, y + R(-4, 7), 1.9, 1.1, 6, R(0, 3)), '#f3aabd', { ink: 0 });
}
function spruce(x, y, s = 1, snow = true, col = '#3f6b57') {
  shadow(x, y, 11 * s);
  line([[x, y], [x, y - 8 * s]], 3.6 * s, { color: '#6b452c', taper: false });
  for (let i = 0; i < 4; i++) {
    const by = y - (5 + i * 8.5) * s, w = (13.5 - i * 2.6) * s, th = (14 - i) * s;
    const p = [[x, by - th], [x + w * .45, by - th * .45], [x + w, by + R(0, 2)], [x + w * .55, by - 2 * s], [x + w * .25, by + 2 * s], [x, by - 1.5 * s], [x - w * .3, by + 2 * s], [x - w * .6, by - 2 * s], [x - w, by + R(0, 2)], [x - w * .45, by - th * .45]];
    paint(p, col, { ink: 1, shade: .35 });
    for (let k = 0; k < 4; k++) { const px = x + R(-w * .6, w * .6); line([[px, by - th * .35], [px + (px - x) * .25, by - 2]], .7, { alpha: .55 }); }
    if (snow) paint(spline([[x, by - th], [x + w * .5, by - th * .42], [x + w * .2, by - th * .48], [x + w * .02, by - th * .3], [x - w * .3, by - th * .5], [x - w * .55, by - th * .36]], true, 3), '#f5f8fd', { ink: .6, shade: .12 });
  }
}
function palm(x, y, s = 1, lean = R(-9, 9)) {
  shadow(x + lean * s * .5 + 8, y, 15 * s);
  const top = [x + lean * s * 1.3, y - R(30, 55) * s];
  const tr = spline([[x, y], [x + lean * .25 * s, y - 16 * s], [x + lean * .65 * s, y - 31 * s], top], false, 3);
  ink(tr, 7.5 * s, { taper: false }); ink(tr, 5 * s, { taper: false, color: '#a87a48', alpha: 1 });
  for (let i = 3; i < tr.length - 1; i += 2) curve([[tr[i][0] - 2.8 * s, tr[i][1] - 1], [tr[i][0], tr[i][1] + 1.2], [tr[i][0] + 2.8 * s, tr[i][1] - 1]], .9);
  const fr = [[-25, 7], [-23, -8], [-10, -17], [9, -17], [23, -7], [25, 8], [3, -12]];
  fr.slice(0, rnd() < .4 ? 6 : 7).forEach(([dx, dy], i) => {
    dx *= 1 + (noise(x + i, y) - .5) * .5; dy += (noise(y + i * 3, x) - .5) * 9;
    const ex = top[0] + (dx + R(-3, 3)) * s, ey = top[1] + (dy + R(-2, 3)) * s, mx = (top[0] + ex) / 2, my = Math.min(top[1], ey) - 7 * s;
    const spine = spline([top, [mx, my], [ex, ey]], false, 3), up = [], dn = [];
    spine.forEach(([px, py], j) => { const t = j / (spine.length - 1), wd = Math.sin(Math.PI * Math.min(.95, t * .9 + .05)) * 6.5 * s, z = j % 2 ? 1 : .55; up.push([px, py - wd * z * .55]); dn.push([px, py + wd * z]); });
    paint([...up, ...dn.reverse()], i % 2 ? '#5f8f3e' : '#77a646', { ink: .9 }); ink(spine, .9);
  });
  for (const d of [[-3, 2], [3, 3], [0, 4.5]]) paint(ell(top[0] + d[0] * s, top[1] + d[1] * s, 2.8 * s, 3 * s, 10), '#a8622c', { ink: .8 });
}
function bush(x, y, r, col = '#7fa04a') { leafClump(x, y - r * .6, r, r * .75, col, { ink: .9 }); }
function flowers(x, y, n, rad, cols = ['#f4d35e', '#ef8a78', '#fff3e0', '#b79ad8']) { for (let i = 0; i < n; i++) { const px = x + R(-rad, rad), py = y + R(-rad, rad) * .45; line([[px, py], [px + R(-1, 1), py + 3]], .8, { color: '#4f6b34' }); dot(px, py, 1.7, pick(cols)); dot(px, py, .6, '#6b4320'); } }
function tuft(x, y, col = '#56743a') { for (const [dx, h] of [[-2.5, 4], [0, 6], [2.5, 4.5]]) curve([[x + dx * .4, y], [x + dx * .8, y - h * .6], [x + dx * 1.5, y - h]], .9, { color: col, alpha: .8 }); }
function rock(x, y, r, col = '#a89c96') { shadow(x, y, r); const p = [[x - r, y], [x - r * .8, y - r * .6], [x - r * .25, y - r * .95], [x + r * .5, y - r * .75], [x + r, y - r * .1], [x + r * .7, y + r * .12]]; paint(rough(spline(p, true, 3), r * .08, .2), col, { ink: 1.1 }); line([[x - r * .2, y - r * .9], [x + r * .1, y - r * .4], [x + r * .5, y - r * .2]], .8); }
// people, about 17px tall
function person(x, y, col = pick(['#b8493c', '#3f6f8f', '#d49a3a', '#6e8a4a', '#8a5a8c']), dir = 1, o = {}) {
  shadow(x, y, 5);
  line([[x - 1.6, y - 5], [x - 2.3 * dir, y]], 2.2); line([[x + 1.6, y - 5], [x + 2.5 * dir, y]], 2.2);
  paint([[x - 4, y - 4], [x - 2.5, y - 12], [x + 2.5, y - 12], [x + 4, y - 4]], col, { ink: 1 });
  line([[x + 2 * dir, y - 10], [x + 5.5 * dir, y - 7]], 1.6);
  paint(ell(x, y - 15, 3.2, 3.3, 12), '#f0c49a', { ink: .9 });
  paint(spline([[x - 3.8, y - 15.5], [x - 2.5, y - 19], [x + 2.5, y - 19], [x + 3.8, y - 15.5], [x, y - 17]], true, 3), o.hat || pick(['#5b3a26', '#c9973f', '#7a3b2e', '#2f3f56']), { ink: .7 });
}
function fence(pts, o = {}) {
  const p = spline(pts, false, 9);
  p.forEach(([x, y], i) => { if (i % 1 === 0) line([[x, y + 1], [x + R(-.5, .5), y - 9]], 2, { color: '#6b4a2c', taper: false }); });
  for (const h of [3, 5.5, 8]) ink(p.map(([x, y], i) => [x, y - h + (i % 2 ? 1.1 : -1.1) * (o.wattle ? 1 : 0)]), 1.1, { color: o.col || '#8a6236', taper: false });
}
function sail(x, y, s, col, stripes) {
  const p = spline(P(x, y, s, [[-12, -34], [0, -36], [12, -34], [15, -22], [12, -11], [0, -9], [-12, -11], [-9.5, -22]]), true, 3);
  paint(p, col, { ink: 1.2, tex: stripes && ((a, b, c, d) => { for (let q = a + 2; q < c; q += 8 * s) { g.fillStyle = rgba(stripes, .9); g.fillRect(q, b, 4 * s, d - b); curve([[q, b], [q + 3, (b + d) / 2], [q, d]], .6); } }) });
}
function wake(x, y, w) { for (let i = 0; i < 3; i++) curve([[x - w * (.5 + i * .12), y + 2 + i * 4], [x - w * .2, y + 4.5 + i * 4], [x + w * .1, y + 2.5 + i * 4], [x + w * (.45 - i * .1), y + 4 + i * 4]], 1.3, { color: '#f4fbf8', alpha: .9 }); }
function longship(x, y, s = 1, dir = 1) {
  wake(x, y, 58 * s);
  line([[x, y - 8 * s], [x, y - 42 * s]], 2.2);
  sail(x, y - 4 * s, s, '#f3e8d0', '#b23c35');
  line(P(x, y, s, [[-14, -38.5], [14, -38.5]]), 2);
  const hull = spline(P(x, y, s, [[-31 * dir, -17], [-26 * dir, -8], [-12 * dir, -9], [12 * dir, -9], [26 * dir, -8], [33 * dir, -21], [36 * dir, -20], [31 * dir, -5], [20 * dir, 3], [0, 4], [-20 * dir, 3], [-30 * dir, -6]]), true, 3);
  paint(hull, '#8c5733', { ink: 1.4, tex: () => { for (const d of [-4, 0]) curve(P(x, y, s, [[-28, d - 2], [0, d], [28, d - 2]]), .9); } });
  curve(P(x, y, s, [[33 * dir, -20], [34 * dir, -27], [29 * dir, -28], [28 * dir, -24], [31 * dir, -24]]), 2 * s, { color: '#5a3622' });
  for (let i = -3; i <= 3; i++) { paint(ell(x + i * 6.6 * s, y - 6 * s, 3.2 * s, 3.2 * s, 10), i % 2 ? '#c9493a' : '#e8c15a', { ink: .9 }); dot(x + i * 6.6 * s, y - 6 * s, 1, INK); }
}
function sailboat(x, y, s = 1, col = '#f7efdc', hullc = '#3f6f8f') {
  wake(x, y, 34 * s);
  line([[x, y - 3], [x, y - 38 * s]], 1.8);
  paint([...spline(P(x, y, s, [[1, -37], [12, -24], [16, -8]]), false, 3), [x + 1 * s, y - 8 * s]], col, { ink: 1.1 });
  paint([...spline(P(x, y, s, [[-1, -31], [-8, -20], [-13, -8]]), false, 3), [x - 1 * s, y - 8 * s]], lit('#d9685a', .15), { ink: 1.1 });
  paint(P(x, y, s, [[-17, -5], [18, -5], [12, 3], [-11, 3]]), hullc, { ink: 1.3 });
  line(P(x, y, s, [[-15, -2.5], [15, -2.5]]), 1.2, { color: '#fff1d6' });
}
function rowboat(x, y, col = '#c9573f') { wake(x, y, 22); paint(spline([[x - 13, y - 5], [x, y - 3], [x + 13, y - 6], [x + 8, y + 2], [x - 8, y + 2]], true, 3), col, { ink: 1.2 }); curve([[x - 11, y - 5], [x, y - 7.5], [x + 11, y - 5.5]], 1); }
function pier(x1, y1, x2, y2, wd = 11) {
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L * wd / 2, ny = dx / L * wd / 2;
  for (let t = 0; t <= 1.01; t += 14 / L) for (const k of [-1, 1]) line([[x1 + dx * t + nx * k, y1 + dy * t + ny * k], [x1 + dx * t + nx * k, y1 + dy * t + ny * k + 8]], 2.6, { color: '#5e4027', taper: false });
  paint([[x1 + nx, y1 + ny], [x2 + nx, y2 + ny], [x2 - nx, y2 - ny], [x1 - nx, y1 - ny]], '#c39360', { ink: 1.2, tex: () => { for (let t = 0; t < 1; t += 5 / L) line([[x1 + dx * t + nx, y1 + dy * t + ny], [x1 + dx * t - nx, y1 + dy * t - ny]], .8); } });
}
function lighthouse(x, y) {
  rock(x - 20, y + 4, 13); rock(x + 22, y + 6, 11); shadow(x, y, 26);
  paint(spline([[x - 25, y + 3], [x - 18, y - 6], [x, y - 8], [x + 19, y - 6], [x + 26, y + 3], [x, y + 8]], true, 4), '#b6a89a', { ink: 1.3, tex: stoneTex });
  const tower = [[x - 16, y - 4], [x - 10, y - 74], [x + 10, y - 74], [x + 16, y - 4]];
  paint(tower, '#fbf1e0', { ink: 1.6, shade: .34, tex: () => { for (const yy of [-22, -54]) paint([[x - 20, y + yy], [x + 20, y + yy - 1], [x + 20, y + yy - 15], [x - 20, y + yy - 14]], '#c64a3c', { ink: 1 }); } });
  door(x, y - 4, 8, 13, '#6d4430'); windowAt(x + 1, y - 45, 5, 8, { round: true }); windowAt(x - 1, y - 65, 4.5, 6, { round: true });
  paint([[x - 15, y - 74], [x + 15, y - 74], [x + 13, y - 79], [x - 13, y - 79]], '#4a4550', { ink: 1.2 });
  blot(x, y - 87, 34, '#ffe07a', .6);
  paint([[x - 8, y - 79], [x - 8, y - 93], [x + 8, y - 93], [x + 8, y - 79]], '#ffe389', { ink: 1.3 }); line([[x - 2.7, y - 93], [x - 2.7, y - 79]], 1); line([[x + 2.7, y - 93], [x + 2.7, y - 79]], 1);
  for (let q = -13; q <= 13; q += 4.3) line([[x + q, y - 79], [x + q, y - 85]], .9);
  line([[x - 14, y - 85], [x + 14, y - 85]], 1);
  paint(spline([[x - 12, y - 93], [x - 7, y - 101], [x, y - 105], [x + 7, y - 101], [x + 12, y - 93], [x, y - 91]], true, 3), '#c64a3c', { ink: 1.4 }); line([[x, y - 105], [x, y - 112]], 1.4); dot(x, y - 112, 2, INK);
}
function lanternString(x1, y1, x2, y2, n = 5) {
  const mx = (x1 + x2) / 2, my = Math.max(y1, y2) + 8; const p = spline([[x1, y1], [mx, my], [x2, y2]], false, 3); ink(p, .9);
  line([[x1, y1], [x1, y1 + 18]], 1.8); line([[x2, y2], [x2, y2 + 18]], 1.8);
  for (let i = 1; i <= n; i++) { const [x, y] = p[Math.floor(i / (n + 1) * (p.length - 1))]; lantern(x, y + 5, 1); }
}
function lantern(x, y, s = 1) { blot(x, y, 11 * s, '#ffb347', .45); line([[x, y - 6 * s], [x, y - 3 * s]], .8); paint(ell(x, y + 1 * s, 3.4 * s, 4 * s, 12), '#e0503a', { ink: .9, light: .6 }); line([[x - 2 * s, y - 2.5 * s], [x + 2 * s, y - 2.5 * s]], 1.6); line([[x - 2 * s, y + 4.8 * s], [x + 2 * s, y + 4.8 * s]], 1.6); line([[x, y + 5 * s], [x, y + 8 * s]], .9, { color: '#d8a02c' }); }
