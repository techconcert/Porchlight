// ---------- painted water, terraces, decks ----------
function river(pts, w0, w1, bank = C.sage) {
  const c = spline(pts, false, 22), n = c.length - 1;
  const side = (i, k) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [c[i][0] - (b[1] - a[1]) / l * k, c[i][1] + (b[0] - a[0]) / l * k]; };
  const half = i => { const t = i / n; return (w0 + (w1 - w0) * t) / 2 * (1 + .24 * Math.sin(t * 17 + 1) + .14 * Math.sin(t * 41)); };
  const ribbon = (extra, j = 0, shift = 0) => { const L = [], Rr = []; for (let i = 0; i <= n; i++) { const h = half(i) + extra; L.push(side(i, h + shift + R(-j, j))); Rr.push(side(i, -h + shift + R(-j, j))); } return [...L, ...Rr.reverse()]; };
  g.fillStyle = alpha(bank, .5); g.fill(poly(ribbon(13, 3))); g.fillStyle = alpha(C.gold, .55); g.fill(poly(ribbon(6, 2)));
  g.fillStyle = dim(C.wood, .2); g.fill(poly(ribbon(2.5, 1, -1.5)));
  const water = poly(ribbon(0, .8)); g.fillStyle = C.teal; g.fill(water);
  g.save(); g.clip(water);
  g.fillStyle = alpha(C.teal2, .9); g.fill(poly(ribbon(-half(n) * .3, 2, 5)));
  g.lineCap = 'round';
  for (let i = 2; i < n - 8; i += 2) { const h = half(i), k = R(-.8, .8) * h, len = 4 + Math.floor(R(0, 7)), P = []; for (let q = 0; q < len && i + q <= n; q++) P.push(side(i + q, k)); line(P, alpha(pick([C.teal3, C.teal3, C.teal2, C.tealL]), R(.3, .75)), R(2, 6)); }
  for (let i = 6; i < n; i += 11 + Math.floor(R(0, 9))) { const h = half(i), k = (rnd() < .5 ? -1 : 1) * R(.3, .7) * h, [x, y] = side(i, k); for (let q = 0; q < 2; q++) line([[x - R(2, 7) + q * 3, y + q * 4], [x + R(2, 7) + q * 3, y + q * 4]], alpha(C.cream, R(.35, .75)), 1.3); }
  g.restore();
  for (let i = 8; i < n; i += 7 + Math.floor(R(0, 9))) { const sgn = rnd() < .5 ? 1 : -1, [x, y] = side(i, sgn * (half(i) + 4)); if (rnd() < .5) { oval(x, y, R(4, 8), R(2.5, 4.5), pick([C.rock, '#a89d9a']), { irr: .2 }); } else for (let q = -3; q <= 3; q++) line([[x + q * 2, y + 3], [x + q * 3.2, y - R(6, 14)]], pick([C.moss, C.green, C.lime]), 1.4); }
}
// stepped paddies wrapping a hill, each step a mirror of the sky with a dark bank below
function terraces(cx, cy, rx, h, n = 6) {
  shadow(cx, cy + 14, rx * 1.05, rx * .22, .22);
  const water = ['#cfe0bd', '#f0d9a4', C.tealL, '#e9cfae', '#aed3c2'];
  for (let i = n; i >= 1; i--) {
    const t = i / n, hw = rx * (.26 + .74 * t), top = cy - h + h * .72 * t, lean = Math.sin(i * 2.1) * rx * .07;
    const lip = []; for (let k = 0; k <= 18; k++) { const u = k / 18 * 2 - 1; lip.push([cx + lean + u * hw, top + h * .26 * (1 - u * u) + Math.sin(u * 5 + i * 1.7) * 3]); }
    const back = []; for (let k = 18; k >= 0; k--) { const u = k / 18 * 2 - 1; back.push([cx + lean + u * hw * .96, top - h * .16 * (1 - u * u * u * u) + Math.sin(u * 4 + i) * 2]); }
    paint([...lip, ...lip.slice().reverse().map(([x, y]) => [x, y + 9])], i % 2 ? '#6b5142' : '#5d4a45', { tex: .35, ang: 1.57, edge: .8 });
    const green = i % 3 === 0, p = paint([...lip, ...back], green ? '#9cb15c' : water[i % water.length], { tex: green ? .3 : .14, edge: 1 });
    g.save(); g.clip(p);
    if (green) for (let r = 5; r < h * .3; r += 6) line(lip.map(([x, y]) => [x, y - r]), alpha(C.green, .7), 2, [2, 5]);
    else { for (let q = 0; q < hw / 6; q++) { const x = cx + lean + R(-.9, .9) * hw, y = top + R(-.05, .25) * h; line([[x, y], [x + R(6, 18), y]], alpha(C.cream, R(.5, .95)), 1.6); } line(lip.map(([x, y]) => [x, y - 6]), alpha(C.teal, .35), 5); }
    g.restore();
    line(lip, '#8da24e', 3.6); line(lip.map(([x, y]) => [x, y - 1.6]), alpha(C.lime, .9), 1.2);
    for (let k = 1; k < 18; k += 3) if (rnd() < .5) tuft(lip[k][0], lip[k][1], pick([C.moss, C.green]));
  }
  for (const [dx, dy, r] of [[-.14, -.9, 11], [.04, -.96, 14], [.2, -.88, 10]]) roundTree(cx + dx * rx, cy + dy * h + 8, r, pick([C.green, C.moss]));
}
// plank deck on posts, seen from slightly above
function deck(x1, y1, x2, y2, w = 15) {
  const l = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / l, uy = (y2 - y1) / l, nx = -uy * w / 2, ny = ux * w / 2 * .8;
  g.save(); g.globalCompositeOperation = 'multiply'; flat([[x1 + nx, y1 + ny + 12], [x2 + nx, y2 + ny + 12], [x2 - nx, y2 - ny + 12], [x1 - nx, y1 - ny + 12]], 'rgba(60,70,100,.3)'); g.restore();
  for (let d = 10; d <= l; d += 17) for (const k of [-1, 1]) { const x = x1 + ux * d + nx * k, y = y1 + uy * d + ny * k; line([[x, y], [x, y + 13]], C.wood2, 3.4); line([[x - 4, y + 14], [x + 4, y + 14]], alpha(C.cream, .7), 1.3); }
  for (let d = 0; d < l; d += 6.4) { const ax = x1 + ux * d, ay = y1 + uy * d, bx = x1 + ux * Math.min(l, d + 5.4), by = y1 + uy * Math.min(l, d + 5.4); paint([[ax + nx, ay + ny], [bx + nx, by + ny], [bx - nx, by - ny], [ax - nx, ay - ny]], pick(['#c9925f', '#b98255', '#d4a672']), { tex: .2, edge: .5, ang: Math.atan2(ny, nx) }); }
  for (const k of [-1, 1]) line([[x1 + nx * k, y1 + ny * k], [x2 + nx * k, y2 + ny * k]], C.wood2, 1.8);
  for (const k of [-1, 1]) { const x = x2 + nx * k, y = y2 + ny * k; line([[x, y + 2], [x, y - 9]], C.wood2, 3.6); dot(x, y - 10, 2.2, C.gold); }
}
