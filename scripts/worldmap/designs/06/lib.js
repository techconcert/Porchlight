// Primitives. Light comes from the upper left everywhere.
const C = document.getElementById('c'), g = C.getContext('2d');
const TAU = Math.PI * 2;
let seed = 6061;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const R = (a, b) => a + rnd() * (b - a);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const INK = 'rgba(38,36,66,0.55)';

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const lit = (c, t = .25) => mix(c, '#fff6df', t);
const dim = (c, t = .25) => mix(c, '#2b2a5c', t);
const rgba = (c, a) => `rgba(${hex(c).join(',')},${a})`;

function lg(x0, y0, x1, y1, ...stops) { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => gr.addColorStop(i / (stops.length - 1), s)); return gr; }
function rg(x, y, r, ...stops) { const gr = g.createRadialGradient(x, y, 0, x, y, r); stops.forEach((s, i) => gr.addColorStop(i / (stops.length - 1), s)); return gr; }
function path(pts, close = true) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); if (close) g.closePath(); }
function fill(c) { g.fillStyle = c; g.fill(); }
function stroke(c, w = 1) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); }
function poly(pts, c, ink, w = 1) { path(pts); fill(c); if (ink) stroke(ink, w); }
function ell(x, y, rx, ry, c, rot = 0, ink, w = 1) { g.beginPath(); g.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, TAU); if (c) fill(c); if (ink) stroke(ink, w); }
function line(pts, c, w) { path(pts, false); stroke(c, w); }
function rrect(x, y, w, h, r, c, ink, lw = 1) { g.beginPath(); g.roundRect(x, y, w, h, r); if (c) fill(c); if (ink) stroke(ink, lw); }
function curve(x0, y0, cx, cy, x1, y1, c, w) { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); stroke(c, w); }
function clipped(pathFn, draw) { g.save(); pathFn(); g.clip(); draw(); g.restore(); }
function shadow(x, y, rx, ry = rx * .28, a = .22) { ell(x + rx * .22, y, rx, ry, `rgba(30,40,80,${a})`); }
function glow(x, y, r, c, a = .6) { ell(x, y, r, r, rg(x, y, r, rgba(c, a), rgba(c, 0))); }

