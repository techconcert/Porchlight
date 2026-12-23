// Round 2: natural coasts with their own edges, rivers, sky mist, reef town, forest, red sphere.

// ---------- natural coastlines ----------
function fractal(pts, rough = .17, closed = true) {
  let p = pts.slice();
  for (let lv = 0; lv < 5; lv++) {
    const out = [], L = p.length;
    for (let i = 0; i < (closed ? L : L - 1); i++) {
      const a = p[i], b = p[(i + 1) % L]; out.push(a);
      const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
      if (len > 10) { const k = R(-1, 1) * rough * Math.min(1, 60 / len + .35); out.push([(a[0] + b[0]) / 2 - dy * k, (a[1] + b[1]) / 2 + dx * k]); }
    }
    if (!closed) out.push(p[L - 1]);
    p = out;
  }
  return p;
}
function coast(pts, rough = 5) { return fractal(pts, rough < 3 ? .1 : .19); }
function blob(x, y, rx, ry, n = 9, j = .22) { return fractal(Array.from({ length: n }, (_, i) => { const a = i / n * TAU, k = 1 + R(-j, j); return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]; }), .14); }
// points along the outline facing the viewer (land above, water below)
function southEdge(pts, step) {
  const out = []; let acc = 0;
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; acc += Math.hypot(b[0] - a[0], b[1] - a[1]); if (acc >= step) { acc = 0; if (!inPoly(pts, a[0], a[1] + 5)) out.push(a); } }
  return out.sort((a, b) => a[1] - b[1]);
}
function reeds(x, y, s = 1) { for (let i = 0; i < 5; i++) { const px = x + R(-7, 7) * s, h = R(9, 17) * s; curve(px, y + 2, px + R(-2, 2), y - h * .6, px + R(-4, 4), y - h, pick(['#6e9a48', '#8fb255', '#4f7f46']), 1.4); if (i % 2) ell(px + R(-1, 1), y - h, 1.5, 3.6 * s, '#8a5a3c'); } }
function boulder(x, y, r, c, moss) { ell(x + 2, y + r * .5, r * 1.15, r * .4, 'rgba(14,50,80,0.3)'); const p = blob(x, y, r, r * .7, 7, .2); poly(p, lg(x - r, y - r, x + r, y + r, lit(c, .35), c, dim(c, .35)), rgba('#2a2c50', .5), .9); clipped(() => path(p), () => { if (moss) ell(x - r * .2, y - r * .55, r * .95, r * .45, rgba(moss, .92)); line([[x - r * .1, y - r * .2], [x + r * .2, y + r * .6]], rgba(dim(c, .5), .45), 1); }); line([[x - r * 1.1, y + r * .55], [x + r * 1.1, y + r * .55]], 'rgba(236,255,250,0.5)', 1.3); }
function foamBits(pts, a = .65) { for (let i = 0; i < pts.length; i += 1) { if (Math.sin(i * .11) + Math.sin(i * .037 + 2) > .55) { const q = pts[(i + 3) % pts.length]; line([[pts[i][0], pts[i][1] + 4], [q[0], q[1] + 4]], rgba('#f4fff8', a), 1.8); } } }

function landBase(pts, o) {
  const d = o.depth ?? 18, e = o.edge || 'chalk';
  g.save();
  // painted shallows: flat brush bands with ragged edges, one colour pair per island
  const [c1, c2] = o.shal || ['#6fb6c4', '#b4dce6'];
  for (const [w, c, a] of [[54, c1, .5], [28, c2, .78]]) { path(fractal(shift(pts, 0, d * .6), .16)); stroke(rgba(c, a), w); }
  for (let i = 0; i < pts.length; i += 5) { const [x, y] = pts[i]; if (inPoly(pts, x, y + 6)) continue; const k = R(22, 36); line([[x - R(6, 14), y + d + k], [x + R(6, 14), y + d + k + R(-2, 2)]], rgba(c2, .75), R(1.5, 3)); }
  g.filter = 'blur(9px)'; path(shift(pts, 9, d + 10)); fill('rgba(12,44,78,0.32)'); g.filter = 'none';
  const wall = (dp, top, bot, step = 1.5) => { for (let k = dp; k >= 0; k -= step) { path(shift(pts, 0, k)); fill(mix(top, bot, k / dp)); } };
  if (e === 'ice') {
    wall(d, '#e2f1fc', '#5f8db8');
    for (const [x, y] of southEdge(pts, 9)) { const w = R(4, 11), h = R(d * .4, d * 1.05); poly([[x - w * .5, y + 1], [x + w * .5, y + 1], [x + R(-2, 3), y + h]], rgba(pick(['#ffffff', '#b8dcf4', '#7fb0d8']), R(.45, .85))); if (rnd() < .35) line([[x, y + 3], [x + R(-4, 4), y + h]], 'rgba(40,90,140,0.55)', 1); if (rnd() < .2) poly([[x - 2, y], [x + 2, y], [x, y + R(7, 13)]], '#f4fbff'); }
  } else if (e === 'chalk') {
    wall(d, '#ecdcc0', '#8b7686');
    for (const [x, y] of southEdge(pts, 8)) { line([[x, y + 3], [x + R(-2, 3), y + R(d * .5, d)]], rgba('#7c6478', R(.25, .6)), R(1, 2.4)); if (rnd() < .4) line([[x + 3, y + 3], [x + 4, y + d * .55]], 'rgba(255,250,232,0.75)', 2); if (rnd() < .45) ell(x, y + 2, R(4, 8), R(2, 5), pick(['#6bac55', '#86bd5c', '#559a58'])); }
  } else if (e === 'dune') {
    wall(6, '#f7dc9c', '#d9b078', 1); path(pts); stroke('#f9e3a8', 14);
  } else if (e === 'mossy') {
    wall(d * .7, '#8a6d50', '#3e3c4c');
  } else if (e === 'bank') {
    wall(d * .55, '#b9a58c', '#5f627c');
  }
  g.restore();
}
function edgeDetail(pts, e, d) {
  if (e === 'mossy') {
    for (const [x, y] of southEdge(pts, 26)) { curve(x - 3, y - 2, x + R(-9, 9), y + d * .4, x + R(-12, 12), y + d * R(.7, 1.1), '#6d4a39', R(2, 3.6)); }
    for (const [x, y] of southEdge(pts, 34)) boulder(x + R(-6, 6), y + d * .55 + R(-3, 4), R(7, 15), pick(['#8f9a98', '#7f8a90', '#9c9a8c']), pick(['#6ea84c', '#4f9250']));
    for (const [x, y] of southEdge(pts, 15)) if (rnd() < .65) leafBall(x + R(-5, 5), y - 1, R(5, 9), pick(['#3f9455', '#2f7d5c', '#5aa44e']), 9);
    for (let i = 0; i < pts.length; i += 14) { const [x, y] = pts[i]; if (inPoly(pts, x, y + 5)) boulder(x, y, R(4, 8), '#8f9a98', '#6ea84c'); }
  } else if (e === 'bank') {
    const s = southEdge(pts, 11);
    s.forEach(([x, y], i) => { if (i % 2) reeds(x + R(-4, 4), y + d * .45, R(.8, 1.15)); else if (rnd() < .5) boulder(x, y + d * .4, R(4, 7), '#a8a2a8', '#7cae5a'); });
    for (let i = 0; i < pts.length; i += 7) { const [x, y] = pts[i]; if (inPoly(pts, x, y + 5) && rnd() < .5) reeds(x, y + 3, .7); }
  } else if (e === 'dune') {
    for (let i = 0; i < pts.length; i += 3) { const [x, y] = pts[i]; if (rnd() < .5) ell(x + R(-6, 6), y + R(-3, 8), R(1, 2), R(.8, 1.3), rgba('#c48f5c', .65)); }
    for (const [x, y] of southEdge(pts, 58)) { if (rnd() < .5) reeds(x, y - 6, .7); else pebble(x, y + 2, '#d8b48c', R(.6, 1)); }
    for (const [w, off, a] of [[2.4, 11, .9], [1.4, 19, .5]]) { const f = shift(pts, 0, off); for (let i = 0; i < f.length - 6; i += 9) if (!inPoly(pts, f[i][0], f[i][1])) line(f.slice(i, i + 6), rgba('#ffffff', a), w); }
  } else {
    for (const [x, y] of southEdge(pts, 64)) { boulder(x + R(-10, 10), y + d + R(1, 6), R(3.5, 8), '#b4a8a4', null); curve(x - R(10, 22), y + d + 7, x, y + d + R(9, 13), x + R(10, 22), y + d + 6, 'rgba(240,255,248,0.65)', 1.6); }
  }
}
function dabs(isl, n, cols, a = .2) { clipped(() => path(isl.pts), () => { for (let i = 0; i < n; i++) { const x = R(isl.x0, isl.x1), y = R(isl.y0, isl.y1); ell(x, y, R(5, 15), R(1.6, 4.5), rgba(pick(cols), R(a * .5, a * 1.5)), R(-.35, .1)); } }); }
function landTop(pts, o) {
  const b = bounds(pts), { x0, x1, y0, y1 } = b;
  g.save();
  path(pts); fill(lg(x0, y0, x1 * .6 + x0 * .4, y1, o.top, o.base, o.low));
  clipped(() => path(pts), () => {
    g.filter = 'blur(7px)';
    for (let i = 0; i < 34; i++) poly(blob(R(x0, x1), R(y0, y1), R(22, 60), R(10, 26), 7, .35), rgba(pick([o.top, o.low, o.spot || o.base, lit(o.top, .35), dim(o.low, .15)]), .38));
    g.filter = 'none';
  });
  dabs(b, 520, [lit(o.top, .45), o.low, o.spot || o.top, dim(o.low, .2)], .24);
  clipped(() => path(pts), () => {
    path(shift(pts, 3, 4)); stroke(rgba(lit(o.top, .8), .65), 4);
    g.filter = 'blur(9px)'; path(shift(pts, -5, -8)); stroke(rgba(o.shade || '#2f5c5a', .3), 20); g.filter = 'none';
  });
  path(pts); stroke(rgba(dim(o.low, .25), .45), 1.2);
  g.restore();
  edgeDetail(pts, o.edge || 'chalk', o.depth ?? 18);
}

