// ---- routes, sea life, compass, folds, border
reseed(11);
// compass rose, no letters
function compass(x, y, r) {
  ell(x, y, r * 1.06, r * 1.06, 'rgba(250,236,196,.75)');
  ell(x, y, r, r, null, 1.6); ell(x, y, r * .9, r * .9, null, .8); ell(x, y, r * .5, r * .5, null, .9);
  for (let i = 0; i < 64; i++) { const a = i / 64 * TAU; line(x + Math.cos(a) * r * .9, y + Math.sin(a) * r * .9, x + Math.cos(a) * r, y + Math.sin(a) * r, i % 4 ? .6 : 1.8); }
  const star = (n, len, wid, off, c1, c2) => { for (let i = 0; i < n; i++) { const a = off + i / n * TAU, P = (ang, d) => [x + Math.cos(ang) * d, y + Math.sin(ang) * d]; shape([[x, y], P(a - .5 * TAU / n, wid), P(a, len)], c1, 1); shape([[x, y], P(a, len), P(a + .5 * TAU / n, wid)], c2, 1); } };
  star(8, r * .78, r * .22, Math.PI / 8, '#4f8f98', '#2f5f70'); star(4, r * 1.02, r * .24, Math.PI / 4, '#e9b64c', '#a8742c'); star(4, r * 1.36, r * .24, -Math.PI / 2, '#d2584a', '#8c2f30');
  ell(x, y, r * .14, r * .14, '#fdf0cc', 1.4); ell(x, y, r * .06, r * .06, '#8c2f30');
  shape([[x, y - r * 1.62], [x - 6, y - r * 1.42], [x, y - r * 1.47], [x + 6, y - r * 1.42]], '#d2584a', 1.1);
}
compass(1362, 214, 44);
// a sleepy west wind, as old charts have
function windFace(x, y, s, f = 1) {
  g.save(); g.translate(x, y); g.scale(s * f, s);
  for (const [dy, l, k] of [[2, 92, -10], [12, 118, 4], [22, 80, 14]]) { g.beginPath(); g.moveTo(30, dy); g.bezierCurveTo(56, dy - 8, 74, dy + k, l, dy + k * .6); g.bezierCurveTo(l + 14, dy + k * .4, l + 8, dy + k - 11, l - 1, dy + k - 3); ink(1.3, 'rgba(75,46,37,.75)'); }
  for (const [cx, cy, r] of [[-30,-4,17],[-22,-24,16],[-2,-32,17],[18,-24,14],[-30,18,15],[-12,28,16],[10,28,13]]) { ell(cx, cy, r, r, '#fbf2da', 1.3); g.beginPath(); g.arc(cx, cy, r * .62, 2.6, 4.9); ink(.8); }
  ell(2, 0, 27, 28, '#f3c9a0', 1.5);
  for (const [cx, cy, r] of [[-20,-18,11],[-8,-27,12],[9,-26,11],[-25,-4,8]]) { ell(cx, cy, r, r * .85, '#fbf2da', 1.2); g.beginPath(); g.arc(cx, cy, r * .5, .4, 4.6); ink(.8); }
  curve(-4, -7, 2, -2, 8, -7, 1.6); curve(15, -7, 20, -3, 25, -6, 1.6); curve(-4, -13, 2, -16, 8, -13, 1); curve(15, -13, 20, -16, 25, -12, 1);
  ell(0, 7, 8, 7, 'rgba(226,104,90,.55)'); ell(21, 9, 6.5, 6, 'rgba(226,104,90,.55)');
  curve(13, -5, 18, 3, 12, 4, 1.1); ell(26, 14, 3.6, 4.4, '#7a3a34', 1.1);
  for (let k = 0; k < 14; k++) line(-12 + k * 1.2, 14 + k * .7, -8 + k * 1.2, 18 + k * .7, .5, 'rgba(120,70,50,.6)');
  g.restore();
}
windFace(690, 104, .82);
function serpent(x, y, s, col = '#5fa07c') {
  g.save(); g.translate(x, y); g.scale(s, s);
  const hump = (cx, w, h) => { g.beginPath(); g.moveTo(cx - w, 0); g.bezierCurveTo(cx - w, -h * 1.35, cx + w, -h * 1.35, cx + w, 0); g.lineTo(cx + w * .42, 0); g.bezierCurveTo(cx + w * .4, -h * .55, cx - w * .4, -h * .55, cx - w * .42, 0); g.closePath(); fill(col); ink(1.3); for (let a = 3.6; a < 5.9; a += .42) { const px = cx + Math.cos(a) * w * .72, py = Math.sin(a) * h * .74; g.beginPath(); g.arc(px, py, 3.4, 0, Math.PI); ink(.8); } for (let a = 3.7; a < 5.8; a += .5) { const px = cx + Math.cos(a) * w * .93, py = Math.sin(a) * h * 1.0; shape([[px - 3, py + 2], [px + Math.cos(a) * 7, py + Math.sin(a) * 7], [px + 3, py]], '#e9b64c', .8); } curve(cx - w - 9, 2, cx - w * .7, 6, cx - w * .2, 2, 1, 'rgba(30,80,100,.7)'); curve(cx + w * .2, 3, cx + w * .7, 7, cx + w + 9, 2, 1, 'rgba(30,80,100,.7)'); };
  hump(-44, 20, 24); hump(2, 24, 32);
  g.beginPath(); g.moveTo(34, 2); g.bezierCurveTo(32, -20, 56, -26, 48, -44); g.quadraticCurveTo(52, -56, 66, -52); g.quadraticCurveTo(80, -48, 80, -40); g.lineTo(66, -40); g.lineTo(76, -35); g.quadraticCurveTo(66, -30, 62, -34); g.bezierCurveTo(70, -18, 50, -14, 52, 2); g.closePath(); fill(col); ink(1.4);
  curve(46, -4, 46, -20, 58, -32, 2.6, '#f2dc9c'); ell(63, -46, 3, 3, '#fdf6e4', 1); ell(64, -46, 1.3, 1.3, INK); curve(54, -53, 48, -64, 40, -60, 2.4, '#e9b64c'); curve(60, -54, 58, -66, 52, -68, 2.4, '#e9b64c'); curve(78, -37, 88, -36, 90, -30, 1.4, '#c2453a');
  g.beginPath(); g.moveTo(-70, 0); g.quadraticCurveTo(-90, -4, -86, -24); g.quadraticCurveTo(-94, -20, -100, -26); g.quadraticCurveTo(-96, -12, -82, -12); g.quadraticCurveTo(-82, -2, -70, 0); fill(col); ink(1.2);
  curve(28, 5, 44, 10, 66, 4, 1, 'rgba(30,80,100,.7)');
  g.restore();
}
function whale(x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.moveTo(-34, 0); g.bezierCurveTo(-28, -30, 26, -30, 34, -6); g.quadraticCurveTo(36, 2, 26, 2); g.lineTo(-34, 0); fill('#56809c'); ink(1.3);
  g.beginPath(); g.moveTo(34, -4); g.quadraticCurveTo(12, -5, 2, 1); g.lineTo(28, 2); g.closePath(); fill('#c6dde2'); for (const k of [10, 17, 24]) line(k, -2, k - 4, 1, .7);
  ell(20, -10, 1.8, 2, INK); curve(33, -4, 24, -2, 16, -5, 1.1);
  g.beginPath(); g.moveTo(-32, -2); g.quadraticCurveTo(-46, -6, -46, -18); g.quadraticCurveTo(-55, -20, -58, -28); g.quadraticCurveTo(-47, -28, -43, -20); g.quadraticCurveTo(-39, -30, -29, -30); g.quadraticCurveTo(-32, -20, -39, -17); g.quadraticCurveTo(-39, -10, -28, -9); fill('#56809c'); ink(1.3);
  for (const [dx, dy] of [[-16, -12], [-3, -20], [13, -12]]) curve(4, -24, 4 + dx * .2, -46, 4 + dx, -34 + dy * .4, 1.8, '#eefaf8');
  for (const k of [0, 1]) curve(-44 + k * 14, 5 + k * 4, 0, 10 + k * 4, 40 - k * 12, 4 + k * 4, 1, 'rgba(30,80,100,.7)');
  g.restore();
}
function galleon(x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const [mx, h, w] of [[-18, 50, 15], [4, 66, 19], [25, 46, 13]]) {
    line(mx, -8, mx, -h - 6, 2, '#6b4028');
    for (const [top, hh] of [[-h, h * .42], [-h * .52, h * .34]]) { g.beginPath(); g.moveTo(mx - w * .8, top); g.quadraticCurveTo(mx, top - 4, mx + w * .8, top); g.quadraticCurveTo(mx + w * 1.45, top + hh * .5, mx + w, top + hh); g.quadraticCurveTo(mx, top + hh - 6, mx - w, top + hh); g.quadraticCurveTo(mx - w * .4, top + hh * .5, mx - w * .8, top); fill('#fbf0d2'); ink(1.1); curve(mx + w * .2, top, mx + w * .65, top + hh * .5, mx + w * .3, top + hh - 4, .7); }
    shape([[mx, -h - 9], [mx + 13, -h - 6], [mx, -h - 2]], '#c2453a', .8);
  }
  line(32, -10, 56, -22, 1.6, '#6b4028');
  g.beginPath(); g.moveTo(-42, -18); g.lineTo(-28, -16); g.lineTo(-24, -8); g.lineTo(30, -8); g.lineTo(44, -14); g.quadraticCurveTo(36, 10, 16, 11); g.lineTo(-22, 11); g.quadraticCurveTo(-38, 6, -42, -18); g.closePath(); fill('#94582f'); ink(1.4);
  curve(-38, -4, 0, 4, 38, -4, 1.4, '#e9b64c'); for (let k = -24; k < 26; k += 11) ell(k, 3, 2, 2, '#3e2a30'); rect(-38, -14, 7, 5, '#ffd46b', .8);
  for (const k of [0, 1, 2]) curve(-52 + k * 14, 14 + k * 4, 0, 19 + k * 4, 56 - k * 16, 12 + k * 4, 1, 'rgba(30,80,100,.65)');
  g.restore();
}
// the lane from the fields ends at a landing on the reef shore
for (const x of [961, 979]) for (const y of [744, 758]) rect(x - 2, y, 4, 9, '#6b4028', .9);
for (let y = 736; y < 762; y += 5.5) rect(960, y, 20, 5, '#c99a66', 1);
serpent(1334, 366, .9); 
whale(694, 1024, .56);
galleon(668, 344, .62);
for (const [x, y] of [[1304,82],[1322,70],[1400,330]]) gull(x, y, .8);

