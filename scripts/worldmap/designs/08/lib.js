let g; // 2d context
let seed = 7;
const R = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const u = (seed - 1) / 2147483646; return b === undefined ? u * a : a + u * (b - a); };
const pick = a => a[Math.floor(R(a.length))];
const reseed = s => { seed = s * 7919 + 13; R(); R(); };
const TAU = Math.PI * 2;
// atmosphere: every colour passes through the current haze
let HZ = '#cfd8e6', HT = 0;
const haze = (c, t) => { HZ = c; HT = t; };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function C(h, a = 1) {
  if (h[0] !== '#') return h;
  const c = rgb(h), z = rgb(HZ);
  return `rgba(${c.map((v, i) => Math.round(v + (z[i] - v) * HT)).join(',')},${a})`;
}
const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const shade = (h, k) => k < 0 ? mix(h, '#2c3f58', -k) : mix(h, '#fff1cf', k);
function grad(x0, y0, x1, y1, stops) { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(s => gr.addColorStop(s[0], C(s[1], s[2] ?? 1))); return gr; }
function glow(x, y, r, col, a) { const gr = g.createRadialGradient(x, y, 0, x, y, r); const c = rgb(col).join(','); gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
const fill = (f) => { g.fillStyle = typeof f === 'string' ? C(f) : f; g.fill(); };
function stroke(col, w, a = 1) { g.strokeStyle = typeof col === 'string' ? C(col, a) : col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); }
function path(pts, close = true) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); if (close) g.closePath(); }
function poly(pts, f) { path(pts); fill(f); }
function line(pts, col, w, a) { path(pts, false); stroke(col, w, a); }
// path mini language: "M x y L x y Q ... C ... Z" with offset/scale
function P(d, f) { const p = new Path2D(d); g.fillStyle = typeof f === 'string' ? C(f) : f; g.fill(p); return p; }
function S(d, col, w, a = 1) { g.strokeStyle = C(col, a); g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(new Path2D(d)); }
function ell(x, y, rx, ry, f, rot = 0, a0 = 0, a1 = TAU) { g.beginPath(); g.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, a0, a1); fill(f); }
function rr(x, y, w, h, r, f) { g.beginPath(); g.roundRect(x, y, w, h, r); fill(f); }
const shadow = (x, y, rx, ry = rx * .22, a = .22) => { g.beginPath(); g.ellipse(x + rx * .18, y, rx, ry, 0, 0, TAU); g.fillStyle = `rgba(52,48,66,${a})`; g.fill(); };
function local(x, y, s, fn, flip = 1) { g.save(); g.translate(x, y); g.scale(s * flip, s); fn(); g.restore(); }
function clip(p, fn) { g.save(); if (p instanceof Path2D) g.clip(p); else { g.beginPath(); p(); g.clip(); } fn(); g.restore(); }
// monotone-ish catmull-rom ridge: y(x)
function ridge(pts) {
  const f = x => {
    let i = 0; while (i < pts.length - 2 && x > pts[i + 1][0]) i++;
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const h = p2[0] - p1[0], t = Math.min(1, Math.max(0, (x - p1[0]) / h));
    const m1 = (p2[1] - p0[1]) / (p2[0] - p0[0] || 1) * h, m2 = (p3[1] - p1[1]) / (p3[0] - p1[0] || 1) * h;
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2;
  };
  f.x0 = pts[0][0]; f.x1 = pts[pts.length - 1][0];
  f.pts = () => { const a = []; for (let x = f.x0; x < f.x1; x += 4) a.push([x, f(x)]); a.push([f.x1, f(f.x1)]); return a; };
  return f;
}
function land(f, bottom, col0, col1, depth = 200, rim = .35) {
  const pts = f.pts(); const top = Math.min(...pts.map(p => p[1]));
  path([...pts, [f.x1, bottom], [f.x0, bottom]]); fill(grad(0, top, 0, top + depth, [[0, col0], [1, col1]]));
  if (rim) line(pts, shade(col0, .5), 2.2, rim);
}
// soft brush flecks below a ridge (grass, sand, snow grain)
function flecks(f, x0, x1, d0, d1, n, col, len = 6, a = .5, w = 1.3) {
  for (let i = 0; i < n; i++) { const x = R(x0, x1), y = f(x) + R(d0, d1), l = R(len * .5, len); line([[x, y], [x + R(-1.5, 1.5), y - l]], col, w, a); }
}
function tuft(x, y, s, col) { for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(x + i * 1.6 * s, y); g.quadraticCurveTo(x + i * 2 * s, y - 5 * s, x + i * 3.6 * s, y - (8 - Math.abs(i) * 1.6) * s); stroke(col, 1.3 * s); } }
function flowers(x, y, w, h, n, cols) { for (let i = 0; i < n; i++) { const a = R(x, x + w), b = R(y, y + h); line([[a, b], [a, b + 3]], '#4f7a48', 1); ell(a, b, 2, 1.8, pick(cols)); } }
function rock(x, y, s, col = '#9a95a8') { shadow(x, y, 12 * s, 3 * s, .18); P(`M ${x - 11 * s} ${y} Q ${x - 11 * s} ${y - 9 * s} ${x - 3 * s} ${y - 11 * s} Q ${x + 9 * s} ${y - 12 * s} ${x + 12 * s} ${y} Z`, col); P(`M ${x - 9 * s} ${y - 4 * s} Q ${x - 7 * s} ${y - 10 * s} ${x + 1 * s} ${y - 10.5 * s} L ${x - 2 * s} ${y - 6 * s} Z`, shade(col, .35)); }
// leafy clump tree: lit from upper left
function blob(x, y, r, col, leaves = true) {
  const lobes = 9; g.beginPath();
  for (let i = 0; i <= lobes; i++) { const a = i / lobes * TAU, b = (i - .5) / lobes * TAU; const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * .82; if (!i) g.moveTo(px, py); else g.quadraticCurveTo(x + Math.cos(b) * r * 1.3, y + Math.sin(b) * r * 1.07, px, py); }
  g.save(); g.clip(); g.fillStyle = grad(x - r, y - r, x + r * .7, y + r, [[0, shade(col, .28)], [.5, col], [1, shade(col, -.34)]]); g.fillRect(x - r * 1.4, y - r * 1.4, r * 2.8, r * 2.8);
  if (leaves) { const n = Math.min(140, Math.floor(r * r / 9)); for (let i = 0; i < n; i++) { const a = R(TAU), d = Math.sqrt(R()) * r, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * .85; const lit = (px - x) + (py - y) < R(-r, r * .4); const s = R(2, 3.6) * Math.min(1.5, .6 + r / 50); ell(px, py, s, s * .55, shade(col, lit ? R(.2, .45) : -R(.15, .35)), R(-.9, .9)); } }
  g.restore();
}
function tree(x, y, s, col = '#5f9457') {
  shadow(x, y, 13 * s, 3.5 * s);
  P(`M ${x - 2.6 * s} ${y} Q ${x - 1 * s} ${y - 8 * s} ${x - 1.6 * s} ${y - 17 * s} L ${x + 1.6 * s} ${y - 17 * s} Q ${x + 1 * s} ${y - 8 * s} ${x + 2.8 * s} ${y} Z`, '#77534a');
  blob(x - 6 * s, y - 19 * s, 9 * s, shade(col, -.1)); blob(x + 7 * s, y - 20 * s, 9 * s, col); blob(x, y - 27 * s, 11.5 * s, shade(col, .08));
}
function cypress(x, y, h, col = '#4d7f58') { shadow(x, y, h * .18, 3); line([[x, y], [x, y - 6]], '#6b4a44', 3); P(`M ${x} ${y - h} C ${x + h * .26} ${y - h * .6} ${x + h * .24} ${y - 3} ${x} ${y - 4} C ${x - h * .24} ${y - 3} ${x - h * .24} ${y - h * .6} ${x} ${y - h} Z`, grad(x - h * .2, 0, x + h * .2, 0, [[0, shade(col, .25)], [1, shade(col, -.3)]])); for (let i = 0; i < h / 2.5; i++) { const t = R(.1, .85), px = x + R(-1, 1) * h * .13 * Math.sin(t * 2.6 + .4), py = y - 4 - t * h * .85; line([[px, py], [px + 2, py + 3]], shade(col, px < x ? .25 : -.25), 1.4); } }
function person(x, y, s, col, o = {}) {
  shadow(x, y, 4 * s, 1.2 * s, .2);
  line([[x - 1.4 * s, y - 5 * s], [x - 1.8 * s, y]], '#4a3b55', 1.8 * s); line([[x + 1.4 * s, y - 5 * s], [x + 2 * s, y]], '#4a3b55', 1.8 * s);
  P(`M ${x - 3.4 * s} ${y - 4.5 * s} Q ${x - 2.8 * s} ${y - 13 * s} ${x} ${y - 12.5 * s} Q ${x + 2.8 * s} ${y - 13 * s} ${x + 3.4 * s} ${y - 4.5 * s} Z`, col);
  ell(x, y - 15 * s, 2.7 * s, 2.9 * s, o.skin ?? '#eab894'); ell(x, y - 16.4 * s, 3 * s, 1.9 * s, o.hair ?? '#5b3b36');
}
function smoke(x, y, s = 1, col = '#fff6ea') { for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(x + i * i * .9 * s + R(-2, 2), y - i * 9 * s, (3 + i * 1.5) * s, 0, TAU); g.fillStyle = C(col, .5 - i * .07); g.fill(); } }
function bird(x, y, s, col = '#4b4368') { g.beginPath(); g.moveTo(x - 8 * s, y - 1 * s); g.quadraticCurveTo(x - 4 * s, y - 5 * s, x, y); g.quadraticCurveTo(x + 4 * s, y - 5 * s, x + 8 * s, y - 2 * s); stroke(col, 1.6 * s); }
function cloud(x, y, w, col = '#fff4e6', a = 1, under = '#ecd0b4') {
  if (w < 2) return;
  const h = w * .2; g.save(); g.globalAlpha = a; const p = new Path2D(); const n = 4 + Math.floor(R(3));
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, r = h * (.3 + Math.sin(t * Math.PI) * R(.45, .85)); const cx = x - w * .38 + w * .76 * t + R(-4, 4); p.moveTo(cx + r, y - r * .55); p.arc(cx, y - r * .55, r, 0, TAU); }
  p.moveTo(x + w * .52, y - h * .2); p.ellipse(x, y - h * .2, w * .52, h * .34, 0, 0, TAU);
  g.fillStyle = grad(0, y - h * 1.3, 0, y + h * .2, [[0, col], [.55, col], [1, under]]); g.fill(p, 'nonzero'); g.restore();
}
// front-view house. (x,y) = ground centre
function house(x, y, w, h, o = {}) {
  const wall = o.wall ?? '#f6e3c4', roof = o.roof ?? '#c4604f', rh = o.rh ?? w * .48, ov = w * .12;
  const L = x - w / 2, Rr = x + w / 2, T = y - h;
  shadow(x, y, w * .66, w * .09, .25);
  if (o.chimney !== false) { const cx = x + w * (o.chx ?? .26); g.fillStyle = C('#a8685c'); g.fillRect(cx - 3.5, T - rh * .85, 7, rh * .7); g.fillStyle = C('#6f4852'); g.fillRect(cx - 4.5, T - rh * .85 - 3, 9, 4); if (o.smoke) smoke(cx, T - rh * .85 - 9, .8); }
  const wg = grad(L, 0, Rr, 0, [[0, shade(wall, .18)], [.65, wall], [1, shade(wall, -.2)]]);
  const front = o.gable ?? true;
  if (front) poly([[L, y], [L, T], [x, T - rh], [Rr, T], [Rr, y]], wg); else poly([[L, y], [L, T], [Rr, T], [Rr, y]], wg);
  g.fillStyle = C(shade(wall, -.42)); g.fillRect(L - 1, y - 4, w + 2, 4);
  for (let i = 0; i < w / 6; i++) { g.fillStyle = C(shade(wall, -.25)); g.fillRect(L + i * 6 + R(0, 2), y - 3.5, 3, 2); }
  if (o.timber) { const tc = o.timber; line([[L + 1.5, y - 4], [L + 1.5, T]], tc, 2.4); line([[Rr - 1.5, y - 4], [Rr - 1.5, T]], tc, 2.4); line([[L, T + 1], [Rr, T + 1]], tc, 2.4); line([[L + 2, T + 3], [L + w * .2, T + h * .45]], tc, 1.6); line([[Rr - 2, T + 3], [Rr - w * .2, T + h * .45]], tc, 1.6); }
  // door
  const dw = Math.max(7, w * .19), dh = Math.min(h * .62, dw * 1.8), dx = x + (o.dx ?? 0) * w;
  g.beginPath(); g.roundRect(dx - dw / 2 - 1.5, y - dh - 2, dw + 3, dh + 2, [dw / 2 + 1, dw / 2 + 1, 0, 0]); fill(shade(wall, -.45));
  g.beginPath(); g.roundRect(dx - dw / 2, y - dh, dw, dh, [dw / 2, dw / 2, 0, 0]); fill(o.door ?? '#6d4a63'); ell(dx + dw * .25, y - dh * .42, 1, 1, '#ffd98a');
  const win = (wx, wy, ws) => { const lit = o.lit ?? R() < .14; g.fillStyle = C(o.frame ?? '#fff7e8'); g.fillRect(wx - ws / 2 - 1.6, wy - ws * .6 - 1.6, ws + 3.2, ws * 1.2 + 3.2); if (lit) { g.fillStyle = '#ffcf6b'; } else g.fillStyle = C('#55618c'); g.fillRect(wx - ws / 2, wy - ws * .6, ws, ws * 1.2); if (!lit) { g.fillStyle = C('#a9bedd'); g.fillRect(wx - ws / 2, wy - ws * .6, ws * .4, ws * .5); } line([[wx, wy - ws * .6], [wx, wy + ws * .6]], o.frame ?? '#fff7e8', 1); line([[wx - ws / 2, wy], [wx + ws / 2, wy]], o.frame ?? '#fff7e8', 1); g.fillStyle = C(o.sill ?? shade(wall, -.45)); g.fillRect(wx - ws / 2 - 2.5, wy + ws * .6 + 1.4, ws + 5, 2); if (o.boxes) for (let i = 0; i < 4; i++) ell(wx - ws / 2 + i * ws / 3, wy + ws * .6 + 1.5, 2, 1.7, pick(['#e8667a', '#ffb35c', '#5f9457'])); };
  const ws = Math.max(5.5, w * .15), rows = Math.max(1, Math.floor(h / (ws * 2.5)));
  for (let r = 0; r < rows; r++) { const wy = y - h * .52 - (rows > 1 ? (r - .5) * h * .4 : 0); if (!(r === 0 && rows > 1)) win(dx, wy, ws * .9); win(x - w * .31, wy, ws); win(x + w * .31, wy, ws); }
  if (front) {
    if (rh > 17) win(x, T - rh * .28, ws * .75);
    // barge boards with shingle rows
    const th = Math.max(6, w * .11);
    for (const s of [-1, 1]) {
      const a = [x, T - rh - th * .7], b = [x + s * (w / 2 + ov), T + rh * ov / (w / 2) - 1];
      poly([a, b, [b[0] - s * 2, b[1] + th * .75], [x, T - rh + th * .45]], s < 0 ? shade(roof, .14) : shade(roof, -.16));
      const n = Math.floor(w / 7);
      for (let i = 1; i < n; i++) { const t = i / n, px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t; line([[px, py + 1], [px - s * 1.5, py + th * .9]], shade(roof, -.35), 1); }
      line([a, b], shade(roof, .4), 1.4);
    }
  } else {
    const p = [[L - ov, T + 3], [L + w * .08, T - rh * .75], [Rr - w * .08, T - rh * .75], [Rr + ov, T + 3]];
    poly(p, grad(0, T - rh, 0, T + 3, [[0, shade(roof, .2)], [1, shade(roof, -.18)]]));
    clip(() => path(p), () => { let row = 0; for (let yy = T - rh * .75 + 5; yy < T + 3; yy += 5.5, row++) { line([[L - ov, yy], [Rr + ov, yy]], shade(roof, -.3), 1); for (let xx = L - ov + (row % 2) * 4; xx < Rr + ov; xx += 8) line([[xx, yy - 4.5], [xx, yy]], shade(roof, -.22), 1); } });
    line([p[1], p[2]], shade(roof, -.3), 3); line([[L - ov, T + 3.5], [Rr + ov, T + 3.5]], shade(roof, -.42), 2.5);
    if (o.dormer) { const ddx = x + w * .02, dy = T - rh * .12; poly([[ddx - 7, dy], [ddx - 7, dy - 9], [ddx, dy - 15], [ddx + 7, dy - 9], [ddx + 7, dy]], wall); win(ddx, dy - 6, 6); line([[ddx - 9, dy - 8], [ddx, dy - 16], [ddx + 9, dy - 8]], shade(roof, -.3), 3); }
  }
  g.fillStyle = 'rgba(60,30,70,.16)'; g.fillRect(L, T + 2, w, 4);
}

