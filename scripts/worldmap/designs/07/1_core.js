const C = document.getElementById('c'); let g = C.getContext('2d');
const W = 1920, H = 1080, TAU = Math.PI * 2;
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const rr = (a, b) => a + (b - a) * rnd();
const pick = (a) => a[Math.floor(rnd() * a.length)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(hash(xi, yi), hash(xi + 1, yi), u), lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v);
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3) * 0.15;
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(clamp(lerp(v, q[i], t), 0, 255)).toString(16).padStart(2, '0')).join(''); };
const alpha = (c, a) => `rgba(${rgb(c).join(',')},${a})`;
const INK = '#2b2a4a';

// ---- path + paint primitives
function poly(pts) { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); }
function smooth(pts, closed = true) {
  g.beginPath(); const n = pts.length;
  const at = (i) => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
  if (closed) g.closePath();
}
function paint(fill, ink = 0.75, lw = 1.1) {
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (ink) { g.strokeStyle = alpha(INK, ink); g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
}
const P = (pts, fill, ink, lw) => { poly(pts); paint(fill, ink, lw); };
const S = (pts, fill, ink, lw) => { smooth(pts); paint(fill, ink, lw); };
function E(x, y, rx, ry, fill, ink = 0, lw = 1, rot = 0) { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); paint(fill, ink, lw); }
function line(pts, color, lw, curve = false) {
  if (curve) smooth(pts, false); else { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); }
  g.strokeStyle = color; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
}
function vgrad(y0, y1, a, b) { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; }
function hgrad(x0, x1, a, b) { const gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; }
function glow(x, y, r, color, a = 0.5, sy = 1, mode = 'screen') {
  g.save(); g.globalCompositeOperation = mode; g.translate(x, y); g.scale(1, sy);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
  gr.addColorStop(0, alpha(color, a)); gr.addColorStop(0.35, alpha(color, a * 0.45)); gr.addColorStop(1, alpha(color, 0));
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.restore();
}
function shadow(x, y, rx, ry, a = 0.28) { g.save(); E(x + rx * 0.18, y, rx, ry, alpha('#1c2150', a)); g.restore(); }
// painterly dabs clipped to the current path
function dabs(path, x0, y0, x1, y1, n, colors, a, len = 7, th = 2.4, ang = 0, jit = 0.25) {
  g.save(); path(); g.clip();
  for (let i = 0; i < n; i++) {
    const x = rr(x0, x1), y = rr(y0, y1), t = ang + rr(-jit, jit), l = len * rr(0.5, 1.4);
    g.strokeStyle = alpha(pick(colors), a * rr(0.5, 1)); g.lineWidth = th * rr(0.6, 1.3); g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t) * l, y + Math.sin(t) * l); g.stroke();
  }
  g.restore();
}
// depth-sorted scene items
let items = [];
const at = (y, fn) => items.push({ y, fn });
function flush() { items.sort((a, b) => a.y - b.y); for (const i of items) i.fn(); items = []; }

