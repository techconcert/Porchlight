// ---------- sky ----------
function sky() {
  haze('#000000', 0);
  g.fillStyle = grad(0, 0, 0, 640, [[0, '#6fb0da'], [.34, '#a6d4e4'], [.62, '#e4ecd4'], [.84, '#ffe3ac'], [1, '#ffeec4']]); g.fillRect(0, 0, 1920, 1080);
  // deep starry corner for the planet, fading into the morning
  let gr = g.createRadialGradient(1840, 40, 120, 1840, 40, 640); gr.addColorStop(0, 'rgba(24,36,86,1)'); gr.addColorStop(.45, 'rgba(36,58,112,.95)'); gr.addColorStop(.72, 'rgba(70,108,160,.55)'); gr.addColorStop(1, 'rgba(120,170,200,0)'); g.fillStyle = gr; g.fillRect(1100, 0, 820, 700);
  // cool northern corner for the aurora
  gr = g.createRadialGradient(60, -40, 60, 60, -40, 640); gr.addColorStop(0, 'rgba(46,86,140,.85)'); gr.addColorStop(1, 'rgba(46,86,140,0)'); g.fillStyle = gr; g.fillRect(0, 0, 800, 600);
  glow(575, 335, 620, '#ffe09a', .6);
  reseed(2);
  for (let i = 0; i < 420; i++) { const x = R(1380, 1920), y = R(0, 400), d = Math.hypot(x - 1850, y) / 500; if (R() < d) continue; ell(x, y, R(.5, 1.5), R(.5, 1.5), `rgba(255,244,220,${R(.35, .95)})`); }
  for (let i = 0; i < 40; i++) ell(R(0, 300), R(0, 110), R(.5, 1.2), R(.5, 1.2), `rgba(230,244,255,${R(.3, .8)})`);
  const star = (x, y, r) => { glow(x, y, r * 2.2, '#fff0cc', .35); P(`M ${x} ${y - r} Q ${x} ${y} ${x + r} ${y} Q ${x} ${y} ${x} ${y + r} Q ${x} ${y} ${x - r} ${y} Q ${x} ${y} ${x} ${y - r} Z`, '#fff6dc'); };
  star(1500, 60, 8); star(1885, 60, 7); star(1868, 372, 7); star(1600, 34, 5); star(1902, 210, 5);
  // aurora: soft curtains, blurred so no scan lines
  g.save(); g.globalCompositeOperation = 'screen'; g.filter = 'blur(9px)';
  [[108, '#4ce8a8', .5, .4], [156, '#60c8ee', .32, 2.1], [70, '#a890f0', .28, 4]].forEach(([base, col, a, ph]) => {
    const Y = x => base + Math.sin(x / 95 + ph) * 30 + Math.sin(x / 41 + ph) * 8, c = rgb(col).join(',');
    for (let k = 0; k < 5; k++) { g.beginPath(); for (let x = 0; x <= 620 - k * 30; x += 12) g.lineTo(x, Y(x) - k * 13); for (let x = 620 - k * 30; x >= 0; x -= 12) g.lineTo(x, Y(x) - k * 13 - 18 - 10 * Math.sin(x / 53 + k)); g.fillStyle = `rgba(${c},${a * (1 - k * .19)})`; g.fill(); }
    for (let i = 0; i < 16; i++) { const x = R(10, 560), h = R(40, 80); g.fillStyle = `rgba(${c},${a * .45})`; g.fillRect(x, Y(x) - h, R(8, 18), h); }
  });
  g.restore();
  // warm low sun
  glow(575, 335, 130, '#fff4c8', .9); ell(575, 335, 37, 37, '#ffd35a'); ell(570, 330, 26, 26, '#ffdc6c');
  cloud(528, 388, 150, '#fff6e4', .9); cloud(1360, 396, 210, '#fff0d8', .85, '#ecc4a4'); cloud(1420, 190, 120, '#eef4fa', .6, '#b4c8e0'); cloud(620, 88, 150, '#fffaf0', .7, '#c8dcea'); cloud(1180, 70, 120, '#fffaf0', .65, '#c8dcea'); cloud(1890, 452, 190, '#fff0d8', .8, '#e8c4a8');
  bird(500, 236, 1); bird(522, 248, .8); bird(478, 254, .7); bird(1372, 318, .9); bird(1394, 308, .7);
}
// ---------- mountains ----------
function peak(x, top, base, w, col, snow, snowDepth) {
  const h = base - top; const pts = [[x - w / 2, base]];
  const left = [], right = [];
  for (let i = 1; i < 7; i++) { const t = i / 7; left.push([x - w / 2 + w / 2 * t + R(-w * .025, w * .025), base - h * Math.pow(t, 1.25) + R(-h * .03, h * .03)]); right.unshift([x + w / 2 - w / 2 * t + R(-w * .025, w * .025), base - h * Math.pow(t, 1.25) + R(-h * .03, h * .03)]); }
  pts.push(...left, [x, top], ...right, [x + w / 2, base]);
  poly(pts, grad(0, top, 0, base, [[0, col], [1, mix(col, '#e8d3d6', .35)]]));
  clip(() => path(pts), () => {
    // shaded flank
    poly([[x, top], [x + w * .03, top + h * .22], [x - w * .04, top + h * .45], [x + w * .09, top + h * .7], [x + w * .02, base], [x + w, base], [x + w, top]], 'rgba(58,56,112,.26)');
    for (let k = 0; k < 7; k++) { let px = x + R(-.2, .2) * w * (.3 + k / 9), py = top + h * R(.22, .6); const dir = px < x ? -1 : 1, spine = [[px, py]]; for (let j = 0; j < 4; j++) { px += dir * R(4, 22); py += R(h * .08, h * .15); spine.push([px, py]); }
      poly([...spine, [px + w * .09, base], [spine[0][0] + w * .02, py]], 'rgba(70,62,120,.17)'); line(spine, shade(col, .45), 1.8, .65); }
    for (let i = 0; i < 70; i++) { const t = R(.25, 1), px = x + R(-.45, .45) * w * t, py = top + h * t; line([[px, py], [px + (px < x ? -3 : 3), py + R(4, 9)]], shade(col, -.3), 1.2, .45); }
    for (let i = 0; i < w / 2.2; i++) { const px = x + R(-.52, .52) * w, py = base - R(0, h * .2) * (.6 + .4 * Math.sin(px / 29)); P(`M ${px - 4} ${py + 2} L ${px} ${py - R(8, 15)} L ${px + 4} ${py + 2} Z`, pick(['#647f8c', '#718c90', '#59748a'])); }
    for (let i = 0; i < 26; i++) { const t = R(.12, .95), px = x + R(-.45, .45) * w * t, py = top + h * t; line([[px, py], [px + (px < x ? -1 : 1) * R(8, 22), py + R(14, 36)]], shade(col, px < x ? .25 : -.2), R(1, 2), .5); }
    if (snow) {
      const s = h * snowDepth; const cap = [[x - w, top - 5], [x + w, top - 5], [x + w, top + s * .9]];
      const n = 12; for (let i = n; i >= 0; i--) { const px = x - w * .3 + w * .6 * i / n; cap.push([px, top + s * (i % 2 ? 1.25 : .68) + R(-6, 6)]); } cap.push([x - w, top + s * .9]);
      poly(cap, snow); poly([[x, top], [x + w * .03, top + h * .22], [x - w * .02, top + s], [x + w * .12, top + s * 1.1], [x + w, top + s * 1.6], [x + w, top]], 'rgba(105,125,185,.33)');
      for (let i = 0; i < 9; i++) { const px = x + R(-.22, .22) * w, py = top + s * R(.8, 1.4); line([[px, py], [px + (px < x ? -5 : 5), py + R(10, 26)]], snow, 2.4, .9); }
    }
  });
}
function range(pts, col, snowLine, seedN) {
  reseed(seedN); const jag = [];
  for (let i = 0; i < pts.length - 1; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1]; jag.push([a, b]); for (let k = 1; k < 4; k++) jag.push([a + (c - a) * k / 4 + R(-7, 7), b + (d - b) * k / 4 + R(-8, 8)]); }
  jag.push(pts[pts.length - 1]);
  const all = [...jag, [pts[pts.length - 1][0], 600], [pts[0][0], 600]], top = Math.min(...pts.map(p => p[1]));
  poly(all, grad(0, top, 0, 590, [[0, col], [1, mix(col, '#ffe8c0', .55)]]));
  clip(() => path(all), () => {
    for (let i = 1; i < pts.length - 1; i++) { const [x, y] = pts[i]; if (y >= pts[i - 1][1] || y >= pts[i + 1][1]) continue;
      poly([[x, y], [x + R(8, 24), y + R(30, 55)], [x - R(0, 14), y + R(65, 95)], [x + R(20, 40), 600], [pts[i + 1][0] + 20, 600], [pts[i + 1][0], pts[i + 1][1]]], 'rgba(62,86,130,.2)');
      for (let k = 0; k < 5; k++) { const px = x + R(-50, 50), py = y + R(30, 90); line([[px, py], [px + (px < x ? -14 : 14), py + R(16, 34)]], '#fff0d8', 1.4, .5); }
      if (y < snowLine) { const s = (snowLine - y) * .75 + 12; poly([[x - s * 1.1, y + s], [x, y - 4], [x + s * 1.3, y + s * 1.1], [x + s * .7, y + s * .75], [x + s * .35, y + s * 1.35], [x - s * .1, y + s * .7], [x - s * .5, y + s * 1.2], [x - s * .8, y + s * .85]], '#fffaf0'); poly([[x, y - 4], [x + s * 1.3, y + s * 1.1], [x + s * .7, y + s * .75], [x + s * .35, y + s * 1.35], [x + s * .1, y + s * .5]], 'rgba(130,165,205,.45)'); }
    }
    for (let i = 0; i < 260; i++) { const x = R(pts[0][0] + 40, pts[pts.length - 1][0] - 40), y = R(530, 590); P(`M ${x - 4} ${y + 3} L ${x} ${y - R(7, 15)} L ${x + 4} ${y + 3} Z`, pick(['#7f9c9a', '#8aa8a0', '#749492'])); }
  });
}
function farRanges() {
  haze('#000000', 0);
  range([[300, 560], [392, 430], [438, 344], [478, 372], [505, 352], [590, 468], [660, 560]], '#8ea6c4', 420, 41);
  range([[540, 590], [640, 478], [668, 432], [700, 452], [742, 396], [770, 428], [815, 500], [858, 488], [930, 590]], '#9cb2c2', 450, 42);
  range([[820, 590], [905, 508], [960, 470], [1008, 500], [1050, 448], [1096, 470], [1128, 420], [1146, 398], [1176, 446], [1235, 476], [1268, 508], [1300, 500], [1400, 590]], '#a6b4bc', 436, 43);
  reseed(3);
  haze('#e8d4b4', .3);
  // far mesas and dunes in the east
  const mesa = (x, y, w, h) => { poly([[x - w * .7, y], [x - w / 2, y - h * .75], [x - w * .36, y - h], [x + w * .34, y - h * .97], [x + w / 2, y - h * .7], [x + w * .72, y]], grad(0, y - h, 0, y, [[0, '#d0906a'], [1, '#ecc08c']])); for (let i = 1; i < 4; i++) line([[x - w * (.4 + i * .06), y - h + i * h * .22], [x + w * (.4 + i * .06), y - h + i * h * .22 + 2]], '#9f5868', 2, .5); };
  mesa(1452, 520, 110, 70); mesa(1862, 508, 140, 56); mesa(1548, 520, 56, 44);
  haze('#000000', 0); g.fillStyle = grad(0, 556, 0, 642, [[0, '#b4c8c4', 0], [.3, '#a8c4c4'], [1, '#5b88aa']]); g.fillRect(560, 556, 860, 87);
  reseed(31); for (const [x, w, y] of [[640, 180, 596], [880, 210, 590], [1010, 160, 612], [1290, 260, 586]]) { P(`M ${x - w / 2} ${y} Q ${x - w * .25} ${y - 28} ${x} ${y - 22} Q ${x + w * .25} ${y - 36} ${x + w / 2} ${y} Z`, '#8a9cb0'); for (let i = 0; i < w / 9; i++) { const px = x + R(-w * .36, w * .36); P(`M ${px - 4} ${y - 12} L ${px} ${y - 26 - R(0, 12)} L ${px + 4} ${y - 12} Z`, '#7a8ea6'); } }
  for (let i = 0; i < 90; i++) { const x = R(620, 1380), y = R(590, 638); line([[x, y], [x + R(8, 26), y]], '#e4ecf4', 1, .55); }
}
// ---------- Frostfjord ----------
function spruce(x, y, h, snow = true, col = '#2f5a64') {
  line([[x, y], [x, y - h * .14]], '#5c4249', h * .07);
  for (let i = 0; i < 4; i++) { const t = i / 4, yb = y - h * (.1 + t * .72), w = h * (.27 - t * .17), top = yb - h * .28;
    P(`M ${x} ${top} Q ${x + w * .35} ${yb - h * .1} ${x + w} ${yb} Q ${x + w * .5} ${yb - 3} ${x + w * .3} ${yb + 2} Q ${x} ${yb - 3} ${x - w * .35} ${yb + 2} Q ${x - w * .55} ${yb - 3} ${x - w} ${yb} Q ${x - w * .35} ${yb - h * .1} ${x} ${top} Z`, i % 2 ? col : shade(col, -.12));
    if (snow) P(`M ${x} ${top} Q ${x - w * .3} ${yb - h * .1} ${x - w * .92} ${yb - 1} Q ${x - w * .5} ${yb - h * .07} ${x - w * .3} ${yb - h * .045} Q ${x - w * .12} ${yb - h * .11} ${x + w * .12} ${yb - h * .12} Q ${x + w * .2} ${yb - h * .13} ${x + w * .42} ${yb - h * .09} Z`, '#eef3ff'); }
}
function longhouse(x, y, w, o = {}) {
  const h = w * .2, rh = w * (o.rh ?? .34), wood = o.wood ?? '#8a5a4a';
  shadow(x, y, w * .58, w * .06, .28);
  poly([[x - w * .44, y], [x - w * .47, y - h], [x + w * .47, y - h], [x + w * .44, y]], grad(0, y - h, 0, y, [[0, shade(wood, -.3)], [1, wood]]));
  for (let px = -w * .42; px < w * .43; px += 6.5) line([[x + px, y - h], [x + px * .96, y - 1]], shade(wood, -.4), 1.1);
  // door with carved posts, round shields
  rr(x - w * .065, y - h * 1.02, w * .13, h * 1.02, [w * .06, w * .06, 0, 0], '#4a2f3c'); rr(x - w * .04, y - h * .86, w * .08, h * .86, [w * .04, w * .04, 0, 0], '#ffc668');
  for (const s of [-.3, -.18, .18, .3]) { const cx = x + w * s; if (Math.abs(s) > .2) { g.fillStyle = '#ffd27a'; g.fillRect(cx - 3, y - h * .72, 6, 6); line([[cx, y - h * .72], [cx, y - h * .72 + 6]], '#5a3a40', 1); } else { ell(cx, y - h * .5, 5, 5, pick(['#b9484c', '#d8a44c', '#4d6c9a'])); ell(cx, y - h * .5, 1.6, 1.6, '#f0e0c0'); } }
  // bowed roof: sagging ridge, raised ends
  const L = x - w * .56, Rr = x + w * .56, eave = y - h + 3, top = y - h - rh;
  const d = `M ${L} ${eave + 2} Q ${x - w * .48} ${top + rh * .55} ${x - w * .34} ${top - 2} Q ${x} ${top + rh * .38} ${x + w * .34} ${top - 2} Q ${x + w * .48} ${top + rh * .55} ${Rr} ${eave + 2} Q ${x} ${eave - rh * .12} ${L} ${eave + 2} Z`;
  const p = P(d, grad(0, top, 0, eave, [[0, shade(o.roof ?? '#6d4a4e', .15)], [1, shade(o.roof ?? '#6d4a4e', -.2)]]));
  clip(p, () => { for (let r = 1; r < 7; r++) { const yy = top + r * rh / 6.2; g.beginPath(); g.moveTo(L, yy - 3); g.quadraticCurveTo(x, yy + rh * .28 * (1 - r / 7), Rr, yy - 3); stroke('#3e2a3a', 1, .6); for (let xx = L + (r % 2) * 4; xx < Rr; xx += 8) line([[xx, yy - 3 + rh * .1], [xx, yy + 2 + rh * .1]], '#3e2a3a', 1, .45); }
    if (o.snow !== false) { g.beginPath(); g.moveTo(L, top - 20); g.lineTo(Rr, top - 20); g.lineTo(Rr, top + rh * .4); for (let i = 10; i >= 0; i--) { const px = L + (Rr - L) * i / 10, sag = Math.sin(i / 10 * Math.PI) * rh * .12; g.quadraticCurveTo(px + (Rr - L) / 20, top + rh * .52 + sag + R(-2, 4), px, top + rh * .3 + sag + R(-3, 3)); } fill('#eef2ff'); g.beginPath(); g.ellipse(x + w * .3, top + rh * .25, w * .3, rh * .3, 0, 0, TAU); fill('rgba(110,130,200,.25)'); } });
  // ridge beam + crossed dragon heads
  g.beginPath(); g.moveTo(x - w * .34, top - 2); g.quadraticCurveTo(x, top + rh * .38, x + w * .34, top - 2); stroke('#4a2f3c', 2.4);
  for (const s of [-1, 1]) { const ex = x + s * w * .34, k = w / 90; S(`M ${ex - s * 7 * k} ${top + 7 * k} L ${ex + s * 5 * k} ${top - 8 * k} q ${s * 3 * k} ${-6 * k} ${s * 8 * k} ${-3 * k}`, '#4a2f3c', 2.6 * k); ell(ex + s * 13 * k, top - 11 * k, 2.3 * k, 2 * k, '#4a2f3c'); }
  if (o.smoke) smoke(x + w * .08, top + rh * .05, .8, '#dfe4f4');
}
function longship(x, y, s, o = {}) {
  local(x, y, s, () => {
    line([[-52, 6], [52, 6]], '#eaf2ff', 2, .6); line([[-34, 11], [28, 11]], '#eaf2ff', 1.5, .45);
    for (let i = -28; i <= 28; i += 9) line([[i, -4], [i - 7, 8]], '#6b4650', 1.6);
    P('M -46 -10 Q -30 8 0 8 Q 30 8 46 -10 L 40 -9 Q 20 -3 0 -3 Q -20 -3 -40 -9 Z', '#7d4b42'); S('M -41 -7 Q -20 2 0 2 Q 20 2 41 -7', '#c98e62', 1.5);
    S('M 44 -8 C 54 -20 52 -32 44 -32 C 40 -32 40 -27 44 -27', '#7d4b42', 3.6); ell(46.5, -33, 3.4, 2.8, '#7d4b42'); ell(47, -33.6, .8, .8, '#ffd27a'); S('M -44 -8 C -54 -18 -52 -28 -45 -26', '#7d4b42', 3.2);
    for (let i = -28; i <= 28; i += 9.3) { ell(i, -3, 4.6, 4.6, Math.round(i / 9) % 2 ? '#d8a44c' : '#b9484c'); ell(i, -3, 1.5, 1.5, '#f6e6c6'); }
    if (o.sail !== false) { line([[0, -4], [0, -58]], '#5a3a40', 2.6); line([[-27, -52], [27, -52]], '#5a3a40', 2.4);
      const p = P('M -25 -51 L 25 -51 Q 33 -33 24 -15 Q 0 -10 -24 -15 Q -16 -33 -25 -51 Z', '#f5e8d2'); clip(p, () => { for (let i = -24; i < 30; i += 16) P(`M ${i} -55 q 8 22 -1 46 l 8 0 q 9 -22 1 -46 Z`, o.col ?? '#c0525a'); P('M 6 -55 q 22 22 8 46 l 30 0 l 0 -46 Z', 'rgba(70,40,90,.2)'); });
      line([[-24, -15], [-36, -8]], '#5a3a40', .8); line([[24, -15], [36, -8]], '#5a3a40', .8); P('M 0 -58 L 14 -61 L 0 -65 Z', '#c0525a'); }
  }, o.flip ?? 1);
}
function gableHouse(x, y, w, h, wood = '#8a5a4a') {
  shadow(x, y, w * .65, w * .08); const T = y - h;
  poly([[x - w / 2, y], [x - w / 2, T], [x, T - w * .55], [x + w / 2, T], [x + w / 2, y]], grad(x - w / 2, 0, x + w / 2, 0, [[0, shade(wood, .1)], [1, shade(wood, -.3)]]));
  for (let i = -w / 2 + 4; i < w / 2; i += 5.5) line([[x + i, y - 2], [x + i, T - (w / 2 - Math.abs(i)) * 1.05]], shade(wood, -.42), 1);
  rr(x - w * .14, y - h * .8, w * .28, h * .8, [w * .14, w * .14, 0, 0], '#4a2f3c'); ell(x, T - w * .18, 3, 3, '#ffc668');
  for (const k of [-1, 1]) { line([[x + k * w * .66, T + w * .16], [x, T - w * .6], [x - k * w * .15, T - w * .77]], '#f4f6ff', 6); line([[x + k * w * .66, T + w * .19], [x, T - w * .56]], '#5c3c44', 2.4); }
}
function storehouse(x, y, w) { for (const k of [-.4, 0, .4]) line([[x + w * k, y], [x + w * k, y - 10]], '#5c3c44', 3.4); gableHouse(x, y - 10, w, 16, '#a06850'); line([[x - w * .1, y - 10], [x - w * .32, y + 1]], '#86593f', 2.4); }
function turfHouse(x, y, w) {
  const h = w * .22, T = y - h; shadow(x, y, w * .6, w * .07);
  stones(x - w * .46, T, w * .92, h, '#9a96a8'); rr(x - w * .09, y - h * 1.1, w * .18, h * 1.1, [w * .09, w * .09, 0, 0], '#4a2f3c'); g.fillStyle = '#ffd27a'; g.fillRect(x + w * .2, T + 3, 6, 6);
  P(`M ${x - w * .6} ${T + 4} Q ${x - w * .36} ${T - w * .36} ${x} ${T - w * .38} Q ${x + w * .36} ${T - w * .36} ${x + w * .6} ${T + 4} Z`, grad(0, T - w * .36, 0, T + 4, [[0, '#ffffff'], [1, '#c4d0ea']]));
  S(`M ${x - w * .6} ${T + 2} Q ${x} ${T - 6} ${x + w * .6} ${T + 2}`, '#5c8448', 7); for (let i = 0; i < 14; i++) { const a = x + R(-.5, .5) * w; line([[a, T + 1], [a + R(-2, 2), T - 4]], '#8aa860', 1.2); }
  rr(x + w * .18, T - w * .44, 7, 12, 1, '#7c6878'); smoke(x + w * .22, T - w * .5, .55, '#eef0fa');
}
function rack(x, y, s) { local(x, y, s, () => { for (const px of [-18, 18]) { line([[px - 5, 0], [px, -22], [px + 5, 0]], '#6b4650', 2.2); } line([[-21, -22], [21, -22]], '#6b4650', 2); for (let i = -15; i <= 15; i += 5) P(`M ${i} -22 q -3 6 0 11 l -2 3 l 4 0 l -1 -3 q 3 -5 -1 -11 Z`, '#c9b8a8'); }); }
function frostfjord() {
  reseed(4); haze('#cce0e4', .05);
  range([[232, 600], [300, 330], [322, 300], [345, 318], [372, 286], [420, 372], [452, 384], [520, 600]], '#5f7ca6', 352, 45);
  range([[-60, 600], [0, 330], [42, 262], [70, 196], [94, 214], [124, 290], [160, 276], [196, 366], [236, 350], [268, 290], [296, 242], [318, 262], [334, 318], [368, 340], [440, 600]], '#455f8c', 322, 46);
  haze('#000000', 0);
  // fjord water
  const wy = 452; g.beginPath(); g.moveTo(0, wy); g.lineTo(462, wy); g.bezierCurveTo(540, wy + 2, 596, 482, 618, 530); g.lineTo(660, SEA + 2); g.lineTo(0, SEA + 2); g.closePath(); fill(grad(0, wy, 0, SEA, [[0, '#c4dcda'], [.14, '#6c9cb8'], [.55, '#4a7aa0'], [1, '#2f86a0']]));
  reseed(41); for (let i = 0; i < 260; i++) { const x = R(0, 540), y = R(wy + 4, 620), l = R(6, 26); line([[x, y], [x + l, y]], pick(['#c9d8ee', '#8ea8cc', '#e9d4d4', '#35577f']), R(1, 2), .55); }
  // snowy village shelf
  const f = ridge([[-20, 404], [70, 420], [170, 446], [260, 432], [330, 420], [400, 440], [452, 468], [478, 478]]);
  land(f, 474, '#f7f8ff', '#b9c6e6', 80, .9);
  P('M -20 470 Q 90 462 180 474 T 350 470 T 480 474 L 478 482 Q 400 490 320 482 T 150 488 T -20 484 Z', '#8b8fae'); P('M -20 468 Q 90 458 180 471 T 350 466 T 480 472 L 478 476 Q 390 482 320 476 T 150 481 T -20 478 Z', '#eef1ff');
  for (const [x, dy, h] of [[14, 6, 62], [36, 12, 46], [-2, 24, 40], [112, -2, 50], [128, 4, 34], [222, -4, 44], [240, 4, 58], [388, -2, 56], [410, 6, 40], [436, 0, 50], [458, 8, 30], [372, 4, 32], [160, -8, 30]]) spruce(x, f(x) + dy, h);
  // boat shed gable, storehouse on stilts, turf house, great hall, longhouses
  gableHouse(122, 434, 36, 24); longhouse(64, 438, 66, {}); storehouse(246, 424, 34);
  longhouse(316, 424, 62, { rh: .42 }); longhouse(188, 440, 108, { smoke: true, rh: .42 }); turfHouse(362, 448, 56);
  turfHouse(34, 466, 58); longhouse(108, 464, 62, { wood: '#96604a' }); gableHouse(160, 466, 30, 20, '#96604a'); longhouse(262, 466, 98, { smoke: true, rh: .34 }); gableHouse(340, 468, 42, 22, '#7c5458');
  rack(196, 468, .95); rack(410, 466, .8);
  person(214, 470, 1, '#b9484c'); person(226, 471, .85, '#4d6c9a'); person(318, 470, 1, '#5d8a6a'); person(90, 472, .95, '#c98a4c');
  // woodpile
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) { ell(388 + i * 7 + r * 3.5, 467 - r * 6, 3.6, 3.4, '#8a5a4a'); ell(388 + i * 7 + r * 3.5, 467 - r * 6, 2, 1.9, '#dbb48a'); }
  // jetty: planks run from the snow bank out over the water
  for (const [px, py] of [[145, 494], [170, 494], [141, 509], [173, 509]]) { line([[px, py - 4], [px, py + 8]], '#4a3040', 3.4); line([[px - 5, py + 8], [px + 5, py + 8]], '#dcecff', 1.3, .8); }
  poly([[148, 466], [167, 466], [176, 509], [138, 509]], grad(0, 466, 0, 509, [[0, '#9a6a5c'], [1, '#b98a70']]));
  for (let y = 470; y < 509; y += 5.5) { const k = (y - 466) / 43; line([[148 - 10 * k, y], [167 + 9 * k, y]], '#6f4a48', 1); }
  line([[138, 510], [176, 510]], '#5c3c44', 3.5);
  person(161, 506, .8, '#b9484c'); line([[146, 508], [146, 496]], '#4a3040', 3);
  P('M 138 470 Q 150 463 158 467 Q 168 463 178 470 Q 166 473 158 471 Q 148 474 138 470 Z', '#f4f6ff');
  longship(78, 522, .92); longship(268, 512, .78, { col: '#4d6c9a', flip: -1 }); longship(196, 494, .5, { sail: false });
  // ice floes
  for (const [x, y, s] of [[20, 560, 1], [330, 500, .7], [386, 522, 1.1], [150, 548, .6], [440, 500, .5], [300, 556, .9]]) { P(`M ${x - 18 * s} ${y} L ${x - 8 * s} ${y - 6 * s} L ${x + 4 * s} ${y - 4 * s} L ${x + 18 * s} ${y - 1} L ${x + 12 * s} ${y + 4 * s} L ${x - 12 * s} ${y + 4 * s} Z`, '#eef3ff'); line([[x - 12 * s, y + 4 * s], [x + 12 * s, y + 4 * s]], '#8fb0d8', 2); }
  // whale tail
  P('M 236 560 q 3 -14 -3 -20 q -9 -2 -15 -10 q 12 -2 19 6 q 5 -10 18 -9 q -4 9 -14 12 q -2 9 1 21 Z', '#2f4a70'); line([[222, 561], [256, 561]], '#d8e6ff', 2, .8);
}
// ---------- Cloudrest ----------
function island(cx, cy, w, d) {
  const L = cx - w / 2, Rr = cx + w / 2;
  const pts = [[L, cy]]; const n = 9; for (let i = 1; i < n; i++) { const t = i / n; pts.push([L + w * t + R(-6, 6), cy + d * Math.pow(Math.sin(t * Math.PI), .75) * (i % 2 ? .72 : 1) + R(-4, 6)]); } pts.push([Rr, cy]);
  poly(pts, grad(0, cy, 0, cy + d, [[0, '#a9705f'], [.55, '#80586a'], [1, '#5a4670']]));
  clip(() => path(pts), () => { poly([[cx + w * .12, cy], [Rr, cy], [Rr, cy + d], [cx, cy + d]], 'rgba(50,30,80,.22)'); for (let i = 0; i < w / 5; i++) { const x = R(L, Rr), y = cy + R(10, d); line([[x, y], [x + R(-4, 4), y + R(8, 22)]], R() < .5 ? '#d09a7c' : '#4c3560', R(1.2, 2.5), .6); } for (let r = 1; r < 3; r++) line([[L, cy + r * d * .25], [cx, cy + r * d * .25 + 5], [Rr, cy + r * d * .22]], '#d7a583', 1.5, .45); });
  for (let i = 0; i < 4; i++) { const x = cx + R(-w * .3, w * .3); g.beginPath(); g.moveTo(x, cy + d * .5); g.quadraticCurveTo(x + R(-10, 10), cy + d * .9, x + R(-6, 6), cy + d * R(.95, 1.3)); stroke('#6b4a58', 1.2); }
  // turf with drooping lip
  g.beginPath(); g.moveTo(L - 4, cy - 2); g.quadraticCurveTo(cx, cy - 20, Rr + 4, cy - 2); for (let x = Rr + 4; x > L; x -= 13) g.quadraticCurveTo(x - 6, cy + R(8, 16), Math.max(L - 4, x - 13), cy + R(0, 4)); g.closePath(); fill(grad(0, cy - 14, 0, cy + 12, [[0, '#b9d477'], [1, '#5f8f5c']]));
  for (let i = 0; i < w / 6; i++) { const x = R(L + 6, Rr - 6); line([[x, cy - R(2, 8)], [x + 1, cy - R(8, 13)]], '#d5e68a', 1.2, .7); }
}
function fall(x, y0, y1, w) {
  g.beginPath(); g.moveTo(x - w / 2, y0); g.quadraticCurveTo(x - w * .6, (y0 + y1) / 2, x - w, y1); g.lineTo(x + w, y1); g.quadraticCurveTo(x + w * .6, (y0 + y1) / 2, x + w / 2, y0); g.closePath();
  fill(grad(0, y0, 0, y1, [[0, '#e8f7ff', .95], [.75, '#bfe2f4', .65], [1, '#ffffff', 0]]));
  for (let i = 0; i < 6; i++) { const u = R(-.4, .4), a = R(0, .6), b = a + R(.15, .4); line([[x + u * w * (1 + a), y0 + (y1 - y0) * a], [x + u * w * (1 + b), y0 + (y1 - y0) * b]], '#ffffff', 1.3, .85); }
}
function windmill(x, y, s, rot) {
  local(x, y, s, () => {
    shadow(0, 0, 16, 3);
    P('M -13 0 L -8 -40 L 8 -40 L 13 0 Z', grad(-13, 0, 13, 0, [[0, '#fbebd0'], [1, '#c7a596']])); for (let i = -32; i < 0; i += 8) line([[-12, i], [12, i]], '#b09086', .8, .5);
    P('M -11 -39 Q 0 -60 11 -39 Z', '#a8505a'); rr(-3.5, -12, 7, 12, [3.5, 3.5, 0, 0], '#6d4a63'); ell(0, -24, 3, 3.5, '#ffcf6b');
    g.save(); g.translate(0, -42); g.rotate(rot); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); line([[0, 0], [0, -34]], '#6b4650', 2); P('M 1 -9 L 10 -11 L 9 -33 L 1 -33 Z', '#f6e8d4'); for (let k = -30; k < -10; k += 6) line([[1, k], [9.5, k - .6]], '#9a7464', .9); line([[5, -10], [5, -33]], '#9a7464', .9); } g.restore(); ell(0, -42, 3, 3, '#6b4650');
  });
}
function ropeBridge(x0, y0, x1, y1, sag) {
  const pt = t => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + 4 * sag * t * (1 - t)];
  const n = Math.floor(Math.hypot(x1 - x0, y1 - y0) / 7);
  const rail = k => { g.beginPath(); for (let i = 0; i <= n; i++) { const [a, b] = pt(i / n); i ? g.lineTo(a, b - k) : g.moveTo(a, b - k); } stroke('#6b4650', 1.3); };
  for (let i = 0; i <= n; i++) { const [a, b] = pt(i / n); line([[a, b], [a, b - 12]], '#6b4650', .9); if (i < n) { const [c, d] = pt((i + .7) / n); line([[a + 1, b + 1], [c, d + 1]], '#b9825e', 3.6); } }
  rail(12); rail(0);
  for (const [a, b] of [[x0, y0], [x1, y1]]) line([[a, b + 3], [a, b - 17]], '#5a3a44', 3.5);
}
function airship(x, y, s) {
  local(x, y, s, () => {
    for (const a of [-34, -12, 12, 34]) line([[a, 16], [a * .5, 42]], '#5a4658', 1);
    P('M -66 0 Q -40 -30 6 -30 Q 58 -28 72 0 Q 58 27 6 28 Q -40 28 -66 0 Z', grad(0, -30, 0, 28, [[0, '#ffe2b0'], [.5, '#eaa86f'], [1, '#9c5f78']]));
    for (const k of [-18, -7, 7, 18]) S(`M -66 0 Q -30 ${k * 1.7} 8 ${k * 1.6} Q 52 ${k * 1.4} 72 0`, '#8d5668', 1, .65);
    P('M -52 -6 L -82 -26 L -74 -2 Z', '#c0525a'); P('M -52 6 L -80 24 L -70 2 Z', '#a5465a'); P('M -60 -1 L -86 0 L -60 3 Z', '#c0525a');
    P('M -22 41 L 24 41 Q 20 56 6 56 L -10 56 Q -20 54 -22 41 Z', '#7d4b4a'); line([[-23, 41], [25, 41]], '#d9a677', 3); for (let i = -13; i < 16; i += 9) ell(i, 48, 2.6, 2.6, '#ffd27a'); line([[-22, 47], [-32, 47]], '#5a3a40', 2); ell(-33, 47, 1.5, 8, '#5a3a40');
  });
}
function balloon(x, y, s) {
  local(x, y, s, () => {
    for (const a of [-12, 12]) line([[a, 14], [a * .45, 36]], '#5a4658', 1);
    const p = P('M 0 -36 C 30 -36 36 -4 20 10 L 8 24 L -8 24 L -20 10 C -36 -4 -30 -36 0 -36 Z', '#f3dcb6');
    clip(p, () => { for (const [a, c] of [[30, '#c0525a'], [13, '#f3dcb6'], [4, '#4f8a96']]) { ell(0, -6, a, 36, c); } ell(14, -2, 20, 38, 'rgba(70,30,90,.2)'); ell(-13, -19, 7, 11, 'rgba(255,250,220,.45)', .5); });
    rr(-7, 34, 14, 11, 2, '#8a5a44'); for (let i = -5; i < 7; i += 3.5) line([[i, 36], [i, 44]], '#c29068', 1); person(0, 36, .5, '#4d6c9a');
  });
}
function tent(x, y, w, col) {
  const h = w * .5, T = y - h; shadow(x, y, w * .62, 3);
  P(`M ${x - w / 2} ${y} L ${x - w / 2} ${T} L ${x + w / 2} ${T} L ${x + w / 2} ${y} Z`, grad(x - w / 2, 0, x + w / 2, 0, [[0, '#fbefd6'], [1, '#cbab9c']]));
  for (const k of [-.46, .46]) line([[x + w * k, y], [x + w * k, T]], '#8a5a48', 2.4);
  P(`M ${x - w * .12} ${y} L ${x} ${y - h * .8} L ${x + w * .12} ${y} Z`, '#6d4a63'); ell(x - w * .29, y - h * .5, 3, 3, '#ffcf6b'); ell(x + w * .29, y - h * .5, 3, 3, '#ffcf6b');
  const top = T - w * .55;
  const p = P(`M ${x - w * .68} ${T + 3} Q ${x - w * .22} ${T - w * .14} ${x} ${top} Q ${x + w * .22} ${T - w * .14} ${x + w * .68} ${T + 3} Q ${x + w * .45} ${T + 9} ${x + w * .23} ${T + 4} Q ${x} ${T + 10} ${x - w * .23} ${T + 4} Q ${x - w * .45} ${T + 9} ${x - w * .68} ${T + 3} Z`, '#f8ead0');
  clip(p, () => { for (const k of [-.56, -.12, .32]) P(`M ${x} ${top} L ${x + w * k} ${T + 12} L ${x + w * (k + .22)} ${T + 12} Z`, col); P(`M ${x} ${top} L ${x + w * .8} ${T + 12} L ${x + w * .1} ${T + 12} Z`, 'rgba(70,30,90,.18)'); });
  line([[x, top], [x, top - 10]], '#6b4650', 1.5); P(`M ${x} ${top - 10} l 11 2.5 l -11 3.5 Z`, col);
}
function cloudrest() {
  reseed(5); haze('#d9c4dc', .06);
  // far small isles
  haze('#cdb8d8', .4); island(668, 196, 66, 46); tree(656, 188, .7); tree(684, 190, .55);
  island(1258, 306, 62, 44); house(1258, 298, 22, 15, { wall: '#f6e3c4', roof: '#a8505a', chimney: false });
  haze('#d9c4dc', .06);
  // waterfalls behind islands
  fall(778, 270, 452, 8); fall(1096, 318, 520, 10); fall(962, 232, 470, 6);
  island(780, 258, 178, 78); island(962, 196, 228, 92); island(1140, 290, 170, 80);
  // left isle
  windmill(722, 250, .95, .3); tree(857, 252, .85, '#6d9a52');
  house(764, 250, 34, 22, { timber: '#8a5a48', roof: '#4f7f96', gable: false, smoke: true }); tent(812, 247, 32, '#c0525a'); house(-99, -99, 1, 1, { wall: '#f2d3b4', roof: '#c0604f' }); house(838, 262, 28, 19, { timber: '#8a5a48', roof: '#d69a48' }); cypress(788, 246, 24);
  // top isle
  windmill(1046, 184, 1.12, .75); tree(866, 192, .95); house(906, 186, 38, 28, { timber: '#8a5a48', wall: '#f9e8c8', roof: '#b65562', smoke: true }); house(956, 180, 44, 30, { wall: '#e8eef0', roof: '#48728e', gable: false, dormer: true }); tent(1003, 189, 36, '#4f8a96'); house(-99, -99, 1, 1, { roof: '#d08a48' }); house(930, 203, 26, 17, { roof: '#6f8a5a' }); cypress(884, 196, 28); tree(1070, 196, .7, '#86a84c');
  // right isle
  tree(1208, 284, .95, '#d98f6a'); tent(1096, 281, 32, '#d69a48'); house(-99, -99, 1, 1, { wall: '#f2d3b4', roof: '#48728e' }); house(1138, 278, 38, 30, { timber: '#8a5a48', wall: '#f9e8c8', roof: '#c0604f', smoke: true }); house(1180, 286, 30, 20, { roof: '#7b5a86', gable: false });
  for (const [x, y] of [[745, 259], [850, 266], [890, 201], [978, 201], [1028, 196], [1120, 293], [1196, 294]]) tuft(x, y, 1, '#4f7a48');
  person(884, 204, .85, '#c0525a'); person(1160, 296, .85, '#4f8a96'); person(806, 264, .8, '#d69a48');
  for (const [x, y0, y1, w] of [[738, 262, 384, 5], [1022, 204, 334, 6], [1198, 296, 420, 4.5]]) { ell(x, y0, w * 1.6, 3, '#bfe2f4'); fall(x, y0, y1, w); cloud(x, y1, w * 9, '#fff6ea', .75); }
  ropeBridge(858, 254, 870, 200, 26); ropeBridge(1052, 198, 1070, 286, 22); ropeBridge(866, 264, 1064, 294, 34);
  cloud(777, 448, 96, '#fffaf0', 1); cloud(962, 468, 84, '#fffaf0', 1); cloud(1096, 516, 108, '#fffaf0', 1);
  airship(1262, 112, .9); balloon(652, 292, .95);
  cloud(718, 352, 150, '#fff6ea', .93); cloud(880, 312, 108, '#fff6ea', .9); cloud(1196, 392, 176, '#fff2e8', .93); cloud(1042, 376, 90, '#fff6ea', .8); cloud(890, 118, 0.1);
}
// ---------- Red Dust ----------
function dome(x, y, r, o = {}) {
  shadow(x, y, r * 1.25, r * .2, .35);
  rr(x - r * 1.1, y - 5, r * 2.2, 5, 1.5, '#7f7891');
  g.beginPath(); g.ellipse(x, y - 4, r, r * (o.t ?? .92), 0, Math.PI, TAU); fill(grad(x - r, y - r, x + r, y, [[0, '#ffffff'], [.45, '#c9cddd'], [1, '#6d6a92']]));
  for (const k of [.35, .72]) { g.beginPath(); g.ellipse(x, y - 4, r * k, r * (o.t ?? .92), 0, Math.PI, TAU); stroke('#6d6a92', .9, .7); } line([[x - r * .9, y - 4 - r * .42], [x + r * .9, y - 4 - r * .42]], '#6d6a92', .9, .7);
  ell(x - r * .42, y - 4 - r * .6, r * .2, r * .09, '#ffffff', -.7);
  for (const k of [-.45, .45]) { g.fillStyle = '#ffd37c'; g.beginPath(); g.roundRect(x + r * k - r * .11, y - 4 - r * .34, r * .22, r * .2, 2); g.fill(); }
  rr(x - r * .16, y - 4 - r * .42, r * .32, r * .42 + 2, [r * .16, r * .16, 0, 0], '#4a4468'); rr(x - r * .09, y - 4 - r * .3, r * .18, r * .3, [r * .09, r * .09, 0, 0], '#8fe0e8');
}
function moduleHab(x, y, w, h) { shadow(x, y, w * .6, 3, .35); for (const k of [-.3, .3]) line([[x + w * k, y - 6], [x + w * k * 1.3, y]], '#57506e', 2.4); rr(x - w / 2, y - h - 5, w, h, h / 2, grad(0, y - h - 5, 0, y - 5, [[0, '#f4f4fc'], [1, '#77719a']])); for (const k of [-.22, .02, .24]) { ell(x + w * k, y - 5 - h * .55, h * .18, h * .18, '#4a4468'); ell(x + w * k, y - 5 - h * .55, h * .12, h * .12, '#ffd37c'); } line([[x - w * .38, y - h - 4], [x - w * .38, y - 6]], '#d9694e', 3); line([[x + w * .39, y - h - 4], [x + w * .39, y - 6]], '#77719a', 1.5); }
function solar(x, y, s) { local(x, y, s, () => { line([[0, 0], [0, -8]], '#d8d4e8', 2); shadow(0, 0, 12, 2, .3); P('M -14 -6 L -9 -18 L 17 -18 L 12 -6 Z', grad(-14, -18, 17, -6, [[0, '#7fa6e0'], [.5, '#3e5aa0'], [1, '#2c356e']])); for (let i = 1; i < 4; i++) line([[-14 + i * 6.5, -6], [-9 + i * 6.5, -18]], '#c5d4f4', .8); line([[-11.5, -12], [14.5, -12]], '#c5d4f4', .8); line([[-14, -6], [-9, -18], [17, -18], [12, -6], [-14, -6]], '#e8ecfa', 1); }); }
function astronaut(x, y, s) { local(x, y, s, () => { shadow(0, 0, 6, 1.5, .35); rr(-6.5, -15, 4, 9, 1.5, '#a9a6c0'); line([[-2, -6], [-3.4, 0]], '#eceaf6', 3.4); line([[2, -6], [3.6, 0]], '#d5d2e4', 3.4); rr(-4.5, -15, 9, 10, 3.5, '#f4f2fc'); line([[3.6, -12], [7.5, -16]], '#eceaf6', 2.8); line([[-3.6, -12], [-6, -7]], '#eceaf6', 2.8); ell(0, -18.5, 4.8, 4.8, '#f4f2fc'); ell(.8, -18.5, 3.4, 2.9, '#3b4a86'); ell(2, -19.6, 1, .8, '#bfe6ff'); line([[-2, -11], [1, -11]], '#d9694e', 1.6); }); }
function rover(x, y, s) { local(x, y, s, () => { shadow(0, 0, 24, 3, .35); line([[-16, -6], [-6, -13], [6, -6], [16, -13]], '#57506e', 2.2); for (const a of [-17, 0, 17]) { ell(a, -5, 6, 6, '#3c3454'); ell(a, -5, 2.6, 2.6, '#b9b4d0'); } rr(-20, -22, 38, 10, 3, grad(0, -22, 0, -12, [[0, '#fbf0dc'], [1, '#c29a8a']])); rr(2, -30, 14, 9, [5, 5, 1, 1], '#e8ecfa'); rr(5, -28, 9, 5, 2, '#4a5a96'); line([[-12, -22], [-14, -36]], '#d8d4e8', 1.4); ell(-14, -37, 3.4, 2.2, '#d8d4e8'); line([[-4, -22], [-4, -26]], '#d8d4e8', 1); ell(-4, -27, 1.6, 1.6, '#ff8b6a'); ell(19, -17, 2, 2, '#ffe6a0'); }); }
function redDust() {
  reseed(6); haze('#000000', 0);
  const cx = 1704, cy = 282, r = 150, TILT = .52;
  glow(cx, cy, 250, '#ff9a68', .34);
  const disc = () => g.arc(cx, cy, r, 0, TAU);
  // point on the sphere (lon, lat) seen from a little above
  const pr = (lo, la) => { const x = Math.cos(la) * Math.sin(lo), y = Math.sin(la), z = Math.cos(la) * Math.cos(lo); return [cx + r * x, cy - r * (y * Math.cos(TILT) - z * Math.sin(TILT)), y * Math.sin(TILT) + z * Math.cos(TILT)]; };
  const curve = (f, col, w, a = 1) => { let on = false; g.beginPath(); for (let i = 0; i <= 90; i++) { const p = pr(...f(i / 90)); if (p[2] > 0) { on ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); on = true; } else on = false; } stroke(col, w, a); };
  const cap = (lo, la, rad, k = 1) => { const pts = []; for (let i = 0; i < 28; i++) { const t = i / 28 * TAU, p = pr(lo + Math.cos(t) * rad * k / Math.cos(la), la + Math.sin(t) * rad * k); if (p[2] < 0) return null; pts.push(p); } return pts; };
  g.beginPath(); disc(); fill(grad(cx - r, cy - r * .4, cx + r * .7, cy + r * .8, [[0, '#f4ac72'], [.5, '#cc664c'], [1, '#8c3c4e']]));
  clip(disc, () => {
    for (const [la, col, w] of [[.62, '#e8905c', 16], [.3, '#a84850', 11], [-.05, '#dd7c52', 18], [-.38, '#9c4250', 14]]) curve(t => [-Math.PI + t * TAU, la + .09 * Math.sin(t * 19 + la * 7) + .04 * Math.sin(t * 43)], col, w, .5);
    for (const [lo, la, rad] of [[-.75, .1, .17], [.62, -.08, .13], [-.15, -.42, .2], [.95, .5, .15], [-1.15, .55, .12], [.35, -.66, .12], [-.9, -.45, .09], [1.2, -.3, .14], [.1, .06, .06], [-.45, .34, .05], [1.3, .15, .08]]) {
      const o = cap(lo, la, rad, 1.25), i = cap(lo, la, rad), f = cap(lo, la - rad * .18, rad, .7); if (!o || !i || !f) continue;
      poly(o, '#d8805a'); poly(i, '#8a3a4a'); poly(f, '#b85c50'); line([...i.slice(15), i[0]], '#ffc490', 1.6, .85);
    }
    for (let i = 0; i < 420; i++) { const p = pr(R(-1.6, 1.6), R(-1, 1.3)); if (p[2] > 0) ell(p[0], p[1], R(.8, 2.4) * (.4 + p[2]), R(.5, 1.2), R() < .5 ? '#f6b07c' : '#843a4c'); }
    curve(t => [-.55 + t * 1.15 + .12 * Math.sin(t * 9), .54 - t * 1.45], '#f8c090', 4.5, .85);
    // terminator: lit by the morning sun low on the left
    const sh = g.createRadialGradient(cx - r * .75, cy - r * .2, r * .7, cx - r * .55, cy - r * .1, r * 1.75); sh.addColorStop(0, 'rgba(32,22,70,0)'); sh.addColorStop(.55, 'rgba(32,22,70,.12)'); sh.addColorStop(.82, 'rgba(32,22,70,.62)'); sh.addColorStop(1, 'rgba(24,20,66,.82)'); g.fillStyle = sh; g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  });
  g.beginPath(); g.arc(cx, cy, r - 1, Math.PI * .62, Math.PI * 1.5); stroke('#ffdcac', 2.8, .95);
  // things standing on the horizon, turned to the surface normal
  const rim = (a, fn, k = 1) => { g.save(); g.translate(cx + Math.sin(a) * (r - 3), cy - Math.cos(a) * (r - 3)); g.rotate(a); g.scale(k, k); fn(); g.restore(); };
  rim(-.86, () => { line([[0, 0], [0, -14]], '#d8d4e8', 2.4); P('M -17 -29 Q -5 -5 19 -16 Z', '#e8ecfa'); line([[1, -18], [10, -32]], '#d8d4e8', 1.2); ell(10, -33, 2, 2, '#ffd37c'); });
  rim(-.55, () => moduleHab(0, 0, 48, 20)); rim(-.2, () => dome(0, 0, 30)); rim(.09, () => dome(0, 0, 17, { t: 1.15 }));
  rim(.34, () => { line([[0, 0], [0, -62]], '#d8d4e8', 2); for (let y = -54; y < -4; y += 11) line([[-5, y + 9], [0, y], [5, y + 9]], '#d8d4e8', .9); ell(0, -64, 3, 3, '#ff8b6a'); glow(0, -64, 16, '#ff8b6a', .7); });
  rim(.62, () => moduleHab(0, 0, 44, 19)); rim(.9, () => { for (const x of [-18, 8]) solar(x, 0, .85); });
  // base on the upper face
  const on = (lo, la) => pr(lo, la);
  const at = (lo, la, fn) => { const [x, y] = on(lo, la); fn(x, y); };
  line([on(-.55, .55), on(-.2, .5), on(.12, .56), on(.45, .48)].map(p => [p[0], p[1] - 4]), '#d0ccdc', 6);
  at(-.55, .55, (x, y) => dome(x, y, 20)); at(-.2, .5, (x, y) => dome(x, y, 27)); at(.14, .56, (x, y) => moduleHab(x, y, 46, 20)); at(.5, .46, (x, y) => dome(x, y, 15));
  for (const [lo, la] of [[.34, .2], [.52, .2], [.7, .2], [.36, .03], [.55, .03]]) at(lo, la, (x, y) => solar(x, y, .82));
  at(-.4, .08, (x, y) => rover(x, y, 1.05)); at(-.02, .05, (x, y) => astronaut(x, y, 1.15)); at(-.72, .28, (x, y) => astronaut(x, y, .85));
  at(.1, .2, (x, y) => { line([[x, y], [x, y - 24]], '#e8ecfa', 1.3); P(`M ${x} ${y - 24} l 15 3 l -15 6 Z`, '#7fd8c8'); });
  ell(1490, 133, 17, 17, grad(1473, 116, 1507, 150, [[0, '#fff4ea'], [1, '#9aa0c8']])); ell(1486, 129, 4, 3.5, '#c4b4cc'); ell(1497, 140, 2.6, 2.3, '#b4a4c0');
  { const tr = g.createLinearGradient(0, 250, 0, 420); tr.addColorStop(0, 'rgba(255,246,232,.75)'); tr.addColorStop(1, 'rgba(255,246,232,0)'); g.beginPath(); g.moveTo(1494, 420); g.quadraticCurveTo(1464, 320, 1480, 250); stroke(tr, 2.6); } local(1482, 236, 1, () => { g.rotate(.14); P('M 0 -18 Q 8 -8 6 10 L -6 10 Q -8 -8 0 -18 Z', '#f4f2fc'); P('M -6 2 L -12 13 L -6 10 Z', '#d9694e'); P('M 6 2 L 12 13 L 6 10 Z', '#d9694e'); ell(0, -4, 3, 3, '#4a5a96'); P('M -4 11 Q 0 30 4 11 Z', '#ffd37c'); });
}
