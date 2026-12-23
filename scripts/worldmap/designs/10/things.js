// ---------- people and small stuff ----------
function person(x, y, s = 1, col) {
  col = col || pick(['#d9534f', '#4c78b5', '#e8a23a', '#6a9a58', '#9a5fa6', '#3f8f8f']);
  at(x, y, 0, s, () => { shadow(0, 0, 4, 1.6); line([[-1.5, -5], [-2, 0]], 1.6); line([[1.5, -5], [2, 0]], 1.6); P([[-3.5, -4], [-2, -11], [2, -11], [3.5, -4]], col, { w: .9, shade: 0 }); E(0, -13.5, 2.8, 2.8, '#f3c9a0', { w: .8, shade: 0 }); P(ell(0, -14.5, 3.1, 2.4, 8, Math.PI, TAU), pick(['#5a3a2a', '#2e2430', '#a8622c', '#e6c36a']), { w: .6, shade: 0 }); });
}
function fence(x0, y0, x1, y1, col = '#a0703f') {
  const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, L / 9 | 0);
  for (const h of [4, 8]) line([[x0, y0 - h], [x1, y1 - h]], 2, col, 1);
  for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; line([[x, y + 1], [x + R(-.5, .5), y - 11]], 2.4, '#6e4a30', 1); }
}
function bush(x, y, r, col) { shadow(x, y + r * .5, r, r * .35); P(scallop(x, y, r, r * .72, 7, .24), col, { w: .9, sp: 2.6 }); }
function flowers(x, y, rx, ry, n, cols = ['#fff6e0', '#f29bb0', '#ffd45c', '#b79be0']) { for (let i = 0; i < n; i++) { const px = x + R(-rx, rx), py = y + R(-ry, ry); line([[px, py], [px, py + 3]], .8, '#4f7a3a'); g.fillStyle = pick(cols); g.beginPath(); g.arc(px, py, R(1.4, 2.4), 0, TAU); g.fill(); } }
function rock(x, y, r, col = '#a9a3a8') { shadow(x, y + r * .4, r, r * .35); P([[x - r, y + r * .4], [x - r * .7, y - r * .3], [x - r * .1, y - r * .7], [x + r * .6, y - r * .4], [x + r, y + r * .4]], col, { w: .9 }); }
function lamp(x, y) { line([[x, y], [x, y - 14]], 1.5); glow(x, y - 16, 13, '255,200,90', .75); E(x, y - 16, 2.6, 3, '#ffd873', { w: .8, shade: 0 }); }