// cool moonlight from the upper right along a top edge
function moonlit(pts, a = 0.8, w = 1.7) { line(pts, alpha('#d4e8ff', a), w, true); }
// draw something on its own sheet, then dissolve its foot (y0..y1) so nothing ends in a cut edge
function faded(fn, y0, y1, x0, x1) {
  const main = g, off = document.createElement('canvas'); off.width = 1920; off.height = 1080; g = off.getContext('2d'); fn();
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = vgrad(y0, y1, 'rgba(0,0,0,0)', 'rgba(0,0,0,1)'); g.fillRect(0, y0, 1920, 1080 - y0);
  if (x0 !== undefined) { g.fillStyle = hgrad(x0, x1, 'rgba(0,0,0,0)', 'rgba(0,0,0,1)'); g.fillRect(x0, 0, 1920 - x0, 1080); }
  g = main; g.drawImage(off, 0, 0);
}
// ---- shared objects
const lights = [];
function emit(x, y, r, col) { E(x, y, r, r * 1.2, col, 0.6, 0.7); const m = g.getTransform(); lights.push([m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f, r * 2, r * 2.4, col, 'orb']); }
function windowLit(x, y, w, h, col = '#ffc766', arch = false) {
  const m = g.getTransform(); lights.push([m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f, w, h, col, arch]);
  glow(x, y, Math.max(w, h) * 2.6, col, 0.62);
  g.beginPath();
  if (arch) { g.moveTo(x - w / 2, y + h / 2); g.lineTo(x - w / 2, y - h / 2 + w / 2); g.arc(x, y - h / 2 + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w / 2, y + h / 2); g.closePath(); }
  else g.rect(x - w / 2, y - h / 2, w, h);
  paint(vgrad(y - h / 2, y + h / 2, '#fff0b8', col), 0.85, 1);
  if (w > 3.6) line([[x, y - h / 2 + 1], [x, y + h / 2]], alpha('#7a4a3a', 0.8), 0.8);
  if (h > 5) line([[x - w / 2, y], [x + w / 2, y]], alpha('#7a4a3a', 0.8), 0.8);
}
function door(x, y, w, h, col = '#6d3f3c') {
  g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x - w / 2, y - h + w / 2); g.arc(x, y - h + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w / 2, y); g.closePath(); paint(col, 0.85, 1);
  E(x + w * 0.22, y - h * 0.4, 0.9, 0.9, '#ffd98a');
}
function smoke(x, y, s = 1, col = '#dccbe0') {
  let px = x, py = y;
  for (let i = 0; i < 7; i++) { E(px, py, (2 + i * 1.1) * s, (1.8 + i * 0.8) * s, alpha(col, 0.34 - i * 0.04)); px += (2.5 + Math.sin(i * 1.7) * 2.5) * s; py -= (5 + i * 0.4) * s; }
}
function person(x, y, coat, s = 1, hat) {
  shadow(x, y, 4 * s, 1.4 * s);
  line([[x - 1.3 * s, y - 4 * s], [x - 1.6 * s, y]], INK, 1.5 * s); line([[x + 1.3 * s, y - 4 * s], [x + 1.8 * s, y]], INK, 1.5 * s);
  P([[x - 2.4 * s, y - 10 * s], [x + 2.4 * s, y - 10 * s], [x + 3.6 * s, y - 3 * s], [x - 3.6 * s, y - 3 * s]], coat, 0.7, 0.8);
  E(x, y - 12.6 * s, 2.5 * s, 2.5 * s, '#e9b594', 0.6, 0.7);
  if (hat) P([[x - 3.2 * s, y - 13.8 * s], [x, y - 17.5 * s], [x + 3.2 * s, y - 13.8 * s]], hat, 0.7, 0.8);
  else E(x, y - 14.2 * s, 2.6 * s, 1.5 * s, '#4a3040');
}
// generic cottage: front view slightly from above. (x,y) = bottom centre.
function house(x, y, o = {}) {
  const w = o.w || 40, h = o.h || 22, rh = o.rh || 20, wall = o.wall || '#d9c3b4', roof = o.roof || '#5a5a8c', tex = o.tex || 'shingle', lit = o.lit || '#ffc766';
  const front = o.front, l = x - w / 2, r = x + w / 2, top = y - h;
  shadow(x, y, w * 0.68, w * 0.16);
  glow(x, y + 4, w * 1.25, lit, 0.55, 0.42);
  const wallG = hgrad(l, r, mix(wall, '#ffc9a0', 0.28), mix(wall, '#3a3670', 0.3));
  if (o.chimney !== false) { const cx = x + w * (o.chx || 0.24), cy = top - rh * (front ? 0.5 : 0.75); P([[cx - 3, cy + 10], [cx - 3, cy - 6], [cx + 3, cy - 6], [cx + 3, cy + 10]], '#8b6a78', 0.8, 1); P([[cx - 4, cy - 6], [cx + 4, cy - 6], [cx + 4, cy - 8.5], [cx - 4, cy - 8.5]], '#6d5068', 0.7, 0.8); if (o.smoke !== false) smoke(cx, cy - 12, 0.75); }
  if (front) {
    const apex = top - rh;
    P([[l, y], [l, top], [x, apex], [r, top], [r, y]], wallG, 0.8, 1.1);
    const roofPath = () => smooth([[l - 6, top + 4], [l - 4, top - 1], [x - w * 0.24, apex + rh * 0.45], [x, apex - 6]], false);
    for (const sd of [-1, 1]) {
      const band = [[x + sd * (w / 2 + 6), top + 3], [x + sd * (w * 0.24), top - rh * 0.55], [x, apex - 5], [x, apex + 2], [x + sd * (w * 0.2), top - rh * 0.45], [x + sd * (w / 2 - 1), top + 6]];
      P(band, sd < 0 ? mix(roof, '#ffb890', 0.2) : mix(roof, '#262555', 0.25), 0.85, 1);
      for (let i = 1; i < 6; i++) { const t = i / 6; const px = x + sd * lerp(1, w / 2 + 2, t), py = lerp(apex - 2, top + 3, t); line([[px, py - 2.5], [px - sd * 3, py + 2]], alpha(INK, 0.45), 0.8); }
    }
    if (o.timber) { line([[l + 2, top + 2], [r - 2, top + 2]], o.timber, 2); line([[x, apex + 4], [x, top + 2]], o.timber, 1.6); line([[l + 3, top + 3], [l + 3, y]], o.timber, 1.8); line([[r - 3, top + 3], [r - 3, y]], o.timber, 1.8); }
    moonlit([[x + 2, apex - 4.5], [x + w * 0.25, top - rh * 0.56], [x + w / 2 + 5, top + 1.5]]);
    windowLit(x, top - rh * 0.28, 6, 7, lit, true);
    door(x - w * 0.18, y, 8, 13);
    windowLit(x + w * 0.22, y - h * 0.55, 8, 8, lit);
  } else {
    P([[l, y], [l, top], [r, top], [r, y]], wallG, 0.8, 1.1);
    if (o.timber) { for (const t of [0.04, 0.32, 0.68, 0.96]) line([[l + w * t, top], [l + w * t, y]], o.timber, 1.6); line([[l, top + h * 0.45], [r, top + h * 0.45]], o.timber, 1.4); line([[l + w * 0.68, y], [r - 2, top + h * 0.45]], o.timber, 1.2); }
    door(x + (o.doorx ?? -0.04) * w, y, 8.5, Math.min(14, h - 5));
    for (const t of w > 36 ? [-0.3, 0.27] : [0.28]) windowLit(x + t * w, y - h * 0.55, 7.5, 8, lit);
    const over = tex === 'thatch' ? 7 : 5, ry = top - rh;
    const pts = tex === 'thatch'
      ? [[l - over, top + 5], [l - over * 0.3, top - rh * 0.55], [l + w * 0.14, ry + 1], [x, ry - 2], [r - w * 0.14, ry + 1], [r + over * 0.3, top - rh * 0.55], [r + over, top + 5], [x + w * 0.2, top + 2], [x - w * 0.2, top + 4]]
      : [[l - over, top + 3], [l + w * 0.1, ry], [x, ry + 1.8], [r - w * 0.1, ry], [r + over, top + 3]];
    const path = () => (tex === 'thatch' ? smooth(pts) : poly(pts));
    path(); paint(vgrad(ry, top + 4, mix(roof, '#ffd0b0', 0.22), mix(roof, '#262555', 0.18)), 0.9, 1.2);
    if (tex === 'thatch') {
      dabs(path, l - 8, ry - 3, r + 8, top + 4, w * 3.2, [mix(roof, '#fff0c0', 0.5), mix(roof, '#5a3050', 0.45), roof], 0.85, 5, 1, Math.PI / 2, 0.3);
      line([[l + w * 0.14, ry + 3], [x, ry + 1], [r - w * 0.14, ry + 3]], mix(roof, '#4a2a48', 0.5), 2.6, true);
      for (let i = l; i < r; i += 6) line([[i, ry + 2], [i + 3, ry + 6]], alpha('#fff0c0', 0.5), 0.8);
    } else {
      g.save(); path(); g.clip();
      for (let row = 0, yy = ry + 5; yy < top + 4; yy += 4.6, row++) {
        for (let xx = l - 10 + (row % 2) * 3; xx < r + 10; xx += 6) { g.beginPath(); g.arc(xx, yy - 2, 3.1, 0.15, Math.PI - 0.15); paint(null, 0.38, 0.8); if (rnd() < 0.2) E(xx, yy - 0.5, 2.4, 1.6, alpha(pick(['#ffd8c0', '#1c1c48']), 0.28)); }
      }
      g.restore(); line([[l + w * 0.1, ry], [x, ry + 1.8], [r - w * 0.1, ry]], mix(roof, '#ffd8c0', 0.45), 1.8, true);
    }
    moonlit(tex === 'thatch' ? [[x + 2, ry - 1], [r - w * 0.14, ry + 1.5], [r + over * 0.3, top - rh * 0.55], [r + over - 1, top + 3]] : [[x + 2, ry + 1], [r - w * 0.1, ry], [r + over - 1, top + 1]]);
    if (o.dormer) { const dx = x - w * 0.12, dy = top - rh * 0.3; P([[dx - 6, dy + 4], [dx - 6, dy - 4], [dx, dy - 9], [dx + 6, dy - 4], [dx + 6, dy + 4]], wall, 0.85, 1); line([[dx - 8, dy - 3], [dx, dy - 10], [dx + 8, dy - 3]], mix(roof, '#1c1c48', 0.3), 2.6); windowLit(dx, dy - 1, 5, 6, lit); }
  }
  line([[x - w * 0.04 - 6, y + 1], [x - w * 0.04 + 6, y + 1]], alpha('#e8d0c8', 0.7), 2);
}
function roundTree(x, y, r, col, trunk = true) {
  shadow(x, y, r * 0.95, r * 0.28);
  if (trunk) { P([[x - 2.2, y], [x - 1.3, y - r], [x + 1.3, y - r], [x + 2.2, y]], '#5b3c4e', 0.6, 0.8); }
  const cy = y - r * 1.25, blobs = [[-0.55, 0.2, 0.6], [0.55, 0.22, 0.58], [0, 0.3, 0.7], [-0.3, -0.35, 0.62], [0.35, -0.3, 0.58], [0, -0.55, 0.5]];
  for (const [bx, by, br] of blobs) E(x + bx * r, cy + by * r, br * r + 1, br * r + 1, alpha(INK, 0.6));
  blobs.forEach(([bx, by, br]) => E(x + bx * r, cy + by * r, br * r, br * r, mix(col, by < 0 ? '#e8d890' : '#252a60', by < 0 ? 0.12 : 0.2)));
  moonlit([[x - r * 0.1, cy - r * 1.04], [x + r * 0.42, cy - r * 0.78], [x + r * 0.84, cy - r * 0.5], [x + r * 1.08, cy + r * 0.05]], 0.55, 1.5);
  for (let i = 0; i < r * 2.4; i++) { const a = rr(0, TAU), d = Math.sqrt(rnd()) * r * 0.95, lx = x + Math.cos(a) * d, ly = cy + Math.sin(a) * d * 0.85; const light = (lx - x) + (ly - cy) < 0; E(lx, ly, 2.2, 1.3, alpha(light ? mix(col, '#ffd9a0', 0.55) : mix(col, '#151a48', 0.45), 0.8), 0, 1, rr(-0.8, 0.8)); }
}
function spruce(x, y, h, snow = 0.8) {
  shadow(x, y, h * 0.3, h * 0.08);
  line([[x, y], [x, y - h * 0.25]], '#4d3448', Math.max(2, h * 0.08));
  const tiers = 4;
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers, by = y - h * 0.12 - t * h * 0.7, hw = h * 0.3 * (1 - t * 0.68), ty = by - h * 0.34;
    const pts = [[x, ty], [x + hw * 0.55, by - h * 0.12], [x + hw, by], [x + hw * 0.45, by - 2], [x, by + 2], [x - hw * 0.45, by - 2], [x - hw, by], [x - hw * 0.55, by - h * 0.12]];
    P(pts, hgrad(x - hw, x + hw, '#3f7a78', '#234b66'), 0.75, 0.9);
    if (snow) P([[x, ty], [x + hw * 0.5, by - h * 0.13], [x + hw * 0.2, by - h * 0.12], [x, by - h * 0.17], [x - hw * 0.3, by - h * 0.1], [x - hw * 0.62, by - h * 0.1]], alpha(mix('#c9d4f2', '#ffe4da', 0.5), snow), 0);
  }
}
function boat(x, y, s, hull, sail, lamp = '#ffc766') {
  for (let i = 0; i < 9; i++) line([[x - 3 + rr(-9, 9) * s, y + (6 + i * 3.4) * s], [x + rr(-3, 9) * s, y + (6 + i * 3.4) * s]], alpha(lamp, 0.55 - i * 0.05), 1.3);
  E(x, y + 3 * s, 20 * s, 4 * s, alpha('#161c4c', 0.3));
  line([[x, y - 6 * s], [x, y - 36 * s]], '#4a3044', 1.6);
  g.beginPath(); g.moveTo(x + 1.5, y - 35 * s); g.quadraticCurveTo(x + 21 * s, y - 24 * s, x + 17 * s, y - 9 * s); g.lineTo(x + 1.5, y - 9 * s); g.closePath(); paint(hgrad(x, x + 20 * s, mix(sail, '#ffe0c0', 0.2), mix(sail, '#3a3670', 0.28)), 0.8, 1);
  g.beginPath(); g.moveTo(x - 1.5, y - 32 * s); g.quadraticCurveTo(x - 10 * s, y - 20 * s, x - 14 * s, y - 10 * s); g.lineTo(x - 1.5, y - 10 * s); g.closePath(); paint(mix(sail, '#fff0e0', 0.45), 0.8, 1);
  g.beginPath(); g.moveTo(x - 18 * s, y - 6 * s); g.quadraticCurveTo(x, y - 3 * s, x + 20 * s, y - 8 * s); g.quadraticCurveTo(x + 14 * s, y + 4 * s, x + 4 * s, y + 4 * s); g.lineTo(x - 10 * s, y + 4 * s); g.quadraticCurveTo(x - 16 * s, y, x - 18 * s, y - 6 * s); paint(hull, 0.9, 1.1);
  line([[x - 14 * s, y - 2 * s], [x + 15 * s, y - 3 * s]], alpha('#ffd9b0', 0.6), 1);
  emit(x + 16 * s, y - 10 * s, 2.2, '#ffd870'); glow(x + 16 * s, y - 10 * s, 14 * s, lamp, 0.6);
}
function bird(x, y, s, col = '#4a3f68') { line([[x - 7 * s, y - 2 * s], [x - 3 * s, y - 3.5 * s], [x, y], [x + 3 * s, y - 3.5 * s], [x + 7 * s, y - 2 * s]], col, 1.3, true); }
