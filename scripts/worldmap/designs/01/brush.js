// Brush engine: seeded noise, splines, watercolour washes, variable-width sepia ink.
const C = document.getElementById('c'); const g = C.getContext('2d');
const INK = '#3b2517';
let _s = 7;
function rnd() { _s |= 0; _s = _s + 0x6D2B79F5 | 0; let t = Math.imul(_s ^ _s >>> 15, 1 | _s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const R = (a, b) => a + rnd() * (b - a);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const seed = (n) => { _s = n * 2654435761 | 0; };
function hash(i, j) { let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * s + (c - a) * t + (a - b - c + d) * s * t; }

function hex(c) { return [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); }
function mix(a, b, t) { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
const lit = (c, t) => mix(c, '#fff6e0', t);
const dk = (c, t) => mix(c, '#2e1c3a', t);
function rgba(c, a) { const [r, gg, b] = hex(c); return `rgba(${r},${gg},${b},${a})`; }

// Catmull-Rom through control points, returns dense polyline
function spline(p, closed = true, step = 6) {
  const out = [], n = p.length, at = (i) => closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))];
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    const k = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let s = 0; s < k; s++) { const t = s / k, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((q) => 0.5 * (2 * b[q] + (-a[q] + c[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (-a[q] + 3 * b[q] - 3 * c[q] + d[q]) * t3))); }
  }
  if (!closed) out.push(p[n - 1]);
  return out;
}
function rough(poly, amp, freq = 0.08) { return poly.map(([x, y]) => [x + (noise(x * freq, y * freq) - .5) * 2 * amp, y + (noise(x * freq + 31, y * freq + 17) - .5) * 2 * amp]); }
function ell(x, y, rx, ry = rx, n = 24, rot = 0) { const p = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a) * rx, s = Math.sin(a) * ry; p.push([x + c * Math.cos(rot) - s * Math.sin(rot), y + c * Math.sin(rot) + s * Math.cos(rot)]); } return p; }
// scalloped cloud / foliage outline
function scallop(x, y, rx, ry, lobes, depth = .16, ph = 0) { const p = [], n = lobes * 7; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + ph; const k = 1 - depth + depth * 1.6 * Math.pow(Math.abs(Math.sin((i / n) * Math.PI * lobes)), .6); p.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); } return p; }
function bbox(p) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of p) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; }
function trace(p, close = true) { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (close) g.closePath(); }

// granulation + paper textures
function texCanvas(size, fn) { const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), im = x.createImageData(size, size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const v = fn(i, j); const k = (j * size + i) * 4; im.data[k] = v[0]; im.data[k + 1] = v[1]; im.data[k + 2] = v[2]; im.data[k + 3] = v[3]; } x.putImageData(im, 0, 0); return c; }
const tnoise = (i, j, cell, size) => { const x = i / cell, y = j / cell, n = size / cell, a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, h = (p, q) => hash((p % n) + cell * 97, (q % n) + cell * 13);
  const s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v); return h(a, b) * (1 - s) * (1 - t) + h(a + 1, b) * s * (1 - t) + h(a, b + 1) * (1 - s) * t + h(a + 1, b + 1) * s * t; };
const GRAN = texCanvas(512, (i, j) => { const n = tnoise(i, j, 4, 512) * .34 + tnoise(i, j, 16, 512) * .36 + tnoise(i, j, 64, 512) * .3; const v = Math.max(0, n - .47) * 1.6; return [70, 50, 60, Math.min(255, v * 255)]; });
let GP;
function gran(alpha, box) { if (!GP) GP = g.createPattern(GRAN, 'repeat'); g.save(); g.globalAlpha = alpha; g.globalCompositeOperation = 'multiply'; g.fillStyle = GP; const [a, b, c, d] = box; g.fillRect(a - 2, b - 2, c - a + 4, d - b + 4); g.restore(); }

// loose dip-pen line: thin, wandering, broken where the hand lifts
const PEN = '#2f2646';
function ink(p, w = 1.4, o = {}) {
  if (p.length < 2) return;
  const loose = !o.color;
  let pts = o.closed ? [...p, p[0]] : p;
  if (pts.length === 2) pts = [pts[0], [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2], pts[1]];
  const acc = [0]; for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = acc[acc.length - 1] || 1;
  g.fillStyle = o.color || PEN; g.globalAlpha = o.alpha ?? .88;
  let A = [], B = [];
  const flushSeg = () => { if (A.length > 1) { trace([...A, ...B.reverse()]); g.fill(); } A = []; B = []; };
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    if (loose && L > 34 && noise(acc[i] * .05 + pts[0][0] * .7, pts[0][1] * .37) > .7) { flushSeg(); continue; }
    let k = w * (loose ? (.25 + 1.25 * noise(acc[i] * .08 + pts[0][0], pts[0][1] * .13)) : 1);
    if (!o.closed && o.taper !== false) k *= Math.min(1, .25 + Math.min(acc[i], L - acc[i]) / (L * .25 + .01));
    const off = loose ? (noise(acc[i] * .045 + 9, pts[0][0] * .11) - .5) * 1.8 : 0;
    const x = pts[i][0] + nx * off, y = pts[i][1] + ny * off;
    A.push([x + nx * k / 2, y + ny * k / 2]); B.push([x - nx * k / 2, y - ny * k / 2]);
  }
  flushSeg(); g.globalAlpha = 1;
}
const line = (pts, w, o) => ink(pts, w, o);
const curve = (pts, w, o) => ink(spline(pts, false, 4), w, o);
const PAPER = '#fdfaf2';