function defineLand() {
  const set = (k, pts, o) => { LAND[k] = bounds(coast(pts, 5)); LAND[k].o = o; };
  set('frost', [[64,252],[104,206],[170,190],[262,174],[360,190],[470,178],[552,208],[614,244],[598,300],[566,332],[508,328],[462,312],[424,280],[386,246],[342,230],[314,238],[334,270],[360,300],[370,342],[398,380],[420,424],[372,418],[320,408],[262,434],[182,404],[126,416],[68,374],[92,328],[48,298]], { top: '#ffffff', base: '#e4eefb', low: '#c8d8f0', spot: '#f8fbff', shade: '#5a6ea8', depth: 24, edge: 'ice' });
  set('hearth', [[56,536],[108,478],[188,472],[262,436],[360,454],[442,442],[488,486],[558,516],[568,568],[516,588],[532,624],[448,668],[398,640],[362,656],[298,680],[196,654],[132,666],[74,622],[40,582]], { top: '#ebd98a', base: '#d1bc5e', low: '#a39a48', spot: '#f0c85a', shade: '#7a6630', shal: ['#c9c78e', '#e6d9a0'], edge: 'chalk', depth: 20 });
  set('lantern', [[80,796],[134,746],[232,750],[300,712],[398,736],[478,726],[566,796],[550,842],[598,892],[562,954],[482,958],[408,1012],[350,990],[306,1000],[236,1034],[148,978],[90,958],[98,904],[52,860]], { top: '#a6dcc4', base: '#64b6a2', low: '#3c8a88', spot: '#bfe6cc', shade: '#1f5668', shal: ['#4fa8a6', '#8fd2c2'], edge: 'bank', depth: 18 });
  set('palm', [[1310,498],[1350,430],[1440,426],[1500,390],[1600,408],[1688,392],[1764,428],[1842,436],[1882,500],[1848,540],[1874,598],[1792,636],[1716,626],[1650,664],[1548,646],[1470,656],[1412,616],[1338,594],[1354,540]], { shal: ['#62bcb0', '#a8dcbc'], top: '#ffe6a6', base: '#f6d08a', low: '#e9b876', spot: '#fff0bd', shade: '#b9684c', edge: 'dune', depth: 6 });
  set('wild', [[1298,858],[1326,780],[1420,762],[1480,712],[1590,726],[1668,696],[1746,728],[1838,738],[1890,812],[1866,866],[1898,928],[1824,990],[1728,1000],[1652,1046],[1546,1018],[1452,1036],[1380,972],[1308,950],[1326,900]], { top: '#67883a', base: '#48692e', low: '#2a4a2c', spot: '#8a9a3c', shade: '#14322c', shal: ['#2f6a68', '#4f8a78'], edge: 'mossy', depth: 24 });
  set('bay', [[636,896],[668,842],[730,842],[790,796],[850,812],[892,838],[890,892],[938,926],[1018,930],[1072,896],[1080,832],[1134,796],[1190,820],[1252,838],[1234,884],[1270,936],[1206,972],[1190,1020],[1096,1018],[1028,1056],[930,1036],[836,1058],[756,1016],[690,1014],[680,962],[630,940]], { top: '#c6cfb4', base: '#9db29a', low: '#6f8d84', spot: '#d9d6b4', shade: '#45606c', shal: ['#7fa6a4', '#b4cabc'], edge: 'chalk', depth: 16 });
}

// ---------- rivers: taper, meander, banks, open to the sea ----------
function river(pts, w0, w1) {
  const s0 = spline(pts, 24, false), N = s0.length - 1;
  const s = s0.map(([x, y], i) => [x + Math.sin(i * .19) * 5 * Math.sin(i / N * 3.1), y + Math.cos(i * .14) * 2]);
  const side = (k, extra) => s.map((p, i) => { const q = s[Math.min(i + 1, N)], o = s[Math.max(i - 1, 0)], a = Math.atan2(q[1] - o[1], q[0] - o[0]) + Math.PI / 2, t = i / N, w = (w0 + (w1 - w0) * t * t) * (1 + .18 * Math.sin(i * .23 + k)) + extra; return [p[0] + Math.cos(a) * w * k, p[1] + Math.sin(a) * w * k]; });
  const band = (ex) => [...side(1, ex), ...side(-1, ex).reverse()];
  path(band(5)); fill('#c8cc92'); path(band(2.4)); fill('#7d8a68');
  const b = band(0), [ax, ay] = s[0], [bx, by] = s[N];
  path(b); fill(lg(ax, ay, bx, by, '#8fcfd0', '#57adba', '#4a9cb0'));
  clipped(() => path(b), () => {
    path(shift(b, 5, 2)); g.filter = 'blur(3px)'; stroke('rgba(16,64,92,0.5)', 7); g.filter = 'none';
    s.forEach(([x, y], i) => { if (i % 5 === 0) { const w = w0 + (w1 - w0) * (i / N) ** 2; ell(x + R(-.6, .6) * w, y, R(2, 5), R(5, 11), rgba(pick(['#2f7a6c', '#e8fbf4', '#cfeee8']), R(.2, .5))); line([[x - w * .5, y], [x - w * .5 + R(4, 11), y]], 'rgba(255,255,255,0.7)', 1); } });
  });
  // mouth falls into the sea
  const d = 17; for (let k = -w1 * .9; k <= w1 * .9; k += 2.6) line([[bx + k, by - 2], [bx + k * 1.25, by + d + R(-3, 5)]], rgba(pick(['#ffffff', '#c4eef2', '#8fd4e0']), .85), 2.2);
  for (let i = 0; i < 14; i++) ell(bx + R(-w1, w1) * 1.7, by + d + R(-2, 8), R(2.5, 7), R(1.5, 4), 'rgba(248,255,252,0.75)');
  return s;
}