// Catmull-Rom through pts
function spline(pts, n = 10, closed = true) {
  const out = [], L = pts.length;
  for (let i = 0; i < (closed ? L : L - 1); i++) {
    const p = (k) => pts[closed ? (k + L) % L : Math.max(0, Math.min(L - 1, k))];
    const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    for (let j = 0; j < n; j++) {
      const t = j / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3)));
    }
  }
  if (!closed) out.push(pts[L - 1]);
  return out;
}
function coast(pts, rough = 5) {
  const s = spline(pts, 14); let a = 0, b = 0;
  return s.map(([x, y]) => { a = a * .7 + R(-1, 1) * .3; b = b * .7 + R(-1, 1) * .3; return [x + a * rough * 2, y + b * rough * 1.6]; });
}
const inPoly = (pts, x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [a, b] = pts[i], [d, e] = pts[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const shift = (pts, dx, dy) => pts.map(([x, y]) => [x + dx, y + dy]);

// Land is drawn in two passes (all bases, then all tops) so that joined places merge into one coast.
function landBase(pts, o) {
  const d = o.depth ?? 18, rock = o.rock || '#b08a6e';
  g.save();
  for (const [w, a] of [[70, .09], [46, .13], [28, .18], [15, .28]]) { path(shift(pts, 0, d * .7)); stroke(`rgba(170,250,228,${a})`, w); }
  path(shift(pts, 10, d + 14)); g.filter = 'blur(9px)'; fill('rgba(16,62,112,0.38)'); g.filter = 'none';
  path(shift(pts, 0, d + 2)); stroke('rgba(255,255,255,0.8)', 6);
  path(shift(pts, 0, d + 4)); g.setLineDash([14, 12, 4, 16]); stroke('rgba(255,255,255,0.4)', 15); g.setLineDash([]);
  for (let k = d; k >= 1; k -= 1.5) { path(shift(pts, 0, k)); fill(mix(rock, '#3f3458', .45 * k / d)); }
  pts.forEach(([x, y], i) => { if (i % 3 === 0) { const len = R(d * .35, d * .95); line([[x, y + 2], [x + R(-2, 2), y + len]], rgba(dim(rock, .55), .55), R(1, 2.4)); if (rnd() < .5) line([[x + 3, y + 3], [x + 4, y + len * .7]], rgba(lit(rock, .5), .5), 1.4); } });
  g.restore();
}
const bounds = (pts) => { const ys = pts.map((p) => p[1]), xs = pts.map((p) => p[0]); return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), pts }; };
function landTop(pts, o) {
  const { x0, x1, y0, y1 } = bounds(pts);
  g.save();
  path(pts); fill(lg(x0, y0, x1 * .6 + x0 * .4, y1, o.top, o.base, o.low));
  clipped(() => path(pts), () => {
    for (let i = 0; i < (o.mottle ?? 130); i++) { const x = R(x0, x1), y = R(y0, y1), r = R(14, 46); ell(x, y, r, r * .5, rg(x, y, r, rgba(pick([o.top, o.low, o.spot || o.base]), .42), rgba(o.base, 0))); }
    path(shift(pts, 4, 6)); stroke(rgba(lit(o.top, .8), .7), 5);
    g.filter = 'blur(10px)'; path(shift(pts, -5, -9)); stroke(rgba(o.shade || '#2f5c5a', .34), 22); g.filter = 'none';
  });
  path(pts); stroke(rgba(lit(o.top, .7), .9), 2.2);
  g.restore();
}
function island(pts, o) { landBase(pts, o); landTop(pts, o); return bounds(pts); }
// A neck of land between two places, shading from one ground into the other.
function neckPts(spine, w) {
  const s = spline(spine, 14, false), L = [], Rr = [];
  s.forEach((p, i) => { const q = s[Math.min(i + 1, s.length - 1)], o = s[Math.max(i - 1, 0)], a = Math.atan2(q[1] - o[1], q[0] - o[0]) + Math.PI / 2, t = i / (s.length - 1), ww = w * (.75 + .55 * Math.abs(t - .5) * 2) + Math.sin(i * .5) * 3 + R(-1.5, 1.5); L.push([p[0] + Math.cos(a) * ww, p[1] + Math.sin(a) * ww]); Rr.push([p[0] - Math.cos(a) * ww, p[1] - Math.sin(a) * ww]); });
  return [...L, ...Rr.reverse()];
}
function neckTop(n) {
  const [a, b] = [n.spine[0], n.spine[n.spine.length - 1]];
  path(n.pts); fill(lg(a[0], a[1], b[0], b[1], rgba(n.from, 0), rgba(n.from, .6), n.from, n.from, n.to, n.to, rgba(n.to, .6), rgba(n.to, 0)));
  const dx = b[0] - a[0], dy = b[1] - a[1], at = (x, y) => ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy);
  clipped(() => path(n.pts), () => { const bb = bounds(n.pts); for (let i = 0; i < 90; i++) { const x = R(bb.x0, bb.x1), y = R(bb.y0, bb.y1), t = at(x, y); if (t > .18 && t < .82) { const c = t + R(-.3, .3) < .5 ? n.from : n.to; ell(x, y, 12, 7, rg(x, y, 12, rgba(c, .7), rgba(c, 0))); } } });
  if (n.road) { const s = spline(n.spine, 14, false); line(s, 'rgba(140,100,70,0.3)', 10); line(s, '#f0d9a8', 7); }
}
function speckle(isl, n, fn) { let k = 0, t = 0; while (k < n && t++ < n * 8) { const x = R(isl.x0, isl.x1), y = R(isl.y0, isl.y1); if (inPoly(isl.pts, x, y) && inPoly(isl.pts, x - 14, y) && inPoly(isl.pts, x + 14, y) && inPoly(isl.pts, x, y + 10) && inPoly(isl.pts, x, y - 6)) { fn(x, y); k++; } } }
const tuft = (c) => (x, y) => { for (let i = -1; i <= 1; i++) curve(x + i * 2.4, y, x + i * 3, y - 3, x + i * 5 + R(-1, 1), y - R(4, 7), c, 1.3); };
const flower = (x, y) => { const c = pick(['#fff4c4', '#ff9fb6', '#ffffff', '#ffd45e', '#c6a8ff']); for (let i = 0; i < 4; i++) { const px = x + R(-6, 6), py = y + R(-3, 3); ell(px, py, 1.9, 1.6, c); ell(px, py, .7, .6, '#e2883a'); } };
const pebble = (x, y, c = '#a9a6b4', s = 1) => { shadow(x, y + 2 * s, 6 * s, 2.4 * s); ell(x, y, 5.5 * s, 3.6 * s, c, R(-.3, .3), INK, .7); ell(x - 1.6 * s, y - 1.2 * s, 2.6 * s, 1.4 * s, lit(c, .5)); };

