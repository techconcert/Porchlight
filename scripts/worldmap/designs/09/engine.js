// ---- textile engine: seeded random, colour, fabric, thread and stitches ----
const W = 1920, H = 1080, SS = 2;
const cv = document.getElementById('c'); cv.width = W * SS; cv.height = H * SS;
const g = cv.getContext('2d'); g.scale(SS, SS);
let seed = 9009;
const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const R = (a, b) => a + rnd() * (b - a);
const pick = a => a[(rnd() * a.length) | 0];
const TAU = Math.PI * 2;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const toHex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const x = hex(a), y = hex(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
const lit = (c, k) => k >= 0 ? mix(c, '#fff6dc', k) : mix(c, '#2a1c3c', -k);

// smooth closed or open curve through points (Catmull-Rom sampled to polyline)
function smooth(p, closed = true, n = 8) {
  const out = [], L = p.length, at = i => closed ? p[(i + L) % L] : p[Math.max(0, Math.min(L - 1, i))];
  for (let i = 0; i < (closed ? L : L - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    for (let j = 0; j < n; j++) {
      const t = j / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - 3 * c[k] + d[k] - a[k]) * t3)));
    }
  }
  if (!closed) out.push(p[L - 1]);
  return out;
}
// wandering coast: subdivide with jitter then smooth
function wander(p, amp = 8, lv = 2) {
  for (let l = 0; l < lv; l++) {
    const o = [];
    p.forEach((a, i) => { const b = p[(i + 1) % p.length]; const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, k = R(-amp, amp) / (l + 1); o.push(a, [(a[0] + b[0]) / 2 - dy / len * k, (a[1] + b[1]) / 2 + dx / len * k]); });
    p = o;
  }
  return smooth(p, true, 5);
}
const ell = (x, y, rx, ry, rot = 0, n = 28) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, c = Math.cos(a) * rx, s = Math.sin(a) * ry; return [x + c * Math.cos(rot) - s * Math.sin(rot), y + c * Math.sin(rot) + s * Math.cos(rot)]; });
function trace(p, closed = true, ctx = g) { ctx.beginPath(); p.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); if (closed) ctx.closePath(); }
const bbox = p => { const xs = p.map(q => q[0]), ys = p.map(q => q[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
function line(x1, y1, x2, y2, col, w, a = 1) { g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.globalAlpha = 1; }

// one real stitch: cast shadow, twisted body, sheen along the upper side
function stitch(x1, y1, x2, y2, col, w, sh = .28) {
  g.lineCap = 'round';
  if (sh) line(x1 + w * .35, y1 + w * .55, x2 + w * .35, y2 + w * .55, '#1d1030', w, sh);
  line(x1, y1, x2, y2, lit(col, -.22), w);
  line(x1, y1 - w * .08, x2, y2 - w * .08, col, w * .68);
  const dx = x2 - x1, dy = y2 - y1;
  line(x1 + dx * .2 - w * .1, y1 + dy * .2 - w * .18, x1 + dx * .62 - w * .1, y1 + dy * .62 - w * .18, lit(col, .5), w * .26, .85);
}
// French knot
function knot(x, y, r, col, sh = true) {
  if (sh) { g.fillStyle = 'rgba(30,15,45,.3)'; g.beginPath(); g.arc(x + r * .4, y + r * .6, r, 0, TAU); g.fill(); }
  g.fillStyle = lit(col, -.2); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  const a = R(0, TAU);
  g.lineCap = 'round'; g.strokeStyle = col; g.lineWidth = r * .55;
  g.beginPath(); g.arc(x, y, r * .55, a, a + 4.6); g.stroke();
  g.strokeStyle = lit(col, .55); g.lineWidth = r * .34;
  g.beginPath(); g.arc(x - r * .08, y - r * .12, r * .42, 3.3, 5); g.stroke();
}
// walk a polyline at fixed spacing
function walk(p, step, fn, closed = false) {
  const q = closed ? [...p, p[0]] : p; let carry = 0, n = 0;
  for (let i = 0; i < q.length - 1; i++) {
    const [ax, ay] = q[i], [bx, by] = q[i + 1], len = Math.hypot(bx - ax, by - ay); if (!len) continue;
    const ux = (bx - ax) / len, uy = (by - ay) / len;
    let d = carry;
    for (; d < len; d += step) fn(ax + ux * d, ay + uy * d, ux, uy, n++);
    carry = d - len;
  }
}
// stem stitch: rope-like outline
function stem(p, col, w = 2, closed = false) { walk(p, w * 2, (x, y, ux, uy) => stitch(x - ux * w * .6 - uy * w * .35, y - uy * w * .6 + ux * w * .35, x + ux * w * 1.9 + uy * w * .2, y + uy * w * 1.9 - ux * w * .2, col, w, .2), closed); }
// running stitch with needle holes
function running(p, col, w = 2, len = 8, gap = 6, closed = false) {
  walk(p, len + gap, (x, y, ux, uy) => { g.fillStyle = 'rgba(30,20,50,.35)'; g.beginPath(); g.arc(x, y, w * .55, 0, TAU); g.arc(x + ux * len, y + uy * len, w * .55, 0, TAU); g.fill(); stitch(x, y, x + ux * len, y + uy * len, col, w); }, closed);
}
// chain stitch: interlocked loops
function chain(p, col, w = 2, closed = false) {
  walk(p, w * 2.3, (x, y, ux, uy) => {
    const a = Math.atan2(uy, ux);
    g.lineWidth = w; g.strokeStyle = 'rgba(30,15,45,.28)'; g.beginPath(); g.ellipse(x + w * .3, y + w * .5, w * 1.6, w * .85, a, 0, TAU); g.stroke();
    g.strokeStyle = col; g.beginPath(); g.ellipse(x, y, w * 1.6, w * .85, a, 0, TAU); g.stroke();
    g.strokeStyle = lit(col, .45); g.lineWidth = w * .35; g.beginPath(); g.ellipse(x, y - w * .15, w * 1.6, w * .85, a, 3.4, 5.4); g.stroke();
  }, closed);
}
// feather stitch along a seam
function feather(p, col, w = 1.5, size = 7) {
  walk(p, size, (x, y, ux, uy, n) => {
    const s = n % 2 ? 1 : -1, ex = x - uy * s * size, ey = y + ux * s * size;
    stitch(x, y, x + ux * size, y + uy * size, col, w);
    stitch(x + ux * size * .5, y + uy * size * .5, ex, ey, col, w);
  });
}
// lazy daisy leaf / petal
function daisy(x, y, a, len, col, w = 1.6) {
  const c = Math.cos(a), s = Math.sin(a), ex = x + c * len, ey = y + s * len, k = len * .42;
  g.lineCap = 'round';
  const loop = () => { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + c * len * .6 - s * k, y + s * len * .6 + c * k, ex, ey); g.quadraticCurveTo(x + c * len * .6 + s * k, y + s * len * .6 - c * k, x, y); };
  loop(); g.fillStyle = lit(col, -.12); g.fill(); g.strokeStyle = col; g.lineWidth = w; g.stroke();
  line(x + c * len * .15, y + s * len * .15 - .4, x + c * len * .75, y + s * len * .75 - .4, lit(col, .4), w * .6);
}

// raised satin appliqué: parallel threads at angle, long-and-short, with sheen
function satin(p, col, o = {}) {
  const { a = 0, w = 2.2, len = 16, shadow = .32, outline = null, ow = 1.3, sheen = .2, jit = .07, grad = .16 } = o;
  const [x0, y0, x1, y1] = bbox(p), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rad = Math.hypot(x1 - x0, y1 - y0) / 2 + 2;
  if (shadow) { g.save(); g.shadowColor = `rgba(30,12,50,${shadow + .12})`; g.shadowBlur = 5 * SS; g.shadowOffsetX = 2 * SS; g.shadowOffsetY = 3 * SS; trace(p); g.fillStyle = lit(col, -.25); g.fill(); g.restore(); }
  g.save(); trace(p); g.fillStyle = lit(col, -.25); g.fill(); g.clip();
  const c = Math.cos(a), s = Math.sin(a), P = (u, v) => [cx + u * c - v * s, cy + u * s + v * c];
  let row = 0;
  for (let v = -rad; v <= rad; v += w * .86, row++) {
    let u = -rad - (row % 3) * len / 3 - R(0, 3);
    while (u < rad) {
      const l = len * R(.8, 1.2), [ax, ay] = P(u, v), [bx, by] = P(u + l, v + R(-.3, .3));
      u += l - w * .3;
      const mx = (ax + bx) / 2, my = (ay + by) / 2;
      if (mx < x0 - len || mx > x1 + len || my < y0 - len || my > y1 + len) continue;
      const light = -((mx - cx) / (x1 - x0 + 1) + (my - cy) / (y1 - y0 + 1)) * grad;
      const k = light + sheen * Math.pow(Math.max(0, Math.sin((u / rad) * 2.6 + v * .03)), 3) * .8 + R(-jit, jit);
      const cc = lit(col, Math.max(-.4, Math.min(.5, k)));
      line(ax, ay, bx, by, lit(cc, -.13), w);
      line(ax, ay - w * .12, bx, by - w * .12, cc, w * .62);
      line(ax + (bx - ax) * .25, ay + (by - ay) * .25 - w * .2, ax + (bx - ax) * .7, ay + (by - ay) * .7 - w * .2, lit(cc, .35), w * .22, .8);
    }
  }
  g.restore();
  if (outline) stem(p, outline, ow, true);
}

// ---- fabrics: woven linen and wool felt tiles ----
const fabCache = {};
function fabric(col, type) {
  const key = col + type; if (fabCache[key]) return fabCache[key];
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n * SS; const x = c.getContext('2d'); x.scale(SS, SS);
  x.fillStyle = col; x.fillRect(0, 0, n, n); x.lineCap = 'round';
  if (type === 'linen') {
    for (let y = 0; y < n; y += 3.2) for (let px = -4; px < n; px += 6.4) {
      const off = (Math.round(y / 3.2) % 2) * 3.2;
      x.strokeStyle = lit(col, R(-.1, .14)); x.lineWidth = R(1.9, 2.6); x.beginPath(); x.moveTo(px + off, y); x.lineTo(px + off + 3.4, y + R(-.3, .3)); x.stroke();
      x.strokeStyle = lit(col, R(-.14, .07)); x.lineWidth = R(1.6, 2.3); x.beginPath(); x.moveTo(px + off + 4.8, y - 1.6); x.lineTo(px + off + 4.8 + R(-.3, .3), y + 1.8); x.stroke();
    }
    for (let i = 0; i < 90; i++) { x.strokeStyle = lit(col, pick([.2, -.14])); x.globalAlpha = .5; x.lineWidth = R(.8, 1.8); const px = R(0, n), py = Math.round(R(0, n) / 3.2) * 3.2; x.beginPath(); x.moveTo(px, py); x.lineTo(px + R(8, 34), py); x.stroke(); }
  } else {
    for (let i = 0; i < 260; i++) { x.fillStyle = lit(col, pick([.1, -.09])); x.globalAlpha = .18; x.beginPath(); x.arc(R(8, n - 8), R(8, n - 8), R(2, 8), 0, TAU); x.fill(); }
    for (let i = 0; i < 7000; i++) {
      const px = R(0, n), py = R(0, n), a = R(0, TAU), l = R(2, 6);
      x.strokeStyle = lit(col, R(-.2, .3)); x.globalAlpha = R(.25, .65); x.lineWidth = R(.35, .9);
      x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a + .9) * l * .6, py + Math.sin(a + .9) * l * .6, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
    }
  }
  const pat = g.createPattern(c, 'repeat'); pat.setTransform(new DOMMatrix().scale(1 / SS));
  return fabCache[key] = pat;
}
// a cut patch of cloth with thickness, soft rounded edge and fuzz
function patch(p, col, o = {}) {
  const { type = 'felt', shadow = .4, edge = null, inset = 7, fuzz = type === 'felt', bevel = 1 } = o;
  g.save(); g.shadowColor = `rgba(20,8,40,${shadow})`; g.shadowBlur = 10 * SS; g.shadowOffsetX = 3 * SS; g.shadowOffsetY = 6 * SS; trace(p); g.fillStyle = col; g.fill(); g.restore();
  g.save(); trace(p); g.fillStyle = fabric(col, type); g.fill(); g.clip();
  if (bevel) {
    const ring = (dx, dy, sc) => { g.save(); g.shadowColor = sc; g.shadowBlur = 11 * SS; g.shadowOffsetX = dx * SS; g.shadowOffsetY = dy * SS; g.beginPath(); g.rect(-200, -200, W + 400, H + 400); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fillStyle = '#000'; g.fill('evenodd'); g.restore(); };
    ring(4, 5, 'rgba(255,250,225,.55)'); ring(-5, -7, 'rgba(45,20,60,.38)');
  }
  g.restore();
  if (fuzz) walk(p, 1.6, (x, y, ux, uy) => { const l = R(1.5, 6), s = R(-.9, .9); line(x, y, x + uy * l + ux * s * 3, y - ux * l + uy * s * 3, lit(col, R(-.05, .25)), R(.4, .9), .7); }, true);
  if (edge) {
    const [x0, y0, x1, y1] = bbox(p);
    const q = p.map((v, i) => { const a = p[(i - 3 + p.length) % p.length], b = p[(i + 3) % p.length]; let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L; g.beginPath(); trace(p); if (!g.isPointInPath((v[0] + nx * 3) * SS, (v[1] + ny * 3) * SS)) { nx = -nx; ny = -ny; } return [v[0] + nx * inset, v[1] + ny * inset]; });
    running(q, edge, 1.9, 7, 5, true);
  }
}
// soft colour wash on top of cloth (dyed transitions)
function dye(x, y, rx, ry, col, a) { g.save(); g.translate(x, y); g.scale(1, ry / rx); const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx); const [r, gg, b] = hex(col); gr.addColorStop(0, `rgba(${r},${gg},${b},${a})`); gr.addColorStop(1, `rgba(${r},${gg},${b},0)`); g.fillStyle = gr; g.fillRect(-rx, -rx, 2 * rx, 2 * rx); g.restore(); }
// small scattered straight stitches: grass tufts, speckles
function tufts(cx, cy, rx, ry, col, n, size = 5) {
  for (let i = 0; i < n; i++) { const a = R(0, TAU), r = Math.sqrt(rnd()), x = cx + Math.cos(a) * r * rx, y = cy + Math.sin(a) * r * ry, c = lit(col, R(-.12, .15));
    stitch(x, y, x - size * .5, y - size * .8, c, 1.2, .2); stitch(x, y, x, y - size, c, 1.2, .2); stitch(x, y, x + size * .5, y - size * .75, c, 1.2, .2); }
}