// ---------- red planet: a true sphere with a base on its crown ----------
function red_dust() {
  const cx = 1688, cy = 236, r = 135, top = cy - r, k = r / 208;
  g.save(); g.filter = 'blur(26px)'; poly(blob(1760, 190, 250, 210, 10, .2), 'rgba(34,26,82,0.9)'); poly(blob(1650, 270, 200, 170, 9, .25), 'rgba(88,48,120,0.55)'); g.restore();
  for (let i = 0; i < 120; i++) { const x = R(1470, 1915), y = R(20, 420); if (Math.hypot((x - 1730) / 230, (y - 210) / 210) < 1) ell(x, y, R(.5, 1.5), R(.5, 1.5), rgba('#ffffff', R(.4, .95))); }
  for (const [x, y, z] of [[1496, 150, 1.2], [1884, 120, 1], [1870, 370, 1.3], [1520, 340, .8]]) stars(x, y, z);
  glow(cx, cy, r * 1.4, '#ff8a5c', .4);
  const disc = () => { g.beginPath(); g.arc(cx, cy, r, 0, TAU); };
  disc(); fill(rg(cx - 70, cy - 112, r * 2.1, '#ffc08a', '#dd7048', '#a14046', '#532a52'));
  // surface coordinates: lon/lat on a tilted sphere give true perspective
  const tilt = .55, proj = (lon, lat) => { const x = Math.cos(lat) * Math.sin(lon), y0 = Math.sin(lat), z0 = Math.cos(lat) * Math.cos(lon); const y = y0 * Math.cos(tilt) - z0 * Math.sin(tilt), z = y0 * Math.sin(tilt) + z0 * Math.cos(tilt); return [cx + x * r, cy - y * r, z]; };
  clipped(disc, () => {
    for (let i = 0; i < 90; i++) { const [x, y, z] = proj(R(-1.6, 1.6), R(-1, 1.5)); if (z > 0) ell(x, y, R(12, 34), R(5, 13) * (z * .6 + .3), rgba(pick(['#ffa066', '#9c3c44', '#c9583f', '#ffbe88']), R(.12, .3)), R(-.3, .3)); }
    for (let i = 0; i < 70; i++) { const lon = R(-1.6, 1.6), lat = R(-1, 1.45), [x, y, z] = proj(lon, lat); if (z < .06) continue; const sz = i < 7 ? R(14, 23) : R(2.5, 8), ang = Math.atan2(y - cy, x - cx); ell(x, y, sz * Math.max(.2, z), sz, rgba('#8a3340', .55), ang); ell(x + Math.cos(ang) * 1.8, y + Math.sin(ang) * 1.8, sz * .8 * Math.max(.2, z), sz * .84, rgba('#c25c46', .85), ang); g.beginPath(); g.ellipse(x, y, sz * Math.max(.2, z) + 1, sz + 1, ang, -1.3, 1.3); stroke('rgba(255,204,156,0.65)', 1.4); }
    for (const lat of [-.55, -.1, .42]) { let p = []; for (let lon = -1.7; lon <= 1.7; lon += .1) { const q = proj(lon, lat + Math.sin(lon * 5) * .045); if (q[2] > 0) p.push(q); } line(p, 'rgba(120,36,52,0.15)', 7); line(shift(p.map((q) => [q[0], q[1]]), 0, -5), 'rgba(255,190,140,0.14)', 2); }
    // terminator
    g.filter = 'blur(20px)'; g.beginPath(); g.arc(cx - 78, cy - 66, r + 62, 0, TAU); stroke('rgba(40,10,62,0.68)', 96); g.filter = 'none';
    g.filter = 'blur(5px)'; g.beginPath(); g.arc(cx, cy, r - 4, 3.2, 5.0); stroke('rgba(255,226,196,0.6)', 8); g.filter = 'none';
  });
  g.save(); g.translate(cx, cy); g.scale(.76, .76); g.translate(-cx, -cy);
  { const r = 190, top = cy - r;
  // base on the upper surface; modules on the horizon stand along its normal
  const onRim = (a, sink, fn) => { g.save(); g.translate(cx + Math.cos(a) * (r - sink), cy + Math.sin(a) * (r - sink)); g.rotate((a + Math.PI / 2) * .85); fn(); g.restore(); };
  onRim(-2.2, 8, () => dome(0, 0, 13));
  onRim(-1.95, 22, () => { rrect(-9, -4, 18, 7, 2, '#8d86a8', INK, .9); line([[0, 0], [0, -20]], '#dfe3f2', 2.4); ell(-1, -24, 13, 8.5, '#e9ecf8', -.6, INK, .9); line([[-2, -24], [-9, -34]], '#8d91b0', 1.2); });
  onRim(-1.1, 7, () => dome(0, 0, 17)); onRim(-.86, 24, () => dome(0, 0, 9, false));
  const t = (a, b) => { curve(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 9, b[0], b[1], '#5b5a84', 8); curve(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 9, b[0], b[1], '#d5daee', 5); };
  road([[cx - 116, cy - 62], [cx - 62, cy - 52], [cx + 30, cy - 70], [cx + 70, cy - 44], [cx + 104, cy - 30]], 5, '#f0ab7c');
  t([cx - 6, top + 62], [cx - 76, top + 80]); t([cx - 6, top + 62], [cx + 66, top + 74]); t([cx - 6, top + 62], [cx - 30, top + 22]);
  dome(cx - 32, top + 24, 19); dome(cx + 18, top + 26, 14);
  dome(cx - 82, top + 86, 24); dome(cx + 72, top + 80, 27); dome(cx - 6, top + 70, 37);
  for (const [x, y] of [[cx + 30, top + 118], [cx - 116, top + 126]]) { shadow(x, y, 20, 5, .35); rrect(x - 17, y - 19, 34, 19, [10, 10, 2, 2], lg(x, y - 19, x, y, '#f4f5fc', '#8f94b8'), INK, .9); for (const d of [-9, 2]) rrect(x + d, y - 13, 6, 5, 2, '#ffd978', INK, .5); line([[x - 17, y - 5], [x + 17, y - 5]], '#e8883c', 2); }
  ell(cx + 104, top + 160, 34, 12, '#8d86a8', 0, INK, 1); ell(cx + 104, top + 160, 23, 8, null, 0, '#ffd34f', 1.6);
  { const x = cx + 104, y = top + 158; poly([[x - 10, y], [x - 8, y - 24], [x, y - 44], [x + 8, y - 24], [x + 10, y]], lg(x - 10, y, x + 10, y, '#fff', '#a7abc8'), INK, 1); ell(x, y - 24, 4, 4, '#5aa9d6', 0, INK, .8); for (const k of [-1, 1]) poly([[x + k * 9, y - 12], [x + k * 18, y + 3], [x + k * 9, y + 1]], '#e8604c', INK, .8); }
  solar(cx - 132, top + 156, 4); solar(cx - 108, top + 178, 4);
  rover(cx + 2, top + 164); astronaut(cx - 46, top + 120, 1.15); astronaut(cx - 28, top + 130); astronaut(cx + 66, top + 188);
  }
  g.restore();
}

