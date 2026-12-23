// ---------- shared ----------
function person(x, y, coat = pick([C.coral, C.teal2, C.plum, C.ochre, C.cream]), s = 1) {
  shadow(x, y, 4 * s, 1.6 * s);
  at(x, y, s, () => {
    line([[-1.8, -5], [-2.2, 0]], C.plum2, 2); line([[1.6, -5], [2.4, 0]], C.plum2, 2);
    flat([[-3, -13], [3, -13], [4.2, -4], [-4.2, -4]], coat);
    dot(0, -15.6, 3, '#e8b490'); dot(-.6, -17, 3.1, pick([C.wood2, C.plum2, C.ochre2]), 2);
  });
}
function smoke(x, y, s = 1) { for (let i = 0; i < 6; i++) dot(x + i * 4 * s + R(-2, 2), y - i * 7 * s, (2 + i * 1.3) * s, alpha(C.cream, .65 - i * .09), (1.6 + i) * s); }
function window_(x, y, w, h, frame = C.wood2, glow = rnd() < .55) {
  rect(x - 1, y - 1, w + 2, h + 2, frame, { tex: 0, edge: .3 });
  g.fillStyle = glow ? C.glow : C.teal2; g.fillRect(x, y, w, h);
  line([[x + w / 2, y], [x + w / 2, y + h]], frame, .9); line([[x, y + h / 2], [x + w, y + h / 2]], frame, .7);
}
function door(x, y, w, h, color) { paint([[x, y], [x, y - h + w / 2], [x + w * .2, y - h + 1], [x + w / 2, y - h], [x + w * .8, y - h + 1], [x + w, y - h + w / 2], [x + w, y]], color, { edge: .4, tex: .2, ang: 1.57 }); dot(x + w * .75, y - h * .4, .9, C.gold); }
function bush(x, y, r, color = C.moss) { shadow(x, y, r); oval(x, y - r * .5, r, r * .7, color, { irr: .14 }); oval(x - r * .25, y - r * .8, r * .55, r * .4, lit(color, .22), { irr: .15, edge: .6 }); }
function flowers(x, y, w, h, cols, n) { for (let i = 0; i < n; i++) { const px = x + R(0, w), py = y + R(0, h); line([[px, py], [px + R(-1, 1), py + 3]], C.green, 1); dot(px, py, R(1.2, 2.2), pick(cols)); } }
function tuft(x, y, c) { for (let i = -2; i <= 2; i++) line([[x + i * 1.6, y], [x + i * 3 + R(-1, 1), y - R(4, 8)]], c, 1.1); }
function roundTree(x, y, r, color = C.moss, trunk = C.wood2) {
  shadow(x, y, r);
  line([[x, y], [x, y - r]], trunk, r * .22); line([[x, y - r * .6], [x - r * .4, y - r * 1.2]], trunk, r * .12); line([[x, y - r * .7], [x + r * .4, y - r * 1.2]], trunk, r * .12);
  oval(x, y - r * 1.55, r, r * .95, dim(color, .18), { irr: .13 });
  oval(x - r * .15, y - r * 1.75, r * .78, r * .66, color, { irr: .16 });
  oval(x - r * .35, y - r * 2, r * .42, r * .32, lit(color, .25), { irr: .2, edge: .7 });
  for (let i = 0; i < r * .9; i++) dot(x + R(-.8, .6) * r, y - r * 1.55 + R(-.8, .5) * r, R(.8, 1.6), alpha(lit(color, .4), .8));
}
// pointed conifer with drooping tiers
function spruce(x, y, h, snowy = true, color = C.green) {
  const w = h * .48; shadow(x, y, w * .55);
  rect(x - h * .035, y - h * .15, h * .07, h * .15, C.wood2, { tex: 0 });
  const tiers = 5;
  for (let i = 0; i < tiers; i++) {
    const ty = y - h * .12 - i * h * .155, tw = w * (1 - i * .16) / 2, th = h * .3;
    const pts = [[x, ty - th], [x + tw * .45, ty - th * .45], [x + tw, ty], [x + tw * .5, ty - 2], [x + tw * .2, ty + 3], [x - tw * .15, ty - 1], [x - tw * .55, ty + 2], [x - tw, ty], [x - tw * .45, ty - th * .45]];
    paint(pts, mix(color, C.teal2, i * .07), { edge: .9, ang: 1.1, tex: .3 });
    if (snowy) paint([[x, ty - th], [x + tw * .3, ty - th * .55], [x + tw * .05, ty - th * .62], [x - tw * .2, ty - th * .35], [x - tw * .45, ty - th * .2], [x - tw * .85, ty - 2], [x - tw * .5, ty - th * .45]], C.snow, { edge: .6, tex: .1 });
  }
}
// ---------- Frostfjord ----------
function mountain(x, y, w, h, body = C.rock, cap = C.snow) {
  const px = x + R(-.08, .08) * w;
  const L = [[x - w / 2, y], [x - w * .3, y - h * .42], [x - w * .2, y - h * .5], [px - w * .07, y - h * .9], [px, y - h]];
  const Rr = [[px + w * .06, y - h * .88], [px + w * .17, y - h * .62], [x + w * .28, y - h * .46], [x + w / 2, y]];
  paint(rough([...L, ...Rr, [x, y + 8]], 2.4, 9), body, { ang: 1.1, tex: .3 });
  for (let i = 0; i < w * .12; i++) { const t = R(.1, .75), sx = px + R(-1, 1) * w * .36 * t, sy = y - h * (1 - t); line([[sx, sy], [sx + (sx < px ? -1 : 1) * R(3, 9), sy + R(9, 18)]], alpha(rnd() < .5 ? lit(body, .3) : dim(body, .3), .75), R(1.2, 2.6)); }
  paint([[px, y - h], ...Rr, [x + w * .12, y + 2], [px + w * .05, y - h * .45], [px - w * .02, y - h * .6]], dim(body, .28), { ang: -1.1, tex: .25 });
  if (cap) {
    paint([[px - w * .17, y - h * .66], [px - w * .07, y - h * .9], [px, y - h], [px + w * .06, y - h * .88], [px + w * .17, y - h * .62], [px + w * .09, y - h * .66], [px + w * .05, y - h * .52], [px - w * .01, y - h * .67], [px - w * .08, y - h * .55], [px - w * .11, y - h * .68]], cap, { edge: 1.2, tex: .14, ang: 1 });
    paint([[px, y - h], [px + w * .06, y - h * .88], [px + w * .17, y - h * .62], [px + w * .09, y - h * .66], [px + w * .05, y - h * .52], [px + w * .01, y - h * .72]], C.snowS, { edge: .6, tex: .15 });
  }
}
function longhouse(x, y, w, flip) {
  const h = w * .62; shadow(x, y, w * .58, w * .13);
  at(x, y, w / 100, () => {
    // wall of upright staves
    shape('M-44 0 L-47 -22 Q0 -30 47 -22 L44 0 Q0 5 -44 0Z', C.wood, [-48, -30, 96, 36], { ang: 1.57 });
    for (let i = -38; i < 42; i += 8) line([[i, -22], [i, 1]], alpha(C.wood2, .8), 1.4);
    // bowed shingle roof with snow along the ridge
    shape('M-56 -17 Q-48 -30 -40 -54 Q0 -38 40 -54 Q48 -30 56 -17 Q0 -30 -56 -17Z', C.plum2, [-58, -56, 116, 42], { ang: 1.2, n: 60 });
    for (let r = 0; r < 3; r++) for (let i = -40 + r * 3; i < 40; i += 8) line([[i, -30 - r * 6], [i - i * .06, -26 - r * 6]], alpha(C.rock, .9), 1.6);
    shape('M-40 -55 Q0 -39 40 -55 L43 -46 Q35 -39 29 -44 Q22 -35 14 -40 Q6 -31 -4 -40 Q-14 -32 -20 -43 Q-30 -36 -43 -46Z', C.snow, [-44, -56, 88, 25], { tex: .1 });
    // crossed dragon beams at the gable ends
    for (const s of [-1, 1]) { line([[s * 36, -48], [s * 47, -65], [s * 53, -66], [s * 51, -61]], C.wood2, 3); line([[s * 45, -50], [s * 36, -63]], C.wood2, 2.6); line([[s * 56, -17], [s * 40, -54]], C.wood2, 3); }
    door(-6, 1, 13, 21, C.wood2); line([[-8, -21], [0, -27], [8, -21]], C.ochre, 2.2);
    window_(-32, -15, 9, 8, C.wood2, true); window_(22, -15, 9, 8, C.wood2, true);
    dot(33, -5, 4.5, C.coral); dot(33, -5, 1.6, C.cream); dot(-20, -5, 4.5, C.teal); dot(-20, -5, 1.6, C.cream);
  }, flip);
}
function longship(x, y, s, flip, sail = C.coral) {
  at(x, y, s, () => {
    for (let i = 0; i < 4; i++) line([[-24 + i * 14, -2], [-32 + i * 14, 12]], C.wood2, 1.8);
    line([[0, -6], [0, -62]], C.wood2, 2.6); line([[-26, -55], [26, -57]], C.wood2, 2);
    shape('M-24 -55 Q0 -52 24 -57 Q31 -36 23 -18 Q0 -13 -23 -16 Q-17 -35 -24 -55Z', C.cream, [-28, -60, 62, 48], { ang: 1.57 });
    for (const i of [-15, 1, 17]) shape(`M${i - 4} -54 Q${i + 3} -35 ${i - 3} -16 L${i + 4} -16 Q${i + 10} -35 ${i + 3} -55Z`, sail, [-28, -60, 62, 48], { ang: 1.57, n: 20 });
    shape('M-44 -12 Q-30 -3 0 -4 Q30 -3 42 -14 Q46 -24 40 -30 Q48 -31 50 -25 L47 -24 Q52 -10 36 4 Q0 12 -32 4 Q-48 -6 -50 -22 Q-48 -30 -40 -25 Q-46 -22 -44 -12Z', C.wood, [-52, -32, 104, 44], { ang: 0 });
    line([[-40, -4], [0, 2], [40, -5]], C.wood2, 1.6);
    for (let i = -28; i <= 28; i += 11) { dot(i, -3, 4.6, i % 2 ? C.ochre : C.teal); dot(i, -3, 1.4, C.cream); }
    line([[-46, 9], [-20, 11]], alpha(C.cream, .8), 2); line([[8, 11], [44, 6]], alpha(C.cream, .8), 2);
  }, flip);
}
function rack(x, y, w) {
  shadow(x, y, w * .5, 4);
  for (const i of [0, .5, 1]) line([[x - w / 2 + i * w - 4, y], [x - w / 2 + i * w, y - 26], [x - w / 2 + i * w + 4, y]], C.wood2, 2);
  line([[x - w / 2 - 4, y - 25], [x + w / 2 + 4, y - 25]], C.wood, 2.4);
  for (let i = 6; i < w - 2; i += 7) { const px = x - w / 2 + i; flat([[px, y - 25], [px - 2.6, y - 17], [px, y - 11], [px - 2.5, y - 7], [px + 2.5, y - 7], [px + 1, y - 11], [px + 2.6, y - 17]], pick([C.cream2, C.pink, C.snowS])); }
}
// ---------- Cloudrest ----------
function cloud(x, y, w, color = C.cream, a = 1) {
  g.save(); g.globalAlpha = a;
  const pts = spline([[x - w / 2, y], [x - w * .38, y - w * .11], [x - w * .22, y - w * .09], [x - w * .08, y - w * .2], [x + w * .12, y - w * .17], [x + w * .2, y - w * .09], [x + w * .36, y - w * .11], [x + w / 2, y], [x + w * .25, y + w * .045], [x - w * .2, y + w * .05]]);
  paint(pts, color, { edge: 2.4, tex: .18 });
  paint(spline([[x - w * .4, y + w * .01], [x - w * .1, y - w * .02], [x + w * .2, y + w * .005], [x + w * .42, y - .01 * w], [x + w * .22, y + w * .04], [x - w * .2, y + w * .045]]), mix(color, C.pink, .35), { edge: 1.4, tex: .1 });
  g.restore();
}
function skyIsle(x, y, rx, fall) {
  const ry = rx * .24, d = rx * .95;
  const under = [[x - rx, y], [x - rx * .82, y + d * .28], [x - rx * .55, y + d * .42], [x - rx * .36, y + d * .78], [x - rx * .12, y + d * .7], [x + rx * .04, y + d], [x + rx * .24, y + d * .62], [x + rx * .5, y + d * .56], [x + rx * .72, y + d * .26], [x + rx, y]];
  paint(under, C.wood, { ang: 1.45, tex: .34 });
  paint([[x + rx * .1, y + ry], [x + rx * .04, y + d], [x + rx * .24, y + d * .62], [x + rx * .5, y + d * .56], [x + rx * .72, y + d * .26], [x + rx, y]], dim(C.wood, .35), { ang: 1.5 });
  for (let i = 0; i < 6; i++) { const px = x + R(-.6, .5) * rx; line([[px, y + R(8, d * .35)], [px + R(8, 20), y + R(8, d * .4)]], alpha(C.ochre, .7), 2); }
  for (let i = 0; i < 5; i++) { const px = x + R(-.8, .8) * rx; line([[px, y + ry * .5], [px + R(-4, 4), y + ry + R(10, 26)]], C.green, 1.4); }
  paint(blob(x, y, rx * 1.03, ry, .07, 12), C.moss, { edge: 2 });
  paint(blob(x - rx * .06, y - ry * .18, rx * .86, ry * .7, .1, 10), C.sage, { edge: 1.4 });
  if (fall) {
    const fx = x + fall * rx * .62, fy = y + ry * .55;
    paint([[fx - 5, fy], [fx + 5, fy - 1], [fx + 10, fy + d * 1.15], [fx - 8, fy + d * 1.15]], C.tealL, { edge: 1.6, ang: 1.57, tex: .5 });
    for (let i = 0; i < 5; i++) line([[fx + R(-3, 3), fy + R(0, 20)], [fx + R(-6, 7), fy + d * R(.6, 1.1)]], alpha(C.cream, .9), 1.3);
    cloud(fx, fy + d * 1.17, 46, C.cream, .92);
  }
}
function ropeBridge(x1, y1, x2, y2, sag = 18) {
  const P = [], Q = [];
  for (let i = 0; i <= 16; i++) { const t = i / 16, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * sag; P.push([x, y]); Q.push([x, y - 11]); }
  line(P, C.wood2, 6); line(P, C.ochre, 4, [4, 2.5]);
  for (let i = 1; i < 16; i += 2) line([P[i], Q[i]], C.wood2, 1.1);
  line(Q, C.wood2, 1.6);
  for (const i of [0, 16]) line([P[i], [Q[i][0], Q[i][1] - 4]], C.wood2, 3.4);
}
function windmill(x, y, s, rot = .3) {
  shadow(x, y, 16 * s);
  at(x, y, s, () => {
    shape('M-15 0 L-10 -48 L10 -48 L15 0Z', C.cream, [-15, -50, 30, 50], { ang: 1.57 });
    shape('M3 -48 L10 -48 L15 0 L5 0Z', C.cream2, [-15, -50, 30, 50], { ang: 1.57, n: 12 });
    shape('M-14 -46 Q-8 -62 0 -66 Q8 -62 14 -46Z', C.coral, [-15, -66, 30, 20]);
    door(-4, 0, 8, 13, C.teal2); window_(-3, -32, 6, 7);
    g.translate(0, -52); g.rotate(rot);
    for (let k = 0; k < 4; k++) { g.rotate(TAU / 4); line([[0, 0], [38, 0]], C.wood2, 2.4); flat([[9, 2], [37, 2], [37, 11], [11, 9]], C.cream); for (let i = 13; i < 38; i += 6) line([[i, 2], [i, 10]], C.wood, .8); line([[10, 9], [37, 11]], C.wood, 1); }
    dot(0, 0, 3.5, C.wood2);
  });
}
function cottage(x, y, w, o = {}) {
  const wall = o.wall ?? pick([C.cream, C.pink, C.gold, C.tealL]), roof = o.roof ?? pick([C.coral, C.teal2, C.plum]);
  const h = o.h ?? w * .55, rh = o.rh ?? w * .46, x0 = x - w / 2;
  shadow(x, y, w * .62, w * .13);
  rect(x + w * .2, y - h - rh * .95, w * .12, rh * .7, C.coral2, { tex: .2 });
  if (rnd() < .45) smoke(x + w * .27, y - h - rh * 1.05, w / 90);
  rect(x0, y - h, w, h, wall, { ang: 1.57 });
  g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(130,80,130,.28)'; g.fillRect(x + w * .24, y - h, w * .26, h); g.fillRect(x0, y - h, w, h * .16); g.restore();
  // roof seen slightly from above
  const r = [[x0 - w * .12, y - h + 2], [x0 + w * .12, y - h - rh], [x0 + w * .88, y - h - rh], [x0 + w * 1.12, y - h + 2]];
  paint(r, roof, { ang: .0, tex: .28, edge: 1 });
  for (let k = 1; k < 4; k++) { const t = k / 4, yy = y - h - rh + rh * t, ix = x0 + w * .12 - w * .24 * t, ex = x0 + w * .88 + w * .24 * t; for (let px = ix + 2 + (k % 2) * 2.5; px < ex - 4; px += 5.5) line([[px, yy], [px + 2.2, yy + 1.8], [px + 4.4, yy]], dim(roof, .35), 1); }
  line([[x0 + w * .12, y - h - rh], [x0 + w * .88, y - h - rh]], lit(roof, .35), 2.4);
  line([r[0], r[3]], dim(roof, .4), 2);
  const dx = o.doorx ?? pick([.16, .42, .62]);
  door(x0 + w * dx, y, w * .2, h * .68, o.door ?? pick([C.teal2, C.coral2, C.plum, C.wood]));
  for (const wx of [.12, .43, .7]) if (Math.abs(wx - dx) > .12) { window_(x0 + w * wx, y - h * .7, w * .16, h * .32, C.wood); if (rnd() < .6) { rect(x0 + w * wx - 1, y - h * .34, w * .16 + 2, 2.4, C.wood2, { tex: 0 }); for (let i = 0; i < 5; i++) dot(x0 + w * wx + i * w * .037, y - h * .36, 1.4, pick([C.coral, C.pink, C.cream])); } }
  if (o.dormer) { paint([[x - w * .12, y - h - rh * .2], [x - w * .12, y - h - rh * .55], [x, y - h - rh * .82], [x + w * .12, y - h - rh * .55], [x + w * .12, y - h - rh * .2]], wall, { edge: .6 }); line([[x - w * .16, y - h - rh * .52], [x, y - h - rh * .84], [x + w * .16, y - h - rh * .52]], dim(roof, .3), 3); window_(x - w * .055, y - h - rh * .52, w * .11, rh * .25, C.wood, true); }
}
function airship(x, y, s) {
  at(x, y, s, () => {
    for (const px of [-20, 20]) line([[px * 1.7, 12], [px * .8, 36]], C.wood2, 1.2);
    shape('M-68 0 L-86 -20 L-58 -12Z', C.teal2); shape('M-68 0 L-86 20 L-58 12Z', C.teal2);
    shape('M-70 0 C-60 -34 40 -38 68 -4 Q72 0 68 4 C40 36 -60 32 -70 0Z', C.cream, [-70, -34, 142, 66], { ang: 0, n: 80, len: 18 });
    shape('M-66 9 C-30 26 40 22 67 5 C40 36 -50 34 -66 9Z', C.cream2, [-70, -5, 140, 40]);
    for (const k of [-34, 0, 34]) { const q = new Path2D(); q.moveTo(k, -27); q.quadraticCurveTo(k + 13, 0, k, 26); g.strokeStyle = C.coral; g.lineWidth = 5; g.stroke(q); }
    shape('M-24 36 L24 36 Q22 50 12 51 L-14 51 Q-22 48 -24 36Z', C.wood, [-24, 35, 50, 18]);
    for (const k of [-13, -2, 9]) window_(k, 39, 6, 5, C.wood2, true);
    line([[-34, 36], [-34, 50]], C.wood2, 2); dot(-34, 43, 2, C.ochre, 9);
  });
}
function balloon(x, y, s) {
  at(x, y, s, () => {
    for (const k of [-6, 6]) line([[k * 2.4, 22], [k, 40]], C.wood2, 1);
    shape('M0 -44 C30 -44 36 -10 12 22 L-12 22 C-36 -10 -30 -44 0 -44Z', C.coral, [-34, -46, 68, 70], { ang: 1.57 });
    shape('M0 -44 C14 -38 18 -8 6 22 L-6 22 C-18 -8 -14 -38 0 -44Z', C.cream, [-20, -46, 40, 70], { ang: 1.57, n: 25 });
    shape('M0 -44 C4 -32 5 -6 2 22 L-2 22 C-5 -6 -4 -32 0 -44Z', C.teal, [-6, -46, 12, 70], { n: 8 });
    rect(-7, 39, 14, 10, C.wood); line([[-7, 43], [7, 43]], C.wood2, 1);
  });
}
// ---------- Red Dust ----------
function dome(x, y, r) {
  shadow(x, y, r * 1.1, r * .24, .45);
  const base = spline([[x - r, y], [x - r * .9, y - r * .55], [x - r * .5, y - r * .92], [x, y - r], [x + r * .5, y - r * .92], [x + r * .9, y - r * .55], [x + r, y], [x, y + r * .16]], true, 6);
  paint(base, '#d5d6d2', { ang: .3 });
  paint(spline([[x + r * .2, y - r * .96], [x + r * .72, y - r * .7], [x + r * .98, y - r * .2], [x + r * .9, y + 1], [x + r * .45, y + r * .1], [x + r * .55, y - r * .45]], true, 6), '#9d9bb0', { edge: .5 });
  g.strokeStyle = alpha(C.navy, .4); g.lineWidth = 1;
  for (const k of [.35, .75]) { g.beginPath(); g.ellipse(x, y, r * k, r * .98, 0, Math.PI, TAU); g.stroke(); }
  g.beginPath(); g.ellipse(x, y - r * .55, r * .84, r * .1, 0, 0, Math.PI); g.stroke();
  dot(x - r * .48, y - r * .66, r * .12, C.cream, r * .18);
  for (let i = -1; i <= 1; i++) { dot(x + i * r * .46, y - r * .27, r * .13, C.navy); dot(x + i * r * .46, y - r * .27, r * .085, C.glow); }
  line([[x, y - r], [x, y - r - 9]], '#d5d6d2', 1.4); dot(x, y - r - 10, 2, C.coral);
}
function habModule(x, y, w) {
  shadow(x, y, w * .55, 5, .45);
  for (const k of [-.3, .3]) line([[x + k * w, y - 8], [x + k * w * 1.3, y]], C.navy, 2.4);
  paint(spline([[x - w / 2, y - 14], [x - w * .42, y - 26], [x, y - 28], [x + w * .42, y - 26], [x + w / 2, y - 14], [x + w * .42, y - 5], [x, y - 4], [x - w * .42, y - 5]], true, 6), '#dcd8cc', {});
  line([[x - w * .44, y - 10], [x + w * .44, y - 10]], C.coral, 3);
  for (let i = -1; i <= 1; i++) { dot(x + i * w * .22, y - 18, 3.8, C.navy); dot(x + i * w * .22, y - 18, 2.5, C.glow); }
}
function solar(x, y, n) {
  for (let i = 0; i < n; i++) {
    const px = x + i * 21;
    line([[px + 8, y - 6], [px + 8, y]], C.cream2, 1.6);
    paint([[px, y - 5], [px + 4, y - 17], [px + 20, y - 17], [px + 16, y - 5]], C.navy, { edge: .7, tex: 0 });
    for (const k of [.33, .66]) line([[px + 4 * k, y - 5 - 12 * k], [px + 16 + 4 * k, y - 5 - 12 * k]], C.teal3, .8);
    line([[px + 8, y - 5], [px + 12, y - 17]], C.teal3, .8);
  }
}
function rover(x, y) {
  shadow(x, y, 20, 4, .45);
  paint([[x - 18, y - 9], [x - 14, y - 19], [x + 8, y - 19], [x + 18, y - 9]], C.cream, {});
  rect(x - 10, y - 18, 8, 7, C.teal2, { tex: 0 }); rect(x - 18, y - 10, 36, 4, C.ochre);
  line([[x + 7, y - 19], [x + 11, y - 30]], C.cream, 1.6); dot(x + 12, y - 31, 3.4, C.cream2, 2);
  for (const k of [-13, 0, 13]) { dot(x + k, y - 3, 5.6, C.navy2); dot(x + k, y - 3, 2, C.cream2); }
}
function astronaut(x, y, s = 1) {
  shadow(x, y, 5 * s, 2, .4);
  at(x, y, s, () => {
    line([[-2.5, -8], [-3.5, -1]], C.cream, 3.6); line([[2.5, -8], [4, -1]], C.cream, 3.6);
    flat([[-5, -18], [5, -18], [5, -7], [-5, -7]], C.cream); rect(-8, -18, 3.4, 9, '#aaa9b6', { tex: 0 });
    line([[4, -15], [10, -20]], C.cream, 3);
    dot(0, -22.5, 5.4, C.cream); dot(1, -22.5, 3.6, C.teal2); dot(0, -23.6, 1.1, C.cream);
  });
}
// ---------- Lantern ----------
function curvedRoof(x, y, w, h, color = C.navy) {
  const p = `M${-w / 2 - 9} ${-6} Q${-w * .34} ${-4} ${-w * .27} ${-h} Q0 ${-h - 2} ${w * .27} ${-h} Q${w * .34} ${-4} ${w / 2 + 9} -6 Q${w * .42} 4 ${w * .3} 3 Q0 0 ${-w * .3} 3 Q${-w * .42} 4 ${-w / 2 - 9} -6Z`;
  at(x, y, 1, () => {
    shape(p, color, [-w / 2 - 9, -h - 2, w + 18, h + 8], { ang: 1.57 });
    for (let i = -w * .4; i <= w * .41; i += 5.5) line([[i * .66, -h + 1], [i, 0]], alpha(lit(color, .35), .75), 1.2);
    line([[-w * .28, -h], [w * .28, -h]], C.plum2, 3.4);
    for (const s of [-1, 1]) { line([[s * w * .27, -h], [s * w * .33, -h - 5]], C.plum2, 3); line([[s * w * .38, 2], [s * (w / 2 + 9), -6], [s * (w / 2 + 11), -10]], C.ochre, 1.6); }
  });
}
function chinaHouse(x, y, w, o = {}) {
  const h = w * .42; shadow(x, y, w * .65, w * .12);
  if (o.wing) { const wx = x + o.wing * w * .56; rect(wx - w * .24, y - h * .72, w * .48, h * .72, dim(o.wall ?? C.cream, .1), { ang: 1.57 }); window_(wx - w * .07, y - h * .52, w * .14, h * .3, C.coral2); curvedRoof(wx, y - h * .72 - 1, w * .56, w * .17, o.roof ?? C.navy); }
  if (o.up) { rect(x - w * .27, y - h - w * .34 - h * .5, w * .54, h * .8, o.wall ?? C.cream, { ang: 1.57 }); for (const k of [-.18, .06]) window_(x + k * w, y - h - w * .34 - h * .28, w * .12, h * .3, C.coral2); curvedRoof(x, y - h - w * .34 - h * .5, w * .76, w * .27, o.roof ?? C.navy); }
  { const s = x % 2 < 1 ? 1 : -1, ex = x + s * w * .4, dd = w * .24; paint([[ex, y - 2], [ex, y - h], [ex + s * dd, y - h - dd * .4], [ex + s * dd, y - 2 - dd * .4]], mix(o.wall ?? C.cream, C.plum, .34), { ang: 1.57, edge: .5 }); paint([[x, y - h - w * .34], [x + s * w * .42, y - h - w * .42], [ex + s * (dd + 8), y - h - dd * .4 - 4], [ex + s * 6, y - h + 1]], dim(o.roof ?? C.navy, .25), { edge: .6 }); line([[x, y - h - w * .34], [x + s * w * .42, y - h - w * .42], [ex + s * (dd + 8), y - h - dd * .4 - 4]], C.ochre, 1.6); }
  rect(x - w * .48, y - 3, w * .96, 5, C.rock, {});
  rect(x - w * .4, y - h, w * .8, h - 2, o.wall ?? C.cream, { ang: 1.57 });
  for (const k of [-.4, -.14, .12, .37]) rect(x + k * w, y - h, 2.6, h - 2, C.coral2, { tex: 0 });
  door(x - w * .09, y - 3, w * .19, h * .7, C.coral2);
  window_(x - w * .31, y - h * .72, w * .13, h * .34, C.coral2, true); window_(x + w * .19, y - h * .72, w * .13, h * .34, C.coral2, true);
  curvedRoof(x, y - h - 1, w, w * .34, o.roof ?? C.navy);
}
function pagoda(x, y, w) {
  shadow(x, y, w * .75, w * .14);
  paint([[x - w * .55, y + 2], [x - w * .46, y - 9], [x + w * .46, y - 9], [x + w * .55, y + 2]], C.rock, {});
  let yy = y - 9, ww = w;
  for (let i = 0; i < 4; i++) {
    const h = i ? 17 : 23;
    rect(x - ww * .32, yy - h, ww * .64, h, C.coral, { ang: 1.57 });
    for (const k of [-.32, -.11, .09, .29]) rect(x + k * ww, yy - h, 2.2, h, C.coral2, { tex: 0 });
    if (i) { window_(x - ww * .08, yy - 13, ww * .16, 9, C.plum2, true); line([[x - ww * .36, yy - 4], [x + ww * .36, yy - 4]], C.cream, 1.4); } else { door(x - ww * .1, yy, ww * .2, 17, C.plum2); window_(x - ww * .26, yy - 16, 8, 8, C.plum2, true); window_(x + ww * .17, yy - 16, 8, 8, C.plum2, true); }
    curvedRoof(x, yy - h, ww, 13);
    yy -= h + 11; ww *= .84;
  }
  line([[x, yy - 2], [x, yy - 24]], C.ochre, 3); for (const k of [6, 12, 17]) dot(x, yy - k, 4 - k / 8, C.gold, 2);
}
function lantern(x, y, r = 4.2) {
  g.save(); g.globalCompositeOperation = 'screen'; const gr = g.createRadialGradient(x, y, 0, x, y, r * 3.2); gr.addColorStop(0, 'rgba(255,190,90,.6)'); gr.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = gr; g.fillRect(x - r * 4, y - r * 4, r * 8, r * 8); g.restore();
  dot(x, y, r, C.coral, r * 1.12); dot(x - r * .25, y - r * .2, r * .4, C.gold, r * .7);
  line([[x - r * .5, y - r], [x + r * .5, y - r]], C.plum2, 1.6); line([[x - r * .5, y + r], [x + r * .5, y + r]], C.plum2, 1.6); line([[x, y + r], [x, y + r + 4]], C.gold, 1.2);
}
function lanternString(x1, y1, x2, y2, n) {
  for (const [x, y] of [[x1, y1], [x2, y2]]) line([[x, y - 2], [x, y + 30]], C.wood2, 2.6);
  const P = []; for (let i = 0; i <= n + 1; i++) { const t = i / (n + 1); P.push([x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * 12]); }
  line(P, C.plum2, 1);
  for (let i = 1; i <= n; i++) lantern(P[i][0], P[i][1] + 6, 3.8);
}
function blossom(x, y, r) {
  shadow(x, y, r);
  line([[x, y], [x - r * .15, y - r * .7], [x + r * .1, y - r * 1.2]], C.wood2, r * .2); line([[x - r * .1, y - r * .65], [x - r * .65, y - r * 1.25]], C.wood2, r * .11); line([[x, y - r * .9], [x + r * .65, y - r * 1.35]], C.wood2, r * .1);
  for (const [dx, dy, k, c] of [[-.55, -1.45, .55, '#cf7f8c'], [.55, -1.5, .55, '#dc8d92'], [0, -1.85, .68, C.pink], [-.3, -1.6, .42, '#f2b9ac'], [.3, -1.95, .36, '#f6cbbb']]) oval(x + dx * r, y + dy * r, r * k, r * k * .75, c, { irr: .2, pn: 10 });
  for (let i = 0; i < r * 1.6; i++) { const a = R(0, TAU), q = Math.sqrt(rnd()); dot(x + Math.cos(a) * q * r, y - r * 1.65 + Math.sin(a) * q * r * .7, R(1, 1.8), pick([C.cream, '#f8d4c8', '#b9607a'])); }
  for (let i = 0; i < 7; i++) dot(x + R(-1.2, 1.4) * r, y + R(-4, 6), 1.5, C.pink, 1);
}
function bamboo(x, y, h) { for (let i = 0; i < 5; i++) { const px = x + i * 6 + R(-2, 2), hh = h * R(.7, 1.1), lean = R(-4, 4); line([[px, y], [px + lean, y - hh]], pick([C.moss, C.sage]), 2.6); for (let k = 1; k < 5; k++) { const t = k / 5, qx = px + lean * t, qy = y - hh * t; line([[qx - 2, qy], [qx + 2, qy]], C.green2, 1); if (k > 1) { const d = k % 2 ? 1 : -1; flat([[qx, qy], [qx + d * 7, qy - 5], [qx + d * 13, qy - 2], [qx + d * 6, qy - 1]], C.green); } } } }
// ---------- Hearthmoor ----------
function thatch(x, y, w, o = {}) {
  const h = w * .4, rh = w * .52; shadow(x, y, w * .66, w * .13);
  if (rnd() < .6) smoke(x + w * .2, y - h - rh, w / 80);
  rect(x + w * .14, y - h - rh * .95, w * .12, rh * .4, C.rock, {});
  rect(x - w / 2, y - h, w, h, o.wall ?? pick([C.cream, C.cream, '#eed0a8', '#e3b9a0']), { ang: 1.57 });
  for (const k of [-.48, -.22, .2, .46]) line([[x + k * w, y - h], [x + k * w, y]], C.wood2, 2);
  line([[x - w * .48, y - h], [x - w * .22, y]], C.wood2, 1.6); line([[x + w * .46, y - h], [x + w * .2, y]], C.wood2, 1.6);
  door(x - w * .1, y, w * .2, h * .82, C.wood);
  window_(x - w * .4, y - h * .68, w * .12, h * .32, C.wood2, true); window_(x + w * .28, y - h * .68, w * .12, h * .32, C.wood2, true);
  const roof = [[x - w * .64, y - h + 7], [x - w * .5, y - h - rh * .5], [x - w * .3, y - h - rh * .94], [x, y - h - rh], [x + w * .3, y - h - rh * .94], [x + w * .5, y - h - rh * .5], [x + w * .64, y - h + 7]];
  for (let px = x + w * .55; px > x - w * .6; px -= w * .1) roof.push([px, y - h + (rnd() < .5 ? 3 : 7)]);
  const p = paint(roof, C.ochre, { ang: 1.57, tex: .42, edge: 1.4 });
  g.save(); g.clip(p);
  for (let i = 0; i < w * 1.6; i++) { const px = x + R(-.65, .65) * w, py = y - h - R(-.05, 1) * rh; line([[px, py], [px + (px - x) * .07, py + R(4, 9)]], pick([C.gold, C.ochre2, C.cream2]), .9); }
  g.fillStyle = alpha(C.plum, .22); g.fillRect(x + w * .18, y - h - rh, w, rh + 8);
  g.restore();
  line([[x - w * .3, y - h - rh * .92], [x, y - h - rh * .99], [x + w * .3, y - h - rh * .92]], C.ochre2, 4);
  for (let i = -3; i <= 3; i++) line([[x + i * w * .08 - 3, y - h - rh * .86], [x + i * w * .08 + 3, y - h - rh * .76]], C.wood, 1);
}
function stoneTower(x, y, w, h, roofless = true) {
  const p = rect(x - w / 2, y - h, w, h, '#a89d9a', { ang: 0 });
  g.save(); g.clip(p);
  for (let r = 0; r * 6 < h; r++) for (let px = x - w / 2 + (r % 2) * 5; px < x + w / 2; px += 10) if (rnd() < .55) rect(px, y - h + r * 6 + 1, 8, 4, pick(['#8f858c', '#bbb0a4', '#9c8f98']), { tex: 0, edge: .4 });
  g.fillStyle = alpha(C.plum, .3); g.fillRect(x + w * .18, y - h, w, h);
  g.restore();
  rect(x - w / 2 - 3, y - h - 5, w + 6, 6, '#8a7f8a');
  const n = Math.round(w / 11), m = (w + 6) / (n * 2 - 1);
  for (let i = 0; i < n; i++) rect(x - w / 2 - 3 + i * 2 * m, y - h - 13, m, 9, i > n * .6 ? '#8a7f8a' : '#b0a5a0');
}
function keep(x, y) {
  shadow(x, y, 56, 12, .35);
  stoneTower(x, y - 6, 54, 100); stoneTower(x - 40, y, 30, 68); stoneTower(x + 40, y + 2, 28, 58);
  line([[x + 8, y - 119], [x + 8, y - 150]], C.wood2, 2.4); paint([[x + 9, y - 150], [x + 36, y - 146], [x + 29, y - 141], [x + 37, y - 134], [x + 9, y - 136]], C.coral, { edge: .8 });
  for (const [dx, dy] of [[-12, -82], [10, -82], [0, -54], [-40, -48], [40, -36]]) { const wx = x + dx; flat([[wx - 4, y + dy + 10], [wx - 4, y + dy], [wx, y + dy - 5], [wx + 4, y + dy], [wx + 4, y + dy + 10]], C.plum2); flat([[wx - 2.4, y + dy + 8], [wx - 2.4, y + dy + 1], [wx, y + dy - 2], [wx + 2.4, y + dy + 1], [wx + 2.4, y + dy + 8]], C.glow); }
  door(x - 9, y - 5, 18, 27, C.wood2); line([[x - 4, y - 30], [x - 4, y - 6]], C.wood, 1); line([[x + 4, y - 30], [x + 4, y - 6]], C.wood, 1);
}
function sheep(x, y, s = 1, flip) {
  shadow(x, y, 9 * s, 2.6 * s);
  at(x, y, s, () => {
    for (const k of [-6, -2, 3, 6]) line([[k, -6], [k, 0]], C.plum2, 1.8);
    for (const [a, b, r] of [[-5, -10, 5.4], [1, -12, 6], [6, -10, 4.8], [0, -8, 6], [-3, -12, 4.6]]) dot(a, b, r, C.cream);
    dot(3, -8, 4, alpha(C.cream2, .8), 2.6);
    dot(11, -13, 3.6, C.plum2, 3.2); dot(13.4, -11.6, 2, C.plum2); dot(8.6, -15, 2.4, C.plum2, 1.2); dot(12, -14, .7, C.cream); dot(9, -16.4, 2.4, C.cream);
  }, flip);
}
function wattle(pts) {
  for (let s = 0; s < pts.length - 1; s++) {
    const [a, b] = [pts[s], pts[s + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(d / 11));
    for (const [off, ph] of [[-4, 0], [-8, 1], [-11, 0]]) { const P = []; for (let i = 0; i <= n * 2; i++) { const t = i / (n * 2); P.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + off + ((i + ph) % 2 ? 1.4 : -1.4)]); } line(P, off === -8 ? C.ochre2 : C.wood, 2); }
    for (let i = 0; i <= n; i++) { const t = i / n, px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t; line([[px, py], [px, py - 14]], C.wood2, 2.4); }
  }
}
function field(pts, base, row) {
  const p = paint(pts, base, { edge: 2 }), b = bbox(pts);
  g.save(); g.clip(p);
  for (let x = b[0] - b[3], i = 0; x < b[0] + b[2]; x += R(16, 26), i++) if (i % 2) { const w = R(10, 18); paint([[x, b[1] + b[3]], [x + b[3] * .5, b[1]], [x + b[3] * .5 + w, b[1]], [x + w, b[1] + b[3]]], pick([lit(base, .25), mix(base, C.moss, .4), mix(base, C.coral2, .28)]), { edge: .5, tex: .25, ang: -1.1 }); }
  for (let x = b[0] - b[3]; x < b[0] + b[2]; x += 9) { line([[x, b[1] + b[3]], [x + b[3] * .5, b[1]]], alpha(row, .75), 2.6, [R(8, 14), R(1, 3)]); for (let t = R(0, .1); t < 1; t += .09) dot(x + 4 + b[3] * .5 * t, b[1] + b[3] * (1 - t), 1.3, lit(base, .4)); }
  g.restore();
}
function haystack(x, y, r) { shadow(x, y, r); const p = paint(spline([[x - r, y], [x - r * .85, y - r], [x, y - r * 1.7], [x + r * .85, y - r], [x + r, y], [x, y + 3]]), C.gold, { ang: 1.57, tex: .5 }); g.save(); g.clip(p); for (let i = 0; i < r * 3; i++) { const px = x + R(-r, r), py = y - R(0, r * 1.6); line([[px, py], [px + (px - x) * .2, py + 6]], C.ochre2, .9); } g.restore(); line([[x, y - r * 1.7], [x, y - r * 2.1]], C.wood2, 2); }
function well(x, y) { shadow(x, y, 12); rect(x - 10, y - 9, 20, 9, '#a89d9a'); dot(x, y - 9, 10, C.plum2, 3); line([[x - 9, y - 9], [x - 9, y - 26]], C.wood2, 2); line([[x + 9, y - 9], [x + 9, y - 26]], C.wood2, 2); paint([[x - 15, y - 23], [x, y - 36], [x + 15, y - 23]], C.coral2); line([[x, y - 26], [x, y - 15]], C.wood2, 1); rect(x - 3, y - 17, 6, 6, C.wood); }
// ---------- Palm Oasis ----------
function mudHouse(x, y, w, h, o = {}) {
  const wall = o.c ?? pick(['#f0d3a0', '#e8c08a', '#f4dfb4', '#dfae7c']);
  shadow(x, y, w * .68, w * .14, .34);
  const box = (bx, by, bw, bh) => {
    paint([[bx - bw / 2 - 2, by], [bx - bw / 2 + 1, by - bh], [bx + bw / 2 - 1, by - bh], [bx + bw / 2 + 2, by]], wall, { ang: 1.57, edge: 1 });
    rect(bx + bw * .2, by - bh, bw * .3, bh, mix(wall, C.plum, .24), { ang: 1.57, edge: .5 });
    rect(bx - bw / 2 - 1, by - bh - 5, bw + 2, 6, lit(wall, .4), { edge: .8 });
    for (const s of [-1, 1]) paint(spline([[bx + s * bw / 2 - 4, by - bh - 4], [bx + s * bw / 2 - 2, by - bh - 9], [bx + s * bw / 2 + 2, by - bh - 9], [bx + s * bw / 2 + 4, by - bh - 4]], true, 4), lit(wall, .4), { edge: .4, tex: 0 });
    if (o.dome) { paint(spline([[bx - bw * .26, by - bh - 3], [bx - bw * .2, by - bh - 14], [bx, by - bh - 20], [bx + bw * .2, by - bh - 14], [bx + bw * .26, by - bh - 3]], true, 6), '#efe3c6', { edge: .6 }); line([[bx, by - bh - 20], [bx, by - bh - 26]], C.ochre2, 1.8); dot(bx + bw * .1, by - bh - 9, bw * .07, alpha(C.plum, .25), bw * .12); }
    for (let px = bx - bw / 2 + 6; px < bx + bw / 2 - 3; px += 9) { dot(px, by - bh + 6, 1.8, C.wood2); line([[px, by - bh + 6], [px + 3, by - bh + 11]], alpha(C.plum, .4), 1.4); }
  };
  const s = o.side ?? (rnd() < .5 ? -1 : 1), e = x + s * w / 2, sd = w * .32;
  const wing = (ex, ey, eh, dd) => { paint([[ex, ey], [ex, ey - eh], [ex + s * dd, ey - eh - dd * .4], [ex + s * dd, ey - dd * .4]], mix(wall, C.plum, s > 0 ? .34 : .16), { ang: 1.57, edge: .6 }); line([[ex, ey - eh - 3], [ex + s * (dd + 1), ey - eh - dd * .4 - 3]], lit(wall, .4), 5); flat([[ex + s * dd * .35, ey - eh * .45], [ex + s * dd * .35, ey - eh * .68], [ex + s * dd * .65, ey - eh * .72], [ex + s * dd * .65, ey - eh * .49]], C.wood2); };
  if (o.up) box(x + w * o.up, y - h + 2, w * .52, h * .62);
  wing(e, y, h, sd);
  box(x, y, w, h);
  door(x - w * .08 + (o.dx ?? 0), y, w * .2, h * .6, pick([C.teal2, C.coral2, C.wood2]));
  for (const k of [-.32, .24]) { const wx = x + k * w; flat([[wx - 3.4, y - h * .35], [wx - 3.4, y - h * .62], [wx, y - h * .72], [wx + 3.4, y - h * .62], [wx + 3.4, y - h * .35]], C.wood2); g.fillStyle = C.glow; g.fillRect(wx - 1.6, y - h * .58, 3.2, h * .18); }
  if (o.awn) { const ax = x + w * .26; paint([[ax - 9, y - h * .5], [ax + 13, y - h * .5], [ax + 18, y - h * .28], [ax - 5, y - h * .28]], C.coral, { edge: .7 }); for (const k of [0, 7, 14]) line([[ax - 6 + k, y - h * .49], [ax - 2 + k, y - h * .29]], C.cream, 2.4); line([[ax - 4, y - h * .28], [ax - 4, y]], C.wood2, 1.4); line([[ax + 17, y - h * .28], [ax + 17, y]], C.wood2, 1.4); }
}
function pot(x, y, s = 1) { shadow(x, y, 5 * s, 2); at(x, y, s, () => { shape('M-3 -11 L3 -11 L2 -9 Q8 -5 3 0 L-3 0 Q-8 -5 -2 -9Z', C.coral2, [-7, -12, 14, 12], { n: 6 }); }); }
function palm(x, y, h, lean = 0) {
  shadow(x, y, h * .24);
  const tx = x + lean, ty = y - h;
  const tr = []; for (let i = 0; i <= 10; i++) { const t = i / 10; tr.push([x + lean * t * t, y - h * t]); }
  for (let i = 0; i < 10; i++) line([tr[i], tr[i + 1]], i % 2 ? C.wood : C.ochre2, h * .085 * (1 - i * .045));
  const L = h * .5;
  for (const [a, k, c] of [[-2.75, 1, C.green], [-.4, 1, C.green], [-2.1, .85, C.moss], [-1.05, .85, C.moss], [2.85, .78, C.green2], [.35, .8, C.green2], [-1.6, .66, C.sage]]) {
    const ex = tx + Math.cos(a) * L * k, ey = ty + Math.sin(a) * L * k * .7 + L * .28 * k, mx = tx + Math.cos(a) * L * k * .55, my = ty + Math.sin(a) * L * k * .75 - L * .14;
    const top = [], bot = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10, px = (1 - t) * (1 - t) * tx + 2 * t * (1 - t) * mx + t * t * ex, py = (1 - t) * (1 - t) * ty + 2 * t * (1 - t) * my + t * t * ey, wd = Math.sin(Math.PI * Math.min(.96, t + .06)) * L * .15; top.push([px, py - wd * .25]); bot.push([px + (i % 2 ? 0 : -Math.cos(a) * 4), py + (i % 2 ? wd : wd * .25)]); }
    paint([...top, ...bot.reverse()], c, { edge: .6, tex: .25, ang: a });
    line(top, lit(c, .3), 1);
  }
  for (const [dx, dy] of [[-3, 4], [3, 5], [0, 7]]) dot(tx + dx, ty + dy, h * .035, C.coral2);
}
function camel(x, y, s, flip, rug = C.coral) {
  shadow(x, y, 26 * s, 6 * s, .34);
  at(x, y, s, () => {
    // far legs
    for (const d of ['M-20 -30 L-23 -15 L-20 0 L-16 0 L-18 -15 L-13 -30Z', 'M12 -30 L11 -15 L14 0 L18 0 L16 -15 L19 -30Z']) shape(d, '#8d5a3a', [-25, -32, 46, 34], { n: 8 });
    shape('M-25 -34 C-28 -44 -18 -48 -13 -46 C-10 -61 4 -62 8 -46 C13 -43 17 -42 20 -46 C24 -53 22 -64 27 -67 C29 -70 30 -71 32 -67 C38 -67 44 -64 44 -60 C43 -57 37 -58 34 -57 C31 -52 32 -38 22 -31 C10 -26 -12 -26 -25 -34Z', '#bd7f48', [-28, -72, 74, 48], { n: 60 });
    shape('M-24 -30 L-28 -16 L-28 0 L-23 0 L-23 -15 L-15 -30Z', '#bd7f48', [-30, -32, 18, 34], { n: 8 }); shape('M9 -30 L6 -16 L5 0 L10 0 L11 -15 L18 -30Z', '#bd7f48', [4, -32, 16, 34], { n: 8 });
    shape('M-11 -49 C-6 -56 2 -56 7 -47 L8 -35 L-12 -35Z', rug, [-12, -56, 22, 22], { n: 10 });
    line([[-12, -38], [8, -38]], C.gold, 2.4); for (let i = -10; i < 8; i += 4) line([[i, -35], [i, -31]], C.cream, 1.2);
    line([[-25, -38], [-30, -30], [-29, -22]], '#8d5a3a', 2); dot(36, -63, 1, C.plum2); line([[29, -67], [28, -72]], '#8d5a3a', 2.4); line([[34, -59], [20, -40]], C.wood2, .9);
  }, flip);
}
// ---------- Porchlight Bay ----------
function pier(x1, y1, x2, y2, w = 13) {
  for (let t = 0; t <= 1.001; t += .25) { const x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t; line([[x, y + 4], [x, y + 15]], C.wood2, 3.6); line([[x - 4, y + 16], [x + 4, y + 16]], alpha(C.cream, .7), 1.4); }
  line([[x1, y1 + 3], [x2, y2 + 3]], C.wood2, w); line([[x1, y1], [x2, y2]], '#b98255', w);
  line([[x1, y1], [x2, y2]], alpha(C.wood2, .75), w, [1.2, 7]);
  dot(x2 - 3, y2 - 9, 2.4, C.glow); line([[x2 - 3, y2 - 7], [x2 - 3, y2]], C.wood2, 1.6);
}
function sailboat(x, y, s, flip, hull = C.coral) {
  at(x, y, s, () => {
    line([[-30, 8], [-8, 10]], alpha(C.cream, .75), 2.4); line([[6, 11], [34, 8]], alpha(C.cream, .75), 2.4);
    line([[0, -4], [0, -58]], C.wood2, 2.2);
    shape('M2 -56 C20 -38 26 -24 27 -10 Q14 -13 2 -10Z', C.cream, [0, -58, 28, 50], { ang: 1.2 });
    shape('M-3 -48 C-14 -34 -20 -22 -25 -9 Q-14 -12 -3 -10Z', C.cream2, [-26, -50, 24, 42], { ang: 2 });
    line([[8, -36], [15, -35]], C.coral, 3); line([[3, -24], [22, -22]], C.coral, 3);
    paint([[0, -58], [12, -55], [0, -51]], C.coral, { edge: .4, tex: 0 });
    shape('M-30 -6 L30 -6 Q26 6 16 8 L-18 8 Q-26 4 -30 -6Z', hull, [-31, -8, 62, 18], { ang: 0 });
    line([[-28, -3], [27, -3]], C.cream, 1.8);
  }, flip);
}
function lighthouse(x, y, h) {
  const w = h * .3;
  for (const [dx, dy, r] of [[-22, 2, 13], [20, 4, 15], [0, 10, 18], [-8, -2, 14], [34, 10, 8]]) oval(x + dx, y + dy, r * 1.25, r * .7, pick([C.rock, C.rock2, '#9d93a0']), { irr: .2 });
  g.save(); g.globalCompositeOperation = 'screen';
  for (const [ex, ey] of [[-150, -40], [125, -44]]) { const gr = g.createLinearGradient(x, y - h * .9, x + ex, y - h * .9 + ey); gr.addColorStop(0, 'rgba(255,214,120,.75)'); gr.addColorStop(1, 'rgba(255,214,120,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x, y - h * .9); g.lineTo(x + ex, y - h * .9 + ey - 18); g.lineTo(x + ex, y - h * .9 + ey + 26); g.fill(); }
  g.restore();
  const bw = t => w * (1 - t * .38) / 2;
  for (let i = 0; i < 5; i++) { const t0 = i * .156, t1 = t0 + .156; paint([[x - bw(t0), y - h * t0], [x - bw(t1), y - h * t1], [x + bw(t1), y - h * t1], [x + bw(t0), y - h * t0]], i % 2 ? C.cream : C.coral, { ang: 0, edge: .6 }); paint([[x + bw(t0) * .3, y - h * t0], [x + bw(t1) * .3, y - h * t1], [x + bw(t1), y - h * t1], [x + bw(t0), y - h * t0]], alpha(C.plum, .28), { tex: 0, edge: 0 }); }
  door(x - 5, y, 10, 17, C.teal2); window_(x - 3, y - h * .42, 6, 8); window_(x - 2.6, y - h * .65, 5, 7);
  const ty = y - h * .78;
  rect(x - w * .44, ty - 4, w * .88, 5, C.navy); for (let px = x - w * .42; px <= x + w * .42; px += 7) line([[px, ty - 3], [px, ty - 11]], C.navy, 1.2); line([[x - w * .44, ty - 11], [x + w * .44, ty - 11]], C.navy, 1.6);
  rect(x - w * .25, ty - 22, w * .5, 18, C.glow, { tex: .3 }); for (const k of [-.25, 0, .22]) rect(x + k * w, ty - 22, 2, 18, C.navy, { tex: 0 });
  paint([[x - w * .38, ty - 22], [x - w * .2, ty - 33], [x, ty - 39], [x + w * .2, ty - 33], [x + w * .38, ty - 22]], C.coral2); line([[x, ty - 39], [x, ty - 47]], C.navy, 1.6); dot(x, ty - 48, 2.2, C.gold);
}
function gull(x, y, s) { line([[x - 9 * s, y - 2 * s], [x - 4 * s, y - 5 * s], [x, y], [x + 4 * s, y - 5 * s], [x + 9 * s, y - 2 * s]], C.cream, 2 * s); dot(x, y + .5, 2 * s, C.cream, 1.4 * s); }
// ---------- Kelp Hollow ----------
function tube(pts) {
  const P = spline(pts, false, 10);
  line(P, C.teal2, 10); line(P, '#8cc7bd', 7); line(P.map(([x, y]) => [x, y - 3]), alpha(C.cream, .8), 2.4);
  for (let i = 5; i < P.length - 2; i += 6) { const [a, b] = [P[i - 1], P[i + 1]], an = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2; line([[P[i][0] - Math.cos(an) * 5, P[i][1] - Math.sin(an) * 5], [P[i][0] + Math.cos(an) * 5, P[i][1] + Math.sin(an) * 5]], C.ochre, 2); }
}
function bubble(x, y, r, roof = C.coral, o) {
  oval(x, y + r * .78, r * .95, r * .28, C.plum, {});
  const gr = g.createRadialGradient(x - r * .3, y - r * .4, r * .1, x, y, r); gr.addColorStop(0, 'rgba(236,246,214,.9)'); gr.addColorStop(.7, 'rgba(150,212,196,.62)'); gr.addColorStop(1, 'rgba(120,190,190,.9)');
  dot(x, y, r, gr);
  // the little home inside
  g.save(); g.beginPath(); g.arc(x, y, r - 2, 0, TAU); g.clip();
  rect(x - r, y + r * .5, r * 2, r, C.sage);
  const w = r * .9, h = r * .48, by = y + r * .55;
  if (o === 'garden') { rect(x - 3, by - r * .7, 6, r * .7, C.wood); for (const [a, b, k, c] of [[-.25, -.8, .3, C.moss], [.25, -.82, .3, C.green], [0, -1.05, .36, C.sage]]) oval(x + a * r, by + b * r, r * k, r * k * .8, c, { irr: .15 }); flowers(x - r * .6, by - 8, r * 1.2, 8, [C.coral, C.cream, C.gold], 24); person(x - r * .4, by + 4, C.coral); person(x + r * .42, by + 3, C.gold); bush(x + r * .68, by, r * .15); }
  else if (o === 'tower') { rect(x - r * .22, by - r * 1.05, r * .44, r * 1.05, C.cream, { ang: 1.57 }); paint([[x - r * .3, by - r * 1.02], [x, by - r * 1.45], [x + r * .3, by - r * 1.02]], roof, {}); window_(x - r * .08, by - r * .9, r * .16, r * .2, C.wood, true); window_(x - r * .08, by - r * .58, r * .16, r * .2, C.wood, true); door(x - r * .1, by, r * .2, r * .3, C.teal2); cottage(x - r * .45, by, r * .42, { wall: C.gold, roof: C.plum }); bush(x + r * .5, by + 1, r * .18); }
  else if (o === 'pair') { cottage(x - r * .34, by - 2, r * .56, { wall: C.pink, roof }); cottage(x + r * .36, by + 3, r * .52, { wall: C.tealL, roof: C.coral2 }); bush(x, by + 5, r * .14); }
  else {
  rect(x - w / 2, by - h, w, h, C.cream, { ang: 1.57 });
  paint([[x - w * .66, by - h + 1], [x - w * .3, by - h - r * .42], [x, by - h - r * .55], [x + w * .3, by - h - r * .42], [x + w * .66, by - h + 1]], roof, {});
  for (let i = -2; i <= 2; i++) line([[x + i * w * .14, by - h - r * .38], [x + i * w * .24, by - h - 2]], dim(roof, .3), 1.2);
  door(x - w * .11, by, w * .22, h * .75, C.teal2); window_(x - w * .38, by - h * .7, w * .18, h * .38, C.wood, true); window_(x + w * .2, by - h * .7, w * .18, h * .38, C.wood, true);
  bush(x - r * .62, by + 2, r * .17, C.moss); bush(x + r * .65, by + 1, r * .2, C.green);
  }
  g.restore();
  g.strokeStyle = alpha(C.cream, .95); g.lineWidth = 2.6; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
  g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r * .8, 3.5, 4.35); g.stroke(); dot(x + r * .55, y - r * .42, 2.6, C.cream);
  paint(spline([[x - r * .72, y + r * .72], [x, y + r * .93], [x + r * .72, y + r * .72], [x + r * .6, y + r], [x, y + r * 1.14], [x - r * .6, y + r]], true, 5), C.ochre2, {});
  for (const k of [-.4, 0, .4]) dot(x + k * r, y + r * .99, 2.2, C.glow);
}
function kelp(x, y, h, c = C.green) {
  const P = [], ph = R(0, TAU); for (let i = 0; i <= 12; i++) { const t = i / 12; P.push([x + Math.sin(t * 5 + ph) * 6 * t + t * R(3, 8), y - h * t]); }
  line(P, dim(c, .1), 3);
  for (let i = 1; i < 12; i++) { const [px, py] = P[i], d = i % 2 ? 1 : -1, l = 15 - i * .6; paint(spline([[px, py], [px + d * l * .5, py - l * .7], [px + d * l, py - l * .9], [px + d * l * .7, py - l * .2]], true, 4), i % 3 ? c : lit(c, .25), { edge: .5, tex: 0 }); }
}
function coral(x, y, s, c) {
  const br = (px, py, a, l, w, d) => { const ex = px + Math.cos(a) * l, ey = py + Math.sin(a) * l; line([[px, py], [ex, ey]], c, w); if (d > 0) { br(ex, ey, a - R(.35, .7), l * .75, w * .7, d - 1); br(ex, ey, a + R(.35, .7), l * .75, w * .7, d - 1); } else dot(ex, ey, w * .8, lit(c, .35)); };
  br(x, y, -1.57, 10 * s, 5 * s, 2);
}
function brain(x, y, r, c) { oval(x, y - r * .4, r, r * .65, c, {}); for (let i = 0; i < 5; i++) { const px = x - r * .7 + i * r * .33; line([[px, y - r * .1], [px + 4, y - r * .45], [px - 1, y - r * .7], [px + 3, y - r * .9 + Math.abs(i - 2) * 3]], alpha(C.plum2, .55), 1.3); } }
function fish(x, y, s, c, flip) {
  at(x, y, s, () => {
    shape('M-7 0 L-15 -7 Q-12 0 -15 7Z', c, [-16, -8, 10, 16], { n: 3 });
    shape('M-9 0 Q-2 -9 8 -5 Q13 -2 14 0 Q10 6 2 7 Q-5 6 -9 0Z', c, [-10, -9, 24, 17], { n: 8, len: 5, w: 2 });
    line([[0, -6], [-2, 0], [0, 6]], C.cream, 2); dot(8, -1.6, 1.8, C.cream); dot(8.4, -1.6, 1, C.navy2); line([[1, 2], [-3, 5]], dim(c, .3), 1.6);
  }, flip);
}
function turtle(x, y, s, flip) {
  at(x, y, s, () => {
    shape('M10 -4 Q22 -22 34 -20 Q28 -10 18 2Z', C.sage, [8, -22, 28, 26]); shape('M8 6 Q16 20 28 24 Q18 26 2 10Z', C.sage, [0, 4, 30, 24]);
    shape('M-16 -6 Q-28 -16 -34 -12 Q-28 -6 -20 0Z', C.sage, [-36, -18, 20, 20]); shape('M-16 8 Q-26 14 -28 20 Q-18 18 -10 11Z', C.sage, [-30, 6, 22, 16]);
    shape('M20 -2 C26 -12 40 -10 42 -2 C41 6 28 8 20 5Z', C.sage, [20, -12, 24, 20]);
    shape('M-24 0 C-20 -18 14 -20 23 0 C14 18 -18 18 -24 0Z', C.green, [-24, -19, 48, 38], { n: 30 });
    for (const [a, b] of [[-11, -5], [2, -7], [13, -1], [-10, 7], [3, 6], [-1, 0]]) { dot(a, b, 5.4, C.ochre2, 4.6); dot(a - .6, b - .8, 3.4, C.ochre, 2.8); }
    dot(36, -3, 1.6, C.navy2); line([[35, 3], [41, 1]], C.green2, 1); line([[-23, 1], [-29, 2]], C.sage, 3);
  }, flip);
}
// ---------- Wildwood ----------
function giantTree(x, y, s, tone = C.green) {
  shadow(x, y, 56 * s, 13 * s, .4);
  at(x, y, s, () => {
    shape('M-34 3 Q-18 -4 -15 -22 Q-11 -55 -18 -84 L-40 -108 L-30 -112 L-10 -94 L-7 -122 L7 -122 L8 -96 L30 -116 L40 -110 L17 -82 Q10 -52 15 -24 Q19 -5 36 3 Q22 2 12 -3 Q10 4 3 7 Q0 0 -4 -2 Q-12 6 -20 3 Q-22 -1 -34 3Z', C.wood, [-40, -122, 80, 130], { ang: 1.57, n: 90, len: 14 });
    for (const k of [-9, -3, 5, 10]) line([[k, -10], [k - 3, -40], [k + 1, -70], [k - 2, -86]], alpha(C.wood2, .8), 1.8);
    // branches that show between the leaf masses
    for (const br of [[[-12, -92], [-30, -100], [-52, -100]], [[10, -94], [30, -100], [54, -102]], [[0, -110], [-6, -128], [-22, -138]]]) line(br, C.wood2, 4);
    for (const [dx, dy, rx, ry, c] of [[-52, -106, 28, 20, -.24], [52, -108, 28, 20, -.28], [-22, -110, 28, 22, -.2], [22, -108, 29, 22, -.24], [0, -118, 30, 24, -.14], [-22, -128, 28, 20, -.16], [24, -126, 30, 22, -.18], [-42, -136, 30, 23, -.05], [42, -138, 29, 22, -.08], [0, -146, 34, 26, -.02], [-22, -162, 27, 21, .06], [22, -165, 28, 21, .03], [-2, -178, 24, 18, .13], [-56, -124, 18, 14, .04]]) {
      const col = c < 0 ? dim(tone, -c) : lit(tone, c + .04);
      const dy2 = dy + 17;
      oval(dx, dy2, rx, ry, col, { irr: .16, pn: 14, edge: 2.4, tex: .15 });
      for (let i = 0; i < 46; i++) { const a = R(0, TAU), q = R(.3, 1.02), px = dx + Math.cos(a) * rx * q, py = dy2 + Math.sin(a) * ry * q, up = Math.sin(a) < 0; flat([[px - 4, py + 1], [px, py - 2.6], [px + 4.5, py - .5], [px, py + 2]], alpha(up ? lit(col, R(.14, .4)) : dim(col, R(.1, .25)), .9)); }
    }
    for (let i = 0; i < 40; i++) { const px = R(-30, 30), py = R(-96, -78) - Math.abs(px) * .15; flat([[px - 4, py], [px, py - 3], [px + 4.5, py], [px, py + 3]], dim(tone, R(0, .25))); }
    // low limbs with their own leaf clumps tie crown and trunk together
    const side = rnd() < .5 ? 1 : -1;
    for (const [bx, by, k] of [[side * 40, -62, 1], [-side * 34, -74, .8]]) {
      line([[0, by + 22], [bx * .5, by + 8], [bx, by]], C.wood2, 4.5);
      oval(bx, by - 4, 19 * k, 13 * k, dim(tone, .12), { irr: .18, pn: 12, tex: .1 }); oval(bx - 4 * k, by - 9 * k, 12 * k, 8 * k, lit(tone, .08), { irr: .2, pn: 10, tex: .1 });
      for (let i = 0; i < 12; i++) { const px = bx + R(-15, 15) * k, py = by - 6 + R(-9, 7) * k; flat([[px - 3.5, py], [px, py - 2.4], [px + 4, py], [px, py + 2]], alpha(lit(tone, R(.1, .35)), .9)); }
    }
    for (const k of [-24, -10, 16, 28]) line([[k, 1], [k * 1.35, 5]], C.wood2, 2.5);
  });
}
function deer(x, y, s, flip, antler = true) {
  shadow(x, y, 20 * s, 4.5 * s);
  at(x, y, s, () => {
    const c = '#b9683c', d = '#8a4a34';
    line([[-15, -24], [-18, -12], [-16, 0]], d, 3); line([[10, -24], [12, -12], [11, 0]], d, 3);
    shape('M-22 -31 C-20 -40 -4 -36 8 -37 C12 -40 14 -50 18 -56 C18 -60 22 -62 25 -60 L34 -55 Q35 -51 30 -51 L25 -50 C23 -42 22 -34 17 -27 C10 -19 -4 -23 -12 -22 C-20 -21 -24 -25 -22 -31Z', c, [-24, -62, 60, 42], { n: 45 });
    line([[-18, -26], [-24, -13], [-21, 0]], c, 3.6); line([[13, -26], [17, -13], [18, 0]], c, 3.6);
    for (const k of [[-21, 0], [18, 0], [-16, 0], [11, 0]]) dot(k[0] + .6, k[1] - 1, 2.2, C.plum2, 1.6);
    shape('M-21 -33 Q-28 -36 -26 -28 Q-22 -27 -20 -28Z', C.cream, [-28, -37, 10, 10], { n: 3 });
    shape('M9 -26 Q16 -30 18 -36 Q19 -28 13 -23Z', C.cream2, [8, -36, 12, 14], { n: 3 });
    for (const [a, b] of [[-12, -31], [-6, -33], [-1, -30], [-8, -28]]) dot(a, b, 1.2, C.cream);
    shape('M19 -57 Q11 -66 10 -62 Q12 -56 19 -54Z', d, [9, -67, 12, 13], { n: 3 });
    dot(26, -56, 1.4, C.navy2); dot(34, -53.5, 1.8, C.plum2);
    if (antler) { line([[21, -60], [17, -70], [20, -80]], C.cream2, 2.4); line([[18, -69], [11, -74]], C.cream2, 2); line([[19, -75], [26, -79]], C.cream2, 1.8); line([[24, -60], [27, -68], [33, -74]], C.cream2, 2); line([[27, -68], [34, -68]], C.cream2, 1.6); }
  }, flip);
}
function fox(x, y, s, flip) {
  shadow(x, y, 20 * s, 4 * s);
  at(x, y, s, () => {
    const c = '#d8603a';
    shape('M-14 -12 C-24 -22 -40 -22 -48 -8 C-44 2 -28 2 -12 -4Z', c, [-48, -20, 38, 22], { ang: -.3 });
    shape('M-48 -8 C-45 -14 -40 -17 -36 -17 L-38 -12 L-34 -11 L-37 -6 L-33 -3 C-39 0 -46 -1 -48 -8Z', C.cream, [-48, -18, 16, 18], { n: 4 });
    line([[-8, -10], [-10, 0]], C.plum2, 3.4); line([[10, -12], [9, 0]], C.plum2, 3.4);
    shape('M-17 -12 C-17 -26 0 -24 9 -24 C12 -30 13 -34 14 -36 L13 -46 L21 -39 L25 -39 L30 -47 L31 -36 Q34 -32 42 -27 Q34 -22 26 -23 C23 -12 15 -6 4 -8 C-6 -10 -12 -4 -17 -12Z', c, [-18, -48, 62, 44], { n: 40 });
    shape('M42 -27 Q34 -22 26 -23 C22 -13 16 -8 11 -10 C15 -17 20 -23 25 -29 Q32 -28 42 -27Z', C.cream, [10, -30, 34, 22], { n: 6 });
    line([[-13, -10], [-16, 0]], '#8d3b30', 3.6); line([[14, -10], [16, 0]], '#8d3b30', 3.6);
    dot(27, -32, 1.5, C.navy2); dot(42, -27, 2, C.navy2);
  }, flip);
}
function bear(x, y, s, flip) {
  shadow(x, y, 32 * s, 6 * s, .34);
  at(x, y, s, () => {
    const c = '#7a4a38', d = '#553133';
    shape('M-24 -26 C-28 -14 -20 -10 -24 -1 L-10 0 C-8 -8 -8 -16 -6 -22Z', d, [-28, -28, 24, 30], { n: 8 });
    shape('M14 -26 C13 -16 12 -8 14 0 L27 0 C26 -3 24 -3 23 -5 C24 -14 26 -20 24 -26Z', d, [10, -28, 20, 30], { n: 8 });
    shape('M-36 -22 C-42 -40 -28 -53 -12 -50 C-2 -49 4 -52 12 -54 C22 -56 28 -48 32 -44 C32 -52 40 -52 40 -45 C45 -45 49 -40 50 -36 C55 -34 61 -32 61 -28 C60 -23 52 -23 46 -23 C40 -18 32 -18 28 -14 C18 -8 -4 -14 -14 -13 C-26 -10 -33 -14 -36 -22Z', c, [-42, -58, 106, 50], { n: 110, len: 8, ang: .4 });
    shape('M-33 -24 C-38 -12 -30 -8 -34 0 L-18 0 C-17 -3 -20 -4 -20 -6 C-19 -12 -14 -16 -12 -22Z', c, [-38, -26, 28, 28], { n: 10 });
    shape('M2 -24 C3 -14 2 -8 3 0 L18 0 C17 -3 14 -3 14 -6 C16 -12 18 -18 18 -24Z', c, [0, -26, 20, 28], { n: 10 });
    for (const k of [[-24, 0], [11, 0]]) for (let i = 0; i < 3; i++) line([[k[0] + i * 3, -1.6], [k[0] + i * 3 + 2, 0]], C.cream2, 1);
    shape('M47 -35 C55 -33 61 -31 61 -28 C60 -23 52 -23 46 -24 C44 -28 44 -32 47 -35Z', '#c09068', [42, -38, 22, 16], { n: 4 });
    dot(60, -29, 2.6, C.navy2, 2.1); dot(46.5, -37.5, 1.5, C.navy2); dot(35.5, -47.5, 2.2, '#b98560'); line([[50, -25], [57, -25]], d, 1);
    line(spline([[-30, -44], [-18, -49], [-4, -47], [12, -52], [22, -51]], false), alpha('#c08a60', .8), 2);
    shape('M-35 -34 Q-44 -34 -40 -27 L-35 -27Z', d, [-44, -35, 10, 9], { n: 2 });
  }, flip);
}
function owl(x, y, s) {
  at(x, y, s, () => {
    line([[-20, 2], [20, -1]], C.wood2, 5);
    shape('M-12 -2 C-17 -16 -15 -28 -13 -30 L-13 -40 L-6 -34 Q0 -36 6 -34 L13 -40 L13 -30 C16 -26 17 -14 12 -2 Q0 4 -12 -2Z', '#a4714a', [-18, -42, 36, 46]);
    shape('M-12 -20 Q-18 -8 -9 1 Q-7 -10 -12 -20Z', C.wood2, [-18, -20, 14, 22], { n: 3 }); shape('M12 -20 Q18 -8 9 1 Q7 -10 12 -20Z', C.wood2, [4, -20, 14, 22], { n: 3 });
    shape('M-8 -16 Q0 -20 8 -16 Q9 -4 0 -1 Q-9 -4 -8 -16Z', C.cream2, [-10, -20, 20, 20], { n: 6 });
    for (const [a, b] of [[-4, -12], [3, -12], [-1, -7], [5, -7], [-5, -6]]) line([[a - 1.5, b], [a, b + 2], [a + 1.5, b]], C.wood, 1);
    for (const k of [-5.6, 5.6]) { dot(k, -27, 6, C.cream); dot(k, -27, 3.6, C.gold); dot(k, -27, 2, C.navy2); dot(k - .8, -27.8, .7, C.cream); }
    flat([[-2.4, -23], [2.4, -23], [0, -18]], C.ochre2);
    for (const k of [-5, 5]) line([[k, -1], [k, 3]], C.ochre, 2.6);
  });
}
function rabbit(x, y, s, flip) { shadow(x, y, 9 * s, 2.4 * s); at(x, y, s, () => { shape('M-10 -2 C-13 -12 -2 -15 3 -11 C4 -16 7 -17 10 -16 C16 -14 15 -8 10 -7 C9 -3 8 0 4 0 L-6 0Z', C.cream2, [-13, -18, 30, 20], { n: 10, len: 5, w: 2 }); shape('M5 -14 C0 -22 1 -29 4 -28 C7 -26 8 -20 8 -15Z', C.cream2, [0, -29, 10, 16], { n: 2 }); shape('M8 -15 C7 -23 11 -28 13 -26 C14 -22 12 -18 11 -15Z', '#d9bd92', [6, -29, 10, 16], { n: 2 }); dot(-11, -6, 3, C.cream); dot(11, -12, 1.1, C.navy2); }, flip); }
function mushroom(x, y, s) { shadow(x, y, 6 * s, 2); rect(x - 2 * s, y - 8 * s, 4 * s, 8 * s, C.cream, { tex: 0 }); paint(spline([[x - 8 * s, y - 7 * s], [x - 5 * s, y - 13 * s], [x, y - 15 * s], [x + 5 * s, y - 13 * s], [x + 8 * s, y - 7 * s], [x, y - 8 * s]], true, 4), C.coral, { edge: .4, tex: 0 }); for (const [a, b] of [[-3, -10], [2, -12], [4, -9]]) dot(x + a * s, y + b * s, 1.1 * s, C.cream); }
function fern(x, y, s, c = C.sage) { for (let k = -3; k <= 3; k++) { const ex = x + k * 7 * s, ey = y - (16 - Math.abs(k) * 3) * s, P = [[x, y], [x + k * 2.6 * s, ey - 3], [ex, ey + 4]]; const q = spline(P, false, 7); line(q, dim(c, .15), 1.4); for (let i = 2; i < q.length; i += 2) { line([q[i], [q[i][0] - 4 * s, q[i][1] - 1]], c, 1.5); line([q[i], [q[i][0] + 4 * s, q[i][1] - 1]], c, 1.5); } } }

function paddyHill(cx, cy, rx, h) {
  shadow(cx, cy + 6, rx, rx * .2, .22);
  const hill = spline([[cx - rx, cy + 4], [cx - rx * .72, cy - h * .45], [cx - rx * .3, cy - h * .92], [cx + rx * .08, cy - h], [cx + rx * .45, cy - h * .72], [cx + rx * .8, cy - h * .35], [cx + rx, cy + 4], [cx + rx * .4, cy + 16], [cx - rx * .4, cy + 15]], true, 8);
  const p = paint(hill, C.moss, { edge: 1.4 });
  g.save(); g.clip(p);
  const cols = ['#a9bd68', C.tealL, '#8aac62', '#c3c372', '#7fbcae', '#9db465'];
  for (let i = 0; i < 7; i++) {
    const y = cy - h * .78 + i * h * .15, amp = R(5, 11), ph = R(0, TAU);
    const top = []; for (let k = 0; k <= 16; k++) { const t = k / 16, x = cx - rx + 2 * rx * t; top.push([x, y - Math.sin(t * Math.PI) * amp + Math.sin(t * 7 + ph) * 3 + 6]); }
    const bot = top.map(([x, yy]) => [x, yy + h * .15 - 4]).reverse();
    paint([...top, ...bot], cols[i % cols.length], { edge: .8, tex: .2 });
    line(top, C.cream2, 2.2); line(top.map(([x, yy]) => [x, yy - 2.5]), C.green, 2.4);
    for (let k = 1; k < 16; k += 1) for (let j = 0; j < 2; j++) { const [x, yy] = top[k]; line([[x + j * 6, yy + 5 + j * 5], [x + j * 6 + 1, yy + 1 + j * 5]], alpha(C.green, .75), 1.3); }
  }
  g.fillStyle = alpha(C.plum, .18); g.fill(poly([[cx + rx * .25, cy - h], [cx + rx * 1.1, cy - h], [cx + rx * 1.1, cy + 20], [cx + rx * .1, cy + 20]]));
  g.restore();
  for (const [dx, dy, r] of [[-.1, -1, 9], [.06, -1.02, 11], [.22, -.93, 8]]) roundTree(cx + dx * rx, cy + dy * h + 8, r, C.green);
}

function garden(x, y, w, h) { paint(rough([[x + 4, y], [x + w, y], [x + w - 4, y + h], [x, y + h]], 1), '#a8784c', { edge: 1.4 }); for (let j = 4; j < h - 2; j += 7) { line([[x + 4, y + j + 2], [x + w - 4, y + j + 2]], alpha(C.wood2, .6), 1.4); for (let i = 7; i < w - 5; i += 7) { dot(x + i, y + j, 2.8, pick([C.sage, C.moss, C.lime]), 2.2); if (rnd() < .2) dot(x + i, y + j - 1, 1.3, C.coral); } } }
function hill(x, y, w, h, color) {
  const pts = spline([[x - w / 2, y], [x - w * .3, y - h * .7], [x - w * .04, y - h], [x + w * .24, y - h * .72], [x + w / 2, y], [x + w * .2, y + h * .14], [x - w * .22, y + h * .12]], true, 8);
  shadow(x, y + 2, w * .48, h * .18, .2);
  const p = paint(pts, color, { edge: 1.6, tex: .2 });
  g.save(); g.clip(p);
  paint(spline([[x + w * .04, y - h * 1.1], [x + w * .6, y - h * .4], [x + w * .6, y + h], [x + w * .02, y + h], [x + w * .2, y - h * .3]], true, 6), dim(color, .2), { edge: 3, tex: .2, ang: 1 });
  for (let i = 1; i < 4; i++) line(spline([[x - w * .42 + i * 6, y - h * .16 * i], [x - w * .15, y - h * .2 * i - 7], [x + w * .12, y - h * .18 * i - 4]], false), alpha(lit(color, .4), .8), 2);
  g.restore();
}
function copse(x, y, n) { hill(x, y + 4, n * 17, 20, '#8fa45a'); for (let i = 0; i < n; i++) { const px = x - n * 6 + i * 12 + R(-4, 4), py = y - 8 + (i % 2) * 8 + R(-3, 3); if (rnd() < .35) spruce(px, py, R(22, 30), false, C.green); else roundTree(px, py, R(9, 13), pick([C.moss, C.green, '#8c9a48'])); } }