// glass or wooden bead with a thread hole and a glint
function bead(x, y, r, col) {
  g.fillStyle = 'rgba(25,8,40,.38)'; g.beginPath(); g.arc(x + r * .35, y + r * .55, r, 0, TAU); g.fill();
  const gr = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); gr.addColorStop(0, lit(col, .65)); gr.addColorStop(.45, col); gr.addColorStop(1, lit(col, -.5));
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.fillStyle = '#fffdf4'; g.beginPath(); g.arc(x - r * .34, y - r * .38, r * .2, 0, TAU); g.fill();
}
// sewing button with four holes and a cross of thread
function button(x, y, r, col, thread = '#f7ead0') {
  g.save(); g.shadowColor = 'rgba(20,5,35,.55)'; g.shadowBlur = 6 * SS; g.shadowOffsetX = 3 * SS; g.shadowOffsetY = 5 * SS; g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.restore();
  const gr = g.createLinearGradient(x - r, y - r, x + r, y + r); gr.addColorStop(0, lit(col, .5)); gr.addColorStop(.5, col); gr.addColorStop(1, lit(col, -.35));
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.lineWidth = r * .14; g.strokeStyle = lit(col, -.3); g.beginPath(); g.arc(x, y, r * .7, 0, TAU); g.stroke();
  const h = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * r * .22, y + b * r * .22]);
  h.forEach(([a, b]) => { g.fillStyle = '#2a1830'; g.beginPath(); g.arc(a, b, r * .11, 0, TAU); g.fill(); });
  stitch(...h[0], ...h[2], thread, r * .12, .2); stitch(...h[1], ...h[3], thread, r * .12, .2);
}
// a quilting line: a pressed furrow with a lit lip beside it and stitches in the bottom
function quilt(p, col, a = 1, thread = true) {
  g.lineCap = g.lineJoin = 'round';
  const off = (dx, dy, c, w) => { g.strokeStyle = c; g.lineWidth = w; trace(p.map(([x, y]) => [x + dx, y + dy]), false); g.stroke(); };
  off(1.5, 2.5, `rgba(40,15,60,${.1 * a})`, 11); off(.8, 1.2, `rgba(40,15,60,${.16 * a})`, 4.5); off(-2.5, -4, `rgba(255,250,225,${.14 * a})`, 8); off(-1.5, -2.5, `rgba(255,250,225,${.2 * a})`, 3);
  if (thread) running(p, col, 1.5, 8, 5);
}
// glossy silk threads laid in one direction over a clipped shape
function silk(p, col, angle, o = {}) {
  const { a = .5, n = 1 } = o, [x0, y0, x1, y1] = bbox(p), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rad = Math.hypot(x1 - x0, y1 - y0) / 2;
  g.save(); trace(p); g.clip(); const c = Math.cos(angle), s = Math.sin(angle);
  for (let v = -rad; v < rad; v += 3 / n) {
    for (let u = -rad - R(0, 60); u < rad;) { const l = R(26, 60), sh = Math.sin((u + l / 2) * .011 + v * .019) * .5 + Math.sin(v * .05) * .2;
      line(cx + u * c - v * s, cy + u * s + v * c, cx + (u + l) * c - v * s, cy + (u + l) * s + v * c, lit(col, Math.max(-.3, Math.min(.55, sh * .55 + R(-.07, .07)))), R(1.4, 2.4), a); u += l - 3; }
  }
  g.restore();
}
// cloth ribbon of varying width along a path: [x, y, width]
function ribbon(pts, col, o = {}) {
  const c = smooth(pts.map(q => [q[0], q[1]]), false, 16), L = [], Rt = [];
  c.forEach((q, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = i / 16, k = Math.min(pts.length - 2, t | 0), f = Math.min(1, t - k), w = (pts[k][2] + (pts[k + 1][2] - pts[k][2]) * f) / 2; const nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d; L.push([q[0] + nx * w, q[1] + ny * w]); Rt.push([q[0] - nx * w, q[1] - ny * w]); });
  const poly_ = [...L, ...[...Rt].reverse()];
  g.save(); g.lineJoin = 'round'; g.shadowColor = 'rgba(30,15,50,.3)'; g.shadowBlur = 4 * SS; trace(L, false); g.strokeStyle = o.bank || '#d9c48e'; g.lineWidth = 9; g.stroke(); trace(Rt, false); g.stroke(); g.restore();
  trace(poly_); g.fillStyle = col; g.fill();
  g.save(); trace(poly_); g.clip();
  for (let j = -.42; j <= .43; j += .07) for (let i = 0; i < c.length - 8; i += 7 + (rnd() * 6 | 0)) { const P = k => [c[k][0] + (L[k][0] - c[k][0]) * j * 2, c[k][1] + (L[k][1] - c[k][1]) * j * 2]; line(...P(i), ...P(i + 6), lit(col, Math.sin(i * .07 + j * 9) * .25 + R(-.08, .2)), R(1.2, 2.2), .8); }
  trace(L, false); g.strokeStyle = 'rgba(20,30,70,.35)'; g.lineWidth = 8; g.stroke(); g.restore();
  running(L, '#f6efd6', 1.3, 6, 5); running(Rt, '#f6efd6', 1.3, 6, 5);
  return c;
}