// ---------- ships: the sail outline is re-pathed so no stray boxes remain ----------
function longship(x, y, s = 1, sail = true, flip = 1) {
  g.save(); g.translate(x, y); g.scale(s * flip, s);
  ell(2, 7, 44, 7, 'rgba(16,60,110,0.3)');
  if (sail) {
    line([[0, -2], [0, -50]], '#5b3a36', 2.6);
    const p = () => { g.beginPath(); g.moveTo(-18, -44); g.quadraticCurveTo(2, -47, 19, -44); g.quadraticCurveTo(27, -29, 18, -13); g.quadraticCurveTo(0, -9, -17, -13); g.quadraticCurveTo(-9, -29, -18, -44); g.closePath(); };
    p(); fill('#f6ead2'); clipped(p, () => { for (let k = -17; k < 26; k += 12) rrect(k, -52, 6, 46, 0, '#c9554a'); ell(-12, -28, 16, 24, 'rgba(255,255,255,0.2)'); });
    line([[-20, -44], [21, -44]], '#5b3a36', 2.4); poly([[0, -50], [11, -52], [0, -56]], '#c9554a');
  }
  g.beginPath(); g.moveTo(-36, -8); g.quadraticCurveTo(-30, 8, 0, 8); g.quadraticCurveTo(30, 8, 36, -8); g.quadraticCurveTo(20, -1, 0, -1); g.quadraticCurveTo(-20, -1, -36, -8); fill(lg(0, -4, 0, 8, '#a56a45', '#5e3638')); stroke(INK, 1);
  curve(-30, 2, 0, 9, 30, 2, '#cf9560', 1.2);
  curve(34, -6, 41, -14, 36, -22, '#6e4038', 3.4); ell(34, -23, 3.6, 2.8, '#6e4038'); ell(33, -23.5, .8, .8, '#ffd66b'); curve(-34, -6, -42, -16, -34, -19, '#6e4038', 3);
  for (let k = -20; k <= 20; k += 8) ell(k, -.5, 3.8, 3.8, (k / 8) % 2 ? '#e9b84a' : '#4d86a8', 0, INK, .7);
  g.restore();
}
function fjord() {
  // the inlet is cut into the coast itself; only dress it
  for (const [x, y, s] of [[318, 244, 1.4], [334, 276, 1], [374, 250, 1.1], [432, 292, .9], [372, 344, 1.2], [404, 386, 1], [492, 320, 1.3]]) boulder(x, y + 4, 8 * s, '#8c95ba', '#f4faff');
  longship(420, 366, .62, true); longship(358, 284, .44, false, -1);
  for (const [x, y, r] of [[470, 400, 14], [446, 340, 7], [390, 302, 6], [500, 362, 9]]) floe(x, y, r);
}

// ---------- links ----------
function causeway(pts, w = 12) {
  const s = spline(pts, 24, false);
  line(s.map(([x, y]) => [x + 4, y + 9]), 'rgba(14,50,80,0.3)', w + 5);
  line(s.map(([x, y]) => [x, y + 6]), '#6f687c', w + 3); line(s, '#c4b6a8', w + 3); line(s, '#e8d8b8', w - 3);
  s.forEach(([x, y], i) => { if (i % 4 === 2) ell(x + R(-3, 3), y + R(-2, 2), R(2, 4), R(1.4, 2.6), pick(['#cbb89a', '#f6ead0', '#b0a294'])); if (i % 9 === 4) boulder(x + (i % 2 ? 1 : -1) * w * .9, y + 6, R(3.5, 6), '#a39aa8', '#7cae5a'); });
}

// ---------- cloud sky ----------
function mist(x, y, rx, ry, a = .8) { g.save(); g.filter = 'blur(9px)'; for (let i = 0; i < 9; i++) ell(x + R(-.75, .75) * rx, y + R(-.4, .4) * ry, rx * R(.22, .45), ry * R(.45, .9), `rgba(244,250,255,${a * R(.25, .7)})`); g.filter = 'none'; for (let i = 0; i < 7; i++) { const px = x + R(-.9, .9) * rx, py = y + R(-.3, .5) * ry; curve(px - 22, py, px, py - 7, px + 24, py + 1, `rgba(255,255,255,${a * .6})`, 2); } g.restore(); }
function fall(x, y, len, w = 9) {
  const n = 34; for (let i = 0; i < n; i++) { const k = R(-.5, .5), t0 = R(0, .55), t1 = t0 + R(.2, .45), sp = (t) => w * (1 + t * t * 2.4); line([[x + k * sp(t0), y + len * t0], [x + k * sp(t1) + R(-1, 1), y + len * t1]], rgba(pick(['#ffffff', '#cdf0fa', '#8fd6ee']), Math.max(.12, 1 - t1 * .95)), R(1, 2.4)); }
  line([[x, y], [x, y + len * .35]], 'rgba(150,222,244,0.9)', w * .7);
  g.save(); g.filter = 'blur(4px)'; for (let i = 0; i < 14; i++) ell(x + R(-1.8, 1.8) * w, y + len + R(-18, 14), R(3, 9), R(2, 6), 'rgba(255,255,255,0.6)'); g.restore();
}
function hangBridge(x0, y0, x1, y1, sag) { ropeBridge(x0, y0, x1, y1, sag); for (const [x, y] of [[x0, y0], [x1, y1]]) { line([[x, y + 3], [x, y - 17]], '#5d3f3a', 3.4); ell(x, y - 17, 2.6, 1.8, '#d9a875'); } }

