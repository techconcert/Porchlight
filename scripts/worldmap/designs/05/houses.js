// ---------- turned houses (front seen straight on, one side receding) ----------
// kind: 'gable' (narrow gable front), 'long' (long front, gable end), 'ell' (both)
function house(x, y, w, o = {}) {
  const kind = o.kind ?? 'gable', s = o.side ?? 1, th = !!o.thatch;
  const wall = o.wall ?? C.cream, roof = o.roof ?? C.coral;
  if (kind === 'ell') {
    house(x - s * w * .42, y - w * .12, w * .9, { ...o, kind: 'long', side: -s, h: w * .42, rh: w * .36, door: false, chimney: true });
    house(x + s * w * .2, y, w * .62, { ...o, kind: 'gable', h: o.h ?? w * .5, chimney: false, shadow: false });
    return;
  }
  const h = o.h ?? w * (kind === 'gable' ? .9 : .5), rh = o.rh ?? w * (kind === 'gable' ? .55 : .45);
  const d = o.d ?? w * (kind === 'gable' ? .7 : .34), k = .38, x0 = x - w / 2, x1 = x + w / 2, e = x + s * w / 2;
  if (o.shadow !== false) shadow(x + s * d * .3, y, w * .6 + d * .35, w * .13, .3);
  const ov = th ? w * .1 : w * .08;
  const roofPaint = (pts, col) => {
    const p = paint(pts, col, { edge: 1, tex: th ? .45 : .22, ang: th ? 1.57 : 0 });
    g.save(); g.clip(p); const b = bbox(pts);
    if (th) for (let i = 0; i < b[2] * b[3] / 22; i++) { const px = b[0] + rnd() * b[2], py = b[1] + rnd() * b[3]; line([[px, py], [px + R(-1.5, 1.5), py + R(4, 8)]], pick([C.gold, C.ochre2, C.cream2]), .9); }
    else for (let yy = b[1] + 4; yy < b[1] + b[3]; yy += 4.6) for (let px = b[0] + (Math.round(yy) % 2) * 3; px < b[0] + b[2]; px += 6) line([[px, yy], [px + 2.4, yy + 1.8], [px + 4.8, yy]], alpha(dim(col, .4), .75), .9);
    g.restore(); return p;
  };
  const timber = (ax, ay, bx, by) => line([[ax, ay], [bx, by]], C.wood2, 1.8);
  const win = (wx, wy, ww, wh, lift = true) => {
    window_(wx, wy, ww, wh, th ? C.wood2 : C.cream);
    if (!th && lift) { rect(wx - ww * .36, wy, ww * .26, wh, o.shut ?? dim(roof, .1), { tex: 0, edge: .3 }); rect(wx + ww * 1.1, wy, ww * .26, wh, o.shut ?? dim(roof, .1), { tex: 0, edge: .3 }); }
    line([[wx - 1.5, wy + wh + 2], [wx + ww + 1.5, wy + wh + 2]], C.wood, 1.8);
    if (rnd() < .4) for (let i = 0; i < 4; i++) dot(wx + i * ww / 3, wy + wh + 1, 1.5, pick([C.coral, C.pink, C.gold]));
  };
  const chim = (cx, cy) => { rect(cx - w * .06, cy - w * .2, w * .12, w * .28, th ? C.rock : C.coral2, { tex: .3 }); rect(cx - w * .08, cy - w * .22, w * .16, 3.5, C.wood2, { tex: 0 }); if (rnd() < .6) smoke(cx, cy - w * .26, w / 90); };
  // receding side wall
  const side = [[e, y], [e, y - h], [e + s * d, y - h - d * k], [e + s * d, y - d * k]];
  if (kind === 'long') side.splice(2, 0, [e + s * d * .5, y - h - rh - d * .18]);
  paint(side, mix(wall, C.plum, s > 0 ? .34 : .18), { ang: 1.57, edge: .6 });
  for (const t of kind === 'long' ? [.5] : [.3, .72]) { const wx = e + s * d * t, wy = y - h * .66 - d * k * t, ww = Math.max(4, d * .17); flat([[wx - ww / 2, wy + ww * .2], [wx + ww / 2, wy + ww * .2 - s * ww * k], [wx + ww / 2, wy + h * .24 - s * ww * k], [wx - ww / 2, wy + h * .24]], rnd() < .6 ? C.glow : C.teal2); line([[wx - ww / 2 - 1, wy + h * .25], [wx + ww / 2 + 1, wy + h * .25 - s * ww * k]], C.wood, 1.6); }
  if (kind === 'gable') {
    if (o.chimney !== false) chim(x + s * (d * .6 + w * .08), y - h - rh - d * .1);
    // the one roof slope we can see
    roofPaint([[x, y - h - rh], [x + s * d, y - h - rh - d * k], [e + s * (d + ov), y - h - d * k + 5], [e + s * ov, y - h + 5]], dim(roof, .1));
    const face = [[x0, y], [x0, y - h], [x, y - h - rh + 2], [x1, y - h], [x1, y]];
    const p = paint(face, wall, { ang: 1.57, edge: .8 });
    if (th || o.timber) { g.save(); g.clip(p); for (const t of [.02, .34, .66, .98]) timber(x0 + w * t, y - h * 1.02, x0 + w * t, y); timber(x0, y - h, x1, y - h); timber(x0, y - h * .48, x1, y - h * .48); timber(x0, y - h * .48, x0 + w * .34, y - h); timber(x1, y - h * .48, x1 - w * .34, y - h); g.restore(); }
    else { g.save(); g.clip(p); g.fillStyle = 'rgba(120,70,130,.16)'; g.fillRect(x0, y - h - rh, w, rh * .55); g.restore(); }
    const tx = [[x0 - ov, y - h + ov * .9], [x, y - h - rh - 1], [x1 + ov, y - h + ov * .9]];
    line(tx, th ? C.ochre : dim(roof, .25), th ? w * .17 : w * .11); line(tx.map(([a, b]) => [a, b - w * .05]), lit(th ? C.gold : roof, .3), 2);
    if (th) for (let i = 0; i <= 14; i++) { const t = i / 14, px = x0 - ov + (w + 2 * ov) * t, py = y - h + ov * .9 - (1 - Math.abs(t - .5) * 2) * (rh + ov); line([[px, py - 2], [px + (t < .5 ? -2 : 2), py + 7]], C.ochre2, 1); }
    win(x - w * .12, y - h - rh * .42, w * .24, w * .22, false);
    const floors = o.floors ?? (h > w * .8 ? 2 : 1);
    if (floors > 1) for (const t of [.16, .62]) win(x0 + w * t, y - h * .8, w * .22, h * .2, false);
    const dx = o.doorx ?? pick([.14, .39, .62]);
    door(x0 + w * dx, y, w * .24, Math.min(h * .4, w * .46), o.doorc ?? pick([C.teal2, C.coral2, C.plum, C.wood]));
    if (floors > 1 || dx !== .39) win(x0 + w * (dx < .4 ? .63 : .12), y - h * (floors > 1 ? .38 : .66), w * .24, Math.min(h * .2, w * .24), false);
    rect(x0 - 1, y - 3, w + 2, 4, C.rock, { tex: 0 });
  } else {
    const p = paint([[x0, y], [x0, y - h], [x1, y - h], [x1, y]], wall, { ang: 1.57, edge: .8 });
    g.save(); g.clip(p); if (th || o.timber) { for (let t = 0; t <= 1.01; t += .2) timber(x0 + w * t, y - h, x0 + w * t, y); timber(x0, y - h, x0 + w * .2, y); timber(x1, y - h, x1 - w * .2, y); } g.fillStyle = 'rgba(100,60,120,.24)'; g.fillRect(x0, y - h, w, h * .2); g.restore();
    const rx = s > 0 ? [x0 - ov + d * .3, x1 + d * .5] : [x0 - d * .5, x1 + ov - d * .3];
    if (o.chimney !== false) chim(x - s * w * .22, y - h - rh - d * .08);
    roofPaint([[x0 - ov, y - h + 5], [rx[0], y - h - rh - d * .18], [rx[1], y - h - rh - d * .18], [x1 + ov, y - h + 5]], roof);
    line([[rx[0], y - h - rh - d * .18], [rx[1], y - h - rh - d * .18]], th ? C.ochre2 : lit(roof, .35), th ? 5 : 2.6);
    line([[e + s * ov, y - h + 5], [e + s * d * .5, y - h - rh - d * .18], [e + s * (d + ov * .6), y - h - d * k + 4]], th ? C.ochre2 : dim(roof, .3), th ? 5 : 3.4);
    const n = o.door === false ? 3 : 4;
    for (let i = 0; i < n; i++) { const wx = x0 + w * (i + .5) / n - w * .07; if (i === 1 && o.door !== false) door(wx - 1, y, w * .16, h * .74, o.doorc ?? pick([C.teal2, C.coral2, C.wood])); else win(wx, y - h * .72, w * .13, h * .34, false); }
    rect(x0 - 1, y - 3, w + 2, 4, C.rock, { tex: 0 });
  }
}
// a Norse house seen gable end on, with crossed beams and a snowy bowed roof
function norseFront(x, y, w, s = 1) {
  const h = w * .48, rh = w * .62, d = w * .75, e = x + s * w / 2;
  shadow(x + s * d * .3, y, w, w * .16);
  paint([[e, y], [e, y - h], [e + s * d, y - h - d * .36], [e + s * d, y - d * .36]], dim(C.wood, .3), { ang: 1.57 });
  for (let t = .12; t < 1; t += .17) line([[e + s * d * t, y - d * .36 * t], [e + s * d * t, y - h - d * .36 * t]], C.wood2, 1.3);
  paint(spline([[x, y - h - rh], [x + s * d * .5, y - h - rh - d * .12], [x + s * d, y - h - rh - d * .36], [e + s * (d + 7), y - h - d * .36 + 4], [e + s * d * .5, y - h - d * .1], [e + s * 7, y - h + 6]], true, 4), C.plum2, { ang: 1.2 });
  paint(spline([[x, y - h - rh - 2], [x + s * d * .5, y - h - rh - d * .14], [x + s * d, y - h - rh - d * .37], [e + s * d * .9, y - h - rh * .4 - d * .3], [e + s * d * .6, y - h - rh * .5 - d * .15], [e + s * d * .3, y - h - rh * .3 - d * .1], [e * .5 + x * .5, y - h - rh * .55]], true, 4), C.snow, { tex: .1 });
  paint([[x - w / 2, y], [x - w / 2, y - h], [x, y - h - rh], [x + w / 2, y - h], [x + w / 2, y]], C.wood, { ang: 1.57 });
  for (let t = .12; t < 1; t += .13) line([[x - w / 2 + w * t, y], [x - w / 2 + w * t, y - h - rh * (1 - Math.abs(t - .5) * 2) * .9]], alpha(C.wood2, .75), 1.2);
  line([[x - w * .66, y - h + w * .14], [x + w * .1, y - h - rh - w * .12], [x + w * .17, y - h - rh - w * .22]], C.wood2, 3.2);
  line([[x + w * .66, y - h + w * .14], [x - w * .1, y - h - rh - w * .12], [x - w * .17, y - h - rh - w * .22]], C.wood2, 3.2);
  line([[x - w * .58, y - h + w * .05], [x, y - h - rh - 3], [x + w * .58, y - h + w * .05]], C.snow, 4);
  door(x - w * .13, y, w * .26, h * .82, C.wood2); line([[x - w * .18, y - h * .82], [x, y - h * 1.08], [x + w * .18, y - h * .82]], C.ochre, 2);
  window_(x - w * .06, y - h - rh * .46, w * .12, w * .12, C.wood2, true); window_(x + w * .22, y - h * .7, w * .14, h * .3, C.wood2, true);
}
