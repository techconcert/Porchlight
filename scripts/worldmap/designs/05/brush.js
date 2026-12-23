// ---------- brush engine ----------
const cv = document.getElementById('c');
const g = cv.getContext('2d');
let seed = 5151;
const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const R = (a, b) => a + rnd() * (b - a);
const pick = a => a[Math.floor(rnd() * a.length)];
const TAU = Math.PI * 2;
const C = {
  cream: '#f3e5c3', cream2: '#e6d1a6', teal: '#2f8384', teal2: '#1f6370', teal3: '#5fa9a0', tealL: '#9fcabb',
  coral: '#df6f57', coral2: '#b9503f', pink: '#eda38f', ochre: '#dca23e', ochre2: '#b57c2c', gold: '#eec463',
  green: '#2f5d46', green2: '#1f4438', sage: '#86a263', moss: '#5d8552', lime: '#b3b866',
  plum: '#5e3b5c', plum2: '#3d2746', navy: '#232848', navy2: '#171a34',
  snow: '#eef0e4', snowS: '#b9cbcd', rock: '#8c8493', rock2: '#635a72',
  sand: '#eac485', sand2: '#d9a866', wood: '#7a4a38', wood2: '#54312c', glow: '#ffd57a',
};
function rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function mix(a, b, t) { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
const lit = (c, t = .2) => mix(c, '#fff0c4', t);
const dim = (c, t = .25) => mix(c, '#33204a', t);
function alpha(h, a) { if (h[0] !== '#') return h; const [r, gg, b] = rgb(h); return `rgba(${r},${gg},${b},${a})`; }

// smooth closed/open spline through points
function spline(pts, closed = true, n = 8) {
  const out = [], L = pts.length;
  const at = i => closed ? pts[(i % L + L) % L] : pts[Math.max(0, Math.min(L - 1, i))];
  for (let i = 0; i < (closed ? L : L - 1); i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(d => .5 * (2 * p1[d] + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3)));
    }
  }
  if (!closed) out.push(pts[L - 1]);
  return out;
}
function blob(cx, cy, rx, ry, irr = .12, n = 11) {
  const p = [], a0 = R(0, TAU);
  for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, k = 1 + R(-irr, irr); p.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
  return spline(p);
}
// roughen a dense outline so painted edges are a little torn
function rough(pts, amp, step = 7) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / step));
    for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n + R(-amp, amp), a[1] + (b[1] - a[1]) * k / n + R(-amp, amp)]);
  }
  return out;
}
const poly = (pts, closed = true) => { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); if (closed) p.closePath(); return p; };
const bbox = pts => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of pts) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c - a, d - b]; };

// visible brush strokes inside the current clip
function strokes(box, color, { n, len = 18, w = 4, ang = 0, spread = .18, a = .2 } = {}) {
  const [x, y, bw, bh] = box;
  n = n ?? Math.min(2600, Math.ceil(bw * bh / (len * w * 1.6)));
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const px = x + rnd() * bw, py = y + rnd() * bh, an = ang + R(-spread, spread), l = len * R(.5, 1.4);
    const col = rnd() < .5 ? lit(color, R(.12, .3)) : dim(color, R(.08, .2));
    const dx = Math.cos(an) * l / 2, dy = Math.sin(an) * l / 2;
    // a stroke is a few parallel bristle lines
    for (let k = 0; k < 3; k++) {
      const off = (k - 1) * w * .34, ox = -Math.sin(an) * off, oy = Math.cos(an) * off, t = R(.7, 1.05);
      g.strokeStyle = alpha(col, a * R(.6, 1.2)); g.lineWidth = w * .26;
      g.beginPath(); g.moveTo(px - dx * t + ox, py - dy * t + oy); g.quadraticCurveTo(px + ox, py + oy + R(-1, 1), px + dx * t + ox, py + dy * t + oy); g.stroke();
    }
  }
}
// dry-brush edge: broken, jittered restrokes of the outline
function dryEdge(path, color, e) {
  if (e <= 0 || typeof color !== 'string' || color[0] !== '#') return;
  g.save(); g.lineCap = 'butt';
  for (let k = 0; k < 3; k++) {
    g.setLineDash([R(2, 9), R(1, 5), R(5, 16), R(2, 6), R(1, 4), R(3, 8)]);
    g.lineDashOffset = R(0, 40);
    const q = Math.min(e, 3.4);
    g.strokeStyle = alpha(color, .75 - k * .15); g.lineWidth = q * (.9 + k * .3);
    g.save(); g.translate(R(-q, q) * .6, R(-q, q) * .6); g.stroke(path); g.restore();
  }
  g.restore();
}
// main painted shape from points
function paint(pts, color, o = {}) {
  const p = poly(pts), box = bbox(pts);
  g.fillStyle = color; g.fill(p);
  dryEdge(p, color, o.edge ?? 1.6);
  if (o.tex !== 0) {
    const s = Math.sqrt(box[2] * box[3]);
    g.save(); g.clip(p);
    strokes(box, color, { len: Math.max(5, Math.min(34, s * .25)), w: Math.max(2, Math.min(9, s * .06)), a: o.tex ?? .22, ang: o.ang ?? 0, n: o.n });
    g.restore();
  }
  return p;
}
const flat = (pts, color) => { g.fillStyle = color; g.fill(poly(pts)); };
const rect = (x, y, w, h, color, o = {}) => paint([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], color, { edge: .7, ...o });
const oval = (x, y, rx, ry, color, o = {}) => paint(blob(x, y, rx, ry, o.irr ?? .05, o.pn ?? 9), color, { edge: .9, ...o });
function dot(x, y, r, color, ry = r) { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, TAU); g.fill(); }
function line(pts, color, w, dash) { g.save(); g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; if (dash) g.setLineDash(dash); g.stroke(poly(pts, false)); g.restore(); }
// soft cast shadow: light comes low from the upper left
function shadow(x, y, rx, ry = rx * .28, a = .28) { g.save(); g.globalCompositeOperation = 'multiply'; dot(x + rx * .45, y + 1, rx * 1.05, `rgba(94,59,110,${a})`, ry); g.restore(); }
// SVG path drawn in local units, optional mirror
function shape(d, color, box = [-60, -90, 120, 100], o = {}) {
  const p = new Path2D(d);
  g.fillStyle = color; g.fill(p);
  dryEdge(p, color, o.edge ?? .7);
  if (o.tex !== 0) { g.save(); g.clip(p); strokes(box, color, { len: o.len ?? 9, w: o.w ?? 3, a: o.tex ?? .22, ang: o.ang ?? .2, n: o.n ?? 45 }); g.restore(); }
  return p;
}
function at(x, y, s, fn, flip) { g.save(); g.translate(x, y); g.scale(flip ? -s : s, s); fn(); g.restore(); }