// ---------- buildings (origin = base centre) ----------
function windowAt(x, y, w, h, lit, arch) {
  const p = arch ? [[x, y + h], [x, y + w * .5], ...ell(x + w / 2, y + w * .5, w / 2, w / 2, 8, Math.PI, TAU), [x + w, y + h]] : rect(x, y, w, h);
  if (lit) glow(x + w / 2, y + h / 2, w * 1.5, '255,190,80', .35);
  P(p, lit ? '#ffd36e' : '#6f93b8', { w: .9, shade: 0 });
  line([[x + w / 2, y + (arch ? 1 : 0)], [x + w / 2, y + h]], .7); line([[x, y + h * .55], [x + w, y + h * .55]], .7);
  line([[x - 1, y + h + 1], [x + w + 1, y + h + 1]], 1.4, '#7a5238');
}
function door(x, w, h, col) { P([[x, 0], [x, -h + w / 2], ...ell(x + w / 2, -h + w / 2, w / 2, w / 2, 8, Math.PI, TAU), [x + w, 0]], col, { w: .9 }); line([[x + w / 2, -h + 1], [x + w / 2, 0]], .6); g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(x + w * .75, -h * .4, .9, 0, TAU); g.fill(); }
function tiles(col, step = 4.2) { return (a, b, c, d) => { for (let y = b + 3, r = 0; y < d + 6; y += step, r++) for (let x = a - 4 + (r % 2) * 3; x < c + 4; x += 6) { line(ell(x + 3, y - 1.5, 3, 2.6, 6, 0, Math.PI), .7, dk(col, .5), .75); } }; }
// cottage: gable end or long side to the viewer
function cottage(x, y, o = {}, ang = 0) {
  const { w = 34, h = 22, wall = '#f6ead0', roof = '#c65a45', gable = rnd() < .5, timber = false, lit = rnd() < .65, door: dc = '#7b4f3a', chim = rnd() < .7 } = o;
  at(x, y, ang, 1, () => {
    shadow(0, 0, w * .66, 5, .3);
    const rh = gable ? w * .52 : h * .82;
    if (chim) { Q(w * .2, -h - rh * .85, 6, rh * .6, '#b98a72', { w: .9 }); Q(w * .2 - 1, -h - rh * .85 - 3, 8, 3, '#8d6252', { w: .8 }); if (rnd() < .5) for (let i = 0; i < 3; i++) { g.fillStyle = `rgba(255,250,240,${.55 - i * .14})`; path(ell(w * .2 + 5 + i * 4, -h - rh * .85 - 10 - i * 8, 4 + i * 1.6, 3.4 + i)); g.fill(); } }
    if (gable) {
      P([[-w / 2, 0], [-w / 2, -h], [0, -h - rh], [w / 2, -h], [w / 2, 0]], wall);
      if (timber) { for (const l of [[[-w / 2, -h], [w / 2, -h]], [[0, -h - rh + 4], [0, -h]], [[-w / 2 + 2, -h], [-w * .2, -2]], [[w / 2 - 2, -h], [w * .2, -2]], [[-w * .2, -h - rh * .55], [w * .2, -h - rh * .55]]]) line(l, 1.6, '#8a5232', .95); }
      for (const s of [-1, 1]) P([[0, -h - rh - 5], [s * (w / 2 + 6), -h + 1], [s * (w / 2 + 1), -h + 5], [0, -h - rh + 3]], s < 0 ? lt(roof, .12) : dk(roof, .12), { w: 1.1, ang: s * .8, sp: 2.4 });
      windowAt(-4, -h - rh * .42, 8, 9, lit, true);
      door(-w * .32, 9, 14, dc); windowAt(w * .08, -h * .72, 9, 9, lit);
    } else {
      P(rect(-w / 2, -h, w, h), wall);
      if (timber) for (let i = 0; i <= 3; i++) line([[-w / 2 + i * w / 3, -h], [-w / 2 + i * w / 3, 0]], 1.5, '#8a5232');
      P([[-w / 2 - 5, -h + 3], [-w / 2 + 5, -h - rh], [w / 2 - 5, -h - rh], [w / 2 + 5, -h + 3]], roof, { tex: tiles(roof), ang: 1.4 });
      line([[-w / 2 + 5, -h - rh], [w / 2 - 5, -h - rh]], 2.4, dk(roof, .45), 1);
      if (w > 30) { P([[-6, -h - rh * .15], [-6, -h - rh * .5], [0, -h - rh * .82], [6, -h - rh * .5], [6, -h - rh * .15]], wall, { w: .9 }); windowAt(-3.5, -h - rh * .55, 7, 7, lit); line([[-9, -h - rh * .45], [0, -h - rh * .9], [9, -h - rh * .45]], 2.4, dk(roof, .25), 1); }
      door(-4.5, 9, 14, dc); windowAt(-w * .4, -h * .72, 8, 9, lit); windowAt(w * .4 - 8, -h * .72, 8, 9, lit);
    }
    if (rnd() < .5) flowers(w * .3, -2, 6, 2, 6);
  });
}
function longhouse(x, y, w = 62, ang = 0, snow = true) {
  at(x, y, ang, 1, () => {
    const h = 13, wood = pick(['#9a6a45', '#8a5a3c', '#a87850']);
    shadow(0, 0, w * .6, 6, .28);
    P([[-w / 2 + 3, 0], [-w / 2, -h], [w / 2, -h], [w / 2 - 3, 0]], wood, { tex: (a, b, c, d) => { for (let X = a + 4; X < c; X += 4.5) line([[X, b], [X, d]], .8, dk(wood, .5)); } });
    door(-5, 10, 12, '#5a3826'); for (const s of [-.62, .5]) { glow(s * w / 2 + 3, -7, 9, '255,190,80', .5); Q(s * w / 2, -10, 6, 5, '#ffd36e', { w: .8, shade: 0 }); }
    const top = bez([-w / 2 - 5, -h - 25], [-w * .2, -h - 14], [w * .2, -h - 14], [w / 2 + 5, -h - 25]);
    const eave = bez([w / 2 + 8, -h + 1], [w * .2, -h + 5], [-w * .2, -h + 5], [-w / 2 - 8, -h + 1]);
    const roof = '#7d5a48';
    P([...top, ...eave], roof, { tex: tiles(roof, 4), ang: 1.3 });
    if (snow) { const drip = []; for (let i = 16; i >= 0; i--) { const [X, Y] = top[i]; drip.push([X, Y + 7 + (i % 3) * 2.2 + Math.sin(i * 1.7) * 1.5]); } P([...top, ...drip], '#f4f6fb', { w: .9, ang: .5, sp: 4 }); }
    for (const s of [-1, 1]) { line([[s * (w / 2 + 9), -h + 3], [s * (w / 2 - 3), -h - 34]], 2.6, '#5c3a28', 1); line([[s * (w / 2 - 4), -h - 8], [s * (w / 2 + 8), -h - 31]], 2.4, '#5c3a28', 1); }
  });
}
function thatch(x, y, w = 40, ang = 0) {
  at(x, y, ang, 1, () => {
    const h = 18, straw = pick(['#e3b23c', '#d9a43a', '#edc355']), wall = pick(['#efe0bb', '#e8d3a6']);
    shadow(0, 0, w * .65, 5, .3);
    P(rect(-w / 2, -h, w, h), wall); for (const X of [-w / 2 + 1, -w * .18, w * .18, w / 2 - 1]) line([[X, -h], [X, 0]], 1.6, '#7c4c2e');
    line([[-w / 2, -h], [-w * .18, -3]], 1.3, '#7c4c2e'); line([[w / 2, -h], [w * .18, -3]], 1.3, '#7c4c2e');
    door(-5, 10, 14, '#6d4430'); windowAt(-w * .42, -13, 7, 7, rnd() < .6); windowAt(w * .25, -13, 7, 7, rnd() < .6);
    const top = bez([-w / 2 - 7, -h + 3], [-w * .42, -h - 36], [w * .42, -h - 36], [w / 2 + 7, -h + 3], 20);
    const eave = []; for (let i = 0; i <= 16; i++) eave.push([w / 2 + 7 - i * (w + 14) / 16, -h + 3 + (i % 2) * 2.5 + (i > 5 && i < 11 ? -2 : 0)]);
    P([...top, ...eave], straw, { tex: (a, b, c, d) => { for (let i = 0; i < w * 3; i++) { const X = R(a, c), Y = R(b, d); line([[X, Y], [X + (X / w) * 5, Y + R(4, 8)]], .7, pick([dk(straw, .4), lt(straw, .5)]), .7); } line(bez([a + 5, d - 9], [-8, d - 14], [8, d - 14], [c - 5, d - 9]), 1.2, dk(straw, .45)); } });
    line(top.slice(6, 15).map(([X, Y]) => [X, Y - 1]), 3.4, '#b07f2c', 1);
  });
}
function keep(x, y) {
  at(x, y, 0, 1, () => {
    const st = '#b9b0aa';
    shadow(0, 0, 44, 9, .32);
    const courses = (a, b, c, d) => { for (let Y = b + 6, r = 0; Y < d; Y += 7, r++) { line([[a, Y], [c, Y]], .6, dk(st, .4), .6); for (let X = a + (r % 2) * 6; X < c; X += 12) line([[X, Y], [X, Y + 7]], .6, dk(st, .4), .55); } };
    const tower = (X, w, h, col) => { P(rect(X, -h, w, h), col, { tex: courses }); const n = 4, m = (w + 6) / (n * 2 - 1); P([[X - 3, -h + 3], [X - 3, -h - 9], ...[...Array(n)].flatMap((_, i) => { const a = X - 3 + i * 2 * m; return [[a, -h - 9], [a + m, -h - 9], ...(i < n - 1 ? [[a + m, -h - 3], [a + 2 * m, -h - 3]] : [])]; }), [X + w + 3, -h - 9], [X + w + 3, -h + 3]], lt(col, .1)); };
    tower(-20, 40, 66, st); tower(-35, 18, 44, mix(st, '#c8b59a', .4)); tower(17, 20, 52, dk(st, .1));
    door(-7, 14, 22, '#6a452f');
    for (const [X, Y] of [[-12, -52], [6, -52], [-3, -38], [-29, -32], [24, -40], [24, -24]]) windowAt(X, Y, 5, 10, rnd() < .5, true);
    line([[0, -75], [0, -100]], 1.6); P([[0, -100], [20, -96], [13, -92], [20, -88], [0, -89]], '#c94b4b', { w: .9 });
  });
}
function mudhouse(x, y, w = 36, h = 26, up = false, ang = 0) {
  at(x, y, ang, 1.2, () => {
    const c = pick(['#f0d2a0', '#e8c08a', '#f5dcb0', '#dfae7c']);
    shadow(0, 0, w * .75, 5, .28);
    const box = (X, Y, W2, H2) => { P([[X, Y], [X + 1.5, Y - H2], [X + 4, Y - H2 - 3], [X + W2 * .3, Y - H2], [X + W2 * .7, Y - H2], [X + W2 - 4, Y - H2 - 3], [X + W2 - 1.5, Y - H2], [X + W2, Y]], c); line([[X + 2, Y - H2 + 4], [X + W2 - 2, Y - H2 + 4]], 1, dk(c, .4)); for (let i = X + 6; i < X + W2 - 4; i += 7) line([[i, Y - H2 + 7], [i + 2, Y - H2 + 11]], 2, '#8b5a3a'); };
    if (up) { box(-w * .1, -h + 2, w * .55, h * .65); windowAt(w * .08, -h - 10, 6, 9, rnd() < .5, true); }
    box(-w / 2, 0, w, h);
    door(-w * .28, 9, 15, pick(['#3f8a94', '#a8553a', '#5a6fae'])); windowAt(w * .12, -h * .62, 6, 8, rnd() < .5, true);
    if (rnd() < .5) { const aw = pick(['#d0604a', '#3f8a94', '#e09b3c']); P([[w * .04, -h * .68], [w * .36, -h * .68], [w * .46, -h * .4], [w * .0, -h * .4]], aw, { w: .8, tex: (a, b, cc, d) => { for (let X = a + 3; X < cc; X += 6) line([[X, b], [X, d]], 2, '#fbe9c4'); } }); }
  });
}
// Lantern Valley: curved tile roof
function curvedRoof(cx, y, w, h, col = '#4a4f66') {
  const p = [...bez([cx - w / 2 - 8, y - 6], [cx - w * .38, y + 3], [cx - w * .25, y - h * .6], [cx - w * .22, y - h], 10), ...bez([cx + w * .22, y - h], [cx + w * .25, y - h * .6], [cx + w * .38, y + 3], [cx + w / 2 + 8, y - 6], 10), ...bez([cx + w / 2 + 2, y], [cx + w * .2, y + 4], [cx - w * .2, y + 4], [cx - w / 2 - 2, y], 10)];
  P(p, col, { ang: 1.57, tex: (a, b, c, d) => { for (let X = a; X < c; X += 4) line([[cx + (X - cx) * .5, b], [X, d]], .8, lt(col, .35), .75); } });
  line([[cx - w * .24, y - h], [cx + w * .24, y - h]], 2.8, dk(col, .5), 1);
  for (const s of [-1, 1]) line([[cx + s * w * .22, y - h], [cx + s * w * .28, y - h - 4]], 2, dk(col, .5), 1);
}
function lanternBall(x, y, r = 3) { glow(x, y, r * 4.5, '255,120,60', .55); E(x, y, r, r * 1.2, '#e8503a', { w: .8, shade: 0 }); line([[x - r * .7, y - r * 1.2], [x + r * .7, y - r * 1.2]], 1.4, '#7a3020'); line([[x, y + r * 1.2], [x, y + r * 2]], .9, '#c9902c'); }
function valleyHouse(x, y, w = 40, ang = 0) {
  at(x, y, ang, 1, () => {
    const h = 19, wall = pick(['#f4ead6', '#efe2c8']);
    shadow(0, 0, w * .66, 5, .3);
    Q(-w / 2 - 2, -3, w + 4, 4, '#9b938f', { w: .8 });
    P(rect(-w / 2, -h, w, h - 2), wall); for (let X = -w / 2; X <= w / 2 + .1; X += w / 4) line([[X, -h], [X, -2]], 1.8, '#8c3b2c');
    Q(-5, -15, 10, 13, '#6d3a2a', { w: .9 }); line([[0, -15], [0, -2]], .7);
    for (const X of [-w * .42, w * .25]) { glow(X + 4, -10, 9, '255,190,80', .4); Q(X, -14, 8, 8, '#ffd57a', { w: .8, shade: 0 }); line([[X + 4, -14], [X + 4, -6]], .7); line([[X, -10], [X + 8, -10]], .7); }
    curvedRoof(0, -h, w + 4, w * .42);
    lanternBall(-w / 2 - 2, -h + 6, 2.6); if (rnd() < .6) lanternBall(w / 2 + 2, -h + 6, 2.6);
  });
}
function pagoda(x, y, ang = 0) {
  at(x, y, ang, 1, () => {
    shadow(0, 0, 36, 7, .3); Q(-27, -7, 54, 7, '#a69d98');
    let Y = -7;
    for (let i = 0; i < 4; i++) {
      const w = 40 - i * 7, h = 18 - i * 1.5;
      P(rect(-w / 2, Y - h, w, h), '#c9503c'); for (let X = -w / 2 + 5; X < w / 2 - 6; X += 11) { Q(X, Y - h + 5, 6, h - 8, '#ffd57a', { w: .8, shade: 0 }); }
      Y -= h; curvedRoof(0, Y, w + 10, 13, '#3f5a66'); lanternBall(-w / 2 - 10, Y + 1, 2); lanternBall(w / 2 + 10, Y + 1, 2); Y -= 10;
    }
    line([[0, Y], [0, Y - 22]], 2.2, '#b98a2c', 1); for (const k of [6, 11, 16]) E(0, Y - k, 3.5 - k * .1, 1.6, '#e6b64a', { w: .7, shade: 0 });
  });
}
function archBridge(x, y, w, col = '#c4523d', ang = 0) {
  at(x, y, ang, 1, () => {
    const top = bez([-w / 2, 0], [-w * .2, -w * .32], [w * .2, -w * .32], [w / 2, 0]), bot = top.map(([X, Y]) => [X * .96, Y + 7]).reverse();
    P([...top, ...bot], col);
    const rail = top.map(([X, Y]) => [X, Y - 8]); line(rail, 2.4, dk(col, .2), 1); for (let i = 0; i <= 16; i += 2) line([top[i], rail[i]], 1.6, dk(col, .35), 1);
  });
}
function harbourHouse(x, y, ang = 0, o = {}) {
  cottage(x, y, { wall: o.wall || pick(['#f4c7b0', '#f6dd8c', '#bcd8e4', '#cfe3bd', '#f7efe0', '#e9a990']), roof: o.roof || pick(['#c4533f', '#4d6f96', '#a6453c', '#5a7f78']), w: o.w || R(29, 37), h: o.h || R(21, 28), gable: o.gable }, ang);
}
function lighthouse(x, y, ang = 0) {
  at(x, y, ang, 1, () => {
    glow(0, -92, 70, '255,225,130', .55);
    for (const s of [-1, 1]) { g.fillStyle = 'rgba(255,236,160,.28)'; path([[s * 9, -93], [s * 105, -116], [s * 105, -80]]); g.fill(); }
    rock(-16, -2, 13); rock(18, 0, 11);
    P([[-17, -2], [-10, -82], [10, -82], [17, -2]], '#fbf2e2', { tex: () => { for (const Y of [-70, -44, -18]) Q(-22, Y - 6, 44, 13, '#d0463c', { w: .8 }); } });
    door(-5, 10, 15, '#5a4a6a'); windowAt(-3, -38, 6, 8, true, true); windowAt(-3, -62, 6, 8, true, true);
    Q(-15, -86, 30, 5, '#4a4358'); Q(-8, -100, 16, 14, '#ffe27a', { shade: 0 }); line([[0, -100], [0, -86]], 1);
    P([[-12, -99], [0, -113], [12, -99]], '#c4453a'); line([[0, -113], [0, -120]], 1.6);
  });
}
// ---------- boats ----------
function sailboat(x, y, s = 1, sail = '#fff6e4', hull = '#b5563c') {
  at(x, y, 0, s, () => {
    for (let i = 0; i < 3; i++) line([[-24 + i * 7, 6 + i * 3], [18 - i * 6, 6 + i * 3]], 1.2, '#e8fbff', .7);
    line([[0, -2], [0, -44]], 1.8, '#5a3a28', 1);
    P([...bez([1, -43], [14, -32], [22, -18], [20, -7]), [1, -7]], sail, { sp: 4 });
    P([[-2, -38], [-2, -8], [-18, -8]], dk(sail, .08), { sp: 4 });
    P([[-22, -5], [24, -5], [16, 4], [-15, 4]], hull); line([[-20, -2], [21, -2]], 1.2, '#ffe9bd');
  });
}
function longship(x, y, s = 1, dir = 1) {
  at(x, y, 0, s, () => {
    g.scale(dir, 1);
    for (let i = 0; i < 3; i++) line([[-34 + i * 9, 10 + i * 3], [30 - i * 8, 10 + i * 3]], 1.2, '#e8fbff', .75);
    line([[0, -2], [0, -46]], 2, '#4a2e1e', 1); line([[-19, -42], [19, -42]], 2, '#4a2e1e', 1);
    P([[-18, -41], [18, -41], ...bez([18, -41], [23, -28], [22, -20], [17, -13]), ...bez([17, -13], [6, -9], [-6, -9], [-17, -13]), [-18, -41]], '#f3e3c4', { tex: (a, b, c, d) => { for (let X = a + 4; X < c; X += 11) Q(X, b - 2, 5.5, d - b + 4, '#c0453c', { w: 0 }); } });
    P([...bez([-34, -18], [-30, 1], [-18, 7], [0, 7]), ...bez([0, 7], [18, 7], [30, 1], [34, -18]), [30, -19], ...bez([28, -8], [12, -2], [-12, -2], [-28, -8]), [-30, -19]], '#8a5434');
    line(bez([-28, 0], [-10, 5], [10, 5], [28, 0]), .9, '#3f2416');
    line([[34, -17], [36, -26], [32, -29], [29, -26]], 2.6, '#8a5434', 1); line([[-34, -17], [-36, -25], [-33, -27]], 2.4, '#8a5434', 1);
    for (let i = -20; i <= 20; i += 8) E(i, -3, 3.6, 3.6, pick(['#d9a93a', '#4c78b5', '#c0453c', '#e8e0d0']), { w: .8 });
  });
}
function pier(x0, y0, x1, y1, w = 10) {
  const n = 4, at2 = (t, s) => [x0 + (x1 - x0) * t + s * w * (.8 - .18 * t), y0 + (y1 - y0) * t];
  for (let i = 1; i <= n; i++) for (const s of [-1, 1]) { const [x, y] = at2(i / n, s); line([[x, y + 8], [x, y - 7]], 3.2, '#4f3426', 1); line([[x - 4, y + 9], [x + 4, y + 9]], 1.2, '#dffaff', .9); }
  P([at2(0, -1), at2(1, -1), at2(1, 1), at2(0, 1)], '#d9a96c', { w: 1.3, ang: 0 });
  for (let i = 1; i < 10; i++) line([at2(i / 10, -1), at2(i / 10, 1)], 1, '#7a5034', .95);
  for (const s of [-1, 1]) line([at2(.1, s), at2(1, s)].map(([x, y]) => [x, y - 6]), 1.6, '#8a5c3c', 1);
}
// ---------- trees ----------
function spruce(x, y, h, snow = true, ang = 0) {
  at(x, y, ang, 1, () => {
    const col = pick(['#2f6b5c', '#3a7a62', '#2b5f5a']);
    shadow(0, 0, h * .28, h * .08); line([[0, 0], [0, -h * .2]], h * .08, '#6a4632', 1);
    for (let i = 0; i < 4; i++) {
      const base = -h * .14 - i * h * .19, w = h * (.34 - i * .065), top = base - h * .31;
      const edge = []; for (let j = 0; j <= 6; j++) edge.push([w - j * w / 3, base + (j % 2 ? -h * .03 : h * .025)]);
      P([[0, top], ...edge], col, { w: .85, sp: 2.4, ang: 1.2 });
      if (snow) P([[0, top], [w * .55, top + (base - top) * .6], [w * .2, top + (base - top) * .45], [0, top + (base - top) * .62], [-w * .3, top + (base - top) * .48], [-w * .58, top + (base - top) * .62]], '#eef3fa', { w: .6, shade: 0 });
    }
  });
}
function leafTree(x, y, r, col, ang = 0, trunk = '#7a5036') {
  at(x, y, ang, 1, () => {
    shadow(0, 0, r, r * .3);
    P([[-r * .16, 0], [-r * .09, -r], [r * .09, -r], [r * .16, 0]], trunk, { w: .9 });
    line([[0, -r * .7], [-r * .35, -r * 1.2]], r * .09, trunk, 1); line([[0, -r * .8], [r * .35, -r * 1.25]], r * .08, trunk, 1);
    const cl = [[-.45, -1.2, .62], [.48, -1.25, .6], [0, -1.7, .7], [.02, -1.15, .6]];
    for (const [dx, dy, k] of cl) {
      const cx = dx * r, cy = dy * r, kr = k * r, c = dy < -1.5 ? lt(col, .1) : col;
      P(scallop(cx, cy, kr, kr * .85, 8, .2), c, { w: .9, sp: 2.6 });
      for (let i = 0; i < kr * .55; i++) line(ell(cx + R(-.6, .6) * kr, cy + R(-.6, .5) * kr, 3, 2.4, 6, 0, Math.PI), .7, pick([dk(c, .35), lt(c, .45)]), .85);
    }
  });
}
function blossom(x, y, r, ang = 0) { leafTree(x, y, r, pick(['#f2a8bd', '#f7bccb', '#e992b0']), ang, '#6a3f3a'); for (let i = 0; i < 10; i++) { g.fillStyle = pick(['#fff0f4', '#f5a9c0']); g.beginPath(); g.arc(x + R(-1.6, 1.6) * r, y + R(-.2, .25) * r, R(1, 1.8), 0, TAU); g.fill(); } }
function palm(x, y, h, lean, ang = 0) {
  at(x, y, ang, 1, () => {
    shadow(h * .1, 0, h * .3, h * .07);
    const tr = bez([0, 0], [lean * .1, -h * .4], [lean * .6, -h * .75], [lean, -h], 14);
    P([...tr.map(([X, Y], i) => [X - (h * .055) * (1 - i / 24), Y]), ...tr.slice().reverse().map(([X, Y], j) => [X + (h * .055) * (1 - (14 - j) / 24), Y])], '#a97a4a', { w: .9 });
    for (let i = 1; i < 14; i += 2) line([[tr[i][0] - h * .045, tr[i][1] - 1], [tr[i][0] + h * .045, tr[i][1] + 1]], .9, '#6e4a30');
    for (const [a, L, c] of [[-2.9, .55, '#3f8a4a'], [-.25, .55, '#3f8a4a'], [-2.2, .6, '#56a04c'], [-.95, .58, '#56a04c'], [-1.6, .45, '#6cb252'], [.35, .42, '#4a9548'], [2.8, .42, '#4a9548']]) {
      const l = L * h, ex = lean + Math.cos(a) * l, ey = -h + Math.sin(a) * l * .75 + l * .28;
      const mid = bez([lean, -h], [lean + Math.cos(a) * l * .35, -h + Math.sin(a) * l * .7 - l * .15], [ex - Math.cos(a) * l * .25, ey - l * .35], [ex, ey], 10);
      const up = [], dn = []; mid.forEach(([X, Y], i) => { const wd = Math.sin(Math.PI * (i + .5) / 11) * h * .085; up.push([X, Y - wd * .45]); dn.push([X, Y + (i % 2 ? wd : wd * .4)]); });
      P([...up, ...dn.reverse()], c, { w: .8, sp: 2.4 }); line(mid, .9, '#2c5c34');
    }
    for (const d of [-4, 1, 5]) E(lean + d, -h + 4, 3, 3.4, '#b3662c', { w: .7 });
  });
}
function giantTree(x, y, s, ang = 0, col = '#4f8a3c') {
  at(x, y, ang, s, () => {
    shadow(0, 0, 62, 15, .32);
    const bark = '#8a5a3a';
    P([...bez([-42, 3], [-18, -2], [-14, -20], [-13, -52]), ...bez([-13, -52], [-14, -66], [-30, -76], [-40, -86]), [-32, -90], ...bez([-32, -90], [-20, -80], [-8, -76], [-4, -70]), [-6, -104], [6, -104], ...bez([4, -70], [12, -80], [24, -82], [34, -94]), [42, -88], ...bez([42, -88], [28, -74], [14, -66], [13, -50]), ...bez([13, -50], [14, -18], [20, -2], [44, 4]), [24, 3], [13, -5], [7, 7], [-2, -3], [-13, 6], [-20, 0]], bark, { ang: 1.57, sp: 2.6 });
    for (let i = 0; i < 9; i++) { const X = -10 + i * 2.6; line(bez([X, -66 + R(-6, 6)], [X + R(-3, 3), -45], [X + R(-3, 3), -28], [X * 1.3, -6]), .9, dk(bark, .45)); }
    E(3, -34, 5, 8, '#3d2620', { w: 1.2, shade: 0 });
    for (const [cx, cy, r, c] of [[-46, -98, 30, dk(col, .12)], [46, -102, 30, dk(col, .18)], [-18, -112, 33, col], [22, -116, 34, dk(col, .05)], [-36, -132, 28, lt(col, .06)], [34, -136, 26, col], [-2, -146, 34, lt(col, .16)]]) {
      P(scallop(cx, cy, r, r * .78, 11, .18), c, { w: 1, sp: 2.8 });
      for (let i = 0; i < r * 1.5; i++) { const px = cx + R(-.75, .75) * r, py = cy + R(-.55, .5) * r; line(ell(px, py, 3.6, 3, 6, .2, Math.PI - .2), .8, pick([dk(c, .42), lt(c, .4), lt(c, .55)]), .9); }
    }
  });
}
function mountain(x, y, w, h, ang = 0, col = '#8d8fae', snowK = .48) {
  at(x, y, ang, 1, () => {
    const L = [[-w * .6, 9], [-w / 2, 0], [-w * .3, -h * .42], [-w * .2, -h * .46], [-w * .07, -h * .86], [0, -h], [w * .09, -h * .8], [w * .17, -h * .72], [w * .3, -h * .34], [w / 2, 0], [w * .6, 9], [w * .3, 14], [w * .05, 8], [-w * .25, 15]];
    P(L, col, { ang: -1.1, sp: 3 });
    P([[0, -h], [w * .09, -h * .8], [w * .17, -h * .72], [w * .3, -h * .34], [w / 2, 0], [w * .1, 0], [w * .06, -h * .3], [-w * .02, -h * .55], [w * .04, -h * .7]], dk(col, .22), { w: .7, ang: 1.1 });
    const sy = -h * (1 - snowK);
    P([[0, -h], [w * .09, -h * .8], [w * .17, -h * .72], [w * .24, -h * .5], [w * .16, sy + 2], [w * .1, sy - 9], [w * .03, sy + 6], [-w * .04, sy - 8], [-w * .11, sy + 4], [-w * .17, sy - 5], [-w * .16, -h * .6], [-w * .07, -h * .86]], '#f5f7fc', { ang: -1, sp: 4 });
    P([[0, -h], [w * .09, -h * .8], [w * .17, -h * .72], [w * .24, -h * .5], [w * .16, sy + 2], [w * .1, sy - 9], [w * .05, -h * .72]], '#c5cfe8', { w: 0 });
    line([[-w * .3, -h * .42], [-w * .2, -h * .2], [-w * .24, 0]], 1, dk(col, .45));
  });
}
// ---------- animals (face right; flip with d=-1) ----------
function sheep(x, y, s = 1, d = 1) {
  at(x, y, 0, s, () => { g.scale(d, 1); shadow(0, 0, 10, 3); for (const X of [-6, -3, 3, 6]) line([[X, -6], [X, 0]], 1.8);
    P(scallop(0, -10, 10, 7, 9, .25), '#fbf5ea', { w: .9, sp: 2.5 }); E(10, -13, 4.2, 4.6, '#54414a', { w: .9 }); line([[7, -16], [4.5, -14]], 2); g.fillStyle = '#fff'; g.fillRect(10.5, -14.5, 1.4, 1.4); });
}
function camel(x, y, s = 1, d = 1, load = false) {
  at(x, y, 0, s, () => { g.scale(d, 1); shadow(0, 0, 20, 4);
    const c = '#c98f56';
    for (const [X, k] of [[-12, -2], [-7, 2], [8, -2], [13, 2]]) line([[X, -17], [X + k, -8], [X + k * .6, 0]], 2.8, dk(c, .25), 1);
    P([...bez([-17, -18], [-17, -28], [-11, -26], [-7, -30]), ...bez([-7, -30], [-1, -41], [6, -34], [9, -28]), ...bez([9, -28], [16, -23], [17, -27], [19, -37]), ...bez([19, -37], [19, -43], [25, -43], [30, -38]), [30, -35], ...bez([30, -35], [23, -36], [24, -29], [21, -22]), ...bez([21, -22], [16, -12], [6, -14], [-2, -13]), ...bez([-2, -13], [-10, -12], [-16, -12], [-17, -18])], c, { w: 1, sp: 2.5 });
    line([[21, -40], [20, -44]], 2.2); g.fillStyle = INK; g.fillRect(24.5, -40, 1.6, 1.6); line([[-17, -20], [-21, -12]], 1.4);
    if (load) { P([[-8, -28], [-3, -35], [5, -33], [8, -25], [-7, -22]], '#c4533f', { w: .8 }); line([[-6, -26], [7, -29]], 1.4, '#ffd45c'); }
  });
}
function deer(x, y, s = 1, d = 1, antlers = true) {
  at(x, y, 0, s, () => { g.scale(d, 1); shadow(0, 0, 20, 4.5);
    const c = '#c07a42';
    for (const [X, k, f] of [[-11, -3, 1], [-6, 1, 0], [8, 0, 1], [12, 2, 0]]) { P([[X - 2.6, -20], [X + 2.6, -20], [X + k + 1.2, -9], [X + k + 1, 0], [X + k - 1.4, 0], [X + k - 1.2, -9]], f ? dk(c, .25) : c, { w: .8 }); line([[X + k - 1.6, 0], [X + k + 1.6, 0]], 2.4); }
    P([...bez([-17, -24], [-15, -34], [-2, -29], [8, -31]), ...bez([8, -31], [12, -36], [13, -44], [16, -49]), [23, -46], ...bez([23, -46], [21, -38], [20, -25], [14, -19]), ...bez([14, -19], [6, -14], [-12, -15], [-17, -24])], c, { w: 1, sp: 2.4 });
    P(ell(-15, -25, 4, 5), '#fbeed6', { w: .7 });
    P([...bez([14, -50], [17, -57], [24, -55], [26, -50]), ...bez([26, -50], [32, -48], [34, -45], [32, -43]), ...bez([32, -43], [27, -42], [20, -42], [15, -45])], c, { w: 1 });
    E(32.6, -45.6, 1.8, 1.6, INK, { w: 0, shade: 0 }); E(23, -50, 1.4, 1.7, INK, { w: 0, shade: 0 });
    P([[17, -53], [9, -59], [11, -52]], c, { w: .9 }); P([[20, -54], [22, -62], [24, -54]], c, { w: .9 });
    for (const m of antlers ? [-1, 1] : []) { line(bez([19, -54], [17 + m * 6, -66], [12 + m * 8, -68], [13 + m * 10, -76]), 2, '#f1ddb4', 1); line([[17 + m * 4.6, -64], [22 + m * 7, -71]], 1.6, '#f1ddb4', 1); line([[14 + m * 7.5, -69], [9 + m * 9, -72]], 1.5, '#f1ddb4', 1); }
    for (let i = 0; i < 8; i++) { g.fillStyle = '#fbe6c2'; g.beginPath(); g.arc(R(-10, 6), R(-28, -24), 1.1, 0, TAU); g.fill(); }
  });
}
function fox(x, y, s = 1, d = 1) {
  at(x, y, 0, s, () => { g.scale(d, 1); shadow(0, 0, 24, 4);
    const c = '#e2732f';
    // brush tail
    P([...bez([-12, -14], [-22, -26], [-42, -30], [-46, -15]), ...bez([-46, -15], [-42, -2], [-22, -2], [-11, -9])], c, { sp: 2, ang: .3 });
    P([...bez([-46, -15], [-45, -21], [-41, -24], [-36, -24.5]), ...bez([-36, -24.5], [-35, -19], [-37, -12], [-34, -7]), ...bez([-34, -7], [-40, -6], [-45, -9], [-46, -15])], '#fff3df', { w: .8 });
    const leg = (X, k, col) => P([...bez([X - 3.4, -14], [X - 2, -8], [X - 2 + k, -5], [X - 1.6 + k, -1]), [X + 3 + k, 0], ...bez([X + 2 + k, -1.5], [X + 1.4 + k, -6], [X + 2.4, -9], [X + 3.4, -14])], col, { w: .8 });
    leg(-6, 1, '#4d2e2a'); leg(11, 1, '#4d2e2a');
    P([...bez([-15, -14], [-15, -24], [-2, -22], [6, -23]), ...bez([6, -23], [13, -25], [18, -20], [17, -14]), ...bez([17, -14], [15, -7], [2, -10], [-4, -9]), ...bez([-4, -9], [-11, -8], [-15, -9], [-15, -14])], c, { sp: 2.2 });
    leg(-10, -1, '#6e3b2a'); leg(8, -.5, '#6e3b2a');
    // head
    P([...bez([9, -30], [9, -37], [11, -41], [12.5, -43]), ...bez([12.5, -43], [15, -40], [17, -38], [18, -36]), ...bez([18, -36], [20, -36.5], [21, -37], [22, -36]), ...bez([22, -36], [24, -40], [26, -43], [28, -44]), ...bez([28, -44], [29.5, -38], [29, -33], [28, -30]), ...bez([28, -30], [31, -26], [36, -24], [39, -22]), ...bez([39, -22], [36, -18], [26, -14], [18, -16]), ...bez([18, -16], [11, -18], [8, -24], [9, -30])], c, { sp: 2 });
    P([...bez([10, -23], [15, -23], [23, -22], [27, -24]), ...bez([27, -24], [31, -22], [35, -22], [39, -22]), ...bez([39, -22], [34, -17], [24, -13], [17, -16]), ...bez([17, -16], [14, -17], [11, -20], [10, -23])], '#fff3df', { w: .7 });
    P([[12, -39], [13, -33], [16, -35]], '#5a3028', { w: 0 }); P([[27.5, -40], [24.5, -35], [27.5, -33]], '#5a3028', { w: 0 });
    E(23, -28, 1.6, 2, INK, { w: 0, shade: 0 }); E(38.6, -22.4, 2.2, 1.9, INK, { w: 0, shade: 0 }); line(bez([21, -31], [23, -32], [25, -31], [26, -30]), .8);
  });
}
function bear(x, y, s = 1, d = 1) {
  at(x, y, 0, s, () => { g.scale(d, 1); shadow(0, 0, 32, 6);
    const c = '#7b4f37';
    const leg = (X, col, k) => { P([...bez([X - 9, -26], [X - 10, -14], [X - 6 + k, -8], [X - 6 + k, -3]), ...bez([X - 6 + k, -3], [X - 6 + k, 1], [X + k, 1], [X + 7 + k, 0]), ...bez([X + 7 + k, 0], [X + 11 + k, -4], [X + 6 + k, -6], [X + 5 + k, -8]), ...bez([X + 5 + k, -8], [X + 6, -14], [X + 9, -20], [X + 8, -28])], col, { w: .9, sp: 2.4 }); for (const i of [2, 5, 8]) line([[X + i + k - 1, -1], [X + i + k + 1, -3.5]], .9, '#f1e2c4', .9); };
    leg(-13, dk(c, .3), 1); leg(12, dk(c, .3), 1);
    P([...bez([-30, -22], [-34, -44], [-14, -50], [-1, -44]), ...bez([-1, -44], [8, -52], [24, -47], [26, -34]), ...bez([26, -34], [28, -18], [10, -12], [-4, -14]), ...bez([-4, -14], [-18, -10], [-28, -12], [-30, -22])], c, { w: 1.1, sp: 2.4 });
    E(-30, -32, 3.6, 3.6, c, { w: .9 });
    leg(-21, c, -1); leg(5, c, 0);
    for (let i = 0; i < 55; i++) { const X = R(-26, 14), Y = R(-42, -20); line(bez([X, Y], [X - 1, Y + 2], [X - 2, Y + 3], [X - 4, Y + 3.5], 4), .7, pick([dk(c, .4), lt(c, .35)]), .85); }
    E(17, -48, 5, 5, c, { w: 1 }); E(33, -48, 5, 5, c, { w: 1 }); E(17, -48, 2.4, 2.4, '#b88463', { w: 0 }); E(33, -48, 2.4, 2.4, '#b88463', { w: 0 });
    P([...bez([12, -37], [12, -50], [38, -51], [39, -38]), ...bez([39, -38], [44, -35], [46, -32], [44, -28]), ...bez([44, -28], [40, -23], [33, -22], [28, -23]), ...bez([28, -23], [18, -23], [12, -28], [12, -37])], c, { w: 1.1, sp: 2.4 });
    P([...bez([28, -33], [34, -37], [43, -34], [44, -29]), ...bez([44, -29], [41, -23], [32, -22], [28, -26])], '#cf9f76', { w: .8 });
    E(42, -32, 3, 2.4, INK, { w: 0, shade: 0 }); line(bez([41, -29], [39, -26], [36, -25], [33, -27]), .9); line([[41, -30], [41, -28]], .9);
    E(25, -38, 1.7, 2, INK, { w: 0, shade: 0 }); E(34, -39, 1.7, 2, INK, { w: 0, shade: 0 }); g.fillStyle = '#fff'; g.fillRect(24.6, -39.4, 1, 1); g.fillRect(33.6, -40.4, 1, 1);
  });
}
function owl(x, y, s = 1) {
  at(x, y, 0, s, () => { const c = '#a9764a';
    P([[-10, -24], [-11, -33], [-4, -28], [4, -28], [11, -33], [10, -24], ...bez([10, -24], [14, -8], [8, 1], [0, 1]), ...bez([0, 1], [-8, 1], [-14, -8], [-10, -24])], c, { sp: 2.2 });
    E(0, -8, 6.5, 8, '#ecd7ae', { w: .7 }); for (let j = 0; j < 3; j++) for (let i = -1; i <= 1; i++) line([[i * 4 - 1.5, -12 + j * 4], [i * 4, -10 + j * 4], [i * 4 + 1.5, -12 + j * 4]], .7, '#8a5a36');
    for (const m of [-1, 1]) { E(m * 4.6, -20, 5, 5, '#f6e7c4', { w: .8 }); E(m * 4.6, -20, 2.6, 2.6, '#f2a82c', { w: .6, shade: 0 }); E(m * 4.6, -20, 1.3, 1.3, INK, { w: 0, shade: 0 }); P([[m * 9, -20], [m * 13, -8], [m * 6, -2], [m * 8, -12]], dk(c, .22), { w: .8 }); line([[m * 3, 1], [m * 3, 4]], 1.8, '#d99b2c', 1); }
    P([[-2, -17], [2, -17], [0, -12]], '#e5a23a', { w: .7 });
  });
}
function mushroom(x, y, r) { line([[x, y], [x, y - r]], r * .7, '#f3e6ce', 1); P([...ell(x, y - r, r * 1.3, r, 10, Math.PI, TAU)], '#d4513c', { w: .8 }); for (const k of [-.5, .3]) { g.fillStyle = '#fff6e8'; g.beginPath(); g.arc(x + k * r, y - r * 1.4, r * .17, 0, TAU); g.fill(); } }
function fern(x, y, r, col = '#5f9a45') { for (const a of [-2.7, -2.1, -1.55, -1, -.45]) { const p = bez([x, y], [x + Math.cos(a) * r * .5, y + Math.sin(a) * r], [x + Math.cos(a) * r * .9, y + Math.sin(a) * r * .9], [x + Math.cos(a) * r * 1.15, y + Math.sin(a) * r * .5], 8); line(p, 1.4, col, 1); p.forEach(([X, Y], i) => { if (i && i < 8) { const k = r * .16 * (1 - i / 10); line([[X - k, Y - k * .2], [X, Y], [X + k * .6, Y + k]], 1.1, col, 1); } }); } }
// ---------- under water ----------
function kelp(x, y, h, col = pick(['#3f8f5a', '#57a356', '#8a8c3a', '#2f7d6b'])) {
  const ph = R(0, 6), mid = []; for (let i = 0; i <= 14; i++) { const t = i / 14; mid.push([x + Math.sin(t * 6 + ph) * 6 * t, y - h * t]); }
  line(mid, 2.2, dk(col, .2), 1);
  for (let i = 2; i < 14; i += 2) { const [X, Y] = mid[i], m = i % 4 ? 1 : -1; P([...bez([X, Y], [X + m * 9, Y - 2], [X + m * 12, Y - 10], [X + m * 9, Y - 17], 8), ...bez([X + m * 9, Y - 17], [X + m * 5, Y - 9], [X + m * 2, Y - 7], [X, Y - 3], 8)], col, { w: .6, sp: 2.5 }); }
}
function coral(x, y, r, col = pick(['#f07a7a', '#f2a24c', '#c77ad0', '#f2cf5c', '#ee8fae'])) {
  if (rnd() < .6) { const br = (X, Y, a, L, w, n) => { const ex = X + Math.cos(a) * L, ey = Y + Math.sin(a) * L; line([[X, Y], [(X + ex) / 2 + R(-2, 2), (Y + ey) / 2], [ex, ey]], w + 1.4, dk(col, .5), 1); line([[X, Y], [(X + ex) / 2, (Y + ey) / 2], [ex, ey]], w, col, 1); if (n) { br(ex, ey, a - R(.3, .7), L * .72, w * .72, n - 1); br(ex, ey, a + R(.3, .7), L * .72, w * .72, n - 1); } else E(ex, ey, w * .8, w * .8, lt(col, .3), { w: 0, shade: 0 }); }; br(x, y, -1.57, r * .55, r * .2, 2); }
  else { P([...ell(x, y, r * .8, r * .7, 14, Math.PI, TAU)], col, { w: .9, tex: () => { for (let j = 1; j < 4; j++) { const p = []; for (let i = 0; i <= 14; i++) p.push([x - r * .75 + i * r * .107, y - j * r * .18 + (i % 2 ? -2.5 : 2)]); line(p, 1.1, dk(col, .4)); } } }); }
}
function fish(x, y, s, d, col = pick(['#ffb23e', '#ff7f5c', '#ffe066', '#e86fa4', '#7fd3f0'])) {
  at(x, y, R(-.15, .15), s, () => { g.scale(d, 1); P([[-6, 0], [-13, -5.5], [-11, 0], [-13, 5.5]], dk(col, .15), { w: .7 }); P([...bez([9, 0], [4, -7], [-3, -6], [-7, 0]), ...bez([-7, 0], [-3, 6], [4, 7], [9, 0])], col, { w: .8 }); line([[-1, -4.6], [-2.5, 0], [-1, 4.6]], 1.4, '#fff6e8'); E(4.6, -1, 1.2, 1.4, INK, { w: 0, shade: 0 }); });
}
function turtle(x, y, s, d = 1) {
  at(x, y, -.15 * d, s, () => { g.scale(d, 1);
    for (const [X, Y, a] of [[10, -8, -.8], [10, 9, .9], [-13, -7, -2.4], [-13, 7, 2.4]]) at(X, Y, a, 1, () => E(7, 0, 9, 3.6, '#8fbf6a', { w: .9 }));
    E(20, 0, 7, 5.5, '#9cc874', { w: 1 }); E(22.5, -2, 1.3, 1.3, INK, { w: 0, shade: 0 });
    E(0, 0, 18, 13, '#4f7f45', { w: 1.2, tex: () => { for (const [X, Y] of [[0, 0], [-10, -5], [10, -5], [-10, 6], [10, 6], [0, -10], [0, 10]]) ink(ell(X, Y, 5, 4.4, 6), .9, '#d9d28a'); } });
  });
}
function bubbleHome(x, y, r, tint) {
  const base = y + r * .45;
  shadow(x, base + r * .35, r * 1.15, r * .25, .35);
  P([...ell(x, base, r * 1.08, r * .34, 24, 0, Math.PI), [x - r * 1.08, base - 6], [x + r * 1.08, base - 6]], '#e0906a', { w: 1 });
  glow(x, y, r * 1.7, '190,245,255', .45);
  g.save(); path(ell(x, y, r, r * .92)); g.fillStyle = 'rgba(210,245,255,.55)'; g.fill(); g.clip();
  // little cottage inside the glass
  Q(x - r, base - 7, r * 2, r, '#8fbf6a', { w: .8 });
  const long = r < 41 && tint !== '#f7e3b0';
  cottage(x - r * .08, base - 5, { w: r * (long ? 1.05 : .95), h: r * (long ? .48 : .55), wall: tint, roof: pick(['#d9604c', '#e59a3c', '#6c7fc0', '#5f9a8a']), chim: false, lit: true, gable: !long });
  bush(x + r * .6, base - 9, r * .2, '#5f9a45'); bush(x - r * .68, base - 8, r * .15, '#74ac4e');
  g.restore();
  ink(ell(x, y, r, r * .92), 2.2, '#d8f6ff', true, .95); ink(ell(x, y, r + 1.6, r * .92 + 1.6), .9);
  line(ell(x, y, r * .8, r * .72, 16, 3.5, 4.5), 3, '#ffffff', .95); E(x - r * .34, y - r * .66, 2.4, 2, '#ffffff', { w: 0, shade: 0 });
  Q(x - 3, y - r * .92 - 5, 6, 6, '#e0906a', { w: .8 });
}
function tube(a, b, bend = 0) {
  const p = bez(a, [(a[0] * 2 + b[0]) / 3, (a[1] * 2 + b[1]) / 3 + bend], [(a[0] + b[0] * 2) / 3, (a[1] + b[1] * 2) / 3 + bend], b);
  line(p, 14, '#2c5873', .9); line(p, 11, '#bfeaf4', .95); line(p.map(([X, Y]) => [X, Y - 3]), 2, '#ffffff', .9);
  for (let i = 3; i < 16; i += 3) line([[p[i][0], p[i][1] - 6.5], [p[i][0], p[i][1] + 6.5]], 2.4, '#e0906a', 1);
}
// ---------- sky ----------
function cloud(x, y, w, h, al = 1, col = '#f4ecf2') {
  g.save(); g.globalAlpha = al;
  g.translate(x, y); g.scale(rnd() < .5 ? -1 : 1, R(.72, 1.15)); g.translate(-x, -y);
  const p = [...bez([x - w / 2, y], [x - w / 2, y - h * .5], [x - w * .34, y - h * .65], [x - w * .24, y - h * .45]), ...bez([x - w * .24, y - h * .45], [x - w * .22, y - h * 1.15], [x + w * .1, y - h * 1.2], [x + w * .14, y - h * .6]), ...bez([x + w * .14, y - h * .6], [x + w * .28, y - h * .95], [x + w * .46, y - h * .55], [x + w * .4, y - h * .32]), ...bez([x + w * .4, y - h * .32], [x + w * .56, y - h * .3], [x + w * .54, y], [x + w * .4, y]), ...bez([x + w * .4, y], [x + w * .1, y + h * .14], [x - w * .2, y + h * .1], [x - w / 2, y])];
  P(p, col, { w: .9, ang: .15, sp: 3.4, lc: '#6d5f93' });
  g.restore();
}
function skyIsle(x, y, w, fall = true) {
  const d = w * .48;
  const under = [[x - w / 2, y], [x - w * .42, y + d * .35], [x - w * .3, y + d * .42], [x - w * .18, y + d * .8], [x - w * .04, y + d], [x + w * .1, y + d * .68], [x + w * .24, y + d * .7], [x + w * .34, y + d * .34], [x + w / 2, y]];
  P(under, '#9d6f62', { ang: 1.4, tex: () => { for (let i = 0; i < 9; i++) { const X = x + R(-.4, .4) * w; line([[X, y + 4], [X + R(-4, 4), y + R(.3, .7) * d], [X + R(-5, 5), y + d]], 1, '#5c3d46', .7); } } });
  P(blob(x, y, w / 2 + 3, w * .11, .07), '#8fbe5c', { w: 1.1 });
  line(ell(x, y + 2, w / 2, w * .11, 24, .15, Math.PI - .15), 3, '#5f8f42', .9);
  if (fall) { const X = x + w * .28; const p = [[X - 4, y + 7], [X + 5, y + 6], [X + 9, y + d * 1.35], [X - 6, y + d * 1.4]]; const gr = g.createLinearGradient(0, y, 0, y + d * 1.4); gr.addColorStop(0, '#d8f4ff'); gr.addColorStop(1, 'rgba(200,235,255,.05)'); path(p); g.fillStyle = gr; g.fill(); for (let i = -3; i <= 5; i += 2.6) line([[X + i * .7, y + 9], [X + i, y + d * R(.8, 1.3)]], 1, '#ffffff', .8); line([[X - 4, y + 7], [X + 5, y + 6]], 2.4, '#8fd2ee', 1); }
}
function ropeBridge(a, b) {
  const p = bez(a, [(a[0] * 2 + b[0]) / 3, (a[1] * 2 + b[1]) / 3 + 16], [(a[0] + b[0] * 2) / 3, (a[1] + b[1] * 2) / 3 + 16], b, 18);
  const up = p.map(([x, y]) => [x, y - 9]);
  line(p, 4.5, '#6e4428', 1); line(up, 1.3, '#e9cf9a', 1);
  p.forEach(([x, y], i) => { if (i % 2 === 0) line([[x, y], up[i]], 1, '#e9cf9a', 1); line([[x, y - 2], [x, y + 3]], 1.2, '#c99a62', 1); });
}
function windmill(x, y, s = 1) {
  at(x, y, 0, s, () => { P([[-11, 0], [-7, -34], [7, -34], [11, 0]], '#f2e6cd'); P([[-10, -33], [0, -46], [10, -33]], '#b8503e'); door(-3.5, 7, 11, '#6d4430'); windowAt(-3, -24, 6, 6, true);
    for (let i = 0; i < 4; i++) at(0, -34, i * TAU / 4 + .4, 1, () => { line([[0, 0], [30, 0]], 1.8, '#5a3a28', 1); P([[8, 1], [30, 1], [30, 9], [9, 8]], '#fbf3df', { w: .8, tex: () => { for (let X = 12; X < 30; X += 5) line([[X, 1], [X, 9]], .7); } }); });
    E(0, -34, 2.6, 2.6, '#5a3a28', { w: .8 }); });
}
function airship(x, y, s = 1) {
  at(x, y, -.05, s, () => {
    P([[-38, -5], [-54, -18], [-50, 0], [-54, 17], [-38, 6]], '#c4533f');
    P(ell(0, 0, 46, 19), '#f3dcae', { tex: () => { for (const k of [-.62, 0, .62]) line(bez([-46, 0], [-24, k * 28], [24, k * 28], [46, 0]), 3, '#c4533f', .9); } });
    for (const X of [-16, -5, 6, 17]) line([[X, 17], [X * .7, 26]], .9);
    P([[-16, 26], [16, 26], [11, 36], [-11, 36]], '#8a5434'); for (const X of [-9, -2, 5]) Q(X, 28, 4, 4, '#ffd36e', { w: .6, shade: 0 });
    line([[-17, 31], [-24, 31]], 1.4); E(-25, 31, 1.6, 7, '#d9d0c0', { w: .7 });
  });
}
function balloon(x, y, s = 1) {
  at(x, y, 0, s, () => {
    const env = [...bez([-7, 8], [-12, -2], [-24, -8], [-24, -24]), ...bez([-24, -24], [-24, -48], [24, -48], [24, -24]), ...bez([24, -24], [24, -8], [12, -2], [7, 8])];
    P(env, '#e8a03c', { tex: () => { for (const k of [-1, -.34, .34, 1]) { P([...bez([0, -43], [k * 26, -38], [k * 26, -10], [k * 5, 8]), ...bez([k * 2, 8], [k * 12, -10], [k * 12, -36], [0, -43])], Math.abs(k) > .5 ? '#c4533f' : '#fbeac2', { w: .7, shade: 0 }); } } });
    line([[-6, 8], [-5, 17]], .8); line([[6, 8], [5, 17]], .8); Q(-6, 17, 12, 8, '#96623a');
  });
}
function star(x, y, r, al = 1) { g.save(); g.globalAlpha = al; g.fillStyle = '#fff2c4'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 - Math.PI / 2, k = i % 2 ? r * .24 : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } g.closePath(); g.fill(); g.restore(); }
// ---------- Red Dust ----------
function dome(x, y, r, ang = 0) { at(x, y, ang, 1, () => { shadow(0, 0, r * 1.2, r * .3, .4); Q(-r * 1.1, -4, r * 2.2, 5, '#9a98a8', { w: .8 }); P([...ell(0, -4, r, r * .95, 16, Math.PI, TAU)], '#dfe4ee', { tex: () => { for (const k of [-.6, 0, .6]) line(bez([k * r, -4], [k * r, -r * .7], [k * r * .4, -r], [0, -r - 4]), .8, '#8a8ca8'); line(ell(0, -4, r, r * .5, 12, Math.PI, TAU), .8, '#8a8ca8'); } }); for (const X of [-r * .5, r * .1]) Q(X, -r * .45, r * .34, r * .24, '#ffd36e', { w: .7, shade: 0 }); line([[0, -r - 3], [0, -r - 11]], 1.2); E(0, -r - 12, 1.8, 1.8, '#ff6a5a', { w: .5 }); }); }
function solar(x, y, ang = 0) { at(x, y, ang, 1, () => { line([[0, 0], [0, -7]], 1.8); P([[-12, -6], [-8, -16], [12, -16], [9, -6]], '#3d5ea8', { w: .9, tex: () => { for (const k of [-6, 0, 6]) line([[k - 1, -6], [k + 2, -16]], .7, '#a9c4f0'); line([[-10, -11], [11, -11]], .7, '#a9c4f0'); } }); }); }
function rover(x, y, ang = 0, s = 1) { at(x, y, ang, s, () => { shadow(0, 0, 22, 4); P([[-17, -9], [-13, -20], [7, -20], [17, -12], [17, -8]], '#e8e4ee'); Q(-8, -18, 11, 7, '#7fc0e0', { w: .8 }); line([[-12, -20], [-14, -31]], 1.2); E(-14, -32, 3, 1.6, '#e8e4ee', { w: .8 }); for (const X of [-12, 0, 12]) { E(X, -5, 5.5, 5.5, '#4a4050'); E(X, -5, 2, 2, '#c9c4d4', { w: .6 }); } }); }
function astronaut(x, y, ang = 0, s = 1) { at(x, y, ang, s, () => { shadow(0, 0, 6, 2); line([[-3, -6], [-4, 0]], 3.6, '#eeeaf4', 1); line([[3, -6], [4, 0]], 3.6, '#eeeaf4', 1); Q(-7, -17, 4, 9, '#a7a3b8', { w: .8 }); P([[-5, -5], [-5, -17], [5, -17], [5, -5]], '#f4f1f8', { w: .9 }); line([[5, -15], [10, -20]], 3, '#eeeaf4', 1); E(0, -23, 6.5, 6.5, '#f4f1f8', { w: 1 }); E(1.5, -23, 4.2, 3.8, '#3f5f9a', { w: .7 }); E(3, -24.5, 1.2, 1, '#fff', { w: 0, shade: 0 }); }); }
