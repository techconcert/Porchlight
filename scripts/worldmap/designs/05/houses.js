// ---------- houses: every front faces the viewer, only the roof is tipped toward us ----------
// kind: 'gable' (gable front), 'long' (long front under one roof slope), 'ell' (long wing with a front gable)
function house(x, y, w, o = {}) {
  const kind = o.kind ?? 'gable', s = o.side ?? 1, th = !!o.thatch;
  const wall = o.wall ?? C.cream, roof = o.roof ?? C.coral;
  if (kind === 'ell') {
    house(x - s * w * .26, y - 3, w * 1.05, { ...o, kind: 'long', h: o.h ?? w * .48, rh: w * .4, door: false, chimney: true, side: -s });
    house(x + s * w * .28, y + 2, w * .6, { ...o, kind: 'gable', h: (o.h ?? w * .5) * .96, rh: w * .34, chimney: false, shadow: false });
    return;
  }
  if (kind === 'gable') w *= 1.1;
  const h = o.h ?? w * (kind === 'gable' ? .82 : .5), rh = o.rh ?? w * (kind === 'gable' ? .5 : .46);
  const x0 = x - w / 2, x1 = x + w / 2, ov = th ? w * .11 : w * .09;
  if (o.shadow !== false) shadow(x, y, w * .66, w * .13, .3);
  const tiles = (pts, col) => {
    const p = paint(pts, col, { edge: 1, tex: th ? .45 : .22, ang: th ? 1.57 : 0 });
    g.save(); g.clip(p); const b = bbox(pts);
    if (th) for (let i = 0; i < b[2] * b[3] / 22; i++) { const px = b[0] + rnd() * b[2], py = b[1] + rnd() * b[3]; line([[px, py], [px + R(-1.5, 1.5), py + R(4, 8)]], pick([C.gold, C.ochre2, C.cream2]), .9); }
    else for (let yy = b[1] + 4; yy < b[1] + b[3]; yy += 4.6) for (let px = b[0] + (Math.round(yy) % 2) * 3; px < b[0] + b[2]; px += 6) line([[px, yy], [px + 2.4, yy + 1.8], [px + 4.8, yy]], alpha(dim(col, .4), .75), .9);
    g.restore(); return p;
  };
  const timber = (ax, ay, bx, by) => line([[ax, ay], [bx, by]], C.wood2, 1.8);
  const win = (wx, wy, ww, wh, shut = true) => {
    window_(wx, wy, ww, wh, th ? C.wood2 : C.cream);
    if (!th && shut) { rect(wx - ww * .36, wy, ww * .26, wh, o.shut ?? dim(roof, .1), { tex: 0, edge: .3 }); rect(wx + ww * 1.1, wy, ww * .26, wh, o.shut ?? dim(roof, .1), { tex: 0, edge: .3 }); }
    line([[wx - 1.5, wy + wh + 2], [wx + ww + 1.5, wy + wh + 2]], C.wood, 1.8);
    if (rnd() < .4) for (let i = 0; i < 4; i++) dot(wx + i * ww / 3, wy + wh + 1, 1.5, pick([C.coral, C.pink, C.gold]));
  };
  const chim = (cx, cy) => { rect(cx - w * .065, cy - w * .2, w * .13, w * .3, th ? C.rock : C.coral2, { tex: .3 }); rect(cx - w * .085, cy - w * .22, w * .17, 3.5, C.wood2, { tex: 0 }); if (rnd() < .6) smoke(cx, cy - w * .26, w / 90); };
  if (kind === 'gable') {
    const lift = w * .2, ay = y - h - rh;
    if (o.chimney !== false) chim(x + s * w * .27, ay + rh * .42 - lift);
    tiles([[x0 - ov, y - h + ov], [x, ay], [x, ay - lift], [x0 - ov, y - h + ov - lift]], lit(roof, .06));
    tiles([[x1 + ov, y - h + ov], [x, ay], [x, ay - lift], [x1 + ov, y - h + ov - lift]], dim(roof, .14));
    line([[x, ay], [x, ay - lift]], th ? C.ochre2 : lit(roof, .35), th ? 4 : 2.2);
    const p = paint([[x0, y], [x0, y - h], [x, ay + 2], [x1, y - h], [x1, y]], wall, { ang: 1.57, edge: .8 });
    if (th || o.timber) { g.save(); g.clip(p); for (const t of [.02, .34, .66, .98]) timber(x0 + w * t, y - h * 1.02, x0 + w * t, y); timber(x0, y - h, x1, y - h); timber(x0, y - h * .48, x1, y - h * .48); timber(x0, y - h * .48, x0 + w * .34, y - h); timber(x1, y - h * .48, x1 - w * .34, y - h); g.restore(); }
    else { g.save(); g.clip(p); g.fillStyle = 'rgba(120,70,130,.16)'; g.fillRect(x0, ay, w, rh * .55); g.restore(); }
    const tx = [[x0 - ov, y - h + ov], [x, ay - 1], [x1 + ov, y - h + ov]];
    line(tx, th ? C.ochre : dim(roof, .25), th ? w * .15 : w * .1); line(tx.map(([a, b]) => [a, b - w * .045]), lit(th ? C.gold : roof, .3), 1.8);
    win(x - w * .11, ay + rh * .52, w * .22, w * .2, false);
    const floors = o.floors ?? (h > w * .72 ? 2 : 1);
    if (floors > 1) for (const t of [.14, .64]) win(x0 + w * t, y - h * .82, w * .22, h * .2, false);
    const dx = o.doorx ?? pick([.14, .39, .62]);
    door(x0 + w * dx, y, w * .23, Math.min(h * .4, w * .46), o.doorc ?? pick([C.teal2, C.coral2, C.plum, C.wood]));
    if (floors > 1 || dx !== .39) win(x0 + w * (dx < .4 ? .62 : .13), y - h * (floors > 1 ? .38 : .66), w * .23, Math.min(h * .2, w * .23), false);
  } else {
    const p = paint([[x0, y], [x0, y - h], [x1, y - h], [x1, y]], wall, { ang: 1.57, edge: .8 });
    g.save(); g.clip(p); if (th || o.timber) { for (let t = 0; t <= 1.01; t += .2) timber(x0 + w * t, y - h, x0 + w * t, y); timber(x0, y - h, x0 + w * .2, y); timber(x1, y - h, x1 - w * .2, y); } g.fillStyle = 'rgba(100,60,120,.24)'; g.fillRect(x0, y - h, w, h * .2); g.restore();
    const hip = (Math.round(x) % 2 ? .12 : .02) * w, top = y - h - rh;
    if (o.chimney !== false) chim(x - s * w * .26, top + 3);
    tiles([[x0 - ov, y - h + 5], [x0 - ov + hip + w * .03, top], [x1 + ov - hip - w * .03, top], [x1 + ov, y - h + 5]], roof);
    line([[x0 - ov + hip + w * .03, top], [x1 + ov - hip - w * .03, top]], th ? C.ochre2 : lit(roof, .35), th ? 5 : 2.6);
    line([[x0 - ov, y - h + 5], [x1 + ov, y - h + 5]], th ? C.ochre2 : dim(roof, .3), th ? 3 : 2.2);
    const n = o.door === false ? 3 : 4;
    for (let i = 0; i < n; i++) { const wx = x0 + w * (i + .5) / n - w * .07; if (i === 1 && o.door !== false) door(wx - 1, y, w * .16, h * .74, o.doorc ?? pick([C.teal2, C.coral2, C.wood])); else win(wx, y - h * .72, w * .13, h * .34, false); }
  }
  rect(x0 - 1, y - 3, w + 2, 4, C.rock, { tex: 0 });
}
// a Norse house seen gable end on, with crossed beams and a snowy bowed roof
function norseFront(x, y, w) {
  const h = w * .48, rh = w * .62, lift = w * .3, ay = y - h - rh;
  w *= 1.12;
  shadow(x, y, w * .7, w * .16);
  for (const k of [-1, 1]) {
    paint(spline([[x, ay], [x, ay - lift], [x + k * w * .34, y - h - rh * .45 - lift], [x + k * w * .66, y - h + 6 - lift], [x + k * w * .66, y - h + 6], [x + k * w * .34, y - h - rh * .35]], true, 3), k < 0 ? C.plum2 : dim(C.plum2, .2), { ang: 1.2 });
    paint(spline([[x, ay - 2], [x, ay - lift - 2], [x + k * w * .34, y - h - rh * .45 - lift], [x + k * w * .5, y - h - rh * .1 - lift], [x + k * w * .4, y - h - rh * .3], [x + k * w * .24, y - h - rh * .45], [x + k * w * .12, y - h - rh * .75]], true, 3), k < 0 ? C.snow : C.snowS, { tex: .1 });
  }
  paint([[x - w / 2, y], [x - w / 2, y - h], [x, ay], [x + w / 2, y - h], [x + w / 2, y]], C.wood, { ang: 1.57 });
  for (let t = .12; t < 1; t += .13) line([[x - w / 2 + w * t, y], [x - w / 2 + w * t, y - h - rh * (1 - Math.abs(t - .5) * 2) * .9]], alpha(C.wood2, .75), 1.2);
  line([[x - w * .66, y - h + w * .14], [x + w * .1, ay - w * .12], [x + w * .17, ay - w * .22]], C.wood2, 3);
  line([[x + w * .66, y - h + w * .14], [x - w * .1, ay - w * .12], [x - w * .17, ay - w * .22]], C.wood2, 3);
  line([[x - w * .58, y - h + w * .05], [x, ay - 3], [x + w * .58, y - h + w * .05]], C.snow, 3.4);
  door(x - w * .12, y, w * .24, h * .82, C.wood2); line([[x - w * .17, y - h * .82], [x, y - h * 1.08], [x + w * .17, y - h * .82]], C.ochre, 2);
  window_(x - w * .06, ay + rh * .54, w * .12, w * .12, C.wood2, true); window_(x + w * .22, y - h * .7, w * .14, h * .3, C.wood2, true); window_(x - w * .36, y - h * .7, w * .14, h * .3, C.wood2, true);
}