// ---------- reef town ----------
function ledge(x, y, rx, ry, deep = 0) {
  ell(x + 6, y + ry * 1.7, rx * 1.05, ry, 'rgba(8,30,70,0.35)');
  const face = blob(x, y + ry * .75, rx * .97, ry * 1.15, 12, .2); poly(face, lg(x, y, x, y + ry * 2, '#4f7f94', '#2c4a70', '#21345c'));
  clipped(() => path(face), () => { for (let i = 0; i < rx / 3; i++) { const px = x + R(-rx, rx); line([[px, y + R(0, ry)], [px + R(-4, 4), y + R(ry, ry * 2)]], 'rgba(20,30,70,0.45)', R(1, 2.4)); } });
  const top = blob(x, y, rx, ry, 12, .16); poly(top, lg(x - rx, y - ry, x + rx, y + ry, '#d8d8a0', '#8fb89a', '#5e8f94'));
  clipped(() => path(top), () => { for (let i = 0; i < rx; i++) ell(x + R(-rx, rx), y + R(-ry, ry), R(1, 4), R(.8, 2.4), rgba(pick(['#f4eec0', '#5f9a88', '#c98fa0']), .6)); });
}
function room(x, y, w, kind) { // one furnished floor, base line at y
  if (kind % 3 === 0) { rrect(x - w * .38, y - 7, 15, 5, 2, '#e8806a', INK, .5); rrect(x - w * .38, y - 10, 5, 4, 2, '#fff4de'); person(x + w * .05, y - 1, undefined, .9); rrect(x + w * .24, y - 16, 8, 14, 1, '#a8704f', INK, .5); }
  else if (kind % 3 === 1) { rrect(x - 8, y - 9, 16, 2.6, 1, '#a8704f', INK, .5); line([[x, y - 7], [x, y - 1]], '#7a4a3a', 2); person(x - 13, y - 1, undefined, .85); person(x + 13, y - 1, undefined, .85); ell(x, y - 12, 2.4, 2.4, '#ffd36b'); }
  else { for (const d of [-.32, -.12, .3]) { rrect(x + d * w - 4, y - 6, 8, 5, 1, '#c9704f', INK, .5); leafBall(x + d * w, y - 10, 5, '#5fb460', 7); } person(x + w * .08, y - 1, '#e9a23b', .9); }
}
function habitat(x, y, w, h, o = {}) { // glass hull standing on base line y
  const L = x - w / 2, floors = o.floors || 1, rad = o.rad ?? Math.min(w / 2, h);
  const hull = () => { g.beginPath(); g.roundRect(L, y - h, w, h, [rad, rad, o.low ?? 9, o.low ?? 9]); };
  glow(x, y - h * .5, Math.max(w, h) * .85, '#ffe6a0', .38);
  hull(); fill(lg(x, y - h, x, y, 'rgba(150,224,238,0.6)', 'rgba(255,236,184,0.88)', 'rgba(246,200,130,0.92)'));
  clipped(hull, () => {
    const fh = (h - 8) / floors;
    for (let f = 0; f < floors; f++) { const b = y - 7 - f * fh; rrect(L, b - 1, w, 3.4, 0, '#8a5f66'); const n = Math.max(1, Math.round(w / 62)); for (let i = 0; i < n; i++) room(L + w * (i + .5) / n, b - 1, w / n, (o.kind || 0) + i + f); ell(x + R(-w, w) * .2, b - fh + 7, 2.6, 2.2, '#fff6b8'); line([[x, b - fh + 1], [x, b - fh + 6]], '#7a5a60', 1); }
    rrect(L, y - 7, w, 8, 0, '#6f7f9c');
    if (o.ribs !== false) for (let k = L + w / (o.ribs || 4); k < L + w - 3; k += w / (o.ribs || 4)) curve(x + (k - x) * .45, y - h - 2, k + (k - x) * .12, y - h * .55, k, y - 6, 'rgba(214,255,250,0.65)', 1.6);
  });
  hull(); stroke('rgba(234,255,255,0.95)', 2.2);
  curve(L + 5, y - h * .4, L + 5, y - h + rad * .2, L + Math.max(rad, 14), y - h + 5, 'rgba(255,255,255,0.9)', 3);
  rrect(L - 4, y - 7, w + 8, 9, 4, lg(L, y, L + w, y, '#cfd8e4', '#8894b2', '#586488'), INK, .9);
  for (let k = L + 6; k < L + w - 3; k += 12) ell(k, y - 2.5, 1.7, 1.7, '#ffe58a');
}
function pipe(a, c1, c2, b, w = 13) {
  const p = () => { g.beginPath(); g.moveTo(...a); g.bezierCurveTo(...c1, ...c2, ...b); };
  p(); stroke('rgba(30,66,104,0.8)', w + 3); p(); stroke('rgba(176,232,236,0.9)', w - 1); p(); g.setLineDash([2.4, 15]); g.lineCap = 'butt'; g.lineWidth = w + 2; g.strokeStyle = '#7f8cae'; g.stroke(); g.setLineDash([]); g.save(); g.translate(0, -w * .25); p(); stroke('rgba(255,255,255,0.85)', 2); g.restore();
}
function sub(x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s); g.rotate(-.06);
  poly([[20, -2], [70, -14], [70, 14], [20, 3]], lg(20, 0, 70, 0, 'rgba(255,248,180,0.65)', 'rgba(255,248,180,0)'));
  poly([[-24, -2], [-35, -12], [-33, 10], [-24, 4]], '#d9783a', INK, .9); line([[-36, -8], [-36, 6]], '#5a5a70', 2.4);
  rrect(-8, -22, 16, 12, [6, 6, 0, 0], '#f0b040', INK, .9); line([[0, -22], [0, -30]], '#6a6a80', 2); line([[0, -30], [6, -30]], '#6a6a80', 2);
  ell(0, 0, 27, 14, lg(0, -14, 0, 14, '#ffe27a', '#efac38', '#b5702f'), 0, INK, 1.2);
  for (const d of [-11, 2, 15]) { ell(d, -1, 5, 5, '#8fe0ee', 0, '#8a5a2c', 1.8); ell(d - 1.5, -2.5, 1.6, 1.6, '#fff'); }
  g.restore(); for (let i = 0; i < 7; i++) ell(x - 46 * s - i * 8, y - i * 3 + R(-4, 4), 3 - i * .25, 3 - i * .25, null, 0, 'rgba(230,255,255,0.85)', 1);
}
function kelp_hollow() {
  const rim = fractal([[672,588],[700,520],[760,500],[812,446],[902,456],[968,436],[1040,458],[1120,442],[1190,488],[1248,540],[1228,600],[1252,656],[1180,700],[1096,706],[1040,740],[940,718],[860,742],[792,710],[710,698],[690,636]], .2);
  for (const [w, c, a] of [[52, '#3f8c9e', .7], [30, '#6cb8b0', .9], [12, '#b9d8b0', 1]]) { path(fractal(rim, .2)); stroke(rgba(c, a), w); }
  path(rim); fill(lg(955, 440, 955, 740, '#58bfb8', '#26849c', '#174a7c'));
  clipped(() => path(rim), () => {
    g.filter = 'blur(10px)'; for (let i = 0; i < 26; i++) poly(blob(R(690, 1230), R(470, 720), R(30, 70), R(12, 30), 7, .3), rgba(pick(['#17496c', '#57c4b0', '#d8d8a0', '#1c6a80']), .35)); path(shift(rim, 0, 15)); stroke('rgba(8,28,76,0.65)', 30); g.filter = 'none';
    for (let i = 0; i < 5; i++) { const x = 760 + i * 108; poly([[x, 430], [x + 30, 430], [x - 40, 750], [x - 112, 750]], 'rgba(214,255,238,0.09)'); }
    for (let i = 0; i < 120; i++) { const x = R(690, 1230), y = R(456, 560); curve(x, y, x + R(4, 10), y - R(2, 6), x + R(12, 22), y + R(-2, 2), 'rgba(220,255,236,0.25)', 1.2); }
    // back kelp forest
    for (let i = 0; i < 44; i++) { const left = i % 2, x = left ? R(682, 760) : R(1170, 1246); kelp(x, R(580, 726), R(50, 130), R(.8, 1.15), pick(['#2f7f5c', '#3f9e5c', '#6aac48', '#1f6a68'])); }
    for (const x of [838, 852, 866, 1040, 1052, 1066]) kelp(x, R(510, 540), R(40, 66), .8, '#2c7468');
  });
  path(rim); stroke('rgba(232,255,240,0.7)', 2);
  for (let i = 0; i < rim.length; i += 11) { const [x, y] = rim[i]; if (rnd() < .65 && !(x > 860 && x < 930 && y > 690)) boulder(x, y, R(5, 13), pick(['#b8a894', '#9c94a0', '#c4b49c']), rnd() < .5 ? '#7cae6a' : null); }
  ledge(1000, 526, 66, 14); ledge(804, 560, 82, 17); ledge(1136, 566, 66, 15);
  pipe([850, 543], [900, 540], [890, 600], [920, 622]); pipe([1032, 514], [1070, 500], [1090, 540], [1116, 545]); pipe([985, 530], [960, 560], [990, 570], [965, 585], 11);
  habitat(1006, 524, 60, 36, { kind: 2 });
  habitat(802, 558, 122, 46, { rad: 23, low: 23, kind: 0, ribs: 6 });
  habitat(1138, 564, 58, 84, { floors: 3, kind: 1, ribs: 3 });
  ledge(950, 658, 98, 21); ledge(756, 664, 52, 13); ledge(1150, 652, 70, 16);
  pipe([1000, 634], [1040, 606], [1050, 690], [1100, 646]); pipe([900, 644], [860, 670], [830, 610], [778, 650]); pipe([1160, 562], [1204, 580], [1210, 620], [1176, 640], 11);
  habitat(950, 654, 116, 92, { floors: 2, kind: 1, ribs: 5 });
  habitat(906, 658, 44, 46, { kind: 2 }); habitat(1004, 662, 52, 40, { kind: 0 });
  habitat(756, 662, 56, 42, { kind: 2 }); habitat(1138, 650, 100, 50, { rad: 40, kind: 2, ribs: 7 });
  ledge(852, 708, 46, 10); pipe([880, 700], [905, 700], [920, 680], [930, 660], 9); habitat(850, 706, 46, 32, { kind: 0 });
  for (const [x, y, rx] of [[760, 706, 40], [1030, 712, 62], [1120, 694, 40], [712, 640, 20], [1212, 670, 26]]) ledge(x, y, rx, 9);
  [[738, 704, 1.3, '#ff7f8e', 0], [770, 710, 1, '#ffb347', 1], [790, 702, .9, '#c884e8', 3], [1000, 712, 1.2, '#ffd25c', 0], [1030, 714, 1, '#ff9bb0', 2], [1060, 710, 1.3, '#c884e8', 3], [1110, 694, 1.1, '#ff7f8e', 0], [1136, 692, .9, '#ff9b52', 1], [712, 638, .9, '#ff9bb0', 3], [1212, 668, 1, '#ffb347', 0], [760, 566, .7, '#ff7f8e', 2], [1180, 566, .8, '#c884e8', 0], [930, 678, .7, '#ff9b52', 2], [976, 680, .8, '#ff7f8e', 0], [700, 690, .8, '#ffd25c', 1]].forEach(([x, y, s, c, k]) => coral(x, y, s, c, k));
  for (const [x, y, h] of [[716, 700, 70], [814, 718, 40], [1090, 712, 52], [1228, 690, 66]]) kelp(x, y, h, 1, '#4fa652');
  sub(1062, 478, .95); turtle(884, 484, 1.05);
  for (const [x, y] of [[730, 540], [746, 552], [728, 566], [756, 536]]) fish(x, y, .85, '#ff8a6b', 1);
  for (const [x, y] of [[1196, 612], [1214, 626], [1188, 632]]) fish(x, y, .8, '#8fd8ff', -1);
  for (const [x, y] of [[936, 478], [956, 488], [978, 476]]) fish(x, y, .75, '#ffc95c', -1);
  fish(878, 610, .8, '#f2e25c', 1); fish(1048, 596, .8, '#ff9bd0', -1);
  for (let i = 0; i < 60; i++) { const x = R(720, 1200), y = R(462, 700), r = R(1, 3); ell(x, y, r, r, null, 0, 'rgba(235,255,255,0.7)', 1); }
}