function spline(pts, n = 14) { const out = []; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0, 1].map(j => .5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t3))); } } out.push(pts[pts.length - 1]); return out; }
// water and trails are unions of discs along a spline: edges can never cross or spike
function discs(c, rad, dx = 0, dy = 0) { g.beginPath(); c.forEach((p, i) => { const r = rad(i / (c.length - 1), i); g.moveTo(p[0] + dx + r, p[1] + dy); g.arc(p[0] + dx, p[1] + dy, r, 0, TAU); }); }
function trail(pts, w0, w1, col = '#e9c890') { const c = spline(pts, 30); discs(c, t => (w0 + (w1 - w0) * t) / 2 + 1.4); fill(shade(col, -.2)); discs(c, t => (w0 + (w1 - w0) * t) / 2); fill(col); }
function river(pts, w0, w1, cols = ['#e4f4e4', '#7cc0c0', '#46a0b4'], o = {}) {
  const c = spline(pts, 24), N = c.length - 1;
  const rad = (t, i) => (w0 + (w1 - w0) * Math.pow(t, 1.3)) / 2 * (1 + .09 * Math.sin(i / 13)) + (o.flare ?? 0) * Math.pow(Math.max(0, (t - .8) / .2), 2);
  const bank = o.bank ?? ['#c8b27c', '#e8d4a0'];
  discs(c, (t, i) => rad(t, i) + 2 + 3 * t); fill(bank[0]); discs(c, (t, i) => rad(t, i) + 1 + 1.4 * t); fill(bank[1]);
  const y0 = pts[0][1], y1 = o.y1 ?? pts[pts.length - 1][1];
  discs(c, rad); fill('#3d7f90');
  g.save(); discs(c, rad); g.clip();
  discs(c, rad, 1.5, 4.5); fill(grad(0, y0, 0, y1, [[0, cols[0]], [.45, cols[1]], [1, cols[2]]]));
  for (let i = 0; i < pts.length * 9; i++) { const k = 2 + Math.floor(R(N - 14)), q = R(-.3, .3) * 2 * rad(k / N, k), a = c[k], b = c[k + 8], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d * q, ny = (b[0] - a[0]) / d * q; line([[a[0] + nx, a[1] + ny], [(a[0] + b[0]) / 2 + nx + R(-1, 1), (a[1] + b[1]) / 2 + ny], [b[0] + nx, b[1] + ny]], R() < .65 ? '#f4fffa' : '#2f7088', R(.8, 1.8), .6); }
  g.restore();
  return { c, rad };
}