function ribbon(pts, w, c, edge) { const s = spline(pts, 14, false); line(s, edge || rgba(dim(c, .4), .5), w + 3); line(s, c, w); return s; }
function road(pts, w = 9, c = '#f0d9a8') { const s = ribbon(pts, w, c, 'rgba(140,100,70,0.35)'); s.forEach(([x, y], i) => { if (i % 2) ell(x + R(-w, w) * .35, y + R(-w, w) * .25, R(.8, 1.8), R(.6, 1.2), rgba(pick(['#c9a878', '#fff2cf']), .9)); }); return s; }
function stream(pts, w) { const s = spline(pts, 18, false); line(s, '#dfeacb', w + 7); line(s, '#3d96bc', w + 2); line(s, '#66cbd8', w - 2); s.forEach(([x, y], i) => { if (i % 4 === 0) line([[x - 3, y], [x + 3, y + .6]], 'rgba(255,255,255,0.75)', 1.2); }); return s; }

// ---------- trees ----------
function leafBall(x, y, r, c, n = 26) {
  ell(x, y, r, r * .9, dim(c, .28));
  for (let i = 0; i < n; i++) {
    const a = R(0, TAU), q = Math.sqrt(rnd()) * r * .84, px = x + Math.cos(a) * q, py = y + Math.sin(a) * q * .88;
    const t = ((px - x) + (py - y) * 1.3) / r;
    ell(px, py, r * R(.2, .34), r * R(.18, .28), t < -.45 ? lit(c, .28) : t < .35 ? c : dim(c, .2), R(-.6, .6));
  }
  for (let i = 0; i < n * .5; i++) { const px = x + R(-.75, .3) * r, py = y + R(-.75, 0) * r; curve(px, py, px + 2, py - 2.4, px + 4.4, py, rgba(lit(c, .62), .9), 1.1); }
}
function tree(x, y, s = 1, c = '#4ea35c') {
  shadow(x, y, 13 * s);
  poly([[x - 2.6 * s, y], [x - 1.4 * s, y - 14 * s], [x + 1.4 * s, y - 14 * s], [x + 2.8 * s, y]], '#8a5c46');
  line([[x, y - 9 * s], [x + 5 * s, y - 16 * s]], '#8a5c46', 1.6 * s);
  leafBall(x - 6 * s, y - 17 * s, 9 * s, c, 14); leafBall(x + 6 * s, y - 19 * s, 9 * s, c, 14); leafBall(x, y - 26 * s, 11 * s, lit(c, .08), 20);
}
function blossom(x, y, s = 1) {
  shadow(x, y, 15 * s);
  curve(x, y, x - 3 * s, y - 10 * s, x + 2 * s, y - 20 * s, '#6e4450', 4.4 * s);
  curve(x, y - 10 * s, x - 6 * s, y - 14 * s, x - 9 * s, y - 20 * s, '#6e4450', 2.4 * s);
  const c = pick(['#ff9cc0', '#ffb1cd', '#f788b4']);
  for (const [dx, dy, r] of [[-10, -21, 9], [10, -23, 9.5], [0, -31, 11], [2, -20, 7]]) leafBall(x + dx * s, y + dy * s, r * s, c, 18);
  for (let i = 0; i < 9; i++) ell(x + R(-16, 16) * s, y - R(14, 40) * s, 1.3, 1.3, '#fff2f8');
  for (let i = 0; i < 5; i++) ell(x + R(-22, 22) * s, y + R(-3, 5), 2, 1.1, '#ffc3da', R(0, 3));
}
function spruce(x, y, s = 1, snow = true, c = '#2f6f68') {
  shadow(x, y, 11 * s);
  rrect(x - 2 * s, y - 7 * s, 4 * s, 7 * s, 1, '#6d4b45');
  for (let i = 0; i < 4; i++) {
    const by = y - (5 + i * 9) * s, w = (14 - i * 2.7) * s, h = (15 - i) * s;
    const tier = () => { g.beginPath(); g.moveTo(x, by - h); g.quadraticCurveTo(x - w * .35, by - h * .35, x - w, by); g.quadraticCurveTo(x - w * .6, by - 1, x - w * .45, by + 2.5 * s); g.quadraticCurveTo(x - w * .2, by - s, x, by + 3 * s); g.quadraticCurveTo(x + w * .25, by - s, x + w * .5, by + 2.2 * s); g.quadraticCurveTo(x + w * .65, by - s, x + w, by); g.quadraticCurveTo(x + w * .35, by - h * .35, x, by - h); g.closePath(); };
    tier(); fill(lg(x - w, by, x + w, by, lit(c, .14), c, dim(c, .34)));
    for (let k = -2; k <= 2; k++) line([[x + k * w * .22, by - h * .35], [x + k * w * .3, by - 1]], rgba(dim(c, .5), .45), 1);
    if (snow) { g.beginPath(); g.moveTo(x, by - h); g.quadraticCurveTo(x - w * .3, by - h * .4, x - w * .72, by - h * .12); g.quadraticCurveTo(x - w * .4, by - h * .25, x - w * .2, by - h * .1); g.quadraticCurveTo(x, by - h * .45, x + w * .2, by - h * .28); g.quadraticCurveTo(x + w * .35, by - h * .5, x, by - h); fill('#f4faff'); }
  }
}
function palm(x, y, s = 1, lean = R(-12, 12)) {
  shadow(x + 6 * s, y, 17 * s, 5 * s);
  const tx = x + lean * s, ty = y - R(40, 52) * s;
  for (let i = 0; i < 12; i++) { const t = i / 12, u = 1 - t; const px = u * u * x + 2 * u * t * x + t * t * tx, py = u * u * y + 2 * u * t * (y + (ty - y) * .6) + t * t * ty; ell(px, py, (4 - t * 1.8) * s, 3 * s, i % 2 ? '#a5764c' : '#8c5f42'); }
  const frond = (a, len, c) => {
    const ex = tx + Math.cos(a) * len * s, ey = ty + Math.sin(a) * len * .55 * s + 9 * s, mx = tx + Math.cos(a) * len * .55 * s, my = ty + Math.sin(a) * len * .45 * s - 11 * s;
    g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(mx, my - 4 * s, ex, ey); g.quadraticCurveTo(mx, my + 7 * s, tx, ty + 3 * s); fill(c);
    for (let t = .2; t < .95; t += .12) { const u = 1 - t, px = u * u * tx + 2 * u * t * mx + t * t * ex, py = u * u * ty + 2 * u * t * my + t * t * ey; line([[px, py], [px + Math.cos(a) * 4 * s, py + 7 * s * (1 - t * .4)]], c, 1.5 * s); }
    curve(tx, ty, mx, my, ex, ey, '#b8dc6a', 1);
  };
  [[-2.9, 27], [-.25, 27], [-1.9, 22], [-1.1, 22]].forEach(([a, l]) => frond(a, l, '#2f8358'));
  [[2.7, 26], [.55, 26], [-2.3, 26], [-.8, 27], [-1.55, 16]].forEach(([a, l]) => frond(a, l, pick(['#4aa95a', '#59b660'])));
  for (const [dx, dy] of [[-3, 3], [2, 4], [0, 6]]) ell(tx + dx * s, ty + dy * s, 2.7 * s, 3 * s, '#d5862f', 0, INK, .6);
}

