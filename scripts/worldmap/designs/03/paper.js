// paper primitives
const W = 1920, H = 1080, S = 2;
const cv = document.getElementById('c'); cv.width = W * S; cv.height = H * S;
const g = cv.getContext('2d'); g.scale(S, S); g.lineJoin = 'round'; g.lineCap = 'round';
let seed = 7;
const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const R = (a, b) => a + rnd() * (b - a);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const TAU = Math.PI * 2;
function shade(c, f) { // f<0 darker, >0 lighter
  const n = parseInt(c.slice(1), 16); let r = n >> 16, gg = (n >> 8) & 255, b = n & 255;
  const t = f < 0 ? [40, 30, 66] : [255, 248, 232], k = Math.abs(f);
  r = Math.round(r + (t[0] - r) * k); gg = Math.round(gg + (t[1] - gg) * k); b = Math.round(b + (t[2] - b) * k);
  return '#' + ((1 << 24) | (r << 16) | (gg << 8) | b).toString(16).slice(1);
}
// fibre texture tile
const fib = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  const im = x.createImageData(512, 512);
  for (let i = 0; i < im.data.length; i += 4) { const v = rnd() < 0.5 ? 255 : 30; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = rnd() * 20; }
  x.putImageData(im, 0, 0);
  for (let i = 0; i < 2600; i++) {
    const px = R(0, 512), py = R(0, 512), a = R(0, TAU), l = R(4, 15);
    x.strokeStyle = rnd() < 0.55 ? `rgba(255,252,240,${R(0.1, 0.35)})` : `rgba(50,35,40,${R(0.05, 0.17)})`; x.lineWidth = R(0.5, 1.1);
    x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * l / 2 + R(-3, 3), py + Math.sin(a) * l / 2 + R(-3, 3), px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
  }
  for (let i = 0; i < 90; i++) { const px = R(0, 512), py = R(0, 512), r = R(12, 40); const gr = x.createRadialGradient(px, py, 0, px, py, r); const col = rnd() < 0.5 ? '255,250,235' : '60,40,60'; gr.addColorStop(0, `rgba(${col},0.07)`); gr.addColorStop(1, `rgba(${col},0)`); x.fillStyle = gr; x.fillRect(px - r, py - r, r * 2, r * 2); }
  return c;
})();
const pat = g.createPattern(fib, 'repeat');
// geometry
function spline(pts, closed = true, step = 5) { // catmull-rom; a point [x,y,1] is a sharp corner
  const out = [], n = pts.length;
  const at = (i) => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p1 = at(i), p2 = at(i + 1); let p0 = at(i - 1), p3 = at(i + 2);
    if (p1[2]) p0 = p1; if (p2[2]) p3 = p2;
    const k = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((d) => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3)));
    }
  }
  if (!closed) out.push(pts[n - 1].slice(0, 2));
  return out;
}
function deckle(pts, amp) {
  if (!amp) return pts;
  let drift = 0;
  return pts.map((p, i) => {
    const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    drift = drift * 0.6 + R(-amp, amp) * 0.7;
    return [p[0] - dy / l * drift, p[1] + dx / l * drift];
  });
}
function path(pts) { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); return p; }
// one glued piece of paper: shadow, colour, fibre, lit cut edge
function piece(p, col, o = {}) {
  const d = o.sh ?? 3;
  g.save();
  if (d) { g.shadowColor = `rgba(35,22,60,${o.sa ?? 0.38})`; g.shadowBlur = d * 2.2 * S; g.shadowOffsetX = d * 0.55 * S; g.shadowOffsetY = d * 0.8 * S; }
  g.fillStyle = col; g.fill(p); g.restore();
  g.save(); g.clip(p);
  if (o.grad) { g.fillStyle = o.grad; g.fill(p); }
  if (o.tex !== 0) { g.globalAlpha = o.tex ?? 0.85; g.fillStyle = pat; g.fill(p); g.globalAlpha = 1; }
  if (o.rim !== 0) {
    const w = o.rim ?? 1.6;
    g.save(); g.translate(w * 0.6, w * 0.8); g.strokeStyle = 'rgba(255,250,232,0.55)'; g.lineWidth = w; g.stroke(p); g.restore();
    g.save(); g.translate(-w * 0.6, -w * 0.8); g.strokeStyle = 'rgba(50,25,70,0.16)'; g.lineWidth = w; g.stroke(p); g.restore();
  }
  g.restore();
}
const poly = (pts, col, o = {}) => piece(path(o.deck ? deckle(spline(pts.map((q) => [q[0], q[1], 1]), true, 6), o.deck) : pts), col, o);
const soft = (pts, col, o = {}) => piece(path(deckle(spline(pts, true, o.step ?? 5), o.deck ?? 0)), col, o);
const rect = (x, y, w, h, col, o = {}) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], col, { sh: 1.5, rim: 1, ...o });
function ell(x, y, rx, ry, col, o = {}) { const p = new Path2D(); p.ellipse(x, y, rx, ry, o.rot ?? 0, 0, TAU); piece(p, col, { rim: 1, sh: 2, ...o }); }
function blobPts(x, y, rx, ry, n = 11, j = 0.14) { const a0 = R(0, TAU); return Array.from({ length: n }, (_, i) => { const a = a0 + i / n * TAU, k = 1 + R(-j, j); return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]; }); }
const blob = (x, y, rx, ry, col, o = {}) => soft(blobPts(x, y, rx, ry, o.n ?? 11, o.j ?? 0.14), col, { deck: 0.6, ...o });
// paper strip along a line
function strip(pts, w, col, o = {}) {
  const c = spline(pts, false, 6), L = [], Rr = [];
  c.forEach((p, i) => {
    const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, t = i / (c.length - 1);
    const hw = (w + ((o.w2 ?? w) - w) * t) / 2 + R(-1, 1) * (o.deck ?? 0);
    L.push([p[0] + nx * hw, p[1] + ny * hw]); Rr.push([p[0] - nx * hw, p[1] - ny * hw]);
  });
  piece(path(L.concat(Rr.reverse())), col, { sh: 1.5, rim: 1, ...o });
}
function line(pts, col, w = 1, smooth = true) { const c = smooth && pts.length > 2 ? spline(pts, false, 4) : pts; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); c.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); }
const dot = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
function glow(x, y, r, col = '255,190,90', a = 0.55) {
  g.save(); g.globalCompositeOperation = 'screen';
  const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore();
}
// run fn in local coords: origin, scale, optional flip
function at(x, y, s, flip, fn) { g.save(); g.translate(x, y); g.scale(flip ? -s : s, s); fn(); g.restore(); }