// ---- paper: grain, mottling, folds, worn edges
reseed(12);
(function grain() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), d = x.createImageData(512, 512);
  for (let i = 0; i < d.data.length; i += 4) { const v = rnd() < .5 ? 80 : 255; d.data[i] = v; d.data[i + 1] = v * .92; d.data[i + 2] = v * .78; d.data[i + 3] = rnd(0, 22); }
  x.putImageData(d, 0, 0);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = g.createPattern(c, 'repeat'); g.fillRect(0, 0, W * S, H * S); g.restore();
})();
for (let i = 0; i < 900; i++) { const x = rnd(W), y = rnd(H); curve(x, y, x + rnd(-6, 6), y + rnd(-6, 6), x + rnd(-10, 10), y + rnd(-4, 4), .5, rnd() < .5 ? 'rgba(120,80,40,.16)' : 'rgba(255,248,220,.3)'); }
g.save(); g.globalCompositeOperation = 'multiply';
for (let i = 0; i < 26; i++) wash(rnd(W), rnd(H), rnd(40, 170), rnd(30, 110), '232,196,140', rnd(.05, .13), 30);
g.restore();
function fold(x1, y1, x2, y2) {
  const v = x1 === x2, gr = v ? g.createLinearGradient(x1 - 18, 0, x1 + 18, 0) : g.createLinearGradient(0, y1 - 18, 0, y1 + 18);
  gr.addColorStop(0, 'rgba(120,80,40,0)'); gr.addColorStop(.47, 'rgba(120,80,40,.09)'); gr.addColorStop(.53, 'rgba(255,250,225,.16)'); gr.addColorStop(1, 'rgba(255,250,225,0)');
  g.fillStyle = gr; v ? g.fillRect(x1 - 18, y1, 36, y2 - y1) : g.fillRect(x1, y1 - 18, x2 - x1, 36);
}
fold(706, 0, 706, H); fold(1214, 0, 1214, H); fold(0, 734, W, 734);
// one antique tone over every pigment
g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(244,222,176,.55)'; g.fillRect(0, 0, W, H); g.restore();
// foxing
for (let i = 0; i < 260; i++) ell(rnd(W), rnd(H), rnd(.5, 2.2), rnd(.5, 2), `rgba(140,86,40,${rnd(.15, .4)})`);
// warm edge toning
(function () { const gr = g.createRadialGradient(960, 540, 560, 960, 540, 1150); gr.addColorStop(0, 'rgba(150,90,30,0)'); gr.addColorStop(1, 'rgba(120,64,24,.28)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); })();

// ---- illustrated border
reseed(13);
const MAP = g; g = layer(); // the frame is its own layer, so a phone can fill the screen with the map
const B0 = 44;
g.beginPath(); g.rect(0, 0, W, H); g.rect(B0, B0, W - 2 * B0, H - 2 * B0); g.fillStyle = '#ecd39c'; g.fill('evenodd');
mottle(960, 20, 960, 20, '150,96,40', 40, .1); mottle(960, 1060, 960, 20, '150,96,40', 40, .1);
for (const [o, w, c] of [[2, 4, INK], [6, 1, INK], [35, 1.4, INK], [B0, 2.6, INK]]) { g.beginPath(); g.rect(o, o, W - 2 * o, H - 2 * o); ink(w, c); }
// graduated chart scale
for (let x = B0, i = 0; x < W - B0; x += 24, i++) { for (const y of [36, H - 43]) rect(x, y, Math.min(24, W - B0 - x), 7, i % 2 ? '#f8ebc6' : '#7a3a30', .8); }
for (let y = B0, i = 0; y < H - B0; y += 24, i++) { for (const x of [36, W - 43]) rect(x, y, 7, Math.min(24, H - B0 - y), i % 2 ? '#f8ebc6' : '#7a3a30', .8); }
// running scrollwork with leaves, blooms and small treasures of each land
function scroll(len, place, cols) {
  for (let d = 66, i = 0; d < len - 80; d += 40, i++) {
    const c = cols[Math.min(cols.length - 1, Math.floor(d / len * cols.length))], u = i % 2 ? 1 : -1;
    place(d, () => {
      g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(10, -13 * u, 30, -13 * u, 40, 0); ink(1.8, '#56682c');
      g.beginPath(); g.moveTo(14, -9 * u); g.bezierCurveTo(24, -2 * u, 27, 10 * u, 18, 9 * u); g.bezierCurveTo(12, 8 * u, 14, 1 * u, 19, 3 * u); ink(1.2, '#56682c');
      for (const [lx, ly, r] of [[5, -3, -.9], [29, -12, .5], [36, 4, 1]]) { ell(lx, ly * u, 6.5, 2.6, '#8ca04c', .8, r * u); line(lx - 4 * Math.cos(r * u), ly * u - 4 * Math.sin(r * u), lx + 4 * Math.cos(r * u), ly * u + 4 * Math.sin(r * u), .5); }
      if (i % 2) { for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; ell(21 + Math.cos(a) * 4, 3 * u + Math.sin(a) * 4, 3, 3, c, .7); } ell(21, 3 * u, 2.4, 2.4, '#ffdc70', .7); }
      else { ell(19, 3 * u, 3.6, 3.6, c, .9); ell(18, 3 * u - 1, 1.1, 1.1, '#fff4d8'); }
      ell(40, 0, 1.8, 1.8, '#c2453a', .7);
    });
  }
}
const at = (x, y, a) => (d, fn) => { g.save(); g.translate(x + Math.cos(a) * d, y + Math.sin(a) * d); g.rotate(a); fn(); g.restore(); };
scroll(W, at(0, 21, 0), ['#f8fbff', '#9fc4e8', '#e7936a', '#7a78c0']);
scroll(W, at(0, H - 21, 0), ['#e8705a', '#f0a850', '#3fb0b0', '#d8605a', '#a8c060']);
scroll(H, at(21, 0, Math.PI / 2), ['#cfe4fa', '#f2a0b8', '#e8705a']);
scroll(H, at(W - 21, 0, Math.PI / 2), ['#7a78c0', '#f0a850', '#5c9a58']);
function medal(x, y, r, bg, fn) {
  // carved scrolls either side
  for (const [dx, dy] of [[x < W / 2 ? 1 : -1, 0], [0, y < H / 2 ? 1 : -1]]) { if (x === 960 && dy) continue; for (const side of x === 960 ? [-1, 1] : [1]) { const ex = x === 960 ? side : dx, ey = dy; g.beginPath(); g.moveTo(x + ex * r, y + ey * r); g.quadraticCurveTo(x + ex * (r + 26) - ey * 12, y + ey * (r + 26) - ex * 12, x + ex * (r + 34), y + ey * (r + 34)); g.quadraticCurveTo(x + ex * (r + 26) + ey * 12, y + ey * (r + 26) + ex * 12, x + ex * r, y + ey * r); fill('#d8a94c'); ink(1.4); line(x + ex * r, y + ey * r, x + ex * (r + 28), y + ey * (r + 28), 1); } }
  g.save(); g.shadowColor = 'rgba(60,30,20,.4)'; g.shadowBlur = 8; g.shadowOffsetY = 3; ell(x, y, r + 7, r + 7, '#d8a94c'); g.restore();
  ell(x, y, r + 7, r + 7, null, 2); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; ell(x + Math.cos(a) * (r + 3.5), y + Math.sin(a) * (r + 3.5), 1.5, 1.5, '#fdf0cc', .5); }
  ell(x, y, r, r, bg, 1.8); clipped(() => { g.beginPath(); g.arc(x, y, r, 0, TAU); }, fn);
}
medal(48, 48, 34, '#bcd8f0', () => { mountain(40, 74, 58, 40, .6, '#aab4c6'); spruce(68, 76, 34, true); });
medal(W - 48, 48, 34, '#3a3668', () => { ell(W - 44, 50, 15, 15, '#d9764a', 1.2); ell(W - 44, 50, 28, 8, null, 1.4, -.4, '#f0d188'); for (const [a, b] of [[-20,-14],[-8,-23],[14,19],[18,-16]]) ell(W - 48 + a, 48 + b, 1.8, 1.8, '#ffe6a4'); });
medal(48, H - 48, 34, '#8fc6c8', () => { rect(6, H - 36, 90, 44, '#4f9ca8', 1.2); sailboat(48, H - 36, .95, '#c2553f'); gull(62, H - 70, .7); });
medal(W - 48, H - 48, 34, '#cfe0a0', () => { rect(W - 90, H - 28, 90, 40, '#7ca452', 1.2); fox(W - 48, H - 25, .86); });
medal(960, 24, 17, '#bcd8e0', () => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; shape([[960, 24], [960 + Math.cos(a - .4) * 5, 24 + Math.sin(a - .4) * 5], [960 + Math.cos(a) * (i % 2 ? 11 : 16), 24 + Math.sin(a) * (i % 2 ? 11 : 16)]], i % 2 ? '#e9b64c' : '#c2453a', .8); } });
medal(960, H - 24, 17, '#8fc6c8', () => { fish(958, H - 24, 1.05, '#ffb03c'); });
const FRAME = g; g = MAP;
const flat = (src) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, W, H); return c; };
window.layers = { '04-noborder.png': flat(MAP.canvas).toDataURL('image/png'), '04-border.png': flat(FRAME.canvas).toDataURL('image/png') };
MAP.drawImage(FRAME.canvas, 0, 0, W, H);
// downsample to 1920x1080
const out = document.getElementById('c').getContext('2d');
out.imageSmoothingQuality = 'high'; out.drawImage(g.canvas, 0, 0, W, H);