// a small watercolour object: white paper, transparent pigment, light left bare, pooled shadow, dried rim
function paint(p, col, o = {}) {
  const [a, b, c, d] = bbox(p); if (c - a < .5 || d - b < .5) return;
  const W = c - a, H = d - b, big = W * H > 350;
  g.save(); trace(p); g.fillStyle = rgba(PAPER, o.opaque ?? .97); g.fill();
  g.globalCompositeOperation = 'multiply';
  trace(rough(p, big ? 1.3 : .5, .12)); g.fillStyle = rgba(col, .9); g.fill();
  g.globalCompositeOperation = 'source-over'; trace(p); g.clip();
  if (big) {
    const lx = a + W * R(.15, .4), ly = b + H * R(.1, .35), r = Math.max(W, H) * R(.45, .7);
    const q = g.createRadialGradient(lx, ly, 0, lx, ly, r); q.addColorStop(0, rgba(PAPER, (o.light ?? .42) * 1.5)); q.addColorStop(.6, rgba(PAPER, (o.light ?? .42) * .6)); q.addColorStop(1, rgba(PAPER, 0)); g.fillStyle = q; g.fillRect(a, b, W, H);
  }
  g.globalCompositeOperation = 'multiply';
  { const q = g.createLinearGradient(a + W * .25, b, c, d); q.addColorStop(.45, rgba('#6a55a8', 0)); q.addColorStop(1, rgba('#6a55a8', (o.shade ?? .24) * 1.25)); g.fillStyle = q; g.fillRect(a, b, W, H); }
  if (big) for (let i = 0; i < 2; i++) blot(R(a, c), R(b, d), Math.max(W, H) * R(.18, .4), pick([mix(col, '#e0607a', .35), mix(col, '#2f8fa8', .35), mix(col, '#f0b030', .4)]), .28);
  gran((o.gran ?? .28) * .6, [a, b, c, d]);
  trace(p); g.strokeStyle = rgba(mix(col, '#3a2a60', .3), .5); g.lineWidth = o.edge ?? 2.4; g.stroke();
  g.globalCompositeOperation = 'source-over';
  if (o.tex) o.tex(a, b, c, d);
  g.restore();
  if (o.ink !== 0) ink(p, (o.ink ?? 1.3) * .95, { closed: true, color: o.inkColor, alpha: o.inkAlpha });
}
// ragged organic outline by midpoint displacement
function deform(p, amt, depth = 3) {
  let q = p;
  for (let k = 0; k < depth; k++) { const n = []; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); const off = (rnd() + rnd() - 1) * Math.min(L * .45, amt); n.push(a, [(a[0] + b[0]) / 2 - dy / (L || 1) * off, (a[1] + b[1]) / 2 + dx / (L || 1) * off]); } q = n; }
  return q;
}
// a wet wash: glazed ragged layers, a hard dried edge
function wet(p, col, a = .5, o = {}) {
  const sp = o.spread ?? 16, n = o.layers ?? 4;
  g.save(); g.globalCompositeOperation = o.op || 'multiply';
  let last;
  for (let k = 0; k < n; k++) { last = deform(p, sp, 3); trace(last); g.fillStyle = rgba(col, a / n * 1.3); g.fill(); }
  trace(last); g.strokeStyle = rgba(mix(col, '#2a2a70', .25), (o.edge ?? .32) * Math.min(1, a * 1.5)); g.lineWidth = o.lw ?? 1.8; g.stroke();
  trace(last); g.clip(); gran((o.gran ?? .2) * .45, bbox(p));
  g.restore();
}
// cauliflower bloom where water ran back into the pigment
function bloom(x, y, r, col, a = .5) {
  const p = deform(ell(x, y, r, r * R(.6, .9), 9), r * .5, 3);
  const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, rgba(PAPER, a)); q.addColorStop(1, rgba(PAPER, a * .25));
  g.save(); trace(p); g.fillStyle = q; g.fill(); g.globalCompositeOperation = 'multiply'; g.strokeStyle = rgba(col, a * .5); g.lineWidth = 1.4; g.stroke(); g.restore();
}
function wash(p, col, o = {}) { wet(p, col, o.alpha ?? .5, { spread: (o.spread ?? 7) * 1.6, lw: 1.4, edge: o.edgeA ?? .3 }); }
function blot(x, y, r, col, a) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, rgba(col, a)); q.addColorStop(.65, rgba(col, a * .6)); q.addColorStop(1, rgba(col, 0)); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
function dot(x, y, r, col) { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
function shadow(x, y, rx, ry = rx * .28, a = .3) { g.save(); g.translate(x + rx * .22, y); g.scale(1, ry / rx); const q = g.createRadialGradient(0, 0, 0, 0, 0, rx * 1.2); q.addColorStop(0, rgba('#3a2450', a * 1.1)); q.addColorStop(.6, rgba('#3a2450', a * .85)); q.addColorStop(1, rgba('#3a2450', 0)); g.fillStyle = q; g.beginPath(); g.arc(0, 0, rx * 1.2, 0, 7); g.fill(); g.restore(); }
// blurred drawing: paint at low resolution, then scale up
function soft(p, f, draw) {
  const [a, b, c, d] = bbox(p); const m = 40; const c2 = document.createElement('canvas');
  c2.width = Math.ceil((c - a + 2 * m) / f); c2.height = Math.ceil((d - b + 2 * m) / f); const x = c2.getContext('2d');
  x.scale(1 / f, 1 / f); x.translate(m - a, m - b); x.beginPath(); p.forEach(([u, v], i) => i ? x.lineTo(u, v) : x.moveTo(u, v)); x.closePath(); draw(x);
  g.drawImage(c2, a - m, b - m, c2.width * f, c2.height * f);
}
// painter's queue so lower things overlap higher ones
let Q = []; const put = (y, fn) => Q.push([y, fn]); function flush() { Q.sort((a, b) => a[0] - b[0]); Q.forEach((q) => q[1]()); Q = []; }