// ---------- small life ----------
function person(x, y, c = pick(['#e2604f', '#3f79c4', '#f2b03a', '#8a5bb8', '#35a58c']), s = 1) {
  shadow(x, y, 4 * s, 1.6 * s);
  line([[x - 1.6 * s, y - 4 * s], [x - 1.8 * s, y]], '#3d3650', 1.8 * s); line([[x + 1.6 * s, y - 4 * s], [x + 2 * s, y]], '#3d3650', 1.8 * s);
  poly([[x - 3.6 * s, y - 3.5 * s], [x - 2.2 * s, y - 10 * s], [x + 2.2 * s, y - 10 * s], [x + 3.6 * s, y - 3.5 * s]], c, INK, .6);
  ell(x, y - 12.8 * s, 3 * s, 3 * s, pick(['#f6c9a0', '#dca47a', '#b87b56']), 0, INK, .5);
  g.beginPath(); g.arc(x, y - 13.6 * s, 3.1 * s, Math.PI, 0); fill(pick(['#5a3b33', '#2e2a3d', '#c9853c']));
}
function fence(pts, c = '#a8774f', h = 8) {
  const s = spline(pts, 8, false); let acc = 0;
  line(s.map(([x, y]) => [x, y - h * .65]), c, 1.6); line(s.map(([x, y]) => [x, y - h * .3]), c, 1.6);
  s.forEach(([x, y], i) => { if (i) acc += Math.hypot(x - s[i - 1][0], y - s[i - 1][1]); if (i === 0 || acc > 8) { line([[x, y], [x, y - h - R(0, 2)]], dim(c, .25), 2.4); acc = 0; } });
}
function lantern(x, y, s = 1) { glow(x, y, 12 * s, '#ffb24a', .55); ell(x, y, 3.6 * s, 4.4 * s, '#ef4d3c', 0, INK, .6); ell(x - s, y - s, 1.2 * s, 2 * s, '#ffc46b'); rrect(x - 2 * s, y - 5.6 * s, 4 * s, 1.8 * s, .5, '#3b2a3a'); rrect(x - 2 * s, y + 3.8 * s, 4 * s, 1.8 * s, .5, '#3b2a3a'); line([[x, y + 5.6 * s], [x, y + 9 * s]], '#f2b63a', 1.2); }
function lanternString(x0, y0, x1, y1, n = 5) { line([[x0, y0 + 16], [x0, y0 - 2]], '#5d3b3e', 2); line([[x1, y1 + 16], [x1, y1 - 2]], '#5d3b3e', 2); const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + 12; curve(x0, y0, mx, my, x1, y1, '#4a3340', 1); for (let i = 1; i < n; i++) { const t = i / n, u = 1 - t; lantern(u * u * x0 + 2 * u * t * mx + t * t * x1, u * u * y0 + 2 * u * t * my + t * t * y1 + 5, .75); } }

