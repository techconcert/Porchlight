// ---- core: seeded random, canvas, pen and wash helpers. Drawn at 2x, downsampled at the end.
const S = 2, W = 1920, H = 1080;
let seed = 41;
const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const u = seed / 2147483647; return b === undefined ? u * a : a + u * (b - a); };
const reseed = (s) => { seed = s * 7919 + 13; rnd(); rnd(); };
const pick = (a) => a[Math.floor(rnd(a.length))];
const layer = () => { const c = document.createElement('canvas'); c.width = W * S; c.height = H * S; const g = c.getContext('2d'); g.scale(S, S); g.lineJoin = g.lineCap = 'round'; return g; };
const g = layer();
const INK = '#4b2e25';
const TAU = Math.PI * 2;

function path(pts, close = true, c = g) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); if (close) c.closePath(); }
// smooth closed/open curve through points
function smooth(pts, close = true, c = g) {
  const n = pts.length; c.beginPath();
  if (close) { c.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2); for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); } c.closePath(); }
  else { c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < n - 1; i++) { const p = pts[i], q = pts[i + 1]; c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); } c.lineTo(pts[n - 1][0], pts[n - 1][1]); }
}
function fill(col, c = g) { c.fillStyle = col; c.fill(); }
function ink(w = 1.3, col = INK, c = g) { c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
function shape(pts, col, w = 1.3, sm = false, stroke = INK) { (sm ? smooth : path)(pts, true); fill(col); if (w) ink(w, stroke); }
function line(x1, y1, x2, y2, w = 1, col = INK, c = g) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); ink(w, col, c); }
function curve(x1, y1, cx, cy, x2, y2, w = 1, col = INK) { g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(cx, cy, x2, y2); ink(w, col); }
function ell(x, y, rx, ry, col, w = 0, rot = 0, stroke = INK) { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); if (col) fill(col); if (w) ink(w, stroke); }
function rect(x, y, w, h, col, lw = 1.2) { path([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]); if (col) fill(col); if (lw) ink(lw); }
// hatch inside the current path
function hatch(makePath, x0, y0, x1, y1, gap, ang, col = 'rgba(75,46,37,.45)', w = .7) {
  g.save(); makePath(); g.clip();
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = Math.hypot(x1 - x0, y1 - y0) / 2 + 2, ca = Math.cos(ang), sa = Math.sin(ang);
  for (let d = -r; d <= r; d += gap) { const j = rnd(-.5, .5); line(cx - ca * r - sa * d, cy - sa * r + ca * d, cx + ca * r - sa * (d + j), cy + sa * r + ca * (d + j), w, col); }
  g.restore();
}
function clipped(makePath, fn) { g.save(); makePath(); g.clip(); fn(); g.restore(); }
function shadow(x, y, rx, ry, a = .22) { ell(x + rx * .18, y, rx, ry, `rgba(70,45,50,${a})`); }
// watercolour: soft blobs of one pigment
function wash(x, y, rx, ry, rgb, a = .5, blur = 24, c = g) {
  // soft irregular pigment: a few overlapping radial gradients (far faster than canvas blur)
  const soft = blur * 1.5;
  for (let i = 0; i < 4; i++) {
    const ox = i ? rnd(-rx, rx) * .28 : 0, oy = i ? rnd(-ry, ry) * .28 : 0, kx = (i ? rnd(.6, .85) : 1) * rx + soft, ky = (i ? rnd(.6, .85) : 1) * ry + soft;
    c.save(); c.translate(x + ox, y + oy); c.scale(kx, ky);
    const gr = c.createRadialGradient(0, 0, 0, 0, 0, 1), al = i ? a * .45 : a * .9, edge = Math.max(.15, 1 - 2 * soft / Math.min(kx, ky));
    gr.addColorStop(0, `rgba(${rgb},${al})`); gr.addColorStop(edge, `rgba(${rgb},${al})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = gr; c.fillRect(-1, -1, 2, 2); c.restore();
  }
}
function mottle(x, y, rx, ry, rgb, n, a = .08) { for (let i = 0; i < n; i++) wash(x + rnd(-rx, rx), y + rnd(-ry, ry), rnd(10, 45), rnd(8, 30), rgb, rnd(a * .4, a * 1.6), 5); }
// fractal coastline
function rough(pts, amp = .16, depth = 3, close = true) {
  let p = pts;
  for (let d = 0; d < depth; d++) { const q = []; const n = close ? p.length : p.length - 1; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1], k = rnd(-amp, amp); q.push(a, [(a[0] + b[0]) / 2 - dy * k, (a[1] + b[1]) / 2 + dx * k]); } if (!close) q.push(p[p.length - 1]); p = q; amp *= .85; }
  return p;
}
