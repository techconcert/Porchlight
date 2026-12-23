// "The Round World": a coloured-pencil and ink storybook planet. Deterministic canvas drawing.
const W = 1920, H = 1080;
const cv = document.getElementById('c'), g = cv.getContext('2d');
let seed = 1010;
const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const R = (a, b) => a + rnd() * (b - a), pick = a => a[(rnd() * a.length) | 0];
const TAU = Math.PI * 2;
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const hex = a => '#' + a.map(v => Math.max(0, Math.min(255, v | 0)).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
const INK = '#3a2a3c', SHADE = '#3d3470', LITE = '#fff4cf';
const dk = (c, t = .35) => mix(c, SHADE, t), lt = (c, t = .35) => mix(c, LITE, t);

// ---------- core pencil/ink primitives ----------
function path(p, close = true) { g.beginPath(); g.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) g.lineTo(p[i][0], p[i][1]); if (close) g.closePath(); }
function bbox(p) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of p) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; }
function ink(p, w = 1.2, col = INK, close = true, al = .85) {
  g.save(); g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
  for (let pass = 0; pass < 2; pass++) {
    g.lineWidth = pass ? w * .45 : w; g.globalAlpha = pass ? al * .5 : al;
    g.beginPath(); const q = close ? [...p, p[0]] : p;
    g.moveTo(q[0][0] + R(-.5, .5), q[0][1] + R(-.5, .5));
    for (let i = 1; i < q.length; i++) {
      const [x0, y0] = q[i - 1], [x1, y1] = q[i], L = Math.hypot(x1 - x0, y1 - y0);
      if (L > 14) g.quadraticCurveTo((x0 + x1) / 2 + R(-.9, .9), (y0 + y1) / 2 + R(-.9, .9), x1 + R(-.35, .35), y1 + R(-.35, .35));
      else g.lineTo(x1 + R(-.3, .3), y1 + R(-.3, .3));
    }
    g.stroke();
  }
  g.restore();
}
function line(p, w = 1, col = INK, al = .8) { ink(p, w, col, false, al); }
function hatch(x0, y0, x1, y1, ang, sp, col, al, w = .9) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = Math.hypot(x1 - x0, y1 - y0) / 2 + 2;
  const c = Math.cos(ang), s = Math.sin(ang);
  g.strokeStyle = col; g.lineWidth = w; g.globalAlpha = al; g.lineCap = 'round'; g.beginPath();
  for (let o = -r; o < r; o += sp * R(.8, 1.2)) {
    let t = -r + R(0, 6);
    while (t < r) { const L = R(6, 22), j = R(-.7, .7); g.moveTo(cx + c * t - s * (o + j), cy + s * t + c * (o + j)); g.lineTo(cx + c * (t + L) - s * (o - j), cy + s * (t + L) + c * (o - j)); t += L + R(2, 7); }
  }
  g.stroke(); g.globalAlpha = 1;
}
// filled, shaded, hatched, inked polygon
function P(p, col, o = {}) {
  const { w = 1.2, shade = 1, ang = -.9, sp = 3.1, tex, lc = dk(col.length === 7 ? col : INK, .66) } = o;
  const [a, b, c, d] = bbox(p);
  g.save(); path(p); g.fillStyle = col; g.fill(); g.clip();
  if (shade) {
    const gr = g.createLinearGradient(a, b, c, b + (d - b) * .6);
    gr.addColorStop(0, 'rgba(255,240,190,.28)'); gr.addColorStop(.5, 'rgba(255,240,190,0)'); gr.addColorStop(1, 'rgba(62,48,112,.30)');
    g.fillStyle = gr; g.fillRect(a, b, c - a, d - b);
    if ((c - a) * (d - b) > 60 && col.length === 7) {
      hatch(a, b, c, d, ang, sp, dk(col, .3), .55, 1.25);
      hatch(a, b, c, d, ang + .06, sp * 1.7, lt(col, .55), .5, 1.1);
      hatch(a + (c - a) * .6, b, c, d, ang + 1.3, sp * 1.2, dk(col, .55), .4, 1.1);
    }
  }
  if (tex) tex(a, b, c, d);
  g.restore();
  if (w) ink(p, w, lc);
}
const ell = (x, y, rx, ry, n = 0, a0 = 0, a1 = TAU) => { n = n || Math.max(10, Math.min(60, (rx + ry) / 2.2 | 0)); const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([x + Math.cos(a) * rx, y + Math.sin(a) * ry]); } if (Math.abs(a1 - a0 - TAU) < .01) p.pop(); return p; };
const E = (x, y, rx, ry, col, o) => P(ell(x, y, rx, ry), col, o);
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const Q = (x, y, w, h, col, o) => P(rect(x, y, w, h), col, o);
function bez(p0, p1, p2, p3, n = 16) { const out = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; out.push([0, 1].map(k => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k])); } return out; }
function blob(x, y, rx, ry, rough = .14, n = 36) { const p = [], f1 = R(0, 9), f2 = R(0, 9); for (let i = 0; i < n; i++) { const a = i / n * TAU, k = 1 + rough * (Math.sin(a * 3 + f1) * .6 + Math.sin(a * 5 + f2) * .4); p.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); } return p; }
// scalloped outline for foliage and clouds
function scallop(x, y, rx, ry, n, bump = .22) { const p = [], a0 = R(0, 1); for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, b = a0 + (i + 1) / n * TAU; for (let j = 0; j < 6; j++) { const t = j / 6, an = a + (b - a) * t, k = 1 + bump * Math.sin(Math.PI * t) - bump * .5; p.push([x + Math.cos(an) * rx * k, y + Math.sin(an) * ry * k]); } } return p; }
function at(x, y, ang, s, fn) { g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s); fn(); g.restore(); }
function shadow(x, y, rx, ry, al = .25) { g.save(); g.fillStyle = `rgba(50,35,90,${al})`; path(ell(x + rx * .25, y, rx, ry)); g.fill(); g.restore(); }
function glow(x, y, r, col, al) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${col},${al})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