// ---------- windows, doors, roofs ----------
function win(x, y, w = 7, h = 8, frame = '#fff3d6', litUp = rnd() < .45, shutters) {
  if (shutters) { rrect(x - w / 2 - 3.6, y - .5, 3, h + 1, .8, shutters, INK, .5); rrect(x + w / 2 + .6, y - .5, 3, h + 1, .8, shutters, INK, .5); }
  if (litUp) glow(x, y + h / 2, w * 1.5, '#ffcf6a', .35);
  rrect(x - w / 2 - 1.2, y - 1.2, w + 2.4, h + 2.4, 1.6, frame, INK, .6);
  rrect(x - w / 2, y, w, h, .8, litUp ? lg(x, y, x, y + h, '#ffe9a3', '#ffb44e') : lg(x, y, x + w, y + h, '#a9d4ee', '#46689c'));
  line([[x, y], [x, y + h]], frame, 1); line([[x - w / 2, y + h / 2], [x + w / 2, y + h / 2]], frame, 1);
  rrect(x - w / 2 - 2, y + h + .8, w + 4, 2, .8, dim(frame, .2));
}
function door(x, y, w = 8, h = 13, c = '#8e4f3c') {
  g.beginPath(); g.roundRect(x - w / 2 - 1.3, y - h - 1.3, w + 2.6, h + 1.3, [w / 2 + 1, w / 2 + 1, 0, 0]); fill('#f7e6c4'); stroke(INK, .6);
  g.beginPath(); g.roundRect(x - w / 2, y - h, w, h, [w / 2, w / 2, 0, 0]); fill(lg(x - w / 2, y, x + w / 2, y, lit(c, .18), dim(c, .2)));
  line([[x, y - h + 3], [x, y - 1]], dim(c, .4), .8); ell(x + w * .22, y - h * .45, .9, .9, '#ffd673'); rrect(x - w / 2 - 2, y - .5, w + 4, 2.2, 1, '#b9aaa4');
}
// textured roof inside polygon
function roofFill(pts, c, style = 'shingle') {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  path(pts); fill(lg(x0, y0, x1, y1, lit(c, .2), c, dim(c, .28)));
  clipped(() => path(pts), () => {
    if (style === 'shingle') for (let r = 0, y = y0 + 4; y < y1 + 5; y += 4.6, r++) for (let x = x0 - (r % 2) * 2.8; x < x1 + 5; x += 5.6) { g.beginPath(); g.arc(x, y - 2.4, 3, .15, Math.PI - .15); stroke(rgba(dim(c, .55), .7), .9); if (rnd() < .18) { g.beginPath(); g.arc(x, y - 3.2, 2.2, .3, Math.PI - .3); stroke(rgba(lit(c, .55), .8), 1); } }
    if (style === 'thatch') { for (let i = 0; i < (x1 - x0) * (y1 - y0) / 9; i++) { const x = R(x0, x1), y = R(y0, y1); line([[x, y], [x + (x - (x0 + x1) / 2) * .05, y + R(3, 8)]], rgba(pick([lit(c, .5), dim(c, .38), '#d89a36']), .75), .9); } for (const f of [.38, .72]) { line([[x0, y0 + (y1 - y0) * f], [x1, y0 + (y1 - y0) * f]], rgba(dim(c, .5), .35), 2.4); } }
    if (style === 'tile') for (let x = x0 + 2; x < x1; x += 4.4) { line([[x, y0 - 2], [x + (x - (x0 + x1) / 2) * .16, y1 + 2]], rgba(dim(c, .5), .9), 1.5); line([[x + 1.6, y0 - 2], [x + 1.6 + (x - (x0 + x1) / 2) * .16, y1 + 2]], rgba(lit(c, .3), .7), 1); }
    if (style === 'snow') { for (let i = 0; i < 16; i++) ell(R(x0, x1), R(y0, y1), R(3, 8), R(1.4, 3), rgba(pick(['#ffffff', '#b9d0ee']), .7)); }
  });
  path(pts); stroke(INK, 1);
}
function chimney(x, y, smoke = true) { rrect(x - 3.5, y - 12, 7, 13, 1, lg(x - 3.5, y, x + 3.5, y, '#c9785f', '#8d4b50'), INK, .6); rrect(x - 4.5, y - 14, 9, 3, 1, '#d9c2b0', INK, .5); if (smoke) for (let i = 0; i < 4; i++) ell(x + 3 + i * 4.5 + R(-1, 1), y - 19 - i * 7, 3 + i * 1.3, 2.6 + i * 1.1, `rgba(255,255,255,${.75 - i * .16})`); }