// ---------- Lantern Valley: varied houses and hillside paddies ----------
function eaveBox(x, y, w, h, wall) { rrect(x - w / 2, y - h, w, h, 1, lg(x - w / 2, y - h, x + w / 2, y, lit(wall, .2), dim(wall, .14)), INK, .9); for (let k = -w / 2 + 2; k <= w / 2 - 1; k += (w - 4) / Math.max(2, Math.round(w / 12))) line([[x + k, y - h], [x + k, y]], '#8c3f3c', 1.8); }
function twoStorey(x, y, c = '#3f5f70') { shadow(x + 5, y, 30, 6, .26); rrect(x - 24, y - 4, 48, 5, 1, '#b4a8a6', INK, .6); eaveBox(x, y - 3, 40, 21, '#fdf1d8'); door(x - 8, y - 3, 8, 13, '#9c3f39'); win(x + 9, y - 17, 8, 7, '#7a3c3a'); curvedRoof(x, y - 22, 52, 12, c); eaveBox(x, y - 31, 28, 17, '#f3dcc0'); win(x - 6, y - 43, 6, 7, '#7a3c3a', true); win(x + 6, y - 43, 6, 7, '#7a3c3a', true); line([[x - 17, y - 34], [x + 17, y - 34]], '#8c3f3c', 2); curvedRoof(x, y - 46, 44, 17, c); }
function lHouse(x, y) { shadow(x + 8, y, 46, 7, .26); eaveBox(x - 10, y - 8, 46, 22, '#f6e2c4'); win(x - 22, y - 24, 7, 7, '#7a3c3a'); door(x - 6, y - 8, 8, 13, '#9c3f39'); curvedRoof(x - 10, y - 28, 60, 19, '#56507a'); eaveBox(x + 22, y + 4, 26, 24, '#fdf1d8'); win(x + 22, y - 14, 9, 9, '#7a3c3a', true); curvedRoof(x + 22, y - 18, 40, 21, '#46547c'); }
function teaHouse(x, y) { shadow(x + 5, y, 32, 6, .26); rrect(x - 27, y - 7, 54, 8, 2, '#9a6a4c', INK, .8); for (const d of [-22, -12, 0, 12, 22]) line([[x + d, y + 1], [x + d, y + 7]], '#5d3b3e', 2.4); rrect(x - 21, y - 26, 42, 19, 0, 'rgba(70,40,50,0.55)'); person(x - 9, y - 7, '#3f79c4', .9); person(x + 10, y - 7, '#e2604f', .9); rrect(x - 4, y - 13, 9, 3, 1, '#d9a875', INK, .5); for (const d of [-21, 21]) line([[x + d, y - 7], [x + d, y - 27]], '#8c3f3c', 3); curvedRoof(x, y - 24, 60, 20, '#3f6470'); lantern(x - 24, y - 17, .6); lantern(x + 24, y - 17, .6); }
function shopHouse(x, y) { shadow(x + 4, y, 24, 5, .26); eaveBox(x, y, 32, 25, '#e9cfae'); rrect(x - 12, y - 17, 24, 17, 0, '#4a2f38'); for (let k = -11; k < 10; k += 8) rrect(x + k, y - 17, 6.5, 9, [0, 0, 2, 2], '#35578c'); ell(x + 6, y - 4, 4, 3.4, '#c2703f', 0, INK, .6); curvedRoof(x, y - 22, 44, 18, '#46547c'); }
function lantern_valley() {
  karst(150, 814, 30, 96); karst(196, 794, 26, 70); karst(114, 826, 20, 52);
  paddy();
  river([[196, 800], [250, 812], [288, 846], [268, 884], [308, 912], [326, 950], [296, 984], [306, 1012]], 3, 14);
  road([[132, 894], [180, 908], [256, 900], [312, 896], [372, 904], [426, 932], [478, 928], [522, 911]], 9);
  road([[372, 904], [392, 846], [352, 800], [296, 752]], 9); road([[180, 908], [172, 852]], 6);
  speckle(LAND.lantern, 90, tuft('rgba(28,104,104,0.65)'));
  const L = [], add = (y, f) => L.push([y, f]);
  add(826, () => pagoda(380, 826));
  add(866, () => twoStorey(196, 866)); add(892, () => villa(132, 892, 38)); add(884, () => shopHouse(232, 884));
  add(958, () => lHouse(166, 956)); add(948, () => teaHouse(384, 952)); add(976, () => twoStorey(452, 970, '#56507a'));
  add(786, () => villa(326, 786, 34)); add(880, () => shopHouse(350, 878)); add(1002, () => villa(228, 998, 34, '#f3dcc0'));
  [[102, 848, 1], [246, 838, .8], [334, 846, .85], [420, 860, .7], [96, 940, .9], [128, 970, .7], [416, 990, .85], [522, 954, .8], [304, 752, .8], [444, 776, .85], [268, 960, .7]].forEach(([x, y, s]) => add(y, () => blossom(x, y, s)));
  [[232, 758, .9], [118, 836, .7], [452, 752, .8], [68, 884, .7], [506, 770, .65]].forEach(([x, y, s]) => add(y, () => tree(x, y, s, '#3f8f68')));
  add(895, () => archBridge(292, 901, 62));
  add(920, () => lanternString(176, 920, 250, 912, 5)); add(984, () => lanternString(344, 980, 426, 984, 6));
  [[150, 912], [250, 902], [362, 910], [410, 926], [318, 874], [204, 972]].forEach(([x, y]) => add(y, () => person(x, y)));
  sorted(L);
  const bx = 318, by = 948; g.beginPath(); g.moveTo(bx - 10, by); g.quadraticCurveTo(bx, by + 10, bx + 11, by - 1); g.closePath(); fill('#8c5440'); stroke(INK, .8); person(bx - 2, by + 2, '#e9a23b', .75);
}

