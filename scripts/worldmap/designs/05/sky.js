// ---------- night corner and Red Dust ----------
function nightSky() {
  const cx = 1960, cy = -40;
  let gr = g.createRadialGradient(cx, cy, 200, cx, cy, 790);
  gr.addColorStop(0, C.navy2); gr.addColorStop(.45, C.navy); gr.addColorStop(.66, alpha(C.plum, .97)); gr.addColorStop(.82, alpha('#43597a', .7)); gr.addColorStop(1, alpha(C.teal, 0));
  g.fillStyle = gr; g.fillRect(1100, -10, 840, 800);
  g.lineCap = 'round';
  const tone = t => t < .5 ? C.navy : t < .66 ? C.plum2 : t < .76 ? C.plum : t < .86 ? '#4d5a80' : C.teal;
  for (let i = 0; i < 1500; i++) {
    const a = R(1.45, 3.3), r = 180 + Math.pow(rnd(), .7) * 650, t = (r + R(-70, 70)) / 800, col = tone(t);
    const P = []; const span = R(40, 120) / r; for (let k = 0; k <= 4; k++) { const q = a + span * k / 4; P.push([cx + Math.cos(q) * r, cy + Math.sin(q) * r]); }
    const c2 = rnd() < .5 ? lit(col, R(.04, .14)) : dim(col, R(.05, .2));
    for (let b = -1; b <= 1; b++) line(P.map(([x, y]) => [x + b * 2.6, y + b * 2.6]), alpha(c2, R(.18, .45) * (t > .86 ? .5 : 1)), R(1.6, 3.2));
  }
  for (let i = 0; i < 420; i++) { const a = R(1.45, 3.3), r = 100 + Math.pow(rnd(), 1.4) * 700; dot(cx + Math.cos(a) * r, cy + Math.sin(a) * r, R(.4, 1.7) * (r > 640 ? .7 : 1), alpha(C.cream, R(.4, 1))); }
  for (const [x, y, r] of [[1442, 60, 8], [1884, 300, 7], [1484, 226, 5], [1838, 46, 7], [1332, 34, 5], [1376, 168, 6], [1566, 66, 4]]) { line([[x - r, y], [x + r, y]], C.cream, 1.6); line([[x, y - r], [x, y + r]], C.cream, 1.6); dot(x, y, r * .28, C.cream); }
}
function redDust() {
  const cx = 1668, cy = 250, r = 132, top = 228;
  g.save(); g.translate(cx, top); g.scale(.74, .74); g.translate(-cx, -cy);
  let gr = g.createRadialGradient(cx - 14, cy - 14, r * .9, cx - 14, cy - 14, r * 1.3); gr.addColorStop(0, 'rgba(240,140,95,.6)'); gr.addColorStop(1, 'rgba(240,140,95,0)'); dot(cx - 14, cy - 14, r * 1.3, gr);
  const disc = new Path2D(); disc.arc(cx, cy, r, 0, TAU);
  g.save(); g.clip(disc);
  g.fillStyle = '#c8623f'; g.fillRect(cx - r, cy - r, r * 2, r * 2);
  // brush strokes following the latitudes
  for (let i = 0; i < 520; i++) { const lat = R(-1.45, 1.45), lon = R(-1.5, 1.2), P = []; for (let k = 0; k <= 5; k++) { const lo = lon + k * .07; P.push([cx + r * Math.cos(lat) * Math.sin(lo), cy + r * (Math.sin(lat) + .28 * Math.cos(lat) * Math.cos(lo) - .1)]); } line(P, alpha(pick(['#e08a58', '#a84a38', '#d9774a', '#b4523b', '#eaa265']), R(.25, .6)), R(2.5, 8)); }
  for (const [x, y, rx, ry, c] of [[-44, 12, 46, 24, '#a84a38'], [30, 70, 52, 20, '#9c4236'], [54, -18, 30, 34, '#b4523b']]) paint(blob(cx + x, cy + y, rx, ry, .25, 11), alpha(c, .6), { tex: 0, edge: 5 });
  // craters squashed toward the limb
  for (const [dx, dy, a] of [[-.66, .06, 17], [.16, .34, 21], [-.3, .68, 15], [.52, .56, 13], [.7, -.06, 16], [-.14, -.12, 9], [.34, -.4, 8], [-.8, .42, 11], [.06, .86, 14], [-.52, -.34, 8]]) {
    const q = Math.min(.95, Math.hypot(dx, dy)), ry = a * Math.max(.28, Math.sqrt(1 - q * q) * .85);
    g.save(); g.translate(cx + dx * r, cy + dy * r); g.rotate(Math.atan2(dy, dx) + Math.PI / 2);
    dot(0, 0, a * 1.2, '#df8759', ry * 1.25); dot(0, 0, a, '#86392f', ry); dot(0, ry * .26, a * .84, '#b9573c', ry * .68);
    g.strokeStyle = '#f0a874'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, a, ry, 0, .15, Math.PI - .15); g.stroke(); g.restore();
  }
  line(spline([[cx - 112, cy - 34], [cx - 74, cy - 18], [cx - 18, cy - 34], [cx + 22, cy - 16], [cx + 86, cy - 44]], false), alpha(C.gold, .9), 6);
  line(spline([[cx - 18, cy - 34], [cx - 36, cy - 66], [cx - 14, cy - 106]], false), alpha(C.gold, .85), 4.5);
  // terminator
  g.globalCompositeOperation = 'multiply';
  gr = g.createRadialGradient(cx - 62, cy - 66, r * .7, cx - 40, cy - 44, r * 1.78); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.36, 'rgba(238,200,196,1)'); gr.addColorStop(.62, 'rgba(118,66,120,1)'); gr.addColorStop(1, 'rgba(52,32,84,1)'); g.fillStyle = gr; g.fillRect(cx - r, cy - r, r * 2, r * 2);
  g.globalCompositeOperation = 'source-over';
  g.restore();
  g.strokeStyle = alpha('#ffc08a', .9); g.lineWidth = 2.6; g.beginPath(); g.arc(cx, cy, r - 1, 2.7, 5.2); g.stroke();
  const onRim = (a, depth, fn) => { g.save(); g.translate(cx + Math.sin(a) * (r - depth), cy - Math.cos(a) * (r - depth)); g.rotate(a); fn(); g.restore(); };
  onRim(-.86, 5, () => { line([[0, 0], [0, -30]], C.cream2, 2.2); line([[-6, 0], [0, -14], [6, 0]], C.cream2, 1.6); shape('M-13 -34 Q0 -22 13 -34 Q0 -30 -13 -34Z', C.cream, [-14, -36, 28, 14], { n: 3 }); line([[0, -28], [6, -38]], C.cream2, 1.4); dot(6, -39, 2, C.coral); });
  onRim(-.47, 7, () => dome(0, 0, 21));
  onRim(.02, 12, () => dome(0, 0, 36));
  tube([[cx - 46, cy - 101], [cx - 30, cy - 112], [cx - 14, cy - 112]]); tube([[cx + 26, cy - 110], [cx + 42, cy - 108], [cx + 56, cy - 96]]);
  onRim(.52, 8, () => dome(0, 0, 25));
  onRim(.93, 5, () => { for (let i = 0; i < 2; i++) { const x = -18 + i * 26; line([[x + 10, 0], [x + 10, -9]], C.cream2, 1.8); paint([[x, -8], [x + 3, -22], [x + 22, -22], [x + 19, -8]], C.navy, { tex: 0 }); line([[x + 2, -15], [x + 20, -15]], C.teal3, 1); line([[x + 10, -8], [x + 13, -22]], C.teal3, 1); } });
  habModule(cx - 58, cy - 46, 54); habModule(cx + 46, cy - 52, 48);
  dome(cx - 4, cy - 58, 16);
  solar(cx - 24, cy + 8, 3); solar(cx - 42, cy + 28, 4);
  rover(cx - 84, cy - 2);
  astronaut(cx + 12, cy - 30, 1.05); astronaut(cx - 62, cy + 6, .9); astronaut(cx + 58, cy - 8, .95);
  onRim(-1.2, 3, () => astronaut(0, 0, .9));
  g.restore();
  dot(1452, 182, 17, C.cream2); g.save(); const m = new Path2D(); m.arc(1452, 182, 17, 0, TAU); g.clip(m); dot(1462, 188, 17, alpha(C.plum, .55)); dot(1446, 176, 3.6, C.rock); dot(1450, 190, 2.4, C.rock); g.restore();
}