// Cottage seen from the front, slightly above. gable: front gable; else long side roof.
function cottage(x, y, o = {}) {
  const w = o.w || 40, h = o.h || 24, wall = o.wall || '#f8e7c6', roof = o.roof || '#d8604c', style = o.style || 'shingle';
  shadow(x + 4, y, w * .66, 6, .26);
  const rh = o.rh || h * .78, L = x - w / 2, Rr = x + w / 2, T = y - h;
  const body = o.gable ? [[L, y], [L, T], [x, T - rh], [Rr, T], [Rr, y]] : [[L, y], [L, T], [Rr, T], [Rr, y]];
  poly(body, lg(L, T, Rr, y, lit(wall, .22), wall, dim(wall, .14)), INK, 1);
  rrect(L - 1, y - 4, w + 2, 4.5, 1.5, '#a89694', INK, .6); for (let k = L + 4; k < Rr; k += 7) line([[k, y - 3.5], [k, y]], 'rgba(60,45,70,0.35)', .8);
  if (o.timber) { const t = '#7a4a3a'; [[L + 2, T, L + 2, y - 4], [Rr - 2, T, Rr - 2, y - 4], [L, T + 2, Rr, T + 2], [L + 2, y - 4, L + w * .22, T + 2], [Rr - 2, y - 4, Rr - w * .22, T + 2]].forEach(([a, b, c, d]) => line([[a, b], [c, d]], t, 1.8)); }
  const dx = o.doorAt ?? (o.gable ? 0 : -w * .22);
  door(x + dx, y - 1, o.dw || 8, Math.min(14, h - 7), o.door || pick(['#8e4f3c', '#3d7a83', '#a8473f']));
  const sh = o.shutters;
  if (o.gable) { win(x - w * .31, y - h + 8, 6, 7, undefined, undefined, sh); win(x + w * .31, y - h + 8, 6, 7, undefined, undefined, sh); win(x, T - rh * .42, 7, 7); }
  else { win(x + w * .2, y - h + 7, 7, 8, undefined, undefined, sh); if (w > 46) win(x + w * .38, y - h + 7, 6, 8); }
  if (o.gable) {
    const e = 6, t = 6;
    line([[L - e + 1, T + 6], [x, T - rh + 5], [Rr + e - 1, T + 6]], 'rgba(40,30,60,0.28)', 4);
    roofFill([[L - e, T + 3], [x, T - rh - t], [x, T - rh + 2], [L - e + 3, T + 7]], roof, style);
    roofFill([[x, T - rh - t], [Rr + e, T + 3], [Rr + e - 3, T + 7], [x, T - rh + 2]], dim(roof, .12), style);
    line([[L - e + 3, T + 7], [x, T - rh + 2], [Rr + e - 3, T + 7]], lit(roof, .65), 1.6);
    if (o.chimney) chimney(x + w * .3, T - rh * .42);
  } else {
    if (o.chimney) chimney(x + w * .24, T - rh * .62);
    rrect(L, T, w, 5, 0, 'rgba(40,30,60,0.22)');
    const e = 5;
    roofFill(o.hip ? [[L - e, T + 3], [L + w * .22, T - rh], [Rr - w * .22, T - rh], [Rr + e, T + 3]] : [[L - e, T + 3], [L + 1, T - rh], [Rr - 1, T - rh], [Rr + e, T + 3]], roof, style);
    line([[o.hip ? L + w * .22 : L, T - rh], [o.hip ? Rr - w * .22 : Rr, T - rh]], lit(roof, .5), 3);
    line([[L - e, T + 3], [Rr + e, T + 3]], dim(roof, .45), 2);
    if (o.dormer) { const ax = x + w * .12, ay = T - rh * .25; poly([[ax - 6, ay], [ax - 6, ay - 8], [ax, ay - 14], [ax + 6, ay - 8], [ax + 6, ay]], wall, INK, .7); win(ax, ay - 8, 5, 5); line([[ax - 8, ay - 7], [ax, ay - 15], [ax + 8, ay - 7]], dim(roof, .25), 3); }
  }
}