// ---------- more house types, so no town repeats one drawing ----------
function terraceRow(x, y) { [[-25, 26, 30, '#f6c1cf', '#3f6d9c'], [0, 24, 40, '#fbeccc', '#c9503f'], [24, 27, 33, '#a9d8d0', '#d9763a']].forEach(([dx, w, h, wall, roof]) => cottage(x + dx, y + (dx === 0 ? 2 : 0), { w, h, rh: 16, gable: true, wall, roof, dw: 7 })); }
function boatShed(x, y) { shadow(x + 6, y, 34, 7, .26); poly([[x - 28, y], [x - 28, y - 18], [x, y - 36], [x + 28, y - 18], [x + 28, y]], lg(x - 28, y - 30, x + 28, y, '#c58a5c', '#80513f'), INK, 1); for (let k = -24; k < 27; k += 6) line([[x + k, y - 2], [x + k, y - 18 - (28 - Math.abs(k)) * .55]], 'rgba(70,35,35,0.45)', 1); rrect(x - 15, y - 19, 30, 19, [12, 12, 0, 0], '#3b2a36', INK, .8); g.beginPath(); g.moveTo(x - 11, y - 8); g.quadraticCurveTo(x, y + 4, x + 12, y - 9); g.closePath(); fill('#e2604f'); stroke(INK, .7); roofFill([[x - 34, y - 14], [x, y - 40], [x, y - 33], [x - 30, y - 10]], '#3f8a7c'); roofFill([[x, y - 40], [x + 34, y - 14], [x + 30, y - 10], [x, y - 33]], '#35776c'); }
function inn(x, y) { cottage(x - 12, y - 6, { w: 48, h: 34, rh: 20, hip: true, wall: '#ffd98a', roof: '#c9503f', timber: true, dormer: true, chimney: true }); cottage(x + 18, y + 4, { w: 30, h: 27, rh: 22, gable: true, wall: '#fbeccc', roof: '#3f6d9c', shutters: '#3d7a83' }); rrect(x - 36, y - 26, 8, 10, 2, '#8a5a43', INK, .7); ell(x - 32, y - 21, 2.4, 2.4, '#ffd35c'); }
function barn(x, y) { shadow(x + 8, y, 38, 8, .26); rrect(x - 30, y - 24, 60, 24, 1, lg(x - 30, y - 24, x + 30, y, '#b0704c', '#7a4638'), INK, 1); for (let k = -27; k < 30; k += 5) line([[x + k, y - 23], [x + k, y - 1]], 'rgba(60,30,30,0.4)', 1); rrect(x - 11, y - 20, 22, 20, [3, 3, 0, 0], '#5b3338', INK, .8); line([[x - 11, y - 20], [x + 11, y]], '#d9b48a', 1.6); line([[x + 11, y - 20], [x - 11, y]], '#d9b48a', 1.6); roofFill([[x - 37, y - 20], [x - 24, y - 42], [x, y - 52], [x + 24, y - 42], [x + 37, y - 20]], '#c99a48', 'thatch'); ell(x, y - 33, 5, 5, '#4a2f38', 0, '#e8c588', 1.4); }
function chapel(x, y) { shadow(x + 8, y, 34, 7, .26); const st = (L, T, w, h) => { rrect(L, T, w, h, 1, lg(L, T, L + w, T + h, '#ded6cc', '#a49cae'), INK, 1); for (let i = 0; i < w * h / 60; i++) rrect(L + R(2, w - 8), T + R(2, h - 5), 6, 3, 1, rgba(pick(['#ffffff', '#6f6888']), .35)); }; st(x - 6, y - 24, 34, 24); roofFill([[x - 9, y - 23], [x - 2, y - 40], [x + 26, y - 40], [x + 32, y - 23]], '#8a6a78'); st(x - 24, y - 44, 18, 44); roofFill([[x - 27, y - 43], [x - 15, y - 64], [x - 3, y - 43]], '#6e5a70'); door(x - 15, y, 8, 13, '#5b3338'); win(x - 15, y - 35, 4.5, 8, '#d8cfc4'); for (const d of [6, 18]) win(x + d, y - 18, 4.5, 10, '#d8cfc4'); line([[x - 15, y - 64], [x - 15, y - 73]], '#5a4350', 1.6); line([[x - 19, y - 70], [x - 11, y - 70]], '#5a4350', 1.6); }
function domeHouse(x, y) { shadow(x + 6, y, 27, 6, .24); rrect(x - 21, y - 22, 42, 22, 2, lg(x - 21, y - 22, x + 21, y, '#fff4da', '#f2d5a4', '#cf9f70'), INK, 1); g.beginPath(); g.ellipse(x - 3, y - 22, 15, 17, 0, Math.PI, 0); g.closePath(); fill(rg(x - 9, y - 34, 26, '#ffffff', '#f6dcae', '#c9966a')); stroke(INK, 1); line([[x - 3, y - 39], [x - 3, y - 46]], '#8a5a42', 1.4); ell(x - 3, y - 46, 1.8, 1.8, '#e8b040'); door(x - 4, y, 9, 15, '#3f6fae'); win(x + 12, y - 15, 5, 7, '#2f8f98'); ell(x - 14, y - 13, 3, 3, '#2f8f98', 0, INK, .7); }
function windTower(x, y) { shadow(x + 7, y, 26, 6, .24); const b = (L, w, h) => { rrect(L, y - h, w, h, 1.5, lg(L, y - h, L + w, y, '#f8ddaa', '#e3b77c', '#b98258'), INK, 1); }; b(x + 2, 17, 52); for (const d of [6, 11]) rrect(x + 2 + d - 3, y - 49, 3.4, 13, 1.6, '#6a4038'); line([[x, y - 53], [x + 21, y - 53]], '#8a5a42', 2.4); b(x - 22, 28, 24); for (let k = -21; k < 2; k += 7) rrect(x + k, y - 28, 4, 5, [2, 2, 0, 0], '#f8ddaa', INK, .7); door(x - 9, y, 9, 14, '#b56a3a'); for (const k of [-19, 0]) line([[x + k, y - 16], [x + k + 3, y - 13]], '#7b5040', 2); }
function arcade(x, y) { shadow(x + 8, y, 40, 7, .24); rrect(x - 34, y - 27, 68, 27, 2, lg(x - 34, y - 27, x + 34, y, '#fbe8c4', '#dcae7a'), INK, 1); for (const d of [-22, 0, 22]) { rrect(x + d - 8, y - 17, 16, 17, [8, 8, 0, 0], '#7a4a40', INK, .9); } ell(x, y - 7, 3, 3.6, '#c2703f'); person(x - 22, y, '#ffffff', .8); poly([[x - 36, y - 27], [x - 30, y - 33], [x + 38, y - 33], [x + 34, y - 27]], '#fff0cf', INK, 1); for (let k = -31; k < 32; k += 9) rrect(x + k, y - 36, 5, 5, [2.5, 2.5, 0, 0], '#fbe8c4', INK, .7); }
function boatHouse(x, y) { shadow(x + 6, y, 34, 7, .25); rrect(x - 24, y - 12, 48, 12, 1, '#8a5946', INK, 1); door(x - 6, y, 9, 11, '#4a2c34'); win(x + 12, y - 10, 6, 5, '#d9a86a', true); const p = () => { g.beginPath(); g.moveTo(x - 33, y - 10); g.bezierCurveTo(x - 26, y - 38, x + 26, y - 38, x + 33, y - 10); g.quadraticCurveTo(x, y - 17, x - 33, y - 10); g.closePath(); }; p(); fill(lg(x, y - 34, x, y - 10, '#8a5946', '#553538')); clipped(p, () => { for (let k = -30; k <= 30; k += 7) curve(x + k * .4, y - 34, x + k, y - 24, x + k * 1.05, y - 8, 'rgba(40,20,30,0.6)', 1.2); ell(x - 4, y - 31, 24, 6, '#f4faff'); }); p(); stroke(INK, 1.1); }
function turfHouse(x, y) { shadow(x + 6, y, 30, 6, .25); rrect(x - 22, y - 13, 44, 13, 2, '#9c9aa8', INK, 1); for (let k = -18; k < 22; k += 8) ell(x + k, y - 6 + R(-3, 3), 4, 3, '#bdbcc8', 0, INK, .6); door(x, y, 9, 12, '#4a2c34'); g.beginPath(); g.moveTo(x - 29, y - 10); g.quadraticCurveTo(x - 6, y - 36, x, y - 34); g.quadraticCurveTo(x + 14, y - 32, x + 29, y - 10); g.quadraticCurveTo(x, y - 17, x - 29, y - 10); fill(lg(x, y - 34, x, y - 10, '#ffffff', '#c4d8f2')); stroke(INK, 1); rrect(x + 8, y - 34, 6, 10, 1, '#6f687c', INK, .7); for (let i = 0; i < 4; i++) ell(x + 14 + i * 5, y - 39 - i * 7, 3 + i, 2.6 + i, `rgba(250,252,255,${.8 - i * .18})`); }

// ---------- Cloudrest's own sky ----------
function skyPocket() {
  g.save(); g.filter = 'blur(30px)';
  poly(blob(960, 248, 340, 160, 14, .12), 'rgba(150,196,236,0.92)'); poly(blob(900, 190, 240, 80, 10, .2), 'rgba(182,212,244,0.75)'); poly(blob(1010, 320, 260, 90, 10, .2), 'rgba(236,226,232,0.75)');
  g.restore();
  for (const [x, y, w] of [[700, 120, 80], [1270, 180, 90], [880, 290, 110], [1080, 118, 70], [1060, 300, 60]]) for (let i = 0; i < 3; i++) curve(x - w + i * 22, y + i * 7, x, y - 6 + i * 7, x + w - i * 14, y + i * 7, 'rgba(255,255,255,0.4)', 3 - i * .7);
}
function cloudBank() {
  for (const [x, y, s, a] of [[668, 388, .7, 1], [730, 408, 1.05, 1], [806, 420, .65, .95], [890, 396, .5, .9], [1076, 404, .7, .95], [1150, 414, 1.15, 1], [1238, 392, .75, 1], [1284, 372, .45, .9]]) cloud(x, y, s, a, '#b8cdee');
}

// ---------- paddies: separate flat pools stepping up a slope ----------
function paddy() { // terraces cut into one hillside: level pools follow the contour, the summit sits off to the upper right
  const hill = fractal(spline([[416, 884], [424, 852], [450, 820], [486, 794], [524, 778], [552, 782], [568, 812], [572, 868], [554, 904], [508, 920], [462, 918], [428, 906]], 5), .07);
  const hp = () => path(hill), sx = 548, sy = 790;
  poly(shift(hill, 5, 9), 'rgba(16,52,56,0.3)');
  for (let k = 10; k >= 1; k--) poly(shift(hill, 0, k), mix('#9c7a56', '#5c4a3e', k / 10));
  poly(hill, '#6fb47a');
  clipped(hp, () => {
    for (const r of [132, 108, 84, 60, 36]) {
      const ph = R(0, 6), ring = (d, dy) => Array.from({ length: 48 }, (_, i) => { const t = i / 47 * TAU, k = r + d + Math.sin(t * 5 + ph) * 3.5 + Math.sin(t * 9 + ph) * 1.6; return [sx + Math.cos(t) * k * 1.02, sy + Math.sin(t) * k * .86 + dy]; });
      for (let k = 9; k >= 1; k--) poly(ring(0, k), mix('#b08a5e', '#6a513e', k / 9));
      poly(ring(0, 0), '#8cc872', rgba('#2c4a3c', .8), 1);
      if (r > 36) {
        const water = ring(-5, 0); poly(water, lg(sx - r, sy, sx - r * .3, sy + r, '#d6f2e8', '#70bcbc', '#468a98'), '#4f6a4c', 1.2);
        for (let t = .3; t < 3.6; t += 9 / r) for (const d of [-11, -18]) { const x = sx + Math.cos(t) * (r + d) * 1.02, y = sy + Math.sin(t) * (r + d) * .86; for (const e of [-1.6, 1.6]) line([[x, y], [x + e, y - 4]], '#367a3a', 1.2); }
        for (let i = 0; i < 4; i++) { const t = R(1.4, 2.9), x = sx + Math.cos(t) * (r - 9), y = sy + Math.sin(t) * (r - 9) * .86; line([[x - 6, y - 2], [x + 6, y + 2]], 'rgba(255,255,255,0.85)', 1.5); }
      }
    }
  });
  path(hill); stroke('rgba(30,70,56,0.8)', 1.2);
  for (const [x, y, r] of [[419, 872, 7], [424, 850, 6], [438, 830, 8], [447, 823, 5], [470, 803, 7], [506, 783, 6], [428, 904, 7], [439, 911, 5], [571, 858, 7], [566, 886, 6]]) leafBall(x, y, r, pick(['#3f8f68', '#2f7a68', '#57a374']), 12);
  boulder(456, 918, 6, '#8fa29c', '#4c8f6c'); boulder(540, 910, 7, '#8fa29c', '#4c8f6c');
  [[540, 794, .7, '#2f7a68'], [556, 812, .6, '#3f8f68'], [526, 790, .5, '#4f9a68']].forEach(([x, y, s, c]) => tree(x, y, s, c));
  tree(566, 842, .55, '#2f7a68'); blossom(426, 858, .6); blossom(560, 906, .55); person(466, 862, '#e9a23b', .85);
}
